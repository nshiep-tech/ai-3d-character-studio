# Mắt ở ba góc chéo, vẽ lại theo nét đo trên tranh sáu góc.  python mat_cheo.py tranh-sáu-góc.png nu-chinh.glb ra.webp ra-do-sau.js [xem.png]
# Ảnh 1530x1620: ba hàng (40,3 / 54,7 / 87 độ), mỗi hàng x -80..175, y -50..40 điểm ảnh tranh so với tròng mắt gần, phóng 6 lần.
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageChops
from scipy.interpolate import PchipInterpolator as Pc
R=Image.open(sys.argv[1]).convert('RGB'); X0=[277,318,390]; Z=6; U=3; W,H=255*Z,90*Z
P=lambda s:[tuple(map(float,e.split(','))) for e in s.split()]
def cv(q,closed,n=14): # nối mềm qua các điểm, giữ chỗ nhọn: đoạn nào gãy góc trên 50 độ thì cắt
    q=np.array(q,float); m=len(q); idx=range(m) if closed else range(1,m-1); ang=lambda i:np.degrees(np.arccos(np.clip(np.dot(q[i]-q[i-1],q[(i+1)%m]-q[i])/(np.linalg.norm(q[i]-q[i-1])*np.linalg.norm(q[(i+1)%m]-q[i])+1e-9),-1,1)))
    c=[i for i in idx if ang(i)>50]; 
    if closed: k=c[0] if c else 0; q=np.r_[q[k:],q[:k+1]]; c=sorted({(i-k)%m for i in c}|{0,m})
    else: c=[0]+c+[m-1]
    o=[]
    for a,b in zip(c[:-1],c[1:]):
        s=q[a:b+1]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(s,axis=0).T))]
        if len(s)==2: o+=[tuple(s[0]),tuple(s[1])]; continue
        from scipy.interpolate import CubicSpline; t=np.linspace(0,d[-1],n*(b-a)); o+=[tuple(e) for e in (CubicSpline(d,s)(t) if len(s)>3 else Pc(d,s)(t))]
    return o
px=lambda q:[((x+80)*Z*U,(y+50)*Z*U) for x,y in q]
def mask(q,closed=True,w=0,soft=0):
    g=Image.new('L',(W*U,H*U)); d=ImageDraw.Draw(g); (d.polygon(px(cv(q,True)),fill=255) if closed else d.line(px(cv(q,False)),fill=255,width=int(w*Z*U),joint='curve')); g=g.resize((W,H),Image.LANCZOS); return g.filter(ImageFilter.GaussianBlur(soft*Z)) if soft else g
