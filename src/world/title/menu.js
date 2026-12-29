// Màn hình chính Anime Multiverse: chỉ lo phần giao diện, không chứa logic của thế giới. Mọi việc đi qua các hàm trong `on`.
import { WORLDS, unlocked, canEnter } from './worlds.js';
import { ago } from './progress.js';

const $ = id => document.getElementById(id), svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = {
  new: svg('<path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/>'), go: svg('<path d="M19.500 12a7.500 7.500 0 11-2.200-5.300"/><path d="M19.800 3.500v4.300h-4.300"/>'), atlas: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 2.600 4 5.600 4 9s-1 6.400-4 9c-3-2.600-4-5.600-4-9s1-6.400 4-9z"/>'),
  set: svg('<path d="M10.300 3.500h3.400l.5 2.500 1.900 1.100 2.400-.8 1.700 2.900-1.900 1.700v2.200l1.900 1.700-1.700 2.900-2.400-.8-1.900 1.100-.5 2.500h-3.400l-.5-2.500-1.900-1.100-2.400.8-1.700-2.900 1.900-1.700v-2.200L3.800 9.200l1.700-2.900 2.400.8L9.800 6z"/><circle cx="12" cy="12" r="2.900"/>'), exit: svg('<path d="M10 4H5.500A1.500 1.500 0 004 5.500v13A1.500 1.500 0 005.500 20H10M9.500 12H20M16 7.500l4.500 4.500-4.500 4.500"/>'),
  note: svg('<path d="M9 17.500V5.500l10-2v12"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/><path class="no" d="M4 4l16 16"/>'), loud: svg('<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path class="yes" d="M15.500 9a4.200 4.200 0 010 6M18 6.500a8 8 0 010 11"/><path class="no" d="M16 9.500l5 5M21 9.500l-5 5"/>'), full: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M4 4l5.500 5.500M20 4l-5.500 5.500M20 20l-5.500-5.500M4 20l5.500-5.500"/>'),
  lock: svg('<rect x="5" y="10.500" width="14" height="9.500" rx="2" fill="currentColor"/><path d="M8 10.500V7.500a4 4 0 018 0v3"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), left: svg('<path d="M15 4l-8 8 8 8"/>'), right: svg('<path d="M9 4l8 8-8 8"/>'),
};
const art = w => `./the-gioi/tranh/${w.art}.webp`, wait = ms => new Promise(r => setTimeout(r, ms));

/** Chỗ các nút đã vẽ sẵn trong tranh, theo điểm ảnh của tranh 1672 x 941: [việc, tên, x, y, rộng, cao]. */
const DRAWN = [['new', 'New Journey', 990, 345, 372, 70], ['go', 'Continue Journey', 1003, 429, 346, 58], ['atlas', 'World Atlas', 1003, 494, 342, 66], ['set', 'Settings', 1003, 569, 326, 55], ['exit', 'Exit', 1003, 631, 306, 54]], ROUND = [['music', 'Bật tắt nhạc', 1505], ['sound', 'Bật tắt âm thanh', 1566], ['full', 'Toàn màn hình', 1625]], CARDS = [[105, 259], [388, 282], [691, 287], [1000, 282], [1308, 262]];
const at = (x, y, w, h) => `style="left:${x / 16.72}%;top:${y / 9.41}%;width:${w / 16.72}%;height:${h / 9.41}%"`;
export class Title {
  constructor() {
    this.root = $('title'); this.on = null; this.open = false; this.busy = false; const item = (id, l, s, x = '') => `<button type="button" class="it ${id === 'new' ? 'main' : ''}" data-do="${id}"><i>${IC[id]}</i><span><b>${l}</b><small id="t-${id}">${s}</small></span>${x}</button>`;
    const ui = this.ui = document.createElement('div'); ui.id = 'tui'; ui.hidden = true;
    ui.innerHTML = `<div class="hot">${DRAWN.map(([k, l, ...b]) => `<button type="button" class="hb" data-do="${k}" aria-label="${l}" ${at(...b)}></button>`).join('')}${ROUND.map(([k, l, x]) => `<button type="button" class="ho" data-do="${k}" aria-label="${l}" title="${l}" ${at(x - 24, 19, 48, 48)}></button>`).join('')}${WORLDS.map((w, i) => `<button type="button" class="hc" data-world="${w.id}" aria-label="${w.name}, ${w.sub}, ${w.open ? 'đã mở' : 'chưa mở'}" ${at(CARDS[i][0], 699, CARDS[i][1], 158)}></button>`).join('')}<button type="button" class="ha" data-roll="-1" aria-label="Thế giới trước" ${at(28, 742, 46, 64)}></button><button type="button" class="ha" data-roll="1" aria-label="Thế giới sau" ${at(1600, 742, 46, 64)}></button></div>
      <div class="me"><img src="./the-gioi/tranh/mat.webp" alt="" width="94" height="94"><b>Player: Sỹ Hiệp</b></div>
      <div class="rb"><button type="button" data-do="music" aria-label="Bật tắt nhạc" title="Nhạc">${IC.note}</button><button type="button" data-do="sound" aria-label="Bật tắt âm thanh" title="Âm thanh">${IC.loud}</button><button type="button" data-do="full" aria-label="Toàn màn hình" title="Toàn màn hình">${IC.full}</button></div>
      <nav class="mn" aria-label="Màn hình chính">${item('new', 'New Journey', 'Bắt đầu ở bãi biển')}${item('go', 'Continue Journey', 'Chưa có hành trình nào')}${item('atlas', 'World Atlas', `Đã mở ${unlocked()}/${WORLDS.length} thế giới`, `<em>${IC.right}</em>`)}${item('set', 'Settings', 'Âm thanh, nhạc, đồ họa')}${item('exit', 'Exit', 'Nghỉ một lát')}</nav>
      <p class="ft">Let's begin the next chapter... ♡</p>
      <p id="tip" role="status"></p>
      <section id="atlas" role="dialog" aria-modal="true" aria-labelledby="atl" hidden><header><h2 id="atl">World Atlas</h2><p>Mỗi thế giới là một chương mới. Hiện đã mở ${unlocked()} trên ${WORLDS.length}.</p><button type="button" data-do="shut" aria-label="Đóng World Atlas">${IC.x}</button></header><div class="big">${WORLDS.map((w, i) => `<article data-id="${w.id}" class="${w.open ? '' : 'shut'}"><div><img src="${art(w)}" alt="Tranh ${w.name}" width="480" height="288" loading="lazy" decoding="async"><em>${w.here ? 'Current World' : w.open ? 'Unlocked' : `${IC.lock} Locked`}</em></div><h3>${i + 1}. ${w.name}</h3><h4>${w.sub}</h4><p>${w.vi}</p><button type="button" data-enter="${w.id}" ${w.open ? '' : 'disabled'}>${w.open ? 'Vào thế giới này' : 'Chưa mở'}</button></article>`).join('')}</div></section>
      <section id="bye" role="dialog" aria-modal="true" aria-labelledby="byt" hidden><div><h2 id="byt">Hẹn gặp lại!</h2><p>Hành trình đã được lưu trong trình duyệt này. Bạn có thể đóng thẻ, lần sau chọn Continue Journey để đi tiếp.</p><button type="button" class="pri" data-do="stay">Ở lại chơi tiếp</button><a href="./">Về trang Studio</a></div></section>`;
    this.root.append(ui); this.wipe0 = $('wipe');
    ui.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || this.busy) return; if (b.dataset.roll) { this.on?.sfx('tap'); const l = [...ui.querySelectorAll('.hc')], i = l.indexOf(document.activeElement), d = +b.dataset.roll; this.pick = ((i < 0 ? this.pick ?? (d > 0 ? -1 : 0) : i) + d + l.length) % l.length; l[this.pick].focus({ focusVisible: true }); return; } if (b.dataset.world) { this.atlas(b.dataset.world); return; } if (b.dataset.enter) { if (canEnter(b.dataset.enter)) this.do(this.on.saved() ? 'go' : 'new'); return; } if (b.dataset.do) this.do(b.dataset.do); });
    ui.addEventListener('pointerover', e => { const b = e.target.closest('.it, .hb, .hc'); if (e.pointerType === 'mouse' && b && !b.disabled && b !== this.over) this.on?.sfx('hover'); this.over = b; });
    addEventListener('keydown', e => { if (!this.open || this.busy) return; const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && this.modal === null && $('panel').hidden) { const l = [...ui.querySelectorAll('.it:not(:disabled), .hb:not(:disabled)')].filter(b => b.offsetParent), i = l.indexOf(document.activeElement); l[i < 0 ? 0 : (i + d + l.length) % l.length].focus(); this.on?.sfx('hover'); e.preventDefault(); } if (e.key === 'Tab' && this.modal) { const l = [...$(this.modal).querySelectorAll('button:not(:disabled), a')], at = l.indexOf(document.activeElement); if (e.shiftKey ? at <= 0 : at === l.length - 1) { l[e.shiftKey ? l.length - 1 : 0].focus(); e.preventDefault(); } } });
    addEventListener('keydown', e => { if (this.open && e.key === 'Escape' && this.modal) this.close(); });
  }
  /** Lời báo ngắn, tự ẩn, để không phải vẽ gì lên tranh. */
  tip(t) { const e = $('tip'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tipT); this.tipT = setTimeout(() => e.classList.remove('on'), 2400); }
  get modal() { return !$('atlas').hidden ? 'atlas' : !$('bye').hidden ? 'bye' : null; }
  async do(k) {
    const on = this.on; if (!on || this.busy) return; on.sfx(k === 'new' || k === 'go' ? 'start' : k === 'shut' || k === 'stay' ? 'back' : 'tap');
    if (k === 'go' && !on.saved()) { this.tip('Chưa có hành trình nào. Chọn New Journey để bắt đầu.'); return; }
    if (k === 'new' || k === 'go') { this.busy = true; try { this.close(true); await on.enter(k); } finally { this.busy = false; } }
    else if (k === 'atlas') this.atlas(); else if (k === 'shut' || k === 'stay') this.close(); else if (k === 'exit') { $('bye').hidden = false; $('bye').querySelector('button').focus(); on.rest(true); } else if (k === 'set') on.settings(); else { on[k]?.(); const st = on.state(); if (k === 'music') this.tip(st.music ? 'Đã bật nhạc' : 'Đã tắt nhạc'); if (k === 'sound') this.tip(st.sound ? 'Đã bật âm thanh' : 'Đã tắt âm thanh'); }
    this.paint();
  }
  atlas(id) { this.on?.sfx('tap'); this.on?.quiet(); $('atlas').hidden = false; const a = id && $('atlas').querySelector(`[data-id="${id}"]`); if (a) { a.scrollIntoView({ block: 'nearest', inline: 'center' }); a.classList.remove('hey'); void a.offsetWidth; a.classList.add('hey'); } $('atlas').querySelector('[data-do]').focus({ preventScroll: true }); }
  close(silent) { const m = this.modal; if (!m) return; $(m).hidden = true; if (m === 'bye') this.on.rest(false); if (!silent) [...this.ui.querySelectorAll(`[data-do="${m === 'bye' ? 'exit' : 'atlas'}"]`)].find(b => b.offsetParent)?.focus(); }
  /** Cập nhật những chỗ phụ thuộc trạng thái: có tiến trình chưa, cấp độ, nhạc, âm thanh. */
  paint() {
    if (!this.on) return; const s = this.on.saved(), st = this.on.state(), q = (k, f) => this.ui.querySelectorAll(`[data-do="${k}"]`).forEach(f); q('go', b => { b.setAttribute('aria-disabled', !s); }); $('t-go').textContent = s ? `${s.place || 'Hòn đảo'}, ${ago(s.at)}` : 'Chưa có hành trình nào';
    q('music', b => b.setAttribute('aria-pressed', st.music)); q('sound', b => b.setAttribute('aria-pressed', st.sound)); q('full', b => { b.hidden = !document.fullscreenEnabled; });
  }
  /** Cảnh 3D đã sẵn sàng phía sau thì bật các nút. */
  show(on) { this.on = on ?? this.on; this.open = true; this.root.hidden = false; document.body.classList.add('title'); this.root.classList.add('live'); this.ui.hidden = false; this.root.classList.remove('in'); void this.root.offsetWidth; this.root.classList.add('in'); this.paint(); this.timer ??= setInterval(() => this.open && !document.hidden && this.paint(), 5000); document.activeElement?.blur?.(); }
  hide() { this.open = false; this.root.hidden = true; document.body.classList.remove('title'); }
  /** Chuyển cảnh mềm: màn sương hồng phủ lên, đổi cảnh ở dưới, rồi tan ra. */
  async wipe(work) { const w = this.wipe0; w.hidden = false; void w.offsetWidth; w.classList.add('on'); await wait(480); try { await work(); await wait(160); } finally { w.classList.remove('on'); setTimeout(() => { if (!w.classList.contains('on')) w.hidden = true; }, 900); } }
}
