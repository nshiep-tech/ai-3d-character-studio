# Tóc dài gợn sóng của nhân vật chính: từng lọn dựng theo đường cong, bám hộp sọ rồi buông tới eo.
import numpy as np
R=np.random.default_rng(11); D=np.pi/180
C=np.array([0,1.535,-.008])
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def scalp(f,t,k=0):
    """Điểm trên lớp tóc: f góc quanh đầu (0 trước, dương là bên trái nhân vật), t góc từ đỉnh, k độ dày thêm."""
    f=np.asarray(f,float); t=np.asarray(t,float); c=np.where(np.cos(f)>0,.116,.132)
    return C+np.stack([(.112+k)*np.sin(t)*np.sin(f),(.110+k*.9)*np.cos(t),(c+k)*np.sin(t)*np.cos(f)],-1)
def smooth(P,n=2):
    for _ in range(n): Q=P.copy(); Q[1:-1]=.25*P[:-2]+.5*P[1:-1]+.25*P[2:]; P=Q
    return P
def lock(P,O,w,th,part,u0,ou):
    """Một lọn: đường giữa P, hướng ra ngoài O, nửa bề rộng w, độ dày th; mặt cắt hình thoi dẹt có sống giữa."""
    n=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; O=O-(O*T).sum(1,keepdims=True)*T; O/=np.linalg.norm(O,axis=1,keepdims=True)+1e-9; B=np.cross(T,O)
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; s/=s[-1]; w=w[:,None]; th=th[:,None]
    sg=np.minimum(w*w*4.2,w*.4); ring=[P-B*w-O*sg,P-B*w*.5+O*(th*.8-sg*.25),P+O*th,P+B*w*.5+O*(th*.8-sg*.25),P+B*w-O*sg,P-O*(th*.5+sg*.3)]; nr=[-B*.45+O,-B*.2+O,O,B*.2+O,B*.45+O,-O]; us=[0,.25,.5,.75,1,.5]
    k=len(ring); V=np.stack(ring,1).reshape(-1,3); N=np.stack(nr,1).reshape(-1,3); N/=np.linalg.norm(N,axis=1,keepdims=True); U=np.stack([np.stack([np.full(n,u0+x*ou),s],-1) for x in us],1).reshape(-1,2)
    a=np.arange(n-1)[:,None]*k+np.arange(k)[None]; b=np.arange(n-1)[:,None]*k+(np.arange(k)+1)%k; I=np.concatenate([np.stack([a,b,a+k],-1).reshape(-1,3),np.stack([b,b+k,a+k],-1).reshape(-1,3)])
    return V,N,U,I
