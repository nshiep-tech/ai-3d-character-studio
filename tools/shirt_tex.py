import os; CST=os.path.dirname(os.path.abspath(__file__))+'/'; CSW=os.environ.get('CS_WORK',CST+'work')+'/'; CSD=os.environ.get('CS_SRC',CST+'src')+'/'; CSR=os.environ.get('CS_REF',CST+'ref')+'/'
"""Chiếu mặt trước sơ mi trong ảnh mẫu lên UV áo."""
import numpy as np, cv2; from PIL import Image
S=2048; z=np.load(CSW+'shirt_uv.npz'); uv=z['uv']*[S,S]; pos=z['pos']; ny=z['ny']; waist,bz=z['meta']; d=np.load(CSW+'shirt_front.npz'); F=d['F'].astype(np.float32); cx=float(d['cx'])
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1)); P=np.zeros((S,S,3),np.float32); M=np.zeros((S,S),np.float32)
for t in range(len(uv)):
    q=uv[t]; x0,y0=np.maximum(np.floor(q.min(0)).astype(int)-2,0); x1,y1=np.minimum(np.ceil(q.max(0)).astype(int)+3,S)
    if x1<=x0 or y1<=y0: continue
    D=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
    if abs(D)<1e-6: continue
    X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); b=((X-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(Y-q[0,1]))/D; c=((q[1,0]-q[0,0])*(Y-q[0,1])-(X-q[0,0])*(q[1,1]-q[0,1]))/D; a=1-b-c; k=(a>-.03)&(b>-.03)&(c>-.03); v=np.stack([a,b,c],-1); pp=v@pos[t]; nn=v@ny[t]; P[y0:y1,x0:x1][k]=pp[k]; M[y0:y1,x0:x1][k]=nn[k]
k=402/(bz-waist-.03); py=(588+(bz-P[...,2])*k-540).astype(np.float32); px=(cx+P[...,0]/.00074).astype(np.float32)
_l=np.where(py>225,158,1e4); px=np.clip(px,cx-_l,cx+_l).astype(np.float32)
A=cv2.remap(F,px,py,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); hw=.150
al=ss(.05,.45,-M)*(1-ss(hw-.035,hw,np.abs(P[...,0])))*(1-ss(bz-.045,bz-.012,P[...,2]))*ss(waist-.02,waist+.0,P[...,2]); al=cv2.GaussianBlur(al.astype(np.float32),(0,0),3)[...,None]
wh=np.array([222,218,232],np.float32); G=np.clip(A/wh*np.array([236,236,240],np.float32),0,250)
im=np.array(Image.open(CSW+'tx2/shirt.png').convert('RGB')).astype(np.float32); sm=cv2.resize(np.array(Image.open(CSW+'tx2/shirt_mask.png').convert('L')),(S,S)).astype(np.float32)/255; sl=(sm*ss(.150,.175,np.abs(P[...,0]))).astype(np.float32); sl=cv2.GaussianBlur(sl,(0,0),4)[...,None]*sm[...,None]
wm=cv2.GaussianBlur(sm,(0,0),26)[...,None]+1e-3; im=im*(1-sl*.85)+cv2.GaussianBlur(im*sm[...,None],(0,0),26)/wm*sl*.85
Image.fromarray(np.clip(im*(1-al)+G*al,0,255).astype(np.uint8)).save(CSW+'tx2/shirt_p.png')
n=np.array(Image.open(CSW+'tx2/shirt_n.png').convert('RGB')).astype(np.float32); soft=cv2.GaussianBlur(n,(0,0),14); w=np.maximum(np.maximum(al*.9,.75),sl*.97); Image.fromarray(np.clip(n*(1-w)+soft*w,0,255).astype(np.uint8)).save(CSW+'tx2/shirt_pn.png')
