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
# 每棟房子的方向盒（最小外接矩形）：中心、長邊長、短邊長、長邊方向角、正面朝哪邊（靠路那邊）
from shapely.geometry import Point
roadsL=[LineString([loc(*p) for p in w['p']]) for w in d['ways'] if w['t'].get('highway') and len(w['p'])>1]
from shapely.strtree import STRtree
rt=STRtree(roadsL)
for b in B:
    pg=Polygon(b['p']); r=pg.minimum_rotated_rectangle; c=list(r.exterior.coords)[:4]
    e0=(c[1][0]-c[0][0],c[1][1]-c[0][1]); e1=(c[2][0]-c[1][0],c[2][1]-c[1][1]); l0=math.hypot(*e0); l1=math.hypot(*e1)
    if l1>l0: e0,e1,l0,l1=e1,e0,l1,l0
    ang=math.atan2(e0[1],e0[0]); cx,cz=r.centroid.x,r.centroid.y; nx,nz=-math.sin(ang),math.cos(ang)
    best=None
    for sgn in (1,-1):
        q=Point(cx+nx*sgn*(l1/2+6),cz+nz*sgn*(l1/2+6)); i=rt.nearest(q); dd=roadsL[i].distance(q)
        if best is None or dd<best[0]: best=(dd,sgn)
    b['obb']=[round(cx,1),round(cz,1),round(l0,1),round(l1,1),round(ang,4),best[1]]
    # 切成一間一間（沿長邊每 7～9 公尺一刀），彎的房子每一間跟著彎
    tx,tz=math.cos(ang),math.sin(ang); n=max(1,round(l0/8)); seg=l0/n; U=[]
    for i in range(n):
        a0=-l0/2+i*seg-0.01; a1=a0+seg+0.02
        sl=Polygon([(cx+tx*a0+nx*400,cz+tz*a0+nz*400),(cx+tx*a1+nx*400,cz+tz*a1+nz*400),(cx+tx*a1-nx*400,cz+tz*a1-nz*400),(cx+tx*a0-nx*400,cz+tz*a0-nz*400)])
        pc=pg.intersection(sl)
        for q in ([pc] if pc.geom_type=='Polygon' else [x for x in getattr(pc,'geoms',[]) if x.geom_type=='Polygon']):
            if q.area<12: continue
            rr=q.minimum_rotated_rectangle; cc=list(rr.exterior.coords)[:4]; f0=(cc[1][0]-cc[0][0],cc[1][1]-cc[0][1]); f1=(cc[2][0]-cc[1][0],cc[2][1]-cc[1][1])
            # 跟切的方向比較接近的那條邊當「寬」
            if abs(f0[0]*tx+f0[1]*tz)/max(1e-6,math.hypot(*f0)) < abs(f1[0]*tx+f1[1]*tz)/max(1e-6,math.hypot(*f1)): f0,f1=f1,f0
            ua=math.atan2(f0[1],f0[0])
            if f0[0]*tx+f0[1]*tz<0: ua+=math.pi
            U.append([round(rr.centroid.x,2),round(rr.centroid.y,2),round(math.hypot(*f0),2),round(math.hypot(*f1),2),round(ua,4)])
    b['u']=U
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
# 鋪面：沿著水邊 9 公尺寬的岸（地磚），其他空地是草地；樹：草地上離房子和路遠一點的地方
water=sea.union(harbor)
quay=land.intersection(water.buffer(9)).buffer(0)
blds=unary_union([Polygon(b['p']).buffer(3) for b in B])
rds=unary_union([LineString(r['p']).buffer(r['w']/2+3) for r in R])
out['quay']=polys(quay.simplify(0.3))
grass=land.difference(quay).difference(blds).difference(rds).difference(strip.buffer(2)).buffer(-1)
import random; random.seed(3); T=[]
minx,minz,maxx,maxz=grass.bounds
for gx in range(int(minx),int(maxx),13):
    for gz in range(int(minz),int(maxz),13):
        x=gx+random.uniform(-4,4); z=gz+random.uniform(-4,4)
        if grass.contains(Point(x,z)) and random.random()<0.55: T.append([round(x,1),round(z,1),round(random.uniform(0.8,1.3),2)])
out['trees']=T
json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False,separators=(',',':'))
print('land',len(out['land']),'pts',sum(len(p['o']) for p in out['land']),'holes',sum(len(p['h']) for p in out['land']),'bld',len(B),'roads',len(R),'piers',len(out['piers']))
