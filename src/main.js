import '@fontsource/be-vietnam-pro/400.css'; import '@fontsource/be-vietnam-pro/600.css'; import '@fontsource/be-vietnam-pro/700.css'; import '@fontsource/patrick-hand';
import * as THREE from 'three';
import { RendererManager } from './core/Renderer.js'; import { CameraRig } from './core/CameraRig.js'; import { LightingManager } from './core/Lighting.js';
import { Classroom, ROOM, PLACES } from './environment/Classroom.js'; import { loadCharacter } from './character/CharacterLoader.js'; import { CharacterController } from './character/CharacterController.js';
import { parseCommand } from './ai/CommandParser.js'; import { ActionQueue } from './ai/ActionQueue.js'; import { ControlOwnership } from './hybrid/ControlOwnership.js'; import { ManualInput } from './controls/ManualInput.js'; import { UI, SHIRTS, SKIRTS, THUMBS } from './ui/UI.js';

const canvas = document.getElementById('view'); let act = {}; const ui = new UI(new Proxy({}, { get: (_, k) => (...a) => act[k]?.(...a) }));
start().catch(e => { console.error(e); ui.fail(/WebGL/i.test(e.message) ? 'Thiết bị hoặc trình duyệt này chưa bật WebGL 2. Hãy thử Chrome, Edge hoặc Safari bản mới.' : `Lỗi: ${e.message}. Hãy tải lại trang.`); });

