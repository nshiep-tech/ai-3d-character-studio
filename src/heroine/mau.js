// Mái tóc theo đúng bản vẽ ba hướng của khách: từng lọn khai bằng hai mép đo trên lưới của bản vẽ (1536x1024, 1 điểm ảnh = 0,68 mm), rồi áp lên khối tóc 3D.
import * as THREE from 'three';
const S = 0.00068, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Đường đo: [cao (điểm ảnh), giá trị...] nội suy mềm. */
const table = T => (y, k = 1) => { let i = 1; while (i < T.length - 1 && T[i][0] < y) i++; const a = T[i - 1], b = T[i], p = T[Math.max(0, i - 2)], n = T[Math.min(T.length - 1, i + 1)], h = b[0] - a[0], t = Math.min(1, Math.max(0, (y - a[0]) / h)), d = (b[k] - a[k]) / h, ma = a === p ? d : ((b[k] - p[k]) / (b[0] - p[0])), mb = b === n ? d : ((n[k] - a[k]) / (n[0] - a[0])), t2 = t * t, t3 = t2 * t; return a[k] * (2 * t3 - 3 * t2 + 1) + b[k] * (3 * t2 - 2 * t3) + h * (ma * (t3 - 2 * t2 + t) + mb * (t3 - t2)); };
// ---- khối tóc: nửa bề rộng (hình sau), mép sau, mép trước, giữa (hình nghiêng)
const WIDE = table([[40, 0], [41, 14], [43, 26], [47, 43], [52, 57], [60, 74], [70, 89], [80, 101], [100, 118], [120, 131], [140, 141], [160, 148], [180, 153], [200, 155.5], [240, 158], [280, 156.5], [320, 154.5], [360, 155], [400, 162], [440, 175], [480, 195], [520, 217], [560, 231], [600, 241], [640, 245], [680, 244], [760, 236], [820, 222], [900, 202], [970, 188]]);
const BACK = table([[38, 758], [40, 735], [44, 716], [50, 698], [60, 680], [80, 655], [100, 638], [120, 625], [140, 615], [160, 608], [180, 603], [200, 600], [240, 597], [280, 599], [320, 604], [360, 607], [400, 607], [440, 602], [480, 592], [520, 577], [560, 560], [600, 546], [640, 538], [680, 535], [720, 541], [760, 553], [800, 564], [840, 582], [880, 612], [910, 632], [940, 652], [970, 664]]);
const FORE = table([[38, 760], [40, 790], [44, 818], [50, 838], [60, 862], [80, 889], [100, 911], [120, 928], [140, 942], [160, 952], [180, 960], [200, 965], [225, 968], [250, 966], [270, 960], [300, 950], [350, 930], [400, 905], [470, 890], [560, 880], [970, 880]]);
const MID = table([[38, 759], [100, 770], [240, 776], [320, 778], [380, 775], [440, 765], [500, 745], [560, 725], [640, 712], [700, 706], [800, 706], [970, 712]]);
const X = px => (px - 277) * S, Y = py => 1.411 + (406 - py) * S, Z = px => 0.0992 + (px - 936) * S, PY = y => 406 - (y - 1.411) / S;
const pw = (v, p) => Math.pow(Math.max(0, v), p), sharp = y => ss(110, 215, y); // trước trán tóc thuôn dần để ôm hai má
const fore = (t, y) => { const s = sharp(y); return (1 - s) * pw(1 - t * t, 0.5) + s * pw(1 - pw(t, 1.42), 0.95); };
const inv = (c, y) => { let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (fore(m, y) > c) a = m; else b = m; } return (a + b) / 2; };
/** Điểm trên khối tóc, tra từ hình trước, sau, hay bên. x, z tính bằng điểm ảnh quanh trục đầu. */
const FROM = {
  f: (px, y) => { const w = WIDE(y), t = Math.min(1, Math.abs(px - 277) / Math.max(1, w)); return [Math.sign(px - 277) * t * w, MID(y) + (FORE(y) - MID(y)) * fore(t, y)]; },
  b: (px, y) => { const w = WIDE(y), t = Math.min(1, Math.abs(px - 1275) / Math.max(1, w)); return [-Math.sign(px - 1275) * t * w, MID(y) - (MID(y) - BACK(y)) * Math.sqrt(1 - t * t)]; },
  s: (px, y, g = 0) => { const m = MID(y), w = WIDE(y) * (1 - g * ss(620, 880, y)), d = px - m; if (d < 0) { const c = Math.min(1, d / (BACK(y) - m)); return [-Math.sqrt(1 - c * c) * w, px]; } const c = Math.min(1, d / Math.max(1, FORE(y) - m)); return [-inv(c, y) * w, px]; },
};
const shape = (x, y, z) => { const m = MID(y), w = Math.max(1, WIDE(y)), b = z < m ? m - BACK(y) : FORE(y) - m; return (x / w) ** 2 + ((z - m) / Math.max(1, b)) ** 2; };
function out(x, y, z, v) { const m = MID(y), w = Math.max(6, WIDE(y)), b = Math.max(6, z < m ? m - BACK(y) : FORE(y) - m), k = y < 160 ? (shape(x, y + 2, z) - shape(x, Math.max(39, y - 2), z)) / (y + 2 - Math.max(39, y - 2)) : 0; v.set(2 * x / (w * w), Math.max(0, -k), 2 * (z - m) / (b * b)); if (!v.lengthSq()) v.set(0, 1, 0); return v.normalize(); }
// ---- các lọn: [hình, mép A, mép B, độ nổi (mm), loại, điểm thêm]. Loại: 0 lót, 1 lọn khuất, 2 lọn thường, 3 mái. hi: [cao, mạnh] là vệt sáng riêng của lọn.
const P = s => s.trim().split(/\s+/).map(q => q.split(',').map(Number));
const BACKS = [
  ['b', P('1236,60 1170,90 1138,150 1125,240 1125,340 1124,420 1117,500 1113,600 1113,700 1122,780 1142,840 1172,885 1205,910 1235,927 1259,938'), P('1262,60 1240,90 1230,150 1226,240 1226,340 1230,450 1240,600 1254,750 1262,850 1263,900 1259,938'), -3.2, 1],
  ['b', P('1290,60 1305,90 1306,150 1305,240 1298,340 1290,450 1290,600 1290,750 1287,850 1283,900 1278,939'), P('1312,60 1368,90 1404,150 1421,240 1422,340 1428,450 1440,600 1436,700 1425,780 1402,845 1370,890 1330,920 1278,939'), -3.2, 1],
  ['b', P('1262,58 1236,95 1226,160 1221,240 1219,340 1220,440 1226,560 1236,680 1246,790 1258,880 1262,935 1245,971'), P('1290,58 1308,95 1311,160 1311,240 1305,340 1300,440 1303,560 1306,680 1301,790 1292,880 1277,935 1245,971'), -2.2, 1],
  // giữa lưng, hơi lệch phải: cuộn ngọn về bên trái
  ['b', P('1276,60 1291,85 1302,120 1307,170 1307,210 1303,260 1297,310 1289,360 1281,405 1273,445 1266,490 1262,540 1261,590 1264,630 1274,665 1300,706'), P('1280,59 1302,80 1318,115 1324,170 1324,230 1322,300 1321,370 1318,430 1312,490 1305,550 1300,600 1296,640 1296,675 1300,706'), 1.2, 2],
  ['b', P('1277,60 1296,82 1310,118 1315,170 1315,240 1314,310 1314,380 1312,440 1307,500 1301,560 1294,620 1291,665 1300,706'), P('1282,58 1318,75 1342,110 1356,160 1362,230 1363,300 1364,370 1365,440 1364,500 1359,550 1348,595 1334,635 1319,672 1300,706'), 2.2, 2],
  // bên phải: lọn lớn cuộn vào giữa, có vệt sáng thứ hai
  ['b', P('1279,60 1318,74 1342,106 1356,155 1362,220 1362,290 1364,345 1370,395 1378,440 1384,490 1391,545 1395,600 1393,645 1385,690 1370,722 1350,752 1332,780 1319,806'), P('1283,57 1332,68 1364,100 1381,150 1387,220 1388,300 1392,350 1400,400 1410,450 1419,490 1428,530 1434,570 1436,600 1433,640 1423,680 1408,712 1389,742 1360,775 1319,806'), 4.6, 2, { hi: [698, 1] }],
  ['b', P('1281,58 1334,68 1368,102 1386,150 1393,220 1394,300 1399,360 1408,420 1420,480 1434,540 1444,600 1450,660 1449,720 1441,775 1428,815 1411,845 1392,869'), P('1285,56 1352,70 1392,108 1414,160 1423,230 1424,310 1426,370 1434,430 1446,490 1457,550 1464,610 1469,665 1469,715 1462,765 1447,808 1422,845 1392,869'), 2.6, 2],
  ['b', P('1330,820 1352,800 1385,775 1408,760 1420,790 1408,835 1384,870 1352,902 1328,921'), P('1400,700 1428,720 1436,750 1434,790 1420,830 1396,868 1364,902 1328,921'), 0, 2],
  // lọn chữ S nổi nhất, chạy chéo từ trái qua phải
  ['b', P('1271,60 1232,74 1204,104 1184,150 1173,210 1168,280 1166,350 1163,420 1163,480 1168,530 1176,570 1187,605 1203,645 1224,690 1250,730 1278,772 1298,812 1309,850 1308,892'), P('1274,62 1254,84 1241,118 1234,165 1229,220 1227,290 1226,360 1227,420 1231,480 1238,530 1247,575 1259,615 1274,655 1292,698 1307,742 1317,790 1319,825 1315,860 1308,892'), 6.2, 2, { hi: [590, 1.1] }],
  ['b', P('1270,58 1216,70 1182,102 1160,150 1149,215 1144,290 1142,350 1136,415 1128,480 1120,530 1114,570 1112,605 1116,650 1128,692 1146,732 1171,770 1201,802 1235,836 1262,867 1278,892 1283,916'), P('1273,60 1236,76 1206,108 1187,155 1176,220 1171,290 1168,360 1165,430 1163,500 1161,570 1163,635 1172,690 1190,735 1216,782 1246,822 1268,852 1280,882 1283,916'), 3.8, 2],
  ['b', P('1268,57 1196,72 1154,112 1132,165 1124,235 1122,310 1122,370 1118,430 1110,490 1100,545 1091,600 1085,655 1085,705 1091,752 1101,792 1116,832 1140,870 1172,898 1211,921'), P('1271,58 1222,72 1182,108 1160,158 1149,225 1145,300 1142,365 1136,425 1127,480 1116,540 1106,590 1101,640 1102,690 1107,740 1117,787 1135,832 1155,866 1178,894 1211,921'), 2.4, 2],
  ['b', P('1120,700 1128,740 1142,780 1165,815 1190,850 1216,880 1240,905 1257,930'), P('1180,740 1196,775 1214,810 1232,842 1244,870 1252,898 1257,930'), 0.4, 2],
];
/** hai bên: đo trên hình nghiêng bên phải người, bên kia lấy đối xứng. g: ngọn thu vào sau lưng. */
const SIDES = [
  ['s', P('690,53 676,72 668,100 664,150 664,210 664,280 678,340 664,400 648,450 630,500 612,550 600,600 594,650 595,700 603,745 620,792 645,832 680,864'), P('776,39 760,62 752,100 748,150 744,200 738,250 732,310 722,360 708,410 692,455 672,505 654,555 642,610 637,660 638,710 648,765 660,812 680,864'), 1.6, 2, { g: 0.55 }],
  ['s', P('770,39 742,56 728,98 728,150 730,198 730,242 722,285 712,322 702,358 690,398 673,440 652,488 631,532 614,582 605,635 605,690 616,740 639,781 672,809 712,825'), P('824,46 802,70 787,110 776,156 767,202 759,244 746,300 736,350 723,398 707,440 690,490 675,545 662,600 654,655 656,708 665,760 681,796 712,825'), 4.4, 2, { g: 0.46, hi: [572, 0.75] }],
  ['s', P('820,45 796,70 780,110 770,158 763,205 753,250 737,300 723,350 709,400 693,442 680,492 670,545 664,600 658,655 662,705 676,752 704,784 754,803'), P('884,76 876,82 862,100 848,122 836,146 822,172 804,200 798,235 788,256 777,278 775,300 780,320 787,342 785,385 777,425 764,460 748,490 731,522 718,560 712,600 712,640 718,690 727,738 738,775 754,803'), 6, 2, { g: 0.2 }],
  ['s', P('792,296 788,345 784,390 776,428 763,464 746,494 729,524 716,552'), P('792,296 793,345 790,390 783,430 771,466 755,498 737,526 716,552'), 7, 2],
];
/** mái và lọn ôm má: nửa trái hình trước; nửa phải lấy đối xứng quanh đường rẽ. */
const FRONT = [
  ['f', P('268,72 252,65 232,68 200,82 170,106 147,136 135,166 132,198 134,232 139,268 147,300 159,322 177,338 201,346'), P('268,88 262,82 250,82 226,95 207,116 192,146 182,180 176,215 174,250 175,285 180,312 188,332 201,346'), 4.6, 3, { pull: 8 }],
  ['f', P('268,87 262,82 250,82 226,95 206,117 191,148 181,182 175,216 173,250 175,283 181,306 192,324 208,336'), P('269,92 258,94 238,107 222,128 210,160 201,192 195,222 189,250 186,276 187,300 194,321 208,336'), 3.8, 3, { pull: 4 }],
  ['f', P('267,91 240,106 220,131 205,164 193,198 185,228 182,252 185,277'), P('268,92 248,110 230,138 216,170 206,203 200,232 194,256 185,277'), 1.8, 3],
  ['f', P('267,91 244,109 226,138 211,170 203,203 199,232 201,253 212,272'), P('269,92 254,111 243,139 235,166 228,194 220,222 214,247 212,272'), 2.6, 3],
  ['f', P('268,91 253,110 241,139 233,168 227,196 227,222 234,250 254,282'), P('270,92 262,111 255,139 251,170 248,206 247,230 249,256 254,282'), 1.2, 3],
  ['f', P('249,140 238,180 229,208 230,240 241,273'), P('249,140 247,180 243,210 240,242 241,273'), 2.2, 3],
  ['f', P('269,91 260,111 253,139 249,172 249,206 251,234 255,260 260,284'), P('271,92 267,112 266,140 268,180 271,220 273,248 269,268 260,284'), 2.4, 3],
];
const MIDDLE = [
  ['f', P('269,90 262,112 259,148 258,190 260,225 263,250 266,268 267,283'), P('272,90 282,113 289,148 292,190 291,225 287,250 279,269 267,283'), 5.4, 3],
  ['f', P('270,90 276,113 281,148 283,190 282,225 280,250 281,268 288,282'), P('273,90 288,111 298,140 304,172 306,205 304,232 299,260 288,282'), 3.8, 3],
];
/** lọn dài trước tai: đo cả hai hình. [cao, trước A, bên A, trước B, bên B] */
const TEMPLE = [[130, 158, 818, 172, 846], [165, 140, 810, 153, 838], [200, 133, 805, 146, 831], [240, 132, 803, 146, 828], [280, 135, 803, 150, 830], [320, 142, 806, 159, 834], [360, 151, 813, 169, 841], [400, 160, 824, 178, 849], [440, 167, 839, 183, 859], [480, 177, 858, 187, 869], [520, 188, 878, 189, 879]];
/** đường cong mềm đi qua các mép đo, chia đều theo độ dài */
function line(Q, n) { const c = new THREE.CatmullRomCurve3(Q.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'); c.arcLengthDivisions = 160; const o = []; for (let i = 0; i < n; i++) { const p = c.getPointAt(i / (n - 1)); o.push([p.x, p.y]); } return o; }

/** bones(góc, cao): trọng số xương tóc có sẵn. head: chỉ số xương đầu. */
export function sheetHair({ bones, head, skin }) {
  const V = [], N = [], M = [], A = [], B = [], J4 = [], W4 = [], I = [], c = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), sm = new THREE.Vector3(), EC = [-1, -0.82, -0.5, 0, 0.5, 0.82, 1]; let id = 0;
  const weigh = (p, py, kind) => { const k = kind === 3 ? ss(360, 520, py) * 0.5 : ss(290, 400, py); if (k <= 0) return [[head, 1]]; const m = new Map([[head, 1 - k]]), w = bones(Math.atan2(p.x, p.z + 0.012), p.y); let s = 0; for (const [, h] of w) s += h; for (const [q, h] of w) m.set(q, (m.get(q) ?? 0) + h / s * k); const four = [...m].sort((q, r) => r[1] - q[1]).slice(0, 4), z = four.reduce((q, r) => q + r[1], 0); return four.map(([q, h]) => [q, h / z]); };
  const push = (p, q, sm, e, half, u, py, kind, rim, hi, seed) => { V.push(p.x, p.y, p.z); N.push(q.x, q.y, q.z); M.push(sm.x, sm.y, sm.z); A.push(e * half, half, seed, kind + Math.min(0.999, u) * 0.99); B.push(py, rim, hi?.[0] ?? -999, hi?.[1] ?? 0); const w = weigh(p, py, kind); for (let i = 0; i < 4; i++) { J4.push(w[i]?.[0] ?? 0); W4.push(w[i]?.[1] ?? 0); } };
  /** rows: [điểm A, điểm B] trong không gian; mirror: lật sang bên kia người. */
  const strip = (rows, lift, kind, o = {}, mirror = false) => {
    const side = rows.reduce((s, [a, d]) => s + Math.abs(a.x) - Math.abs(d.x), 0) > 0 ? -1 : 1, m = rows.length, base = V.length / 3, K = EC.length, seed = ++id * 0.618 % 1, mid = rows.map(([a, d]) => a.clone().add(d).multiplyScalar(0.5)), sx = mirror ? -1 : 1;
    const grid = [];
    rows.forEach(([a, d], i) => { const u = i / (m - 1), half = a.distanceTo(d) / 2, py = PY(mid[i].y); out(mid[i].x / S, py, (mid[i].z - Z(0)) / S, n); const sm0 = n.clone(); t.subVectors(mid[Math.min(m - 1, i + 1)], mid[Math.max(0, i - 1)]).normalize(); if (half > 1e-5) b.subVectors(d, a).normalize(); n.addScaledVector(t, -n.dot(t)).addScaledVector(b, -n.dot(b) * 0.85).normalize();
      const up = (lift - 4 + (kind === 3 && !o.free ? 2.5 * ss(200, 250, py) : 0)) * 0.001 * (0.35 + 0.65 * ss(0, 0.12, u)), bow = Math.min(0.009, half * 0.34) * [0, 0.15, 1, 0.5][kind] * ss(0, kind === 3 ? 0.5 : 0.2, u), far = side;
      const qa = Math.sqrt(shape(a.x / S, py, (a.z - Z(0)) / S)), qd = Math.sqrt(shape(d.x / S, py, (d.z - Z(0)) / S));
      for (const e of EC) { c.lerpVectors(a, d, (e + 1) / 2); // dây cung giữa hai mép nằm trong khối: đẩy ra đúng mặt khối rồi mới phồng
        const q = Math.sqrt(shape(c.x / S, py, (c.z - Z(0)) / S)), zc = Z(MID(py)), g = o.free || q < 0.05 ? 1 : Math.min(1.5, Math.max(0.8, (qa + (qd - qa) * (e + 1) / 2) / q)); if (py > 60) { c.x *= g; c.z = zc + (c.z - zc) * g; }
        c.addScaledVector(n, up + bow * (1 - e * e) * 0.55 - 0.0012 * e * e); out(c.x / S, py, (c.z - Z(0)) / S, sm); sm.lerp(sm0, 0.3).normalize(); const nn = n.clone().addScaledVector(b, e * 0.55).normalize();  c.x *= sx; nn.x *= sx; sm.x *= sx; grid.push([c.clone(), nn, sm.clone(), e, half, u, py, kind, far, o.hi, seed]); } });
    if (kind === 3 && skin && !o.free) { // tránh mặt: đẩy ra trước, rồi làm mềm dọc và ngang lọn để mép không răng cưa
      let D = grid.map(([q]) => Math.max(0, skin(q.x, q.y) + 0.0022 + lift * 0.0003 - q.z)); const at2 = (i, e) => D[Math.min(m - 1, Math.max(0, i)) * K + Math.min(K - 1, Math.max(0, e))], each = f => { D = D.map((_, q) => f(q / K | 0, q % K)); };
      each((i, e) => Math.max(...[-3, -2, -1, 0, 1, 2, 3].map(k => at2(i + k, e)), at2(i, e - 1), at2(i, e + 1))); for (let r = 0; r < 3; r++) each((i, e) => (at2(i - 2, e) + at2(i - 1, e) + at2(i, e) * 2 + at2(i + 1, e) + at2(i + 2, e) + at2(i, e - 1) + at2(i, e + 1)) / 8); grid.forEach((q, i) => { q[0].z += D[i]; }); }
    for (const q of grid) push(...q);
    for (let i = 0; i < m - 1; i++) for (let e = 0; e < K - 1; e++) { const q = base + i * K + e, r = [q, q + K, q + K + 1, q, q + K + 1, q + 1]; I.push(...(mirror !== !!o.turn ? [r[0], r[2], r[1], r[3], r[5], r[4]] : r)); }
  };
  const at = (v, x, y, g, pull = 0) => { let [X1, Z1] = FROM[v](x, y, g); Z1 -= pull * ss(215, 335, y); return new THREE.Vector3(X1 * S, Y(y), Z(Z1)); };
  const lock = ([v, a, d, lift, kind, o = {}], mirror) => { const L = Math.max(14, Math.round(Math.hypot(a[0][0] - a.at(-1)[0], a[0][1] - a.at(-1)[1]) / 10)), p = line(a, L), q = line(d, L); strip(p.map((e, i) => [at(v, ...e, o.g, o.pull), at(v, ...q[i], o.g, o.pull)]), lift, kind, o, mirror); };
  // lót: vỏ liền ôm đầu và lưng, màu tối, để không chỗ nào hở da đầu
  for (const [a0, a1, R, hem] of [[-1.72, 1.72, 30, a => 690 + 90 * Math.cos(a) ** 2], [1.5, Math.PI * 2 - 1.5, 24, a => 150 + 75 * ss(0.5, 1, Math.abs(Math.sin(a)))]]) { const base = V.length / 3; for (let j = 0; j <= 26; j++) for (let i = 0; i <= R; i++) { const a = a0 + (a1 - a0) * i / R, co = Math.cos(a), k = j / 26, py = 41 + (hem(a) - 41) * k ** 1.7, w = WIDE(py), m = MID(py), z = co >= 0 ? m - (m - BACK(py)) * co : m + (FORE(py) - m) * fore(Math.min(1, Math.abs(Math.sin(a))), py); c.set(-Math.sin(a) * w * S, Y(py), Z(z)); out(-Math.sin(a) * w, py, z, n); c.addScaledVector(n, -0.0045 - 0.004 * ss(70, 200, py)); push(c, n, n, a * 5, 0.02, k, py, 0, 1, null, 0.5); }
    for (let j = 0; j < 26; j++) for (let i = 0; i < R; i++) { const q = base + j * (R + 1) + i; I.push(q, q + R + 2, q + 1, q, q + R + 1, q + R + 2); } }
  const crown = Q => [[1275 + (Q[0][0] - 1275) * 0.55, 49], ...Q]; for (const [v, a, d, ...r] of BACKS) lock(a[0][1] < 100 ? [v, crown(a), crown(d), ...r] : [v, a, d, ...r]); for (const l of SIDES) { lock(l); lock(l, true); }
  // đường rẽ ở hình trước nghiêng dần từ 268 sang 277: kéo về giữa để hai bên cân
  const mid = Q => Q.map(([x, y]) => [x + 9 - 9 * ss(85, 230, y), y]); for (const [v, a, d, ...r] of FRONT) { lock([v, mid(a), mid(d), ...r]); lock([v, mid(a), mid(d), ...r], true); } for (const [v, a, d, ...r] of MIDDLE) lock([v, mid(a), mid(d), ...r]);
  for (const k of [false, true]) { const q = TEMPLE.map(([y, fa, sa, fb, sb]) => [new THREE.Vector3(X(fa), Y(y), Z(sa)), new THREE.Vector3(X(fb), Y(y), Z(sb))]), ca = new THREE.CatmullRomCurve3(q.map(r => r[0])), cb = new THREE.CatmullRomCurve3(q.map(r => r[1])), rows = []; for (let i = 0; i < 24; i++) rows.push([ca.getPoint(i / 23), cb.getPoint(i / 23)]); strip(rows, 3, 3, { free: true }, k); }
  const g = new THREE.BufferGeometry(), F = (k, v, z) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, z)); F('position', V, 3); F('normal', N, 3); F('aMat', M, 3); F('aLon', A, 4); F('aDo', B, 4); F('skinWeight', W4, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J4, 4)); g.setIndex(I); return g;
}
const lin = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)})`; };
/** Chất tóc: màu lấy từ bản vẽ. aLon: vị trí ngang (m), nửa bề rộng (m), số của lọn, loại + dọc lọn. aDo: độ cao trên bản vẽ, phía có viền sáng, vệt sáng riêng. */
export function sheetMaterial() {
  const m = new THREE.MeshLambertMaterial({ name: 'strand', toneMapped: false, color: '#ffffff', side: THREE.DoubleSide });
  m.onBeforeCompile = h => {
    h.vertexShader = h.vertexShader.replace('void main() {', 'attribute vec4 aLon, aDo; varying vec4 vLon, vDo; varying vec3 vUp, vMat; attribute vec3 aMat; varying float vLat;\nvoid main() { vLat = aMat.x; vLon = aLon; vDo = aDo;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvUp = normalize(normalMatrix * vec3(0., 1., 0.)); vMat = normalMatrix * mat3(skinMatrix) * aMat;');
    h.fragmentShader = h.fragmentShader.replace('void main() {', `varying vec4 vLon, vDo; varying vec3 vUp, vMat; varying float vLat;
