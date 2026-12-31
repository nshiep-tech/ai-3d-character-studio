# Lớp tóc trước (đỉnh, mái, lọn ôm má): mặt cong ôm đầu, màu và đường cắt mái chiếu thẳng từ ô Expressions của ảnh mẫu (mau/mat-cuoi.png, 154x207 px).
import os,numpy as np,cv2; from PIL import Image; from scipy.optimize import least_squares; from scipy.interpolate import RBFInterpolator
from scipy import ndimage as nd; from hair import scalp,ss,D,C,resample
HERE=os.path.dirname(os.path.abspath(__file__)); K=6; F0,F1=-104,104; TW,TH=2048,1536
# mốc trên mô hình (m) và trên ảnh (px): hai mắt, mũi, miệng, cằm, tai, xoáy tóc
A=np.array([[-.0425,1.5018,.0698],[.0425,1.5018,.0698],[0,1.448,.0815],[0,1.4125,.070],[-.082,1.503,-.006],[-.080,1.449,.010],[0,1.650,.021]]); Q=np.array([[67,103],[118,105],[93,134],[94,163],[25,101],[38,134],[94,14]],float); YAW=20*D
def sac(im,k,n=26,mo=0):
    """Phóng ảnh vẽ lên k lần rồi làm nét kiểu nét mực (lọc sốc): mảng màu phẳng, mép gọn, không bệt."""
    h,w=im.shape[:2]; o=np.array(Image.fromarray(im).resize((w*k,h*k),Image.BICUBIC)).astype(np.float32); o=cv2.GaussianBlur(o,(0,0),k*mo) if mo else o
    for _ in range(n):
        l=cv2.GaussianBlur(o@np.array([.3,.59,.11],np.float32),(0,0),k*.30); gx,gy=cv2.Sobel(l,cv2.CV_32F,1,0),cv2.Sobel(l,cv2.CV_32F,0,1); xx,yy,xy=cv2.Sobel(l,cv2.CV_32F,2,0),cv2.Sobel(l,cv2.CV_32F,0,2),cv2.Sobel(l,cv2.CV_32F,1,1); d=np.tanh((gx*gx*xx+2*gx*gy*xy+gy*gy*yy)/(gx*gx+gy*gy+4)/1.5)[...,None]
        e=np.ones((3,3),np.uint8); o=np.where(d>0,o+.35*d*(cv2.erode(o,e)-o),o-.35*d*(cv2.dilate(o,e)-o))
    return np.clip(o,0,255)
M=1.655/473; EX=[] # nửa bề rộng khối tóc trong hình sau, theo hàng ảnh
def uv(x,y,hw):
    """Điểm tóc sau lưng (mét) -> hình sau của ảnh mẫu; hw là nửa bề rộng khối tóc 3D ở độ cao đó, đuôi tóc nén vào hàng cuối còn tóc."""
    if not EX: atlas()
    v=481-y/M; v=np.where(v>125,125+(v-125)*39/62,v); v=np.clip(v,17.5,164); q=np.clip(x/hw,-1.25,1.25); q=np.where(abs(q)>.7,np.sign(q)*(.7+.24*np.tanh((abs(q)-.7)/.3)),q); return np.stack([(71-q*np.interp(v,np.arange(210),EX[0])+.5)/420,(v+.5)/210],-1)
def uvn(z,y):
    """Tóc bên -> hình nghiêng của ảnh mẫu (chóp mũi ở cột 95, z = 0,099)."""
    if not EX: atlas()
    v=481-y/M; v=np.where(v>125,125+(v-125)*36/62,v); v=np.clip(v,14,160); q=95+(z-.099)/M; a,b=np.interp(v,np.arange(210),EX[1]),np.interp(v,np.arange(210),EX[2]); m,h=(a+b)/2,(b-a)/2; t=(q-m)/h; t=np.where(abs(t)>.75,np.sign(t)*(.75+.22*np.tanh((abs(t)-.75)/.22)),t); return np.stack([(140+m+t*h+.5)/420,(v+.5)/210],-1)
