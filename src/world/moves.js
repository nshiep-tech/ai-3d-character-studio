// Động tác trong thế giới: danh sách cho người dùng chọn, và những động tác dựng thêm (nhảy, múa, xoay vòng, ngồi).
// Độ cao khi bật nhảy nằm luôn trong clip (vị trí hông), nên máy bạn bè chỉ cần tên clip là diễn lại đúng.
import * as THREE from 'three';
import { addPoses, poser } from '../character/Poses.js';
import { addGym } from './gym.js';

/** [clip, nhãn, biểu tượng, nét mặt, lặp]. Chín mục đầu có phím số 1 đến 9. */
export const MOVES = [
  ['Wave', 'Vẫy tay', '👋', 'smile'], ['HopJoy', 'Vui mừng', '🎉', 'joy'], ['Cheer', 'Reo hò', '🙌', 'joy'], ['Clap', 'Vỗ tay', '👏', 'joy'],
  ['Dance', 'Nhảy múa', '💃', 'joy', true], ['Spin', 'Xoay vòng', '🌀', 'joy'], ['LaughLoud', 'Cười to', '😂', 'joy'], ['Bow', 'Cúi chào', '🙇', 'smile'],
  ['SitGround', 'Ngồi xuống', '🏖️', 'smile', true], ['Present', 'Giới thiệu', '💁', 'smile'], ['Think', 'Suy nghĩ', '🤔', 'neutral'], ['Shrug', 'Nhún vai', '🤷', 'neutral'],
  ['Nod2', 'Đồng ý', '👍', 'smile'], ['Shake', 'Từ chối', '🙅', 'serious'], ['Stretch', 'Vươn vai', '🙆', 'smile'], ['Yawn', 'Ngáp', '🥱', 'neutral'],
  // từ nhân vật phòng gym
  ['Squat', 'Squat', '🏋️', 'serious', true], ['Curl', 'Nâng tạ', '💪', 'smile', true], ['RaiseArms', 'Giơ tay', '🤸', 'smile', true], ['JumpSquat', 'Bật nhảy liên tục', '🦘', 'joy', true],
];
export const SITTING = /^Sit/, AIR = /^(Jump|Leap)$/, IDLES = ['StandG', 'Idle', 'Idle2', 'Idle3', 'Idle4', 'Idle5', 'MoveLeg', 'TouchHair', 'Look2'];
/** Câu nhắn gợi ra động tác: chào thì vẫy tay, vui thì reo hò. */
export const moodOf = t => { const s = t.toLowerCase().normalize('NFC'); return /(^|\s)(xin )?(chào|hi|hello|hê lô|tạm biệt|bye)/.test(s) ? 'Wave' : /ha ?ha|hi ?hi|kk+|buồn cười/.test(s) ? 'LaughLoud' : /cảm ơn|cám ơn|thank/.test(s) ? 'Bow' : /hoan hô|giỏi|xuất sắc|vỗ tay/.test(s) ? 'Clap' : /vui quá|tuyệt|yeah|zê|hay quá|thắng rồi/.test(s) ? 'HopJoy' : null; };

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
  // ---- ngồi bệt: chân duỗi, hai tay chống ra sau
  sample('Sit'); { pelvis(0, 0.1, 0); const t = wp(B.Spine2).sub(wp(B.Pelvis)); turn(B.Pelvis, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -(0.3 - Math.atan2(-t.z, t.y)))); pelvis(0, 0.1, 0); rot(B.Neck, 0.12); rot(B.Head, 0.08); const h = wp(B.L_Thigh), len = h.distanceTo(wp(B.L_Calf)) + wp(B.L_Calf).distanceTo(wp(B.L_Foot)); leg('L', V(0.07, 0.055, h.z + len * 0.985), V(0.12, 1, 0.1), V(0.2, 0.86, 0.5)); leg('R', V(-0.06, 0.05, h.z + len * 0.66), V(-0.1, 1, 0.1), V(-0.1, -0.1, 1)); for (const [s, k] of [['L', 1], ['R', -1]]) { arm(s, V(k * 0.27, 0.045, -0.3), V(k * 0.5, 0.15, -1), V(k * 0.5, -0.1, -0.85), V(0, 1, 0)); fingers(s, [4, 4, 5, 7], 7, [4, 4, 6]); } clip('SitGround', [[0, snap()]], 0.012); }
  addGym(R);
  R.done(); made = asset.clips.slice(from);
}
