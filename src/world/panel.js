// Bảng nút của thế giới, sắp theo mục như ở studio: Hành động, Đi tới, Góc nhìn, Nhân vật, Cài đặt.
import { CAST } from '../ui/Together.js';
import { WEAR, COLORS, SHIRTS, SKIRTS } from '../character/Wardrobe.js';
import { PEOPLE, nameOf } from '../character/Costume.js';
import { MOVES } from './moves.js';
import { LEVELS, SOUNDS } from './ambience.js';

const $ = id => document.getElementById(id);
const IC = {
  act: '<circle cx="13" cy="4.5" r="2"/><path d="M6 11l4-3 4 1 2 4 3 1M10 8l-1 6 4 3 1 5M9 14l-3 7"/>', go: '<path d="M12 21s7-6.200 7-11.500A7 7 0 005 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  view: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>', char: '<path d="M9 4l3 2 3-2 5 3-2 4-2-1v10H8V10l-2 1-2-4z"/>',
  folk: '<circle cx="12" cy="6.500" r="2.800"/><circle cx="5.500" cy="9.500" r="2"/><circle cx="18.500" cy="9.500" r="2"/><path d="M7 19c0-4 2-6.500 5-6.500s5 2.500 5 6.500M2.500 18c0-2.800 1-4.500 3-4.500M21.500 18c0-2.800-1-4.500-3-4.500"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
};
export const TABS = [['act', 'Hành động'], ['go', 'Đi tới'], ['view', 'Góc nhìn'], ['char', 'Nhân vật'], ['folk', 'Cư dân'], ['set', 'Cài đặt']];
export const VIEWS = [['back', 'Phía sau'], ['front', 'Chính diện'], ['threeq', 'Góc 3/4'], ['portrait', 'Cận mặt'], ['wide', 'Bao quát'], ['first', 'Mắt nhân vật']];
const FACES = [['smile', 'Mỉm cười'], ['joy', 'Cười tươi'], ['neutral', 'Tự nhiên'], ['surprise', 'Ngạc nhiên'], ['sad', 'Buồn'], ['serious', 'Nghiêm túc']];
const FIT = ['hair', 'top', 'bottom', 'glasses', 'bow', 'hairC', 'topC', 'frameC', 'shirt', 'skirt'];

