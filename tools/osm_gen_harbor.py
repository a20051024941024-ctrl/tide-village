# 從 OSM 產生淡水第 1 區（漁人碼頭）的資料：本地座標 px 往西、pz 往北（公尺），原點 = city.json 的 earth
import json, math, sys
from shapely.geometry import Polygon, LineString, box as sbox, mapping
from shapely.ops import unary_union
d=json.load(open('tamsui.json')); clat,clon=25.1834,121.4108
kx=math.cos(math.radians(clat))*111320; ky=110540
loc=lambda la,lo:(round(-(lo-clon)*kx,2),round((la-clat)*ky,2))
W={w['id']:w for w in d['ways']}
P=lambda i:[loc(*p) for p in W[i]['p']]
X0,X1,Z0,Z1=-820,620,-280,340
area=sbox(X0,Z0,X1,Z1)
harbor=Polygon(P('126868437')).buffer(0)
bw=unary_union([Polygon(P(i)).buffer(0) for i in ('1116564297','1116564282')])
strip=Polygon(P('293387026')).buffer(0)
# 南邊和西邊的海：沿著木棧道外緣、防波堤外緣、西北防波堤外緣（海岸線）
shore=[(-900,-262),(-700,-238),(-560,-220),(-467,-213),(-336,-195),(-301,-191),(-232.7,-182.5),(-9.1,-145.4),(16.2,-147.4),(32.3,-140.3),(98.8,-132.3),(107.9,-126.8),(120.9,-128.1),(139.3,-121.4),(276.2,-97.1),(379.1,-80.2),(406.3,-78.2),(458.4,-71.6),(489.4,-79),(500.3,-84.8),(513.5,-89.3),(522.9,-88.2),(532.6,-79.1),(532.5,-70),(523.3,-56.2),(568.4,-6.3),(577.1,-1.1),(583,7.9),(583.5,17.5),(570.4,29.9),(475.3,58.7),(368.2,235.8),(372.8,316.5),(365.8,364.8),(900,364.8)]
sea=Polygon(shore+[(900,-700),(-900,-700)]).buffer(0)
land=area.difference(sea).difference(harbor)
land=unary_union([land, bw.intersection(area), strip]).buffer(0.01).buffer(-0.01)
land=land.simplify(0.3)
def polys(g):
    gs=[g] if g.geom_type=='Polygon' else list(g.geoms)
    out=[]
    for p in gs:
        if p.area<4: continue
        out.append({'o':[list(map(lambda v:round(v,1),c)) for c in p.exterior.coords[:-1]],'h':[[list(map(lambda v:round(v,1),c)) for c in r.coords[:-1]] for r in p.interiors]})
    return out
out={'bounds':[X0,X1,Z0,Z1],'land':polys(land),'strip':polys(strip),'breakwater':polys(bw.intersection(area))}
# 建築
B=[]
for w in d['ways']:
    t=w['t']
    if 'building' not in t or w['id']=='293387026': continue
    pts=[loc(*p) for p in w['p']]
    if len(pts)<4: continue
    pg=Polygon(pts).buffer(0)
    if pg.is_empty or not area.contains(pg.centroid) or pg.area<12: continue
    if pg.intersects(harbor.buffer(-1)) or pg.intersects(sea): pg=pg.difference(sea).difference(harbor)
    if pg.is_empty or pg.area<12: continue
    lv=t.get('building:levels',''); lv=int(lv) if lv.isdigit() else None
    for p in polys(pg.simplify(0.4)): B.append({'p':p['o'],'lv':lv,'k':t.get('building'),'n':t.get('name'),'id':w['id']})
out['buildings']=B
# 路
R=[]
WID={'primary':10,'secondary':9,'tertiary':8,'residential':6,'unclassified':6,'service':4.5,'living_street':6,'pedestrian':5,'footway':2.5,'cycleway':3,'path':2,'steps':2.5}
for w in d['ways']:
    t=w['t']; h=t.get('highway')
    if h not in WID or t.get('bridge'): continue
    ls=LineString([loc(*p) for p in w['p']]).intersection(area.difference(sea).difference(harbor))
    if ls.is_empty: continue
    for g in ([ls] if ls.geom_type=='LineString' else [x for x in getattr(ls,'geoms',[]) if x.geom_type=='LineString']):
        if g.length<3: continue
        R.append({'w':WID[h],'k':h,'p':[list(map(lambda v:round(v,1),c)) for c in g.simplify(0.4).coords]})
out['roads']=R
# 浮動碼頭的指（遊艇碼頭）
out['piers']=[[list(c) for c in LineString(P(w['id'])).coords] for w in d['ways'] if w['t'].get('man_made')=='pier' and w['t'].get('area')!='yes' and all(area.contains(Polygon([(0,0),(1,0),(1,1)]).centroid) for _ in [0]) and harbor.buffer(2).contains(LineString(P(w['id'])).centroid)]
out['bridge']={'a':[12.5,-106.0],'b':[-12.8,39.6],'stepsTo':[13.9,-118.4]}
out['tower']=[-534.0,-182.5]
out['hotel']='290473808'
json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False,separators=(',',':'))
print('land',len(out['land']),'pts',sum(len(p['o']) for p in out['land']),'holes',sum(len(p['h']) for p in out['land']),'bld',len(B),'roads',len(R),'piers',len(out['piers']))
