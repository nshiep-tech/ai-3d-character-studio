import os; CST=os.path.dirname(os.path.abspath(__file__))+'/'; CSW=os.environ.get('CS_WORK',CST+'work')+'/'; CSD=os.environ.get('CS_SRC',CST+'src')+'/'; CSR=os.environ.get('CS_REF',CST+'ref')+'/'
import sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import lm,numpy as np,cv2;from PIL import Image
A=np.array(Image.open(CSR+'ngoi-ban.png').convert('RGB'));Bm=np.array(Image.open(CSR+'tong-hop.png').convert('RGB'))
REFS=dict(hero1=(A,(680,255,330,-.4)),hero2=(Bm,(505,150,260,-.3)),smile=(Bm,(867,547,130,0)),wow=(Bm,(1048,550,140,0)),wink=(Bm,(1250,545,150,-.2)),side=(Bm,(1450,545,150,0)),front=(Bm,(911,75,75,0)),walk=(Bm,(420,663,60,0)))
U=lambda f:np.array(Image.open(CSR+f+'.png').convert('RGB'))
N1,N2,N3,N4=U('chinh-dien'),U('ba-phan-tu'),U('nghieng'),U('toan-than')
REFS.update(f1=(N1,(575,300,330,-.05)),tq=(N2,(548,220,260,0)),prof=(N3,(620,270,300,0)),fb=(N4,(556,145,150,0)))
