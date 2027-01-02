// Động tác trong thế giới: danh sách cho người dùng chọn, và những động tác dựng thêm (nhảy, múa, xoay vòng, ngồi).
// Độ cao khi bật nhảy nằm luôn trong clip (vị trí hông), nên máy bạn bè chỉ cần tên clip là diễn lại đúng.
import * as THREE from 'three';
import { addPoses, poser } from '../character/Poses.js';
import { addGym } from './gym.js';
import { addDeeds } from './life/deeds.js';

/** [clip, nhãn, biểu tượng, nét mặt, lặp]. Chín mục đầu có phím số 1 đến 9. */
export const MOVES = [
  ['Wave', 'Vẫy tay', '👋', 'smile'], ['HopJoy', 'Vui mừng', '🎉', 'joy'], ['Cheer', 'Reo hò', '🙌', 'joy'], ['Clap', 'Vỗ tay', '👏', 'joy'],
  ['Dance', 'Nhảy múa', '💃', 'joy', true], ['Spin', 'Xoay vòng', '🌀', 'joy'], ['LaughLoud', 'Cười to', '😂', 'joy'], ['Bow', 'Cúi chào', '🙇', 'smile'],
  ['SitGround', 'Ngồi xuống', '🏖️', 'smile', true], ['Present', 'Giới thiệu', '💁', 'smile'], ['Think', 'Suy nghĩ', '🤔', 'neutral'], ['Shrug', 'Nhún vai', '🤷', 'neutral'],
  ['Nod2', 'Đồng ý', '👍', 'smile'], ['Shake', 'Từ chối', '🙅', 'serious'], ['Stretch', 'Vươn vai', '🙆', 'smile'], ['Yawn', 'Ngáp', '🥱', 'neutral'],
  ['SitLie', 'Nằm ngắm trời', '🌤️', 'smile', true], ['Kick', 'Đá', '⚽', 'smile'], ['TaiChi', 'Dưỡng sinh', '☯️', 'smile', true], ['Pray', 'Cầu may', '🙏', 'smile'],
  // từ nhân vật phòng gym
  ['Squat', 'Squat', '🏋️', 'serious', true], ['Curl', 'Nâng tạ', '💪', 'smile', true], ['RaiseArms', 'Giơ tay', '🤸', 'smile', true], ['JumpSquat', 'Bật nhảy liên tục', '🦘', 'joy', true],
];
/** Dáng trong phòng xem nhân vật chính (src/heroine/moves.js), cùng khuôn với MOVES. */
export const POSES = [
  ['HPose', 'Đứng mẫu', '🧍‍♀️', 'smile', true], ['HPhoto', 'Chụp ảnh', '📷', 'smile', true], ['HPeace', 'Chữ V', '✌️', 'wink', true], ['HShy', 'Chống cằm', '☺️', 'shy', true],
  ['HWave', 'Vẫy nhẹ', '🙋‍♀️', 'smile', true], ['HSit', 'Ngồi quỳ', '🧎‍♀️', 'smile', true], ['HJump', 'Nhảy vui', '⭐', 'joy'], ['Leap', 'Chạy nhảy', '🏃‍♀️', 'joy'],
];
/** Động tác dạng gối không hợp váy ngắn của nữ chính. */
export const NO_SKIRT = /^(Squat|JumpSquat)$/;
/** Ngồi ghế: gốc nhân vật lùi `reach` mét khi ngồi xuống; giây ngồi xuống, giây đứng lên. */
export const SEAT = { reach: 0.4, down: 1.25, up: 1.05 };
export const SITTING = /^H?Sit/, AIR = /^(Jump|Leap)$/, IDLES = ['Idle', 'Idle2', 'Idle3', 'Idle4', 'Idle5', 'MoveLeg', 'TouchHair', 'Look2'];
/** Câu nhắn gợi ra động tác: chào thì vẫy tay, vui thì reo hò. */
export const moodOf = t => { const s = t.toLowerCase().normalize('NFC'); return /(^|\s)(xin )?(chào|hi|hello|hê lô|tạm biệt|bye)/.test(s) ? 'Wave' : /ha ?ha|hi ?hi|kk+|buồn cười/.test(s) ? 'LaughLoud' : /cảm ơn|cám ơn|thank/.test(s) ? 'Bow' : /hoan hô|giỏi|xuất sắc|vỗ tay/.test(s) ? 'Clap' : /vui quá|tuyệt|yeah|zê|hay quá|thắng rồi/.test(s) ? 'HopJoy' : null; };

