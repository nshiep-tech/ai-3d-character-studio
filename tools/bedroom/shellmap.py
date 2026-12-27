# ảnh sáng của phòng trống
import sys; src=open('/root/w/br/export.py').read(); G4=[g for g in('day','night','lamp','led')]
exec(src[:src.index('LB_=labels()')]); D={}
for g in G4:
    f=O+f's_{g}.npy'; a=fill(np.nan_to_num(np.load(f)[...,:3].astype('f4'))) if os.path.exists(f) else None
    if a is None: a=np.zeros((1536,1536,3),'f4'); print('thiếu',g)
    if a.max()>0: r=oidn_run(np.ascontiguousarray(a)); a=r if r is not None else cv2.bilateralFilter(a,7,.12,2.5)
    D[g]=a
L=D
def save2(a,n): b=(np.clip(a,0,1)[::-1]*255+.5).astype('u1'); Image.fromarray(np.concatenate([b[...,0],b[...,1]])).save(TX+n+'-2.webp',quality=94,method=6)
def save(a,n,q=90,ll=False): Image.fromarray((np.clip(a,0,1)[::-1]*255+.5).astype('u1')).save(TX+n+'.webp',quality=q,method=6,lossless=ll); print(n,os.path.getsize(TX+n+'.webp')//1024,'KB')
save(enc(L['day'],RNG['day']),'trong-ngay',90); save(enc4(L['night'],ATL['night']),'trong-dem',92); save2(np.stack([enc4(L['lamp']@W3,ATL['lamp']),enc4(L['led']@W3,ATL['led']),np.zeros(L['day'].shape[:2])],-1),'trong-den')
