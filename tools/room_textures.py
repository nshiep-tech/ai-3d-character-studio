import os; CST=os.path.dirname(os.path.abspath(__file__))+'/'; CSW=os.environ.get('CS_WORK',CST+'work')+'/'; CSD=os.environ.get('CS_SRC',CST+'src')+'/'; CSR=os.environ.get('CS_REF',CST+'ref')+'/'
import numpy as np, cv2; from PIL import Image
rng=np.random.default_rng(3); O=CST+'../public/textures/'
def noise(h,w,sy,sx):
    n=rng.normal(0,1,(h,w)).astype(np.float32); n=np.tile(n,(3,3)); n=cv2.GaussianBlur(n,(0,0),sigmaX=sx,sigmaY=sy)[h:2*h,w:2*w]; return (n-n.mean())/n.std()
def wood(h,w,base,amp=1,rings=1):
    lo=noise(h,w,14*rings,160); yy=np.mgrid[0:h,0:w][0]/h
    g=np.sin((yy*16*rings+lo*1.1)*2*np.pi*.5); f=noise(h,w,.8,38); f2=noise(h,w,.6,9)
    v=(g*.05+lo*.05+f*.055+f2*.022)*amp
    c=np.array(base,np.float32)*(1+v[...,None]*np.array([.85,1.05,1.3])); return np.clip(c,0,255)
# sàn gỗ sồi: ván dài so le
S=2048; fl=np.zeros((S,S,3),np.float32); rg=np.zeros((S,S),np.float32); n=12; ph=S//n
src=[wood(ph+2,S,b,1.15,.35) for b in ([176,132,92],[186,143,102],[168,124,84],[192,150,108],[180,136,95])]
for r in range(n):
    y0=r*ph; y1=S if r==n-1 else y0+ph; x=-int(rng.integers(0,900))
    while x<S:
        L=int(rng.integers(760,1150)); a,b=max(x,0),min(x+L,S); 
        if S-b<260: b=S;L=99999
        t=np.roll(src[rng.integers(5)],int(rng.integers(S)),1)
        if rng.random()<.5:t=t[::-1]
        k=rng.uniform(.93,1.06); q=t[:min(y1-y0,ph+2)]; q=cv2.resize(q,(S,y1-y0)) if q.shape[0]!=y1-y0 else q
        fl[y0:y1,a:b]=q[:,a:b]*k; rg[y0:y1,a:b]=rng.uniform(-10,10)
        if a>0: fl[y0:y1,a:a+3]*=.55; rg[y0:y1,a:a+3]=60
        x=b if b<S else S
    fl[y0:y0+3]*=.55; rg[y0:y0+3]=60
Image.fromarray(np.clip(fl,0,255).astype(np.uint8)).save(O+'floor.jpg',quality=86)
ro=np.clip(92+rg+noise(S,S,30,60)*9+noise(S,S,2,2)*3,0,255); Image.fromarray(np.dstack([ro]*3).astype(np.uint8)).resize((1024,1024)).save(O+'floor_r.jpg',quality=82)
Image.fromarray(wood(1024,1024,[214,176,128],.9,.5).astype(np.uint8)).save(O+'wood.jpg',quality=86)
# ngoài cửa sổ: vườn trường mờ nét
W,H=2048,1024; sky=np.linspace(0,1,H)[:,None,None]; im=(1-sky)*np.array([214,232,246])+sky*np.array([236,240,226]); im=np.repeat(im,W,1).astype(np.float32)
for i in range(900):
    x,y=int(rng.integers(0,W)),int(np.clip(rng.normal(690,170),240,H)); r=int(rng.integers(14,90)); d=(y-240)/H
    c=np.array([[118,158,78],[92,136,66],[150,184,96],[186,206,118],[74,116,62]][rng.integers(5)])*(1.12-.35*d); cv2.circle(im,(x,y),r,tuple(map(float,c)),-1,cv2.LINE_AA)
im=cv2.GaussianBlur(im,(0,0),13)
for i in range(170):
    x,y=int(rng.integers(0,W)),int(rng.integers(180,900)); r=int(rng.integers(12,40)); o=im.copy(); cv2.circle(o,(x,y),r,(250,250,214),-1,cv2.LINE_AA); a=rng.uniform(.08,.3); im=im*(1-a)+o*a
im=cv2.GaussianBlur(im,(0,0),3.5); Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save(O+'garden.jpg',quality=85)
Image.open(CSW+'tex/mask.png').save(O+'outfit_mask.png')
