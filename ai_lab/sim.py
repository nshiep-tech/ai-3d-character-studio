"""Môi trường giả lập đời sống, chạy theo lô bằng PyTorch, không phụ thuộc Three.js.
E thế giới x N nhân vật x L chỗ. Mỗi nhịp (10 phút trong đời nhân vật) mỗi người chọn một CHỖ để tới hoặc ở lại;
đi đứng, tránh va chạm, hoạt ảnh là việc của phần thực thi trong thế giới 3D."""
import math, os, torch
if os.environ.get('LIFE_DEVICE'): torch.set_default_device(os.environ['LIFE_DEVICE'])   # 'cuda' khi chạy trên Kaggle
DEV = torch.get_default_device()

NEEDS = ['energy', 'hunger', 'social', 'fun', 'curiosity', 'duty']            # 0 = đủ, 1 = rất thiếu
TRAITS = ['sociable', 'active', 'curious', 'diligent', 'calm']                # -1..1
#         tên         giảm nhu cầu (theo NEEDS)            hợp nét tính cách (theo TRAITS)  ngoài trời, giờ mở, giờ đóng
ACTS = [('rest',     [.16, 0, 0, .02, 0, 0],               [-.3, -.6, -.2, -.3, .8],        0, 0, 24),
        ('eat',      [.03, .30, .02, .02, 0, 0],           [.2, 0, 0, 0, .1],               0, 7, 22),
        ('study',    [-.02, 0, 0, 0, .03, .14],            [-.3, -.3, .3, .9, .2],          0, 7, 19),
        ('work',     [-.03, 0, .01, 0, 0, .16],            [0, .3, -.3, .9, -.1],           1, 7, 20),
        ('shop',     [-.01, .02, .02, .11, .05, 0],        [.5, .1, .3, -.2, -.3],          0, 9, 21),
        ('chat',     [0, 0, .20, .06, .01, 0],             [1, 0, .1, -.3, -.4],            1, 7, 22),
        ('stroll',   [-.01, 0, .01, .06, .06, 0],          [0, .4, .2, -.1, .5],            1, 5, 22),
        ('exercise', [-.04, -.01, .01, .13, 0, .01],       [.1, 1, 0, .1, -.5],             1, 5, 21),
        ('read',     [.03, 0, -.01, .07, .07, .02],        [-.7, -.6, .4, .3, .9],          0, 7, 23),
        ('view',     [.03, 0, 0, .05, .11, 0],             [-.2, -.1, .8, -.2, .6],         1, 5, 22),
        ('fish',     [.01, .05, -.01, .08, 0, .02],        [-.5, 0, -.1, .3, .9],           1, 5, 19),
        ('garden',   [-.02, 0, 0, .05, .03, .09],          [-.2, .3, .1, .6, .5],           1, 6, 18)]
A, NN, NT = len(ACTS), len(NEEDS), len(TRAITS)
SAT = torch.tensor([a[1] for a in ACTS]); AFF = torch.tensor([a[2] for a in ACTS]); OUT = torch.tensor([float(a[3]) for a in ACTS])
HOURS = torch.tensor([[a[4], a[5]] for a in ACTS], dtype=torch.float); CHAT = 5
S_DIM, O_DIM, TICKS = NN + NT + 9, A + NN + 14, 144
RATE = torch.tensor([.012, .014, .012, .016, .012, .012])

