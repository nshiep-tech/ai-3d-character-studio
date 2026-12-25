# Dựng nhân vật anime: lưới VRoid (CC0) + động tác Rocketbox (MIT) chuyển sang bộ xương của nhân vật.
import sys,io,json,struct,os,numpy as np; sys.path.insert(0,'/root/w/an'); from vrmio import G; from PIL import Image,ImageDraw
from scipy.spatial.transform import Rotation as Ro, Slerp
S='/root/w/vrm/vrm-samples/vroid/beta/'; OUT='/root/w/an/anime.glb'
# ================= xương
M={'J_Bip_C_Hips':'Pelvis','J_Bip_C_Spine':'Spine','J_Bip_C_Chest':'Spine1','J_Bip_C_UpperChest':'Spine2','J_Bip_C_Neck':'Neck','J_Bip_C_Head':'Head','J_Adj_L_FaceEye':'LEye','J_Adj_R_FaceEye':'REye'}
for s in 'LR':
    M.update({f'J_Bip_{s}_Shoulder':f'{s} Clavicle',f'J_Bip_{s}_UpperArm':f'{s} UpperArm',f'J_Bip_{s}_LowerArm':f'{s} Forearm',f'J_Bip_{s}_Hand':f'{s} Hand',f'J_Bip_{s}_UpperLeg':f'{s} Thigh',f'J_Bip_{s}_LowerLeg':f'{s} Calf',f'J_Bip_{s}_Foot':f'{s} Foot',f'J_Bip_{s}_ToeBase':f'{s} Toe0'})
    for k,f in enumerate(('Thumb','Index','Middle','Ring','Little')):
        for i in (1,2,3): M[f'J_Bip_{s}_{f}{i}']=f'{s} Finger{k}{"" if i==1 else i-1}'
class V:
    def __init__(s,f):
        s.g=g=G(S+f+'.vrm'); j=g.j; N=j['nodes']; s.par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
        def wp(i): 
            p=np.array(N[i].get('translation',[0,0,0]),float); return p+(wp(s.par[i]) if i in s.par else 0)
        s.wp=[wp(i)*[-1,1,-1] for i in range(len(N))]; s.nm=[n['name'] for n in N]; s.N=N
        s.mesh={}
        for ni,n in enumerate(N):
            if 'mesh' not in n: continue
            me=j['meshes'][n['mesh']]; sk=np.array(j['skins'][n['skin']]['joints'])
            for p in me['primitives']:
                a=p['attributes']; mn=j['materials'][p['material']]['name']; key=(me['name'].split('.')[0],mn)
                s.mesh.setdefault(key,[]).append((p,a,sk,me))
    def part(s,key):
        """gộp các mảnh cùng vật liệu, bỏ đỉnh thừa; trả P,N,UV,J(chỉ số nút),W,I,morph"""
        o=[]; base=0; g=s.g
        for p,a,sk,me in s.mesh[key]:
            I=g.acc(p['indices'])[:,0].astype(int); u,inv=np.unique(I,return_inverse=True)
            P=g.acc(a['POSITION'])[u]*[-1,1,-1]; Nn=g.acc(a['NORMAL'])[u]*[-1,1,-1]; T=g.acc(a['TEXCOORD_0'])[u]; J=sk[g.acc(a['JOINTS_0'])[u].astype(int)]; W=g.acc(a['WEIGHTS_0'])[u].astype(float)
            tn=(me.get('extras') or p.get('extras') or {}).get('targetNames',[]); Mo={tn[k].split('Fcl_')[-1]:g.acc(t['POSITION'])[u]*[-1,1,-1] for k,t in enumerate(p.get('targets',[])) if KEEP(tn[k])}
            o.append((P,Nn,T,J,W,inv+base,Mo)); base+=len(u)
        return [np.concatenate([x[k] for x in o]) for k in range(6)]+[{m:np.concatenate([x[6][m] for x in o]) for m in o[0][6]}]
