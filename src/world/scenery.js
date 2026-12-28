// Cảnh ngoài trời: mặt đất vẽ tay, đường, cây tán lá, cỏ và hoa lay theo gió, sông, hồ, bãi biển. Công trình ở districts.js.
// Vật lặp lại dùng InstancedMesh gom theo khu, có bản nhẹ cho khu ở xa; mọi texture và hình đều sinh bằng code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MASTER_WORLD_LAYOUT as W, ROADS, PLAZAS, WATER, LIGHTHOUSE, HEADLAND, RAIL, LEVEL, shoreline, TRACK, SCHOOL_COURT, PASS, DAISY, LOOKOUT, PADDY, TUNNEL, CANAL } from './layout.js';
import { groundHeight as gh, rawHeight, riverLevel, slope, waterLevel, STEP } from './terrain.js';
import { TREES, SEASONS, DOOR, STONE_LANTERNS, WALLS, BRIDGES, FOUNTAIN, roadGap, paveLift, FIRE, FARMS, inRect } from './props.js';
import { uTime, rng, toon, paint, leafTexture, foliage, crown, ball, waterMaterial, seaMaterial, softDot, cloudShade } from './anime.js';
import { groundColor, grassy, surface } from './ground.js';
import { buildDistricts } from './districts.js';
import { buildVista } from './vista.js';
import { buildLake } from './lake.js';
import { boulder } from './shapes.js';
import { buildWild } from './scenes.js';
import { Crowd } from './crowd.js';
import { grassCard, grassMat, wind } from './grass.js';
import { moored, mooring, voyage, SHIFT } from './fleet.js';
import { buildSteps } from './steps.js';
import { buildCrossings } from './crossings.js';
import { buildFountain, buildKoi, buildPetals } from './waterworks.js';
import { Sward, bladeMat, clump, flower, flowerMat, uFoot } from './blades.js';
import { SMALL, LITE } from './quality.js';

const C = c => new THREE.Color(c);
const flatten = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const merge = l => mergeGeometries(l, false);

