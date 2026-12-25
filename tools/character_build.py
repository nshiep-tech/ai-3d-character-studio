import os; CST=os.path.dirname(os.path.abspath(__file__))+'/'; CSW=os.environ.get('CS_WORK',CST+'work')+'/'; CSD=os.environ.get('CS_SRC',CST+'src')+'/'; CSR=os.environ.get('CS_REF',CST+'ref')+'/'
import os
import bpy, math, sys, numpy as np
from mathutils import Matrix, Quaternion, Vector
R=CSD+'rbx/'; T=CSW+'tex/'
OUT=CSW+'raw2.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps=30
def load(a):
    before=set(bpy.data.objects)
    nm={'S':'Sports_Female_02','A':'Female_Adult_01'}.get(a); bpy.ops.import_scene.fbx(filepath=(f'{R}{nm}/{nm}_facial.fbx' if nm else f'{R}{a}/Female_Adult_{a}_facial.fbx'),automatic_bone_orientation=False)
    new=[o for o in bpy.data.objects if o not in before]
    arm=next(o for o in new if o.type=='ARMATURE'); me=next(o for o in new if o.type=='MESH')
    for o in (arm,me): o.animation_data_clear()
    for x in list(bpy.data.actions): bpy.data.actions.remove(x)
    bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); bpy.context.view_layer.objects.active=arm
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    w=me.matrix_world.copy(); me.data.transform(w,shape_keys=True)
    me.matrix_parent_inverse=Matrix(); me.matrix_basis=Matrix(); bpy.context.view_layer.update()
    return arm,me
def split(me):
    bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); bpy.context.view_layer.objects.active=me
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    return {o.material_slots[0].material.name.split('.')[0].split('_')[-1]:o for o in bpy.context.selected_objects}

R2={'S':'Sports_Female_02','A':'Female_Adult_01'}
import bmesh, random
arm,me=load('S'); PS=split(me); arm1,me1=load('A'); PA=split(me1); arm2,me2=load('02'); P2=split(me2)
def B(n): return arm.data.bones['Bip01 '+n].head_local.copy()
def adopt(o,src):
    if o.data.shape_keys: o.shape_key_clear()
    D={b.name: arm.data.bones[b.name].matrix_local @ b.matrix_local.inverted() for b in src.data.bones if b.name in arm.data.bones}; gn={g.index:g.name for g in o.vertex_groups}
    for v in o.data.vertices:
        p=Vector(); t=0
        for g in v.groups:
            n=gn[g.group]
            if n in D and g.weight>0: p+=g.weight*(D[n]@v.co); t+=g.weight
        if t>0: v.co=p/t
    o.parent=arm
    for m in o.modifiers:
        if m.type=='ARMATURE': m.object=arm
def cutf(o,kill):
    bm=bmesh.new(); bm.from_mesh(o.data); uv=bm.loops.layers.uv.active
    k=[f for f in bm.faces if kill(f.calc_center_median(),[(l[uv].uv.x,1-l[uv].uv.y) for l in f.loops])]
    bmesh.ops.delete(bm,geom=k,context='FACES'); bm.to_mesh(o.data); bm.free(); print('cut',o.name,len(k),'left',len(o.data.polygons))
shirt=PA['body']; adopt(shirt,arm1); legs=P2['body']; adopt(legs,arm2); shoes=PS['body']; adopt(shoes,arm)
# tay áo rút lên giữa bắp tay như ảnh mẫu; da cánh tay kéo dài theo
from PIL import Image as _I
_mk=np.array(_I.open(CSW+'tx2/shirt_mask.png').convert('RGB'))[...,0]; uvS=shirt.data.uv_layers.active.data; wh={}
for p in shirt.data.polygons:
    us=[uvS[l].uv for l in p.loop_indices]; cu=sum((u.x for u in us))/len(us); cv=1-sum((u.y for u in us))/len(us); w=_mk[min(1023,max(0,int(cv*1024))),min(1023,max(0,int(cu*1024)))]
    for i in p.vertices: wh.setdefault(i,[]).append(w>90)
zone={'skin':set(),'sleeve':set()}
for sd in('L','R'):
    A=B(sd+' UpperArm'); E_=B(sd+' Forearm'); ax=(E_-A); Ln=ax.length; ax=ax/Ln
    for v in shirt.data.vertices:
        t=(v.co-A).dot(ax)/Ln; r=(v.co-A-ax*(t*Ln)).length
        if v.co.x*A.x>0 and .05<t<1.35 and r<.10: zone['sleeve' if sum(wh.get(v.index,[0]))*2>=len(wh.get(v.index,[0])) else 'skin'].add(v.index)
gi={g.name:g for g in shirt.vertex_groups}
for sd in('L','R'):
    A=B(sd+' UpperArm'); E_=B(sd+' Forearm'); ax=E_-A; Ln=ax.length; ax=ax/Ln; T_=lambda i:(shirt.data.vertices[i].co-A).dot(ax)/Ln
    for k in('sleeve','skin'):
        ids=[i for i in zone[k] if shirt.data.vertices[i].co.x*A.x>0]; ts=[T_(i) for i in ids]; print(sd,k,len(ids),round(min(ts),2),round(max(ts),2)); tm=max(ts); t0=min(ts)
        for i,t in zip(ids,ts):
            v=shirt.data.vertices[i]
            if k=='sleeve':
                if t<.25: continue
                u=(t-.25)/(tm-.25); n=.25+u*.43; rs=1+.16*u
            else:
                if t>1.02: continue
                u=(t-t0)/(1.02-t0); n=.40+u*.62; rs=1+.13*(1-u)
            c=A+ax*(t*Ln); r=v.co-c; v.co=A+ax*(n*Ln)+r*rs
            fw=max(0,min(1,(n-.84)/.32)); 
            for g in list(v.groups):
                nm=shirt.vertex_groups[g.group].name
                if n>.45 or 'orearm' in nm: shirt.vertex_groups[g.group].remove([i])
            if n>.45: gi[f'Bip01 {sd} UpperArm'].add([i],1-fw,'REPLACE'); fw>0 and gi[f'Bip01 {sd} Forearm'].add([i],fw,'REPLACE')