KM={'ALL_Angry','ALL_Fun','ALL_Joy','ALL_Sorrow','ALL_Surprised','BRW_Angry','BRW_Fun','BRW_Joy','BRW_Sorrow','BRW_Surprised','EYE_Close','EYE_Joy','EYE_Surprised','EYE_Sorrow','MTH_Up','MTH_Down','MTH_Fun','MTH_Joy','MTH_Sorrow','MTH_A','MTH_I','MTH_U','MTH_E','MTH_O'}
KEEP=lambda n: n.split('Fcl_')[-1] in KM
A=V('Sendagaya_Shino'); I0=A.nm.index
# váy dài tới gối: kéo giãn phần dưới hông, xương váy đi theo
HEM=.545; Y0=.875; bot=A.part(('Body','F00_001_01_Bottoms_01_CLOTH')); hem=bot[0][:,1].min(); K=(Y0-HEM)/(Y0-hem); fy=lambda y: np.where(y<Y0,Y0-(Y0-y)*K,y); print('gấu váy gốc',hem,'giãn',K)
P=bot[0]; c=P[:,[0,2]].copy(); d=np.clip((Y0-P[:,1])/(Y0-hem),0,1)[:,None]; P[:,[0,2]]=c*(1+.03*d); P[:,1]=fy(P[:,1])
for i,n in enumerate(A.nm):
    if 'Skirt' in n: A.wp[i]=np.array([A.wp[i][0],float(fy(A.wp[i][1])),A.wp[i][2]])
# ================= khung nút mới
nodes=[]; idx={}
def add(name,wp,par): idx[name]=len(nodes); nodes.append({'n':name,'p':np.array(wp,float),'par':par}); return idx[name]
add('Root',[0,0,0],None)
def new(n): return 'Bip01 '+M[n] if n in M else n
def walk(v,i,par,pre='',filt=lambda n:True,off=np.zeros(3)):
    n=v.nm[i]
    if not filt(n): return
    k=add(pre+new(n),v.wp[i]+off,par); 
    for c in v.N[i].get('children',[]): walk(v,c,k,pre,filt,off)
walk(A,I0('J_Bip_C_Hips'),0,filt=lambda n:not n.startswith('J_Sec') or 'Skirt' in n or 'Bust' not in n)
par0=np.array([-1 if n['par'] is None else n['par'] for n in nodes])
# ================= lưới
parts=[]
def jmap(v,J,pre=''):
    m={}
    for i in np.unique(J):
        n=v.nm[i]; q=i
        while (pre+new(v.nm[q]) if v.nm[q].startswith('Hair') else new(v.nm[q])) not in idx: q=v.par[q]
        m[i]=idx[pre+new(v.nm[q]) if v.nm[q].startswith('Hair') else new(v.nm[q])]
    return np.vectorize(m.get)(J)
def put(name,mat,pt,v=A,pre='',off=0): P,N,T,J,W,I,Mo=pt; parts.append(dict(name=name,mat=mat,P=P+off,N=N,T=T,J=jmap(v,J,pre),W=W,I=I,M=Mo))
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def skirtw(p):  # trọng số váy: phần dưới theo hẳn hai đùi để khi ngồi váy phủ lên đùi
    P=p['P']; n=len(P); up=P[:,1]>.925; P[up]*=[.95,1,.95]; x,y,z=P.T; leg=ss(.905,.80,y); L=ss(-.07,.07,x); th=np.arctan2(np.abs(x),z)/np.pi  # 0 trước, 1 sau
    f=np.clip(1-th*2,0,1); b=np.clip(th*2-1,0,1); sd=1-f-b; lo=ss(.74,.60,y); W=np.zeros((n,len(nodes))); W[:,idx['Bip01 Pelvis']]=1-leg
    for s,k in(('L',L),('R',1-L)):
        for nm,q in(('Front',f),('Side',sd),('Back',b)): W[:,idx[f'J_Sec_{s}_Skirt{nm}']]+=leg*k*q*(1-lo); W[:,idx[f'J_Sec_{s}_Skirt{nm}_end']]+=leg*k*q*lo
    o=np.argsort(-W,1)[:,:4]; p['J']=o; p['W']=np.take_along_axis(W,o,1); lg=np.zeros((n,3)); d=np.clip((.70-y)/(.70-HEM),0,1); lg[:,1]=-.20*np.clip((Y0-y)/(Y0-HEM),0,1)**1.5; lg[:,[0,2]]=P[:,[0,2]]*.06*d[:,None]; p['M']={'long':lg}
