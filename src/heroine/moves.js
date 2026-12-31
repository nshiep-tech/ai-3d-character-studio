// Dáng riêng của nhân vật chính theo hàng "Dynamic Poses" trong ảnh mẫu: nhảy, ngồi ôm gối, vẫy tay, chụp ảnh.
import * as THREE from 'three';
import { poser } from '../character/Poses.js';
export function addHeroineMoves(asset) {
  const { B, V, wp, sample, rot, pelvis, arm, leg, fingers, snap, clip } = poser(asset); sample('Idle'); const hip = wp(B.Pelvis), ank = wp(B.L_Foot).y;
  const face = V(0, 0, 1), down = V(0, -0.35, 1), both = (x, y, z, toe = down) => { leg('L', V(x, y, z), V(0.06, 0.2, 1), toe); leg('R', V(-x, y, z), V(-0.06, 0.2, 1), toe); };
  // ---- nhảy: lấy đà, bật lên tay phải vung cao, hai chân co về sau, rồi tiếp đất
  const pose = f => { sample('Idle'); f(); return snap(); }, low = s => arm(s, wp(B[`${s}_UpperArm`]).add(V(s === 'L' ? 0.16 : -0.16, -0.36, -0.12)), V(s === 'L' ? 1 : -1, 0, -1), V(0, -1, -0.2), V(s === 'L' ? 1 : -1, 0.1, -0.2));
  const stand = pose(() => { both(0.065, ank, 0); low('L'); low('R'); }), dip = pose(() => { pelvis(0, hip.y - 0.15, -0.04); rot(B.Spine, 0.28); both(0.08, ank, 0); low('L'); low('R'); });
  clip('HPose', [[0, stand]], 0.006);
  const air = h => pose(() => { pelvis(0, hip.y + h, 0); rot(B.Pelvis, -0.02, 0.18, 0.05); rot(B.Spine2, -0.06, 0.05, 0.08); rot(B.Head, -0.1, 0, 0.08); leg('R', V(-0.09, hip.y + h - 0.44, -0.40), V(-0.03, 0.05, 1), V(0, -1, -0.15)); leg('L', V(0.07, hip.y + h - 0.71, -0.20), V(0.06, 0.05, 1), V(0, -0.9, 0.35));
    const a = wp(B.R_UpperArm), b = wp(B.L_UpperArm); arm('R', a.clone().add(V(-0.27, 0.32, 0.08)), V(-1, -0.4, -0.5), V(-0.5, 1, 0.1), V(-0.2, 0.2, -1)); fingers('R', [4, 4, 6, 9], 9); arm('L', b.clone().add(V(0.27, -0.24, 0.12)), V(0.4, -0.6, -1), V(0.8, -0.3, 0.4), V(0.2, 1, -0.2)); fingers('L', [10, 12, 16, 20], 6); });
  clip('HJump', [[0, stand], [0.16, dip], [0.34, air(0.14)], [0.52, air(0.23)], [0.70, air(0.13)], [0.88, dip], [1.12, stand], [1.5, stand]], 0);
  // ---- ngồi quỳ kiểu Nhật: hai gối khép, váy phủ kín đùi, tay đặt trên đùi
  clip('HSit', [[0, pose(() => { sample('Sit'); pelvis(0, 0.225, -0.02); const t = wp(B.Spine2).sub(wp(B.Pelvis)); rot(B.Pelvis, 0.03 - Math.atan2(t.z, t.y)); rot(B.Spine, 0.02); rot(B.Head, 0.02, 0.05, 0.05); const h = wp(B.L_Thigh);
    for (const [s, k] of [['L', 1], ['R', -1]]) leg(s, V(k * 0.045, 0.062, h.z - 0.07), V(-k * 0.09, 0.15, 1), V(-k * 0.12, -0.12, -1)); const n = wp(B.L_Calf), y = (h.y + n.y) / 2 + 0.112, z = (h.z + n.z) / 2;
    arm('R', V(-0.06, y, z), V(-1, -0.25, -0.75), V(0.6, -0.16, 0.75), V(-0.1, 1, 0.1)); arm('L', V(0.075, y + 0.018, z + 0.02), V(1, -0.25, -0.75), V(-0.7, -0.14, 0.65), V(0.1, 1, 0.1)); fingers('R', [14, 17, 21, 26], 2); fingers('L', [18, 21, 25, 29], 2); })]], 0.01);
  // ---- vẫy tay trái ngang vai, tay phải buông, mỉm cười
  const wave = q => pose(() => { both(0.05, ank, 0); rot(B.Spine2, 0, 0, -0.03); rot(B.Head, 0, 0.04, -0.06); const a = wp(B.L_UpperArm); arm('L', a.clone().add(V(0.17 + q * 0.05, 0.10, 0.17)), V(0.5, -1, -0.3), V(q * 0.45, 1, 0.05), V(0, 0.05, -1)); fingers('L', [4, 4, 6, 9], 8); low('R'); });
  clip('HWave', [[0, wave(-0.35)], [0.32, wave(0.75)], [0.64, wave(-0.35)]], 0);
  // ---- hai ngón chữ V cạnh má trái, và tay trái chống cằm, theo hàng Expressions
  clip('HPeace', [[0, pose(() => { both(0.06, ank, 0); low('R'); rot(B.Head, 0, 0.03, -0.08); const h = wp(B.Head); arm('L', h.clone().add(V(0.135, -0.045, 0.095)), V(0.7, -1, -0.1), V(-0.10, 1, 0.06), V(0, 0.02, -1)); fingers('L', [2, 2, 82, 84], -14, [38, 34, 30]); })]], 0.006);
  clip('HShy', [[0, pose(() => { both(0.05, ank, 0); low('R'); rot(B.Head, 0.06, -0.05, -0.05); const h = wp(B.Head); arm('L', h.clone().add(V(0.050, -0.092, 0.112)), V(0.7, -1, -0.1), V(-0.45, 0.85, 0.1), V(0.75, 0.1, -0.7)); fingers('L', [58, 64, 70, 74], 2, [16, 14, 12]); })]], 0.006);
  // ---- chụp ảnh: hai tay nâng máy ngang mắt, mũi chân hơi chụm
  clip('HPhoto', [[0, pose(() => { leg('L', V(0.085, ank, 0.02), V(-0.02, 0.2, 1), V(-0.16, down.y, 1)); leg('R', V(-0.085, ank, 0), V(0.02, 0.2, 1), V(0.16, down.y, 1)); rot(B.Head, 0.05); const h = wp(B.Head); for (const [s, k] of [['L', 1], ['R', -1]]) { arm(s, h.clone().add(V(k * 0.088, 0.012, 0.150)), V(k * 0.8, -1, 0), V(-k * 0.25, 0.85, 0.35), V(k * 0.8, 0.1, -0.35)); fingers(s, [38, 42, 46, 50], 4, [4, 6, 8]); } })]], 0.004);
}
/** Máy ảnh cầm khi chụp. */
export function makeCamera() {
  const g = new THREE.Group(), m = c => new THREE.MeshToonMaterial({ color: c }), add = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, m(c)); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
  add(new THREE.BoxGeometry(0.115, 0.066, 0.034), '#23232c', 0, 0, 0); add(new THREE.BoxGeometry(0.116, 0.014, 0.035), '#8d90a0', 0, 0.034, 0); add(new THREE.BoxGeometry(0.036, 0.018, 0.028), '#23232c', 0, 0.048, 0); add(new THREE.CylinderGeometry(0.027, 0.029, 0.036, 24).rotateX(Math.PI / 2), '#15151c', 0, -0.002, 0.034); add(new THREE.CylinderGeometry(0.020, 0.020, 0.002, 24).rotateX(Math.PI / 2), '#5f7fc0', 0, -0.002, 0.053); add(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12), '#d8304a', -0.040, 0.044, 0); return g;
}