for o in (PA['head'],PA['opacity'],P2['head'],P2['opacity'],arm1,arm2): bpy.data.objects.remove(o,do_unlink=True)
head,lash=PS['head'],PS['opacity']; arm.name='Rig'
for o,n in((shirt,'Shirt'),(legs,'Legs'),(shoes,'Shoes'),(head,'Head'),(lash,'Lash')): o.name=n
KN=B('L Calf').z; WZ=B('Spine').z; HP=B('L Thigh').z; AN=B('L Foot').z; print('knee',KN,'waist',WZ,'hip',HP,'ankle',AN,'neck',B('Neck'),'head',B('Head'))
WAIST=WZ+.035; HEM=KN+.02
from mathutils.bvhtree import BVHTree
def soup(objs):
    V=[];F=[]
    for o in objs:
        n=len(V); V+=[v.co.copy() for v in o.data.vertices]; F+=[tuple(n+i for i in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(V,F)
hipS=soup([shirt])          # thân + quần của mẫu, dùng làm khuôn đo cho váy
pants=shirt.copy(); pants.data=shirt.data.copy(); bpy.context.collection.objects.link(pants)      # quần dài của lưới gốc, dùng cho tủ đồ
cutf(shirt,lambda c,u: c.z<WAIST-.05 and abs(c.x)<.3)
cutf(legs,lambda c,u: not(c.z<KN+.12 and c.z>AN-.02 and min(v for _,v in u)>.768 and not .30<sum(x for x,_ in u)/len(u)<.70))
cutf(shoes,lambda c,u: c.z>AN+.06 or not(min(v for _,v in u)<.34 and .1<min(x for x,_ in u) and max(x for x,_ in u)<.9))
neck=B('Neck')
def kh(c,u):
    mv=max(v for _,v in u); mu=min(x for x,_ in u)
    if mv>.66 and mu>.37 and c.y>.085: return True                       # đuôi tóc cũ
    return (c.z<neck.z-(.085 if abs(c.x)>.055 or c.y>.02 else .16)) or (c.z<neck.z+.025 and abs(c.x)>.068)
cutf(head,kh)
cutf(lash,lambda c,u: not(max(x for x,_ in u)<.24 and min(v for _,v in u)>.84))
KEEP='BrowDownLeft BrowDownRight BrowInnerUp BrowOuterUpLeft BrowOuterUpRight CheekSquintLeft CheekSquintRight EyeBlinkLeft EyeBlinkRight EyeSquintLeft EyeSquintRight EyeWideLeft EyeWideRight JawOpen MouthSmileLeft MouthSmileRight MouthPucker MouthFunnel MouthPressLeft MouthPressRight MouthUpperUpLeft MouthUpperUpRight MouthDimpleLeft MouthDimpleRight'.split()
for o in (head,lash):
    for k in list(o.data.shape_keys.key_blocks)[1:]:
        n=k.name.split('_',2)[-1]
        if k.name.startswith('AK_') and n in KEEP: k.name=n[0].lower()+n[1:]; k.value=0
        else: o.shape_key_remove(k)
# ---------- nặn khuôn mặt
LE,RE=B('LEye'),B('REye'); MC=(B('LMouthCorner')+B('RMouthCorner'))/2; NT=B('MNose'); print('eyes',LE,'mouth',MC,'nose',NT)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
# ---------- KHÓA KHUÔN MẶT: kéo lưới theo 468 điểm mốc đo từ ảnh mẫu
from scipy.interpolate import RBFInterpolator
ML=np.load(CSW+'model_lm.npy'); MS=np.load(CSW+'model_shape.npy'); RS=np.load(CSW+'ref_shape.npy'); import glob
bmT=BVHTree.FromPolygons([v.co.copy() for v in head.data.vertices],[tuple(p.vertices) for p in head.data.polygons])
IOD=abs(ML[263,0]-ML[33,0])*1.03; EZ=(ML[33,1]+ML[263,1])/2; src=[];dst=[]
Dz=(RS[:,2]-RS[[33,263],2].mean())-(MS[:,2]-MS[[33,263],2].mean())
for i in range(468):
    x,z=ML[i]; h=bmT.ray_cast(Vector((x,-.5,z)),Vector((0,1,0)),.6)
    if h[0] is None or h[0].y>.06: continue
    src.append((x,h[0].y,z)); dst.append((RS[i,0]*IOD-x,-max(-.06,min(.06,Dz[i]))*IOD*.6,EZ+RS[i,1]*IOD-z))
nl=len(src)
for v in head.data.vertices:
    c=v.co
    if (c.y>.055 or c.z>LE.z+.105 or c.z<MC.z-.085) and random.random()<.5: src.append(tuple(c)); dst.append((0,0,0))
src=np.array(src); dst=np.array(dst); print('điểm mốc dùng',nl,'neo',len(src)-nl,'dịch tb mm',np.abs(dst[:nl]).mean(0)*1000)
rb0=RBFInterpolator(src,dst,kernel='thin_plate_spline',smoothing=8e-6,neighbors=140); STG=[rb0]
hb_=[np.array(v.co) for v in head.data.vertices]
for fn in sorted(glob.glob(CSW+'fit_*.npy')):                              # sai số đo lại trên ảnh render của chính mô hình
    M2=np.load(fn); cur=np.array(hb_)
    for r in STG: cur=cur+r(cur)
    tb=BVHTree.FromPolygons([Vector(c) for c in cur],[tuple(p.vertices) for p in head.data.polygons]); s2=[];d2=[]
    for i in range(468):
        h=tb.ray_cast(Vector((M2[i,0],-.5,M2[i,1])),Vector((0,1,0)),.6)
        if h[0] is None or h[0].y>.06: continue
        s2.append((M2[i,0],h[0].y,M2[i,1])); nk=.25 if (abs(M2[i,0])<.024 and MC.z+.012<M2[i,1]<LE.z-.012) else .8; d2.append(((RS[i,0]*IOD-M2[i,0])*nk,0,(EZ+RS[i,1]*IOD-M2[i,1])*nk))
    print('mắt/miệng sai số mm',fn,np.abs(np.array(d2)).mean(0)*1000); an=[(tuple(p),(0,0,0)) for p in src[nl:]]
    STG.append(RBFInterpolator(np.array(s2+[a[0] for a in an]),np.array(d2+[a[1] for a in an]),kernel='thin_plate_spline',smoothing=2e-5,neighbors=140))
EYC=[]
def rbf(p):
    q=np.array(p,float); p0=q.copy()
    for r in STG: q=q+r(q)
    for c in EYC:                                                             # mở mi mắt đúng độ mở trong ảnh mẫu
        k=np.exp(-(((q[:,0]-c[0])/.021)**2+((q[:,2]-c[2])/.0125)**2)**1.7)*(q[:,1]<0); q[:,0]+=(q[:,0]-c[0])*.05*k; q[:,2]+=(q[:,2]-c[2])*np.where(q[:,2]>c[2],.22,.02)*k
    if PROF is not None:                                                      # góc nghiêng: chỉ chỉnh chiều sâu theo viền ảnh mẫu
        zz,dy,wx=PROF; d=np.interp(q[:,2],zz,dy,left=0,right=0); s_=np.interp(q[:,2],zz,wx); f=np.interp(q[:,2],zz,PY); k=np.exp(-(np.abs(q[:,0])/s_)**2.2)*np.clip(1-(q[:,1]-f-.012)/.03,0,1); q[:,1]+=d*k
    return q-p0
PROF=None
if os.path.exists(CSW+'prof_fit.npz') and not os.environ.get('NOPROF'): _p=np.load(CSW+'prof_fit.npz'); PROF=(_p['z'],_p['dy'],_p['w']); PY=_p['y']
uvl=head.data.uv_layers.active.data; eyeV=set()
for p in head.data.polygons:
    us=[uvl[l].uv for l in p.loop_indices]
    if all(.18<q.x<.36 and q.y<.165 for q in us): eyeV|=set(p.vertices)
EC={}
for E,ids in((LE,(362,385,387,263,373,380)),(RE,(33,160,158,133,153,144))):
    pts=np.array([(ML[i,0],E.y-.012,ML[i,1]) for i in ids]); EC[E.x>0]=Vector(rbf(pts).mean(0))
EYC+=[np.array(LE+EC[True]),np.array(RE+EC[False])]; print('mắt dịch mm',[tuple(round(c*1000,2) for c in v) for v in EC.values()],'đỉnh nhãn cầu',len(eyeV))
for o in (head,lash):
    base=np.array([v.co for v in o.data.vertices]); dl=rbf(base)
    if o is head:
        for i in eyeV: dl[i]=EC[base[i,0]>0]
    for kb in o.data.shape_keys.key_blocks:
        for i,d in enumerate(dl): kb.data[i].co+=Vector(d)
    for i,d in enumerate(dl): o.data.vertices[i].co+=Vector(d)
bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=arm; arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for n,k in(('Bip01 LEye',True),('Bip01 REye',False)): e=arm.data.edit_bones[n]; e.head+=EC[k]; e.tail+=EC[k]
bpy.ops.object.mode_set(mode='OBJECT'); LE,RE=B('LEye'),B('REye')
head.data.calc_loop_triangles(); tr=head.data.loop_triangles; vn=[v.normal for v in head.data.vertices]
np.savez(CSW+'head_uv.npz',uv=np.array([[(uvl[l].uv.x,1-uvl[l].uv.y) for l in t.loops] for t in tr]),pos=np.array([[tuple(head.data.vertices[i].co) for i in t.vertices] for t in tr]),ny=np.array([[vn[i].y for i in t.vertices] for t in tr]),meta=np.array([EZ,IOD]))
import subprocess; print(subprocess.run(['python3',CST+'face_tex.py'],capture_output=True,text=True))
# ---------- tỷ lệ đầu/vai theo ảnh mẫu: đầu lớn hơn 10%
J=Vector((0,.045,neck.z+.01)); HS=.10
def hsc(p): return J+(p-J)*(1+HS*ss(neck.z+.005,neck.z+.085,p.z))
for o in (head,lash):
    base=[v.co.copy() for v in o.data.vertices]; kb_=[[ (kb.data[i].co-base[i])*(1+HS) for i in range(len(base))] for kb in o.data.shape_keys.key_blocks]
    nb=[hsc(p) for p in base]
    for kb,dd in zip(o.data.shape_keys.key_blocks,kb_):
        for i in range(len(base)): kb.data[i].co=nb[i]+dd[i]
    for i in range(len(base)): o.data.vertices[i].co=nb[i]
bpy.ops.object.mode_set(mode='EDIT')
for n in('Bip01 LEye','Bip01 REye'): e=arm.data.edit_bones[n]; t_=e.tail-e.head; e.head=hsc(e.head); e.tail=e.head+t_
bpy.ops.object.mode_set(mode='OBJECT'); LE,RE=B('LEye'),B('REye'); MC=hsc(MC)
# ---------- công cụ dựng lưới + gán xương
from mathutils.kdtree import KDTree
class NN:
    def __init__(s,o,flt=lambda v:True): s.v=[v for v in o.data.vertices if flt(v)]; s.k=KDTree(len(s.v)); [s.k.insert(v.co,i) for i,v in enumerate(s.v)]; s.k.balance(); s.n={g.index:g.name for g in o.vertex_groups}
    def w(s,p,k=6,noarm=False):
        acc={}
        for co,j,d in s.k.find_n(p,k):
            for g in s.v[j].groups:
                n=s.n[g.group]
                if noarm and ('Arm' in n or 'Clav' in n or 'arm' in n): n='Bip01 Spine2'
                acc[n]=acc.get(n,0)+g.weight/(d+.004)
        t=sum(acc.values()) or 1; return {a:b/t for a,b in acc.items()}
def mkmesh(name,V,F,UV,W):
    m=bpy.data.meshes.new(name); m.from_pydata(V,[],F); ul=m.uv_layers.new(name='UVMap')
    for l in m.loops: ul.data[l.index].uv=UV[l.vertex_index]
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); o.parent=arm; md=o.modifiers.new('Armature','ARMATURE'); md.object=arm
    for i,ws in enumerate(W):
        for n,v in ws.items():
            if v>.004: (o.vertex_groups.get(n) or o.vertex_groups.new(name=n)).add([i],v,'REPLACE')
    print(name,len(F)); return o
shW=NN(shirt)
shirt.data.update(); shirt.data.calc_loop_triangles(); ul_=shirt.data.uv_layers.active.data; vnS=[v.normal.copy() for v in shirt.data.vertices]
np.savez(CSW+'shirt_uv.npz',uv=np.array([[(ul_[l].uv.x,1-ul_[l].uv.y) for l in t.loops] for t in shirt.data.loop_triangles]),pos=np.array([[tuple(shirt.data.vertices[i].co) for i in t.vertices] for t in shirt.data.loop_triangles]),ny=np.array([[vnS[i].y for i in t.vertices] for t in shirt.data.loop_triangles]),meta=np.array([WAIST,neck.z-.070]))
print(subprocess.run(['python3',CST+'shirt_tex.py'],capture_output=True,text=True).stderr[-400:])
# ---------- VÁY xếp ly ca-rô, dài ngang gối
CY=(B('L Thigh').y+B('Pelvis').y)/2; NP=15; NR=20; V=[];F=[];UV=[];W=[]
def rad(th,z):
    d=Vector((math.sin(th),-math.cos(th),0)); h=hipS.ray_cast(Vector((0,CY,z))+d*.225,-d,.225)
    return (Vector((h[0].x,h[0].y-CY,0)).length if h[0] else .12)
prof=[]
for r in range(NR+1):
    t=r/NR; z=WAIST+(HEM-WAIST)*t; row=[rad(2*math.pi*i/72,max(z,HP-.13)) for i in range(72)]
    row=[max(row[(i+k)%72]*(1-.0*abs(k)) for k in range(-3,4)) for i in range(72)]; row=[sum(row[(i+k)%72] for k in range(-4,5))/9 for i in range(72)]; prof.append(row)
for r in range(1,NR+1):
    for i in range(72): prof[r][i]=max(prof[r][i],prof[r-1][i]+(.0045 if r/NR>.35 else .001))
# nếp gấp một chiều: mặt ngoài bản to, mép gấp chồng lên chân nếp kế bên
_rs=random.Random(11); _wd=[1+_rs.uniform(-.09,.09) for _ in range(NP)]; _cum=[0]
for w_ in _wd: _cum.append(_cum[-1]+w_/sum(_wd))
_op=[1+_rs.uniform(-.22,.22) for _ in range(NP)]; _op.append(_op[0])
PR=[(0,.10,0),(.25,.42,.21),(.55,.72,.45),(.86,.97,.72),(.97,1.0,.80),(.985,.80,.83),(.90,.02,.93)]   # (góc, độ nhô, vị trí trên vải)
NA=NP*len(PR); cols=[]
for p_ in range(NP):
    for a_,h_,u_ in PR: cols.append((_cum[p_]+a_*(_cum[p_+1]-_cum[p_]),h_,(p_+u_)*.5,_op[p_]))
cols.append((1.0,PR[0][1],NP*.5,_op[0]))
for r in range(NR+1):
    t=r/NR; z=WAIST+(HEM-WAIST)*t
    for a_,h_,u_,o_ in cols:
        th=2*math.pi*a_; x=a_*72; i=int(x)%72; f=x-int(x); R0=prof[r][i]*(1-f)+prof[r][(i+1)%72]*f-.0005+.0035*min(1,t*7)
        R0+=(.018-.013*abs(math.sin(th))**3)*t**1.15+.007*t*t*math.sin(3*th+.8)+.004*t*t*math.sin(5*th+2.1)      # xoè chữ A, gấu lượn nhẹ
        R1=R0+(.0012+.0155*t**.8)*o_*h_; V.append(Vector((math.sin(th)*R1,CY-math.cos(th)*R1,z+.003*t*math.sin(3*th+.8)))); UV.append((u_,(WAIST-z)/.125))
        s=max(0,min(1,.5+math.sin(th)*R1/.17)); s=s*s*(3-2*s); k=.88*ss(.10,.62,t); W.append({'Bip01 Pelvis':(1-k)*(1-.5*max(0,1-t*6)),'Bip01 Spine':(1-k)*.5*max(0,1-t*6),'Bip01 L Thigh':k*s,'Bip01 R Thigh':k*(1-s)})
for r in range(NR):
    for j in range(NA): a=r*(NA+1)+j; F.append((a,a+1,a+NA+2,a+NA+1))
b0=len(V)                                                                    # cạp váy rời, có bề dày
for r,(dz,dr) in enumerate([(.041,-.001),(.0420,.0010),(.040,.0024),(.018,.0032),(.000,.0036),(-.003,.0030),(-.0035,-.001)]):
    for j in range(73):
        th=2*math.pi*j/72; R1=prof[0][j%72]+dr; V.append(Vector((math.sin(th)*R1,CY-math.cos(th)*R1,WAIST+dz))); UV.append((j/72*6,10.56+(.041-dz)/.125)); W.append({'Bip01 Pelvis':.45,'Bip01 Spine':.55})
for r in range(6):
    for j in range(72): a=b0+r*73+j; F.append((a+73,a+74,a+1,a))
skirt=mkmesh('Skirt',V,F,UV,W)
for v in shirt.data.vertices:                                                 # sơ mi bỏ trong váy, hơi phồng trên cạp
    if v.co.z<WAIST+.03 and abs(v.co.x)<.3:
        d=Vector((v.co.x,v.co.y-CY,0)); th=math.atan2(d.x,-d.y)%(2*math.pi); R1=prof[0][int(th/(2*math.pi)*72)%72]-.006; 
        if d.length>R1: d=d.normalized()*R1; v.co.x=d.x; v.co.y=CY+d.y
    elif v.co.z<WAIST+.11 and abs(v.co.x)<.22: k=math.sin((v.co.z-WAIST-.03)/.08*math.pi)*.004; d=Vector((v.co.x,v.co.y-CY,0)).normalized(); v.co+=d*k
# ---------- TẤT cổ thấp
V=[];F=[];UV=[];W=[]; lw=NN(legs)
for sd in('L','R'):
    cx=B(sd+' Foot'); vs=[v.co for v in legs.data.vertices if v.co.x*cx.x>0 and AN-.02<v.co.z<AN+.16]
    b0=len(V)
    for r in range(7):
        z=AN-.035+r*.0165; near=sorted(vs,key=lambda c:abs(c.z-max(z,AN+.012)))[:14]; ccx=sum(c.x for c in near)/len(near); ccy=sum(c.y for c in near)/len(near)
        for j in range(21):
            th=2*math.pi*j/20; d=Vector((math.sin(th),-math.cos(th),0)); ext=max(((c.x-ccx)*d.x+(c.y-ccy)*d.y) for c in near); p=Vector((ccx,ccy,z))+d*(ext+.0035+(.0015 if r==6 else 0)); V.append(p); UV.append((j/20,r/6)); k=ss(AN-.02,AN+.05,z); W.append({f'Bip01 {sd} Calf':k,f'Bip01 {sd} Foot':1-k})
    for r in range(6):
        for j in range(20): a=b0+r*21+j; F.append((a,a+1,a+22,a+21))
sock=mkmesh('Sock',V,F,UV,W)
# ---------- VẠT che cổ áo + phù hiệu
allS=soup([shirt,head])
def patch(name,x0,x1,z0,z1,nx,nz,off,fx=lambda x,z:x,src=allS):
    V=[];F=[];UV=[];W=[]
    for r in range(nz+1):
        for c in range(nx+1):
            u=c/nx; v=r/nz; zt=z1 if name!='v' else z1-.040*(1-min(1,abs(u*2-1))**.8); z=z0+(zt-z0)*v; x=fx(x0+(x1-x0)*u,v); h=src.ray_cast(Vector((x,-.6,z)),Vector((0,1,0)),.9); y=h[0].y if h[0] else 0; V.append(Vector((x,y-off,z))); UV.append((u,v)); W.append(shW.w(V[-1],5,True))
    for r in range(nz):
        for c in range(nx): a=r*(nx+1)+c; F.append((a,a+1,a+nx+2,a+nx+1))
    return V,F,UV,W

sz=[v.co for v in shirt.data.vertices if abs(v.co.x)<.012 and v.co.y<0]; vb=max(c.z for c in sz if c.y<-.02); print('V-bottom',vb,'shirt top',max(v.co.z for v in shirt.data.vertices))
BZ=neck.z-.070; print('bow z',BZ)
ry=lambda x,z:(lambda h:h[0].y if h[0] else 0)(allS.ray_cast(Vector((x,-.6,z)),Vector((0,1,0)),.9))
yf=lambda z:min(ry(x*.008,z) for x in range(-6,7))
vV,vF,vU,vW=patch('v',-.052,.052,vb-.03,BZ+.046,8,9,.0035,lambda x,v:x*(.35+.75*v)); 
for i,p in enumerate(vV): f=yf(p.z); p.y=f*.75+(p.y+.0035)*.25-.0015+ (p.x/.05)**2*.004
vest=mkmesh('Vest',vV,vF,vU,vW)
bV,bF,bU,bW=patch('b',.066,.108,WAIST+.232,WAIST+.282,4,4,.004,src=soup([shirt])); badge=mkmesh('Badge',[p+Vector((0,.05,0)) for p in bV],bF,bU,bW)
# ---------- NƠ
O=Vector((0,min(yf(BZ),yf(BZ-.02))-.012,BZ)); V=[];F=[];UV=[]
def grid(fn,nu,nv,uvs,flip=False):
    b=len(V)
    for i in range(nu+1):
        for j in range(nv+1): V.append(O+fn(i/nu,j/nv)); UV.append((uvs[0]+uvs[2]*i/nu,uvs[1]+uvs[3]*j/nv))
    for i in range(nu):
        for j in range(nv): a=b+i*(nv+1)+j; q=(a,a+1,a+nv+2,a+nv+1); F.append(q[::-1] if flip else q)
for sg in(-1,1):
    def loop(u,v,sg=sg,side=1):
        hw=.010+.024*min(1,u*1.05)**.9; zz=(v*2-1)*hw; th=.0135*math.sin(math.pi*min(1,u*1.02))**.7*(1-(v*2-1)**4*.75); fold=.0022*math.sin(v*9+1)*(1-u)
        return Vector((sg*(.004+.062*u),-side*th-.002+.010*u*u+fold,zz-.006*u*u))
    grid(lambda u,v:loop(u,v,side=1),12,10,(.1,.1,.62*sg,.55),sg<0); grid(lambda u,v:loop(u,v,side=-.35),12,10,(.1,.1,.62*sg,.55),sg>0)
    def tail(u,v,sg=sg):
        w=.009+.017*u; ln=.058+.020*(v if sg<0 else 1-v); x=sg*(.004+.026*u)+(v-.5)*2*w*.85; z=-.004-ln*u; return Vector((x,.004-.004*math.sin(u*3)-.0025*math.sin(v*6+u*2),z))
    grid(tail,10,8,(.2,.3,.8,.45*sg),sg<0); grid(lambda u,v:tail(u,v)+Vector((0,.0015,0)),10,8,(.2,.3,.8,.45*sg),sg>0)
grid(lambda u,v:Vector((math.cos(u*2*math.pi)*.011*(1-.12*math.cos(v*6.28)),-.007+math.sin(u*2*math.pi)*.0115,(v-.5)*.027)),14,6,(.4,.62,.25,.2))
for i,p in enumerate(V):                                                     # đuôi nơ áp theo ngực
    if p.z<O.z-.02:
        hh=allS.ray_cast(Vector((p.x,-.6,p.z)),Vector((0,1,0)),.9)
        y0=min(hh[0].y if hh[0] else 9,yf(p.z)+.004); p.y=min(p.y,y0-.007)

# vòng tay bạc
WR=B('L Hand'); ax=(WR-B('L Forearm')).normalized(); sn=[v.co for v in shirt.data.vertices if (v.co-WR).length<.05 and abs((v.co-WR).dot(ax)+.012)<.02]; ctr=sum((c for c in sn),Vector())/len(sn) if sn else WR
e1=ax.cross(Vector((0,1,0))).normalized(); e2=ax.cross(e1); bv=[];bf=[];bu=[]
for i in range(29):
    a_=2*math.pi*i/28; d=e1*math.cos(a_)+e2*math.sin(a_); r=max([(c-ctr).dot(d) for c in sn] or [.026])+.003
    for j in range(7): b_=2*math.pi*j/6; bv.append(ctr-ax*.012+d*(r+.0011*math.cos(b_))+ax*(.0011*math.sin(b_)+.004*math.cos(a_))); bu.append((i/28,j/6))
for i in range(28):
    for j in range(6): q=i*7+j; bf.append((q,q+1,q+8,q+7))
brace=mkmesh('Bracelet',bv,bf,bu,[{'Bip01 L Forearm':.7,'Bip01 L Hand':.3}]*len(bv))
w0=shW.w(Vector((0,O.y+.02,O.z-.03)),8,True); bow=mkmesh('Bow',V,F,UV,[w0 for _ in V])
# ---------- TÓC DÀI gợn sóng
random.seed(4); full=soup([head,shirt]); hb=soup([head]); C=Vector((0,.012,LE.z+.035)); CO=6; V=[];F=[];UV=[];HZ=[]
def surf(x,z,sg):
    h=full.ray_cast(Vector((x,sg*.6,z)),Vector((0,-sg,0)),.75); return h[0].y if h[0] else None
def hsurf(c,d,off):
    h=hb.ray_cast(c+d*.32,-d,.4); return h[0]+d*off if h[0] else c+d*.1
def emit(pts,width,colm,wave,ph,out_fn,taper=.55,v0=0.):
    b=len(V); N=len(pts)-1; Ls=[0]
    for i in range(N): Ls.append(Ls[-1]+(pts[i+1]-pts[i]).length)
    for i,q in enumerate(pts):
        t=Ls[i]/Ls[-1]; T=(pts[min(N,i+1)]-pts[max(0,i-1)]).normalized(); out=out_fn(q,T); sd=T.cross(out).normalized(); am=wave*1.75*ss(.28,.85,t)
        q=q+sd*math.sin(Ls[i]*(30+4*math.sin(ph*3.1))+ph)*am+out*(math.cos(Ls[i]*30+ph)*am*.55+am*.7); w=width*(.55+.45*min(1,t*5))*(1-taper*t**2.2)
        roll=.35*math.sin(Ls[i]*30+ph+1)*ss(.4,.9,t); s2=(sd*math.cos(roll)+out*math.sin(roll))
        for k in(-1,0,1): V.append(q+s2*k*w/2-out*(.12*w if k else 0)); UV.append(((colm+.5+k*.47)/CO,1-(v0+t*(.985-v0)))); HZ.append(q.z)
    for i in range(N):
        for k in(0,1): F.append((b+i*3+k,b+i*3+k+1,b+i*3+4+k,b+i*3+3+k))
def radial(q,T):
    o=Vector((q.x,q.y-C.y,q.z-C.z if q.z>C.z else 0)); return (o-T*o.dot(T)).normalized()
PX=.006                                                                       # đường ngôi hơi lệch
def long(y0,az,tip,width,off,colm,wave,jit=0):
    a=math.radians(az); sx=1 if math.sin(a)>0 else -1; H=Vector((math.sin(a),math.cos(a),0)); c=Vector((0,C.y+y0*.55,C.z)); up=Vector((PX*3,y0*4.2,1)).normalized(); pts=[]
    for i in range(8):
        f=i/7*math.pi/2; d=(up*math.cos(f)+H*math.sin(f)); d=(d+Vector((sx*.05*min(1,abs(az)/50),0,0))).normalized(); lift=off*(.25+.75*min(1,i/3))+.0025*math.sin(f*2); pts.append(hsurf(c,d,lift))
    front=(az<-62); p=pts[-1].copy(); lim=random.uniform(.066,.100) if front else random.uniform(.0,.105); n=23; st=(p.z-tip)/n; zj=MC.z-(.02 if front else -.015)
    for i in range(n):
        q=p+Vector((0,0,-st))
        if q.z>zj+.01:
            r=Vector((q.x,q.y-C.y,0)).normalized(); hh=hb.ray_cast(Vector((0,C.y,q.z))+r*.3,-r); cur=Vector((q.x,q.y-C.y,0)).length; Rr=(Vector((hh[0].x,hh[0].y-C.y,0)).length+off) if hh[0] else cur
            Rr=max(Rr,cur-.0035); q=Vector((r.x*Rr,C.y+r.y*Rr,q.z))
            if front: q.x=sx*max(abs(q.x),.087)                              # không che mắt
        else:
            if abs(q.x)>max(lim,.03): q.x+=(sx*max(lim,.03)-q.x)*.22
            sg=-1 if front else 1; y=surf(q.x,q.z,sg)
            if y is not None:
                tg=y+sg*(off+(.007 if front else .002)); q.y=p.y+(max(-.034,min(.012,min(q.y+.006,tg)-p.y)) if front else max(-.012,min(.05,max(q.y-.007,tg)-p.y)))
        p=q; pts.append(p.copy())
    if sx>0:                                                                 # bên trái vén sau tai, lộ tai
        for q in pts:
            q.y=max(q.y,-1+1.064*1 if q.z<LE.z+.012 else q.y)
    if abs(az)>60:                                                           # chừa khoảng trống cho mắt và má
        for q in pts:
            if q.y<.045 and q.z<LE.z+.062: q.y=max(q.y,.034*ss(LE.z+.05,LE.z+.01,q.z)*ss(MC.z-.07,MC.z-.03,q.z)-.05*(1-ss(LE.z+.05,LE.z+.01,q.z)*ss(MC.z-.07,MC.z-.03,q.z))); q.x=sx*max(abs(q.x),.066+.022*ss(LE.z+.062,LE.z+.02,q.z))
    for _ in range(2): pts=[pts[0]]+[(pts[i-1]+pts[i]*2+pts[i+1])/4 for i in range(1,len(pts)-1)]+[pts[-1]]
    def out(q,T):
        k=max(0,min(1,(MC.z+.03-q.z)/.1)); r=radial(q,T); fl=Vector((q.x*.6,-.1 if front else .1,0)).normalized(); o=r*(1-k)+fl*k; return (o-T*o.dot(T)).normalized()
    emit(pts,width,colm,wave,sx*1.2+az*.045+y0*9+random.gauss(0,.45),out)
BT=WZ+.085; FT=WZ+.125
for layer,(n,off,cm,wd,wv) in enumerate([(30,.003,0,.044,.007),(28,.0052,1,.038,.009),(22,.0075,2,.032,.011),(14,.010,3,.026,.012),(10,.009,4,.028,.014)]):
    for sx in(-1,1):
        for j in range(n//2):
            u=(j+.5)/(n//2); az=sx*(6+u*(110 if sx<0 else 74)+random.uniform(-4,4)); y0=.055-u*(.125 if sx<0 else .12)+random.uniform(-.008,.008); fr=az<-62; long(y0,az,(FT if fr else BT)+random.uniform(-.04,.05)+layer*.012,wd*random.uniform(.85,1.15),off+random.uniform(0,.003),cm,wv,1)
for k in range(9):
    a_=-random.uniform(72,117); long(.055-abs(a_)/122*.125,a_,FT+random.uniform(-.05,.04),random.uniform(.030,.046),random.uniform(.005,.012),random.choice([1,2,3]),.012,1)
for off,cm in((.0035,0),(.0055,1),(.0075,2)):
    for az in(-16,-5,5,16): long(.05,az+random.uniform(-3,3),BT+random.uniform(-.04,.04),.05,off,cm,.011,1)
# lọn ôm mặt: ngắn hơn, cong nhẹ vào má
for k in range(5): long(-.072+.006*k,-random.uniform(108,120),MC.z-random.uniform(.08,.22),random.uniform(.016,.024),.012+.003*k,3 if k<3 else 4,.008,1)
# mái thưa
def bang(x0,sx,L,width,colm,sweep):
    pts=[]; z0=LE.z+.101; ly=None
    for i in range(9):
        t=i/8; x=x0+sx*sweep*t**1.5; x=sx*min(sx*x,.080); z=z0-L*t; d=Vector((x,-1*.09,0)).normalized(); h=hb.ray_cast(Vector((x,-.4,z)),Vector((0,1,0)),.6); y=h[0].y if h[0] else (ly+.012 if ly is not None else -.05); y=y if ly is None else min(y,ly+.016); ly=y; pts.append(Vector((x,y+(.004 if i==0 else -.003)-.010*math.sin(t*math.pi*.8),z)))
    emit(pts,width,colm,.0015,random.uniform(0,6),lambda q,T:(lambda o:(o-T*o.dot(T)).normalized())(Vector((q.x*1.2,-.08,.02))),.3)
for i in range(13):                                                           # mái thưa giữa trán: sợi mảnh
    x0=-.024+.004*i; sx=-1 if x0<PX else 1; bang(x0,sx,random.uniform(.060,.082),random.uniform(.008,.013),(4,5)[i%2],random.uniform(.004,.016))
for sx in(-1,1):                                                              # mái bay hai bên: dày ở chân, tơi ở ngọn, ôm xuống gò má
    for i in range(11): bang(PX+sx*(.008+.0044*i),sx,.080+.0050*i+random.uniform(-.008,.010),random.uniform(.010,.017),(4,3,4,4)[i%4],.056-.0016*i+random.uniform(-.005,.005))
for i in range(12): long(random.uniform(-.06,.05),random.choice([-1,1])*random.uniform(20,130),MC.z-random.uniform(-.02,.22),.034,random.uniform(.010,.019),5,.018,1)
npush=0
for i,p in enumerate(V):                                                      # không cho sợi tóc nào chui vào trong áo
    if p.z<neck.z+.045 and abs(p.x)<.17:
        yf_=surf(p.x,p.z,-1); yb_=surf(p.x,p.z,1)
        if yf_ is None or yb_ is None: continue
        if yf_-.005<p.y<yb_+.005:
            if p.x<.0 and (p.y<(yf_+yb_)/2 or (p.x<-.03 and p.y<yb_-.03)): p.y=yf_-.006-.004*random.random()
            else: p.y=yb_+.006+.004*random.random()
            npush+=1
print('đẩy tóc',npush)
bw=NN(shirt,lambda v:abs(v.co.x)<.17); W=[]
for i,z in enumerate(HZ):
    a=ss(neck.z-.055,neck.z+.075,z); d={k:v*(1-a) for k,v in bw.w(V[i],6,True).items()}; d['Bip01 Head']=d.get('Bip01 Head',0)+a; W.append(d)
bad=[i for i,p in enumerate(V) if abs(p.x)>.3 or abs(p.y)>.35 or not W[i] or sum(W[i].values())<.5]; print('đỉnh tóc lỗi',len(bad),[tuple(V[i]) for i in bad[:3]],[W[i] for i in bad[:3]])
lng=mkmesh('LongHair',V,F,UV,W)
# ---------- GIÀY: đế dày, viền cổ, dây buộc
V=[];F=[];UV=[];W=[]; shW2=NN(shoes); shT=soup([shoes])
def tube(P_,r_,wt,seg=6,closed=False,sq=1.0,up=Vector((0,0,1))):
    b=len(V); n=len(P_)
    for i,p in enumerate(P_):
        T=((P_[(i+1)%n] if closed or i<n-1 else p)-(P_[i-1] if closed or i>0 else p)).normalized(); sd=T.cross(up).normalized(); u2=sd.cross(T).normalized()
        for k in range(seg): a=2*math.pi*k/seg; V.append(p+sd*math.cos(a)*r_+u2*math.sin(a)*r_*sq); UV.append((0,0)); W.append(wt(p))
    for i in range(n if closed else n-1):
        for k in range(seg): a=b+i*seg+k; c=b+i*seg+(k+1)%seg; d=b+((i+1)%n)*seg+(k+1)%seg; e=b+((i+1)%n)*seg+k; F.append((a,c,d,e))
for sx in(-1,1):
    vs=[v.co for v in shoes.data.vertices if v.co.x*sx>0]; lo=[c for c in vs if c.z<.034]; cx=sum(c.x for c in lo)/len(lo); cy=sum(c.y for c in lo)/len(lo); M=40; wt=lambda p:shW2.w(p,4)
    # viền đế: đường bao hỗ trợ theo hướng, làm tròn
    ring=[]
    for i in range(M):
        a=2*math.pi*i/M; d=Vector((math.cos(a),math.sin(a),0)); h=max((Vector((c.x-cx,c.y-cy,0)).dot(d)) for c in lo); ring.append((d,h))
    out_=[]
    for i in range(M):                                                        # từ hàm tựa suy ra điểm biên lồi
        d,h=ring[i]; dh=(ring[(i+1)%M][1]-ring[i-1][1])/(4*math.pi/M); t_=Vector((-d.y,d.x,0)); out_.append(Vector((cx,cy,0))+d*h+t_*dh)
    for _ in range(2): out_=[(out_[i-1]+out_[i]*2+out_[(i+1)%M])/4 for i in range(M)]
    b=len(V); rows=[(-.0045,-.004),(-.0045,.0015),(.004,.0035),(.0085,.0035),(.0095,.0022),(.0105,.0035),(.021,.0030),(.0245,.0005),(.0245,-.006)]
    for z_,of in rows:
        for i in range(M): d=(out_[i]-Vector((cx,cy,0))).normalized(); lift=.006*max(0,min(1,(-out_[i].y+cy-.075)/.05))**2; q=out_[i]+d*of; q.z=z_+lift; V.append(q); UV.append((0,0)); W.append(wt(q))
    for r in range(len(rows)-1):
        for i in range(M): F.append((b+r*M+i,b+r*M+(i+1)%M,b+(r+1)*M+(i+1)%M,b+(r+1)*M+i))
    F.append(tuple(b+i for i in reversed(range(M))))
    def top(x,y):
        h=shT.ray_cast(Vector((x,y,.2)),Vector((0,0,-1)),.3); return h[0] if h[0] else None
    ys=[-.005-.0135*k for k in range(6)]; ax=[]
    for y in ys:                                                              # tâm mu giày: điểm cao nhất theo x
        c_=[top(cx+dx*.004,y) for dx in range(-9,10)]; c_=[c for c in c_ if c and c.z>.03]
        if c_: m_=max(c.z for c in c_); q=[c for c in c_ if c.z>m_-.004]; ax.append((sum(c.x for c in q)/len(q),y))
    for k,(x0,y) in enumerate(ax):
        P_=[]
        for i in range(9):
            u=i/8*2-1; c=top(x0+u*.017,y+(.004 if k%2 else -.004)*u); 
            if c: P_.append(c+Vector((0,0,.0022)))
        if len(P_)>5: tube(P_,.0024,wt,6,sq=.7)
    if ax:                                                                    # nơ dây nhỏ
        x0,y=ax[0]; c=top(x0,y+.002)
        if c:
            for s_ in(-1,1):
                L_=[c+Vector((s_*.022*math.sin(t*math.pi)*(.5+.5*t),-.012*math.sin(t*2*math.pi)-.004*t,.004+.004*math.sin(t*math.pi))) for t in[j/10 for j in range(11)]]; tube(L_,.0014,wt,5)
sole=mkmesh('Sole',V,F,UV,W)
LACE=[]                                                                       # đánh dấu mặt thuộc dây giày: ống 5 hoặc 6 cạnh, nằm cao hơn đế
for p in sole.data.polygons:
    if min(sole.data.vertices[i].co.z for i in p.vertices)>.034: LACE.append(p.index)
lace=sole.copy(); lace.data=sole.data.copy(); lace.name='Laces'; bpy.context.collection.objects.link(lace)
for o_,keep in((sole,False),(lace,True)):
    bm=bmesh.new(); bm.from_mesh(o_.data); bm.faces.ensure_lookup_table(); L_=set(LACE); bmesh.ops.delete(bm,geom=[f for f in bm.faces if (f.index in L_)!=keep],context='FACES'); bm.to_mesh(o_.data); bm.free()
# ---------- GẤU TAY áo may gọn, phủ gấu gập của lưới gốc
V=[];F=[];UV=[];W=[]; sT=soup([shirt]); M=36
for sd in('L','R'):
    A=B(sd+' UpperArm'); E_=B(sd+' Forearm'); ax=E_-A; Ln=ax.length; ax=ax/Ln; e1=ax.cross(Vector((0,1,0))).normalized(); e2=ax.cross(e1); cen=Vector(); rr=[]
    for i in range(M):                                                       # bán kính đo bằng tia từ ngoài vào lưới áo
        a=2*math.pi*i/M; d=e1*math.cos(a)+e2*math.sin(a); q=[]
        for n_ in(.54,.57,.60,.63,.655):
            c0=A+ax*(n_*Ln); h=sT.ray_cast(c0+d*.085,-d,.085); q.append((h[0]-c0).dot(d) if h[0] else 0)
        rr.append(sorted(q)[-2])
    md=sorted(rr)[M//2]; rr=[min(max(x,md*.75),md*1.35) for x in rr]
    for _ in range(3): rr=[(rr[i-1]+rr[i]*2+rr[(i+1)%M])/4 for i in range(M)]
    rr=[x+.0028 for x in rr]; tmax=.70; print('gấu tay',sd,round(min(rr),3),round(max(rr),3)); b=len(V)
    for n_,dr in((.545,-.006),(.555,-.0008),(.60,.0004),(tmax-.045,.0012),(tmax-.040,.0002),(tmax-.035,.0012),(tmax,.0018),(tmax+.004,.0008),(tmax-.01,-.004)):
        for i in range(M): a=2*math.pi*i/M; d=e1*math.cos(a)+e2*math.sin(a); p=A+cen+ax*(n_*Ln)+d*(rr[i]+dr); V.append(p); UV.append((0,0)); W.append({f'Bip01 {sd} UpperArm':1.0})
    for r in range(8):
        for i in range(M): F.append((b+r*M+i,b+r*M+(i+1)%M,b+(r+1)*M+(i+1)%M,b+(r+1)*M+i))
cuff=mkmesh('Cuff',V,F,UV,W)
for o_ in(sole,lace,cuff): bm=bmesh.new(); bm.from_mesh(o_.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o_.data); bm.free()
T2=CSW+'tx2/'
def img(p,cs): i=bpy.data.images.load(p,check_existing=True); i.colorspace_settings.name=cs; return i
def mat(o,n,alpha=False,orm=None,nrm=None,rough=.6,solid=None,name=None):
    m=bpy.data.materials.new(name or n); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); out=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0],out.inputs[0]); b.inputs['Roughness'].default_value=rough
    if solid: b.inputs['Base Color'].default_value=solid
    else:
        c=nt.nodes.new('ShaderNodeTexImage'); c.image=img(T2+n+'.png','sRGB'); nt.links.new(c.outputs[0],b.inputs['Base Color'])
        if alpha: nt.links.new(c.outputs[1],b.inputs['Alpha']); m.surface_render_method='DITHERED'
    if orm:
        r=nt.nodes.new('ShaderNodeTexImage'); r.image=img(T2+orm+'.png','Non-Color'); s=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(r.outputs[0],s.inputs[0]); nt.links.new(s.outputs[1],b.inputs['Roughness'])
    if nrm:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=img(T2+nrm+'.png','Non-Color'); q=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0],q.inputs['Color']); nt.links.new(q.outputs[0],b.inputs['Normal'])
    o.data.materials.clear(); o.data.materials.append(m)
