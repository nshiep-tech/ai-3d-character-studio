// Động tác của nhân vật phòng gym, chuyển sang bộ xương anime. Dữ liệu gọn ở gym.json (dựng bằng tools/gym/motions.py).
// Hai bộ xương khác tư thế nghỉ, nên mỗi khớp nhận góc xoay theo trục thế giới, cộng góc bù tay dang -> tay xuôi.
import * as THREE from 'three';
import DATA from './gym.json' with { type: 'json' };

const NAMES = { pelvis: 'Pelvis', spine_01: 'Spine', spine_02: 'Spine1', spine_03: 'Spine2', neck_01: 'Neck', head: 'Head' }, PARTS = { clavicle: 'Clavicle', upperarm: 'UpperArm', lowerarm: 'Forearm', hand: 'Hand', thigh: 'Thigh', calf: 'Calf', foot: 'Foot' };
const CHAIN = [['pelvis', null], ['spine_01', 'pelvis'], ['spine_02', 'spine_01'], ['spine_03', 'spine_02'], ['neck_01', 'spine_03'], ['head', 'neck_01'], ...['l', 'r'].flatMap(s => [['clavicle', 'spine_03'], ['upperarm', `clavicle_${s}`], ['lowerarm', `upperarm_${s}`], ['hand', `lowerarm_${s}`], ['thigh', 'pelvis'], ['calf', `thigh_${s}`], ['foot', `calf_${s}`]].map(([k, p]) => [`${k}_${s}`, p]))];
/** Hướng cánh tay của nhân vật gym lúc nghỉ (bên trái; bên phải đối xứng). */
const REST = { upperarm: [0.23, -0.97, 0.07], lowerarm: [0.4, -0.91, -0.05], hand: [0.38, -0.92, 0.05] };
const E = new THREE.Euler(), D = Math.PI / 180, X = new THREE.Vector3(1, 0, 0), wave = u => (1 - Math.cos(u * Math.PI * 2)) / 2;
/** Tốc độ gốc (m/s) theo chiều cao hông của nhân vật; điền khi addGym chạy. */
export const GYM_SPEED = { WalkG: 1, RunG: 2 };

/** Squat, nâng tạ, giơ tay: cùng công thức góc khớp với trang phòng gym. */
function drill(n, f) {
  const F = []; for (let i = 0; i <= n; i++) { const q = {}, rot = (k, x = 0, y = 0, z = 0) => { q[k] = new THREE.Quaternion().setFromEuler(E.set(x * D, y * D, z * D, 'ZYX')); }, both = (k, x = 0, y = 0, z = 0) => { rot(`${k}_l`, x, y, z); rot(`${k}_r`, x, -y, -z); }; f(i / n, rot, both); F.push({ q, p: null }); } return F;
}
const DRILLS = {
  Squat: [2.6, 26, 30, (u, rot, both) => { const e = wave(u), q = e * e * (3 - 2 * e); rot('pelvis', 32 * q); rot('spine_01', 4 * q); rot('spine_02', 2 * q); rot('spine_03', -4 * q); rot('neck_01', -12 * q); rot('head', -14 * q); both('thigh', -120 * q, 10 * q, 9 * q + 3); both('calf', 108 * q); both('foot', -20 * q, 0, -6 * q - 3); both('upperarm', -72 * q, 0, 4 - 14 * q); both('lowerarm', -10 - 14 * q); }],
  Curl: [2.7, 26, 82, (u, rot, both) => { const e = wave(u), c = e * e * (3 - 2 * e); rot('spine_02', -1.5 * c); rot('head', 4 * c); both('thigh', 0, 0, 4); both('foot', 0, 0, -4); both('upperarm', -6 - 10 * c, 0, 3); both('lowerarm', -8 - 112 * c, 0, -4); }],
  RaiseArms: [3.4, 30, 26, (u, rot, both) => { const e = wave(u), r = e * e * (3 - 2 * e); rot('spine_03', -4 * r); rot('neck_01', -5 * r); rot('head', -6 * r); both('thigh', 0, 0, 3); both('foot', 0, 0, -3); both('clavicle', 0, 0, 20 * r); both('upperarm', -4, 0, 4 + 92 * r); both('lowerarm', -10 * (1 - r), 0, 12 * r); }],
};

