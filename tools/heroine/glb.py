# Đọc, sửa, ghi GLB gọn: đủ cho lưới có da, biến hình thưa và ảnh nhúng.
import json,struct,io,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[28+n:]
        s.names=[x.get('name','') for x in s.j['nodes']]; s.par={c:i for i,x in enumerate(s.j['nodes']) for c in x.get('children',[])}
    def view(s,i): v=s.j['bufferViews'][i]; o=v.get('byteOffset',0); return s.b[o:o+v['byteLength']],v.get('byteStride')
    def acc(s,i):
        a=s.j['accessors'][i]; t=CT[a['componentType']]; c=NC[a['type']]; n=a['count']
        if 'bufferView' in a:
            b,st=s.view(a['bufferView']); b=b[a.get('byteOffset',0):]; w=np.dtype(t).itemsize*c
            o=np.frombuffer(b[:n*w],t).reshape(n,c) if not st or st==w else np.stack([np.frombuffer(b,t,c,k*st) for k in range(n)])
            o=o.astype(np.float64) if a.get('normalized') or t==np.float32 else o.astype(np.int64)
            if a.get('normalized'): o=o/np.iinfo(t).max
        else: o=np.zeros((n,c))
        if 'sparse' in a:
            q=a['sparse']; k=np.frombuffer(s.view(q['indices']['bufferView'])[0],CT[q['indices']['componentType']],q['count']); o=o.copy(); o[k]=np.frombuffer(s.view(q['values']['bufferView'])[0],t,q['count']*c).reshape(-1,c)
        return o
    def world(s,i):
        p=np.array(s.j['nodes'][i].get('translation',[0,0,0]),float); return p+(s.world(s.par[i]) if i in s.par else 0)
    def part(s,mi):
        m=s.j['meshes'][mi]; p=m['primitives'][0]; a=p['attributes']; d=dict(name=m['name'],mat=s.j['materials'][p['material']]['name'],P=s.acc(a['POSITION']),T=s.acc(a['TEXCOORD_0']),I=s.acc(p['indices'])[:,0].reshape(-1,3) if 'indices' in p else None,M={})
        if 'NORMAL' in a: d['N']=s.acc(a['NORMAL'])[:,:3]
        if 'JOINTS_0' in a: d['J']=s.acc(a['JOINTS_0']); d['W']=s.acc(a['WEIGHTS_0'])
        for n,t in zip((m.get('extras') or {}).get('targetNames',[]),p.get('targets',[])): d['M'][n]=s.acc(t['POSITION'])
        return d
    def image(s,name):
        from PIL import Image; k=next(x for x in s.j['images'] if x.get('name')==name); return Image.open(io.BytesIO(s.view(k['bufferView'])[0])).convert('RGBA')
