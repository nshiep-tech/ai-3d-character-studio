import json,struct,numpy as np
CT={5126:np.float32,5123:np.uint16,5121:np.uint8,5125:np.uint32,5122:np.int16,5120:np.int8}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.B=b[28+n:]
    def acc(s,i):
        a=s.j['accessors'][i]; k=NC[a['type']]; t=CT[a['componentType']]
        if 'bufferView' in a:
            v=s.j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride') or k*t().itemsize
            r=np.lib.stride_tricks.as_strided(np.frombuffer(s.B,np.uint8,offset=o)[:(a['count']-1)*st+k*t().itemsize],(a['count'],k*t().itemsize),(st,1)).copy().view(t).reshape(a['count'],k)
        else: r=np.zeros((a['count'],k),t)
        if a.get('normalized'): r=r.astype(np.float32)/np.iinfo(t).max
        if 'sparse' in a:
            sp=a['sparse']; vi=s.j['bufferViews'][sp['indices']['bufferView']]; vv=s.j['bufferViews'][sp['values']['bufferView']]; c=sp['count']
            I=np.frombuffer(s.B,CT[sp['indices']['componentType']],c,vi.get('byteOffset',0)+sp['indices'].get('byteOffset',0)); V=np.frombuffer(s.B,t,c*k,vv.get('byteOffset',0)+sp['values'].get('byteOffset',0)).reshape(c,k); r[I]=V
        return r
    def img(s,i): v=s.j['bufferViews'][s.j['images'][i]['bufferView']]; o=v.get('byteOffset',0); return s.B[o:o+v['byteLength']]