E=[dict(
 da=['-72,-14 -50,-38 0,-43 34,-36 48,-12 44,10 27,30 0,34 -25,31 -47,22 -70,4','93,-4 97,-22 113,-38 130,-45 160,-42 172,-10 158,28 122,33 104,27 94,10'],
 trang=['-47,-9 -22,-20 20,-14 23,-7 25,0 24,10 20,18 13,24.5 -12,25 -20,23 -30,18 -35,14 -41,7 -45,-1','109,-7 122,-19 138,-22 148,-16 149,-8 148,0 145,6 141,13 135,20 129,24 120,25 111,22 106,11 106,0'],
 bong=['-50,-12 -20,-22 -20,-6 -44,1 -50,1','137,-22 150,-17 151,-6 138,-9'],
 trong=['-21,-19 -23.5,-8 -23,2 -20,11 -14,19 -7.5,25.3 0,26 7.5,25.3 14,20 19,12 22,2 22,-7 19,-16 5,-21 -10,-21','110,-6 108,2 108.3,10 111,18 115,23.5 120,25 126,23.5 131,17 135.5,9 138,0 139,-10 138,-21 125,-19 116,-13'],
 mi=['-64,-12.5 -60,-15 -52,-19 -43.5,-22.5 -50,-25.7 -42,-25.5 -32,-27 -20,-30 -8,-30.5 5,-29.5 16,-26.5 26,-22.5 33,-19.5 38,-16 32,-17.3 27,-19.5 31,-14.5 38,-9.5 32.5,-11 36,-5 40,-.8 32,-5.5 24,-10.5 14,-16 4,-19 -8,-20 -20,-18.5 -32,-15.5 -42,-11.5 -47,-8.5 -46,-3 -43,4 -39,10 -34,15.5 -42,9.5 -50,2 -57,-5 -62,-10','100.5,1 105,-6.5 110,-14 103,-10 96,-4 103,-13 112,-21.5 121,-27 130,-31 140,-32 150,-31.5 155,-33 153,-28 158,-23 164,-18 157,-15 155,-9 151,0 147,6 142,11.5 145,5 148,-3 149,-12 148,-15.5 143,-19 138,-21 130,-20.5 122,-17 115,-12 109,-6'],
 net=[('-42,-31 -30,-34 -14,-36.3 0,-37 12,-36 22,-33.5 31,-30',.8,'#8a4a3e'),('120,-33 130,-36.6 142,-37.5',.8,'#8a4a3e'),('-16,24.3 -10,25.6 0,26.2 9,25.4 14,24.3',.8,'#3a181c'),('-21.5,23.3 -19.5,23.6',.7,'#6b4038'),('112,23.7 120,25.4 130,24.4',.8,'#3a181c'),('135,21 136,21.3',.7,'#6b4038')]),
dict(
 da=['-76,-14 -52,-40 0,-44 34,-38 47,-12 42,12 26,30 0,34 -25,31 -48,22 -72,4','74,-2 78,-18 92,-34 108,-41 135,-38 135,20 112,32 92,32 78,22'],
 trang=['-46.5,-9.5 -20,-20 19,-14 21,-6 23,4 20,14 14,22 8,25 -10,25 -20,22.5 -28,18.5 -34,14 -42,4 -45,-3','88,-7 98,-16 104,-17 106,-14 105,-5 103,5 100,13 96,24 91,27 86,25 84,15 84,5'],
 bong=['-50,-13 -17,-22 -17,-8 -43,-1 -50,0','101,-18 108,-16 107,-4 102,-3'],
 trong=['-17.5,-20 -20,-8 -19.5,2 -17,11 -12,19 -7,25 0,25.8 7,25 13,19 17,11 19.5,0 19.5,-8 18,-15 5,-21 -6,-21.5','88,-6.5 86,2 85.2,10 86,18 88,25 91,27 94,22 98,12 101,0 102.5,-10 102,-17 96,-14.5'],
 mi=['-69,-13.3 -60,-16 -50,-20.5 -44,-23.7 -50,-27.2 -42,-26.3 -32,-28.5 -20,-31 -8,-32 5,-30.5 16,-27 26,-22.3 35,-16.8 30,-17.8 26,-20 30,-14.5 37,-10.8 31.5,-11.8 33,-6.5 37,-1.8 28,-7.5 19,-13 10,-17.5 0,-20 -10,-20 -20,-19.5 -32,-16.5 -41,-12.5 -46.5,-9.5 -45,-3 -42,4 -38,10 -34,14.5 -42,9.5 -50,2 -57,-7 -61,-10.5','81.7,2 85,-4.5 88,-11.5 92,-17.3 98,-23 105,-27.5 110,-29 114,-28.5 112,-23 117,-16 111,-12 107,-4 104,4 105.3,-6 106,-14 103,-16 98,-15 92,-11 88,-6 85,-2'],
 net=[('-46,-30 -32,-34 -14,-37.2 0,-38 12,-37 22,-34.5 31,-31',.8,'#8a4a3e'),('100,-31.5 105,-33.8 112,-35.5',.8,'#8a4a3e'),('83.5,-10 89,-17.5 96,-24',.7,'#5a2a28'),('-16,24.3 -8,25.3 0,25.9 8,25.3 11,24.5',.8,'#3a181c'),('-24,21.6 -22,22.5',.7,'#6b4038'),('86,25 91,27.2 96,25.6',.8,'#3a181c')]),
dict(
 da=['-64,-16 -44,-38 -10,-49 20,-46 32,-26 26,0 14,28 2,33 -14,31 -36,20 -58,2'],
 trang=['-37,-15.5 -16,-26 6,-25 7.5,-10 7,2 4.5,14 1,26 -6,25 -16,19.3 -25,12 -30.5,6.5 -35,-3'],
 bong=['-41,-17 -5,-28 -5,-13 -35,-7 -41,-7'],
 trong=['-5,-26 -8,-15 -9,-3 -8.5,8 -6,17 -2,26 1,24 4,12 6,0 6.5,-12 5,-26'],
 mi=['-55,-18 -47,-21 -38,-26 -43.5,-29.2 -34,-29.5 -26,-32.5 -16,-35 -4,-36.5 6,-36 13,-34 20,-30.8 14,-32.3 11,-32.3 14.5,-27.5 20,-25.6 28.5,-21.8 20,-23.6 15.8,-24 18,-20 25,-14 16,-18 6,-23.5 -4,-25.3 -16,-24 -28,-20.5 -37,-15.5 -36,-9 -33,0 -29.5,7.5 -36,0 -43,-9 -48,-14'],
 net=[('-40,-33 -26,-38.5 -10,-42.2 0,-43.5 10,-43 20,-40.5',.8,'#8a4a3e'),('11,-35 14.3,-41.5',.7,'#8a4a3e'),('-15.5,19.3 -8,23.6 -2,26.2 2.3,28.7',.9,'#3a181c')])]
