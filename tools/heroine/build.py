# Dựng nhân vật chính theo ảnh mẫu đã duyệt. Khung xương, mặt, tay chân: mẫu VRoid CC0 trong anime.glb; tóc, sơ mi, váy, túi, hoa: dựng ở đây.
# Chạy: python build.py  ->  public/models/nu-chinh.glb
import sys,os,json,struct,io,numpy as np,cv2; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd; from scipy.spatial import cKDTree
from skimage.measure import marching_cubes; import fast_simplification as fs
from glb import Glb; import hair
from hair import ss
SRC=HERE+'/../../public/models/anime.glb'; OUT=HERE+'/../../public/models/nu-chinh.glb'; g=Glb(SRC)
WAIST,HEM,SOCK=1.118,.782,.45   # mét, đo từ hình Turnaround (cao 1,655 m)
# ---------------- khung xương: bỏ xương tóc cũ, thêm xương tóc mới và xương túi
keepn=[i for i,n in enumerate(g.names) if 'mesh' not in g.j['nodes'][i] and 'Hair' not in n and n!='Anime']; nodes=[]; old={}
for i in keepn: old[i]=len(nodes); nodes.append(dict(n=g.names[i],p=g.world(i),par=old.get(g.par.get(i))))
idx={n['n']:i for i,n in enumerate(nodes)}
def bone(n,p,par): idx[n]=len(nodes); nodes.append(dict(n=n,p=np.array(p,float),par=idx[par])); return idx[n]
HX=[]
for n,pts in hair.chains():
    pr='Bip01 Head'; r=[]
    for k,p in enumerate(pts): r.append(bone(f'{n}_{k}',p,pr)); pr=f'{n}_{k}'
    bone(n+'_end',pts[-1]+[0,-.06,0],pr); HX.append(r)
BAG=np.array([-.140,1.004,-.088]); bone('Bag','0' and [-.12,1.34,-.03],'Bip01 Spine2'); bone('Bag_1',BAG+[0,.10,0],'Bag'); bone('Bag_end',BAG-[0,.12,0],'Bag_1')
parts={(d['name'],d['mat']):d for d in (g.part(i) for i in range(len(g.j['meshes']))) if d['I'] is not None}
orig=g.j['skins'][0]['joints']
def up(pt): # chỉ số khớp cũ sang mới; xương bị bỏ thì theo xương cha
    def m(i):
        i=orig[i]
        while i not in old: i=g.par[i]
        return old[i]
    pt['J']=np.vectorize(m)(pt['J']); return pt
