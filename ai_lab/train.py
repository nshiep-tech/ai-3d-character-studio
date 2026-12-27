"""PPO dùng chung trọng số cho mọi nhân vật. python train.py <cấu hình> <hạt giống> <số vòng> <thư mục ra>"""
import os, sys, json, time, resource, torch
from sim import *; from model import Brain, Reader
FULL = dict(gru=True, central=False, intr=.25, div=.3, abl=[], pals=0., guide=0.)
CONFIGS = {'full': {}, 'mlp': dict(gru=False), 'mappo': dict(central=True), 'no_personality': dict(abl=['personality'], div=0.), 'no_memory': dict(abl=['memory']),
           'no_intrinsic': dict(intr=0.), 'no_social': dict(abl=['social']), 'no_diversity': dict(div=0.), 'plain': dict(gru=False, intr=0., div=0.),
           'full_ban': dict(pals=float(os.environ.get('LIFE_PALS', .15)), guide=float(os.environ.get('LIFE_GUIDE', .2)))}   # học tiếp từ 'full' (LIFE_INIT): lúc học khen thêm khi trò chuyện có bạn, và học theo luật ở riêng việc trò chuyện và tránh mưa; phép chấm không đổi
HYPER = dict(E=int(__import__('os').environ.get('LIFE_ENVS', 48)), N=10, L=20, T=48, epochs=3, mb=3, lr=1.2e-3, gamma=.97, lam=.92, clip=.2, ent=.006, teach=14)
def run(name, seed, iters, out):
    torch.set_num_threads(1); torch.manual_seed(seed); c = {**FULL, **CONFIGS[name]}; P = HYPER; E, N, T = P['E'], P['N'], P['T']; sim = LifeSim(E, N, P['L'], seed=seed, abl=c['abl']); net = Brain(c['gru'], c['central']); rd = Reader(); init = os.environ.get('LIFE_INIT')
    if init: net.load_state_dict(torch.load(f'{init}_{seed}.pt', map_location=DEV)['model']); P = {**P, 'teach': 0, 'lr': 5e-4}; sim.g.manual_seed(seed + 500)
    opt = torch.optim.Adam(net.parameters(), P['lr'], eps=1e-5); ro = torch.optim.Adam(rd.parameters(), 2e-3); h = torch.zeros(E, N, net.H); log = []; t0 = time.time(); base = torch.eye(1)
    for it in range(iters):
        for gr in opt.param_groups: gr['lr'] = (2.5e-3 if it < P['teach'] else P['lr'] * (1 - .85 * it / iters))
        if it % 4 == 3: sim.L = int(torch.randint(14, 27, (1,), generator=sim.g)); N = sim.N = [3, 6, 10, 10, 16][int(torch.randint(0, 5, (1,), generator=sim.g))]; z = float(torch.rand(1, generator=sim.g)); sim.size = (170 + 170 * z, 180 + 190 * z); sim.reset(); h = torch.zeros(E, N, net.H)        # bản đồ, tính cách, thời tiết mới
        B = {k: [] for k in 'SOalvrxfum'}; h0 = h; env_r = 0.; teach = it < P['teach']  # vài vòng đầu bắt chước luật chấm điểm, sau đó tự học
        with torch.no_grad():
            for t in range(T):
                S, O = sim.obs(); y, v, h = net(S, O, h); p = y.log_softmax(-1); a = torch.multinomial(p.exp().view(-1, sim.L), 1, generator=sim.g).view(E, N); u = utility_policy(sim) if teach or c['guide'] else a; rows = torch.arange(E)[:, None]; mk = ((sim.act[rows, u] == CHAT) | (sim.act[rows, a] == CHAT) | ((sim.rain[:, None] * sim.exp[rows, a]) > 0)).float(); r, i = sim.step(a); env_r += r.mean().item() / T; x = torch.cat([torch.nn.functional.one_hot(sim.info['act'], A).float(), sim.trace], -1); tot = r + c['intr'] * i
                if c['pals']: tot = tot + c['pals'] * (sim.info['act'] == CHAT) * sim.info['arr'] * (sim.info['comp'] > 0)
                if c['div'] > 0: tot = tot + c['div'] * (.333 - (rd(x) - sim.pers).pow(2).mean(-1)).clamp(-.5, .5) * sim.info['do'] * 3
                for k, q in zip('SOalvrxfum', (S, O, a, p.gather(-1, a[..., None])[..., 0], v, tot, x, sim.pers, u, mk)): B[k].append(q)
            S, O = sim.obs(); _, last, _ = net(S, O, h); adv = []; g = torch.zeros(E, N)
            for t in reversed(range(T)): nv = last if t == T - 1 else B['v'][t + 1]; g = B['r'][t] + P['gamma'] * nv - B['v'][t] + P['gamma'] * P['lam'] * g; adv.insert(0, g)
        B = {k: torch.stack(q) for k, q in B.items()}; adv = torch.stack(adv); ret = adv + B['v']; adv = (adv - adv.mean()) / (adv.std() + 1e-6)
        for ep in range(P['epochs']):
            for idx in torch.randperm(E).chunk(P['mb']):
                hh = h0[idx]; Y, V = [], []
                if c['gru']:
                    for t in range(T): hh = net.state(B['S'][t][idx], hh); Y.append(hh)
                    H = torch.stack(Y)
                else: H = net.state(B['S'][:, idx], None)
                O = B['O'][:, idx]; y = net.score(H, O); SS = B['S'][:, idx]
                v = net.v(torch.cat([H, O.mean(-2)] + ([SS.mean(-2, keepdim=True).expand_as(SS)] if c['central'] else []), -1))[..., 0]; p = y.log_softmax(-1); lp = p.gather(-1, B['a'][:, idx][..., None])[..., 0]; q = (lp - B['l'][:, idx]).exp(); ad = adv[:, idx]
                ent = -(p.exp() * p).sum(-1).mean(); loss = -p.gather(-1, B['u'][:, idx][..., None]).mean() if teach else -torch.min(q * ad, q.clamp(1 - P['clip'], 1 + P['clip']) * ad).mean() + .5 * (v - ret[:, idx]).pow(2).mean() - P['ent'] * ent
                if c['guide'] and not teach: loss = loss - c['guide'] * (p.gather(-1, B['u'][:, idx][..., None])[..., 0] * B['m'][:, idx]).mean()
                opt.zero_grad(); loss.backward(); nn_clip(net, .5); opt.step()
        if c['div'] > 0:
            for _ in range(3): l = (rd(B['x'].reshape(-1, A * 2)) - B['f'].reshape(-1, NT)).pow(2).mean(); ro.zero_grad(); l.backward(); ro.step()
        log.append([it, round(env_r, 4), round(B['r'].mean().item(), 4), round(ent.item(), 3)])
    cost = dict(seconds=round(time.time() - t0, 1), cpu_threads=1, gpu=str(DEV) if DEV.type == 'cuda' else False, gpu_mb=torch.cuda.max_memory_allocated() >> 20 if DEV.type == 'cuda' else 0, peak_ram_mb=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024)
    torch.save(dict(name=name, seed=seed, cfg=c, hyper=P, iters=iters, model=net.state_dict(), log=log, cost=cost), f'{out}/{name}_{seed}.pt'); print(name, seed, log[0][1], '->', log[-1][1], cost, flush=True)
def nn_clip(net, m): torch.nn.utils.clip_grad_norm_(net.parameters(), m)
if __name__ == '__main__': os.makedirs(sys.argv[4], exist_ok=True); run(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
