# 紅毛港一帶：OSM + 地形 → ride/data.json + ride/h.bin
import json, math, glob, sys, struct
import numpy as np
from PIL import Image
from shapely.geometry import LineString, Polygon, box, Point
from shapely.ops import polygonize, unary_union, linemerge
from shapely import prepared

OUT = sys.argv[1]
LAT0, LON0 = 24.912, 120.975
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110570
def P(lat, lon): return ((lon - LON0) * KX, (lat - LAT0) * KY)   # x 往東, y 往北（公尺）
BB = (P(24.896, 120.955), P(24.928, 120.995))
X0, Y0 = BB[0]; X1, Y1 = BB[1]
print('範圍', round(X0), round(Y0), round(X1), round(Y1))

d = json.load(open('raw.json'))
N = d['nodes']; W = d['ways']
def pts(nd): return [P(N[i][0], N[i][1]) for i in nd if i in N]

# ---------- 地形 ----------
def tile_xy(lat, lon, z):
    n = 2 ** z; x = (lon + 180) / 360 * n; y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n; return x, y
tiles = {}
for f in glob.glob('dem/14_*.png'):
    _, x, y = f[4:-4].split('_'); a = np.asarray(Image.open(f).convert('RGB')).astype(np.float64)
    tiles[(int(x), int(y))] = a[:, :, 0] * 256 + a[:, :, 1] + a[:, :, 2] / 256 - 32768
def dem(lat, lon):
    x, y = tile_xy(lat, lon, 14); tx, ty = int(x), int(y); px = (x - tx) * 256 - .5; py = (y - ty) * 256 - .5
    def g(i, j):
        TX, TY = tx, ty
        if i < 0: TX -= 1; i += 256
        if i > 255: TX += 1; i -= 256
        if j < 0: TY -= 1; j += 256
        if j > 255: TY += 1; j -= 256
        return tiles[(TX, TY)][j, i]
    i0, j0 = math.floor(px), math.floor(py); fx, fy = px - i0, py - j0
    return (g(i0, j0) * (1 - fx) + g(i0 + 1, j0) * fx) * (1 - fy) + (g(i0, j0 + 1) * (1 - fx) + g(i0 + 1, j0 + 1) * fx) * fy

G = 8  # 每格 8 公尺
NX = int((X1 - X0) / G) + 1; NY = int((Y1 - Y0) / G) + 1
H = np.zeros((NY, NX))
for j in range(NY):
    for i in range(NX):
        x = X0 + i * G; y = Y0 + j * G
        H[j, i] = dem(LAT0 + y / KY, LON0 + x / KX)
print('格子', NX, NY, '高度', H.min().round(1), H.max().round(1))

# ---------- 海岸線 → 陸地 ----------
coast = [LineString(pts(nd)) for i, (nd, t) in W.items() if t.get('natural') == 'coastline']
cm = linemerge(unary_union(coast))
area = box(X0 - 600, Y0 - 600, X1 + 600, Y1 + 600)
polys = list(polygonize(unary_union([cm, area.exterior])))
# 海在西邊：陸地是含有最東邊中點的那塊
land = [p for p in polys if p.contains(Point(X1, (Y0 + Y1) / 2))]
land = unary_union(land)
print('陸地面積 km2', round(land.area / 1e6, 2))
landP = prepared.prep(land)

# 水面（河、池塘、漁港）
waters = []
for i, (nd, t) in W.items():
    if (t.get('natural') == 'water' or t.get('waterway') == 'riverbank' or t.get('leisure') == 'marina') and len(nd) > 3 and nd[0] == nd[-1]:
        pg = Polygon(pts(nd)).buffer(0)
        if pg.area > 30: waters.append((pg, t.get('water', 'pond')))
for rid, t, mem in d['rels']:
    if t.get('type') == 'multipolygon' and t.get('natural') == 'water':
        outer = [LineString(pts(W[r][0])) for ty, r, ro in mem if ty == 'way' and ro == 'outer' and r in W]
        inner = [LineString(pts(W[r][0])) for ty, r, ro in mem if ty == 'way' and ro == 'inner' and r in W]
        po = unary_union(list(polygonize(unary_union(outer)))) if outer else None
        if po and not po.is_empty:
            pi = unary_union(list(polygonize(unary_union(inner)))) if inner else None
            if pi and not pi.is_empty: po = po.difference(pi)
            waters.append((po, t.get('water', 'river')))
waterU = unary_union([w for w, _ in waters]).intersection(land) if waters else None
waterP = prepared.prep(waterU) if waterU else None
print('水面塊數', len(waters))

