// Trang thế giới: ghép cảnh, module, nhân vật, camera, điều khiển.
import * as THREE from 'three';
import { MASTER_WORLD_LAYOUT as W, KENH, FALLS, PADDY, LIFTS } from './layout.js';
import { groundHeight, rawHeight, barrier, underHill } from './terrain.js';
import { outdoorColliders, HOUSES, BUILDINGS, houseRect, CROWNS, BENCHES, paveLift, roadGap } from './props.js';
import { WorldNav } from './nav.js';
import { ModuleManager } from './manager.js';
import { buildScenery } from './scenery.js';
import { Sky, TIMES } from './sky.js';
import { Ambience } from './ambience.js';
import { Depth } from './depth.js';
import { Music, SLOTS } from './music.js';
import { underfoot } from './underfoot.js';
import { Avatar, savedWear, saveWear } from './avatar.js';
import { GYM_SPEED } from './gym.js';
import { Sharpness } from './sharp.js';
import { MOVES, POSES, NO_SKIRT, SEAT, moodOf } from './moves.js';
import { People, saved as savedPeople } from './life/people.js';
import { Talk } from './life/talk.js';
import { Ride } from './ride.js';
import { STYLES } from './bike.js';
import { Cats } from './life/cats.js';
import { Glow } from './glow.js';
import { AIR } from '../heroine/heroine.js';
import { Mirror, Rain, UNSEEN, WET, isWeather } from './wet.js';
import { Panel } from './panel.js';
import { SPOTS, OPENING } from './spots.js';
import { Progress } from './title/progress.js'; import { toggleFull, autoFull } from './title/full.js'; import { Course } from './course.js';
import { Together } from '../ui/Together.js';
import { thrift } from '../core/Mips.js';
import { isSoftware } from '../core/Lite.js';
import { TOUCH, LITE, SMALL, begin, finish, pause, revive, resume } from './quality.js';

const $ = id => document.getElementById(id), url = p => new URL(p, document.baseURI).href;
const WALK = 1.4, RUN = 3.2;

