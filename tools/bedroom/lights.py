# nhóm đèn: day (mặt trời + trời), night (trăng + ánh thành phố), lamp (đèn ngủ, đèn bàn, đèn trần dịu), led (dải đèn kệ)
SC.render.engine='CYCLES'; SC.cycles.device='CPU'; SC.cycles.max_bounces=6; SC.cycles.diffuse_bounces=5; SC.cycles.glossy_bounces=1; SC.cycles.transparent_max_bounces=6; SC.cycles.caustics_reflective=False; SC.cycles.caustics_refractive=False; SC.cycles.sample_clamp_indirect=4; SC.render.threads_mode='AUTO'
world=bpy.data.worlds.new('w'); SC.world=world; world.use_nodes=True; WB=world.node_tree.nodes['Background']; LG={k:[] for k in('day','night','lamp','led')}
def L(kind,typ,loc,e,col,size=.1,sy=None,to=None,g='day'):
    d=bpy.data.lights.new('l',typ); d.energy=e; d.color=col
    if typ=='AREA': d.shape='RECTANGLE'; d.size=size; d.size_y=sy or size
    elif typ=='SUN': d.angle=size
    else: d.shadow_soft_size=size
    o=bpy.data.objects.new('l',d); o.location=B(loc); COL.objects.link(o)
    if to is not None: o.rotation_euler=(Vector(B(to))-Vector(B(loc))).to_track_quat('-Z','Y').to_euler()
    LG[g].append(o); return o
L('','SUN',(-1.6,4.6,-7),4.6,(1,.93,.84),.012,to=(.9,.0,.4),g='day'); L('','AREA',(0,1.3,-Z-.30),105,(.86,.93,1),2.9,2.4,to=(0,1.2,0),g='day'); 
L('','AREA',(0,1.3,-Z-.30),7.5,(.50,.55,1),2.9,2.4,to=(0,1.1,0),g='night'); L('','SUN',(1.8,5,-6),.16,(.66,.74,1),.02,to=(-.6,0,.2),g='night')
for x,y,z,s,n in LAMPS: L('','POINT',(x,y+.01,z),5.2,(1,.70,.42),.035,g='lamp')
L('','POINT',(.35,H-.16,.1),9,(1,.80,.62),.18,g='lamp')
for a,b in LEDS:
    a=np.array(a);b=np.array(b); m=(a+b)/2; ln=float(np.abs(b-a).max()); o=L('','AREA',tuple(m-np.array([0,.012,0])),4.4*ln,(1,.74,.46),.012,ln,to=tuple(m-np.array([0,1,0])),g='led')
    ax=int(np.abs(b-a).argmax()); o.rotation_euler=(0,0,0) if ax==2 else (0,0,math.pi/2)
def setup(g):
    for k,l in LG.items():
        for o in l: o.hide_render=(k!=g)
    WB.inputs[0].default_value={'day':(.62,.80,1,1),'night':(.06,.07,.16,1)}.get(g,(0,0,0,1)); WB.inputs[1].default_value={'day':1.1,'night':.5}.get(g,0)