# 地形修整：海面以下、陸地最少 0.6 公尺、水面挖下去
for j in range(NY):
    for i in range(NX):
        pt = Point(X0 + i * G, Y0 + j * G)
        if not landP.contains(pt):
            dd = land.distance(pt); H[j, i] = min(H[j, i], -0.6 - dd * 0.05)
        elif waterP and waterP.contains(pt):
            H[j, i] = -1.2
        else:
            H[j, i] = max(H[j, i], 0.9 + min(land.exterior.distance(pt) if land.geom_type == 'Polygon' else 3, 6) * 0.15)
# 平滑一點（DEM 有雜訊）
from numpy import pad
for _ in range(2):
    Hp = pad(H, 1, mode='edge'); H2 = (Hp[1:-1, 1:-1] * 4 + Hp[:-2, 1:-1] + Hp[2:, 1:-1] + Hp[1:-1, :-2] + Hp[1:-1, 2:]) / 8
    keep = H < -1  # 水和海不平滑
    H = np.where(keep, H, H2)

def hAt(x, y):
    fx = (x - X0) / G; fy = (y - Y0) / G
    i = min(max(int(fx), 0), NX - 2); j = min(max(int(fy), 0), NY - 2); a = fx - i; b = fy - j
    return (H[j, i] * (1 - a) + H[j, i + 1] * a) * (1 - b) + (H[j + 1, i] * (1 - a) + H[j + 1, i + 1] * a) * b

# ---------- 路 ----------
WID = {'trunk': 11, 'primary': 10, 'primary_link': 6, 'trunk_link': 6, 'tertiary': 7.5, 'tertiary_link': 5,
       'secondary': 8, 'unclassified': 5, 'residential': 5, 'service': 3.6, 'track': 3, 'cycleway': 2.4, 'pedestrian': 4}
roads = []
inside = box(X0, Y0, X1, Y1)
for i, (nd, t) in W.items():
    hw = t.get('highway')
    if hw not in WID: continue
    if t.get('area') == 'yes': continue
    p = pts(nd)
    if len(p) < 2: continue
    ls = LineString(p)
    if not ls.intersects(inside.buffer(200)): continue
    br = 1 if t.get('bridge') in ('yes', 'viaduct') else 0
    lay = int(t.get('layer', '0') or 0) if t.get('layer', '0').lstrip('-').isdigit() else 0
    w = WID[hw]
    if hw in ('trunk',) and t.get('oneway') != 'yes' and 'lanes' in t: w = 3.5 * int(t['lanes']) if t['lanes'].isdigit() else w
    nm = t.get('name', ''); ref = t.get('ref', '')
    roads.append({'k': hw, 'n': nm, 'r': ref, 'w': w, 'b': br, 'l': lay, 'tn': 1 if t.get('tunnel') else 0,
                  'p': [[round(x, 1), round(y, 1)] for x, y in p], 'id': i, 'nd': nd})

# 道路高度：沿線取地形，再平滑；橋：兩端高度直線，最少水面上 4 公尺；高架（台61）layer 1 → 10 公尺，layer 2 → 15 公尺
def prof(r):
    p = r['p']; hs = [hAt(x, y) for x, y in p]
    if r['k'] == 'trunk' or (r['k'] == 'trunk_link'):
        base = [max(h, 0.6) for h in hs]
        if r['b']:
            add = 9 if r['l'] <= 1 else 14
            return [b + add for b in base]
        return [max(h, 1.2) + 0.3 for h in hs]
    if r['b']:
        a, b = max(hs[0], 1.5), max(hs[-1], 1.5)
        L = [0]
        for k in range(1, len(p)): L.append(L[-1] + math.dist(p[k], p[k - 1]))
        T = L[-1] or 1
        out = []
        for k in range(len(p)):
            s = L[k] / T; base = a * (1 - s) + b * s
            lift = 2.5 * math.sin(math.pi * s) if T > 30 else 0
            out.append(max(base + lift, 2.2 if r['l'] >= 1 else base))
        return out
    return [max(h, 0.7) + 0.05 for h in hs]
for r in roads: r['h'] = [round(v, 2) for v in prof(r)]

# 把地形壓到路面下面一點（不是橋、不是高架的路）
RM = np.zeros(H.shape, dtype=np.uint8)
for r in roads:
    if r['b'] or r['tn']: continue
    if r['k'] in ('trunk', 'trunk_link') and r['l'] >= 1: continue
    p = r['p']; hw = r['w'] / 2 + 3
    for k in range(len(p) - 1):
        (ax, ay), (bx, by) = p[k], p[k + 1]; ha, hb = r['h'][k], r['h'][k + 1]
        L = math.dist(p[k], p[k + 1]) or 1
        steps = int(L / 3) + 1
        for s in range(steps + 1):
            f = s / steps; x = ax + (bx - ax) * f; y = ay + (by - ay) * f; hh = ha + (hb - ha) * f - 0.12
            i0 = int((x - hw - X0) / G); i1 = int((x + hw - X0) / G) + 1; j0 = int((y - hw - Y0) / G); j1 = int((y + hw - Y0) / G) + 1
            for j in range(max(j0, 0), min(j1, NY - 1) + 1):
                for i in range(max(i0, 0), min(i1, NX - 1) + 1):
                    gx = X0 + i * G; gy = Y0 + j * G
                    dd = math.hypot(gx - x, gy - y)
                    if H[j, i] <= -1: continue
                    if dd < r['w'] / 2 + G * 0.75:
                        H[j, i] = min(H[j, i], hh - 0.25) if RM[j, i] else hh - 0.25; RM[j, i] = 1
                    elif dd < r['w'] / 2 + G * 2 and not RM[j, i]:
                        t2 = (dd - r['w'] / 2 - G * 0.75) / (G * 1.25)
                        H[j, i] = H[j, i] * t2 + hh * (1 - t2)

