// Bảng nút của thế giới: Biểu cảm, Góc nhìn, Nhân vật, Cư dân, Cài đặt. Đi tới nơi khác thì chọn trong danh sách ở đầu trang Cài đặt hoặc chạm thẳng vào bản đồ.
import { CAST } from '../ui/Together.js';
import { WEAR, COLORS, SHIRTS, SKIRTS } from '../character/Wardrobe.js';
import { HABITS, HOMES } from './life/cast.js';
import { TRAIT_NAMES } from './life/minds.js';
import { PEOPLE, nameOf } from '../character/Costume.js';
import { LEVELS, SOUNDS } from './ambience.js';
import { SLOTS } from './music.js';
import { SPOTS } from './spots.js';

const $ = id => document.getElementById(id);
const IC = {
  fly: '<path d="M21 3L3 10.500l6.500 3 3 6.500z"/><path d="M21 3L9.500 13.500"/>',
  home: '<path d="M3.500 11L12 4l8.500 7M6 9.500V20h12V9.500"/><path d="M10 20v-5.500h4V20"/>',
  view: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', char: '<path d="M9 4l3 2 3-2 5 3-2 4-2-1v10H8V10l-2 1-2-4z"/>',
  shot: '<path d="M4 8h3.500l1.700-2.700h5.600L16.500 8H20a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.400"/>',
  set: '<path d="M10.300 3.500h3.400l.5 2.500 1.900 1.100 2.400-.8 1.700 2.900-1.900 1.700v2.200l1.900 1.700-1.700 2.900-2.400-.8-1.900 1.100-.5 2.500h-3.400l-.5-2.500-1.900-1.100-2.400.8-1.700-2.900 1.900-1.700v-2.200L3.800 9.200l1.700-2.900 2.400.8L9.800 6z"/><circle cx="12" cy="12" r="2.900"/>',
};
export const TABS = [['face', 'Biểu cảm'], ['view', 'Góc nhìn'], ['char', 'Nhân vật'], ['folk', 'Cư dân'], ['set', 'Cài đặt']];
/** Nút mở bảng nằm trong lưới ở đầu trang Cài đặt; `shot` chụp ảnh ngay, `fly` bay lên cao ngay, không mở bảng. */
const BAR = [['home', 'Màn hình chính'], ['fly', 'Bay ngắm'], ['view', 'Góc nhìn'], ['shot', 'Chụp ảnh'], ['char', 'Nhân vật']];
export const VIEWS = [['back', 'Phía sau'], ['front', 'Chính diện'], ['threeq', 'Góc 3/4'], ['portrait', 'Cận mặt'], ['wide', 'Bao quát'], ['first', 'Mắt nhân vật']];
const FACES = [['smile', 'Mỉm cười', '🙂'], ['joy', 'Cười tươi', '😄'], ['neutral', 'Tự nhiên', '😌'], ['surprise', 'Ngạc nhiên', '😮'], ['sad', 'Buồn', '😢'], ['serious', 'Nghiêm túc', '😠']];
const FIT = ['hair', 'top', 'bottom', 'glasses', 'bow', 'hairC', 'topC', 'frameC', 'shirt', 'skirt'];

