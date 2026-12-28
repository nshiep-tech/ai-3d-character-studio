/* Luồng riêng nặn tượng, để khung hình không khựng. */
import { mesh } from './statue-form.js';
self.onmessage = e => { const { key, args } = e.data, g = mesh(...args); self.postMessage({ key, g }, Object.values(g).map(a => a.buffer)); };