async function start() {
  const R = new RendererManager(canvas), scene = new THREE.Scene(); scene.background = new THREE.Color('#ece7dd');
  const url = p => new URL(p, document.baseURI).href, TL = new THREE.TextureLoader(), tex = async (p, srgb = true, wrap = true) => { const t = await TL.loadAsync(url(p)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const [floor, floorR, wood, garden, mask] = await Promise.all([tex('textures/floor.jpg'), tex('textures/floor_r.jpg', false), tex('textures/wood.jpg'), tex('textures/garden.jpg', true, false), tex('textures/outfit_mask.png', false, false), document.fonts.load('122px "Patrick Hand"', 'Học để hiểu ω ⁻ ᵃ').catch(() => 0)]); mask.flipY = false; mask.needsUpdate = true; ui.progress(0.12);
  const asset = await loadCharacter(url('models/linh.glb'), mask, p => ui.progress(0.12 + p * 0.78)); ui.progress(0.93, 'Đang dựng phòng và ánh sáng…'); await new Promise(r => setTimeout(r, 30));
  const room = new Classroom({ floor, floorR, wood, garden }); scene.add(room.group, asset.root);
  const ch = new CharacterController(asset, room), cam = new CameraRig(canvas, ROOM), light = new LightingManager(scene, room); R.attach(scene, cam.camera);

  // ---- hàng đợi AI và quyền điều khiển
  const LABEL = i => ({ goto: `đi đến ${PLACES[i.place]?.name ?? 'chỗ bạn'}`, sit: 'ngồi vào bàn', chin: 'chống cằm', stand: 'đứng lên', wave: 'vẫy tay', talk: 'trò chuyện', lookAround: 'nhìn quanh', move: 'di chuyển', turn: 'xoay người', look: 'quay đầu', face: 'đổi biểu cảm', point: 'đi tới điểm đã chọn' })[i.type];
  const run = async (i, s) => {
    switch (i.type) {
      case 'goto': return ch.goto(i.place, s, i.run, cam.camera); case 'point': return ch.walkTo(i.x, i.z, s); case 'sit': return ch.sit(s); case 'chin': return ch.sit(s, true); case 'stand': return ch.stand(s);
      case 'wave': return ch.gesture('Wave', s); case 'talk': return ch.gesture('Talk', s); case 'lookAround': if (ch.seated) { for (const d of ['left', 'right', 'camera']) { ch.face.look(d); await ch.wait(1.2, s); } return; } return ch.gesture('Look', s);
      case 'move': return ch.move(i.dir, i.d, i.run, s); case 'turn': return ch.turnBy(i.deg, s); case 'look': if (ch.anim.name === 'Chin') ch.anim.play('SitDesk', { fade: 0.8 }); ch.face.look(i.dir); return ch.wait(0.8, s); case 'face': setFace(i.mood); return ch.wait(0.4, s);
    }
  };
  const q = new ActionQueue(run, (q, err) => {
    if (err) { ui.status(err.message, 'err'); ui.task([]); return; }
    if (q.state === 'running') { ui.status(`Đang ${LABEL(q.current)}${q.items.length ? `, còn ${q.items.length} việc` : ''}`, 'run'); ui.task([]); }
    else if (q.state === 'paused') { ui.status(`Tạm dừng: ${LABEL(q.items[0])}`, 'pause'); ui.task([['Tiếp tục', () => act.cmd('tiếp tục')], ['Hủy', () => act.cmd('hủy')]]); } else { ui.status('Sẵn sàng'); ui.task([]); }
  });
  const own = new ControlOwnership(q, o => { ui.mode(o.mode); if (o.owner === 'human') ui.status('Bạn đang điều khiển', 'run'); else if (q.state === 'idle') ui.status('Sẵn sàng'); else if (q.state === 'paused') q.onChange(q); });
  const setFace = m => { ch.face.mood = m; ui.press('face', m); }; let outfit = [SHIRTS[0][0], SKIRTS[0][0]]; const dress = () => { ch.setOutfit(...outfit); ui.press('shirt', outfit[0]); ui.press('skirt', outfit[1]); };
  const submit = list => { if (q.state === 'paused') q.cancel(true); if (q.state === 'running') q.replace(list); else q.push(list); }; // lệnh mới thay lệnh cũ, không chạy hai lệnh xung đột
  const direct = i => { if (own.mode === 'human') { q.cancel(true); q.push([i]); } else submit([i]); };
  act = {
    mode: m => own.setMode(m),
    cmd: text => { if (!own.allowAI()) return; const { intents, unknown } = parseCommand(text); if (!intents.length) { ui.status(`Chưa hiểu "${text}". Thử: đi đến bảng, ngồi xuống, vẫy tay`, 'err'); return; } const ctl = intents[0].type;
      if (ctl === 'stop') return act.stop(); if (ctl === 'resume') { if (!q.resume()) ui.status('Không có việc nào đang tạm dừng'); return; } if (ctl === 'cancel') { q.cancel(); return; }
      submit(intents.filter(i => !['stop', 'resume', 'cancel'].includes(i.type))); if (unknown.length) ui.status(`Bỏ qua phần chưa hiểu: "${unknown[0]}"`, 'err'); },
    stop: () => { q.pause() || q.cancel(true); ch.face.talk = 0; if (q.state !== 'paused') ui.status('Đã dừng'); },
    anim: a => direct({ idle: { type: 'stand' }, stand: { type: 'stand' }, walk: { type: 'move', dir: 'forward', d: 2.4 }, run: { type: 'move', dir: 'forward', d: 3.5, run: true }, sit: { type: 'sit' }, wave: { type: 'wave' }, look: { type: 'lookAround' }, talk: { type: 'talk' } }[a]),
    view: v => { cam.setView(v, ch); ui.press('view', v); }, face: setFace, shirt: c => { outfit[0] = c; dress(); }, skirt: c => { outfit[1] = c; dress(); },
    mood: m => { light.setMood(m, R.renderer); ui.press('mood', m); save('mood', m); }, quality: l => { R.setQuality(l, light.shadowLights); ui.press('quality', l); save('q', l); }, layout: () => layout(true),
  };
  const save = (k, v) => { try { localStorage.setItem('a3cs-' + k, v); } catch { /* bỏ qua */ } }, read = k => { try { return localStorage.getItem('a3cs-' + k); } catch { return null; } };
  const input = new ManualInput(canvas, document.getElementById('stick'), cam.camera, room.floorHit, p => { if (own.mode !== 'human' && own.mode !== 'hybrid') return; q.cancel(true); q.push([{ type: 'point', x: p.x, z: p.z }]); });
  const layout = refit => { R.resize(innerWidth, innerHeight); cam.resize(innerWidth, innerHeight, ui.padding()); if (refit) cam.setView(cam.view, ch); }; addEventListener('resize', () => layout(true));
  own.setMode('hybrid'); setFace('smile'); dress(); layout(false); act.mood(['day', 'golden', 'soft'].includes(read('mood')) ? read('mood') : 'day'); act.quality(['low', 'medium', 'high'].includes(read('q')) ? read('q') : (ui.mobile || (navigator.hardwareConcurrency || 4) < 6 ? 'medium' : 'high'));
  ch.startSeated(); const v0 = 'hero'; ui.press('view', v0); cam.setView(v0, ch, true);
  // ---- ba ảnh xem trước: vẽ thật từ camera phụ, mỗi lần một ảnh để nhẹ máy
  const tcam = new THREE.PerspectiveCamera(34, 0.94, 0.05, 40); let ti = 0, tt = 0;
  const thumb = i => { const c = ui.thumbs[i], W = c.canvas.width, H = c.canvas.height, r = R.renderer, d = r.getPixelRatio(), w = W / d, h = H / d; if (R.w < w || R.h < h) return; cam.place(tcam, THUMBS[i][0], ch, 1.05); r.setViewport(0, R.h - h, w, h); r.setScissor(0, R.h - h, w, h); r.setScissorTest(true); r.shadowMap.autoUpdate = false; r.render(scene, tcam); r.shadowMap.autoUpdate = true; c.drawImage(canvas, 0, 0, W, H, 0, 0, W, H); r.setScissorTest(false); r.setViewport(0, 0, R.w, R.h); };
  const head = new THREE.Vector3(), draw = () => { ch.bones.Head.getWorldPosition(head); R.focus(head.distanceTo(cam.camera.position) - 0.06); R.render(); };

  // ---- vòng lặp chính
  let driving = false, last = performance.now(), slow = 0, frames = 0, acc = 0;
  const step = dt => {
    const d = input.read(); if (d && own.humanInput()) { driving = true; ch.drive(dt, d.x, d.z, d.run); } else if (driving) { driving = false; ch.driveStop(); own.humanRelease(); }
    ch.update(dt, cam.camera); cam.update(dt, ch); light.update(dt, ch, cam.camera);
  };
  const loop = now => { const raw = (now - last) / 1000; last = now; step(Math.min(raw, 0.05)); if (!ui.mobile && (tt += raw) > (R.level === 'low' ? 1.2 : 0.35)) { tt = 0; thumb(ti = (ti + 1) % 3); } draw();
    acc += raw; if (++frames === 60) { const fps = 60 / acc; frames = acc = 0; slow = fps < 24 ? slow + 1 : 0; if (slow >= 3 && R.level !== 'low' && !document.hidden) { slow = 0; act.quality(R.level === 'high' ? 'medium' : 'low'); ui.status('Đã tự giảm đồ họa để chạy mượt hơn'); } } };
  step(0.016); draw(); if (!ui.mobile) for (const i of [0, 1, 2]) thumb(i); draw(); ui.progress(1); ui.ready(); const test = new URLSearchParams(location.search).has('test'); if (!test) R.renderer.setAnimationLoop(loop);
  if (test) { window.app = { draw, thumb, ch, cam, R, light, q, own, room, act, step, input, THREE, scene }; window.ready = 1; }
}