float rnd(float x) { return fract(sin(x * 127.1) * 43758.5); } float vein(float x) { float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(rnd(i), rnd(i + 1.), f); }
void main() {`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { vec3 q = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, n = normal, v = normalize(vViewPosition), hue = vec3(1.), L = vUp; float lum = min(1., dot(q, vec3(.3, .59, .11))), amb = .3 + .7 * smoothstep(.02, .6, lum), sun = .5;
    #if NUM_DIR_LIGHTS > 0
    L = directionalLights[0].direction; sun = smoothstep(-.35, .45, dot(n, L)); hue = directionalLights[0].color / max(.001, max(directionalLights[0].color.r, max(directionalLights[0].color.g, directionalLights[0].color.b)));
    #endif
    float x = vLon.x, w = vLon.y, id = vLon.z, kind = floor(vLon.w), u = vLon.w - kind, d = w - abs(x), py = vDo.x, aa = max(fwidth(x), 2e-5), s1 = vein(x * 900. + id * 91.), s2 = vein(x * 2600. + id * 37.), s3 = vein(x * 330. + id * 17.), on = step(1.5, kind);
    float lat = abs(vLat); vec3 ms = normalize(vMat), nh = normalize(ms - vUp * dot(ms, vUp) + 1e-4), vh = normalize(v - vUp * dot(v, vUp) + 1e-4); float turn = clamp(dot(nh, vh), 0., 1.), far = x * vDo.y; // far > 0: nửa ngoài của lọn
    vec3 c = mix(${lin('#211a24')}, ${lin('#332938')}, clamp(.30 + .22 * (fract(id * 7.3) - .5) + .38 * far / max(w, .001) + .22 * (s3 - .5), 0., 1.) * on + .25 * step(.5, kind) * (1. - on) + .42 * step(kind, .5) * smoothstep(150., 90., py)); c *= .92 + .18 * sun; if (kind < .5) c = mix(c, ${lin('#2f2834')}, .8 * s3 * s3); c *= 1. + .16 * (s1 - .5) * on + .10 * (s2 - .5) * on;
    float tip = smoothstep(.72, 1., u); c = mix(c, ${lin('#3a2d3e')}, .45 * tip * on); if (kind > 2.5) c = mix(c, ${lin('#5e4451')}, .55 * smoothstep(.80, 1., u) * smoothstep(300., 285., py));
    // vòng sáng quanh đầu: cao ở hai bên, võng xuống ở giữa, mép xơ theo sợi
    float side = abs(dot(nh, normalize(cross(vUp, vh)))), at = 103. + 60. * pow(turn, 1.35) - 30. * lat * turn + 4. * (fract(id * 5.1) - .5) + 9. * (s1 - .5), len = 7. + 11. * s1 * s1 + 7. * s2, band = smoothstep(-len, -len * .25, py - at) * smoothstep(len * 1.15, len * .2, py - at) * (.55 + .45 * s3) * step(.5, kind);
    c = mix(c, mix(${lin('#54447a')}, ${lin('#7566ae')}, .55 * s1 + .45 * side), .88 * band * (.7 + .3 * sun)); c = mix(c, ${lin('#3b3050')}, .35 * on * smoothstep(46., 0., abs(py - at)));
    float y2 = vDo.z + 900. * far * .9, own = vDo.w * pow(smoothstep(62. + 20. * s1, 0., abs(py - y2 + 22. * (s1 - .5))), 1.6) * (.35 + .65 * s1); c = mix(c, ${lin('#635591')}, .8 * clamp(own, 0., 1.) * smoothstep(.0006, .004, d));
    // viền: nét sáng tím ở mép ngoài, nét tối ở sát mép
    float cut = smoothstep(0., .03, u), rim = smoothstep(.0008, .0016, d) * smoothstep(.0046, .0022, d) * step(0., far) * on; c = mix(c, ${lin('#55445c')}, .62 * rim * cut); float thin = smoothstep(.0016, .004, w); c = mix(c, ${lin('#0f0b12')}, .85 * smoothstep(.0008 + aa, .0008 - aa, d) * on * mix(.5, 1., thin) * cut);
    float shade = smoothstep(.006, .0008, d) * step(far, 0.) * on; c *= 1. - .30 * shade; // mép trong chìm dưới lọn bên cạnh
    float f = 1. - clamp(dot(ms, v), 0., 1.); c = mix(c, ${lin('#5a4864')}, .45 * smoothstep(.66, .9, f) * on); c += pow(f, 6.) * hue * vec3(.16, .12, .10) * smoothstep(.1, .8, dot(-v, L)) * on; // viền nắng khi ngược sáng
    c *= mix(vec3(1.), hue, .3) * amb; if (!gl_FrontFacing) c = mix(mix(${lin('#1c1620')}, ${lin('#352c3c')}, s3 * s3 * (.5 + .5 * s1)) * amb, c, kind > .5 ? .55 : 0.); reflectedLight.directDiffuse = c; reflectedLight.indirectDiffuse = vec3(0.); }`);
  }; m.customProgramCacheKey = () => 'hair-sheet'; return m;
}
/** Nét viền quanh mái tóc: chính lưới đó phồng ra nửa li, chỉ vẽ mặt sau. */
export function inkMaterial() { const m = new THREE.MeshBasicMaterial({ name: 'strand-ink', color: '#120d16', side: THREE.BackSide, toneMapped: false }); m.onBeforeCompile = h => { h.vertexShader = h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * .0007;'); }; m.customProgramCacheKey = () => 'hair-ink'; return m; }
/** Hoa trắng năm cánh cài bên tóc, đúng chỗ trên bản vẽ. */
export function flower(head, out = 0) {
  const V = [], C = [], N = [], I = [], col = new THREE.Color(), p = new THREE.Vector3(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-0.56, 0.08, 0.82).normalize()), o = new THREE.Vector3(X(136), Y(191), Z(838)).add(new THREE.Vector3(-0.7, 0, 0.7).multiplyScalar(out)), nn = new THREE.Vector3(0, 0, 1).applyQuaternion(q), R = 0.0168;
  const add = (x, y, z, h) => { p.set(x, y, z).applyQuaternion(q).add(o); V.push(p.x, p.y, p.z); col.set(h); C.push(col.r, col.g, col.b); N.push(nn.x, nn.y, nn.z); return V.length / 3 - 1; };
  for (const [grow, dz, ink] of [[1.1, -0.0012, 1], [1, 0, 0]]) for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * Math.PI * 0.4, ca = Math.cos(a), sa = Math.sin(a), rows = []; for (let i = 0; i <= 10; i++) { const s = i / 10, r = R * (0.06 + 0.94 * s) * (ink ? 1.04 : 1), w = R * 0.385 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + 0.93 * Math.pow(s, 1.0))), 0.9) * grow + (ink ? 0.0004 : 0), row = []; for (const e of [-1, -0.5, 0, 0.5, 1]) row.push(add(ca * r - sa * e * w, sa * r + ca * e * w, dz + 0.0035 * s + 0.0014 * e * e, ink ? '#6b5158' : s < 0.34 ? '#efdcc8' : Math.abs(e) > 0.9 ? '#eadfe2' : '#fffaf6')); rows.push(row); } for (let i = 0; i < 10; i++) for (let e = 0; e < 4; e++) I.push(rows[i][e], rows[i + 1][e + 1], rows[i + 1][e], rows[i][e], rows[i][e + 1], rows[i + 1][e + 1]); }
  for (const [r, z, h] of [[R * 0.27, 0.0026, '#a9743a'], [R * 0.235, 0.0032, '#f2c34e'], [R * 0.13, 0.0042, '#ffdf7e']]) { const m = add(0, 0, z + 0.0008, h), s = V.length / 3; for (let i = 0; i < 18; i++) add(Math.cos(i / 9 * Math.PI) * r, Math.sin(i / 9 * Math.PI) * r, z, h); for (let i = 0; i < 18; i++) I.push(m, s + i, s + (i + 1) % 18); }
  const g = new THREE.BufferGeometry(), F = (k, v, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); F('position', V, 3); F('color', C, 3); F('normal', N, 3); const n = V.length / 3, J = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { J[i * 4] = head; W[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.setIndex(I); return g;
}
export const flowerMaterial = () => { const m = new THREE.MeshLambertMaterial({ name: 'hoa', vertexColors: true, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0 }); m.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { float l = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(.3, .59, .11)) / max(.02, dot(diffuseColor.rgb, vec3(.3, .59, .11))); reflectedLight.directDiffuse = diffuseColor.rgb * (.3 + .68 * smoothstep(.02, .6, l)); reflectedLight.indirectDiffuse = vec3(0.); }`); }; m.customProgramCacheKey = () => 'hair-flower'; return m; };
