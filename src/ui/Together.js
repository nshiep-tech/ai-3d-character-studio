const $ = id => document.getElementById(id), el = (t, a = {}, ...k) => { const e = Object.assign(document.createElement(t), a); e.append(...k); return e; };
/** Các mẫu nhân vật để chọn nhanh; vào rồi vẫn đổi được trong mục Nhân vật. */
export const CAST = [
  ['Nữ chính', { who: 'chinh' }],
  ['Ngọc', { who: 'ngoc' }],
  ['Linh', { who: 'linh', hair: 'long', top: 'vest', bottom: 'skirt', glasses: 'none', bow: 'on', hairC: '#2e2c42', topC: '#2f3950', shirt: '#fafaff', skirt: '#3b3e4c' }], ['Mai', { who: 'linh', hair: 'bob', top: 'vest', bottom: 'skirt', glasses: 'round', bow: 'on', hairC: '#d98fa6', topC: '#d8cbb6', shirt: '#fafaff', skirt: '#5a1f2b' }],
  ['Vy', { who: 'linh', hair: 'pony', top: 'vest', bottom: 'skirt', glasses: 'none', bow: 'on', hairC: '#b98a5e', topC: '#7a3038', shirt: '#fbeee0', skirt: '#3c3d45' }], ['An', { who: 'linh', hair: 'bob', top: 'shirt', bottom: 'longskirt', glasses: 'square', bow: 'off', hairC: '#6b4636', topC: '#5d7460', shirt: '#d6e4f7', skirt: '#1f4036' }],
];
/** Tên tệp ảnh nhỏ của từng mẫu. */
export const faceOf = n => ({ 'Nữ chính': 'chinh', Ngọc: 'ngoc' }[n] ?? n.toLowerCase());
/** Màn hình vào phòng nhiều người, danh sách người, bảng tên trên đầu và tin nhắn. on: { enter, leave, mute, host, keep, place: { text, query } } */
export class Together {
  constructor(on) {
    this.on = on; this.pick = null; this.tags = new Map(); this.muted = new Set(); this.active = false; const read = k => { try { return localStorage.getItem('a3cs-' + k) ?? ''; } catch { return ''; } };
    $('cast').replaceChildren(...[['', 'Đang dùng'], ...CAST.map(([n]) => [n, n])].map(([v, l]) => { const b = el('button', { type: 'button' }); b.setAttribute('aria-pressed', v === ''); b.append(v ? el('img', { src: `./textures/nguoi/${faceOf(v)}.webp`, alt: '', width: 96, height: 120 }) : el('i', { textContent: '★' }), el('span', { textContent: l })); b.onclick = () => { this.pick = CAST.find(c => c[0] === v)?.[1] ?? null; for (const x of $('cast').children) x.setAttribute('aria-pressed', x === b); }; return b; }));
    $('tname').value = read('room-name'); $('troom').textContent = on.place.text;
    $('people').onclick = () => this.open(!$('together').open); $('tclose').onclick = () => this.open(false); $('together').addEventListener('click', e => { if (e.target === $('together')) this.open(false); });
    $('tform').onsubmit = async e => { e.preventDefault(); const name = $('tname').value.trim(), go = $('tgo'); if ([...name].length < 2) { this.err('Bạn nhập tên từ 2 ký tự nhé.'); $('tname').focus(); return; } on.keep('room-name', name); go.disabled = true; this.err(''); const t = go.textContent, r = await on.enter({ name, code: $('tcode').value.trim(), host: $('thost').value.trim(), wear: this.pick }, s => { go.textContent = s; }); go.disabled = false; go.textContent = t; if (r) this.err(r); else this.joined(); };
    $('tleave').onclick = () => on.leave(); $('tinvite').onclick = $('tinvite2').onclick = () => this.invite();
    if (new URLSearchParams(location.search).has('cung')) setTimeout(() => this.open(true), 900);
  }
  err(t) { $('terr').textContent = t; }
  open(v) { const d = $('together'); if (v && !d.open) { d.showModal(); if (!this.active && !('ontouchstart' in window)) $('tname').focus(); } else if (!v && d.open) d.close(); this.refresh(); }
  async invite() { const u = new URL(location.pathname, location.origin); for (const [k, v] of Object.entries({ ...this.on.place.query, cung: 1 })) u.searchParams.set(k, v); const url = u.href, say = t => { for (const id of ['tnote', 'tnote2']) $(id).textContent = t; }; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: 'Vào cùng mình nhé', url }); return; } await navigator.clipboard.writeText(url); say('Đã chép link mời. Bạn gửi kèm mã vào phòng cho người kia nhé.'); } catch (e) { if (e?.name !== 'AbortError') say(url); } }
  joined() { this.active = true; document.body.classList.remove('nochat'); document.body.classList.add('together'); $('tin').hidden = true; $('tnow').hidden = false; this.open(false); $('cmdin').placeholder = 'Nhắn cho mọi người'; $('log').replaceChildren(); this.log(null, 'Bạn đã vào phòng. Bấm micro để nói chuyện, đứng gần nhau sẽ nghe rõ hơn.'); this.timer = setInterval(() => this.refresh(), 700); this.refresh(); }
  left(why) { this.active = false; clearInterval(this.timer); document.body.classList.remove('together'); $('tin').hidden = false; $('tnow').hidden = true; $('count').hidden = true; for (const id of [...this.tags.keys()]) this.tag(id, null); if (why) { this.err(why); this.open(true); } }
  notice(t) { if (this.active) this.log(null, t); }
  link(s) { if (s === 'reconnecting') this.log(null, 'Mất mạng, đang nối lại…'); else if (s === 'online') this.log(null, 'Đã nối lại.'); }
  /** Danh sách người trong phòng. */
  refresh() {
    if (!this.active) return; const l = this.on.list(), c = $('count'); c.hidden = false; c.textContent = l.length; const key = JSON.stringify([l, [...this.muted]]); if (key === this.key) return; this.key = key; const host = l.find(p => p.me)?.host;
    $('plist').replaceChildren(...l.map(p => { const r = el('li', {}, el('span', { textContent: p.name + (p.me ? ' (bạn)' : '') + (p.lead && this.on.lead ? ', chủ phòng' : '') + (p.on ? '' : ', đang mất mạng') }), el('em', { textContent: p.mic >= 2 ? 'Đang mở mic' : 'Tắt mic' })); if (!p.me) { const off = this.muted.has(p.id), b = el('button', { type: 'button', textContent: off ? 'Nghe lại' : 'Tắt tiếng' }); b.onclick = () => { off ? this.muted.delete(p.id) : this.muted.add(p.id); this.on.mute(p.id, !off); this.refresh(); }; r.append(b); if (host) { const k = el('button', { type: 'button', textContent: 'Mời ra' }); k.onclick = () => this.on.host('kick', p.id); r.append(k); } } return r; }));
    $('tcount').textContent = l.length === 1 ? 'Chưa có ai khác trong phòng' : `${l.length} người trong phòng`;
  }
  log(who, text) { const p = el('p', {}, ...(who ? [el('b', { textContent: who + ': ' })] : []), text); if (!who) p.className = 'sys'; $('log').append(p); while ($('log').children.length > 5) $('log').firstChild.remove(); setTimeout(() => p.remove(), who ? 16000 : 7000); }
  /** Tin nhắn: hiện ở nhật ký và bong bóng trên đầu người nói. */
  chat(who, text, id) { this.log(who ?? 'Bạn', text); const t = this.tags.get(id); if (t) { t.b.textContent = text; t.b.hidden = false; clearTimeout(t.t); t.t = setTimeout(() => { t.b.hidden = true; }, 7000); } }
  /** Lời nói trên đầu, không ghi vào khung trò chuyện. */
  bubble(id, text, s = 7) { const t = this.tags.get(id); if (t) { t.b.textContent = text; t.b.hidden = !s; clearTimeout(t.t); if (!s) return; t.t = setTimeout(() => { t.b.hidden = true; }, s * 1000); } }
  tag(id, s) {
    let t = this.tags.get(id); if (!s) { t?.e.remove(); this.tags.delete(id); return; } if (!t) { const b = el('q', { hidden: true }), n = el('span'), e = el('div', {}, b, n); $('tags').append(e); t = { e, b, n }; this.tags.set(id, t); }
    t.e.hidden = !s.on; if (s.on) t.e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-100%)`; const l = s.off ? `${s.name} (mất mạng)` : s.name; if (t.l !== l) t.n.textContent = t.l = l; t.n.className = s.talk ? 'talk' : s.mic ? 'mic' : '';
  }
}
