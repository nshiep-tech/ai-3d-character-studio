# Nắn đường nghiêng thân áo đồng phục theo ảnh mẫu ba hướng (1 điểm ảnh = 0,68 mm). Chạy sau guong.py: python dang_ao.py vào.glb ra.glb   (cần numpy, pillow)
# Áo nhô nhất ở giữa thân rồi thu vào cạp váy; eo mỏng lại; nơ nằm sát áo. Chỉ dời theo chiều trước sau, nên nhìn thẳng không đổi bề ngang.
import struct,json,sys,numpy as np
src,dst=sys.argv[1:3]; d=bytearray(open(src,'rb').read()); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); off=28+n
T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; K={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def A(i): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; k=K[a['type']]; t=np.dtype(T[a['componentType']]); return np.ndarray((a['count'],k),t,d,off+v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride') or t.itemsize*k,t.itemsize))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
EO,NGUC=.021,.018 # mét: eo thu vào, giữa thân áo ra trước (chừa 5 mm vì khi đi, chạy lưng ưỡn làm áo nhô thêm)
def dz(P):
    x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]; truoc=np.clip(z/.10,0,1)
    eo=ss(.95,1.09,y)*(1-ss(1.165,1.240,y)); than=ss(1.185,1.248,y)*(1-ss(1.258,1.365,y)); ngang=(1-ss(.055,.118,x))*(1-.12*np.exp(-(x/.018)**2))
    return -EO*eo*truoc+NGUC*than*ngang*ss(.015,.06,z)
def prims():
    for m in j['meshes']:
        for p in m['primitives']: yield (j['materials'][p['material']]['name'] if 'material' in p else m['name']),p
M=dict(prims()); ao=A(M['tops']['attributes']['POSITION']).astype(float); ao[:,2]+=dz(ao)
def mat(x,y): k=(np.abs(ao[:,1]-y)<.012)&(np.abs(ao[:,0]-x)<.014); return ao[k,2].max() if k.any() else np.nan
done=set()
for name in ('body','tops','gear','skirt','bow'):
    at=M[name]['attributes']
    if at['POSITION'] in done: continue
    done.add(at['POSITION']); P,N=A(at['POSITION']),A(at['NORMAL']); Q=P.astype(float); q=int(np.iinfo(N.dtype).max) if N.dtype.kind=='i' else 1
    if name=='bow': # lưng nơ áp vào mặt áo: bù khe hở theo từng độ cao, trong lòng nơ giữ nguyên bề dày
        Y=np.linspace(Q[:,1].min(),Q[:,1].max(),7); G=[]
        for y in Y: k=np.abs(Q[:,1]-y)<.009; G.append(np.nanmin([b[2]-mat(b[0],b[1]) for b in Q[k]]) if k.any() else np.nan)
        G=np.array(G); ok=~np.isnan(G); c=np.polyfit(Y[ok],G[ok],1); print('khe nơ (mm)',(G*1000).round(1)); f=lambda R:.0025-np.polyval(c,R[:,1])-.013*(R[:,0]/.05)**2 # hai cánh ôm theo áo
    else: f=dz
    e=1e-4; D=f(Q); g=[(f(Q+np.eye(3)[i]*e)-D)/e for i in range(3)]; R=N[:,:3].astype(float)/q; R[:,2]/=1+g[2]; R[:,0]-=R[:,2]*g[0]; R[:,1]-=R[:,2]*g[1]; R/=np.linalg.norm(R,axis=1,keepdims=True)+1e-9
    moved=np.abs(D)>1e-6; Q[:,2]+=D; P[:]=Q; N[moved,:3]=np.round(R[moved]*q) if q>1 else R[moved]; a=j['accessors'][at['POSITION']]; a['min'],a['max']=[float(v) for v in P.min(0)],[float(v) for v in P.max(0)]; print(name,int(moved.sum()),'đỉnh, dời',(D.min()*1000).round(1),(D.max()*1000).round(1),'mm')
# ---- nếp vải: nét mềm theo tranh, vẽ thẳng lên ảnh áo (nửa trái là mặt trước, chiếu phẳng theo x, y)
import io; from PIL import Image,ImageDraw,ImageFilter
at=M['tops']['attributes']; P,U,N=A(at['POSITION']),A(at['TEXCOORD_0']),A(at['NORMAL']); k=(P[:,2]>.04)&(np.abs(P[:,0])<.1)&(U[:,0]<.5); ax,ay=np.polyfit(P[k,0],U[k,0],1),np.polyfit(P[k,1],U[k,1],1)
print('chiếu ảnh áo, sai số',float(np.abs(np.polyval(ax,P[k,0])-U[k,0]).max()),float(np.abs(np.polyval(ay,P[k,1])-U[k,1]).max()))
t=j['textures'][j['materials'][M['tops']['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]; im=j['images'][t.get('extensions',{}).get('EXT_texture_webp',t)['source']]; v=j['bufferViews'][im['bufferView']]; o=off+v.get('byteOffset',0)
tex=Image.open(io.BytesIO(bytes(d[o:o+v['byteLength']]))).convert('RGB'); W,H=tex.size
def net(pts,w0,w1,blur,do): # nét thuôn từ w0 tới w1 (mm), mép mềm
    global tex; L=Image.new('L',(W,H)); g=ImageDraw.Draw(L); q=np.array(pts,float); u=np.linspace(0,1,80); b=[(1-u)**2,2*u*(1-u),u**2]; c=sum(b[i][:,None]*q[i] for i in range(3)); mm=float(abs(ax[0])*W/1000)
    for (x,y),w in zip(c,w0+(w1-w0)*u): X,Y,r=np.polyval(ax,x)*W,np.polyval(ay,y)*H,w*mm/2; g.ellipse([X-r,Y-r,X+r,Y+r],fill=255)
    L=L.filter(ImageFilter.GaussianBlur(blur*mm)).point(lambda a:int(a*do)); tex=Image.composite(Image.new('RGB',(W,H),'#b3acd0'),tex,L)
for s_ in (-1,1):
    X=lambda l:[(s_*x,y) for x,y in l]
    net(X([(.108,1.262),(.088,1.250),(.066,1.246)]),5,.8,1.2,.62); net(X([(.110,1.240),(.090,1.222),(.074,1.196)]),6,.8,1.4,.55); net(X([(.104,1.205),(.080,1.180),(.052,1.150)]),6,1,1.6,.5)
    net(X([(.086,1.128),(.076,1.150),(.070,1.170)]),5,.6,1.1,.5); net(X([(.050,1.126),(.046,1.145),(.036,1.166)]),4.5,.6,1.1,.5); net(X([(.024,1.126),(.022,1.140),(.016,1.154)]),3.5,.6,1,.42)
w=io.BytesIO(); tex.save(w,'WEBP',quality=90,method=6); w=w.getvalue(); w+=b'\0'*(-len(w)%4); j['bufferViews'].append({'buffer':0,'byteOffset':len(d)-off,'byteLength':len(w)}); im['bufferView']=len(j['bufferViews'])-1; d+=w; j['buffers'][0]['byteLength']=len(d)-off
s=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode(); s+=b' '*(-len(s)%4); b=bytes(d[off:]); open(dst,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(s)+len(b))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(b),b'BIN\0')+b)