mat(head,'head',orm='head_orm',nrm='head_n'); mat(shirt,'shirt_p',orm='shirt_orm',nrm='shirt_pn',name='shirt'); mat(legs,'legs',orm='legs_orm'); mat(shoes,'shoes',orm='shoes_orm',nrm='shoes_n'); mat(lash,'lash',True); mat(lng,'long',True)
mat(skirt,'plaid2',rough=.85,name='plaid'); mat(bow,'plaid',rough=.7,name='bow'); mat(brace,'',solid=(.8,.8,.82,1),rough=.25,name='metal'); mat(sock,'',solid=(.86,.86,.85,1),rough=.9,name='sock'); mat(vest,'',solid=(.8,.8,.8,1),rough=.8,name='vest'); mat(badge,'badge',True,rough=.6); mat(sole,'',solid=(.9,.9,.89,1),rough=.7,name='sole'); mat(lace,'',solid=(.9,.9,.89,1),rough=.8,name='lace'); mat(cuff,'',solid=(.8,.8,.8,1),rough=.8,name='cuff')
ALL=(brace,head,lash,shirt,legs,shoes,skirt,bow,sock,vest,badge,lng,sole,lace,cuff)
for o in ALL:
    for p in o.data.polygons: p.use_smooth=True
hair=body=None
if os.environ.get('WARD'):                                                       # chạy riêng: WARD=1 chỉ dựng tủ đồ rồi thoát
    # ================= TỦ ĐỒ: file riêng, chỉ tải khi cần =================
    for pb in arm.pose.bones: pb.rotation_quaternion=(1,0,0,0); pb.location=(0,0,0)
    bpy.context.view_layer.update(); random.seed(9); WR=[]
    def reset():
        global V,F,UV,W,HZ
        V=[];F=[];UV=[];W=[];HZ=[]
    def hairmesh(name,push=False):
        global W
        W=[]
        for i,p in enumerate(V):
            if push and p.z<neck.z+.045 and abs(p.x)<.17:
                yb_=surf(p.x,p.z,1)
                if yb_ is not None and p.y<yb_+.006: p.y=yb_+.008+.004*random.random()
            a=ss(neck.z-.055,neck.z+.075,HZ[i]); d={k:v*(1-a) for k,v in bw.w(p,6,True).items()}; d['Bip01 Head']=d.get('Bip01 Head',0)+a; W.append(d)
        o=mkmesh(name,V,F,UV,W); mat(o,'',solid=(.1,.08,.08,1),name='hairX'); WR.append(o); return o
    def bangs():
        for i in range(13): x0=-.024+.004*i; sx=-1 if x0<PX else 1; bang(x0,sx,random.uniform(.060,.082),random.uniform(.008,.013),(4,5)[i%2],random.uniform(.004,.016))
        for sx in(-1,1):
            for i in range(11): bang(PX+sx*(.008+.0044*i),sx,.080+.0050*i+random.uniform(-.008,.010),random.uniform(.010,.017),(4,3,4,4)[i%4],.056-.0016*i+random.uniform(-.005,.005))
    # --- tóc ngắn ngang cằm
    reset(); BB=MC.z-.050
    for layer,(n,off,cm,wd) in enumerate([(32,.003,0,.040),(30,.0055,1,.036),(26,.0085,2,.032),(18,.012,3,.028)]):
        for sx in(-1,1):
            for j in range(n//2):
                u=(j+.5)/(n//2); az=sx*(6+u*(104 if sx<0 else 76)+random.uniform(-3,3)); y0=.055-u*.12+random.uniform(-.006,.006); long(y0,az,BB+random.uniform(-.010,.012)+layer*.004,wd*random.uniform(.85,1.15),off+random.uniform(0,.002),cm,.003,1)
    for off,cm in((.004,0),(.007,1)):
        for az in(-16,-5,5,16): long(.05,az+random.uniform(-3,3),BB+random.uniform(-.01,.01),.05,off,cm,.003,1)
    for p in V:                                                                    # đuôi cụp nhẹ vào cổ
        k=ss(MC.z+.01,BB,p.z) if False else max(0,min(1,(MC.z+.015-p.z)/.065)); p.x*=1-.13*k; p.y=C.y+(p.y-C.y)*(1-.13*k)
    bangs(); hairmesh('HairBob')
    # --- tóc buộc đuôi ngựa
    reset(); GD=Vector((0,.93,.30)).normalized(); GP=hsurf(C,GD,.016)
    def slerp(a,b,t):
        w_=math.acos(max(-1,min(1,a.dot(b)))); return a if w_<1e-4 else (a*math.sin((1-t)*w_)+b*math.sin(t*w_))/math.sin(w_)
    for off,cm,wd,n in((.0025,0,.036,46),(.005,1,.030,40),(.0075,2,.022,30)):
        for i in range(n):
            a=360*(i+.5)/n+random.uniform(-3,3); a=(a+180)%360-180; el=np.interp(abs(a),[0,35,70,95,130,180],[37,34,19,3,-22,-34])+random.uniform(-2,2); d0=Vector((math.sin(math.radians(a))*math.cos(math.radians(el)),-math.cos(math.radians(a))*math.cos(math.radians(el)),math.sin(math.radians(el))))
            pts=[hsurf(C,slerp(d0,GD,t),off*(.2+.8*min(1,t*4))+.012*t**6) for t in[k/11 for k in range(12)]]; emit(pts,wd,cm,.0008,random.uniform(0,6),radial,.25)
    for i in range(44):                                                            # đuôi tóc
        a=2*math.pi*i/44+random.uniform(-.1,.1); r=random.uniform(.004,.034); L=random.uniform(.30,.40); pts=[]
        for k in range(17):
            t=k/16; sp=min(1,t*3.2); q=GP+Vector((math.cos(a)*r*sp,.012+.052*math.sin(min(1,t*2.2)*math.pi*.5)+math.sin(a)*r*.6*sp,.020*math.sin(min(1,t*4)*math.pi)-L*max(0,t-.10)**1.05)); pts.append(q)
        emit(pts,random.uniform(.016,.028),(0,1,2,3)[i%4],.010,a*.5+random.gauss(0,.3),lambda q,T:(lambda o:(o-T*o.dot(T)).normalized())(Vector((q.x-GP.x,q.y-GP.y+.02,0))),.5)
    bangs(); hairmesh('HairPony',True)
    reset(); ring_=[GP+Vector((math.cos(2*math.pi*k/20)*.019,.010,math.sin(2*math.pi*k/20)*.019)) for k in range(20)]; tube(ring_,.0055,lambda p:{'Bip01 Head':1},8,True,up=Vector((0,1,0))); o=mkmesh('HairTie',V,F,UV,W); mat(o,'',solid=(.1,.1,.2,1),name='tie'); WR.append(o)
    # --- áo: vỏ quanh thân sơ mi; UV = khoảng cách tới mép cổ và mép tay/gấu (m), shader cắt mép mượt
    def shell(name,offs,zv,slope,arm_t,hem,closed=True):
        o=shirt.copy(); o.data=shirt.data.copy(); o.name=name; bpy.context.collection.objects.link(o); me=o.data
        for sd in('L','R'):
            A=B(sd+' UpperArm'); ax=B(sd+' Forearm')-A; Ln=ax.length; cutf(o,lambda c,u,A=A,ax=ax,Ln=Ln:(c-A).dot(ax)/Ln**2>arm_t+.22 and c.x*A.x>0 and (c-A-ax*((c-A).dot(ax)/Ln**2)).length<.10)
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm,geom=[f for f in bm.faces if (abs(f.calc_center_median().x)<.05 and f.calc_center_median().z>neck.z+.02) or abs(f.calc_center_median().x)>.235],context='FACES'); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0025); [setattr(v.co,'z',WAIST-.085) for v in bm.verts if v.is_boundary and v.co.z<WAIST+.005]; bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=1,use_grid_fill=True); bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        for _ in range(3): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bm.normal_update(); bm.to_mesh(me); bm.free(); me.update(); nn=[v.normal.copy() for v in me.vertices]
        for v,n in zip(me.vertices,nn):
            v.co+=n*offs; d=Vector((v.co.x,v.co.y-CY,0))
            if v.co.z<WAIST+.075 and abs(v.co.x)<.2:
                th=math.atan2(d.x,-d.y)%(2*math.pi); t_=max(0,(WAIST-v.co.z)/(WAIST-HEM)); R1=prof[min(NR,int(t_*NR)+1)][int(th/(2*math.pi)*72)%72]+.016+.012*t_/.2; k=ss(WAIST+.075,WAIST+.03,v.co.z) if False else max(0,min(1,(WAIST+.075-v.co.z)/.04)); L=d.length; d=d.normalized()*(L+(max(L,R1)-L)*k); v.co.x=d.x; v.co.y=CY+d.y
        uv=me.uv_layers.active.data
        for l in me.loops:
            c=me.vertices[l.vertex_index].co; dn=10.
            if c.y<.02: dn=(abs(c.x)-max(0,(c.z-zv))*slope)*.86 if c.z>zv else math.hypot(c.x,c.z-zv)
            nb=math.hypot(c.x,(c.y-neck.y)*.9)-.079
            if c.z>neck.z-.03: dn=min(dn,nb)
            da=10.
            for sd in('L','R'):
                A=B(sd+' UpperArm'); ax=B(sd+' Forearm')-A; Ln=ax.length
                if c.x*A.x>0: t_=(c-A).dot(ax)/Ln**2; da=min(da,max((arm_t-t_)*Ln,((c-A-ax*t_).length-.078)*1.2))
            uv[l.index].uv=(dn+.5,1-(min(da,c.z-hem)+.5))
        return o
    v_=shell('Vest',.0075,BZ-.105,.62,.10,WAIST-.050); mat(v_,'',solid=(.2,.22,.3,1),name='knit'); WR.append(v_)
    j_=shell('Jacket',.0105,BZ-.135,.55,.24,WAIST-.078); mat(j_,'',solid=(.2,.22,.3,1),name='jacket'); WR.append(j_)
    reset(); M=26                                                                 # tay áo khoác dài tới cổ tay
    for sd in('L','R'):
        A=B(sd+' UpperArm'); E_=B(sd+' Forearm'); H_=B(sd+' Hand'); a1=(E_-A); a2=(H_-E_); l1,l2=a1.length,a2.length; rows=[]
        for n_ in np.r_[np.linspace(.04,.72,9),np.linspace(.80,1.20,9),np.linspace(1.3,1.97,8)]:
            c=A+a1*n_ if n_<=1 else E_+a2*(n_-1); ax=(a1.normalized().lerp(a2.normalized(),max(0,min(1,(n_-.85)/.3)))).normalized(); rows.append((n_,c,ax))
        b=len(V)
        for n_,c,ax in rows+[(1.965,rows[-1][1],rows[-1][2])]:
            e1=ax.cross(Vector((0,1,0))).normalized(); e2=ax.cross(e1); r=np.interp(n_,[.04,.14,.3,.7,1,1.4,1.97],[.050,.060,.066,.066,.057,.050,.044]); r*=.86 if len(V)-b>=len(rows)*M else 1
            fw=max(0,min(1,(n_-.82)/.36)); fw=fw*fw*(3-2*fw); hw=max(0,min(.35,(n_-1.85)*2))
            for i in range(M):
                a=2*math.pi*i/M; p=c+(e1*math.cos(a)+e2*math.sin(a))*r*(1+.018*math.sin(3*a+n_*9)); V.append(p); UV.append((9.,1-(min(.4,(1.97-n_)*l2)+.5))); w={f'Bip01 {sd} UpperArm':1-fw,f'Bip01 {sd} Forearm':fw*(1-hw),f'Bip01 {sd} Hand':fw*hw}
                if n_<.32: k=(.32-n_)/.22*.45; w={x:y*(1-k) for x,y in w.items()}; w[f'Bip01 {sd} Clavicle']=k
                W.append(w)
        for r in range(len(rows)):
            for i in range(M): F.append((b+r*M+i,b+r*M+(i+1)%M,b+(r+1)*M+(i+1)%M,b+(r+1)*M+i))
    o=mkmesh('JacketSleeve',V,F,UV,W); mat(o,'',solid=(.2,.22,.3,1),name='jacket'); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); WR.append(o)
    reset()                                                                        # cúc áo khoác
    jt=soup([j_])
    for z in(BZ-.165,BZ-.215,BZ-.265):
        h=jt.ray_cast(Vector((.010,-.6,z)),Vector((0,1,0)),.9)
        if h[0]: b=len(V); c=h[0]+Vector((0,-.0015,0)); wb=shW.w(c,5,True); V+=[c+Vector((math.cos(2*math.pi*k/14)*.0065,0,math.sin(2*math.pi*k/14)*.0065)) for k in range(14)]+[c+Vector((0,-.002,0))]; UV+=[(0,0)]*15; W+=[wb]*15; F+=[(b+k,b+(k+1)%14,b+14) for k in range(14)]
    if V: o=mkmesh('JacketButton',V,F,UV,W); mat(o,'',solid=(.6,.5,.3,1),name='metalB'); WR.append(o)
    # --- quần dài: lưới quần gốc
    ZC=min(HP-.03,WAIST-.150); print('quần: nối ở',ZC,'hông',HP,'eo',WAIST)
    cutf(pants,lambda c,u: c.z>ZC or c.z<AN-.03 or abs(c.x)>.24); bm=bmesh.new(); bm.from_mesh(pants.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0025); bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=1,use_grid_fill=True)
    for _ in range(3): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.normal_update(); bm.to_mesh(pants.data); bm.free(); nn=[v.normal.copy() for v in pants.data.vertices]
    for v,n in zip(pants.data.vertices,nn): k=max(0,min(1,(KN-v.co.z)/(KN-AN))); v.co+=n*(.007+.013*k)
    for l in pants.data.loops: c=pants.data.vertices[l.vertex_index].co; pants.data.uv_layers.active.data[l.index].uv=(9.,1-(min(.4,c.z-(AN+.004))+.5))
    reset(); pS=soup([pants]); hp_=[]                                              # phần hông và cạp: loft từ eo xuống nối vào ống quần
    for i_ in range(72):
        th=2*math.pi*i_/72; d=Vector((math.sin(th),-math.cos(th),0)); h=pS.ray_cast(Vector((0,CY,ZC-.012))+d*.3,-d,.3); hp_.append(Vector((h[0].x,h[0].y-CY,0)).length if h[0] else .13)
    for _ in range(4): hp_=[(hp_[k-1]+hp_[k]*2+hp_[(k+1)%72])/4 for k in range(72)]
    RW=[WAIST+.041,WAIST+.040,WAIST+.004,WAIST+.001]+list(np.linspace(WAIST-.004,ZC-.014,12))
    for r_,z in enumerate(RW):
        t=max(0,(WAIST-z)/(WAIST-ZC+.014)); e=t*t*(3-2*t)*.35+min(1,t*1.55)**.8*.65
        for i_ in range(73):
            th=2*math.pi*i_/72; R1=(prof[0][i_%72]+.0010)*(1-e)+(hp_[i_%72]+.0022)*e+(.0022 if r_ in(1,2) else 0); V.append(Vector((math.sin(th)*R1,CY-math.cos(th)*R1,z))); UV.append((9.,.1)); s_=max(0,min(1,.5+math.sin(th)*R1/.17)); s_=s_*s_*(3-2*s_); k=.62*max(0,min(1,(t-.25)/.75)); W.append({'Bip01 Pelvis':(1-k)*(1-.5*max(0,1-t*5)),'Bip01 Spine':(1-k)*.5*max(0,1-t*5),'Bip01 L Thigh':k*s_,'Bip01 R Thigh':k*(1-s_)})
    for r_ in range(len(RW)-1):
        for i_ in range(72): a=r_*73+i_; F.append((a,a+73,a+74,a+1))
    o=mkmesh('PantsTop',V,F,UV,W); mat(o,'',solid=(.2,.2,.3,1),name='pants'); WR.append(o)
    pants.name='Pants'; print('quần',len(pants.data.polygons),min(v.co.z for v in pants.data.vertices)); mat(pants,'',solid=(.2,.2,.3,1),name='pants'); WR.append(pants)
    # --- váy dài: kéo dài từ váy hiện có
    ls=skirt.copy(); ls.data=skirt.data.copy(); ls.name='SkirtLong'; bpy.context.collection.objects.link(ls); H2=AN+.13; fz=(WAIST-H2)/(WAIST-HEM)
    for v in ls.data.vertices:
        if v.co.z<WAIST-.004:
            t=(WAIST-v.co.z)/(WAIST-HEM); v.co.z=WAIST-(WAIST-v.co.z)*fz; d=Vector((v.co.x,v.co.y-CY,0)); d*=1+.10*t; v.co.x=d.x; v.co.y=CY+d.y; kc=max(0,min(1,(KN+.05-v.co.z)/.16))
            if kc>0:
                for sd in('L','R'):
                    g=ls.vertex_groups[f'Bip01 {sd} Thigh']; w=next((x.weight for x in v.groups if x.group==g.index),0)
                    if w>0: g.add([v.index],w*(1-kc*.92),'REPLACE'); (ls.vertex_groups.get(f'Bip01 {sd} Calf') or ls.vertex_groups.new(name=f'Bip01 {sd} Calf')).add([v.index],w*kc*.92,'REPLACE')
    for l in ls.data.loops:
        c=ls.data.uv_layers.active.data[l.index].uv
        if c.y<8: c.y*=fz
    mat(ls,'',solid=(.2,.2,.3,1),name='plaid'); WR.append(ls)
    # --- kính
    def specs(name,shape,thick):
        reset(); ht=soup([head]); hd=lambda p:{'Bip01 Head':1}; ez=(LE.z+RE.z)/2-.003; fy=min((ht.ray_cast(Vector((s_*x_,-.6,ez-.006)),Vector((0,1,0)),.8)[0] or Vector((0,-.05,0))).y for s_ in(-1,1) for x_ in(.018,.028,.036))-.009; cxs=[]
        LV=[];LF=[]
        for e in(LE,RE):
            s_=1 if e.x>0 else -1; cx=e.x*1.02; cxs.append(cx); P_=[]
            for k in range(36):
                a=2*math.pi*k/36; n_=2 if shape=='round' else 4.2; ca,sa=math.cos(a),math.sin(a); rr=(abs(ca)**n_+abs(sa)**n_)**(-1/n_); x=rr*ca*(.0255 if shape=='round' else .0275); z=rr*sa*(.0240 if shape=='round' else .0195); P_.append(Vector((cx+x,fy+abs(cx+x)**2*1.9,ez+z)))
            tube(P_,thick,hd,6,True,up=Vector((0,1,0))); b=len(LV); LV+=P_+[sum(P_,Vector())/36]; LF+=[(b+k,b+(k+1)%36,b+36) for k in range(36)]
            ox=cx+s_*(.0255 if shape=='round' else .0275); st=Vector((ox,fy+ox**2*1.9,ez+.006)); hx=[ht.ray_cast(Vector((s_*.2,y_,ez+.006)),Vector((-s_,0,0)),.2) for y_ in(.0,.03,.055)]; xs=[abs(h[0].x)+.003 if h[0] else .078 for h in hx]
            tube([st,Vector((s_*max(abs(ox)+.006,xs[0]*.99),fy+.022,ez+.007)),Vector((s_*xs[0],.0,ez+.007)),Vector((s_*xs[1],.03,ez+.005)),Vector((s_*xs[2],.055,ez-.001)),Vector((s_*xs[2],.072,ez-.018))],thick*.8,hd,6)
        i0,i1=sorted(abs(c) for c in cxs); w_=.0255 if shape=='round' else .0275; g=i0-w_; tube([Vector((x,fy+x*x*1.9-.0015,ez+.007+.003*(1-(x/g)**2))) for x in np.linspace(-g,g,7)],thick,hd,6)
        o=mkmesh(name,V,F,UV,W); mat(o,'',solid=(.05,.05,.06,1),name='frame'); WR.append(o)
        o=mkmesh(name+'Lens',LV,LF,[(0,0)]*len(LV),[{'Bip01 Head':1}]*len(LV)); mat(o,'',solid=(1,1,1,1),name='lens'); WR.append(o)
    specs('GlassRound','round',.0011); specs('GlassSquare','square',.0017)
    for o in bpy.data.objects: o.select_set(o in WR or o is arm)
    for o in WR:
        if o.parent is not arm: o.parent=arm
        for p in o.data.polygons: p.use_smooth=True
    bpy.ops.export_scene.gltf(filepath=CSW+'raw_w.glb',export_format='GLB',use_selection=True,export_animations=False,export_skins=True,export_yup=True,export_rest_position_armature=True,export_influence_nb=4)
    print('tủ đồ',[(o.name,sum(len(p.vertices)-2 for p in o.data.polygons)) for o in WR])

    raise SystemExit
