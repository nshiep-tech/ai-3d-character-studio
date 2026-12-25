import bpy,bmesh,math,random,sys,os,json,numpy as np
from mathutils import Vector,Matrix,Euler
random.seed(11); T='/root/w/br/tex/'
bpy.ops.wm.read_factory_settings(use_empty=True); SC=bpy.context.scene; COL=SC.collection
OBJ=[]   # {ob,mat,mode(A|V),node}
def B(p): return (p[0],-p[2],p[1])
def hexc(h):
    h=h.lstrip('#'); h=h if len(h)==6 else ''.join(c*2 for c in h); f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4); return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))
IMG={}
def image(n,cs='sRGB'):
    if n not in IMG: IMG[n]=bpy.data.images.load(T+n+'.png'); IMG[n].colorspace_settings.name=cs
    return IMG[n]
MATS={}
def mat(kind):  # kind: flat | tên ảnh
    if kind in MATS: return MATS[kind]
    m=bpy.data.materials.new(kind); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; b.inputs['Roughness'].default_value=.8; b.inputs['Specular IOR Level'].default_value=.1
    a=N.new('ShaderNodeVertexColor'); a.layer_name='Alb'
    if kind.startswith('t_'):
        i=N.new('ShaderNodeTexImage'); i.image=image(kind[2:]); u=N.new('ShaderNodeUVMap'); u.uv_map='UV0'; L.new(u.outputs[0],i.inputs[0]); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(i.outputs[0],x.inputs[6]); L.new(a.outputs[0],x.inputs[7]); L.new(x.outputs[2],b.inputs['Base Color'])
    else: L.new(a.outputs[0],b.inputs['Base Color'])
    if kind=='sheer': 
        b.inputs['Transmission Weight'].default_value=0; tr=N.new('ShaderNodeBsdfTranslucent'); tp=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.55; m2=N.new('ShaderNodeMixShader'); m2.inputs[0].default_value=.5; L.new(tr.outputs[0],mx.inputs[1]); L.new(tp.outputs[0],mx.inputs[2]); L.new(b.outputs[0],m2.inputs[1]); L.new(mx.outputs[0],m2.inputs[2]); L.new(m2.outputs[0],N['Material Output'].inputs[0])
    if kind in('curtain','leaf','shade'):
        tr=N.new('ShaderNodeBsdfTranslucent'); L.new(a.outputs[0],tr.inputs[0]); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.35; L.new(b.outputs[0],mx.inputs[1]); L.new(tr.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N['Material Output'].inputs[0])
    MATS[kind]=m; return m
def obj(V,F,kind='flat',col='#ffffff',mode='V',node='static',uv=None,smooth=False,cols=None):
    """V: đỉnh toạ độ three; F: mặt; uv: hàm(p,n)->(u,v) hoặc danh sách theo đỉnh"""
    me=bpy.data.meshes.new('m'); me.from_pydata([B(v) for v in V],[],[tuple(f) for f in F]); me.update(); return fin(me,kind,col,mode,node,uv,smooth,cols)
def fin(me,kind,col,mode,node,uv=None,smooth=False,cols=None):
    ob=bpy.data.objects.new(node,me); COL.objects.link(ob); me.materials.append(mat(kind)); n=len(me.loops)
    ca=me.color_attributes.new('Alb','FLOAT_COLOR','CORNER'); c=hexc(col); vi=np.zeros(n,int); me.loops.foreach_get('vertex_index',vi)
    arr=np.ones((n,4),np.float32); arr[:,:3]=c if cols is None else np.array([hexc(x) for x in cols])[vi]; ca.data.foreach_set('color',arr.ravel())
    ul=me.uv_layers.new(name='UV0'); co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); P3=np.stack([co[:,0],co[:,2],-co[:,1]],-1)
    U=np.zeros((n,2))
    if callable(uv):
        for p in me.polygons:
            nn=(p.normal.x,p.normal.z,-p.normal.y)
            for l in p.loop_indices: U[l]=uv(P3[vi[l]],nn)
    elif uv is not None: U=np.array(uv)[vi]
    ul.data.foreach_set('uv',U.ravel()); me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons)); OBJ.append(dict(ob=ob,mat=kind,mode=mode,node=node)); return ob
def planar(s,turn=False,o=(0,0)):
    def f(p,n):
        a=[abs(x) for x in n]
        if a[1]>=a[0] and a[1]>=a[2]: u,v=p[0],p[2]
        elif a[0]>=a[2]: u,v=p[2],p[1]
        else: u,v=p[0],p[1]
        return ((v if turn else u)*s+o[0],(u if turn else v)*s+o[1])
    return f
def bmfin(bm,M,*a,**k): 
    me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); q=np.array([M@Vector(c) for c in co]); me.vertices.foreach_set('co',np.stack([q[:,0],-q[:,2],q[:,1]],-1).ravel()); 
    if Matrix(M).to_3x3().determinant()<0: me.flip_normals()
    me.update(); return fin(me,*a,**k)
def TR(x,y,z,ry=0,rx=0,rz=0): return Matrix.Translation((x,y,z))@Euler((0,ry,0)).to_matrix().to_4x4()@Euler((rx,0,0)).to_matrix().to_4x4()@Euler((0,0,rz)).to_matrix().to_4x4()
def box(w,h,d,x,y,z,r=.006,kind='flat',col='#ffffff',mode='V',node='static',uv=None,M=None,seg=2,smooth=None):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,h,d),verts=bm.verts); r=min(r,w*.45,h*.45,d*.45)
    if r>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,profile=.5,affect='EDGES')
    M=(M or Matrix())@Matrix.Translation((x,y,z)); return bmfin(bm,M,kind,col,mode,node,uv,(r>.012) if smooth is None else smooth)
def cyl(r1,r2,h,x,y,z,n=20,kind='flat',col='#fff',node='static',M=None,mode='V',cap=True,smooth=True,uv=None):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=cap,segments=n,radius1=r1,radius2=r2,depth=h); bmesh.ops.rotate(bm,matrix=Matrix.Rotation(-math.pi/2,3,'X'),verts=bm.verts); M=(M or Matrix())@Matrix.Translation((x,y,z)); col=col if len(col)==7 else '#ffffff'; ob=bmfin(bm,M,kind,col,mode,node,uv,smooth)
    if cap and smooth:
        for p in ob.data.polygons: p.use_smooth=len(p.vertices)==4
    return ob
def lathe(pts,x,y,z,n=28,**k):
    V=[];F=[]
    for i,(r,h) in enumerate(pts):
        for j in range(n): a=2*math.pi*j/n; V.append((x+r*math.cos(a),y+h,z+r*math.sin(a)))
    for i in range(len(pts)-1):
        for j in range(n): a=i*n+j; b=i*n+(j+1)%n; F.append((a,a+n,b+n,b))
    return obj(V,F,smooth=True,**k)
