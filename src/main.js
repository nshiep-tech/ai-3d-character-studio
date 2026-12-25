import '@fontsource/be-vietnam-pro/400.css'; import '@fontsource/be-vietnam-pro/600.css'; import '@fontsource/be-vietnam-pro/700.css'; import '@fontsource/patrick-hand';
import * as THREE from 'three';
import { RendererManager } from './core/Renderer.js'; import { CameraRig } from './core/CameraRig.js'; import { LightingManager } from './core/Lighting.js';
import { Classroom, ROOM, PLACES } from './environment/Classroom.js'; import { RoomEditor } from './environment/RoomEditor.js'; import { loadCharacter } from './character/CharacterLoader.js'; import { Wardrobe, WEAR, COLORS, DEFAULT, validWear } from './character/Wardrobe.js'; import { CharacterController } from './character/CharacterController.js';
import { parseCommand, isOrder } from './ai/CommandParser.js'; import { Brain, SCENES } from './ai/Brain.js'; import { Memory } from './ai/Memory.js'; import { Gemini, VOICES } from './ai/Gemini.js'; import { MiniMap, whereAmI } from './ui/MiniMap.js'; import { Voice } from './ai/Voice.js'; import { ActionQueue } from './ai/ActionQueue.js'; import { ControlOwnership } from './hybrid/ControlOwnership.js'; import { ManualInput } from './controls/ManualInput.js'; import { UI, SHIRTS, SKIRTS, THUMBS } from './ui/UI.js';

const canvas = document.getElementById('view'); let act = {}; const ui = new UI(new Proxy({}, { get: (_, k) => (...a) => act[k]?.(...a) }));
const gpu = () => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return 'không có WebGL'; const x = g.getExtension('WEBGL_debug_renderer_info'); return `${g instanceof WebGLRenderingContext ? 'chỉ có WebGL 1' : 'WebGL 2'}, ${x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'không rõ card'}`; } catch { return 'không rõ'; } };
const slowLoad = setTimeout(() => { const m = document.getElementById('loadmsg'); if (m) m.textContent = 'Mạng hơi chậm, mô hình nặng khoảng 7 MB. Bạn chờ thêm chút nhé…'; }, 20000);
const crash = e => { console.error(e); clearTimeout(slowLoad); const no3d = /WebGL/i.test(e.message); ui.fail(no3d ? 'Máy hoặc trình duyệt này chưa chạy được đồ họa 3D (WebGL 2). Hãy thử mở bằng Chrome hoặc Safari trên điện thoại, hoặc bật "Tăng tốc đồ họa" trong cài đặt trình duyệt.' : `Lỗi: ${e.message}. Hãy tải lại trang.`, `Thông tin để gửi hỗ trợ: ${gpu()}; ${navigator.userAgent}`); };
start().catch(crash);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); try { localStorage.setItem('a3cs-q', 'low'); } catch { /* bỏ qua */ } document.getElementById('lost').hidden = false; });

