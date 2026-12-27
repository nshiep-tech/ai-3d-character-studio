"""Bộ não chung: một mạng nhỏ chấm điểm từng chỗ, dùng cho mọi nhân vật và số chỗ bất kỳ."""
import torch, torch.nn as nn
from sim import S_DIM, O_DIM, NT, A
class Brain(nn.Module):
    def __init__(s, gru=True, central=False, H=32, W=48):
        super().__init__(); s.gru, s.central, s.H = gru, central, H
        s.enc = nn.Linear(S_DIM, H); s.mem = nn.GRUCell(H, H) if gru else nn.Linear(H, H)
        s.o1 = nn.Linear(H + O_DIM, W); s.o2 = nn.Linear(W, W); s.o3 = nn.Linear(W, 1)
        s.v = nn.Sequential(nn.Linear(H + O_DIM + (S_DIM if central else 0), 64), nn.Tanh(), nn.Linear(64, 1))
        with torch.no_grad(): s.o3.weight *= .1
    def state(s, S, h):
        x = torch.tanh(s.enc(S)); return s.mem(x.reshape(-1, s.H), h.reshape(-1, s.H)).view_as(x) if s.gru else torch.tanh(s.mem(x))
    def score(s, h, O):
        """Điểm từng chỗ; chỗ đang không được chọn (đợi mãi không ai tới) bị loại. Lúc chơi và lúc học đều đi qua đây."""
        x = torch.cat([h[..., None, :].expand(*O.shape[:-1], s.H), O], -1); return s.o3(torch.relu(s.o2(torch.relu(s.o1(x)))))[..., 0] - 50. * (O[..., A + 9] < 0)
    def forward(s, S, O, h):
        h = s.state(S, h); y = s.score(h, O)
        c = [h, O.mean(-2)] + ([S.mean(-2, keepdim=True).expand_as(S)] if s.central else []); return y, s.v(torch.cat(c, -1))[..., 0], h
    def actor_params(s): return sum(p.numel() for n, p in s.named_parameters() if not n.startswith('v.'))
class Reader(nn.Module):
    """Đoán tính cách từ nếp sinh hoạt. Đoán càng trúng thì hành vi càng mang nét riêng: cận dưới của thông tin tương hỗ I(tính cách; hành vi)."""
    def __init__(s): super().__init__(); s.f = nn.Sequential(nn.Linear(A * 2, 48), nn.Tanh(), nn.Linear(48, NT))
    def forward(s, x): return s.f(x)
