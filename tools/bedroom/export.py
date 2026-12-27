# Gộp kết quả tính sáng thành GLB nhẹ và ảnh bản đồ sáng
import numpy as np, json, struct, os, sys, ctypes
from PIL import Image
O=os.environ.get('O','/root/w/br/out/'); P='/root/proj/ai-3d-character-studio/public/'; TX=P+'textures/phong-ngu/'; os.makedirs(TX,exist_ok=True); meta=json.load(open(O+'meta.json')); KEYS=meta['keys']; G=('day','night','lamp','led'); RNG=dict(day=4.,night=.5,lamp=3.,led=3.)
W3=np.array([.2126,.7152,.0722]); enc=lambda x,r:np.sqrt(np.clip(x/r,0,1))
def tint(a): s=a.reshape(-1,3); s=s[s.sum(1)>.01]; m=np.median(s/(s@W3)[:,None],0); m=m/(m@W3); m=m*.66+.34; return (m/(m@W3)).round(3).tolist() # bớt cam cho tường trắng hồng còn ra màu
enc4=lambda x,r:np.clip(x/r,0,1)**.25; ATL=dict(night=.35,lamp=1.6,led=1.8)
def fill(a): # lấp vùng trống giữa các mảnh để viền không lẫn màu đen
    w=(a.sum(-1)>1e-5).astype('f4'); P=[(a*w[...,None],w)]
    while P[-1][1].shape[0]>2 and P[-1][1].shape[0]%2==0: c,q=P[-1]; h=c.shape[0]//2; P.append((c.reshape(h,2,h,2,3).sum((1,3)),q.reshape(h,2,h,2).sum((1,3))))
    o=P[-1][0]/np.maximum(P[-1][1],1e-6)[...,None]
    for c,q in P[-2::-1]: u=cv2.resize(o.astype('f4'),(c.shape[1],c.shape[0]),interpolation=cv2.INTER_LINEAR); k=np.minimum(q,1)[...,None]; o=c/np.maximum(q,1e-6)[...,None]*k+u*(1-k)
    return o.astype('f4')
# ---- khử nhiễu bản đồ sáng
def oidn_run(img):
    try:
        ctypes.CDLL('/usr/local/lib/libtbb.so.12',mode=ctypes.RTLD_GLOBAL); import oidn
        d=oidn.NewDevice(); oidn.CommitDevice(d); f=oidn.NewFilter(d,'RTLightmap'); r=np.zeros_like(img); oidn.SetSharedFilterImage(f,'color',img,oidn.FORMAT_FLOAT3,img.shape[1],img.shape[0]); oidn.SetSharedFilterImage(f,'output',r,oidn.FORMAT_FLOAT3,img.shape[1],img.shape[0]); oidn.CommitFilter(f); oidn.ExecuteFilter(f); e=oidn.GetDeviceError(d); print('oidn',e,float(r.mean()),float(img.mean())); assert r.mean()>0; return r
    except Exception as e: print('không dùng được OIDN:',e); return None
import cv2
L={}
SKIP=set()
def labels(N=2048):
    d=np.load(O+'A.npz'); uv=d['UV1'][d['tri']]*N; m=np.zeros((N,N),'u1')
    for t in uv: cv2.fillConvexPoly(m,np.round((t-.5)*16).astype(int),255,cv2.LINE_8,4)
    n,l,st,_=cv2.connectedComponentsWithStats(m,connectivity=8); wide=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)),borderType=cv2.BORDER_CONSTANT,borderValue=0); core=cv2.erode(m,np.ones((5,5),'u1'),borderType=cv2.BORDER_CONSTANT,borderValue=0); P_=d['pos'][d['tri']].mean(1); b=(P_[:,0]<-1.55)&(abs(P_[:,2]+.55)<.95)&(P_[:,1]>.53)&(P_[:,1]<1.12); c=uv.mean(1)[b].astype(int); SKIP.update(l[c[:,1].clip(0,N-1),c[:,0].clip(0,N-1)].tolist()); SKIP.discard(0); print('mảnh',n); return l,st,(m>0)&((wide==0)|(core==0)),m>0