out=[]; tex={}
def put(name,mat,P,N,T,I,J,W,M=None): out.append(dict(name=name,mat=mat,P=P,N=N,T=T,I=I,J=J,W=W,M=M or {}))
def normals(P,I):
    N=np.zeros_like(P); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
    for k in range(3): np.add.at(N,I[:,k],f)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def rgb(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
# ---------------- mặt: mắt to và cao hơn, cằm ngắn và mềm hơn; biến hình đi theo cùng phép nắn
import nghieng; EYE=np.array([.0415,1.477])
fp=parts[('face','face')]['P']; q=(np.abs(fp[:,0])<.008)&(fp[:,1]>1.40)&(fp[:,1]<1.47); NOSE=fp[q][fp[q][:,2].argmax(),1]; print('chóp mũi',NOSE)
# số đo từ lưới 1 cm trên ảnh mẫu (tính từ cằm): miệng 2,9; mũi 5,0; mắt 8,2; đỉnh tóc 24,6; đầu nhỏ lại 7%
CROWN,CHIN=1.655,1.390
# viền mặt nhìn thẳng: bề rộng theo độ cao trên cằm kéo về một đường cong lồi liền, không gãy khúc ở hàm
VIEN=None
def vien(h,z):
    if VIEN is None: return np.ones(len(h))
    hs,k=VIEN; return 1+(np.interp(h,hs,k)-1)*np.maximum(ss(-.012,.006,z),ss(.046,.030,h))
def head(Q):
    R=Q.copy(); R[:,0]*=.915; R[:,1]=CROWN+(Q[:,1]-CROWN)*.935; R[:,2]=.01+(Q[:,2]-.01)*.94; c=CROWN+(CHIN-CROWN)*.935; h=R[:,1]-c; dy=np.interp(h,[-.01,0,.019,.042,.060,.079,.105,.135],[0,.0,.0100,.0150,.0130,.0125,.0100,0]); g_=ss(.040,.066,h); f=ss(.0,.05,Q[:,2])*(g_+(1-g_)*ss(.048,.024,np.abs(R[:,0]))*ss(.050,.085,Q[:,2])); a_=np.abs(R[:,0]); R[:,0]=np.sign(R[:,0])*np.where(a_>.076,.076+(a_-.076)*.72,a_); R[:,1]+=dy*f; h=R[:,1]-c; R[:,0]*=vien(h,Q[:,2]); R[:,2]-=.33*np.maximum(np.abs(R[:,0])-.011,0)*ss(-.005,.045,R[:,2])*ss(1.418,1.468,R[:,1]); return R # mắt và má lùi về sau như hình nghiêng của ảnh mẫu
def warp(P):
    Q=P.copy(); s=np.sign(P[:,0]); x=np.abs(P[:,0]); y=P[:,1]; d=np.hypot((x-EYE[0])/.040,(y-EYE[1])/.034); k=1-ss(.62,1.5,d); front=ss(.02,.05,P[:,2])
    k=k*front; Q[:,1]=y+k*(y-EYE[1])*.33; x2=x+k*(.0045+(x-EYE[0])*.10)
    c=ss(1.445,1.385,y)*front; Q[:,1]+=c*.0100; x2=x2*(1+.085*ss(1.45,1.41,y)*ss(1.383,1.40,y)*front); Q[:,0]=s*x2; Q[:,2]-=(.0030*np.exp(-(P[:,0]/.011)**2-((y-NOSE)/.013)**2)+.0042*np.exp(-(P[:,0]/.026)**2-((y-NOSE+.024)/.011)**2))*front; return head(Q)
from scipy.interpolate import PchipInterpolator
d_=up(parts[('face','face')]); F0=warp(d_['P']); I0=d_['I'].reshape(-1,3); c_=CROWN+(CHIN-CROWN)*.935; hs=F0[:,1].min()-c_+np.arange(.0012,.094,.002)
def rong(y): # nửa bề rộng mặt (không kể tai) tại một lát cắt ngang
    t=F0[I0]; o=[]
    for a,b in ((0,1),(1,2),(2,0)): p,q=t[:,a],t[:,b]; m=(p[:,1]>y)!=(q[:,1]>y); o.append(p[m]+(q[m]-p[m])*((y-p[m,1])/(q[m,1]-p[m,1]))[:,None])
    o=np.concatenate(o); return np.abs(o[o[:,2]>-.003][:,0]).max()
W0=np.array([rong(c_+t) for t in hs]); T_=PchipInterpolator(np.array([0,2,5,9,15,22,31,41,51,61,76,100])/1000,np.array([0,10.5,20,28.5,38.5,47,56,63.5,69.5,73.5,75.5,76])/1000)(hs-hs[0]+.0012); print('viền mặt',np.round(W0*1000)[::4],np.round(T_*1000)[::4]); k_=1+(np.clip(T_/W0,.7,1.6)-1)*ss(.090,.070,hs); VIEN=(hs,nd.gaussian_filter1d(k_,.8))
for k in ('face','eyewhite','mouth','iris','eyehi','eyeline','lash','brow'):
    d=up(parts[(k,k)]); P=warp(d['P']); M={n:warp(d['P']+v)-P for n,v in d['M'].items()}
    if k in ('iris','eyehi'):
        for s_ in (P[:,0]>0,P[:,0]<0): c_=(P[s_].max(0)+P[s_].min(0))/2; x0_=np.abs(P[s_][:,0]); P[s_]=c_+(P[s_]-c_)*[1.24,1.20,1]; P[s_,2]-=.33*(np.abs(P[s_][:,0])-x0_)+.0012
    if k=='mouth': t_=d['T']; w_=(t_[:,0]<.36)&(t_[:,1]<.5); P[w_&(t_[:,1]<.25)]=[0,1.4505,.060]+(P[w_&(t_[:,1]<.25)]-[0,1.4505,.066])*[.70,.55,.9]; lo_=w_&(t_[:,1]>.25); P[lo_]=[0,1.4405,.052]+(P[lo_]-[0,1.443,.067])*.35 # răng trên lộ một vệt khi cười, răng dưới khuất như ảnh mẫu
    M['NGHIENG']=nghieng.mat(P,k); M|=nghieng.trong(P) if k in ('iris','eyehi') else {'NG_K':np.stack([np.sign(P[:,0])*.0025,P[:,0]*0,P[:,0]*0+.0035],-1)} if k in ('lash','eyeline') else {}; put(k,k,P,d['N'],d['T'],d['I'],d['J'],d['W'],M)
# ---------------- thân
B=up(parts[('body','body')]); P0=B['P'].copy(); q=ss(1.345,1.385,P0[:,1])*ss(.07,.05,np.abs(P0[:,0])); P1=P0.copy(); P1[:,1]+=.016*q; P1[:,0]*=1-.15*q; P1[:,2]=.005+(P1[:,2]-.005)*(1-.12*q); hb=(ss(1.385,1.42,P0[:,1])*(np.abs(P0[:,0])<.16))[:,None]; B['P']=P1*(1-hb)+head(P0)*hb # cổ mảnh hơn; phần đầu trong lưới thân co cùng mặt
y_=B['P'][:,1]; x_=np.abs(B['P'][:,0]); q=np.exp(-((y_-1.225)/.045)**2)*ss(.13,.09,x_)*ss(.055,.085,B['P'][:,2]); B['P'][:,2]-=q*(B['P'][:,2]-.070)*.42; y_,x_=B['P'][:,1],np.abs(B['P'][:,0]); sx=np.interp(y_,[.80,.95,1.03,1.118,1.19,1.25,1.31],[1,.95,.86,.775,.80,.86,1]); sz=np.interp(y_,[.88,1.03,1.118,1.2,1.27],[1,.93,.88,.93,1]); tor=ss(.16,.12,x_)*(y_<1.32); B['P'][:,0]*=1+(sx-1)*tor; B['P'][:,2]*=1+(sz-1)*tor; x_=np.abs(B['P'][:,0]); hid=(y_>1.135)&(y_<np.where(x_<.075,1.295,1.33))&(x_<.185); put('body','body',B['P'],B['N'],B['T'],B['I'][~hid[B['I']].all(1)],B['J'],B['W']); sh=up(parts[('shoes','shoes')]); put('shoes','shoes',sh['P'],sh['N'],sh['T'],sh['I'],sh['J'],sh['W'])
W_=np.zeros((len(B['P']),len(nodes))); 
for k in range(4): np.add.at(W_,(np.arange(len(W_)),B['J'][:,k]),B['W'][:,k])
btree=cKDTree(B['P'])
def skin(P,k=8,mask=None): # trọng số da lấy từ thân, trung bình có trọng số cho mượt
    d,i=btree.query(P,k); w=1/(d+.004)**2; w/=w.sum(1,keepdims=True); W=np.einsum('nk,nkj->nj',w,W_[i]); return top4(W)
def top4(W): J=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,J,1); return J,w/w.sum(1,keepdims=True)
# ---------------- sơ mi: khối thân được bọc thêm một lớp vải, thắt ở eo, tay áo loe
vx=.0025; lo=np.array([-.30,WAIST-.05,-.16]); hi=np.array([.30,1.40,.18]); G=np.ceil((hi-lo)/vx).astype(int); occ=np.zeros(G,bool); P,I=B['P'],B['I']
for j in range(G[1]):
    y=lo[1]+(j+.5)*vx+1e-5; t=P[I]; s=t[:,:,1]>y; c=s.sum(1); sel=t[(c>0)&(c<3)]; sg=s[(c>0)&(c<3)]; im=np.zeros((G[2],G[0]),np.uint8); seg=[]
    for tr,q in zip(sel,sg):
        a=[]
        for e in ((0,1),(1,2),(2,0)):
            if q[e[0]]!=q[e[1]]: k=(y-tr[e[0],1])/(tr[e[1],1]-tr[e[0],1]); a.append(tr[e[0]]+(tr[e[1]]-tr[e[0]])*k)
        if len(a)==2: seg.append(a)
    for a,b in seg: cv2.line(im,*[tuple(int(v) for v in np.round((q[[0,2]]-lo[[0,2]])/vx)) for q in (a,b)],1,1)
    im=cv2.morphologyEx(im,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); ff=np.pad(im,1); cv2.floodFill(ff,None,(0,0),2); fill=(ff[1:-1,1:-1]!=2); 
    ed=np.abs(np.arange(G[0])*vx+lo[0])>.29; fill|=False; occ[:,j,:]=fill.T
