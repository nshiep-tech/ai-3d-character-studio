"""Chấm mọi mô hình và ba đối chứng trên tình huống chưa từng gặp. python evaluate.py <thư mục checkpoint> <thư mục ra>"""
import sys, glob, json, time, os, torch
from collections import defaultdict
from sim import *; from model import Brain
SCEN = {'quen': dict(E=24, N=10, L=20), 'dong_nguoi_ban_do_lon': dict(E=12, N=20, L=30, size=(240, 300)), 'it_nguoi': dict(E=40, N=3, L=16), 'mua_bao': dict(E=24, N=10, L=20, storm=4.)}
# Điều kiện chọn, đặt TRƯỚC khi xem kết quả: thắng luật chấm điểm về điểm thưởng ở mọi tình huống lạ, và không thua về mục tiêu, đa dạng, nhất quán tính cách.
BASE = int(os.environ.get('LIFE_TEST', 9000))   # hạt giống bản đồ kiểm tra; lần chấm cuối dùng số chưa ai nhìn
CAND = ['full', 'full_ban', 'mlp', 'mappo', 'no_diversity', 'no_intrinsic', 'plain']
def jsd(P):
    a, b = P[:, :, None], P[:, None]; m = (a + b) / 2; k = lambda x: (x * ((x + 1e-9) / (m + 1e-9)).log2()).sum(-1); d = (k(a) + k(b)) / 2; n = P.shape[1]; return (d.sum((1, 2)) / (n * (n - 1))).mean().item()