col=lambda h:tuple(int(h[i:i+2],16) for i in (1,3,5)); out=Image.new('RGBA',(W,3*H+840),(0,0,0,0))
# --- màu da và độ sâu lấy từ chính khuôn mặt 3D, nhìn đúng ba góc
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from glb import Glb
from scipy.ndimage import gaussian_filter as gf,distance_transform_edt as edt,binary_closing,binary_dilation,maximum_filter
G=Glb(sys.argv[2]); tex=np.asarray(G.image('face').convert('RGB')).astype(float); parts=[G.part(i) for i,m in enumerate(G.j['meshes'])]; parts=[q for q in parts if q['mat'] in ('face','lash','eyeline','iris','eyewhite','eyehi')]; print([q['name'] for q in parts]); K=.0004857; q2=2 # 2 điểm mỗi điểm ảnh tranh
def nhin(g):
    c,s=np.cos(np.radians(g)),np.sin(np.radians(g)); w,h=255*q2,90*q2; Dm=np.full((h,w),-9.); Df=np.full((h,w),-9.); C=np.zeros((h,w,3))
    for q in parts:
        bd=q['P'].copy()
        for n,k in (('THAI_T',g<66),('MUI',(g>50)*(g<60)),('NET_%dP'%round(g),q['mat']=='face')): bd+=q['M'].get(n,0)*k
        X,Y,Zz=bd.T; hx=((X+.0392)*c+(Zz-.0734)*s)/K; v=Zz*c-X*s; x=(hx+80)*q2; y=((1.4914-Y)/K+50)*q2; f=q['mat']=='face'
        for t in q['I']:
            a,b,d=t; x0,x1=int(max(0,min(x[t]))),int(min(w-1,max(x[t])+1)); y0,y1=int(max(0,min(y[t]))),int(min(h-1,max(y[t])+1))
            if x1<x0 or y1<y0: continue
            gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); D=(x[b]-x[a])*(y[d]-y[a])-(x[d]-x[a])*(y[b]-y[a])
            if abs(D)<1e-9: continue
            u=((gx-x[a])*(y[d]-y[a])-(x[d]-x[a])*(gy-y[a]))/D; r=((x[b]-x[a])*(gy-y[a])-(gx-x[a])*(y[b]-y[a]))/D; m=(u>=-.01)&(r>=-.01)&(u+r<=1.01); z=v[a]+u*(v[b]-v[a])+r*(v[d]-v[a]); yy,xx=gy[m],gx[m]; z=z[m]; k=z>Dm[yy,xx]; Dm[yy[k],xx[k]]=z[k]
            if f:
                k=z>Df[yy,xx]; yy,xx=yy[k],xx[k]; Df[yy,xx]=z[k]; T=q['T']; uv=T[a]+u[m][k,None]*(T[b]-T[a])+r[m][k,None]*(T[d]-T[a]); C[yy,xx]=tex[(uv[:,1]*tex.shape[0]).astype(int)%tex.shape[0],(uv[:,0]*tex.shape[1]).astype(int)%tex.shape[1]]
    return Dm,Df>-8,C