def ball(r,x,y,z,s=(1,1,1),u=20,v=14,M=None,**k):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=u,v_segments=v,radius=r); bmesh.ops.rotate(bm,matrix=Matrix.Rotation(-math.pi/2,3,'X'),verts=bm.verts); bmesh.ops.scale(bm,vec=s,verts=bm.verts); return bmfin(bm,(M or Matrix())@Matrix.Translation((x,y,z)),k.pop('kind','flat'),k.pop('col','#ffffff'),'V',k.pop('node','static'),None,True)
def tube(P,r,n=8,**k):
    P=[Vector(p) for p in P]; V=[];F=[]; up=Vector((0,1,0)); 
    for i,p in enumerate(P):
        t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); a=t.cross(up if abs(t.y)<.95 else Vector((1,0,0))).normalized(); b=t.cross(a); q=r[i] if isinstance(r,(list,tuple)) else r
        for j in range(n): f=2*math.pi*j/n; V.append(tuple(p+(a*math.cos(f)+b*math.sin(f))*q))
    for i in range(len(P)-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    F.append(tuple(range(n))[::-1]); F.append(tuple((len(P)-1)*n+j for j in range(n))); return obj(V,F,smooth=True,**k)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
WHITE='#f6f1f1'; PINK='#f3b4c4'; OAK='#ffffff'; DARK='#3b3e48'; WALL='#f4eef1'; H=2.9; X=2.5; Z=3.0
oak=lambda turn=False,s=.55:dict(kind='t_oak',uv=planar(s,turn,(random.random(),random.random())))
# ============================================================ KIẾN TRÚC
def quad(a,b,c,d,**k): return obj([a,b,c,d],[(0,1,2,3)],**k)
quad((-X,0,Z),(X,0,Z),(X,0,-Z),(-X,0,-Z),kind='t_floor',mode='A',uv=lambda p,n:(p[2]/2.4,p[0]/2.4),node='floor')
quad((-X,H,-Z),(X,H,-Z),(X,H,Z),(-X,H,Z),col='#fbf6f5',mode='A',node='shell')
WX=1.45; WH=2.42
def wallz(z,rects,s,col=WALL):   # tường vuông góc trục z, mặt hướng về +s
    for x0,x1,y0,y1 in rects:
        q=[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)]; obj(q if s>0 else q[::-1],[(0,1,2,3)],col=col,mode='A',node='shell')
wallz(-Z,[(-X,-WX,0,H),(WX,X,0,H),(-WX,WX,WH,H)],1); DX0,DX1,DH=.72,1.62,2.1; wallz(Z,[(-X,DX0,0,H),(DX1,X,0,H),(DX0,DX1,DH,H)],-1)
quad((-X,0,Z),(-X,0,-Z),(-X,H,-Z),(-X,H,Z),col=WALL,mode='A',node='shell'); quad((X,0,-Z),(X,0,Z),(X,H,Z),(X,H,-Z),col=WALL,mode='A',node='shell')
tk=.16   # bề dày tường ở cửa sổ, cửa ra vào và mặt cắt phía trên
for s in(-1,1): q=[(s*WX,0,-Z),(s*WX,0,-Z-tk),(s*WX,WH,-Z-tk),(s*WX,WH,-Z)]; obj(q if s<0 else q[::-1],[(0,1,2,3)],col=WALL,mode='A',node='shell')
quad((-WX,WH,-Z),(WX,WH,-Z),(WX,WH,-Z-tk),(-WX,WH,-Z-tk),col=WALL,mode='A',node='shell')
for x,s in((DX0,1),(DX1,-1)): q=[(x,0,Z),(x,0,Z+tk),(x,DH,Z+tk),(x,DH,Z)]; obj(q[::-1] if s>0 else q,[(0,1,2,3)],col=WALL,mode='A',node='shell')
for a in((-X-tk,X+tk,Z,Z+tk),(-X-tk,X+tk,-Z-tk,-Z),(-X-tk,-X,-Z,Z),(X,X+tk,-Z,Z)): quad((a[0],H,a[3]),(a[1],H,a[3]),(a[1],H,a[2]),(a[0],H,a[2]),col='#8f8a94',node='cap')
# hành lang nhỏ sau cửa
quad((DX0-.5,0,Z+1.3),(DX1+.5,0,Z+1.3),(DX1+.5,0,Z),(DX0-.5,0,Z),kind='t_floor',uv=lambda p,n:(p[2]/2.4,p[0]/2.4),node='hall'); quad((DX1+.5,0,Z+1.3),(DX0-.5,0,Z+1.3),(DX0-.5,2.4,Z+1.3),(DX1+.5,2.4,Z+1.3),col='#efe2de',node='hall')
quad((DX0-.5,0,Z+1.3),(DX0-.5,0,Z+tk),(DX0-.5,2.4,Z+tk),(DX0-.5,2.4,Z+1.3),col='#efe2de',node='hall'); quad((DX1+.5,0,Z+tk),(DX1+.5,0,Z+1.3),(DX1+.5,2.4,Z+1.3),(DX1+.5,2.4,Z+tk),col='#e9dcd8',node='hall')
# phào chân tường, hộp rèm
for x0,x1,z0,z1 in((-X,-X+.014,-Z,Z),(X-.014,X,-Z,Z),(-X,-WX,-Z,-Z+.014),(WX,X,-Z,-Z+.014),(-X,DX0-.07,Z-.014,Z),(DX1+.07,X,Z-.014,Z)): box(x1-x0,.085,z1-z0,(x0+x1)/2,.0425,(z0+z1)/2,.003,col='#faf6f5',mode='A',node='shell',smooth=False)
box(5,.24,.3,0,H-.12,-Z+.15,.008,col='#faf4f4',mode='A',node='shell',smooth=False)
# khung cửa kính bốn cánh, có ô thoáng trên
fz=-Z-.08
for x in(-WX+.03,WX-.03): box(.06,WH,.09,x,WH/2,fz,.004,col=DARK)
for y,h in((.035,.07),(WH-.03,.06),(2.0,.05)): box(2*WX,h,.09,0,y,fz,.004,col=DARK)
for x in(-.5,.5): box(.055,2.0,.06,x,1.0,fz-.01,.004,col=DARK); box(.045,.42,.05,x,2.2,fz,.004,col=DARK)
box(.018,.2,.03,.46,1.05,fz+.045,.005,col='#8a8d96',kind='metal'); GLASS=[(-WX,0,WX,WH,fz)]
# ban công
box(4.6,.12,1.35,0,-.07,-Z-.16-.67,.01,col='#d8cfcc',node='balcony'); rz=-Z-1.42
for y in(.1,1.06): box(4.6,.045,.045,0,y,rz,.006,col=DARK,node='balcony')
for i in range(37): box(.016,.95,.016,-2.25+i*.125,.58,rz,0,col=DARK,node='balcony')
for i in(-2.28,-.76,.76,2.28): box(.045,1.08,.045,i,.54,rz,.004,col=DARK,node='balcony')
# cửa ra vào
for x in(DX0-.035,DX1+.035): box(.07,DH,.05,x,DH/2,Z-.012,.004,mode='A',**oak(True))
box(DX1-DX0+.14,.07,.052,(DX0+DX1)/2,DH+.034,Z-.012,.004,mode='A',**oak())
for q in((.02,DH,DX0+.012,DH/2),(.02,DH,DX1-.012,DH/2),(DX1-DX0,.03,(DX0+DX1)/2,DH-.013)): box(q[0],q[1],.02,q[2],q[3],Z+.062,.003,**oak(True))
dw=DX1-DX0-.012; box(dw,DH-.012,.042,(DX0+DX1)/2,DH/2,Z+.03,.004,mode='A',node='door',**oak(True,.3))
for sx in(1,): 
    for zz in(Z-.012,Z+.075): cyl(.024,.024,.012,DX0+.075,1.02,zz,20,kind='metal',col='#34353c',node='door',M=Matrix()) ; box(.11,.016,.014,DX0+.12,1.02,zz+(-.024 if zz<Z else .024),.006,kind='metal',col='#34353c',node='door')