async function start() {
  const R = new RendererManager(canvas), scene = new THREE.Scene(); scene.background = new THREE.Color('#ece7dd');
  const url = p => new URL(p, document.baseURI).href, TL = new THREE.TextureLoader(), tex = async (p, srgb = true, wrap = true) => { const t = await TL.loadAsync(url(p)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const [floor, floorR, wood, garden, mask] = await Promise.all([tex('textures/floor.jpg'), tex('textures/floor_r.jpg', false), tex('textures/wood.jpg'), tex('textures/garden.jpg', true, false), tex('textures/outfit_mask.png', false, false), document.fonts.load('122px "Patrick Hand"', 'Học để hiểu ω ⁻ ᵃ').catch(() => 0)]); mask.flipY = false; mask.needsUpdate = true; ui.progress(0.12);
  const asset = await loadCharacter(url('models/linh.glb'), mask, p => ui.progress(0.12 + p * 0.78)); ui.progress(0.93, 'Đang dựng phòng và ánh sáng…'); await new Promise(r => setTimeout(r, 30));
  const room = new Classroom({ floor, floorR, wood, garden }); scene.add(room.group, asset.root);
  const ch = new CharacterController(asset, room), cam = new CameraRig(canvas, ROOM), light = new LightingManager(scene, room); R.attach(scene, cam.camera);

  const save = (k, v) => { try { localStorage.setItem('a3cs-' + k, v); } catch { /* bỏ qua */ } }, read = k => { try { return localStorage.getItem('a3cs-' + k); } catch { return null; } };
  const ward = new Wardrobe(asset, url('models/tu-do.glb')); const J = k => { try { return JSON.parse(read(k)) ?? {}; } catch { return {}; } }; let wear = validWear(J('wear'));
  // ---- thay đồ: đổi ngay, tự lưu; món ngoài bộ mặc định tải thêm khoảng 1,3 MB ở lần đầu
  const showWear = () => { for (const k in WEAR) ui.press(k, wear[k]); for (const k in COLORS) ui.press(k, wear[k]); };
  const setWear = async (p, keep = true) => { wear = validWear({ ...wear, ...p }); showWear(); const slow = setTimeout(() => ui.wearHint('Đang lấy đồ từ tủ…'), 250), ok = await ward.apply(wear); clearTimeout(slow); if (!ok) { wear = { ...ward.now }; showWear(); } ui.wearHint(ok ? '' : 'Chưa tải được tủ đồ. Bạn kiểm tra mạng rồi chọn lại nhé.'); if (keep && ok) saveWear(); return ok; }, saveWear = () => save('wear', JSON.stringify({ ...wear, shirt: outfit[0], skirt: outfit[1] }));
  // ---- hàng đợi AI và quyền điều khiển
  const GEST = { nod: ['Nod', 'gật đầu'], shake: ['Shake', 'lắc đầu'], bow: ['Bow', 'cúi chào'], clap: ['Clap', 'vỗ tay'], laugh: ['Laugh', 'cười'], think: ['Think', 'suy nghĩ'], shrug: ['Shrug', 'nhún vai'], present: ['Present', 'trình bày'], stretch: ['Stretch', 'vươn vai'], cheer: ['Cheer', 'reo mừng'], listen: ['Listen', 'lắng nghe'], talk2: ['Talk2', 'trò chuyện'], talk3: ['Talk3', 'trò chuyện'] };
  const LABEL = i => i.type === 'wear' ? 'thay đồ' : GEST[i.type]?.[1] ?? ({ goto: `đi đến ${PLACES[i.place]?.name ?? 'chỗ bạn'}`, sit: 'ngồi vào bàn', chin: 'chống cằm', stand: 'đứng lên', wave: 'vẫy tay', talk: 'trò chuyện', lookAround: 'nhìn quanh', move: 'di chuyển', turn: 'xoay người', look: 'quay đầu', face: 'đổi biểu cảm', point: 'đi tới điểm đã chọn', say: 'nói', faceCam: 'quay về phía bạn', faceRoom: 'quay xuống lớp', sitThink: 'suy nghĩ' }[i.type]);
  const run = async (i, s) => {
    if (GEST[i.type]) { if (ch.state === 'seated') { if (i.type === 'think') return ch.deskGesture('SitThink', s); if (i.type === 'shrug') return ch.deskGesture('SitShrug', s); if (i.soft) { if (i.type === 'nod' || i.type === 'shake') return ch.face.gesture(i.type, d => ch.wait(d, s)); return; } } return ch.gesture(GEST[i.type][0], s); }
    switch (i.type) {
      case 'wear': if (!await setWear(i.wear)) throw new Error('Chưa tải được tủ đồ'); return ch.wait(0.5, s);
      case 'say': return new Promise(r => { speech(i.text); const t = setInterval(() => { if (s.aborted) voice.hush(); if (s.aborted || !voice.speaking) { clearInterval(t); r(); } }, 60); });
      case 'faceCam': return ch.turnTo(Math.atan2(cam.camera.position.x - ch.pos.x, cam.camera.position.z - ch.pos.z), s); case 'faceRoom': await ch.turnTo(0, s); if (!s.aborted) cam.setView(cam.view, ch); return; case 'sitThink': if (ch.state !== 'seated') await ch.sit(s); return s.aborted ? undefined : ch.deskGesture('SitThink', s);
      case 'goto': return ch.goto(i.place, s, i.run, cam.camera); case 'point': return ch.walkTo(i.x, i.z, s); case 'sit': return ch.sit(s); case 'chin': return ch.sit(s, true); case 'stand': return ch.stand(s);
      case 'wave': if (i.soft && ch.state === 'seated') return ch.face.gesture('nod', d => ch.wait(d, s)); return ch.gesture('Wave', s); case 'talk': return ch.gesture('Talk', s); case 'lookAround': if (ch.seated) { for (const d of ['left', 'right', 'camera']) { ch.face.look(d); await ch.wait(1.2, s); } return; } return ch.gesture('Look', s);
      case 'move': return ch.move(i.dir, i.d, i.run, s); case 'turn': return ch.turnBy(i.deg, s); case 'look': if (ch.anim.name === 'Chin') ch.anim.play('SitDesk', { fade: 0.8 }); ch.face.look(i.dir); return ch.wait(0.8, s); case 'face': setFace(i.mood); return ch.wait(0.4, s);
    }
  };
  const q = new ActionQueue(run, (q, err) => {
    if (err) { ui.status(err.message, 'err'); ui.task([]); return; }
    if (q.state === 'running') { ui.status(`Đang ${LABEL(q.current)}${q.items.length ? `, còn ${q.items.length} việc` : ''}`, 'run'); ui.task([]); }
    else if (q.state === 'paused') { ui.status(`Tạm dừng: ${LABEL(q.items[0])}`, 'pause'); ui.task([['Tiếp tục', () => act.cmd('tiếp tục')], ['Hủy', () => act.cmd('hủy')]]); } else { ui.status('Sẵn sàng'); ui.task([]); }
  });
  const own = new ControlOwnership(q, o => { ui.mode(o.mode); if (o.owner === 'human') ui.status('Bạn đang điều khiển', 'run'); else if (q.state === 'idle') ui.status('Sẵn sàng'); else if (q.state === 'paused') q.onChange(q); });
  const setFace = m => { ch.face.mood = m; ui.press('face', m); }; const w0 = J('wear'), pick = (l, v) => (l.some(x => x[0] === v) ? v : l[0][0]); let outfit = [pick(SHIRTS, w0.shirt), pick(SKIRTS, w0.skirt)]; const dress = () => { ch.setOutfit(...outfit); ui.press('shirt', outfit[0]); ui.press('skirt', outfit[1]); };
  const submit = list => { if (q.state === 'paused') q.cancel(true); if (q.state === 'running') q.replace(list); else q.push(list); }; // lệnh mới thay lệnh cũ, không chạy hai lệnh xung đột
  const direct = i => { if (own.mode === 'human') { q.cancel(true); q.push([i]); } else submit([i]); };
  // ---- giọng nói và bộ não: nghe → hiểu → nói + hành động, tất cả trong trình duyệt
  const voice = new Voice({
    speak: (on, t) => { ch.face.speech = on ? 1 : 0; touch(); if (on) { ui.caption('me', t); } else { ui.fade('me', 2600); if (q.state === 'running' && q.current?.auto) q.cancel(); } },
    listen: on => { ui.mic(on); touch(); if (on) { ui.status('Đang nghe bạn nói…', 'run'); ui.caption('you', '…'); } else { ui.fade('you', 2600); if (q.state === 'idle') ui.status('Sẵn sàng'); } },
    hear: (t, done) => { ui.caption('you', t); if (done) act.cmd(t); }, hands: on => { ui.toggle('hands', on); }, mute: w => { ui.status(w, 'err'); ui.voiceHint(w); }, error: m => { ui.caption('you', ''); ui.status(m, 'err'); },
  });
  let store = { get: k => read(k), set: (k, v) => save(k, v) }; const mem = new Memory(store), brain = new Brain({ store, mem }); let calm = 0, auto = true; const touch = () => { calm = 0; };
  const sess = { get: k => { try { return sessionStorage.getItem('a3cs-' + k); } catch { return null; } }, set: (k, v) => { try { v ? sessionStorage.setItem('a3cs-' + k, v) : sessionStorage.removeItem('a3cs-' + k); } catch { /* bỏ qua */ } } };
  const gem = new Gemini({ session: sess, local: { get: k => read(k), set: (k, v) => { try { v ? localStorage.setItem('a3cs-' + k, v) : localStorage.removeItem('a3cs-' + k); } catch { /* bỏ qua */ } } } }); let turn = 0;
  for (const [r, t] of mem.log) gem.remember(r, t); mem.on = () => ui.memory(mem.facts); ui.memory(mem.facts); const heard = (u, m) => { mem.turn('user', u); mem.turn('model', m); };
  const speech = t => { voice.say(t); };
  // giọng Gemini: dùng chung khóa; hết lượt thì nghỉ 10 phút rồi thử lại, trong lúc đó dùng giọng của máy
  const gv = { on: read('gvoice') !== '0', name: VOICES.some(v => v[0] === read('gname')) ? read('gname') : VOICES[0][0], best: read('gbest') === '1', rest: 0 };
  voice.synth = { ready: () => gem.on && gv.on && Date.now() > gv.rest, id: () => gv.name + gv.best, make: t => gem.speak(t, gv.name, gv.best), fail: e => { console.warn('Giọng Gemini:', e.message); gv.rest = Date.now() + (e.kind === 'quota' ? 6e5 : 6e4); ui.voiceHint(e.kind === 'quota' ? 'Giọng Gemini đã hết lượt miễn phí lúc này, tạm dùng giọng của máy.' : `Giọng Gemini chưa dùng được (${e.message}) Tạm dùng giọng của máy.`); } };
  const showVoice = () => { ui.toggle('gvoice', gv.on); ui.press('gname', gv.name); ui.press('gbest', gv.best ? '1' : '0'); };
  const toCam = () => Math.atan2(cam.camera.position.x - ch.pos.x, cam.camera.position.z - ch.pos.z);
  const talkPose = () => { if (ch.state === 'stand' && q.state === 'idle' && own.mode !== 'human') q.push([{ type: Math.random() < 0.5 ? 'talk2' : 'talk3', auto: true }]); };
  const converse = async text => {
    const id = ++turn; let r = brain.reply(text, gem.on), failed = false;
    if (gem.on && r.open) { // câu mở: hỏi Gemini; lệnh, tính toán, trí nhớ và an toàn vẫn do bộ não có sẵn xử lý
      voice.hush(); ui.caption('you', text); ui.caption('me', 'Để mình nghĩ một chút…'); ui.status('Linh đang nghĩ…', 'run'); let err = null;
      try { r = await gem.ask(text, { name: brain.name, time: new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'full', timeStyle: 'short' }), where: whereAmI(ch).toLowerCase(), facts: mem.facts, wear: Object.keys(WEAR).map(k => WEAR[k].find(x => x[0] === wear[k])?.[1]).filter(Boolean).join(', ') }); for (const f of r.keep ?? []) mem.add(f); const cmd = r.command ? parseCommand(r.command).intents.filter(i => !['stop', 'resume', 'cancel'].includes(i.type)) : []; if (cmd.length) { r.act = cmd; r.cmd = true; } ui.gemini(gem.model ? `Đang dùng ${gem.used}. Bản giỏi nhất tạm hết lượt nên câu trả lời có thể kém hơn.` : `Đang dùng ${gem.used}, bản giỏi nhất trong gói miễn phí.`, true, gem.kept); } catch (e) { err = e; }
      if (id !== turn) return; if (err) { failed = true; ui.gemini(err.message, true); ui.status('Gemini lỗi, đang dùng bộ não có sẵn', 'err'); if (r.act[0]?.type === 'shrug' || (r.cmd && !isOrder(text))) r = { say: err.message, act: [], mood: 'neutral' }; } else if (q.state === 'idle') ui.status('Sẵn sàng');
    } else if (gem.on) { gem.remember('user', text); gem.remember('model', r.say); }
    if (r.wipe) { gem.log = []; } else if (!failed) heard(text, r.say); if (r.mood) setFace(r.mood); ui.caption('you', text); ui.fade('you', 5000); const can = own.mode !== 'human';
    if (r.cmd && !can) { speech('Bạn đang tự điều khiển. Chuyển sang chế độ Kết hợp thì mình mới làm theo lệnh được nhé.'); return; }
    speech(r.say); if (!can) return; const away = Math.abs(Math.atan2(Math.sin(toCam() - ch.heading), Math.cos(toCam() - ch.heading))) > 0.9 && ch.state === 'stand' ? [{ type: 'faceCam' }] : []; if (r.cmd) submit(r.act); else if (r.act.length && q.state !== 'running') submit([...away, ...r.act.flatMap(a => (a.type === 'goto' && a.place !== 'seat' ? [a, { type: 'faceCam' }] : [{ ...a, soft: true }]))]); else if (away.length && q.state === 'idle') submit(away); else if (q.state === 'idle') talkPose();
  };
  // khi rảnh, nhân vật tự có cử chỉ nhỏ; dừng ngay khi người dùng tương tác
  const idleLife = dt => {
    if (edit.active || !auto || own.mode === 'human' || own.owner === 'human' || q.state !== 'idle' || voice.speaking || voice.listening) { calm = 0; return; } calm += dt; if (calm < idleLife.next) return; calm = 0; idleLife.next = 14 + Math.random() * 14;
    const a = ch.state === 'seated' ? ['chin', 'sit', 'sitThink', 'lookAround'] : ch.state === 'stand' ? ['lookAround', 'stretch', 'think', 'listen'] : []; const list = a.filter(x => x !== idleLife.last); if (list.length) q.push([{ type: idleLife.last = list[Math.floor(Math.random() * list.length)] }]);
  }; idleLife.next = 16;
  act = {
    keep: (k, v) => save(k, v), mic: () => { voice.unlock(); voice.toggle(); }, gesture: g => { voice.unlock(); direct({ type: g }); },
    scene: k => { if (!own.allowAI()) return; voice.unlock(); voice.hush(); submit(SCENES[k][1].map(i => ({ ...i }))); },
    gkey: async (k, keep) => { if (!k) { gem.setKey(''); ui.gemini('Đã xóa khóa. Đang dùng bộ não có sẵn.', false, false); return; } ui.gemini('Đang kiểm tra khóa…', gem.on); try { await gem.check(k); gem.setKey(k, keep); gv.rest = 0; hint(); ui.gemini('Đã kết nối. Giờ bạn có thể trò chuyện tự do.', true, keep); } catch (e) { ui.gemini(e.kind === 'net' ? 'Chưa kết nối được tới Google. Bạn thử lại nhé.' : `Chưa dùng được. ${e.message}`, gem.on); } },
    soundtest: async () => { voice.unlock(); voice.sound = true; ui.toggle('sound', true); save('sound', 1); gv.rest = 0; await voice._awake(); voice.tone(523, 0.35, 0.18); setTimeout(() => voice.tone(784, 0.4, 0.18), 260); setTimeout(() => speech('Bạn nghe thấy mình nói chưa?'), 800); setTimeout(() => { const w = voice.why(); ui.voiceHint(w || `Âm thanh đang mở, dùng ${voice.synth.ready() ? 'giọng Gemini' : 'giọng của máy'}. Nếu vẫn không nghe, hãy tăng âm lượng phương tiện và tắt chế độ im lặng.`); }, 1500); },
    forget: i => mem.remove(i), forgetall: () => { mem.clear(); gem.log = []; brain.setName(''); ui.status('Đã xóa toàn bộ trí nhớ'); },
    gname: n => { voice.unlock(); gv.name = n; gv.rest = 0; save('gname', n); showVoice(); if (gem.on && gv.on) speech('Xin chào, mình là Linh. Bạn nghe giọng này có dễ chịu không?'); else ui.voiceHint('Cần kết nối khóa Gemini và bật Giọng Gemini để nghe giọng này.'); },
    gbest: v => { gv.best = v === '1'; gv.rest = 0; save('gbest', v); showVoice(); },
    toggle: k => { voice.unlock(); if (k === 'gvoice') { gv.on = !gv.on; gv.rest = 0; save('gvoice', gv.on ? 1 : 0); showVoice(); hint(); } else if (k === 'map') { showMap(!map.on); save('map', map.on ? 1 : 0); } else if (k === 'sound') { voice.sound = !voice.sound; if (!voice.sound) voice.hush(); ui.toggle('sound', voice.sound); save('sound', voice.sound ? 1 : 0); hint(); } else if (k === 'auto') { auto = !auto; ui.toggle('auto', auto); save('auto', auto ? 1 : 0); } else if (!voice.canListen) voice.listen(); else voice.setHands(!voice.hands); },
    mode: m => own.setMode(m),
    cmd: text => { voice.unlock(); touch(); const { intents } = parseCommand(text), ctl = brain.quiz || !isOrder(text) ? null : intents[0]?.type;
      if (ctl === 'stop') return act.stop(); if (ctl === 'resume') { if (!q.resume()) ui.status('Không có việc nào đang tạm dừng'); return; } if (ctl === 'cancel') { voice.hush(); q.cancel(); return; } converse(text); },
    stop: () => { turn++; voice.hush(); if (q.current?.auto) q.cancel(true); q.pause() || q.cancel(true); ch.face.talk = 0; if (q.state !== 'paused') ui.status('Đã dừng'); },
    anim: a => direct({ idle: { type: 'stand' }, stand: { type: 'stand' }, walk: { type: 'move', dir: 'forward', d: 2.4 }, run: { type: 'move', dir: 'forward', d: 3.5, run: true }, sit: { type: 'sit' }, wave: { type: 'wave' }, look: { type: 'lookAround' }, talk: { type: 'talk' } }[a]),
    view: v => { cam.setView(v, ch); ui.press('view', v); }, face: setFace, shirt: c => { outfit[0] = c; dress(); saveWear(); }, skirt: c => { outfit[1] = c; dress(); saveWear(); },
    ...Object.fromEntries([...Object.keys(WEAR), ...Object.keys(COLORS)].map(k => [k, v => setWear({ [k]: v })])), wearreset: () => { outfit = [SHIRTS[0][0], SKIRTS[0][0]]; dress(); setWear(DEFAULT); },
    arrange: v => { const on = v === '1'; if (on === edit.active) return; if (on) { voice.hush(); voice.setHands(false); q.cancel(true); ch.driveStop(); } ui.arrange(on); R.renderer.clippingPlanes = on ? [[0, -1, 0, 1.95], [1, 0, 0, 4.85], [0, 0, 1, 4.85]].map(p => new THREE.Plane(new THREE.Vector3(p[0], p[1], p[2]), p[3])) : []; R.plan(on); if (on) { edit.start(canvas, cam); cam.plan(true, ch); } else { edit.stop(); cam.plan(false, ch); layout(true); } },
    edit: k => { if (k === 'left' || k === 'right') { if (!edit.rotate(k === 'left' ? 45 : -45)) ui.note('Chỗ này chật, chưa xoay được. Dời món đồ ra xa hơn nhé.'); } else if (k === 'remove') edit.remove(); else if (k === 'undo') edit.back(); else edit.reset(); },
    additem: k => { const r = edit.add(k); if (r === 'full') ui.note('Đã thêm đủ 24 món. Cất bớt rồi thêm tiếp nhé.'); else if (r === 'space') ui.note('Phòng hết chỗ trống cho món này. Cất bớt đồ rồi thử lại nhé.'); },
    mood: m => { light.setMood(m, R.renderer); ui.press('mood', m); save('mood', m); }, quality: l => { R.setQuality(l, light.shadowLights); ui.press('quality', l); save('q', l); }, layout: () => layout(true),
  };
  const edit = new RoomEditor(room, ch, { select: n => ui.selected(n, edit?.undo.length), change: o => save('room', JSON.stringify(o)) }); edit.load(J('room'));
  const input = new ManualInput(canvas, document.getElementById('stick'), cam.camera, room.floorHit, p => { if (edit.active) return; if (own.mode !== 'human' && own.mode !== 'hybrid') return; q.cancel(true); q.push([{ type: 'point', x: p.x, z: p.z }]); });
  const layout = refit => { R.resize(innerWidth, innerHeight); cam.resize(innerWidth, innerHeight, ui.padding()); if (cam.editing) cam.plan(true, ch); else if (refit) cam.setView(cam.view, ch); }; addEventListener('resize', () => layout(true));
  const map = new MiniMap(document.getElementById('map'), room, p => { q.cancel(true); q.push([{ type: 'point', x: p.x, z: p.z }]); }), showMap = v => { map.on = v; document.body.classList.toggle('nomap', !v); ui.toggle('map', v); }; showMap(read('map') !== '0');
  ui.gemini(gem.on ? 'Đang dùng Gemini để trò chuyện tự do.' : 'Chưa có khóa: đang dùng bộ não có sẵn.', gem.on, gem.kept);
  showVoice(); const hint = () => ui.voiceHint(gem.on && gv.on && voice.sound && voice.canListen ? 'Đang dùng giọng Gemini. Hết lượt miễn phí thì tự chuyển về giọng của máy.' : !voice.canListen ? 'Trình duyệt này không nghe được giọng nói. Bạn vẫn gõ câu được. Nên dùng Chrome, Edge hoặc Safari.' : voice.sound && !voice.voice ? 'Máy này chưa có giọng đọc tiếng Việt nên chỉ hiện phụ đề. Có thể cài thêm trong phần Chuyển văn bản thành giọng nói của máy.' : 'Bấm micro rồi nói. Trình duyệt có thể gửi tiếng nói tới dịch vụ nhận dạng của hãng.');
  voice.sound = read('sound') !== '0'; auto = read('auto') !== '0'; ui.toggle('sound', voice.sound); ui.toggle('auto', auto); ui.toggle('hands', false); hint(); setTimeout(() => { voice.find(); hint(); }, 1500); for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (!voice.ac || voice.ac.state !== 'running' || !voice.primed) voice.unlock(); }, { passive: true, capture: true }); if (read('menu') === '1') ui.menu(true);
  own.setMode('hybrid'); setFace('smile'); dress(); layout(false); act.mood(['day', 'golden', 'soft'].includes(read('mood')) ? read('mood') : 'day'); act.quality(R.weak ? 'low' : ['low', 'medium', 'high'].includes(read('q')) ? read('q') : (ui.mobile || (navigator.hardwareConcurrency || 4) < 6 ? 'medium' : 'high'));
  if (JSON.stringify(wear) !== JSON.stringify(DEFAULT)) await setWear({}, false); else showWear();
  ch.startSeated(); const v0 = 'hero'; ui.press('view', v0); cam.setView(v0, ch, true);
  // ---- ba ảnh xem trước: vẽ thật từ camera phụ, mỗi lần một ảnh để nhẹ máy
  const tcam = new THREE.PerspectiveCamera(34, 0.94, 0.05, 40); let ti = 0, tt = 0;
  const thumb = i => { const c = ui.thumbs[i], W = c.canvas.width, H = c.canvas.height, r = R.renderer, d = r.getPixelRatio(), w = W / d, h = H / d; if (R.w < w || R.h < h) return; cam.place(tcam, THUMBS[i][0], ch, 1.05); r.setViewport(0, R.h - h, w, h); r.setScissor(0, R.h - h, w, h); r.setScissorTest(true); r.shadowMap.autoUpdate = false; r.render(scene, tcam); r.shadowMap.autoUpdate = true; c.drawImage(canvas, 0, 0, W, H, 0, 0, W, H); r.setScissorTest(false); r.setViewport(0, 0, R.w, R.h); };
  const head = new THREE.Vector3(), draw = () => { ch.bones.Head.getWorldPosition(head); ward.depth(Math.max(0.6, head.distanceTo(cam.camera.position))); R.focus(head.distanceTo(cam.camera.position) - 0.06); R.render(); };

  // ---- vòng lặp chính
  let stride = 0, driving = false, last = performance.now(), slow = 0, frames = 0, acc = 0;
  const step = dt => {
    const d = edit.active ? null : input.read(); if (d && own.humanInput()) { driving = true; ch.drive(dt, d.x, d.z, d.run); } else if (driving) { driving = false; ch.driveStop(); own.humanRelease(); }
    if (d) touch(); idleLife(dt); if (ch.state === 'loco' && ch.speed > 0.4) { stride += dt * (ch.speed > 1.7 ? 2.9 : 1.72); if (stride > 1) { stride = 0; voice.step(ch.speed > 1.7); } }
    ch.face.level = voice.level(); ch.update(dt, cam.camera); cam.update(dt, ch); edit.clearView(cam.camera.position, ch.bodyPosition()); light.update(dt, ch, cam.camera); const t = q.current; map.update(dt, ch, cam.camera, t?.type === 'point' ? t : t?.type === 'goto' ? PLACES[t.place] : null);
  };
  const loop = now => { const raw = (now - last) / 1000; last = now; step(Math.min(raw, 0.05)); if (!edit.active && !ui.mobile && (tt += raw) > (R.level === 'low' ? 1.2 : 0.35)) { tt = 0; thumb(ti = (ti + 1) % 3); } draw();
    acc += raw; if (++frames === 60) { const fps = 60 / acc; frames = acc = 0; slow = fps < 24 ? slow + 1 : 0; if (slow >= 3 && R.level !== 'low' && !document.hidden) { slow = 0; act.quality(R.level === 'high' ? 'medium' : 'low'); ui.status('Đã tự giảm đồ họa để chạy mượt hơn'); } } };
  step(0.016); draw(); if (!ui.mobile) for (const i of [0, 1, 2]) thumb(i); draw(); ui.progress(1); clearTimeout(slowLoad); ui.ready(); const test = new URLSearchParams(location.search).has('test'); if (!test) R.renderer.setAnimationLoop(loop);
  if (test) { window.app = { edit, setWear, ward, gem, map, voice, brain, ui, draw, thumb, ch, cam, R, light, q, own, room, act, step, input, THREE, scene }; window.ready = 1; }
}
