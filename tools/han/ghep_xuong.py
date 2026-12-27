"""Đưa nhân vật của dự án Digital Human (kho xlths, viewer_nguoi/nguoi.glb) sang bộ xương dùng chung của studio.
Lưới giữ nguyên tư thế gốc (tay buông chếch), chỉ tính lại ma trận gắn xương, nên vai và nách không bị nắn hai lần.
Dùng: python3 ghep_xuong.py nguoi.glb anime.glb ra.glb   rồi: node nhe.mjs ra.glb public/models/han.glb"""
import json, struct, sys, numpy as np
WIDE = 0.022  # vai rộng hơn khung chung (m), khớp với PEOPLE.han.shoulder
def load(p): b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), bytearray(b[28 + n:])
def binds(j, B):
    s = max(j['skins'], key=lambda s: len(s['joints'])); a = j['accessors'][s['inverseBindMatrices']]; v = j['bufferViews'][a['bufferView']]; M = np.frombuffer(bytes(B), '<f4', a['count'] * 16, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 4, 4).transpose(0, 2, 1)
    return s, {j['nodes'][i]['name']: np.linalg.inv(m.astype(float)) for i, m in zip(s['joints'], M)}
J, B = load(sys.argv[1]); skin, S = binds(J, B); _, A = binds(*load(sys.argv[2])); P = {k: m[:3, 3] for k, m in S.items()}
NAME = {'Root': 'Pelvis', 'pelvis': 'Pelvis', 'spine_01': 'Spine', 'spine_02': 'Spine1', 'spine_03': 'Spine2', 'neck_01': 'Neck', 'head': 'Head'}
for s, L in (('l', 'L'), ('r', 'R')):
    NAME |= {f'clavicle_{s}': f'{L} Clavicle', f'upperarm_{s}': f'{L} UpperArm', f'lowerarm_{s}': f'{L} Forearm', f'hand_{s}': f'{L} Hand', f'thigh_{s}': f'{L} Thigh', f'calf_{s}': f'{L} Calf', f'foot_{s}': f'{L} Foot', f'ball_{s}': f'{L} Toe0'}
    for i, f in enumerate(('thumb', 'index', 'middle', 'ring', 'pinky')): NAME |= {f'{f}_01_{s}': f'{L} Finger{i}', f'{f}_02_{s}': f'{L} Finger{i}1', f'{f}_03_{s}': f'{L} Finger{i}2'}
NAME = {k: 'Bip01 ' + v for k, v in NAME.items()}
for s, x in (('L', 1), ('R', -1)):
    for k in A:
        if k.startswith(f'Bip01 {s} ') and not any(t in k for t in ('Clavicle', 'Thigh', 'Calf', 'Foot', 'Toe')): A[k] = A[k].copy(); A[k][0, 3] += x * WIDE
