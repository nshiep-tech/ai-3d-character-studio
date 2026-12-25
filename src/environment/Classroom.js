import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Navigation } from './Navigation.js';

export const ROOM = { minX: -4.6, maxX: 4.6, minZ: -4.6, maxZ: 5.4, height: 3.2 };
/** Chỗ ngồi chính: nhân vật đứng ở stand rồi hạ người lùi 0,45 m để ngồi; sau đó kéo ghế vào bàn (slide). */
export const SEAT = { x: 0.55, standZ: 0.9, back: 0.45, slide: 0.43, heading: 0, deskZ: 1.11 };
export const PLACES = {
  seat: { x: SEAT.x, z: SEAT.standZ, h: 0, name: 'bàn học' }, board: { x: 1.2, z: -3.8, h: Math.PI, name: 'bảng' }, window: { x: -3.95, z: 0.45, h: -Math.PI / 2, name: 'cửa sổ' },
  shelf: { x: -2.3, z: -3.75, h: Math.PI, name: 'kệ sách' }, plant: { x: -3.45, z: -2.0, h: -2.3, name: 'cây xanh' }, center: { x: -1.0, z: 1.75, h: 0, name: 'giữa phòng' },
};
const box = (w, h, d, x, y, z, r = 0) => { const g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g.index ? g.toNonIndexed() : g; };
const rod = (a, b, r = 0.011) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B); const g = new THREE.CylinderGeometry(r, r, L, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); return g.toNonIndexed(); };
/** UV theo toạ độ thế giới để vân gỗ đồng đều. */
const planarUV = (g, s = 1, turn = false) => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); let u = p.getX(i), v = p.getZ(i); if (nx > 0.7) { u = p.getZ(i); v = p.getY(i); } else if (ny < 0.7) v = p.getY(i); uv.setXY(i, (turn ? v : u) * s, (turn ? u : v) * s); } return g; };
const merge = l => mergeGeometries(l, false);
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(20261);

