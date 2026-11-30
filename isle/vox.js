// 荒島共居：體積地形（0.25 公尺）
// 沒人挖過的地方用高度圖算；有人挖的 8×8×8 公尺區塊才存 3D 資料。
// 每個格點存「密度」0～255（填滿多少）和「材料」。表面用 Surface Nets 畫成平滑曲面。
// 挖掉的體積 = 每格實際少掉的密度加起來，所以任何形狀都算得準。
import * as THREE from 'three';

export const VS = 0.25;              // 一格 0.25 公尺
export const CS = 32;                // 一個區塊 32 格 = 8 公尺
export const CW = VS * CS;           // 區塊寬 8 公尺
export const CELL_M3 = VS * VS * VS; // 一格 0.015625 立方公尺
export const BEDROCK_Y = -100;       // 最深挖到地下 100 公尺左右（海平面下 100）
const ISO = 128;

// 材料
export const MAT = {
  AIR: 0, TOPSOIL: 1, DIRT: 2, SAND: 3, CLAY: 4, GRAVEL: 5, ROCK: 6, COAL: 7, COPPER: 8, IRON: 9, BEDROCK: 10,
};
export const MATINFO = {
  1: { n: '表土', item: 'dirt', hard: 1.0, col: [0.42, 0.3, 0.19], soft: 1 },
  2: { n: '泥土', item: 'dirt', hard: 1.2, col: [0.55, 0.4, 0.26], soft: 1 },
  3: { n: '沙', item: 'sand', hard: 0.8, col: [0.88, 0.8, 0.57], soft: 1 },
  4: { n: '黏土', item: 'clay', hard: 1.7, col: [0.68, 0.45, 0.33], soft: 1 },
  5: { n: '碎石', item: 'gravel', hard: 1.6, col: [0.6, 0.58, 0.54], soft: 1 },
  6: { n: '岩石', item: 'stone', hard: 5, col: [0.5, 0.49, 0.47] },
  7: { n: '煤', item: 'coal', hard: 5.5, col: [0.16, 0.16, 0.17] },
  8: { n: '銅礦', item: 'copper', hard: 6.5, col: [0.74, 0.47, 0.26] },
  9: { n: '鐵礦', item: 'iron', hard: 7.5, col: [0.62, 0.42, 0.36] },
  10: { n: '岩盤', item: null, hard: 1e9, col: [0.22, 0.22, 0.24] },
};