# ---------- 紅綠燈：把很近的燈合成一個路口，找出兩個方向 ----------
sig = [(k, P(v[0], v[1])) for k, v in N.items() if v[2].get('highway') == 'traffic_signals']
node2roads = {}
for ri, r in enumerate(roads):
    for k, n in enumerate(r['nd']): node2roads.setdefault(n, []).append((ri, k))
groups = []
for k, (x, y) in sig:
    if not (X0 - 50 < x < X1 + 50 and Y0 - 50 < y < Y1 + 50): continue
    for g in groups:
        if math.dist(g['c'], (x, y)) < 40: g['m'].append((k, x, y)); g['c'] = (sum(a[1] for a in g['m']) / len(g['m']), sum(a[2] for a in g['m']) / len(g['m'])); break
    else: groups.append({'c': (x, y), 'm': [(k, x, y)]})
sigs = []
for gi, g in enumerate(groups):
    angs = []
    for k, x, y in g['m']:
        for ri, idx in node2roads.get(k, []):
            r = roads[ri]
            if r['k'] in ('footway', 'cycleway', 'service', 'pedestrian'): continue
            p = r['p']
            a = p[max(idx - 1, 0)]; b = p[min(idx + 1, len(p) - 1)]
            ang = math.atan2(b[1] - a[1], b[0] - a[0]) % math.pi
            angs.append(ang)
    ax = angs[0] if angs else 0
    cx, cy = g['c']
    sigs.append({'x': round(cx, 1), 'y': round(cy, 1), 'a': round(ax, 3), 'h': round(hAt(cx, cy), 2), 'o': (gi * 17) % 60})
print('紅綠燈路口', len(sigs))

# ---------- 房子 ----------
blds = []
for i, (nd, t) in W.items():
    if 'building' not in t or len(nd) < 4: continue
    p = pts(nd)
    if p[0] == p[-1]: p = p[:-1]
    pg = Polygon(p)
    if not pg.is_valid or pg.area < 8: continue
    c = pg.centroid
    if not inside.contains(c): continue
    lv = t.get('building:levels', '')
    lv = int(float(lv)) if lv.replace('.', '').isdigit() else (2 if pg.area < 150 else 3 if pg.area < 600 else 1)
    kind = t.get('building')
    blds.append({'p': [[round(x, 1), round(y, 1)] for x, y in p], 'f': lv, 'k': kind, 'h': round(min(hAt(x, y) for x, y in p), 2)})
print('房子', len(blds))

# ---------- 土地 ----------
LU = {'farmland': 'farm', 'allotments': 'farm', 'grass': 'grass', 'forest': 'wood', 'industrial': 'ind', 'residential': 'res',
      'cemetery': 'cem', 'construction': 'ind', 'brownfield': 'grass', 'military': 'grass', 'quarry': 'sand', 'religious': 'res'}
lus = []
def addlu(pg, k):
    pg = pg.intersection(inside)
    if pg.is_empty: return
    for g in (pg.geoms if hasattr(pg, 'geoms') else [pg]):
        if g.geom_type != 'Polygon' or g.area < 40: continue
        g = g.simplify(1.5)
        lus.append({'k': k, 'p': [[round(x, 1), round(y, 1)] for x, y in list(g.exterior.coords)[:-1]],
                    'i': [[[round(x, 1), round(y, 1)] for x, y in list(h.coords)[:-1]] for h in g.interiors]})
for i, (nd, t) in W.items():
    if len(nd) < 4 or nd[0] != nd[-1]: continue
    k = None
    if t.get('landuse') in LU: k = LU[t['landuse']]
    elif t.get('natural') in ('wood', 'scrub'): k = 'wood'
    elif t.get('natural') == 'beach': k = 'sand'
    elif t.get('natural') == 'mud': k = 'mud'
    elif t.get('natural') == 'wetland': k = 'mang' if t.get('wetland') == 'mangrove' else 'mud'
    elif t.get('leisure') in ('park', 'pitch'): k = 'grass'
    if k: addlu(Polygon(pts(nd)).buffer(0), k)
