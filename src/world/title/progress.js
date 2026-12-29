// Tiến trình chơi: chỗ đứng, hướng nhìn và thời điểm trong ngày, chỉ lưu trong trình duyệt của người chơi.
const KEY = 'the-gioi:hanh-trinh';
export class Progress {
  constructor(store) { this.store = store; }
  /** Lần lưu gần nhất, hoặc null nếu chưa có hay chuỗi bị hỏng. */
  read() { try { const s = JSON.parse(this.store.getItem(KEY)); return s?.v === 1 && [s.x, s.z, s.h, s.at].every(Number.isFinite) ? s : null; } catch { return null; } }
  save({ x, z, h, time, place }, at = Date.now()) { if (![x, z, h].every(Number.isFinite)) return false; try { this.store.setItem(KEY, JSON.stringify({ v: 1, x: +x.toFixed(2), z: +z.toFixed(2), h: +h.toFixed(3), time, place, at })); return true; } catch { return false; } }
}
/** "vừa xong", "5 phút trước"... */
export function ago(at, now = Date.now()) { const m = Math.max(0, Math.floor((now - at) / 6e4)); return m < 1 ? 'vừa xong' : m < 60 ? `${m} phút trước` : m < 1440 ? `${Math.floor(m / 60)} giờ trước` : `${Math.floor(m / 1440)} ngày trước`; }
