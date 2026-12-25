import numpy as np, math, random; from PIL import Image, ImageDraw, ImageFilter
O='/root/w/br/tex/'; rng=np.random.default_rng(5); random.seed(5)
def noise(w,h,s,o=4):
    r=np.zeros((h,w))
    for k in range(o):
        n=max(2,int(w/s*2**k)); m=max(2,int(h/s*2**k)); a=Image.fromarray((rng.random((m,n))*255).astype(np.uint8)).resize((w,h),Image.BICUBIC); r+=np.array(a)/255/2**k
    return (r-r.min())/(r.max()-r.min())
def grad(w,h,st):
    y=np.linspace(0,1,h); ks=[s[0] for s in st]; c=np.stack([np.interp(y,ks,[s[1][i] for s in st]) for i in range(3)],-1); return np.repeat(c[:,None],w,1)
# ---- bầu trời + thành phố, ngày và đêm (ảnh rộng 2048x1024, đường chân trời ở 0,60)
def sky(night):
    w,h=2048,1024; hz=int(.60*h)
    a=grad(w,h,[(0,(18,24,62)),(.35,(44,48,108)),(.6,(122,92,150)),(1,(90,70,120))] if night else [(0,(64,148,232)),(.3,(118,190,246)),(.6,(214,238,252)),(1,(224,240,250))]); n=noise(w,h,520,6); yy=np.linspace(0,1,h)[:,None]
    # mây bông: cụm tròn chồng nhau
    im=Image.fromarray(a.astype(np.uint8)); 
    if night:
        d=ImageDraw.Draw(im)
        for _ in range(420): x,y=random.random()*w,random.random()**1.6*hz*.9; r=random.choice([.7,.9,1.3,1.7]); v=random.randint(150,255); d.ellipse([x-r,y-r,x+r,y+r],fill=(v,v,255))
        g=Image.new('L',(w,h),0); ImageDraw.Draw(g).ellipse([1480,130,1580,230],fill=255); gl=g.filter(ImageFilter.GaussianBlur(50)); im.paste((190,190,230),mask=gl.point(lambda v:int(v*.8))); im.paste((255,250,232),mask=g.filter(ImageFilter.GaussianBlur(1.5)))
    for c in range(15):
        cx,cy=random.random()*w,hz*(.18+.66*random.random()); L=110+random.random()*240; m=Image.new('L',(w,h),0); d=ImageDraw.Draw(m)
        for _ in range(26): t=random.gauss(0,.42); r=L*.21*max(.25,1-abs(t))*random.uniform(.6,1.25); x=cx+t*L; y=cy-r*.55*random.random(); d.ellipse([x-r,y-r*.8,x+r,y+r*.8],fill=255)
        d.rectangle([0,cy+L*.05,w,h],fill=0); m=m.filter(ImageFilter.GaussianBlur(5)); top=np.array(m)/255.; sh=np.clip((np.arange(h)[:,None]-(cy-L*.24))/(L*.30),0,1); base=np.array([96,92,150]) if night else np.array([255,255,255]); low=np.array([66,62,118]) if night else np.array([206,224,246]); col=base*(1-sh[...,None]*.9)+low*(sh[...,None]*.9); A=np.array(im).astype(float); k=(top*(.6 if night else .95))[...,None]; im=Image.fromarray((A*(1-k)+col*k).astype(np.uint8))
    d=ImageDraw.Draw(im)
    for layer in range(3):
        f=[(168,198,228),(142,176,212),(196,206,222)][layer] if not night else [(74,66,122),(56,52,104),(44,42,88)][layer]; x=-20
        while x<w:
            bw=random.randint(26,64)+layer*14; bh=random.randint(50,165)*(1+.25*layer) if random.random()>.25 else 40; y0=hz+16+layer*8-bh; c=tuple(min(255,int(v+random.randint(-10,14))) for v in f); d.rectangle([x,y0,x+bw,h],fill=c); d.rectangle([x+bw*.74,y0,x+bw,h],fill=tuple(int(v*.9) for v in c))
            if random.random()<.3: d.rectangle([x+bw*.3,y0-12,x+bw*.6,y0],fill=c)
            for wy in range(int(y0+8),hz+24,9):
                for wx in range(int(x+5),int(x+bw-6),8):
                    if night:
                        if random.random()<.42: d.rectangle([wx,wy,wx+3,wy+4],fill=random.choice([(255,222,150),(255,200,130),(255,240,205)]))
                    elif layer>0: d.rectangle([wx,wy,wx+3,wy+4],fill=tuple(int(v*.84) for v in c))
            x+=bw+random.randint(-6,16)
    # tán cây ba lớp
    for layer in range(4):
        y0=hz+20+layer*42; cols=[(108,164,96),(92,154,80),(74,138,66),(58,118,56)] if not night else [(40,52,74),(34,46,66),(28,40,58),(24,34,50)]
        for _ in range(420): x=random.random()*w; r=random.uniform(16,42)*(1+layer*.3); y=y0+random.gauss(0,10); c=cols[layer]; q=random.uniform(.82,1.2); d.ellipse([x-r,y-r*.8,x+r,y+r*.8],fill=tuple(min(255,int(v*q)) for v in c))
        for _ in range(900): x=random.random()*w; y=y0+random.gauss(-6,14); r=random.uniform(3,8); q=random.uniform(1.1,1.45); d.ellipse([x-r,y-r*.7,x+r,y+r*.7],fill=tuple(min(255,int(v*q)) for v in cols[layer]))
        d.rectangle([0,y0+40,w,h],fill=cols[layer])
    im.filter(ImageFilter.GaussianBlur(.8)).save(O+('sky_n.png' if night else 'sky_d.png'))
