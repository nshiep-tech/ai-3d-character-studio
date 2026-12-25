import bpy,sys,glob,os,numpy as np
D='/home/claude/dl/rbg/Assets/Animations/'; out={}
for f in sorted(glob.glob(D+'*/f_*.fbx')):
    n=os.path.basename(f).replace('.max','')[2:-4]
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f,automatic_bone_orientation=False)
    src=next(o for o in bpy.data.objects if o.type=='ARMATURE'); s,e=map(int,src.animation_data.action.frame_range); W=src.matrix_world; B=[b for b in src.pose.bones if b.name.startswith('Bip01')]
    Q=np.zeros((e-s+1,len(B),4),np.float32); H=np.zeros((e-s+1,3),np.float32)
    for i in range(e-s+1):
        bpy.context.scene.frame_set(s+i)
        for k,b in enumerate(B): Q[i,k]=(W@b.matrix).to_quaternion()
        H[i]=(W@src.pose.bones['Bip01 Pelvis'].matrix).to_translation()
    out[n+'|q']=Q; out[n+'|h']=H; out[n+'|b']=np.array([b.name for b in B]); print(n,e-s+1,H[0],flush=True)
np.savez('/root/w/newclips.npz',**out)