SAU=[]
def nen(i,muc): # màu da trơn dưới mắt: chỗ hốc mắt và nét cũ lấp bằng da quanh đó
    Dm,ok,C=nhin((40.3,54.7,87)[i]); than=binary_closing(np.pad(Dm>-8,40),iterations=30)[40:-40,40:-40]; cu=~ok|(C.sum(2)<560)|(C[...,0]-C[...,2]<30); giu=~binary_dilation(cu|muc,iterations=5)
    w=giu.astype(float); o=C.copy(); f=np.zeros_like(C); d=np.zeros(w.shape)
    for r in (4,8,16,32,64): g=gf(w,r); t=np.stack([gf(C[...,k]*w,r) for k in range(3)],2)/np.maximum(g,1e-9)[...,None]; k=np.clip(g/.05,0,1)*(1-d); f+=t*k[...,None]; d+=k
    f/=np.maximum(d,1e-9)[...,None]; m=gf((~giu).astype(float),2)[...,None]; o=np.where(ok[...,None],C,f)*(1-m)+f*m
    j=edt(Dm<-8,return_distances=False,return_indices=True); v=Dm[tuple(j)]; v=gf(maximum_filter(v,7),5); Y=np.clip(np.linspace(0,90*q2-1,11).round().astype(int),0,90*q2-1); X=np.linspace(0,255*q2-1,31).round().astype(int); SAU.append((v[np.ix_(Y,X)]*1e4).round().astype(int).ravel().tolist())
    big=lambda a:np.asarray(Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((W,H),Image.BICUBIC)); return Image.fromarray(big(o)),Image.fromarray(big(gf(than.astype(float),1.)*255))
for i,e in enumerate(E):
    al=Image.new('L',(W,H)); muc=Image.new('L',(W,H))
    for q in e['mi']+e['trang']+e['trong']: muc=ImageChops.lighter(muc,mask(P(q)))
    im,than=nen(i,np.asarray(muc.resize((255*q2,90*q2)))>20)
    for q in e['da']: al=ImageChops.lighter(al,mask(P(q),soft=1.1))
    al=ImageChops.multiply(al,than)
    sc=Image.new('L',(W,H))
    for q in e['trang']: sc=ImageChops.lighter(sc,mask(P(q),soft=.25))
    sh=Image.new('L',(W,H))
    for q in e['bong']: sh=ImageChops.lighter(sh,mask(P(q),soft=.15))
    eye=Image.composite(Image.new('RGB',(W,H),col('#d4bcbe')),Image.new('RGB',(W,H),col('#f4e5e2')),sh); im=Image.composite(eye,im,sc)
    r=R.transform((W,H),Image.AFFINE,(1/Z,0,i*513+X0[i]-80,0,1/Z,250),Image.BICUBIC).filter(ImageFilter.UnsharpMask(5,110,0))
    for q in e['trong']:
        m=mask(P(q)); rim=Image.new('L',(W*U,H*U)); p=px(cv(P(q),True)); ImageDraw.Draw(rim).line(p+p[:2],fill=255,width=int(1.5*Z*U),joint='curve'); rim=rim.resize((W,H),Image.LANCZOS)
        glow=mask(P(q),soft=.5).point(lambda v:min(255,int(v*1.6))); im=Image.composite(Image.composite(Image.new('RGB',(W,H),(255,252,250)),im,glow),im,sc) # viền trắng ôm tròng
        im=Image.composite(r,im,m); im=Image.composite(Image.new('RGB',(W,H),col('#230a18')),im,ImageChops.multiply(rim,Image.new('L',(W,H),235)))
    for q,w,c in e['net']: im=Image.composite(Image.new('RGB',(W,H),col(c)),im,mask(P(q),False,w,.12))
    for q in e['mi']:
        q=P(q); m=mask(q); x=np.linspace(-80,175,W); xs=[a for a,_ in q]; lo,hi=min(xs),max(xs); t=np.clip(np.abs((x-(lo+hi)/2)/((hi-lo)/2)),0,1); k=np.clip((t-.45)/.35,0,1)[None,:,None]; g=(np.array(col('#3b2027'))*(1-k)+np.array(col('#4c1e1b'))*k)*np.ones((H,1,1))
        edge=np.asarray(mask(q).filter(ImageFilter.GaussianBlur(.8*Z))).astype(float)/255; d=np.clip((.86-edge)/.3,0,1)[...,None]; g=g*(1-d)+np.array(col('#1d0b10'))*d
        im=Image.composite(Image.fromarray(g.astype('uint8')),im,m); al=ImageChops.lighter(al,m)
    im=im.convert('RGBA'); im.putalpha(al); out.paste(im,(0,i*H))