const NEAR = LITE ? 20 : 34; // trong tầm này mới vẽ bản nhiều chi tiết, mét
/** light = true (điện thoại): cỏ thưa hơn. say(chữ) báo tiến độ và nhường cho trình duyệt vẽ. */
export async function buildScenery(scene, { light = false, say }) {
  await say('Đang vẽ mặt đất');
  const root = new THREE.Group(); root.name = 'scenery'; scene.add(root);
  const waters = [], dummy = new THREE.Object3D(), r = rng(5), B = W.bounds, focus = { x: 0, z: 0 }, crowd = new Crowd(SMALL ? 0.0065 : 0.003);
  const mesh = (geo, material, { cast = false, recv = true, parent = root } = {}) => { const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; };
  const inst = (geo, material, list, place, { color, cast = false, recv = true, parent = root, from, to } = {}) => {
    if (!list.length) return null; const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((it, i) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); place(dummy, it, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color) m.setColorAt(i, C(color(it, i))); });
    m.castShadow = cast; m.receiveShadow = recv; m.computeBoundingSphere(); parent.add(m); if (from || to || list.length > 24) crowd.add(m, from, to); return m;
  };
  /** Khóm lá hai mức: gần thì dày tấm lá, xa thì ít tấm mà to hơn. */
  const lush = (n, size, shape, seed, material, list, place, opt) => { inst(crown(n, size, shape, seed), material, list, place, { ...opt, to: NEAR }); inst(crown(Math.ceil(n / 3.4), size * 1.7, shape, seed), material, list, place, { ...opt, from: NEAR }); };
  const spanX = B.x[1] - B.x[0], spanZ = B.z[1] - B.z[0];

  // ---- mặt đất
  {
    const small = document.createElement('canvas'); small.width = spanX; small.height = spanZ; const q = small.getContext('2d'), img = q.createImageData(spanX, spanZ), c = new THREE.Color();
    for (let j = 0; j < spanZ; j++) for (let i = 0; i < spanX; i++) { groundColor(B.x[0] + i + 0.5, B.z[0] + j + 0.5, c).convertLinearToSRGB(); img.data.set([c.r * 255, c.g * 255, c.b * 255, 255], (j * spanX + i) * 4); } q.putImageData(img, 0, 0);
    const soil = paint(SMALL ? 1280 : 2560, SMALL ? 764 : 1528, (g, w, h) => { g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, w, h); const k = rng(3); for (const [n, rad, al] of SMALL ? [[900, 15, 0.07], [9000, 2.5, 0.12]] : [[900, 30, 0.07], [9000, 5, 0.12]]) { g.globalAlpha = al; for (let i = 0; i < n; i++) { g.fillStyle = k() > 0.45 ? '#f4ffb0' : '#2f7a4a'; g.beginPath(); g.ellipse(k() * w, k() * h, rad * (0.4 + k()), rad * (0.25 + k() * 0.6), k() * 3, 0, 6.28); g.fill(); } } g.globalAlpha = 1; });
    const detail = paint(256, 256, g => { const k = rng(17); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const v = k() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},.13)`; const x = k() * 256, y = k() * 256, a = 3 + k() * 9; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + ox, y + oy, a, a * 0.5, k() < 0 ? 0 : 0.4, 0, 6.28); g.fill(); } } }, { repeat: true }); detail.colorSpace = THREE.NoColorSpace;
    const turf = paint(512, 512, g => { const k = rng(23); g.fillStyle = '#7c7c7c'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { const v = Math.floor(60 + 180 * k()), x = k() * 512, y = k() * 512, l = 12 + k() * 26, e = (k() - 0.5) * 16, w = 1.2 + k() * 1.6; g.fillStyle = `rgba(${v},${v},${v},.5)`; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { if (x + ox < -40 || x + ox > 552 || y + oy < -40 || y + oy > 552) continue; g.beginPath(); g.moveTo(x + ox - w, y + oy); g.quadraticCurveTo(x + ox + e * 0.3, y + oy - l * 0.6, x + ox + e, y + oy - l); g.quadraticCurveTo(x + ox + e * 0.3 + w, y + oy - l * 0.5, x + ox + w, y + oy); g.fill(); } } }, { repeat: true }); turf.colorSpace = THREE.NoColorSpace;
    const g = new THREE.PlaneGeometry(spanX, spanZ, spanX / STEP, spanZ / STEP).rotateX(-Math.PI / 2).translate((B.x[0] + B.x[1]) / 2, 0, (B.z[0] + B.z[1]) / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, gh(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    { const o = [...g.index.array], T = TUNNEL, keep = []; for (let i = 0; i < o.length; i += 3) { const t = [o[i], o[i + 1], o[i + 2]], cx = t.reduce((s, v) => s + p.getX(v), 0) / 3, cz = t.reduce((s, v) => s + p.getZ(v), 0) / 3; if (!(Math.abs(cz - T.z) < 4 && (cx > T.x[0] && cx < T.x[0] + 2 || cx > T.x[1] - 2 && cx < T.x[1]))) keep.push(...t); } g.setIndex(keep); } // khoét hai miệng hầm
    const m = toon('#ffffff', { map: soil }); m.customProgramCacheKey = () => 'world-soil'; m.onBeforeCompile = s => { cloudShade(s); s.uniforms.uDetail = { value: detail }; s.uniforms.uTurf = { value: turf }; s.vertexShader = 'varying vec2 vXZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvXZ = position.xz;'); s.fragmentShader = 'uniform sampler2D uDetail, uTurf; varying vec2 vXZ;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= .72 + .56 * mix(texture2D(uDetail, vXZ * .32).r, texture2D(uDetail, vXZ * .07).r, .4);\n{ float gr = smoothstep(1.12, 1.4, diffuseColor.g / max(diffuseColor.r, .01)), a = texture2D(uTurf, vXZ * .55).r, b = texture2D(uTurf, vXZ.yx * .17 + .3).r, w = sin(vXZ.x * .43 + 1.7 * sin(vXZ.y * .31)) * sin(vXZ.y * .37 + sin(vXZ.x * .21)); vec3 lush = diffuseColor.rgb * (.44 + .62 * a + .34 * b) * mix(vec3(.80, .92, .86), vec3(1.10, 1.03, .80), .5 + .5 * w); diffuseColor.rgb = mix(diffuseColor.rgb, lush, gr); }'); };
    mesh(g, m);
  }

  // ---- đường: nhựa có vạch trắng, lát đá, đất, ván gỗ
  const ribbon = (a, b, width, lift, ext, style) => {
    const p = [], uv = [], idx = [], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, L = len + 2 * ext, n = Math.ceil(L), m = Math.max(2, Math.ceil(width));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = -ext + L * i / n, o = width * (j / m - 0.5), x = a[0] + ux * t - uz * o, z = a[1] + uz * t + ux * o; p.push(x, gh(x, z) + lift + (Math.hypot(x - 63.5, z + 46) < 8 ? 0.06 : 0), z); if (style === 'asphalt') uv.push(j / m, t / 6); else if (style === 'board') uv.push(o / 2, t / 2); else uv.push(x / 2.4, z / 2.4); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const speck = (g, w, h, n, colors, rad, seed) => { const q = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = colors[Math.floor(q() * colors.length)]; g.beginPath(); g.ellipse(q() * w, q() * h, rad * (0.4 + q()), rad * (0.3 + q() * 0.5), q() * 3, 0, 6.28); g.fill(); } };
  const tar = '#b4b2ba', MAPS = {
    asphalt: paint(256, 256, (g, w, h) => { g.fillStyle = tar; g.fillRect(0, 0, w, h); speck(g, w, h, 1200, ['#aeacb5', '#bab8c0'], 3, 7); g.fillStyle = '#fbfaf6'; g.fillRect(12, 0, 7, h); g.fillRect(w - 19, 0, 7, h); }, { repeat: true }),
    stone: paint(256, 256, g => { const q = rng(31); g.fillStyle = '#b9b2ae'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { g.fillStyle = ['#e0d9cf', '#d6cfc8', '#e9e2d6', '#cfcaca'][Math.floor(q() * 4)]; g.beginPath(); g.roundRect(x * 48 + (y % 2) * 24 + 2, y * 32 + 2, 43, 27, 7); g.fill(); } }, { repeat: true }),
    trail: paint(256, 256, (g, w, h) => { g.fillStyle = '#dcc494'; g.fillRect(0, 0, w, h); speck(g, w, h, 600, ['#cdb07c', '#ead7ab', '#c2a674'], 5, 41); }, { repeat: true }),
    board: paint(256, 256, g => { const q = rng(9); for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(28,${34 + q() * 10}%,${66 + q() * 12}%)`; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(80,50,40,.55)'; g.fillRect(0, i * 32, 256, 3); } }, { repeat: true }),
  };
  const roadMat = map => toon('#ffffff', { map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const [kind, map] of Object.entries(MAPS)) mesh(merge(ROADS.filter(q => q.kind === kind && q.id !== 'sky-road').flatMap((q, k) => q.points.slice(1).map((b, i) => ribbon(q.points[i], b, q.width, (kind === 'asphalt' ? 0.05 : 0.035) + k * 0.0015, kind === 'asphalt' ? 0 : q.width / 2 * (q.points.length > 2), kind)))), roadMat(map));
  { // đường đèo: một dải liền uốn theo khúc cua
    const p = [], uv = [], idx = [], m = 5; let run = 0; PASS.forEach(([x, z], i) => { const a = PASS[Math.max(0, i - 1)], b = PASS[Math.min(PASS.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) run += Math.hypot(x - a[0], z - a[1]); for (let j = 0; j <= m; j++) { const o = 5 * (j / m - 0.5), px = x + nx * o, pz = z + nz * o; p.push(px, gh(px, pz) + 0.05, pz); uv.push(j / m, run / 6); if (i && j < m) { const k = i * (m + 1) + j, q = k - m - 1; idx.push(q, q + 1, k, q + 1, k + 1, k); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); mesh(g, roadMat(MAPS.asphalt)); }
  { // giao lộ: xoá vạch, thêm lối qua đường kẻ sọc
    const tars = ROADS.filter(q => q.kind === 'asphalt' && q.points.length === 2).map(q => ({ w: q.width, x: [Math.min(q.points[0][0], q.points[1][0]), Math.max(q.points[0][0], q.points[1][0])], z: [Math.min(q.points[0][1], q.points[1][1]), Math.max(q.points[0][1], q.points[1][1])], ew: q.points[0][1] === q.points[1][1] })), patch = [], stripes = [], flat = (x0, x1, z0, z1, lift) => ribbon([x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2], z1 - z0, lift, 0, 'plain');
    for (const a of tars.filter(t => t.ew)) for (const b of tars.filter(t => !t.ew)) { const x = b.x[0], z = a.z[0]; if (x < a.x[0] - 1 || x > a.x[1] + 1 || z < b.z[0] - 1 || z > b.z[1] + 1) continue; const e = 0.46; // chừa vạch mép phía không có nhánh
      const north = b.z[0] < z - 1, south = b.z[1] > z + 1; patch.push(flat(x - b.w / 2 + e * 0.5, x + b.w / 2 - e * 0.5, z - a.w / 2 + (north ? -0.05 : e), z + a.w / 2 + (south ? 0.05 : -e), 0.075)); }
    const zebra = (x, z, w, d, alongX) => { const n = Math.round((alongX ? w : d) / 0.9); for (let i = 0; i < n; i++) stripes.push(alongX ? flat(x - w / 2 + i * 0.9 + 0.2, x - w / 2 + i * 0.9 + 0.65, z - d / 2, z + d / 2, 0.085) : flat(x - w / 2, x + w / 2, z - d / 2 + i * 0.9 + 0.2, z - d / 2 + i * 0.9 + 0.65, 0.085)); };
    zebra(14, 0, 4, 5, false); zebra(-41, 0, 2.6, 5, false); zebra(-41, 20, 2.6, 5, false); zebra(14, 20, 4, 5, false); zebra(-60, 0, 2.6, 5, false); zebra(78, 0, 2.6, 5, false); zebra(14, 53.5, 4, 4, false); zebra(-46, 56.4, 4.2, 1.6, true); zebra(-81, 0, 2.4, 5, false);
    mesh(merge(patch), toon(tar, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); mesh(merge(stripes), toon('#fbfaf6', { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); }
  { const slab = paint(256, 256, (g, w, h) => { g.fillStyle = '#d9d4d6'; g.fillRect(0, 0, w, h); speck(g, w, h, 300, ['#cfc9cd', '#e3dfde'], 7, 5); g.strokeStyle = '#b3acb6'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, { repeat: true }), g = PLAZAS.map(a => ribbon([a.x[0], (a.z[0] + a.z[1]) / 2], [a.x[1], (a.z[0] + a.z[1]) / 2], a.z[1] - a.z[0], 0.02, 0, 'plain')); mesh(merge(g), roadMat(slab)); }

  { // vỉa hè lát gạch hai bên phố thương mại
    const brick = paint(128, 128, g => { const q = rng(13); g.fillStyle = '#d9c3b2'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = ['#e9d3c0', '#e2c6b2', '#f0dfce', '#dcbfae'][Math.floor(q() * 4)]; g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); } }, { repeat: true });
    mesh(merge([[16, 17.65], [22.35, 24]].flatMap(([a, b]) => [ribbon([-42.8, (a + b) / 2], [34.6, (a + b) / 2], b - a, 0.03, 0, 'plain')])), roadMat(brick)); }
  { // sân trường: đường chạy đất nung có vạch, sân cỏ trong lòng, quảng trường tròn
    const T = TRACK, oval = (rx, rz, n = 20) => { const p = []; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; p.push([T.x + s * Math.cos(a) * rx, T.z + s * (rz - rx + Math.sin(a) * rx)]); } return p; };
    const plate = (pts, holes, y) => { const S = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); if (holes) S.holes.push(new THREE.Path(holes.map(([x, z]) => new THREE.Vector2(x, -z)))); return new THREE.ShapeGeometry(S).rotateX(-Math.PI / 2).translate(0, y, 0); }, layer = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
    const inner = [T.rx - T.lane, T.rz - T.lane], clay = paint(128, 128, (g, w, h) => { g.fillStyle = '#e0917a'; g.fillRect(0, 0, w, h); speck(g, w, h, 260, ['#d9866f', '#e89d86'], 4, 3); }, { repeat: true }); clay.repeat.set(0.3, 0.3);
    mesh(plate(oval(T.rx, T.rz), oval(...inner), 0.03), toon('#ffffff', { map: clay, ...layer(2) }));
    const turf = paint(64, 64, g => { g.fillStyle = '#a5d879'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#93cc6a'; g.fillRect(0, 0, 64, 32); }, { repeat: true }); turf.repeat.set(0.25, 0.25); mesh(plate(oval(...inner), null, 0.025), toon('#ffffff', { map: turf, ...layer(2) }));
    const line = []; const stroke = (pts, w = 0.1) => { for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) > 0.01) line.push(ribbon(pts[i - 1], pts[i], w, 0.045, w / 2, 'plain')); };
    for (let i = 0; i <= 3; i++) { const o = oval(T.rx - 0.08 - i * (T.lane - 0.16) / 3, T.rz - 0.08 - i * (T.lane - 0.16) / 3); stroke([...o, o[0]]); }
    const [a, b] = [6.4, 14]; stroke([[T.x - a, T.z - b], [T.x + a, T.z - b], [T.x + a, T.z + b], [T.x - a, T.z + b], [T.x - a, T.z - b]]); stroke([[T.x - a, T.z], [T.x + a, T.z]]); stroke(Array.from({ length: 25 }, (_, i) => [T.x + Math.cos(i * Math.PI / 12) * 2.6, T.z + Math.sin(i * Math.PI / 12) * 2.6]));
    for (const s of [-1, 1]) stroke([[T.x - 3, T.z + s * b], [T.x - 3, T.z + s * (b - 3)], [T.x + 3, T.z + s * (b - 3)], [T.x + 3, T.z + s * b]]); mesh(merge(line), toon('#fffdf6', layer(4)));
    const K = SCHOOL_COURT, disc = (r0, r1, y, m) => mesh(new THREE.RingGeometry(r0, r1, 48).rotateX(-Math.PI / 2).translate(K.x, y, K.z), m), round = MAPS.stone; { const g = new THREE.RingGeometry(0, K.r, 48).rotateX(-Math.PI / 2).translate(K.x, 0.055, K.z), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.4, p.getZ(i) / 2.4); mesh(g, toon('#fff4e6', { map: round, ...layer(4) })); } disc(K.r - 0.5, K.r - 0.1, 0.06, toon('#d79f86', layer(5))); disc(3.1, 3.4, 0.06, toon('#d79f86', layer(5))); }

  { const L = LOOKOUT, g = new THREE.CircleGeometry(L.r - 0.15, 48).rotateX(-Math.PI / 2).translate(L.x, L.y + 0.05, L.z), q = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / 2.4, q.getZ(i) / 2.4); mesh(g, toon('#fff4e6', { map: MAPS.stone, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); }

  // ---- nước: hồ, sông và đập nhỏ, biển
  const p = WATER.pond, pond = waterMaterial({ deep: '#2a7f96', shallow: '#7fd3c4', opacity: 0.92, oval: [p.x, p.z, p.rx * 1.02, p.rz * 1.02] }), stream = waterMaterial({ deep: '#2a7fae', shallow: '#7fd6d8', opacity: 0.92, river: { x: 46, a: 1.5, k: 0.06, half: 5.3 } }); waters.push(pond, stream);
  mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(p.rx * 1.04, 1, p.rz * 1.04).translate(p.x, p.level, p.z), pond, { recv: false });
  { const R = WATER.river, pos = [], idx = [], N = 88; for (let i = 0; i <= N; i++) { const z = -80 + i * 1.75, c = R.center(z); for (const s of [-1, 1]) pos.push(c + s * 6.2, riverLevel(z), z); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mesh(g, stream, { recv: false });
    const f = [], q = rng(71); for (let i = 0; i < 90; i++) { const z = 34.6 + q() * 7.6, x = R.center(z) + (q() - 0.5) * 7; f.push({ x, z, s: 0.25 + q() * 0.5 }); } inst(new THREE.IcosahedronGeometry(1, 1), toon('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.15 }), f, (o, k) => { o.position.set(k.x, riverLevel(k.z) + 0.03, k.z); o.scale.set(k.s, k.s * 0.22, k.s * 1.3); }); }
  const X0 = -330, Z0 = 40, SW = 660, SD = 220, sea = (() => {
    const w = 330, h = 110, d = new Uint16Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = THREE.DataUtils.toHalfFloat(rawHeight(X0 + (i + 0.5) * SW / w, Z0 + (j + 0.5) * SD / h));
    const t = new THREE.DataTexture(d, w, h, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    const m = seaMaterial(t, [X0, Z0, SW, SD], LEVEL.sea); m.uniforms.uH.value = t; waters.push(m);
    const xs = [-1800, -900, -500, -330], zs = [], fine = SMALL ? 1.35 : 1; for (let x = -270; x <= 270; x += SMALL ? 5 : 3.5) xs.push(x); xs.push(330, 500, 900, 1800); for (let z = 41; z <= 210; z += z > 66 && z < 104 ? fine : 3.5) zs.push(z); zs.push(230, 300, 420, 700, 1200, 2000);
    const pos = [], idx = []; for (const z of zs) for (const x of xs) pos.push(x, LEVEL.sea, z); for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + xs.length; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const s = mesh(g, m, { recv: false }); s.renderOrder = 1; return m; })();

  buildSteps(root);
  const crossings = buildCrossings(root); { const m = waterMaterial({ deep: '#5fb0a8', shallow: '#9fe0cf', opacity: 0.8 }); waters.push(m); for (const [a, b] of CANAL.x) mesh(new THREE.PlaneGeometry(b - a, CANAL.half * 2).rotateX(-Math.PI / 2).translate((a + b) / 2, CANAL.level, CANAL.z), m, { recv: false }); }
  const lake = buildLake(root, inst, { light: LITE, small: SMALL }); waters.push(...lake.waters);

  // ---- lửa trại trên bãi biển: chỉ cháy khi trời tối
  const fire = new THREE.Group(); { const y = gh(FIRE[0], FIRE[1]); fire.position.set(FIRE[0], y + 0.08, FIRE[1]); fire.visible = false; root.add(fire); const tear = (w, h) => new THREE.LatheGeometry([[0, 0], [0.7, 0.1], [1, 0.28], [0.72, 0.55], [0.3, 0.82], [0, 1]].map(q => new THREE.Vector2(q[0] * w, q[1] * h)), 12);
    [['#ff6a2a', 0.27, 0.95, 0, 0], ['#ff8a2f', 0.19, 0.7, 0.13, 0.06], ['#ff8a2f', 0.18, 0.62, -0.12, -0.08], ['#ffc53d', 0.17, 0.62, 0.01, 0.02], ['#fff2a8', 0.09, 0.36, 0, 0.03]].forEach(([c, w, h, x, z], i) => { const m = new THREE.Mesh(tear(w, h), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, 0, z); m.userData.flame = 1; m.renderOrder = 3 + i; fire.add(m); });
    const dot = softDot(), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#ff9a4a', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(5); glow.position.y = 0.6; glow.userData.o = 0.4; const pool = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dot, color: '#ff8a3c', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); pool.position.y = 0.03; pool.userData.o = 0.5; fire.add(glow, pool); }

  // ---- công trình
  await say('Đang dựng nhà cửa');
  const town = buildDistricts(root); root.traverse(o => o.geometry?.userData.thin && crowd.trim(o, SMALL ? 10 : 32));

  await say('Đang trồng cây');
  // ---- cây: tán nhiều tấm lá, nhuộm màu theo loài
  const leaf = foliage(leafTexture('leaf')), blossom = foliage(leafTexture('blossom')), needle = foliage(leafTexture('needle'));
  blossom.emissive.set('#a8688a'); blossom.emissiveIntensity = 0.42;
  const cone = (h, rad, y0) => q => { const t = q() ** 1.3, a = q() * 6.28, d = (1 - t * 0.92) * rad * (0.55 + 0.45 * Math.sqrt(q())); return [[Math.cos(a) * d, y0 + t * h, Math.sin(a) * d], [0, y0 + t * h - 0.5, 0]]; };
  const clumps = list => q => list[Math.floor(q() * list.length)](q);
  const round = clumps([ball(0.25, 4.5, 0, 1.55, 1.05), ball(-1.45, 3.7, 0.4, 1.25, 0.85), ball(1.65, 3.45, -0.3, 1.2, 0.8), ball(-0.35, 3.6, -1.4, 1.1, 0.8), ball(0.6, 3.25, 1.4, 1.15, 0.75), ball(-0.5, 5.5, -0.2, 1.05, 0.75), ball(-2.3, 2.95, -0.2, 0.7, 0.45), ball(2.45, 2.7, 0.35, 0.65, 0.4)]);
  // anh đào: từng tầng hoa mỏng nằm dọc cành, hở trời giữa các tầng nên thấy cành sẫm
  const airy = clumps([ball(-1.9, 4.25, 0.1, 1.25, 0.6), ball(-0.9, 3.65, 0.7, 0.95, 0.42), ball(2.5, 3.4, -0.3, 1.3, 0.5), ball(1.35, 3.75, -0.7, 0.95, 0.4), ball(0.5, 4.75, -1.25, 1.25, 0.55), ball(-0.1, 3.5, 2.05, 1.2, 0.45), ball(0.15, 4.75, 0.45, 1.2, 0.5), ball(-2.65, 3.25, -0.45, 0.85, 0.35), ball(3.15, 2.75, 0.15, 0.65, 0.3), ball(-1, 3.1, -1.5, 0.9, 0.38), ball(1.3, 2.95, 1.25, 0.75, 0.32)]);
  const weep = q => { if (q() < 0.4) return ball(0, 3.5, 0, 1.5, 0.9)(q); const a = q() * 6.28, d = 0.9 + q() * 0.95; return [[Math.cos(a) * d, 2.4 + q() * 1.3, Math.sin(a) * d], [0, 2.9, 0], 2.2]; };
  const pair = (n, s, shape, seed) => [crown(n, s, shape, seed), crown(Math.round(n * (SMALL ? 0.18 : 0.3)), s * (SMALL ? 2.15 : 1.75), shape, seed)];
  const frond = (() => { const parts = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + (i % 2) * 0.2, up = i % 3 === 0 ? 0.9 : 0.35, q = new THREE.PlaneGeometry(0.75, 2.6, 2, 6), v = q.attributes.position, n = q.attributes.normal; for (let k = 0; k < v.count; k++) { const t = (v.getY(k) + 1.3) / 2.6, x = v.getX(k) * (1 - t * 0.7) * (0.4 + Math.min(1, t * 4) * 0.6), out = t * 2.3, y = 4.9 + up * t * 1.3 - t * t * 1.9 - Math.abs(x) * 0.35; v.setXYZ(k, Math.cos(a) * out - Math.sin(a) * x, y, Math.sin(a) * out + Math.cos(a) * x); n.setXYZ(k, Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4); } q.setAttribute('color', new THREE.Float32BufferAttribute(Array(v.count * 3).fill(0.95), 3)); parts.push(q); } return merge(parts); })();
  const palmLeaf = foliage(paint(64, 256, (g, w, h) => { g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.moveTo(32, 0); g.lineTo(32, h); g.stroke(); g.lineWidth = 7; for (let y = 0; y < h + 40; y += 11) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32, y); g.lineTo(32 + s * 32, y - 26); g.stroke(); } }), false);
  const KINDS = {
    cedar: { mat: needle, geo: pair(LITE ? 220 : 300, 0.66, cone(6.4, 1.75, 1.2), 1), colors: ['#3b9a62', '#4aa867', '#31875c'] },
    broad: { mat: leaf, geo: pair(230, 0.8, round, 3), colors: ['#7ccb4e', '#a4dc58', '#5dba55', '#8fd35a'] },
    sakura: { mat: blossom, geo: pair(LITE ? 210 : SMALL ? 250 : 300, SMALL ? 0.66 : 0.6, airy, 4), colors: ['#ffd3e2', '#ffbfd6', '#ffe6ee', '#ffb0cc', '#ffdbe7', '#f9a4c6'], trunk: 'cherry' },
    maple: { mat: leaf, geo: pair(200, 0.74, round, 5), colors: ['#f2603a', '#ff9338', '#e2463e'] },
    willow: { mat: leaf, geo: pair(220, 0.44, weep, 7), colors: ['#b4dd66', '#a1d160'] },
    shorepine: { mat: needle, geo: pair(170, 0.8, clumps([ball(0.5, 3.4, 0, 1.7, 0.45), ball(-0.7, 4.1, 0.3, 1.3, 0.4), ball(0.4, 4.9, -0.1, 1.05, 0.38)]), 2), colors: ['#4d9c5c', '#5cab5c'] },
    palm: { mat: palmLeaf, geo: [frond, frond], colors: ['#7cc65c', '#69b758'], trunk: 'palm' },
  };
  const limb = (ax, ay, az, bx, by, bz, r0, r1) => { const a = new THREE.Vector3(ax, ay, az), d = new THREE.Vector3(bx, by, bz).sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 6); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return flatten(g).translate(ax, ay, az); };
  /** Cành thon dần theo đường cong, mặt nhẵn. pts: [x, y, z, bán kính]. */
  const branch = (pts, sides = 8, n = 8) => { const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], q[1], q[2]))), g = new THREE.TubeGeometry(c, n, 1, sides), v = g.attributes.position, m = g.attributes.normal, at = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const t = i / n * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), rad = pts[k][3] + (pts[k + 1][3] - pts[k][3]) * (t - k); c.getPointAt(i / n, at); for (let j = 0; j <= sides; j++) { const q = i * (sides + 1) + j, bump = 1 + 0.1 * Math.sin(j / sides * 6.283 * 3 + i); v.setXYZ(q, at.x + m.getX(q) * rad * bump, at.y + m.getY(q) * rad * bump, at.z + m.getZ(q) * rad * bump); } } g.deleteAttribute('uv'); return g.toNonIndexed(); };
  const roots = (k, r0) => Array.from({ length: k }, (_, i) => { const a = i / k * 6.283 + 0.4; return branch([[Math.cos(a) * r0 * 0.3, 0.5, Math.sin(a) * r0 * 0.3, r0 * 0.5], [Math.cos(a) * r0 * 1.2, 0.12, Math.sin(a) * r0 * 1.2, r0 * 0.34], [Math.cos(a) * r0 * 2.3, -0.12, Math.sin(a) * r0 * 2.3, r0 * 0.08]], 6, 4); });
  const TRUNKS = { cherry: merge([branch([[0, -0.3, 0, 0.31], [0.08, 0.6, 0.03, 0.235], [-0.12, 1.5, 0.05, 0.195], [-0.5, 2.4, 0.1, 0.14], [-1.3, 3.5, 0.2, 0.085], [-2.1, 4.35, 0.1, 0.02]], 9, 11), branch([[-0.08, 1.3, 0.05, 0.15], [0.5, 2.1, -0.1, 0.115], [1.3, 2.9, -0.3, 0.08], [2.3, 3.3, -0.3, 0.045], [3.2, 3.1, -0.1, 0.012]]), branch([[-0.3, 2, 0.1, 0.1], [-0.1, 2.9, -0.7, 0.07], [0.3, 3.9, -1.2, 0.04], [0.5, 4.9, -1.3, 0.012]]), branch([[0.2, 1.75, 0, 0.09], [0.4, 2.6, 0.8, 0.065], [0.2, 3.2, 1.7, 0.035], [-0.2, 3.5, 2.5, 0.012]]), ...[[[0.95, 2.6, -0.2, 0.06], [1.3, 3.4, -0.6, 0.035], [1.5, 4, -0.9, 0.01]], [[-0.9, 3, 0.15, 0.06], [-1.8, 3.1, -0.2, 0.035], [-3, 3.2, -0.6, 0.01]], [[-0.4, 2.3, 0.1, 0.06], [0, 3.6, 0.3, 0.04], [0.2, 4.8, 0.5, 0.012]], [[-0.15, 2.7, -0.55, 0.05], [-0.7, 3, -1.1, 0.03], [-1.5, 3.1, -1.8, 0.01]], [[0.4, 2.5, 0.7, 0.045], [1, 2.8, 1.1, 0.025], [1.8, 2.9, 1.5, 0.01]]].map(q => branch(q, 5, 5)), ...roots(5, 0.27)]), round: merge([branch([[0, -0.3, 0, 0.3], [0.05, 0.5, 0.02, 0.215], [-0.07, 1.3, 0.05, 0.18], [0.06, 2.1, 0, 0.155], [0, 3, 0.05, 0.11], [0.12, 4.2, 0, 0.04]], 9, 11), branch([[0, 1.75, 0.02, 0.12], [0.45, 2.35, 0.12, 0.085], [1.0, 2.9, 0.25, 0.06], [1.5, 3.3, 0.3, 0.02]]), branch([[0, 1.6, 0.02, 0.115], [-0.4, 2.2, -0.12, 0.085], [-0.85, 2.95, -0.3, 0.06], [-1.35, 3.5, -0.4, 0.02]]), branch([[0.02, 2.05, 0.02, 0.1], [-0.05, 2.55, 0.5, 0.07], [-0.3, 3.1, 1.05, 0.03]]), ...roots(5, 0.26)]), cedar: merge([branch([[0, -0.3, 0, 0.27], [0, 0.6, 0, 0.2], [0.03, 3, 0, 0.14], [0, 7, 0, 0.03]], 8, 6), ...roots(4, 0.22)]), pine: merge([branch([[-0.5, -0.3, 0.1, 0.28], [-0.3, 0.7, 0.05, 0.2], [0.25, 1.8, 0, 0.16], [0.05, 3, 0.1, 0.12], [0.35, 4.6, 0, 0.05]], 9, 10), branch([[0.15, 2.1, 0, 0.1], [0.7, 2.8, 0.05, 0.07], [1.3, 3.3, 0, 0.03]]), branch([[0.05, 2.8, 0.05, 0.09], [-0.5, 3.5, 0.2, 0.06], [-1, 4, 0.3, 0.02]])]) };
  const palmTrunk = merge([limb(0, -0.3, 0, 0.1, 2, 0, 0.2, 0.15), limb(0.1, 2, 0, 0, 5, 0, 0.15, 0.12)]);
  const place = (o, t) => { o.position.set(t.x, gh(t.x, t.z), t.z); o.rotation.y = t.x * 3.7; const a = Math.sin(t.x * 12.9 + t.z * 7.7), b = Math.sin(t.x * 5.1 - t.z * 9.3); o.scale.set(t.s * (1 + 0.16 * a), t.s * (1 + 0.17 * b), t.s * (1 - 0.13 * a)); }; // mỗi cây một dáng
  // thân cây và tán xa chia theo khu để khuất tầm nhìn thì khỏi vẽ; tán dày chỉ vẽ cho cây ở gần
  const slim = l => merge(l.map(q => branch(q, 4, 3))), FAR = { cherry: slim([[[0, -0.3, 0, 0.33], [0, 1.5, 0.05, 0.2], [-1, 3.2, 0.2, 0.1], [-2, 4.3, 0.1, 0.02]], [[-0.08, 1.4, 0.05, 0.15], [1.3, 2.9, -0.3, 0.09], [3, 3.2, -0.1, 0.02]], [[-0.3, 2, 0.1, 0.12], [0.2, 3.6, -1, 0.06], [0.4, 4.6, 0, 0.02]]]), round: slim([[[0, -0.3, 0, 0.36], [0, 1.4, 0.04, 0.19], [0, 3, 0.05, 0.11], [0.12, 4.2, 0, 0.03]], [[0, 1.6, 0, 0.12], [0.9, 2.8, 0.2, 0.07], [1.5, 3.4, 0.3, 0.02]], [[0, 1.7, 0, 0.12], [-0.8, 2.8, -0.3, 0.07], [-1.4, 3.6, -0.4, 0.02]]]), cedar: slim([[[0, -0.3, 0, 0.32], [0, 2, 0, 0.17], [0, 7, 0, 0.02]]]), pine: slim([[[-0.5, -0.3, 0.1, 0.3], [0.25, 1.8, 0, 0.17], [0.35, 4.6, 0, 0.04]], [[0.15, 2.1, 0, 0.1], [1.3, 3.3, 0, 0.03]]]) };
  const WOODS = [['cherry', /sakura/, '#5e4147'], ['round', /broad|maple|willow/, '#80604e'], ['cedar', /cedar/, '#8a5f48'], ['pine', /shorepine/, '#8c6450']];
  for (const [k, test, c] of WOODS) inst(TRUNKS[k], toon(c), TREES.filter(t => test.test(t.kind)), place, { cast: true, to: LITE ? 14 : SMALL ? 20 : 30 });
  for (const id of new Set(TREES.map(t => t.zone))) { const set = TREES.filter(t => t.zone === id); for (const [k, test, c] of WOODS) inst(FAR[k], toon(c), set.filter(t => test.test(t.kind)), place, { cast: true, from: LITE ? 14 : SMALL ? 20 : 30 }); inst(palmTrunk, toon('#a98564'), set.filter(t => t.kind === 'palm'), place, { cast: true }); }
  for (const [kind, K] of Object.entries(KINDS)) { const all = TREES.filter(t => t.kind === kind).map((t, n) => ({ ...t, n })), color = t => K.colors[t.n % K.colors.length], opt = { recv: false, color }; inst(K.geo[0], K.mat, all, place, { ...opt, cast: true, to: NEAR + 4 }); for (const id of new Set(all.map(t => t.zone))) inst(K.geo[1], K.mat, all.filter(t => t.zone === id), place, { ...opt, from: NEAR + 4 }); }
  { // bụi cây: bờ giậu sau tường, cẩm tú cầu trên triền dốc, bụi ven đường
    const green = [], hydra = [];
    for (const w of WALLS) if (w.kind === 'block' || w.kind === 'school') { const n = Math.floor(Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) / 0.85), side = w.a[0] === w.b[0] ? [w.a[0] < -80 || (w.a[0] > -47 && w.a[0] < -40) ? 0.6 : -0.6, 0] : [0, -0.6]; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = w.a[0] + (w.b[0] - w.a[0]) * t + side[0], z = w.a[1] + (w.b[1] - w.a[1]) * t + side[1]; if (roadGap(x, z) > 0.45) green.push({ x, z, s: 0.62 + r() * 0.16 }); } }
    // cẩm tú cầu trồng bậc thang theo sườn dốc giữa phố và biển, mỗi hàng một màu
    const TINTS = ['#ffffff', '#f3b4d6', '#b99cf0', '#8fb2ff']; for (let row = 0; row < 4; row++) for (let x = -42; x < 34.5; x += 1.15) { const z = 37 + row * 1.7 + Math.sin(x * 0.22) * 0.4; if (roadGap(x, z) > 1.1) hydra.push({ x: x + r() * 0.3, z: z + r() * 0.25, s: 0.6 + r() * 0.22, c: TINTS[row] }); }
    for (let i = 0, top = hydra.length + 60; i < 900 && hydra.length < top; i++) { const x = -100 + r() * 200, z = 35 + r() * 8; if ((x < -48 || x > 38) && grassy(x, z, 0.7) && gh(x, z) > waterLevel(x, z) + 0.6) hydra.push({ x, z, s: 0.55 + r() * 0.45 }); }
    for (let i = 0; i < 1800 && green.length < 520; i++) { const x = B.x[0] + 2 + r() * (spanX - 4), z = B.z[0] + 2 + r() * (spanZ - 20); if (grassy(x, z, 0.6) && roadGap(x, z) < 6) green.push({ x, z, s: 0.45 + r() * 0.5 }); }
    // đỗ quyên hồng tím làm điểm nhấn gần mắt: trước cổng nhà, quanh đài ngắm, chân đèo, đồi hoa
    for (const [x0, z0, x1, z1, n] of [[-98, -3.9, -84, -3.7, 12], [147.5, 32.8, 149.6, 35.5, 5], [106.6, 50.4, 109.4, 49.4, 5], [112.4, 27, 114, 33, 6], [39, 5, 39.2, 9, 0], [-55, 36.5, -50.2, 41, 7]]) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (roadGap(x, z) > 0.4) hydra.push({ x, z, s: 0.62 + r() * 0.3, c: i % 3 ? '#e85aa4' : '#f58cc0' }); }
    const at = (o, k) => { o.position.set(k.x, gh(k.x, k.z), k.z); o.rotation.y = k.x * 5; o.scale.setScalar(k.s); };
    lush(32, 0.7, ball(0, 0.5, 0, 0.8, 0.6), 8, leaf, green, at, { color: (k, i) => ['#79c065', '#97d272', '#69b36a'][i % 3] });
    const pot = (o, k) => { at(o, k); o.position.y = (k.y ?? o.position.y) + 0.34; }; lush(40, 0.34, ball(0, 0.32, 0, 0.36, 0.34), 21, leaf, town.pots.map(q => ({ s: 1, ...q })), pot, { color: (k, i) => ['#6fbf58', '#83c95c'][i % 2] }); inst(crown(9, 0.26, ball(0, 0.5, 0, 0.32, 0.2), 22), blossom, town.pots.map(q => ({ s: 1, ...q })), pot, { color: (k, i) => ['#ff9cc0', '#ffe08a', '#ffffff', '#ff8a7a'][i % 4] });
    lush(30, 0.42, ball(0, 0, 0, 0.42, 0.34), 31, leaf, town.vines, (o, k) => { o.position.set(k.x, gh(k.x, k.z) + k.y, k.z); o.rotation.y = k.y * 9; }, { color: () => '#7fc46a' }); lush(14, 0.32, ball(0, 0, 0, 0.48, 0.4), 32, blossom, town.vines, (o, k) => { o.position.set(k.x, gh(k.x, k.z) + k.y, k.z); o.rotation.y = k.y * 5; }, { color: (k, i) => ['#ff8fb4', '#ffffff', '#ffb3cd'][i % 3] });
    lush(52, 0.5, ball(0, 0.5, 0, 0.85, 0.6), 9, blossom, hydra, at, { color: (k, i) => k.c ?? ['#8fb2ff', '#b79cf0', '#f0a6d0', '#a9c8ff'][(Math.floor(k.x / 9) + 20 + (i % 5 === 0)) % 4] }); }

  await say('Đang trồng hoa và cỏ');
  // ---- cỏ: chỉ mọc quanh người đi, các ô được dời theo bước chân
  const hue = new THREE.Color(), tipHue = C('#eaf59a'), P0 = PADDY, D0 = DAISY.field, meadow = (x, z) => x > D0.x[0] && x < D0.x[1] && z > D0.z[0] && z < D0.z[1];
  /** Cỏ cao thấp theo chỗ: sát lối đi cỏ ngắn, xa lối cỏ dày và cao, từng mảng đậm nhạt khác nhau. */
  const lawn = (x, z, q, put, big) => { if (x < -107.5 || x > B.x[1] - 0.5 || z < -73.5 || z > 97 || Math.abs(z - CANAL.z) < 0.98 && x > CANAL.x[0][0] - 0.3 && x < CANAL.x[1][1] + 0.3 || !grassy(x, z, 0.06)) return; const w = 0.5 + 0.5 * Math.sin(x * 0.43 + 1.7 * Math.sin(z * 0.31)) * Math.sin(z * 0.37 + Math.sin(x * 0.21)), wild = Math.min(1, roadGap(x, z) / 2.6), y = gh(x, z); if (q() > 0.78 + 0.4 * w) return; groundColor(x, z, hue); hue.lerp(tipHue, 0.06 + 0.16 * q()); put(x, y - 0.012, z, q() * 6.28, big * (0.72 + 0.3 * q()), hue, 0.62 + 0.75 * wild * (0.35 + 0.65 * w) + (meadow(x, z) ? 0.35 : 0)); };
  const K1 = LITE ? 1.6 : light ? 2.7 : 6, K2 = LITE ? 0.55 : light ? 0.95 : 1.9, scatter = (per, cell, big) => (i, j, q, put) => { for (let n = 0; n < per; n++) lawn((i + q()) * cell, (j + q()) * cell, q, put, big); };
  const swards = [ // lớp gần: lá mảnh và dày; lớp xa: lá to và thưa, nối tiếp nhau
    new Sward(root, { geo: clump({ n: LITE ? 11 : 18, h: 0.27, w: 0.024, spread: 0.36, seg: SMALL ? 2 : 3, lean: 0.62 }), mat: bladeMat({ root: 0.55, tipK: 0.5, fade: [8, 12] }), cell: 5, n: 5, per: Math.round(25 * K1), seed: scatter(Math.round(25 * K1), 5, 1) }),
    new Sward(root, { geo: clump({ n: 13, h: 0.3, w: 0.06, spread: 0.6, seg: 1, lean: 0.6, seed: 3 }), mat: bladeMat({ root: 0.6, tipK: 0.45, fade: [22, 32], from: [7, 11] }), cell: 13, n: 5, per: Math.round(169 * K2), seed: scatter(Math.round(169 * K2), 13, 1.05) }),
  ];
  { // lúa: khóm cấy thẳng hàng, lá mảnh rủ ngọn, lác đác bông vàng; phía dưới là mặt nước ruộng và thảm lá
    const inField = (x, z) => { if (!inRect(x, z, P0)) return false; const u = (x - P0.x[0]) % P0.cell[0], v = (z - P0.z[0]) % P0.cell[1]; return u > 0.75 && v > 0.75 && roadGap(x, z) > 0.6 && !FARMS.some(f => Math.hypot(f[0] - x, f[1] - z) < 6.6); }, tone = [C('#a9d63a'), C('#bfe04a'), C('#95c936')];
    const plant = (dx, dz, big) => (i, j, q, put, cell) => { const X = i * cell, Z = j * cell; for (let x = Math.ceil(X / dx) * dx; x < X + cell; x += dx) for (let z = Math.ceil(Z / dz) * dz; z < Z + cell; z += dz) { if (!inField(x, z)) continue; const w = 0.5 + 0.5 * Math.sin(x * 0.19 + 2 * Math.sin(z * 0.11)); hue.copy(tone[0]).lerp(tone[1], w).lerp(tone[2], q() * 0.45); put(x + (q() - 0.5) * 0.07, gh(x, z) - 0.02, z + (q() - 0.5) * 0.06, q() * 6.28, big * (0.86 + q() * 0.26), hue); } };
    const [ax, az, bx, bz] = LITE ? [0.62, 0.42, 1.1, 0.9] : light ? [0.46, 0.33, 0.92, 0.62] : [0.36, 0.24, 0.72, 0.48], near = (x, z) => x > P0.x[0] - 34 && x < P0.x[1] + 34 && z < P0.z[1] + 34, sowRice = (dx, dz, big, cell) => { const f = plant(dx, dz, big); return (i, j, q, put) => f(i, j, q, put, cell); }, fill = (dx, dz, cell) => (Math.ceil(cell / dx) + 1) * (Math.ceil(cell / dz) + 1);
    swards.push(new Sward(root, { geo: clump({ n: LITE ? 9 : 12, h: 0.66, w: 0.021, spread: 0.13, seg: SMALL ? 2 : 3, lean: 0.42, droop: 0.22, vary: 0.2, seed: 5, ear: 0.16 }), mat: bladeMat({ root: 0.5, tip: '#fbffa0', tipK: 0.42, sway: 0.2, fade: [9, 12.4] }), cell: 5, n: 5, per: fill(ax, az, 5), seed: sowRice(ax, az, 1, 5), active: near }),
      new Sward(root, { geo: clump({ n: 9, h: 0.64, w: 0.07, spread: 0.3, seg: 1, lean: 0.35, droop: 0.1, vary: 0.16, seed: 9, ear: 0.1 }), mat: bladeMat({ root: 0.52, tip: '#fbffa0', tipK: 0.42, sway: 0.2, fade: [34, 46], from: [8, 11.4] }), cell: 13, n: 7, per: fill(bx, bz, 13), seed: sowRice(bx, bz, 1, 13), active: near }));
    // thảm lá: mặt gợn theo hàng cấy, để nhìn xa ruộng đặc và mượt
    const pos = [], col = [], idx = [], c = new THREE.Color(), [cw, cd] = P0.cell; for (let X = P0.x[0]; X < P0.x[1] - 1; X += cw) for (let Z = P0.z[0]; Z < P0.z[1] - 1; Z += cd) { const nx = 16, nz = 14, base = pos.length / 3, x0 = X + 0.85, x1 = Math.min(P0.x[1], X + cw) - 0.12, z0 = Z + 0.85, z1 = Math.min(P0.z[1], Z + cd) - 0.12; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, e = i === 0 || j === 0 || i === nx || j === nz; pos.push(x, gh(x, z) + (e ? 0.02 : 0.42), z); c.copy(tone[2]).lerp(tone[1], 0.5 + 0.5 * Math.sin(x * 0.19 + 2 * Math.sin(z * 0.11))).multiplyScalar(e ? 0.45 : 0.86); col.push(c.r, c.g, c.b); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const mx = x0 + (x1 - x0) * (i + 0.5) / nx, mz = z0 + (z1 - z0) * (j + 0.5) / nz; if (roadGap(mx, mz) < 0.9 || FARMS.some(f => Math.hypot(f[0] - mx, f[1] - mz) < 7.2)) continue; const a = base + j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const up = new Float32Array(pos.length); for (let i = 1; i < up.length; i += 3) up[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(up, 3));
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon('#ffffff').gradientMap }); m.customProgramCacheKey = () => 'rice-rug'; m.onBeforeCompile = s => { cloudShade(s); s.vertexShader = 'varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position; transformed.y -= .2 * (1. - smoothstep(7., 12., distance(position.xz, cameraPosition.xz)));'); s.fragmentShader = 'varying vec3 vR;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float far = distance(vR, cameraPosition), row = .5 + .5 * sin(vR.x * 6.2831 / ${(ax).toFixed(2)}), blur = smoothstep(34., 12., far), n = fract(sin(dot(floor(vR.xz * vec2(9., 5.)), vec2(12.9, 78.2))) * 43758.5); float g = sin(dot(vR.xz, vec2(.21, .13)) - uTime * 1.25); diffuseColor.rgb *= (1. - .34 * (1. - row) * blur) * (.93 + .14 * n * blur) * (1. + .07 * g); }`); }; mesh(g, m); }
  const sow = camera => { uFoot.value.set(focus.x, gh(focus.x, focus.z), focus.z); for (const s of swards) s.update(focus.x, focus.z, camera); };

  // ---- hoa: luống bốn mùa, hoa dại, hoa trên mũi đất
  const bloomTex = paint(64, 64, g => { g.translate(32, 32); g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { g.rotate(1.2566); g.beginPath(); g.ellipse(0, 15, 10, 14, 0, 0, 6.28); g.fill(); } g.fillStyle = '#ffcc33'; g.beginPath(); g.arc(0, 0, 7, 0, 6.28); g.fill(); });
  const head = (y, s) => new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2 + 0.6).translate(0, y, 0);
  const bloom = merge([head(0.34, 0.25), head(0.26, 0.2).rotateY(2).translate(0.13, 0, 0.09)]), petals = toon('#ffffff', { map: bloomTex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.1 });
  const real = flower({ petals: 6, heads: 2 }), realMat = flowerMat(), blossoms = (list, far) => { inst(real, realMat, list, plant, { color: k => k.c, to: LITE ? 9 : SMALL ? 13 : 20 }); inst(bloom, petals, list, plant, { color: k => k.c, from: LITE ? 9 : SMALL ? 13 : 20, to: far }); };
  const plant = (o, k) => { o.position.set(k.x, gh(k.x, k.z) + (k.y ?? 0), k.z); o.rotation.y = k.x * 9; o.scale.setScalar(k.s); };
  { const beds = [], base = []; for (const s of SEASONS) for (let z = s.z[0]; z < s.z[1]; z += 0.36) for (let x = s.x[0]; x < s.x[1]; x += 0.34) { const px = x + r() * 0.25, pz = z + r() * 0.25; if (roadGap(px, pz) < 0.35 || Math.hypot(px - FOUNTAIN.x, pz - FOUNTAIN.z) < 6.4) continue; const band = Math.floor((pz * 0.55 + 1.6 * Math.sin(px * 0.5) + 30)) % 3; beds.push({ x: px, z: pz, c: s.colors[r() < 0.9 ? band : (band + 1) % 3], s: 0.95 + r() * 0.7 }); if (r() < 0.12) base.push({ x: px, z: pz, s: 0.34 + r() * 0.12 }); }
    for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 1.45; beds.push({ x: SCHOOL_COURT.x + Math.cos(a) * d, z: SCHOOL_COURT.z + Math.sin(a) * d, y: 0.42, c: d > 1 ? '#ffffff' : d > 0.55 ? '#ffb3cd' : '#ff7fa8', s: 0.9 + r() * 0.5 }); }
    for (const [x, z] of [...Array(130)].map(() => [-88.5 + r() * 25, 11.6 + r() * 19.6])) { const e = Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz); if (e > 1.06 && e < 1.25 && roadGap(x, z) > 0.2) for (let k = 0; k < 5; k++) beds.push({ x: x + r() * 0.5, z: z + r() * 0.5, c: ['#8f7fe8', '#b39df5', '#ffffff'][k % 3], s: 1.1 + r() * 0.8 }); } // diên vĩ quanh hồ
    blossoms(beds, LITE ? 62 : 120); lush(26, 0.6, ball(0, 0.25, 0, 0.9, 0.35), 12, leaf, base, plant, { color: () => '#5fae55' }); }
  { const wild = []; for (let i = 0; i < 520; i++) { const headland = i % 4 === 0, cx = headland ? HEADLAND.x + (r() - 0.5) * 40 : B.x[0] + r() * spanX, cz = headland ? HEADLAND.z + (r() - 0.5) * 40 : B.z[0] + r() * (spanZ - 40), c = headland ? ['#ff9cc6', '#ffd0e2', '#ffe25a'][i % 3] : ['#ffffff', '#ffe25a', '#b9c8ff', '#ffb3cd'][Math.floor(r() * 4)]; for (let k = 0; k < 9; k++) { const x = cx + (r() - 0.5) * 2, z = cz + (r() - 0.5) * 2; if (x > -107 && x < B.x[1] - 1 && grassy(x, z, 0.15) && gh(x, z) > waterLevel(x, z)) wild.push({ x, z, c, s: 0.55 + r() * 0.5 }); } }
    { const D = DAISY.field; for (let i = 0; i < (LITE ? 1800 : 4600); i++) { const x = D.x[0] + r() * (D.x[1] - D.x[0]), z = D.z[0] + r() * (D.z[1] - D.z[0]); if (Math.sin(x * 0.7 + Math.sin(z * 0.5) * 2) + r() * 1.3 > 0.25 && grassy(x, z, 0.1)) wild.push({ x, z, c: i % 9 ? '#ffffff' : ['#ffe25a', '#ffc4dc'][i % 2], s: 0.36 + r() * 0.28 }); } }
    for (const [x0, z0, x1, z1, n] of [[-43.2, 36, -42.9, 48, 60], [-49.1, 34, -48.9, 46, 60], [138.9, -70, 139.4, -20, 170], [142.6, -70, 143.1, -20, 170]]) for (let i = 0; i < n; i++) wild.push({ x: x0 + r() * (x1 - x0), z: z0 + r() * (z1 - z0), c: ['#ffffff', '#ffe25a', '#8fb2ff', '#ffb3cd'][i % 4], s: 0.6 + r() * 0.5 });
    blossoms(wild, LITE ? 38 : 80); }

  // ---- đá: vách mũi đất, bãi đá dưới chân vách, đá ven hồ
  { const rough = seed => boulder(seed, LITE ? 1 : 2);
    const cliff = [], shore = [], edge = [];
    for (let i = 0; i < 6000 && cliff.length < 420; i++) { const east = i % 2, x = east ? 108 + r() * 70 : -108 + r() * 50, z = east ? 40 + r() * 44 : 46 + r() * 52, s = slope(x, z), y = gh(x, z); if (east && roadGap(x, z) < 1.6) continue; if (s > 0.85 && y > -7 && y < 4.3) cliff.push({ x, z, y: y - 0.5, s: 0.9 + r() * 1.3 }); }
    for (let i = 0; i < 2500 && shore.length < 90; i++) { const a = r() * 6.28, d = HEADLAND.r * (1 + r() * 0.4), x = HEADLAND.x + Math.cos(a) * d, z = HEADLAND.z + Math.sin(a) * d, y = gh(x, z); if (z > 74 && y < -4.4) shore.push({ x, z, y: Math.max(y, -5.6), s: 0.5 + r() * r() * 2.6 }); }
    for (let i = 0; i < 60; i++) { const x = 34 + (r() - 0.5) * 9, z = 68 + r() * 16; shore.push({ x, z, y: gh(x, z), s: 0.35 + r() * 0.9 }); }
    for (let i = 0; i < 78; i++) { const t = i / 77, x = 106 - t * t * 22, z = 74 + t * 32, e = i % 3 - 1; shore.push({ x: x + e * 1.7 + (r() - 0.5) * 0.6, z: z + (r() - 0.5) * 0.8, y: e ? -5 : -4.5, s: 0.85 + r() * 0.6 }); } // đê chắn sóng xếp đá
    for (let a = 0; a < 6.28; a += 0.14) { const x = p.x + Math.cos(a) * p.rx * (1.03 + r() * 0.05), z = p.z + Math.sin(a) * p.rz * (1.03 + r() * 0.05); if (roadGap(x, z) > 0.3 && Math.abs(x + 72) > 2) edge.push({ x, z, y: Math.max(gh(x, z), p.level), s: 0.25 + r() * 0.4 }); }
    const put = (o, k) => { o.position.set(k.x, k.y - k.s * 0.15, k.z); o.rotation.set(Math.sin(k.x * 3) * 0.22, k.z * 2, Math.sin(k.z * 5) * 0.22); o.scale.set(k.s * 1.15, k.s * (k.s > 1 ? 1.25 : 0.8), k.s); }, stone = toon('#ffffff', { vertexColors: true }), tone = (k, i) => ['#a09bac', '#8f8b9f', '#b1aab5', '#99939f'][i % 4];
    const pile = (seed, list) => { inst(rough(seed), stone, list, put, { color: tone, cast: true, to: NEAR + 8 }); inst(boulder(seed, SMALL ? 0 : 1), stone, list, put, { color: tone, from: NEAR + 8 }); }; pile(1, cliff); pile(3, shore); inst(rough(5), stone, edge, put, { color: (k, i) => ['#c9c5cc', '#b5b1bd'][i % 2] });
    const pads = []; for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = 0.45 + r() * 0.45, x = p.x + Math.cos(a) * p.rx * d, z = p.z + Math.sin(a) * p.rz * d; if (Math.abs(x + 72) > 2) pads.push({ x, z, s: 0.22 + r() * 0.26 }); }
    inst(flatten(new THREE.CircleGeometry(1, 12, 0.3, 5.8)).rotateX(-Math.PI / 2), toon('#5fb45e'), pads, (o, k) => { o.position.set(k.x, p.level + 0.012, k.z); o.rotation.y = k.x * 7; o.scale.setScalar(k.s); }); }

  waters.push(...buildWild(root, inst, toon('#ffffff', { vertexColors: true }), boulder));

  // ---- cỏ lau và đám cỏ cát ven bãi
  { const reed = []; for (let i = 0; i < 3000 && reed.length < 150; i++) { const x = -62 + r() * 98, z = 65.4 + r() * 4; if (Math.sin(x * 0.9) + r() > 0.7 && roadGap(x, z) > 0.3 && Math.hypot(x - DOOR.x, z - DOOR.z) > 3 && !(x > -38.5 && x < -22) && !(x > -18.5 && x < -7.5)) reed.push({ x, z, s: 0.7 + r() * 0.65 }); } inst(grassCard(1.15, 0.72), grassMat('reed'), reed, plant, { color: (k, i) => ['#d9d59a', '#c9d08c', '#e6d9a6'][i % 3] }); }
  { // ô, khăn trải và vỏ thuyền trên bãi cát
    const wedge = new THREE.ConeGeometry(1.25, 0.5, 12, 1, true).toNonIndexed(); wedge.deleteAttribute('uv'); const col = []; for (let i = 0; i < wedge.attributes.position.count; i++) { const c = Math.floor(i / 6) % 2 ? C('#fffaf0') : C('#ff7a6b'); col.push(c.r, c.g, c.b); } wedge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const spots = [[-34, 69.5], [-22, 70.5], [-9, 69], [2, 70.8], [24, 69]].map(([x, z]) => ({ x, z })); inst(wedge, toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), spots, (o, k) => { o.position.set(k.x, gh(k.x, k.z) + 2.15, k.z); o.rotation.z = 0.12; }, { cast: true });
    inst(flatten(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6)).translate(0, 1.2, 0), toon('#ffffff'), spots, (o, k) => { o.position.set(k.x, gh(k.x, k.z) - 0.05, k.z); }); inst(flatten(new THREE.BoxGeometry(1.1, 0.03, 2)), toon('#ffffff'), spots, (o, k) => { o.position.set(k.x + 0.9, gh(k.x + 0.9, k.z) + 0.04, k.z); }, { color: (k, i) => ['#7fc4ea', '#ffd56b', '#ffffff', '#ff9d8a', '#9fdcc0'][i] }); }

  // ---- chùm tử đằng rủ dưới giàn, cánh anh đào rơi trên đường và cỏ
  { const drop = paint(64, 128, g => { const q = rng(23); for (let i = 0; i < 90; i++) { const t = i / 90, w = 26 * (1 - t) ** 0.7 + 3, v = 215 + Math.floor(q() * 40); g.fillStyle = i % 9 ? `rgb(${v},${v},${v})` : '#ffffff'; g.beginPath(); g.ellipse(32 + (q() - 0.5) * 2 * w, 4 + t * 116, 5.5 - t * 2, 4.4 - t * 1.4, q() * 3, 0, 6.28); g.fill(); } }), card = merge([0, 1.571].map(a => new THREE.PlaneGeometry(0.42, 1.05).translate(0, -0.52, 0).rotateY(a + 0.4))), n = card.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    const list = LITE ? town.racemes.filter((k, i) => i % 2) : town.racemes; inst(card, wind(toon('#ffffff', { map: drop, alphaTest: 0.45, side: THREE.DoubleSide, emissive: '#6a4a9a', emissiveIntensity: 0.3 }), '-position.y * .05', 'raceme'), list, (o, k) => { o.position.set(k.x, k.y, k.z); o.rotation.y = k.x * 7; o.scale.setScalar(k.s); }, { color: k => ['#b79af2', '#a583ea', '#cdb4fa', '#e6d3ff'][k.c], cast: false });
    inst(crown(14, 0.5, ball(0, 0, 0, 0.6, 0.12), 41), leaf, list.filter((k, i) => i % 7 === 0), (o, k) => { o.position.set(k.x, k.y + 0.12, k.z); o.rotation.y = k.x * 3; }, { color: (k, i) => ['#8fd06a', '#a9da78'][i % 2] }); }
  { const f = []; for (const t of TREES) if (t.kind === 'sakura') for (let i = 0; i < (LITE ? 22 : 60); i++) { const a = r() * 6.28, d = 0.5 + Math.sqrt(r()) * 3.6 * t.s, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (gh(x, z) > waterLevel(x, z) + 0.05) f.push({ x, z, s: 0.55 + r() * 0.7 }); }
    inst(new THREE.CircleGeometry(0.055, 5).rotateX(-Math.PI / 2).scale(1, 1, 0.7), toon('#ffd3e2', { emissive: '#ffb3cd', emissiveIntensity: 0.18 }), f, (o, k) => { o.position.set(k.x, gh(k.x, k.z) + paveLift(k.x, k.z) + 0.028, k.z); o.rotation.y = k.x * 31; o.scale.setScalar(k.s); }, { recv: true, to: 40 }); }

  // ---- đèn: bóng, quầng sáng, vũng sáng dưới chân đèn, tia hải đăng
  const dot = softDot(), add = (o, size) => new THREE.PointsMaterial({ map: dot, color: '#ffcf86', size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, ...o }), halo = add({}, 2.4);
  const bulb = toon('#fff6da', { emissive: '#ffd58a', emissiveIntensity: 0 }), heads = [...town.lampHead, ...STONE_LANTERNS.map(([x, z]) => [x, gh(x, z) + 1.02, z]), ...[62, 76, 90].flatMap(x => [[x + 0.15, -1.9, 89], [x + 2.45, -1.9, 80]])];
  inst(flatten(new THREE.BoxGeometry(0.24, 0.32, 0.24)), bulb, heads, (o, h) => o.position.set(...h));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(heads.flat(), 3)); root.add(new THREE.Points(g, halo)); }
  const pool = new THREE.MeshBasicMaterial({ map: dot, color: '#ffb866', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const pools = inst(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), pool, town.lampHead, (o, h) => { o.position.set(h[0], h[1] - 3.24, h[2]); const e = 1, nx = gh(h[0] + e, h[2]) - gh(h[0] - e, h[2]), nz = gh(h[0], h[2] + e) - gh(h[0], h[2] - e); o.rotation.set(Math.atan2(nz, 2), 0, -Math.atan2(nx, 2)); }, { recv: false });
  const beam = new THREE.Group(), ray = new THREE.MeshBasicMaterial({ map: paint(4, 128, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#ffffff'); d.addColorStop(1, '#000000'); g.fillStyle = d; g.fillRect(0, 0, w, h); }), color: '#ffe9b0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  { beam.position.set(LIGHTHOUSE.x, gh(LIGHTHOUSE.x, LIGHTHOUSE.z) + 12.9, LIGHTHOUSE.z); for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 5.5, 85, 20, 1, true).translate(0, -42.5, 0).rotateX(Math.PI / 2 - 0.03).rotateY(s), ray); beam.add(m); } root.add(beam);
    const lens = mesh(flatten(new THREE.CylinderGeometry(0.72, 0.72, 1.5, 14)), bulb, {}); lens.position.copy(beam.position).y -= 0.3; }

  // ---- cánh cửa mở ra bầu trời sao trên bãi cát
  { const sky = paint(256, 512, (g, w, h) => { const q = rng(77), d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#0a1050'); d.addColorStop(0.55, '#4b4fc0'); d.addColorStop(0.8, '#f29ac0'); d.addColorStop(1, '#ffd9a0'); g.fillStyle = d; g.fillRect(0, 0, w, h); for (let i = 0; i < 320; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + q() * 0.65})`; g.beginPath(); g.arc(q() * w, q() * h * 0.72, q() < 0.04 ? 2.6 : 0.5 + q(), 0, 6.28); g.fill(); } });
    mesh(new THREE.PlaneGeometry(1.1, 2.28), new THREE.MeshBasicMaterial({ map: sky, side: THREE.DoubleSide, toneMapped: false }), { recv: false }).position.set(DOOR.x, gh(DOOR.x, DOOR.z) + 1.18, DOOR.z); }

  // ---- cánh hoa và đom đóm
  const motes = (count, color, size, additive, spread) => {
    const q = rng(count), pos = [], seed = []; for (let i = 0; i < count; i++) { const [cx, cz, rad] = spread[i % spread.length], x = cx + (q() - 0.5) * rad, z = cz + (q() - 0.5) * rad; pos.push(x, gh(x, z) + q() * 0.01, z); seed.push(q() * 6.28); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1)); const m = new THREE.PointsMaterial({ map: dot, color, size, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.onBeforeCompile = s => { s.uniforms.uTime = uTime; s.vertexShader = 'attribute float seed; uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y = position.y + mod(seed * 7.3 - uTime * ${additive ? '-.16' : '.32'}, 4.5) + .1; transformed.x += sin(uTime * .7 + seed * 3.) * .7; transformed.z += cos(uTime * .5 + seed * 2.) * .7;`); }; m.customProgramCacheKey = () => 'mote' + additive;
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; root.add(pts); return m;
  };
  waters.push(...buildFountain(root)); const koi = buildKoi(root), petalFall = buildPetals(root); waters.push(petalFall.material);
  { const f = []; for (let i = 0; i < 900; i++) { const z = -66 + r() * 100, side = r() < 0.5 ? -1 : 1; f.push({ x: WATER.river.center(z) + side * (4.4 - 3.4 * r() * r()), z, s: 0.5 + r() * 0.8 }); } inst(new THREE.CircleGeometry(0.09, 5).rotateX(-Math.PI / 2), toon('#ffd3e2', { emissive: '#ffb3cd', emissiveIntensity: 0.15 }), f, (o, k) => { o.position.set(k.x, riverLevel(k.z) + 0.015, k.z); o.scale.set(k.s, 1, k.s); }, { recv: false }); } // cánh hoa trôi trên sông
  const fireflies = motes(260, '#fff2b0', 0.13, true, [[p.x, p.z, 26], [DOOR.x, DOOR.z, 4], [78, 21, 26], [68, -30, 20], [46, -20, 16], [76, -60, 14]]);

  await say('Đang vẽ núi và biển xa');
  const vista = buildVista(root, groundColor, crowd);
  let t = 0;
  return {
    root, focus, near: { gates: 0, train: 0 }, rail: { x: -200, dir: 1 }, // rail: đầu tàu ở đâu, chạy hướng nào (theo đồng hồ thật nên máy nào cũng thấy như nhau)
    setTime(k) {
      for (const m of [town.material, town.trainMaterial]) m.emissiveIntensity = k.glow * 1.05; town.storeMaterial.emissiveIntensity = 0.42 + k.glow * 0.45;
      bulb.emissiveIntensity = k.glow; halo.opacity = k.glow * 0.6; pool.opacity = k.night ? 0.55 : k.glow * 0.16; pools.visible = k.glow > 0.3; ray.opacity = k.night ? 0.42 : k.glow > 0.5 ? 0.12 : 0; beam.visible = ray.opacity > 0; fireflies.opacity = k.night ? 1 : 0.15;
      for (const w of waters) { w.uniforms.uSky.value.set(k.low).lerp(C(k.mid), 0.35); w.uniforms.uSunCol.value.set(k.sun).multiplyScalar(k.night ? 0.5 : 1); w.uniforms.uDim.value = k.moon ? 0.2 : k.night ? 0.3 : k.glow > 0.5 ? 0.62 : k.glow > 0 ? 0.82 : 1; }
      fire.visible = k.glow >= 1; for (const w of [sea, pond, stream]) w.uniforms.uSun.value.set(...k.dir).normalize(); lake.setTime(k); vista.setTime(k); crossings.setTime?.(k);
    },
    update(dt, camera) {
      uTime.value += dt; t += dt; for (const w of waters) w.uniforms.uT.value = uTime.value; vista.update(dt); koi.update(focus.x, focus.z); petalFall.update(focus.x, focus.z);
      crowd.update(focus.x, focus.z, camera); sow(camera);
      beam.rotation.y = t * 0.35; if (fire.visible) fire.children.forEach((f, i) => { const u = f.userData; if (u.flame) { f.scale.set(1 + 0.14 * Math.sin(t * 9 + i * 2), 1 + 0.22 * Math.sin(t * 11 + i * 1.7) + 0.08 * Math.sin(t * 23 + i), 1); f.rotation.z = 0.09 * Math.sin(t * 5 + i * 2.3); } else f.material.opacity = u.o * (0.9 + 0.1 * Math.sin(t * 13)); });
      { const now = Date.now() / 1000 + (this.boatSkip ?? 0), shift = Math.floor(now / SHIFT); if (this.shift === undefined || shift !== this.shift && Math.hypot(focus.x - 78, focus.z - 80) > 75) { this.shift = shift; moored.length = 0; moored.push(...mooring(shift)); } // chỉ đổi chỗ đậu khi không ai đứng nhìn
        town.boats.forEach((b, i) => { const p = i < 6 ? moored[i] : voyage(i - 6, now); b.visible = !!p; if (!p) return; b.position.set(p.x, LEVEL.sea + 0.1 + Math.sin(t * 1.2 + i * 2) * 0.09, p.z); b.rotation.set(Math.sin(t * 0.9 + i) * 0.035, p.a, Math.sin(t * 0.7 + i * 3) * 0.02); }); }
      town.carps.forEach((c, i) => { c.rotation.x = 0.12 * Math.sin(t * 0.9 + i * 2) - 0.05; });
      // tàu chạy qua khu ven biển rồi nghỉ một lát trong hầm; gác chắn hạ khi tàu tới gần
      const T = 46, u = (Date.now() / 1000 + (this.trainSkip ?? 0)) % (2 * T), dir = u < T ? 1 : -1, x = dir > 0 ? -110 + (u / T) * 260 : 150 - ((u - T) / T) * 260; town.train.forEach((m, i) => { m.position.set(x - (i ? 12.3 : 0), RAIL.y + 0.08, RAIL.z); m.visible = m.position.x > -80 && m.position.x < 114; });
      this.rail.x = x; this.rail.dir = dir;
      { const e = x - 6 - focus.x, dz = RAIL.z - focus.z, on = town.train[0].visible ? 1 : 0; this.near.train = on * Math.exp(-Math.hypot(Math.max(0, Math.abs(e) - 12), dz) / 14); this.near.gates = 0; for (const g of town.gates) { const d = (g.userData.at - x + 6) * dir; if (d > -14 && d < 42) this.near.gates = Math.max(this.near.gates, Math.exp(-Math.hypot(g.userData.at - focus.x, dz) / 20)); } }
      for (const g of town.gates) { const d = (g.userData.at - x + 6) * dir, down = d > -14 && d < 42, a = down ? 0 : 1.35; g.userData.a = (g.userData.a ?? 1.35) + (a - (g.userData.a ?? 1.35)) * (1 - Math.exp(-dt * 1.6)); g.rotation.z = -g.userData.s * g.userData.a; }
    },
  };
}
