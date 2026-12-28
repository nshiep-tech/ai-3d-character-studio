// Mức đồ họa theo máy. Lần mở trước chết giữa chừng (Safari hết bộ nhớ đồ họa) thì lần này tự dùng bản nhẹ.
const KEY = 'the-gioi:dang-mo', q = new URLSearchParams(location.search);
let store; try { store = sessionStorage; store.getItem(KEY); } catch { store = null; }
export const TOUCH = matchMedia('(pointer: coarse)').matches;
/** Bản nhẹ: không đổ bóng, không khử răng cưa, ít cỏ, ảnh vật liệu nhỏ. Bật tay bằng ?nhe=1. */
export const LITE = q.get('nhe') === '1' || !!store?.getItem(KEY);
export const SMALL = TOUCH || LITE;
export const begin = () => store?.setItem(KEY, '1');
export const finish = () => store?.removeItem(KEY);
/** Card đồ họa bị máy thu lại (hết bộ nhớ, hoặc iPhone đưa trang xuống nền): nhớ chỗ đang đứng rồi tự mở lại bản nhẹ.
 *  Ba lần trong năm phút thì dừng, để người dùng bấm. Trả về false nếu đã thử quá nhiều. */
const SPOT = 'the-gioi:cho-dung', FAIL = 'the-gioi:mat-card';
export function revive(spot) {
  const now = Date.now(); let l = []; try { l = JSON.parse(store?.getItem(FAIL) ?? '[]').filter(t => now - t < 3e5); } catch { /* chuỗi hỏng */ }
  store?.setItem(SPOT, JSON.stringify({ ...spot, t: now })); store?.setItem(FAIL, JSON.stringify([...l, now])); if (!store || l.length >= 3) return false;
  const u = new URL(location.href), go = () => { u.searchParams.set('nhe', 1); location.replace(u); }; if (document.hidden) document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); }); else setTimeout(go, 300); return true;
}
/** Chỗ đứng trước khi trang tự mở lại, dùng một lần. */
export function resume() { try { const s = JSON.parse(store.getItem(SPOT)); store.removeItem(SPOT); return s && Date.now() - s.t < 18e5 && [s.x, s.z, s.h].every(Number.isFinite) ? s : null; } catch { return null; } }
/** Nhường cho trình duyệt vẽ và nhận chạm giữa các bước nặng. */
export const pause = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); setTimeout(() => c.port2.postMessage(0), 16); });
