# python3 br/bake.py <cỡ atlas> <spp atlas> <spp đỉnh>
import sys,time; A_=[int(x) for x in sys.argv[-3:]]; RES,SA,SV=A_
exec(open('/root/w/br/room.py').read()); exec(open('/root/w/br/lights.py').read())
OUT='/root/w/br/out/'; os.makedirs(OUT,exist_ok=True); NODES=sorted({o['node'] for o in OBJ}); KEYS=[]
def join(mode):
    L_=[o for o in OBJ if o['mode']==mode]
    for o in L_:
        me=o['ob'].data; k=(o['mat'],o['node']); 
        if k not in KEYS: KEYS.append(k)
        at=me.attributes.new('key','INT','FACE'); at.data.foreach_set('value',[KEYS.index(k)]*len(me.polygons)); 
        ce=me.attributes.new('ceil','INT','FACE'); ce.data.foreach_set('value',[int(o['node']=='shell' and p.normal.z<-.9 and me.vertices[p.vertices[0]].co.z>2.8) for p in me.polygons])
    bpy.ops.object.select_all(action='DESELECT')
    for o in L_: o['ob'].select_set(True)
    ob=L_[0]['ob']; bpy.context.view_layer.objects.active=ob; bpy.ops.object.join(); ob.name=mode; return ob
A=join('A'); V=join('V'); t0=time.time()
# trải UV thứ hai cho bản đồ sáng
A.data.uv_layers.new(name='UV1'); A.data.uv_layers.active=A.data.uv_layers['UV1']; bpy.ops.object.select_all(action='DESELECT'); A.select_set(True); bpy.context.view_layer.objects.active=A
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=0,area_weight=0,scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
n=len(A.data.loops); uv=np.zeros(n*2); A.data.uv_layers['UV1'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); ce=np.zeros(len(A.data.polygons),int); A.data.attributes['ceil'].data.foreach_get('value',ce)
for p in A.data.polygons:
    if ce[p.index]: uv[list(p.loop_indices)]*=.6
A.data.uv_layers['UV1'].data.foreach_set('uv',uv.ravel())
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=4/RES,shape_method='CONCAVE' if len(A.data.polygons)<200000 else 'AABB'); bpy.ops.object.mode_set(mode='OBJECT')
print('uv',time.time()-t0,flush=True)
img=bpy.data.images.new('lm',RES,RES,float_buffer=True,alpha=True); img.colorspace_settings.name='Non-Color'
for m in A.data.materials:
    N=m.node_tree.nodes; i=N.new('ShaderNodeTexImage'); i.image=img; N.active=i
bk=V.data.color_attributes.new('Bk','FLOAT_COLOR','CORNER')
def dump(ob,name):
    me=ob.data; me.calc_loop_triangles(); L=len(me.loops); d={}; vi=np.zeros(L,int); me.loops.foreach_get('vertex_index',vi); co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)[vi]; nr=np.zeros(L*3); me.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3)
    d['pos']=np.stack([co[:,0],co[:,2],-co[:,1]],-1).astype('f4'); d['nor']=np.stack([nr[:,0],nr[:,2],-nr[:,1]],-1).astype('f4'); d['vi']=vi
    for u in me.uv_layers: a=np.zeros(L*2); u.data.foreach_get('uv',a); d[u.name]=a.reshape(-1,2).astype('f4')
    a=np.zeros(L*4); me.color_attributes['Alb'].data.foreach_get('color',a); d['alb']=a.reshape(-1,4)[:,:3].astype('f4'); T=np.zeros(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('loops',T); d['tri']=T.reshape(-1,3); pi=np.zeros(len(me.loop_triangles),int); me.loop_triangles.foreach_get('polygon_index',pi); k=np.zeros(len(me.polygons),int); me.attributes['key'].data.foreach_get('value',k); d['key']=k[pi]; np.savez(OUT+name,**d)
dump(A,'A'); dump(V,'V'); json.dump(dict(keys=KEYS,lamps=LAMPS,leds=LEDS),open(OUT+'meta.json','w'))
b=SC.render.bake; b.use_pass_color=False; b.use_pass_direct=True; b.use_pass_indirect=True; b.margin=6; SC.cycles.bake_type='DIFFUSE'; SC.cycles.use_denoising=False
for g in('day','night','lamp','led'):
    setup(g); t0=time.time(); bpy.ops.object.select_all(action='DESELECT'); V.select_set(True); bpy.context.view_layer.objects.active=V; V.data.color_attributes.active_color=V.data.color_attributes['Bk']; b.target='VERTEX_COLORS'; SC.cycles.samples=SV; bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS')
    a=np.zeros(len(V.data.loops)*4); V.data.color_attributes['Bk'].data.foreach_get('color',a); np.save(OUT+f'v_{g}',a.reshape(-1,4)[:,:3].astype('f4')); print(g,'đỉnh',time.time()-t0,flush=True)
    t0=time.time(); bpy.ops.object.select_all(action='DESELECT'); A.select_set(True); bpy.context.view_layer.objects.active=A; b.target='IMAGE_TEXTURES'; SC.cycles.samples=SA; bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='IMAGE_TEXTURES',margin=6)
    a=np.zeros(RES*RES*4,'f4'); img.pixels.foreach_get(a); np.save(OUT+f'a_{g}',a.reshape(RES,RES,4).astype('f4')); print(g,'atlas',time.time()-t0,float(a.mean()),flush=True)
