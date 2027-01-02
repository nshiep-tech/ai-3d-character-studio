# Lấy thớ tóc từ bản vẽ ba hướng (1536x1024) làm tranh phủ cho src/heroine/mau.js.  python toc.py bản-vẽ.png ra.webp
import sys,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
A=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); r,g,b=A[...,0],A[...,1],A[...,2]; L=A@[.3,.59,.11]
hair=(r>=g-1)&(b>=r-5)&(r-g<42)&(L<118); hair=nd.binary_opening(hair,iterations=1); lab,n=nd.label(hair); sz=nd.sum(hair,lab,range(1,n+1)); hair=np.isin(lab,1+np.where(sz>1500)[0]); hair=nd.binary_closing(hair,iterations=1)&(L<135)
yy,xx=np.mgrid[:1024,:1536]
B=A.copy()
# hoa cài: chép thớ tóc bên cạnh vào, hòa mép
def patch(x0,x1,y0,y1,dx): # chép theo chiều dọc thớ: nối hàng trên với hàng dưới hoa. dx: thớ nghiêng bao nhiêu từ trên xuống
    t=((yy-y0)/(y1-y0)).clip(0,1);  a=np.clip(xx-dx*t,0,1535).round().astype(int); b=np.clip(xx+dx*(1-t),0,1535).round().astype(int); u=A[y0-3:y0+1].mean(0)[a]; v=A[y1:y1+4].mean(0)[b]; k=(xx>=x0)&(xx<=x1)&(yy>y0)&(yy<y1); ok=k&hair[y0][a]&hair[y1][b]; w=(t**.3)[...,None]; C=u*(1-w)+v*w; B[ok]=C[ok]; hair[k]=ok[k]
patch(104,164,169,229,-4); patch(794,852,150,213,-8)
core=nd.binary_erosion(hair,iterations=2); inn=nd.distance_transform_edt(hair); LB=nd.gaussian_filter(B@[.3,.59,.11],1); core&=~((LB<30)&(inn<7)); core=nd.binary_opening(core,iterations=1); i=nd.distance_transform_edt(~core,return_distances=False,return_indices=True); F=B[i[0],i[1]]; S=np.stack([nd.gaussian_filter(F[...,c],(5,1)) for c in range(3)],-1); k=np.clip(nd.distance_transform_edt(~core)/3,0,1)[...,None]; F=F*(1-k)+S*k; far=np.clip((nd.distance_transform_edt(~core)-2)/7,0,1)[...,None]; grain=(nd.gaussian_filter(np.random.default_rng(3).standard_normal((1024,1536)),(14,.8))*26)[...,None]; F=F*(1-far)+(np.array([43,34,48.])+grain)*far # ngoài mái tóc: màu tóc tối trơn, không kéo vệt sáng ra
# mái: mặt nạ cắt lọn (kênh trong suốt). EDGE là mép dưới của cả mái, đo trên lưới phóng 10 lần, đi từ má trái ảnh sang má phải; dấu / là chỗ nhọn
EDGE='''137,205 137,232 139,250 143,275 147,290 152,303 160,318 170,331 180,338 190,342 199,345 / 192,341 188,335 184,327 180,317 / 187,325 196,331 207,337 / 198,330 190,319 184,306 180,292 178,280 180,275 183,266 185,253 / 188,262 192,274 / 193.5,265 194,255 196,240 197,229 / 199,243 203,256 208,266 214,272 / 213,262 212.5,250 215,236 219,219 225,196 /
225,215 227,235 231,250 236,262 239,269 / 237,260 234,247 / 238,256 245,267 255.5,279 / 250,266 248,252 246.7,235 247.5,210 / 249,225 251,240 256,256 264,271 / 259,283 / 264,279 268,275 / 267,282 / 274,282.6 281,281 / 285,278 289,268 293,256 / 291,268 285.5,281 / 289,281 / 293,274 298,262 302,247 304,230 306.5,211 / 308.5,225 309,245 308,258 305,268 300,279 / 307,270 312,262 316,248 / 318,256 314,270 / 319,262 323,250 326,236 328,215 328,196 /
331,206 337,220 343,237 347,252 350,268 / 353,262 355,250 356.5,240 / 359,247 362,257 368,268 371,278 370,285 368,298 364,310 358,322 352,330 344,336 / 355,331 363,321 / 361,330 353,347 / 366,337 376,326 385,314 394,298 402,280 408,255 411,235 413,205'''
from PIL import ImageDraw
from scipy.interpolate import PchipInterpolator as Pc
def cv(q,n=40): q=np.array(q); d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; return Pc(d,q)(np.linspace(0,d[-1],n))
Z=8; pts=[]; last=None
for seg in EDGE.replace('\n',' ').split('/'):
    q=[tuple(map(float,e.split(','))) for e in seg.split()]; q=([last] if last else [])+q; last=q[-1]; pts+=[tuple(e) for e in cv(q)]