LB_=labels()
def calm(a): # làm mịn dải hẹp và mép mảnh, chỉ lấy điểm trong cùng một mảnh
    l,st,thin,cov=LB_; o=a.copy()
    for i in range(1,len(st)):
        x,y,w,h,_=st[i]; q=(slice(y,y+h),slice(x,x+w)); k=l[q]==i; t=thin[q]&k
        if i in SKIP or not t.any(): continue
        c=a[q]; v=np.minimum(c,np.median(c[k],0)*6+1e-3) if k.sum()<4000 else c; W=cv2.GaussianBlur(k.astype('f4'),(0,0),4.5,borderType=cv2.BORDER_CONSTANT); b=cv2.GaussianBlur((v*k[...,None]).astype('f4'),(0,0),4.5,borderType=cv2.BORDER_CONSTANT)/np.maximum(W,1e-6)[...,None]; o[q][t]=b[t]
    o[~cov]=0; return fill(o)
for g in G:
    a=np.load(O+f'a_{g}.npy')[...,:3].astype('f4').copy(); a=calm(np.nan_to_num(a)); r=oidn_run(np.ascontiguousarray(a)); 
    if r is None: r=cv2.bilateralFilter(np.sqrt(a),7,.12,2.5)**2
    L[g]=calm(r)