def nghieng(k):
    im=np.array(Image.open(HERE+'/mau/toc-nghieng.png').convert('RGB')); w=np.linspace(0,1,26)[:,None,None]; im=im.copy(); im[26:52,50:70]=im[23:26,50:70].mean(0)*(1-w)+im[26:52,42:44].mean(1,keepdims=True)*w*.5+im[23:26,50:70].mean(0)*w*.5; c=im.astype(int); l=c@[3,6,1]/10; Y=np.arange(210)[:,None]; X=np.arange(140)[None]
    hr=(l<112)&~((c[...,2]-c[...,0]>17)&(Y>85))&(c[...,0]-c[...,2]<26)&(Y<165)&(X<np.where(Y<24,74,np.where(Y<51,69,51))); hr=cv2.morphologyEx(hr.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,lb,st,_=cv2.connectedComponentsWithStats(hr); hr=lb==1+st[1:,4].argmax(); o=[]
    for f in (np.min,np.max): q=np.array([f(np.where(r)[0]) if r.any() else np.nan for r in hr]); g=np.isfinite(q); o.append(nd.gaussian_filter1d(nd.median_filter(np.interp(np.arange(210),np.where(g)[0],q[g]),15),7))
    hr=nd.binary_erosion(hr); ix=nd.distance_transform_edt(~hr,return_distances=False,return_indices=True); g=im[ix[0],ix[1]]; b=cv2.GaussianBlur(g,(0,0),4)*.2+np.array([50,41,64])*.8; d=nd.distance_transform_edt(~hr)[...,None]; return sac(np.where(d>1.5,b,g).astype(np.uint8),k,22,.62),o[0]+2,o[1]-1.5
def atlas(k=7):
    """Tấm màu cho tóc dài: nửa trái là hình sau của ảnh mẫu, nửa phải là dải lọn (hair.paint) cùng tông cho hai bên và mặt trong."""
    import hair as H; im=np.array(Image.open(HERE+'/mau/toc-sau.png').convert('RGB')); c=im.astype(int); l=c@[3,6,1]/10; Y=np.arange(len(c))[:,None]; X_=np.arange(140)[None]; hr=(l<112)&~((c[...,2]-c[...,0]>17)&(Y>140))&(c[...,0]-c[...,2]<26)&(Y<168)
    hr=cv2.morphologyEx(hr.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,lb,st,_=cv2.connectedComponentsWithStats(hr); hr=lb==1+st[1:,4].argmax()
    hw=np.array([max(3,min(71-np.where(r[:72])[0].min(),np.where(r[71:])[0].max())) if r[:72].any() and r[71:].any() else np.nan for r in hr]); g=np.isfinite(hw); hw=np.interp(np.arange(210),np.where(g)[0],hw[g]); EX[:]=[nd.gaussian_filter1d(nd.median_filter(hw,21),13)-1]
    hr=nd.binary_erosion(hr); ix=nd.distance_transform_edt(~hr,return_distances=False,return_indices=True); g=im[ix[0],ix[1]]; b=cv2.GaussianBlur(g,(0,0),5); d=nd.distance_transform_edt(~hr)[...,None]; g=np.where(d>1.5,b,g).astype(np.uint8); A=sac(g,k,22,.62)
    p,h=H.paint(1960,1470); B=cv2.resize(p.astype(np.float32)/255*np.array([80,64,98],np.float32)+h*.16,(980,1470),interpolation=cv2.INTER_AREA); G,l_,r_=nghieng(k); G=np.maximum(G,[36,28,48]); EX.extend([l_,r_]); return np.concatenate([A,G,np.clip(B,0,255)],1)
def rot(q):
    y,x,r=YAW,q[0],q[1]; c,s=np.cos,np.sin; return np.array([[c(r),-s(r),0],[s(r),c(r),0],[0,0,1]])@np.array([[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]])@np.array([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]])
def flat(q,P): v=(P-[0,1.53,0])@rot(q).T; return np.stack([q[3]+q[2]*v[...,0],q[4]-q[2]*v[...,1]],-1)
fit=least_squares(lambda q:(flat(q,A)-Q).ravel(),[.1,0,640,80,90],loss='soft_l1',f_scale=4).x; res=RBFInterpolator(flat(fit,A),Q-flat(fit,A),kernel='thin_plate_spline',smoothing=0); print('khớp ô mặt: ngẩng',round(fit[0]/D,1),'nghiêng',round(fit[1]/D,1),'px/m',round(fit[2]),'lệch',np.abs(flat(fit,A)-Q).max(1).round(1))
def proj(P): s=P.shape; p=flat(fit,P.reshape(-1,3)); return (p+np.clip(res(p),-14,14)).reshape(*s[:-1],2)
def surface(nf=105,n=72):
    f=np.linspace(F0,F1,nf); out=[]
    for a in f*D:
        t=np.linspace(.0,2.0,90); P=scalp(a,t,(.0045+(.0085-.004*ss(55,95,abs(a/D)))*ss(0,.55,t))); m=max(3,int(np.argmax(P[:,1]<1.572))); P=P[:m]; e=P[-1]; y=np.linspace(e[1],1.440,40)[1:]; u=(e[1]-y)/(e[1]-1.44); r0=np.hypot(e[0]/.1045,(e[2]-C[2])/.117); az=np.arctan2(e[0]/.1045,(e[2]-C[2])/.117)
        ax=.1045*r0*(1+.02*np.sin(u*np.pi)-.10*u); bz=.117*r0*(1+.035*np.sin(u*2.4)-.13*u); P=np.concatenate([P,np.stack([ax*np.sin(az),y,C[2]+bz*np.cos(az)],-1)]); out.append(resample(P,n)[0])
    P=np.stack(out,1)
    for _ in range(2): P[:,1:-1]=.25*P[:,:-2]+.5*P[:,1:-1]+.25*P[:,2:]; P[1:-1]=.25*P[:-2]+.5*P[1:-1]+.25*P[2:]
    return P
# đường đuôi mái dò tay trên lưới 5 px của ảnh mẫu (vùng da, theo chiều trái sang phải)
DA=[(0,91),(18,95),(31,98.5),(36,106),(40,114),(45,121.5),(49.5,125.5),(47.3,118),(45,109),(47,115),(50,121),(55,126.5),(60.5,129.3),(54.5,124),(51,118),(49,110),(48.2,101),(48.4,94.5),(55,88.8),(60,83.6),(64,78),(67.5,72.5),(71.5,65.5),(69.5,71),(66.5,77),(63,83),(60,88.8),(65,86),(70,80.5),(75,73.5),(79,67),(82.5,60),(85.6,53),(85.4,62),(84.8,72),(83.4,80),(81.6,89),(86,84),(90,78),(92.8,71.5),(92.6,78),(91,86),(89,91.5),(86,95.4),(91.5,95),(96,93.3),(100,90),(103.5,87),(101,91.5),(97.4,95),(102,93),(106,87.5),(110,80),(112.8,71),(113.2,78),(112,86),(110,91.5),(106.5,96.2),(112,92),(116,85),(118,78),(119,66),(119.4,56),(122,64),(124.6,73),(126,80),(126.3,87),(125.6,92),(128.5,86),(129.8,79),(130,71),(131.7,77),(133.6,83),(134.6,92),(135.5,101),(136,112),(137,130),(154,130),(154,207),(0,207)]
def art():
    im=np.array(Image.open(HERE+'/mau/mat-cuoi.png').convert('RGB')); h,w=im.shape[:2]; z=np.zeros((h,w),np.uint8); cv2.ellipse(z,(26,64),(13,15),0,0,360,255,-1); cv2.ellipse(z,(23,80),(3,6),10,0,360,255,-1); im=cv2.inpaint(im,z,4,cv2.INPAINT_TELEA)
    z[:]=0 # nét chân mày vẽ xuyên qua mái: xoá, chân mày đã có ở mặt
    for p in ([(63,75.5),(68,73.2),(75.5,72.3)],[(84,72.8),(88,74),(91,75.2)],[(124,76.8),(128,78),(132.5,79.6)]): cv2.polylines(z,[np.int32(p)],False,255,3)
    im=cv2.inpaint(im,z,3,cv2.INPAINT_TELEA); big=sac(im,K,18); l=big@[.3,.59,.11]; bad=(l>104)|(big[...,0]-big[...,2]>34)&(l>58)
    a=np.ones(l.shape,np.float32); cv2.fillPoly(a,[np.round(np.array(DA)*K).astype(int)],0.); a=(cv2.GaussianBlur(a,(0,0),2.2)>.5).astype(np.float32); bad=cv2.dilate(bad.astype(np.uint8),np.ones((5,5),np.uint8))>0; bad&=(np.arange(h*K)[:,None]>50*K)&((np.arange(h*K)[:,None]>96*K)|cv2.dilate((a==0).astype(np.uint8),np.ones((2*K+1,2*K+1),np.uint8))>0)
    ok=~bad&(a>0); ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); big=np.where((bad|(a==0))[...,None],cv2.GaussianBlur(big[ix[0],ix[1]],(0,0),2.5),big)
    e=nd.distance_transform_edt(a>0)/K; e[:52*K]=9; big=big*(1-.72*np.exp(-(e/.75)**4))[...,None].astype(np.float32) # nét mực viền đuôi mái
    return big,a
