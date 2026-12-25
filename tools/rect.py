from refs import *
from scipy.interpolate import RBFInterpolator as RBF
R=np.load('ref_lm.npz'); ref=np.load('ref_shape.npy')
# mặt phẳng chính diện chuẩn: 1 đơn vị = khoảng cách khóe mắt ngoài; ảnh 1200x1200, 1 đv = 520px, mắt ở y=470
S=1200; U=520; T=np.stack([600+ref[:,0]*U,470-ref[:,1]*U],1)
yy,xx=np.mgrid[0:S:4,0:S:4].astype(np.float64); G=np.stack([xx.ravel(),yy.ravel()],1)
out={}
for n in('f1','tq','hero2'):
    im,_=REFS[n]; m=RBF(T,R[n][:,:2],kernel='thin_plate_spline',smoothing=30)(G).reshape(S//4,S//4,2).astype(np.float32); m=cv2.resize(m,(S,S),interpolation=cv2.INTER_LINEAR)
    out[n]=cv2.remap(im,m[...,0]-.0,m[...,1],cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT); Image.fromarray(out[n]).save(f'rect_{n}.png')
ov=np.zeros((S,S),np.uint8); OV=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]; cv2.fillPoly(ov,[T[OV].astype(np.int32)],255); cv2.imwrite('rect_oval.png',ov)
v=np.hstack([cv2.resize(out[n],(650,650)) for n in('f1','tq','hero2')]); Image.fromarray(v).save('/tmp/t.png')