def build():
    L=[]
    def add(P,O,w,th,bang,col): L.append(lock(P,O,w,th,bang,(.5 if bang else 0)+col*.125,.125))
    prof=lambda n,a=.18,p=1.4: np.minimum(1,ss(-.12,a,np.linspace(0,1,n))*.9+.1)*(1-np.linspace(0,1,n)**p*.97)
    # --- mảng tóc sau và hai bên, ba lớp
    def back(f0,t0,yend,k,w,wave,ph,thin=False,flick=.02):
        n=26 if not thin else 40; sg=np.sign(np.sin(f0)) or 1; a=abs((f0+np.pi)%(2*np.pi)-np.pi); t1=92*D; m=9; t=np.linspace(t0,t1,m); a0=a; fs=lambda x: sg*(a0+(max(a0,106*D)-a0)*ss(60*D,92*D,x)) if not thin else f0; P=[scalp(fs(x),x,k) for x in t]; a=abs(fs(t1)) if not thin else a; y0=P[-1][1]
        u=np.linspace(0,1,n-m+1)[1:]; a1=max(a,118*D) if not thin else a; aa=a+(a1-a)*ss(0,.35,u); ys=y0+(yend-y0)*u
        rx=.112+k+.108*ss(.10,.80,u)-.022*ss(.8,1,u)+.012*np.sin(u*6+ph); rz=.132+k+.022*ss(0,.5,u)+.032*ss(.4,1,u); 
        q=wave*ss(.10,.75,u)*np.sin(u*(10 if not thin else 8)+ph); tx,tz=np.cos(aa)*sg,-np.sin(aa)
        X=rx*np.sin(aa)*sg+q*tx+flick*sg*np.sin(aa)*ss(.8,1,u); Z=C[2]+rz*np.cos(aa)+q*tz-flick*.6*ss(.82,1,u); P=np.concatenate([P,np.stack([X,ys,Z],-1)]); P=smooth(P,2)
        O=P-np.stack([np.zeros(n),np.minimum(P[:,1],C[1]),np.full(n,C[2])],-1); O=O/np.linalg.norm(O,axis=1,keepdims=True)
        add(P,O,w*prof(n,.22,3.0),(.0042 if not thin else .0018)*prof(n,.2,2.6)+.0003,False,R.integers(4))
    for f in np.linspace(64,296,15): back(f*D,(9+R.random()*4)*D,1.055+R.random()*.045,0,.040,.024,f*D*2.5)
    for f in np.linspace(72,288,13)+R.normal(0,2,13): back(f*D,(6+R.random()*4)*D,1.025+R.random()*.06,.007,.036,.056,f*D*2.5+R.normal(0,.5),flick=.035)
    for f in np.linspace(78,282,11)+R.normal(0,4,11): back(f*D,(14+R.random()*16)*D,1.03+R.random()*.10,.012,.022,.072,f*D*2.5+R.normal(0,.9),flick=.05)
    for f in (158,170,180,190,202): back(f*D,16*D,1.03+R.random()*.03,.004,.034,.016,R.random()*6)
    for f in (92,104,268,256): back(f*D,(30+R.random()*25)*D,1.10+R.random()*.14,.016,.0068,.034,R.random()*6,True,.06)
    # --- mái: rẽ từ đỉnh đầu, đuôi nhọn, so le
    def bang(f0,f1,yend,w,k,curve=0,t0=8,pw=2.8):
        n=13; u=np.linspace(0,1,n); t0*=D; t1=88*D; f=(f0+(f1-f0)*ss(0,.85,u)+curve*np.sin(u*np.pi))*D; P=scalp(f,t0+(t1-t0)*u,k); m=8; d=np.linspace(P[-1][1],yend,m)[1:]; v=np.linspace(0,1,m)[1:]; e=P[-1]; g=np.sign(f1) or 1
        X=e[0]*(1-.05*v*v)+g*.007*v*v*(1 if abs(f1)<40 else -.6); Z=e[2]-(.010 if yend>1.48 else .016)*v*v; P=smooth(np.concatenate([P,np.stack([X,d,Z],-1)]),2); n=len(P); O=P-(C-[0,.03,0]); O/=np.linalg.norm(O,axis=1,keepdims=True); add(P,O,w*prof(n,.3,pw),.0034*prof(n,.25,2.5)+.0003,True,R.integers(4))
    # mái theo mặt Front: chụm lớn giữa trán, hở nhẹ hai bên chân mày, hai mảng quét ra đuôi mắt
    for f0,f1,y,w in ((-40,-42,1.500,.018),(-27,-30,1.519,.018),(-13,-15,1.524,.018),(0,-1,1.513,.018),(13,14,1.524,.018),(27,29,1.519,.018),(40,42,1.500,.018)): bang(f0,f1,y,w,.001)
    for f0,f1,y,w,k,c in ((-3,-7,1.500,.0165,.006,2),(4,3,1.494,.0165,.0075,-2),(-8,-12,1.508,.0125,.0045,2),(10,9,1.505,.0130,.0055,-2),(-12,-27,1.512,.0165,.0050,0),(-20,-36,1.497,.0190,.0062,2),(17,30,1.510,.0165,.0052,0),(24,38,1.496,.0185,.0064,-2),(-1,-3,1.497,.0065,.0095,0),(-26,-41,1.488,.0095,.0085,2),(30,43,1.488,.0090,.0085,-2)): bang(f0,f1,y,w,k,c)
    for s in (-1,1):
        bang(s*34,s*49,1.468,.0165,.004,t0=11); bang(s*52,s*57,1.438,.0165,.005,t0=11); bang(s*60,s*67,1.405,.0140,.0065,t0=11,pw=2.6); bang(s*70,s*79,1.452,.0170,.0035,t0=14); bang(s*76,s*88,1.475,.0170,.0025,t0=16)
        # lọn mảnh buông trước vai
        for f,yend,w,z1 in ((69,1.17,.0105,.095),(76,1.25,.0060,.075)):
            n=40; t=np.linspace(15*D,88*D,9); P=[scalp(s*f*D,x,.008) for x in t]; e=P[-1]; u=np.linspace(0,1,n-8)[1:]; X=e[0]+s*(.011*np.sin(u*7+f)*ss(0,.5,u)-.002*ss(0,.4,u)+.012*ss(.6,1,u)); Z=e[2]+(z1-e[2])*ss(.15,.75,u)+.007*np.sin(u*7); P=smooth(np.concatenate([P,np.stack([X,e[1]+(yend-e[1])*u,Z],-1)])); O=P-np.stack([np.zeros(len(P)),P[:,1],np.full(len(P),-.03)],-1); O/=np.linalg.norm(O,axis=1,keepdims=True); add(P,O,w*prof(len(P),.2,2.4),.0024*prof(len(P),.2,2.4)+.0003,False,R.integers(4))
    # --- lớp lót che kẽ hở trên đỉnh và sau gáy
    nf,nt=40,12; F=np.linspace(0,2*np.pi,nf); T=np.linspace(0,1,nt); V=[]
    for u in T:
        lim=np.where(np.cos(F)>.35,50*D,96*D); V.append(scalp(F,lim*u,-.004))
    V=np.array(V).reshape(-1,3); N=V-C; N/=np.linalg.norm(N,axis=1,keepdims=True); U=np.stack([np.tile(np.linspace(0,.5,nf),nt),np.repeat(T*.3,nf)],-1); I=[]
    for i in range(nt-1):
        for j in range(nf-1): a=i*nf+j; I+=[[a,a+nf,a+1],[a+1,a+nf,a+nf+1]]
    L.append((V,N,U,np.array(I)))
    b=0; o=[[],[],[],[]]
    for V,N,U,I in L: o[0].append(V);o[1].append(N);o[2].append(U);o[3].append(I+b); b+=len(V)
    return [np.concatenate(x) for x in o]
# --- xương lò xo của tóc
CH=[-72,72,-112,112,-138,138,-162,162]; YS=[1.45,1.36,1.27,1.18,1.09]
def chains():
    o=[]
    for i,f in enumerate(CH):
        s=np.sign(f); a=abs(f)*D; pts=[]
        for y in YS:
            u=np.clip((1.53-y)/.44,0,1); pts.append([s*(.112+.075*ss(.12,.95,u))*np.sin(a),y,C[2]+((.132+.05*u)*np.cos(a) if abs(f)>90 else .035+.07*u)])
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
