import * as THREE from 'three';
const done = new WeakSet();
/** Thế giới bật cờ này: ảnh đã nằm trên card thì bỏ bản sao trong bộ nhớ máy (mất card thì trang tự mở lại nên không cần giữ). */
export const thrift = { on: false };
const empty = c => { if (c instanceof HTMLCanvasElement) c.width = c.height = 0; };
/** Bỏ các khung vẽ của một ảnh ngay sau khi card đã nhận. */
export const freeAfter = (t, list) => { const old = t.onUpdate; t.onUpdate = x => { old?.(x); if (thrift.on) list.forEach(empty); }; return t; };
/** Ảnh có phần trong suốt không (xem trên bản thu nhỏ). */
const clear = im => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true; return false; };
/** Tự thu nhỏ ảnh thành từng bậc bằng bộ xử lý, thay cho lệnh thu nhỏ của card. Trên iPhone có lúc các bậc do card tạo ra bị trống, làm sàn, thảm và chăn đen dần ở xa. */
export function ownMips(t) {
  const im = t?.image; if (!im?.width || done.has(t) || t.mipmaps.length) return t; let w = im.width, h = im.height, src = im; const l = [im];
  try { const alpha = clear(im); while (w > 1 || h > 1) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { alpha }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h); l.push(c); src = c; } } catch { return t; }
  done.add(t); t.mipmaps = l; t.generateMipmaps = false; t.needsUpdate = true; return freeAfter(t, l.slice(1));
}
/** Vẽ bằng canvas rồi nạp lên card dưới dạng dữ liệu thô. Trên iPhone, canvas nằm trong bộ nhớ đồ họa có lúc bị xóa trắng trước khi kịp nạp, làm nhà cửa đen kịt và cây mất lá;
 *  dữ liệu thô nằm trong bộ nhớ máy nên không mất. Vẽ ra mà trống thì vẽ lại một lần. */
export function bake(w, h, draw) {
  let c, d = null; for (let n = 0; n < 2; n++) { c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h); try { d = g.getImageData(0, 0, w, h).data; } catch { d = null; } if (!d?.length) { d = null; break; } let on = false; for (let i = 3; i < d.length && !on; i += 4) on = d[i] > 0; if (on) break; }
  if (!d) return freeAfter(new THREE.CanvasTexture(c), [c]); empty(c);
  const t = new THREE.DataTexture(new Uint8Array(d.buffer, d.byteOffset, d.length), w, h); t.flipY = true; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.unpackAlignment = 4; t.needsUpdate = true; t.onUpdate = () => { if (thrift.on) t.image.data = null; }; return t;
}