/** R: bộ dựng tư thế (poser). Thêm các clip WalkG, RunG, StandG, JumpSquat, Squat, Curl, RaiseArms vào asset. */
export function addGym(R) {
  const { B, wp, rest, snap, clip, fingers, sample } = R, bone = k => { const m = /^(\w+)_([lr])$/.exec(k); return NAMES[k] ? B[NAMES[k]] : B[`${m[2].toUpperCase()}_${PARTS[m[1]]}`]; };
  sample('Idle'); const idle = snap(); for (const [b, q] of rest) b.quaternion.copy(q); B.Pelvis.updateWorldMatrix(true, true);
  // góc nghỉ trong hệ thế giới, đã bù cho hai tay xuôi như nhân vật gym
  const base = new Map(), chain = CHAIN.map(([k, p]) => { const b = bone(k), q = b.getWorldQuaternion(new THREE.Quaternion()), m = /^(upperarm|lowerarm|hand)_([lr])$/.exec(k); if (m) { const to = m[1] === 'upperarm' ? B[`${m[2].toUpperCase()}_Forearm`] : m[1] === 'lowerarm' ? B[`${m[2].toUpperCase()}_Hand`] : B[`${m[2].toUpperCase()}_Finger2`], d = new THREE.Vector3(...REST[m[1]]); if (m[2] === 'r') d.x *= -1; q.premultiply(new THREE.Quaternion().setFromUnitVectors(wp(to).sub(wp(b)).normalize(), d.normalize())); } base.set(k, q); return [k, p, b]; });
  const toe = s => B[`${s}_Toe0`] ?? B[`${s}_Foot`].children.find(c => c.isBone), hip = wp(B.Pelvis), sole = ['L', 'R'].map(s => [B[`${s}_Foot`], toe(s)]).flat().map(b => [b, wp(b).y]), I = new THREE.Quaternion(), G = new Map(); for (const [k] of chain) G.set(k, new THREE.Quaternion());
  /** Đặt một khung; ground: ép chân chạm sàn, tránh lún hoặc bay do chân hai nhân vật dài khác nhau. */
  const set = ({ q, p }, grip) => {
    for (const [b, r] of idle.q) if (!chain.some(c => c[2] === b)) b.quaternion.copy(grip.get(b) ?? r);
    B.Pelvis.position.copy(B.Pelvis.parent.worldToLocal(p ? new THREE.Vector3(hip.x + p[0] * hip.y, p[1] * hip.y, hip.z + p[2] * hip.y) : hip.clone())); B.Pelvis.updateWorldMatrix(true, false);
    for (const [k, par, b] of chain) { const w = G.get(k).copy(par ? G.get(par) : I).multiply(q[k] ?? I), want = w.clone().multiply(base.get(k)); b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(want)); b.updateWorldMatrix(false, false); } B.Pelvis.updateWorldMatrix(false, true);
  };
  const low = () => Math.min(...sole.map(([b, y]) => wp(b).y - y)), shift = (dy, dz = 0) => { const p = wp(B.Pelvis); p.y += dy; p.z += dz; B.Pelvis.position.copy(B.Pelvis.parent.worldToLocal(p)); B.Pelvis.updateWorldMatrix(false, true); };
  /** Bàn tay nắm theo độ `g`, lấy một lần cho cả clip. */
  const grips = g => { sample('Idle'); for (const s of ['L', 'R']) fingers(s, [g, g + 3, g + 5, g + 7]); return new Map([...snap().q].filter(([b]) => /Finger/.test(b.name))); };
  const build = (name, frames, dt, g, ground) => { const grip = grips(g), lift = []; for (const f of frames) { set(f, grip); lift.push(-low()); } const all = ground === 'each' ? lift : lift.map(() => ground === 'sink' ? 0 : -Math.min(...lift.map(v => -v))); const keys = frames.map((f, i) => { set(f, grip); const back = f.p ? 0 : hip.z + (footZ - (wp(B.L_Foot).z + wp(B.R_Foot).z) / 2) - hip.z; shift(ground === 'each' ? (all[i] * 2 + all[Math.max(0, i - 1)] + all[Math.min(all.length - 1, i + 1)]) / 4 : all[i], back); return [i * dt, snap()]; }); clip(name, keys);
    // quãng bàn chân đang chạm đất lùi lại mỗi khung: đúng tốc độ này thì chân không trượt
    const mark = keys.map(([, s]) => { for (const [b, q] of s.q) b.quaternion.copy(q); B.Pelvis.position.copy(s.p); B.Pelvis.updateWorldMatrix(false, true); return ['L', 'R'].map(e => { const f = wp(B[`${e}_Foot`]), t = wp(toe(e)); return [Math.min(f.y - sole[e === 'L' ? 0 : 2][1], t.y - sole[e === 'L' ? 1 : 3][1]), t.z]; }); }), v = [];
    for (let i = 1; i < mark.length; i++) for (const e of [0, 1]) if (mark[i][e][0] < 0.012 && mark[i - 1][e][0] < 0.012) v.push(mark[i - 1][e][1] - mark[i][e][1]); v.sort((a, b) => a - b); return v[v.length >> 1] ?? 0; };
  /** Sải bước dài hơn k lần: đùi đánh rộng hơn, bàn chân giữ nguyên hướng so với đất. */
  const stride = (F, k) => { for (const { q } of F) for (const s of ['l', 'r']) { const t = q[`thigh_${s}`], a = 2 * Math.atan2(t.x, t.w) * (k - 1), leg = t.clone().multiply(q[`calf_${s}`]), foot = leg.clone().multiply(q[`foot_${s}`]); t.premultiply(new THREE.Quaternion().setFromAxisAngle(X, a)); q[`foot_${s}`] = t.clone().multiply(q[`calf_${s}`]).invert().multiply(foot); } };
  const footZ = (wp(B.L_Foot).z + wp(B.R_Foot).z) / 2;
  for (const [id, name, g, ground] of [['Walk', 'WalkG', 18, 'each'], ['Run', 'RunG', 52, 'min'], ['Stand', 'StandG', 16, 'each'], ['JumpSquat', 'JumpSquat', 40, 'min']]) {
    const d = DATA[id], n = d.p.length / 3, at = i => ({ p: d.p.slice(i * 3, i * 3 + 3).map(v => v / 1000), q: Object.fromEntries(Object.entries(d.q).map(([k, v]) => [k, new THREE.Quaternion(...v.slice(i * 4, i * 4 + 4)).normalize()])) });
    const F = Array.from({ length: n }, (_, i) => at(i)); if (id === 'Walk') stride(F, 1.3); for (const { q } of F) for (const [k, up] of [['neck_01', 0.1], ['head', 0.17]]) { if (id === 'Stand') q[k].slerp(I, 0.65); else if (id === 'Walk') q[k].premultiply(new THREE.Quaternion().setFromAxisAngle(X, -up)); } F.push(F[0]); const slide = build(name, F, 1 / d.fps, g, ground); if (d.speed) GYM_SPEED[name] = slide * d.fps;
  }
  for (const [name, [T, n, g, f]] of Object.entries(DRILLS)) build(name, drill(n, f), T / n, g, 'each');
}

/** Đôi tạ tay, chỉ hiện khi nâng tạ. */
export function dumbbells(bones) {
  const steel = new THREE.MeshToonMaterial({ color: '#c3cadb' }), rubber = new THREE.MeshToonMaterial({ color: '#ff8fa8' });
  return ['L', 'R'].map(s => { const h = bones[`${s}_Hand`], g = new THREE.Group(), add = (r, l, y, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 20), m); o.position.y = y; g.add(o); }; add(0.012, 0.15, 0, steel); for (const e of [-1, 1]) { add(0.043, 0.036, e * 0.078, rubber); add(0.034, 0.016, e * 0.103, rubber); }
    const v = n => bones[`${s}_Finger${n}`].getWorldPosition(new THREE.Vector3()), o = h.getWorldPosition(new THREE.Vector3()), f = v(2).sub(o), side = v(1).sub(v(4)).normalize(), palm = f.clone().normalize().cross(side).normalize(); if (s === 'L') palm.negate(); // trục tạ chạy ngang lòng bàn tay
    const at = o.addScaledVector(f, 1).addScaledVector(palm, 0.03); h.add(g); g.position.copy(h.worldToLocal(at)); g.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), side))); g.visible = false; return g; });
}
