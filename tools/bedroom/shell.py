# Tính lại ánh sáng của sàn, tường, trần khi KHÔNG có đồ dời được: dùng cho chỗ đồ vừa rời đi
exec(open('/root/w/br/room.py').read()); LAMPS_=LAMPS[:]; LAMPS.clear(); exec(open('/root/w/br/lights.py').read())
RES=1536; OUT='/root/w/br/out/'
def cen(o): c=np.array([v.co for v in o['ob'].data.vertices]); a,b=c.min(0),c.max(0); m=(a+b)/2; return m[0],m[2],-m[1]
def movable(o):
    if o['node'] in('chair',) or o['mat'] in('t_rug','mirror'): return True
    if o['node'] in('floor','shell','cap','balcony','hall','door','ceil','curtain','sheerL','sheerR'): return False
    x,y,z=cen(o)
    if y>2.44 and not(x>1.85 and -.4<z<1.25): return False
    if x<-.2 and y<1.15 and -1.95<z<.85: return True
    if x<-1.3 and y<1.75 and (z<-2 or z>1.5) and z<2.45: return True
    if x>1.7 and z>2.3 and y<1.3: return True
    if x>1.85 and z<-.68 and y<1.35: return True
    if x>1.85 and -.75<z<1.75: return True
    if -1.72<x<.6 and z>2.5 and (y<1.1 and x<-.2 or x>0): return True
    return False
gone=[o for o in OBJ if movable(o)]; print('ẩn',len(gone),'giữ',len(OBJ)-len(gone))
# đèn LED của kệ dời được cũng tắt
for o in gone: OBJ.remove(o); bpy.data.objects.remove(o['ob'])
for ob,(a,b) in zip(list(LG['led']),LEDS):
    m=(np.array(a)+np.array(b))/2
    if m[0]>1.85 and -.75<m[2]<1.75: LG['led'].remove(ob); bpy.data.objects.remove(ob)
d=np.load(OUT+'A.npz'); K=[tuple(k) for k in json.load(open(OUT+'meta.json'))['keys']]; sel=np.isin(d['key'],[K.index(('t_floor','floor')),K.index(('flat','shell'))]); T=d['tri'][sel]; P=d['pos'][T.ravel()]; al=d['alb'][T.ravel()]; uv0=d['UV0'][T.ravel()]; fl=np.repeat(d['key'][sel]==K.index(('t_floor','floor')),1)
for o in [o for o in OBJ if o['node'] in('floor','shell')]: OBJ.remove(o); bpy.data.objects.remove(o['ob'])
r=np.round(P,4); u,inv=np.unique(r,axis=0,return_inverse=True); inv=inv.ravel(); F=inv.reshape(-1,3); ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]); print('tam giác',len(F),'hỏng',int((~ok).sum()))
me=bpy.data.meshes.new('S'); F2=F[ok]; me.from_pydata([B(p) for p in u],[],[tuple(int(i) for i in f) for f in F2]); me.update(); print('mặt',len(me.polygons)); assert len(me.polygons)==len(F2)
S=bpy.data.objects.new('S',me); COL.objects.link(S); me.materials.append(mat('t_floor')); me.materials.append(mat('flat')); me.polygons.foreach_set('material_index',[0 if q else 1 for q in fl[ok]])
c=np.repeat(ok,3); ca=me.color_attributes.new('Alb','FLOAT_COLOR','CORNER'); q=np.ones((len(me.loops),4),'f4'); q[:,:3]=al[c]; ca.data.foreach_set('color',q.ravel()); ul=me.uv_layers.new(name='UV0'); ul.data.foreach_set('uv',uv0[c].ravel()); me.uv_layers.new(name='UV1'); me.uv_layers.active=me.uv_layers['UV1']
bpy.ops.object.select_all(action='DESELECT'); S.select_set(True); bpy.context.view_layer.objects.active=S
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=0,area_weight=0,scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
uv=np.zeros(len(me.loops)*2); me.uv_layers['UV1'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
for p in me.polygons:
    if p.normal.z<-.9 and p.center.z>2.8: uv[list(p.loop_indices)]*=.45
me.uv_layers['UV1'].data.foreach_set('uv',uv.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=4/RES,shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
me.uv_layers['UV1'].data.foreach_get('uv',uv:=np.zeros(len(me.loops)*2)); full=np.zeros((len(T)*3,2)); full[c]=uv.reshape(-1,2); np.savez(OUT+'S',uv=full,sel=np.where(sel)[0],ok=ok)
img=bpy.data.images.new('ls',RES,RES,float_buffer=True,alpha=True); img.colorspace_settings.name='Non-Color'
for m in me.materials: i=m.node_tree.nodes.new('ShaderNodeTexImage'); i.image=img; m.node_tree.nodes.active=i
b=SC.render.bake; b.use_pass_color=False; SC.cycles.use_denoising=False; SC.cycles.samples=int(sys.argv[-1]) if sys.argv[-1].isdigit() else 40
for g in('day','night','lamp','led'):
    setup(g); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='IMAGE_TEXTURES',margin=6); a=np.zeros(RES*RES*4,'f4'); img.pixels.foreach_get(a); np.save(OUT+f's_{g}',a.reshape(RES,RES,4)); print(g,float(a.mean()),flush=True)