for rid, t, mem in d['rels']:
    if t.get('type') == 'multipolygon' and (t.get('landuse') in LU or t.get('natural') == 'wood'):
        outer = [LineString(pts(W[r][0])) for ty, r, ro in mem if ty == 'way' and ro == 'outer' and r in W]
        po = unary_union(list(polygonize(unary_union(outer)))) if outer else None
        if po and not po.is_empty: addlu(po, LU.get(t.get('landuse'), 'wood'))
print('土地塊', len(lus))

wat = []
if waterU:
    for g in (waterU.geoms if hasattr(waterU, 'geoms') else [waterU]):
        if g.geom_type != 'Polygon': continue
        g = g.intersection(inside)
        for gg in (g.geoms if hasattr(g, 'geoms') else [g]):
            if gg.geom_type == 'Polygon' and gg.area > 20:
                gg = gg.simplify(1)
                wat.append({'p': [[round(x, 1), round(y, 1)] for x, y in list(gg.exterior.coords)[:-1]],
                            'i': [[[round(x, 1), round(y, 1)] for x, y in list(h.coords)[:-1]] for h in gg.interiors]})
# 小水溝（線）
ditches = []
for i, (nd, t) in W.items():
    if t.get('waterway') in ('river', 'stream', 'ditch', 'drain') and not t.get('tunnel'):
        p = pts(nd)
        if len(p) > 1 and LineString(p).intersects(inside):
            ditches.append({'w': {'river': 14, 'stream': 4, 'ditch': 2, 'drain': 2}[t['waterway']], 'p': [[round(x, 1), round(y, 1)] for x, y in p]})

# 海堤、突堤
dikes = []
for i, (nd, t) in W.items():
    if t.get('man_made') in ('breakwater', 'groyne', 'pier', 'embankment'):
        p = pts(nd)
        if len(p) > 1: dikes.append({'k': t['man_made'], 'n': t.get('name', ''), 'p': [[round(x, 1), round(y, 1)] for x, y in p]})

# 地名、地標（不放店名、品牌）
pois = []
for k, (lat, lon, t) in N.items():
    x, y = P(lat, lon)
    if not (X0 < x < X1 and Y0 < y < Y1): continue
    if t.get('place') in ('hamlet', 'village') and t.get('name'): pois.append({'t': 'place', 'n': t['name'], 'x': round(x), 'y': round(y)})
    elif t.get('power') == 'generator': pois.append({'t': 'wind', 'x': round(x), 'y': round(y), 'h': round(hAt(x, y), 1)})
    elif t.get('man_made') == 'mast': pois.append({'t': 'mast', 'x': round(x), 'y': round(y), 'h': round(hAt(x, y), 1)})
    elif t.get('amenity') == 'place_of_worship': pois.append({'t': 'temple', 'n': t.get('name', ''), 'x': round(x), 'y': round(y)})
    elif t.get('tourism') == 'viewpoint': pois.append({'t': 'view', 'n': t.get('name', '觀景點'), 'x': round(x), 'y': round(y)})
    elif t.get('amenity') == 'shelter' and t.get('name'): pois.append({'t': 'view', 'n': t['name'], 'x': round(x), 'y': round(y)})
    elif t.get('shop') == 'convenience': pois.append({'t': 'shop', 'n': '便利商店', 'x': round(x), 'y': round(y)})
    elif t.get('natural') == 'tree': pois.append({'t': 'tree', 'x': round(x), 'y': round(y)})

# 海岸線（畫浪花）
cl = []
for g in (cm.geoms if hasattr(cm, 'geoms') else [cm]):
    g = g.intersection(box(X0 - 300, Y0 - 300, X1 + 300, Y1 + 300))
    for gg in (g.geoms if hasattr(g, 'geoms') else [g]):
        if gg.geom_type == 'LineString': cl.append([[round(x, 1), round(y, 1)] for x, y in gg.simplify(2).coords])

for r in roads: r.pop('nd'); r.pop('id')
out = {'origin': [LAT0, LON0], 'k': [KX, KY], 'g': {'x0': X0, 'y0': Y0, 'nx': NX, 'ny': NY, 's': G},
       'roads': roads, 'sig': sigs, 'bld': blds, 'lu': lus, 'wat': wat, 'dit': ditches, 'dike': dikes, 'poi': pois, 'coast': cl}
json.dump(out, open(OUT + '/data.json', 'w'), ensure_ascii=False, separators=(',', ':'))
Hq = np.clip(np.round(H * 20), -32000, 32000).astype('<i2')   # 0.05 公尺
open(OUT + '/h.bin', 'wb').write(Hq.tobytes())
print('ok', len(roads), 'roads')