TALKY = torch.tensor([.7, 1., .5, .4, .8, 0., .6, .6, .1, .8, .3, .5])   # vừa làm vừa trò chuyện được tới đâu (chỗ trò chuyện tính riêng)
class LifeSim:
    """cfg: E, N, L, storm (tần suất thời tiết xấu), size (bề rộng bản đồ, mét), abl (tập phần bị tắt trong quan sát)."""
    def __init__(s, E=48, N=10, L=20, seed=0, storm=1., size=(120, 220), abl=(), fixed=None, reset_p=.004):
        s.mute = False
        s.E, s.N, s.L, s.storm, s.size, s.abl, s.fixed, s.reset_p = E, N, L, storm, size, set(abl), fixed, reset_p
        s.g = torch.Generator(device=DEV).manual_seed(seed); s.reset()
    def r(s, *k): return torch.rand(*k, generator=s.g)
    def n(s, *k): return torch.randn(*k, generator=s.g)
    def reset(s):
        E, N, L = s.E, s.N, s.L
        s.act = torch.stack([torch.cat([torch.randperm(A, generator=s.g), torch.randint(0, A, (max(0, L - A),), generator=s.g)])[:L] for _ in range(E)])
        w = s.size[0] + s.r(E, 1, 1) * (s.size[1] - s.size[0]); s.xy = (s.r(E, L, 2) - .5) * w
        s.cap = torch.randint(2, 6, (E, L), generator=s.g).float(); s.exp = OUT[s.act] * (s.r(E, L) < .85).float()
        s.pers = (s.r(E, N, NT) * 2 - 1); s.taste = s.n(E, N, A).clamp(-2, 2) * .5
        if s.fixed is not None: s.pers = s.fixed.expand(E, N, NT).clone()
        s.need = s.r(E, N, NN) * .7; s.pos = (s.r(E, N, 2) - .5) * w; s.vit = .7 + .65 * s.r(E, N, 6)                                                              # tuổi tác: trẻ mau chán, người già mau mệt, mỗi nhu cầu một nhịp
        s.goal = s.wish(); s.due = torch.randint(30, 70, (E, N), generator=s.g).float()
        s.cur = torch.randint(0, L, (E, N), generator=s.g); s.there = torch.zeros(E, N); s.el = torch.zeros(E, N); s.mood = torch.zeros(E, N)
        s.cool = torch.zeros(E, N); s.fam = torch.zeros(E, N, L); s.trace = torch.zeros(E, N, A); s.rel = (s.r(E, N, N) < .25).float() * s.r(E, N, N); s.rel = (s.rel + s.rel.transpose(1, 2)) * .5 * (1 - torch.eye(N))
        s.hour = s.r(E) * 24; s.rain = (s.r(E) < .25 * s.storm).float(); s.heat = s.r(E); s.closed = torch.zeros(E, L); s.fest = torch.zeros(E, L); s.info = {}
    def wish(s):
        """Mục tiêu mới, nghiêng về việc hợp tính cách và sở thích."""
        p = ((s.pers @ AFF.T) * .9 + s.taste * 1.2).softmax(-1); return torch.multinomial(p.view(-1, A), 1, generator=s.g).view(s.E, s.N)
    def open(s):
        a = s.act; h = s.hour[:, None]; return ((h >= HOURS[a, 0]) & (h < HOURS[a, 1])).float() * (s.closed <= 0).float()
    def crowd(s):
        """Số người đang ở hoặc đang tới từng chỗ, không kể mình; và tổng độ thân với họ."""
        at = torch.nn.functional.one_hot(s.cur, s.L).float(); tot = at.sum(1, keepdim=True) - at; pal = s.rel @ at; return tot, pal
    def obs(s):
        E, N, L = s.E, s.N, s.L; a = s.act; tot, pal = s.crowd(); op = s.open(); z = lambda k: 0. if k in s.abl else 1.
        d = (s.pos[:, :, None] - s.xy[:, None]).norm(dim=-1); cur = torch.nn.functional.one_hot(s.cur, L).float(); ang = s.hour * math.pi / 12; ex = lambda t: t[:, None].expand(E, N)
        S = torch.cat([s.need, s.pers * z('personality'), torch.stack([ex(ang.sin()), ex(ang.cos()), ex(s.rain), ex(s.heat), s.there, (s.el / 12).clamp(0, 2), s.mood, (s.due / 60).clamp(0, 1), (tot.gather(2, s.cur[..., None])[..., 0] / 5).clamp(0, 1) * z('social')], -1)], -1)
        one = torch.nn.functional.one_hot(a, A).float()[:, None].expand(E, N, L, A); sn = SAT[a][:, None] * s.need[:, :, None] * 8
        ta = s.taste.gather(2, a[:, None].expand(E, N, L)); af = (s.pers @ AFF.T).gather(2, a[:, None].expand(E, N, L)) * .5
        O = torch.cat([one, sn, torch.stack([d / 100, (tot / s.cap[:, None]).clamp(0, 2), ex2(s.exp * s.rain[:, None], N), torch.where((a[:, None] == CHAT) & (tot == 0) & (s.cool[..., None] > 0), -1., ex2(op, N)), ta * z('personality'), af * z('personality'), s.fam * z('memory'), s.trace.gather(2, a[:, None].expand(E, N, L)) * z('memory'),
            pal.clamp(0, 2) * z('social'), (tot > 0).float() * z('social'), cur, cur * s.there[..., None], ((a[:, None] == s.goal[..., None]) & ((a[:, None] != CHAT) | (tot > 0))).float(), ex2(s.fest, N)], -1)], -1)
        return S, O
    def step(s, go):
        """go: [E, N] chỉ số chỗ chọn. Trả về thưởng ngoài [E, N], thưởng nội tại (tò mò) [E, N], và cờ thế giới vừa làm mới."""
        E, N, L = s.E, s.N, s.L; sw = (go != s.cur).float(); ev = torch.arange(E)[:, None]
        s.el = torch.where(sw > 0, torch.zeros(()), s.el); s.there = s.there * (1 - sw); s.cur = go
        to = s.xy[ev, go] - s.pos; d = to.norm(dim=-1); mv = 60.; s.pos = s.pos + to * (mv / d.clamp(min=mv))[..., None]; arr = (d <= mv).float(); s.there = arr
        a = s.act[ev, go]; op = s.open()[ev, go]; tot, pal = s.crowd(); others = tot.gather(2, go[..., None])[..., 0]; full = (others >= s.cap[ev, go]).float(); do = arr * op * (1 - .6 * full)
        here = torch.nn.functional.one_hot(go, L).float() * arr[..., None]; tog = here @ here.transpose(1, 2) * (1 - torch.eye(N)); comp = (tog * (.4 + s.rel)).sum(-1).clamp(0, 1.5) * (0. if s.mute else 1.); chat = (a == CHAT).float(); do = do * (1 - chat * (comp <= 0).float())                       # trò chuyện phải có người
        eff = SAT[a] * do[..., None]; eff = eff * torch.where(chat > 0, (comp > 0).float() * (.5 + .5 * comp.clamp(0, 1)), torch.ones(()))[..., None]  # tán gẫu cần có người
        eff = eff.clone(); eff[..., 2] += .06 * comp * do * TALKY[a]                                                              # ở cạnh bạn cũng đỡ cô đơn
        rate = RATE * (1 + .5 * torch.stack([s.pers[..., 1], s.pers[..., 1] * .5, s.pers[..., 0], -s.pers[..., 4] * .6, s.pers[..., 2], s.pers[..., 3]], -1))
        s.need = (s.need + rate * s.vit - eff + .02 * (s.el[..., None] > 9).float() * torch.tensor([0, 0, 0, 1., 1., 0])).clamp(0, 1); s.el += arr
        s.cool = torch.where((chat * arr > 0) & (others == 0) & (s.el >= 2), torch.tensor(12.), (s.cool - 1).clamp(min=0))   # đợi hai nhịp không thấy ai thì thôi, hai tiếng sau mới ra lại; áp cho mọi mô hình và cả luật viết tay
        wt = 1 + .5 * torch.stack([torch.zeros_like(a, dtype=torch.float), torch.zeros_like(a, dtype=torch.float), s.pers[..., 0], torch.zeros_like(a, dtype=torch.float), s.pers[..., 2], s.pers[..., 3]], -1)
        like = (s.pers * AFF[a]).sum(-1) * .5 + s.taste[ev, torch.arange(N)[None], a]; wet = s.rain[:, None] * s.exp[ev, go] * (arr + .5 * (1 - arr))
        rew = .25 - .30 * (wt * s.need ** 2).sum(-1) + .34 * like * do - .5 * wet - .10 * sw - .03 * (1 - arr) - .25 * arr * (1 - op) - .15 * full * arr * (1 - .5 * s.pers[..., 0])
        rew += -.15 * chat * arr * (comp <= 0) * s.el.clamp(1, 5) + .20 * chat * do * comp * (.6 + .4 * s.pers[..., 0]) + .15 * s.fest[ev, go] * do - .12 * s.trace[ev, torch.arange(N)[None], a] * (s.el <= 1) * arr
        done = ((a == s.goal) & (do > .5) & (s.el >= 2)); rew += 1.5 * done; miss = (s.due <= 0) & ~done
        intr = (s.pers[..., 2] * .5 + .7) * (1 - s.fam[ev, torch.arange(N)[None], go]) * arr * (s.el <= 1)
        s.fam *= .992; s.fam = torch.maximum(s.fam, here * (s.el[..., None] / 4).clamp(0, 1)); s.trace *= .975; s.trace = s.trace.scatter_add(2, a[..., None], (.12 * do)[..., None]).clamp(0, 1)
        fit = 1.6 * (-(s.pers[:, :, None] - s.pers[:, None]).pow(2).sum(-1) * .45).exp() + .15   # hợp tính thì thân nhanh
        s.rel = (s.rel * .998 + tog * (0. if s.mute else 1.) * (.045 * fit * chat[..., None] * chat[:, None] + .004 * fit * TALKY[a][..., None] + .003 * (s.rel < .25))).clamp(0, 1);   # gặp mặt chỉ thành quen, trò chuyện mới thành bạn, xa nhau thì nhạt
        s.mood = .9 * s.mood + .1 * (rew - .1).clamp(-1, 1)
        ng = done | miss; s.goal = torch.where(ng, s.wish(), s.goal); s.due = torch.where(ng, torch.randint(30, 70, (E, N), generator=s.g).float(), s.due - 1)
        s.info = dict(done=done, miss=miss, act=a, arr=arr, do=do, wet=wet, sw=sw, comp=comp, like=like, fresh=1 - s.fam[ev, torch.arange(N)[None], go], exp=s.exp[ev, go], rain=s.rain.clone())
        s.hour = (s.hour + 24 / TICKS) % 24; q = s.r(E); s.rain = torch.where(s.rain > 0, (q > .06).float(), (q < .012 * s.storm).float())
        s.closed = (s.closed - 1).clamp(min=0) + (s.r(E, L) < .001) * 25.; s.fest = torch.where(s.fest > 0, (s.r(E, L) > .04).float(), (s.r(E, L) < .0008).float())
        return rew, intr
