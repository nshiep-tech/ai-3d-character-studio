# Nắn mặt và vẽ lại mắt, mày, môi của nữ chính theo bản vẽ mái tóc đã duyệt (ba hướng, 1536x1024, 1 điểm ảnh = 0,68 mm).
# Chạy sau build.py: python guong.py vào.glb ra.glb   (cần numpy, scipy, pillow)
import sys,os,io,json,struct,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import Glb; from PIL import Image,ImageDraw,ImageFilter
from scipy.interpolate import RBFInterpolator,LinearNDInterpolator,PchipInterpolator
IN,OUT=sys.argv[1:3]; g=Glb(IN); j=g.j; S=.00068; CX=277.
assert not j['asset'].get('extras',{}).get('guong'),'tệp này đã nắn rồi, hãy dùng tệp của build.py'
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
ix={m['name']:i for i,m in enumerate(j['meshes'])}; D={n:g.part(ix[n]) for n in ('face','eyewhite','mouth','iris','eyehi','eyeline','lash','brow')}
px=lambda P:CX-np.abs(P[...,0])/S; py=lambda P:406-(P[...,1]-1.411)/S   # mọi phép nắn tính trên nửa mặt bên trái ảnh rồi lấy đối xứng
cat=lambda *c:np.array(c,float)
def curve(pts,n): # đường cong mềm qua các điểm
    p=np.array(pts,float); t=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; f=PchipInterpolator(t,p); return f(np.linspace(0,t[-1],n))
# ---- số đo trên lưới của ảnh mẫu (mắt bên trái ảnh)
LID=[(186,284),(190,277.5),(199,273.5),(214,271.5),(229,272),(237,275.5),(243,287)]       # mép trên lòng mắt, từ đuôi vào đầu mắt
LOW=[(186,284),(190,291.5),(198,299.5),(208,305),(219,307),(231,304.5),(239,297.5),(243,287)]
IRIS=(219.4,287.8,17.4,19.6)                                                              # tâm, nửa rộng, nửa cao
MOUTH=lambda x:363.2-4.0*np.abs((x-CX)/18.5)**2
JAW=PchipInterpolator([250,290,310,330,340,350,360,366,372,378,384,390,396,402,406],[100,94,92,88.5,85,79.5,72.5,67.5,60.5,52.5,43.5,33.5,22.5,10.5,1.6])
# ---- mép hở của mặt: hai mắt và khe miệng
F=D['face']; P=F['P'].copy()
def unpull(P): Q=P.copy(); Q[:,2]+=.28*np.maximum(np.abs(P[:,0])-.011,0)*ss(-.005,.045,P[:,2])*ss(1.418,1.468,P[:,1]); return Q # mắt và má ra trước như hình nghiêng mới
key={}; idx=np.array([key.setdefault(tuple(np.round(p,5)),len(key)) for p in P]); U=np.zeros((len(key),3)); U[idx]=P; C={}
for t in idx[F['I']]:
    for a,b in ((0,1),(1,2),(2,0)): e=tuple(sorted((t[a],t[b]))); C[e]=C.get(e,0)+1
adj={}
for (a,b),c in C.items():
    if c==1: adj.setdefault(a,[]).append(b); adj.setdefault(b,[]).append(a)
seen=set(); loops=[]
for s in adj:
    if s in seen: continue
    st=[s]; L=[]
    while st:
        q=st.pop()
        if q in seen: continue
        seen.add(q); L.append(q); st+=adj[q]
    loops.append(L)
eye=next(L for L in loops if len(L)==24 and U[L][:,0].max()<0); lips=next(L for L in loops if len(L)==32); q=U[eye]; X,Y=px(q),py(q)
o,i_=X.argmin(),X.argmax(); up=Y<np.interp(X,[X[o],X[i_]],[Y[o],Y[i_]])+1e-6; T=np.zeros((len(eye),2))
for m,cv in ((up,LID),(~up,LOW)):
    k=np.where(m|(np.arange(len(eye))==o)|(np.arange(len(eye))==i_))[0]; k=k[np.argsort(X[k])]; d=np.r_[0,np.cumsum(np.hypot(np.diff(X[k]),np.diff(Y[k])))]; c=curve(cv,200); T[k]=np.stack([np.interp(d/d[-1],np.linspace(0,1,200),c[:,a]) for a in (0,1)],1)
H=[(X[a],Y[a],*T[a]) for a in range(len(eye))]; m=U[lips]; mx,my=px(m),py(m); mk=18.5/(CX-mx.min())
for x,y in zip(mx,my): X2=CX+(x-CX)*mk; H.append((x,y,X2,MOUTH(X2)+(y-my.mean())*.3))
mcy=my.mean(); H+=[(x,mcy+6,CX+(x-CX)*.85,MOUTH(CX+(x-CX)*.85)+5.5) for x in (262,270,277)]+[(x,mcy-8,CX+(x-CX)*.9,mcy+1) for x in (262,270,277)]
H+=[(x,y,x,y) for x,y in [(277,318),(270,318),(262,318),(277,290),(262,290),(258,270),(277,265),(277,240),(240,225),(200,225),(165,235),(150,260),(150,300),(165,330),(175,300),(160,280),(200,330),(225,328),(245,328),(205,352),(225,372),(250,388),(277,395),(277,404),(250,360),(232,350),(150,200),(200,190),(277,190)]]
H=np.array(H); M=H[H[:,0]<276.5].copy(); M[:,0]=554-M[:,0]; M[:,2]=554-M[:,2]; H=np.r_[H,M]; _,k=np.unique(np.round(H[:,:2],2),axis=0,return_index=True); H=H[k]; RB=RBFInterpolator(H[:,:2],H[:,2:]-H[:,:2],kernel='thin_plate_spline',smoothing=.5)
P1=unpull(P); fr=(P1[:,2]>-.005)&(np.abs(P1[:,0])<.085); q=P1[fr]; q=np.r_[q,q*[-1,1,1]]; Zs=LinearNDInterpolator(np.c_[px(P1[fr]),py(P1[fr])],P1[fr][:,2])
def surf(x,y): z=Zs(np.minimum(x,CX-.01),y); return z
from scipy.ndimage import gaussian_filter1d; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
def ear(T): # tai là các mảnh ảnh rời nằm ở bốn góc
    I=F['I']; n=len(T); c=connected_components(coo_matrix((np.ones(len(I)*2),(np.r_[I[:,0],I[:,1]],np.r_[I[:,1],I[:,2]])),(n,n)),False)[1]; o=np.zeros(n,bool)
    for k in range(c.max()+1): m=c==k; u,v=T[m].mean(0); o|=m&(abs(u-.5)>.25)&(abs(v-.5)>.25)
    return o