g=Image.new('L',(560*Z,400*Z)); ImageDraw.Draw(g).polygon([(u*Z,v*Z) for u,v in pts+[(411,190),(407,166),(396,138),(376,112),(350,88),(320,72),(290,62),(277,70),(262,60),(232,68),(200,82),(170,106),(147,136),(136,166),(135,190)]],fill=255); g=np.asarray(g)>0
sd=(nd.distance_transform_edt(g)-nd.distance_transform_edt(~g))/Z # khoảng cách tới mép lọn, tính bằng điểm ảnh bản vẽ
SD=np.full((1024,1536),8.); SD=np.asarray(Image.fromarray(SD.astype('float32')).resize((3072,2048))).copy(); SD[:800,:1120]=sd[2::4,2::4]; AL=np.clip(.5+SD/8,0,1); y2,x2=np.mgrid[:2048,:3072]/2.
up=lambda a:np.asarray(Image.fromarray(a.astype('float32')).resize((3072,2048),Image.BICUBIC)); A2=np.stack([up(B[...,c]) for c in range(3)],-1); L2=A2@[.3,.59,.11]
m=(SD>-2.5)&(x2<560)&(L2<100)&(A2[...,0]-A2[...,2]<4); m=nd.binary_opening(m,iterations=2)|((SD>1.4)&(x2<560)&(L2<112)&(A2[...,0]-A2[...,2]<9)&~((y2>262)&(y2<296)&(np.abs(x2-277)>88)&(np.abs(x2-277)<108))); reg=(SD>-3)&(x2<560)&(y2>62)
BB=np.stack([up(B[...,c]) for c in range(3)],-1); ins=nd.binary_erosion(m,iterations=2); ii=nd.distance_transform_edt(~ins,return_distances=False,return_indices=True); BB=BB[ii[0],ii[1]]
F2=np.stack([up(F[...,c]) for c in range(3)],-1); BB=np.where(m[...,None],BB,np.stack([nd.gaussian_filter(BB[...,c],(9,1.6)) for c in range(3)],-1)); q=BB[440:520,:1120].copy(); md=np.stack([nd.median_filter(q[...,c],size=(27,1)) for c in range(3)],-1); bw=(np.clip((y2-226)/4,0,1)*np.clip((254-y2)/4,0,1))[440:520,:1120,None]; BB[440:520,:1120]=q*(1-bw)+md*bw # bỏ nét mày vẽ xuyên qua mái
kk=np.clip(nd.gaussian_filter(reg.astype(float),2),0,1)[...,None]; F2=F2*(1-kk)+BB*kk
im=Image.fromarray(F2.clip(0,255).astype('uint8')).filter(ImageFilter.UnsharpMask(1.6,90,0)); im.putalpha(Image.fromarray((AL*255).clip(0,255).astype('uint8'))); im.save(sys.argv[2],'WEBP',quality=90,method=6,exact=True); im.resize((1536,1024)).save('/tmp/claude-0/s/548303367049/scratchpad/out/toc.png') if len(sys.argv)>3 else None
