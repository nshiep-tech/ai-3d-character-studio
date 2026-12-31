# Tóc nhân vật chính theo ảnh mẫu: xoáy trên đỉnh, mái so le hở hai chân mày, lọn ôm má, vành tai lộ, tóc dài gợn nhẹ tới eo.
import numpy as np
R=np.random.default_rng(11); D=np.pi/180
C=np.array([0,1.542,-.008]); TILT=15*D; VLEN=.78   # VLEN: mét tóc trên một chiều cao ảnh
# bề rộng khối tóc đo từ hình Turnaround (nửa rộng nhìn trước, độ sâu phía sau) theo độ cao
YR=[1.04,1.10,1.15,1.20,1.25,1.30,1.35,1.40,1.45,1.50,1.55]; RX=[.106,.151,.182,.195,.192,.183,.171,.162,.144,.124,.1045]; RZ=[.165,.185,.197,.205,.200,.184,.163,.146,.132,.122,.118]
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def scalp(f,t,k=0):
    """Điểm trên lớp tóc theo toạ độ xoáy: f góc quanh xoáy (0 trước, dương bên trái nhân vật), t góc từ xoáy, k độ dày thêm."""
    f,t=np.broadcast_arrays(np.asarray(f,float),np.asarray(t,float)); x,y,z=np.sin(t)*np.sin(f),np.cos(t),np.sin(t)*np.cos(f); y,z=y*np.cos(TILT)-z*np.sin(TILT),z*np.cos(TILT)+y*np.sin(TILT)
    c=.114+.001*np.tanh(-z*4); x=x*(1+.055*np.sin(np.pi*np.clip(y*1.02,0,1))); P=C+np.stack([(.1045+k)*x,(.1115+k*.9)*y,(c+k)*z],-1); P[...,1]+=.0055*np.exp(-(P[...,0]/.042)**2)*ss(1.60,1.66,P[...,1]); return P
def smooth(P,n=2):
    for _ in range(n): Q=P.copy(); Q[1:-1]=.25*P[:-2]+.5*P[1:-1]+.25*P[2:]; P=Q
    return P
def resample(P,n):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; q=np.linspace(0,s[-1],n); return np.stack([np.interp(q,s,P[:,i]) for i in range(3)],-1),q
def lock(P,O,w,th,col,s,bend=.18):
    """Một lọn: đường giữa P, hướng ngoài O, nửa rộng w, dày th. Pháp tuyến gần như của cả khối tóc để mặt tóc liền, nét chia lọn nằm ở ảnh và viền."""
    n=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; O=O-(O*T).sum(1,keepdims=True)*T; O/=np.linalg.norm(O,axis=1,keepdims=True)+1e-9; B=np.cross(T,O); w=w[:,None]; th=th[:,None]
    sg=np.minimum(w*w*4.4,w*.4); xs=np.array([-1,-.55,0,.55,1]); ring=[P+B*w*x+O*(th*(1-x*x)-sg*x*x) for x in xs]+[P-O*(th*.4+sg*.3)]; nr=[B*x*bend+O for x in xs]+[-O]; us=list((xs+1)/2)+[.5]
    k=len(ring); V=np.stack(ring,1).reshape(-1,3); N=np.stack(nr,1).reshape(-1,3); N/=np.linalg.norm(N,axis=1,keepdims=True); U=np.stack([np.stack([np.full(n,(col+.01+x*.98)*.125),np.minimum(s/VLEN,.995)],-1) for x in us],1).reshape(-1,2)
    a=np.arange(n-1)[:,None]*k+np.arange(k)[None]; b=np.arange(n-1)[:,None]*k+(np.arange(k)+1)%k; return V,N,U,np.concatenate([np.stack([a,b,a+k],-1).reshape(-1,3),np.stack([b,b+k,a+k],-1).reshape(-1,3)])