# ============================================================ GIƯỜNG (đầu giường áp tường trái)
BZ=-.55; BW=1.62; BX0=-2.40; BX1=-.36
box(.07,1.08,1.86,-X+.05,.54,BZ,.018,mode='A',**oak(True)); box(BX1-BX0+.06,.2,BW+.08,(BX0+BX1)/2,.2,BZ,.02,mode='A',**oak())
for x in(BX0+.12,BX1-.08):
    for s in(-1,1): box(.07,.12,.07,x,.06,BZ+s*(BW/2-.1),.008,**oak(True))
box(BX1-BX0-.02,.22,BW,(BX0+BX1)/2,.40,BZ,.055,col='#fdf6f5',mode='A',seg=4,smooth=True); TOP=.51
def drape(x0,x1,z0,z1,over,foot,nx,nz,lift,ph,fold=0,kind='flat',col='#fff',uvs=1.,puff=.02,hem=.02):
    """tấm vải phủ: phần trên nằm trên nệm, phần thừa rủ xuống ba phía với nếp gợn"""
    V=[];U=[]; Lx=(x1-x0)+foot; Lz=(z1-z0)+2*over; rs=.06
    for i in range(nx+1):
        for j in range(nz+1):
            u=i/nx*Lx; v=j/nz*Lz-over; zc=min(max(v,0),z1-z0); dz=v-zc; ax=min(u,x1-x0); dx=u-ax
            def bend(d): # cung tròn rồi rơi thẳng
                a=abs(d); L=rs*math.pi/2
                return (rs*math.sin(a/rs),rs*(1-math.cos(a/rs))) if a<L else (rs,rs+a-L)
            oz,yz=bend(dz); ox,yx=bend(dx); y=TOP+lift-max(yz,yx)-min(yz,yx)*.25; s=1 if dz>0 else -1
            hang=ss(.06,.3,max(yz,yx)); wv=math.sin(u*17+ph+math.sin(v*3)*1.2)*.018+math.sin(u*31+ph*2)*.008; wx=math.sin(v*16+ph*1.7+math.sin(u*4))*.02+math.sin(v*29+ph)*.008
            x=x0+ax+ox+(wx*hang if dx>0 else 0)+hang*.03*(1 if dx>0 else 0); z=z0+zc+(s*oz if dz else 0)+(wv*hang*(1 if yz>yx else 0)) + (s*hang*.03 if dz else 0)
            flat=1-ss(0,.10,max(yz,yx)); y+=flat*(puff*(.5+.5*math.sin(u*7.3+v*4.1+ph))*(.5+.5*math.sin(v*6.1-u*3.3+ph*2))+.006*math.sin(u*23+v*9+ph)+.005*math.sin(v*27-u*13)+.004*math.sin((u+v)*41+ph))
            x+=fold; y=max(y,.05); V.append((x,y,z)); U.append((u*uvs,v*uvs))
    F=[(i*(nz+1)+j,i*(nz+1)+j+1,(i+1)*(nz+1)+j+1,(i+1)*(nz+1)+j) for i in range(nx) for j in range(nz)]
    ob=obj(V,F,kind=kind,col=col,uv=U,mode='A',smooth=True); m=ob.modifiers.new('s','SOLIDIFY'); m.thickness=hem; m.offset=1; bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_apply(modifier='s'); return ob
drape(-1.72,BX1+.0,BZ-BW/2,BZ+BW/2,.30,.27,70,96,.030,.6,kind='t_duvet',uvs=.62,puff=.035); drape(-1.80,-1.34,BZ-BW/2,BZ+BW/2,.32,0,22,92,.060,2.2,col='#fdf5f6',puff=.03,hem=.022)
def pillow(w,h,t,M,col,ruf=0):
    n=26; V=[];F=[]
    for s in(1,-1):
        for i in range(n+1):
            for j in range(n+1):
                a=i/n*2-1; b=j/n*2-1; pr=(max(0,1-abs(a)**2.6)*max(0,1-abs(b)**2.6))**.46; k=1-.06*(1-abs(b)**2)*abs(a)**6-.0; x=a*w/2*(1-.07*(1-b*b)*abs(a)**3); y=b*h/2*(1-.09*(1-a*a)*abs(b)**3); wr=.012*math.sin(a*7+b*3)*math.sin(b*9)*pr; V.append((x,y,s*(t/2*pr+wr+.004)))
    m=(n+1)**2
    for i in range(n):
        for j in range(n): a=i*(n+1)+j; F.append((a,a+n+1,a+n+2,a+1)); F.append((m+a,m+a+1,m+a+n+2,m+a+n+1))
    bd=[i*(n+1) for i in range(n+1)]+[n*(n+1)+j for j in range(1,n+1)]+[i*(n+1)+n for i in range(n-1,-1,-1)]+[j for j in range(n-1,0,-1)]
    for i in range(len(bd)): a,b=bd[i],bd[(i+1)%len(bd)]; F.append((a,b,m+b,m+a)[::-1])
    return obj([tuple(M@Vector(v)) for v in V],F,col=col,mode='A',smooth=True)
R=math.pi/2
for z,c in((-.40,PINK),(.40,PINK)): pillow(.72,.46,.17,TR(-2.24,TOP+.25,BZ+z,R,-.28),c)
for z,c in((-.38,'#fdf3f4'),(.37,'#fbe3e9')): pillow(.70,.44,.17,TR(-2.05,TOP+.21,BZ+z,R,-.52),c)
# thú bông thỏ tròn (thiết kế riêng)
def bunny(x,y,z,s,ry,col='#fff3f2',ear='#f7bccb',node='static'):
    M=TR(x,y,z,ry)@Matrix.Scale(s,4); k=dict(M=M,col=col,node=node); ball(.17,0,.145,0,(1.12,.92,1),28,18,**k)
    for q in(-1,1): ball(.05,q*.085,.34,-.02,(.72,2.1,.5),14,12,M=M,col=col,node=node); ball(.036,q*.085,.345,.005,(.62,1.9,.35),12,10,M=M,col=ear,node=node); ball(.045,q*.10,.03,.12,(1,.8,1.2),12,8,M=M,col=col,node=node); ball(.0125,q*.058,.175,.158,(1,1.25,.6),10,8,M=M,col='#4a3a44',node=node); ball(.022,q*.098,.135,.146,(1.2,.7,.4),10,8,M=M,col='#fab6c4',node=node)
    ball(.009,0,.15,.172,(1.3,.8,.6),8,6,M=M,col='#e58a9c',node=node); ball(.05,0,.10,-.17,(1,1,1),10,8,M=M,col=col,node=node)
bunny(-1.72,TOP+.075,BZ+.02,1.12,R+.12)
# tủ đầu giường
def stand(z,w=.44):
    x=-X+.225; box(.42,.42,w,x,.29,z,.012,col=WHITE,mode='A'); box(.45,.026,w+.03,x,.515,z,.008,mode='A',**oak()); box(.012,.17,w-.05,x+.212,.385,z,.004,col='#fbf6f6',mode='A',smooth=False); box(.012,.17,w-.05,x+.212,.195,z,.004,col='#fbf6f6',mode='A',smooth=False)
    for y in(.44,.25): box(.014,.012,.13,x+.226,y,z,.005,col='#d6ac7c')
    for a in(-1,1):
        for b in(-1,1): cyl(.012,.016,.085,x+a*.17,.0425,z+b*(w/2-.05),10,col='#caa079')
