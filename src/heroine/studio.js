// Phòng xem riêng của nhân vật chính: soi mọi phía trước khi đưa vào thế giới.
import '../core/NoPageZoom.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Heroine } from './heroine.js';

const $ = id => document.getElementById(id), canvas = $('c');
const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.05, 40), orbit = new OrbitControls(camera, canvas);
scene.add(new THREE.HemisphereLight('#ffffff', '#dfe4fb', 1.7)); const sun = new THREE.DirectionalLight('#fffaf4', 1.65); sun.position.set(-1.6, 3.4, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.9, bottom: -0.3 }); sun.shadow.normalBias = 0.02; scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#5b6cb0', opacity: 0.22 })); floor.receiveShadow = true; scene.add(floor);
Object.assign(orbit, { enableDamping: true, enablePan: false, minDistance: 0.7, maxDistance: 7 });
/** góc quay quanh người (độ), cao điểm nhìn, khoảng cách. Góc 90 là nhìn vào bên phải của nhân vật, như ảnh mẫu. */
const VIEWS = { front: ['Trước', 0, 0.86, 6], q: ['Chéo 45°', -38, 0.86, 6], side: ['Bên phải', -90, 0.86, 6], left: ['Bên trái', 90, 0.86, 6], back: ['Sau', 180, 0.86, 6], face: ['Mặt', 0, 1.45, 1.5], face45: ['Mặt chéo', -35, 1.45, 1.5], profile: ['Mặt nghiêng', -90, 1.45, 1.5] };
const ACTS = { Pose: 'Đứng mẫu', Idle: 'Đứng thở', Walk: 'Đi', Run: 'Chạy', HJump: 'Nhảy', HSit: 'Ngồi', HWave: 'Vẫy tay', HPhoto: 'Chụp ảnh', HPeace: 'Chữ V', HShy: 'Chống cằm', Spin: 'Xoay vòng', Leap: 'Chạy nhảy' }, MOODS = { smile: 'Mỉm cười', joy: 'Vui', wink: 'Híp mắt', surprise: 'Ngạc nhiên', sad: 'Buồn', angry: 'Giận', shy: 'Ngại' };
const press = (box, k) => { for (const b of $(box).children) b.setAttribute('aria-pressed', b.dataset.k === k); };
const row = (box, list, fn) => { for (const k in list) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = [].concat(list[k])[0]; b.onclick = () => { press(box, k); fn(k); }; $(box).append(b); } };
function view(k) { const [, a, y, d] = VIEWS[k], r = a * Math.PI / 180, fit = Math.max(1, (y > 1 ? 0.8 : 0.52) / camera.aspect); orbit.target.set(0, y, 0); camera.position.set(Math.sin(r) * d * fit, y, Math.cos(r) * d * fit); orbit.update(); press('views', k); }
const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; gl.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
let me; const clock = new THREE.Clock(); const step = dt => { me?.update(dt); orbit.update(); me?.turn(camera); gl.render(scene, camera); };
row('views', VIEWS, view); const withMood = { HPeace: 'wink', HShy: 'shy', HJump: 'joy' }; row('acts', ACTS, k => { me?.play(k); if (withMood[k]) { me?.mood(withMood[k]); press('moods', withMood[k]); } }); row('wind', { calm: 'Lặng gió', sea: 'Gió biển' }, k => me?.wind(k === 'sea')); press('wind', 'calm'); row('manes', { soi: 'Tóc sợi', anime: 'Tóc anime' }, k => me?.style(k)); press('manes', 'soi'); row('moods', MOODS, k => me?.mood(k));
addEventListener('resize', size); size(); view('front'); press('acts', 'Pose'); press('moods', 'smile');
gl.setAnimationLoop(() => step(Math.min(0.05, clock.getDelta())));
Heroine.make(new URLSearchParams(location.search).get('m') ?? undefined).then(h => { me = h; scene.add(h.root); $('note').hidden = true; window.__nv = { me, gl, scene, camera, step, view, orbit }; }).catch(e => { console.error(e); $('note').textContent = 'Không tải được nhân vật. Bạn thử tải lại trang nhé.'; });