def ex2(t, N): return t[:, None].expand(t.shape[0], N, t.shape[1])

# ---- hai đối chứng viết tay
def schedule_policy(s):
    """Luật kiểu truyền thống: thời khóa biểu theo giờ, vài ngưỡng nhu cầu, mưa thì vào nhà."""
    E, N, L = s.E, s.N, s.L; h = s.hour[:, None].expand(E, N); w = torch.zeros(E, N, dtype=torch.long)
    for lo, hi, a in ((0, 6, 0), (6, 7, 6), (7, 8, 1), (8, 11, 2), (11, 13, 1), (13, 16, 3), (16, 17, 7), (17, 18, 5), (18, 19, 1), (19, 20, 4), (20, 22, 8), (22, 24, 0)): w = torch.where((h >= lo) & (h < hi), a, w)
    w = torch.where(s.need[..., 0] > .8, 0, w); w = torch.where(s.need[..., 1] > .8, 1, w); w = torch.where(s.need[..., 2] > .85, CHAT, w); w = torch.where((s.rain[:, None] > 0) & (OUT[w] > 0), 8, w)
    d = (s.pos[:, :, None] - s.xy[:, None]).norm(dim=-1); return ((s.act[:, None] == w[..., None]).float() * 1e3 + s.open()[:, None] * 100 - d * .1).argmax(-1)
def utility_policy(s):
    """Luật tốt hơn: chấm điểm từng chỗ theo nhu cầu, sở thích, quãng đường, thời tiết, bạn bè (Utility AI, trọng số chỉnh tay)."""
    S, O = s.obs(); o = O[..., A:]; sn = o[..., :NN].sum(-1); d, cr, wet, op, ta, af, fam, tr, pal, some, cur, there, goal, fest = o[..., NN:].unbind(-1)
    chat = (s.act[:, None] == CHAT).float(); return (sn * 1. - .25 * d - .3 * (cr >= 1) - 1.5 * wet - 2.5 * (1 - op) + .35 * ta + .35 * af + .3 * pal + chat * (some - .7) + .35 * cur - .3 * tr + .5 * goal + .2 * fest - 50 * (op < 0)).argmax(-1)
def random_policy(s): keep = s.r(s.E, s.N) < .8; return torch.where(keep, s.cur, torch.randint(0, s.L, (s.E, s.N), generator=s.g))