def corr(a, b): a = a - a.mean(-1, keepdim=True); b = b - b.mean(-1, keepdim=True); return ((a * b).sum(-1) / (a.norm(dim=-1) * b.norm(dim=-1) + 1e-6)).mean().item()
@torch.no_grad()
def play(rule=None, net=None, abl=(), seed=9000, days=2, keep=False, **kw):
    s = LifeSim(seed=seed, abl=abl, **kw); E, N, L = s.E, s.N, s.L; T = days * TICKS; h = torch.zeros(E, N, 32); q = defaultdict(float); H = torch.zeros(E, N, A); hist = -torch.ones(E, N, 3, dtype=torch.long); wetwait = torch.full((E, N), -1.); ad = [0, 0]; mem = []; daily = []; tr = []; last = torch.full((E, N), -1); crash = torch.zeros(E, N)
    for t in range(T):
        S, O = s.obs()
        if net: y, _, h2 = net(S, O, h); a = y.argmax(-1)
        else: a = rule(s)
        if t % 24 == 5:                                                     # đổi trí nhớ của người này cho người kia, mọi thứ khác giữ nguyên
            f, c = s.fam, s.trace; s.fam, s.trace = f.roll(1, 1), c.roll(1, 1)
            if net: S2, O2 = s.obs(); b = net(S2, O2, h.roll(1, 1) if net.gru else h)[0].argmax(-1)
            else: b = rule(s) if rule is not random_policy else a
            s.fam, s.trace = f, c; mem.append((a != b).float().mean().item())
        if net: h = h2
        wet0 = s.rain.clone(); r, _ = s.step(a); I = s.info; q['r'] += r.mean().item() / T; daily.append(r.mean().item()); q['done'] += I['done'].sum().item(); q['miss'] += I['miss'].sum().item(); H.scatter_add_(2, I['act'][..., None], I['do'][..., None])
        on = (s.rain > 0) & (wet0 <= 0); wetwait = torch.where(on[:, None] & (I['exp'] > 0), torch.zeros(()), wetwait); act = wetwait >= 0; safe = act & (I['exp'] <= 0); ad[0] += safe.sum().item(); late = act & ~safe & ((wetwait >= 3) | (s.rain[:, None] <= 0)); ad[1] += (act & ~safe & (wetwait >= 3)).sum().item(); wetwait = torch.where(safe | late, torch.full((), -1.), torch.where(act, wetwait + 1, wetwait))
        new = (I['arr'] > 0) & (s.el <= 1) & (I['act'] != last); q['ses'] += new.sum().item(); q['rep'] += (new & (hist == I['act'][..., None]).any(-1)).sum().item(); hist = torch.where(new[..., None], torch.cat([I['act'][..., None], hist[..., :2]], -1), hist); last = torch.where(new, I['act'], last)
        ch = (I['act'] == CHAT) & (I['arr'] > 0); q['chat'] += ch.sum().item(); q['chatok'] += (ch & (I['comp'] > 0)).sum().item(); q['like'] += I['like'].mean().item() / T; q['sw'] += I['sw'].mean().item() / T
        if t >= T - TICKS: crash += (s.need > .95).any(-1).float() / TICKS
        if keep: tr.append(dict(xy=s.pos[0].tolist(), act=I['act'][0].tolist(), arr=I['arr'][0].tolist(), rain=s.rain[0].item(), hour=s.hour[0].item()))
    P = H / H.sum(-1, keepdim=True).clamp(min=1); d = torch.tensor(daily)
    out = dict(thuong=q['r'], muc_tieu=q['done'] / max(1, q['done'] + q['miss']), da_dang=jsd(P), nhat_quan=corr(s.pers @ AFF.T, P), thich_nghi=ad[0] / max(1, sum(ad)), giao_tiep=q['chatok'] / max(1, q['chat']), thich_giao_du=torch.corrcoef(torch.stack([s.pers[..., 0].flatten(), P[..., CHAT].flatten()]))[0, 1].nan_to_num().item(), tri_nho=sum(mem) / len(mem), lap_lai=q['rep'] / max(1, q['ses']), hop_so_thich=q['like'], doi_viec=q['sw'], on_dinh=(d[-TICKS:].mean() - d[TICKS // 2:TICKS * 3 // 2].mean()).item(), suy_sup=(crash > .5).float().mean().item())
    return (out, P, s, tr) if keep else out
def load(p): c = torch.load(p, map_location=DEV); n = Brain(c['cfg']['gru'], c['cfg']['central']); n.load_state_dict(c['model']); return c, n.eval()
def main(ck, out):
    os.makedirs(out, exist_ok=True); R = {}; runs = {}; rules = {'ngau_nhien': random_policy, 'thoi_khoa_bieu': schedule_policy, 'luat_cham_diem': utility_policy}
    for n, f in rules.items(): R[n] = {k: [play(rule=f, seed=BASE + i, **v) for i in range(3)] for k, v in SCEN.items()}; R[n]['nam_ngay'] = [play(rule=f, seed=BASE + 100, days=5, E=8, N=10, L=20)]
    for p in sorted(glob.glob(ck + '/*.pt')):
        c, net = load(p); r = R.setdefault(c['name'], defaultdict(list)); runs.setdefault(c['name'], []).append(dict(seed=c['seed'], path=os.path.basename(p), log=c['log'], cost=c['cost'], params=net.actor_params()))
        for k, v in SCEN.items(): r[k].append(play(net=net, abl=c['cfg']['abl'], seed=BASE + c['seed'], **v))
        r['nam_ngay'].append(play(net=net, abl=c['cfg']['abl'], seed=BASE + 100, days=5, E=8, N=10, L=20)); print('chấm', p, round(r['quen'][-1]['thuong'], 3), flush=True)
    M = {n: {k: {m: (sum(x[m] for x in v) / len(v), (sum((x[m] - sum(y[m] for y in v) / len(v)) ** 2 for x in v) / len(v)) ** .5) for m in v[0]} for k, v in r.items()} for n, r in R.items()}
    U = M['luat_cham_diem']; lat = {}
    for n in runs:
        c, net = load(f"{ck}/{runs[n][0]['path']}"); lat[n] = {}
        for N in (3, 10, 20):
            s = LifeSim(1, N, 20); S, O = s.obs(); hh = torch.zeros(1, N, 32)
            with torch.no_grad():
                for _ in range(20): net(S, O, hh)
                t = time.perf_counter(); [net(S, O, hh)[0].sum().item() for _ in range(100)]; lat[n][N] = (time.perf_counter() - t) * 10
    gate = {}
    for n in CAND:
        if n not in M: continue
        g = {f'thưởng {k}': M[n][k]['thuong'][0] > U[k]['thuong'][0] for k in SCEN}; g.update({m: M[n]['quen'][m][0] >= U['quen'][m][0] - .02 for m in ('muc_tieu', 'da_dang', 'nhat_quan', 'thich_nghi', 'giao_tiep')}); g['năm ngày không suy sụp'] = M[n]['nam_ngay']['suy_sup'][0] <= U['nam_ngay']['suy_sup'][0] + .02; gate[n] = g
    keys = ['thuong', 'muc_tieu', 'da_dang', 'nhat_quan', 'thich_nghi', 'giao_tiep', 'tri_nho']; pool = [n for n in gate if all(gate[n].values())] or list(gate); sc = {}
    for n in pool:
        v = 0
        for k in SCEN:
            for m in keys: z = [M[q][k][m][0] for q in pool]; v += (M[n][k][m][0] - min(z)) / (max(z) - min(z) + 1e-6) / len(keys) / len(SCEN)
            z = [M[q][k]['lap_lai'][0] for q in pool]; v -= .1 * (M[n][k]['lap_lai'][0] - min(z)) / (max(z) - min(z) + 1e-6) / len(SCEN)
        sc[n] = v
    best = max(sc, key=sc.get); pick = max(range(len(R[best]['quen'])), key=lambda i: sum(R[best][k][i]['thuong'] for k in SCEN)); J = dict(bang=M, tung_lan=R, cong=gate, diem_chon=sc, do_tre_ms=lat, chon=dict(ten=best, tep=runs[best][pick]['path'], tham_so=runs[best][pick]['params'], dat_moi_cong=all(gate[best].values())), chay={n: [{k: v for k, v in r.items() if k != 'log'} for r in v] for n, v in runs.items()}, duong_hoc={n: [r['log'] for r in v] for n, v in runs.items()})
    json.dump(J, open(out + '/ket_qua.json', 'w'), ensure_ascii=False); print('CHỌN', J['chon'], sc); return J
if __name__ == '__main__': main(*sys.argv[1:3])
