import os; CST=os.path.dirname(os.path.abspath(__file__))+'/'; CSW=os.environ.get('CS_WORK',CST+'work')+'/'; CSD=os.environ.get('CS_SRC',CST+'src')+'/'; CSR=os.environ.get('CS_REF',CST+'ref')+'/'
import numpy as np, cv2
from ai_edge_litert.interpreter import Interpreter
D=CSW+'mpw/mediapipe/modules/face_landmark/'
_i=Interpreter(D+'face_landmark.tflite'); _i.allocate_tensors(); _in=_i.get_input_details()[0]; _o=_i.get_output_details()
import sys; sys.path.insert(0,CSW+'mpw/mediapipe/python/solutions')
def run(img,cx,cy,size,ang):
    """img RGB; trả 468 điểm (x,y,z) theo pixel ảnh, có tinh chỉnh mắt môi"""
    for _ in range(3):
        c,s=np.cos(ang),np.sin(ang); k=size/192; M=np.array([[c*k,-s*k,cx-(c-s)*96*k],[s*k,c*k,cy-(s+c)*96*k]],np.float32)
        cr=cv2.warpAffine(img,M,(192,192),flags=cv2.INTER_AREA|cv2.WARP_INVERSE_MAP if size<192 else cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
        _i.set_tensor(_in['index'],cr[None].astype(np.float32)/255); _i.invoke(); outs={o['name']:_i.get_tensor(o['index']) for o in _o}
        P=next(v for v in outs.values() if v.size==1404).reshape(468,3).copy(); score=[float(v.ravel()[0]) for v in outs.values() if v.size==1]
        xy=P[:,:2]@M[:,:2].T+M[:,2]; Q=np.concatenate([xy,P[:,2:]*k],1)
        a=Q[33,:2];b=Q[263,:2]; ang=np.arctan2(b[1]-a[1],b[0]-a[0]); cen=(Q[:,:2].min(0)+Q[:,:2].max(0))/2; R=np.array([[np.cos(-ang),-np.sin(-ang)],[np.sin(-ang),np.cos(-ang)]]); L=(Q[:,:2]-cen)@R.T; cx,cy=cen; size=1.5*max(np.ptp(L[:,0]),np.ptp(L[:,1]))
    return Q,ang,score,outs