bpy.data.objects.remove(pants,do_unlink=True)
# --- hoạt ảnh gốc (cùng khung xương Biped): chép hướng xương thế giới
CL=[('Idle','f_idle_breathe_01',0),('IdleLong','f_idle_neutral_01',0),('Walk','f_walk_neutral_01',1),('Run','f_run_slow_01',1),('SitDown','f_sit_down_chair_01',0),('Sit','f_sit_chair_breathe_01',0),
('SitDesk','f_sit_table_idle_neutral_01',0),('Chin','f_sit_table_idle_neutral_01',0),('StandUp','f_sit_stand_up_chair_01',0),('Wave','f_wave_01',0),('Look','f_idle_look_around_01',0),('Talk','f_gestic_talk_neutral_01',0),
('Talk2','f_gestic_talk_relaxed_01',0),('Talk3','f_gestic_talk_excited_01',0),('Listen','f_gestic_listen_neutral_01',0),('Nod','f_gestic_listen_accept_01',0),('Shake','f_gestic_listen_deny_01',0),('Clap','f_claphands_01',0),('Laugh','f_gestic_laugh_low',0),
('Present','f_gestic_presentation_left_01',0),('Think','f_gestic_thoughtful_01',0),('Shrug','f_gestic_shrug_01',0),('Stretch','f_idle_stretch_arms_01',0),('Cheer','f_cheer_01',0),('Bow','f_idle_breathe_01',0),('SitThink','f_sit_table_gestic_thoughtful',0),('SitShrug','f_sit_table_gestic_shrug_01',0)]
SITY=.45; LIM={'Chin':300,'IdleLong':467,'SitDesk':400,'Sit':300,'Talk':300,'Talk2':240,'Talk3':240,'Listen':240,'Laugh':150,'Clap':120,'Cheer':140,'Present':200,'Think':200,'SitThink':220,'Stretch':220,'Nod':110,'Shake':110}
bones=[b for b in sorted(arm.data.bones,key=lambda b:len(b.parent_recursive))]
import json; info={}
body_b=[b for b in bones if not(b.name in('Bip01 REye','Bip01 LEye') or b.name.startswith('Bip01 M') or any(k in b.name for k in('Mouth','Masseter','Caninus','Blink','lip','Cheek','brow')))]
print(len(body_b),[b.name for b in body_b][:8])
rest={b.name:b.matrix_local.copy() for b in arm.data.bones}
for pb in arm.pose.bones: pb.rotation_mode='QUATERNION'

