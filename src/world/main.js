// Trang thế giới: ghép cảnh, module, nhân vật, camera, điều khiển.
import * as THREE from 'three';
import { MASTER_WORLD_LAYOUT as W, toWorld, moduleById } from './layout.js';
import { groundHeight, barrier } from './terrain.js';
import { outdoorColliders, HOUSES, BUILDINGS, houseRect, CROWNS } from './props.js';
import { WorldNav } from './nav.js';
import { ModuleManager } from './manager.js';
import { buildScenery } from './scenery.js';
import { Sky, TIMES } from './sky.js';
import { Avatar, savedWear, saveWear } from './avatar.js';
import { Together } from '../ui/Together.js';
import { isSoftware } from '../core/Lite.js';
import { TOUCH, LITE, begin, finish, pause } from './quality.js';

const $ = id => document.getElementById(id), url = p => new URL(p, document.baseURI).href;
const WALK = 1.4, RUN = 3.2;
/** Điểm đến nhanh: [tên, x, z, hướng nhìn]. */
const PLACES = [
  ['Phòng ngủ', ...toWorld(moduleById('bedroom'), ...W.spawn.local), 0], ['Nhà bên biển', -21.8, 73.2, -2.2], ['Nhà chính', -80.8, -1.5, Math.PI - 0.35], ['Khu dân cư', -46, -8, Math.PI], ['Công viên', -62, 9, -0.75], ['Phố thương mại', -40, 20, Math.PI / 2],
  ['Trường học', 14, -12, Math.PI], ['Sân trường', -7, -12, Math.PI], ['Lớp học', 20.1, -52, Math.PI], ['Hội trường', -18.5, -51.6, Math.PI], ['Bãi đất trống', 17, -20, Math.PI / 2], ['Bờ sông', 37.5, 6, 0.3], ['Vườn hoa', 78, 13, 0], ['Đỉnh đồi rừng', 84.5, -34, 0.1],
  ['Điểm hẹn', 14, 9, 0], ['Lối ngắm biển', 14, 31, 0], ['Phố ven biển', -30, 53.5, -Math.PI / 2], ['Ga ven biển', 19.4, 61.2, 0.9], ['Bãi cát', -20, 73, -0.9], ['Bến cá', 66, 66, 0.35], ['Hải đăng', -84, 55, -0.35], ['Cánh cửa trên cát', -57, 65.5, 0],
];