sd=nd.distance_transform_edt(~occ)*vx-nd.distance_transform_edt(occ)*vx; sd=nd.gaussian_filter(sd,3.2)
X,Y,Z=np.meshgrid(*[lo[k]+np.arange(G[k])*vx for k in range(3)],indexing='ij'); ax=np.abs(X); arm=ss(.115,.165,ax)
fold=.0016*np.sin(np.arctan2(X,Z)*9+Y*40)*ss(1.22,1.13,Y)
off=.0085+.0065*np.exp(-((Y-1.165)/.028)**2)-.006*ss(1.145,WAIST-.004,Y)+fold; off=off*(1-arm)+arm*(.009+.011*ss(.13,.24,ax)); under=ss(.02,-.02,Y-1.27)*arm*.006
F=sd-off-under
F=np.maximum(F,(ax-.226)); F=np.maximum(F,WAIST-.009-Y); neck=np.hypot(X/.062,(Z+.004)/.062); F=np.maximum(F,-(np.minimum(1.6,neck)-1)*-.05 if False else F); F=np.maximum(F,.0-(np.sqrt((X/1.0)**2+((Z-.008))**2+((Y-1.385)*1.15)**2)-.066)) # cổ khoét tròn
V,Fc,_,_=marching_cubes(F,0); V=V*vx+lo; Fc=Fc[:,::-1]; V=V.astype(np.float32)
# bỏ mặt phẳng bịt ở tay áo, eo, cổ
c=V[Fc].mean(1); nn=np.cross(V[Fc][:,1]-V[Fc][:,0],V[Fc][:,2]-V[Fc][:,0]); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
out_=(c*[0,0,0]); cap=(np.abs(c[:,0])>.2235)&(np.abs(nn[:,0])>.8)|(c[:,1]<WAIST-.0065)&(np.abs(nn[:,1])>.8)|(np.sqrt(c[:,0]**2+(c[:,2]-.008)**2+((c[:,1]-1.385)*1.15)**2)<.0672); Fc=Fc[~cap]
u,iv=np.unique(Fc,return_inverse=True); V=V[u]; Fc=iv.reshape(-1,3); V,Fc=fs.simplify(V,Fc.astype(np.int32),target_count=5200); V=V.astype(float); Fc=Fc.astype(int); N=normals(V,Fc)
if (N*(V-[0,1.25,0])).sum(1).mean()<0: Fc=Fc[:,::-1]; N=-N
J,W=skin(V)
# ảnh sơ mi: nửa trái là mặt trước, nửa phải là mặt sau
fn=N[Fc].mean(1)[:,2]>=0; uvf=lambda p,fr: np.stack([(.25 if fr else .75)+p[:,0]*.80*(1 if fr else -1),(1.41-p[:,1])/.36],-1)
def split(V,N,J,W,Fc,fn):
    A=[]; b=0; I=[]
    for fr in (True,False): f=Fc[fn==fr]; u,iv=np.unique(f,return_inverse=True); A.append((V[u],N[u],uvf(V[u],fr),J[u],W[u])); I.append(iv.reshape(-1,3)+b); b+=len(u)
    return [np.concatenate([a[k] for a in A]) for k in range(5)]+[np.concatenate(I)]
V,N,T,J,W,Fc=split(V,N,J,W,Fc,fn); shirt=(V,N,T,Fc,J,W)
S=1024; im=Image.new('RGB',(S*2,S),(244,242,253)); dr=ImageDraw.Draw(im); px=lambda x,y,fr=True: ((.25 if fr else .75)*S*2+x*.80*S*2*(1 if fr else -1),(1.41-y)/.36*S)
ln=(176,176,212); so=(222,221,242)
for x in (-.011,.011): dr.line([px(x,1.33),px(x,1.05)],fill=ln,width=3)
for y in np.arange(1.285,1.11,-.036): cx,cy=px(0,y); dr.ellipse([cx-6,cy-6,cx+6,cy+6],fill=(236,236,250),outline=(140,142,186),width=2)
for fr in (True,False):
    for s in (-1,1): dr.line([px(s*.210,1.40,fr),px(s*.210,1.15,fr)],fill=ln,width=3)
soft=Image.new('L',im.size,0); d2=ImageDraw.Draw(soft); r=np.random.default_rng(3)
for fr in (True,False):
    for k in range(26):
        x=r.uniform(-.10,.10); h=r.uniform(.02,.05); a,b=px(x,WAIST-.01,fr),px(x+r.uniform(-.012,.012),WAIST+h,fr); d2.line([a,b],fill=110,width=7)
    for s in (-1,1):
        for q in range(5): d2.line([px(s*.115,1.245+q*.014,fr),px(s*(.075-q*.004),1.225+q*.02,fr)],fill=90,width=8)
for fr in (True,False): # khối thân: tối dần về hai sườn, bóng dưới cổ áo và dưới nách, nếp chéo từ ngực về eo
    for s in (-1,1):
        for q in range(9): d2.line([px(s*(.098-q*.003),1.27,fr),px(s*(.084-q*.003),WAIST,fr)],fill=min(255,150-q*15),width=10)
        for x0,y0,x1,y1,w_ in ((.040,1.235,.062,1.150,9),(.022,1.200,.040,1.135,7),(.058,1.215,.070,1.165,8)): d2.line([px(s*x0,y0,fr),px(s*x1,y1,fr)],fill=80,width=w_)
        for x0,y0,x1,y1 in ((.135,1.345,.165,1.275),(.160,1.352,.200,1.285),(.190,1.350,.215,1.300)): d2.line([px(s*x0,y0,fr),px(s*x1,y1,fr)],fill=85,width=9)
    d2.ellipse([px(-.082,1.40,fr)[0] if fr else px(.082,1.40,fr)[0],px(0,1.40,fr)[1],px(.082,1.40,fr)[0] if fr else px(-.082,1.40,fr)[0],px(0,1.322,fr)[1]],fill=95)
soft=soft.filter(ImageFilter.GaussianBlur(7)); im=Image.composite(Image.new('RGB',im.size,(190,188,226)),im,soft); ImageDraw.Draw(im).rectangle([S*2-110,S-60,S*2,S],fill=(252,251,255)); tex['tops']=(im,(2048,1024),90); tex['topmask']=(Image.new('RGB',(8,8),(0,0,0)),(8,8),80)
# ---------------- cổ áo bẻ
def ribbon(path,wid,thick,uvbox): pass
def quadgrid(A): # A: (n,m,3) -> lưới
    n,m=A.shape[:2]; a=(np.arange(n-1)[:,None]*m+np.arange(m-1)[None]).ravel(); return A.reshape(-1,3),np.concatenate([np.stack([a,a+1,a+m],-1),np.stack([a+1,a+m+1,a+m],-1)])
col=[]
nk=37; th=np.linspace(-1,1,nk)*(np.pi-.16) # 0 ở gáy, hai đầu ở trước cổ
for h,(r,y,dz) in enumerate(((.041,1.386,.0),(.045,1.394,.0),(.0520,1.382,.002),(.058,1.366,.004),(.0625,1.350,.006))):
    f=np.abs(th)/np.pi; tip=ss(.62,.97,f); rr=r+(.004+.009*tip)*(h/4)**1.5; yy=y-.030*f**2-.022*tip*(h/4)**1.3-(.004*np.sin(f*6)); col.append(np.stack([np.sin(th)*rr*(1.03),yy,-np.cos(th)*rr*1.0-.004+dz+.012*f],-1))