def fk(fr,hp):
    pose={}
    for b in bones:
        par=b.parent; rel=(rest[par.name].inverted()@rest[b.name]) if par else rest[b.name]
        base=(pose[par.name] if par else Matrix())@rel
        loc=base.to_translation()
        if b.name=='Bip01 Pelvis': loc=Vector((rest[b.name].to_translation().x+hp.x,rest[b.name].to_translation().y+hp.y,rest[b.name].to_translation().z+(hp.z-.918)*rest[b.name].to_translation().z/.918))
        pose[b.name]=Matrix.LocRotScale(loc,fr[b.name],None) if b.name in fr else base
    return pose
PAR=[('LEAN',float(__import__('os').environ.get('LEAN','55')))]
def frame3(x,y):
    x=x.normalized(); z=x.cross(y).normalized(); y=z.cross(x); return Matrix((x,y,z)).transposed()
def chin(frames,hip):
    lean=PAR[0][1]
    rq=lambda ax,dg:Quaternion(ax,math.radians(dg))
    kids={}
    for b in bones:
        for a in b.parent_recursive: kids.setdefault(a.name,[]).append(b.name)
    X,Y,Z=Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1)); f0=fk(frames[0],hip[0])
    rh=rest['Bip01 R Hand']; mid=rest['Bip01 R Finger2'].to_translation(); idx=rest['Bip01 R Finger1'].to_translation(); pk=rest['Bip01 R Finger4'].to_translation(); o=rh.to_translation()
    RF=frame3(mid-o,idx-pk)
    F0={k:v.copy() for k,v in frames[0].items()}; H0=hip[0].copy()
    for i,fr in enumerate(frames):                                             # giữ nhịp thở, bỏ các lần ngó nghiêng lớn
        for k in fr: fr[k]=F0[k].slerp(fr[k],.10)
        hip[i]=H0.lerp(hip[i],.10)
        def turn(n,q):
            for k in [n]+kids.get(n,[]):
                if k in fr: fr[k]=q@fr[k]
        turn('Bip01 Spine',rq(X,lean*.45)); turn('Bip01 Spine1',rq(X,lean*.35)); turn('Bip01 Spine2',rq(X,lean*.2)@rq(Y,3))
        turn('Bip01 Neck',rq(X,-lean*.52)); turn('Bip01 Head',rq(X,-lean*.46)@rq(Y,-14)@rq(Z,-5))
        # tay trái đặt lên bàn: giữ thế giới như clip gốc bằng IK
        p=fk(fr,hip[i])
        def ik(side,tgt,pole):
            U='Bip01 %s UpperArm'%side; Fo='Bip01 %s Forearm'%side; Ha='Bip01 %s Hand'%side
            p=fk(fr,hip[i]); S=p[U].to_translation(); E0=p[Fo].to_translation(); H0=p[Ha].to_translation(); a=(E0-S).length; c=(H0-E0).length
            d=tgt-S; L=min(d.length,(a+c)*.995); dn=d.normalized(); x=(a*a-c*c+L*L)/(2*L); h=math.sqrt(max(0,a*a-x*x)); pp=(pole-dn*pole.dot(dn)).normalized()
            E=S+dn*x+pp*h; T=S+dn*L
            q=(E0-S).rotation_difference(E-S); turn(U,q); q2=(q@(H0-E0)).rotation_difference(T-E); turn(Fo,q2); return E
        hd=p['Bip01 Head']; off=hd@rest['Bip01 Head'].inverted()
        cheek=off@Vector((-.046,-.010,MC.z-.024)); jaw=off@Vector((-.028,-.03,MC.z-.05))
        R3=off.to_3x3(); up=(R3@Vector((-.02,.42,.9))).normalized(); 
        wrist=cheek-up*.070+R3@Vector((-.026,0,0))
        E=ik('R',wrist,Vector((-.30,-.25,-1)))
        # lòng bàn tay úp vào má: hướng ngón = up, trục trỏ->út
        ny=(R3@Vector((-.25,1,-.35))).normalized(); TF=frame3(up,ny); q=(TF@RF.transposed()).to_quaternion()@rh.to_quaternion()
        d=q@fr['Bip01 R Hand'].inverted(); turn('Bip01 R Hand',d)
        EL=ik('L',Vector((E.x+.085,E.y-.045,DESK+.032)),Vector((.9,-.1,-.5)))
        for f in range(1,5):                                                  # ngón tay phải khum lại
            for sfx,dg in(('',26),('1',44),('2',26)):
                n=f'Bip01 R Finger{f}{sfx}'; p2=fk(fr,hip[i]); ax=(TF.col[1]).normalized(); turn(n,rq(ax,dg))
        if i==0: print('elbow',E,'cheek',cheek,'wrist',wrist,'EL',EL)
