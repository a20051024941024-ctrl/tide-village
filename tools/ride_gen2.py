import json,numpy as np,cv2,random,math
from ortho import X0,Y0,XW,YW
from shapely.geometry import Polygon,Point,LineString
from shapely.strtree import STRtree
d=json.load(open('out/data.json')); b2=json.load(open('bld2.json'))
O=cv2.imread('ortho.jpg'); OH,OW=O.shape[:2]
rnd=random.Random(7)
P2=[Polygon(b['p']).buffer(0) for b in b2]; tr=STRtree(P2)
# OSM 有、分棟建物框沒有的也留下
for b in d['bld']:
  pg=Polygon(b['p']).buffer(0)
  if pg.is_valid and not any(P2[k].intersects(pg) for k in tr.query(pg)):
    b2.append({'p':b['p'],'a':round(pg.area),'c':'#b8b2a8','d':5,'f':b['f']})
def hexrgb(h): return [int(h[i:i+2],16) for i in (1,3,5)]
for i,b in enumerate(b2):
  if 'f' in b: continue
  a=b['a']; dn=b['d']; r,g,bb=hexrgb(b['c']); blue=bb>r+15; r0=rnd.random()
  if a>900 and dn<25: f=-1              # 工廠：一層 8 公尺
  elif a>900: f=4 if r0<.6 else 5
  elif dn>=25 and a<260: f=3 if r0<.45 else 4 if r0<.9 else 5
  elif dn>=12: f=2 if r0<.4 else 3 if r0<.85 else 4
  elif a<45: f=0                        # 小倉庫、雞舍：一層矮的
  else: f=1 if r0<.55 else 2 if r0<.92 else 3
  if blue and a>300 and f>0 and dn<25: f=-1
  b['f']=f
# 樹：照空拍照找出「樹」的地方（綠、暗、紋理多）
from ortho import mosaic,remap
LM,lmx,lmy=mosaic('lu2',16,'png',True)
fm=((LM[...,3]>100)).astype(np.uint8)*255
tree=remap(fm,lmx,lmy,16,OW,OH,cv2.INTER_NEAREST)>0
tree=tree.astype(np.uint8)
cv2.imwrite('treemask.png',tree*255)
# 路和房子的地方不要種
occ=np.zeros((OH,OW),np.uint8)
S=lambda x,y:((x-X0)/XW*OW,(1-(y-Y0)/YW)*OH)
for b in b2: cv2.fillPoly(occ,[np.array([S(*q) for q in b['p']],np.int32)],1)
for r in d['roads']:
  pts=np.array([S(*q) for q in r['p']],np.int32); cv2.polylines(occ,[pts],False,1,max(1,int((r['w']+3)/XW*OW)))
trees=[]
step=4.2
for y in np.arange(Y0+2,Y0+YW-2,step):
  for x in np.arange(X0+2,X0+XW-2,step):
    jx=x+rnd.uniform(-2,2); jy=y+rnd.uniform(-2,2); u,v=S(jx,jy); u=int(u); v=int(v)
    if 0<=u<OW and 0<=v<OH and tree[v,u] and not occ[v,u]:
      c=O[v,u]; trees.append([round(jx,1),round(jy,1),int(c[2]),int(c[1]),int(c[0])])
print('trees',len(trees))
if len(trees)>20000: rnd.shuffle(trees); trees=trees[:20000]
d['bld']=[]; d['b2']=b2; d['tree']=trees
json.dump(d,open('out/data.json','w'),ensure_ascii=False,separators=(',',':'))
import collections; print(len(b2),collections.Counter(b['f'] for b in b2))
cv2.imwrite('out/ground.jpg',O,[cv2.IMWRITE_JPEG_QUALITY,80])
cv2.imwrite('out/mini.jpg',cv2.resize(O,(800,round(800*OH/OW)),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,80])
