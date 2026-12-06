# 每棟房子找「面向馬路」的那一面：fe = 邊的編號，fd = 離馬路幾公尺
import json,math
from shapely.geometry import LineString,Point
from shapely.strtree import STRtree
p='/home/claude/tide-village/ride/data.json'; d=json.load(open(p))
L=[LineString(r['p']) for r in d['roads'] if r['k'] not in ('trunk','trunk_link','footway','steps','path','cycleway') and not (r['b'] and r['l']>=1)]
tr=STRtree(L); cnt=0
for b in d['b2']:
  pts=b['p']; best=None
  for k in range(len(pts)):
    a=pts[k]; c=pts[(k+1)%len(pts)]; el=math.dist(a,c)
    if el<2.5: continue
    m=Point((a[0]+c[0])/2,(a[1]+c[1])/2)
    near=tr.query(m.buffer(14))
    if len(near)==0: continue
    dd=min(L[i].distance(m) for i in near)
    if best is None or dd<best[1]: best=(k,dd)
  if best and best[1]<12: b['fe']=best[0]; b['fd']=round(best[1],1); cnt+=1
  else: b.pop('fe',None)
json.dump(d,open(p,'w'),ensure_ascii=False,separators=(',',':'))
print('front edges',cnt,'of',len(d['b2']))