stand(-1.62); stand(.54); NS=.528
LAMPS=[]
def lamp(x,y,z,s=1,node='lampA'):
    lathe([(0,0),(.055*s,0),(.058*s,.008*s),(.05*s,.02*s),(.018*s,.03*s),(.02*s,.05*s),(.043*s,.085*s),(.045*s,.11*s),(.022*s,.15*s),(.009*s,.165*s),(.009*s,.21*s)],x,y,z,24,col='#f7e9e4'); 
    lathe([(.095*s,.175*s),(.075*s,.335*s)],x,y,z,32,col='#fff4e6',kind='shade',node='shade'); lathe([(.094*s,.176*s),(.094*s,.173*s),(.0965*s,.173*s),(.0965*s,.178*s)],x,y,z,32,col='#f1c9b9'); LAMPS.append((x,y+.25*s,z,s,node))
lamp(-2.30,NS,-1.60,1.15); lamp(-2.32,NS,.44,1.15)
# ============================================================ HOA VÀ CÂY
def leafmesh(L,W,bend,n=5,cup=.25):
    V=[];F=[]
    for i in range(n+1):
        t=i/n; w=W/2*(math.sin(min(1,t*1.04)*math.pi)**.8 if 0<t<1 else 0); y=t*L*(1-.22*bend*t); z=bend*L*t*t*.62
        for s in(-1,0,1): V.append((s*w,y,z+(abs(s)*w*cup)))
    for i in range(n): a=i*3; F+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    return V,F
class Bag:
    def __init__(s): s.V=[];s.F=[];s.C=[]
    def add(s,V,F,M,c): o=len(s.V); s.V+=[tuple(M@Vector(v)) for v in V]; s.F+=[tuple(o+i for i in f) for f in F]; s.C+=[c]*len(V)
    def done(s,kind='leaf',node='static'): return obj(s.V,s.F,kind=kind,node=node,smooth=True,cols=s.C)
GR=['#4f8f4a','#5da355','#3f7d42','#6fb262','#478a4c']
def pot(x,y,z,r,h,col='#fbf6f4'): lathe([(0,0),(r*.72,0),(r*.78,.01),(r,h-.012),(r*1.01,h),(r*.92,h),(r*.88,h-.03),(0,h-.032)],x,y,z,28,col=col)
def plant(x,y,z,s=1,n=34,ph=0,pr=.15,phh=.30,node='static',spread=1.):
    pot(x,y,z,pr*s,phh*s); b=Bag()
    for i in range(n):
        k=i/n; a=i*2.399+ph; ht=(.10+.62*k+random.random()*.1)*s; rr=(.05+.14*(1-k)+random.random()*.05)*s*spread; base=Vector((x+math.cos(a)*.02,y+phh*s-.03,z+math.sin(a)*.02)); tip=Vector((x+math.cos(a)*rr,y+phh*s+ht,z+math.sin(a)*rr)); d=tip-base
        nrm=Vector((-d.z,0,d.x)).normalized() if abs(d.x)+abs(d.z)>1e-4 else Vector((1,0,0)); st=[base+d*t+Vector((0,-.03*s*math.sin(t*math.pi),0)) for t in(0,.5,1)]; q=.0045*s; V=[]; 
        for p in st: V+=[p+nrm*q,p-nrm*q]
        b.add(V,[(0,1,3,2),(2,3,5,4)],Matrix(),'#6a9a58'); Lf=(.25+.12*random.random())*s*(1-.25*k); V,F=leafmesh(Lf,Lf*.44,.55+random.random()*.5); b.add(V,F,Matrix.Translation(tip)@Euler((0,-a+R,0)).to_matrix().to_4x4()@Euler(((.25+(1-k)*.95+random.random()*.25),0,0)).to_matrix().to_4x4(),random.choice(GR))
    b.done(node=node)
plant(-2.10,0,-2.52,1.28,40); plant(2.16,0,2.66,.72,30,1.1); plant(-2.16,0,2.05,1.05,36,2)
def flowers(x,y,z,s=1,n=13,vase='#fdf8f7',ph=0):
    lathe([(0,0),(.045*s,0),(.052*s,.01*s),(.058*s,.08*s),(.05*s,.15*s),(.042*s,.18*s),(.046*s,.19*s),(.038*s,.185*s),(.036*s,.14*s)],x,y,z,28,col=vase); b=Bag(); f=Bag()
    for i in range(n):
        a=i*2.399+ph; k=(i+.5)/n; r=(.03+.115*math.sqrt(k))*s; h=(.37-.13*k+random.random()*.03)*s; tip=Vector((x+math.cos(a)*r,y+h,z+math.sin(a)*r)); base=Vector((x+math.cos(a)*.015*s,y+.16*s,z+math.sin(a)*.015*s)); q=Vector((-math.sin(a),0,math.cos(a)))*.0025*s; m=(tip+base)/2+Vector((0,.015*s,0)); b.add([base+q,base-q,m+q,m-q,tip+q,tip-q],[(0,1,3,2),(2,3,5,4)],Matrix(),'#6f9f5c')
        dr=(tip-base).normalized(); rot=Vector((0,1,0)).rotation_difference(dr).to_matrix().to_4x4(); c=random.choice(['#f7a9bb','#fbc4d0','#f493ab','#ffd9df'])
        for ring,(rad,ti,sc) in enumerate(((.0,1.05,1.),(.6,.55,.72))):
            for p in range(5):
                V,F=leafmesh(.042*s*sc,.036*s*sc,.5,3,.3); f.add(V,F,Matrix.Translation(tip)@rot@Euler((0,p*2*math.pi/5+rad,0)).to_matrix().to_4x4()@Euler((ti,0,0)).to_matrix().to_4x4(),c)
        V,F=leafmesh(.013*s,.013*s,0,2,0); f.add(V,F,Matrix.Translation(tip+dr*.006*s)@rot,'#ffe08a')
        if i%2==0: V,F=leafmesh(.10*s,.035*s,.8); b.add(V,F,Matrix.Translation(base+(tip-base)*.45)@Euler((0,-a+R+.6,0)).to_matrix().to_4x4()@Euler((.9,0,0)).to_matrix().to_4x4(),random.choice(GR))
    b.done(); f.done()
