import numpy as np,cv2
from ortho import *
pk=np.load('peaks.npy'); pk=pk[pk[:,0]>0.55]
x0,y0=1660,1643
i=np.round((pk[:,1]-x0)/155.1); j=np.round((pk[:,2]-y0)/112.3)
ok=(np.abs(pk[:,1]-x0-i*155.1)<3)&(np.abs(pk[:,2]-y0-j*112.3)<3)
A=np.c_[i[ok],np.ones(ok.sum())]; sx=np.linalg.lstsq(A,pk[ok,1],rcond=None)[0]
A=np.c_[j[ok],np.ones(ok.sum())]; sy=np.linalg.lstsq(A,pk[ok,2],rcond=None)[0]
print('fit',ok.sum(),sx,sy)
M,mx,my=mosaic('ph',17,'jpg',False); H,W=M.shape[:2]
G=cv2.cvtColor(M,cv2.COLOR_BGR2GRAY).astype(np.float32); HP=G-cv2.GaussianBlur(G,(0,0),2.5)
th,tw=20,62
acc=np.zeros((th,tw),np.float32); n=0; pos=[]
for jj in range(-30,40):
  for ii in range(-20,30):
    x=sx[0]*ii+sx[1]-4; y=sy[0]*jj+sy[1]-2
    pos.append((x,y))
    xi,yi=int(round(x)),int(round(y))
    if 0<=xi and xi+tw<W and 0<=yi and yi+th<H: acc+=HP[yi:yi+th,xi:xi+tw]; n+=1
acc/=n; print('avg n',n, acc.max())
cv2.imwrite('wm_avg.png',cv2.resize(np.clip(acc*20+128,0,255).astype(np.uint8),None,fx=8,fy=8,interpolation=0))
tm=(acc>acc.max()*0.25).astype(np.uint8); tm=cv2.dilate(tm,np.ones((3,3),np.uint8))
mask=np.zeros((H,W),np.uint8)
for x,y in pos:
  xi,yi=int(round(x)),int(round(y))
  a0,b0=max(0,yi),max(0,xi); a1,b1=min(H,yi+th),min(W,xi+tw)
  if a1>a0 and b1>b0: mask[a0:a1,b0:b1]|=tm[a0-yi:a1-yi,b0-xi:b1-xi]
M=cv2.inpaint(M,mask,3,cv2.INPAINT_TELEA)
OW=4096; OH=round(4096*YW/XW)
O=remap(M,mx,my,17,OW,OH,cv2.INTER_LINEAR)
cv2.imwrite('ortho.jpg',O,[cv2.IMWRITE_JPEG_QUALITY,82])
cv2.imwrite('ortho_zoom.jpg',O[1750:2050,1350:1750]); cv2.imwrite('ortho_zoom2.jpg',O[600:900,2600:3000])
