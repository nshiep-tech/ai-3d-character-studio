# Ruột tủ áo: dựng lại vỏ rỗng và quần áo treo, tính sáng theo đỉnh trong cảnh có cửa tủ mở
exec(open('/root/w/br/room.py').read()); exec(open('/root/w/br/lights.py').read())
def inside(o,x0,x1,y0,y1,z0,z1):
    c=np.array([v.co for v in o['ob'].data.vertices]); X_,Y_,Z_=c[:,0],c[:,2],-c[:,1]; return X_.min()>=x0 and X_.max()<=x1 and Y_.min()>=y0 and Y_.max()<=y1 and Z_.min()>=z0 and Z_.max()<=z1
gone=[o for o in OBJ if (o['mat']=='flat' and inside(o,1.90,2.5,.01,2.41,WZ0-.002,WZ1+.002) and max(o['ob'].dimensions)>2) or (o['mat']=='flat' and inside(o,1.87,1.90,.8,1.5,WZ0,WZ1))]
print('bỏ',len(gone))
for o in gone: OBJ.remove(o); bpy.data.objects.remove(o['ob'])
n0=len(OBJ); W='#fbf4f2'; zc=(WZ0+WZ1)/2; wz=WZ1-WZ0
def pan(w,h,d,x,y,z,c=W): # tấm chia lưới để bóng mềm
    g=.09; nx,ny,nz=[max(1,round(q/g)) for q in(w,h,d)]; V_=[];F_=[]
    for ax,(a,b,na,nb) in enumerate(((h,d,ny,nz),(w,d,nx,nz),(w,h,nx,ny))):
        for s in(-1,1):
            o=len(V_)
            for i in range(na+1):
                for j in range(nb+1): u=(i/na-.5)*a; v=(j/nb-.5)*b; V_.append(((x+s*w/2,y+u,z+v),(x+u,y+s*h/2,z+v),(x+u,y+v,z+s*d/2))[ax])
            for i in range(na):
                for j in range(nb): q=o+i*(nb+1)+j; f=(q,q+nb+1,q+nb+2,q+1); F_.append(f if (s>0)==(ax!=1) else f[::-1])
    obj(V_,F_,col=c)
D=.578; xm=X-D/2
pan(.012,2.38,wz-.01,X-.008,1.21,zc,'#f3e6e4')
for z in(WZ0+.011,WZ0+dw,WZ0+2*dw,WZ1-.011): pan(D-.012,2.38,.02,xm-.006,1.21,z)
pan(D,.02,wz,xm,.03,zc); pan(D,.02,wz,xm,2.39,zc)
for i,ys in enumerate(((1.98,.42),(1.98,),(.42,.8,1.2,1.6,1.98))):
    for y in ys: pan(D-.03,.018,dw-.022,xm,y,WZ0+dw*(i+.5))
def rail(i): z=WZ0+dw*(i+.5); tube([(xm,1.88,z-dw/2+.012),(xm,1.88,z+dw/2-.012)],.011,10,col='#d8b08a',kind='metal')
rail(0); rail(1)
def garment(z,kind,c,c2=None):
    """áo hoặc váy treo móc, nhìn từ cửa tủ thấy mép bên; bề rộng dọc trục x"""
    tube([(xm,1.885,z),(xm,1.845,z)],.0025,6,col='#c9a27a',kind='metal'); tube([(xm-.19,1.775,z),(xm-.05,1.835,z),(xm+.05,1.835,z),(xm+.19,1.775,z)],.006,6,col='#e8c39c')
    L=dict(top=.60,dress=1.02,skirt=.58,coat=.95)[kind]; top=1.83 if kind!='skirt' else 1.77; n=30; m=22; V_=[];F_=[];C_=[]
    for i in range(m+1):
        v=i/m
        for j in range(n):
            a=2*math.pi*j/n; sh=min(1,(v*L)/.075) if kind!='skirt' else 1; w=(.06+.135*sh**.6) if kind!='skirt' else .12+.09*v; w+=.05*max(0,v-.45) if kind in('dress',) else 0; th=.012+.022*min(1,v*5)+.006*math.sin(a*6+v*3+z*40)*v; V_.append((xm+w*math.cos(a),top-(0 if kind=='skirt' else .02)-v*L+(.02*abs(math.cos(a))**2 if kind!='skirt' and v<.08 else 0),z+th*math.sin(a))); C_.append(c2 if c2 and (v>.94 or (kind=='skirt' and (int(v*9)%4==1 or j%6==0))) else c)
    for i in range(m):
        for j in range(n): q=i*n+j; r=i*n+(j+1)%n; F_.append((q,r,r+n,q+n))
    F_.append(tuple(range(n))[::-1]); obj(V_,F_,cols=C_,smooth=True)
    if kind in('top','coat'):
        for s in(-1,1): lathe([(.0,0),(.034,.0),(.042,.16),(.05,.30 if kind=='top' else .5),(.044,.31 if kind=='top' else .51)],0,0,0,12,col=c); o=OBJ[-1]['ob']; o.data.transform(Matrix.Translation(B((xm+s*.175,1.80,z)))@Matrix.Rotation(s*.16,4,'Y')@Matrix.Rotation(math.pi,4,'X')@Matrix.Scale(.55,4,(0,1,0))); 
