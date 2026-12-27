// Mức đồ họa theo máy. Lần mở trước chết giữa chừng (Safari hết bộ nhớ đồ họa) thì lần này tự dùng bản nhẹ.
const KEY = 'the-gioi:dang-mo', q = new URLSearchParams(location.search);
let store; try { store = sessionStorage; store.getItem(KEY); } catch { store = null; }
export const TOUCH = matchMedia('(pointer: coarse)').matches;
/** Bản nhẹ: không đổ bóng, không khử răng cưa, ít cỏ, ảnh vật liệu nhỏ. Bật tay bằng ?nhe=1. */
export const LITE = q.get('nhe') === '1' || !!store?.getItem(KEY);
export const SMALL = TOUCH || LITE;
export const begin = () => store?.setItem(KEY, '1');
export const finish = () => store?.removeItem(KEY);
/** Nhường cho trình duyệt vẽ và nhận chạm giữa các bước nặng. */
export const pause = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); setTimeout(() => c.port2.postMessage(0), 16); });