KJ=KR=None
def warp(P,jaw=True):
    Q=unpull(P); x,y=px(Q),py(Q); w=ss(-.01,.02,Q[:,2])*(1-ss(408,420,y)); d=RB(np.c_[x,y])*w[:,None]; d[:,0]*=ss(0,2,CX-x); x2,y2=x+d[:,0],y+d[:,1]
    we=w*ss(6,16,CX-x)*ss(320,308,y)*ss(232,246,y); z0,z1=surf(x,y),surf(x2,y2); dz=np.where(np.isnan(z0)|np.isnan(z1),0,np.nan_to_num(z1)-np.nan_to_num(z0)); Q[:,2]+=dz*we
    r=CX-x2
    if jaw and KJ is not None: y3=np.clip(y2,250,406); q=ss(-.02,.022,Q[:,2]); r=r*(1+(KJ(y3)*q+KR(y3)*(1-q)-1)*ss(308,324,y2)) # phía sau hàm không hẹp hơn cổ
    Q[:,2]-=.0105*ss(214,180,x2)*ss(132,160,x2)*ss(222,252,y2)*ss(372,325,y2)*w   # đuôi mắt vòng ra sau theo hình nghiêng
    Q[:,2]-=.014*ss(226,165,y)*ss(.0,.05,Q[:,2])   # trán lùi vào để mái tóc ôm sát mà không chạm
    Q[:,2]-=.0035*ss(372,398,y2)*ss(.03,.06,Q[:,2]); Q[:,0]=np.where(P[:,0]<0,-1,1)*r*S; Q[:,1]=1.411+(406-y2)*S; return Q
F1=warp(P,False); e_=ear(F['T']); I=F['I'][~e_[F['I']].any(1)]
def half(y):
    t=np.stack([px(F1),py(F1),F1[:,2]],1)[I]; o=[0]
    for a,b in ((0,1),(1,2),(2,0)): p,q=t[:,a],t[:,b]; m=(p[:,1]>y)!=(q[:,1]>y); r=p[m]+(q[m]-p[m])*((y-p[m,1])/(q[m,1]-p[m,1]))[:,None]; o+=list(CX-r[r[:,2]>-.002][:,0])
    return max(o)
ys=np.arange(312,406,3.); hw=np.array([half(y) for y in ys]); print('nửa mặt cũ',hw.round()[::4],'mẫu',JAW(ys).round()[::4]); kk=np.clip(JAW(ys)/hw,.2,1.25); k2=np.clip(np.maximum(JAW(ys),50)/hw,.5,1.); KJ=PchipInterpolator(np.r_[250,ys,406.1],np.r_[1,kk,kk[-1]]); KR=PchipInterpolator(np.r_[250,ys,406.1],np.r_[1,k2,k2[-1]])
for _ in range(8): # đo lại đường viền sau khi nắn rồi chỉnh tiếp, tới khi trùng bản vẽ
    F1=warp(P); got=np.array([half(y) for y in ys]); kk=np.clip(kk*(1+.7*ss(328,338,ys)*(JAW(ys)/np.maximum(got,1)-1)),.2,1.5); kk=np.r_[kk[0],(kk[:-2]+4*kk[1:-1]+kk[2:])/6,kk[-1]]; KJ=PchipInterpolator(np.r_[250,ys,406.1],np.r_[1,kk,kk[-1]])
print('lệch đường hàm (điểm ảnh)',(got-JAW(ys)).round(1))
# các đỉnh nằm đúng trên đường viền khi nhìn thẳng: kéo về đúng đường cằm của bản vẽ để nét viền liền một mạch
F1=warp(P); T3=F1[F['I']]; fz=np.cross(T3[:,1]-T3[:,0],T3[:,2]-T3[:,0])[:,2]>0; fa,ba=np.zeros(len(key),bool),np.zeros(len(key),bool); ok=~e_[F['I']].any(1); fa[idx[F['I'][fz&ok]].ravel()]=1; ba[idx[F['I'][~fz&ok]].ravel()]=1
yy=py(F1); near_=np.abs(CX-px(F1)-JAW(np.clip(yy,250,406))); sil=(fa&ba)[idx]&(yy>345)&(yy<406.5)&(near_<9+9*ss(388,396,yy))&(np.abs(F1[:,0])>1e-4); zf=np.array([F1[sil&(np.abs(yy-y)<6),2].max() if (sil&(np.abs(yy-y)<6)).any() else 9 for y in yy]); SNAP=np.where(sil,np.sign(F1[:,0])*np.maximum(0,JAW(np.clip(yy,250,406))-5*ss(.004,.011,zf-F1[:,2])*ss(332,386,yy)*ss(401,392,yy))*S-F1[:,0],0); print('đỉnh viền hàm',sil.sum())
# ---- hai góc chéo: mẫu đầu xoay (đo ở ảnh sáu góc, 1 điểm ảnh = 0,4857 mm) cho đường má bên xa ở 40,3 và 54,7 độ; chỉ dời sâu/nông nên hình nhìn thẳng giữ nguyên
ZI=.0734; YR=lambda y:287.8+(np.asarray(y,float)-300)*.7143; VIEW=[]
for th,x0_,pts in ((40.3,277,[(424.7,319.5),(420.8,348),(415.5,377),(406,396),(392,415.5),(373,435),(356,453.7),(347,463)]),(54.7,318,[(417.8,319),(417,340.5),(416.5,374.7),(411,390.5),(402,410),(387.5,435),(377,452),(367.8,464)])):
    c_,s_=np.cos(np.radians(th)),np.sin(np.radians(th)); a=np.array(pts,float); VIEW.append((c_,s_,PchipInterpolator(YR(a[:,1]),((a[:,0]-x0_)*.4857-39.2*c_)/1000+ZI*s_)))
DX,DY=np.arange(0,.0761,.002),np.arange(300,408,3.); DZ=np.zeros((len(DY),len(DX))); from scipy.interpolate import RegularGridInterpolator
def deep(Q): f=RegularGridInterpolator((DY,DX),DZ,bounds_error=False,fill_value=None); q=np.c_[np.clip(py(Q),300,405),np.clip(np.abs(Q[:,0]),0,.076)]; Q=Q.copy(); Q[:,2]+=f(q)*ss(-.01,.02,Q[:,2]); return Q
def rim(F2,y,c_,s_): # điểm ngoài cùng của lát cắt ngang khi nhìn chéo, bỏ chóp mũi
    t=np.stack([np.abs(F2[:,0]),py(F2),F2[:,2]],1)[I]; o=[]
    for a,b in ((0,1),(1,2),(2,0)): p,q=t[:,a],t[:,b]; m=(p[:,1]>y)!=(q[:,1]>y); o.append(p[m]+(q[m]-p[m])*((y-p[m,1])/(q[m,1]-p[m,1]))[:,None])
    o=np.concatenate(o); o=o[(o[:,2]>0)&((o[:,0]>.013)|(y>347)|(y<318))]; h=o[:,0]*c_+o[:,2]*s_; k=h.argmax(); return o[k,0],h[k]
ry=np.arange(312,403,3.)
for it in range(40):
    F2=deep(F1); dz=np.zeros_like(DZ); tot=np.zeros_like(DZ)+1e-6; err=[]
    for v_,(c_,s_,f) in enumerate(VIEW):
        q=np.array([rim(F2,y,c_,s_) for y in ry]); e=f(ry)-q[:,1]; err.append(e*1000); xa=gaussian_filter1d(q[:,0],1); e_i=np.interp(DY,ry,gaussian_filter1d(e,.8))*ss(308,320,DY)*ss(408,399,DY); g_=np.exp(-((DX[None]-np.interp(DY,ry,xa)[:,None])/.011)**2); dz+=g_*(e_i/s_)[:,None]*((1.7-1.2*ss(345,375,DY)) if v_ else (.3+.9*ss(345,375,DY)))[:,None]; tot+=g_*0+.5
    DZ+=.45*dz; DZ=gaussian_filter1d(gaussian_filter1d(DZ,.5,axis=0),.5,axis=1)