def lui(P):
    """Đẩy mái và lọn ôm má lùi về sau theo hình nghiêng của ảnh mẫu; nhìn thẳng không đổi vì chỉ dời theo z."""
    P=P.copy(); x,y=abs(P[...,0]),P[...,1]; zt=np.interp(x,[0,.018,.040,.060,.078,.095,.12],[.114,.112,.095,.070,.040,.012,-.015]); e=ss(.055,.085,x); P[...,2]-=np.maximum(P[...,2]-zt,0)*(ss(1.605,1.535,y)*(1-e)+ss(1.548,1.512,y)*e); return P
def build():
    P=surface(); n,m=P.shape[:2]; big,a=art(); f=np.linspace(F0,F1,TW); X=[cv2.resize(P[...,i].astype(np.float32),(TW,TH),interpolation=cv2.INTER_LINEAR) for i in range(3)]; S=np.stack(X,-1); lay=[]
    for s in (1,-1):
        p=(proj(S*[s,1,1])*K).astype(np.float32); lay.append((cv2.remap(big,p[...,0],p[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),cv2.remap(a,p[...,0],p[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)))
    g_=(col0:=lay[0][0])@np.array([.3,.59,.11],np.float32); lay[0]=(col0*(1-.62*ss(85,150,g_)*ss(14,30,f)[None,:]*ss(.18,.30,np.linspace(0,1,TH))[:,None])[...,None],lay[0][1]); vv=np.linspace(0,1,TH)[:,None]; w=np.broadcast_to(ss(22,31,f)[None,:],(TH,TW)).astype(np.float32); col=lay[0][0]*(1-w[...,None])+lay[1][0]*w[...,None]; al=lay[0][1]*(1-w)+lay[1][1]*w
    ramp=np.clip((66+30*ss(.78,.70,vv)+8*ss(.50,.12,vv)-abs(f)[None,:])/9,0,1); al=al*(ramp>.02); q_,lb,st,_=cv2.connectedComponentsWithStats((al>.5).astype(np.uint8)); al=al*np.isin(lb,[0]+[i for i in range(1,q_) if st[i,4]>9000])
    e=cv2.GaussianBlur((al>.5).astype(np.float32),(0,0),1.2); inn=cv2.erode((al>.6).astype(np.uint8),np.ones((9,9),np.uint8)).astype(np.float32); sm=cv2.GaussianBlur(col*inn[...,None],(0,0),7)/np.maximum(cv2.GaussianBlur(inn,(0,0),7),1e-3)[...,None]; col=np.where(inn[...,None]>0,col,sm) # mép không dính màu da
    P=lui(P); tex=Image.fromarray(np.dstack([np.clip(col,0,255),e*255*np.where(vv<.72,ramp,1)]).astype(np.uint8),'RGBA'); N=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9
    if (N*(P-C)).sum()<0: N=-N
    N[0]=[0,1,.2]; U,V=np.meshgrid(np.linspace(0,1,m),np.linspace(0,1,n)); q=(np.arange(n-1)[:,None]*m+np.arange(m-1)).ravel(); I=np.concatenate([np.stack([q,q+m,q+1],-1),np.stack([q+1,q+m,q+m+1],-1)])
    k=(e>.02).astype(np.uint8); k=cv2.dilate(k,np.ones((9,9),np.uint8)); c=np.array([k[max(0,int(v0*(TH-1))-22):int(v0*(TH-1))+23,max(0,int(u0*(TW-1))-20):int(u0*(TW-1))+21].any() for v0,u0 in zip(V.ravel(),U.ravel())]); I=I[c[I].any(1)]; r=np.unique(I); mp=np.full(n*m,-1); mp[r]=np.arange(len(r))
    return P.reshape(-1,3)[r],N.reshape(-1,3)[r],np.stack([U,V],-1).reshape(-1,2)[r],mp[I],tex
if __name__=='__main__':
    P,N,U,I,t=build(); print(len(P),len(I)); b=Image.new('RGB',t.size,(150,230,170)); b.paste(t,(0,0),t); import sys; b.save(sys.argv[1])