export async function start() {
  const canvas = $('view'), say = t => { $('loadmsg').textContent = t; return pause(); };
  begin(); await say(LITE ? 'Đang mở bản nhẹ' : 'Đang chuẩn bị đồ họa');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: !LITE, powerPreference: 'high-performance' });
  const info = gl.getContext().getExtension('WEBGL_debug_renderer_info'), weak = isSoftware(info ? gl.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  let ratio = weak ? 0.6 : LITE ? 1 : Math.min(devicePixelRatio, TOUCH ? 1.3 : 2);
  gl.localClippingEnabled = true; gl.toneMapping = THREE.NeutralToneMapping; gl.shadowMap.enabled = !weak && !LITE; gl.shadowMap.type = TOUCH ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  let lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (lost) return; lost = true; gl.setAnimationLoop(null); // máy hết bộ nhớ đồ họa
    if (!LITE) { begin(); location.replace('?nhe=1'); } else { $('load').hidden = false; $('load').innerHTML = '<b>Máy hết bộ nhớ đồ họa</b><p>Đóng bớt thẻ trình duyệt rồi mở lại trang.</p>'; } });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.08, 2000);
  const size = () => { gl.setPixelRatio(ratio); gl.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 72 : 58; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();

  const sky = new Sky(scene, gl), scenery = await buildScenery(scene, { light: TOUCH || weak || LITE, say });
  let time = 'day';
  const nav = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: barrier });
  const out = outdoorColliders(); nav.setGroup('outdoor', out.boxes, out.slabs);
  const modules = new ModuleManager({ scene, nav, url });
  nav.stateOf = box => modules.stateOf(box);

  // ---- nhân vật đang chọn ở studio
  const actor = { x: 0, z: 0, y: 0, heading: 0 };
  await say('Đang tải nhân vật');
  const me = await Avatar.make(url), asset = me.asset; if (!(await me.wear(savedWear()))) await me.wear({}); scene.add(me.root);

  // ---- camera
  let yaw = 0, pitch = 0.22, dist = 4.5, first = false;
  const eye = new THREE.Vector3(), focus = new THREE.Vector3();
  const teleport = (x, z, h = 0) => { Object.assign(actor, { x, z, heading: h, y: nav.floorAt(x, z, 1e3) }); yaw = h; pitch = 0.22; };
  const bedroom = modules.get('bedroom');
  teleport(...PLACES[0].slice(1));
  sky.set(time); scenery.setTime(sky.t);
  await say('Đang tải phòng ngủ'); await modules.load(bedroom, () => sky.t);
  if (bedroom.status !== 'ready') throw new Error('Không tải được phòng ngủ');

  // ---- giao diện
  for (const [i, p] of PLACES.entries()) $('go').add(new Option(p[0], i));
  for (const [k, t] of Object.entries(TIMES)) $('time').add(new Option(t.name, k)); $('time').value = time;
  let net = null; const shared = {}; // cửa, đèn dùng chung khi đi cùng nhau
  const setTime = k => { time = k; sky.set(k); scenery.setTime(sky.t); modules.setTime(sky.t); };
  $('go').onchange = e => { const [, x, z, h] = PLACES[e.target.value]; teleport(x, z, h); net?.jump(); canvas.focus(); };
  $('time').onchange = e => { setTime(e.target.value); net?.share(); canvas.focus(); };
  $('cam').onclick = () => { first = !first; canvas.focus(); };
  $('map').onclick = () => $('map').classList.toggle('big');
  let near = null;
  const interact = () => { if (!near) return; if (!modules.interact(near, actor)) { $('where').textContent = 'Đang đứng chắn cửa, lùi ra một chút'; return; } shared[`${near.module.id}.${near.id}`] = near.on ? 0 : 1; net?.share(); };
  $('act').onclick = interact;

  // ---- đi chung: chỉ tải phần mạng khi người dùng vào phòng
  const together = new Together({ keep: (k, v) => { try { localStorage.setItem('a3cs-' + k, v); } catch { /* chế độ riêng tư */ } }, place: { text: 'Mọi người gặp nhau ở điểm hẹn trước cổng trường rồi cùng đi khắp chín khu. Gửi link mời kèm mã vào phòng cho bạn bè.', query: {} },
    list: () => net?.list() ?? [], leave: () => net?.leave(), mute: (id, off) => net.mute(id, off), host: (k, id) => net.hostAction(k, id),
    enter: async (o, wait) => {
      if (!net) { wait('Đang chuẩn bị…'); const { WorldOnline } = await import('./online.js'); net = new WorldOnline({ actor, me, nav, scene, url, space: 'world', getWear: () => me.packed,
        ch: { place: (x, z, h) => teleport(x, z, h), unstick() {} },
        getLayout: () => JSON.stringify({ v: 1, b: { time, s: shared }, a: [] }),
        onLayout: s => { try { const b = JSON.parse(s).b; if (TIMES[b.time] && b.time !== time) { setTime(b.time); $('time').value = b.time; } for (const [k, v] of Object.entries(b.s ?? {})) shared[k] = v ? 1 : 0; modules.sync(shared); } catch { /* bỏ qua chuỗi hỏng */ } },
        ui: { chat: (...a) => together.chat(...a), notice: t => together.notice(t), link: s => together.link(s), tag: (...a) => together.tag(...a), left: w => { micro(false); together.left(w); } } }); }
      if (o.wear) { if (!(await me.wear(o.wear))) return 'Chưa tải được nhân vật này, bạn thử lại nhé.'; saveWear(me.packed); }
      keys.clear(); const wrong = await net.enter(o, wait); if (!wrong) $('go').value = PLACES.findIndex(p => p[0] === 'Điểm hẹn'); return wrong;
    } });
  const micro = on => { $('mic').setAttribute('aria-pressed', on); $('mic').textContent = on ? 'Tắt mic' : 'Bật mic'; };
  $('mic').onclick = async () => { if (!net?.active) return; const r = await net.mic(!net.talking); micro(r === 'on'); if (r === 'denied') together.notice('Trình duyệt chưa cho dùng micro. Bạn bật quyền micro cho trang này nhé.'); if (r === 'no-device') together.notice('Không tìm thấy micro trên máy này.'); };
  $('chat').onsubmit = async e => { e.preventDefault(); const t = $('cmdin').value.trim(); if (!t || !net?.active) return canvas.focus(); $('cmdin').value = ''; const r = await net.chat(t); if (!r.ok) together.notice(r.code === 'RATE_LIMIT' ? 'Bạn nhắn hơi nhanh, chờ vài giây nhé.' : 'Chưa gửi được tin nhắn.'); if (!TOUCH) canvas.focus(); };

  // ---- điều khiển
  const keys = new Set(), MOVES = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', e => { if (/SELECT|INPUT/.test(e.target.tagName) || $('together').open) return; if (e.key === 'Enter' && net?.active && e.target === canvas) { keys.clear(); $('cmdin').focus(); e.preventDefault(); return; } if (MOVES[e.code] || e.key === 'Shift') { keys.add(e.code); e.preventDefault(); } if (e.code === 'KeyE') interact(); if (e.code === 'KeyV') first = !first; });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const pointers = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => { pointers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); canvas.focus(); pinch = 0; });
  const drop = e => { pointers.delete(e.pointerId); pinch = 0; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (pointers.size === 1) { yaw -= dx * 0.005; pitch = Math.min(1.25, Math.max(-0.6, pitch + dy * 0.004)); }
    else { const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) dist = Math.min(14, Math.max(1.4, dist * pinch / d)); pinch = d; }
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.min(14, Math.max(1.4, dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
  const stick = { x: 0, y: 0, id: null }, knob = $('stick').firstElementChild;
  const steer = e => { const r = $('stick').getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 44, y = (e.clientY - r.top - r.height / 2) / 44, n = Math.max(1, Math.hypot(x, y)); stick.x = x / n; stick.y = -y / n; knob.style.transform = `translate(${x / n * 34}px, ${y / n * 34}px)`; };
  $('stick').addEventListener('pointerdown', e => { stick.id = e.pointerId; $('stick').setPointerCapture(e.pointerId); steer(e); });
  $('stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) steer(e); });
  for (const t of ['pointerup', 'pointercancel']) $('stick').addEventListener(t, () => { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; });
  let running = false; $('run').onclick = () => { running = !running; $('run').setAttribute('aria-pressed', running); };

  // ---- bản đồ nhỏ
  const map = $('map').getContext('2d'), M = (() => { const b = W.bounds, k = Math.min(360 / (b.x[1] - b.x[0]), 300 / (b.z[1] - b.z[0])); return { k, x: v => 180 + v * k, z: v => 150 + (v - (b.z[0] + b.z[1]) / 2) * k }; })();
  const base = document.createElement('canvas'); base.width = 360; base.height = 300;
  {
    const g = base.getContext('2d'), rect = (r, c) => { g.fillStyle = c; g.fillRect(M.x(r.x[0]), M.z(r.z[0]), (r.x[1] - r.x[0]) * M.k, (r.z[1] - r.z[0]) * M.k); };
    g.fillStyle = '#e8f3dd'; g.fillRect(0, 0, 360, 300);
    const fill = { house: '#ffe3c2', residential: '#f3e4d3', park: '#cdeac2', shopping: '#ffd9cf', forest: '#a9d49a', school: '#e0e4f6', riverside: '#d9efd2', seaside: '#f6e8c4', flower: '#ffd6e6' };
    for (const z of W.zones) rect(z, fill[z.id]);
    g.fillStyle = '#86c9ec'; g.beginPath(); g.moveTo(M.x(W.bounds.x[0]), 300); // biển và sông
    for (let x = W.bounds.x[0]; x <= W.bounds.x[1]; x += 2) { let z = 60; while (z < W.bounds.z[1] && (groundHeight(x, z) > W.water.sea.level || Math.abs(x - 46) < 9 && z < 72)) z += 1; g.lineTo(M.x(x), M.z(z)); } g.lineTo(M.x(W.bounds.x[1]), 300); g.fill();
    g.strokeStyle = '#86c9ec'; g.lineWidth = 11 * M.k; g.beginPath(); for (let z = W.bounds.z[0]; z <= 76; z += 4) g.lineTo(M.x(W.water.river.center(z)), M.z(z)); g.stroke();
    g.strokeStyle = '#6f6a80'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(M.x(W.rail.x[0]), M.z(W.rail.z)); g.lineTo(M.x(W.rail.x[1]), M.z(W.rail.z)); g.stroke();
    const p = W.water.pond; g.fillStyle = '#9fd0ee'; g.beginPath(); g.ellipse(M.x(p.x), M.z(p.z), p.rx * M.k, p.rz * M.k, 0, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineJoin = 'round'; for (const r of W.roads) { g.lineWidth = Math.max(1.2, r.width * M.k); g.beginPath(); r.points.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](M.x(x), M.z(z))); g.stroke(); }
    for (const h of [...HOUSES.map(houseRect), ...BUILDINGS]) rect(h, '#a59a8c'); g.fillStyle = '#e0362c'; g.beginPath(); g.arc(M.x(W.lighthouse.x), M.z(W.lighthouse.z), 4, 0, 7); g.fill();
    for (const m of modules.items) if (m.def.footprint) rect({ x: [m.bbox.min.x - 1, m.bbox.max.x + 1], z: [m.bbox.min.z - 1, m.bbox.max.z + 1] }, '#2f6fe0');
    g.fillStyle = '#1d2433'; g.font = '600 10px "Be Vietnam Pro", sans-serif'; g.textAlign = 'center';
    g.font = '600 12px "Be Vietnam Pro", sans-serif'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3;
    for (const [t, x, z] of [['Nhà chính', -86, -30], ['Dân cư', -46, -68], ['Công viên', -80, 24], ['Phố', -10, 21], ['Trường', 6, -40], ['Đồi rừng', 84, -58], ['Sông', 46, -28], ['Vườn hoa', 80, 22], ['Bãi biển', -14, 88], ['Bến cá', 82, 84], ['Hải đăng', -84, 92]]) { g.strokeText(t, M.x(x), M.z(z)); g.fillText(t, M.x(x), M.z(z)); }
  }
  const drawMap = () => { map.drawImage(base, 0, 0); for (const [x, z] of net?.dots() ?? []) { map.fillStyle = '#2f6fe0'; map.strokeStyle = '#fff'; map.lineWidth = 2; map.beginPath(); map.arc(M.x(x), M.z(z), 6, 0, 7); map.fill(); map.stroke(); } map.save(); map.translate(M.x(actor.x), M.z(actor.z)); map.rotate(Math.PI - actor.heading); map.fillStyle = '#e0362c'; map.strokeStyle = '#fff'; map.lineWidth = 2; map.beginPath(); map.moveTo(0, -8); map.lineTo(5, 6); map.lineTo(-5, 6); map.closePath(); map.stroke(); map.fill(); map.restore(); };

  // ---- vòng lặp
  const clock = new THREE.Clock(); let fps = 60, slow = 0, tick = 0, indoor = 0;
  const step = dt => {
    let ix = stick.x, iy = stick.y; for (const k of keys) if (MOVES[k]) { ix += MOVES[k][0]; iy += MOVES[k][1]; }
    const n = Math.hypot(ix, iy), run = running || keys.has('ShiftLeft') || keys.has('ShiftRight');
    let moved = 0;
    if (n > 0.12) {
      const s = Math.sin(yaw), c = Math.cos(yaw), dx = (s * iy - c * ix) / n, dz = (c * iy + s * ix) / n, v = (run ? RUN : WALK) * Math.min(1, n);
      const [x, z, y] = nav.move(actor.x, actor.z, actor.y, dx * v * dt, dz * v * dt); moved = Math.hypot(x - actor.x, z - actor.z) / (dt || 1); Object.assign(actor, { x, z, y });
      const want = Math.atan2(dx, dz); actor.heading += Math.atan2(Math.sin(want - actor.heading), Math.cos(want - actor.heading)) * (1 - Math.exp(-dt * 12));
    }
    me.place(dt, actor.x, actor.y, actor.z, actor.heading, moved);

    const inside = modules.inside(actor.x, actor.z); indoor += ((inside ? 1 : 0) - indoor) * (1 - Math.exp(-dt * 4));
    focus.set(actor.x, asset.root.position.y + 1.4, actor.z);
    const f = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    let d = 0;
    if (!first) {
      const max = inside ? Math.min(dist, 2.6) : dist, roof = inside ? inside.bbox.max.y - 0.2 : Infinity;
      const leafy = CROWNS.filter(c => Math.hypot(c.x - focus.x, c.z - focus.z) < max + c.r && Math.hypot(c.x - focus.x, c.y - focus.y, c.z - focus.z) > c.r + 0.3);
      for (d = 0.15; d < max; d += 0.12) { eye.copy(focus).addScaledVector(f, -d); if (leafy.some(c => Math.hypot(eye.x - c.x, eye.y - c.y, eye.z - c.z) < c.r) || eye.y > roof || eye.y < nav.floorAt(eye.x, eye.z, eye.y) + 0.2 || nav.hit(eye.x, eye.z, eye.y - 0.12, eye.y + 0.12, 0.12)) { d -= 0.12; break; } }
      d = Math.max(0.05, Math.min(d, max)); camera.position.copy(focus).addScaledVector(f, -d);
    } else camera.position.copy(focus).y += 0.05;
    camera.lookAt(eye.copy(camera.position).add(f));
    asset.root.visible = d > 0.55;

    camera.updateMatrixWorld(); net?.update(dt, camera);
    modules.update(dt, actor.x, actor.z, { camera }, () => sky.t);
    sky.update(dt, camera, focus, indoor); scenery.focus.x = actor.x; scenery.focus.z = actor.z; scenery.update(dt);
    if ((tick += dt) > 0.15) {
      tick = 0; if (net?.active) modules.sync(shared); near = modules.interactions(actor.x, actor.z)[0] ?? null; $('act').hidden = !near; if (near) $('act').textContent = near.label;
      const zone = W.zones.find(z => actor.x >= z.x[0] && actor.x <= z.x[1] && actor.z >= z.z[0] && actor.z <= z.z[1]), loading = modules.items.find(m => m.status === 'loading');
      $('where').textContent = loading ? `Đang tải ${loading.def.name.toLowerCase()}…` : inside && inside.id !== 'empty-land' ? inside.def.name : zone?.name ?? 'Đường dạo';
      $('studio').href = modules.inside(actor.x, actor.z)?.def.studio ?? './';
      drawMap();
    }
    gl.render(scene, camera);
  };
  await say('Đang chuẩn bị ánh sáng và chất liệu'); await Promise.race([gl.compileAsync(scene, camera), new Promise(r => setTimeout(r, 15000))]);
  if (lost) return;
  setTimeout(finish, 8000); addEventListener('pagehide', finish);
  gl.setAnimationLoop(() => {
    const dt = Math.min(0.1, clock.getDelta()); step(dt);
    if (dt > 0) { fps += (1 / dt - fps) * 0.05; slow = fps < 26 ? slow + dt : 0; if (slow > 3 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.8); slow = 0; size(); } } // máy yếu: giảm độ phân giải
  });
  $('load').hidden = true;
  /** Cho kiểm thử trong trình duyệt. */
  window.__world = { get net() { return net; }, me, actor, nav, modules, teleport, setTime, step, scene, camera, gl, keys, info: () => ({ ...gl.info.render, memory: { ...gl.info.memory }, fps: Math.round(fps) }), view: (y, p, d, fp = false) => { yaw = y; pitch = p; dist = d; first = fp; } };
}