def out(P,c=(0,1.52,-.012)): O=P-np.stack([np.full(len(P),c[0]),np.minimum(P[:,1],c[1]),np.full(len(P),c[2])],-1); return O/(np.linalg.norm(O,axis=1,keepdims=True)+1e-9)
def build(front=False): # front: mái dựng bằng lọn (bản cũ); mặc định mái lấy từ mai.py
    L=[]; col=[0]
    def add(P,w,th,n,s0=.0,tip=.06,root=.075,O=None,c=None,ex=.72): # tip: đoạn vuốt nhọn ở đuôi, mét
        P,s=resample(P,n); x=s/s[-1]; e=np.clip((s[-1]-s)/tip,0,1); pr=np.maximum(ss(-.1*root,root,s),.02)*e**ex*(1-.25*(1-e)); 
        col[0]+=1; L.append(lock(P,out(P) if O is None else O,np.maximum(w*pr,.0004),.0036*ss(.02,.14,s)*e**.6+.0004,(col[0]*3)%5 if c is None else c,s+s0))
    # ---- tóc dài: khối liền, sóng cùng nhịp giữa các lọn cạnh nhau, giữa lưng dài nhất
    def back(f0,yend,k,w,amp,t0=.05,tip=.15,curl=.03,ph=0,spread=0,n=34):
        sg=1 if np.sin(f0)>0 else -1; a0=abs((f0+np.pi)%(2*np.pi)-np.pi); t=np.linspace(t0,2.6,32); a1=max(a0,(107+.16*(a0/D-72))*D); A=a0+(a1-a0)*ss(1.33,1.86,t); P=scalp(sg*A,t,k*ss(t0,t0+.8,t)); lo=P[:,1]<1.542; q=np.arctan2(P[:,0]/.1045,(P[:,2]-C[2])/.121); P[lo,0]=((np.interp(P[:,1],YR,RX)+k)*np.sin(q))[lo]; P[lo,2]=(C[2]+(np.interp(P[:,1],YR,RZ)+k)*np.cos(q))[lo]; m=np.argmax(P[:,1]<1.485); P=smooth(P[:m],3); e=P[-1]; a=np.arctan2(abs(e[0])/.122,(e[2]-C[2])/.124); aa1=max(a,(103+spread*.5)*D)
        u=np.linspace(0,1,30)[1:]; y=e[1]+(yend-e[1])*u; d=1.485-y; aa=a+(aa1-a)*ss(0,.5,u); rx=k+np.interp(y,YR,RX); rz=k+np.interp(y,YR,RZ); wv=amp*ss(.04,.26,d)*np.sin(d*23+f0*1.0+ph); tx,tz=np.cos(aa),-np.sin(aa)*sg
        q=wv+sg*0; hk=np.clip((u-.50)/.50,0,1); hk=np.sin(hk*np.pi*1.18)*curl; X=rx*np.sin(aa)*sg+q*tx+sg*hk*(.35+.65*abs(np.sin(f0))); Z=C[2]+rz*np.cos(aa)+q*tz-hk*.8*np.abs(np.cos(aa)); P=smooth(np.concatenate([P,np.stack([X,y,Z],-1)]),4); add(P,w,1,n,tip=tip)
    yb=lambda f: 1.032+.090*(abs(abs(f)-180)/75)**1.5
    for f in np.linspace(76,284,15): back(f*D,yb((f+180)%360-180)+R.uniform(-.02,.05),.0,.043,.013,tip=.24,ph=R.normal(0,.25),curl=.014)
    for f in np.linspace(84,276,12)+R.normal(0,2,12): back(f*D,yb((f+180)%360-180)+R.uniform(-.03,.06),.005,.036,.019,tip=.26,ph=R.normal(0,.35),curl=.026)
    for f in np.linspace(90,270,9)+R.normal(0,5,9): back(f*D,yb((f+180)%360-180)+R.uniform(.02,.12),.009,.024,.026,t0=.2,ph=R.normal(0,.5),tip=.22,curl=.036)
    for f,y in ((82,1.10),(90,1.16),(104,1.13),(278,1.10),(270,1.16),(256,1.13)): back(f*D,y,.013,.0066,.026,t0=.5,ph=R.normal(0,.7),tip=.30,curl=.055,spread=-14,n=40)
    # ---- mái: đi theo da đầu từ xoáy, rời ở chân tóc rồi cong tới đầu mút (xt,yt)
    def bang(f0,f1,xt,yt,w,k,bow=0,yl=1.572,n=24,tip=.080,zin=.010):
        t=np.linspace(.04,1.7,40); f=(f0+(f1-f0)*ss(0,1.2,t))*D; P=scalp(f,t,k*ss(.05,.7,t)); m=np.argmax(P[:,1]<yl); P=P[:m]; e=P[-1]; g=P[-1]-P[-3]; g/=abs(g[1])+1e-9; v=np.linspace(0,1,12)[1:]; h=e[1]-yt; cx=e[0]+g[0]*h*.5+bow; X=(1-v)**2*e[0]+2*v*(1-v)*cx+v*v*xt; Y=e[1]-h*v; zz=lambda x: (.120+k)*np.sqrt(np.maximum(.05,1-(x/(.111+k))**2)); Z=e[2]+(zz(X)-zz(e[0]))*.92-zin*v*v+.004*np.sin(v*np.pi); P=smooth(np.concatenate([P,np.stack([X,Y,Z],-1)]),2); col[0]+=1; add(P,w,1,n,tip=tip,root=.10,c=5+col[0]//2%2,ex=.60)
    # tâm mái: mảng lớn, đầu mút lượn; hai khe hở trên chân mày ở x=±3 cm; mảng bên ôm khóe mắt xuống má
    if front:
     for f0,f1,x,y,w,k,b,t in ((-13,-11,-.0190,1.529,.0110,.0036,.002,.060),(-7,-6,-.0100,1.520,.0100,.0062,.004,.045),(0,-1,.0000,1.516,.0105,.0044,.004,.045),(6,5,.0095,1.519,.0100,.0066,.004,.045),(13,11,.0205,1.527,.0110,.0050,.003,.060),(-10,-9,-.0145,1.523,.0035,.0085,.004,.06),(3,2,.0050,1.514,.0035,.0085,.005,.06),(16,14,.0265,1.534,.0032,.0060,.003,.07)): bang(f0,f1,x,y,w,k,b,tip=t)
    for s in (-1,1):
        j=.002 if s<0 else 0
        for f0,f1,x,y,w,k,b,t in () if not front else ((19,22,.0430,1.538,.0095,.0034,.002,.080),(25,28,.0500,1.529,.0100,.0052,.004,.070),(35,37,.0600,1.518,.0125,.0050,.004,.065),(46,46,.0700,1.500,.0150,.0062,.005,.050),(41,41,.0655,1.506,.0040,.0085,.005,.06),(54,54,.0700,1.462,.0140,.0070,.013,.060),(50,50,.0660,1.474,.0045,.0098,.012,.07),(67,66,.0800,1.478,.0150,.0040,.006,.06)): bang(s*f0,s*f1,s*x,y+j,w,k,s*b,zin=.010+.008*(f1>50),tip=t)
        # lọn mảnh dài buông trước tai xuống ngực
        for f,ye,w,x1,z1,p in ((70,1.23,.0095,.108,.088,0),(76,1.31,.0060,.122,.066,1.2)):
            t=np.linspace(.3,2.0,26); P=scalp(s*f*D,t,.0085*ss(.3,1.1,t)); P=P[:np.argmax(P[:,1]<1.52)]; e=P[-1]; u=np.linspace(0,1,34)[1:]; y=e[1]+(ye-e[1])*u; X=e[0]+(s*x1-e[0])*ss(.1,.8,u)+s*.012*np.sin(u*7.5+p)*ss(.1,.5,u)-s*.006*ss(.05,.25,u)*ss(.5,.3,u); Z=e[2]+(z1-e[2])*ss(.30,.74,u)+.004*np.sin(u*6); P=smooth(np.concatenate([P,np.stack([X,y,Z],-1)]),3); add(P,w,1,36,tip=.22)
        # sợi tơ cong hai bên thái dương như ảnh mẫu
        P=scalp(s*np.linspace(66,84,14)*D,np.linspace(.5,1.35,14),.010*ss(0,.7,np.linspace(0,1,14))); e=P[-1]; u=np.linspace(0,1,16)[1:,None]; P=smooth(np.concatenate([P,e+u*[s*.016,-.085,.012]+np.sin(u*np.pi)*[s*.014,0,0]]),2); add(P,.0024,1,24,tip=.10)
    # lọn vòng lên ở xoáy như ảnh mẫu
    for f0,f1,kk in () if not front else ((-28,-60,.004),(24,64,.004)):
        t=np.linspace(.0,.95,22); u=t/.95; add(scalp((f0+(f1-f0)*u)*D,t+.03,.003+kk*np.sin(np.pi*np.minimum(1,u*1.35))**1.0*(u<.75)),.0062,1,20,tip=.05,root=.02,c=2)
    # ---- lớp nền: chỏm đầu và màn tóc trong, không để hở da đầu
    def grid(P,uv):
        n,m=P.shape[:2]; N=np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1)); N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9
        if (N*(P-C)*[1,0,1]).sum()<0: N=-N
        a=(np.arange(n-1)[:,None]*m+np.arange(m-1)).ravel(); L.append((P.reshape(-1,3),N.reshape(-1,3),uv.reshape(-1,2),np.concatenate([np.stack([a,a+m,a+1],-1),np.stack([a+1,a+m,a+m+1],-1)])))
    F=np.linspace(-np.pi,np.pi,49); T=np.linspace(0,1,13); lim=np.interp(np.abs(F)/D,[0,45,70,95,120,180],[50,64,95,101,114,118])*D; P=np.stack([scalp(F,.02+lim*u,-.003) for u in T]); uv=np.stack([np.stack([np.full(49,.945)+.02*np.sin(F),np.full(49,.02+u*.2)],-1) for u in T]); grid(P,uv); V,N,U,I=L[-1]; q=V-C; L[-1]=(V,q/np.linalg.norm(q,axis=1,keepdims=True),U,I)
    A=np.linspace(108,252,30)*D; Y=np.linspace(1.50,1.25,14)[:,None]; Y=Y+(1.5-Y)*np.maximum(.85*np.abs(np.linspace(-1,1,30))**2.5,.05+.30*(np.arange(30)*7%5)/4); P=np.stack([(.104+.088*ss(1.47,1.16,Y))*np.sin(A)+.004*np.sin(A*14),Y,C[2]+(.120+.062*ss(1.47,1.16,Y))*np.cos(A)],-1); uv=np.stack([np.stack([np.full(30,.945),np.full(30,.3+.03*i)],-1) for i in range(14)]); grid(P,uv)
    import mai; b=0; o=[[],[],[],[]]
    for V,N,U,I in L: # tóc sau lấy thẳng hình sau của ảnh mẫu; hai bên dùng dải lọn cùng tông
        q=V[V[:,1]<1.50] if (V[:,1]<1.50).any() else V; a=abs(np.arctan2(q[:,0].mean(),q[:,2].mean()-C[2])/D); h_=np.clip((V[:,1]-1.55)/.1115,0,1); U=mai.uv(V[:,0],V[:,1],(np.interp(V[:,1],YR,RX)+.008)*np.sqrt(1-.93*h_*h_)) if a>124 and len(V)<400 else mai.uvn(V[:,2],V[:,1]) if a>79 and len(V)<400 and np.ptp(V[:,1])>.36 else U*[1/3,1]+[2/3,0]
        o[0].append(V);o[1].append(N);o[2].append(U);o[3].append(I+b); b+=len(V)
    return [np.concatenate(x) for x in o]
