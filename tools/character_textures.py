import os; CST=os.path.dirname(os.path.abspath(__file__))+'/'; CSW=os.environ.get('CS_WORK',CST+'work')+'/'; CSD=os.environ.get('CS_SRC',CST+'src')+'/'; CSR=os.environ.get('CS_REF',CST+'ref')+'/'
import numpy as np, cv2; from PIL import Image
R=CSD+'rbx/'; O=CSW+'tx2/'; rng=np.random.default_rng(5); S=2048
L=lambda p: np.array(Image.open(R+p+'.tga').convert('RGB'))
lab=lambda a:cv2.cvtColor(a.astype(np.float32)/255,cv2.COLOR_RGB2LAB)
rgb=lambda a:(np.clip(cv2.cvtColor(a.astype(np.float32),cv2.COLOR_LAB2RGB),0,1)*255+.5).astype(np.uint8)
yy,xx=np.mgrid[0:S,0:S].astype(np.float32); G=lambda cx,cy,sx,sy:np.exp(-(((xx-cx)/sx)**2+((yy-cy)/sy)**2)); B=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
def save(a,n,s=S): Image.fromarray(a.astype(np.uint8)).resize((s,s),Image.LANCZOS).save(O+n)
TARGET=np.array([79.5,12.6,11.6]) # da sáng, hồng nhẹ
# ---- MẶT
h=lab(L('Sports_Female_02/f013_head_color')); f1=lab(L('Female_Adult_01/f001_head_color'))
box=lambda a:a[690:900,760:880].reshape(-1,3).mean(0)
m0,m1=box(h),box(f1); print('mean',m0,m1)
# trán: lấy da trán từ f001, đường chân tóc mới
f1m=(f1-m1)*np.array([.8,.8,.8])+m0
fore=((yy<600)&(((xx-1021)/330)**2+((yy-560)/255)**2<1)).astype(np.float32); fore=B(fore,16)
dk=cv2.dilate(((h[...,0]<54)&(yy<470+.10*np.abs(xx-1021))).astype(np.uint8),np.ones((41,41))); dark=B(dk,9); k=np.clip(fore*np.clip(dark*1.5,0,1),0,1); k*=np.clip((512-yy)/40,0,1)
k=np.maximum(k,.92*(G(890,498,175,40)+G(1150,498,175,40)).clip(0,1)*(np.abs(yy-498)<70)); k=B(k,4)
h=h*(1-k[...,None])+f1m*k[...,None]
# phần tóc sáng của f001 còn sót ngoài trán → tóc tối
hairz=(yy<700)&(fore<.5)&(h[...,0]>42)&(((xx-1021)/470)**2+((yy-640)/420)**2>1); hz=B(hairz,6)[...,None]; h=h*(1-hz)+np.array([9,3,4])*hz
skin=B(((h[...,0]>40)&(h[...,2]>6)),5); skin[1290:,:350]=0; skin[1730:,380:720]=0; skin[1290:]*=B((h[...,0]>45)[1290:],3); sk=skin[...,None]
h=h.astype(np.float32); low=cv2.bilateralFilter(h,15,9,11); big=B(h,60)
d=h-low; t=low.copy(); t=(t-m0)*np.array([.72,.75,.7])+TARGET; t+=d*np.array([.75,.6,.6]); t-= (big-m0)*np.array([.18,.2,.2])*0.6
h=h*(1-sk)+t*sk
lipm=G(1018,834,118,44)*np.clip((h[...,1]-TARGET[1]-3)/6,0,1); lipm=B(lipm,2)
h[...,1]+=13*lipm; h[...,2]+=5*lipm; h[...,0]-=5*lipm*G(1018,834,70,20)
ck=(G(805,735,130,80)+G(1235,735,130,80))*skin; h[...,1]+=6*ck; h[...,2]+=1.5*ck; h[...,1]+=2.5*G(1024,735,60,40)*skin
h[...,0]+=3.5*(G(881,628,70,16)+G(1157,628,70,16))*skin # bọng mắt sáng
for cx in(881,1157): h[...,0]-=6*G(cx,556,95,14)*skin; h[...,1]+=3.5*G(cx,548,110,26)*skin; h[...,2]+=2*G(cx,548,110,26)*skin
o=rgb(h).astype(np.float32)
br=np.zeros((S,S),np.uint8)
for sg in(-1,1):
    for i in range(420):
        t=rng.random()**.9; x=1021+sg*(66+t*205); yc=507-13*np.sin(min(1,t*1.15)*1.9)+(t>.7)*(t-.7)*62; hw=16*(1-.72*t)*min(1,.55+t*3); y=yc+rng.uniform(-1,1)*hw; L_=rng.uniform(16,34); an=np.radians(62-58*min(1,t*1.6)+rng.normal(0,8))
        cv2.line(br,(int(x*16),int((y+5)*16)),(int((x+sg*np.cos(an)*L_)*16),int((y+5-np.sin(an)*L_*.6)*16)),int(rng.integers(70,150)),2,cv2.LINE_AA,4)
