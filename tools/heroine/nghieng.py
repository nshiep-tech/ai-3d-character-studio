# Dáng nghiêng: tranh mẫu vẽ góc nghiêng khác hình học của góc trước (đuôi mái thấp hơn, hoa lùi về sau, cằm thu lại).
# Mỗi phần của đầu có thêm biến hình NGHIENG (NG_P, NG_T: lọn trước tai từng bên); heroine.js trộn vào theo góc máy quay.
import numpy as np; from hair import scalp,ss,D,C
PX=.265/74; zq=lambda x: .099+(np.asarray(x)-823)*PX; yq=lambda v: 1.407+(120-np.asarray(v))*PX # điểm ảnh ở hình nghiêng của Turnaround -> mét
# viền mặt nghiêng đo trên lưới 1 px: (cột, hàng)
VIEN=np.array([(815.5,80),(816,88),(816.5,95),(818,98),(820.5,101),(823,104),(821,107),(819.6,110),(818.6,112),(816,115),(813.5,118),(811,120.3)],float)
CUR=None; YN=0
def mat(P,ten):
    """Mặt, miệng, mắt: kéo đường giữa mặt về đúng viền; tròng mắt hẹp lại như mắt vẽ nghiêng."""
    global CUR,YN
    x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]
    if ten=='face':
        Y=np.linspace(yq(121),yq(80),40); Z=np.array([z[(x<.012)&(np.abs(y-v)<.005)].max() if ((x<.012)&(np.abs(y-v)<.005)).any() else np.nan for v in Y]); g=np.isfinite(Z); CUR=(Y,np.interp(Y,Y[g],Z[g]))
        YN=Y[CUR[1].argmax()]; dn=yq(104)-YN; Yd=Y+dn*np.exp(-((Y-YN)/.014)**2); print('mũi hạ (mm)',dn*1000); o=np.argsort(yq(VIEN[:,1])); T=np.interp(Yd,yq(VIEN[:,1])[o],zq(VIEN[:,0])[o]); d=T-CUR[1]; k=np.array([.25,.5,.25]); d=np.convolve(np.pad(d,1,mode='edge'),k,'valid'); CUR=(Y,d); print('viền nghiêng lệch (mm)',np.round(d[::4]*1000,1))
    V=np.zeros_like(P); w=ss(.0,.055,z)*ss(.070,.020,x); V[:,2]=np.interp(y,*CUR)*w; V[:,1]=(yq(104)-YN)*np.exp(-((y-YN)/.014)**2)*w
    ye=yq(94); V[:,1]-=(y-ye)*.17*np.exp(-((y-ye)/.034)**4)*ss(.02,.045,z) # mắt vẽ nghiêng thấp hơn
    if ten=='face': V[:,2]-=.018*ss(.066,.076,x)*ss(.045,.015,z)*ss(1.43,1.45,y)*ss(1.54,1.52,y) # tai lùi về sau
    return V
def trong(P):
    """Tròng mắt: NG_M nhô ra để thấy từ bên; NG_K lùi vào sau mí khi nhắm mắt."""
    M=np.zeros_like(P); K=np.zeros_like(P); K[:,2]-=.014; K[:,0]-=np.sign(P[:,0])*.004; z=P[:,2]
    for s in (P[:,0]>0,P[:,0]<0): c=(z[s].max()+z[s].min())/2; M[s,2]+=(z[s]-c)*.10+.001; M[s,0]+=np.sign(P[s,0])*.0025
    return {'NG_M':M,'NG_K':K}
def mai_(P):
    x,y=np.abs(P[:,0]),P[:,1]; V=np.zeros_like(P); V[:,1]-=.026*ss(.064,.046,x)*ss(1.575,1.505,y); V[:,2]+=.004*ss(.05,.02,x)*ss(1.60,1.53,y)
    e=ss(.052,.070,x)*ss(1.550,1.500,y); V[:,2]-=.026*e; V[:,0]+=np.sign(P[:,0])*.010*e; return V
def toc(P,b):
    """Lọn trước tai của bên đang nhìn: buông thẳng sát tai, khuất sau cổ áo."""
    x,y,z=P[:,0]*b,P[:,1],P[:,2]; w=ss(.004,.022,z)*ss(1.580,1.545,y)*(x>.05); q=w>.3; V=np.zeros_like(P)
    if not q.any(): return V
    B=np.linspace(1.18,1.58,30); zc=np.array([z[q&(np.abs(y-v)<.02)].mean() if (q&(np.abs(y-v)<.02)).any() else np.nan for v in B]); g=np.isfinite(zc); zc=np.interp(y,B[g],zc[g]); zt=np.interp(y,yq([200,128,110,95,80]),zq([800,796.5,794,792.5,792])); V[:,2]=(zt+(z-zc)*.55-z)*w; V[:,2]-=.024*(x>.05)*(1-w)*ss(-.075,-.045,z)*ss(.035,.01,z)*ss(1.36,1.42,y)*ss(1.525,1.505,y); return V # tóc sau tai vén ra để lộ tai
def hoa(P,fc,n0):
    """Hoa lùi về đúng chỗ của hình nghiêng (cột 788, hàng 74,5)."""
    a,t=np.meshgrid(np.linspace(-130,-60,71)*D,np.linspace(.4,1.7,60)); G=scalp(a.ravel(),t.ravel(),.0205); i=np.argmin((G[:,1]-yq(74.5))**2+(G[:,2]-zq(788))**2); f=G[i]; n=np.array([-1,.18,.10]); n/=np.linalg.norm(n)
    def khung(n): u=np.cross([0,1,0],n); u/=np.linalg.norm(u); return np.array([u,np.cross(n,u),n])
    print('hoa nghiêng',fc,'->',f); return (P-fc)@khung(n0).T@khung(n)+f-P
