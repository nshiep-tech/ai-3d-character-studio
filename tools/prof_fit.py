"""So viền nghiêng mẫu với mô hình, tính độ dịch chiều sâu theo z."""
import numpy as np
C=np.load('ref_prof_px.npy'); m=np.load('mod_prof.npz'); z,y=m['z'],m['y']
px=lambda u:(u-0)/3+120; X=lambda u:u/3+540
zz=lambda p:z[0]+(1000-p)/4600
# mốc giải phẫu: hàng trong ảnh mẫu (px phóng 3 lần) -> hàng trong mô hình
rk=np.array([390,550,605,662,702,740,780,850,905]); mk=np.array([355,520,597,645,675,692,730,785,822])
s=(zz(mk[0])-zz(mk[-1]))/((rk[-1]-rk[0])/3)
rows=C[:,1]; xs=C[:,0]; zs=np.linspace(zz(mk[-1]),zz(mk[0]),90); r=np.interp(-zs,-zz(mk),px(rk)); xr=np.interp(r,rows,xs)
nas=np.interp(px(rk[0]),rows,xs); ty=np.interp(zz(mk[0]),z,y)-(xr-nas)*s; cur=np.interp(zs,z,y); dy=ty-cur
e=np.abs(dy); print('tỷ lệ mm/px %.3f; lệch viền tb %.2f mm, lớn nhất %.2f mm = %.1f%% khoảng cách mắt'%(s*1000,e.mean()*1000,e.max()*1000,e.mean()/m['IOD']*100))
w=np.interp(-zs,-zz(mk),[.012,.013,.018,.022,.024,.024,.026,.028,.028])
k=np.ones(5)/5; dy=np.convolve(np.pad(dy,2,mode='edge'),k,'valid'); dy=np.clip(dy,-.0055,.0055)
Z=np.r_[zs[0]-.022,zs,zs[-1]+.012,zs[-1]+.035,zs[-1]+.065]; D=np.r_[0,dy,.0012,.002,0]; Wd=np.r_[.03,w,.02,.045,.05]
import sys
if len(sys.argv)<2: np.savez('prof_fit.npz',z=Z,dy=D,w=Wd,y=np.interp(Z,z,np.where(np.isnan(y),0,y)))
