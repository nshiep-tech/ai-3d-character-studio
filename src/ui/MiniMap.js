import { ROOM, PLACES } from '../environment/Space.js';
import { BED } from '../environment/Space.js';
const W = ROOM.maxX - ROOM.minX, D = ROOM.maxZ - ROOM.minZ;
/** Câu mô tả vị trí hiện tại. */
export function whereAmI(ch) { if (ch.onBed) return ch.anim.name === 'ReadBed' ? 'Đọc sách trên giường' : 'Nằm trên giường'; if (ch.seated) return ch.seat?.text ?? 'Ngồi ở bàn học'; let best = null, d = BED ? 0.8 : 1.25; for (const k in PLACES) { const p = PLACES[k]; if (p.gone) continue; const q = Math.hypot(p.x - ch.pos.x, p.z - ch.pos.z); if (q < d) { d = q; best = p; } } if (best) return /giữa/.test(best.name) ? 'Ở giữa phòng' : `Ở gần ${best.name}`; if (BED) return ch.pos.z < -1 ? 'Phía cửa sổ' : ch.pos.z > 1.4 ? 'Phía cửa ra vào' : 'Ở giữa phòng'; return ch.pos.z < -1.6 ? 'Phía đầu lớp' : ch.pos.z > 2.6 ? 'Phía cuối lớp' : ch.pos.x < 0 ? 'Bên trái lớp' : 'Bên phải lớp'; }
/** Bản đồ nhỏ nhìn từ trên xuống, phía bảng ở trên. Chạm vào bản đồ để chỉ chỗ đi tới. */
export class MiniMap {
  constructor(el, room, onGo) {
    this.el = el; this.cv = el.querySelector('canvas'); this.lb = el.querySelector('span'); this.boxes = room.nav.boxes; this.items = room.items; this.map = room.map; this.cv.style.aspectRatio = `${W}/${D}`; this.t = 1; this.on = true;
    this.cv.addEventListener('click', e => { const r = this.cv.getBoundingClientRect(); this.mark = { x: ROOM.minX + (e.clientX - r.left) / r.width * W, z: ROOM.minZ + (e.clientY - r.top) / r.height * D }; onGo(this.mark); });
  }
  update(dt, ch, cam, target) {
    this.t += dt; if (!this.on || this.t < 0.08 || !this.cv.offsetParent) return; this.t = 0; const dpr = Math.min(2, devicePixelRatio || 1), cw = this.cv.clientWidth, k = cw / W, H = Math.round(cw * D / W); if (this.cv.width !== Math.round(cw * dpr)) { this.cv.width = Math.round(cw * dpr); this.cv.height = Math.round(H * dpr); }
    const g = this.cv.getContext('2d'), X = x => (x - ROOM.minX) * k, Z = z => (z - ROOM.minZ) * k; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, H); g.fillStyle = '#f6f3ee'; g.fillRect(0, 0, cw, H);
    for (const [c, x, z, w, d] of this.map?.fills ?? []) { g.fillStyle = c; g.fillRect(X(x), Z(z), w * k, d * k); }
    g.fillStyle = '#d9c4a5'; g.strokeStyle = '#b89c74'; g.lineWidth = 0.7; for (const b of this.boxes) { if (b.kind === 'plant' || b.kind === 'plant2' || b.kind === 'bed') continue; g.beginPath(); g.rect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); g.fill(); g.stroke(); }
    if (this.map) { for (const [c, x, z, w, d] of this.map.strips) { g.fillStyle = c; g.fillRect(X(x), Z(z), w * k, d * k); } g.fillStyle = '#5f9a5b'; for (const [x, z, r] of this.map.plants) { g.beginPath(); g.arc(X(x), Z(z), r * k, 0, 7); g.fill(); } }
    else { g.fillStyle = '#2f6b57'; g.fillRect(X(-0.6), 0, 4.4 * k, 4); g.fillStyle = '#7fb6e6'; g.fillRect(X(-3.95), 0, 2.4 * k, 4); g.fillRect(0, Z(-3.2), 4, 6.4 * k); } // bảng, cửa sổ
    g.fillStyle = '#5f9a5b'; for (const i of this.items) if (/^plant/.test(i.kind) && !i.gone) { g.beginPath(); g.arc(X(i.x), Z(i.z), 0.32 * k, 0, 7); g.fill(); }
    const c = cam.position, b = ch.bodyPosition(), a = Math.atan2(b.x - c.x, b.z - c.z), cx = X(Math.max(ROOM.minX, Math.min(ROOM.maxX, c.x))), cz = Z(Math.max(ROOM.minZ, Math.min(ROOM.maxZ, c.z))); g.fillStyle = 'rgba(240,150,40,.24)'; g.beginPath(); g.moveTo(cx, cz); for (const o of [-0.38, 0.38]) g.lineTo(cx + Math.sin(a + o) * 2 * k, cz + Math.cos(a + o) * 2 * k); g.fill(); g.fillStyle = '#e08a1e'; g.beginPath(); g.arc(cx, cz, 3.2, 0, 7); g.fill();
    if (target) { g.strokeStyle = '#d43d3d'; g.lineWidth = 1.6; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(b.x), Z(b.z)); g.lineTo(X(target.x), Z(target.z)); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(X(target.x), Z(target.z), 4, 0, 7); g.stroke(); }
    const s = Math.max(6, 0.36 * k), h = ch.heading; g.save(); g.translate(X(b.x), Z(b.z)); g.rotate(Math.PI - h); g.fillStyle = '#1f6fe5'; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -s * 1.25); g.lineTo(s * 0.85, s * 0.9); g.lineTo(0, s * 0.45); g.lineTo(-s * 0.85, s * 0.9); g.closePath(); g.stroke(); g.fill(); g.restore();
    const w = whereAmI(ch); if (w !== this.w) { this.w = w; this.lb.textContent = w; }
  }
}