def paint(w=2048,h=1024):
    """Ảnh tóc: 8 cột lọn (cột cuối là nền trơn). Trả về màu và mảng vệt sáng, trục dọc là chiều dài thật của tóc."""
    r=np.random.default_rng(5); yy,xx=np.mgrid[0:h,0:w]; v=yy/h; q=np.ones((h,w)); hi=np.zeros((h,w)); cw=w//8
    for k in range(7):
        s=np.s_[:,k*cw:(k+1)*cw]; c=(xx[s]-k*cw)/cw; y=v[s]; g=np.full_like(c,(1.0,.93,1.06,.97,1.03,.95,1.0)[k]); e=np.minimum(c,1-c); tp=(1 if k==2 else .55+.45*ss(.05,.26,y)); g*=1-tp*(.42*np.exp(-(e/.028)**2)+.10*np.exp(-e/.12))
        for _ in range(1 if k>4 else 3): c0=r.uniform(.12,.88); a,b=sorted(r.uniform(0,1.1,2)); g*=1-r.uniform(.12,.30)*np.exp(-((c-c0-.05*np.sin(y*r.uniform(2,5)+r.random()*6))/r.uniform(.006,.014))**2)*ss(a-.08,a+.08,y)*ss(b+.08,b-.08,y)
        for _ in range(3): c0=r.uniform(.15,.85); g*=1+.10*np.exp(-((c-c0-.04*np.sin(y*4))/.07)**2)
        q[s]=g; x=0
        while x<1: # vệt sáng gãy khúc quanh đầu
            d=r.uniform(.07,.20); a=.120+r.normal(0,.005); b=a+r.uniform(.016,.040); m=(c>=x+.008)&(c<x+d); t=(c-x)/d; hi[s]=np.maximum(hi[s],m*r.uniform(.45,1)*ss(a-.004,a+.002,y+.006*np.abs(t-.5))*ss(b+.004,b-.004,y-.012*np.abs(t-.5))); x+=d
        for _ in range(4): c0=r.uniform(.1,.9); a=r.uniform(.35,.75); hi[s]=np.maximum(hi[s],.28*np.exp(-((c-c0-.04*np.sin(y*5))/.02)**2)*np.exp(-((y-a)/.09)**2))
    q[:,7*cw:]=.62; t=ss(.30,.95,v)[...,None]; base=q[...,None]*(np.array([226,222,226])*(1-t)+np.array([255,236,248])*t); 
    for k in range(7): # ánh tím mận: mảng sáng rộng ở vài lọn trên đỉnh, đuôi mái ngả nâu hồng như ảnh mẫu
        s=np.s_[:,k*cw:(k+1)*cw]; c=(xx[s]-k*cw)/cw; m=(ss(.10,.30,c)*ss(.95,.60,c)*ss(.125,.02,v[s])*(.75 if k in (1,3) else .25)+(ss(.13,.25,v[s])*.80 if k>4 else ss(.45,.9,c)*ss(.25,.6,v[s])*.22*(k%2)))[...,None]; base[s]=base[s]*(1+m*np.array([.75,.38,.55]))
    base*=.60; return np.clip(base,0,255).astype(np.uint8),(np.clip(hi,0,1)[...,None]*np.array([214,186,226])).astype(np.uint8)