CP,CI=quadgrid(np.array(col)); CN=normals(CP,CI)
if (CN*(CP-[0,1.36,0]))[:, [0,2]].sum()<0: CI=CI[:,::-1]; CN=-CN
cJ=np.zeros((len(CP),4),int); cW=np.zeros((len(CP),4)); cJ[:,0]=idx['Bip01 Spine2']; cJ[:,1]=idx['Bip01 Neck']; q=.35*ss(1.35,1.375,CP[:,1]); cW[:,0]=1-q; cW[:,1]=q
CT_=np.tile([[.975,.985]],(len(CP),1)); a=shirt; b=len(a[0]); put('tops','tops',np.r_[a[0],CP],np.r_[a[1],CN],np.r_[a[2],CT_],np.r_[a[3],CI+b],np.r_[a[4],cJ],np.r_[a[5],cW])
# ---------------- nơ đỏ
b=up(parts[('bow','bow')]); P=b['P'].copy(); ctr=np.array([0,1.322,.06]); P=(P-ctr)*[.80,.95,1]+ctr+[0,.004,.012]; P[:,2]+=.010+.16*np.maximum(0,1.316-P[:,1]); put('bow','bow',P,b['N'],b['T'],b['I'],b['J'],b['W'])
# ---------------- váy xếp ly
PL=26; nu=PL*6+1; nv=13; a=np.linspace(-np.pi,np.pi,nu); v=np.linspace(0,1,nv); A=np.zeros((nv,nu,3)); UV=np.zeros((nv,nu,2))
bt=B['P'][np.abs(B['P'][:,0])<.25]
def girth(y): q=B['P'][(np.abs(B['P'][:,1]-y)<.018)&(np.abs(B['P'][:,0])<.2)]; return np.abs(q[:,0]).max(),q[:,2].max(),q[:,2].min()
gx,gf,gb=girth(WAIST); print('eo thân',gx,gf,gb)
for i,t in enumerate(v):
    y=WAIST-.003+(HEM-WAIST+.003)*t; rx=(gx+.011)+(.216-gx-.011)*(1-(1-t)**1.55); zf=(gf+.011)+(.178-gf-.011)*(1-(1-t)**1.6); zb=(gb-.011)+(-.187-gb+.011)*(1-(1-t)**1.8)
    ph=(a/(2*np.pi)*PL)%1; pl=np.where(ph<.80,ph/.80,1-(ph-.80)/.20); am=.0024+.0170*t**.8; k=1+(pl-.5)*am/.15; sx,cz=np.sin(a),np.cos(a); z0=(zf+zb)/2; rz=(zf-zb)/2
    A[i]=np.stack([rx*sx*k,np.full(nu,y)+.003*np.cos(ph*2*np.pi)*t,z0+rz*cz*k],-1); UV[i]=np.stack([(a+np.pi)/(2*np.pi),np.full(nu,t)],-1)
KP,KI=quadgrid(A); KN=normals(KP,KI); KN=KN.reshape(nv,nu,3); m=KN[:,0]+KN[:,-1]; KN[:,0]=KN[:,-1]=m/np.linalg.norm(m,axis=1,keepdims=True); KN=KN.reshape(-1,3)
if (KN*(KP*[1,0,1])).sum()<0: KI=KI[:,::-1]; KN=-KN
x,y,z=KP.T; W=np.zeros((len(KP),len(nodes))); s=(WAIST-y)/(WAIST-HEM); leg=.62*ss(.28,.95,s); Lf=ss(-.07,.07,x); tt=np.arctan2(np.abs(x),z)/np.pi; f=np.clip(1-tt*2,0,1); bk=np.clip(tt*2-1,0,1); sdw=1-f-bk; W[:,idx['Bip01 Spine']]=.0; W[:,idx['Bip01 Pelvis']]=1-leg
wa=ss(.18,0,s)*.5; W[:,idx['Bip01 Spine']]+=(1-leg)*wa; W[:,idx['Bip01 Pelvis']]-=(1-leg)*wa
for sd_,k in (('L',Lf),('R',1-Lf)):
    for nm,qq in (('Front',f),('Side',sdw),('Back',bk)): W[:,idx[f'J_Sec_{sd_}_Skirt{nm}']]+=leg*k*qq
W[:]=0; W[:,idx['Bip01 Pelvis']]=1; J,W4=top4(W) # vải do src/heroine/skirt.js mô phỏng
put('skirt','skirt',KP,KN,UV.reshape(-1,2),KI,J,W4)
SW,SH=2048,1024; yy,xx=np.mgrid[0:SH,0:SW]; ph=(xx/SW*PL)%1; L=.44+.17*np.where(ph<.8,(ph/.8)**1.5,0)-.34*np.exp(-((ph-.87)/.055)**2)-.05*np.exp(-((ph-.03)/.03)**2)-.05*np.exp(-(yy/SH)/.05); G_=np.zeros((SH,SW))
def stripe(d,wd,am): return am*np.clip(wd-np.abs(d)+.5,0,1)
for k in (.18,.52,.84):
    for dd,am in ((-9,.85),(9,.85),(26,.35)): G_=np.maximum(G_,stripe(yy-k*SH-dd,2.6,am))
for dd,am in ((-9,.8),(7,.8)): G_=np.maximum(G_,stripe((((xx/SW*PL/2)%1)-.42)*SW/PL*2-dd,2.3,am))
for k in (.18,.52,.84): G_=np.maximum(G_,.13*(np.abs(yy-k*SH)<30))
G_=np.maximum(G_,.10*(np.abs((((xx/SW*PL/2)%1)-.42)*SW/PL*2)<26))
tex['skirt']=(Image.fromarray(np.clip(np.stack([L*255,G_*255,L*0],-1),0,255).astype(np.uint8)),(2048,1024),93)
# ---------------- phụ kiện: thắt lưng, túi, quai, mèo, hoa; một bảng màu chung
PAL=[('belt','#181f3e'),('bag','#212549'),('bagD','#161d3a'),('edge','#3d4a7c'),('white','#fbeaf0'),('pink','#f7a9b4'),('ink','#241c28'),('gold','#f2a93b'),('metal','#d8c9a0'),('petal','#fdfbff'),('petalD','#d9d3ee'),('bagL','#30366a')]
pim=Image.new('RGB',(len(PAL)*16,16)); 
for k,(n,c) in enumerate(PAL): ImageDraw.Draw(pim).rectangle([k*16,0,k*16+15,15],fill=c)
tex['gear']=(pim,pim.size,100); PU={n:[(k+.5)/len(PAL),.5] for k,(n,_) in enumerate(PAL)}; gear=[]
def rigid(P,I,c,b,N=None): J=np.zeros((len(P),4),int); W=np.zeros((len(P),4)); J[:,0]=idx[b]; W[:,0]=1; gear.append((P,normals(P,I) if N is None else N,np.tile([PU[c]],(len(P),1)),I,J,W))
def ellipsoid(c,r,n=14,m=10):
    t=np.linspace(0,np.pi,m); f=np.linspace(0,2*np.pi,n); P=np.array([[np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)] for a in t for b in f]); _,I=quadgrid(P.reshape(m,n,3)); return P*r+c,I[:,::-1],P/np.maximum(np.linalg.norm(P/np.array(r),axis=1,keepdims=True),1e-9)
def outward(P,I): 
    if (normals(P,I)*(P-P.mean(0))).sum()<0: I=I[:,::-1]
    return P,I