print('lệch má góc chéo (mm)',*[x.round(1)[::3] for x in err],'dời\n',(DZ[::3,::3]*1000).round(1))
warp0=warp
def warp(P,jaw=True): Q=deep(warp0(P,jaw)); Q[:,2]+=.0014*np.exp(-(Q[:,0]/.006)**2-((py(Q)-322)/8)**2)*ss(.05,.08,Q[:,2]); return Q # chóp mũi nhô ra khỏi má khi nhìn chéo
# gáy phía sau hàm thu vào sau đường má, không lộ ra khi nhìn thẳng
B_=g.part(ix['body']); BP=B_['P'].copy(); by=py(BP); bl=(48+ss(382,325,by)*24)*S; k=(by<400)&(by>200); bx=np.abs(BP[k,0]); b7=bl[k]*.7; b3=bl[k]*.3; BP[k,0]=np.sign(BP[k,0])*np.where(by[k]>330,np.minimum(bx,bl[k]),np.where(bx>b7,b7+b3*(1-np.exp(-(bx-b7)/b3)),bx)) # thu mềm, không thành mặt phẳng
j['meshes'][ix['body']]['primitives'][0]['_P']=BP
def both(d,fn): P=fn(d['P']); d['M']={n:fn(d['P']+v)-P for n,v in d['M'].items() if n not in ('NGHIENG','NG_K','NG_M')}; d['P']=P
def face(P):
    Q=warp(P); Q[:,0]+=SNAP; E=P.copy(); E[:,1]=1.411+(406-(py(P)*.83+38.6))*S; E[:,2]+=.0165; E[:,0]*=.985; Q[e_]=E[e_]; return Q