Q = {k: A[v][:3, 3] for k, v in NAME.items()}; unit = lambda v: v / np.linalg.norm(v)
def swing(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def frame(a, b): x = unit(a); z = unit(np.cross(a, b)); return np.stack([x, np.cross(z, x), z], 1)
def T(R, st, p, q): M = np.eye(4); M[:3, :3] = R @ st; M[:3, 3] = q - M[:3, :3] @ p; return M
def along(d, k): d = unit(d); return np.eye(3) + (k - 1) * np.outer(d, d)
I = np.eye(3); R, M = {}, {}
def seg(k, c, par): ds, dt = P[c] - P[k], Q[c] - Q[k]; r = swing(R[par] @ ds, dt) @ R[par] if par else swing(ds, dt); R[k] = r; M[k] = T(r, along(ds, np.linalg.norm(dt) / np.linalg.norm(ds)), P[k], Q[k])
up = lambda k, c: T(I, along(np.array([0, 1., 0]), (Q[c][1] - Q[k][1]) / (P[c][1] - P[k][1])), P[k], Q[k])
hip = lambda D: (D['thigh_l'] + D['thigh_r']) / 2
M['pelvis'] = M['Root'] = T(I, I, hip(P), hip(Q))
# lưng: chia đều theo chiều cao, giữ dáng gốc, khớp thân dưới với cổ
y0, y1 = hip(P)[1], P['neck_01'][1]; Y0, Y1 = hip(Q)[1], Q['neck_01'][1]; ky = (Y1 - Y0) / (y1 - y0); z0, z1 = hip(Q)[2] - hip(P)[2], Q['neck_01'][2] - P['neck_01'][2]
for k in ('spine_01', 'spine_02', 'spine_03'): m = np.eye(4); m[1, 1] = ky; m[1, 3] = Y0 - ky * y0; s = (z1 - z0) / (y1 - y0) * 0.6; m[2, 1] = s; m[2, 3] = z0 - s * y0; M[k] = m
m = np.eye(4); m[:3, 3] = 0; M['neck_01'] = up('neck_01', 'head'); M['head'] = T(I, I, P['head'], Q['head'])
for s in 'lr':
    R[f'clavicle_{s}'] = I; M[f'clavicle_{s}'] = T(swing(P[f'upperarm_{s}'] - P[f'clavicle_{s}'], Q[f'upperarm_{s}'] - Q[f'clavicle_{s}']), I, P[f'upperarm_{s}'], Q[f'upperarm_{s}'])
    seg(f'upperarm_{s}', f'lowerarm_{s}', None); seg(f'lowerarm_{s}', f'hand_{s}', f'upperarm_{s}'); h = f'hand_{s}'
    F = [frame(D[f'middle_01_{s}'] - D[h], D[f'index_01_{s}'] - D[f'pinky_01_{s}']) for D in (P, Q)]; r = F[1] @ F[0].T; R[h] = r; ds = P[f'middle_01_{s}'] - P[h]; M[h] = T(r, along(ds, np.linalg.norm(Q[f'middle_01_{s}'] - Q[h]) / np.linalg.norm(ds)), P[h], Q[h])
    for f in ('thumb', 'index', 'middle', 'ring', 'pinky'):
        a, b, c = (f'{f}_0{i}_{s}' for i in (1, 2, 3)); seg(a, b, h); seg(b, c, a); R[c] = R[b]; M[c] = T(R[c], I, P[c], Q[c])
    seg(f'thigh_{s}', f'calf_{s}', None); seg(f'calf_{s}', f'foot_{s}', f'thigh_{s}')
    k = Q[f'foot_{s}'][1] / P[f'foot_{s}'][1]; M[f'foot_{s}'] = T(I, along(np.array([0, 1., 0]), k), P[f'foot_{s}'], Q[f'foot_{s}']); M[f'ball_{s}'] = M[f'foot_{s}']
names = [J['nodes'][i]['name'] for i in skin['joints']]
# xương phụ "<khớp>_half" (quay nửa góc, giữ bề dày khi gập): giữ lại, studio tự quay chúng lúc chạy.
# Xương vặn cẳng tay và xương mắt: gộp trọng số về xương cha (studio không điều khiển).
UP = {'lowerarm': 'upperarm', 'calf': 'thigh', 'thigh': 'pelvis', 'upperarm': 'clavicle'}; BIND = {}; MERGE = {}
for n in names:
    if '_half_' in n:
        k, s = n.split('_half_'); j = f'{k}_{s}'; par = 'pelvis' if k == 'thigh' else f'{UP[k]}_{s}'; BIND[n] = np.linalg.inv(A[NAME[j]]) @ ((M[par] + M[j]) / 2); NAME[n] = NAME[j].replace('Bip01', 'Half')
    elif 'twist' in n or n.startswith('eye'):
        par = 'lowerarm' + n[-2:] if 'twist' in n else 'head'; MERGE[n] = par; BIND[n] = np.linalg.inv(A[NAME[par]]) @ M[par]; NAME[n] = 'Unused ' + n
    else: BIND[n] = np.linalg.inv(A[NAME[n]]) @ M[n]
IB = np.stack([BIND[n] for n in names]).transpose(0, 2, 1).astype('<f4')
a = J['accessors'][skin['inverseBindMatrices']]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); B[o:o + IB.nbytes] = IB.tobytes(); [a.pop(k, None) for k in ('min', 'max')]
# hai khớp cùng về Pelvis: gộp Root vào pelvis
r, p = names.index('Root'), names.index('pelvis')
for me in J['meshes']:
    for pr in me['primitives']:
        a = J['accessors'][pr['attributes']['JOINTS_0']]; v = J['bufferViews'][a['bufferView']]; x = np.frombuffer(bytes(B[v['byteOffset']:v['byteOffset'] + a['count'] * 8]), '<u2').copy(); x[x == r] = p
        for n, par in MERGE.items(): x[x == names.index(n)] = names.index(par)
        B[v['byteOffset']:v['byteOffset'] + x.nbytes] = x.tobytes()
for i, n in zip(skin['joints'], names): J['nodes'][i]['name'] = NAME[n] if n != 'Root' else 'Root'
js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); B += b'\0' * (-len(B) % 4); J = None
open(sys.argv[3], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x004E4942) + bytes(B)); print('xong', {k: M[k][:3, :3].round(2).tolist() for k in ('upperarm_l', 'hand_l')})