def rbox(c,h,e,n=5): # hộp bo góc
    P=[];I=[];b=0;l=np.linspace(-1,1,n*2)
    for ax in range(3):
        for s in (-1,1):
            u,w=np.meshgrid(l,l,indexing='ij'); q=np.zeros((n*2,n*2,3)); q[...,ax]=s; q[...,(ax+1)%3]=u; q[...,(ax+2)%3]=w; q=q*h; inn=np.clip(q,-(np.array(h)-e),np.array(h)-e); d=q-inn; d/=np.linalg.norm(d,axis=-1,keepdims=True)+1e-9; p,i=quadgrid(inn+d*e); P.append(p+c); I.append((i if s>0 else i[:,::-1])+b); b+=len(p)
    return outward(np.concatenate(P),np.concatenate(I))
def tube(path,rad,flat=1.0,O=None,k=8):
    P=np.array(path,float); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); O=np.tile([[1.,0,0]],(len(P),1)) if O is None else np.array(O,float); O=O-(O*T).sum(1,keepdims=True)*T; O/=np.linalg.norm(O,axis=1,keepdims=True); Q=np.cross(T,O); a=np.linspace(0,2*np.pi,k+1); A=P[:,None]+O[:,None]*(np.cos(a)*rad*flat)[None,:,None]+Q[:,None]*(np.sin(a)*rad)[None,:,None]; V,I=quadgrid(A); return outward(V,I)