function h3(x, y, z) { let h = (Math.imul(x, 374761393) + Math.imul(y, 1103515245) + Math.imul(z, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vn3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), l(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
           l(l(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), l(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w);
}

export function makeVox(env) {
  // env: { hAt(x,z) 目前地表, h0At(x,z) 原始地表, riverNear(x,z), groundColor(x,z,out) 地表顏色, scene, material, onMask() }
  const chunks = new Map();      // 有被挖過的區塊 key "cx,cy,cz" → { d, m, removed{}, added{}, orig, dirty }
  const cols = new Set();        // 有被挖過的直欄 "cx,cz"（這些欄改用體積地形畫）
  const meshes = new Map();      // "cx,cy,cz" → Mesh
  const remesh = new Set();      // 要重畫的區塊
  const key = (cx, cy, cz) => cx + ',' + cy + ',' + cz;
  const ckey = (cx, cz) => cx + ',' + cz;

  // ---------- 沒挖過的地方：從高度圖算 ----------
  function genMat(x, y, z, surf, surf0) {
    if (y < BEDROCK_Y) return MAT.BEDROCK;
    const depth = surf0 - y;
    if (surf0 < 2.3 && depth < 2.5) return MAT.SAND;                    // 海邊
    if (depth < 0.3) return MAT.TOPSOIL;
    const nz = vn3(x * 0.15, y * 0.15, z * 0.15);
    if (depth < 1.6 + nz * 0.8) {
      if (env.riverNear(x, z) && nz > 0.45) return MAT.GRAVEL;
      if (nz > 0.68) return MAT.CLAY;
      return MAT.DIRT;
    }
    // 岩層裡的礦脈：越深越多鐵
    const ore = vn3(x * 0.32 + 31, y * 0.32, z * 0.32 - 17);
    if (ore > 0.86) return depth > 14 && h3(x | 0, y | 0, z | 0) < 0.4 ? MAT.IRON : (depth > 6 && ore > 0.9 ? MAT.COPPER : MAT.COAL);
    return MAT.ROCK;
  }
  // 原始密度：離地表多遠（0.5 格的斜坡），填滿的比例 × 255
  function genDens(y, surf) {
    if (y < BEDROCK_Y + VS) return 255;
    const f = 0.5 + (surf - y) / VS;
    return f <= 0 ? 0 : f >= 1 ? 255 : Math.round(f * 255);
  }

  // ---------- 存取一個格點（全世界的格點座標） ----------
  function chunkOf(ix, iy, iz) { return chunks.get(key(Math.floor(ix / CS), Math.floor(iy / CS), Math.floor(iz / CS))); }
  function idx(lx, ly, lz) { return (ly * CS + lz) * CS + lx; }
  function dens(ix, iy, iz) {
    const c = chunkOf(ix, iy, iz);
    if (c) { const lx = ix - Math.floor(ix / CS) * CS, ly = iy - Math.floor(iy / CS) * CS, lz = iz - Math.floor(iz / CS) * CS; return c.d[idx(lx, ly, lz)]; }
    return genDens(iy * VS, env.hAt(ix * VS, iz * VS));
  }
  function matAt(ix, iy, iz) {
    const c = chunkOf(ix, iy, iz);
    if (c) { const lx = ix - Math.floor(ix / CS) * CS, ly = iy - Math.floor(iy / CS) * CS, lz = iz - Math.floor(iz / CS) * CS; return c.m[idx(lx, ly, lz)]; }
    const x = ix * VS, z = iz * VS; return genMat(x, iy * VS, z, env.hAt(x, z), env.h0At(x, z));
  }
  // 第一次挖這個區塊：從原始地形生出來
  function ensureChunk(cx, cy, cz) {
    const k = key(cx, cy, cz); let c = chunks.get(k); if (c) return c;
    const d = new Uint8Array(CS * CS * CS), m = new Uint8Array(CS * CS * CS);
    const orig = {};
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = (cx * CS + lx) * VS, z = (cz * CS + lz) * VS, surf = env.hAt(x, z), surf0 = env.h0At(x, z);
      for (let ly = 0; ly < CS; ly++) {
        const y = (cy * CS + ly) * VS, i = idx(lx, ly, lz), dv = genDens(y, surf);
        d[i] = dv; const mt = dv ? genMat(x, y, z, surf, surf0) : MAT.AIR; m[i] = mt;
        if (dv) orig[mt] = (orig[mt] || 0) + dv / 255 * CELL_M3;
      }
    }
    c = { cx, cy, cz, d, m, removed: {}, added: {}, orig, dirty: true };
    chunks.set(k, c);
    if (!cols.has(ckey(cx, cz))) { cols.add(ckey(cx, cz)); colAdded(cx, cz); }
    return c;
  }
  // 一欄開始用體積地形：把會碰到地表的區塊都排進重畫
  function colAdded(cx, cz) {
    let lo = 1e9, hi = -1e9;
    for (let a = 0; a <= CS; a += 4) for (let b = 0; b <= CS; b += 4) { const h = env.hAt((cx * CS + a) * VS, (cz * CS + b) * VS); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    for (let cy = Math.floor((lo - 1) / CW); cy <= Math.floor((hi + 1) / CW); cy++) remesh.add(key(cx, cy, cz));
    env.onMask && env.onMask();
  }
  function isCol(x, z) { return cols.has(ckey(Math.floor(x / CW), Math.floor(z / CW))); }

  // ---------- 給遊戲用的查詢 ----------
  // 這個位置是不是實心（≥ 一半）
  function solidAt(x, y, z) {
    if (!isCol(x, z)) return y < env.hAt(x, z);
    return densTri(x, y, z) >= ISO;
  }
  function densTri(x, y, z) { // 三線性內插
    const fx = x / VS, fy = y / VS, fz = z / VS, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz), tx = fx - ix, ty = fy - iy, tz = fz - iz;
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(dens(ix, iy, iz), dens(ix + 1, iy, iz), tx), l(dens(ix, iy + 1, iz), dens(ix + 1, iy + 1, iz), tx), ty),
             l(l(dens(ix, iy, iz + 1), dens(ix + 1, iy, iz + 1), tx), l(dens(ix, iy + 1, iz + 1), dens(ix + 1, iy + 1, iz + 1), tx), ty), tz);
  }
  // 從 yTop 往下找第一個地面（洞裡、隧道裡都對）
  function groundBelow(x, z, yTop) {
    if (!isCol(x, z)) return env.hAt(x, z);
    let prev = densTri(x, yTop, z);
    if (prev >= ISO) { // 頭頂已經在土裡：往上找出口
      for (let y = yTop; y < yTop + 3; y += VS / 2) { const dv = densTri(x, y, z); if (dv < ISO) return y; }
      return yTop;
    }
    for (let y = yTop - VS / 2; y > BEDROCK_Y - 2; y -= VS / 2) {
      const dv = densTri(x, y, z);
      if (dv >= ISO) { const t = (ISO - dv) / (prev - dv); return y + t * VS / 2; }
      prev = dv;
    }
    return BEDROCK_Y;
  }

  // ---------- 挖／填 ----------
  // tool: { r 半徑, rate 中心一次挖掉多少（0～1）, eff(mat) 對這種材料的效率 0～1 }
  // 回傳 { vol: {材料: m³}, total, blocked }
  // 固定份量的挖／填：從瞄準點最近的格子開始，剛好拿掉（或填上）budget 立方公尺就停。
  // 所以「挖一下 = 1 份」是準的，形狀跟著你瞄準的地方長。canDig(mt) 回 false 的材料跳過（例如鏟子遇到岩石）。
  function amount(cx0, cy0, cz0, budget, canDig, sign, fillMat, R = 0.9) {
    const pts = [];
    for (let iy = Math.floor((cy0 - R) / VS); iy <= Math.ceil((cy0 + R) / VS); iy++) for (let iz = Math.floor((cz0 - R) / VS); iz <= Math.ceil((cz0 + R) / VS); iz++) for (let ix = Math.floor((cx0 - R) / VS); ix <= Math.ceil((cx0 + R) / VS); ix++) {
      const dx = ix * VS - cx0, dy = iy * VS - cy0, dz = iz * VS - cz0, q = dx * dx + dy * dy + dz * dz;
      // 上下的距離算重一點：一下挖下去是一片淺淺的、像鏟子鏟起來的形狀，不會變成細細的直井
      if (q <= R * R) pts.push(dx * dx + dz * dz + dy * dy * (sign < 0 ? 4 : 2.5), ix, iy, iz);
    }
    const order = []; for (let i = 0; i < pts.length; i += 4) order.push(i); order.sort((a, b) => pts[a] - pts[b]);
    let left = Math.round(budget * 255 / CELL_M3); const vol = {}; let total = 0, blocked = 0;
    for (const o of order) {
      if (left <= 0) break;
      const ix = pts[o + 1], iy = pts[o + 2], iz = pts[o + 3];
      const cur = dens(ix, iy, iz);
      if (sign < 0) {
        if (!cur) continue;
        const mt = matAt(ix, iy, iz); if (!canDig(mt)) { blocked++; continue; }
        const c = ensureChunk(Math.floor(ix / CS), Math.floor(iy / CS), Math.floor(iz / CS)), i = idx(ix - c.cx * CS, iy - c.cy * CS, iz - c.cz * CS);
        const dd = Math.min(c.d[i], left); c.d[i] -= dd; left -= dd; if (!c.d[i]) c.m[i] = MAT.AIR;
        const v = dd / 255 * CELL_M3; vol[mt] = (vol[mt] || 0) + v; c.removed[mt] = (c.removed[mt] || 0) + v; total += v; c.dirty = true; touch(ix, iy, iz);
      } else {
        if (cur >= 255) continue;
        const c = ensureChunk(Math.floor(ix / CS), Math.floor(iy / CS), Math.floor(iz / CS)), i = idx(ix - c.cx * CS, iy - c.cy * CS, iz - c.cz * CS);
        const dd = Math.min(255 - c.d[i], left); if (!c.d[i]) c.m[i] = fillMat; c.d[i] += dd; left -= dd;
        const v = dd / 255 * CELL_M3; vol[c.m[i]] = (vol[c.m[i]] || 0) + v; c.added[c.m[i]] = (c.added[c.m[i]] || 0) + v; total += v; c.dirty = true; touch(ix, iy, iz);
      }
    }
    return { vol, total, blocked };
  }
  // 挖完把坑壁抹順一點：相鄰的格子互相分一點土（總量完全不變），尖尖的刺就會變圓
  function smooth(cx0, cy0, cz0, R = 0.8, iter = 2) {
    const pts = [];
    for (let iy = Math.floor((cy0 - R) / VS); iy <= Math.ceil((cy0 + R) / VS); iy++) for (let iz = Math.floor((cz0 - R) / VS); iz <= Math.ceil((cz0 + R) / VS); iz++) for (let ix = Math.floor((cx0 - R) / VS); ix <= Math.ceil((cx0 + R) / VS); ix++) {
      const dx = ix * VS - cx0, dy = iy * VS - cy0, dz = iz * VS - cz0; if (dx * dx + dy * dy + dz * dz <= R * R) pts.push([ix, iy, iz]);
    }
    const inside = new Set(pts.map(p => p.join(',')));
    for (let it = 0; it < iter; it++) for (const [ix, iy, iz] of pts) for (const [ax, ay, az] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
      const jx = ix + ax, jy = iy + ay, jz = iz + az; if (!inside.has(jx + ',' + jy + ',' + jz)) continue;
      const ma = matAt(ix, iy, iz), mb = matAt(jx, jy, jz); if (ma === MAT.BEDROCK || mb === MAT.BEDROCK) continue;
      const da = dens(ix, iy, iz), db = dens(jx, jy, jz); const fl = Math.trunc((da - db) * (ay ? 0.06 : 0.12)); if (!fl) continue;
      const ca = ensureChunk(Math.floor(ix / CS), Math.floor(iy / CS), Math.floor(iz / CS)), cb = ensureChunk(Math.floor(jx / CS), Math.floor(jy / CS), Math.floor(jz / CS));
      const ia = idx(ix - ca.cx * CS, iy - ca.cy * CS, iz - ca.cz * CS), ib = idx(jx - cb.cx * CS, jy - cb.cy * CS, jz - cb.cz * CS);
      // 土只會從多的地方分給少的地方；兩邊所在的區塊帳一起改，總量不變
      ca.d[ia] -= fl; cb.d[ib] += fl;
      const v = Math.abs(fl) / 255 * CELL_M3, from = fl > 0 ? ca : cb, to = fl > 0 ? cb : ca, mt = fl > 0 ? ma : mb;
      if (fl > 0 && !mb) cb.m[ib] = ma; if (fl < 0 && !ma) ca.m[ia] = mb;
      if (!ca.d[ia]) ca.m[ia] = MAT.AIR; if (!cb.d[ib]) cb.m[ib] = MAT.AIR;
      if (from !== to && mt) { from.removed[mt] = (from.removed[mt] || 0) + v; to.added[mt] = (to.added[mt] || 0) + v; }
      ca.dirty = cb.dirty = true; touch(ix, iy, iz); touch(jx, jy, jz);
    }
  }
  // 瞄準的地方，最近的一格實心是什麼材料
  function firstSolid(cx0, cy0, cz0, R = 0.6) {
    let best = 0, bq = 1e9;
    for (let iy = Math.floor((cy0 - R) / VS); iy <= Math.ceil((cy0 + R) / VS); iy++) for (let iz = Math.floor((cz0 - R) / VS); iz <= Math.ceil((cz0 + R) / VS); iz++) for (let ix = Math.floor((cx0 - R) / VS); ix <= Math.ceil((cx0 + R) / VS); ix++) {
      const dx = ix * VS - cx0, dy = iy * VS - cy0, dz = iz * VS - cz0, q = dx * dx + dy * dy + dz * dz;
      if (q < bq && dens(ix, iy, iz) >= ISO) { bq = q; best = matAt(ix, iy, iz); }
    }
    return best;
  }
  // 預覽：這一下會挖掉多少（不真的挖）
  function preview(cx0, cy0, cz0, tool) {
    const R = tool.r, r2 = R * R, vol = {}; let total = 0, blocked = 0;
    for (let iy = Math.floor((cy0 - R) / VS); iy <= Math.ceil((cy0 + R) / VS); iy++) for (let iz = Math.floor((cz0 - R) / VS); iz <= Math.ceil((cz0 + R) / VS); iz++) for (let ix = Math.floor((cx0 - R) / VS); ix <= Math.ceil((cx0 + R) / VS); ix++) {
      const dx = ix * VS - cx0, dy = iy * VS - cy0, dz = iz * VS - cz0, q = dx * dx + dy * dy + dz * dz; if (q > r2) continue;
      const cur = dens(ix, iy, iz); if (!cur) continue;
      const mt = matAt(ix, iy, iz), e = tool.eff(mt); if (e <= 0) { blocked++; continue; }
      const dd = Math.min(cur, Math.round(255 * tool.rate * Math.pow(1 - Math.sqrt(q) / R, 0.6) * e)); if (dd <= 0) continue;
      const v = dd / 255 * CELL_M3; vol[mt] = (vol[mt] || 0) + v; total += v;
    }
    return { vol, total, blocked };
  }
  function brush(cx0, cy0, cz0, tool, sign) {
    const R = tool.r, r2 = R * R;
    const i0 = Math.floor((cx0 - R) / VS), i1 = Math.ceil((cx0 + R) / VS);
    const j0 = Math.floor((cy0 - R) / VS), j1 = Math.ceil((cy0 + R) / VS);
    const k0 = Math.floor((cz0 - R) / VS), k1 = Math.ceil((cz0 + R) / VS);
    const vol = {}; let total = 0, blocked = 0, budget = sign > 0 ? tool.budget * 255 / CELL_M3 : Infinity;
    for (let iy = j0; iy <= j1; iy++) for (let iz = k0; iz <= k1; iz++) for (let ix = i0; ix <= i1; ix++) {
      const dx = ix * VS - cx0, dy = iy * VS - cy0, dz = iz * VS - cz0, q = dx * dx + dy * dy + dz * dz;
      if (q > r2) continue;
      const f = Math.pow(1 - Math.sqrt(q) / R, 0.6);
      const c = ensureChunk(Math.floor(ix / CS), Math.floor(iy / CS), Math.floor(iz / CS));
      const lx = ix - c.cx * CS, ly = iy - c.cy * CS, lz = iz - c.cz * CS, i = idx(lx, ly, lz);
      const cur = c.d[i];
      if (sign < 0) {
        if (!cur) continue;
        const mt = c.m[i], e = tool.eff(mt);
        if (e <= 0) { blocked++; continue; }
        const dd = Math.min(cur, Math.round(255 * tool.rate * f * e));
        if (dd <= 0) continue;
        c.d[i] = cur - dd; if (!c.d[i]) c.m[i] = MAT.AIR;
        const v = dd / 255 * CELL_M3; vol[mt] = (vol[mt] || 0) + v; c.removed[mt] = (c.removed[mt] || 0) + v; total += v;
        c.dirty = true; touch(ix, iy, iz);
      } else {
        if (cur >= 255 || budget <= 0) continue;
        const dd = Math.min(255 - cur, Math.round(255 * tool.rate * f), budget);
        if (dd <= 0) continue;
        if (!cur) c.m[i] = tool.mat;
        c.d[i] = cur + dd; budget -= dd;
        const v = dd / 255 * CELL_M3; vol[c.m[i]] = (vol[c.m[i]] || 0) + v; c.added[c.m[i]] = (c.added[c.m[i]] || 0) + v; total += v;
        c.dirty = true; touch(ix, iy, iz);
      }
    }
    return { vol, total, blocked };
  }
  // 測試用：把一個長方體裡的東西全部挖空（一樣用格子算體積）
  function carveBox(x0, y0, z0, x1, y1, z1) {
    const vol = {}; let total = 0;
    // 盒子 [x0,x1) 裡的格點，每個格點代表 0.25 公尺見方的一小塊：整數公尺的盒子剛好整除（5×4×2 = 2560 格 = 40 m³）
    const e = 1e-6, lo = v => Math.ceil(v / VS - e), hi = v => Math.ceil(v / VS - e) - 1;
    for (let iy = lo(y0); iy <= hi(y1); iy++) for (let iz = lo(z0); iz <= hi(z1); iz++) for (let ix = lo(x0); ix <= hi(x1); ix++) {
      const c = ensureChunk(Math.floor(ix / CS), Math.floor(iy / CS), Math.floor(iz / CS));
      const i = idx(ix - c.cx * CS, iy - c.cy * CS, iz - c.cz * CS), cur = c.d[i]; if (!cur) continue;
      const mt = c.m[i], v = cur / 255 * CELL_M3; vol[mt] = (vol[mt] || 0) + v; c.removed[mt] = (c.removed[mt] || 0) + v; total += v;
      c.d[i] = 0; c.m[i] = MAT.AIR; c.dirty = true; touch(ix, iy, iz);
    }
    return { vol, total };
  }
  function touch(ix, iy, iz) { // 格點變了：它所在的區塊和隔壁（邊界上的）都要重畫
    const cx = Math.floor(ix / CS), cy = Math.floor(iy / CS), cz = Math.floor(iz / CS);
    const lx = ix - cx * CS, ly = iy - cy * CS, lz = iz - cz * CS;
    for (const ax of lx <= 1 ? [-1, 0] : lx >= CS - 2 ? [0, 1] : [0]) for (const ay of ly <= 1 ? [-1, 0] : ly >= CS - 2 ? [0, 1] : [0]) for (const az of lz <= 1 ? [-1, 0] : lz >= CS - 2 ? [0, 1] : [0]) {
      const ncx = cx + ax, ncz = cz + az;
      if (!cols.has(ckey(ncx, ncz))) { cols.add(ckey(ncx, ncz)); colAdded(ncx, ncz); }
      remesh.add(key(ncx, cy + ay, ncz));
    }
  }

  // ---------- 畫出來：Surface Nets ----------
  const P = CS + 3; // 格點 -1..CS+1
  const pd = new Uint8Array(P * P * P), pm = new Uint8Array(P * P * P);
  const vIdx = new Int32Array((CS + 2) * (CS + 2) * (CS + 2));
  const _gc = [0, 0, 0];
  function buildMesh(cx, cy, cz) {
    const k = key(cx, cy, cz), ox = cx * CS - 1, oy = cy * CS - 1, oz = cz * CS - 1;
    // 先把會用到的格點抓出來（沒挖過的區塊用算的）
    const own = chunks.get(k);
    let any = false, allS = true, allE = true;
    for (let z = 0; z < P; z++) for (let x = 0; x < P; x++) {
      const ix = ox + x, iz = oz + z, wx = ix * VS, wz = iz * VS;
      let surf = null, surf0 = null;
      for (let y = 0; y < P; y++) {
        const iy = oy + y, i = (y * P + z) * P + x;
        let dv, mt;
        const c = chunkOf(ix, iy, iz);
        if (c) { const j = idx(ix - c.cx * CS, iy - c.cy * CS, iz - c.cz * CS); dv = c.d[j]; mt = c.m[j]; }
        else { if (surf === null) { surf = env.hAt(wx, wz); surf0 = env.h0At(wx, wz); } dv = genDens(iy * VS, surf); mt = dv ? genMat(wx, iy * VS, wz, surf, surf0) : 0; }
        pd[i] = dv; pm[i] = mt;
        if (dv >= ISO) allE = false; else allS = false;
      }
    }
    const old = meshes.get(k);
    if (old) { env.scene.remove(old); old.geometry.dispose(); meshes.delete(k); }
    if (allS || allE) return;
    const pos = [], nor = [], col = [], ind = [];
    const D = (x, y, z) => pd[((y) * P + z) * P + x];
    // 每個格子（-1..CS 共 CS+2 個）找有沒有穿過表面，有就放一個頂點
    const N2 = CS + 2;
    vIdx.fill(-1);
    for (let y = 0; y < N2; y++) for (let z = 0; z < N2; z++) for (let x = 0; x < N2; x++) {
      let mask = 0, c = 0;
      const v = [D(x, y, z), D(x + 1, y, z), D(x, y + 1, z), D(x + 1, y + 1, z), D(x, y, z + 1), D(x + 1, y, z + 1), D(x, y + 1, z + 1), D(x + 1, y + 1, z + 1)];
      for (let q = 0; q < 8; q++) if (v[q] >= ISO) mask |= 1 << q;
      if (mask === 0 || mask === 255) continue;
      // 12 條邊上的交點平均
      let sx = 0, sy = 0, sz = 0;
      const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
      for (const [a, b] of E) {
        const sa = v[a] >= ISO, sb = v[b] >= ISO; if (sa === sb) continue;
        const t = (ISO - v[a]) / (v[b] - v[a]);
        const ax = a & 1, ay = (a >> 1) & 1, az = (a >> 2) & 1, bx2 = b & 1, by = (b >> 1) & 1, bz = (b >> 2) & 1;
        sx += ax + (bx2 - ax) * t; sy += ay + (by - ay) * t; sz += az + (bz - az) * t; c++;
      }
      sx /= c; sy /= c; sz /= c;
      const wx = (ox + x + sx) * VS, wy = (oy + y + sy) * VS, wz = (oz + z + sz) * VS;
      // 法線：密度的梯度
      const gx = (v[1] + v[3] + v[5] + v[7]) - (v[0] + v[2] + v[4] + v[6]);
      const gy = (v[2] + v[3] + v[6] + v[7]) - (v[0] + v[1] + v[4] + v[5]);
      const gz = (v[4] + v[5] + v[6] + v[7]) - (v[0] + v[1] + v[2] + v[3]);
      const gl = Math.hypot(gx, gy, gz) || 1;
      const nx = -gx / gl, ny = -gy / gl, nz = -gz / gl;
      // 顏色：沒挖過的地表跟高度圖一樣（草、沙、小路），挖開的地方看材料
      let mt = 0; for (let q = 0; q < 8; q++) if (v[q] >= ISO) { const qx = x + (q & 1), qy = y + ((q >> 1) & 1), qz = z + ((q >> 2) & 1); mt = pm[(qy * P + qz) * P + qx]; if (mt) break; }
      const surfH = env.hAt(wx, wz);
      let r, g, b;
      if (ny > 0.55 && Math.abs(wy - surfH) < 0.22) { env.groundColor(wx, wz, _gc); [r, g, b] = _gc; }
      else { const ci = MATINFO[mt] || MATINFO[2]; const n = h3(Math.floor(wx * 3), Math.floor(wy * 3), Math.floor(wz * 3)) * 0.1 - 0.05; r = ci.col[0] + n; g = ci.col[1] + n; b = ci.col[2] + n; const dep = Math.min(1, Math.max(0, (surfH - wy) / 4)), wall = 1 - Math.max(0, ny) ; const k = (1 - dep * 0.45) * (1 - wall * 0.18); r *= k; g *= k; b *= k; }
      vIdx[(y * N2 + z) * N2 + x] = pos.length / 3;
      pos.push(wx, wy, wz); nor.push(nx, ny, nz); col.push(r, g, b);
    }
    // 每條「屬於這個區塊」的邊，兩端一實一空，就把旁邊四個格子的頂點連成四邊形
    const V = (x, y, z) => vIdx[(y * N2 + z) * N2 + x];
    for (let y = 1; y <= CS; y++) for (let z = 1; z <= CS; z++) for (let x = 1; x <= CS; x++) {
      const s0 = D(x, y, z) >= ISO;
      // x 方向的邊
      if (s0 !== (D(x + 1, y, z) >= ISO)) { const a = V(x, y - 1, z - 1), b = V(x, y, z - 1), c = V(x, y, z), d = V(x, y - 1, z); if (a >= 0 && b >= 0 && c >= 0 && d >= 0) s0 ? ind.push(a, b, c, a, c, d) : ind.push(a, c, b, a, d, c); }
      if (s0 !== (D(x, y + 1, z) >= ISO)) { const a = V(x - 1, y, z - 1), b = V(x, y, z - 1), c = V(x, y, z), d = V(x - 1, y, z); if (a >= 0 && b >= 0 && c >= 0 && d >= 0) s0 ? ind.push(a, c, b, a, d, c) : ind.push(a, b, c, a, c, d); }
      if (s0 !== (D(x, y, z + 1) >= ISO)) { const a = V(x - 1, y - 1, z), b = V(x, y - 1, z), c = V(x, y, z), d = V(x - 1, y, z); if (a >= 0 && b >= 0 && c >= 0 && d >= 0) s0 ? ind.push(a, b, c, a, c, d) : ind.push(a, c, b, a, d, c); }
    }
    if (!ind.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(ind);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, env.material); mesh.receiveShadow = true;
    env.scene.add(mesh); meshes.set(k, mesh);
  }
  // 每一格畫面最多重畫幾塊（離玩家近的先）
  function update(px, pz, budget = 2) {
    if (!remesh.size) return 0;
    const list = [...remesh].map(k => { const [cx, cy, cz] = k.split(',').map(Number); return { k, cx, cy, cz, d: Math.hypot((cx + 0.5) * CW - px, (cz + 0.5) * CW - pz) }; }).sort((a, b) => a.d - b.d);
    let n = 0;
    for (const it of list) { if (n >= budget) break; remesh.delete(it.k); buildMesh(it.cx, it.cy, it.cz); n++; }
    return n;
  }
  function flushAll() { while (remesh.size) update(0, 0, 999); }

  // ---------- 存檔：只存被挖過的區塊，用連續相同值壓縮 ----------
  function rle(u8) { const out = []; let i = 0; while (i < u8.length) { const v = u8[i]; let n = 1; while (i + n < u8.length && u8[i + n] === v && n < 65535) n++; out.push(v, n & 255, n >> 8); i += n; } return new Uint8Array(out); }
  function unrle(r, len) { const u = new Uint8Array(len); let o = 0; for (let i = 0; i < r.length; i += 3) { const n = r[i + 1] | (r[i + 2] << 8); u.fill(r[i], o, o + n); o += n; } return u; }
  function serialize(onlyDirty) {
    const out = [];
    for (const [k, c] of chunks) { if (onlyDirty && !c.dirty) continue; out.push({ k, d: rle(c.d), m: rle(c.m), removed: c.removed, added: c.added, orig: c.orig }); c.dirty = false; }
    return out;
  }
  function restore(list) {
    for (const o of list) {
      const [cx, cy, cz] = o.k.split(',').map(Number);
      chunks.set(o.k, { cx, cy, cz, d: unrle(o.d, CS * CS * CS), m: unrle(o.m, CS * CS * CS), removed: o.removed || {}, added: o.added || {}, orig: o.orig || {}, dirty: false });
      if (!cols.has(ckey(cx, cz))) { cols.add(ckey(cx, cz)); colAdded(cx, cz); }
      remesh.add(o.k);
    }
  }
  // 統計：全部區塊原本有多少、挖掉多少、填回多少、剩多少（分材料）
  function stats() {
    const s = { orig: {}, removed: {}, added: {}, left: {}, chunks: chunks.size };
    for (const c of chunks.values()) for (const t of ['orig', 'removed', 'added']) for (const m in c[t]) s[t][m] = (s[t][m] || 0) + c[t][m];
    for (const m in s.orig) s.left[m] = s.orig[m] - (s.removed[m] || 0) + (s.added[m] || 0);
    return s;
  }
  // 實際數一數區塊裡剩下的體積（用來核對帳）
  function countLeft() { let v = 0; for (const c of chunks.values()) for (let i = 0; i < c.d.length; i++) v += c.d[i]; return v / 255 * CELL_M3; }

  return { smooth, amount, firstSolid, preview, chunks, cols, meshes, remesh, solidAt, densTri, groundBelow, brush, carveBox, update, flushAll, serialize, restore, stats, countLeft, isCol, matAt, dens, ensureChunk };
}