both(F,face); both(D['mouth'],warp); both(D['eyewhite'],warp)
# ---- tròng mắt: đặt thẳng theo số đo, nằm trên mặt lòng trắng
W=D['eyewhite']; wx,wy=px(W['P']),py(W['P']); A=lambda x,y:np.stack([x*0+1,x,y,x*x,x*y,y*y],-1); sc=lambda x,y:((x-215)/20,(y-288)/20); f_=W['P'][:,2]>np.median(W['P'][:,2])-.02; co=np.linalg.lstsq(A(*sc(wx,wy))[f_],W['P'][f_,2],rcond=None)[0]; Zw=lambda x,y:A(*sc(x,y))@co
im=np.asarray(g.image('iris'))[...,3]; h_,w_=im.shape; q=np.argwhere(im[:,:w_//2]>128); (v0,u0),(v1,u1)=q.min(0),q.max(0); uc,vc,uh,vh=(u0+u1)/2/w_,(v0+v1)/2/h_,(u1-u0)/2/w_,(v1-v0)/2/h_
for n,lift in (('iris',.0006),('eyehi',.0009)):
    d=D[n]; L=d['P'][:,0]<0; u=np.where(L,d['T'][:,0],d['T'][:,0]-.5); 
    sg=(u-uc)/uh*np.where(L,1,-1); both(d,warp); x=IRIS[0]+sg*IRIS[2]; y=IRIS[1]+(d['T'][:,1]-vc)/vh*IRIS[3]; d['P']=np.stack([np.where(L,-1,1)*(CX-x)*S,1.411+(406-y)*S,Zw(x,y)+lift],1)
    for k in d['M']: d['M'][k]*=[.9,.8,1]
    xl=np.clip(d['P'][:,0]+.004,-.075,.075); q8=np.zeros_like(d['P']); q8[:,0]=.004; q8[:,2]=Zw(CX-np.abs(xl)/S,y)+lift-d['P'][:,2]; d['M']['LIEC']=q8 # tròng mắt liếc sang 4 mm
    for t_,s_ in (('NGANG_A',L),('NGANG_B',~L)): x9=IRIS[0]+sg*IRIS[2]*.5; q9=np.zeros_like(d['P']); q9[:,0]=np.where(L,-1,1)*(x-x9)*-S; q9[:,0]=np.where(L,-1,1)*(CX-x9)*S-d['P'][:,0]; q9[:,2]=Zw(x9,y)+lift-d['P'][:,2]; d['M'][t_]=q9*s_[:,None] # tròng mắt hẹp lại khi nhìn nghiêng
# ---- mi mắt: một tấm mềm phủ quanh mắt, tranh vẽ riêng; khi nhắm, phần trên mép mi đi theo mi trên
GX,GY=(166,256),(250,314); gx,gy=np.meshgrid(np.linspace(*GX,25),np.linspace(*GY,19)); gx,gy=gx.ravel(),gy.ravel(); lid=curve(LID,60); low=curve(LOW,60)
q=F['P'][:,0]<0; fp=F['P'][q]; fl=fp[:,2]>.0; Zn=LinearNDInterpolator(np.c_[px(fp[fl]),py(fp[fl])],fp[fl][:,2]); gz=np.nan_to_num(Zn(gx,gy),nan=.04)
in_=(gy>np.interp(gx,lid[:,0],lid[:,1]))&(gy<np.interp(gx,low[:,0],low[:,1]))&(gx>186)&(gx<243); gz=np.where(in_,np.maximum(gz,Zw(gx,gy)+.0016),gz)
Gz=gz.reshape(19,25)
for _ in range(2): Gz=np.maximum(Gz,(np.roll(Gz,1,0)+np.roll(Gz,-1,0)+np.roll(Gz,1,1)+np.roll(Gz,-1,1))/4)
gz=Gz.ravel()+.0011+.0012*ss(267,262,gy); lp=D['face']['P']; near=[a for a in range(len(lp)) if idx[a] in set(eye)]; E=lp[near]; ex,ey=px(E),py(E); upv=ey<np.interp(ex,[186,243],[284,287])+.5
N=len(gx); B=np.stack([-(CX-gx)*S,1.411+(406-gy)*S,gz],1); LP=np.r_[B,B*[-1,1,1]]; LM={}
for n,v in F['M'].items():
    v=v[near]; 
    if np.abs(v).max()<1e-5: continue
    def line(m): k=np.where(m)[0]; k=k[np.argsort(ex[k])]; return np.stack([np.interp(gx,ex[k],v[k,a]) for a in range(3)],1)
    U_,L_=line(upv),line(~upv); t=ss(0,1,(gy-np.interp(gx,lid[:,0],lid[:,1]))/np.maximum(3,np.interp(gx,low[:,0],low[:,1])-np.interp(gx,lid[:,0],lid[:,1])))[:,None]; f=(ss(168,182,gx)*ss(255,246,gx)*ss(246,262,gy))[:,None]; d=(U_*(1-t)+L_*t)*f; d[:,2]=np.maximum(d[:,2],0)+.0008*(np.abs(d[:,1])>.002); LM[n]=np.r_[d,d*[-1,1,1]]
li=np.array([(a,b,c) for r in range(18) for s in range(24) for a,b,c in ((r*25+s,r*25+s+25,r*25+s+1),(r*25+s+1,r*25+s+25,r*25+s+26))]); uv=np.stack([(gx-GX[0])/(GX[1]-GX[0]),(gy-GY[0])/(GY[1]-GY[0])],1)
d=D['lash']; d.update(P=LP,M=LM,I=np.r_[li,li[:,::-1]+N],T=np.r_[uv,uv],N=np.tile([0,0,1.],(2*N,1)),J=np.tile(d['J'][0],(2*N,1)),W=np.tile([1,0,0,0],(2*N,1)))
K=8; L_=Image.new('RGBA',((GX[1]-GX[0])*K*2,(GY[1]-GY[0])*K*2),(60,31,39,0)); lx,ly=np.meshgrid(GX[0]+(np.arange(L_.width)+.5)/K/2,GY[0]+(np.arange(L_.height)+.5)/K/2); up_,lo_=np.interp(lx,lid[:,0],lid[:,1]),np.interp(lx,low[:,0],low[:,1]); sh_=(lx>186)*(lx<243)*(ly>up_-2)*ss(lo_+.3,lo_-.5,ly)*(.02+.34*ss(-.6,.6,288.5-.3*(lx-190)-ly)*(lx<222)+.34*ss(6,0,ly-up_)) # bóng mi trên đổ xuống lòng mắt
L_=Image.fromarray(np.dstack([np.full(lx.shape,92),np.full(lx.shape,66),np.full(lx.shape,100),sh_*255]).clip(0,255).astype('uint8')); dr=ImageDraw.Draw(L_); Q=lambda p:[((x-GX[0])*K*2,(y-GY[0])*K*2) for x,y in p]
def brush(pts,w0,w1,col,n=60): # nét bút thuôn hai đầu
    c=np.array(Q(curve(pts,n))); 
    for a,(x,y) in enumerate(c): t=a/(n-1); r=(w0+(w1-w0)*t)*K*(np.sin(np.pi*np.clip(t,.04,.96))**.45 if w0>.0 else t); dr.ellipse((x-r,y-r,x+r,y+r),fill=col)
dark,red,brown=(50,24,33,255),(122,48,56,255),(74,40,42,255)
dr.polygon(Q(list(curve([(175,282.5),(182,282.5),(187.5,283.5)],12))+list(curve([(187.5,283.5),(190,291),(197.5,299.8)],20))+list(curve([(197.5,299.8),(188,294),(181,288),(175,282.5)],20))),fill=red)
top=[(173.5,281.5),(181,276),(190,269.5),(201,265.8),(214,264.2),(226,265.6),(236,269.2),(243,275.5),(248.5,284.5)]; bot=[(248.5,284.5),(243.2,283),(237,275.8),(229,272.4),(214,271.9),(199,274),(190,278.3),(186.5,284.2),(181,283.4),(173.5,281.5)]
dr.polygon(Q(list(curve(top,80))+list(curve(bot,80))),fill=dark)
for a in ([(194,269),(186,270.5),(179.5,274.2)],[(188,273),(182,275),(177,278.6)],[(204,266),(196,265.5),(188.5,267.8)],[(238,270.5),(244,275),(247.5,281)],[(241,274),(247,279.5),(251.5,287.3)],[(232,267.3),(239,269.8),(245,275)]): brush(a,1.5,.35,dark)
brush([(199,263.6),(209,260.6),(220,260),(232,262),(243,267.2)],.7,.7,(126,76,70,230)); brush([(191,292.5),(197,299.6),(207,305.6),(219,307.6),(230,305.4)],.3,.5,(120,66,70,150))
for a in ([(201.5,302.5),(200.8,305.2)],[(206.5,305.2),(206,308)],[(210.5,306.4),(213,308.3)],[(226,306.6),(231,305.2)]): brush(a,.6,.3,dark,16)
_a=np.asarray(L_).astype(float); k=(ss(234.5,240.5,lx)*(ly>up_+1)*ss(lo_+1.5,lo_,ly)*(lx<245)*.85)[...,None]*(1-_a[...,3:]/255*(_a[...,:1]<90)); L_=Image.fromarray(np.dstack([_a[...,:3]*(1-k)+np.array([253,214,196.])*k,np.maximum(_a[...,3:],k*255)]).clip(0,255).astype('uint8')) # lòng trắng tan dần vào da ở đầu mắt
L_=L_.resize((L_.width//2,L_.height//2),Image.LANCZOS); a=np.asarray(L_).copy(); rgb=Image.fromarray(a[...,:3]); al=a[...,3]
# màu loang ra ngoài nét để mép không viền lạ
bl=np.asarray(Image.fromarray((a[...,:3]*(al[...,None]/255.)).astype('uint8')).filter(ImageFilter.GaussianBlur(6))).astype(float); ba=np.asarray(Image.fromarray(al).filter(ImageFilter.GaussianBlur(6))).astype(float)/255; fill=np.where(ba[...,None]>.01,bl/np.maximum(ba[...,None],.01),[50,24,33]); k=(al/255.)[...,None]; LASH=Image.fromarray(np.dstack([np.clip(a[...,:3]*k+fill*(1-k),0,255),al]).astype('uint8'))
# ---- khi mi khép, tròng và lòng trắng lùi vào trong theo đúng độ khép của từng bên, không lộ qua mi
ue=[a for a in near if py(lp[a:a+1])[0]<np.interp(px(lp[a:a+1])[0],[186,243],[284,287])-4]
for n,v in F['M'].items():
    for sd in (-1,1):
        q=[a for a in range(len(F['P'])) if idx[a] in set(idx[ue])] if sd<0 else [int(np.argmin(np.abs(F['P']-F['P'][a]*[-1,1,1]).sum(1))) for a in ue]
        c=float(np.clip(-v[q][:,1].mean()/(22*S),0,1))
        if c<.25: continue
        for o_ in ('iris','eyehi','eyewhite'): d=D[o_]; w_s=d['P'][:,0]*sd>0; d['M'].setdefault(n,np.zeros_like(d['P'])); d['M'][n]=d['M'][n]+np.outer(w_s,[0,0,-.016*c])
        print('khép',n,sd,round(c,2),end='; ')
print()
# ---- tranh tròng mắt
R=512; yy,xx=np.mgrid[0:R,0:R]; u=(xx+.5)/R*2-1; v=(yy+.5)/R*2-1; r=np.hypot(u,v); hexc=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
mix=lambda a,b,t:a+(b-a)*np.clip(t,0,1)[...,None]; stops=[(-1,'#47183f'),(-.6,'#5c2150'),(-.2,'#7a2350'),(.08,'#a82c5c'),(.34,'#d84e80'),(.65,'#f07ea4'),(1,'#f9aac0')]; col=np.stack([np.interp(v+.10*np.abs(u),[s[0] for s in stops],[hexc(s[1])[c] for s in stops]) for c in range(3)],-1)
ang=np.arctan2(u,v); col=mix(col,hexc('#f9a8c4'),.32*ss(.35,.7,r)*ss(.95,.8,r)*ss(-.1,.4,v)*(.5+.5*np.sin(ang*17))); col=mix(col,hexc('#7a2050'),.55*ss(.62,.30,np.hypot(u/.62,(v+.02)/.72))); col=mix(col,hexc('#2b0f2e'),ss(1.06,.90,np.hypot(u/.27,(v+.03)/.36))); col=mix(col,hexc('#b02c62'),.6*np.exp(-((np.hypot(u/.27,(v+.03)/.36)-1.25)/.12)**2)*ss(-.3,.3,v)); col=mix(col,hexc('#351338'),ss(.84,.97,r+.05*ss(.2,-.8,v))); col=mix(col,hexc('#4a1a4c'),.55*ss(-.35,-.95,v))
blob=lambda x,y,a,b,e=.12:ss(1+e,1-e,np.hypot((u-x)/a,(v-y)/b)); col=mix(col,hexc('#f9bdd2'),.4*blob(.02,.66,.34,.13,.5)); col=mix(col,hexc('#ffd9e6'),.85*blob(.60,.16,.10,.035,.3)); col=mix(col,hexc('#ffd0e0'),.7*blob(-.50,.34,.07,.12,.4)); col=mix(col,hexc('#ffffff'),blob(-.40,-.47,.19,.165)); col=mix(col,hexc('#ffffff'),.9*blob(.0,-.28,.055,.05,.3))
al=ss(1.0,.965,r)*255; IR=Image.new('RGBA',(w_,h_),(53,19,56,0)); sz=(int(round(2*uh*w_)),int(round(2*vh*h_))); e=Image.fromarray(np.dstack([col,al]).clip(0,255).astype('uint8')).resize(sz,Image.LANCZOS)
for o_ in (0,w_//2): IR.paste(e,(int(round((uc-uh)*w_))+o_,int(round((vc-vh)*h_))))
# ---- da mặt: nền đào trơn, vệt mũi, đường môi; vẽ theo vị trí trên mặt
def bake(d,w,h): # bản đồ (px,py) cho từng điểm của ảnh
    O=np.full((h,w,3),np.nan); T_=d['T']*[w,h]; X=CX+d['P'][:,0]/S; Y=py(d['P']); Z=d['P'][:,2]
    for t in d['I']:
        p=T_[t]; a,b=np.floor(p.min(0)-1).astype(int).clip(0),np.ceil(p.max(0)+1).astype(int); b=np.minimum(b,[w-1,h-1]); gx_,gy_=np.meshgrid(np.arange(a[0],b[0]+1)+.5,np.arange(a[1],b[1]+1)+.5); dt=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
        if abs(dt)<1e-9: continue
        l0=((p[1,1]-p[2,1])*(gx_-p[2,0])+(p[2,0]-p[1,0])*(gy_-p[2,1]))/dt; l1=((p[2,1]-p[0,1])*(gx_-p[2,0])+(p[0,0]-p[2,0])*(gy_-p[2,1]))/dt; l2=1-l0-l1; k=(l0>-.06)&(l1>-.06)&(l2>-.06); yy_,xx_=np.where(k); q=np.stack([l0[k],l1[k],l2[k]],1); O[yy_+a[1],xx_+a[0]]=np.stack([q@X[t],q@Y[t],q@Z[t]],1)
    return O
old=np.asarray(g.image('face').convert('RGB').resize((2048,2048),Image.LANCZOS)).astype(float); O=bake(F,2048,2048); skin=hexc('#fdd5c0'); tex=np.tile(skin,(2048,2048,1)); gray=old@[.3,.59,.11]; vv,uu=np.mgrid[0:2048,0:2048]/2048.; em=((uu<.25)|(uu>.75))&((vv<.16)|(vv>.87)); tex[em]=mix(hexc('#e39c8c'),skin,ss(165,212,gray))[em]
X,Y,Z=np.nan_to_num(O[...,0],nan=-999),np.nan_to_num(O[...,1],nan=-999),np.nan_to_num(O[...,2]); f=(~em)&(Z>.03); ax=np.abs(X-CX)
def dab(c,k): tex[:]=mix(tex,hexc(c),k*f)
dab('#f8bfae',.38*np.exp(-((ax-58)/15)**2-((Y-322)/9)**2)); dab('#fff0df',.75*ss(1.25,.7,np.abs(X-CX+1)/4.2+np.abs(Y-321)/6.5)); dab('#8c4f48',.9*ss(.95,.45,np.abs(X-CX-1.2))*ss(327.5,329,Y)*ss(335,333,Y))
ml=np.abs(Y-MOUTH(X)); dab('#c4756c',.85*ss(1.05,.35,ml)*ss(18.6,17.4,ax)); dab('#4d2a2c',.95*ss(1.0,.4,ml)*ss(9,15.5,ax)*ss(18.9,18.,ax)); dab('#f0a79a',.35*np.exp(-((Y-MOUTH(X)-5)/2.2)**2)*ss(10,3,ax)); dab('#f4b9a4',.45*ss(.0,1,(Y-392)/18)*0)
dab('#ffd8c0',.6*ss(325,385,Y))
HERE=os.path.dirname(os.path.abspath(__file__)); from scipy.ndimage import map_coordinates,gaussian_filter
AA=gaussian_filter(np.asarray(Image.open(HERE+'/../../public/models/nu-toc.webp').getchannel('A')).astype(float)[:800,:1120],2)/255; u_=277+(X-CX)*.968-9*(1-ss(85,230,Y)) # bóng mái hắt xuống trán và má
dab('#f2ae98',.6*ss(.42,.56,map_coordinates(AA,[(Y-5)*2,(u_-(X<CX)*1.5+(X>CX)*1.5)*2],order=1,cval=0))*ss(190,200,Y)*ss(352,335,Y))
ER=np.asarray(Image.open(HERE+'/tai.webp').convert('RGB')).astype(float); eP=F['P'][e_]; eP=eP[(py(eP)>245)&(py(eP)<335)&(eP[:,2]<-.0)]; pz=936+(Z-.0992)/S; z0=936+(eP[:,2].min()-.0992)/S; print('tai từ',z0,'cao',py(eP).min(),py(eP).max()); k=em&(Y>230)&(Y<345)
u_,v_=((pz-z0)*1.84)*4,((Y-255.5)*1.70)*4; EC=np.stack([map_coordinates(ER[...,c],[v_,u_],order=1,mode='nearest') for c in range(3)],-1); tex[k]=EC[k]
def rim_edges(I,w,skip): # cạnh hở của tấm mặt (bỏ tai), giữ đúng chiều
    e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]); k=np.sort(w[e],1); u,i,c=np.unique(k,axis=0,return_inverse=True,return_counts=True); e=e[c[i.ravel()]==1]; return e[~skip[e].any(1)]
free_=np.isnan(O[...,0]); free_[:40]=free_[-40:]=0; free_[:,:40]=free_[:,-40:]=0; from scipy.ndimage import distance_transform_edt; dt=distance_transform_edt(free_&~em); v_,u_0=np.unravel_index(dt.argmax(),dt.shape); print('ô bóng',u_0,v_,dt.max()); tex[v_-10:v_+11,u_0-10:u_0+11]=hexc('#f0b3a2'); SHADE=((u_0+.5)/2048,(v_+.5)/2048)
k=(~em)&(Z>-.03)&~np.isnan(O[...,0]); uu_=(-ax*.707+Z*.707/S); q=np.floor(uu_[k]).astype(int); u9=q.min(); ev=np.full(q.max()-u9+1,-1.); np.maximum.at(ev,q-u9,Y[k]); ok=ev>336; ev=gaussian_filter1d(np.interp(np.arange(len(ev)),np.where(ok)[0],ev[ok]),1.5) # mép dưới của mặt khi nhìn chéo 45 độ
un=np.arange(len(ev))+u9; ev=np.where(un<60,PchipInterpolator([-90,-73,-50,-25,0,16,34,60],[343,344,358,372,383.5,391,399.5,404.5])(np.clip(un,-90,60)),ev);sl=np.hypot(1,np.gradient(ev)); q=uu_-u9-.5; d9=(np.interp(q,np.arange(len(ev)),ev)-Y)/np.interp(q,np.arange(len(ev)),sl); tex=mix(tex,hexc('#4a2827'),ss(1.35,.75,np.abs(d9-.2)*(1+.9*ss(-45,-70,uu_)))*k*ss(338,350,Y)*ss(9,17,ax)*0) # nét hàm
FACE=Image.fromarray(tex.clip(0,255).astype('uint8'))
bo=g.image('body').convert('RGB'); O=bake(dict(P=BP,T=B_['T'],I=B_['I']),*bo.size); bt=np.asarray(bo).astype(float); X=np.nan_to_num(O[...,0],nan=-999); Y=np.nan_to_num(O[...,1],nan=999); k=(np.abs(X-CX)<80)*ss(462,425,Y)*ss(-.07,-.05,np.nan_to_num(O[...,2],nan=-1)); BODY=Image.fromarray(mix(bt,hexc('#f1bdb6'),k).clip(0,255).astype('uint8')) # bóng cằm trên cổ
# ---- mày: nét mảnh
d=D['brow']; x0,y0=px(d['P']),py(d['P']); 
def brow(P): Q=unpull(P); x,y=px(Q)+12,py(Q)+15; z=surf(x,y); Q[:,2]=np.where(np.isnan(z),Q[:,2],np.nan_to_num(z)+.0016); Q[:,0]=np.where(P[:,0]<0,-1,1)*(CX-x)*S; Q[:,1]=1.411+(406-y)*S; return Q
both(d,brow); O=bake(d,1024,256); X=np.nan_to_num(O[...,0],nan=-999); Y=np.nan_to_num(O[...,1],nan=-999); X=np.where(X>CX,554-X,X); bc=PchipInterpolator([191,200,211,223,236,250],[241.5,238.2,236,235.6,237.4,242.2]); wd=np.interp(X,[190,200,225,243,250.5],[.15,.75,1.25,.95,.1]); al=ss(1.15,.75,np.abs(Y-bc(np.clip(X,191,250)))/np.maximum(wd,.05))*(X>190)*(X<250.6)*255; BROW=Image.fromarray(np.dstack([np.tile([52,30,36],(256,1024,1)),al]).astype('uint8'))
# ---- chia nhỏ lưới mặt một lần, điểm giữa cạnh uốn theo mặt cong để nét viền không gãy khúc
B0=g.part(ix['face']); P_,I_=F['P'],F['I']; w_={}; wi=np.array([w_.setdefault(tuple(np.round(p,5)),len(w_)) for p in P_]); fn=np.cross(P_[I_[:,1]]-P_[I_[:,0]],P_[I_[:,2]]-P_[I_[:,0]]); wn=np.zeros((len(w_),3))
for a in range(3): np.add.at(wn,wi[I_[:,a]],fn)
wn/=np.maximum(np.linalg.norm(wn,axis=1,keepdims=True),1e-12); nn=wn[wi]; E_={}; T_=[]
def mid(a,b): return E_.setdefault((min(a,b),max(a,b)),len(P_)+len(E_))
for a,b,c in I_: x,y,z=mid(a,b),mid(b,c),mid(c,a); T_+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
e0=np.array(list(E_)); a,b=e0.T; M_=(P_[a]+P_[b])/2; cnt={}
for t in wi[I_]:
    for q in ((0,1),(1,2),(2,0)): k=tuple(sorted((t[q[0]],t[q[1]]))); cnt[k]=cnt.get(k,0)+1
free=np.array([cnt.get(tuple(sorted((wi[p],wi[q]))),0)<2 for p,q in e0]); pj=lambda i:M_-((M_-P_[i])*nn[i]).sum(1,keepdims=True)*nn[i]; dv=.7*((pj(a)+pj(b))/2-M_); ln=np.linalg.norm(dv,axis=1,keepdims=True); dv*=np.minimum(1,.0022/np.maximum(ln,1e-9)); dv[free]=0; dv[np.abs(M_[:,0])<1e-5,0]=0; M_=M_+dv
sn=sil[a]&sil[b]&(np.abs(np.abs(M_[:,0])/S-JAW(np.clip(py(M_),250,406)))<4); M_[sn,0]=np.sign(M_[sn,0])*JAW(np.clip(py(M_[sn]),250,406))*S; print('mặt',len(P_),'->',len(P_)+len(M_),'uốn theo cằm',sn.sum())
cat_=lambda v:np.r_[v,(v[a]+v[b])/2]; F['M']={n:cat_(v) for n,v in F['M'].items()}; F['N']=cat_(B0['N']); F['N']/=np.maximum(np.linalg.norm(F['N'],axis=1,keepdims=True),1e-9); F['T']=cat_(F['T']); F['J']=np.r_[B0['J'],B0['J'][a]]; F['W']=np.r_[B0['W'],B0['W'][a]]; F['P']=np.r_[P_,M_]; F['I']=np.array(T_)
# ---- dải da bóng nối mép hàm vào trong cổ, không hở khe khi nhìn nghiêng
e9=np.r_[e_,e_[a]]; w9={}; w9=np.array([w9.setdefault(tuple(np.round(p,5)),len(w9)) for p in F['P']]); RE=rim_edges(F['I'],w9,e9); PP=F['P']; RE=RE[(py(PP)[RE].min(1)>318)&(PP[RE][:,:,2].mean(1)>-.06)&~((np.abs(PP[RE][:,:,0]).max(1)<.022)&(py(PP)[RE].max(1)<385))]; vs,iv=np.unique(RE,return_inverse=True); iv=iv.reshape(RE.shape); n=len(PP); m=len(vs)
B1=PP[vs]; B2=B1.copy(); B2[:,0]*=.80; B2[:,1]+=.004; B2[:,2]-=.030; F['P']=np.r_[PP,B1,B2]; F['I']=np.r_[F['I'],[(n+q,n+p,n+m+p) for p,q in iv],[(n+q,n+m+p,n+m+q) for p,q in iv]]
for k in ('N','J','W'): F[k]=np.r_[F[k],F[k][vs],F[k][vs]]
F['T']=np.r_[F['T'],np.tile(SHADE,(2*m,1))]; F['M']={q:np.r_[v,v[vs],v[vs]] for q,v in F['M'].items()}; print('dải hàm',m)
mui=np.zeros_like(F['P']); mui[:,2]=.0042*np.exp(-(F['P'][:,0]/.0062)**2-((py(F['P'])-322)/8.5)**2)*ss(.05,.08,F['P'][:,2]); F['M']['MUI']=mui
for d_ in [F]+[D[n_] for n_ in D if 'M' in D[n_] and D[n_] is not F]: # thái dương bên xa: tranh góc chéo vẽ mặt rộng hơn ở ngang mắt
    for s_,k_ in (('P',-1),('T',1)): q_=np.zeros_like(d_['P']); x_=d_['P'][:,0]*k_; y_=py(d_['P']); q_[:,2]=.012*ss(.036,.056,x_)*ss(228,262,y_)*ss(320,300,y_)*ss(-.03,.0,d_['P'][:,2]); d_['M']['THAI_'+s_]=q_
for s_,k_ in (('P',F['P'][:,0]<0),('T',F['P'][:,0]>0)): # tai: ba hướng, mỗi đơn vị 10 mm; x dương là vào trong
    for n_,a_ in (('X',0),('Y',1),('Z',2)): q_=np.zeros_like(F['P']); q_[:,a_]=(.01*(1 if s_=='P' or a_ else -1))*np.r_[e9,np.zeros(len(q_)-len(e9),bool)]*k_; F['M']['TAI_'+n_+s_]=q_
for s_,k_ in (('P',-1),('T',1)): # tai rộng ra theo chiều trước sau, giữ nguyên mép sau
    m_=np.r_[e9,np.zeros(len(F['P'])-len(e9),bool)]&(F['P'][:,0]*k_>0); q_=np.zeros_like(F['P']); q_[m_,2]=F['P'][m_,2]-F['P'][m_,2].min(); F['M']['TAI_R'+s_]=q_
# ---- nét mặt theo góc: đường viền má, cằm, mũi, môi đo trên lưới của tranh sáu góc; lặp tới khi viền lưới mặt trùng (điểm ảnh tranh so với tròng mắt gần)
NET=[(40.3,[(34,145),(40,144.2),(48,143.8),(56,142),(64,140.5),(72,138.5),(80,135.5),(88,132),(96,127.5),(104,122.3),(112,116),(120,108.3),(128,101.5),(136,94),(144,87),(152,79),(158,72.5),(162,68)],[(-20,140),(-5,147),(10,153),(20,156.6),(30,160),(40,162),(50,163.5),(60,164.6),(66,163.5)],(28,42),(64.5,104,-4,1.5)),
 (54.7,[(56,103),(62,101.8),(70,99.5),(78,97.5),(84,95),(92,91.5),(100,87),(108,81.5),(116,76),(124,71.3),(132,66.7),(140,62.3),(148,58),(154,54.5),(160,50.5),(164,47)],[(-20,153.5),(-14,155.5),(0,160),(10,162.6),(20,164.5),(30,166),(40,166.8),(46,166)],(52,64),(50,104,-7,1.5)),
 (87,[(12,29.5),(16,30),(20,31.5),(25,34),(30,38),(35,42.5),(40,49),(45,57.5),(48,63),(50,64.5),(53,63.8),(58,61),(64,58),(70,54),(76,50.5),(82,48),(90,47),(94,47),(98,45),(102,41),(106,36.5),(108,34.8),(112,34.5),(116,34),(119,33.5),(124,29),(130,25),(136,22),(142,19.5),(148,17.5),(154,15.5),(160,13.5),(165,10.5)],[(-50,158),(-40,159.5),(-20,164.5),(-10,167.3),(0,169.4),(5,169)],(8,16),(17,101.5,-7,2))]
nE=len(e9); tr_=F['I'][(F['I']<nE).all(1)]; tr_=tr_[~e9[tr_].any(1)]; cn=np.unique(np.sort(np.r_[tr_[:,:2],tr_[:,1:],tr_[:,::2]],1),axis=0)
for g_,VX,VY,mo,mieng in NET:
    c_,s_=np.cos(np.radians(g_)),np.sin(np.radians(g_)); K_=.0004857; P0=F['P'].copy(); tt=np.linspace(0,1,9)[:,None]; fx=PchipInterpolator(*zip(*VX)); fy=PchipInterpolator(*zip(*VY)); yr=np.arange(VX[0][0],VX[-1][0]+.1,1.); hr=np.arange(VY[0][0],VY[-1][0]+.1,2.)
    if g_<60: P0=P0+F['M']['THAI_T']*(1 if g_<66 else 0)+F['M']['MUI']*(1 if g_>50 else .07)
    sc=lambda P:(((P[:,0]+.0392)*c_+(P[:,2]-.0734)*s_)/K_,(1.4914-P[:,1])/K_); H0,Y0=sc(P0); dh=np.zeros(len(H0)); dy=np.zeros(len(H0)); H1=[]
    def do_(H,Y): # viền phải theo hàng và viền dưới theo cột
        h=(H[cn[:,0]]*(1-tt)+H[cn[:,1]]*tt).ravel(); y=(Y[cn[:,0]]*(1-tt)+Y[cn[:,1]]*tt).ravel(); a=np.array([h[np.abs(y-q)<.9].max(initial=-99) for q in yr]); b=np.array([y[np.abs(h-q)<1.5].max(initial=-99) for q in hr]); return a,b
    fld=lambda H,Y:(np.interp(Y,yr,sx),np.interp(H,hr,sy)); a0,b0=do_(H0,Y0)
    if g_>60: dy+=4*np.exp(-((Y0-46)/9)**2)*ss(15,40,H0); dy+=np.interp(H0,[-20,0,10],[0,3,6])*ss(135,160,Y0)
    if 50<g_<60: k_=np.exp(-(P0[:,0]/.011)**2)*ss(.066,.078,P0[:,2])*ss(28,44,Y0)*ss(82,66,Y0); dh+=5*k_; dy+=5*k_ # chóp mũi ra và xuống như tranh
    for it in range(14):
        H,Y=H0+dh,Y0+dy; a,b=do_(H,Y); ex_=fx(yr)-a; ex_[a<-90]=0; ey_=fy(hr)-b; ey_[b<-90]=0; from scipy.ndimage import gaussian_filter1d as g1; sx=g1(ex_,1.2,mode='nearest'); sy=g1(ey_,1.2,mode='nearest'); sl=np.interp(Y,yr,a); bl=np.interp(H,hr,b); u,v=fld(H,Y); rg=45 if g_<60 else 32
        dh+=.7*np.clip(u,-6,6)*ss(sl-rg,sl-5,H)*ss(*mo,Y)*ss(0,30,H)*(Y<VX[-1][0]+14); dy+=.7*np.clip(v,-6,6)*ss(bl-22,bl-3,Y)*ss(hr[0]-14,hr[0],H)*ss(118,135,Y)
    if mieng: hm,ym,a_,b_=mieng; k_=np.exp(-((H0-hm)/(30 if g_<60 else 12))**4-((Y0-ym)/13)**2); H_=H0+dh; near=ss(np.interp(Y0,yr,a)-4,np.interp(Y0,yr,a)-(30 if g_<60 else 18),H_); dh+=a_*k_*near; dy+=b_*k_*near
    a,b=do_(H0+dh,Y0+dy); r_=np.r_[fx(yr)-a]; print('nét góc',g_,'lệch viền trước',np.abs(fx(yr)-a0).mean().round(1),'sau',np.abs(r_).mean().round(2),'lớn nhất',np.abs(r_).max().round(1),'| dưới',np.abs(fy(hr)-b0)[b0>-90].mean().round(1),np.abs(fy(hr)-b)[b>-90].mean().round(2))
    tai=np.r_[e9,np.zeros(len(H0)-nE,bool)]; 
    for d_ in (F,D['mouth']):
        for b9,k_ in (('P',1),('T',-1)):
            Q_=d_['P']*[k_,1,1]
            if d_ is F and k_==1: a_,b_=dh.copy(),dy.copy()
            else: # chuyển sang nửa kia hoặc sang miệng theo điểm gần nhất
                from scipy.spatial import cKDTree; w_,j_=cKDTree(F['P'][:nE]).query(Q_,4); w_=1/np.maximum(w_,1e-6)**2; w_/=w_.sum(1,keepdims=True); a_,b_=(dh[j_]*w_).sum(1),(dy[j_]*w_).sum(1)
            if d_ is F: a_[tai]=0; b_[tai]=0
            q_=np.stack([a_*K_*c_*k_,-b_*K_,a_*K_*s_],1); q_[np.abs(q_).max(1)<4e-5]=0; d_['M']['NET_%d%s'%(round(g_),b9)]=q_
# # chóp mũi cao thêm khi nhìn chéo, heroine.js chỉnh theo góc máy
# ---- hoa cài cũ bỏ đi (hoa mới dựng cùng mái tóc); tấm viền mắt cũ thôi dùng
G=g.part(ix['gear']); keep=~(G['P'][G['I']][:,:,1].min(1)>1.45); D['gear']=dict(I=G['I'][keep],only=True); D['eyeline']['I']=D['eyeline']['I'][:1]; D['eyeline'].update(only=True)
# ---- ghi lại: chỉ thay phần đã đổi, bỏ dữ liệu thừa
new=[]
def view(b): j['bufferViews'].append({'buffer':0,'_b':bytes(b)}); return len(j['bufferViews'])-1
def acc(a,ty,ct,norm=False,mm=False):
    o={'bufferView':view(np.ascontiguousarray(a).tobytes()),'componentType':ct,'count':len(a),'type':ty}
    if norm: o['normalized']=True
    if mm: o['min'],o['max']=a.min(0).tolist(),a.max(0).tolist()
    j['accessors'].append(o); return len(j['accessors'])-1
def thin(a): # biến hình: chỉ ghi các đỉnh có dời
    a=a.astype(np.float32); k=np.where(np.abs(a).max(1)>2e-5)[0]; k=k if len(k) else np.array([0]); o={'componentType':5126,'count':len(a),'type':'VEC3','sparse':{'count':len(k),'indices':{'bufferView':view(k.astype(np.uint16).tobytes()),'componentType':5123},'values':{'bufferView':view(a[k].tobytes())}},'min':np.minimum(a[k].min(0),0).tolist(),'max':np.maximum(a[k].max(0),0).tolist()}; j['accessors'].append(o); return len(j['accessors'])-1
_p=j['meshes'][ix['body']]['primitives'][0]; _p['attributes']['POSITION']=acc(_p.pop('_P').astype(np.float32),'VEC3',5126,mm=True)
for n,d in D.items():
    m=j['meshes'][ix[n]]; p=m['primitives'][0]
    p['indices']=acc(d['I'].astype(np.uint16).reshape(-1,1),'SCALAR',5123)
    if d.get('only'): continue
    a=p['attributes']; a['POSITION']=acc(d['P'].astype(np.float32),'VEC3',5126,mm=True)
    if n in ('lash','face'): a['NORMAL']=acc(d['N'].astype(np.float32),'VEC3',5126); a['TEXCOORD_0']=acc(d['T'].astype(np.float32),'VEC2',5126); a['JOINTS_0']=acc(d['J'].astype(np.uint16),'VEC4',5123); a['WEIGHTS_0']=acc(d['W'].astype(np.float32),'VEC4',5126)
    m.setdefault('extras',{})['targetNames']=list(d['M']); p['targets']=[{'POSITION':thin(v)} for v in d['M'].values()]
    if 'weights' in m: m['weights']=[0]*len(d['M'])
small=Image.new('RGBA',(8,8),(0,0,0,0))
for n,im_ in dict(body=BODY,lash=LASH,iris=IR,face=FACE,brow=BROW,eyeline=small,eyehi=small,bangp=small,bangt=small).items():
    k=next(x for x in j['images'] if x.get('name')==n); b=io.BytesIO(); im_.save(b,'WEBP',quality=92,method=6,exact=True); k['bufferView']=view(b.getvalue())
used=set()
def ref(o):
    if isinstance(o,dict):
        if 'bufferView' in o: used.add(o['bufferView'])
        for v in o.values(): ref(v)
    elif isinstance(o,list):
        for v in o: ref(v)
live=set()
for m in j['meshes']:
    for p in m['primitives']: live|=set(p['attributes'].values())|({p['indices']} if 'indices' in p else set())|{v for t in p.get('targets',[]) for v in t.values()}
for s in j['skins']: live.add(s['inverseBindMatrices'])
for a in j['animations']:
    for s in a['samplers']: live|={s['input'],s['output']}
live=sorted(live); am={a:i for i,a in enumerate(live)}; A_=[j['accessors'][a] for a in live]; ref(A_); ref(j['images']); BB=bytearray(); vm={}; VV=[]
for v in sorted(used):
    o=j['bufferViews'][v]; b=o.pop('_b',None); b=g.view(v)[0] if b is None else b; BB+=b'\0'*(-len(BB)%4); vm[v]=len(VV); n={k:o[k] for k in ('byteStride','target') if k in o}; VV.append({'buffer':0,'byteOffset':len(BB),'byteLength':len(b),**n}); BB+=b
def fix(o):
    if isinstance(o,dict):
        if 'bufferView' in o: o['bufferView']=vm[o['bufferView']]
        for v in o.values(): fix(v)
    elif isinstance(o,list):
        for v in o: fix(v)
fix(A_); fix(j['images'])
for m in j['meshes']:
    for p in m['primitives']:
        p['attributes']={k:am[v] for k,v in p['attributes'].items()}
        if 'indices' in p: p['indices']=am[p['indices']]
        if 'targets' in p: p['targets']=[{k:am[v] for k,v in t.items()} for t in p['targets']]
for s in j['skins']: s['inverseBindMatrices']=am[s['inverseBindMatrices']]
for a in j['animations']:
    for s in a['samplers']: s['input'],s['output']=am[s['input']],am[s['output']]
BB+=b'\0'*(-len(BB)%4); j['accessors'],j['bufferViews'],j['buffers']=A_,VV,[{'byteLength':len(BB)}]; j['asset'].setdefault('extras',{})['guong']=1; js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4)
open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(BB))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(BB),0x004E4942)+bytes(BB)); print('MB',round(os.path.getsize(OUT)/1e6,2))
