import numpy as np,json,struct,sys; from vrmio import G; from scipy.spatial.transform import Rotation as Ro, Slerp
def nrm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def arc(a,b):  # xoay ngắn nhất a->b (mảng)
    a=nrm(a); b=nrm(b); c=np.cross(a,b); w=1+(a*b).sum(-1,keepdims=True); return Ro.from_quat(nrm(np.concatenate([c,np.maximum(w,1e-8)],-1)))
def frame(x,y): x=nrm(x); z=nrm(np.cross(x,y)); return Ro.from_matrix(np.stack([x,np.cross(z,x),z],-1))
def source():
    g=G('/root/proj/ai-3d-character-studio/public/models/linh.glb'); j=g.j; N=j['nodes']; par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
    sk=j['skins'][0]; ib=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); W=np.linalg.inv(ib); rest={N[n]['name'][6:]:(W[k][:3,3],Ro.from_matrix(W[k][:3,:3]/np.linalg.norm(W[k][:3,:3],axis=0))) for k,n in enumerate(sk['joints'])}
    nm=lambda i:N[i]['name'][6:]; pn={nm(i):(nm(par[i]) if N[par[i]]['name'].startswith('Bip01') else None) for i in sk['joints']}
    # chỉ số xương Biped cần dùng
    order=[]; 
    def dep(b): return 0 if pn[b] is None else 1+dep(pn[b])
    order=sorted([b for b in pn if not any(k in b for k in('Mouth','Masseter','Caninus','Blink','lip','Cheek','brow','LEye','REye','MJaw','MTongue','MNose','MBottom'))],key=dep)
    clips={}
    for a in j['animations']:
        tr={}; T=0
        for c in a['channels']:
            n=nm(c['target']['node']) if N[c['target']['node']]['name'].startswith('Bip01') else None
            if n not in order: continue
            s=a['samplers'][c['sampler']]; tr[(n,c['target']['path'])]=(g.acc(s['input'])[:,0],g.acc(s['output']).astype(float)); T=max(T,tr[(n,c['target']['path'])][0][-1])
        fps=30 if a['name'] in('Walk','Run','SitDown','StandUp') else 15; t=np.linspace(0,T,int(round(T*fps))+1); w={}
        for b in order:
            q=tr.get((b,'rotation')); ni=next(i for i in sk['joints'] if nm(i)==b)
            if q is None or len(q[0])==1: l=Ro.from_quat(np.tile(q[1][0] if q is not None else N[ni].get('rotation',[0,0,0,1]),(len(t),1)))
            else: l=Slerp(q[0],Ro.from_quat(q[1]))(np.clip(t,q[0][0],q[0][-1]))
            w[b]=l if pn[b] is None else w[pn[b]]*l
        h=tr[('Pelvis','translation')]; hp=np.stack([np.interp(t,h[0],h[1][:,k]) for k in range(3)],-1); clips[a['name']]=(t,w,hp)
    return rest,pn,order,clips
