// Bộ não chung, chạy bằng JavaScript thuần: một bộ trọng số cho mọi nhân vật. Trọng số do ai_lab huấn luyện và xuất ra brain.json.
const mul = (W, x, b, out, n, m) => { for (let i = 0, k = 0; i < n; i++) { let s = b[i]; for (let j = 0; j < m; j++, k++) s += W[k] * x[j]; out[i] = s; } return out; };
const sig = v => 1 / (1 + Math.exp(-v)), arr = v => Float32Array.from(v);
export class Brain {
  /** j: { gru, S, O, H, W, w: { tên: mảng phẳng } } */
  constructor(j) { Object.assign(this, { gru: j.gru, S: j.S, O: j.O, H: j.H, W: j.W, abl: j.abl ?? [] }); this.w = Object.fromEntries(Object.entries(j.w).map(([k, v]) => [k, arr(v)])); this.t = { x: new Float32Array(j.H), g: new Float32Array(j.H * 3), u: new Float32Array(j.H * 3), a: new Float32Array(j.W), b: new Float32Array(j.W), c: new Float32Array(1), base: new Float32Array(j.W), o: new Float32Array(j.W) }; }
  /** Trí nhớ ngắn hạn mới từ trạng thái S và trí nhớ cũ h. */
  state(S, h) {
    const { w, t, H } = this, x = mul(w['enc.weight'], S, w['enc.bias'], t.x, H, this.S), out = new Float32Array(H); for (let i = 0; i < H; i++) x[i] = Math.tanh(x[i]);
    if (!this.gru) { mul(w['mem.weight'], x, w['mem.bias'], out, H, H); for (let i = 0; i < H; i++) out[i] = Math.tanh(out[i]); return out; }
    const a = mul(w['mem.weight_ih'], x, w['mem.bias_ih'], t.g, H * 3, H), b = mul(w['mem.weight_hh'], h, w['mem.bias_hh'], t.u, H * 3, H);
    for (let i = 0; i < H; i++) { const r = sig(a[i] + b[i]), z = sig(a[H + i] + b[H + i]), n = Math.tanh(a[2 * H + i] + r * b[2 * H + i]); out[i] = (1 - z) * n + z * h[i]; } return out;
  }
  /** Điểm của từng chỗ. options: mảng vectơ đặc trưng. */
  score(h, options) {
    const { w, t, H, W, O } = this, I = H + O, A = w['o1.weight'], B = w['o1.bias']; for (let i = 0; i < W; i++) { let s = B[i]; for (let j = 0; j < H; j++) s += A[i * I + j] * h[j]; t.base[i] = s; } // phần trạng thái chỉ tính một lần
    const M = w['o2.weight'], Q = w['o2.bias'], nz = t.nz ??= new Uint16Array(W); return options.map(o => { let m = 0; for (let i = 0; i < W; i++) { let s = t.base[i], k = i * I + H; for (let j = 0; j < O; j++) if (o[j]) s += A[k + j] * o[j]; if ((t.a[i] = s > 0 ? s : 0)) nz[m++] = i; } for (let i = 0; i < W; i++) { let s = Q[i]; const k = i * W; for (let j = 0; j < m; j++) s += M[k + nz[j]] * t.a[nz[j]]; t.b[i] = s > 0 ? s : 0; } return mul(w['o3.weight'], t.b, w['o3.bias'], t.c, 1, W)[0] - (o[21] < 0 ? 50 : 0); });
  }
}