flowers(-2.24,NS,.66,1.0); 
def vine(x,y,z,s=1,n=7,L=.5,face=(1,0),potc='#fbf4f1',top=True):
    if top: pot(x,y,z,.062*s,.095*s,potc)
    b=Bag(); y0=y+(.09*s if top else 0); fx,fz=face
    for i in range(n):
        a=(i/n-.5)*2.4; dx=fx*math.cos(a)-fz*math.sin(a); dz=fx*math.sin(a)+fz*math.cos(a); ln=L*(.45+.6*random.random())*s; P=[]; N=int(9+ln*22)
        for j in range(N+1): t=j/N; o=(.05+.075*min(1,t*3))*s+.012*math.sin(t*9+i); P.append(Vector((x+dx*o+.012*math.sin(t*11+i*2),y0+.035*s*math.sin(min(1,t*4)*math.pi)-ln*max(0,t-.12)**1.05,z+dz*o+.012*math.cos(t*8+i))))
        w=Vector((-dz,0,dx))*.002; V=[]; 
        for p in P: V+=[p+w,p-w]
        b.add(V,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(N)],Matrix(),'#6c9b55')
        for j in range(1,N+1): p=P[j]; sz=(.05+.022*random.random())*s*(1-.3*j/N); V,F=leafmesh(sz,sz*.82,.35,4,.25); yw=math.atan2(dx,dz)+(.9 if j%2 else -.9)+random.random()*.4; b.add(V,F,Matrix.Translation(p)@Euler((0,yw,0)).to_matrix().to_4x4()@Euler((1.75+random.random()*.5,0,0)).to_matrix().to_4x4(),random.choice(GR))
    for i in range(9): a=i*2.4; V,F=leafmesh(.075*s,.06*s,.7); b.add(V,F,Matrix.Translation((x,y0-.01,z))@Euler((0,a,0)).to_matrix().to_4x4()@Euler((.35+.5*(i%3)/2,0,0)).to_matrix().to_4x4(),random.choice(GR))
    b.done()
# ============================================================ SÁCH VÀ ĐỒ TRANG TRÍ TRÊN KỆ
SP=['#3f5075','#6a4a6e','#c06a7c','#f2dcd6','#e9b9c4','#5b7a86','#8a6a9c','#f7efe6','#46505f','#d99a78','#7f98b8','#b8545f','#fbf3f2','#9fb39a','#2f3a55']
def books(axis,p0,p1,y,back,depth=.15,face=1,h=(.17,.235),fill=1.):
    """dãy sách đứng: axis 'z' = kệ dọc trục z (gáy hướng face*x), 'x' = dọc trục x (gáy hướng face*z)"""
    a=p0; lean=0
    while a<p1-.02:
        t=.014+random.random()*.022; hh=random.uniform(*h); d=depth*random.uniform(.82,1.); c=random.choice(SP)
        if a+t>p1: break
        if random.random()>fill: a+=random.uniform(.03,.08); continue
        cx=back+face*(d/2+.004); m=a+t/2; e=.0014
        if axis=='z': box(d,hh,t-.001,cx,y+hh/2,m,.002,col=c,seg=1,smooth=False); f=cx+face*(d/2+.0003)
        else: box(t-.001,hh,d,m,y+hh/2,cx,.002,col=c,seg=1,smooth=False); f=cx+face*(d/2+.0003)
        dk=c in('#3f5075','#6a4a6e','#5b7a86','#46505f','#2f3a55','#b8545f','#8a6a9c'); c2='#f1d9a6' if dk else random.choice(['#c97f92','#8d7f9c','#d8a26a'])
        for yy,hb in((.80,.006),(.55,.05 if random.random()<.6 else .004),(.14,.006)):
            w=(t-.001)*.74
            if axis=='z': obj([(f,y+hh*yy-hb/2,m-w/2*face),(f,y+hh*yy-hb/2,m+w/2*face),(f,y+hh*yy+hb/2,m+w/2*face),(f,y+hh*yy+hb/2,m-w/2*face)][::-1],[(0,1,2,3)],col=c2)
            else: obj([(m-w/2*face,y+hh*yy-hb/2,f),(m+w/2*face,y+hh*yy-hb/2,f),(m+w/2*face,y+hh*yy+hb/2,f),(m-w/2*face,y+hh*yy+hb/2,f)],[(0,1,2,3)],col=c2)
        a+=t
    return a