/** Bảng chỉ phát sự kiện qua `on[k](v)`; không chứa logic của thế giới. */
export class Panel {
  constructor(on, { times, lite }) {
    this.on = on; this.open = null; const B = (k, v, l) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="false">${l}</button>`, G = (k, a) => `<div class="g">${a.map(([v, l]) => B(k, v, l)).join('')}</div>`;
    const SW = (k, n, a) => `<div class="sw"><span>${n}</span>${a.map(([c, l]) => `<button type="button" data-k="${k}" data-v="${c}" aria-label="${n} ${l}" title="${l}" aria-pressed="false" style="background:${c}"></button>`).join('')}</div>`, S = (id, h) => `<section data-s="${id}" hidden>${h}</section>`;
    const face = n => ({ Ngọc: 'ngoc', Hân: 'han' }[n] ?? n.toLowerCase());
    $('pages').innerHTML = S('face', `<div class="mv f3">${FACES.map(([v, l, i]) => `<button type="button" data-k="face" data-v="${v}" aria-pressed="false"><i aria-hidden="true">${i}</i>${l}</button>`).join('')}</div><p class="hint">Nét mặt giữ nguyên cho tới khi bạn chọn nét khác. Đổi góc nhìn sang Chính diện để thấy rõ.</p>`)
      + S('view', `<h3>Máy quay</h3>${G('view', VIEWS)}<h3>Khoảng cách</h3>${G('dist', [['2.4', 'Gần'], ['4.5', 'Vừa'], ['8', 'Xa'], ['14', 'Rất xa']])}<h3>Thời điểm trong ngày</h3>${G('time', [...Object.entries(times).map(([k, t]) => [k, t.name]), ['auto', 'Tự trôi theo ngày']])}<p class="hint">Tự trôi: sáng, trưa, chiều, tối nối nhau theo ngày của làng, khoảng 29 phút một ngày. Dùng khi chơi một mình.</p>`)
      + S('char', `<h3>Chọn nhân vật</h3><div class="cast">${CAST.map(([n]) => `<button type="button" data-k="cast" data-v="${n}" aria-pressed="false"><img src="./textures/nguoi/${face(n)}.webp" alt="" width="96" height="120" loading="lazy"><span>${n}</span></button>`).join('')}</div><p class="hint" id="wearhint" aria-live="polite"></p><div class="fit"><h3>Kiểu tóc</h3>${G('hair', WEAR.hair)}${SW('hairC', 'Màu tóc', COLORS.hairC)}<h3>Áo</h3>${G('top', WEAR.top)}${SW('shirt', 'Sơ mi', SHIRTS)}${SW('topC', 'Áo len', COLORS.topC)}${G('bow', WEAR.bow)}<h3>Váy</h3>${G('bottom', WEAR.bottom)}${SW('skirt', 'Màu', SKIRTS)}<h3>Kính</h3>${G('glasses', WEAR.glasses)}${SW('frameC', 'Gọng', COLORS.frameC)}</div>`)
      + S('folk', `<h3>Cư dân trong thế giới</h3>${G('people', [[0, 'Tắt'], [20, '20'], [35, '35'], [60, 'Cả làng'], [100, '100']])}<label class="rng"><span>Số người</span><input type="range" id="tnum" min="1" max="100" step="1"><output id="tnumv"></output></label><p class="hint">Thêm người không phải tải thêm dữ liệu. Máy chỉ vẽ những người ở gần, người ở xa vẫn sống trong mô phỏng. Máy giật thì giảm bớt.</p><details id="mk"><summary>Tạo người mới</summary><form id="mkf"></form></details><div class="g" id="mine"></div><div id="town" hidden><p class="hint" id="tstat"></p><div id="vtale"><h3>Cốt truyện: Đêm đèn sáng</h3><p class="hint"></p><button type="button" class="wide"></button></div><div id="vil"><h3 id="vday"></h3><ul id="vfeed"></ul></div><h3>Ai thân với ai</h3><canvas id="tnet" width="624" height="480" role="img" aria-label="Mạng bạn bè: nét càng đậm càng thân"></canvas><p class="hint">Mỗi vòng tròn là một người. Nét càng đậm thì hai người càng thân. Chạm một người bên dưới để tới xem.</p><ul id="tlist"></ul></div><p class="hint" id="tnote">Cư dân tự quyết định đi đâu, làm gì theo tính cách, tuổi tác, nhu cầu và bạn bè của từng người.</p>`)
      + S('set', `<h3>Hiển thị</h3><div class="g">${B('map', 1, 'Bản đồ nhỏ')}<span class="desk">${B('help', 1, 'Hướng dẫn phím')}</span></div><h3>Âm lượng môi trường</h3>${G('sound', LEVELS)}<h3>Nhạc ở biển và đường đèo</h3><div class="g">${B('music', 1, 'Bật nhạc')}</div><h3>Âm lượng nhạc</h3>${G('mvol', LEVELS.slice(1))}<div id="songs">${Object.entries(SLOTS).map(([k, [n, at]]) => `<p class="hint" data-song="${k}">Ở ${at}: <b>${n}</b></p><div class="g"><label class="pick">Chọn bài của bạn<input type="file" accept="audio/*" data-file="${k}"></label><button type="button" data-clear="${k}" hidden>Dùng lại bản có sẵn</button></div>`).join('')}</div><p class="hint" id="songhint" role="status">Hai bản có sẵn được viết riêng cho thế giới này. Muốn nghe bài khác, ví dụ nhạc phim Suzume trên đường đèo, bạn chọn tệp nhạc mình có: tệp chỉ lưu trong trình duyệt này, không gửi lên mạng. Phim có bản quyền nên trang không kèm sẵn.</p><h3>Bật tắt từng tiếng</h3>${G('layer', SOUNDS.map(s => [s[0], s[1]]))}<p class="hint" id="sndhint"></p><h3>Đồ họa</h3>${G('quality', [['full', 'Đẹp'], ['lite', 'Nhẹ']])}<p class="hint">Đổi mức đồ họa thì trang tải lại. Máy giật hoặc nóng thì chọn Nhẹ.</p><h3 class="desk">Phím tắt</h3><p class="hint desk">W A S D: đi. Shift: chạy. Phím cách: nhảy. 1 đến 9: động tác. E: mở cửa, ngồi ghế. V: mắt nhân vật. F: bay ngắm toàn cảnh. M: mở bản đồ.</p>`);
    const home = $('pages').querySelector('[data-s="set"]'); home.prepend(...$('home').children);
    $('folk').insertAdjacentHTML('beforebegin', BAR.map(([v, l]) => `<button type="button" ${v === 'shot' ? 'id="snap"' : v === 'home' ? 'id="tohome"' : v === 'fly' ? 'id="fly" aria-pressed="false"' : `data-tab="${v}" aria-expanded="false" aria-controls="panel"`}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[v]}</svg><b>${l}</b></button>`).join(''));
    // bấm xong việc nào cần thấy cảnh thì cất bảng đi
    for (const id of ['people', 'dchat', 'snap', 'fly', 'tohome']) $(id).addEventListener('click', () => this.tab(null));
    for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => this.tab(this.open === b.dataset.tab ? null : b.dataset.tab); $('snap').onclick = () => on.shot(); $('fly').onclick = () => on.fly(); $('tohome').onclick = () => on.home(); $('places').innerHTML = SPOTS.map(s => `<button type="button" data-go="${s.id}"><svg viewBox="0 0 24 24" aria-hidden="true">${s.ic}</svg>${s.name}</button>`).join(''); $('places').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { this.tab(null); on.go(b.dataset.go); } }; $('hideui').onclick = () => this.bare(true); $('full').hidden = !document.fullscreenEnabled; $('full').onclick = () => on.full(); $('pback').onclick = () => this.tab('set'); $('miclive').onclick = () => $('mic').click(); $('dchat').onclick = () => on.chat(); $('pclose').onclick = () => this.tab(null); $('show').onclick = () => this.bare(false);
    $('panel').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, v = b.dataset.v; if (FIT.includes(k)) on.wear({ [k]: v }); else if (k === 'cast') on.cast(CAST.find(c => c[0] === v)[1]); else on[k](v); }); $('tlist').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) on.visit(b.dataset.id); });
    $('songs').addEventListener('change', e => { const k = e.target.dataset.file; if (k && e.target.files[0]) { on.song(k, e.target.files[0]); e.target.value = ''; } }); $('songs').addEventListener('click', e => { const k = e.target.dataset.clear; if (k) on.song(k, null); });
    this.maker(); $('tnum').oninput = () => { $('tnumv').textContent = $('tnum').value; }; $('tnum').onchange = () => on.people($('tnum').value);
    this.press('quality', lite ? 'lite' : 'full'); this.press('map', 1); this.press('help', 1);
  }
  songs(m) { for (const [k, [n]] of Object.entries(SLOTS)) { $('songs').querySelector(`[data-song="${k}"] b`).textContent = m.own[k]?.name ?? n; $('songs').querySelector(`[data-clear="${k}"]`).hidden = !m.own[k]; } }
  songHint(t) { $('songhint').textContent = t; }
  get phone() { return matchMedia('(max-width: 700px), (max-height: 520px)').matches; }
  tab(name) {
    const was = this.open; this.open = name; $('panel').hidden = !name; $('pback').hidden = !name || name === 'set'; $('panel').classList.toggle('home', name === 'set'); document.body.classList.toggle('sheet', !!name); $('ptitle').textContent = TABS.find(t => t[0] === name)?.[1] ?? '';
    for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-expanded', b.dataset.tab === name); for (const p of $('pages').children) p.hidden = p.dataset.s !== name; $('pages').scrollTop = 0; if (was !== name) this.on.tab(name, was);
  }
  /** Tô sáng lựa chọn đang dùng; v là null thì bỏ hết. */
  press(k, v) { for (const b of document.querySelectorAll(`#panel [data-k="${k}"]`)) b.setAttribute('aria-pressed', v !== null && b.dataset.v === String(v)); }
  /** Hiện đúng bộ đồ đang mặc. Ngọc và Hân có bộ riêng nên ẩn phần thay từng món. */
  wearing(w) {
    for (const k of FIT) this.press(k, w[k]); this.press('cast', CAST.find(([, c]) => Object.entries(c).every(([k, v]) => w[k] === v))?.[0] ?? null); document.body.classList.toggle('ownwear', w.who !== 'linh');
    { const n = CAST.find(([, c]) => Object.entries(c).every(([k, v]) => w[k] === v))?.[0] ?? { ngoc: 'Ngọc', han: 'Hân' }[w.who] ?? 'Linh'; $('face').src = `./textures/nguoi/${{ Ngọc: 'ngoc', Hân: 'han' }[n] ?? n.toLowerCase()}.webp`; }
    this.hint(w.who === 'linh' ? 'Đổi tóc, áo, váy, kính ở bên dưới.' : `${nameOf(w.who)} mặc bộ riêng: ${PEOPLE[w.who]?.note ?? ''}.`);
  }
  /** Mẫu tạo người: tên, tuổi, giới, dáng vẻ, nơi ở, thói quen, tính cách. */
  maker() {
    const f = $('mkf'), pick = (n, l, a) => `<label><span>${l}</span><select name="${n}">${a.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`, col = (n, l, v) => `<label><span>${l}</span><input type="color" name="${n}" value="${v}"></label>`;
    f.innerHTML = `<input type="hidden" name="id"><label><span>Tên</span><input name="name" maxlength="16" required autocomplete="off"></label><label><span>Tuổi</span><input name="years" type="number" min="5" max="95" value="25" required inputmode="numeric"></label>${pick('sex', 'Giới tính', [['f', 'Nữ'], ['m', 'Nam']])}${pick('hair', 'Tóc nữ', [['long', 'Dài'], ['bob', 'Ngắn'], ['pony', 'Buộc hai bên']])}${pick('zone', 'Nơi ở', Object.entries(HOMES).map(([k, h]) => [k, h[0]]))}${pick('habit', 'Thói quen', HABITS)}${col('hairC', 'Màu tóc', '#3a2a24')}${col('shirt', 'Màu áo', '#ffffff')}${col('skirt', 'Màu váy, quần', '#3b4a78')}${TRAIT_NAMES.map(([a, b], i) => `<label class="tr"><span>${a}</span><input type="range" name="p${i}" min="-1" max="1" step="0.1" value="0" aria-label="Từ ${a} đến ${b}"><span>${b}</span></label>`).join('')}<div class="g"><button type="submit">Lưu và cho vào thế giới</button><button type="button" id="mkx" hidden>Xóa người này</button></div>`;
    f.elements.zone.value = 'seaside'; f.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); this.on.folkEdit({ ...d, id: d.id || 'rieng-' + Date.now().toString(36), pers: TRAIT_NAMES.map((_, i) => +d['p' + i]) }); this.fill(null); };
    $('mkx').onclick = () => { this.on.folkEdit({ id: f.elements.id.value }, true); this.fill(null); }; $('mine').onclick = e => { const b = e.target.closest('button'); if (b) this.fill(this.own.find(c => c.id === b.dataset.own)); };
  }
  fill(c) { const f = $('mkf'); f.reset(); f.elements.id.value = c?.id ?? ''; f.elements.zone.value = 'seaside'; $('mkx').hidden = !c; $('mk').open = !!c; $('mk').firstChild.textContent = c ? 'Sửa ' + c.name : 'Tạo người mới'; if (!c) return; for (const k of ['name', 'years', 'sex', 'hair', 'zone', 'habit', 'hairC', 'shirt', 'skirt']) if (c[k] !== undefined) f.elements[k].value = c[k]; c.pers?.forEach((v, i) => { f.elements['p' + i].value = v; }); }
  owns(l) { this.own = l; $('mine').replaceChildren(...l.map(c => { const b = document.createElement('button'); b.type = 'button'; b.dataset.own = c.id; b.textContent = 'Sửa ' + c.name; return b; })); }
  layers(off) { for (const b of document.querySelectorAll('#panel [data-k="layer"]')) b.setAttribute('aria-pressed', !off.has(b.dataset.v)); }
  /** Vẽ tình hình cộng đồng: con số, mạng bạn bè, danh sách. */
  town(P) {
    $('tnum').value = P.max; $('tnumv').textContent = P.max; const T = P.on && P.town?.block >= 0 ? P.town : null; $('town').hidden = !T; if (!T || this.open !== 'folk') return; const q = T.survey(), N = T.folk.length;
    $('tstat').textContent = `${q.pairs} cặp bạn thân. Nhóm bạn lớn nhất ${q.group} người. ${q.alone ? `${q.alone} người chưa thân với ai` : 'Ai cũng có bạn'}. Đông nhất: ${q.doing.slice(0, 3).map(([a, n]) => `${a} (${n})`).join(', ')}.`;
    { const T = P.talk?.tale, box = $('vtale'); box.hidden = !T; if (T) { box.querySelector('p').textContent = T.done ? 'Bạn đã kể xong câu chuyện này.' : `${P.talk.tale.s.tale.hide ? 'Đang tạm ẩn. ' : ''}Đã qua ${T.i} trên ${P.talk.steps} việc.`; const b = box.querySelector('button'); b.textContent = T.done ? 'Kể lại từ đầu' : T.s.tale.hide ? 'Tiếp tục' : 'Tạm ẩn chỉ dẫn'; b.onclick = () => { if (T.done) T.again(); else T.hide(!T.s.tale.hide); this.town(P); }; } }
    const V = P.story, W = V?.sum(); $('vil').hidden = !V; if (V) { $('vday').textContent = `${W.week}, ${W.off ? 'ngày nghỉ' : 'ngày đi học đi làm'} (ngày thứ ${W.day} của làng). Bạn có ${W.coins} xu, đã giúp ${W.helped} việc`; const l = V.s.feed.slice(0, 6).map(e => `${V.ago(e.t)}: ${e.text}`); $('vfeed').replaceChildren(...(l.length ? l : ['Chưa có chuyện gì mới.']).map(t => { const e = document.createElement('li'); e.textContent = t[0].toUpperCase() + t.slice(1); return e; })); }
    const g = $('tnet').getContext('2d'), at = i => { const a = i / N * 6.283 - 1.571; return [312 + Math.cos(a) * 225, 240 + Math.sin(a) * 178]; }; g.clearRect(0, 0, 624, 480); g.lineCap = 'round';
    for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { const r = T.rel[i][j]; if (r < 0.15) continue; g.strokeStyle = r > 0.3 ? `rgba(47,111,224,${Math.min(1, 0.25 + r)})` : 'rgba(120,130,160,.28)'; g.lineWidth = r > 0.3 ? 1.5 + r * 7 : 1.2; g.beginPath(); g.moveTo(...at(i)); g.lineTo(...at(j)); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; T.folk.forEach((f, i) => { const [x, y] = at(i); g.fillStyle = f.wear.skirt; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, N > 30 ? 7 : 12, 0, 7); g.fill(); g.stroke(); if (N > 30) return; const a = i / N * 6.283 - 1.571; g.fillStyle = '#1d2433'; g.font = '600 24px "Be Vietnam Pro", sans-serif'; g.fillText(f.name, x + Math.cos(a) * 44, y + Math.sin(a) * 31); });
    const rows = T.folk.map(f => [f.id, f.name, `${f.years} tuổi, ${f.role}, ${P.trait(f)}, thích ${HABITS.find(h => h[0] === f.habit)?.[1]}`, P.doing(f)]); const L = $('tlist'); if (L.children.length !== rows.length) L.innerHTML = rows.map(() => `<li><button type="button"><b></b><span></span><em></em></button></li>`).join(''); rows.forEach((r, i) => { const b = L.children[i].firstChild; if (b.dataset.id !== r[0]) { b.dataset.id = r[0]; b.children[0].textContent = r[1]; } b.children[1].textContent = r[2]; b.children[2].textContent = r[3]; });
  }
  hint(t) { $('wearhint').textContent = t; }
  bare(v) { if (v) this.tab(null); document.body.classList.toggle('bare', v); }
  /** Phần màn hình bị bảng che: [bên phải, bên dưới], px. */
  cover() { if (!this.open) return [0, 0]; const r = $('panel').getBoundingClientRect(); return r.width > innerWidth * 0.7 ? [0, Math.max(0, innerHeight - r.top - 80)] : [innerWidth - r.left, 0]; }
}