# --- tai: lấy nguyên từ tranh, kèm một dải tóc tối quanh vành; mép phải dừng ở lọn tóc trước tai. Ba ô 80x140 điểm ảnh tranh, góc trái trên ở (x,y) của TAI0
TAI=[((108,270),'156,277 143,271 128,270 112,276 104,292 101,318 106,342 118,360 134,374 150,383 167,384 171,378 165,362 161,345 159,325 158,300'),((118,262),'173,277 158,266 138,268 124,278 118,296 117,322 122,345 136,366 155,381 176,388 192,387 190,372 183,352 177,330 174,300'),((186,246),'241,279 240,249 229,247 222,264 208,267 194,278 188,296 186,316 190,340 202,360 221,378 241,387 257,388 262,380 257,362 251,340 246,310 243,292')]
for i,((ox,oy),q) in enumerate(TAI):
    g=Image.new('L',(480*U,840*U)); ImageDraw.Draw(g).polygon([((x-ox)*Z*U,(y-oy)*Z*U) for x,y in cv(P(q),True)],fill=255); g=g.resize((480,840),Image.LANCZOS); m=np.asarray(g).astype(float)/255; d=edt(m>.5)/Z; xs=np.array([x for x,_ in P(q)]); X_=np.arange(480)/Z+ox; Y_=np.arange(840)/Z+oy
    R_=np.array([[x,y] for x,y in P(q)[-5:]+P(q)[:1]]); R_=R_[np.argsort(R_[:,1])]; phai=np.interp(Y_,R_[:,1],R_[:,0]); gan=np.abs(X_[None]-phai[:,None])<6; al=np.where(gan,m,m*np.clip(d/3,0,1)) # mép trong tóc thì mờ dần, mép giáp lọn thì gọn
    r=R.transform((480,840),Image.AFFINE,(1/Z,0,i*513+ox,0,1/Z,oy),Image.BICUBIC).filter(ImageFilter.UnsharpMask(5,35,0)).convert('RGBA'); r.putalpha(Image.fromarray((al*255).astype('uint8'))); out.paste(r,(i*510,3*H))
open(sys.argv[4],'w').write('// Sinh bởi tools/heroine/mat_cheo.py: độ sâu mặt (0,1 mm) trên lưới 31x11 ở ba góc.\nexport const SAU = '+str(SAU).replace(' ','')+';\n')
out.save(sys.argv[3],'WEBP',quality=92,method=6,exact=True)
if len(sys.argv)>5:
    b=Image.new('RGBA',out.size,(200,225,255,255)); b.alpha_composite(out); b.convert('RGB').save(sys.argv[5])
