# xem thử nhanh bằng Cycles
exec(open('/root/w/br/room.py').read()); exec(open('/root/w/br/lights.py').read())
import sys
setup(os.environ.get('G','day')); W_,H_=640,400; SC.render.resolution_x=W_; SC.render.resolution_y=H_; SC.cycles.samples=int(os.environ.get('SPP','20')); SC.cycles.use_denoising=True
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); COL.objects.link(co); SC.camera=co; SC.view_settings.view_transform='Standard'
VI={'1':((.9,1.55,2.75),(-.45,.95,-2),62),'2':((-.2,1.35,1.6),(2.2,1.05,-.6),66),'3':((2.1,1.6,-2.2),(-1.2,.9,.8),68),'4':((.9,1.2,-1.75),(2.5,1.05,-1.75),52),'5':((-1.6,1.45,.6),(2.4,1.15,1.1),66),'6':((-.4,1.45,1.2),(.25,1.2,-3),64),'7':((.0,7.2,2.6),(.0,.2,.1),44),'8':((1.45,1.75,-1.35),(2.5,1.72,-1.05),45)}

for o in OBJ:
    q=o['ob'].data; 
    if o['node']=='shell' and len(q.polygons)==1 and min(v.co.z for v in q.vertices)>2.8: o['ob'].visible_camera=False
for k in (sys.argv[-1] if len(sys.argv)>1 else '1234'):
    p,t,f=VI[k]; co.location=B(p); d=Vector(B(t))-Vector(B(p)); co.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); cam.angle=math.radians(f*1.25); SC.render.filepath=f'/tmp/pv{k}.png'; bpy.ops.render.render(write_still=True)
