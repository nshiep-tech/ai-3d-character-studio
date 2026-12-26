"""Rút gọn nu-3.glb của Interactive 3D Campus cho studio: bỏ lưới xa LOD1, LOD2 và các động tác studio đã có.
Dùng: python3 rut_gon.py nu-3.glb public/models/ngoc.glb"""
import json, struct, sys
KEEP = {'AdjustGlasses', 'ReadStand', 'HoldBook', 'HoldBookSide', 'LookAround', 'Write'}
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
drop = {i for i, x in enumerate(J['nodes']) if x['name'] in ('LOD1', 'LOD2')}
for x in J['nodes']:
    if 'children' in x: x['children'] = [c for c in x['children'] if c not in drop]
for i in drop: J['nodes'][i].pop('mesh'); J['nodes'][i].pop('skin', None)
use = sorted({x['mesh'] for x in J['nodes'] if 'mesh' in x}); J['meshes'] = [J['meshes'][i] for i in use]
for x in J['nodes']:
    if 'mesh' in x: x['mesh'] = use.index(x['mesh'])
J['animations'] = [a for a in J['animations'] if a['name'] in KEEP]
acc = []; ra = lambda i: acc.index(i) if i in acc else (acc.append(i), len(acc) - 1)[1]
for m in J['meshes']:
    for p in m['primitives']:
        p['indices'] = ra(p['indices']); p['attributes'] = {k: ra(v) for k, v in p['attributes'].items()}
        if 'targets' in p: p['targets'] = [{k: ra(v) for k, v in t.items()} for t in p['targets']]
for a in J['animations']:
    for s in a['samplers']: s['input'] = ra(s['input']); s['output'] = ra(s['output'])
for s in J['skins']: s['inverseBindMatrices'] = ra(s['inverseBindMatrices'])
J['accessors'] = [J['accessors'][i] for i in acc]; out = bytearray(); bv = []; seen = {}
def rb(i):
    if i not in seen:
        v = dict(J['bufferViews'][i]); o = v.get('byteOffset', 0); out.extend(b'\0' * (-len(out) % 4)); v['byteOffset'] = len(out); out.extend(B[o:o + v['byteLength']]); seen[i] = len(bv); bv.append(v)
    return seen[i]
for a in J['accessors']:
    if 'bufferView' in a: a['bufferView'] = rb(a['bufferView'])
    if 'sparse' in a:
        for k in ('indices', 'values'): a['sparse'][k]['bufferView'] = rb(a['sparse'][k]['bufferView'])
for i in J['images']: i['bufferView'] = rb(i['bufferView'])
J['bufferViews'] = bv; out.extend(b'\0' * (-len(out) % 4)); J['buffers'] = [{'byteLength': len(out)}]
js = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out)); print((28 + len(js) + len(out)) // 1024, 'KB', [a['name'] for a in J['animations']])