# thắt lưng
a=np.linspace(-np.pi,np.pi,49); bw=[]
for dy,e in ((.014,.0125),(.013,.0165),(-.013,.0175),(-.014,.0125)): bw.append(np.stack([(gx+e)*np.sin(a),np.full(49,WAIST+dy),(gf+gb)/2+((gf-gb)/2+e)*np.cos(a)],-1))
P,I=quadgrid(np.array(bw)); N=normals(P,I)
if (N*(P*[1,0,1])).sum()<0: I=I[:,::-1]; N=-N
rigid(P,I,'belt','Bip01 Spine',N); P,I=rbox(np.array([0,WAIST,gf+.0185]),[.013,.0105,.003],.002,3); rigid(P,I,'edge','Bip01 Spine')
# túi đeo vai phải, nằm sau hông
def bagp(P): Q=P.copy(); r=.10; c,s_=np.cos(r),np.sin(r); d=P-BAG; d=np.stack([d[:,0]+d[:,1]*.24-.004,d[:,1],d[:,2]*(1-d[:,1]*1.1)],-1); Q[:,0]=BAG[0]+d[:,0]*c+d[:,2]*s_; Q[:,2]=BAG[2]-d[:,0]*s_+d[:,2]*c; return Q
h=np.array([.029,.096,.100]); X0=-h[0]
for c,hh,e,cl in (([0,0,0],h,.016,'bag'),([X0*.25-.0065,.052,0],[.026,.043,.1025],.010,'bagL')): P,I=rbox(BAG+c,hh,e); rigid(bagp(P),I,cl,'Bag_1')
for zz in (-.052,.052): P,I=rbox(BAG+[X0-.0010,-.030,zz],[.0030,.064,.0075],.002,3); rigid(bagp(P),I,'bagL','Bag_1'); P,I=rbox(BAG+[X0*1.0-.0055,.052,zz],[.0030,.038,.0075],.002,3); rigid(bagp(P),I,'bagL','Bag_1')
P,I=rbox(BAG+[X0-.0040,.008,0],[.0030,.0022,.100],.0015,3); rigid(bagp(P),I,'bagD','Bag_1')
# quai: từ hai đầu túi vòng qua vai phải
def sp(pts,n=30):
    from scipy.interpolate import CubicSpline; pts=np.array(pts,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; return CubicSpline(t,pts)(np.linspace(0,t[-1],n))
path=sp([BAG+[.004,.080,.088],[-.136,1.135,.000],[-.128,1.185,.045],[-.108,1.25,.070],[-.096,1.32,.058],[-.088,1.362,.004],[-.098,1.348,-.050],[-.130,1.27,-.100],[-.150,1.17,-.140],BAG+[.004,.080,-.092]],44); OO=path-[0,1.24,0]; OO[:,0]*=1.2
# đẩy quai ra khỏi áo
st=cKDTree(shirt[0]); 
for _ in range(6): d,i=st.query(path); q=((path-shirt[0][i])*shirt[1][i]).sum(1); path+=shirt[1][i]*np.maximum(0,.0045-q)[:,None]*ss(1.12,1.2,path[:,1])[:,None]; path[1:-1]=.2*path[:-2]+.6*path[1:-1]+.2*path[2:]
d,i=st.query(path); OO=shirt[1][i]; P,I=tube(path,.0068,.26,OO); u=(P[:,1]-1.10)/.16; w1=1-ss(0,1,u); J=np.zeros((len(P),4),int); W=np.zeros((len(P),4)); sJ,sW=skin(P); W5=np.zeros((len(P),len(nodes)))
for k in range(4): np.add.at(W5,(np.arange(len(P)),sJ[:,k]),sW[:,k]*(1-w1))
W5[:,idx['Bip01 R UpperArm']]*=.25; W5[:,idx['Bag_1']]+=w1; J,W=top4(W5); gear.append((P,normals(P,I),np.tile([PU['bagD']],(len(P),1)),I,J,W))
for zz in (-.052,.052): # hai quai xách
    t_=np.linspace(0,np.pi,15); P,I=tube(np.stack([BAG[0]+(.010 if zz>0 else -.010)-.020*np.sin(t_)*(1 if zz<0 else -.2),BAG[1]+.088+.020*np.sin(t_)**.8,BAG[2]+.048*np.cos(t_)],-1),.0042,.8); rigid(bagp(P),I,'bagD','Bag_1')
# móc mèo
K=BAG+[X0-.022,.034,.022]; e=lambda c,r,col,b='Bag_1',**k: rigid(*(lambda q:(bagp(q[0]) if b=='Bag_1' else q[0],q[1]))(ellipsoid(np.array(c),r,**k)),col,b)
e(K,[.0095,.0245,.0285],'white')
for s_ in (-1,1):
    P,I,_=ellipsoid(np.zeros(3),[.0045,.0125,.0095]); k=np.clip(P[:,1]/.0125,0,1); P[:,[0,2]]*=(1-.75*k)[:,None]; P[:,2]+=s_*k*.004; rigid(bagp(P+K+[0,.0215,s_*.0165]),I,'white','Bag_1')
    P=np.array([[-.0046,.0310,s_*.0198],[-.0072,.0205,s_*.0218],[-.0072,.0215,s_*.0130]])+K; rigid(bagp(P),np.array([[0,1,2],[0,2,1]]),'pink','Bag_1')
    e(K+[-.0088,.002,s_*.0098],[.0018,.0036,.0026],'ink',n=9,m=7); e(K+[-.0076,-.006,s_*.0180],[.0018,.0018,.0036],'pink',n=9,m=7)
e(K+[-.0099,-.0045,0],[.0012,.0013,.0020],'ink',n=8,m=6); P,I=tube([K+[0,.022,0],K+[.003,.045,.004],K+[.004,.058,0],K+[.014,.066,0]],.0016); rigid(bagp(P),I,'metal','Bag_1')
# hoa cài tóc bên phải
fc=hair.scalp(-68*hair.D,72*hair.D,.0170); n0=fc-hair.C; n0/=np.linalg.norm(n0); n0=n0*[1,.45,1]+[0,0,.32]; n0/=np.linalg.norm(n0); u0=np.cross([0,1,0],n0); u0/=np.linalg.norm(u0); v0=np.cross(n0,u0)
nh=sum(len(x[0]) for x in gear)
for k in range(5):
    q=k*2*np.pi/5+.12; d=u0*np.sin(q)+v0*np.cos(q); s_=np.cross(n0,d); r=np.linspace(0,1,9); wd=.0070*np.sqrt(np.maximum(0,1-((r-.60)/np.where(r>.60,.40,.66))**2))**np.where(r>.6,1,1.25); A=[]
    for t,wv in zip(r,wd): c=fc+d*(.0028+.0162*t)+n0*(.0045*np.sin(t*2.2)); nt=0; A.append([c-s_*wv,c-s_*wv*.5+n0*.0012,c-d*nt*2+n0*-.0004,c+s_*wv*.5+n0*.0012,c+s_*wv])
    P,I=quadgrid(np.array(A)); N=normals(P,I)
    if (N@n0).mean()<0: I=I[:,::-1]; N=-N
    rigid(P,I,'petal','Bip01 Head',N)
P,I,_=ellipsoid(fc+n0*.0035,[.0052]*3); rigid(P,I,'gold','Bip01 Head')
b=0; o=[[] for _ in range(6)]
for x in gear:
    for k in range(6): o[k].append(x[k]+(b if k==3 else 0))
    b+=len(x[0])
GP=np.concatenate(o[0]); GM=np.zeros_like(GP); GM[nh:]=nghieng.hoa(GP[nh:],fc,n0); put('gear','gear',*[np.concatenate(o[k]) for k in (0,1,2,3,4,5)],{'NGHIENG':GM})
# ---------------- tóc
HP,HN,HT,HI=hair.build(); J,W=hair.weights(HP,HX,idx['Bip01 Head']); put('hair_long','hair',HP,HN,HT,HI,J,W,{'NG_P':nghieng.toc(HP,-1),'NG_T':nghieng.toc(HP,1)})
import mai; c_=mai.atlas(); tex['hair']=(Image.fromarray(c_.astype(np.uint8)),(c_.shape[1],c_.shape[0]),90); tex['hairspe']=(Image.new('RGB',(8,8)),(8,8),85)
# ---------------- ảnh da và mắt
def tone(im,k): a=np.array(im).astype(float); a[...,:3]=np.clip(255-(255-a[...,:3])*k,0,255); return a
bd=g.image('body').resize((1024,1024)); dr=ImageDraw.Draw(bd); tri=B['I']; y=B['P'][:,1]; xs=np.abs(B['P'][:,0]); uvp=B['T']*1024; thigh=(y[tri]<.86).any(1)&(y[tri]>.44).all(1)&(xs[tri]<.25).all(1); src=np.array(bd); kn=(y[tri]<.55).all(1)&(y[tri]>.49).all(1)&(xs[tri]<.25).all(1); q=np.clip(uvp[tri[kn]].mean(1).astype(int),0,1023); SKF=tuple(int(v) for v in np.median(src[q[:,1],q[:,0],:3],0))+(255,); print('da đùi',SKF); 
for t in tri[thigh]: dr.polygon([tuple(q) for q in uvp[t]],fill=SKF,outline=SKF,width=2)
GUARD=Image.new('1',(1024,1024)); d3=ImageDraw.Draw(GUARD)
for t in tri[(y[tri]>.50).any(1)]: d3.polygon([tuple(q) for q in uvp[t]],fill=1)
shorts=(y[tri]>.835).all(1)&(y[tri]<1.05).all(1)&(xs[tri]<.25).all(1)
for t in tri[shorts]: dr.polygon([tuple(q) for q in uvp[t]],fill=(34,38,52,255),outline=(34,38,52,255),width=2)
a=np.array(bd).astype(float); dark=a[...,:3].sum(-1)<330; sk=np.clip(255-(255-a[...,:3])*np.array([.38,.50,.30]),0,255); sock=(a[...,:3].sum(-1)<250)&(a[...,0]>=a[...,2]); a[...,:3]=np.where(dark[...,None],a[...,:3],sk); sock=nd.binary_opening(sock,iterations=2); c0=np.array([41.,32.,47.]); lm=a[...,:3].mean(-1); a[sock,:3]=c0*np.clip(lm[sock]/np.median(lm[sock]),.7,1.2)[:,None]
for t in tri[(y[tri]>.36).any(1)&(y[tri]<.50).any(1)&(xs[tri]<.25).all(1)]: # mép tất cắt đúng theo độ cao
    q=uvp[t]; lo_=np.floor(q.min(0)-2).astype(int).clip(0,1023); hi_=np.ceil(q.max(0)+2).astype(int).clip(0,1023); gx_,gy_=np.meshgrid(np.arange(lo_[0],hi_[0]+1),np.arange(lo_[1],hi_[1]+1)); M_=np.array([q[1]-q[0],q[2]-q[0]]).T
    if abs(np.linalg.det(M_))<1e-6: continue
    bc=np.linalg.solve(M_,np.stack([gx_-q[0,0],gy_-q[0,1]]).reshape(2,-1)); e_=1.5/np.sqrt(abs(np.linalg.det(M_))); ins=(bc[0]>-e_)&(bc[1]>-e_)&(bc.sum(0)<1+e_); yy_=y[t[0]]+bc[0]*(y[t[1]]-y[t[0]])+bc[1]*(y[t[2]]-y[t[0]]); u_,v_=gx_.ravel()[ins],gy_.ravel()[ins]; a[v_,u_,:3]=np.where((yy_[ins]<SOCK)[:,None],c0*np.where(yy_[ins]>SOCK-.012,.82,1)[:,None],np.clip(255-(255-np.array(SKF[:3]))*[.38,.50,.30],0,255))
for t in tri[((y[tri]>.66).any(1)&(y[tri]<.85).any(1)&(xs[tri]<.25).all(1))|((y[tri]>1.33).any(1)&(xs[tri]<.075).all(1))]: # bóng mềm dưới gấu váy và dưới cằm, vẽ sẵn như ảnh mẫu
    q=uvp[t]; lo_=np.floor(q.min(0)-2).astype(int).clip(0,1023); hi_=np.ceil(q.max(0)+2).astype(int).clip(0,1023); gx_,gy_=np.meshgrid(np.arange(lo_[0],hi_[0]+1),np.arange(lo_[1],hi_[1]+1)); M_=np.array([q[1]-q[0],q[2]-q[0]]).T
    if abs(np.linalg.det(M_))<1e-6 or y[t].min()>.85 and y[t].max()<1.33: continue
    bc=np.linalg.solve(M_,np.stack([gx_-q[0,0],gy_-q[0,1]]).reshape(2,-1)); e_=1.5/np.sqrt(abs(np.linalg.det(M_))); ins=(bc[0]>-e_)&(bc[1]>-e_)&(bc.sum(0)<1+e_); yy_=y[t[0]]+bc[0]*(y[t[1]]-y[t[0]])+bc[1]*(y[t[2]]-y[t[0]]); yy_=yy_[ins]; u_,v_=gx_.ravel()[ins],gy_.ravel()[ins]; k=np.where(yy_<1,ss(.715,.765,yy_),ss(1.345,1.375,yy_)*.9)[:,None]; base=np.clip(255-(255-np.array(SKF[:3]))*[.38,.50,.30],0,255); lit=a[v_,u_,:3].sum(-1)>560; a[v_,u_,:3]=np.where(lit[:,None],base*(1-k)+np.array([247,206,204])*k,a[v_,u_,:3])
tex['body']=(Image.fromarray(a.astype(np.uint8)),(1024,1024),90)
f=np.array(g.image('face').resize((1024,1024))).astype(float); f[...,:3]=np.clip(255-(255-f[...,:3])*np.array([.30,.78,.62]),0,255); yy,xx=np.mgrid[0:1024,0:1024]; ear=((yy<155)&((xx<240)|(xx>784)))[...,None]; f0=np.array(g.image('face').resize((1024,1024))).astype(float)[...,:3]; f[...,:3]=np.where(ear,np.clip(255-(255-f0)*[.35,.85,.62],0,255),f[...,:3])
fm=next(o for o in out if o['name']=='face'); from scipy.interpolate import griddata
q_=(fm['P'][:,2]>.02)&(np.abs(fm['P'][:,0])<.085); yh=griddata(fm['T'][q_]*1024,fm['P'][q_,1],(xx,yy),fill_value=0); k=nd.gaussian_filter(.62*ss(1.503,1.545,yh),6)[...,None]; f[...,:3]=f[...,:3]*(1-k)+np.array([246,205,202])*k # bóng mái đổ xuống trán
for cx in (320,700): k=.55*np.exp(-(((xx-cx)/72)**2+((yy-672)/34)**2))[...,None]; f[...,:3]=f[...,:3]*(1-k)+np.array([255,176,176])*k
f[...,:3]*=[1,.972,.982]; tex['face']=(Image.fromarray(f.astype(np.uint8)),(1024,1024),93)
Q=4; W0,H0=1024,512; im=Image.new('RGBA',(W0*2,H0*2),(0,0,0,0)); hiim=Image.new('RGBA',(W0*2,H0*2),(0,0,0,0)); ir=np.array(g.image('iris'))[...,3]>128
for hf in (0,1):
    ys,xs_=np.where(ir[:,hf*512:(hf+1)*512]); x0,x1,y0,y1=[2*q for q in (xs_.min()+hf*512,xs_.max()+hf*512,ys.min(),ys.max())]; cx,cy,rx,ry=(x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2
    yy,xx=np.mgrid[0:H0*2,0:W0*2]; u,w=(xx-cx)/rx,(yy-cy)/ry; d=np.hypot(u,w); t=np.clip((w+1)/2,0,1)[...,None]
    # mống mắt lấy thẳng từ ô Details của ảnh mẫu
    ms=np.array(Image.open(HERE+'/mau/mong-mat.png').convert('RGB').resize((64*12,74*12),Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32); mx=((31.4+u*28.0)*12).astype(np.float32); my=((37.9+w*33.0)*12).astype(np.float32); c=cv2.remap(ms,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    ring=ss(.90,.985,d)[...,None]; c=c*(.52+.40*ss(-.30,.45,w))[...,None]; c=c*(1-ring)+rgb('#231029')*ring
    for a_,b_,ra,rb in ((-.52,-.26,.15,.13),(.42,-.34,.21,.15)): q_=ss(1.12,.88,np.hypot((u-a_)/ra,(w-b_)/rb))[...,None]; c=c*(1-q_)+np.array([255,252,255])*q_
    al=ss(1.0,.975,d); A=np.array(im); m=d<1.05; A[m,:3]=np.clip(c[m],0,255); A[m,3]=al[m]*255; im=Image.fromarray(A)
a=np.array(im); m=a[...,3]==0; a[m,:3]=[60,24,70]; tex['iris']=(Image.fromarray(a),(1024,512),95); tex['eyehi']=(hiim.filter(ImageFilter.GaussianBlur(2)),(1024,512),92)
a=np.array(g.image('eyewhite')).astype(float); a[...,:3]=np.clip(a[...,:3]*[.98,.98,1.03]+3,0,255); tex['eyewhite']=(Image.fromarray(a.astype(np.uint8)),(512,256),90)
def thick(k,n): a=np.array(g.image(k)).copy(); al=nd.grey_dilation(a[...,3],size=(n,1)); a[...,:3]=255; a[...,3]=nd.gaussian_filter(al.astype(float),.6); return Image.fromarray(a)
tex['eyeline']=(thick('eyeline',3),(1024,256),92); tex['lash']=(thick('lash',1),(1024,256),92)
for k,s in (('mouth',(256,256)),('brow',(1024,256)),('shoes',(512,512)),('bow',(256,256))): tex[k]=(g.image(k),s,92)
m_=np.array(tex['mouth'][0]).astype(float); r_=(m_[...,0]>m_[...,1]*1.5)[...,None]; m_[...,:3]=np.where(r_,np.array([228,118,120])+0*m_[...,:3],m_[...,:3]); th_=(m_[...,:3].min(-1)>185)[...,None]; m_[...,:3]=np.where(th_,np.array([250,240,242]),m_[...,:3]); tex['mouth']=(Image.fromarray(m_.astype(np.uint8)),(256,256),92)
# ---------------- lớp tóc trước chiếu từ ảnh mẫu
P,N,U,I,im_=mai.build(); J=np.zeros((len(P),4),int); W=np.zeros((len(P),4)); J[:,0]=idx['Bip01 Head']; W[:,0]=1; put('bang','bang',P,N,U,I,J,W,{'NGHIENG':nghieng.mai_(P)}); tex['bang']=(im_,im_.size,90)
im_=nghieng.tranh()
for n_,b_ in (('bangp',-1),('bangt',1)):
    p_,N,U,I=nghieng.tam(b_,np.concatenate([HP,P+nghieng.mai_(P)])); J=np.zeros((len(p_),4),int); W=np.zeros((len(p_),4)); J[:,0]=idx['Bip01 Head']; W[:,0]=1; put(n_,n_,p_,N,U,I,J,W); tex[n_]=(im_,im_.size,88)
# ---------------- ghi GLB
BB=bytearray(); BV=[]; AC=[]
def view(b,st=None):
    while len(BB)%4: BB.append(0)
    BV.append({'buffer':0,'byteOffset':len(BB),'byteLength':len(b)}); st and BV[-1].update(byteStride=st); BB.extend(b); return len(BV)-1
CTI={np.dtype(k):v for k,v in ((np.float32,5126),(np.uint16,5123),(np.uint8,5121),(np.uint32,5125),(np.int16,5122),(np.int8,5120))}
def acc(a,ty,norm=False,mm=False,st=None):
    a=np.ascontiguousarray(a); d={'bufferView':view(a.tobytes(),st),'componentType':CTI[a.dtype],'count':len(a),'type':ty}
    if norm: d['normalized']=True
    if mm: d['min']=a.min(0).astype(float).tolist(); d['max']=a.max(0).astype(float).tolist()
    AC.append(d); return len(AC)-1
ND=[{'name':n['n'],'translation':(n['p']-(nodes[n['par']]['p'] if n['par'] is not None else 0)).round(6).tolist()} for n in nodes]
for i,n in enumerate(nodes):
    if n['par'] is not None: ND[n['par']].setdefault('children',[]).append(i)
ibm=np.tile(np.eye(4),(len(nodes),1,1)); ibm[:,3,:3]=-np.array([n['p'] for n in nodes]); SK=acc(ibm.reshape(-1,16).astype(np.float32),'MAT4')
IM=[];TX=[];tk=list(tex)
for k,(im,s,q) in tex.items():
    b=io.BytesIO(); (im if im.size==tuple(s) else im.resize(s,Image.LANCZOS)).save(b,'WEBP',quality=q,method=6,exact=True,lossless=(k=='gear')); IM.append({'name':k,'mimeType':'image/webp','bufferView':view(b.getvalue())}); TX.append({'extensions':{'EXT_texture_webp':{'source':len(IM)-1}},'sampler':0})
ME=[]; mats=[]; tris=0
for p in out:
    if p['mat'] not in mats: mats.append(p['mat'])
    n=len(p['P']); W=p['W']/p['W'].sum(1,keepdims=True); W8=np.round(W*255).astype(int); W8[np.arange(n),W8.argmax(1)]+=255-W8.sum(1); N8=np.zeros((n,4),np.int8); N8[:,:3]=np.round(p['N']*127); assert p['I'].max()<n and len(nodes)<256
    pr={'attributes':{'POSITION':acc(p['P'].astype(np.float32),'VEC3',mm=True),'NORMAL':acc(N8,'VEC3',True,st=4),'TEXCOORD_0':acc(p['T'].astype(np.float32),'VEC2'),'JOINTS_0':acc(np.where(W8>0,p['J'],0).astype(np.uint8),'VEC4'),'WEIGHTS_0':acc(W8.astype(np.uint8),'VEC4',True)},'indices':acc(p['I'].ravel().astype(np.uint16 if n<65536 else np.uint32),'SCALAR'),'material':mats.index(p['mat'])}; tris+=len(p['I']); me={'name':p['name'],'primitives':[pr]}
    print(p['name'],p['mat'],n,len(p['I']))
    if p['M']:
        tn=sorted(p['M']); pr['targets']=[]
        for t in tn:
            d=p['M'][t]; nz=np.where(np.abs(d).max(1)>1e-5)[0]; nz=nz if len(nz) else np.array([0]); AC.append({'componentType':5126,'count':n,'type':'VEC3','sparse':{'count':len(nz),'indices':{'bufferView':view(nz.astype(np.uint16).tobytes()),'componentType':5123},'values':{'bufferView':view(d[nz].astype(np.float32).tobytes())}},'min':d.min(0).tolist(),'max':d.max(0).tolist()}); pr['targets'].append({'POSITION':len(AC)-1})
        me['extras']={'targetNames':tn}
    ME.append(me); ND.append({'name':p['name']+'_'+p['mat'],'mesh':len(ME)-1,'skin':0})
AN=[]; cache={}
def cp(i):
    if i in cache: return cache[i]
    a=dict(g.j['accessors'][i]); b,_=g.view(a['bufferView']); w=np.dtype({5126:np.float32,5122:np.int16}[a['componentType']]).itemsize*{'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]*a['count']; of=a.pop('byteOffset',0); a['bufferView']=view(b[of:of+w]); AC.append(a); cache[i]=len(AC)-1; return cache[i]
for a in g.j['animations']:
    sm=[];ch=[]
    for c in a['channels']:
        if c['target']['node'] not in old: continue
        s=a['samplers'][c['sampler']]; sm.append({**s,'input':cp(s['input']),'output':cp(s['output'])}); ch.append({'sampler':len(sm)-1,'target':{'node':old[c['target']['node']],'path':c['target']['path']}})
    AN.append({'name':a['name'],'samplers':sm,'channels':ch})
spr=next(n['extras']['springs'] for n in g.j['nodes'] if n.get('extras',{}).get('springs')); lg=next(s for s in spr if s['set']=='long'); hr=next(r for r in lg['roots'] if 'Hair' in r['root']); print('lò xo tóc cũ',hr)
lg={'set':'long','colliders':lg['colliders'],'roots':[r for r in lg['roots'] if 'Hair' not in r['root']]+[{**hr,'root':f'HairM_{i}_0','stiff':.62,'drag':.42,'grav':.05,'r':.022} for i in range(len(HX))]}
root=len(ND); ND.append({'name':'Anime','children':[i for i,n in enumerate(nodes) if n['par'] is None]+list(range(len(nodes),root)),'extras':{'springs':[lg]}})
z=acc(np.zeros((3,3),np.float32),'VEC3',mm=True); uz=acc(np.zeros((3,2),np.float32),'VEC2'); extra=[m for m in tk if m not in mats]
for k,m in enumerate(extra): ME.append({'name':'_'+m,'primitives':[{'attributes':{'POSITION':z,'TEXCOORD_0':uz},'material':len(mats)+k}]}); ND.append({'name':'_'+m,'mesh':len(ME)-1}); ND[root]['children'].append(len(ND)-1)
Jn={'asset':{'version':'2.0','generator':'ai-3d-character-studio heroine'},'scene':0,'extensionsUsed':['KHR_mesh_quantization','EXT_texture_webp'],'extensionsRequired':['KHR_mesh_quantization','EXT_texture_webp'],'nodes':ND,'scenes':[{'nodes':[root]}],'skins':[{'joints':list(range(len(nodes))),'inverseBindMatrices':SK,'skeleton':0}],'meshes':ME,'materials':[{'name':m,'pbrMetallicRoughness':{'metallicFactor':0,'baseColorTexture':{'index':tk.index(m)}}} for m in mats]+[{'name':'_'+m,'pbrMetallicRoughness':{'metallicFactor':0,'baseColorTexture':{'index':tk.index(m)}}} for m in extra],'textures':TX,'images':IM,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'animations':AN,'accessors':AC,'bufferViews':BV}
while len(BB)%4: BB.append(0)
Jn['buffers']=[{'byteLength':len(BB)}]; js=json.dumps(Jn,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4)
open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(BB))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(BB),0x004E4942)+bytes(BB)); print('xương',len(nodes),'tam giác',tris,'MB',round(os.path.getsize(OUT)/1e6,2))