# ---- lớp tóc bên: hình nghiêng của Turnaround chiếu lên mặt cong ôm đầu, chỉ hiện khi máy quay nhìn ngang
X0,Y0,NP,KP=745,40,100,10
MN=[(757,92),(758.6,82),(760.6,74),(764,66.4),(769,59.6),(775,54.2),(783,50.4),(792,48.9),(802,49.9),(811,53.6),(818,59),(823,65),(826.4,73),(828.2,82),(828,90),(826.8,95),(824.3,98.4),(825.6,93),(825.4,90.5),(823.6,95.5),(819,100),(817.2,96),(818.3,92.5),(819.5,87.5),(818.2,91),(816.6,92.8),(817,88),(815.3,89.6),(813.9,86.6),(813.9,80),(814.7,74.6),(812,79),(808,83),(804,86.4),(801.4,89.6),(800.3,91.5),(800.3,96),(801.5,100),(804,105.4),(800.5,103.2),(797.5,100.4),(795,97.4),(794.4,101),(794.4,108),(796,118),(797,128.5),(794.6,128.5),(793.3,118),(791.8,108),(791.2,100),(790.8,96),(789.6,92.6),(787.4,91.2),(785.4,93),(784.8,98),(785.6,102),(784.6,106),(784,112),(783,124),(757,124)]
def tranh():
    import cv2,os; from PIL import Image; from mai import sac; from scipy import ndimage as nd
    im=np.array(Image.open(os.path.dirname(os.path.abspath(__file__))+'/mau/toc-nghieng.png').convert('RGB'))[:NP,X0-728:X0-728+NP].copy(); n=NP*KP; px=lambda L: np.round((np.array(L,float)-[X0,Y0])*KP).astype(np.int32)
    z=np.zeros((NP,NP),np.uint8); cv2.circle(z,(788-X0,75-Y0),7,255,-1); im=cv2.inpaint(im,z,3,cv2.INPAINT_TELEA)
    a=np.zeros((n,n),np.uint8); cv2.fillPoly(a,[px(MN)],255); cv2.polylines(a,[px([(824,67),(827,70.5),(829,75),(830.3,81),(830.2,86),(829.6,90.5)])],False,255,8); a=(cv2.GaussianBlur(a.astype(np.float32)/255,(0,0),3)>.5).astype(np.float32)
    big=sac(im,KP,24,.35); l=big@[.3,.59,.11]; ok=(a>0)&(nd.distance_transform_edt(a>0)>.7*KP)&~((big[...,0]-big[...,2]>14)&(l>75))&(l<175); ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); f=cv2.GaussianBlur(big[ix[0],ix[1]],(0,0),3); big=np.where(ok[...,None],big,f)
    Y_,X_=np.mgrid[0:n,0:n]/KP; q=(ss(103,109,Y_+Y0)*(np.abs(X_+X0-795.5)<4.5))[...,None]*.85; big=big*(1-q)+np.array([46,37,60])*(.8+.4*np.sin(X_*9)[...,None]*.3)*q
    d=nd.distance_transform_edt(a>0)/KP; big=big*(1-.55*np.exp(-(d/.55)**4))[...,None]
    yy,xx=np.mgrid[0:n,0:n]/KP; xx=xx+X0; yy=yy+Y0; r=np.where(xx<787,ss(105,96,yy),ss(113,104,yy))*np.maximum(ss(757,771,xx),ss(74,60,yy)); al=cv2.GaussianBlur(a,(0,0),1.2)*r
    return Image.fromarray(np.dstack([np.clip(big,0,255),al*255]).astype(np.uint8),'RGBA')
def tam(b,H):
    """Mặt cong cho lớp tóc bên b (-1 phải, 1 trái); H: các điểm tóc có sẵn, lớp này luôn nằm ngoài chúng."""
    from scipy.spatial import cKDTree; from scipy import ndimage as nd
    m=64; u=np.linspace(0,1,m); U,V=np.meshgrid(u,u); z=zq(X0+U*NP); y=yq(Y0+V*NP); q=1-((z+.009)/.130)**2-np.where(y>1.53,((y-1.53)/.136)**2,0); X=.120*np.sqrt(np.maximum(q,0)); h=H[(H[:,0]*b>0)&(H[:,1]>1.36)]; t=cKDTree(h[:,[2,1]]); g=np.zeros(m*m)
    for i,k in enumerate(t.query_ball_point(np.stack([z.ravel(),y.ravel()],-1),.007)): g[i]=np.percentile(np.abs(h[k,0]),92)+.003 if len(k)>3 else 0
    X=np.clip(np.maximum(X,np.minimum(g.reshape(m,m),.128)),.012,None); X=nd.gaussian_filter(nd.maximum_filter(X,3),1.3); k=ss(1.572,1.530,y); X=X*(1-k)+np.minimum(X,np.interp(z,[.052,.080],[.13,.010]))*k; P=np.stack([b*X,y,z],-1); N=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); N/=np.linalg.norm(N,axis=-1,keepdims=True)
    if N[...,0].mean()*b<0: N=-N
    a=(np.arange(m-1)[:,None]*m+np.arange(m-1)).ravel(); I=np.concatenate([np.stack([a,a+m,a+1],-1),np.stack([a+1,a+m,a+m+1],-1)]); p=P.reshape(-1,3); f=np.cross(p[I[:,1]]-p[I[:,0]],p[I[:,2]]-p[I[:,0]])
    if (f[:,0]*b).mean()<0: I=I[:,::-1]
    return p,N.reshape(-1,3),np.stack([U,V],-1).reshape(-1,2),I