t=dict(lamp=tint(np.load(O+'v_lamp.npy')),led=tint(np.load(O+'v_led.npy'))); print('sắc',t)
def save2(a,n): b=(np.clip(a,0,1)[::-1]*255+.5).astype('u1'); Image.fromarray(np.concatenate([b[...,0],b[...,1]])).save(TX+n+'-2.webp',quality=94,method=6) # hai đèn: hai lớp xám xếp chồng
def save(a,n,q=90,ll=False): Image.fromarray((np.clip(a,0,1)[::-1]*255+.5).astype('u1')).save(TX+n+'.webp',quality=q,method=6,lossless=ll); print(n,os.path.getsize(TX+n+'.webp')//1024,'KB')
save(enc(L['day'],RNG['day']),'sang-ngay',92); save(enc4(L['night'],ATL['night']),'sang-dem',95); z=np.stack([enc4(L['lamp']@W3,ATL['lamp']),enc4(L['led']@W3,ATL['led']),np.zeros(L['day'].shape[:2])],-1); save2(z,'sang-den')
for n,q,s in(('oak',86,None),('floor',86,None),('duvet',88,None),('rug',80,None),('art',88,None),('screen',88,None),('sky_d',86,None),('sky_n',88,None)):
    i=Image.open(f'/root/w/br/tex/{n}.png').convert('RGB')
    if n=='sky_d': a=np.array(i).astype(float); k=np.interp(np.arange(len(a)),[540,600,800],[0,.30,.12])[:,None,None]; i=Image.fromarray((a*(1-k)+np.array([222,236,238])*k).astype('u1'))
    i.save(TX+n+'.webp',quality=q,method=6); print(n,os.path.getsize(TX+n+'.webp')//1024,'KB')
# ---- lưới
WZ0,WZ1=-.33,1.19; DW=(WZ1-WZ0)/3; XK=[(k,'closet') for k in json.load(open(O+'xkeys.json'))]
def split_closet(d,mode): # tách ba cánh tủ và tay nắm thành món riêng, bỏ khối đặc bên trong
    P=d['pos'][d['tri']]; lo=P.min(1); hi=P.max(1); fl=d['key']==[tuple(k) for k in KEYS].index(('flat','static')); k=d['key'].copy(); inz=(lo[:,2]>WZ0-.003)&(hi[:,2]<WZ1+.003)
    for i in range(3):
        z0=WZ0+DW*i; me=fl&(lo[:,2]>z0-.001)&(hi[:,2]<z0+DW+.001)&(hi[:,0]<=1.9226)&(((lo[:,0]>=1.9014)&(lo[:,1]>.07))|((lo[:,0]>1.87)&(hi[:,0]<1.9)&(lo[:,1]>.8)&(hi[:,1]<1.5))); 
        if ('flat',f'wd{i}') not in [tuple(q) for q in KEYS]: KEYS.append(['flat',f'wd{i}'])
        k[me]=[tuple(q) for q in KEYS].index(('flat',f'wd{i}')); print('cánh',mode,i,int(me.sum()))
    body=fl&inz&(lo[:,0]>=1.9199)&(hi[:,1]<2.405)&(hi[:,1]>.0151)&(k==d['key'])
    if mode=='A': print('bỏ khối đặc',int(body.sum())); k[body]=-1
    d['key']=k
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
KEEP={'floor','shell','cap','hall','balcony','door','curtain','sheerL','sheerR','ceil','chair'}
BOX=dict(bed=(-2.5,-.2,-1.44,.34,1.17),ns1=(-2.5,-1.95,-1.95,-1.44,1.2),ns2=(-2.5,-1.95,.34,.9,1.2),plant1=(-2.5,-1.3,-3,-1.96,1.8),plant2=(-2.5,-1.3,1.5,2.45,1.5),plant3=(1.7,2.5,2.3,3,1.3),low=(-1.75,-.2,2.5,3,1.2),mirror=(-.02,.6,2.5,3,1.9),tower=(1.85,2.5,-.68,-.34,2.45),desk=(1.7,2.5,-2.85,-.68,1.38),wardrobe=(1.6,2.5,-.345,1.2,2.45),case=(1.85,2.5,1.2,1.75,2.45))
def items(d,mode): # gán từng khối liền nhau cho món đồ chứa nó, để dời được từng món
    P=d['pos'][d['tri']]; u,inv=np.unique(np.round(d['pos'],4),axis=0,return_inverse=True); inv=inv.ravel(); T=inv[d['tri']]; n,lab=connected_components(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,0]],np.r_[T[:,1],T[:,2]])),shape=(len(u),len(u))),directed=False); lt=lab[T[:,0]]; lo=np.full((n,3),9.); hi=np.full((n,3),-9.); np.minimum.at(lo,lt,P.min(1)); np.maximum.at(hi,lt,P.max(1)); c=((lo+hi)/2)[lt]; k=d['key'].copy(); cnt={}
    for ki,(m,node) in list(enumerate(KEYS)):
        if node in KEEP or '@' in node: continue
        q=d['key']==ki
        if not q.any(): continue
        if m=='t_rug': S={'rug':q}
        elif node.startswith('wd') or node=='closet': S={'wardrobe':q}
        else: S={it:q&(c[:,0]>x0)&(c[:,0]<x1)&(c[:,2]>z0)&(c[:,2]<z1)&(c[:,1]<h) for it,(x0,x1,z0,z1,h) in BOX.items()}
        for it,w in S.items():
            if not w.any(): continue
            if [m,f'{node}@{it}'] not in [list(z) for z in KEYS]: KEYS.append([m,f'{node}@{it}'])
            k[w]=[list(z) for z in KEYS].index([m,f'{node}@{it}']); cnt[it]=cnt.get(it,0)+int(w.sum())
    d['key']=k; print('món',mode,cnt)
SU=np.load(O+'S.npz')
buf=bytearray(); acc=[]; bv=[]; meshes=[]; nodes=[]; tri=0; vt=0
def put(a,typ,ct,norm=False,mm=None,target=34962):
    while len(buf)%4: buf.append(0)
    o=len(buf); st=None
    if target==34962:
        w=a.shape[1]*a.itemsize; p=(4-w%4)%4
        if p: b=np.zeros((len(a),w+p),'u1'); b[:,:w]=np.frombuffer(np.ascontiguousarray(a).tobytes(),'u1').reshape(len(a),w); d=b.tobytes()
        else: d=np.ascontiguousarray(a).tobytes()
        st=w+p
    else: d=a.tobytes()
    buf.extend(d); v=dict(buffer=0,byteOffset=o,byteLength=len(d),target=target); 
    if st: v['byteStride']=st
    bv.append(v); A=dict(bufferView=len(bv)-1,componentType=ct,count=len(a),type=typ)
    if norm: A['normalized']=True
    if mm: A['min'],A['max']=mm
    acc.append(A); return len(acc)-1