NEW=[('Talk4','gestic_talk_neutral_02',0,240),('Talk5','gestic_talk_neutral_03',0,240),('Talk6','gestic_talk_neutral_04',0,240),('Talk7','gestic_talk_relaxed_02',0,240),('Talk8','gestic_talk_excited_02',0,220),('TalkSure','gestic_talk_self-assured_01',0,230),('TalkSad','gestic_talk_sad_01',0,220),('TalkCool','gestic_talk_cool',0,230),
('Nod2','gestic_listen_accept_02',0,64),('Nod3','gestic_listen_accept_04',0,150),('Listen2','gestic_listen_relaxed_01',0,220),('Listen3','gestic_listen_excited_01',0,220),('ListenSad','gestic_listen_sad_01',0,200),('PresentR','gestic_presentation_right_01',0,220),('Present2','gestic_presentation_left_02',0,240),
('Idle2','idle_neutral_04',0,300),('Idle3','idle_neutral_06',0,300),('Idle4','idle_neutral_08',0,300),('Idle5','idle_breathe_02',0,240),('TouchHair','idle_touch_hair_01',0,145),('Wait','idle_waiting_01',0,300),('Wait2','idle_waiting_02',0,300),('MoveLeg','idle_move_leg_01',0,240),('ShakeArms','idle_shake_arms_01',0,140),('Yawn','idle_yawn_01',0,194),('RollHead','idle_roll_head_01',0,240),('Look2','idle_look_around_03',0,124),
('SitHair','sit_table_idle_touch_hair',1,184),('SitLook','sit_table_idle_look_around',1,120),('SitWait','sit_table_idle_waiting_01',1,300),('SitYawn','sit_table_idle_yawn',1,214),('SitRelax','sit_table_idle_relaxed_01',1,300),('SitFace','sit_table_idle_touch_face',1,130),('SitBreathe','sit_table_breathe_01',1,240),('Wave2','wave_02',0,240),('LaughLoud','gestic_laugh_loud',0,180)]
def build(nodes,idx,par0):
    rest,pn,order,C=source(); X=np.load('/root/w/newclips.npz')
    for name,f,sit,lim in NEW:
        b=[x[6:] for x in X[f+'|b']]; Q=X[f+'|q'][:lim+1].astype(float); H=X[f+'|h'][:lim+1].astype(float); s=slice(0,None,2); w={}
        for k,n in enumerate(b):
            if n in order: q=Q[s,k]; w[n]=Ro.from_euler('x',-90,degrees=True)*Ro.from_quat(np.stack([q[:,1],q[:,2],q[:,3],q[:,0]],-1))
        h=np.stack([H[s,0],H[s,2],-H[s,1]-(.45 if sit else 0)],-1); h[:,1]*=.923/.9194; C[name]=(np.arange(len(h))/15,w,h)
    tp={n['n'][6:]:n['p'] for n in nodes if n['n'].startswith('Bip01')}; tb=[n['n'][6:] for n in nodes if n['n'].startswith('Bip01') and 'Eye' not in n['n']]; tpar={b:(nodes[nodes[idx['Bip01 '+b]]['par']]['n'][6:] if b!='Pelvis' else None) for b in tb}
    # bù tư thế nghỉ: hướng chi của nguồn so với nhân vật
    ch={}
    for s in 'LR':
        ch.update({f'{s} Clavicle':f'{s} UpperArm',f'{s} UpperArm':f'{s} Forearm',f'{s} Forearm':f'{s} Hand',f'{s} Thigh':f'{s} Calf',f'{s} Calf':f'{s} Foot'})
        for f in range(5): ch[f'{s} Finger{f}']=f'{s} Finger{f}1'; ch[f'{s} Finger{f}1']=f'{s} Finger{f}2'
    comp={}
    for b in tb:
        if b in ch: comp[b]=arc((tp[ch[b]]-tp[b])[None],(rest[ch[b]][0]-rest[b][0])[None])
        else: comp[b]=Ro.identity(1)
    for s in 'LR':
        fr=lambda p:frame((p(f'{s} Finger2')-p(f'{s} Hand'))[None],(p(f'{s} Finger1')-p(f'{s} Finger4'))[None]); comp[f'{s} Hand']=fr(lambda k:rest[k][0])*fr(lambda k:tp[k]).inv()
        for f in range(1,5): # ngón: giữ cùng độ xoay với bàn tay
            for x in('','1'):
                b=f'{s} Finger{f}{x}'; c=ch[b]; dT=(tp[c]-tp[b])[None]; dS=(rest[c][0]-rest[b][0])[None]; comp[b]=arc(comp[f'{s} Hand'].apply(dT),dS)*comp[f'{s} Hand']
            comp[f'{s} Finger{f}2']=comp[f'{s} Finger{f}1']
        comp[f'{s} Finger02']=comp[f'{s} Finger01']
        fo=comp[f'{s} Forearm']; rel=(fo.inv()*comp[f'{s} Hand']); ax=nrm((tp[f'{s} Hand']-tp[f'{s} Forearm'])[None]); v=rel.as_rotvec(); comp[f'{s} Forearm']=fo*Ro.from_rotvec(ax*(v*ax).sum(-1,keepdims=True)*.5)
    out={}; ln=lambda p,a,b: np.linalg.norm(p[a]-p[b]); rp={k:v[0] for k,v in rest.items()}
    sm_s=(rp['L UpperArm']+rp['R UpperArm'])/2; sm_t=(tp['L UpperArm']+tp['R UpperArm'])/2; ex=lambda p:abs(p['L UpperArm'][0])+ln(p,'L UpperArm','L Forearm')+ln(p,'L Forearm','L Hand'); SA=ex(tp)/ex(rp); LG=(ln(tp,'L Thigh','L Calf')+ln(tp,'L Calf','L Foot'))/(ln(rp,'L Thigh','L Calf')+ln(rp,'L Calf','L Foot')); print('tỉ lệ tay',SA,'chân',LG,'cổ chân',tp['L Foot'][1],rp['L Foot'][1])
    HT=tp['L Thigh']-tp['Pelvis']
    for name,(t,w,hp) in C.items():
        n=len(t); D={b:w[b]*rest[b][1].inv() for b in w}; sit=name.startswith('Sit') or name in('Chin','StandUp'); loco=name in('Walk','Run'); newc=name in[x[0] for x in NEW]
        sp={'Pelvis':hp}
        for b in order:
            p=pn[b]
            if p: sp[b]=sp[p]+D[p].apply(rp[b]-rp[p])
        R={b:D[b]*Ro.concatenate([comp[b]]*n) for b in tb}
        # hông
        sth=(sp['L Thigh']+sp['R Thigh'])/2; hy=tp['L Foot'][1]+(sth[:,1]-rp['L Foot'][1])*LG; mid=np.array([0,HT[1],HT[2]]); o=R['Pelvis'].apply(np.tile(mid,(n,1))); hip=np.stack([hp[:,0],hy-o[:,1],hp[:,2]],-1)
        def fk():
            q={'Pelvis':hip}
            for b in tb:
                if tpar[b]: q[b]=q[tpar[b]]+R[tpar[b]].apply(np.tile(tp[b]-tp[tpar[b]],(n,1)))
            return q
        def ik(U,F,H,tgt,pole,soft=.997):
            q=fk(); S=q[U]; E0=q[F]; H0=q[H]; a=ln(tp,U,F); c=ln(tp,F,H); d=tgt-S; Ld=np.linalg.norm(d,axis=1,keepdims=True); L=np.minimum(Ld,(a+c)*soft); dn=d/Ld; x=(a*a-c*c+L*L)/(2*L); h=np.sqrt(np.maximum(0,a*a-x*x)); pp=nrm(pole-dn*(pole*dn).sum(1,keepdims=True)); E=S+dn*x+pp*h; T=S+dn*L
            q1=arc(E0-S,E-S); R[U]=q1*R[U]; q2=arc(q1.apply(H0-E0),T-E); R[F]=q2*q1*R[F]
        # chân
        for s,sx in(('L',1),('R',-1)):
            a=sp[f'{s} Foot']; 
            if sit: tg=np.stack([a[:,0],np.maximum(a[:,1],rp['L Foot'][1])+tp['L Foot'][1]-rp['L Foot'][1],a[:,2]],-1)
            else: tg=np.stack([hp[:,0]+(a[:,0]-hp[:,0])*.92,tp['L Foot'][1]+(a[:,1]-rp['L Foot'][1])*LG,hp[:,2]+(a[:,2]-hp[:,2])*LG],-1)
            if newc and not sit:
                fz=(sp['L Foot'][:,2]+sp['R Foot'][:,2]).mean()/2; tg=np.stack([np.full(n,sx*.055),np.full(n,tp['L Foot'][1]),np.full(n,fz)],-1); R[f'{s} Foot']=Ro.from_rotvec(np.tile([0,np.radians(sx*6),0],(n,1))); R[f'{s} Toe0']=R[f'{s} Foot']
            if not newc and not sit and not loco: R[f'{s} Toe0']=R[f'{s} Foot']
            kn=sp[f'{s} Calf']-(sp[f'{s} Thigh']+a)/2; kn=kn+np.array([0,0,.02]); ik(f'{s} Thigh',f'{s} Calf',f'{s} Foot',tg,kn,.9985)
        # tay: giữ vị trí bàn tay tương đối với thân, có chỉnh theo vóc nhỏ hơn
        desk=(name.startswith('Sit') and name not in('SitDown','Sit')) or name=='Chin'; q=fk(); st=(q['L UpperArm']+q['R UpperArm'])/2; ss=(sp['L UpperArm']+sp['R UpperArm'])/2
        for s,sx in(('L',1),('R',-1)):
            hs=sp[f'{s} Hand']; tg=st+(hs-ss)*SA
            if desk: k=np.clip((.95-hs[:,1:2])/.15,0,1); tg=tg*(1-k)+k*np.stack([hs[:,0]*.92,np.maximum(hs[:,1],.765),hs[:,2]-.015],-1)
            if name=='Chin' and s=='R':
                rel=D['Head'].inv().apply(hs-sp['Head']); tg=q['Head']+R['Head'].apply(rel*CH[0]+np.array(CH[1:4]))
            po=sp[f'{s} Forearm']-(sp[f'{s} UpperArm']+hs)/2; ik(f'{s} UpperArm',f'{s} Forearm',f'{s} Hand',tg,po)
        q=fk()
        if name in('Idle','SitDesk','Chin','Clap'): print(name,'tay',q['R Hand'][0].round(3),q['L Hand'][0].round(3),'khuỷu',q['R Forearm'][0].round(3),q['L Forearm'][0].round(3),'đầu',q['Head'][0].round(3),'cổ chân',q['L Foot'][0].round(3),'hông',hip[0].round(3))
        if newc: # nối vòng: khớp cuối với đầu
            B=min(10,n//4)
            for b in tb:
                Qa=R[b].as_quat(); a=np.linspace(0,1,B)[:,None]; q0=Qa[0]; e=Qa[-B:]; e=np.where((e*q0).sum(1,keepdims=True)<0,-e,e); Qa[-B:]=nrm(e*(1-a)+q0*a); R[b]=Ro.from_quat(Qa)
            hip[-B:]=hip[-B:]*(1-a)+hip[0]*a
        L=np.zeros((n,len(tb),4))
        for k,b in enumerate(tb):
            l=(R[tpar[b]].inv()*R[b]) if tpar[b] else R[b]; x=l.as_quat()
            for i in range(1,n):
                if (x[i]*x[i-1]).sum()<0: x[i]=-x[i]
            L[:,k]=x
        out[name]=(t,L,hip,['Bip01 '+b for b in tb])
    return out
CH=[1.0,-.016,-.042,.012]