sky(0); sky(1)
# ---- hoa anh đào
def blossom(d,x,y,r,c,ctr=(236,120,150),rot=None):
    rot=random.random()*6 if rot is None else rot
    for k in range(5): a=rot+k*2*math.pi/5; px,py=x+math.cos(a)*r*.55,y+math.sin(a)*r*.55; q=r*.5; d.ellipse([px-q,py-q,px+q,py+q],fill=c)
    d.ellipse([x-r*.16,y-r*.16,x+r*.16,y+r*.16],fill=ctr)
# ---- chăn: hồng, mảng mây trắng và hoa
w=1024; n=noise(w,w,300,3); pink=np.array([240,176,192]); wh=np.array([252,240,242]); k=np.clip((n-.60)/.035,0,1)[...,None]; im=Image.fromarray((pink*(1-k)+wh*k).astype(np.uint8)); d=ImageDraw.Draw(im)
for _ in range(70): x,y=random.random()*w,random.random()*w; blossom(d,x,y,random.uniform(12,24),random.choice([(255,238,242),(250,205,216),(255,248,248)]))
for _ in range(170): x,y=random.random()*w,random.random()*w; r=random.uniform(3,6); d.ellipse([x-r,y-r*.6,x+r,y+r*.6],fill=(255,232,238))
im.save(O+'duvet.png')
# ---- thảm lông
n1=noise(512,512,14,2); n2=noise(512,512,150,2); a=np.array([238,172,188])*(.86+.2*n1[...,None]+.07*(n2[...,None]-.5)); Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(O+'rug.png')
# ---- gỗ sồi sáng, sàn ván
def wood(w,h,base,s=1.):
    x=np.linspace(0,1,w)[None]; y=np.linspace(0,1,h)[:,None]; warp=noise(w,h,w*.8,3); g=np.sin((y*26*s+warp*5)*2*math.pi)*.5+.5; fine=np.array(Image.fromarray((rng.random((h,max(2,w//40)))*255).astype(np.uint8)).resize((w,h),Image.BICUBIC))/255; k=.90+.07*g+.09*(fine-.5); return np.clip(np.array(base)*k[...,None],0,255)
Image.fromarray(wood(1024,512,(228,190,148)).astype(np.uint8)).save(O+'oak.png')
F=np.zeros((1024,1024,3)); rows=8; ph=1024//rows
for r in range(rows):
    x=-random.randint(0,500)
    while x<1024:
        L=random.randint(430,620); p=wood(L,ph,np.array((214,170,126))*random.uniform(.93,1.06),.35); p[:2]*=.74; p[:,:2]*=.74; a=max(0,x); b=min(1024,x+L)
        if b>a: F[r*ph:(r+1)*ph,a:b]=p[:,a-x:b-x]
        x+=L
Image.fromarray(np.clip(F,0,255).astype(np.uint8)).save(O+'floor.png')
# ---- tranh: ba tranh Linh và sáu tranh nhỏ, xếp chung một ảnh 2048x1024 (ô 512x... )
A=Image.new('RGB',(2048,1024),(250,244,240))
def bg(w,h,c1,c2):
    im=Image.fromarray(grad(w,h,[(0,c1),(1,c2)]).astype(np.uint8)).convert('RGB'); d=ImageDraw.Draw(im)
    for _ in range(30): x,y=random.random()*w,random.random()*h; blossom(d,x,y,random.uniform(12,36),random.choice([(255,226,234),(250,196,212),(255,242,245)]))
    im=im.filter(ImageFilter.GaussianBlur(1.2)); d=ImageDraw.Draw(im)
    for _ in range(60): x,y=random.random()*w,random.random()*h; r=random.uniform(3,8); d.ellipse([x-r,y-r*.55,x+r,y+r*.55],fill=(255,214,226))
    return im
def person(n,w,h,c1,c2,box):
    im=bg(w,h,c1,c2); p=Image.open(O+n+'.png').convert('RGBA'); p=p.resize((int(p.width*h/p.height),h),Image.LANCZOS); im.paste(p,((w-p.width)//2,0),p); d=ImageDraw.Draw(im)
    for _ in range(9): x,y=random.random()*w,random.random()*h; blossom(d,x,y,random.uniform(8,16),(255,214,226))
    return im
A.paste(person('p1',683,1024,(196,186,232),(252,206,218),0),(0,0)); A.paste(person('p2',384,512,(255,226,206),(250,196,210),0),(683,0)); A.paste(person('p3',384,512,(190,220,246),(248,214,230),0),(683,512))
def flower(w,h,b):
    im=Image.new('RGB',(w,h),b); d=ImageDraw.Draw(im)
    for k in range(6): x=w*.5+(k-2.5)*w*.09; y=h*(.28+.07*(k%3)); d.line([w*.5,h*.8,x,y],fill=(128,160,120),width=6); 
    for k in range(6): x=w*.5+(k-2.5)*w*.12; y=h*(.28+.09*(k%3)); blossom(d,x,y,w*.10,random.choice([(244,168,188),(250,200,212),(238,140,168)]),(250,214,120))
    d.rounded_rectangle([w*.38,h*.68,w*.62,h*.9],14,fill=(214,196,220)); return im
def land(w,h,k):
    im=Image.fromarray(grad(w,h,[(0,(250,196,206)),(.6,(255,232,214)),(1,(255,240,228))]).astype(np.uint8)); d=ImageDraw.Draw(im); d.ellipse([w*.55,h*.18,w*.78,h*.18+w*.23],fill=(255,250,236))
    for i,c in enumerate([(206,176,214),(176,150,200),(138,122,182)]): d.polygon([(0,h)]+[(x,h*(.5+.13*i)+math.sin(x/w*6+i*2+k)*h*.07) for x in range(0,w+1,8)]+[(w,h)],fill=c)
    return im
def cat(w,h):
    im=Image.new('RGB',(w,h),(248,226,214)); d=ImageDraw.Draw(im); c=(255,252,248); d.polygon([(w*.3,h*.42),(w*.34,h*.22),(w*.46,h*.36)],fill=c); d.polygon([(w*.7,h*.42),(w*.66,h*.22),(w*.54,h*.36)],fill=c); d.ellipse([w*.24,h*.3,w*.76,h*.68],fill=c); d.ellipse([w*.2,h*.56,w*.8,h*1.1],fill=c)
    for x in(.4,.6): d.ellipse([w*x-9,h*.47-11,w*x+9,h*.47+11],fill=(70,58,76))
    for x in(.32,.68): d.ellipse([w*x-16,h*.545-9,w*x+16,h*.545+9],fill=(250,190,196))
    d.arc([w*.455,h*.5,w*.5,h*.56],0,180,fill=(70,58,76),width=4); d.arc([w*.5,h*.5,w*.545,h*.56],0,180,fill=(70,58,76),width=4); return im
for i,im in enumerate([flower(327,341,(255,247,242)),land(327,341,0),cat(327,341),land(327,341,2),flower(327,341,(244,236,250)),flower(327,341,(250,240,226))]): A.paste(im,(1067+(i%3)*327,(i//3)*341))
A.save(O+'art.png')
# ---- màn hình: hoàng hôn trên mây; đèn quạt
w,h=1024,432; a=grad(w,h,[(0,(58,64,168)),(.35,(108,104,214)),(.62,(226,150,214)),(.78,(255,206,190)),(1,(120,104,190))]); im=Image.fromarray(a.astype(np.uint8)); g=Image.new('L',(w,h),0); ImageDraw.Draw(g).ellipse([w*.44,h*.52,w*.56,h*.52+w*.12],fill=255); im.paste((255,238,214),mask=g.filter(ImageFilter.GaussianBlur(26))); 
for _ in range(9):
    m=Image.new('L',(w,h),0); d=ImageDraw.Draw(m); cx,cy=random.random()*w,h*random.uniform(.1,.6); L=random.uniform(90,200)
    for _ in range(22): t=random.gauss(0,.45); r=L*.16*max(.2,1-abs(t)); d.ellipse([cx+t*L-r,cy-r*.6-random.random()*r,cx+t*L+r,cy+r*.5],fill=255)
    im.paste(random.choice([(250,176,218),(206,160,240),(255,206,216)]),mask=m.filter(ImageFilter.GaussianBlur(4)).point(lambda v:int(v*.75)))
d=ImageDraw.Draw(im); x=0
while x<w: b=random.randint(14,40); y=h-random.randint(30,92); d.rectangle([x,y,x+b,h],fill=(66,58,132)); [d.rectangle([wx,wy,wx+2,wy+3],fill=(255,214,170)) for wy in range(y+5,h,9) for wx in range(x+4,x+b-4,7) if random.random()<.4]; x+=b
im.save(O+'screen.png')
W=Image.new('RGB',(1500,900)); 
for n,b in (('sky_d',(0,0,500,250)),('sky_n',(500,0,1000,250)),('art',(0,260,1000,760)),('duvet',(1000,0,1250,250)),('floor',(1250,0,1500,250)),('oak',(1000,260,1250,400)),('rug',(1250,260,1500,500)),('screen',(1000,520,1500,730))): W.paste(Image.open(O+n+'.png').convert('RGB').resize((b[2]-b[0],b[3]-b[1])),b[:2])
W.save('/tmp/t.png')