/** Vật cầm tay của từng việc: xương tay và ma trận trong hệ của xương đó. */
export const HOLD = {};
let made = null;
export function addMoves(asset) {
  if (made) { for (const c of made) if (!asset.clips.includes(c)) asset.clips.push(c); return; }
  const from = asset.clips.length; addPoses(asset); const R = poser(asset), { B, V, wp, sample, rot, turn, pelvis, arm, leg, fingers, snap, clip } = R;
  sample('Idle'); const hip = wp(B.Pelvis), ankle = wp(B.L_Foot).y, toe = wp(B.L_Toe0 ?? B.L_Foot.children.find(c => c.isBone)).sub(wp(B.L_Foot)).normalize(), reach = wp(B.L_UpperArm).distanceTo(wp(B.L_Forearm)) + wp(B.L_Forearm).distanceTo(wp(B.L_Hand));
  /** Một mốc: up nâng hông, x z lệch hông, lean cúi, roll nghiêng, yaw xoay cả người; L R là cổ chân [ra ngoài, cao, ra trước, mũi chân chúi]; HL HR là cổ tay so với vai [ra ngoài, lên, ra trước] tính theo sải tay. */
  const pose = ({ up = 0, x = 0, z = 0, lean = 0, roll = 0, twist = 0, yaw = 0, head = 0, tilt = 0, L = [0.085, 0, 0], R: r = [0.085, 0, 0], HL = [0.3, -0.88, 0.1], HR = [0.3, -0.88, 0.1], grip = 16 }) => {
    sample('Idle'); pelvis(x, hip.y + up, hip.z + z); rot(B.Pelvis, 0, 0, roll); rot(B.Spine, lean * 0.6, twist * 0.5, -roll * 0.8); rot(B.Spine2, lean * 0.4, twist * 0.5, -roll * 0.7); rot(B.Head, head, 0, tilt);
    for (const [s, k, f] of [['L', 1, L], ['R', -1, r]]) leg(s, V(k * f[0], ankle + f[1], f[2]), V(k * 0.12, 0.2, 1), V(k * 0.14, toe.y - (f[3] ?? 0), Math.hypot(toe.x, toe.z)));
    for (const [s, k, h] of [['L', 1, HL], ['R', -1, HR]]) { const at = wp(B[`${s}_UpperArm`]).add(V(k * h[0], h[1], h[2]).multiplyScalar(reach)), high = Math.max(0, h[1]), d = V(k * (h[0] - 0.25), h[1] < -0.5 ? -1 : 0.35 + h[1], h[2] + 0.15).normalize(); arm(s, at, V(k, h[1] < -0.5 ? -0.1 : -0.55, h[1] < -0.5 ? -1 : -0.5), d, V(k * (1 - high * 0.7), 0.15, -0.5 - high)); fingers(s, [grip, grip + 3, grip + 6, grip + 10]); }
    if (yaw) turn(B.Pelvis, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw)); return snap();
  };
  /** Nối các mốc bằng đường cong êm, bay thì theo parabol. keys: [giây, tư thế, độ cao bay tới mốc này]. */
  const smooth = (name, keys) => {
    const out = [[0, keys[0][1]]]; for (let i = 1; i < keys.length; i++) { const [t0, a] = keys[i - 1], [t1, b, h = 0] = keys[i], n = Math.max(2, Math.ceil((t1 - t0) / 0.05)); for (let j = 1; j <= n; j++) { const u = j / n, k = u * u * (3 - 2 * u), q = new Map(); for (const [bone, qa] of a.q) q.set(bone, qa.clone().slerp(b.q.get(bone), k)); const p = a.p.clone().lerp(b.p, h ? u : k); if (h) p.add(lift.clone().multiplyScalar(4 * h * u * (1 - u))); out.push([t0 + (t1 - t0) * u, { q, p }]); } } clip(name, out);
  };
  const lift = (() => { sample('Idle'); const p = B.Pelvis.position.clone(); pelvis(hip.x, hip.y + 1, hip.z); return B.Pelvis.position.clone().sub(p); })();
  const UP = [0.32, 0.86, 0.12], FIST = [0.42, 0.62, 0.22], HIP = [0.42, -0.62, 0.05], LOW = [0.36, -0.82, -0.28], stand = pose({}), dip = pose({ up: -0.17, lean: 0.42, z: -0.05, HL: LOW, HR: LOW });
  // ---- bật nhảy tại chỗ, và nhảy vọt khi đang chạy
  const air = pose({ up: 0.03, lean: 0.08, HL: [0.62, 0.4, 0.2], HR: [0.62, 0.4, 0.2], L: [0.1, 0.13, -0.12, 0.5], R: [0.1, 0.2, 0.04, 0.4] }), off = pose({ up: 0.03, HL: [0.45, 0.2, 0.4], HR: [0.45, 0.2, 0.4], L: [0.09, 0.03, -0.05, 0.9], R: [0.09, 0.03, -0.05, 0.9] });
  { const mid = (a, h) => ({ q: a.q, p: a.p.clone().addScaledVector(lift, h) }); smooth('Jump', [[0, stand], [0.13, dip], [0.22, off], [0.5, mid(air, 0.5)], [0.76, off], [0.86, dip], [1.08, stand]]);
    const s1 = pose({ up: 0.03, lean: 0.16, HL: [0.45, 0.1, 0.6], HR: [0.5, -0.2, -0.55], L: [0.08, 0.16, -0.42, 0.9], R: [0.08, 0.3, 0.34, 0.1] }), s0 = pose({ up: -0.03, lean: 0.2, HL: [0.35, -0.5, 0.5], HR: [0.35, -0.6, -0.5], L: [0.08, 0.06, -0.3, 0.8], R: [0.08, 0.16, 0.22] }), s2 = pose({ up: -0.05, lean: 0.2, HL: [0.4, -0.5, 0.2], HR: [0.4, -0.5, 0.1], L: [0.08, 0.14, -0.3, 0.6], R: [0.08, 0.02, 0.24] }); smooth('Leap', [[0, s0], [0.3, mid(s1, 0.46)], [0.58, s2]]); }
  // ---- vui mừng: nhảy tưng ba lần, hai tay giơ cao
  { const d = pose({ up: -0.13, lean: 0.22, HL: FIST, HR: FIST, grip: 70 }), a = pose({ up: 0.03, lean: -0.06, head: -0.12, HL: UP, HR: UP, L: [0.1, 0.22, -0.2, 0.9], R: [0.1, 0.22, -0.2, 0.9], grip: 70 }), b = pose({ up: 0.03, lean: -0.06, head: -0.12, tilt: 0.1, HL: UP, HR: UP, L: [0.1, 0.05, 0, 0.8], R: [0.1, 0.34, -0.26, 0.9], grip: 70 }), hop = (t, s) => [[t + 0.24, { q: s.q, p: s.p.clone().addScaledVector(lift, 0.3) }], [t + 0.46, d]]; smooth('HopJoy', [[0, stand], [0.2, d], ...hop(0.2, a), ...hop(0.7, b), ...hop(1.2, a), ...hop(1.7, b), [2.5, stand]]); }
  // ---- xoay một vòng, tay dang ra, rồi giơ tay kết
  { const T = [0.5, 0.05, 0.12], ks = [[0, stand], [0.22, pose({ up: -0.07, twist: -0.3, HL: [0.3, -0.3, 0.55], HR: [0.6, -0.2, 0] })]]; for (let i = 1; i <= 8; i++) ks.push([0.22 + i * 0.13, pose({ up: 0.02, yaw: i * Math.PI / 4, HL: [0.88, 0.1, 0.1], HR: [0.88, 0.1, 0.1], L: [0.05, 0.035, 0, 0.7], R: [0.05, 0.12, -0.12, 0.9] })]); ks.push([1.6, pose({ up: -0.04, x: 0.04, roll: 0.05, tilt: -0.12, HL: HIP, HR: UP, R: [0.17, 0, 0.1] })], [2.2, pose({ up: -0.02, x: 0.04, roll: 0.05, tilt: -0.12, HL: HIP, HR: UP, R: [0.17, 0, 0.1] })], [2.6, stand]); void T; smooth('Spin', ks); }
  // ---- múa: tám nhịp, đổi bên, mỗi nhịp nhún một lần
  { const side = (k, o = {}) => { const a = { x: 0.075 * k, up: -0.055, roll: 0.07 * k, tilt: -0.1 * k, twist: 0.16 * k, ...o }, tap = [0.17, 0.03, 0.1, 0.5], hold = [0.11, 0, 0]; a.L = k > 0 ? hold : tap; a.R = k > 0 ? tap : hold; return pose(a); }, mid = o => pose({ up: 0, ...o });
    const swing = k => side(k, k > 0 ? { HL: UP, HR: HIP } : { HL: HIP, HR: UP }), roll = k => side(k, { HL: [0.18, -0.25 + 0.14 * k, 0.55], HR: [0.18, -0.25 - 0.14 * k, 0.55], grip: 45 }), wave = k => side(k, { HL: [0.42 + 0.22 * k, 0.75, 0.1], HR: [0.42 - 0.22 * k, 0.75, 0.1], head: -0.06 }), beats = [swing(1), swing(-1), swing(1), swing(-1), roll(1), roll(-1), wave(1), wave(-1)], links = [mid({ HL: FIST, HR: FIST }), mid({ HL: FIST, HR: FIST }), mid({ HL: FIST, HR: FIST }), mid({ HL: [0.2, -0.2, 0.55], HR: [0.2, -0.2, 0.55] }), mid({ HL: [0.18, -0.2, 0.55], HR: [0.18, -0.3, 0.55], grip: 45 }), mid({ HL: FIST, HR: FIST }), mid({ HL: UP, HR: UP }), mid({ HL: FIST, HR: FIST })], ks = [], N = 0.46; beats.forEach((b, i) => ks.push([i * N, b], [(i + 0.5) * N, links[i]])); ks.push([8 * N, beats[0]]); smooth('Dance', ks); }
  // ---- ngồi bệt nghiêng: hai đầu gối khép về trước, bàn chân gập sang phải, tay trái chống nhẹ, tay phải đặt trên đùi
  const at = s => { for (const [b, q] of s.q) b.quaternion.copy(q); B.Pelvis.position.copy(s.p); B.Pelvis.updateWorldMatrix(true, true); }, ease = u => u * u * (3 - 2 * u);
  sample('Sit'); { pelvis(0.02, 0.115, 0); const t = wp(B.Spine2).sub(wp(B.Pelvis)); turn(B.Pelvis, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -(0.02 - Math.atan2(-t.z, t.y)))); pelvis(0.02, 0.115, 0); rot(B.Pelvis, 0, 0.16, 0); rot(B.Spine, 0.03, -0.05, -0.07); rot(B.Spine2, 0, -0.05, 0.03); rot(B.Head, 0.03, -0.06, 0.06);
    leg('L', V(-0.17, 0.062, 0.2), V(0.55, 0.28, 1), V(-0.9, -0.12, 0.35)); leg('R', V(-0.36, 0.062, 0.02), V(0.2, 0.3, 1), V(-0.8, -0.12, -0.45));
    arm('L', V(0.31, 0.055, -0.07), V(0.5, 0.1, -1), V(0.7, -0.1, 0.5), V(0, 1, 0)); fingers('L', [5, 5, 6, 9], 6, [4, 4, 6]); const k = wp(B.R_Calf), h = wp(B.R_Thigh); arm('R', h.clone().lerp(k, 0.62).add(V(0.02, 0.095, 0)), V(-1, -0.3, -0.7), V(0.5, -0.12, 0.85), V(-0.05, 1, 0.1)); fingers('R', [12, 15, 19, 24], 3); }
  const ground = snap(); clip('SitGround', [[0, ground]], 0.012);
  let crouch, low; { crouch = pose({ up: -0.43, z: -0.05, lean: 0.62, head: -0.12, HL: [0.42, -0.8, 0.1], HR: [0.12, -0.45, 0.55], L: [0.08, 0.05, 0.02, 0.45], R: [0.09, 0.05, -0.1, 0.55] }); low = (() => { at(crouch); const q = new Map(); for (const [b, a] of crouch.q) q.set(b, a.clone().slerp(ground.q.get(b), 0.55)); return { q, p: crouch.p.clone().lerp(ground.p, 0.62) }; })();
    smooth('SitGroundIn', [[0, stand], [0.65, crouch], [1.05, low], [1.5, ground]]); smooth('SitGroundOut', [[0, ground], [0.36, low], [0.66, crouch], [1.2, stand]]); }
  // ---- ngồi xuống ghế và đứng lên: gốc nhân vật trượt SEAT.reach mét, bàn chân đứng yên trên mặt đất
  { sample('SitChair'); const K = snap(), kf = { L: wp(B.L_Foot), R: wp(B.R_Foot) }, kp = wp(B.Pelvis); at(stand); const sf = { L: wp(B.L_Foot), R: wp(B.R_Foot) }, sp = wp(B.Pelvis); SEAT.reach = (kf.L.z + kf.R.z - sf.L.z - sf.R.z) / 2;
    const frame = u => { const s = ease(u), q = new Map(); for (const [b, a] of stand.q) q.set(b, a.clone().slerp(K.q.get(b), b === B.Pelvis ? s : ease(Math.min(1, u * 1.1)))); at({ q, p: stand.p }); const back = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.09, lean = Math.sin(Math.PI * u) * 0.62; pelvis(sp.x + (kp.x - sp.x) * s, sp.y + (kp.y - sp.y) * ease(Math.max(0, (u - 0.06) / 0.94)), sp.z + (kp.z - sp.z) * s - back + SEAT.reach * 0); rot(B.Spine, lean * 0.6); rot(B.Spine2, lean * 0.4); rot(B.Head, -lean * 0.45);
      for (const [e, k] of [['L', 1], ['R', -1]]) { const f = sf[e].clone().lerp(kf[e], s); leg(e, f, V(k * 0.02, 0.35, 1), V(k * 0.13, toe.y, Math.hypot(toe.x, toe.z))); } return snap(); };
    const F = Array.from({ length: 19 }, (_, i) => frame(i / 18)); F[18] = K; clip('SitChairIn', F.map((f, i) => [i / 18 * SEAT.down, f])); clip('SitChairOut', F.map((f, i) => [i / 18 * SEAT.up, F[18 - i]])); }
  // ---- việc hằng ngày của cư dân, mỗi việc một vật cầm tay gắn đúng vào bàn tay
  const work = (name, keys, hand, prop) => { smooth(name, keys); at(keys[0][1]); B.R_Hand.updateWorldMatrix(true, false); B.L_Hand.updateWorldMatrix(true, false); const w = wp(B.R_Hand), l = wp(B.L_Hand), g = prop(w, l); HOLD[name] = { bone: `${hand}_Hand`, m: B[`${hand}_Hand`].matrixWorld.clone().invert().multiply(new THREE.Matrix4().compose(g.at, new THREE.Quaternion().setFromEuler(new THREE.Euler(...(g.rot ?? [0, 0, 0]))), V(1, 1, 1))) }; };
  { const k = (o, d) => pose({ ...o, ...d }), read = { head: 0.38, HL: [-0.1, -0.42, 0.52], HR: [-0.1, -0.42, 0.52], grip: 40 }; work('ReadUp', [[0, pose(read)], [2.2, k(read, { x: 0.012, tilt: 0.05 })], [4.4, pose(read)]], 'L', (r, l) => ({ at: r.clone().add(l).multiplyScalar(0.5).add(V(0, 0.05, 0.05)), rot: [0.75, 0, 0] }));
    const rod = { HR: [-0.12, -0.5, 0.45], HL: [-0.22, -0.32, 0.62], grip: 62, head: 0.06 }; work('Fishing', [[0, pose(rod)], [2.4, k(rod, { HL: [-0.22, -0.28, 0.62], x: 0.01 })], [4.8, pose(rod)]], 'R', w => ({ at: w.clone().add(V(0.02, 0, 0.05)), rot: [0.95, 0, 0] }));
    const can = { lean: 0.3, head: 0.25, HR: [-0.05, -0.52, 0.55], HL: [0.25, -0.8, 0.2], grip: 50 }; work('Watering', [[0, pose(can)], [1.6, k(can, { twist: 0.25 })], [3.2, k(can, { twist: -0.2 })], [4.8, pose(can)]], 'R', w => ({ at: w.clone().add(V(0, -0.1, 0.06)), rot: [0.35, 0, 0] }));
    const broom = { lean: 0.2, head: 0.22, HR: [-0.12, -0.25, 0.5], HL: [-0.2, -0.62, 0.5], grip: 62 }; work('Sweep', [[0, k(broom, { twist: 0.22 })], [0.75, k(broom, { twist: -0.24, z: 0.02 })], [1.6, k(broom, { twist: 0.22 })]], 'R', (r, l) => ({ at: r.clone().add(l).multiplyScalar(0.5), rot: [-Math.atan2(l.z - r.z, r.y - l.y), 0, Math.atan2(l.x - r.x, r.y - l.y) * 0.6] }));
    const bite = { HR: [-0.34, -0.06, 0.4], HL: [0.05, -0.6, 0.4], grip: 45, head: 0.08 }, lowBite = k(bite, { HR: [-0.12, -0.42, 0.5], head: 0.02 }); work('Eating', [[0, lowBite], [0.7, pose(bite)], [1.3, k(bite, { head: 0.14 })], [2, lowBite], [3.6, lowBite]], 'R', w => ({ at: w.clone().add(V(0.02, 0.05, 0.05)) })); }
  // ---- bơi với phao: hai tay gác lên phao, chân đạp luân phiên; và vỗ nước
  { const ring = (k, o = {}) => pose({ up: -0.02, lean: 0.12, head: -0.04, HL: [0.42, -0.42, 0.42], HR: [0.42, -0.42, 0.42], grip: 24, L: [0.1, k > 0 ? 0.26 : 0.06, k > 0 ? 0.16 : -0.2, 0.7], R: [0.1, k > 0 ? 0.06 : 0.26, k > 0 ? -0.2 : 0.16, 0.7], ...o });
    smooth('Float', [[0, ring(1)], [0.55, ring(-1, { roll: 0.03 })], [1.1, ring(1)]]); smooth('Splash', [[0, ring(1)], [0.3, ring(-1, { HL: [0.55, 0.15, 0.5], HR: [0.55, 0.15, 0.5] })], [0.5, ring(1, { HL: [0.6, -0.4, 0.6], HR: [0.6, -0.4, 0.6] })], [0.8, ring(-1, { HL: [0.5, 0.35, 0.35], HR: [0.5, 0.35, 0.35] })], [1.0, ring(1, { HL: [0.6, -0.4, 0.6], HR: [0.6, -0.4, 0.6] })], [1.4, ring(1)]]); }
  // ---- đạp xe: hông trên yên, bàn chân đi theo vòng bàn đạp; và ngồi lái thuyền, tay phải đặt trên cần lái
  { const turnAt = a => pose({ up: 0.99 - hip.y, z: -0.26 - hip.z, lean: 0.34, head: -0.16, grip: 62 }), foot = (a, k) => V(k * 0.12, 0.3 + Math.cos(a) * 0.17 + 0.108, 0.02 + Math.sin(a) * 0.17 - 0.09), keys = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; turnAt(a); for (const [s, k, p] of [['L', 1, 0], ['R', -1, Math.PI]]) { leg(s, foot(a + p, k), V(k * 0.1, 0.3, 1), V(k * 0.03, toe.y - 0.1, Math.hypot(toe.x, toe.z))); arm(s, V(k * 0.27, 1.05, 0.08), V(k, -0.5, -0.5), V(0, -0.25, 1), V(0, 1, 0)); fingers(s, [55, 60, 62, 62]); } keys.push([i / 12 * 1.0, snap()]); } clip('SitBike', keys);
    sample('SitChair'); const sh = wp(B.R_UpperArm); arm('R', sh.clone().add(V(-0.12, -0.36, -0.3)), V(-1, -0.2, -0.4), V(-0.1, -0.3, -1), V(0, 1, 0)); fingers('R', [55, 60, 62, 62]); const b = snap(); clip('SitBoat', [[0, b], [2, b]]); }
  // ---- ngồi cabin cáp treo: nghiêng người sang cửa sổ bên trái, hai tay khoanh trên bệ cửa, cằm gác lên tay
  { const X = 0.42, Y = 0.965, sit = (lean, turnY, nod) => { sample('SitChair'); rot(B.Pelvis, 0, 0.2, 0); rot(B.Spine, 0.1, 0.3, -lean * 0.55); rot(B.Spine2, 0.06, 0.32, -lean * 0.45); rot(B.Head, 0, turnY, nod); arm('L', V(X + 0.06, Y, -0.2), V(0.3, -0.8, -1), V(0.1, 0, 1), V(0, 1, 0)); fingers('L', [14, 16, 20, 24]); arm('R', V(X + 0.03, Y + 0.04, -0.36), V(-0.2, -0.7, 1), V(0.2, 0, -1), V(0, 1, 0)); fingers('R', [14, 16, 20, 24]); return snap(); }, a = sit(0.5, 0.6, 0.3), b = sit(0.52, 0.78, 0.32), c = sit(0.48, 0.42, 0.28); smooth('SitCabin', [[0, a], [3.5, b], [6, b], [9, c], [11.5, c], [14, a]]);
    // chống cằm: khuỷu trái tì bệ cửa, lòng bàn tay đỡ cằm, tay phải đặt dọc bệ
    const chin = (tip, turnY, nod) => { sample('SitChair'); rot(B.Pelvis, 0.04, 0.16, 0); rot(B.Spine, 0.1, 0.2, -0.17); rot(B.Spine2, 0.05, 0.16, -0.15); rot(B.Head, nod, turnY, -tip); const h = wp(B.Head); arm('L', h.clone().add(V(0.115, -0.1, 0.045)), V(0.4, -1, 0.3), V(-0.3, 0.9, -0.35), V(0.8, 0.1, 0.5)); fingers('L', [30, 38, 46, 54]); arm('R', V(0.02, 0.575, 0.1), V(-0.9, -0.5, -0.5), V(0.6, -0.25, 0.9), V(0, 1, 0)); fingers('R', [16, 18, 22, 26]); return snap(); };
    { const p = chin(0.16, 0.5, 0.04), q = chin(0.2, 0.72, 0), r = chin(0.1, 0.2, 0.08); smooth('SitCabinChin', [[0, p], [3, q], [6.5, q], [9, r], [11, r], [14, p]]); }
    // ngả lưng vào đệm, tay trái gác dọc bệ cửa, đầu ngửa nhẹ nhìn mây
    const rest = (back, turnY, nod) => { sample('SitChair'); { const w = wp(B.Pelvis); pelvis(w.x, w.y, w.z - 0.1); } rot(B.Pelvis, -back * 0.55, 0.05, 0); for (const s of ['L', 'R']) rot(B[`${s}_Thigh`], back * 0.55, 0, 0); rot(B.Spine, -back * 0.3, 0.06, -0.05); rot(B.Spine2, -back * 0.15, 0.06, -0.05); rot(B.Head, nod, turnY, -0.1); arm('L', V(X - 0.02, Y + 0.02, -0.2), V(0.5, -0.9, -0.6), V(0.05, -0.1, 1), V(0, 1, 0)); fingers('L', [18, 20, 24, 28]); arm('R', V(-0.03, 0.585, 0.02), V(-0.8, -0.6, -0.4), V(0.45, -0.25, 1), V(0, 1, 0)); fingers('R', [18, 20, 24, 28]); return snap(); };
    { const p = rest(0.42, 0.3, -0.06), q = rest(0.46, 0.62, -0.1), r = rest(0.4, 0.05, -0.16); smooth('SitCabinRest', [[0, p], [3.5, q], [7, q], [10, r], [12, r], [15, p]]); } }
  addDeeds({ leg, arm, fingers, sample, pose, smooth, clip, work, at, snap, turn, pelvis, rot, B, V, wp, stand, dip, ground, crouch, low, lift });
  addGym(R);
  R.done(); made = asset.clips.slice(from);
}