/** Bảng chỉ phát sự kiện qua `on[k](v)`; không chứa logic của thế giới. */
export class Panel {
  constructor(on, { places, times, lite }) {
    this.on = on; this.open = null; const B = (k, v, l) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="false">${l}</button>`, G = (k, a) => `<div class="g">${a.map(([v, l]) => B(k, v, l)).join('')}</div>`;
    const SW = (k, n, a) => `<div class="sw"><span>${n}</span>${a.map(([c, l]) => `<button type="button" data-k="${k}" data-v="${c}" aria-label="${n} ${l}" title="${l}" aria-pressed="false" style="background:${c}"></button>`).join('')}</div>`, S = (id, h) => `<section data-s="${id}" hidden>${h}</section>`;
    const face = n => ({ Ngọc: 'ngoc', Hân: 'han' }[n] ?? n.toLowerCase());
    $('pages').innerHTML = S('act', `<h3>Động tác</h3><div class="mv">${MOVES.map(([c, n, i], k) => `<button type="button" data-k="move" data-v="${c}"><i aria-hidden="true">${i}</i>${k < 9 ? `<kbd>${k + 1}</kbd>` : ''}${n}</button>`).join('')}</div><h3>Di chuyển</h3><div class="g">${B('jump', 1, 'Nhảy')}${B('run', 1, 'Luôn chạy')}${B('stand', 1, 'Đứng lên')}</div><p class="hint">Đứng cạnh ghế dài thì có nút Ngồi nghỉ. Bước đi là thôi động tác đang diễn.</p>`)
      + S('go', `<h3>Ngắm núi Phú Sĩ</h3>${G('go', places.map((p, i) => [i, p[0], p[4]]).filter(p => p[2]))}<h3>Các khu trong thế giới</h3>${G('go', places.map((p, i) => [i, p[0], p[4]]).filter(p => !p[2]))}`)
      + S('view', `<h3>Máy quay</h3>${G('view', VIEWS)}<h3>Khoảng cách</h3>${G('dist', [['2.4', 'Gần'], ['4.5', 'Vừa'], ['8', 'Xa'], ['14', 'Rất xa']])}<h3>Thời điểm trong ngày</h3>${G('time', Object.entries(times).map(([k, t]) => [k, t.name]))}`)
      + S('char', `<h3>Chọn nhân vật</h3><div class="cast">${CAST.map(([n]) => `<button type="button" data-k="cast" data-v="${n}" aria-pressed="false"><img src="./textures/nguoi/${face(n)}.webp" alt="" width="96" height="120" loading="lazy"><span>${n}</span></button>`).join('')}</div><p class="hint" id="wearhint" aria-live="polite"></p><h3>Biểu cảm</h3>${G('face', FACES)}<div class="fit"><h3>Kiểu tóc</h3>${G('hair', WEAR.hair)}${SW('hairC', 'Màu tóc', COLORS.hairC)}<h3>Áo</h3>${G('top', WEAR.top)}${SW('shirt', 'Sơ mi', SHIRTS)}${SW('topC', 'Áo len', COLORS.topC)}${G('bow', WEAR.bow)}<h3>Váy</h3>${G('bottom', WEAR.bottom)}${SW('skirt', 'Màu', SKIRTS)}<h3>Kính</h3>${G('glasses', WEAR.glasses)}${SW('frameC', 'Gọng', COLORS.frameC)}</div>`)
      + S('folk', `<h3>Cư dân trong thế giới</h3>${G('people', [[0, 'Tắt'], [10, '10 người'], [20, '20 người']])}<div id="town" hidden><p class="hint" id="tstat"></p><h3>Ai thân với ai</h3><canvas id="tnet" width="624" height="480" role="img" aria-label="Mạng bạn bè: nét càng đậm càng thân"></canvas><p class="hint">Mỗi vòng tròn là một người. Nét càng đậm thì hai người càng thân. Chạm một người bên dưới để tới xem.</p><ul id="tlist"></ul></div><p class="hint" id="tnote">Cư dân tự quyết định đi đâu, làm gì theo tính cách, tuổi tác, nhu cầu và bạn bè của từng người.</p>`)
      + S('set', `<h3>Hiển thị</h3><div class="g">${B('map', 1, 'Bản đồ nhỏ')}<span class="desk">${B('help', 1, 'Hướng dẫn phím')}</span>${B('bare', 1, 'Ẩn hết nút')}${document.fullscreenEnabled ? B('full', 1, 'Toàn màn hình') : ''}</div><h3>Âm lượng môi trường</h3>${G('sound', LEVELS)}<h3>Bật tắt từng tiếng</h3>${G('layer', SOUNDS.map(s => [s[0], s[1]]))}<p class="hint" id="sndhint"></p><h3>Đồ họa</h3>${G('quality', [['full', 'Đẹp'], ['lite', 'Nhẹ']])}<p class="hint">Đổi mức đồ họa thì trang tải lại. Máy giật hoặc nóng thì chọn Nhẹ.</p><h3 class="desk">Phím tắt</h3><p class="hint desk">W A S D: đi. Shift: chạy. Phím cách: nhảy. 1 đến 9: động tác. E: mở cửa, ngồi ghế. V: mắt nhân vật.</p>`);
    $('bar').innerHTML = TABS.map(([v, l]) => `<button type="button" data-tab="${v}" aria-expanded="false" aria-controls="panel"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[v]}</svg><span>${l}</span></button>`).join('');
    $('bar').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) this.tab(this.open === b.dataset.tab ? null : b.dataset.tab); }; $('pclose').onclick = () => this.tab(null); $('show').onclick = () => this.bare(false);
    $('panel').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, v = b.dataset.v; if (FIT.includes(k)) on.wear({ [k]: v }); else if (k === 'cast') on.cast(CAST.find(c => c[0] === v)[1]); else on[k](v); }); $('tlist').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) on.visit(b.dataset.id); });
    this.press('quality', lite ? 'lite' : 'full'); this.press('map', 1); this.press('help', 1);
  }
  get phone() { return matchMedia('(max-width: 700px), (max-height: 520px)').matches; }
  tab(name) {
    const was = this.open; this.open = name; $('panel').hidden = !name; document.body.classList.toggle('sheet', !!name); $('ptitle').textContent = TABS.find(t => t[0] === name)?.[1] ?? '';
    for (const b of $('bar').children) b.setAttribute('aria-expanded', b.dataset.tab === name); for (const p of $('pages').children) p.hidden = p.dataset.s !== name; $('pages').scrollTop = 0; if (was !== name) this.on.tab(name, was);
  }
  /** Tô sáng lựa chọn đang dùng; v là null thì bỏ hết. */
  press(k, v) { for (const b of document.querySelectorAll(`#panel [data-k="${k}"]`)) b.setAttribute('aria-pressed', v !== null && b.dataset.v === String(v)); }
  /** Hiện đúng bộ đồ đang mặc. Ngọc và Hân có bộ riêng nên ẩn phần thay từng món. */
  wearing(w) {
    for (const k of FIT) this.press(k, w[k]); this.press('cast', CAST.find(([, c]) => Object.entries(c).every(([k, v]) => w[k] === v))?.[0] ?? null); document.body.classList.toggle('ownwear', w.who !== 'linh');
    this.hint(w.who === 'linh' ? 'Đổi tóc, áo, váy, kính ở bên dưới.' : `${nameOf(w.who)} mặc bộ riêng: ${PEOPLE[w.who]?.note ?? ''}.`);
  }
  layers(off) { for (const b of document.querySelectorAll('#panel [data-k="layer"]')) b.setAttribute('aria-pressed', !off.has(b.dataset.v)); }
  /** Vẽ tình hình cộng đồng: con số, mạng bạn bè, danh sách. */
  town(P) {
    const T = P.on && P.town?.block >= 0 ? P.town : null; $('town').hidden = !T; if (!T || this.open !== 'folk') return; const q = T.survey(), N = T.folk.length;
    $('tstat').textContent = `${q.pairs} cặp bạn thân. Nhóm bạn lớn nhất ${q.group} người. ${q.alone ? `${q.alone} người chưa thân với ai` : 'Ai cũng có bạn'}. Đông nhất: ${q.doing.slice(0, 3).map(([a, n]) => `${a} (${n})`).join(', ')}.`;
    const g = $('tnet').getContext('2d'), at = i => { const a = i / N * 6.283 - 1.571; return [312 + Math.cos(a) * 225, 240 + Math.sin(a) * 178]; }; g.clearRect(0, 0, 624, 480); g.lineCap = 'round';
    for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { const r = T.rel[i][j]; if (r < 0.15) continue; g.strokeStyle = r > 0.3 ? `rgba(47,111,224,${Math.min(1, 0.25 + r)})` : 'rgba(120,130,160,.28)'; g.lineWidth = r > 0.3 ? 1.5 + r * 7 : 1.2; g.beginPath(); g.moveTo(...at(i)); g.lineTo(...at(j)); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; T.folk.forEach((f, i) => { const [x, y] = at(i); g.fillStyle = f.wear.skirt; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.stroke(); const a = i / N * 6.283 - 1.571; g.fillStyle = '#1d2433'; g.font = '600 24px "Be Vietnam Pro", sans-serif'; g.fillText(f.name, x + Math.cos(a) * 44, y + Math.sin(a) * 31); });
    const rows = T.folk.map(f => [f.id, f.name, `${f.years} tuổi, ${f.role}, ${P.trait(f)}`, P.doing(f)]); const L = $('tlist'); if (L.children.length !== rows.length) L.innerHTML = rows.map(r => `<li><button type="button" data-id="${r[0]}"><b>${r[1]}</b><span></span><em></em></button></li>`).join(''); rows.forEach((r, i) => { const b = L.children[i].firstChild; if (b.dataset.id !== r[0]) { b.dataset.id = r[0]; b.children[0].textContent = r[1]; } b.children[1].textContent = r[2]; b.children[2].textContent = r[3]; });
  }
  hint(t) { $('wearhint').textContent = t; }
  bare(v) { if (v) this.tab(null); document.body.classList.toggle('bare', v); }
  /** Phần màn hình bị bảng che: [bên phải, bên dưới], px. */
  cover() { if (!this.open) return [0, 0]; const r = $('panel').getBoundingClientRect(); return r.width > innerWidth * 0.7 ? [0, Math.max(0, innerHeight - r.top - 80)] : [innerWidth - r.left, 0]; }
}