DESK=.735
def bow(frames,hip):                                                          # cúi chào: gập thân nhẹ rồi trở lại
    n=78; f0=[frames[i%len(frames)] for i in range(n)]; frames[:]=[{k:v.copy() for k,v in f.items()} for f in f0]; hip[:]=[hip[0].copy() for _ in range(n)]
    for i,fr in enumerate(frames):
        t=i/(n-1); e=ss(.05,.36,t)*(1-ss(.56,.95,t))
        for nm,dg in(('Bip01 Spine',14),('Bip01 Spine1',10),('Bip01 Spine2',7),('Bip01 Neck',7)):
            q=Quaternion(Vector((1,0,0)),math.radians(dg*e))
            for b in bones:
                if (b.name==nm or any(p.name==nm for p in b.parent_recursive)) and not any(x in b.name for x in('Thigh','Calf','Foot','Toe')):
                    if b.name in fr: fr[b.name]=q@fr[b.name]
def feet(frames,hip,half=.058):                                               # đứng khép chân như ảnh mẫu
    f0=fk(frames[0],hip[0]); yy=(f0['Bip01 L Foot'].to_translation().y+f0['Bip01 R Foot'].to_translation().y)/2; px=f0['Bip01 Pelvis'].to_translation().x
    for i,fr in enumerate(frames):
        for sd,sx in(('L',1),('R',-1)):
            U,Kn,Fo=('Bip01 %s %s'%(sd,k) for k in('Thigh','Calf','Foot')); toe='Bip01 %s Toe0'%sd; p=fk(fr,hip[i]); S,E0,A=(p[k].to_translation() for k in(U,Kn,Fo)); a=(E0-S).length; c=(A-E0).length
            d=Vector((px+sx*half,yy,A.z))-S; L=min(d.length,(a+c)*.998); dn=d.normalized(); x=(a*a-c*c+L*L)/(2*L); h=math.sqrt(max(0,a*a-x*x)); po=Vector((0,-1,0)); pp=(po-dn*po.dot(dn)).normalized(); K=S+dn*x+pp*h; T=S+dn*L
            q=(E0-S).rotation_difference(K-S); q2=(q@(A-E0)).rotation_difference(T-K)
            t=p[toe].to_translation()-A; yaw=math.atan2(t.x,-t.y); q3=Quaternion(Vector((0,0,1)),math.radians(sx*5)-yaw)
            if U in fr: fr[U]=q@fr[U]
            if Kn in fr: fr[Kn]=q2@q@fr[Kn]
            for k in(Fo,toe):
                if k in fr: fr[k]=q3@fr[k]