AR={'p1':(0,0,683,1024),'p2':(683,0,384,512),'p3':(683,512,384,512),**{f's{i}':(1067+(i%3)*327,(i//3)*341,327,341) for i in range(6)}}
def art(n): x,y,w,h=AR[n]; return [(x/2048,1-(y+h)/1024),((x+w)/2048,1-(y+h)/1024),((x+w)/2048,1-y/1024),(x/2048,1-y/1024)]
def frame(n,w,h,M,fr='oak',t=.018,mode='V'):
    """khung tranh trong mặt phẳng xy, nhìn về +z"""
    k=oak(True) if fr=='oak' else dict(col=fr)
    for a,b,c,d in((w+2*t,t,0,h/2+t/2),(w+2*t,t,0,-h/2-t/2),(t,h,-w/2-t/2,0),(t,h,w/2+t/2,0)): box(a,b,.022,c,d,.011,.003,M=M,mode=mode,**k)
    q=[(-w/2,-h/2,.008),(w/2,-h/2,.008),(w/2,h/2,.008),(-w/2,h/2,.008)]; obj([tuple(M@Vector(v)) for v in q],[(0,1,2,3)],kind='t_art',uv=art(n),mode='A' if w>.3 else 'V')
LW=lambda y,z:TR(-X+.001,y,z,R)
frame('p1',.60,.90,LW(1.72,.22)); frame('s1',.24,.25,LW(1.98,-.38),t=.014); frame('p2',.255,.34,LW(1.90,-.76),'#4a4350',t=.014); frame('s0',.24,.25,LW(1.60,-.38),t=.014); frame('s2',.20,.21,LW(1.56,-.70),t=.012); frame('p3',.21,.28,LW(1.53,-.98),t=.013)
def shelf(x0,x1,z0,z1,y,led=1,t=.032): box(x1-x0,t,z1-z0,(x0+x1)/2,y-t/2,(z0+z1)/2,.006,mode='A',**oak(z1-z0>x1-x0))
LEDS=[]
def led(a,b): # dải đèn: hộp mảnh
    a=np.array(a);b=np.array(b); s=np.abs(b-a)+.008; box(*s,*((a+b)/2),0,col='#ffe9c8',kind='led',node='led',smooth=False); LEDS.append((a.tolist(),b.tolist()))
# kệ trên giường
shelf(-X,-X+.22,-1.98,-.62,2.32); led((-X+.02,2.282,-1.95),(-X+.02,2.282,-.65)); e=books('z',-1.80,-1.42,2.32,-X+.02,.16); vine(-X+.12,2.32,-.76,1.0,8,.42); bunny(-X+.13,2.32,-1.20,.42,R); frame('s5',.13,.14,TR(-X+.07,2.41,-1.02,R,-.12),'#fff',t=.01); vine(-X+.12,2.32,-1.89,.9,7,.38)
shelf(-X,-X+.2,.98,1.42,1.86); vine(-X+.11,1.86,1.2,1.25,10,.72)
# ============================================================ BÀN HỌC (tường phải)
DZ0,DZ1=-2.62,-.70; DX=X-.62; DT=.74
box(.62,.036,DZ1-DZ0,X-.31,DT-.018,(DZ0+DZ1)/2,.01,col='#fdf8f8',mode='A'); box(.60,DT-.036,.03,X-.31,(DT-.036)/2,DZ0+.02,.005,col=WHITE,mode='A'); box(.02,.3,1.36,X-.04,.55,-1.92,.004,col=WHITE,mode='A')
box(.56,DT-.05,.46,X-.30,(DT-.036)/2,DZ1-.24,.008,col=WHITE,mode='A')
for i in range(3): y=.13+i*.215; box(.014,.20,.44,X-.587,y+.005,DZ1-.24,.004,col=['#fbf6f6','#fbf6f6','#fbf6f6'][i],mode='A',smooth=False); box(.014,.012,.15,X-.60,y+.06,DZ1-.24,.005,col='#d6ac7c')
MZ=-1.74
# màn hình
box(.028,.40,.90,X-.22,DT+.33,MZ,.012,col='#26272e'); quad((X-.2345,DT+.142,MZ-.438),(X-.2345,DT+.142,MZ+.438),(X-.2345,DT+.518,MZ+.438),(X-.2345,DT+.518,MZ-.438),kind='screen',node='screen',uv=[(0,0),(1,0),(1,1),(0,1)])
box(.03,.2,.07,X-.19,DT+.13,MZ,.008,col='#26272e'); box(.18,.012,.26,X-.21,DT+.006,MZ,.005,col='#26272e')
# bàn phím, chuột, lót chuột
box(.33,.004,.80,X-.44,DT+.002,MZ+.02,.002,col='#f9d3dc'); box(.135,.018,.44,X-.44,DT+.013,MZ-.03,.006,col='#fbf3f3')
for r in range(5):
    for c in range(15):
        if r==4 and 3<c<11:
            if c==4: box(.021,.009,.19,X-.44-.05+r*.0245,DT+.0255,MZ-.03+0,.003,col='#fbd9e0',seg=1)
            continue
        box(.021,.009,.0245,X-.44-.05+(4-r)*.0245 if 0 else X-.44+.05-r*.0245,DT+.0255,MZ-.03-.203+c*.029,.003,col='#f7b7c6' if (r,c) in((0,0),(2,14),(4,14),(4,0)) else '#fffafa',seg=1,smooth=False)
ball(.03,X-.44,DT+.012,MZ+.30,(1.05,.62,.72),16,10,col='#fff4f4')
# thùng máy có quạt sáng
pc=(X-.29,DT+.215,-1.02); box(.40,.42,.20,*pc,.01,col='#25262d',node='pcbox'); quad((X-.4915,DT+.03,-1.108),(X-.4915,DT+.03,-.932),(X-.4915,DT+.40,-.932),(X-.4915,DT+.40,-1.108),col='#15161c',kind='gloss')
for i in range(3):
    c=(X-.4935,DT+.095+i*.118,-1.02); P=[(c[0],c[1]+.047*math.cos(a),c[2]+.047*math.sin(a)) for a in np.linspace(0,2*math.pi,33)]; tube(P,.0042,6,kind='fan',col=['#c58bff','#8fa2ff','#ff9ccf'][i],node='fan')
    for b_ in range(7): a=b_*2*math.pi/7; obj([(c[0]+.001,c[1]+.012*math.cos(a),c[2]+.012*math.sin(a)),(c[0]+.001,c[1]+.041*math.cos(a+.5),c[2]+.041*math.sin(a+.5)),(c[0]+.001,c[1]+.041*math.cos(a+1.),c[2]+.041*math.sin(a+1.)),(c[0]+.001,c[1]+.012*math.cos(a+.6),c[2]+.012*math.sin(a+.6))][::-1],[(0,1,2,3)],col='#7f6cc4',kind='fan',node='fan')
# tai nghe trên giá
hx,hz=X-.44,-1.235; cyl(.045,.045,.01,hx,DT+.005,hz,20,col='#fdeef0'); cyl(.006,.006,.2,hx,DT+.1,hz,10,col='#fdeef0'); P=[(hx,DT+.13+.085*math.sin(a),hz+.075*math.cos(a)) for a in np.linspace(-.15,math.pi+.15,22)]; tube(P,.009,8,col='#f7b3c3')
for s in(-1,1): cyl(.036,.036,.032,0,0,0,20,col='#fbd3dc',M=TR(hx,DT+.115,hz+s*.078,0,R)); cyl(.028,.028,.012,0,0,0,20,col='#ffffff',M=TR(hx,DT+.115,hz+s*.099,0,R))
lamp(X-.30,DT,-2.30,1.2,'lampB'); flowers(X-.24,DT,-2.50,1.0,13,'#f6eef4',1); 
cyl(.034,.034,.095,X-.20,DT+.0475,-1.33+.0,20,col='#f3c6d0'); 
for i in range(5): a=i*1.3; tube([(X-.20+.012*math.cos(a),DT+.03,-1.33+.012*math.sin(a)),(X-.20+.03*math.cos(a),DT+.16+.01*(i%3),-1.33+.03*math.sin(a))],.0036,6,col=['#f2a23c','#7fa7d8','#e4718a','#8bbf8a','#b590d8'][i])
# bảng ghim nhỏ và hai kệ dài phía trên bàn, có đèn
for y in(1.52,2.02): shelf(X-.25,X,-2.80,DZ1+.02,y); led((X-.03,y-.038,-2.76),(X-.03,y-.038,DZ1-.02))
def srow(y,seq,back=X-.02):
    for k,*a in seq:
        if k=='b': books('z',a[0],a[1],y,back,.16,-1)
        if k=='f': frame(a[0],a[2],a[3],TR(back-.09,y+a[3]/2+.014,a[1],-R,-.14),a[4] if len(a)>4 else 'oak',t=.011)
        if k=='r': bunny(back-.12,y,a[0],a[1],-R+.1,*(a[2:]))
        if k=='v': vine(back-.10,y,a[0],a[1],9,a[2],(-1,0))
        if k=='c': fig(back-.11,y,a[0],a[1])
def fig(x,y,z,k): # tượng nhỏ: cô gái chibi cách điệu, thiết kế riêng
    hc=['#8a6a5a','#e6b3c8','#5a5f8a'][k%3]; dc=['#f6b7c6','#c9d8f2','#fbe3b8'][k%3]; cyl(.034,.034,.01,x,y+.005,z,18,col='#fdf6f4'); cyl(.032,.012,.06,x,y+.045,z,16,col=dc); ball(.03,x,y+.10,z,(1,1,1),14,10,col='#ffe4d8'); ball(.0335,x+.006,y+.106,z,(1,1,1.05),14,10,col=hc); 
    for s in(-1,1): ball(.012,x+.004,y+.085,z+s*.032,(1,2.0,1),10,8,col=hc); ball(.0035,x-.0275,y+.099,z+s*.011,(.6,1.3,1),6,6,col='#4a3a50')
srow(1.52,[('b',-2.74,-2.34),('f','s3',-2.25,.12,.13,'#ffffff'),('c',-2.15,0),('b',-2.09,-1.86),('f','s4',-1.76,.13,.14),('c',-1.65,1),('r',-1.50,.40,'#f9c9d4','#fff'),('b',-1.40,-1.08),('f','p2',-.99,.10,.135,'#4a4350'),('v',-.80,1.1,.48)])
srow(2.02,[('v',-2.68,1.0,.34),('b',-2.56,-2.06),('f','p3',-1.96,.12,.16),('b',-1.86,-1.44),('r',-1.33,.44),('f','s2',-1.18,.13,.14,'#ffffff'),('b',-1.09,-.92),('c',-.84,2)])
# ============================================================ KỆ TRỤ, TỦ ÁO, TỦ SÁCH
def tower(z0,z1,d,h,ys,led_=True):
    for z in(z0+.011,z1-.011): box(d,h,.022,X-d/2,h/2,z,.004,mode='A',**oak(True))
    box(.012,h,z1-z0,X-.006,h/2,(z0+z1)/2,0,col='#f8efee',mode='A',smooth=False)
    for y in ys: box(d-.004,.022,z1-z0-.03,X-d/2,y,(z0+z1)/2,.003,mode='A',**oak(True)); 
    for y in ys[1:]: led((X-.03,y-.018,z0+.03),(X-.03,y-.018,z1-.03))
YA=[.05,.56,.92,1.28,1.64,2.0,2.36]; tower(-.66,-.34,.30,2.38,YA); tz=-.50
box(.30,.42,.27,X-.152,.30,tz,.006,col=WHITE,mode='A'); box(.014,.012,.1,X-.31,.42,tz,.004,col='#d6ac7c'); pot(X-.16,.571,tz,.045,.07); vine(X-.16,.565,tz,.62,5,.12,(-1,0)); fig(X-.17,.931,tz-.06,0); fig(X-.17,.931,tz+.06,1); books('z',-.62,-.44,1.291,X-.03,.15,-1); fig(X-.16,1.651,tz,2); books('z',-.56,-.38,2.011,X-.03,.15,-1); vine(X-.15,2.371,tz,1.1,9,.62,(-1,0))
WZ0,WZ1=-.33,1.19; wd=.60; box(wd-.02,2.38,WZ1-WZ0,X-(wd-.02)/2,1.21,(WZ0+WZ1)/2,.006,col='#f4eeee',mode='A',smooth=False); box(wd+.0,.03,WZ1-WZ0+.02,X-wd/2,2.415,(WZ0+WZ1)/2,.005,mode='A',**oak(True)); box(wd-.05,.06,WZ1-WZ0-.02,X-(wd-.05)/2,.03,(WZ0+WZ1)/2,.003,col='#e6dcdc',mode='A',smooth=False)
dw=(WZ1-WZ0)/3
for i in range(3): z=WZ0+dw*(i+.5); box(.02,2.30,dw-.006,X-wd+.012,1.225,z,.004,col='#fcf8f8',mode='A',smooth=False); hz_=z+(dw/2-.05)*(1 if i!=1 else 1)*(-1 if i==2 else 1); box(.02,.62,.014,X-wd-.012,1.15,hz_,.006,col='#d9b083')
bunny(X-.35,2.43,.2,.8,-R); box(.34,.2,.42,X-.32,2.53,.75,.012,col='#f3c3cf'); box(.36,.05,.44,X-.32,2.645,.75,.012,col='#fbe4e9')
YB=[.05,.44,.80,1.16,1.52,1.88,2.36]; tower(1.21,1.70,.34,2.38,YB)
for i,y in enumerate(YB[:-1]):
    y+=.011
    if i==0: books('z',1.24,1.66,y,X-.03,.2,-1,(.22,.30))
    elif i==1: e=books('z',1.24,1.52,y,X-.03,.18,-1); fig(X-.16,y,1.60,1)
    elif i==2: bunny(X-.17,y,1.36,.50,-R,'#e9c7a6','#f3dcc6'); frame('s0',.12,.13,TR(X-.12,y+.08,1.57,-R,-.14),'#ffffff',t=.01)
    elif i==3: books('z',1.24,1.50,y,X-.03,.18,-1); pot(X-.15,y,1.59,.04,.06); vine(X-.15,y-.02,1.59,.55,5,.1,(-1,0))
    elif i==4: books('z',1.36,1.67,y,X-.03,.18,-1); fig(X-.16,y,1.29,2)
    else: books('z',1.24,1.60,y,X-.03,.2,-1,(.22,.32))
# móc treo và túi xách
box(.022,.05,.34,X-.012,1.72,2.10,.008,**oak()); 
for s in(-1,0,1): cyl(.008,.011,.05,0,0,0,10,kind='metal',col='#3b3a40',M=TR(X-.045,1.715,2.10+s*.11,0,0,R))
P=[(X-.055,1.71-.36*ss(0,1,abs(t))**.75*1.,2.10+t*.085) for t in np.linspace(-1,1,17)]; tube(P,.0055,6,col='#b98a62'); box(.085,.20,.25,X-.062,1.27,2.10,.028,col='#d9ab80',seg=3); box(.014,.12,.235,X-.108,1.315,2.10,.006,col='#cd9b6e'); ball(.012,X-.116,1.268,2.10,(.5,1,1),10,8,kind='metal',col='#e6c27a')
# ============================================================ TƯỜNG CỬA: gương đứng, tủ thấp, kệ, tranh
MX=.28; M=TR(MX,0,Z-.10,math.pi,-.055)
for a,b,c,d in((.50,.03,0,1.69),(.50,.03,0,.05),(.03,1.67,-.235,.87),(.03,1.67,.235,.87)): box(a,b,.03,c,d,0,.008,M=M,**oak(True))
obj([tuple(M@Vector(v)) for v in((-.222,.062,.006),(.222,.062,.006),(.222,1.677,.006),(-.222,1.677,.006))],[(0,1,2,3)],kind='mirror',col='#e9e6ee'); 
CX0,CX1=-1.62,-.32; box(CX1-CX0,.56,.36,(CX0+CX1)/2,.36,Z-.19,.01,col=WHITE,mode='A'); box(CX1-CX0+.03,.028,.385,(CX0+CX1)/2,.654,Z-.195,.008,mode='A',**oak())
for i in range(3): w=(CX1-CX0)/3; x=CX0+w*(i+.5); box(w-.012,.52,.014,x,.36,Z-.377,.004,col='#fcf8f8',mode='A',smooth=False); box(.12,.012,.014,x,.55,Z-.39,.005,col='#d6ac7c')
for a in(CX0+.08,CX1-.08):
    for b_ in(Z-.33,Z-.06): cyl(.013,.018,.08,a,.04,b_,10,col='#caa079')
CT=.668; flowers(CX0+.18,CT,Z-.19,1.05,14,'#fdf3f3',3); lamp(CX1-.17,CT,Z-.19,1.15); bunny(-.98,CT,Z-.18,.85,math.pi+.15,'#fbd4dc','#fff'); books('x',-.80,-.62,CT,Z-.02,.16,-1); frame('p3',.15,.20,TR(-1.25,CT+.115,Z-.10,math.pi,-.14),'#ffffff',t=.012)
shelf(-1.55,-.42,Z-.2,Z,1.62); led((-1.52,1.582,Z-.03),(-.45,1.582,Z-.03)); books('x',-1.50,-1.12,1.62,Z-.02,.16,-1); vine(-.55,1.62,Z-.1,1.05,8,.40,(0,-1)); fig(-1.02,1.62,Z-.1,1); frame('s4',.13,.14,TR(-.86,1.705,Z-.08,math.pi,-.14),t=.011); books('x',-.77,-.64,1.62,Z-.02,.16,-1)
frame('s3',.26,.27,TR(-1.24,2.12,Z-.001,math.pi),t=.014); frame('p2',.24,.32,TR(-.80,2.14,Z-.001,math.pi),t=.014)
# ============================================================ THẢM, GHẾ, RÈM
RX,RZ,RW,RD=.62,.42,1.5,2.05; n=40; V=[];F=[];U=[]
for i in range(n+1):
    for j in range(n+1):
        a=i/n*2-1;b=j/n*2-1; q=max(0,(abs(a)**14+abs(b)**14)); hgt=.022*(1-min(1,q)**3)+.0025*math.sin(i*2.1+j)*(1-min(1,q)); V.append((RX+a*RW/2,max(.002,hgt),RZ+b*RD/2)); U.append((V[-1][0]*1.1,V[-1][2]*1.1))
for i in range(n):
    for j in range(n): a=i*(n+1)+j; F.append((a,a+1,a+n+2,a+n+1))
obj(V,F,kind='t_rug',uv=U,mode='A',smooth=True)
CHX=X-.62-.22-.47  # ghế: tâm ngồi khi nhân vật đứng trước ghế
def chair():
    M=TR(CHX,0,MZ,R); k=dict(node='chair'); ka=dict(node='chair',mode='A'); pk='#f4b3c3'; wh='#fbf3f3'
    for i in range(5):
        a=i*2*math.pi/5+.3; d=(math.sin(a),math.cos(a)); tube([tuple(M@Vector(v)) for v in((d[0]*.03,.115,d[1]*.03),(d[0]*.17,.095,d[1]*.17),(d[0]*.29,.075,d[1]*.29))],[.022,.017,.013],10,col='#8f8d98',kind='metal',**k)
        cyl(.027,.027,.018,0,0,0,14,col='#4b4853',M=M@TR(d[0]*.29,.029,d[1]*.29,a+.5,0,R)@Matrix.Translation((0,.012,0)),**k); cyl(.027,.027,.018,0,0,0,14,col='#4b4853',M=M@TR(d[0]*.29,.029,d[1]*.29,a+.5,0,R)@Matrix.Translation((0,-.012,0)),**k)
    cyl(.026,.026,.24,0,.23,0,16,col='#8f8d98',kind='metal',M=M,**k); box(.24,.035,.24,0,.355,0,.01,col='#55525d',M=M,**k)
    box(.50,.10,.47,0,.408,.01,.045,col=pk,M=M,seg=5,**ka); 
    for s in(-1,1): box(.075,.12,.44,s*.235,.425,.0,.035,col=wh,M=M,seg=4,**ka)
    Mb=M@TR(0,.44,-.225,0,-.13); n=40; V=[];F=[]
    for f in(1,-1):
        for i in range(n+1):
            v=i/n; w=(.235-.03*math.sin(v*math.pi*1.0)+.035*ss(.35,.6,v)*(1-ss(.62,.95,v))-.075*ss(.72,1,v))*(1-.62*(1-max(0.,1-max(0,(v-.86)/.14)**2.4)**.5))*(1-.3*max(0,(.06-v)/.06)**2)
            for j in range(n+1):
                u=j/n*2-1; e=(max(0,1-abs(u)**4)*max(0,1-abs(v*2-1)**12))**.5; side=ss(.55,.95,abs(u)); V.append((u*w,v*.84,(f*.042*e)+(side*.045)+(.012*math.sin(v*22)*e*(1-side) if f>0 else 0)))
    m=(n+1)**2
    for i in range(n):
        for j in range(n): a=i*(n+1)+j; F+=[(a,a+1,a+n+2,a+n+1),(m+a,m+a+n+1,m+a+n+2,m+a+1)]
    cs=[]; 
    for f in(1,-1):
        for i in range(n+1):
            for j in range(n+1): u=abs(j/n*2-1); cs.append(wh if u>.72 and f>0 else (pk if f>0 or u<.8 else '#fbeef0'))
    bd=[j for j in range(n+1)]+[i*(n+1)+n for i in range(1,n+1)]+[n*(n+1)+j for j in range(n-1,-1,-1)]+[i*(n+1) for i in range(n-1,0,-1)]
    for i in range(len(bd)): a,b=bd[i],bd[(i+1)%len(bd)]; F.append((a,m+a,m+b,b))
    obj([tuple(Mb@Vector(v)) for v in V],F,cols=cs,smooth=True,**ka); box(.21,.12,.06,0,.70,.055,.028,col='#fbdbe2',M=Mb,seg=4,**ka); box(.24,.13,.06,0,.20,.055,.028,col='#fbdbe2',M=Mb,seg=4,**ka)
    for s in(-1,1): tube([tuple(M@Vector(v)) for v in((s*.20,.375,-.02),(s*.285,.40,-.02),(s*.295,.62,-.04))],.015,10,col='#8f8d98',kind='metal',**k); box(.075,.032,.25,s*.295,.635,-.02,.014,col='#f7c9d4',M=M,seg=3,**ka)
chair()
def curtain(x0,x1,z,y0,y1,folds,amp,kind,col,node,tie=0,side=1):
    nx=folds*8; ny=26; V=[]; F=[]
    for i in range(ny+1):
        v=i/ny; y=y1+(y0-y1)*v
        for j in range(nx+1):
            u=j/nx; w=1.; c=0
            if tie: k=math.exp(-((y-tie)/.42)**2); w=1-.62*k; c=(1 if side>0 else 0)
            a=(u-(1 if side>0 else 0))*w+(1 if side>0 else 0); x=x0+(x1-x0)*a; am=amp*(.45+.55*v)*(1-.55*(1-w)/.62 if tie else 1); V.append((x,y,z+math.sin(u*folds*2*math.pi+math.sin(v*3)*.5)*am+math.sin(u*folds*math.pi*1.3+1)*am*.35))
    for i in range(ny):
        for j in range(nx): a=i*(nx+1)+j; F.append((a,a+nx+1,a+nx+2,a+1))
    return obj(V,F,kind=kind,col=col,mode='V',node=node,smooth=True)
cz=-Z+.17; CY=H-.26
for s in(-1,1):
    a,b=(-2.02,-1.22) if s<0 else (1.22,2.02); curtain(a,b,cz,.02,CY,9,.032,'curtain','#f1b2c3','curtain',1.05,s); 
    a,b=(-1.42,-.92) if s<0 else (.92,1.42); curtain(a,b,-Z+.075,.02,CY,9,.018,'sheer','#fff6f6','sheerL' if s<0 else 'sheerR')
    tx=-1.865 if s<0 else 1.865; tube([(tx+.172*math.cos(a),1.06+.02*math.sin(a),cz+.052*math.sin(a)) for a in np.linspace(0,2*math.pi,25)],.017,8,col='#f7c6d1')
tube([(-2.1,CY+.01,cz),(2.1,CY+.01,cz)],.012,10,kind='metal',col='#d8b08a')
# đèn trần tròn
lathe([(0,-.055),(.19,-.055),(.215,-.035),(.215,0)],.35,H,.1,40,col='#fff6ea',kind='shade',node='ceil')
# chậu cây ngoài ban công
plant(1.75,-.01,-Z-1.0,.95,26,3,node='balcony'); 
for x in(-1.6,-.9,-.2,.5): box(.55,.16,.2,x,.07,rz+.20,.02,col='#c9a99c',node='balcony'); b_=Bag(); [b_.add(*leafmesh(.13,.05,.8),Matrix.Translation((x+random.uniform(-.25,.25),.15,rz+.20+random.uniform(-.07,.07)))@Euler((0,random.random()*6,0)).to_matrix().to_4x4()@Euler((random.uniform(.1,.9),0,0)).to_matrix().to_4x4(),random.choice(GR)) for _ in range(46)]; b_.done(node='balcony')
tri=sum(sum(len(p.vertices)-2 for p in o['ob'].data.polygons) for o in OBJ); print('vật',len(OBJ),'tam giác',tri,'đèn',len(LAMPS),'led',len(LEDS))
