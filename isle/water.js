// 荒島共居：會流動的水（照現實：往低處流、挖通河海會流進來、下雨會積在低窪、沒有水源的水會慢慢滲進土裡）
// 做法：地面上每 0.5 公尺一格，記這格的水有多深。每一步，水面比旁邊高就流過去一點。
// 海和河是「水源」：水位固定、水多到用不完，低於它的地方接通了就會一直流進來。
// 只算有在動的格子（靜止的湖不用每一步重算），所以手機跑得動。
import * as THREE from 'three';

export const WC = 0.5;   // 一格 0.5 公尺

export function makeWater(env) {
  // env: { N 地圖公尺, ground(x,z) 這裡的地面（含牆頂、地板）, srcLevel(x,z) 水源水位或 NaN, scene, material }
  const M = Math.round(env.N / WC), NN = M * M;
  const G = new Float32Array(NN).fill(NaN);   // 地面高（算過才填）
  const W = new Float32Array(NN);             // 水深
  const S = new Float32Array(NN).fill(NaN);   // 水源水位
  let active = new Set(), next = new Set();
  const wet = new Set();                      // 有水的格子
  const dirtyTiles = new Set();
  const TILE = 32;                            // 畫水用的區塊：32 格 = 16 公尺
  const NT = Math.ceil(M / TILE);
  const meshes = new Map();

  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const v = env.srcLevel((i + 0.5) * WC, (j + 0.5) * WC); if (!Number.isNaN(v)) S[j * M + i] = v; }

  const gAt = c => { let g = G[c]; if (Number.isNaN(g)) { const i = c % M, j = (c / M) | 0; g = G[c] = env.ground((i + 0.5) * WC, (j + 0.5) * WC); } return g; };
  const tileOf = c => (((c / M) | 0) / TILE | 0) * NT + ((c % M) / TILE | 0);

  // 地形變了（挖、填、蓋東西）：這一帶重新量地面，叫醒附近的格子
  function touch(x, z, r) {
    const i0 = Math.max(0, Math.floor((x - r) / WC) - 1), i1 = Math.min(M - 1, Math.ceil((x + r) / WC) + 1);
    const j0 = Math.max(0, Math.floor((z - r) / WC) - 1), j1 = Math.min(M - 1, Math.ceil((z + r) / WC) + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * M + i; G[c] = NaN; active.add(c); dirtyTiles.add(tileOf(c)); }
  }

  // 「虛擬水管」模型：每格跟上下左右之間有一條水管，水面高的一邊會把水推過去，
  // 水管裡的水會保留上一刻的流速，所以水是一股一股流過去、會沖過頭再回來，看起來像真的水。
  const F = [new Float32Array(NN), new Float32Array(NN), new Float32Array(NN), new Float32Array(NN)];   // 往 +x、-x、+z、-z 流出去的量（m³/s）
  const DI = [1, -1, 0, 0], DJ = [0, 0, 1, -1], OPP = [1, 0, 3, 2];
  const A2 = WC * WC, PIPE = 9.8 * A2 / WC;
  const levelOf = c => { const sl = S[c]; return Number.isNaN(sl) ? gAt(c) + W[c] : sl; };
  let stat = { moved: 0 };
  function nb(c, k) { const i = c % M + DI[k], j = ((c / M) | 0) + DJ[k]; return i < 0 || j < 0 || i >= M || j >= M ? -1 : j * M + i; }
  function step(dt = 0.0125) {
    const list = [...active], recv = new Set(list);
    // 1. 算每條水管的流量
    for (const c of list) {
      const src = !Number.isNaN(S[c]), hc = levelOf(c);
      let tot = 0;
      for (let k = 0; k < 4; k++) {
        const n = nb(c, k);
        const hn = n < 0 ? 0 : levelOf(n);
        let f = F[k][c] * 0.998 + dt * PIPE * (hc - hn);
        if (f < 0 || (src && n >= 0 && !Number.isNaN(S[n]))) f = 0;
        F[k][c] = f; tot += f;
        if (f > 0 && n >= 0) recv.add(n);
      }
      if (!src && tot > 0) { const vol = W[c] * A2, out = tot * dt; if (out > vol) { const K = vol / out; for (let k = 0; k < 4; k++) F[k][c] *= K; } }
    }
    // 2. 流進來減流出去 = 水深的變化
    next = new Set(); let moved = 0;
    for (const c of recv) {
      if (!Number.isNaN(S[c])) { let any = false; for (let k = 0; k < 4; k++) if (F[k][c] > 1e-6) any = true; if (any) next.add(c); else for (let k = 0; k < 4; k++) F[k][c] = 0; continue; }
      let fin = 0, fout = 0;
      for (let k = 0; k < 4; k++) { fout += F[k][c]; const n = nb(c, k); if (n >= 0) fin += F[OPP[k]][n]; }
      const dv = dt * (fin - fout) / A2;
      W[c] = Math.max(0, W[c] + dv); if (W[c] < 1e-5) W[c] = 0;
      moved += Math.abs(dv);
      if (W[c] > 0) wet.add(c); else wet.delete(c);
      if (Math.abs(dv) > 2e-6 || fin + fout > 1e-5) { next.add(c); dirtyTiles.add(tileOf(c)); for (let k = 0; k < 4; k++) { const n = nb(c, k); if (n >= 0) next.add(n); } }
      else for (let k = 0; k < 4; k++) F[k][c] = 0;
    }
    for (const c of active) if (!next.has(c)) for (let k = 0; k < 4; k++) F[k][c] = 0;
    active = next; stat.moved = moved;
    return moved;
  }
  // 流得快的地方（給畫面起白浪）
  function speedAt(c) { let f = 0; for (let k = 0; k < 4; k++) f += F[k][c]; return f; }
  // 下雨：附近隨機的格子加一點水；滲水：沒水源的水慢慢變少
  function rain(px, pz, amount, radius = 40) {
    const n = Math.round(radius * radius * 4 * 0.12);
    for (let k = 0; k < n; k++) {
      const x = px + (Math.random() * 2 - 1) * radius, z = pz + (Math.random() * 2 - 1) * radius;
      const i = Math.floor(x / WC), j = Math.floor(z / WC); if (i < 0 || j < 0 || i >= M || j >= M) continue;
      const c = j * M + i; if (!Number.isNaN(S[c])) continue;
      W[c] += amount * 80; wet.add(c); active.add(c); dirtyTiles.add(tileOf(c));
    }
  }
  function soak(amount) {
    for (const c of [...wet]) { W[c] = Math.max(0, W[c] - (W[c] < 0.05 ? amount : amount * 0.2)); if (!W[c]) wet.delete(c); active.add(c); dirtyTiles.add(tileOf(c)); }
  }

  // 這裡的水面（沒水回 -Infinity；海和河回它們的水位）
  function levelAt(x, z) {
    const i = Math.floor(x / WC), j = Math.floor(z / WC); if (i < 0 || j < 0 || i >= M || j >= M) return 0;
    const c = j * M + i; if (!Number.isNaN(S[c])) return S[c];
    return W[c] > 0.03 ? gAt(c) + W[c] : -Infinity;
  }
  function depthAt(x, z) { const i = Math.floor(x / WC), j = Math.floor(z / WC); if (i < 0 || j < 0 || i >= M || j >= M) return 0; return W[j * M + i]; }

  // ---------- 畫出來 ----------
  function buildTile(t) {
    const ti = t % NT, tj = (t / NT) | 0;
    const old = meshes.get(t); if (old) { env.scene.remove(old); old.geometry.dispose(); meshes.delete(t); }
    const pos = [], dep = [];
    const lvl = (i, j) => { if (i < 0 || j < 0 || i >= M || j >= M) return null; const c = j * M + i; return W[c] >= 0.02 ? gAt(c) + W[c] : null; };
    const corner = (i, j) => { let s2 = 0, n = 0, d = 0; for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) { const L = lvl(a, b); if (L !== null) { s2 += L; n++; d += W[b * M + a]; } } return [s2 / n, d / n]; };
    for (let j = tj * TILE; j < Math.min(M, (tj + 1) * TILE); j++) for (let i = ti * TILE; i < Math.min(M, (ti + 1) * TILE); i++) {
      const c = j * M + i; if (W[c] < 0.02) continue;
      const [y00, d00] = corner(i, j), [y01, d01] = corner(i, j + 1), [y10, d10] = corner(i + 1, j), [y11, d11] = corner(i + 1, j + 1);
      const x0 = i * WC, x1 = (i + 1) * WC, z0 = j * WC, z1 = (j + 1) * WC;
      pos.push(x0, y00, z0, x0, y01, z1, x1, y10, z0, x1, y10, z0, x0, y01, z1, x1, y11, z1);
      const foam = Math.min(1, speedAt(c) * 6);
      for (const d of [d00, d01, d10, d10, d01, d11]) dep.push(Math.min(d * 1.5, 6) * (1 - foam * 0.85));
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('depth', new THREE.Float32BufferAttribute(dep, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, env.material); m.renderOrder = 2; env.scene.add(m); meshes.set(t, m);
  }
  function draw(budget = 4) { let n = 0; for (const t of dirtyTiles) { if (n++ >= budget) break; dirtyTiles.delete(t); buildTile(t); } }

  // ---------- 存檔：有水的格子 ----------
  function serialize() { const a = []; for (const c of wet) if (W[c] > 0.005) a.push(c, Math.round(W[c] * 1000)); return a; }
  function restore(a) { for (let k = 0; k < a.length; k += 2) { const c = a[k]; W[c] = a[k + 1] / 1000; wet.add(c); active.add(c); dirtyTiles.add(tileOf(c)); } }
  function totalVolume() { let v = 0; for (const c of wet) v += W[c] * WC * WC; return v; }

  return { step, touch, rain, soak, levelAt, depthAt, draw, serialize, restore, totalVolume, get activeCount() { return active.size; }, get wetCount() { return wet.size; }, stat };
}
