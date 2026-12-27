"""Giao diện PettingZoo (ParallelEnv) cho cùng thế giới mô phỏng, để thử thuật toán khác. pip install pettingzoo gymnasium"""
import numpy as np, torch; from gymnasium.spaces import Box, Discrete, Dict; from pettingzoo import ParallelEnv; from sim import LifeSim, S_DIM, O_DIM, TICKS
class LifeEnv(ParallelEnv):
    metadata = {'name': 'cong_dong_v0'}
    def __init__(s, N=10, L=20, days=2): s.N, s.L, s.T = N, L, days * TICKS; s.possible_agents = [f'nguoi_{i}' for i in range(N)]; s.agents = []; s.os = Dict(state=Box(-np.inf, np.inf, (S_DIM,), np.float32), options=Box(-np.inf, np.inf, (L, O_DIM), np.float32)); s.ac = Discrete(L)
    def observation_space(s, a): return s.os
    def action_space(s, a): return s.ac
    def _o(s): S, O = s.sim.obs(); return {a: dict(state=S[0, i].cpu().numpy(), options=O[0, i].cpu().numpy()) for i, a in enumerate(s.possible_agents)}
    def reset(s, seed=None, options=None): s.sim = LifeSim(1, s.N, s.L, seed=seed or 0); s.t = 0; s.agents = s.possible_agents[:]; return s._o(), {a: {} for a in s.agents}
    def step(s, act): r, _ = s.sim.step(torch.tensor([[int(act[a]) for a in s.possible_agents]])); s.t += 1; end = s.t >= s.T; A = s.agents; o = s._o(); s.agents = [] if end else A; return o, {a: r[0, i].item() for i, a in enumerate(A)}, {a: False for a in A}, {a: end for a in A}, {a: {} for a in A}