for name,clip,loco in CL:
    before=set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=fCSD+'anims/{clip}.fbx',automatic_bone_orientation=False)
    new=[o for o in bpy.data.objects if o not in before]; src=next(o for o in new if o.type=='ARMATURE')
    s,e=map(int,src.animation_data.action.frame_range); n=e-s+1
    frames=[]; hip=[]
    for f in range(s,e+1):
        bpy.context.scene.frame_set(f); W=src.matrix_world
        q={b.name:(W@src.pose.bones[b.name].matrix).to_quaternion() for b in body_b}
        hip.append((W@src.pose.bones['Bip01 Pelvis'].matrix).to_translation()); frames.append(q)
    if f==e: pass
    hz=rest['Bip01 Pelvis'].to_translation()
    lead=0
    h0=hip[0].copy()
    if loco:
        v=(hip[-1].y-hip[0].y)/(n-1); info[name]={'speed':-v*30,'dur':(n-1)/30}
        for i in range(n): hip[i].y-=v*i
        m=sum(h.y for h in hip)/n; mx=sum(h.x for h in hip)/n
        for h in hip: h.y-=m; h.x-=mx
    if (name.startswith('Sit') and name!='SitDown') or name=='Chin':
        for h in hip: h.y+=SITY
    if name=='StandUp':
        k=SITY/abs(hip[-1].y)
        for h in hip: h.y=SITY+h.y*k
    if name=='Chin': chin(frames,hip)
    if name=='Bow': bow(frames,hip); n=len(frames)
    if name in('Idle','IdleLong','Wave','Look','Talk','Talk2','Talk3','Listen','Nod','Shake','Clap','Laugh','Present','Think','Shrug','Stretch','Cheer','Bow'): feet(frames,hip)

    lim=LIM.get(name)
    if lim and lim<n:   # cắt ngắn và nối vòng mượt
        B=20; 
        for i in range(B):
            a=(i+1)/(B+1); j=lim-B+i
            for bn in frames[0]: frames[j][bn]=frames[j][bn].slerp(frames[0][bn],a)
            hip[j]=hip[j].lerp(hip[0],a)
        frames=frames[:lim]; hip=hip[:lim]; n=lim
    act=bpy.data.actions.new(name); arm.animation_data_create(); arm.animation_data.action=act
    prev={}; ST=2 if name in('Talk2','Talk3','Listen','Nod','Shake','Clap','Laugh','Present','Think','Shrug','Stretch','Cheer','Bow','SitThink','SitShrug') else 1   # clip cử chỉ: 15 khung/giây, nội suy khi phát
    for i in range(n):
        if i%ST and i!=n-1: continue
        pose={}
        for b in bones:
            par=b.parent; rel=(rest[par.name].inverted()@rest[b.name]) if par else rest[b.name]
            base=(pose[par.name] if par else Matrix())@rel
            if b.name in frames[i]:
                loc=base.to_translation()
                if b.name=='Bip01 Pelvis':
                    loc=Vector((hz.x+hip[i].x,hz.y+hip[i].y,hz.z+(hip[i].z-.918)*hz.z/.918))
                pose[b.name]=Matrix.LocRotScale(loc,frames[i][b.name],None)
                bs=base.inverted()@pose[b.name]; pb=arm.pose.bones[b.name]; qq=bs.to_quaternion()
                if b.name in prev and prev[b.name].dot(qq)<0: qq.negate()
                prev[b.name]=qq; pb.rotation_quaternion=qq; pb.keyframe_insert('rotation_quaternion',frame=i)
                if b.name=='Bip01 Pelvis': pb.location=bs.to_translation(); pb.keyframe_insert('location',frame=i)
            else: pose[b.name]=base
        if i==0 and name in('SitDesk','Sit','Chin'): print(name,'hands',[tuple(round(x,3) for x in pose['Bip01 '+k].to_translation()) for k in('R Hand','L Hand','R Forearm','R UpperArm','Head')])
    act.use_fake_user=True
    tr=arm.animation_data.nla_tracks.new(); tr.name=name; tr.strips.new(name,0,act); arm.animation_data.action=None
    for o in new: bpy.data.objects.remove(o,do_unlink=True)
    for pb in arm.pose.bones: pb.rotation_quaternion=(1,0,0,0); pb.location=(0,0,0)
    print('clip',name,n,flush=True)
json.dump(info,open(CSW+'loco.json','w')); print(info)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_image_format='AUTO',export_animation_mode='NLA_TRACKS',export_morph=True,export_morph_normal=True,export_skins=True,export_yup=True,export_force_sampling=False,export_optimize_animation_size=True,export_influence_nb=4)
print('tris',sum(len(p.vertices)-2 for o in ALL for p in o.data.polygons))