bm=np.clip(B(br,1.6)*0,0,.8)[...,None]; o=o*(1-bm)+np.array([66,46,38])*bm
# mắt: tròng nâu đậm, lòng trắng sạch
dd=np.hypot(xx-537,yy-1907); kz=1-.13*np.clip((95-dd)/30,0,1); o=cv2.remap(o,(537+(xx-537)*kz).astype(np.float32),(1907+(yy-1907)*kz).astype(np.float32),cv2.INTER_CUBIC); d=dd/1.13; ir=np.clip((45-d)/5,0,1)[...,None]; o=o*(1-ir)+o*np.array([.44,.34,.30])*ir
wh=(np.clip((d-46)/6,0,1)*np.clip((120-d)/30,0,1))[...,None]; gr=o.mean(2,keepdims=True); o=o*(1-wh*.55)+(gr*1.05+8)*wh*.55
save(np.clip(o,0,255),'head.png'); save(np.clip(o,0,255),'head_base.png')
rough=np.full((S,S),150.); rough=rough*(1-skin)+118*skin; rough=rough*(1-lipm)+72*lipm; rough=np.where(d<150,22,rough); rough-=14*G(1021,430,170,90)*skin+18*G(1021,650,28,90)*skin
rough=np.where((xx<330)&(yy>1290),90,rough)
orm=lambda r:np.dstack([np.full_like(r,255),np.clip(r,0,255),np.zeros_like(r)]); save(orm(rough),'head_orm.png',1024)
n=L('Sports_Female_02/f013_head_normal').astype(np.float32); n1=L('Female_Adult_01/f001_head_normal').astype(np.float32); kk=B(np.clip(k*1.2,0,1),6)[...,None]; n=n*(1-kk)+(n1*.5+np.array([128,128,255])*.5)*kk
n[...,:2]=128+(n[...,:2]-128)*(.72*skin+1*(1-skin))[...,None]; save(n,'head_n.png')
# ---- SƠ MI + tay
b0=L('Female_Adult_01/f001_body_color'); b=lab(b0); hsv=cv2.cvtColor(b0,cv2.COLOR_RGB2HSV)
pink=((hsv[...,0]>160)|(hsv[...,0]<4))&(hsv[...,1]>70)&(hsv[...,2]>40); pink=cv2.morphologyEx(pink.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9)))
sh=np.zeros((S,S),np.float32); sh[:,640:1400]=1; sh[520:1110,455:1600]=1; sh[520:1110,:62]=1; sh[520:1110,1945:]=1
hand=np.zeros((S,S),bool); hand[:560,:415]=1; hand[:560,1640:]=1
arm=np.zeros((S,S),bool); arm[580:1040,30:470]=1; arm[580:1040,1575:2000]=1
sh[hand]=0; sh*=np.clip(B(pink,2)*1.3,0,1); sh[:,640:1400]=1; 
sksel=(~pink.astype(bool))&(hand|arm)&(hsv[...,2]>70)
lum=b[...,0].copy(); lum[(sh>.5)&(lum<34)]=44; base=np.median(lum[(pink>0)]); det=lum-B(lum,45); wide=B(lum,45)-base
sv=np.clip(93+det*.85+wide*.35,80,99); shirt=np.dstack([sv,np.full_like(sv,-.4),np.full_like(sv,-1.2)-(93-sv)*.12])
mu=[b[z&sksel].mean(0) for z in(hand,arm)]; out=b.copy()
for z,mm in zip((hand,arm),mu): out[z]=((b-mm)*np.array([.7,.65,.6])+TARGET-np.array([1,0,0]))[z]
out=out*(1-sh[...,None])+shirt*sh[...,None]; save(rgb(out),'shirt.png')
mk=np.zeros((S,S,3)); mk[...,0]=sh*255; save(mk,'shirt_mask.png',1024)
r=np.full((S,S),130.); r=r*(1-sh)+205*sh; save(orm(r),'shirt_orm.png',512); save(L('Female_Adult_01/f001_body_normal'),'shirt_n.png')
# ---- CHÂN
g=lab(L('02/f002_body_color')); sel=np.zeros((S,S),bool); sel[1580:]=1; sel&=(g[...,0]>40)&(g[...,1]>8); mm=g[sel].mean(0); q=(g-mm)*np.array([.6,.5,.5])+TARGET-np.array([1.5,-.5,0]); save(rgb(q),'legs.png',1024); save(orm(np.full((S,S),128.)),'legs_orm.png',256)
# ---- GIÀY trắng
s=L('Sports_Female_02/f013_body_color').astype(np.float32); gr=s.mean(2,keepdims=True); gr=np.where(gr<70,gr*.55+150,gr*.45+148); save(np.clip(gr*np.array([1,.995,.98]),0,248),'shoes.png',1024); save(orm(np.full((S,S),110.)),'shoes_orm.png',256); save(L('Sports_Female_02/f013_body_normal'),'shoes_n.png',1024)
# ---- KẺ CA-RÔ: R = độ sáng vải, G = sọc sáng, B = sọc đậm (nhuộm màu trong shader)
T=512; u=np.arange(T); bandw=lambda c,w:(np.abs((u-c+T/2)%T-T/2)<w).astype(np.float32)
lines=.95*(bandw(96,2.4)+bandw(118,2.4))+.95*(bandw(352,2.4)+bandw(374,2.4))+.45*bandw(236,1.6); darkb=bandw(236,70)*.7+bandw(490,30)*.5
tw=((np.add.outer(u,u)//3)%2)*.12+.88; V=lines[None,:]; Hh=lines[:,None]; ln=np.maximum(V*(.72+.28*tw),Hh*(1-.28*(1-tw))); dk=(darkb[None,:]+darkb[:,None])*.5
p=np.dstack([(205*tw+rng.normal(0,4,(T,T))),ln*255,dk*255]); Image.fromarray(np.clip(p,0,255).astype(np.uint8)).save(O+'plaid.png')
# vải váy: cặp sọc be cách 1,2 cm, lặp mỗi 5 cm, sợi đứt quãng như vải dệt; R = nền, G = sọc, B = giao điểm
T=1024; u=np.arange(T); r2=np.random.default_rng(5); band=lambda c,w:np.clip(w+.8-np.abs((u-c+T/2)%T-T/2),0,1).astype(np.float32)
ls=sum(band(c,7.5) for c in(150,238,662,750)); ls=np.clip(ls,0,1); Lv=np.repeat(ls[None],T,0); Lh=Lv.T
nz=r2.random((T,T)).astype(np.float32); fv=cv2.blur(nz,(3,1)); fh=cv2.blur(nz,(1,3)); dv=np.clip((cv2.resize(r2.random((T//5,T//3)).astype(np.float32),(T,T),interpolation=cv2.INTER_NEAREST)-.22)*2.4,.12,1); dh=np.clip((cv2.resize(r2.random((T//3,T//5)).astype(np.float32),(T,T),interpolation=cv2.INTER_NEAREST)-.22)*2.4,.12,1)
dv=cv2.GaussianBlur(dv,(0,0),1.1); dh=cv2.GaussianBlur(dh,(0,0),1.1); G2=np.clip(np.maximum(Lv*dv*(.72+.3*fv),Lh*dh*(.72+.3*fh)),0,1); X2=Lv*Lh
tw2=((np.add.outer(u,u)//4)%2)*.10+.86; R2=tw2+(fv-.5)*.12+(cv2.GaussianBlur(nz,(0,0),18)-.5)*1.2
Image.fromarray(np.clip(np.dstack([R2*205,G2*255,X2*255]),0,255).astype(np.uint8)).save(O+'plaid2.png')
# ---- PHÙ HIỆU tự thiết kế
c=Image.new('RGBA',(256,300),(0,0,0,0)); a=np.array(c)
sh_=lambda k:(np.stack([128+ (np.array([-96,-96,-70,0,70,96,96,0]))*k,150+np.array([-120,20,80,128,80,20,-120,-132])*k],1)*16).astype(np.int32)
for k,col in((1,(206,176,104,255)),(.93,(34,46,84,255)),(.80,(206,176,104,255)),(.765,(40,54,98,255))): a=a.copy(); cv2.fillPoly(a,[sh_(k)],col,cv2.LINE_AA,4)
cv2.fillPoly(a,[np.array([[70,150],[126,164],[126,206],[70,190]])],(244,240,226,255),cv2.LINE_AA); cv2.fillPoly(a,[np.array([[186,150],[130,164],[130,206],[186,190]])],(244,240,226,255),cv2.LINE_AA)
st=[(128+34*np.sin(i*np.pi/5)*(1 if i%2==0 else .42),92-34*np.cos(i*np.pi/5)*(1 if i%2==0 else .42)) for i in range(10)]; cv2.fillPoly(a,[np.array(st,np.int32)],(232,204,130,255),cv2.LINE_AA); Image.fromarray(a).save(O+'badge.png')
# ---- LÔNG MI
e=np.array(Image.open(R+'Sports_Female_02/f013_opacity_color.tga')); e[...,3]=(e[...,3]*.62).astype(np.uint8); e[...,:3]=(e[...,:3]*.5+np.array([12,8,8])).astype(np.uint8); Image.fromarray(e).resize((1024,1024),Image.LANCZOS).save(O+'lash.png')
# ---- TÓC: 6 cột (3 dày, 1 vừa, 1 thưa, 1 sợi tơ)
C=6; W=1536; Hh=1024; cc=np.zeros((Hh,W,3),np.uint8)+np.array([31,24,21],np.uint8); al=np.zeros((Hh,W),np.uint8); cw=W//C
for c in range(C):
    x0=c*cw+cw/2; wd=[116,112,104,92,84,70][c]; N=[430,380,330,170,60,7][c]; ph=rng.uniform(0,6.28)
    for i in range(N):
        u=np.clip(rng.normal(0,.45) if c<4 else rng.uniform(-1,1),-1,1); y1=Hh*(rng.uniform(.74,.995) if abs(u)<.55 else rng.uniform(.5,.95))
        y=np.linspace(rng.uniform(0,60) if c<4 else 0,y1,48); t=y/Hh
        x=x0+wd*u*(1-.62*t**2.2)+(5+13*t)*np.sin(t*6.5+ph+u*1.1)+rng.normal(0,4)*t*4; x=np.clip(x,c*cw+4,(c+1)*cw-5)
        kq=rng.uniform(.62,1.7); cl=tuple(float(q) for q in np.clip(np.array([36,27,23])*kq+(9 if rng.random()<.08 else 0),0,255)); P=(np.stack([x,y],1)*16).astype(np.int32)
        th=int(rng.integers(2,5)) if c<3 else (2 if c==3 else 1)
        for a_,b_,w_ in((0,34,th),(33,42,max(1,th-1)),(41,48,1)): cv2.polylines(cc,[P[a_:b_]],False,cl,w_+1,cv2.LINE_AA,4); cv2.polylines(al,[P[a_:b_]],False,255,w_,cv2.LINE_AA,4)
Image.fromarray(np.dstack([cc,al])).save(O+'long.png')