export class Classroom {
  constructor(tex) {
    this.group = new THREE.Group(); this.group.name = 'room'; this.nav = new Navigation({ minX: ROOM.minX, maxX: ROOM.maxX, minZ: ROOM.minZ + 0.35, maxZ: ROOM.maxZ }); this.floorHit = null;
    const S = (o) => new THREE.MeshStandardMaterial(o);
    tex.floor.repeat.set(5, 5.4); tex.floorR.repeat.copy(tex.floor.repeat);
    this.m = {
      floor: S({ map: tex.floor, roughnessMap: tex.floorR, roughness: 1, envMapIntensity: 1.1 }), wall: S({ color: '#f2f0ee', roughness: 0.95 }), dado: S({ color: '#e9e6e3', roughness: 0.75 }), trim: S({ color: '#c9ccd0', roughness: 0.55 }),
      ceil: S({ color: '#f7f5f0', roughness: 1 }), wood: S({ map: tex.wood, color: '#ded6cf', roughness: 0.42 }), woodD: S({ map: tex.wood, color: '#b98a5c', roughness: 0.5 }), steel: S({ color: '#aab0b5', roughness: 0.34, metalness: 0.85 }), steelW: S({ color: '#8f959c', roughness: 0.42, metalness: 0.35 }),
      plasticD: S({ color: '#39414a', roughness: 0.6 }), pot: S({ color: '#f4f1ea', roughness: 0.35 }), soil: S({ color: '#4a382b', roughness: 1 }), leaf: S({ color: '#5b8259', roughness: 0.5, side: THREE.DoubleSide }),
      lamp: new THREE.MeshBasicMaterial({ color: '#fffaf0' }), glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.09, envMapIntensity: 1.5, depthWrite: false }),
      out: new THREE.MeshBasicMaterial({ map: tex.garden, toneMapped: true }), curtain: S({ color: '#f3eee3', roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.93 }),
    };
    this.items = []; this._shell(); this._windows(); this._board(tex); this._desks(); this._shelf(); this._plants(); this._deskProps(tex);
    this.fixed = this.nav.boxes.slice(); this.refreshNav();
  }
  /** Gom những gì `build` thêm vào thành một món đồ có thể dời, xoay, cất. */
  _item(kind, name, x, z, w, d, build, o = {}) {
    const root = new THREE.Group(), inner = new THREE.Group(), g = this.group; root.position.set(x, 0, z); inner.position.set(-x, 0, -z); root.add(inner); g.add(root); this.group = inner; build(); this.group = g;
    const it = { id: o.id ?? `b${this.items.length}`, kind, name, root, x, z, r: 0, w, d, gone: false, home: [x, z, 0], solid: o.solid !== false, place: o.place, added: !!o.added }; root.userData.item = it; root.traverse(m => { m.userData.item = it; }); this.items.push(it); return it;
  }
  add(geo, mat, { cast = true, recv = true, parent = this.group } = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; }
  setOutside(k, tint) { this.m.out.color.set(tint).multiplyScalar(k); }
  _shell() {
    const R = ROOM, W = R.maxX - R.minX, D = R.maxZ - R.minZ, H = R.height, cz = (R.minZ + R.maxZ) / 2, { m } = this;
    const f = new THREE.PlaneGeometry(W, D); f.rotateX(-Math.PI / 2); f.translate(0, 0, cz); this.floorHit = this.add(f, m.floor, { cast: false });
    this.add(box(W, 0.1, D, 0, H + 0.05, cz), m.ceil, { recv: false });
    const bw = this.bwin = { x0: -3.95, x1: -1.55, y0: 1.0, y1: 2.85 }, zb = R.minZ - 0.1;
    const wall = [box(bw.x0 - R.minX, H, 0.2, (bw.x0 + R.minX) / 2, H / 2, zb), box(R.maxX - bw.x1, H, 0.2, (R.maxX + bw.x1) / 2, H / 2, zb), box(bw.x1 - bw.x0, bw.y0, 0.2, (bw.x0 + bw.x1) / 2, bw.y0 / 2, zb), box(bw.x1 - bw.x0, H - bw.y1, 0.2, (bw.x0 + bw.x1) / 2, (H + bw.y1) / 2, zb), box(W, H, 0.12, 0, H / 2, R.maxZ + 0.06), box(0.12, H, D, R.maxX + 0.06, H / 2, cz)];
    // tường trái chừa 3 ô cửa sổ
    this.win = { y0: 0.92, y1: 2.72, zs: [-2.75, 0.4, 3.55], w: 2.2 }; const { y0, y1, zs, w } = this.win, xl = R.minX - 0.1;
    wall.push(box(0.2, y0, D, xl, y0 / 2, cz), box(0.2, H - y1, D, xl, (H + y1) / 2, cz)); let z = R.minZ;
    for (const c of [...zs, null]) { const e = c === null ? R.maxZ : c - w / 2; wall.push(box(0.2, y1 - y0, e - z, xl, (y0 + y1) / 2, (z + e) / 2)); if (c !== null) z = c + w / 2; }
    this.add(merge(wall), m.wall);
    this.add(merge([box(W, 0.86, 0.02, 0, 0.43, R.minZ + 0.01), box(0.02, 0.86, D, R.maxX - 0.01, 0.43, cz), box(0.02, 0.86, D, R.minX + 0.01, 0.43, cz), box(W, 0.86, 0.02, 0, 0.43, R.maxZ - 0.01)]), m.dado, { cast: false });
    this.add(merge([box(W, 0.045, 0.045, 0, 0.88, R.minZ + 0.022), box(0.045, 0.045, D, R.maxX - 0.022, 0.88, cz), box(W, 0.1, 0.03, 0, 0.05, R.minZ + 0.03), box(0.03, 0.1, D, R.maxX - 0.03, 0.05, cz), box(0.03, 0.1, D, R.minX + 0.03, 0.05, cz), box(W, 0.07, 0.07, 0, H - 0.035, R.minZ + 0.035), box(0.07, 0.07, D, R.maxX - 0.035, H - 0.035, cz)]), m.trim, { cast: false });
    const L = []; for (const x of [-2.2, 1.6]) for (const zz of [-2.4, 0.6, 3.6]) L.push(box(1.7, 0.035, 0.24, x, H - 0.1, zz)); this.add(merge(L), m.lamp, { cast: false, recv: false });
    // cửa ra vào tường phải
    this.add(box(0.05, 2.15, 0.95, R.maxX - 0.02, 1.075, 3.9), m.woodD, { cast: false }); this.add(merge([box(0.07, 2.25, 0.07, R.maxX - 0.03, 1.12, 3.39), box(0.07, 2.25, 0.07, R.maxX - 0.03, 1.12, 4.41), box(0.07, 0.07, 1.09, R.maxX - 0.03, 2.22, 3.9)]), m.trim); this.add(rod([R.maxX - 0.09, 0.98, 3.52], [R.maxX - 0.09, 1.12, 3.52], 0.012), m.steel);
  }
  _windows() {
    const { m, win: { y0, y1, zs, w } } = this, x = ROOM.minX, fr = [], gl = [], sill = [];
    for (const c of zs) {
      const t = 0.055; for (const zz of [c - w / 2 + t / 2, c + w / 2 - t / 2]) fr.push(box(0.08, y1 - y0, t, x - 0.1, (y0 + y1) / 2, zz)); for (const y of [y0 + t / 2, y1 - t / 2, y1 - 0.55]) fr.push(box(0.08, t, w, x - 0.1, y, c)); for (const k of [-1, 1]) fr.push(box(0.06, y1 - y0, 0.045, x - 0.1, (y0 + y1) / 2, c + k * w / 6));
      gl.push(box(0.006, y1 - y0, w, x - 0.12, (y0 + y1) / 2, c)); sill.push(box(0.3, 0.035, w + 0.12, x + 0.03, y0 - 0.01, c));
    }
    { const b = this.bwin, zc = ROOM.minZ - 0.1, cx = (b.x0 + b.x1) / 2, w2 = b.x1 - b.x0, t = 0.06; for (const xx of [b.x0 + t / 2, cx, b.x1 - t / 2]) fr.push(box(t, b.y1 - b.y0, 0.08, xx, (b.y0 + b.y1) / 2, zc)); for (const y of [b.y0 + t / 2, b.y1 - t / 2, b.y1 - 0.7]) fr.push(box(w2, t, 0.08, cx, y, zc)); gl.push(box(w2, b.y1 - b.y0, 0.006, cx, (b.y0 + b.y1) / 2, zc - 0.02)); sill.push(box(w2 + 0.12, 0.035, 0.3, cx, b.y0 - 0.01, ROOM.minZ + 0.03)); const g2 = new THREE.PlaneGeometry(11, 6); g2.translate(cx - 0.5, 1.9, ROOM.minZ - 2.6); this.add(g2, m.out, { cast: false, recv: false }); }
    this.add(merge(fr), m.trim); this.add(merge(gl), m.glass, { cast: false, recv: false }); this.add(merge(sill), m.trim);
    const g = new THREE.PlaneGeometry(17, 7.6); g.rotateY(Math.PI / 2); g.translate(x - 3.4, 1.75, 0.4); const o = this.add(g, m.out, { cast: false, recv: false }); o.name = 'outside';
    const cur = []; for (const c of zs) for (const k of [-1, 1]) { const g = new THREE.PlaneGeometry(0.42, 2.15, 40, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 82) * 0.026 + Math.sin(p.getX(i) * 31) * 0.012); g.rotateY(Math.PI / 2); g.translate(x + 0.13, 1.82, c + k * (w / 2 + 0.12)); g.computeVertexNormals(); cur.push(g.toNonIndexed()); }
    this.add(merge(cur), m.curtain); this.add(merge(zs.map(c => rod([x + 0.13, 2.92, c - w / 2 - 0.42], [x + 0.13, 2.92, c + w / 2 + 0.42], 0.012))), m.steel, { cast: false });
  }
  _board() {
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 800; const g = cv.getContext('2d'), R = rnd;
    g.fillStyle = '#3a4a48'; g.fillRect(0, 0, 2048, 800);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(225,238,228,${R() * 0.02})`; g.save(); g.translate(R() * 2048, R() * 800); g.rotate((R() - 0.5) * 0.7); g.fillRect(-190, -22, 380, 44); g.restore(); }
    const ink = a => `rgba(244,245,236,${a})`; g.fillStyle = ink(0.93); g.textBaseline = 'alphabetic'; g.font = '122px "Patrick Hand"'; g.save(); g.translate(1010, 300); g.rotate(-0.045); g.font = '170px "Patrick Hand"'; g.fillText('Dream Big -', 0, 0); g.fillText('Study Hard', 20, 190); g.lineWidth = 7; g.strokeStyle = ink(0.9); g.lineCap = 'round'; g.beginPath(); g.moveTo(800, 200); g.bezierCurveTo(690, 130, 745, 55, 800, 105); g.bezierCurveTo(855, 55, 910, 130, 800, 200); g.stroke(); g.restore();
    g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = ink(0.85); const ox = 190, oy = 400; g.beginPath(); g.moveTo(ox, oy - 210); g.lineTo(ox, oy + 190); g.moveTo(ox - 30, oy); g.lineTo(ox + 640, oy); g.lineTo(ox + 618, oy - 13); g.moveTo(ox + 640, oy); g.lineTo(ox + 618, oy + 13); g.moveTo(ox - 13, oy - 188); g.lineTo(ox, oy - 210); g.lineTo(ox + 13, oy - 188); g.stroke();
    g.strokeStyle = 'rgba(150,214,238,.95)'; g.beginPath(); for (let i = 0; i <= 580; i += 4) { const y = oy - Math.sin(i / 46) * 135 * Math.exp(-i / 330); i ? g.lineTo(ox + i, y) : g.moveTo(ox, y); } g.stroke(); g.strokeStyle = 'rgba(247,186,170,.8)'; g.setLineDash([16, 14]); g.beginPath(); for (let i = 0; i <= 580; i += 8) { const y = oy - 135 * Math.exp(-i / 330); i ? g.lineTo(ox + i, y) : g.moveTo(ox, y); } g.stroke(); g.setLineDash([]);
    g.font = '46px "Patrick Hand"'; g.fillStyle = ink(0.9); g.fillText('x(t) = A·e⁻ᵃᵗ·sin(ωt)', ox + 190, oy - 165); g.fillText('t', ox + 655, oy + 16);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(40,73,63,${0.25 + R() * 0.4})`; g.fillRect(R() * 2048, R() * 800, 2.2, 1.6); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const z = ROOM.minZ;
    this.add(new THREE.PlaneGeometry(4.3, 1.68).translate(1.6, 1.82, z + 0.05), new THREE.MeshStandardMaterial({ map: t, roughness: 0.82 }), { cast: false });
    this.add(planarUV(merge([box(4.44, 0.07, 0.07, 1.6, 2.69, z + 0.035), box(4.44, 0.07, 0.07, 1.6, 0.95, z + 0.035), box(0.07, 1.8, 0.07, -0.585, 1.82, z + 0.035), box(0.07, 1.8, 0.07, 3.785, 1.82, z + 0.035), box(4.2, 0.025, 0.11, 1.6, 0.975, z + 0.1)]), 1), this.m.woodD);
    this.add(merge([box(0.15, 0.045, 0.06, 3.1, 1.01, z + 0.1, 0.01), box(0.08, 0.014, 0.014, 2.7, 0.995, z + 0.1), box(0.07, 0.014, 0.014, 2.55, 0.995, z + 0.11)]), this.m.pot, { cast: false });
    // khung tranh + đồng hồ
    if (0) this.add(planarUV(merge([box(0.5, 0.66, 0.03, 3.05, 1.98, z + 0.02), box(0.5, 0.66, 0.03, 3.68, 1.98, z + 0.02)]), 1), this.m.woodD, { cast: false });
    const art = (seed, x) => { const c = document.createElement('canvas'); c.width = 256; c.height = 340; const q = c.getContext('2d'); q.fillStyle = '#f7f3ea'; q.fillRect(0, 0, 256, 340); const P = seed ? ['#2f4a6b', '#8fb0c4', '#e2b38a'] : ['#7f9f86', '#d9c79f', '#3e5c50']; q.fillStyle = P[1]; q.beginPath(); q.arc(150, 120, 52, 0, 7); q.fill(); for (let k = 0; k < 3; k++) { q.fillStyle = P[(k * 2) % 3]; q.globalAlpha = 0.9 - k * 0.1; q.beginPath(); q.moveTo(24, 316); q.lineTo(24, 220 + k * 28); q.bezierCurveTo(90, 160 + k * 34 + seed * 20, 160, 260 + k * 16, 232, 200 + k * 34); q.lineTo(232, 316); q.fill(); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; this.add(new THREE.PlaneGeometry(0.43, 0.59).translate(x, 1.98, z + 0.037), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 }), { cast: false }); };
    void art;
  }
  _deskGeo(w = 1.2, d = 0.52) {
    const h = 0.74, y = 0.02, lx = w / 2 - 0.07, lz = d / 2 - 0.06;
    const wood = planarUV(merge([box(w, 0.028, d, 0, h - 0.014, 0, 0.009)]), 0.9), shelf = box(w - 0.16, 0.012, d - 0.16, 0, h - 0.15, 0.0);
    const st = [shelf]; for (const s of [-1, 1]) { st.push(rod([s * lx, h - 0.03, -lz], [s * lx, y, -lz], 0.014), rod([s * lx, h - 0.03, lz], [s * lx, y, lz], 0.014), rod([s * lx, 0.1, -lz], [s * lx, 0.1, lz], 0.012), rod([s * lx, h - 0.15, -lz], [s * lx, h - 0.15, lz], 0.01)); }
    st.push(rod([-lx, 0.1, 0], [lx, 0.1, 0], 0.012), rod([-lx, h - 0.045, -lz], [lx, h - 0.045, -lz], 0.012), rod([-lx, h - 0.045, lz], [lx, h - 0.045, lz], 0.012)); return { wood, steel: merge(st) };
  }
  _chairGeo() { // ghế hướng +Z, mặt ngồi cao 0,455
    const sh = 0.45, seat = new RoundedBoxGeometry(0.42, 0.02, 0.4, 3, 0.009), p = seat.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.21, z = p.getZ(i) / 0.2; p.setY(i, p.getY(i) - 0.014 * (1 - x * x) * (1 - z * 0.3) - (z > 0.6 ? (z - 0.6) * 0.03 : 0)); } seat.translate(0, sh, 0); seat.computeVertexNormals();
    const back = new RoundedBoxGeometry(0.42, 0.2, 0.016, 8, 0.007), q = back.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + (q.getX(i) / 0.21) ** 2 * 0.035); back.rotateX(-0.12); back.translate(0, 0.77, -0.232); back.computeVertexNormals();
    const st = []; for (const s of [-1, 1]) st.push(rod([s * 0.18, sh - 0.01, 0.16], [s * 0.2, 0.01, 0.2]), rod([s * 0.18, sh - 0.01, -0.17], [s * 0.2, 0.01, -0.25]), rod([s * 0.18, sh - 0.01, -0.17], [s * 0.18, 0.85, -0.222]), rod([s * 0.18, sh - 0.015, 0.16], [s * 0.18, sh - 0.015, -0.17]), rod([s * 0.19, 0.2, 0.18], [s * 0.19, 0.2, -0.21], 0.008)); st.push(rod([-0.18, sh - 0.015, 0.16], [0.18, sh - 0.015, 0.16]), rod([-0.18, sh - 0.015, -0.17], [0.18, sh - 0.015, -0.17]));
    const nn = g => g.index ? g.toNonIndexed() : g; return { wood: planarUV(merge([nn(seat), nn(back)]), 0.9), steel: merge(st) };
  }
  _desks() {
    const D = this._deskGeo(), C = this._chairGeo(), spots = []; // học viên nhìn lên bảng (−Z)
    for (const z of [-2.6, -1.05]) for (const x of [-2.6, -0.75, 1.1, 2.95]) spots.push([x, z]); for (const z of [1.35, 2.85, 4.3]) spots.push([-2.85, z]); for (const z of [0.6, 2.2, 3.8]) spots.push([3.0, z]);
    const mk = (geo, mat, list, f) => { const im = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(); list.forEach((s, i) => im.setMatrixAt(i, f(M, s, i))); im.castShadow = im.receiveShadow = true; this.group.add(im); im.frustumCulled = false; return im; };
    const dm = (M, [x, z]) => M.makeTranslation(x, 0, z), chairs = []; for (const [x, z] of spots) for (const k of [-0.29, 0.29]) chairs.push([x + k, z + 0.42 + rnd() * 0.07, Math.PI + (rnd() - 0.5) * 0.22]);
    const cm = (M, [x, z, r]) => M.makeRotationY(r).setPosition(x, 0, z);
    this._inst = [mk(D.wood, this.m.wood, spots, dm), mk(D.steel, this.m.steelW, spots, dm), mk(C.wood, this.m.wood, chairs, cm), mk(C.steel, this.m.steel, chairs, cm)]; // vẽ gộp cho nhẹ máy; mỗi bộ là một bàn và hai ghế
    spots.forEach(([x, z], i) => { const it = this._item('set', 'Bộ bàn ghế', x, z, 1.2, 1.04, () => {}); it.off = 0.24; it.inst = i; it.chairs = [chairs[2 * i], chairs[2 * i + 1]]; }); this._deskG = D; this._chairG = C;
    // bàn và ghế chính (tương tác được)
    const T = this.desk = new THREE.Group(); T.position.set(SEAT.x, 0, SEAT.deskZ + 0.27); this.add(D.wood, this.m.wood, { parent: T }); this.add(D.steel, this.m.steelW, { parent: T }); this.add(planarUV(box(1.06, 0.4, 0.016, 0, 0.5, 0.215), 0.9), this.m.wood, { parent: T }); this.group.add(T);
    const c = this.chair = new THREE.Group(); this.chairZ = SEAT.standZ - SEAT.back - 0.02; c.position.set(SEAT.x, 0, this.chairZ); this.add(C.wood, this.m.wood, { parent: c }); this.add(C.steel, this.m.steel, { parent: c }); this.group.add(c); c.name = 'chair';
    this.nav.addBox(SEAT.x, SEAT.deskZ + 0.27, 1.2, 0.52); this.nav.addBox(SEAT.x, this.chairZ - 0.03, 0.42, 0.44);
    // bục giảng
    const B = this._deskGeo(1.5, 0.62); this._item('teacher', 'Bàn giáo viên', 3.4, -3.8, 1.5, 0.62, () => { for (const [g, m] of [[B.wood, this.m.wood], [B.steel, this.m.steelW]]) this.add(g, m).position.set(3.4, 0, -3.8); this.add(planarUV(box(1.36, 0.5, 0.018, 3.4, 0.45, -3.52), 0.9, false), this.m.wood); });
  }
  /** Dựng lại vùng va chạm theo vị trí hiện tại của đồ đạc. */
  refreshNav() { const b = this.nav.boxes; b.length = 0; b.push(...this.fixed); for (const it of this.items) if (!it.gone && it.solid) b.push(this.boxOf(it)); this.nav.grid = null; for (const it of this.items) if (it.place) { const p = PLACES[it.place], h = this._home ??= {}, o = h[it.place] ??= { dx: p.x - it.home[0], dz: p.z - it.home[1], h: p.h }, c = Math.cos(it.r), s = Math.sin(it.r); p.x = it.x + o.dx * c + o.dz * s; p.z = it.z - o.dx * s + o.dz * c; p.h = o.h + it.r; p.gone = it.gone; } }
  boxOf(it, x = it.x, z = it.z, r = it.r) { const c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)), w = (it.w * c + it.d * s) / 2, d = (it.w * s + it.d * c) / 2, ox = (it.off ?? 0) * Math.sin(r), oz = (it.off ?? 0) * Math.cos(r); return { x0: x + ox - w, x1: x + ox + w, z0: z + oz - d, z1: z + oz + d, kind: it.kind }; }
  /** Đặt món đồ. */
  put(it, x, z, r = it.r, gone = it.gone) {
    Object.assign(it, { x, z, r, gone }); it.root.position.set(x, 0, z); it.root.rotation.y = r; it.root.visible = !gone;
    if (it.inst !== undefined) { const M = new THREE.Matrix4(), P = new THREE.Matrix4().makeRotationY(r).setPosition(x, gone ? -50 : 0, z), i = it.inst, [hx, hz] = it.home; for (const m of [0, 1]) { this._inst[m].setMatrixAt(i, P); this._inst[m].instanceMatrix.needsUpdate = true; this._inst[m].boundingSphere = null; } it.chairs.forEach(([cx, cz, cr], k) => { M.makeRotationY(cr).setPosition(cx - hx, 0, cz - hz).premultiply(P); for (const m of [2, 3]) { this._inst[m].setMatrixAt(2 * i + k, M); this._inst[m].instanceMatrix.needsUpdate = true; this._inst[m].boundingSphere = null; } }); }
  }
  /** Tìm món đồ từ kết quả bắn tia. */
  itemOf(hit) { const k = this._inst.indexOf(hit.object); return k >= 0 ? this.items.find(i => i.inst === (k < 2 ? hit.instanceId : hit.instanceId >> 1)) : hit.object.userData.item ?? null; }
  setChairSlide(v) { this.chair.position.z = this.chairZ + v; }
  _shelf() { this._item('shelf', 'Kệ sách', -2.75, ROOM.minZ + 0.2, 2.35, 0.37, () => this._shelfGeo(), { place: 'shelf' }); }
  _shelfGeo() {
    const x = -2.75, z = ROOM.minZ + 0.2, W = 2.3, H = 0.92, d = 0.32, w = [box(0.025, H, d, x - W / 2, H / 2, z), box(0.025, H, d, x + W / 2, H / 2, z), box(0.025, H, d, x - W / 6, H / 2, z), box(0.025, H, d, x + W / 6, H / 2, z), box(W + 0.05, 0.028, d + 0.02, x, H + 0.014, z), box(W, H, 0.012, x, H / 2, z - d / 2 + 0.01)]; for (const y of [0.07, 0.5]) w.push(box(W, 0.024, d, x, y, z));
    this.add(planarUV(merge(w), 0.9), this.m.wood); const bg = new RoundedBoxGeometry(1, 1, 1, 1, 0.04), list = []; const pal = ['#2f4a6b', '#8c3b33', '#d9c69a', '#5d7f6b', '#e8e2d4', '#40555e', '#b9784a', '#7a8fa6', '#efe9dc', '#3a3f55'];
    for (const y of [0.082, 0.512]) { let bx = x - W / 2 + 0.04; while (bx < x + W / 2 - 0.09) { if (rnd() < 0.08) { bx += 0.09 + rnd() * 0.08; continue; } const t = 0.018 + rnd() * 0.032, h = 0.2 + rnd() * 0.1; list.push([bx + t / 2, y + h / 2, z + 0.03 - rnd() * 0.02, t, h, 0.17 + rnd() * 0.05, pal[(rnd() * pal.length) | 0], rnd() < 0.07 ? 0.14 : 0]); bx += t + 0.0015; } }
    this._books(bg, list);
  }
  _books(geo, list) { const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), list.length), M = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler(); list.forEach((b, i) => { M.compose(new THREE.Vector3(b[0], b[1], b[2]), q.setFromEuler(e.set(0, b[8] || 0, b[7])), new THREE.Vector3(b[3], b[4], b[5])); im.setMatrixAt(i, M); im.setColorAt(i, c.set(b[6])); }); im.castShadow = im.receiveShadow = true; this.group.add(im); }
  _plants() {
    const leaf = (L, W, bend) => { const g = new THREE.PlaneGeometry(W, L, 4, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + L / 2) / L, s = Math.max(0, Math.sin(Math.min(1, t * 1.02) * Math.PI)) ** 0.75, x = p.getX(i) * s; p.setXYZ(i, x, t * L * (1 - bend * 0.25 * t), bend * L * t * t + Math.abs(x) * 0.35); } g.computeVertexNormals(); return g; };
    const place = (geo, n, x, y, z, f) => { const im = new THREE.InstancedMesh(geo, this.m.leaf, n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { f(o, i); o.position.x += x; o.position.y += y; o.position.z += z; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHSL(0.29 + rnd() * 0.05, 0.36 + rnd() * 0.18, 0.62 + rnd() * 0.3)); } im.castShadow = im.receiveShadow = true; this.group.add(im); };
    const pot = (r, h, x, y, z) => { const pts = [[0, 0], [r * 0.72, 0], [r * 0.78, 0.01], [r, h - 0.02], [r * 1.02, h], [r * 0.93, h], [r * 0.9, h - 0.03], [0, h - 0.03]].map(a => new THREE.Vector2(...a)); this.add(new THREE.LatheGeometry(pts.slice(0, 7), 40).translate(x, y, z), this.m.pot); this.add(new THREE.CircleGeometry(r * 0.92, 24).rotateX(-Math.PI / 2).translate(x, y + h - 0.03, z), this.m.soil, { cast: false }); };
    const big = (x, z, n = 46, s = 1) => { pot(0.2 * s, 0.38 * s, x, 0, z); place(leaf(0.62 * s, 0.13 * s, 0.75), n, x, 0.34 * s, z, (o, i) => { const k = i / n, a = i * 2.399; o.position.set(Math.cos(a) * 0.05, rnd() * 0.05 + k * 0.32 * s, Math.sin(a) * 0.05); o.rotation.set(0, 0, 0); o.rotation.order = 'YXZ'; o.rotation.y = -a + Math.PI / 2; o.rotation.x = 0.12 + (1 - k) * 0.75 + rnd() * 0.15; o.scale.setScalar(0.72 + rnd() * 0.5); }); }; this._plantGeo = big;
    this._item('plant', 'Cây xanh', -4.2, -1.55, 0.44, 0.44, () => big(-4.2, -1.55, 50, 1.05), { place: 'plant' }); this._item('plant', 'Cây xanh', 4.2, -2.5, 0.44, 0.44, () => big(4.2, -2.5, 46, 1.05));
    const small = (x, y, z, s = 1) => { pot(0.07 * s, 0.11 * s, x, y, z); place(leaf(0.17 * s, 0.045 * s, 0.6), 24, x, y + 0.09 * s, z, (o, i) => { const a = i * 2.399, k = i / 24; o.position.set(0, k * 0.05, 0); o.rotation.order = 'YXZ'; o.rotation.set(0.1 + (1 - k) * 0.9, a, 0); o.scale.setScalar(0.7 + rnd() * 0.5); }); };
    small(-4.52, 0.93, 0.9, 1.1); small(-4.52, 0.93, 0.2); small(-4.52, 0.93, 3.3, 1.2); small(-4.52, 0.93, -2.2, 1.1); const sh = this.items.find(i => i.kind === 'shelf'), g0 = this.group; this.group = sh.root.children[0]; small(-1.95, 0.95, ROOM.minZ + 0.22, 2.3); small(-3.5, 0.95, ROOM.minZ + 0.22, 1.5); sh.root.traverse(m => { m.userData.item = sh; }); this.group = g0;
  }
  _deskProps() {
    const y = 0.741, g = new RoundedBoxGeometry(1, 1, 1, 1, 0.03), dz = SEAT.deskZ + 0.27, X = SEAT.x;
    const books = [[X + 0.42, y + 0.016, dz + 0.03, 0.17, 0.03, 0.235, '#2f4a6b', 0, 0.12], [X + 0.415, y + 0.044, dz + 0.025, 0.16, 0.025, 0.22, '#e8e2d4', 0, -0.1], [X + 0.42, y + 0.066, dz + 0.03, 0.145, 0.018, 0.205, '#b9784a', 0, 0.2], [-2.75, y + 0.012, -1.0, 0.21, 0.022, 0.28, '#5d7f6b', 0, 0.3], [1.3, y + 0.012, -1.05, 0.2, 0.022, 0.27, '#8c3b33', 0, -0.2], [2.8, y + 0.01, 2.2, 0.21, 0.018, 0.29, '#efe9dc', 0, 0.1], [3.1, y + 0.018, -3.75, 0.21, 0.034, 0.28, '#40555e', 0, 0.1], [3.1, y + 0.045, -3.75, 0.19, 0.02, 0.26, '#d9c69a', 0, -0.1], [-0.6, y + 0.012, -1.0, 0.2, 0.022, 0.27, '#7a8fa6', 0, 0.2]], mine = new Map(); for (const b of books) { const it = this.items.find(t => ['set', 'teacher'].includes(t.kind) && Math.abs(b[0] - t.x) < t.w / 2 && Math.abs(b[2] - t.z) < 0.36); (mine.get(it) ?? mine.set(it, []).get(it)).push(b); }
    for (const [it, l] of mine) { const g0 = this.group; if (it) this.group = it.root.children[0]; this._books(g, l); this.group = g0; it?.root.traverse(m => { m.userData.item = it; }); }
    this.add(new THREE.LatheGeometry([[0, 0], [0.031, 0], [0.033, 0.004], [0.033, 0.15], [0.029, 0.163], [0.027, 0.165]].map(a => new THREE.Vector2(...a)), 32).translate(X - 0.46, y, dz + 0.06), new THREE.MeshPhysicalMaterial({ color: '#e7a9a4', roughness: 0.35, clearcoat: 0.5 }));
    this.add(new THREE.CylinderGeometry(0.0275, 0.0275, 0.045, 32).translate(X - 0.46, y + 0.187, dz + 0.06), this.m.steel);
    this.add(new THREE.CylinderGeometry(0.004, 0.004, 0.145, 8).rotateZ(Math.PI / 2).rotateY(0.5).translate(X + 0.24, y + 0.005, dz + 0.15), this.m.plasticD);
  }
}
