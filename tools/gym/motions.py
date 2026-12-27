"""Rút gọn động tác của nhân vật phòng gym (kho xlths, digital-human-reconstruction/viewer_dong) thành src/world/gym.json.
Chạy: python3 tools/gym/motions.py <thư mục viewer_dong>
Đi, đứng: CMU Mocap 82_08. Chạy, bật nhảy: học bằng vật lý MuJoCo từ CMU Mocap (mocap.cs.cmu.edu, NSF EIA-0196217).
Góc xoay cục bộ khi nghỉ bằng 0, trục thế giới (x: trái nhân vật, y: lên, z: trước), nhân 1000 cho gọn; hông tính theo chiều cao hông."""
import sys, json, numpy as np
D = sys.argv[1] + '/'; c = json.load(open(D + 'clip.json')); d = json.load(open(D + 'dien.json'))['dien']; HIP = c['H']['pelvis'][1]; out = {}
norm = lambda q: q / np.linalg.norm(q, axis=1, keepdims=True)
def cont(q):
    q = q.copy()
    for i in range(1, len(q)):
        if (q[i] * q[i - 1]).sum() < 0: q[i] = -q[i]
    return q
def blur(a, s, loop):
    k = np.arange(-4, 5); w = np.exp(-(k / s) ** 2 / 2); w /= w.sum(); n = len(a); ix = np.arange(n)[:, None] + k; ix = ix % n if loop else np.clip(ix, 0, n - 1); return (a[ix] * w[:, None]).sum(1)
def loop(a, i, n, mix, quat):
    """Đoạn n khung từ i, trộn đầu cuối để khép vòng."""
    a = cont(a) if quat else a; o = a[i:i + n].copy()
    for j in range(mix):
        u = (j + 1) / (mix + 1); u = u * u * (3 - 2 * u); k = i + n - mix + j; b = a[k - n]; b = -b if quat and (b * a[k]).sum() < 0 else b; o[n - mix + j] = a[k] * (1 - u) + b * u
    o = cont(o) if quat else o; return o
def put(name, q, p, fps, speed=0, sigma=0, roll=False):
    n = len(p)
    if roll:  # mốc 0 là lúc chân trái ra trước xa nhất, để đi và chạy đổi nhau đúng nhịp
        f = lambda s: 2 * (q['thigh_' + s][:, 3] * q['thigh_' + s][:, 0]); k = int(np.argmin(f('l') - f('r'))); q = {b: cont(np.roll(v, -k, 0)) for b, v in q.items()}; p = np.roll(p, -k, 0)
    if sigma: q = {b: norm(blur(v, sigma * (1.9 if b.startswith('foot') else 1), True)) for b, v in q.items()}; p = blur(p, sigma, True)
    out[name] = dict(fps=fps, speed=round(speed / HIP, 4), p=(p / HIP * 1000).round().astype(int).ravel().tolist(), q={b: (norm(v) * 1000).round().astype(int).ravel().tolist() for b, v in q.items() if np.ptp(v, axis=0).max() > 0.004 or abs(v[0, 3]) < 0.9999})
keep = lambda q: {b: np.array(v, float) for b, v in q.items() if not b.startswith('ball')}
w = keep(c['di']); put('Walk', w, np.c_[c['di_x'], np.array(c['di_y']) + HIP, np.zeros(len(c['di_y']))], len(c['di_y']) / c['chu_ky'], c['sai'] / c['chu_ky'], 0, True)
i, n, m = 20, 200, 30; I = keep(c['dung']); put('Stand', {b: loop(v, i + m, n, m, True)[::4] for b, v in I.items()}, np.c_[np.zeros(n), loop(np.array(c['dung_y'])[:, None], i + m, n, m, False) + HIP, np.zeros(n)][::4], 7.5)
def cut(src, i, n, mix):
    p = np.array(d[src]['p'], float); v = (p[i + n] - p[i]) / n; p = p - np.arange(len(p))[:, None] * np.array([v[0], 0, v[2]]); p[:, [0, 2]] -= p[i:i + n, [0, 2]].mean(0)
    return {b: loop(np.array(q, float), i, n, mix, True) for b, q in d[src]['q'].items()}, loop(p, i, n, mix, False), float(np.hypot(v[0], v[2]) * 30)
q, p, v = cut('chay', 6, 24, 4); put('Run', q, p, 30, v, 0.9, True)
q, p, v = cut('nhay', 133, 39, 8); put('JumpSquat', q, p, 30, 0, 0.9)
s = json.dumps(out, separators=(',', ':')); open('src/world/gym.json', 'w').write(s); print(len(s), {k: (len(v['p']) // 3, v['fps'], v['speed']) for k, v in out.items()})
