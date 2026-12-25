"""Lấy sợi tóc và mặt trước sơ mi từ ảnh mẫu."""
from refs import *
def strip(im,ys,xl,xr,W=256,H=1024):
    y=np.linspace(ys[0],ys[-1],H); a=np.interp(y,ys,xl); b=np.interp(y,ys,xr); t=np.linspace(0,1,W)[None]; mx=(a[:,None]*(1-t)+b[:,None]*t).astype(np.float32); my=np.repeat(y[:,None],W,1).astype(np.float32)
    return cv2.remap(im,mx,my,cv2.INTER_CUBIC)
s1=strip(N3,[70,150,300,430,560,650,750,850,970],[420,350,325,312,290,275,262,268,300],[590,540,462,445,385,362,352,368,375]); s2=strip(N1,[140,300,450,600,750,850],[440,395,380,362,345,365],[500,455,470,465,425,415])
L=np.array(Image.open('tx2/long.png')); cw=L.shape[1]//6
def even(s): s=s.astype(np.float32); lo=cv2.GaussianBlur(s,(0,0),70); m=np.array([42,37,36],np.float32); d=s-lo; d=np.where(d>0,d*1.05*np.array([.92,1,1.02],np.float32),d*.7); return np.clip(m+d+(lo-lo.mean((0,1)))*.15,10,120)
c=[even(s1),even(s2),even(s1[:,::-1]),even(s2[:,::-1]),even(s1),even(s2)]
for i in range(6): L[:,i*cw:(i+1)*cw,:3]=cv2.resize(c[i],(cw,L.shape[0])).astype(np.uint8)
Image.fromarray(L).save('tx2/long.png')
# ---- mặt trước sơ mi: nửa trái (của nhân vật) sạch tóc, soi gương sang nửa kia
im=N1[540:1010,300:880].astype(np.float32); cx=590-300; h,w=im.shape[:2]; R=im[:,cx:]; r8=np.clip(R,0,255).astype(np.uint8); m=np.zeros(R.shape[:2],np.uint8)
cv2.fillPoly(m,[np.array([[0,0],[112,0],[112,95],[95,110],[70,190],[0,190]])],255)          # nơ
RB=cv2.inpaint(r8,m,7,cv2.INPAINT_TELEA).astype(np.float32); mf=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),5)[...,None]; RB=RB*(1-mf)+cv2.GaussianBlur(RB,(0,0),16)*mf
m2=np.zeros(R.shape[:2],np.uint8); cv2.rectangle(m2,(82,100),(216,262),255,-1); P=cv2.inpaint(np.clip(RB,0,255).astype(np.uint8),m2,9,cv2.INPAINT_TELEA).astype(np.float32); mf=cv2.GaussianBlur(m2.astype(np.float32)/255,(0,0),7)[...,None]; P=P*(1-mf)+cv2.GaussianBlur(P,(0,0),22)*mf
F=np.concatenate([P[:,1:][:,::-1],RB],1); W2=P.shape[1]-1
strp=np.clip(im[:,cx-26:cx+1],0,255); a=np.clip(np.minimum(np.arange(27)/7,1),0,1)[None,:,None]*(np.arange(h)>200)[:,None,None]; F[:,W2-26:W2+1]=F[:,W2-26:W2+1]*(1-a)+strp*a
np.savez('shirt_front.npz',F=F,cx=W2,y0=540); Image.fromarray(np.clip(F,0,255).astype(np.uint8)).save('shirt_front.png'); v=Image.new('RGB',(1500,620),'white'); v.paste(Image.fromarray(np.clip(F,0,255).astype(np.uint8)),(0,0)); q=Image.open('tx2/long.png').resize((900,600)); v.paste(q,(600,0),q); v.save('/tmp/t.png')
