// Va chạm trong đời thường: hai người bất đồng, lời qua tiếng lại, có khi xô nhau, rồi có người can và làm lành hoặc giận.
// Là cảnh dựng theo hoàn cảnh (đang ở đâu, đã giận nhau chưa, bao nhiêu tuổi), kết quả ghi vào trí nhớ của làng.
import { tie } from './story.js';
const R = Math.random, one = l => l[Math.floor(R() * l.length)], face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
/** Lời thoại lần lượt A, B, A, B... theo hoàn cảnh. */
export const LINES = {
  shop: [['Hôm qua mua có nửa giá, sao nay đắt vậy?', 'Hàng tươi thế này mà chị còn chê!', 'Tôi mua ở đây cả năm rồi đấy!', 'Không mua thì để người khác mua!'], ['Cân này thiếu rồi!', 'Cân nhà tôi chuẩn nhất phố!', 'Cân lại xem nào!', 'Đừng có nói oan cho người ta!']],
  sea: [['Này, cát bay hết vào người tôi!', 'Bãi biển của chung mà!', 'Chung thì cũng phải giữ ý chứ!', 'Anh ra chỗ khác mà nằm!'], ['Bóng chạm vạch rồi, ngoài!', 'Trong sân rõ ràng!', 'Cậu ăn gian!', 'Cậu mới ăn gian ấy!']],
  school: [['Cậu lấy bút của tớ đúng không?', 'Tớ không lấy!', 'Có mỗi cậu ngồi cạnh tớ!', 'Đừng có đổ oan!'], ['Sao cậu không chuyền cho tớ?', 'Cậu có chạy chỗ đâu!', 'Tại cậu mà thua đấy!', 'Nói lại xem nào!']],
  any: [['Hẹn bảy giờ mà giờ này mới tới!', 'Tôi có việc bận chứ bộ!', 'Lúc nào cũng có lý do!', 'Thôi, không nói với anh nữa!'], ['Ai cho bạn chen hàng thế?', 'Mình đứng đây từ nãy mà!', 'Rõ ràng mình tới trước!', 'Bạn vô lý vừa thôi!']],
  child: [['Của tớ mà, trả đây!', 'Cậu chơi lâu lắm rồi!', 'Tớ mách mẹ đấy!', 'Mách thì mách, đồ mít ướt!']], elder: [['Nước cờ đó ông đi lại rồi nhé!', 'Tôi đi lại hồi nào!', 'Già rồi còn ăn gian!', 'Ông mới lẩm cẩm ấy!'], ['Tôi nhớ là bà mượn cái nón của tôi!', 'Tôi trả từ tuần trước rồi!', 'Trả hồi nào đâu!', 'Bà đãng trí quá rồi!']],
};
const STOP = ['Thôi thôi, hai người bình tĩnh nào!', 'Có gì từ từ nói, đừng xô nhau!', 'Hàng xóm với nhau cả mà!'], SORRY = ['Xin lỗi, mình nóng quá.', 'Thôi, tôi sai. Bỏ qua nhé!'], OKAY = ['Ừ, mình cũng quá lời.', 'Không sao, huề nhé!'], HUFF = ['Không thèm nói với bạn nữa!', 'Từ nay đừng nhìn mặt nhau!'];