F='F00_000_00_'
for n,m in (('Face_00_SKIN','face'),('EyeWhite_00_EYE','eyewhite'),('FaceMouth_00_FACE','mouth'),('EyeIris_00_EYE','iris'),('EyeHighlight_00_EYE','eyehi'),('FaceEyeline_00_FACE','eyeline'),('FaceEyelash_00_FACE','lash'),('FaceBrow_00_FACE','brow')): put(m,m,A.part(('Face',F+n)))
put('body','body',A.part(('Body','F00_001_01_Body_00_SKIN'))); put('tops','tops',A.part(('Body','F00_001_01_Tops_01_CLOTH'))); put('bow','bow',A.part(('Body','F00_001_01_AccessoryNeck_01_CLOTH'))); put('skirt','skirt',bot); skirtw(parts[-1]); put('shoes','shoes',A.part(('Body','F00_001_01_Shoes_01_CLOTH')))
put('hair_long','hairback',A.part(('Body','F00_000_HairBack_00_HAIR'))); put('hair_long','hair',A.part(('Hair001','F00_000_Hair_00_HAIR_01'))); put('clip_long','clip',A.part(('Hair001','F00_000_Hair_00_HAIR_02')))
# tóc khác từ các mẫu CC0 cùng cỡ đầu
EAR=1.66; hj=I0('J_Bip_C_Head'); springs=[]
def spring(v,pre=''):
    sa=v.g.j['extensions']['VRM']['secondaryAnimation']; cg=[]
    for c in sa['colliderGroups']:
        q=c['node']
        while new(v.nm[q]) not in idx: q=v.par[q]
        cg.append([[nodes[idx[new(v.nm[q])]]['n'],[-k['offset']['x'],k['offset']['y'],k['offset']['z']],k['radius']] for k in c['colliders']])
    R=[]
    for b in sa['boneGroups']:
        for r in b['bones']:
            n=v.nm[r]; nn=(pre+n) if n.startswith('Hair') else n
            if nn not in idx or 'Bust' in n: continue
            R.append(dict(root=nn,stiff=b['stiffiness'],drag=b['dragForce'],grav=b['gravityPower'],r=b['hitRadius'],col=b['colliderGroups']))
    springs.append(dict(set=pre or 'long',colliders=cg,roots=R))
