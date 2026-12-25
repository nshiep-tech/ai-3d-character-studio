from refs import *
im=N3; h,w=im.shape[:2]; print(im.shape)
lab=cv2.cvtColor(im,cv2.COLOR_RGB2LAB).astype(np.float32)
# biên phải của da theo từng hàng (mặt quay sang phải)
C=[]
for y in range(150,440):
    r=lab[y,560:760]; g=cv2.GaussianBlur(r,(5,1),0) if 0 else r
    bg=lab[y,735:760].mean(0); d=np.linalg.norm((r-bg)*np.array([.6,1.4,1.4]),axis=1); k=np.where(d>11)[0]; k=k[k<170]
    # điểm phải nhất có 4 px liên tiếp phía trái cũng là vật thể
    x=next((i for i in k[::-1] if (d[max(0,i-5):i]>11).all()),-1); C.append((560+x,y))
C=np.array(C,float); np.save('ref_prof_px.npy',C)
z=np.load('head_uv.npz'); P=z['pos'].astype(float); EZ,IOD=z['meta']
S=[]
for t in P:
    q=[]
    for a,b in((0,1),(1,2),(2,0)):
        x0,x1=t[a,0]-.0005,t[b,0]-.0005
        if x0*x1<0: k=x0/(x0-x1); q.append(t[a]+(t[b]-t[a])*k)
    if len(q)==2: S.append(q)
S=np.array(S); zz=np.arange(EZ-.13,EZ+.08,.0005); Y=[]
for q in zz:
    lo=np.minimum(S[:,0,2],S[:,1,2]); hi=np.maximum(S[:,0,2],S[:,1,2]); k=(lo<=q)&(hi>q); s=S[k]; t=(q-s[:,0,2])/(s[:,1,2]-s[:,0,2]+1e-12); y=s[:,0,1]+(s[:,1,1]-s[:,0,1])*t; Y.append(y.min() if len(y) else np.nan)
Y=np.array(Y); np.savez('mod_prof.npz',z=zz,y=Y,EZ=EZ,IOD=IOD)
v=im[120:460,540:800].copy()
for x,y in C: cv2.circle(v,(int(x-540),int(y-120)),0,(255,0,0),-1)
v=cv2.resize(v,None,fx=3,fy=3,interpolation=cv2.INTER_NEAREST); m=np.full((1020,700,3),255,np.uint8)
for q,y in zip(zz,Y):
    if y==y: cv2.circle(m,(int(350-(y+.09)*4000),int(1000-(q-zz[0])*4600)),2,(0,0,200),-1)
Image.fromarray(np.hstack([v,m])).save('/tmp/t.png'); print(EZ,IOD)
