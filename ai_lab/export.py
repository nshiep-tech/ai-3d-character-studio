"""python export.py <checkpoint> <brain.json> : xuất trọng số phần ra quyết định và mẫu đối chiếu cho bản JavaScript."""
import sys, json, torch
from evaluate import load
from sim import *
c, net = load(sys.argv[1]); f = lambda t: [round(v, 5) for v in t.flatten().tolist()]
sd = {k: f(v) for k, v in net.state_dict().items() if not k.startswith('v.')}
s = LifeSim(1, 6, 20, seed=5); S, O = s.obs(); h = torch.zeros(1, 6, 32); t = []
with torch.no_grad():
    for _ in range(3): y, _, h2 = net(S, O, h); t.append(dict(S=S[0, 0].tolist(), h=h[0, 0].tolist(), O=O[0, 0].tolist(), y=y[0, 0].tolist())); h = h2; s.step(y.argmax(-1)); S, O = s.obs()
json.dump(dict(name=c['name'], seed=c['seed'], gru=c['cfg']['gru'], abl=[a for a in c['cfg']['abl'] if a in ('personality', 'memory', 'social')], S=S_DIM, O=O_DIM, H=32, W=48, w=sd), open(sys.argv[2], 'w'), separators=(',', ':'))
json.dump(t, open(sys.argv[3], 'w')) if len(sys.argv) > 3 else None