export class Quarrel {
  constructor(w) { this.w = w; this.next = 14; this.s = null; this.count = 0; }
  _free(b) { return b.f && b.me.root.visible && b.d < 26 && !b.me.seated && !b.me.rising && !b.wet && !b.talking && !(b.follow > 0) && !b.scene && !b.spotNow?.chair && !(b.spotNow?.game && b.spotNow.game !== 'tag') && b.me.act?.clip !== 'SitLie'; }
  /** Hai người ở gần nhau, cùng lứa trẻ em hoặc cùng là người lớn; đang giận nhau thì dễ gây gổ hơn. */
  pair() {
    const B = this.w.bodies.filter(b => this._free(b)), town = this.w.town, st = this.w.story; let best = null, top = 0; for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) { const a = B[i], b = B[j], d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 13 || (a.f.age === 'child') !== (b.f.age === 'child') || a.spotNow?.pair && a.spotNow === b.spotNow || a.f.age !== 'child' && tie(a.id, b.id) || a.dog || b.dog) continue; if (this.last === a.id + b.id) continue; const hot = 1 - (a.f.pers[4] + b.f.pers[4]) * 0.35, v = (hot + (st?.mad(a.f.i, b.f.i) ? 1.5 : 0) + 3 / (2 + d) - (st?.kin?.[a.f.i].has(b.f.i) ? 0.7 : 0) - town.rel[a.f.i][b.f.i] * 0.4) * (0.5 + R()); if (v > top) { top = v; best = [a, b]; } } return best;
  }
  begin(p) {
    let [a, b] = p; if (a.spotNow?.seller) [a, b] = [b, a]; const s = b.spotNow, set = a.f.age === 'child' ? 'child' : a.f.age === 'elder' && b.f.age === 'elder' ? 'elder' : s?.seller && s.act === 'work' && b.f.zone === 'shopping' ? 'shop' : a.f.age === 'teen' && b.f.age === 'teen' ? 'school' : b.f.zone === 'seaside' ? 'sea' : 'any';
    this.last = a.id + b.id; this.s = { a, b, set, lines: one(LINES[set]), n: 0, t: 0, phase: 'go', wait: 11, stall: !!s?.seller, far: s?.seller ? 1.75 : 0.95 }; for (const q of [a, b]) { q.scene = this; q.me.stop(); q.walk = null; } this.count++; return this.s;
  }
  /** Người chơi đứng đủ gần để can. */
  can(p) { const s = this.s; return !!s && /talk|shove/.test(s.phase) && Math.hypot(s.a.x - p.x, s.a.z - p.z) < 4; }
  calm() { const s = this.s; if (!s) return; s.by = 'you'; this._go('end', 0); s.peace = true; }
  /** Một người nói thì bong bóng của những người kia tắt, không chồng chữ. */
  _say(q, t, s) { const S = this.s; for (const o of [S.a, S.b, S.m]) if (o && o !== q) this.w.quiet?.(o); this.w.say(q, t, s); this.w.mute = s; }
  _go(phase, wait) { this.s.phase = phase; this.s.t = 0; this.s.wait = wait; this.s.did = 0; }
  _end() { const s = this.s; if (!s) return; for (const q of [s.a, s.b, s.m]) if (q?.scene === this) { q.scene = null; q.at = -1; q.here = false; q.me.stop(); } for (const q of s.eyes ?? []) q.turn = q.spot()[2]; this.s = null; this.next = this.w.fast ?? 40 + R() * 40; }
  update(dt) {
    const s = this.s, w = this.w; if (!s) { if ((this.next -= dt) > 0) return; this.next = 3; const p = this.pair(); if (p) this.begin(p); return; }
    if (![s.a, s.b].every(q => w.bodies.includes(q) && q.f && q.scene === this) || s.a.d > 45) { this._end(); return; } const { a, b } = s, d = Math.hypot(a.x - b.x, a.z - b.z); s.t += dt; s.wait -= dt;
    if (s.phase === 'go') { if (d < s.far + 0.25) { this._go('talk', 0); s.eyes = w.bodies.filter(q => q !== a && q !== b && this._free(q) && q.here && !q.game && Math.hypot(q.x - a.x, q.z - a.z) < 8).slice(0, 4); for (const q of s.eyes) q.turn = face(q, a); } else if (s.wait < 0) this._end(); return; }
    if (s.phase === 'talk' && s.wait <= 0) { if (s.n < 4) { const q = s.n % 2 ? b : a; this._say(q, s.lines[s.n], 2.6); w.sfx?.('argue', q.x, q.z, 0.8, q.f); q.me.perform(s.n % 2 ? 'Argue2' : 'Argue', { loop: true, mood: 'serious' }); (q === a ? b : a).me.perform('Argue2', { loop: true, mood: 'serious' }); s.n++; s.wait = 2.5; if (s.n === 2 && s.eyes?.length) s.eyes[0].later = [0.8, 'Có chuyện gì thế nhỉ?']; } else if (s.set !== 'elder' && s.set !== 'child' && !s.stall && R() < 0.8) this._go('shove', 2.6); else this._go('mid', 7); return; }
    if (s.phase === 'shove') { if (!s.did) { s.did = 1; a.me.perform('Push', { mood: 'serious' }); this._say(a, 'Tránh ra!', 1.6); } if (s.did === 1 && s.t > 0.32) { s.did = 2; const fall = R() < 0.4; b.me.perform(fall ? 'Fall' : 'Stagger', { mood: 'serious' }); b.slide = [b.x - a.x, b.z - a.z, 0.5]; w.sfx?.('thud', b.x, b.z, 0.9); this._say(b, fall ? 'Á!' : 'Này!', 1.6); s.fall = fall; } if (s.did === 2 && s.t > (s.fall ? 3.1 : 1.5)) { s.did = 3; if (!s.fall && R() < 0.6) { b.me.perform('Push', { mood: 'serious' }); s.back = s.t + 0.32; } } if (s.did === 3 && s.back && s.t > s.back) { s.back = 0; a.me.perform('Stagger', { mood: 'serious' }); a.slide = [a.x - b.x, a.z - b.z, 0.4]; w.sfx?.('thud', a.x, a.z, 0.8); } if (s.t > (s.fall ? 3.6 : 3.2)) this._go('mid', 7); return; }
    if (s.phase === 'mid') { if (!s.did) { s.did = 1; const l = w.bodies.filter(q => q !== a && q !== b && this._free(q) && !q.game && !/child/.test(q.f.age) && Math.hypot(q.x - a.x, q.z - a.z) < 14).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)); if ((s.m = l[0])) { s.m.scene = this; s.m.me.stop(); s.m.walk = null; } else s.wait = 1.4; }
      if (s.m && s.did === 1 && Math.hypot(s.m.x - (a.x + b.x) / 2, s.m.z - (a.z + b.z) / 2) < 1.35) { s.did = 2; s.wait = 3; s.m.me.perform('Stop', { loop: true, mood: 'serious' }); this._say(s.m, one(STOP), 3); } if (s.wait <= 0) { s.peace = R() < (s.m ? 0.75 : 0.5); this._go('end', 0); } return; }
    if (s.phase === 'end') { if (!s.did) { s.did = 1; const st = w.story; if (s.peace) { a.me.perform('Bow', { mood: 'smile' }); this._say(a, one(SORRY), 2.6); b.later = [1.8, one(OKAY), 'Nod2']; } else { a.me.perform('ArgueWide', { mood: 'serious' }); this._say(a, one(HUFF), 2.6); } if (s.m) s.m.me.stop(); st?.quarrel?.(a.f, b.f, s.peace, s.by === 'you' ? 'you' : s.m?.f); } if (s.t > 4.2) this._end(); }
  }
  /** Điều khiển một người đang trong cảnh. */
  drive(q, dt) {
    const s = this.s; if (!s) { q.scene = null; return; } const { a, b, m } = s; if (q.slide) { const l = Math.hypot(q.slide[0], q.slide[1]) || 1, k = Math.min(q.slide[2], dt * 1.5); const x = q.x + q.slide[0] / l * k, z = q.z + q.slide[1] / l * k; if (this.w.paths.free(x, z)) { q.x = x; q.z = z; } if ((q.slide[2] -= k) <= 0) q.slide = null; q.v = q.pace = 0; return; }
    if (q === a) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (s.phase === 'go') { a.approach(dt, b.x, b.z, 2.1, s.far); return; } if (s.phase === 'shove' && d > 1.05 && !s.did) { a.approach(dt, b.x, b.z, 1.6, 0.8); return; } a.steer(dt, a.x, a.z, 1, face(a, b)); return; }
    if (q === m) { const x = (a.x + b.x) / 2 + (b.z - a.z) * 0.55, z = (a.z + b.z) / 2 - (b.x - a.x) * 0.55; if (s.did < 2 && s.phase === 'mid') m.approach(dt, x, z, 2.6, 0.3); else m.steer(dt, m.x, m.z, 1, face(m, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 })); return; } q.steer(dt, q.x, q.z, 1, face(q, a));
  }
}