# --- xương lò xo của tóc
CH=[-72,72,-112,112,-138,138,-162,162]; YS=[1.45,1.36,1.27,1.18,1.09]
def chains():
    o=[]
    for i,f in enumerate(CH):
        s=np.sign(f); a=abs(f)*D; pts=[]
        for y in YS:
            u=np.clip((1.53-y)/.44,0,1); pts.append([s*np.interp(y,YR,RX)*np.sin(a),y,C[2]+(np.interp(y,YR,RZ)*np.cos(a) if abs(f)>90 else .035+.07*u)])
        o.append((f'HairM_{i}',np.array(pts)))
    return o
def weights(V,ix,head):
    f=np.arctan2(V[:,0],V[:,2]-C[2])/D; n=len(V); J=np.zeros((n,4),int); W=np.zeros((n,4)); A=np.array(CH,float)
    for i in range(n):
        d=np.abs((A-f[i]+180)%360-180); k=np.argsort(d)[:2]; q=1/(d[k]+4)**2; q/=q.sum()
        y=V[i,1]; h=np.clip((1.49-y)/.04,0,1); x=np.clip((YS[0]-y)/.09,0,len(YS)-1); a=int(min(x,len(YS)-2)); b=x-a
        if h<1: J[i,0]=head; W[i,0]=1-h; J[i,1]=ix[k[0]][0]; W[i,1]=h*q[0]; J[i,2]=ix[k[1]][0]; W[i,2]=h*q[1]; continue
        for c in (0,1): J[i,2*c]=ix[k[c]][a]; W[i,2*c]=q[c]*(1-b); J[i,2*c+1]=ix[k[c]][a+1]; W[i,2*c+1]=q[c]*b
    return J,W