/** title: màn hình chính, đang hiện tranh chờ trong lúc dựng cảnh. */
export async function start(title) {
  const canvas = $('view'), STEPS = 13; let done = 0; const say = t => { $('loadmsg').textContent = t; $('lbar').firstChild.style.width = `${Math.min(96, 4 + ++done / STEPS * 92)}%`; return pause(); };
  thrift.on = true; begin(); await say(LITE ? 'Đang mở bản nhẹ' : 'Đang chuẩn bị đồ họa');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: !LITE, powerPreference: 'high-performance' });
  const info = gl.getContext().getExtension('WEBGL_debug_renderer_info'), weak = isSoftware(info ? gl.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  const top = weak ? 0.6 : Math.min(devicePixelRatio, LITE ? 1.5 : 2), sharp = new Sharpness(top, TOUCH ? 1.4 : 1); // nét tối đa và mức mờ nhất cho phép
  gl.localClippingEnabled = true; gl.toneMapping = THREE.NeutralToneMapping; gl.shadowMap.enabled = !weak; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  let time = 'day', wx = 'clear', since = 0; const actor = { x: 0, z: 0, y: 0, heading: 0 };
  let lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (lost) return; lost = true; gl.setAnimationLoop(null); // máy hết bộ nhớ đồ họa
    const again = revive({ x: actor.x, z: actor.z, h: actor.heading, time }); $('load').hidden = false; $('load').classList.remove('poster'); $('load').innerHTML = again ? '<b>Đang mở lại cảnh…</b><p>Máy vừa thu lại bộ nhớ đồ họa. Bạn sẽ về đúng chỗ đang đứng.</p>' : '<b>Máy đang thiếu bộ nhớ đồ họa</b><p>Đóng bớt thẻ trình duyệt hoặc ứng dụng khác rồi bấm mở lại.</p><button id="again">Mở lại</button>'; if (!again) $('again').onclick = () => location.reload(); });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.08, 2000); camera.layers.enable(UNSEEN);
  let cover = () => [0, 0]; // phần bị bảng che, để nhân vật vào giữa vùng trống
  const size = () => { gl.setPixelRatio(sharp.ratio); gl.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 72 : 58; const [cx, cy] = cover(); if (cx || cy) camera.setViewOffset(innerWidth, innerHeight, cx / 2, cy / 2, innerWidth, innerHeight); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();

  const sky = new Sky(scene, gl), scenery = await buildScenery(scene, { light: TOUCH || weak || LITE, say });
  const nav = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: barrier, under: underHill });
  const out = outdoorColliders(); nav.setGroup('outdoor', out.boxes, out.slabs);
  const modules = new ModuleManager({ scene, nav, url, warm: g => Promise.race([gl.compileAsync(g, camera, scene), new Promise(r => setTimeout(r, 6000))]) });
  nav.stateOf = box => modules.stateOf(box);

  // ---- nhân vật đang chọn ở studio
  const stand = (x, z, y) => (Math.abs(y - groundHeight(x, z)) < 0.01 ? y + paveLift(x, z) : y);
  await say('Đang tải nhân vật');
  const had = savedWear(), me = await Avatar.make(url, had.who).catch(e => { console.error(e); had.who = 'linh'; return Avatar.make(url); }); if (!(await me.wear(had))) await me.wear({}); scene.add(me.root);

  // ---- camera
  let yaw = 0, pitch = 0.22, dist = 4.5, first = false, tamCu = 0; // tamCu: tầm máy quay trước khi vào cabin
  const eye = new THREE.Vector3(), focus = new THREE.Vector3();
  let onRide = null; const teleport = (x, z, h = 0) => { onRide?.drop(); Object.assign(actor, { x, z, heading: h, y: nav.floorAt(x, z, 1e3) }); yaw = h; pitch = 0.22; };
  const back = resume(), shot = (at, view) => { teleport(...at); [pitch, dist] = view; }; { shot([OPENING.x, OPENING.z, OPENING.h], OPENING.view); const b = back; if (b) { teleport(b.x, b.z, b.h); if (TIMES[b.time]) time = b.time; } } /** Dải sau thanh trạng thái của điện thoại cùng màu với nền trời đang hiện. */
  const bar = new THREE.Color(), bar2 = new THREE.Color(); let barC = ''; const tint = () => { const up = THREE.MathUtils.smoothstep(camera.fov * 0.00873 - pitch, -0.05, 1.1), c = title?.open ? '#4a97e8' : '#' + bar.set(sky.t.mid).lerp(bar2.set(sky.t.top), up).getHexString(); if (c === barC) return; barC = c; document.querySelector('meta[name=theme-color]').content = c; /* thanh giờ cùng màu với mép trên của cảnh */ document.documentElement.style.background = document.body.style.background = c; };
  sky.set(time); scenery.setTime(sky.t);
  /** Tới một nơi trong phòng thì chờ phòng đủ đồ rồi mới cho đứng xuống sàn. */
  const furnish = async () => { const room = modules.inside(actor.x, actor.z); if (room?.status !== 'unloaded') return; await Promise.race([modules.load(room, () => sky.t), new Promise(r => setTimeout(r, 15000))]); actor.y = nav.floorAt(actor.x, actor.z, 1e3); }; if (modules.inside(actor.x, actor.z)) await say('Đang dọn phòng ngủ'); await furnish();

  // ---- giao diện
  let net = null; const shared = {}; // cửa, đèn dùng chung khi đi cùng nhau
  const paintSky = () => { $('sky').firstChild.innerHTML = wx === 'rain' ? '<path d="M7 14.500a4 4 0 01.4-8A5 5 0 0117 7.600a3.500 3.500 0 01.2 6.900z"/><path d="M8.500 17.500l-1 2.500M12.500 17.500l-1 2.500M16.500 17.500l-1 2.500"/>' : TIMES[time].night ? '<path d="M19.500 14.500A8 8 0 019.500 4.500a8 8 0 1010 10z"/>' : '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400l1.400-1.400M17 7l1.400-1.400"/>'; };
  const sound = new Ambience(), music = new Music(sound); for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, () => { sound.start(); music.prime(); }, { passive: true });
  const people = new People({ scene, nav, stand, url, bounds: W.bounds, roads: W.roads, time: () => time, phone: TOUCH || weak || LITE, player: actor });
  people.rail = scenery.rail; people.under = (x, z, y) => underfoot(x, z, y, (modules.inside(x, z)?.id ?? 'empty-land') !== 'empty-land');
  let names = true; try { names = localStorage.getItem('the-gioi:ten') !== '0'; } catch { /* chế độ riêng tư */ }
  const setNames = v => { names = v; try { localStorage.setItem('the-gioi:ten', v ? '1' : '0'); } catch { /* chế độ riêng tư */ } $('names').setAttribute('aria-pressed', v); panel.press('names', v ? 1 : null); document.body.classList.toggle('noname', !v); };
  const paintMusic = () => { panel.press('music', music.on ? 1 : null); panel.press('mvol', music.vol); panel.songs(music); };
  const paintSound = () => { $('snd').setAttribute('aria-pressed', sound.on); panel.press('sound', sound.level); panel.layers(sound.off); $('sndhint').textContent = sound.on ? 'Tiếng to nhỏ theo nơi đang đứng: ra bãi cát nghe sóng, vào đồi rừng nghe lá.' : 'Đang tắt tiếng. Chọn một mức âm lượng để nghe.'; };
  const rain = new Rain(scene, LITE ? 500 : SMALL ? 900 : 1900), mirror = new Mirror(gl, (LITE || weak) && !location.search.includes('guong=1') ? { k: 0.24, every: 6, max: 420 } : SMALL ? { k: 0.34, every: 3, max: 512 } : { k: 0.5, every: 2, max: 1000 });
  const setTime = (k, w = wx, now = false) => { time = k; wx = w; rain.set(w, now); paintSky(); panel?.press('time', k); panel?.press('wx', w); sky.set(k, w); tint(); scenery.setTime(sky.t); modules.setTime(sky.t); };
  const bigMap = v => { $('mini').classList.toggle('big', v); $('mbig').setAttribute('aria-pressed', v); fitMap(); };
  { $('map').onclick = e => { if (!$('mini').classList.contains('big')) { bigMap(true); return; } const r = $('map').getBoundingClientRect(); goMap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }; $('mbig').onclick = () => bigMap(!$('mini').classList.contains('big')); addEventListener('resize', () => fitMap()); }
  /** Chủ phòng vừa đổi giờ, thời tiết hay số cư dân: ghi mốc mới rồi báo cả phòng. */
  rain.dried = () => { if (net?.active && !net.leads) return; setTime(time, 'clear'); if (net?.active) net.share(); }; // vũng nước khô hết thì trời về khô ráo, chủ phòng báo cho mọi máy
  const rule = () => { if (!net?.active || !net.leads) return; since = Math.floor(Date.now() / 1000); people.sync(since, people.on ? people.max : 0); net.share(); };
  const setAuto = v => { if (!!people.auto === v) return; people.auto = v; panel.press('time', v ? 'auto' : time); };
  let fitMap = () => {}, goMap = () => {}, fly = null, near = null, turnTo = null, running = false, aim = null, before = null, panel = null, goSit = null;
  // ---- động tác: quay về phía bạn gần nhất, không có ai thì quay ra máy quay
  const perform = clip => { const m = [...MOVES, ...POSES].find(q => q[0] === clip); if (!m || me.her && NO_SKIRT.test(clip) || me.airborne || onRide?.on) return; if (!me.seated) { const to = net?.nearest(6); turnTo = to ? Math.atan2(to[0] - actor.x, to[1] - actor.z) : yaw + Math.PI; } me.perform(clip, { loop: !!m[4], mood: m[3] }); people.ripple.react(clip); };
  const jump = () => { if (me.airborne || onRide?.on) return; turnTo = null; me.perform(me.pace > 1.6 ? 'Leap' : 'Jump', { mood: 'joy' }); };
  /** Ghế dài gần nhất còn chỗ: [x, z, hướng, cao độ mặt đất]. */
  const seatNear = () => { let best = 1.5, to = null; for (const [, x, z, rot, , y] of BENCHES) { if (Math.abs(x - actor.x) > 3 || Math.abs(z - actor.z) > 3) continue; const h = rot * Math.PI / 180, floor = y ?? groundHeight(x, z); if (Math.abs(floor - actor.y) > 0.5) continue; for (const s of [-0.42, 0.42]) { const sx = x + Math.cos(h) * s + Math.sin(h) * 0.42, sz = z - Math.sin(h) * s + Math.cos(h) * 0.42, d = Math.hypot(sx - actor.x, sz - actor.z); if (d < best && !people.taken(sx, sz) && !(net?.dots() ?? []).some(([a, b]) => Math.hypot(a - sx, b - sz) < 0.35)) { best = d; to = [sx, sz, h, floor]; } } } return to; };
  $('jump').onpointerdown = e => { e.preventDefault(); jump(); }; $('jump').onclick = e => { if (!e.detail) jump(); };
  // ---- bảng nút: hành động, đi tới, góc nhìn, nhân vật, cài đặt
  const look = (y, p, d) => { first = false; aim = { yaw: y, pitch: p, dist: d }; };
  const dress = async w => { panel.hint('Đang thay…'); const ok = await me.wear({ ...me.packed, ...w }); if (ok) { saveWear(me.packed); net?.wear(); } panel.wearing(me.packed); if (!ok) panel.hint('Chưa tải được nhân vật này, bạn thử lại nhé.'); return ok; };
  const setRun = v => { running = v; $('run').setAttribute('aria-pressed', v); };
  let photo = null; $('shotno').onclick = () => { $('shot').hidden = true; }; $('shotsave').onclick = async () => { const d = { files: [photo.file] }; if (TOUCH && navigator.canShare?.(d)) { try { await navigator.share(d); } catch { /* người dùng thôi không lưu */ } } else Object.assign(document.createElement('a'), { href: photo.url, download: photo.file.name }).click(); $('shot').hidden = true; };
  const toggle = (id, k) => panel.press(k, $(id).classList.toggle('off') ? null : 1);
  panel = new Panel({
    fly: () => setFly(!fly),
    view: v => { const h = actor.heading, V = { back: [h, 0.2, 4.5], front: [h + Math.PI, 0.06, 3], threeq: [h + Math.PI - 0.7, 0.08, 3], portrait: [h + Math.PI - 0.25, 0.02, 1.1], wide: [yaw, 0.55, 13] }[v]; before = null; if (V) look(...V); else { aim = null; first = true; yaw = h; pitch = 0.05; } },
    dist: d => look(yaw, pitch, +d), time: k => { if (k === 'auto') { if (net?.active) together.notice('Tự trôi chỉ dùng khi chơi một mình. Trong phòng, chủ phòng chọn giờ.'); else setAuto(!people.auto); return; } setAuto(false); setTime(k); rule(); }, wx: k => { setTime(time, k); rule(); }, names: () => setNames(!names), music: () => { music.toggle(); sound.start(); paintMusic(); }, mvol: v => { music.setVol(v); paintMusic(); }, home: () => void openTitle(), go: id => void goSpot(id), song: async (k, f) => { panel.songHint(await music.use(k, f)); music.prime(); }, act: c => { if (panel.phone) panel.tab(null); perform(c); }, face: m => { me.mood = m; panel.press('face', m); }, wear: w => void dress(w), cast: async w => { if (await dress(w) && !me.act && !keys.size) me.perform('Spin', { mood: 'joy' }); },
    sound: v => { sound.set(v); paintSound(); }, layer: v => { sound.layer(v); if (!sound.on) sound.toggle(); paintSound(); },
    people: v => { void people.set(+v > 0, +v || people.max); rule(); }, folkEdit: (c, x) => { void people.edit(c, x); panel.owns(people.own); }, visit: id => { const b = people.bodies.find(q => q.id === id), [x, z] = people.where(id); let to = null; for (let a = 0; a < 16 && !to; a++) { const px = x + Math.sin(a * 0.39 + (b?.h ?? 0)) * 2, pz = z + Math.cos(a * 0.39 + (b?.h ?? 0)) * 2; if (people.paths.ready && people.paths.free(px, pz)) to = [px, pz]; } if (!to) return; me.stop(); aim = null; sitting = walkTo = settle = null; teleport(...to, Math.atan2(x - to[0], z - to[1])); first = false; pitch = 0.14; dist = 3.6; yaw = actor.heading + 0.45; net?.jump(); if (panel.phone) panel.tab(null); }, map: () => { toggle('mini', 'map'); }, help: () => toggle('help', 'help'), bare: () => panel.bare(true), full: toggleFull,
    chat: () => { if (!net?.active) { together.open(true); return; } $('dnew').hidden = true; if (!document.body.classList.toggle('nochat')) $('cmdin').focus(); },
    /** Chụp khung hình đang thấy, không dính nút bấm. */
    shot: () => { draw(); canvas.toBlob(b => { if (!b) return; URL.revokeObjectURL(photo?.url); photo = { url: URL.createObjectURL(b), file: new File([b], `the-gioi-anime-${Date.now()}.jpg`, { type: 'image/jpeg' }) }; $('shot').querySelector('img').src = photo.url; panel.tab(null); $('shot').hidden = false; }, 'image/jpeg', 0.93); },
    quality: v => { if ((v === 'lite') === LITE) return; const u = new URL(location.href); v === 'lite' ? u.searchParams.set('nhe', 1) : u.searchParams.delete('nhe'); finish(); location.href = u; },
    /** Mở mục Nhân vật thì quay ra trước mặt để thấy đồ đang thay; đóng lại thì về góc cũ. */
    tab: name => { if (name === 'folk') panel.town(people); if (name === 'char') { before ??= [pitch, first ? 4.5 : dist]; look(actor.heading + Math.PI - 0.3, 0.05, 2.7); } else if (before) { look(actor.heading, ...before); before = null; } size(); },
  }, { times: TIMES, lite: LITE }); panel.press('time', time); paintSound(); setNames(names); music.changed = paintMusic; paintMusic(); $('names').onclick = () => setNames(!names); paintSky(); $('snd').onclick = () => { sound.toggle(); paintSound(); }; people.changed = () => { $('folk').classList.toggle('mute', !people.on); $('folkn').hidden = !people.on; people.counted(people.out); panel.press('people', people.on ? people.max : 0); panel.town(people); }; people.counted = n => { $('folkn').textContent = `Cư dân: ${n}`; $('folkn').title = `${n} người đang ở ngoài trời, cả làng có ${people.max}`; }; people.speak = (b, t, sec) => together.bubble('cu-dan-' + b.id, t, sec); people.quiet = b => together.bubble('cu-dan-' + b.id, '', 0); people.sfx = (...a) => sound.sfx?.(...a); people.shove = (dx, dz) => { if (me.seated || walkTo || onRide?.on) return; const [x, z, y] = nav.move(actor.x, actor.z, actor.y, dx, dz); Object.assign(actor, { x, z, y }); }; people.hello = b => together.bubble('cu-dan-' + b.id, `Chào bạn, mình là ${b.f.name}!`, 3); { const s = savedPeople(); people.max = s.count ?? people.max; panel.owns(people.own); people.changed(); if (s.on !== false) setTimeout(() => void people.set(true), 1500); } panel.press('wx', wx); panel.press('face', 'smile'); panel.wearing(me.packed); cover = () => panel.cover();
  /** Ghế gần thì ngồi, cửa hoặc đèn gần thì bật tắt. */
  const talk = new Talk(people, actor, { bubble: (...a) => together.bubble(...a) });
  const ride = new Ride({ scene, nav, actor, me, people, inside: (x, z) => modules.inside(x, z) }), glow = new Glow(scene), cats = new Cats({ scene, nav, fine: !SMALL, reach: LITE ? 20 : 34 }); talk.finale = () => { if (!net?.active) setTime('night'); glow.festival(); look(0.02, 0.06, 5.5); }; onRide = ride;
  /** Bay ngắm: máy quay rời nhân vật, lượn trên cao; cần điều khiển để bay, chụm hai ngón hoặc cuộn để lên xuống. */
  const setFly = v => {
    if (!!fly === v) return; document.body.classList.toggle('fly', v); $('fly').setAttribute('aria-pressed', v); keys.clear(); aim = null; first = false;
    if (!v) { fly = null; yaw = actor.heading; pitch = 0.22; camera.near = 0.08; camera.updateProjectionMatrix(); return; }
    ride.drop(); const p = camera.position; fly = { x: p.x, y: p.y, z: p.z, from: [p.x, p.y, p.z, yaw, pitch], to: camera.aspect < 0.8 ? [36, 330, 275, Math.PI, 0.9] : [36, 165, 185, Math.PI, 0.74], t: 0 }; bigMap(false);
  };
  const flyBy = (dt, ix, iy, n) => {
    if (fly.t < 1) { fly.t = Math.min(1, fly.t + dt / 2.6); const e = fly.t * fly.t * (3 - 2 * fly.t), at = i => fly.from[i] + (fly.to[i] - fly.from[i]) * e, d = Math.atan2(Math.sin(fly.to[3] - fly.from[3]), Math.cos(fly.to[3] - fly.from[3])); [fly.x, fly.y, fly.z] = [at(0), at(1), at(2)]; yaw = fly.from[3] + d * e; pitch = at(4); }
    else if (n > 0.12) { const v = (7 + Math.max(0, fly.y) * 0.45) * (running || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.2 : 1) * dt, s = Math.sin(yaw), c = Math.cos(yaw); fly.x += (s * iy - c * ix) * v; fly.z += (c * iy + s * ix) * v; }
    fly.x = Math.min(330, Math.max(-270, fly.x)); fly.z = Math.min(330, Math.max(-250, fly.z)); fly.y = Math.min(380, Math.max(Math.max(-4, groundHeight(fly.x, fly.z)) + 2.2, fly.y));
  };
  const zoom = k => { if (fly) { if (fly.t >= 1) { const s = (1 - k) * (8 + Math.max(0, fly.y)), c = Math.cos(pitch); fly.x += Math.sin(yaw) * c * s; fly.y -= Math.sin(Math.max(0.35, pitch)) * s; fly.z += Math.cos(yaw) * c * s; } } else dist = Math.min(14, Math.max(1.4, dist * k)); };
  /** Chạm bản đồ là tới đúng chỗ đó; trúng nước, nhà hay vách đá thì đứng ở chỗ đi được gần nhất. */
  const landing = (x, z) => { const P = people.paths, ok = P?.ready, bad = (a, b) => a < W.bounds.x[0] + 1 || a > W.bounds.x[1] - 1 || b < W.bounds.z[0] + 1 || b > W.bounds.z[1] - 1; let tries = 0; for (let d = 0; d < 90; d += d < 6 ? 0.5 : 1.5) for (let i = 0, n = d ? Math.ceil(d * 5) : 1; i < n; i++) { const a = i / n * 6.283, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (bad(px, pz)) continue; const y = nav.floorAt(px, pz, 1e3); if (!nav.isFree(px, pz, y) || modules.inside(px, pz)) continue; if (ok ? tries++ < 14 && !P.find(px, pz, 14, 9) : px > 107 && pz > -8 && roadGap(px, pz) > 3.5) continue; return [px, pz]; } return null; };
  const interact = () => { if (fly) { setFly(false); return; } if (near?.world) { const to = near.world; near = null; keep(); moving = true; void title.wipe(async () => { location.href = './' + to; await new Promise(r => setTimeout(r, 4000)); moving = false; }); return; } if (ride.on?.kind === 'lift' && !ride.on.docked && !near?.tale) { ride.settle(); return; } if (ride.on && !near?.tale) { if (!ride.leave()) $('where').textContent = ride.why(); return; } if (!near) return; if (near.call) { ride.rush = ride.line; return; } if (near.calm) { people.quarrel.calm(); turnTo = Math.atan2(people.quarrel.s.b.x - actor.x, people.quarrel.s.b.z - actor.z); me.perform('Stop', { mood: 'serious' }); near = null; return; } if (near.tale) { talk.read('Cốt truyện', near.tale); return; } if (near.ride) { turnTo = null; ride.mount(near.ride); if (ride.on?.kind === 'lift') { first = false; tamCu = dist; look(ride.outlook, 0.1, 2.6); } else yaw = actor.heading; return; } if (near.person) { talk.open(near.person); return; } if (near.seat) { const [x, z, h, y] = near.seat; goSit({ x, z, h, y }); return; } if (!modules.interact(near, actor)) { $('where').textContent = 'Đang đứng chắn cửa, lùi ra một chút'; return; } shared[`${near.module.id}.${near.id}`] = near.on ? 0 : 1; net?.share(); };
  $('act').onclick = interact;

  // ---- đi chung: chỉ tải phần mạng khi người dùng vào phòng
  let joined = false, solo = null; // solo: giờ và thời tiết của riêng mình trước khi vào phòng
  const together = new Together({ lead: true, keep: (k, v) => { try { localStorage.setItem('a3cs-' + k, v); } catch { /* chế độ riêng tư */ } }, place: { text: 'Mọi người gặp nhau ở điểm hẹn trước cổng trường rồi cùng đi khắp chín khu. Gửi link mời kèm mã vào phòng cho bạn bè.', query: {} },
    list: () => net?.list() ?? [], leave: () => net?.leave(), mute: (id, off) => net.mute(id, off), host: (k, id) => net.hostAction(k, id),
    enter: async (o, wait) => {
      if (!net) { wait('Đang chuẩn bị…'); const { WorldOnline } = await import('./online.js'); net = new WorldOnline({ ride, actor, me, nav, stand, scene, url, space: 'world', getWear: () => me.packed,
        ch: { place: (x, z, h) => teleport(x, z, h), unstick() {} },
        getLayout: () => JSON.stringify({ v: 1, b: { time, wx, n: people.on ? people.max : 0, t: since, s: shared }, a: [] }),
        onLayout: s => { try { const b = JSON.parse(s).b; const w = isWeather(b.wx) ? b.wx : wx; if (TIMES[b.time] && (b.time !== time || w !== wx)) setTime(b.time, w, !joined); joined = true; people.mode(true); if (Number.isInteger(b.t) && b.t > 0 && Number.isInteger(b.n) && b.n >= 0 && b.n <= 100) { since = b.t; people.sync(b.t, b.n); } for (const [k, v] of Object.entries(b.s ?? {})) shared[k] = v ? 1 : 0; modules.sync(shared); } catch { /* bỏ qua chuỗi hỏng */ } },
        ui: { chat: (...a) => { together.chat(...a); if (document.body.classList.contains('nochat')) $('dnew').hidden = false; }, notice: t => together.notice(t), link: s => together.link(s), tag: (...a) => together.tag(...a), left: w => { micro(false); together.left(w); panel.led(null); people.mode(false); if (solo) setTime(...solo, true); solo = null; } } }); }
      if (o.wear) { if (!(await me.wear(o.wear))) return 'Chưa tải được nhân vật này, bạn thử lại nhé.'; saveWear(me.packed); panel.wearing(me.packed); }
      keys.clear(); setAuto(false); joined = false; since = Math.floor(Date.now() / 1000); const mine = [time, wx], wrong = await net.enter(o, wait); if (!wrong) { solo = mine; people.mode(true); people.sync(since, people.on ? people.max : 0); me.stop(); setFly(false); } return wrong;
    } });
  const micro = on => { $('miclive').hidden = !on; $('mic').setAttribute('aria-pressed', on); $('mic').setAttribute('aria-label', on ? 'Tắt mic' : 'Bật mic'); };
  $('mic').onclick = async () => { if (!net?.active) return; sound.mic = !net.talking; sound.session(sound.mic); const r = await net.mic(!net.talking); micro(r === 'on'); if (r === 'denied') together.notice('Trình duyệt chưa cho dùng micro. Bạn bật quyền micro cho trang này nhé.'); if (r === 'no-device') together.notice('Không tìm thấy micro trên máy này.'); };
  $('chat').onsubmit = async e => { e.preventDefault(); const t = $('cmdin').value.trim(); if (!t || !net?.active) return canvas.focus(); $('cmdin').value = ''; const r = await net.chat(t), m = moodOf(t); if (r.ok && m && !me.act && !keys.size) perform(m); if (!r.ok) together.notice(r.code === 'RATE_LIMIT' ? 'Bạn nhắn hơi nhanh, chờ vài giây nhé.' : 'Chưa gửi được tin nhắn.'); if (!TOUCH) canvas.focus(); };

  // ---- điều khiển
  const keys = new Set(), STEER = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', e => { if (/SELECT|INPUT/.test(e.target.tagName) || $('together').open || title.open || moving) return; if (e.key === 'Enter' && net?.active && e.target === canvas) { keys.clear(); $('cmdin').focus(); e.preventDefault(); return; } if (STEER[e.code] || e.key === 'Shift') { keys.add(e.code); e.preventDefault(); } if (e.code === 'Space' && !e.target.matches?.('button:focus-visible, a:focus-visible')) { if (!e.repeat) jump(); e.preventDefault(); } if (/^Digit[1-9]$/.test(e.code) && !e.repeat && !fly) perform(MOVES[e.code[5] - 1][0]); if (e.code === 'KeyF' && !e.repeat) setFly(!fly); if (e.code === 'KeyM' && !e.repeat) bigMap(!$('mini').classList.contains('big')); if (e.code === 'Escape') { setFly(false); bigMap(false); panel.bare(false); panel.tab(null); } if (e.code === 'KeyE') interact(); if (e.code === 'KeyV') first = !first; });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const pointers = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => { pointers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); canvas.focus(); pinch = 0; aim = null; if (panel.phone && panel.open !== 'char') panel.tab(null); });
  const drop = e => { pointers.delete(e.pointerId); pinch = 0; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (pointers.size === 1) { yaw -= dx * 0.005; pitch = Math.min(fly ? 1.5 : 1.25, Math.max(-0.6, pitch + dy * 0.004)); }
    else { const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; }
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); aim = null; zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  const course = new Course(), wayOf = (n, ix, iy, heading = null) => course.yaw(yaw, { n, ang: Math.atan2(ix, iy), looking: pointers.size > 0 || !!aim, eye: first, heading }); // xoay máy quay không kéo hướng đi theo
  const stick = { x: 0, y: 0, id: null }, knob = $('stick').querySelector('i');
  const steer = e => { const r = $('stick').getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 44, y = (e.clientY - r.top - r.height / 2) / 44, n = Math.max(1, Math.hypot(x, y)); stick.x = x / n; stick.y = -y / n; knob.style.transform = `translate(${x / n * 34}px, ${y / n * 34}px)`; };
  $('stick').addEventListener('pointerdown', e => { stick.id = e.pointerId; $('stick').setPointerCapture(e.pointerId); steer(e); });
  $('stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) steer(e); });
  for (const t of ['pointerup', 'pointercancel']) $('stick').addEventListener(t, () => { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; });
  $('run').onclick = () => setRun(!running);

  // ---- bản đồ nhỏ
  const map = $('map').getContext('2d'), MW = 360, MH = 300, VX = [-134, 206], M = (() => { const k = MW / (VX[1] - VX[0]), cz = 12; return { k, x: v => (v - VX[0]) * k, z: v => MH / 2 + (v - cz) * k, ux: v => v / k + VX[0], uz: v => (v - MH / 2) / k + cz }; })();
  const base = document.createElement('canvas'); base.width = 1080; base.height = 900;
  {
    const g = base.getContext('2d'); g.scale(3, 3); const rect = (r, c) => { g.fillStyle = c; g.fillRect(M.x(r.x[0]), M.z(r.z[0]), (r.x[1] - r.x[0]) * M.k, (r.z[1] - r.z[0]) * M.k); }, line = (pts, w, c, dash = []) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](M.x(x), M.z(z))); g.stroke(); g.setLineDash([]); };
    { // nền: đọc thẳng cao độ thật, nên đường bờ, vách đá, đảo nhỏ trên bản đồ đúng như ngoài cảnh
      const w = 240, h = 200, q = document.createElement('canvas'); q.width = w; q.height = h; const c = q.getContext('2d'), img = c.createImageData(w, h), H = new Float32Array(w * h), sea = W.water.sea.level, mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) H[j * w + i] = rawHeight(M.ux((i + 0.5) * MW / w), M.uz((j + 0.5) * MH / h));
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const y = H[j * w + i], x = M.ux((i + 0.5) * MW / w), z = M.uz((j + 0.5) * MH / h), sx = H[j * w + Math.min(w - 1, i + 1)] - H[j * w + Math.max(0, i - 1)], sz = H[Math.min(h - 1, j + 1) * w + i] - H[Math.max(0, j - 1) * w + i], st = Math.hypot(sx, sz), lit = Math.max(-0.3, Math.min(0.24, (-sx * 0.6 - sz * 0.8) * -0.045)); let p; if (y < sea) p = mix3([140, 214, 232], [62, 142, 208], Math.min(1, (sea - y) / 4.5)); else { p = y < sea + 2.4 && z > 60 ? [246, 230, 188] : st > 5.5 ? [176, 168, 164] : [186, 218, 160]; const zone = W.zones.find(r => x > r.x[0] && x < r.x[1] && z > r.z[0] && z < r.z[1]); if (zone && st < 5.5) p = mix3(p, { house: [255, 227, 194], residential: [240, 224, 204], park: [196, 230, 182], shopping: [255, 214, 202], forest: [146, 196, 134], school: [220, 226, 244], riverside: [206, 234, 198], seaside: [246, 230, 190], flower: [255, 206, 224] }[zone.id] ?? p, 0.75); p = p.map(v => v * (1 - lit)); } img.data.set([...p, 255], (j * w + i) * 4); }
      c.putImageData(img, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(q, 0, 0, MW, MH); }
    const BLUE = '#5fb4e4'; line(Array.from({ length: 37 }, (_, i) => [W.water.river.center(-68 + i * 4), -68 + i * 4]), 11 * M.k, BLUE); line(KENH.path, KENH.half * 2 * M.k, BLUE); line(FALLS.brook, 2.6 * M.k, BLUE);
    for (const q of PADDY.plots) rect(q, { green: '#b9da6a', gold: '#ecce6e', young: '#a9d8d6' }[q.kind]);
    line([[W.rail.x[0], W.rail.z], [W.rail.x[1], W.rail.z]], 1.5, '#6f6a80');
    const p = W.water.pond; g.fillStyle = BLUE; g.beginPath(); g.ellipse(M.x(p.x), M.z(p.z), p.rx * M.k, p.rz * M.k, 0, 0, 7); g.fill();
    g.lineJoin = 'round'; for (const r of W.roads) line(r.points, Math.max(1.2, r.width * M.k), '#fff');
    for (const h of [...HOUSES.map(houseRect), ...BUILDINGS]) rect(h, '#a59a8c'); g.fillStyle = '#e0362c'; g.beginPath(); g.arc(M.x(W.lighthouse.x), M.z(W.lighthouse.z), 4, 0, 7); g.fill();
    for (const m of modules.items) if (m.def.footprint) rect({ x: [m.bbox.min.x - 1, m.bbox.max.x + 1], z: [m.bbox.min.z - 1, m.bbox.max.z + 1] }, '#2f6fe0');
    for (const l of LIFTS) { line([[l.a.x, l.a.z], ...l.pts.map(q => [q[0], q[2]]), [l.b.x, l.b.z]], 2.6, 'rgba(255,255,255,.85)'); line([[l.a.x, l.a.z], ...l.pts.map(q => [q[0], q[2]]), [l.b.x, l.b.z]], 1.3, '#e0362c', [4, 2.4]); } // tuyến cáp treo
  }
  const LABELS = [['Nhà chính', -86, -30], ['Dân cư', -46, -68], ['Công viên', -80, 24], ['Phố', -10, 21], ['Trường', 4, -40], ['Đồi rừng', 82, -58], ['Sông', 46, -24], ['Vườn hoa', 80, 22], ['Bãi biển', -14, 78], ['Bến cá', 82, 78], ['Hải đăng', -86, 90], ['Đèo biển', 142, 34], ['Đồng lúa', 140, -52], ['Kênh', 92, -8]];
  const DOT = matchMedia('(pointer: coarse)').matches ? 2 : 1.6; let view = null;
  fitMap = () => { const c = $('map'), w = c.clientWidth || 180, h = c.clientHeight || 150; c.width = Math.round(w * DOT * 1.25); c.height = Math.round(h * DOT * 1.25); view = { u: c.width / w, big: $('mini').classList.contains('big') }; drawMap(); };
  goMap = (u, v) => { const x = M.ux(u * MW), z = M.uz(v * MH), to = landing(x, z); if (!to) return; me.stop(); sitting = walkTo = settle = null; setFly(false); teleport(to[0], to[1], Math.hypot(x - to[0], z - to[1]) > 1.5 ? Math.atan2(x - to[0], z - to[1]) : actor.heading); first = false; dist = Math.max(dist, 4.5); net?.jump(); bigMap(false); };
  /** Hình chiếc xe nhỏ trên bản đồ, nền trắng, viền đúng màu xe. */
  const bikeMark = (x, y, u, c) => { map.fillStyle = '#fff'; map.strokeStyle = c; map.lineWidth = 1.5 * u; map.beginPath(); map.arc(x, y, 7 * u, 0, 7); map.fill(); map.stroke(); map.strokeStyle = '#27345c'; map.lineWidth = 1.1 * u; for (const s of [-1, 1]) { map.beginPath(); map.arc(x + s * 2.9 * u, y + 1.4 * u, 1.9 * u, 0, 7); map.stroke(); } map.beginPath(); for (const [i, j] of [[-2.9, 1.4], [-1.2, -1.6], [1.7, -1.6], [0, 1.4], [-2.9, 1.4]]) map.lineTo(x + i * u, y + j * u); map.moveTo(x + 2.9 * u, y + 1.4 * u); map.lineTo(x + 1.5 * u, y - 3 * u); map.lineTo(x + 2.7 * u, y - 3.3 * u); map.stroke(); };
  /** Bản đồ nhỏ nhìn gần quanh người chơi, hướng bắc ở trên; phóng to thì thấy cả thế giới. */
  const drawMap = () => {
    if (!view) { fitMap(); return; } const c = $('map'), { u, big } = view, z = big ? c.width / 360 : Math.max(c.width, c.height) / 150, vw = c.width / z, vh = c.height / z, lim = (v, a, b) => Math.min(b, Math.max(a, v)), x0 = big ? 0 : lim(M.x(fly ? fly.x : actor.x) - vw / 2, 0, 360 - vw), z0 = big ? 0 : lim(M.z(fly ? fly.z : actor.z) - vh / 2, 0, 300 - vh), X = v => (M.x(v) - x0) * z, Z = v => (M.z(v) - z0) * z;
    map.fillStyle = '#3e8ed0'; map.fillRect(0, 0, c.width, c.height); map.drawImage(base, x0 * 3, z0 * 3, vw * 3, vh * 3, 0, 0, c.width, c.height); const dot = (x, y, r, f, line) => { map.fillStyle = f; map.beginPath(); map.arc(X(x), Z(y), r * u, 0, 7); map.fill(); if (line) { map.strokeStyle = '#fff'; map.lineWidth = 1.4 * u; map.stroke(); } };
    for (const [x, y] of people.dots()) dot(x, y, 2.3, '#f08a24', big); for (const r of ride.list) { if (r.kind === 'bike') { bikeMark(X(r.x), Z(r.z), u, STYLES[r.id].color); continue; } if (net?.active) continue; map.fillStyle = { boat: '#8a5a3c', lift: '#e8644d' }[r.kind]; map.fillRect(X(r.x) - 2 * u, Z(r.z) - 2 * u, 4 * u, 4 * u); }
    map.font = `600 ${(big ? Math.max(9.5, c.width / u / 50) : 9.5) * u}px "Be Vietnam Pro", sans-serif`; map.textAlign = 'center'; map.lineJoin = 'round'; map.lineWidth = 3 * u; map.strokeStyle = 'rgba(255,255,255,.9)'; map.fillStyle = '#1f2a4d'; for (const [t, x, y] of LABELS) { map.strokeText(t, X(x), Z(y)); map.fillText(t, X(x), Z(y)); }
    if (talk.at) dot(talk.at[0], talk.at[1], 4.5, '#d6249f', true); for (const [x, y] of net?.dots() ?? []) dot(x, y, 4, '#2f6fe0', true);
    if (fly) dot(fly.x, fly.z, 4.5, '#ffb020', true);
    map.save(); map.translate(X(actor.x), Z(actor.z)); map.rotate(Math.PI - actor.heading); map.fillStyle = '#1f6bff'; map.strokeStyle = '#fff'; map.lineWidth = 2 * u; map.beginPath(); map.moveTo(0, -8.5 * u); map.lineTo(6.5 * u, 6.5 * u); map.lineTo(0, 3.2 * u); map.lineTo(-6.5 * u, 6.5 * u); map.closePath(); map.stroke(); map.fill(); map.restore();
  };

  // ---- vòng lặp
  const depth = SMALL || new URLSearchParams(location.search).get('sau') === '0' ? null : new Depth(gl), draw = () => { me.turn(camera); if (net?.active) for (const g of net.people.values()) g.body?.turn(camera); if (mirror) { if (!drown && WET.uWet.value > 0.03 && indoor < 0.5 && !(fly?.y > 40)) mirror.render(scene, camera, groundHeight(focus.x, focus.z) + 0.05); else mirror.rest(); } if (depth) depth.render(scene, camera); else gl.render(scene, camera); };
  const clock = new THREE.Clock(); let drown = false, lag = 0, roof = false, roofT = 0, walkTo = null, settle = null, sitting = null, fps = 60, beat = 0, tick = 0, indoor = 0, pace = 0; const go2 = new THREE.Vector2();
  goSit = s => { me.stop(); settle = null; walkTo = { x: s.x + Math.sin(s.h) * SEAT.reach, z: s.z + Math.cos(s.h) * SEAT.reach, h: s.h, t: 0, seat: s }; };
  const named = new Set(), tagAt = new THREE.Vector3(), tags = () => { // bảng tên cư dân ở gần
    for (const b of people.bodies) { const id = 'cu-dan-' + b.id, on = people.on && b.f && b.me.root.visible && Math.hypot(b.x - actor.x, b.z - actor.z) < (b.saying > 0 ? 17 : 7); if (!on) { if (named.delete(id)) together.tag(id, null); continue; } b.me.bones.Head.getWorldPosition(tagAt).y += 0.34; tagAt.project(camera); named.add(id); together.tag(id, { name: b.f.name, x: (tagAt.x + 1) / 2 * innerWidth, y: (1 - tagAt.y) / 2 * innerHeight, on: tagAt.z < 1 && Math.abs(tagAt.x) < 1.1, talk: false, mic: true, off: false }); } };
  const glide = dt => { const k = 1 - Math.exp(-dt * 7), d = Math.atan2(Math.sin(aim.yaw - yaw), Math.cos(aim.yaw - yaw)); yaw += d * k; pitch += (aim.pitch - pitch) * k; dist += (aim.dist - dist) * k; if (Math.abs(d) + Math.abs(aim.dist - dist) + Math.abs(aim.pitch - pitch) < 0.01) aim = null; }
  /** Đứng trên ray lúc tàu tới: người xung quanh la lên, còi rúc, rồi mình bị kéo lùi ra ngoài. */
  const rail = () => { const { x, z, dir } = { x: scenery.rail.x, z: W.rail.z, dir: scenery.rail.dir }, dz = actor.z - z; if (Math.abs(dz) > 2 || actor.y > -1.5 || !people.train(actor.x)) return; const ahead = (actor.x - x + 6) * dir; if (ahead > 30) return; people.ripple.danger(); if (ahead > 9 || ahead < -30) return; const [nx, nz, ny] = nav.move(actor.x, actor.z, actor.y, 0, (dz < 0 ? -1 : 1) * .14); if (ride.on) ride.drop(); Object.assign(actor, { x: nx, z: nz, y: ny }); if (!(railT > performance.now())) { railT = performance.now() + 6000; sound.sfx('horn', actor.x, actor.z, 1.4); me.face?.brief?.('surprise', 2); } }; let railT = 0;
  /** Màn hình chính là tranh che kín, nên thôi vẽ 3D cho máy nghỉ; chỉ giữ tiếng sóng và nhạc. */
  const hush = dt => { sound.update(dt, { x: actor.x, z: actor.z, y: actor.y, yaw, night: !!sky.t.night, inside: false }); music.update(dt, actor.x, actor.z, actor.y); };
  const step = dt => {
    ride.idle(performance.now() / 1000); // cabin nhích trước rồi mới đặt người ngồi, kẻo người chậm một khung hình và lún vào thành cabin
    if (title.open) { hush(dt); return; } if ((kept += dt) > 4) { kept = 0; keep(); }
    let ix = stick.x, iy = stick.y; for (const k of keys) if (STEER[k]) { ix += STEER[k][0]; iy += STEER[k][1]; }
    let n = Math.hypot(ix, iy); if (fly) { flyBy(dt, ix / Math.max(1, n), iy / Math.max(1, n), n); me.pace = 0; me.place(dt, actor.x, stand(actor.x, actor.z, actor.y), actor.z, actor.heading, 0, null); after(dt); return; } if (ride.on) { if (net?.active && ride.on.kind !== 'bike') ride.drop(); else { if (aim) glide(dt); const way = wayOf(n, ix, iy, actor.heading), s = Math.sin(way), c = Math.cos(way), m = n || 1; if (talk.who || talk.telling) n = 0; ride.drive(dt, (s * iy - c * ix) / m, (c * iy + s * ix) / m, n, running || keys.has('ShiftLeft') || keys.has('ShiftRight'), first ? null : camera); if (!pointers.size && n > 0.3 && iy > 0.2) yaw += Math.atan2(Math.sin(actor.heading - yaw), Math.cos(actor.heading - yaw)) * (1 - Math.exp(-dt * 1.2)); after(dt); return; } }
    if (n > 0.12) walkTo = null; if (n > 0.12 && me.seated) { me.rise(); n = 0; } if (me.rising || me.seated) n = 0;
    if (sitting) { if (!me.seated) sitting = null; else { const { x, z, h, y } = sitting, k = SEAT.reach * (1 - me.sunk); Object.assign(actor, { x: x + Math.sin(h) * k, z: z + Math.cos(h) * k, y, heading: h }); } }
    if (walkTo) { const dx = walkTo.x - actor.x, dz = walkTo.z - actor.z, d = Math.hypot(dx, dz); walkTo.t += dt; if (d < 0.05 || walkTo.t > 3) { Object.assign(actor, { x: walkTo.x, z: walkTo.z }); pace = 0; const w = walkTo; walkTo = null; turnTo = w.h; settle = w; } else { n = Math.min(0.85, 0.3 + d); go2.set(dx / d, dz / d); } }
    if (settle && turnTo === null) { sitting = settle.seat; settle = null; me.perform('SitChair', { loop: true, lift: 0.015 }); } if (settle && n > 0.12) settle = null;
    const run = running || keys.has('ShiftLeft') || keys.has('ShiftRight');
    let moved = 0;
    if (aim) glide(dt);
    // tăng tốc và hãm mềm như nhân vật phòng gym, không khựng
    const top = (run ? RUN : WALK) * Math.min(1, n), on = n > 0.12; pace += (on ? top : 0) - pace > 0 ? Math.min(top - pace, dt * 7) : -Math.min(pace - (on ? top : 0), dt * 9);
    const way = wayOf(n, ix, iy); if (on && !walkTo) { const s = Math.sin(way), c = Math.cos(way); go2.set((s * iy - c * ix) / n, (c * iy + s * ix) / n); } if (me.act && !me.act.air && !on) pace = 0;
    if (pace > 0.04 && (on || !me.seated)) {
      if (on) turnTo = null;
      const dx = go2.x, dz = go2.y, v = pace;
      const [x, z, y] = nav.move(actor.x, actor.z, actor.y, dx * v * dt, dz * v * dt); moved = Math.hypot(x - actor.x, z - actor.z) / (dt || 1); Object.assign(actor, { x, z, y });
      const want = Math.atan2(dx, dz); actor.heading += Math.atan2(Math.sin(want - actor.heading), Math.cos(want - actor.heading)) * (1 - Math.exp(-dt * 12));
    }
    if (turnTo !== null) { const d = Math.atan2(Math.sin(turnTo - actor.heading), Math.cos(turnTo - actor.heading)); actor.heading += d * (1 - Math.exp(-dt * 9)); if (Math.abs(d) < 0.02) turnTo = null; }
    me.pace = moved; me.place(dt, actor.x, stand(actor.x, actor.z, actor.y), actor.z, actor.heading, moved, first ? null : camera);
    after(dt);
  };
  // ---- màn hình chính, tiến trình, danh sách điểm tới
  const trip = new Progress({ getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }); let kept = 0, moving = false;
  /** Ghi lại chỗ đứng. Đang đi xe, thuyền, cáp treo hay bay ngắm thì giữ chỗ đứng trước đó. */
  const keep = () => { if (title.open || moving || ride.on || fly || !(actor.y > -20)) return; trip.save({ x: actor.x, z: actor.z, h: actor.heading, time, place: $('where').textContent.replace(/^Đang.*/, '') }); }; addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); else setTimeout(() => sky.check(), 300); });
  const settleDown = () => { ride.drop(); setFly(false); me.stop(); me.mood = undefined; aim = null; before = null; first = false; pace = 0; sitting = walkTo = settle = turnTo = null; keys.clear(); stick.x = stick.y = 0; talk.close?.(); bigMap(false); panel.tab(null); };
  const enter = async kind => { autoFull(); sound.start(); const s = kind === 'go' ? trip.read() : null; await title.wipe(async () => { title.hide(); tint(); settleDown(); size(); moving = true; try {
    if (s) { if (TIMES[s.time] && s.time !== time) setTime(s.time, 'clear', true); teleport(s.x, s.z, s.h); if (!modules.inside(s.x, s.z) && !nav.isFree(s.x, s.z, actor.y)) { const to = landing(s.x, s.z); if (to) teleport(...to, s.h); } dist = 4.5; await furnish(); }
    else { if (TIMES[time].night) setTime('day', wx, true); shot([OPENING.x, OPENING.z, OPENING.h], OPENING.view); scenery.plane.pass(OPENING.plane); } sky.check(); } finally { moving = false; } net?.jump(); canvas.focus(); }); };
  const goSpot = async id => { const p = SPOTS.find(s => s.id === id); if (!p || moving) return; moving = true; try { await title.wipe(async () => { settleDown(); shot(p.at, p.view); await furnish(); net?.jump(); }); } finally { moving = false; } if (!TOUCH) canvas.focus(); };
  const HOOKS = { enter, saved: () => trip.read(), rest: v => gl.setAnimationLoop(v ? null : frame), settings: () => panel.tab(panel.open ? null : 'set'), quiet: () => panel.tab(null), full: toggleFull, music: () => { music.toggle(); if (music.on && !sound.on) sound.toggle(); sound.start(); paintMusic(); paintSound(); }, sound: () => { sound.toggle(); paintSound(); }, state: () => ({ music: music.on, sound: sound.on }),
    sfx: k => { if (!sound.on || sound.ac?.state !== 'running') return; ({ hover: [[1175, 1318, 0, 0.09, 0.018]], tap: [[784, 1046, 0, 0.14, 0.045]], back: [[880, 622, 0, 0.16, 0.04]], start: [[659, 659, 0, 0.5, 0.05], [880, 880, 0.09, 0.5, 0.05], [1318, 1318, 0.18, 0.9, 0.05]] }[k] ?? []).forEach(([f, to, t, len, vol]) => sound.note({ f, to, t, len, vol, type: 'sine' })); } };
  const openTitle = async () => { if (moving) return; if (net?.active) { together.notice('Bạn đang trong phòng chung. Rời phòng rồi hãy về màn hình chính.'); return; } keep(); moving = true; try { await title.wipe(async () => { settleDown(); title.show(HOOKS); tint(); size(); }); } finally { moving = false; } };
  /** Máy quay, đồ vật, giao diện sau khi nhân vật đã đứng đúng chỗ. */
  const after = dt => {

    const inside = modules.inside(actor.x, actor.z); indoor += ((inside ? 1 : 0) - indoor) * (1 - Math.exp(-dt * 4));
    focus.set(actor.x, me.y + (me.seated ? (ride.on?.kind === 'bike' ? 1.55 : 1.1) : 1.4), actor.z);
    const f = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    let d = 0;
    if (fly) { d = 9; camera.position.set(fly.x, fly.y, fly.z); const near = fly.y > 12 ? Math.min(1.5, fly.y * 0.03) : 0.12; if (Math.abs(near - camera.near) > 0.02) { camera.near = near; camera.updateProjectionMatrix(); } focus.copy(camera.position).addScaledVector(f, Math.min(60, Math.max(4, (fly.y - 1) / Math.max(0.3, Math.sin(Math.max(0.1, pitch)))))); }
    else if (!first) {
      const max = inside ? Math.min(dist, 2.6) : dist, roof = inside ? inside.bbox.max.y - 0.2 : Infinity;
      const leafy = CROWNS.filter(c => Math.hypot(c.x - focus.x, c.z - focus.z) < max + c.r && Math.hypot(c.x - focus.x, c.y - focus.y, c.z - focus.z) > c.r + 0.3);
      for (d = 0.15; d < max; d += 0.12) { eye.copy(focus).addScaledVector(f, -d); if (leafy.some(c => Math.hypot(eye.x - c.x, eye.y - c.y, eye.z - c.z) < c.r) || eye.y > roof || eye.y < nav.floorAt(eye.x, eye.z, eye.y) + 0.2 || nav.hit(eye.x, eye.z, eye.y - 0.12, eye.y + 0.12, 0.12)) { d -= 0.12; break; } }
      d = Math.max(0.05, Math.min(d, max)); camera.position.copy(focus).addScaledVector(f, -d);
    } else camera.position.copy(focus).y += 0.05;
    camera.lookAt(eye.copy(camera.position).add(f));
    me.root.visible = d > 0.55;

    camera.updateMatrixWorld(); net?.update(dt, camera); actor.busy = me.seated || !!walkTo; actor.ride = !!ride.on; people.update(dt, camera); cats.update(Math.min(dt, .1), camera, actor, ride.on ? 3 : pace); tags();
    modules.update(dt, actor.x, actor.z, { camera }, () => sky.t);
    if (tamCu && !ride.on) { look(yaw, 0.2, tamCu); tamCu = 0; }
    for (const r of ride.list) r.g.visible = r === ride.on || r.kind !== 'bike' || Math.hypot(r.x - actor.x, r.z - actor.z) < 110; // xe đạp ở rất xa khỏi vẽ
    glow.update(dt, talk.step, actor, camera); sky.update(dt, camera, focus, indoor); { const p = camera.position; if ((roofT -= dt) <= 0) { roofT = 0.25; roof = !fly && (indoor > 0.5 || underHill(p.x, p.z) !== null && p.y < underHill(p.x, p.z) + 6 || !!nav.hit(actor.x, actor.z, actor.y + 2, actor.y + 7, 0.05) || ride.on?.kind === 'lift'); } rain.update(dt, roof, sky.t); { const sea = THREE.MathUtils.smoothstep(focus.z, 20, 62), high = THREE.MathUtils.smoothstep(actor.y, 4, 16), k = roof || indoor > 0.5 ? 0 : Math.max(0.55, 0.55 + 0.45 * Math.max(sea, high), WET.uRain.value); AIR.k += (k - AIR.k) * (1 - Math.exp(-dt * 1.5)); } } scenery.focus.x = fly ? focus.x : actor.x; scenery.focus.z = fly ? focus.z : actor.z; scenery.hour = people.hour; scenery.update(dt, camera); sound.update(dt, { x: actor.x, z: actor.z, y: actor.y, yaw, speed: ride.on ? Math.abs(ride.v) : me.seated ? 0 : pace, ride: ride.on?.kind ?? null, ground: () => underfoot(actor.x, actor.z, actor.y, !!inside && inside.id !== 'empty-land'), night: !!sky.t.night, inside: indoor > 0.5, rain: WET.uRain.value, ...scenery.near }); music.update(dt, actor.x, actor.z, actor.y); rail();
    if ((tick += dt) > 0.15) {
      tick = 0; if (Math.random() < 0.3) tint(); if (mirror && !drown && WET.uMirrorY.value.y) { lag = fps < 18 && !document.hidden ? lag + 0.15 : 0; if (lag > 3) { lag = 0; if (mirror.every < 8) mirror.ease(); else if (fps < 7 && !weak) drown = true; } } /* máy chậm thì gương nhỏ và thưa hơn; quá đuối mới tắt hẳn */ people.mode(net?.active); panel.led(net?.active && !net.leads ? net.leadName : null); if (people.flow && people.flow[0] !== time) { setTime(people.flow[0]); panel.press('time', 'auto'); } talk.tick(yaw); if (net?.active) modules.sync(shared); near = modules.interactions(actor.x, actor.z)[0] ?? null; if (!near && (!me.act || me.act.loop && !me.seated && !me.rising) && me.pace < 0.15) { const seat = seatNear(); if (seat) near = { seat, label: 'Ngồi nghỉ' }; } if (!near || near.seat) { const b = people.nearest(2.1); if (b && (!near || Math.hypot(b.x - actor.x, b.z - actor.z) < 1.3)) near = { person: b, label: `Hỏi chuyện ${b.f.name}` }; }
      { const t = talk.here(); if (ride.on) near = { ride: ride.on, label: { bike: 'Xuống xe', boat: 'Lên bờ', lift: ride.on.kind !== 'lift' ? '' : ride.on.docked ? (Math.abs(ride.on.u - ride.from) > 0.5 ? 'Xuống cabin' : 'Sắp chạy') : `Đổi dáng ngồi · ${Math.ceil(ride.on.left)} giây nữa tới ${(ride.from > 0.5 ? ride.on.line.a : ride.on.line.b).name}` }[ride.on.kind] }; else if (!me.seated && !me.rising && (!near || near.seat)) { const r = ride.near(net?.active); if (r) near = { ride: r, label: r.kind === 'bike' ? 'Lên xe đạp' : r.kind === 'lift' ? `Cáp treo đi ${ride.goal(r)}` : r.route ? 'Thuyền ra biển' : 'Lên thuyền' }; else if (!net?.active) { const s = ride.wait(); if (s !== null) near = { call: true, label: ride.rush === ride.line ? `Cabin tới sau ${s} giây` : `Gọi cabin (${s} giây)` }; } } if (t) near = { tale: t, label: t.act }; if (!ride.on && people.on && people.quarrel.can(actor)) near = { calm: true, label: 'Can hai người ra' }; if (fly) near = { label: 'Về nhân vật' }; else if (!near && !net?.active && actor.x > W.station.x[0] - 0.5 && actor.x < W.station.x[1] + 0.5 && Math.abs(actor.z - 61.2) < 1.6) near = { world: 'thanh-pho.html', label: 'Đón tàu sang Thành phố' }; }
      if ((beat = (beat + 1) % 14) === 0 && panel.open === 'folk') panel.town(people); $('act').hidden = !near || !!talk.who || !!talk.telling; if (near) $('act').textContent = near.label;
      const zone = W.zones.find(z => actor.x >= z.x[0] && actor.x <= z.x[1] && actor.z >= z.z[0] && actor.z <= z.z[1]), loading = modules.items.find(m => m.status === 'loading');
      $('where').textContent = loading ? `Đang tải ${loading.def.name.toLowerCase()}…` : inside && inside.id !== 'empty-land' ? inside.def.name : zone?.name ?? W.scenic.find(z => actor.x >= z.x[0] && actor.x <= z.x[1] && actor.z >= z.z[0] && actor.z <= z.z[1])?.name ?? 'Đường dạo';
      $('studio').href = modules.inside(actor.x, actor.z)?.def.studio ?? './';
      drawMap();
    }
    draw(); people.ease(gl.info.render);
  };
  scene.getObjectByName('scenery').traverse(o => { if (o.isMesh && !o.isInstancedMesh) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) if (a && !a.isInterleavedBufferAttribute) a.onUpload(function () { this.array = null; }); } }); // lưới tĩnh đã lên card thì bỏ bản trong máy
  await say('Đang chuẩn bị ánh sáng và chất liệu'); await Promise.race([gl.compileAsync(scene, camera), new Promise(r => setTimeout(r, 15000))]);
  if (lost) return;
  setTimeout(finish, 8000); addEventListener('pagehide', finish);
  const frame = () => {
    const real = clock.getDelta(), dt = Math.min(0.1, real); try { step(dt); } catch (e) { draw(); setTimeout(() => { throw e; }); } // một lỗi lẻ không được làm đứng hình cả thế giới
    if (dt > 0) { fps += (1 / dt - fps) * 0.05; if (sharp.frame(real, modules.items.some(m => m.status === 'loading'))) size(); }
  }, Q = new URLSearchParams(location.search);
  // mở lại sau khi hết bộ nhớ, vào bằng link mời hoặc ?vao=1 thì đi thẳng vào thế giới
  if (back || Q.has('cung') || Q.has('vao')) { title.hide(); if (!back) scenery.plane.pass(OPENING.plane); } else { step(1 / 30); title.show(HOOKS); } tint();
  gl.setAnimationLoop(frame); $('load').hidden = true;
  /** Cho kiểm thử trong trình duyệt. */
  window.__world = { title, trip, enter, goSpot, openTitle, SPOTS, OPENING, get fly() { return fly; }, setFly, goMap, landing, cats, talk, music, underfoot, ride, glow, sky, scenery, sharp, people, together, get net() { return net; }, panel, sound, me, GYM_SPEED, perform, jump, interact, actor, nav, modules, teleport, setTime, mirror, rain, WET, get wx() { return wx; }, step, scene, camera, gl, keys, depth, draw, info: () => ({ ...gl.info.render, ...depth?.info, memory: { ...gl.info.memory }, fps: Math.round(fps) }), view: (y, p, d, fp = false) => { yaw = y; pitch = p; dist = d; first = fp; } };
}
