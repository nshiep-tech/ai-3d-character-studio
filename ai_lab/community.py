"""Khảo sát một cộng đồng: khi các nhân vật tự gặp nhau thì quan hệ, nhóm bạn, tin tức, sự cô đơn thay đổi ra sao.
python community.py <checkpoint> <thư mục ra>. So bốn điều kiện: bình thường, không cho trò chuyện, toàn người hướng nội, toàn người cởi mở."""
import sys, json, os, torch
from sim import *; from evaluate import load
@torch.no_grad()
def live(net, abl=(), days=6, seed=1, pers=None, mute=False, E=10, N=20, L=24):
    s = LifeSim(E, N, L, seed=seed, abl=abl, storm=1); s.rel = torch.zeros(E, N, N); s.mute = mute
    if pers is not None: s.pers[..., 0] = pers
    h = torch.zeros(E, N, 32); know = torch.zeros(E, N); know[:, 0] = 1; day = []; meet = torch.zeros(E, N, N)
    for t in range(days * TICKS):
        S, O = s.obs(); y, _, h = net(S, O, h); a = y.argmax(-1)
        s.step(a); I = s.info; here = torch.nn.functional.one_hot(s.cur, L).float() * s.there[..., None]; tog = here @ here.transpose(1, 2) * (1 - torch.eye(N)); meet += tog
        c = (I['act'] == CHAT).float(); talk = tog * (0 if mute else 1) * (c[..., None] * c[:, None] + TALKY[I['act']][..., None] * .25); p = (talk * know[:, None]).sum(-1) * .1; know = torch.maximum(know, (s.r(E, N) < p).float())   # tin chỉ truyền khi trò chuyện
        if (t + 1) % (TICKS // 2) == 0:
            G = (s.rel > .3).float(); deg = G.sum(-1); tri = torch.diagonal(G @ G @ G, dim1=1, dim2=2).sum(-1); two = (deg * (deg - 1)).sum(-1); x = s.pers @ torch.diag(torch.ones(NT)); d = (x[:, :, None] - x[:, None]).norm(dim=-1); off = 1 - torch.eye(N)
            homo = (((d * off).sum((1, 2)) / (N * (N - 1))) - (d * G).sum((1, 2)) / G.sum((1, 2)).clamp(min=1))[G.sum((1, 2)) > 0]
            comp = torch.stack([components(g) for g in G]); day.append(dict(ngay=(t + 1) / TICKS, ban_moi_nguoi=deg.mean().item(), khong_ban=(deg == 0).float().mean().item(), cum_ban=(tri.sum() / two.sum().clamp(min=1)).item(), nhom_lon_nhat=comp.mean().item(), giong_tinh=homo.mean().item() if len(homo) else 0., biet_tin=know.mean().item(), co_don=s.need[..., 2].mean().item(), tam_trang=s.mood.mean().item()))
    deg = (s.rel > .3).float().sum(-1); r = torch.corrcoef(torch.stack([s.pers[..., 0].flatten(), deg.flatten()]))[0, 1].nan_to_num().item()
    return dict(theo_ngay=day, coi_mo_va_so_ban=r, mang=s.rel[0].tolist(), tinh_cach=s.pers[0].tolist())
def components(g):
    N = len(g); lab = torch.arange(N)
    for _ in range(N): lab = torch.minimum(lab, torch.where(g > 0, lab[None].expand(N, N), N).min(-1).values)
    return torch.bincount(lab, minlength=N).max().float() / N
def main(ck, out):
    c, net = load(ck); a = c['cfg']['abl']; os.makedirs(out, exist_ok=True); R = {n: [live(net, a, seed=50 + i, **k) for i in range(3)] for n, k in {'binh_thuong': {}, 'khong_tro_chuyen': dict(mute=True), 'huong_noi': dict(pers=-.8), 'coi_mo': dict(pers=.8)}.items()}
    json.dump(R, open(out + '/cong_dong.json', 'w'), ensure_ascii=False)
    for n, v in R.items(): print(n, {k: round(sum(x['theo_ngay'][-1][k] for x in v) / 3, 2) for k in v[0]['theo_ngay'][-1]}, 'r', round(sum(x['coi_mo_va_so_ban'] for x in v) / 3, 2), flush=True)
    return R
if __name__ == '__main__': main(*sys.argv[1:3])