z0=WZ0+.05
for k,(t,c,c2) in enumerate((('top','#fdf9f6',None),('top','#fdf9f6',None),('top','#f7c3cf',None),('top','#d8cbb6',None),('top','#2f3950',None),('top','#7a3038',None),('coat','#f1d9c8',None),('top','#c9d8f2',None))): garment(z0+k*.054,t,c,c2)
z0=WZ0+dw+.06
for k,(t,c,c2) in enumerate((('dress','#f6b7c6','#fdf3f3'),('dress','#fbeee0','#e9b9c4'),('dress','#cfc4ea','#ffffff'),('skirt','#3b4668','#aab4cf'),('skirt','#7a3038','#d9a7a7'),('skirt','#8a8f9c','#e8e2e4'),('dress','#fff6f0','#f4b3c3'))): garment(z0+k*.06,t,c,c2)
def fold(x,y,z,w,c,n,h=.032):
    for i in range(n): box(.26,h,w,x,y+h/2+i*(h+.002),z,.012,col=c[i%len(c)],seg=3)
zz=WZ0+2.5*dw
for y,cs in((.43,('#f7c3cf','#fdf3f3')),(.81,('#d8cbb6','#f3e4d4','#e9b9c4')),(1.21,('#c9d8f2','#ffffff')),(1.61,('#e6b3c8','#f8dbe2'))): fold(xm-.06,y,zz-.115,.2,cs,4); fold(xm-.06,y,zz+.115,.2,cs[::-1],3)
def bx(z,y,w,h,c): box(.34,h,w,xm-.02,y+h/2,z,.01,col=c); box(.35,.03,w+.012,xm-.02,y+h-.01,z,.006,col='#fbeef0')
bx(WZ0+dw*.5,1.99,.38,.22,'#f3c3cf'); bx(WZ0+dw*1.5,1.99,.4,.2,'#e8d6c4'); bx(zz,1.99,.4,.22,'#d9cfee')
for i in range(3): # giày dép ở ngăn dưới
    for s in(-1,1): 
        z=WZ0+dw*.5+(i-1)*.15+s*.032; ball(.05,xm-.10,.075,z,(1.9,.55,.55),14,10,col=['#4a3a36','#f4b3c3','#fdf6f2'][i]); ball(.034,xm-.02,.092,z,(1.1,.7,.8),12,8,col='#3a2c2a' if i==0 else '#fbe4e9')
bx(WZ0+dw*.5,.43,.36,.16,'#fbe4e9'); bunny(xm-.04,.045,WZ0+dw*1.5,.8,-R,'#e8dcf6','#fff'); 
L_=OBJ[n0:]; keys=[]; bpy.ops.object.select_all(action='DESELECT')
for o in L_:
    k=o['mat']; 
    if k not in keys: keys.append(k)
    me=o['ob'].data; at=me.attributes.new('key','INT','FACE'); at.data.foreach_set('value',[keys.index(k)]*len(me.polygons)); o['ob'].select_set(True)
V=L_[0]['ob']; bpy.context.view_layer.objects.active=V; bpy.ops.object.join()
if 'xem' in sys.argv:
    setup('day'); SC.render.resolution_x=700; SC.render.resolution_y=700; SC.cycles.samples=24; SC.cycles.use_denoising=True; cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); COL.objects.link(co); SC.camera=co; SC.view_settings.view_transform='Standard'; SC.view_settings.exposure=1; co.location=B((-.2,1.5,.5)); d=Vector(B((2.4,1.15,.43)))-co.location; co.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); cam.angle=math.radians(62); SC.render.filepath='/tmp/tu.png'; bpy.ops.render.render(write_still=True); sys.exit()
V.data.color_attributes.new('Bk','FLOAT_COLOR','CORNER'); b=SC.render.bake; b.use_pass_color=False; SC.cycles.use_denoising=False; SC.cycles.samples=96
src=open('/root/w/br/bake.py').read(); i=src.index('def dump('); OUT='/root/w/br/out/'; exec(src[i:src.index("dump(A,'A')")]); dump(V,'X'); json.dump(keys,open(OUT+'xkeys.json','w'))
for g in('day','night','lamp','led'):
    setup(g); V.data.color_attributes.active_color=V.data.color_attributes['Bk']; b.target='VERTEX_COLORS'; bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS'); a=np.zeros(len(V.data.loops)*4); V.data.color_attributes['Bk'].data.foreach_get('color',a); np.save(OUT+f'x_{g}',a.reshape(-1,4)[:,:3].astype('f4')); print(g,flush=True)