spring(A)
for f,pre in (('Darkness_Shibu','bob_'),('HairSample_Female','twin_')):
    v=V(f); off=A.wp[hj]-v.wp[v.nm.index('J_Bip_C_Head')]; h=v.nm.index('J_Bip_C_Head'); print(f,'lệch đầu',off,[(k,sum(len(v.g.acc(p['indices']))//3 for p,*_ in x)) for k,x in v.mesh.items() if 'Hair' in k[1] or 'HAIR' in k[1]])
    for c in v.N[h].get('children',[]):
        if v.nm[c].startswith('Hair'): walk(v,c,idx['Bip01 Head'],pre,off=off)
    for k in v.mesh:
        if 'HAIR' not in k[1]: continue
        nm='clip' if k[1].endswith(('02','03')) else 'hairback' if 'Back' in k[1] else 'hair'; 
        if nm=='clip' and pre=='twin_': continue
        pt=v.part(k)
        if pre=='twin_': # bỏ tai mèo: các mảnh rời nhô cao hơn đỉnh đầu
            from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
            u,iv=np.unique(np.round(pt[0],5),axis=0,return_inverse=True); iv=iv.ravel(); I=iv[pt[5]].reshape(-1,3); n_,lb=cc(coo_matrix((np.ones(len(I)*2),(np.r_[I[:,0],I[:,1]],np.r_[I[:,1],I[:,2]])),(len(u),len(u)))); top=np.array([u[lb==c][:,1].max() for c in range(n_)]); bx=np.array([np.abs(u[lb==c][:,0]).mean() for c in range(n_)]); cnt=np.bincount(lb); print('mảnh tóc',[(round(t,3),round(b,3),c) for t,b,c in sorted(zip(top,bx,cnt),reverse=True)[:14]])
            bad=(top>EAR)&(bx>.05); pt[5]=pt[5].reshape(-1,3)[~bad[lb[I[:,0]]]].ravel()
        put(('clip_' if nm=='clip' else 'hair_')+pre[:-1],nm,pt,v,pre,off)
    spring(v,pre)
# ================= ảnh bề mặt
def T(i,pre='Senda'): 
    import glob; return Image.open(glob.glob(f'/root/w/an/tex/{pre}_{i}_*.png')[0]).convert('RGBA')
tex={}
def keep(n,im,size,q=88): b=io.BytesIO(); im.resize(size,Image.LANCZOS).save(b,'WEBP',quality=q,method=6,exact=True); tex[n]=b.getvalue()
def bleed(im):  # lấp màu dưới vùng trong suốt để rìa không bị viền sẫm
    a=np.array(im).astype(np.float32); import cv2; m=(a[...,3]<8).astype(np.uint8); rgb=cv2.inpaint(a[...,:3].astype(np.uint8),m,3,cv2.INPAINT_TELEA) if m.mean()<.9 else a[...,:3]; a[...,:3]=rgb; return Image.fromarray(a.astype(np.uint8))
# quần bảo hộ sẫm màu dưới váy: tô các tam giác quanh hông và nửa trên đùi
body=T(15); bp=next(p for p in parts if p['name']=='body'); dr=ImageDraw.Draw(body); W0,H0=body.size; tri=bp['I'].reshape(-1,3); y=bp['P'][:,1]; x=np.abs(bp['P'][:,0]); sel=(y[tri]<1.03).all(1)&(y[tri]>.66).all(1)&(x[tri]<.25).all(1)
for t in tri[sel]: dr.polygon([tuple(q) for q in bp['T'][t]*[W0,H0]],fill=(34,38,52,255),outline=(34,38,52,255),width=3)
keep('body',body,(1024,1024)); keep('face',T(11),(1024,1024),92); keep('eyewhite',T(4),(512,256)); keep('mouth',T(0),(256,256)); keep('iris',T(9),(1024,512),94); keep('eyehi',T(10),(512,256)); keep('eyeline',T(5),(1024,256),92); keep('lash',T(7),(1024,256),92); keep('brow',T(8),(1024,256),92); keep('shoes',T(21),(512,512)); keep('hairback',T(22),(512,512)); keep('hair',T(25),(256,512),90); keep('hairspe',T(27),(256,512))
g=np.array(T(19)).astype(float); L=g[...,:3]@[.3,.59,.11]; g[...,:3]=np.clip(L/np.percentile(L,97),0,1)[...,None]*255; keep('bow',Image.fromarray(g.astype(np.uint8)),(256,256)); keep('clip',T(28),(128,256))
t=np.array(T(17)).astype(float); L=t[...,:3]@[.3,.59,.11]; H=t.shape[0]; vest=np.zeros(t.shape[:2],bool); vest[int(.365*H):]=True; sat=(t[...,2]-t[...,0]); br=L>118; collar=np.zeros_like(vest); collar[:int(.55*H),int(.40*H):int(.60*H)]=True; vest&=~(collar&(br|(sat>95)))
sh=t.copy(); g2=np.clip(L/np.percentile(L[vest&(t[...,3]>200)],90),0,1.6)*150; sh[vest,:3]=g2[vest][:,None]; w=~vest; sh[w,:3]=np.clip(.55*t[w,:3]+.45*L[w][:,None]*1.0+14,0,255); bl=w&(sat>70)&(t[...,3]>200); sh[bl,:3]=.35*sh[bl,:3]+.65*np.array([196,198,216]); sh[...,3]=t[...,3]; keep('tops',Image.fromarray(sh.astype(np.uint8)),(1024,1024),90)
mk=Image.fromarray((vest*255).astype(np.uint8)).resize((512,512),Image.BILINEAR); b=io.BytesIO(); Image.merge('RGB',(mk,mk,mk)).save(b,'WEBP',quality=80); tex['topmask']=b.getvalue()
s=np.array(T(20)).astype(float); L=s[...,:3]@[.3,.59,.11]; opa=s[...,3]>200; L=np.clip(L/np.percentile(L[opa],80),0,1.5)*170; h,w=L.shape; yy,xx=np.mgrid[0:h,0:w]
top=.32*h; ln=np.zeros((h,w)); 
body0=yy>top
for per,wd,am,ph in ((w/16,3.2,.55,0),(w/16,1.4,.3,.22),): 
    dd=np.abs(((xx/per+ph)%1)-.5)*per; ln=np.maximum(ln,am*np.clip(wd-dd+.5,0,1))
for per,wd,am,ph in ((h*.68/4,3.0,.55,0),(h*.68/4,1.3,.3,.22)):
    dd=np.abs((((yy-top)/per+ph)%1)-.5)*per; ln=np.maximum(ln,am*np.clip(wd*.55-dd+.5,0,1))
ln=np.where(body0,ln,0); o=np.stack([L,ln*255,L*0,np.where(yy>.30*h,s[...,3],0)],-1); keep('skirt',Image.fromarray(np.clip(o,0,255).astype(np.uint8)),(1024,512),94)
# ================= động tác
import clips; anims=clips.build(nodes,idx,par0)
# váy khi ngồi: hình dạng phủ lên hai đùi, đưa ngược qua ma trận da thành một biến hình "sit"
def sitshape():
    t_,L,hip,bn=anims['SitDesk']; Wq=[None]*len(nodes); Wp=[None]*len(nodes)
    for i,n in enumerate(nodes):
        p=n['par']; l=Ro.from_quat(L[0,bn.index(n['n'])]) if n['n'] in bn else Ro.identity()
        if p is None: Wq[i]=l; Wp[i]=n['p']; continue
        Wq[i]=Wq[p]*l; Wp[i]=Wp[p]+Wq[p].apply(n['p']-nodes[p]['p'])
        if n['n']=='Bip01 Pelvis': Wp[i]=hip[0]
    p=next(q for q in parts if q['name']=='skirt'); P=p['P']; n=len(P); Mx=np.zeros((n,3,3)); q=np.zeros((n,3))
    for k in range(4):
        for i in range(n):
            j=p['J'][i,k]; w=p['W'][i,k]
            if w>0: m=Wq[j].as_matrix(); Mx[i]+=w*m; q[i]+=w*(m@(P[i]-nodes[j]['p'])+Wp[j])
    g=lambda b:Wp[idx['Bip01 '+b]]; A=[g('L Thigh'),g('R Thigh')]; Kk=[g('L Calf'),g('R Calf')]; s_=np.clip((.93-P[:,1])/(.93-HEM),0,1); th=np.arctan2(np.abs(P[:,0]),P[:,2]-0)/np.pi; sg=np.where(P[:,0]>=0,1,-1); LEN=.385
    D=q.copy(); a0=(A[0]+A[1])/2; k0=(Kk[0]+Kk[1])/2; ax=(k0-a0)/np.linalg.norm(k0-a0); half0=abs(A[0][0]-A[1][0])/2; half1=abs(Kk[0][0]-Kk[1][0])/2
    for i in range(n):
        u=s_[i]*LEN+.02; c=a0+ax*u; f=min(1,u/.36); r=.092*(1-f)+.068*f; hw=(half0*(1-f)+half1*f)+r+.012; ph=min(1,th[i]*2) if th[i]<=.5 else 1-min(1,(th[i]-.5)*2); topy=c[1]+r+.012; boty=c[1]-r-.006
        e=ph*1.0; xx=sg[i]*hw*np.sin(min(1,e/.8)*np.pi/2); mid=c[1]+.0
        if th[i]<=.5: yy=mid+(topy-mid)*np.cos(max(0,(e-.55)/.45)*np.pi/2)
        else: yy=mid+(boty-mid)*np.cos(max(0,(e-.55)/.45)*np.pi/2)
        w=ss(.10,.42,s_[i]); D[i]=q[i]*(1-w)+np.array([a0[0]*0+xx+(c[0]),yy,c[2]])*w
    d=np.linalg.solve(Mx+np.eye(3)*1e-4,(D-q)[...,None])[...,0]; print('váy ngồi: lệch tối đa',np.abs(d).max()); p['M']['sit']=np.clip(d,-.4,.4)
sitshape()
# ================= ghi GLB
B=bytearray(); BV=[]; AC=[]
def view(b,tgt=None):
    while len(B)%4: B.append(0)
    v={'buffer':0,'byteOffset':len(B),'byteLength':len(b)}; 
    if tgt: v['target']=tgt
    B.extend(b); BV.append(v); return len(BV)-1
CTI={np.dtype(np.float32):5126,np.dtype(np.uint16):5123,np.dtype(np.uint8):5121,np.dtype(np.uint32):5125,np.dtype(np.int16):5122,np.dtype(np.int8):5120}
def acc(a,ty,norm=False,mm=False,tgt=None):
    a=np.ascontiguousarray(a); d={'bufferView':view(a.tobytes(),tgt),'componentType':CTI[a.dtype],'count':len(a),'type':ty}
    if norm: d['normalized']=True
    if mm: d['min']=np.atleast_1d(a.min(0)).astype(float).tolist(); d['max']=np.atleast_1d(a.max(0)).astype(float).tolist()
    AC.append(d); return len(AC)-1
J={'asset':{'version':'2.0','generator':'ai-3d-character-studio'},'scene':0,'extensionsUsed':['KHR_mesh_quantization','EXT_texture_webp'],'extensionsRequired':['KHR_mesh_quantization','EXT_texture_webp']}
ND=[{'name':n['n'],'translation':(n['p']-(nodes[n['par']]['p'] if n['par'] is not None else 0)).round(6).tolist()} for n in nodes]
for i,n in enumerate(nodes):
    if n['par'] is not None: ND[n['par']].setdefault('children',[]).append(i)
ibm=np.tile(np.eye(4),(len(nodes),1,1)); ibm[:,3,:3]=-np.array([n['p'] for n in nodes]); J['skins']=[{'joints':list(range(len(nodes))),'inverseBindMatrices':acc(ibm.reshape(-1,16).astype(np.float32),'MAT4'),'skeleton':0}]
mats=[]; tx=[]; im=[]; ME=[]; tris=0
for k,b in tex.items(): im.append({'name':k,'mimeType':'image/webp','bufferView':view(b)}); tx.append({'extensions':{'EXT_texture_webp':{'source':len(im)-1}},'sampler':0})
tk=list(tex)
for p in parts:
    if p['mat'] not in mats: mats.append(p['mat'])
    n=len(p['P']); W=p['W']/p['W'].sum(1,keepdims=True); W8=np.round(W*255).astype(int); W8[np.arange(n),W8.argmax(1)]+=255-W8.sum(1)
    N8=np.zeros((n,4),np.int8); N8[:,:3]=np.round(p['N']/np.maximum(np.linalg.norm(p['N'],axis=1,keepdims=True),1e-9)*127); pad=lambda a:a
    J4=np.where(W8>0,p['J'],0); wide=J4.max()>255
    a={'POSITION':acc(p['P'].astype(np.float32),'VEC3',mm=True,tgt=34962),'NORMAL':acc(N8.astype(np.int8).reshape(-1,4),'VEC3',True),'TEXCOORD_0':acc(p['T'].astype(np.float32),'VEC2'),'JOINTS_0':acc(J4.astype(np.uint16 if wide else np.uint8),'VEC4'),'WEIGHTS_0':acc(W8.astype(np.uint8),'VEC4',True)}
    BV[AC[a['NORMAL']]['bufferView']]['byteStride']=4
    pr={'attributes':a,'indices':acc(p['I'].astype(np.uint16 if n<65536 else np.uint32),'SCALAR',tgt=34963),'material':mats.index(p['mat'])}; tris+=len(p['I'])//3
    me={'name':p['name'],'primitives':[pr]}
    if p['M']:
        tn=sorted(p['M']); pr['targets']=[]
        for t in tn:
            d=p['M'][t]; d16=np.zeros((n,4),np.int16); SC=.1; d16[:,:3]=np.clip(np.round(d/SC*32767),-32767,32767)
            nz=np.where(np.abs(d).max(1)>1e-5)[0]
            if len(nz)==0: nz=np.array([0])
            q=d[nz].astype(np.float32); s={'count':len(nz),'indices':{'bufferView':view(nz.astype(np.uint16).tobytes()),'componentType':5123},'values':{'bufferView':view(q.tobytes())}}
            AC.append({'componentType':5126,'count':n,'type':'VEC3','sparse':s,'min':d.min(0).tolist(),'max':d.max(0).tolist()}); pr['targets'].append({'POSITION':len(AC)-1})
        me['extras']={'targetNames':tn}
    ME.append(me); ND.append({'name':p['name']+'_'+p['mat'],'mesh':len(ME)-1,'skin':0})
AN=[]
for name,(t,rot,hip,bn) in anims.items():
    ti=acc(t.astype(np.float32),'SCALAR',mm=True); sm=[]; ch=[]
    for k,b in enumerate(bn):
        q=rot[:,k]; 
        if np.abs(q-q[0]).max()<2e-4: tt=TI0=acc(np.array([0],np.float32),'SCALAR',mm=True); q=q[:1]
        else: tt=ti
        sm.append({'input':tt,'output':acc(np.round(q*32767).astype(np.int16),'VEC4',True)}); ch.append({'sampler':len(sm)-1,'target':{'node':idx[b],'path':'rotation'}})
    sm.append({'input':ti,'output':acc(hip.astype(np.float32),'VEC3')}); ch.append({'sampler':len(sm)-1,'target':{'node':idx['Bip01 Pelvis'],'path':'translation'}}); AN.append({'name':name,'samplers':sm,'channels':ch})
root=len(ND); ND.append({'name':'Anime','children':[0]+list(range(len(nodes),root)),'extras':{'springs':springs}})
J.update(nodes=ND,scenes=[{'nodes':[root]}],meshes=ME,materials=[{'name':m,'pbrMetallicRoughness':{'metallicFactor':0,'baseColorTexture':{'index':tk.index(m)}}} for m in mats]+[{'name':'_'+m,'pbrMetallicRoughness':{'metallicFactor':0,'baseColorTexture':{'index':tk.index(m)}}} for m in tk if m not in mats],textures=tx,images=im,samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],animations=AN,accessors=AC,bufferViews=BV)
# vật liệu phụ (mặt nạ, ánh tóc) gắn vào một tam giác suy biến để bộ nạp đọc được
z=acc(np.zeros((3,3),np.float32),'VEC3',mm=True); uvz=acc(np.zeros((3,2),np.float32),'VEC2')
for m in [m for m in tk if m not in mats]: ME.append({'name':'_'+m,'primitives':[{'attributes':{'POSITION':z,'TEXCOORD_0':uvz},'material':len(mats)+[q for q in tk if q not in mats].index(m)}]}); ND.append({'name':'_'+m,'mesh':len(ME)-1}); ND[root]['children'].append(len(ND)-1)
while len(B)%4: B.append(0)
J['buffers']=[{'byteLength':len(B)}]; js=json.dumps(J,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4)
open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B))
print('nút',len(nodes),'tam giác',tris,'MB',os.path.getsize(OUT)/1e6,'ảnh',sum(map(len,tex.values()))/1e6,'json',len(js)/1e6,'động tác',len(anims))
