import * as THREE from 'three';
// Dựng thêm tư thế bằng động học ngược ngay lúc nạp: ngồi mép giường, tựa giường, đọc sách, nằm nghỉ, với tay mở tủ. Toạ độ theo nhân vật: +z trước mặt, +x bên trái, y từ sàn.
const V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), Z = V(0, 0, 1), wp = b => b.getWorldPosition(new THREE.Vector3());
/** Độ nâng của gốc nhân vật khi ở trên giường (mặt giường cao hơn mặt ghế). */
export const BED_LIFT = 0.07;
export const BED_CLIPS = ['SitBed', 'SitBed2'], CLOSED = ['Lie'], READING = ['ReadBed'];
export function addPoses(asset) {
  const { root, bones: B, clips } = asset, base = n => clips.find(c => c.name === n); if (!base('Sit') || clips.some(c => c.name === 'SitBed')) return; const keep = [root.position.clone(), root.quaternion.clone()], all = Object.values(B).filter(b => !/Eye/.test(b.name)), rest = new Map(all.map(b => [b, b.quaternion.clone()])), p0 = B.Pelvis.position.clone();
  root.position.set(0, 0, 0); root.quaternion.identity(); const mixer = new THREE.AnimationMixer(root), scale = 1;
  const sample = n => { mixer.stopAllAction(); for (const [b, q] of rest) b.quaternion.copy(q); B.Pelvis.position.copy(p0); const a = mixer.clipAction(base(n)); a.reset().play(); mixer.update(0); root.updateMatrixWorld(true); };
  const turn = (b, q) => { const p = b.parent.getWorldQuaternion(new THREE.Quaternion()), w = b.getWorldQuaternion(new THREE.Quaternion()).premultiply(q); b.quaternion.copy(p.invert().multiply(w)); b.updateWorldMatrix(false, true); }; // xoay thêm q trong hệ thế giới
  const aim = (b, c, dir) => turn(b, new THREE.Quaternion().setFromUnitVectors(wp(c).sub(wp(b)).normalize(), dir.clone().normalize()));
  const basis = (f, n) => { const z = f.clone().normalize(), y = n.clone().addScaledVector(z, -n.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); };
  const rot = (b, x, y = 0, z = 0) => turn(b, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)));
  const ik = (U, F, H, target, pole) => { const a = wp(U), l1 = wp(F).distanceTo(a), l2 = wp(H).distanceTo(wp(F)), d = target.clone().sub(a), D = Math.min(d.length(), (l1 + l2) * 0.998), n = d.normalize(), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), o = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(), e = a.clone().addScaledVector(n, k).addScaledVector(o, h); aim(U, F, e.clone().sub(a)); aim(F, H, a.clone().addScaledVector(n, D).sub(wp(F))); };
  const pelvis = (x, y, z) => { B.Pelvis.position.copy(B.Pelvis.parent.worldToLocal(V(x, y, z))); B.Pelvis.updateWorldMatrix(false, true); };
  /** Bàn tay: hướng ngón f, hướng mu bàn tay n. */
  const hand = (s, f, n) => { const h = B[`${s}_Hand`], w = wp(h), a = wp(B[`${s}_Finger2`]).sub(w), i = wp(B[`${s}_Finger1`]).sub(w), l = wp(B[`${s}_Finger4`]).sub(w), up = s === 'L' ? l.clone().cross(i) : i.clone().cross(l); turn(h, basis(f, n).multiply(basis(a, up).invert())); };
  const foot = (s, f) => { const F = B[`${s}_Foot`], T = B[`${s}_Toe0`] ?? F.children.find(c => c.isBone); if (T) { const a = wp(T).sub(wp(F)), d = f.clone().normalize(); a.normalize(); turn(F, new THREE.Quaternion().setFromUnitVectors(a, d)); } };
  const arm = (s, t, pole, f, n) => { ik(B[`${s}_UpperArm`], B[`${s}_Forearm`], B[`${s}_Hand`], t, pole); hand(s, f, n); }, leg = (s, t, pole, f) => { ik(B[`${s}_Thigh`], B[`${s}_Calf`], B[`${s}_Foot`], t, pole); foot(s, f); };
  const snap = () => ({ q: new Map(all.map(b => [b, b.quaternion.clone()])), p: B.Pelvis.position.clone() });
  /** Ghép các mốc tư thế thành clip; thở nhẹ ở ngực khi `breath`. */
  const clip = (name, keys, breath = 0) => {
    const T = [], out = []; if (keys.length === 1) for (let i = 0; i <= 8; i++) T.push([i * 0.55, keys[0][1]]); else T.push(...keys); const t = T.map(k => k[0]);
    for (const b of all) { const v = []; T.forEach(([, s], i) => { const q = s.q.get(b).clone(); if (breath && (b === B.Spine1 || b === B.Neck)) q.multiply(new THREE.Quaternion().setFromAxisAngle(b === B.Neck ? Z : Z, Math.sin(i / (T.length - 1) * Math.PI * 2) * breath * (b === B.Neck ? -0.8 : 1))); v.push(q.x, q.y, q.z, q.w); }); out.push(new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, t, v)); }
    out.push(new THREE.VectorKeyframeTrack(`${B.Pelvis.name}.position`, t, T.flatMap(([, s]) => s.p.toArray()))); const c = new THREE.AnimationClip(name, t.at(-1), out); clips.push(c); return c;
  };
  sample('Idle'); const ankle = wp(B.L_Foot).y, toe = B.L_Toe0 ? wp(B.L_Toe0).sub(wp(B.L_Foot)).normalize() : V(0, -0.5, 1), thigh = wp(B.L_Thigh).distanceTo(wp(B.L_Calf)), calf = wp(B.L_Calf).distanceTo(wp(B.L_Foot)), L = BED_LIFT;
  sample('Sit'); const hip = wp(B.L_Thigh), hy = wp(B.Pelvis).y, hz = wp(B.Pelvis).z;
  // ---- ngồi mép giường: hai bàn chân chạm sàn, gối khép, tay xếp trên đùi
  const sitLegs = (dx = 0.05) => { const kz = hip.z + thigh * 0.97, fy = ankle - L; for (const [s, k, q, d] of [['L', 1, 0.055, 0.02], ['R', -1, 0.06, -0.05]]) leg(s, V(k * q + dx, fy, kz + d - 0.05), V(k * 0.02 - dx * 0.4, 0.6, 1), V(k * 0.12 + dx, toe.y, Math.hypot(toe.x, toe.z))); };
  const upright = lean => { rot(B.Spine, lean); rot(B.Spine2, -lean * 0.3); rot(B.Neck, -lean * 0.35); };
  upright(-0.03); sitLegs(); const knee = wp(B.L_Calf), lap = (hip.y + knee.y) / 2 + 0.085, lz = hip.z + thigh * 0.5;
  arm('R', V(-0.055, lap + 0.012, lz), V(-1, -0.25, -0.75), V(0.55, -0.12, 0.8), V(-0.1, 1, 0.1)); arm('L', V(0.075, lap + 0.034, lz + 0.03), V(1, -0.25, -0.75), V(-0.75, -0.1, 0.62), V(0.1, 1, 0.1)); clip('SitBed', [[0, snap()]], 0.012);
  // ---- ngồi chống hai tay ra sau, thả lỏng
  sample('Sit'); upright(-0.17); rot(B.Head, 0.06); sitLegs(-0.04); for (const [s, k] of [['L', 1], ['R', -1]]) arm(s, V(k * 0.27, 0.455 + 0.035, hz - 0.2), V(k * 0.6, 0.1, -1), V(k * 0.5, -0.1, -0.85), V(0, 1, 0)); clip('SitBed2', [[0, snap()]], 0.014);
  // ---- trên giường: chân duỗi theo +z, gốc nhân vật nằm ngay dưới hông
  const M = 0.555 - L, onBed = (hipY, back, neck, head) => { sample('Sit'); const q = V(0, hipY, 0); pelvis(q.x, q.y, q.z); const t = wp(B.Spine2).sub(wp(B.Pelvis)), now = Math.atan2(-t.z, t.y); turn(B.Pelvis, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -(back - now))); pelvis(q.x, q.y, q.z); rot(B.Neck, neck); rot(B.Head, head); };
  const legsOut = (rise, cross) => { const y = M + 0.05, R = thigh + calf; for (const [s, k] of [['L', 1], ['R', -1]]) { const h = wp(B[`${s}_Thigh`]), up = s === 'L' && cross ? 0.055 : 0; leg(s, V(k * (cross ? 0.012 : 0.065), y + up, h.z + Math.sqrt(Math.max(0.01, (R * (1 - rise)) ** 2 - (h.y - y - up) ** 2))), V(k * 0.12, 1, 0.1), V(k * 0.2, 0.86, 0.5)); } };
  onBed(M + 0.1, 0.5, 0.18, 0.2); legsOut(0.035, false); for (const [s, k] of [['L', 1], ['R', -1]]) arm(s, V(k * 0.25, M + 0.05, -0.08), V(k * 0.7, 0.2, -1), V(k * 0.35, -0.05, 0.9), V(0, 1, 0)); const mid = snap(); clip('BedUp', [[0, mid]], 0.01);
  // ---- tựa gối đọc sách: sách mở trước ngực, thỉnh thoảng lật trang
  onBed(M + 0.1, 0.56, 0.3, 0.3); legsOut(0.03, true); const chest = wp(B.Spine2), book = V(0, chest.y + 0.03, chest.z + 0.33), tilt = 0.62, up = V(0, Math.cos(tilt), Math.sin(tilt) * 0.9).normalize(); // mép trên của sách ngả ra xa
  const hold = (s, k, o = V(0, 0, 0)) => arm(s, V(k * 0.135, book.y - 0.075, book.z - 0.035).add(o), V(k * 0.55, -1, -0.1), V(-k * 0.42, 0.72, 0.55), V(k * 0.75, -0.45, 0.55)); hold('L', 1); hold('R', -1); const rd = snap(), H = B.R_Hand; H.updateWorldMatrix(true, false);
  const m = new THREE.Matrix4().compose(book, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), up, V(1, 0, 0).cross(up))), V(scale, scale, scale)); asset.book = makeBook(); asset.book.matrixAutoUpdate = false; asset.book.matrix.copy(H.matrixWorld.clone().invert().multiply(m)); asset.book.visible = false; B.L_Hand.updateWorldMatrix(true, false); asset.book.matrix.copy(B.L_Hand.matrixWorld.clone().invert().multiply(m)); B.L_Hand.add(asset.book);
  hold('R', -1, V(0.03, 0.05, -0.05)); const t1 = snap(); hold('R', -1, V(0.15, 0.06, -0.06)); const t2 = snap(); clip('ReadBed', [[0, rd], [5, rd], [5.6, t1], [6.2, t2], [6.8, t1], [7.4, rd], [12, rd]]);
  // ---- nằm nghỉ: lưng trên nệm, đầu gối lên gối, hai tay đặt trên bụng
  onBed(M + 0.085, 1.36, 0.16, 0.2); legsOut(0.012, false); const b0 = wp(B.Spine), by = b0.y + 0.13; arm('R', V(-0.05, by, b0.z + 0.02), V(-1, -0.5, 0), V(0.93, -0.05, 0.3), V(0, 1, 0)); arm('L', V(0.055, by + 0.022, b0.z + 0.06), V(1, -0.5, 0), V(-0.93, -0.05, 0.3), V(0, 1, 0)); clip('Lie', [[0, snap()]], 0.016);
  // ---- với tay kéo cửa tủ
  sample('Idle'); const s0 = snap(), sh = wp(B.R_UpperArm); arm('R', V(-0.1, sh.y - 0.16, 0.44), V(-0.6, -1, -0.2), V(0.15, 0.1, 1), V(-0.8, 0.5, 0)); const s1 = snap(); arm('R', V(-0.26, sh.y - 0.2, 0.24), V(-0.6, -1, -0.4), V(0.1, 0.1, 1), V(-0.8, 0.5, 0)); const s2 = snap(); clip('Reach', [[0, s0], [0.75, s1], [1, s1], [1.7, s2], [2.4, s0]]);
  mixer.stopAllAction(); mixer.uncacheRoot(root); for (const [b, q] of rest) b.quaternion.copy(q); B.Pelvis.position.copy(p0); root.position.copy(keep[0]); root.quaternion.copy(keep[1]); root.updateMatrixWorld(true);
}
/** Quyển sách mở, mặt giấy hướng về người đọc. */
function makeBook() {
  const g = new THREE.Group(), c = new THREE.MeshStandardMaterial({ color: '#d9738f', roughness: 0.7 }), p = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.95 }), l = new THREE.MeshStandardMaterial({ color: '#b9b2ac', roughness: 1 });
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.rotation.y = -s * 0.2; const add = (a, b, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, d), m); o.position.set(x, y, z); o.castShadow = true; w.add(o); }; add(0.128, 0.19, 0.004, s * 0.064, 0, 0, c); add(0.12, 0.18, 0.009, s * 0.061, 0, 0.0065, p); for (let i = 0; i < 8; i++) add(i === 7 ? 0.05 : 0.09, 0.0035, 0.0006, s * 0.062 - (i === 7 ? 0.02 : 0), 0.065 - i * 0.017, 0.0113, l); g.add(w); }
  return g;
}