for mode in 'AVX':
    d=np.load(O+mode+'.npz'); d={k:d[k] for k in d.files}
    if mode=='X': d['key']=d['key']+len(KEYS); KEYS+=[list(k) for k in XK]
    else: split_closet(d,mode)
    items(d,mode)
    if mode=='A': su=np.zeros((len(d['pos']),2),'f4'); su[d['tri'][SU['sel']].ravel()]=SU['uv']
    if mode!='A':
        vx='v' if mode=='V' else 'x'
        LA=np.concatenate([enc(np.load(O+f'{vx}_day.npy'),RNG['day']),enc(np.load(O+f'{vx}_lamp.npy')@W3,RNG['lamp'])[:,None]],1); LB=np.concatenate([enc(np.load(O+f'{vx}_night.npy'),RNG['night']),enc(np.load(O+f'{vx}_led.npy')@W3,RNG['led'])[:,None]],1)
        k=np.concatenate([d['vi'][:,None],np.round(d['nor']*20).astype(int)],1); _,inv=np.unique(k,axis=0,return_inverse=True); inv=inv.ravel(); c=np.bincount(inv)[:,None]
        for q in(LA,LB): q[:]=np.stack([np.bincount(inv,q[:,i]) for i in range(4)],1)[inv]/c[inv]
    if mode!='A': # làm mịn nhiễu trên đồ cong nhỏ: lấy trung bình các đỉnh sát bên cùng hướng
        from scipy.spatial import cKDTree
        _,u=np.unique(np.concatenate([np.round(d['pos'],4),np.round(d['nor'],1)],1),axis=0,return_index=True); tr=cKDTree(d['pos'][u]); dd,nn=tr.query(d['pos'],18,distance_upper_bound=.035); bad=nn>=len(u); nn=np.where(bad,0,nn); same=(~bad)&((d['nor'][u][nn]*d['nor'][:,None]).sum(-1)>.72)&(np.abs(d['alb'][u][nn]-d['alb'][:,None]).sum(-1)<.02); wt=same*np.exp(-(np.where(bad,1,dd)/.022)**2)+1e-9
        for q in(LA,LB): q[:]=(q[u][nn]*wt[...,None]).sum(1)/wt.sum(1)[:,None]
    if mode=='V': # tranh nhỏ: góc bị khung che nên lấy ánh sáng của mặt khung và đồ quanh đó
        from scipy.spatial import cKDTree
        kk=np.zeros(len(d['pos']),int); kk[d['tri'].ravel()]=np.repeat(d['key'],3); ar=np.isin(kk,[i for i,k in enumerate(KEYS) if k[0]=='t_art']); src=np.where(~ar&(LA.sum(1)>.05))[0]; tr=cKDTree(d['pos'][src])
        for i in np.where(ar)[0]: q=src[tr.query(d['pos'][i],60)[1]]; q=q[(d['nor'][q]*d['nor'][i]).sum(1)>.6]; q=q if len(q)>4 else src[tr.query(d['pos'][i],60)[1]]; LA[i]=np.percentile(LA[q],80,0); LB[i]=np.percentile(LB[q],80,0)
    for ki,(m,node) in enumerate(KEYS):
        T=d['tri'][d['key']==ki]
        if not len(T): continue
        if m=='t_duvet': T=T[d['pos'][T][...,1].min(1)>.21]
        l,ix=np.unique(T.ravel(),return_inverse=True); ix=ix.ravel(); p=d['pos'][l].copy(); n=d['nor'][l]; al=enc(d['alb'][l],1.)
        if m=='t_rug': p[:,1]=np.where(p[:,1]>.003,.003+(p[:,1]-.003)*.35,p[:,1])
        if node=='chair' and mode=='A': # vuốt phẳng hai góc trên của lưng ghế
            for i in np.where(p[:,1]>1.17)[0]: nb=np.abs(p[:,1]-p[i,1])<.012; wz=np.abs(p[nb,2]+1.74).max()+1e-6; u=abs(p[i,2]+1.74)/wz; f=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a)))); al[i]=al[i]; p[i,0]-=.045*f(.55,.95,u)*f(1.17,1.255,p[i,1])
        c=(p.min(0)+p.max(0))/2; s=float((p.max(0)-p.min(0)).max()/2)+1e-6; cols=[np.round((p-c)/s*32767).astype('i2'),np.round(n*127).astype('i1'),np.round(al*255).astype('u1')]; names=['POSITION','NORMAL','_ALB']; ty=[('VEC3',5122,True),('VEC3',5120,True),('VEC3',5121,True)]
        if m.startswith('t_') or m=='screen': cols.append(d['UV0'][l].astype('f4')); names.append('TEXCOORD_0'); ty.append(('VEC2',5126,False))
        if mode=='A': cols.append(np.round(np.clip(d['UV1'][l],0,1)*65535).astype('u2')); names.append('TEXCOORD_1'); ty.append(('VEC2',5123,True))
        else:
            for nm,q in(('_LA',LA),('_LB',LB)): cols.append(np.round(q[l]*255).astype('u1')); names.append(nm); ty.append(('VEC4',5121,True))
        if mode=='A' and node in('floor','shell'): cols.append(np.round(np.clip(su[l],0,1)*65535).astype('u2')); names.append('TEXCOORD_2'); ty.append(('VEC2',5123,True))
        raw=np.concatenate([np.frombuffer(np.ascontiguousarray(x).tobytes(),'u1').reshape(len(x),-1) for x in cols],1); _,fi,iv=np.unique(np.ascontiguousarray(raw).view(np.dtype((np.void,raw.shape[1]))).ravel(),return_index=True,return_inverse=True); iv=iv.ravel(); order=np.full(len(fi),-1); seq=iv[ix]; u,first=np.unique(seq,return_index=True); rk=np.argsort(first); order[u[rk]]=np.arange(len(u)); idx=order[seq]; sel=fi[u[rk]]
        F=idx.reshape(-1,3); F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; at={}
        for x,nm,(t_,ct,no) in zip(cols,names,ty): x=x[sel]; at[nm]=put(x,t_,ct,no,(x.min(0).tolist(),x.max(0).tolist()) if nm=='POSITION' else None)
        i=F.ravel(); i=i.astype('u2') if len(sel)<65536 else i.astype('u4'); ii=put(i.reshape(-1),'SCALAR',5123 if i.dtype=='u2' else 5125,target=34963); meshes.append(dict(primitives=[dict(attributes=at,indices=ii)])); nodes.append(dict(mesh=len(meshes)-1,name=f"{m}|{node}|{'A' if mode=='A' else 'V'}",translation=c.tolist(),scale=[s]*3)); tri+=len(F); vt+=len(sel)
while len(buf)%4: buf.append(0)
g=dict(asset=dict(version='2.0',generator='AI 3D Character Studio'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=list(range(len(nodes))),extras=dict(range=RNG,atlas=ATL,tint=t,lamps=meta['lamps']))],nodes=nodes,meshes=meshes,accessors=acc,bufferViews=bv,buffers=[dict(byteLength=len(buf))])
j=json.dumps(g,separators=(',',':')).encode(); j+=b' '*((4-len(j)%4)%4); f=P+'models/phong-ngu.glb'; open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+bytes(buf)); print('lưới',len(nodes),'tam giác',tri,'đỉnh',vt,os.path.getsize(f)//1024,'KB'); print([n['name'] for n in nodes])
