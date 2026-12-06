import numpy as np,cv2
from ortho import mosaic
T=np.load('wm_tmpl.npy')
M,mx,my=mosaic('ph18',18,'jpg',False); H,W=M.shape[:2]
G=cv2.cvtColor(M,cv2.COLOR_BGR2GRAY).astype(np.float32); HP=G-cv2.GaussianBlur(G,(0,0),4)
best=None
for sc in (1.5,1.6,1.7,1.8,1.9,2.0):
  T2=cv2.resize(T,None,fx=sc,fy=sc); R=cv2.matchTemplate(HP,T2,cv2.TM_CCOEFF_NORMED)
  # 用格子間距把分數疊起來，找相位
  SX,SY=155.124*2,112.239*2
  acc=np.zeros((int(SY)+1,int(SX)+1),np.float32); cnt=np.zeros_like(acc)
  ys,xs=np.mgrid[0:R.shape[0]:2,0:R.shape[1]:2]
  px=(xs%SX).astype(int); py=(ys%SY).astype(int)
  np.add.at(acc,(py.ravel(),px.ravel()),R[ys,xs].ravel()); np.add.at(cnt,(py.ravel(),px.ravel()),1)
  a=acc/np.maximum(cnt,1); y,x=np.unravel_index(np.argmax(a),a.shape)
  print(sc,a.max(),x,y)
  if best is None or a.max()>best[0]: best=(a.max(),sc,x,y)
print('best',best)
_,sc,ph_x,ph_y=best; SX,SY=155.124*2,112.239*2
T2=cv2.resize(T,None,fx=sc,fy=sc); th,tw=T2.shape
# 平均出 z18 的浮水印
acc=np.zeros((th,tw),np.float32); n=0; pos=[]
for jj in range(0,int(H/SY)+2):
  for ii in range(0,int(W/SX)+2):
    xi=int(round(ph_x+ii*SX)); yi=int(round(ph_y+jj*SY)); pos.append((xi,yi))
    if xi+tw<W and yi+th<H: acc+=HP[yi:yi+th,xi:xi+tw]; n+=1
acc/=n; cv2.imwrite('wm18_avg.png',cv2.resize(np.clip(acc*12+128,0,255).astype(np.uint8),None,fx=4,fy=4,interpolation=0))
tm=(acc>acc.max()*0.22).astype(np.uint8); tm=cv2.dilate(tm,np.ones((5,5),np.uint8))
mask=np.zeros((H,W),np.uint8)
for xi,yi in pos:
  for dx,dy in ((0,0),):
    a0,b0=max(0,yi),max(0,xi); a1,b1=min(H,yi+th),min(W,xi+tw)
    if a1>a0 and b1>b0: mask[a0:a1,b0:b1]|=tm[a0-yi:a1-yi,b0-xi:b1-xi]
M=cv2.inpaint(M,mask,4,cv2.INPAINT_TELEA)
cv2.imwrite('m18_clean.png',M); np.save('m18_origin.npy',np.array([mx,my]))
cv2.imwrite('m18_chk.jpg',M[3000:3500,3000:3600])
