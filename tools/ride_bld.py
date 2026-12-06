import numpy as np,cv2,json,math
from ortho import *
B,mx,my=mosaic('bx',18,'png',True)
A=(B[:,:,3]>0).astype(np.uint8)
O=cv2.imread('ortho.jpg'); OH,OW=O.shape[:2]
def extract(IT):
  L=cv2.dilate(A,np.ones((3,3),np.uint8),iterations=IT)   # 把虛線接起來
  H,W=L.shape
  ff=L.copy(); m=np.zeros((H+2,W+2),np.uint8)
  inside=(L==0).astype(np.uint8)
  n,lab,stats,_=cv2.connectedComponentsWithStats(inside,connectivity=4)
  # 碰到邊界的、面積超大的（外面那一大片）丟掉
  O=cv2.imread('ortho.jpg'); OH,OW=O.shape[:2]
  z=18; nn=2**z
  def toLocal(px,py):
    lon=(mx+px/256)/nn*360-180; lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*(my+py/256)/nn))))
    return (lon-LON0)*KX,(lat-LAT0)*KY
  mpp=0.54
  out=[]
  for i in range(1,n):
    x,y,w,h,a=stats[i]
    if a*mpp*mpp<10 or a*mpp*mpp>25000: continue
    if x==0 or y==0 or x+w>=W or y+h>=H: continue
    comp=(lab[y:y+h,x:x+w]==i).astype(np.uint8)
    comp=cv2.copyMakeBorder(comp,3,3,3,3,cv2.BORDER_CONSTANT,0)
    comp=cv2.dilate(comp,np.ones((3,3),np.uint8),iterations=IT)  # 長回去到牆的位置
    cs,_=cv2.findContours(comp,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    c=max(cs,key=cv2.contourArea); c=cv2.approxPolyDP(c,1.2,True)
    if len(c)<3: continue
    pts=[toLocal(x+p[0][0]-3+.5,y+p[0][1]-3+.5) for p in c]
    if not all(X0<p[0]<X0+XW and Y0<p[1]<Y0+YW for p in pts): continue
    ar=abs(sum(pts[k][0]*pts[(k+1)%len(pts)][1]-pts[(k+1)%len(pts)][0]*pts[k][1] for k in range(len(pts)))/2)
    if ar<10: continue
    # 屋頂顏色：空拍照裡這塊的中間值
    cx=sum(p[0] for p in pts)/len(pts); cy=sum(p[1] for p in pts)/len(pts)
    poly=np.array([[(p[0]-X0)/XW*OW,(1-(p[1]-Y0)/YW)*OH] for p in pts],np.int32)
    mk=np.zeros((OH,OW),np.uint8); 
    x0,y0=poly.min(0); x1,y1=poly.max(0)
    sub=np.zeros((y1-y0+3,x1-x0+3),np.uint8); cv2.fillPoly(sub,[poly-[x0-1,y0-1]],1); sub=cv2.erode(sub,np.ones((3,3),np.uint8)) if sub.sum()>30 else sub
    px=O[y0-1:y1+2,x0-1:x1+2][sub[:O[y0-1:y1+2,x0-1:x1+2].shape[0],:O[y0-1:y1+2,x0-1:x1+2].shape[1]]>0]
    col=np.median(px,axis=0) if len(px) else np.array([170,170,170])
    out.append({'p':[[round(p[0],1),round(p[1],1)] for p in pts],'a':round(ar),'c':'#%02x%02x%02x'%(int(col[2]),int(col[1]),int(col[0]))})
  
  return out

from shapely.geometry import Polygon
from shapely.strtree import STRtree
o1=extract(1); o2=extract(2)
P1=[Polygon(b['p']).buffer(0) for b in o1]; tr=STRtree(P1)
out=list(o1)
for b in o2:
  pg=Polygon(b['p']).buffer(0)
  if not pg.is_valid or pg.area<10: continue
  if any(P1[k].intersects(pg) and P1[k].intersection(pg).area>pg.area*0.15 for k in tr.query(pg)): continue
  out.append(b)
print('buildings',len(o1),'+',len(out)-len(o1))
# 密度：附近 60 公尺有幾棟
cs=np.array([[sum(p[0] for p in b['p'])/len(b['p']),sum(p[1] for p in b['p'])/len(b['p'])] for b in out])
from scipy.spatial import cKDTree
tr=cKDTree(cs); cnt=[len(tr.query_ball_point(c,60)) for c in cs]
for b,k in zip(out,cnt): b['d']=k
json.dump(out,open('bld2.json','w'),separators=(',',':'))
import collections; print(collections.Counter(min(b['d']//10,9) for b in out))
