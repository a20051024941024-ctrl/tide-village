// 用法：node msimp.mjs in.glb out.glb 目標三角形數 [最大誤差]   （meshopt 的簡化：UV 接縫會保住，不會像 qem3 那樣拉出裂縫）
import fs from 'fs'; import { MeshoptSimplifier as MS } from 'meshoptimizer';
const [,, inp, out, tgt, errA] = process.argv; await MS.ready;
const d = fs.readFileSync(inp), jl = d.readUInt32LE(12), J = JSON.parse(d.slice(20, 20 + jl)), bo = 20 + jl, bl = d.readUInt32LE(bo), BIN = d.slice(bo + 8, bo + 8 + bl);
const view = (ai, T, n) => { const a = J.accessors[ai], v = J.bufferViews[a.bufferView], off = (v.byteOffset || 0) + (a.byteOffset || 0); return new T(BIN.buffer.slice(BIN.byteOffset + off, BIN.byteOffset + off + a.count * n * T.BYTES_PER_ELEMENT)); };
const used = new Set(); for (const m of J.meshes) for (const p of m.primitives){ for (const k in p.attributes) used.add(J.accessors[p.attributes[k]].bufferView); used.add(J.accessors[p.indices].bufferView); }
const chunks = [], NV = []; let off = 0; const push = (buf) => { const pad = (4 - (buf.length % 4)) % 4, o = off; chunks.push(buf, Buffer.alloc(pad)); off += buf.length + pad; return o; };
const remapV = new Map(); J.bufferViews.forEach((v, i) => { if (used.has(i)) return; const o = push(BIN.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); remapV.set(i, NV.length); NV.push(Object.assign({}, v, { byteOffset: o })); });
for (const img of J.images || []) if (img.bufferView != null) img.bufferView = remapV.get(img.bufferView);
const NA = [], addA = (arr, comp, type, n, min, max, tgt2) => { const o = push(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength)); NV.push({ buffer: 0, byteOffset: o, byteLength: arr.byteLength, ...(tgt2 ? { target: tgt2 } : {}) }); const a = { bufferView: NV.length - 1, componentType: comp, count: arr.length / n, type }; if (min) { a.min = min; a.max = max; } NA.push(a); return NA.length - 1; };
let total = 0; for (const m of J.meshes) for (const p of m.primitives) total += J.accessors[p.indices].count / 3;
for (const m of J.meshes) for (const p of m.primitives){
  const pa = J.accessors[p.attributes.POSITION], nv = pa.count, pos = view(p.attributes.POSITION, Float32Array, 3), ia = J.accessors[p.indices], idx = ia.componentType === 5125 ? view(p.indices, Uint32Array, 1) : Uint32Array.from(view(p.indices, Uint16Array, 1));
  const want = Math.max(300, Math.round(+tgt * (ia.count / 3) / total)) * 3, [ni, err] = MS.simplify(idx, pos, 3, want, +(errA || 0.05), []);
  console.log('tris', ia.count / 3, '->', ni.length / 3, 'err', err.toFixed(4));
  const map = new Int32Array(nv).fill(-1); let c = 0; for (const v of ni) if (map[v] < 0) map[v] = c++; const nidx = new Uint32Array(ni.length); for (let i = 0; i < ni.length; i++) nidx[i] = map[ni[i]];
  /* 法線重算：同一個位置（貼圖接縫切開的點）一起算，角度差不到 60 度的面才平均 → 接縫上不會出現一條亮暗線，方角還是方的 */
  if (p.attributes.NORMAL != null){ const P2 = pos, F = ni.length / 3, fn = new Float32Array(F * 3); for (let f = 0; f < F; f++){ const a = ni[f * 3], b = ni[f * 3 + 1], c2 = ni[f * 3 + 2], ux = P2[b * 3] - P2[a * 3], uy = P2[b * 3 + 1] - P2[a * 3 + 1], uz = P2[b * 3 + 2] - P2[a * 3 + 2], vx = P2[c2 * 3] - P2[a * 3], vy = P2[c2 * 3 + 1] - P2[a * 3 + 1], vz = P2[c2 * 3 + 2] - P2[a * 3 + 2]; fn[f * 3] = uy * vz - uz * vy; fn[f * 3 + 1] = uz * vx - ux * vz; fn[f * 3 + 2] = ux * vy - uy * vx; }
    const key = v => P2[v * 3].toFixed(5) + ',' + P2[v * 3 + 1].toFixed(5) + ',' + P2[v * 3 + 2].toFixed(5), byPos = new Map(), own = new Float32Array(nv * 3), faces = new Map();
    for (let f = 0; f < F; f++) for (let j = 0; j < 3; j++){ const v = ni[f * 3 + j], k = key(v); own[v * 3] += fn[f * 3]; own[v * 3 + 1] += fn[f * 3 + 1]; own[v * 3 + 2] += fn[f * 3 + 2]; if (!faces.has(k)) faces.set(k, []); faces.get(k).push(f); }
    const NN = view(p.attributes.NORMAL, Float32Array, 3).slice(), seen = new Uint8Array(nv);
    for (const v of ni){ if (seen[v]) continue; seen[v] = 1; let ox = own[v * 3], oy = own[v * 3 + 1], oz = own[v * 3 + 2]; const ol = Math.hypot(ox, oy, oz) || 1; ox /= ol; oy /= ol; oz /= ol; let sx = 0, sy = 0, sz = 0;
      for (const f of faces.get(key(v))){ const l = Math.hypot(fn[f * 3], fn[f * 3 + 1], fn[f * 3 + 2]) || 1; if ((fn[f * 3] * ox + fn[f * 3 + 1] * oy + fn[f * 3 + 2] * oz) / l > 0.5){ sx += fn[f * 3]; sy += fn[f * 3 + 1]; sz += fn[f * 3 + 2]; } }
      const sl = Math.hypot(sx, sy, sz) || 1; NN[v * 3] = sx / sl; NN[v * 3 + 1] = sy / sl; NN[v * 3 + 2] = sz / sl; }
    p._nrm = NN; }
  const na = {}; for (const k in p.attributes){ const a = J.accessors[p.attributes[k]], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], T = a.componentType === 5126 ? Float32Array : a.componentType === 5123 ? Uint16Array : Uint8Array, src = (k === 'NORMAL' && p._nrm) ? p._nrm : view(p.attributes[k], T, n), dst = new T(c * n);
    for (let v = 0; v < nv; v++) if (map[v] >= 0) for (let j = 0; j < n; j++) dst[map[v] * n + j] = src[v * n + j];
    let mn, mx; if (k === 'POSITION'){ mn = [1e9, 1e9, 1e9]; mx = [-1e9, -1e9, -1e9]; for (let v = 0; v < c; v++) for (let j = 0; j < 3; j++){ mn[j] = Math.min(mn[j], dst[v * 3 + j]); mx[j] = Math.max(mx[j], dst[v * 3 + j]); } }
    na[k] = addA(dst, a.componentType, a.type, n, mn, mx, 34962); }
  p.attributes = na; delete p._nrm; p.indices = addA(nidx, 5125, 'SCALAR', 1, null, null, 34963); }
J.accessors = NA; J.bufferViews = NV; const bin = Buffer.concat(chunks); J.buffers = [{ byteLength: bin.length }];
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
const h = Buffer.alloc(12); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
const c1 = Buffer.alloc(8); c1.writeUInt32LE(js.length, 0); c1.writeUInt32LE(0x4E4F534A, 4); const c2 = Buffer.alloc(8); c2.writeUInt32LE(bin.length, 0); c2.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(out, Buffer.concat([h, c1, js, c2, bin])); console.log('bytes', fs.statSync(out).size);
