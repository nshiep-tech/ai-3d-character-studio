import os; CST=os.path.dirname(os.path.abspath(__file__))+'/'; CSW=os.environ.get('CS_WORK',CST+'work')+'/'; CSD=os.environ.get('CS_SRC',CST+'src')+'/'; CSR=os.environ.get('CS_REF',CST+'ref')+'/'
"""Ghép da mặt từ ảnh mẫu (đã nắn chính diện) vào texture theo vị trí 3D của từng điểm ảnh UV."""
import numpy as np, cv2; from PIL import Image
S=2048; z=np.load(CSW+'head_uv.npz'); uv=z['uv']*[S,S]; pos=z['pos']; ny=z['ny']; eyez,iod=z['meta']
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
R=np.array(Image.open(CSW+'rect_f1.png')).astype(np.float32); n=1200; yy,xx=np.mgrid[0:n,0:n].astype(np.float32)
lab=lambda a:cv2.cvtColor(np.clip(a,0,255).astype(np.float32)/255,cv2.COLOR_RGB2LAB); rgb=lambda a:np.clip(cv2.cvtColor(a.astype(np.float32),cv2.COLOR_LAB2RGB),0,1)*255
u8=np.clip(R,0,255).astype(np.uint8); g8=cv2.cvtColor(u8,cv2.COLOR_RGB2GRAY); bh=cv2.max(cv2.morphologyEx(g8,cv2.MORPH_BLACKHAT,cv2.getStructuringElement(2,(41,41))),0)
T_=np.load(CSW+'ref_shape.npy'); PT=np.stack([600+T_[:,0]*520,470-T_[:,1]*520],1); keep=np.zeros((n,n),np.uint8)
def poly(ids,gx,gy):
    q=PT[ids]; c=q.mean(0); cv2.fillConvexPoly(keep,cv2.convexHull(((q-c)*[gx,gy]+c).astype(np.int32)),255)
poly([70,63,105,66,107,55,65,52,53,46],1.12,1.5); poly([300,293,334,296,336,285,295,282,283,276],1.12,1.5); poly([33,160,158,133,153,144,157,161,163,154],1.75,3.2); poly([263,385,387,362,373,380,388,384,390,381],1.75,3.2); poly([61,39,0,269,291,405,17,181],1.35,1.7); poly([98,97,2,326,327,168,49,279],1.35,1.1)
st=((bh>7)&(keep==0)).astype(np.uint8); st=cv2.dilate(st,np.ones((9,9))); C=cv2.inpaint(u8,st,9,cv2.INPAINT_TELEA).astype(np.float32); sm=cv2.GaussianBlur(st.astype(np.float32),(0,0),6)[...,None]; C=C*(1-sm)+cv2.GaussianBlur(C,(0,0),7)*sm
L=lab(C); sk=(L[...,0]>55); base=L[(xx>700)&(xx<860)&(yy>600)&(yy<760)].mean(0); print('da mẫu',base)
low=cv2.GaussianBlur(L[...,0],(0,0),110); L[...,0]-=(low-low[640,600])*.30                      # san bớt sáng tối của ảnh gốc
lip=cv2.GaussianBlur((((xx-600)/185)**2+((yy-820)/75)**2<1).astype(np.float32),(0,0),14); nb=(1-lip)*(yy>510); nb=cv2.GaussianBlur(nb,(0,0),12)*np.clip((L[...,0]-45)/12,0,1)
for c in(1,2): lw=cv2.GaussianBlur(L[...,c],(0,0),38); L[...,c]-=(lw-base[c])*(.45 if c==1 else .75)*nb
lw=cv2.GaussianBlur(L[...,0],(0,0),50); L[...,0]+=np.clip(base[0]-lw,0,14)*.55*nb
ck=np.exp(-(((np.abs(xx-600)-215)/85)**2+((yy-640)/60)**2)); L[...,1]+=3.0*ck
T=np.array([79.5,12.6,11.6]); L=(L-base)*np.array([1,1,1])+T; C=rgb(L)
ov=cv2.imread(CSW+'rect_oval.png',0).astype(np.float32)/255; ov=cv2.erode(ov,np.ones((3,3)),iterations=34); al=cv2.GaussianBlur(ov,(0,0),20); al=ss(.15,.85,al)
al*=ss(150,215,yy)*(1-ss(.80,1.02,np.hypot((xx-600)/np.interp(yy[:,0],[150,300,360,480,520,1200],[170,235,318,345,600,600]).astype(np.float32)[:,None],0)))
Image.fromarray(np.dstack([C,al*255]).astype(np.uint8)).save(CSW+'face_comp.png')
# ---- nướng UV
P=np.zeros((S,S,3),np.float32); M=np.zeros((S,S),np.float32)
for t in range(len(uv)):
    q=uv[t]; x0,y0=np.floor(q.min(0)).astype(int)-1; x1,y1=np.ceil(q.max(0)).astype(int)+2; x0=max(x0,0);y0=max(y0,0);x1=min(x1,S);y1=min(y1,S)
    if x1<=x0 or y1<=y0: continue
    d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
    if abs(d)<1e-6: continue
    X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); b=((X-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(Y-q[0,1]))/d; c=((q[1,0]-q[0,0])*(Y-q[0,1])-(X-q[0,0])*(q[1,1]-q[0,1]))/d; a=1-b-c
    k=(a>-.02)&(b>-.02)&(c>-.02); v=np.stack([a,b,c],-1); pp=v@pos[t]; nn=v@ny[t]
    P[y0:y1,x0:x1][k]=pp[k]; M[y0:y1,x0:x1][k]=nn[k]
u=(600+P[...,0]/iod*520).astype(np.float32); w=(470-(P[...,2]-eyez)/iod*520).astype(np.float32); front=ss(.12,.42,-M)*(P[...,1]<.05)
A=cv2.remap(np.dstack([C,al]).astype(np.float32),u,w,cv2.INTER_CUBIC,borderValue=(0,0,0,0)); a=np.clip(A[...,3],0,1)*front
a[1290:,:350]=0; a[1700:,360:740]=0
h=np.array(Image.open(CSW+'tx2/head_base.png').convert('RGB')).astype(np.float32); hp=h-cv2.GaussianBlur(h,(0,0),2.2); o=h*(1-a[...,None])+(np.clip(A[...,:3],0,255)+hp*.35)*a[...,None]
Image.fromarray(np.clip(o,0,255).astype(np.uint8)).save(CSW+'tx2/head.png')
