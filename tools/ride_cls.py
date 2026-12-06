# 每 2 公尺一格：1 = 草地／田（可以長草），0 = 其他
import numpy as np,cv2,json
from ortho import X0,Y0,XW,YW
O=cv2.imread('ortho.jpg').astype(np.float32); OH,OW=O.shape[:2]
d=json.load(open('out/data.json'))
B,G,R=O[...,0],O[...,1],O[...,2]; exg=2*G-R-B
veg=(exg>7).astype(np.uint8)
occ=np.zeros((OH,OW),np.uint8)
S=lambda x,y:((x-X0)/XW*OW,(1-(y-Y0)/YW)*OH)
for b in d['b2']: cv2.fillPoly(occ,[np.array([S(*q) for q in b['p']],np.int32)],1)
for r in d['roads']: cv2.polylines(occ,[np.array([S(*q) for q in r['p']],np.int32)],False,1,max(1,int((r['w']+2)/XW*OW)))
tm=cv2.imread('treemask.png',0)>0
veg[(occ>0)|tm]=0
CW,CH=int(XW/2),int(YW/2)
c=cv2.resize(veg*255,(CW,CH),interpolation=cv2.INTER_AREA)
c=(c>110).astype(np.uint8)*255
cv2.imwrite('/home/claude/tide-village/ride/assets/cls.png',c,[cv2.IMWRITE_PNG_COMPRESSION,9])
print(c.shape,(c>0).mean())
