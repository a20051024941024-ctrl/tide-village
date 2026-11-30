// 荒島共居 v0.0：一個人的島
// 地形（可以挖）、河、白天晚上、撿砍敲、零件蓋房子（支撐、倒塌）、走出來的路、地圖、存在手機裡。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeWater, WC } from './water.js?v=3';
import { makePhys } from './phys.js?v=1';
import { makeVox, MAT, MATINFO, VS as VOXS, CW as VOXCW } from './vox.js?v=6';

const VERSION = 'v0.0.1';
const SAVE_KEY = 'isle_v0';
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V3 = THREE.Vector3;

// ---------------- 亂數、雜訊 ----------------
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, y * f - i * 9.1); n += a; a *= 0.5; f *= 2; } return s / n; }

// ---------------- 世界資料 ----------------
const N = 384, CH = 32, NC = N / CH, VN = N + 1;
const H = new Float32Array(VN * VN);      // 現在的高度
const H0 = new Float32Array(VN * VN);     // 原本的高度（挖過的地方跟它比）
const WEAR = new Float32Array(VN * VN);   // 被踩過幾次（0～1），變成小路
const TN = new Float32Array(VN * VN);     // 草色的小變化
const K = (i, j) => j * VN + i;
const CX = N / 2, CZ = N / 2;
const MT = { x: CX + 62, z: CZ - 58 };     // 山
let RIVER = [];                           // 河的中心線 {x,z,bed,px,pz}

function hRaw(i, j) { i = clamp(i, 0, N); j = clamp(j, 0, N); return H[K(i, j)]; }
function h0At(x, z) { if (x < 0 || z < 0 || x > N || z > N) return -8; return H0[K(Math.round(x), Math.round(z))]; }
function hAt(x, z) {
  if (x < 0 || z < 0 || x > N || z > N) return -8;
  const i = Math.min(Math.floor(x), N - 1), j = Math.min(Math.floor(z), N - 1), fx = x - i, fz = z - j;
  const a = H[K(i, j)], b = H[K(i + 1, j)], c = H[K(i, j + 1)], d = H[K(i + 1, j + 1)];
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

// 雨水沖刷：模擬一顆一顆雨滴從高處流下來，帶走泥土、在低處放下，山上會沖出溝、山腳積出緩坡（跟真的地形一樣是算出來的）
const LOW_GEN = /Android [4-7]/.test(navigator.userAgent);
function erode(drops) {
  const r = rng(77);
  const add = (x, z, v) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
    H[K(i, j)] += v * (1 - fx) * (1 - fz); H[K(i + 1, j)] += v * fx * (1 - fz); H[K(i, j + 1)] += v * (1 - fx) * fz; H[K(i + 1, j + 1)] += v * fx * fz; };
  const take = (x, z, v) => { // 用 3x3 的刷子挖，不會挖出一個一個針孔
    const ci = Math.round(x), cj = Math.round(z); let tw = 0; const W = [];
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const w = Math.max(0, 1.6 - Math.hypot(ci + a - x, cj + b - z)); W.push(w); tw += w; }
    let q = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const w = W[q++] / tw; H[K(clamp(ci + a, 0, N), clamp(cj + b, 0, N))] -= v * w; } };
  for (let n = 0; n < drops; n++) {
    let x = 3 + r() * (N - 6), z = 3 + r() * (N - 6);
    if (hAt(x, z) < 1.5) continue;
    let dx = 0, dz = 0, sp = 1, water = 1, sed = 0;
    for (let life = 0; life < 45; life++) {
      const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
      const a = H[K(i, j)], b = H[K(i + 1, j)], c = H[K(i, j + 1)], d = H[K(i + 1, j + 1)];
      const gx = (b - a) * (1 - fz) + (d - c) * fz, gz = (c - a) * (1 - fx) + (d - b) * fx;
      const h = a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
      dx = dx * 0.15 - gx * 0.85; dz = dz * 0.15 - gz * 0.85;
      const L = Math.hypot(dx, dz); if (L < 1e-5) break; dx /= L; dz /= L;
      const nx = x + dx, nz = z + dz; if (nx < 2 || nz < 2 || nx > N - 2 || nz > N - 2) break;
      const dh = hAt(nx, nz) - h;
      const cap = Math.max(-dh * sp * water * 5, 0.008);
      if (sed > cap || dh > 0) { const dep = dh > 0 ? Math.min(dh, sed) : (sed - cap) * 0.3; sed -= dep; add(x, z, dep); }
      else { const er = Math.min((cap - sed) * 0.35, -dh); take(x, z, er); sed += er; }
      sp = Math.sqrt(Math.max(0.01, sp * sp - dh * 4)); water *= 0.985;
      x = nx; z = nz;
      if (h < 0.2) { add(x, z, sed * 0.6); break; }   // 到海邊，泥沙堆成沙灘
    }
  }
}
function genWorld() {
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const dx = i - CX, dz = j - CZ;
    const d = Math.hypot(dx, dz) / 168 + (fbm(i * 0.011, j * 0.011, 3) - 0.5) * 0.55;
    const mask = 1 - smooth(0.7, 0.98, d);
    const e = fbm(i * 0.018, j * 0.018, 4);
    const m = Math.max(0, 1 - Math.hypot(i - MT.x, j - MT.z) / 100);
    const mount = Math.pow(m, 1.5) * 27 * (0.7 + 0.6 * fbm(i * 0.045, j * 0.045, 3));
    let land = 1.2 + e * 7.5 + mount;
    let h = lerp(-7.5, land, mask);
    if (h > 0 && h < 2.6) h = h * 0.75 + (h - 1.3) * (h - 1.3) * 0.08; // 沙灘平一點
    const land2 = smooth(2.2, 4.5, h);
    h += (fbm(i * 0.08 + 3, j * 0.08, 3) - 0.5) * 0.9 * land2;                                   // 草地上的小起伏
    const rid = 1 - Math.abs(fbm(i * 0.03 + 11, j * 0.03 - 5, 3) * 2 - 1);                        // 山上的稜線
    h += Math.pow(rid, 3) * 5.5 * Math.pow(m, 1.2) * land2;
    if (h > 14) h = 14 + (h - 14) * 0.85 + Math.max(0, Math.sin((h - 14) * 1.3)) * 0.35;      // 高處一層一層的岩壁
    H[K(i, j)] = h;
    TN[K(i, j)] = fbm(i * 0.09 + 40, j * 0.09, 2);
  }
  erode(LOW_GEN ? 30000 : 60000);
  // 抹平一點：沖刷留下的小刺；沙灘被浪推平
  const T = new Float32Array(H.length);
  for (let pass = 0; pass < 3; pass++) {
    T.set(H);
    for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) {
      const k = K(i, j), h = T[k];
      const avg = (T[k - 1] + T[k + 1] + T[k - VN] + T[k + VN] + h * 2) / 6;
      const m = pass === 0 ? 0.5 : smooth(3.5, 1.5, h) * 0.9;
      H[k] = lerp(h, avg, m);
    }
  }
  // 河：從山腳往西南流到海
  const S = { x: MT.x - 30, z: MT.z + 22 }, E = { x: CX - 175, z: CZ + 70 };
  const pts = [];
  const L = Math.hypot(E.x - S.x, E.z - S.z), ux = (E.x - S.x) / L, uz = (E.z - S.z) / L;
  for (let s = 0; s <= L; s += 1) {
    const t = s / L, off = Math.sin(t * Math.PI * 3.2) * 15 * Math.sin(t * Math.PI);
    pts.push({ x: S.x + ux * s - uz * off, z: S.z + uz * s + ux * off });
  }
  let bed = null; RIVER = [];
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k];
    let hb = 0; for (let a = 0; a < 6; a++) hb += hAt(p.x + Math.cos(a) * 3, p.z + Math.sin(a) * 3); hb /= 6;
    bed = bed === null ? hb - 1.7 : Math.min(bed - 0.025, hb - 1.7);
    const q = pts[Math.min(k + 1, pts.length - 1)], r = pts[Math.max(k - 1, 0)];
    const tx = q.x - r.x, tz = q.z - r.z, tl = Math.hypot(tx, tz) || 1;
    RIVER.push({ x: p.x, z: p.z, bed, px: -tz / tl, pz: tx / tl });
    if (hb < -2.5) break;
  }
  const W = 3.4;
  for (const p of RIVER) {
    for (let j = Math.floor(p.z - 12); j <= p.z + 12; j++) for (let i = Math.floor(p.x - 12); i <= p.x + 12; i++) {
      if (i < 0 || j < 0 || i > N || j > N) continue;
      const d = Math.hypot(i - p.x, j - p.z);
      const tgt = d < W ? p.bed + (d / W) * (d / W) * 1.6 : p.bed + 1.6 + (d - W) * 0.55;
      const k = K(i, j); if (H[k] > tgt) H[k] = tgt;
    }
  }
  H0.set(H);
}

// ---------------- 畫面 ----------------
const cv = $('#cv');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.shadowMap.enabled = true;
renderer.autoClear = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
scene.fog = new THREE.Fog(0x7cc4e8, 90, 340);
const hemi = new THREE.HemisphereLight(0xdff3ff, 0x6b8a4a, 0.85); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.15);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

// 小工具：做有顏色的幾何形狀，可以合成一個
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _one = new V3(1, 1, 1);
function prep(g, col, m) {
  if (g.index) g = g.toNonIndexed();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (m) g.applyMatrix4(m);
  const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function mat(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { return new THREE.Matrix4().compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)).clone(), new V3(s, s, s)); }
function bx(w, h, d, x, y, z, col, rx = 0, ry = 0, rz = 0) { return prep(new THREE.BoxGeometry(w, h, d), col, mat(x, y, z, rx, ry, rz)); }
function shade(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return c; }
const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const vcFlat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

// ---------------- 地形 ----------------
const terrMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const GLSL_NOISE = `
float ih(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ih(i), ih(i + vec2(1, 0)), f.x), mix(ih(i + vec2(0, 1)), ih(i + vec2(1, 1)), f.x), f.y); }`;
// 哪些 8 公尺的直欄改用體積地形（1 = 是），高度圖在這些地方不畫
const MASKN = 48;
const maskData = new Uint8Array(MASKN * MASKN * 4);
const maskTex = new THREE.DataTexture(maskData, MASKN, MASKN, THREE.RGBAFormat); maskTex.needsUpdate = true;
const voxMat = new THREE.MeshLambertMaterial({ vertexColors: true });
function terrShader(sh, masked) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  if (masked) sh.uniforms.uMask = { value: maskTex };
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + (masked ? 'uniform sampler2D uMask;' : '') + GLSL_NOISE).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + (masked ? `
    { vec2 cc = vW.xz / 8.0, ci = floor(cc), fr = cc - ci;
      float mk = texture2D(uMask, (ci + 0.5) / ${MASKN}.0).r;
      if (mk > 0.5) {
        float d = 9.0;
        if (texture2D(uMask, (ci + vec2(-0.5, 0.5)) / ${MASKN}.0).r < 0.5) d = min(d, fr.x);
        if (texture2D(uMask, (ci + vec2(1.5, 0.5)) / ${MASKN}.0).r < 0.5) d = min(d, 1.0 - fr.x);
        if (texture2D(uMask, (ci + vec2(0.5, -0.5)) / ${MASKN}.0).r < 0.5) d = min(d, fr.y);
        if (texture2D(uMask, (ci + vec2(0.5, 1.5)) / ${MASKN}.0).r < 0.5) d = min(d, 1.0 - fr.y);
        if (d * 8.0 > 0.2) discard;
      } }` : '')).replace('#include <color_fragment>', `#include <color_fragment>
    float n1 = vn(vW.xz * 3.1), n2 = vn(vW.xz * 0.7 + 7.), n3 = vn(vW.xz * 11.);
    float green = clamp((diffuseColor.g - diffuseColor.r) * 6., 0., 1.);
    diffuseColor.rgb *= 0.93 + n1 * 0.09 + n2 * 0.06 + (n3 - 0.5) * 0.06 * green;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.98, 1.05, 0.9), green * n2 * 0.5);
    float wet = (1. - smoothstep(0.05, 0.6, vW.y)) * step(-0.4, vW.y) * (1. - green);
    diffuseColor.rgb *= 1. - wet * 0.28;`);
}
terrMat.onBeforeCompile = sh => terrShader(sh, true);
voxMat.onBeforeCompile = sh => terrShader(sh, false);
const chunks = [];
const SAND = [0.93, 0.84, 0.6], DIRT = [0.56, 0.4, 0.25], ROCK = [0.56, 0.54, 0.5];
function tcol(i, j, out, o) {
  const k = K(i, j), h = H[k];
  const hx = hRaw(i + 1, j) - hRaw(i - 1, j), hz = hRaw(i, j + 1) - hRaw(i, j - 1);
  const ny = 2 / Math.sqrt(hx * hx + 4 + hz * hz);
  const n = TN[k];
  let r = 0.4 + n * 0.12, g = 0.68 + n * 0.1, b = 0.28 + n * 0.04;
  const s = 1 - smooth(1.3, 2.1, h);
  r = lerp(r, SAND[0], s); g = lerp(g, SAND[1], s); b = lerp(b, SAND[2], s);
  const rk = Math.max(smooth(0.86, 0.72, ny), smooth(21, 25, h) * 0.8);
  r = lerp(r, ROCK[0], rk); g = lerp(g, ROCK[1], rk); b = lerp(b, ROCK[2], rk);
  const dug = Math.min(1, Math.abs(h - H0[k]) * 2.5);
  const deep = smooth(1.3, 2.0, H0[k] - h);
  const w = Math.max(smooth(0.1, 0.62, WEAR[k]) * (1 - s * 0.55), dug);
  r = lerp(r, DIRT[0] + n * 0.05, w); g = lerp(g, DIRT[1] + n * 0.04, w); b = lerp(b, DIRT[2], w);
  if (deep > 0) { r = lerp(r, 0.5 + n * 0.08, deep); g = lerp(g, 0.48 + n * 0.07, deep); b = lerp(b, 0.45 + n * 0.05, deep); }
  if (H0[k] - h > 0.3) { const ao = 1 - smooth(0.3, 9, H0[k] - h) * 0.55; r *= ao; g *= ao; b *= ao; }   // 洞越深越暗，看得出是洞
  if (h < 0 && H0[k] < 0.5) { const f = smooth(0, -6, h); r *= 1 - f * 0.45; g *= 1 - f * 0.3; b *= 1 - f * 0.1; }
  out[o] = r; out[o + 1] = g; out[o + 2] = b;
  return ny;
}
function buildChunks() {
  const n = CH + 1;
  const idx = [];
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
  for (let cz = 0; cz < NC; cz++) for (let cx = 0; cx < NC; cx++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, terrMat); m.receiveShadow = true;
    const c = { cx, cz, mesh: m, dirtyC: false, dirtyG: false };
    chunks.push(c); scene.add(m); updChunk(c, true);
  }
}
function updChunk(c, geo) {
  const n = CH + 1, g = c.mesh.geometry, P = g.attributes.position.array, Nn = g.attributes.normal.array, C = g.attributes.color.array;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const gi = c.cx * CH + i, gj = c.cz * CH + j, o = (j * n + i) * 3;
    if (geo) {
      P[o] = gi; P[o + 1] = H[K(gi, gj)]; P[o + 2] = gj;
      const hx = hRaw(gi + 1, gj) - hRaw(gi - 1, gj), hz = hRaw(gi, gj + 1) - hRaw(gi, gj - 1);
      const l = Math.sqrt(hx * hx + 4 + hz * hz); Nn[o] = -hx / l; Nn[o + 1] = 2 / l; Nn[o + 2] = -hz / l;
    }
    tcol(gi, gj, C, o);
  }
  if (geo) { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); }
  g.attributes.color.needsUpdate = true;
  c.dirtyC = false; c.dirtyG = false;
}
function markArea(x, z, r, geo) {
  const a = Math.max(0, Math.floor((x - r - 1) / CH)), b = Math.min(NC - 1, Math.floor((x + r + 1) / CH));
  const c = Math.max(0, Math.floor((z - r - 1) / CH)), d = Math.min(NC - 1, Math.floor((z + r + 1) / CH));
  for (let cz = c; cz <= d; cz++) for (let cx = a; cx <= b; cx++) { const ch = chunks[cz * NC + cx]; ch.dirtyC = true; if (geo) ch.dirtyG = true; }
}

// 海、河
const seaMat = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 1, shininess: 90, specular: 0x88ccee, depthWrite: false });
const U = { uTime: { value: 0 } };
seaMat.onBeforeCompile = sh => {
  sh.uniforms.uTime = U.uTime;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float depth; varying float vD; varying vec3 vW; uniform float uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vD = depth; vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
      transformed.y += (sin(wp.x * 0.35 + uTime * 1.3) + sin(wp.z * 0.27 - uTime * 1.1)) * 0.04 * smoothstep(0.2, 2.0, depth);`)
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD; varying vec3 vW; uniform float uTime;' + GLSL_NOISE)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float dd = vD + (vn(vW.xz * 0.6 + uTime * 0.15) - 0.5) * 0.5;
      vec3 shallow = vec3(0.42, 0.86, 0.86), mid = vec3(0.2, 0.64, 0.86), deep = vec3(0.1, 0.42, 0.74);
      vec3 wc = mix(shallow, mid, smoothstep(0.1, 1.6, dd)); wc = mix(wc, deep, smoothstep(1.6, 6.0, dd));
      float rip = vn(vW.xz * 1.4 + vec2(uTime * 0.4, uTime * 0.25)) * vn(vW.xz * 2.3 - vec2(uTime * 0.3, -uTime * 0.2));
      wc += smoothstep(0.42, 0.6, rip) * 0.12;
      float band = sin(vD * 9.0 - uTime * 2.2) * 0.5 + 0.5;
      float foam = (1. - smoothstep(0.02, 0.45, vD)) * (0.55 + 0.45 * band) + (1. - smoothstep(0.0, 0.08, vD)) * 0.5;
      foam *= smoothstep(0.25, 0.55, vn(vW.xz * 2.2 + uTime * 0.3) + 0.25);
      wc = mix(wc, vec3(1.0), clamp(foam, 0., 1.) * 0.85);
      diffuseColor.rgb *= wc;
      diffuseColor.a = mix(0.62, 0.9, smoothstep(0.1, 3.0, vD)) + foam * 0.2;`);
};
function buildSea() {
  // 海只放在原本就是海的地方（4 公尺一格），島上挖洞不會莫名冒出水；地圖外面用四片大海
  const pos = [], dep = [], C = 2, BIG = 1100;
  const d0 = (x, z) => x < 0 || z < 0 || x > N || z > N ? 9 : Math.max(0, -H0[K(x, z)]);
  const quad = (x0, z0, x1, z1, far) => { for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]) { pos.push(x, 0, z); dep.push(far ? 9 : d0(x, z)); } };
  for (let j = 0; j < N; j += C) for (let i = 0; i < N; i += C) {
    let mn = 99; for (let b = 0; b <= C; b++) for (let a = 0; a <= C; a++) mn = Math.min(mn, H0[K(Math.min(N, i + a), Math.min(N, j + b))]);
    if (mn < 0.3) quad(i, j, i + C, j + C);
  }
  quad(-BIG, -BIG, N + BIG, 0, 1); quad(-BIG, N, N + BIG, N + BIG, 1); quad(-BIG, 0, 0, N, 1); quad(N, 0, N + BIG, N, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('depth', new THREE.Float32BufferAttribute(dep, 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, seaMat); m.renderOrder = 1; scene.add(m);
}
function buildRiver() {
  const pos = [], ix = [];
  for (let k = 0; k < RIVER.length; k++) {
    const p = RIVER[k], w = 3.0, y = Math.max(p.bed + 1.2, 0.02);
    pos.push(p.x + p.px * w, y, p.z + p.pz * w, p.x - p.px * w, y, p.z - p.pz * w);
    if (k > 0) { const a = (k - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: 0x4fb3e0, transparent: true, opacity: 0.85, shininess: 90, side: THREE.DoubleSide }));
  scene.add(m);
}
function waterY(x, z) { // 這裡有沒有水，水面多高
  let y = 0;
  for (let k = 0; k < RIVER.length; k += 2) { const p = RIVER[k]; if (Math.abs(p.x - x) < 4 && Math.abs(p.z - z) < 4 && Math.hypot(p.x - x, p.z - z) < 3) y = Math.max(y, p.bed + 1.2); }
  return y;
}

// 星星
const stars = (() => {
  const r = rng(99), p = [];
  for (let i = 0; i < 700; i++) { const a = r() * Math.PI * 2, b = Math.acos(r() * 0.95); p.push(Math.cos(a) * Math.sin(b) * 420, Math.cos(b) * 420, Math.sin(a) * Math.sin(b) * 420); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
  scene.add(m); return m;
})();

// ---------------- 樹、石頭、地上的東西 ----------------
const RES = [];   // 全部可以採的東西
const TREE_GEO = [
  { trunk: prep(new THREE.CylinderGeometry(0.17, 0.27, 2.4, 7), 0x8a5a33, mat(0, 1.2, 0)),
    leaf: mergeGeometries([prep(new THREE.IcosahedronGeometry(1.35, 0), 0xffffff, mat(0, 3.0, 0)), prep(new THREE.IcosahedronGeometry(0.95, 0), 0xf2f2f2, mat(0.75, 2.45, 0.3)), prep(new THREE.IcosahedronGeometry(0.85, 0), 0xe8e8e8, mat(-0.6, 2.55, -0.45))]) },
  { trunk: prep(new THREE.CylinderGeometry(0.15, 0.23, 1.8, 7), 0x7a4e2c, mat(0, 0.9, 0)),
    leaf: mergeGeometries([prep(new THREE.ConeGeometry(1.4, 1.7, 7), 0xffffff, mat(0, 2.0, 0)), prep(new THREE.ConeGeometry(1.05, 1.5, 7), 0xf0f0f0, mat(0, 2.9, 0, 0, 0.4)), prep(new THREE.ConeGeometry(0.7, 1.2, 7), 0xe6e6e6, mat(0, 3.7, 0, 0, 0.8))]) },
];
const ROCK_GEO = (() => { const g = new THREE.DodecahedronGeometry(1, 0); const p = g.attributes.position; const r = rng(5); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.85 + r() * 0.3), p.getY(i) * (0.7 + r() * 0.2), p.getZ(i) * (0.85 + r() * 0.3)); return prep(g, 0xffffff); })();
const STICK_GEO = mergeGeometries([prep(new THREE.CylinderGeometry(0.045, 0.06, 0.95, 5), 0x8a5a33, mat(0, 0.06, 0, 0, 0, Math.PI / 2)), prep(new THREE.CylinderGeometry(0.03, 0.035, 0.35, 5), 0x7a4e2c, mat(0.15, 0.06, 0.12, 0, 0.9, Math.PI / 2))]);
const PEBBLE_GEO = mergeGeometries([prep(new THREE.DodecahedronGeometry(0.2, 0), 0x9a958c, mat(0, 0.1, 0, 0, 0, 0, 1)), prep(new THREE.DodecahedronGeometry(0.13, 0), 0x8a857c, mat(0.22, 0.07, 0.1))]);
const BUSH_GEO = mergeGeometries([prep(new THREE.IcosahedronGeometry(0.5, 0), 0x6aa84f, mat(0, 0.3, 0)), prep(new THREE.IcosahedronGeometry(0.36, 0), 0x7cbb5a, mat(0.35, 0.22, 0.15)), prep(new THREE.IcosahedronGeometry(0.33, 0), 0x5e9a46, mat(-0.32, 0.2, -0.12))]);
const IM = {};
function makeIM(key, geo, count, matl, shadow = true) {
  const m = new THREE.InstancedMesh(geo, matl, Math.max(1, count)); m.castShadow = shadow; m.receiveShadow = true;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; IM[key] = m; scene.add(m); return m;
}
const RDEF = {
  tree: { n: '樹', hp: 6, max: 2.5 },
  rock: { n: '大石頭', hp: 5, max: 2.4 },
  stick: { n: '樹枝', hp: 1, max: 1.8 },
  pebble: { n: '小石頭', hp: 1, max: 1.8 },
  bush: { n: '草叢', hp: 1, max: 1.9 },
};
function genRes() {
  const r = rng(2024);
  const ok = (x, z, lo, hi, sl) => { const h = hAt(x, z); if (h < lo || h > hi) return false; const s = Math.abs(hAt(x + 1, z) - hAt(x - 1, z)) + Math.abs(hAt(x, z + 1) - hAt(x, z - 1)); return s < sl; };
  const nearRiver = (x, z) => { for (let k = 0; k < RIVER.length; k += 3) if (Math.hypot(RIVER[k].x - x, RIVER[k].z - z) < 6) return true; return false; };
  const add = (type, x, z, extra) => RES.push(Object.assign({ type, x, z, y: hAt(x, z), rot: r() * 6.28, s: 1, hp: RDEF[type].hp, gone: 0, shake: 0 }, extra));
  for (let j = 4; j < N - 4; j += 4.2) for (let i = 4; i < N - 4; i += 4.2) {
    const x = i + (r() - 0.5) * 3.6, z = j + (r() - 0.5) * 3.6;
    const f = fbm(x * 0.025 + 7, z * 0.025, 3);
    if (f > 0.53 && r() < (f - 0.5) * 3.2 && ok(x, z, 2.6, 19, 2.2) && !nearRiver(x, z) && Math.hypot(x - CX, z - (CZ + 150)) > 14)
      add('tree', x, z, { kind: hAt(x, z) > 11 || r() < 0.25 ? 1 : 0, s: 0.85 + r() * 0.45, tint: r() });
  }
  for (let n = 0; n < 900 && RES.filter(o => o.type === 'rock').length < 130; n++) {
    const x = 10 + r() * (N - 20), z = 10 + r() * (N - 20);
    if (ok(x, z, 4, 26, 4) && (hAt(x, z) > 9 || r() < 0.3)) add('rock', x, z, { s: 0.7 + r() * 0.8, tint: r() });
  }
  for (let n = 0; n < 6000; n++) {
    const x = 6 + r() * (N - 12), z = 6 + r() * (N - 12), h = hAt(x, z);
    if (h < 0.4 || h > 20) continue;
    const t = r();
    const f = fbm(x * 0.025 + 7, z * 0.025, 3);
    if (f > 0.5 && t < 0.07 && ok(x, z, 2, 18, 3)) add('stick', x, z, {});
    else if ((h < 2.2 || nearRiver(x, z) || h > 9) && t < 0.05) add('pebble', x, z, {});
    else if (f < 0.55 && h > 2.4 && t < 0.045 && ok(x, z, 2.4, 14, 2)) add('bush', x, z, { s: 0.8 + r() * 0.5 });
  }
  // 出生的沙灘旁邊一定有一些
  const sp = spawnPoint();
  for (let k = 0; k < 6; k++) { const a = k * 1.1 + 0.3, d = 3 + k * 0.9; add(k % 2 ? 'pebble' : 'stick', sp.x + Math.cos(a) * d, sp.z - 3 - Math.abs(Math.sin(a) * d), {}); }
  const cnt = {}; RES.forEach(o => { const key = o.type === 'tree' ? 'tree' + o.kind : o.type; o.im = key; o.ii = (cnt[key] = (cnt[key] || 0) + 1) - 1; });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  for (const kd of [0, 1]) {
    makeIM('tree' + kd, TREE_GEO[kd].trunk, cnt['tree' + kd], vcFlat);
    makeIM('leaf' + kd, TREE_GEO[kd].leaf, cnt['tree' + kd], leafMat);
  }
  makeIM('rock', ROCK_GEO, cnt.rock, new THREE.MeshLambertMaterial({ color: 0xa29d93, flatShading: true }));
  makeIM('stick', STICK_GEO, cnt.stick, vcFlat, false);
  makeIM('pebble', PEBBLE_GEO, cnt.pebble, vcFlat, false);
  makeIM('bush', BUSH_GEO, cnt.bush, vcFlat);
  const c = new THREE.Color();
  for (const o of RES) {
    if (o.type === 'tree') { c.setHSL(o.kind ? 0.36 + o.tint * 0.04 : 0.25 + o.tint * 0.08, 0.5, o.kind ? 0.32 : 0.42 + o.tint * 0.06); IM['leaf' + o.kind].setColorAt(o.ii, c); }
    if (o.type === 'rock') { c.setRGB(0.95 + o.tint * 0.1, 0.95 + o.tint * 0.08, 0.95); IM.rock.setColorAt(o.ii, c); }
    setRes(o);
  }
  for (const k in IM) if (IM[k].instanceColor) IM[k].instanceColor.needsUpdate = true;
}
const _mm = new THREE.Matrix4(), _p = new V3(), _s = new V3();
function setRes(o) {
  const vis = !o.gone;
  _s.setScalar(vis ? o.s : 0);
  if (o.type === 'rock') _s.set(vis ? o.s * 1.2 : 0, vis ? o.s : 0, vis ? o.s : 0);
  const sh = o.shake > 0 ? Math.sin(o.shake * 40) * o.shake * 0.25 : 0;
  _q.setFromEuler(_e.set(sh, o.rot, sh * 0.6));
  _p.set(o.x, o.y - (o.type === 'rock' ? 0.25 * o.s : 0), o.z);
  _mm.compose(_p, _q, _s);
  IM[o.im].setMatrixAt(o.ii, _mm); IM[o.im].instanceMatrix.needsUpdate = true;
  if (o.type === 'tree') { IM['leaf' + o.kind].setMatrixAt(o.ii, _mm); IM['leaf' + o.kind].instanceMatrix.needsUpdate = true; }
}

// ---------------- 草、小花（只長在你附近，踩出來的路、挖過的地方、房子裡面不長） ----------------
const LOW = /Android [4-7]|iPhone OS (9|1[0-3])_/.test(navigator.userAgent) || (navigator.deviceMemory && navigator.deviceMemory <= 3);
const GR = { R: LOW ? 18 : 26, S: 0.75, cx: -999, cz: -999, again: false };
const grassGeo = (() => {
  const parts = [];
  for (let b = 0; b < 5; b++) {
    const a = b / 5 * Math.PI * 2 + b * 0.7, h = 0.3 + (b % 3) * 0.09, w = 0.055, lean = 0.12 + (b % 2) * 0.08;
    const g = new THREE.BufferGeometry();
    const ox = Math.cos(a) * 0.06, oz = Math.sin(a) * 0.06, tx = Math.cos(a) * lean, tz = Math.sin(a) * lean, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    g.setAttribute('position', new THREE.Float32BufferAttribute([ox - px, 0, oz - pz, ox + px, 0, oz + pz, ox + tx, h, oz + tz], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute([0.3, 0.52, 0.2, 0.3, 0.52, 0.2, 0.62, 0.84, 0.38], 3));
    parts.push(g);
  }
  return mergeGeometries(parts);
})();
const flowerGeo = mergeGeometries([
  prep(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 3), 0x4f8a35, mat(0, 0.16, 0)),
  prep(new THREE.OctahedronGeometry(0.075, 0), 0xffffff, mat(0, 0.34, 0, 0, 0, 0, 1)),
  prep(new THREE.SphereGeometry(0.035, 5, 4), 0xffd23f, mat(0, 0.37, 0.02)),
]);
function windMat(base) {
  const m = new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, base));
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      float sway = sin(uTime * 1.8 + ip.x * 0.31 + ip.y * 0.23) * 0.6 + sin(uTime * 3.1 + ip.x * 0.9) * 0.25;
      transformed.x += sway * 0.07 * position.y * 2.5; transformed.z += sway * 0.04 * position.y * 2.5;`);
  };
  return m;
}
const GMAX = Math.ceil(Math.PI * GR.R * GR.R / (GR.S * GR.S) * 1.05);
const grassIM = new THREE.InstancedMesh(grassGeo, windMat({}), GMAX); grassIM.frustumCulled = false; grassIM.receiveShadow = true; scene.add(grassIM);
const flowerIM = new THREE.InstancedMesh(flowerGeo, windMat({}), 700); flowerIM.frustumCulled = false; scene.add(flowerIM);
const FLC = [0xffffff, 0xffe066, 0xff9ecb, 0xb99cff, 0xff8a5c].map(c => new THREE.Color(c));
function grassAt(x, z) { // 0 = 不長，>0 = 草的高度倍數
  const h = hAt(x, z); if (h < 1.9 || h > 22) return 0;
  if (VOX && VOX.isCol(x, z) && Math.abs(VOX.groundBelow(x, z, h + 0.6) - h) > 0.12) return 0;
  const i = Math.round(x), j = Math.round(z), k = K(clamp(i, 0, N), clamp(j, 0, N));
  if (Math.abs(H[k] - H0[k]) > 0.15) return 0;
  const sl = Math.abs(hAt(x + 0.7, z) - hAt(x - 0.7, z)) + Math.abs(hAt(x, z + 0.7) - hAt(x, z - 0.7));
  if (sl > 1.5) return 0;
  const w = WEAR[k]; if (w > 0.32) return 0;
  return (1 - w * 2.2) * (1 - smooth(1.9, 2.6, 4.5 - h) * 0) * clamp(1.6 - sl, 0.3, 1);
}
function rebuildGrass() {
  const R = GR.R, S = GR.S, cx = P.pos.x, cz = P.pos.z;
  GR.cx = cx; GR.cz = cz; GR.again = false;
  const near = PCS.filter(p => Math.abs(p.x - cx) < R + 3 && Math.abs(p.z - cz) < R + 3);
  let n = 0, f = 0; const c = new THREE.Color();
  for (let gz = Math.floor((cz - R) / S); gz <= (cz + R) / S; gz++) for (let gx = Math.floor((cx - R) / S); gx <= (cx + R) / S; gx++) {
    const r1 = hash2(gx, gz), r2 = hash2(gx + 917, gz - 311), r3 = hash2(gx - 77, gz + 1237);
    const x = (gx + r1) * S, z = (gz + r2) * S;
    if ((x - cx) ** 2 + (z - cz) ** 2 > R * R || n >= GMAX) continue;
    const dens = TN[K(clamp(Math.round(x), 0, N), clamp(Math.round(z), 0, N))];
    if (r3 > 0.35 + dens * 0.8) continue;
    const gh = grassAt(x, z); if (gh <= 0) continue;
    if (near.some(p => x > p.box[0] - 0.1 && x < p.box[3] + 0.1 && z > p.box[2] - 0.1 && z < p.box[5] + 0.1 && p.box[1] < hAt(x, z) + 1.2)) continue;
    const y = hAt(x, z) - 0.02, sc = (0.75 + r1 * 0.6) * gh, rot = r2 * 6.28;
    if (r3 < 0.025 && f < 700) {
      _mm.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, rot, 0)), _s.setScalar(0.8 + r2 * 0.5)); flowerIM.setMatrixAt(f, _mm); flowerIM.setColorAt(f, FLC[Math.floor(r1 * FLC.length)]); f++;
    }
    _mm.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, rot, 0)), _s.set(sc, sc * (0.8 + r3 * 0.5), sc));
    grassIM.setMatrixAt(n, _mm);
    c.setHSL(0.24 + dens * 0.07, 0.45, 0.62 + r2 * 0.18); grassIM.setColorAt(n, c);
    n++;
  }
  grassIM.count = n; flowerIM.count = f;
  grassIM.instanceMatrix.needsUpdate = true; flowerIM.instanceMatrix.needsUpdate = true;
  if (grassIM.instanceColor) grassIM.instanceColor.needsUpdate = true; if (flowerIM.instanceColor) flowerIM.instanceColor.needsUpdate = true;
}

// ---------------- 人物（程式做的 Q 版） ----------------
function makeChar() {
  const g = new THREE.Group();
  const skin = 0xf3c9a5, shirt = 0x4f9dde, pants = 0x3b4a6b, hair = 0x4a3020;
  const body = new THREE.Mesh(mergeGeometries([bx(0.62, 0.62, 0.4, 0, 0.98, 0, shirt), bx(0.64, 0.12, 0.42, 0, 0.7, 0, 0x6b4a2a)]), vcFlat);
  const head = new THREE.Group(); head.position.y = 1.32;
  head.add(new THREE.Mesh(mergeGeometries([
    prep(new THREE.SphereGeometry(0.42, 14, 10), skin, mat(0, 0.36, 0)),
    prep(new THREE.SphereGeometry(0.44, 14, 10, 0, Math.PI * 2, 0, 1.25), hair, mat(0, 0.4, -0.03, -0.25)),
    prep(new THREE.SphereGeometry(0.06, 8, 6), 0x2b1d14, mat(-0.15, 0.36, 0.38)),
    prep(new THREE.SphereGeometry(0.06, 8, 6), 0x2b1d14, mat(0.15, 0.36, 0.38)),
    prep(new THREE.SphereGeometry(0.05, 8, 6), 0xf29b8f, mat(-0.25, 0.25, 0.33)),
    prep(new THREE.SphereGeometry(0.05, 8, 6), 0xf29b8f, mat(0.25, 0.25, 0.33)),
  ]), vcMat));
  const limb = (w, h, col, x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = new THREE.Mesh(mergeGeometries([bx(w, h, w, 0, -h / 2, 0, col), prep(new THREE.SphereGeometry(w * 0.62, 8, 6), col === shirt ? skin : 0x4a3a2a, mat(0, -h, 0))]), vcMat); p.add(m); return p; };
  const armL = limb(0.18, 0.5, shirt, -0.41, 1.22), armR = limb(0.18, 0.5, shirt, 0.41, 1.22);
  const legL = limb(0.22, 0.6, pants, -0.15, 0.66), legR = limb(0.22, 0.6, pants, 0.15, 0.66);
  const hand = new THREE.Group(); hand.position.set(0, -0.55, 0.05); armR.add(hand);
  g.add(body, head, armL, armR, legL, legR);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { armL, armR, legL, legR, head, hand };
  return g;
}
const TIERCOL = { 1: 0x8c8c8c, 2: 0xc87a3e, 3: 0x5d6470 };
function toolMesh(id) {
  const parts = [], k = TOOLKIND[id] ? TOOLKIND[id][0] : id, hc = TIERCOL[TOOLKIND[id] ? TOOLKIND[id][1] : 1];
  const handle = (l = 0.85) => bx(0.07, l, 0.07, 0, -0.05, 0.0, 0x9a6a3c);
  if (k === 'axe') parts.push(handle(), bx(0.06, 0.26, 0.3, 0, 0.3, 0.14, hc), bx(0.07, 0.1, 0.1, 0, 0.3, 0, 0x5a7a3a));
  if (k === 'pick') parts.push(handle(), bx(0.07, 0.09, 0.66, 0, 0.32, 0, hc, 0.22), bx(0.08, 0.1, 0.1, 0, 0.32, 0, 0x5a7a3a));
  if (k === 'shovel') parts.push(handle(1.0), bx(0.3, 0.36, 0.05, 0, -0.62, 0.02, TOOLKIND[id] && TOOLKIND[id][1] > 1 ? hc : 0xb98a55));
  if (k === 'bow') { const g2 = new THREE.TorusGeometry(0.42, 0.025, 5, 16, Math.PI * 0.9); parts.push(prep(g2, 0x7a4e2c, mat(0, 0.1, 0, 0, 0, -Math.PI * 0.45)), bx(0.008, 0.78, 0.008, 0.085, 0.1, 0, 0xeeeeee)); }
  if (k === 'knife') parts.push(bx(0.07, 0.3, 0.07, 0, -0.1, 0, 0x7a4e2c), bx(0.03, 0.32, 0.09, 0, 0.2, 0, 0x3c3a40), bx(0.09, 0.06, 0.09, 0, 0.05, 0, 0x5a7a3a));
  if (id === 'hammer') parts.push(handle(0.7), bx(0.16, 0.16, 0.36, 0, 0.27, 0, 0x8c8c8c));
  if (!parts.length) return null;
  const m = new THREE.Mesh(mergeGeometries(parts), vcFlat); m.castShadow = true;
  m.rotation.x = Math.PI / 2; m.position.z = 0.1;
  return m;
}

// ---------------- 零件（蓋房子） ----------------
const PDEF = {
  floor: { n: '地板', box: [-1, 0, -1, 1, 0.2, 1], snap: 'cell', cost: { wood: { wood: 2 }, stone: { stone: 3 } } },
  wall: { n: '牆', box: [-1, 0, -0.12, 1, 2.5, 0.12], snap: 'edge', vert: 1, cost: { wood: { wood: 3 }, stone: { stone: 4 } } },
  door: { n: '門', box: [-1, 0, -0.12, 1, 2.5, 0.12], snap: 'edge', vert: 1, cost: { wood: { wood: 4 }, stone: { stone: 4, wood: 1 } } },
  window: { n: '窗', box: [-1, 0, -0.12, 1, 2.5, 0.12], snap: 'edge', vert: 1, cost: { wood: { wood: 3 }, stone: { stone: 4 } } },
  pillar: { n: '柱子', box: [-0.17, 0, -0.17, 0.17, 2.5, 0.17], snap: 'corner', vert: 1, cost: { wood: { wood: 1 }, stone: { stone: 2 } } },
  stairs: { n: '樓梯', box: [-1, 0, -1, 1, 2.5, 1], snap: 'cell', cost: { wood: { wood: 4 }, stone: { stone: 5 } } },
  roof: { n: '斜屋頂', box: [-1, 0, -1, 1, 1.3, 1], snap: 'cell', cost: { wood: { wood: 2 }, stone: { stone: 3 } } },
  fire: { n: '營火', box: [-0.6, 0, -0.6, 0.6, 0.45, 0.6], snap: 'free', one: 1, use: 1, cost: { any: { wood: 3, stone: 4 } } },
  bench: { n: '工作台', box: [-0.8, 0, -0.45, 0.8, 0.95, 0.45], snap: 'free', one: 1, cost: { any: { stick: 6, stone: 3, fiber: 2 } } },
  torch: { n: '火把', box: [-0.1, 0, -0.1, 0.1, 1.6, 0.1], snap: 'free', one: 1, cost: { any: { stick: 1, fiber: 1 } } },
  gwin: { n: '玻璃窗', box: [-1, 0, -0.12, 1, 2.5, 0.12], snap: 'edge', vert: 1, cost: { wood: { wood: 3, glass: 2 } } },
  furnace: { n: '熔爐', box: [-0.7, 0, -0.7, 0.7, 1.6, 0.7], snap: 'free', one: 1, use: 1, cost: { any: { stone: 15, clay: 8 } } },
  chest: { n: '儲物箱', box: [-0.5, 0, -0.35, 0.5, 0.75, 0.35], snap: 'free', one: 1, use: 1, cost: { any: { wood: 8, rope: 2 } } },
  bed: { n: '床', box: [-0.55, 0, -1.05, 0.55, 0.55, 1.05], snap: 'free', one: 1, use: 1, cost: { any: { wood: 6, rope: 2, leaves: 8 } } },
};
// 磚：熔爐燒黏土做的，比石頭更耐打；茅草：樹葉綁的，便宜但很脆
for (const t of ['floor', 'wall', 'door', 'window', 'pillar', 'stairs', 'roof']) PDEF[t].cost.brick = { floor: { brick: 3 }, wall: { brick: 5 }, door: { brick: 4, wood: 2 }, window: { brick: 4 }, pillar: { brick: 2 }, stairs: { brick: 6 }, roof: { brick: 3 } }[t];
PDEF.roof.cost.thatch = { leaves: 6, stick: 2 };
PDEF.wall.cost.thatch = { leaves: 8, stick: 3 };
const PORDER = ['floor', 'wall', 'door', 'window', 'pillar', 'stairs', 'roof', 'fire', 'torch'];
const MATN = { wood: '木', stone: '石', brick: '磚', thatch: '茅草' };
const SMAX = 4;   // 從貼地的地方橫著接出去，最多 3 格
const PCS = [];
let pid = 1;
const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa940 }), flameMat2 = new THREE.MeshBasicMaterial({ color: 0xfff0a0 });
const FLAMES = [];
function costOf(t, m) { const c = PDEF[t].cost; return c.any || c[m]; }
function pieceGeo(t, m) {
  const W = m === 'stone' || m === 'brick', p = [];
  const PAL = { wood: [0xb4804b, 0xa06d3c, 0x7a4f2a], stone: [0xa9a39a, 0x958f86, 0x7e7870], brick: [0xb5523b, 0xa14736, 0x8f8578], thatch: [0xd9b860, 0xc9a54c, 0x8a6a35] };
  const [c1, c2, c3] = PAL[m] || PAL.wood;
  if (t === 'floor') {
    if (W) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) p.push(bx(0.97, 0.2, 0.97, -0.5 + a, 0.1, -0.5 + b, (a + b) % 2 ? c1 : c2));
    else for (let i = 0; i < 4; i++) p.push(bx(2, 0.2, 0.47, 0, 0.1, -0.75 + i * 0.5, i % 2 ? c1 : c2));
  }
  const wallBody = (holeX, holeY0, holeY1) => {
    if (W) {
      for (let r = 0; r < 5; r++) {
        const y0 = r * 0.5, ws = r % 2 ? [0.33, 0.67, 0.67, 0.33] : [0.67, 0.66, 0.67];
        let x = -1;
        for (let q = 0; q < ws.length; q++) {
          const w = ws[q], cx = x + w / 2; x += w;
          if (holeX && Math.abs(cx) < holeX && y0 + 0.25 > holeY0 && y0 + 0.25 < holeY1) continue;
          p.push(bx(w - 0.03, 0.47, 0.24, cx, y0 + 0.25, 0, (r + q) % 3 ? c1 : c2));
        }
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const cx = -0.8 + i * 0.4;
        if (holeX && Math.abs(cx) < holeX) { p.push(bx(0.38, holeY0, 0.2, cx, holeY0 / 2, 0, i % 2 ? c1 : c2)); if (holeY1 < 2.5) p.push(bx(0.38, 2.5 - holeY1, 0.2, cx, (2.5 + holeY1) / 2, 0, i % 2 ? c1 : c2)); continue; }
        p.push(bx(0.38, 2.5, 0.2, cx, 1.25, 0, i % 2 ? c1 : c2));
      }
      p.push(bx(2.04, 0.16, 0.26, 0, 0.3, 0, c3), bx(2.04, 0.16, 0.26, 0, 2.38, 0, c3));
    }
  };
  if (t === 'wall') wallBody();
  if (t === 'window') { wallBody(0.62, 1.0, 1.9); p.push(bx(1.3, 0.08, 0.32, 0, 1.0, 0, c3), bx(0.06, 0.9, 0.06, 0, 1.45, 0, c3), bx(1.2, 0.06, 0.06, 0, 1.45, 0, c3)); }
  if (t === 'door') {
    p.push(bx(0.4, 2.5, 0.24, -0.8, 1.25, 0, c1), bx(0.4, 2.5, 0.24, 0.8, 1.25, 0, c1), bx(1.2, 0.4, 0.24, 0, 2.3, 0, c2), bx(1.3, 0.12, 0.28, 0, 2.1, 0, c3));
  }
  if (t === 'pillar') p.push(bx(0.32, 2.5, 0.32, 0, 1.25, 0, c1), bx(0.4, 0.14, 0.4, 0, 0.07, 0, c3), bx(0.4, 0.14, 0.4, 0, 2.43, 0, c3));
  if (t === 'stairs') {
    for (let i = 0; i < 5; i++) { const h = (i + 1) * 0.5; p.push(bx(2, h, 0.4, 0, h / 2, 0.8 - i * 0.4, i % 2 ? c1 : c2)); }
  }
  if (t === 'roof') {
    const ang = Math.atan2(1.25, 2), L = Math.hypot(2, 1.25);
    const rc1 = m === 'stone' ? 0x66707c : m === 'brick' ? 0xc0643a : m === 'thatch' ? 0xd9b860 : 0x9c4f3a, rc2 = m === 'stone' ? 0x58616c : m === 'brick' ? 0xa85432 : m === 'thatch' ? 0xc4a14a : 0x8a4432;
    for (let i = 0; i < 4; i++) {
      const s = -L / 2 + L / 8 + i * L / 4, y = 0.62 - Math.sin(ang) * s + 0.08, z = Math.cos(ang) * s;
      p.push(bx(2.12, 0.1, L / 4 + 0.03, 0, y + (i % 2) * 0.02, z, i % 2 ? rc1 : rc2, ang));
    }
  }
  if (t === 'fire') {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.push(prep(new THREE.DodecahedronGeometry(0.15, 0), i % 2 ? 0x8f8a80 : 0xa39e94, mat(Math.cos(a) * 0.45, 0.1, Math.sin(a) * 0.45))); }
    p.push(bx(0.7, 0.12, 0.12, 0, 0.12, 0, 0x6b4426, 0, 0.5), bx(0.7, 0.12, 0.12, 0, 0.17, 0, 0x7a4e2c, 0, -0.6), bx(0.6, 0.12, 0.12, 0, 0.22, 0, 0x5e3b21, 0, 1.6));
  }
  if (t === 'torch') p.push(bx(0.09, 1.4, 0.09, 0, 0.7, 0, 0x8a5a33), bx(0.16, 0.18, 0.16, 0, 1.42, 0, 0x5a3a22));
  if (t === 'gwin') {
    for (const cx of [-0.8, 0.8]) p.push(bx(0.4, 2.5, 0.2, cx, 1.25, 0, c1));
    p.push(bx(1.2, 0.9, 0.2, 0, 0.45, 0, c2), bx(1.2, 0.6, 0.2, 0, 2.2, 0, c2), bx(1.24, 0.08, 0.3, 0, 0.92, 0, c3), bx(1.2, 0.97, 0.04, 0, 1.43, 0, 0xbfe6f2), bx(0.05, 0.97, 0.08, 0, 1.43, 0, c3), bx(1.2, 0.05, 0.08, 0, 1.43, 0, c3));
  }
  if (t === 'furnace') {
    p.push(prep(new THREE.CylinderGeometry(0.62, 0.7, 1.0, 10), 0x9a948a, mat(0, 0.5, 0)), prep(new THREE.SphereGeometry(0.62, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x8e887e, mat(0, 1.0, 0)));
    p.push(prep(new THREE.CylinderGeometry(0.14, 0.16, 0.45, 8), 0x6e6860, mat(0, 1.75, 0)), bx(0.5, 0.42, 0.2, 0, 0.42, 0.6, 0x2a2420));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; p.push(bx(0.16, 0.12, 0.08, Math.cos(a) * 0.68, 0.15 + (i % 3) * 0.3, Math.sin(a) * 0.68, i % 2 ? 0x8a847a : 0xa29c92, 0, -a)); }
  }
  if (t === 'chest') {
    p.push(bx(1.0, 0.5, 0.7, 0, 0.25, 0, 0xa06d3c), bx(1.02, 0.25, 0.72, 0, 0.62, 0, 0xb4804b), bx(1.04, 0.06, 0.74, 0, 0.5, 0, 0x6b4426));
    for (const x of [-0.45, 0.45]) p.push(bx(0.06, 0.78, 0.74, x, 0.38, 0, 0x6b4426));
    p.push(bx(0.14, 0.14, 0.04, 0, 0.5, 0.37, 0xd4b04a));
  }
  if (t === 'bed') {
    p.push(bx(1.1, 0.25, 2.1, 0, 0.18, 0, 0x8a5a33), bx(1.0, 0.16, 1.95, 0, 0.38, 0, 0x6fa84a), bx(0.8, 0.14, 0.4, 0, 0.5, -0.72, 0xe8dcc2), bx(1.12, 0.6, 0.1, 0, 0.3, -1.03, 0x7a4e2c));
    for (const [x, z] of [[-0.5, -0.98], [0.5, -0.98], [-0.5, 0.98], [0.5, 0.98]]) p.push(bx(0.1, 0.2, 0.1, x, 0.05, z, 0x6b4426));
  }
  if (t === 'bench') {
    for (const [lx, lz] of [[-0.65, -0.32], [0.65, -0.32], [-0.65, 0.32], [0.65, 0.32]]) p.push(bx(0.1, 0.85, 0.1, lx, 0.42, lz, 0x7a4e2c, (lz > 0 ? 0.06 : -0.06), 0, (lx > 0 ? -0.06 : 0.06)));
    for (let i = 0; i < 6; i++) p.push(bx(1.6, 0.07, 0.15, 0, 0.88, -0.38 + i * 0.152, i % 2 ? 0x9a6a3c : 0x8a5a33));
    p.push(bx(1.4, 0.06, 0.06, 0, 0.3, -0.32, 0x6b4426), bx(1.4, 0.06, 0.06, 0, 0.3, 0.32, 0x6b4426));
    p.push(prep(new THREE.DodecahedronGeometry(0.16, 0), 0x9a958c, mat(0.45, 1.0, 0.1)), prep(new THREE.DodecahedronGeometry(0.11, 0), 0x8a857c, mat(0.62, 0.98, -0.12)));
    p.push(bx(0.5, 0.05, 0.05, -0.3, 0.95, 0.05, 0x8a5a33, 0, 0.4), bx(0.45, 0.05, 0.05, -0.35, 0.95, -0.12, 0x7a4e2c, 0, -0.3));
    p.push(bx(0.18, 0.12, 0.18, -0.55, 0.97, 0.25, 0xa4c46a));
  }
  return mergeGeometries(p);
}
function doorPanelGeo(m) { const W = m === 'stone'; return mergeGeometries([bx(1.18, 2.05, 0.1, 0.6, 1.03, 0, W ? 0x8a6a4a : 0x9a6a3c), bx(1.18, 0.1, 0.12, 0.6, 0.5, 0, 0x6b4426), bx(1.18, 0.1, 0.12, 0.6, 1.6, 0, 0x6b4426), bx(0.08, 0.08, 0.16, 1.0, 1.05, 0, 0x3a3a3a)]); }
function flameMesh(s) {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.ConeGeometry(0.22 * s, 0.55 * s, 6), flameMat); a.position.y = 0.27 * s;
  const b = new THREE.Mesh(new THREE.ConeGeometry(0.11 * s, 0.33 * s, 6), flameMat2); b.position.y = 0.17 * s;
  g.add(a, b); return g;
}
function makePieceObj(t, m, ghost) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(pieceGeo(t, m), ghost || vcFlat); body.castShadow = !ghost; body.receiveShadow = !ghost; g.add(body);
  if (t === 'door') { const pn = new THREE.Mesh(doorPanelGeo(m), ghost || vcFlat); pn.position.x = -0.6; pn.castShadow = !ghost; g.add(pn); g.userData.panel = pn; }
  if (t === 'fire' && !ghost) { const f = flameMesh(1.3); f.position.y = 0.18; g.add(f); g.userData.flame = f; }
  if (t === 'torch' && !ghost) { const f = flameMesh(0.8); f.position.y = 1.5; g.add(f); g.userData.flame = f; }
  return g;
}
function boxWorld(lb, x, y, z, r) { // 90 度旋轉的盒子 → 世界座標的盒子
  const odd = r % 2 === 1;
  const [a, b, c, d, e, f] = lb;
  if (!odd) return [x + (r === 2 ? -d : a), y + b, z + (r === 2 ? -f : c), x + (r === 2 ? -a : d), y + e, z + (r === 2 ? -c : f)];
  // r=1: 世界 x = lz, 世界 z = -lx；r=3 反過來
  if (r === 1) return [x + c, y + b, z - d, x + f, y + e, z - a];
  return [x - f, y + b, z + a, x - c, y + e, z + d];
}
function toLocal(pc, wx, wz) { const a = pc.r * Math.PI / 2, dx = wx - pc.x, dz = wz - pc.z; return [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)]; }
function pieceColliders(pc) {
  const L = [];
  const add = lb => L.push(boxWorld(lb, pc.x, pc.y, pc.z, pc.r));
  if (['wall', 'window', 'gwin', 'pillar', 'fire', 'torch', 'bench', 'furnace', 'chest'].includes(pc.t)) add(PDEF[pc.t].box);
  if (pc.t === 'door') { add([-1, 0, -0.12, -0.6, 2.5, 0.12]); add([0.6, 0, -0.12, 1, 2.5, 0.12]); add([-0.6, 2.1, -0.12, 0.6, 2.5, 0.12]); if (!pc.open) add([-0.6, 0, -0.08, 0.6, 2.1, 0.08]); }
  return L;
}
function pieceSurface(pc, wx, wz) { // 可以站上去的高度；不在範圍回 -Infinity
  const b = pc.box; if (wx < b[0] - 0.05 || wx > b[3] + 0.05 || wz < b[2] - 0.05 || wz > b[5] + 0.05) return -Infinity;
  if (pc.t === 'floor') return pc.y + 0.2;
  if (pc.t === 'stairs' || pc.t === 'roof') { const [, lz] = toLocal(pc, wx, wz); const f = clamp((1 - lz) / 2, 0, 1); return pc.y + (pc.t === 'stairs' ? f * 2.5 : f * 1.25 + 0.12); }
  return -Infinity;
}
function addPiece(t, m, x, y, z, r, hp, open, data) {
  const pc = { id: pid++, t, m: PDEF[t].one ? 'wood' : m, x, y, z, r, open: !!open, sup: SMAX };
  pc.mx = PDEF[t].one ? (t === 'furnace' ? 150 : 40) : ({ stone: 150, brick: 220, thatch: 25 }[pc.m] || 60); pc.hp = hp || pc.mx;
  pc.box = boxWorld(PDEF[t].box, x, y, z, r);
  pc.obj = makePieceObj(t, pc.m); pc.obj.position.set(x, y, z); pc.obj.rotation.y = r * Math.PI / 2; scene.add(pc.obj);
  if (pc.obj.userData.panel && pc.open) pc.obj.userData.panel.rotation.y = -1.45;
  pc.cols = pieceColliders(pc);
  if (pc.obj.userData.flame) FLAMES.push(pc);
  pc.data = data || (t === 'chest' ? { s: new Array(18).fill(null) } : t === 'furnace' || t === 'fire' ? { fuel: 0, q: [], out: {}, t: 0 } : null);
  if (t === 'furnace') { const gl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.05), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); gl.position.set(0, 0.42, 0.68); gl.visible = false; pc.obj.add(gl); pc.obj.userData.glow = gl; }
  PCS.push(pc); if (WATER) WATER.touch(x, z, 2); return pc;
}
function removePiece(pc) {
  if (WATER) WATER.touch(pc.x, pc.z, 2);
  const i = PCS.indexOf(pc); if (i >= 0) PCS.splice(i, 1);
  const f = FLAMES.indexOf(pc); if (f >= 0) FLAMES.splice(f, 1);
}
function touch(a, b) { const t = 0.07; return a[0] <= b[3] + t && b[0] <= a[3] + t && a[1] <= b[4] + t && b[1] <= a[4] + t && a[2] <= b[5] + t && b[2] <= a[5] + t; }
// 貼著地面：底下 9 個點至少要 3 個（長條的牆、柱子：3 個點至少 2 個）踩在土上，只碰到一角不算
function grounded(box) {
  const xs = [box[0] + 0.05, (box[0] + box[3]) / 2, box[3] - 0.05], zs = [box[2] + 0.05, (box[2] + box[5]) / 2, box[5] - 0.05];
  const thin = Math.min(box[3] - box[0], box[5] - box[2]) < 0.6;
  let n = 0, tot = 0;
  for (const x of xs) for (const z of zs) {
    if (thin && ((box[3] - box[0] < 0.6 && x !== xs[1]) || (box[5] - box[2] < 0.6 && z !== zs[1]))) continue;
    tot++;
    if (VOX && VOX.isCol(x, z)) { if (VOX.solidAt(x, box[1] - 0.15, z) || VOX.solidAt(x, box[1] + 0.1, z)) n++; } else if (hAt(x, z) >= box[1] - 0.3) n++;
  }
  return n >= Math.min(tot, tot >= 9 ? 3 : 2);
}
function supFrom(src, dstBox) {
  const above = dstBox[1] >= src.box[4] - 0.15;
  return above && PDEF[src.t].vert ? src.sup : src.sup - 1;
}
function supportFor(box, skip) {
  if (grounded(box)) return SMAX;
  let s = 0;
  for (const p of PCS) if (p !== skip && touch(p.box, box)) s = Math.max(s, supFrom(p, box));
  return s;
}
function recomputeSupport() {
  const n = PCS.length, adj = PCS.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (touch(PCS[i].box, PCS[j].box)) { adj[i].push(j); adj[j].push(i); }
  const s = PCS.map(p => grounded(p.box) ? SMAX : 0);
  let ch = true, it = 0;
  while (ch && it++ < 60) { ch = false; for (let i = 0; i < n; i++) for (const j of adj[i]) { const v = supFrom({ t: PCS[j].t, box: PCS[j].box, sup: s[j] }, PCS[i].box); if (v > s[i]) { s[i] = v; ch = true; } } }
  const fall = [];
  for (let i = 0; i < n; i++) { PCS[i].sup = s[i]; if (s[i] <= 0) fall.push(PCS[i]); }
  if (fall.length) {
    const back = {};
    for (const p of fall) { removePiece(p); toDebris(p); }
    toast('垮下來了！殘骸可以撿回來（對著按「收」）');
    sfx('crash');
    dirty = true;
  }
  return fall.length;
}

// ---------------- 特效 ----------------
const FX = [];
const dustGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
const dustMats = {};
function particles(x, y, z, col, n = 7, sp = 2.5) {
  const m = dustMats[col] || (dustMats[col] = new THREE.MeshLambertMaterial({ color: col }));
  for (let i = 0; i < n; i++) {
    const o = new THREE.Mesh(dustGeo, m); o.position.set(x, y, z); scene.add(o);
    const v = new V3((Math.random() - 0.5) * sp, 1.5 + Math.random() * sp, (Math.random() - 0.5) * sp);
    FX.push({ t: 0, life: 0.7 + Math.random() * 0.3, upd(dt) { v.y -= 12 * dt; o.position.addScaledVector(v, dt); o.rotation.x += dt * 8; const k = 1 - this.t / this.life; o.scale.setScalar(Math.max(0.01, k)); }, end() { scene.remove(o); } });
  }
}
// ---------- 殘骸：垮下來的零件真的會倒、會滾，停下來就留在那裡，可以撿回來 ----------
const DEBRIS = [];
const DENS = { wood: 550, stone: 2400, brick: 1900, thatch: 150 };
function toDebris(pc) {
  const lb = PDEF[pc.t].box, half = new V3((lb[3] - lb[0]) / 2, (lb[4] - lb[1]) / 2, (lb[5] - lb[2]) / 2), lc = new V3((lb[0] + lb[3]) / 2, (lb[1] + lb[4]) / 2, (lb[2] + lb[5]) / 2);
  const q = pc.obj.quaternion.clone(), center = lc.clone().applyQuaternion(q).add(pc.obj.position);
  const mass = Math.max(5, half.x * half.y * half.z * 8 * (DENS[pc.m] || 600) * 0.35);
  particles(center.x, center.y, center.z, 0xb9a88c, 6);
  PHYS.add(pc.obj, center, half, mass, { quat: q, offset: lc, vel: new V3((Math.random() - 0.5) * 1.2, -0.5, (Math.random() - 0.5) * 1.2), ang: new V3((Math.random() - 0.5) * 2, (Math.random() - 0.5), (Math.random() - 0.5) * 2),
    onSleep(b) { DEBRIS.push({ t: pc.t, m: pc.m, obj: pc.obj, c: b.pos.clone(), r: Math.max(half.x, half.y, half.z) }); sfx('thud'); dirty = true; } });
  sfx('crash');
}
function addDebris(t, m, p, q) {
  const obj = makePieceObj(t, m); obj.position.set(p[0], p[1], p[2]); obj.quaternion.set(q[0], q[1], q[2], q[3]); scene.add(obj);
  const lb = PDEF[t].box, lc = new V3((lb[0] + lb[3]) / 2, (lb[1] + lb[4]) / 2, (lb[2] + lb[5]) / 2).applyQuaternion(obj.quaternion).add(obj.position);
  DEBRIS.push({ t, m, obj, c: lc, r: Math.max(lb[3] - lb[0], lb[4] - lb[1], lb[5] - lb[2]) / 2 });
}
function takeDebris(d) {
  const id = pieceId(d.t, d.m); if (addItem(id, 1)) { toast('背包滿了'); sfx('no'); return; }
  scene.remove(d.obj); DEBRIS.splice(DEBRIS.indexOf(d), 1); feed(`${info(id)[0]} ${info(id)[1]} +1`); sfx('place'); renderBar(); dirty = true;
}
function collapseFx(obj) {
  const v = new V3((Math.random() - 0.5) * 1.5, 0, (Math.random() - 0.5) * 1.5), w = new V3((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 3);
  const bp = obj.position.clone();
  FX.push({ t: 0, life: 1.4, upd(dt) { v.y -= 14 * dt; obj.position.addScaledVector(v, dt); if (obj.position.y < hAt(obj.position.x, obj.position.z) - 0.3) { obj.position.y = hAt(obj.position.x, obj.position.z) - 0.3; v.multiplyScalar(0.3); } obj.rotation.x += w.x * dt; obj.rotation.z += w.z * dt; if (this.t > 1) obj.scale.setScalar(Math.max(0.01, (1.4 - this.t) / 0.4)); },
    end() { scene.remove(obj); particles(obj.position.x, obj.position.y + 0.3, obj.position.z, 0x9a8a72, 8); } });
  particles(bp.x, bp.y + 1, bp.z, 0xb9a88c, 6);
}
function fellTree(o, fromX, fromZ) {
  o.gone = Date.now() + 40 * 60 * 1000; setRes(o);
  const g = new THREE.Group(); g.position.set(o.x, o.y, o.z);
  const inner = new THREE.Group(); inner.rotation.y = o.rot; inner.scale.setScalar(o.s); g.add(inner);
  const lc = new THREE.Color(); IM['leaf' + o.kind].getColorAt(o.ii, lc);
  const lm = new THREE.MeshLambertMaterial({ color: lc, flatShading: true });
  inner.add(new THREE.Mesh(TREE_GEO[o.kind].trunk, vcFlat), new THREE.Mesh(TREE_GEO[o.kind].leaf, lm));
  inner.children.forEach(m => m.castShadow = true);
  scene.add(g);
  const dx = o.x - fromX, dz = o.z - fromZ, l = Math.hypot(dx, dz) || 1;
  const axis = new V3(dz / l, 0, -dx / l);
  let ang = 0, vel = 0.4, landed = false;
  FX.push({ t: 0, life: 2.6, upd(dt) {
    if (!landed) { vel += 3.2 * dt; ang += vel * dt; if (ang >= Math.PI / 2 - 0.05) { ang = Math.PI / 2 - 0.05; landed = true; sfx('thud'); shake = 0.35; particles(o.x + dx / l * 2.5 * o.s, o.y + 0.3, o.z + dz / l * 2.5 * o.s, 0x7fae5a, 12, 3.5); } }
    g.quaternion.setFromAxisAngle(axis, ang);
    if (this.t > 2.1) g.scale.setScalar(Math.max(0.01, (2.6 - this.t) / 0.5));
  }, end() { scene.remove(g); lm.dispose(); STAT.felled++; gain({ wood: 4, stick: 2, bark: 2, leaves: 3 }, '樹倒了'); } });
}

// ---------------- 遊戲狀態 ----------------
const INV = { stick: 0, stone: 0, wood: 0, fiber: 0, dirt: 0, sand: 0, clay: 0, gravel: 0, coal: 0, copper: 0, iron: 0, bark: 0, leaves: 0, flint: 0, rope: 0, cuIngot: 0, feIngot: 0, brick: 0, glass: 0, meat: 0, cooked: 0, hide: 0, bone: 0, arrow: 0 };   // 各種材料加起來有幾個（從格子算出來的）
const ITEM = { stick: ['🌿', '樹枝'], stone: ['🪨', '石頭'], wood: ['🪵', '木頭'], fiber: ['🌾', '草繩'], dirt: ['🟫', '泥土'], sand: ['🟨', '沙'], clay: ['🟧', '黏土'], gravel: ['⚪', '碎石'], coal: ['⚫', '煤'], copper: ['🟠', '銅礦'], iron: ['🔩', '鐵礦'],
  bark: ['🟤', '樹皮'], leaves: ['🍃', '樹葉'], flint: ['🔺', '燧石'], rope: ['🪢', '繩子'], cuIngot: ['🥉', '銅錠'], feIngot: ['🔘', '鐵錠'], brick: ['🟥', '磚'], glass: ['🔷', '玻璃'],
  meat: ['🥩', '生肉'], cooked: ['🍖', '烤肉'], hide: ['🧤', '獸皮'], bone: ['🦴', '骨頭'], arrow: ['🪶', '箭'] };
const TOOLS = { hand: ['✋', '手'], axe: ['🪓', '石斧'], pick: ['⛏️', '石鎬'], shovel: ['🪏', '木鏟'], knife: ['🔪', '石刀'],
  axe_cu: ['🪓', '銅斧'], pick_cu: ['⛏️', '銅鎬'], shovel_cu: ['🪏', '銅鏟'], axe_fe: ['🪓', '鐵斧'], pick_fe: ['⛏️', '鐵鎬'], shovel_fe: ['🪏', '鐵鏟'], bow: ['🏹', '弓'] };
// 工具是哪一種、第幾級（1 石／木、2 銅、3 鐵）
const TOOLKIND = { axe: ['axe', 1], pick: ['pick', 1], shovel: ['shovel', 1], knife: ['knife', 1], axe_cu: ['axe', 2], pick_cu: ['pick', 2], shovel_cu: ['shovel', 2], axe_fe: ['axe', 3], pick_fe: ['pick', 3], shovel_fe: ['shovel', 3], bow: ['bow', 1] };
let heldId = 'hand', tier = 1;
const PICON = { floor: '🟫', wall: '🧱', door: '🚪', window: '🪟', pillar: '🏛️', stairs: '🪜', roof: '🛖', fire: '🔥', torch: '🕯️', bench: '🛠️', gwin: '🪟', furnace: '♨️', chest: '🧰', bed: '🛏️' };
const STACK = { stick: 100, stone: 100, wood: 100, fiber: 100, dirt: 100, arrow: 50, meat: 50, cooked: 50 };   // 規格書：食物、箭一格 50   // 一格最多疊幾個（零件一格 20）
const DUR = { axe: 250, pick: 250, shovel: 200, knife: 150, axe_cu: 500, pick_cu: 500, shovel_cu: 450, axe_fe: 900, pick_fe: 900, shovel_fe: 800, bow: 300 };             // 工具用幾次會壞
// 照規格書：0～8 是下面的快捷欄（9 格），9～35 是背包（27 格），背包不算重量
const NH = 9, NS = 36;
const SLOTS = new Array(NS).fill(null); let HB = 0;
const HB_IDX = [...Array(NH).keys()];
const BAG_ORDER = [...Array(NS - NH).keys()].map(i => i + NH).concat(HB_IDX);
const owned = ['hand']; let held = 'hand', heldPiece = null;
// 零件（地板、牆…）也是物品：id 寫成 p:種類:材料，例如 p:wall:stone
const isPiece = id => id.startsWith('p:');
const pieceOf = id => { const [, t, m] = id.split(':'); return { t, m: m || 'wood' }; };
const pieceId = (t, m) => PDEF[t].one ? `p:${t}` : `p:${t}:${m}`;
const info = id => { if (isPiece(id)) { const { t, m } = pieceOf(id); return [PICON[t], (PDEF[t].one ? '' : MATN[m]) + PDEF[t].n]; } return ITEM[id] || TOOLS[id] || ['❔', id]; };
function syncInv() {
  for (const k in INV) INV[k] = 0;
  owned.length = 0; owned.push('hand');
  for (const s of SLOTS) if (s) { if (s.id in INV) INV[s.id] += s.n; if (DUR[s.id] && !owned.includes(s.id)) owned.push(s.id); }
  const h = SLOTS[HB];
  heldPiece = h && isPiece(h.id) ? Object.assign(pieceOf(h.id), { id: h.id }) : null;
  heldId = heldPiece ? 'place' : h && DUR[h.id] ? h.id : 'hand';
  held = TOOLKIND[heldId] ? TOOLKIND[heldId][0] : heldId; tier = TOOLKIND[heldId] ? TOOLKIND[heldId][1] : 1;
  if (heldPiece && (BUILD.t !== heldPiece.t || BUILD.m !== heldPiece.m)) { BUILD.t = heldPiece.t; BUILD.m = heldPiece.m; BUILD.lv = 0; if (typeof rebuildGhost === 'function') rebuildGhost(); }
}
function addItem(id, n, dur) {
  let left = n;
  if (DUR[id]) { for (const i of HB_IDX.concat(BAG_ORDER.slice(0, NS - NH))) if (!SLOTS[i] && left > 0) { SLOTS[i] = { id, n: 1, dur: dur || DUR[id] }; left--; } }
  else {
    const mx = isPiece(id) ? 20 : (STACK[id] || 100);
    for (const i of BAG_ORDER) if (left > 0 && SLOTS[i] && SLOTS[i].id === id && SLOTS[i].n < mx) { const a = Math.min(left, mx - SLOTS[i].n); SLOTS[i].n += a; left -= a; }
    // 建材先放快捷欄的空格，拿出來就能用；材料先放背包
    for (const i of isPiece(id) ? HB_IDX.concat(BAG_ORDER) : BAG_ORDER) if (left > 0 && !SLOTS[i]) { const a = Math.min(left, mx); SLOTS[i] = { id, n: a }; left -= a; }
  }
  syncInv(); return left;
}
function removeItem(id, n) {
  for (const i of BAG_ORDER) if (n > 0 && SLOTS[i] && SLOTS[i].id === id) { const a = Math.min(n, SLOTS[i].n); SLOTS[i].n -= a; n -= a; if (!SLOTS[i].n) SLOTS[i] = null; }
  syncInv();
}
function useTool() {
  const s = SLOTS[HB]; if (!s || !DUR[s.id]) return;
  s.dur--;
  if (s.dur <= 0) { SLOTS[HB] = null; syncInv(); toast(`${TOOLS[s.id][1]}用壞了，回工作台再做一把`); sfx('crash'); renderBar(); refreshHeld(); }
  else updBarDur();
  dirty = true;
}
const STAT = { got: {}, crafted: {}, placed: {}, felled: 0, dug: 0 };
// 製作表：hand = 不用工作台，隨地可以做
const RECIPES = [
  { id: 'p:bench', need: { stick: 6, stone: 3, fiber: 2 }, d: '放下來之後，站在旁邊才能做工具和建材', hand: 1, g: '隨地' },
  { id: 'p:fire', need: { wood: 3, stone: 4 }, d: '晚上照明、取暖', hand: 1, g: '隨地' },
  { id: 'p:torch', need: { stick: 1, fiber: 1 }, d: '插在地上照亮四周', hand: 1, g: '隨地' },
  { id: 'rope', need: { fiber: 3 }, d: '草搓成的繩子，綁工具、做箱子和床', hand: 1, g: '隨地' },
  { id: 'knife', need: { flint: 1, stick: 1, rope: 1 }, d: '割草叢拿到更多草和樹葉', hand: 1, g: '隨地' },
  { id: 'arrow', n: 4, need: { stick: 2, flint: 1, leaves: 1 }, d: '一次做 4 支。射出去沒斷的可以撿回來', hand: 1, g: '隨地' },
  { id: 'axe', need: { stick: 3, stone: 2, fiber: 2 }, d: '砍樹、砍木頭零件', g: '工具' },
  { id: 'bow', need: { stick: 3, rope: 2, wood: 1 }, d: '打獵用，拉開射箭', g: '工具' },
  { id: 'pick', need: { stick: 3, stone: 3, fiber: 2 }, d: '敲大石頭、挖岩石', g: '工具' },
  { id: 'shovel', need: { stick: 2, wood: 2, fiber: 1 }, d: '挖泥土、沙土，填土', g: '工具' },
  { id: 'axe_cu', need: { cuIngot: 3, stick: 2, rope: 1 }, d: '砍樹快 2 倍', g: '銅、鐵工具（熔爐煉錠）' },
  { id: 'pick_cu', need: { cuIngot: 3, stick: 2, rope: 1 }, d: '岩石 2 下 1 份', g: '銅、鐵工具（熔爐煉錠）' },
  { id: 'shovel_cu', need: { cuIngot: 2, stick: 2, rope: 1 }, d: '泥土挖一下 2 份', g: '銅、鐵工具（熔爐煉錠）' },
  { id: 'axe_fe', need: { feIngot: 3, stick: 2, rope: 1 }, d: '砍樹快 3 倍', g: '銅、鐵工具（熔爐煉錠）' },
  { id: 'pick_fe', need: { feIngot: 3, stick: 2, rope: 1 }, d: '岩石挖一下 1 份', g: '銅、鐵工具（熔爐煉錠）' },
  { id: 'shovel_fe', need: { feIngot: 2, stick: 2, rope: 1 }, d: '泥土挖一下 3 份', g: '銅、鐵工具（熔爐煉錠）' },
  { id: 'p:furnace', need: PDEF.furnace.cost.any, d: '放煤或木頭當燃料，把礦煉成錠、黏土燒成磚、沙燒成玻璃', g: '家具、設備' },
  { id: 'p:chest', need: PDEF.chest.cost.any, d: '可以放 18 格東西，大家都能打開', g: '家具、設備' },
  { id: 'p:bed', need: PDEF.bed.cost.any, d: '晚上睡覺直接到天亮', g: '家具、設備' },
];
for (const m of ['thatch', 'wood', 'stone', 'brick']) for (const t of ['floor', 'wall', 'door', 'window', 'pillar', 'stairs', 'roof']) if (PDEF[t].cost[m]) RECIPES.push({ id: `p:${t}:${m}`, need: PDEF[t].cost[m], d: '', g: { thatch: '茅草建材（樹葉）', wood: '木頭建材', stone: '石頭建材', brick: '磚頭建材（熔爐燒的）' }[m] });
RECIPES.push({ id: 'p:gwin:wood', need: PDEF.gwin.cost.wood, d: '看得到外面', g: '木頭建材' });
const P = { pos: new V3(), vy: 0, yaw: 0, ground: true, speed: 0, swing: 0, walk: 0 };
let camYaw = 0, camPitch = 0.42, camDist = 7.5, shake = 0;
let VIEW = 'fp', fpPitch = -0.1;   // fp = 第一人稱（預設）、tp = 第三人稱
let hour = 7.5, day = 1, dirty = false;
const BUILD = { t: 'floor', m: 'wood', r: 0, lv: 0, del: false, spot: null };
let digFill = false;
let VOX = null, WATER = null, PHYS = null;
// 天氣：會下雨
const WX = { rain: false, t: 0, next: 6 };

function canPay(c) { for (const k in c) if ((INV[k] || 0) < c[k]) return false; return true; }
function pay(c) { for (const k in c) removeItem(k, c[k]); renderBar(); }
function gain(c, why) {
  let full = 0;
  for (const k in c) {
    if (!c[k]) continue;
    const left = addItem(k, c[k]), got = c[k] - left; full += left;
    if (left) dropFront(k, left);
    if (got) { STAT.got[k] = (STAT.got[k] || 0) + got; feed(`${info(k)[0]} ${info(k)[1]} +${got}`); }
  }
  if (why) toast(why);
  if (full) toast('背包滿了，拿不下的放在你前面的地上');
  renderBar(); if (!$('#panel').hidden && $('#bagw') && !$('.chestw')) renderBag();
  dirty = true; checkGuide();
}
// ---------------- 地上的物品（背包放不下、丟掉的東西）：照規格書永久留著、誰都可以撿 ----------------
const DROPS = [];
const sackGeo = mergeGeometries([prep(new THREE.SphereGeometry(0.26, 10, 8), 0xc9a978, mat(0, 0.22, 0, 0, 0, 0, 1)), prep(new THREE.CylinderGeometry(0.09, 0.13, 0.12, 8), 0xb8975f, mat(0, 0.47, 0)), prep(new THREE.TorusGeometry(0.1, 0.025, 5, 10), 0x6b4a2a, mat(0, 0.44, 0, Math.PI / 2))]);
function dropModel(id) {
  const g = new THREE.Group(); let m;
  if (DUR[id]) { m = toolMesh(id); m.rotation.set(0, 0, Math.PI / 2); m.position.y = 0.06; g.add(m); return g; }
  if (id === 'stone') { for (let i = 0; i < 3; i++) { const s2 = new THREE.Mesh(PEBBLE_GEO, vcFlat); s2.position.set((i - 1) * 0.2, 0, (i % 2) * 0.15); s2.scale.setScalar(1.3); g.add(s2); } return g; }
  if (id === 'wood') { for (let i = 0; i < 2; i++) { const l = new THREE.Mesh(prep(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 7), 0x8a5a33), vcFlat); l.rotation.z = Math.PI / 2; l.position.set(0, 0.12 + i * 0.2, i * 0.05); g.add(l); } return g; }
  if (id === 'stick' || id === 'fiber') { const b2 = new THREE.Mesh(STICK_GEO, vcFlat); b2.scale.setScalar(1.2); g.add(b2); const b3 = b2.clone(); b3.rotation.y = 0.4; b3.position.y = 0.08; g.add(b3); return g; }
  if (isPiece(id)) { const c = new THREE.Mesh(prep(new THREE.BoxGeometry(0.6, 0.35, 0.45), 0xb4804b), vcFlat); c.position.y = 0.18; g.add(c); return g; }
  // 泥土、沙、黏土、碎石、礦：裝在麻袋裡，袋口綁一圈那種材料的顏色
  const sk = new THREE.Mesh(sackGeo, vcFlat); sk.scale.setScalar(1.5); g.add(sk);
  const mt = { dirt: 2, sand: 3, clay: 4, gravel: 5, coal: 7, copper: 8, iron: 9 }[id];
  if (mt) { const c = MATINFO[mt].col; const top = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshLambertMaterial({ color: new THREE.Color(c[0], c[1], c[2]) })); top.position.y = 0.8; top.scale.set(1.5, 0.9, 1.5); g.add(top); }
  return g;
}
const dropLabelEl = document.createElement('div'); dropLabelEl.id = 'dropLabels'; document.getElementById('hud').appendChild(dropLabelEl);
const _dv = new V3();
function dropLabels() {
  let html = '';
  for (const o of DROPS) {
    const d = Math.hypot(o.x - P.pos.x, o.z - P.pos.z); if (d > 12) continue;
    _dv.set(o.x, o.y + 0.95, o.z).project(camera); if (_dv.z > 1 || Math.abs(_dv.x) > 1.1 || Math.abs(_dv.y) > 1.1) continue;
    const sx = (_dv.x * 0.5 + 0.5) * innerWidth, sy = (-_dv.y * 0.5 + 0.5) * innerHeight;
    html += `<div class="dl" style="left:${sx | 0}px;top:${sy | 0}px;opacity:${Math.min(1, (12 - d) / 4).toFixed(2)}">${info(o.id)[0]} ${info(o.id)[1]}${o.n > 1 ? ` ×${o.n}` : ''}</div>`;
  }
  if (dropLabelEl._h !== html) { dropLabelEl.innerHTML = html; dropLabelEl._h = html; }
}
function dropItem(id, n, dur, x, z, y) {
  if (y === undefined) y = groundAt(x, z, P.pos.y + 0.5);
  if (!DUR[id]) { const d = DROPS.find(o => o.id === id && Math.hypot(o.x - x, o.z - z) < 1.5 && Math.abs(o.y - y) < 1); if (d) { d.n += n; dirty = true; return d; } }
  const o = { id, n, dur, x, y, z, rot: Math.random() * 6.28, obj: dropModel(id) };
  o.obj.position.set(x, y, z); o.obj.rotation.y = o.rot; o.obj.traverse(m => { if (m.isMesh) m.castShadow = true; });
  scene.add(o.obj); DROPS.push(o); dirty = true; return o;
}
function pickDrop(o) {
  const left = addItem(o.id, o.n, o.dur), got = o.n - left;
  if (!got) { toast('背包滿了，拿不下'); sfx('no'); return; }
  feed(`${info(o.id)[0]} ${info(o.id)[1]} +${got}`); sfx('tick');
  if (left) o.n = left; else { scene.remove(o.obj); DROPS.splice(DROPS.indexOf(o), 1); }
  renderBar(); dirty = true;
}
function dropFront(id, n, dur) {
  const f = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  const o = dropItem(id, n, dur, P.pos.x + f.x * 1.1, P.pos.z + f.z * 1.1);
  if (o && !o.flying && PHYS && o.n === n) {   // 新的一袋：從手上拋出去，掉到哪就停在哪
    o.flying = true;
    PHYS.add(o.obj, new V3(P.pos.x + f.x * 0.6, P.pos.y + 1.2, P.pos.z + f.z * 0.6), new V3(0.25, 0.25, 0.25), 20, { offset: new V3(0, 0.25, 0), vel: new V3(f.x * 3, 2.5, f.z * 3), ang: new V3(Math.random() - 0.5, 0, Math.random() - 0.5), bounce: 0.25,
      onSleep(b) { o.flying = false; o.x = o.obj.position.x; o.y = o.obj.position.y; o.z = o.obj.position.z; dirty = true; } });
  }
  return o;
}

function feed(t) { const d = document.createElement('div'); d.className = 'feed'; d.textContent = t; $('#inv').appendChild(d); setTimeout(() => d.remove(), 2600); while ($('#inv').children.length > 5) $('#inv').firstChild.remove(); }

// ---------------- 介面 ----------------
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 2700); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); }
function renderInv() { renderBar(); }
function slotHTML(s, i, extra = '') {
  const tk = s && TOOLKIND[s.id];
  return `<button data-s="${i}" class="slot${extra}">${s ? `<i>${info(s.id)[0]}</i>${tk && tk[1] > 1 ? `<q class="t${tk[1]}">${tk[1] === 2 ? '銅' : '鐵'}</q>` : ''}${s.n > 1 ? `<b>${s.n}</b>` : ''}${DUR[s.id] ? `<u><em style="width:${Math.max(3, s.dur / DUR[s.id] * 100)}%"></em></u>` : ''}` : ''}</button>`;
}
let lastHeld = null;
function renderBar() {
  $('#bar').innerHTML = SLOTS.slice(0, NH).map((s, i) => slotHTML(s, i, (i === HB ? ' on' : '')).replace('</button>', `<span>${i + 1}</span></button>`)).join('');
  const nm = SLOTS[HB] ? info(SLOTS[HB].id)[1] : '空手';
  $('#barName').textContent = nm;
  $('#bMode').hidden = held !== 'shovel';
  $('#build').hidden = held !== 'place';
  if (held !== 'place') ghost.visible = false;
  lastHeld = held;
}
function updBarDur() { const s = SLOTS[HB], b = $(`#bar [data-s="${HB}"] em`); if (s && b) b.style.width = Math.max(3, s.dur / DUR[s.id] * 100) + '%'; }
function selectHB(i) { HB = i; syncInv(); renderBar(); refreshHeld(); sfx('tick'); }
$('#bar').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); selectHB(+b.dataset.s); });
function renderBuild() { rebuildGhost(); }
$('#bRot').onclick = () => { BUILD.r = (BUILD.r + 1) % 4; rebuildGhost(); sfx('tick'); };
$('#bUp').onclick = () => { BUILD.lv++; sfx('tick'); };
$('#bDn').onclick = () => { BUILD.lv--; sfx('tick'); };
$('#bTake').onclick = () => { takePiece(); };
$('#bMode').onclick = () => { digFill = !digFill; $('#bMode').textContent = digFill ? '改挖' : '改填'; $('#bMode').classList.toggle('fill', digFill); sfx('tick'); };

// 引導
const GUIDE = [
  { t: '撿 5 根樹枝、3 顆石頭、3 把草', d: '走到東西旁邊按「撿」。草叢會給草繩。', ok: () => (STAT.got.stick || 0) >= 5 && (STAT.got.stone || 0) >= 3 && (STAT.got.fiber || 0) >= 3 },
  { t: '做一個工作台，放在地上', d: '「背包」右邊做工作台，它會進快捷欄，拿出來按「放」。', ok: () => (STAT.placed.bench || 0) >= 1 },
  { t: '在工作台旁邊做石斧', d: '站在工作台旁邊，打開「背包」做。', ok: () => owned.includes('axe') },
  { t: '砍倒一棵樹', d: '拿著石斧，準心對著樹一直按「砍」。', ok: () => STAT.felled >= 1 },
  { t: '做幾塊木地板，放下來', d: '站在工作台旁邊做，從快捷欄拿出來，準心對著地面按「放」。', ok: () => (STAT.placed.floor || 0) >= 1 },
  { t: '圍 3 面牆、蓋一片屋頂', d: '「↑↓」可以調高低，「轉」換方向。屋頂要放在牆上面。', ok: () => (STAT.placed.wall || 0) + (STAT.placed.door || 0) + (STAT.placed.window || 0) >= 3 && (STAT.placed.roof || 0) >= 1 },
  { t: '天黑前點一堆營火', d: '營火要 3 木頭、4 石頭。', ok: () => (STAT.placed.fire || 0) >= 1 },
  { t: '做木鏟，挖一個坑', d: '鏟子挖泥土；挖到灰色的石層換石鎬，可以一直往下挖、挖出石頭。', ok: () => STAT.dug >= 1 },
];
let gi = 0, guideOff = false;
$('#guide').addEventListener('pointerdown', () => { guideOff = true; checkGuide(); toast('提示收起來了，選單裡可以再打開'); dirty = true; });
function checkGuide() {
  // 這只是提示，不是任務：做別的也可以，順序不管，收起來就不再出現
  let moved = false;
  while (gi < GUIDE.length && GUIDE[gi].ok()) { gi++; moved = true; }
  if (moved && !guideOff) { sfx('ok'); if (gi >= GUIDE.length) toast('常走的地方會變成小路，打開地圖看看'); dirty = true; }
  $('#guide').innerHTML = guideOff || gi >= GUIDE.length ? '' : `💡 ${GUIDE[gi].t}<small>${GUIDE[gi].d}（點一下收起來）</small>`;
}

// 面板
function openPanel(html) { $('#pBody').innerHTML = html; $('#panel').hidden = false; }
function closePanel() { $('#panel').hidden = true; }
$('#pX').onclick = () => { sfxUnlock(); closePanel(); };
$('#panel').addEventListener('pointerdown', e => { if (e.target.id === 'panel') closePanel(); });
function nearBench() { return PCS.some(p => p.t === 'bench' && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 4 && Math.abs(p.y - P.pos.y) < 2.5); }
let BAGSEL = null;
function renderBag() {
  const sel = BAGSEL !== null ? SLOTS[BAGSEL] : null;
  const selInfo = sel ? `<b>${info(sel.id)[0]} ${info(sel.id)[1]}</b>${sel.n > 1 ? ` × ${sel.n}` : ''}${DUR[sel.id] ? `　還能用 ${sel.dur} 次` : ''}<br><small>再點一個格子就搬過去（同樣的東西會疊在一起）</small><button id="bDrop">放到地上</button>` : '<small>點一個格子選它，再點別的格子就能搬。下面那排是快捷欄，工具和建材放在快捷欄才拿得出來。</small>';
  openPanel(`<div id="bagw"><div class="bagL"><h3>背包 <small class="wt">27 格＋快捷欄 9 格</small></h3>
    <div class="grid">${SLOTS.slice(NH).map((s, i) => slotHTML(s, i + NH, BAGSEL === i + NH ? ' sel' : '')).join('')}</div>
    <div class="lbl">快捷欄</div><div class="grid hb">${SLOTS.slice(0, NH).map((s, i) => slotHTML(s, i, (BAGSEL === i ? ' sel' : '') + (HB === i ? ' cur' : ''))).join('')}</div>
    <div class="selbox">${selInfo}</div>
    ${STAT.volTotal ? `<div class="digrec">⛏️ 挖掘紀錄：總共挖了 <b>${fen(STAT.volTotal)} 份</b>（${STAT.volTotal.toFixed(2)} 立方公尺）<br>${Object.keys(STAT.vol || {}).map(m => `${MATINFO[m].n} ${fen(STAT.vol[m])} 份`).join('、')}${STAT.filled ? `<br>填回 ${fen(STAT.filled)} 份` : ''}${fillCredit > 0.001 ? `，手上還有 ${fen(fillCredit)} 份沒填完` : ''}<br><small>📦 1 份 = 0.1 立方公尺，差不多是一個 46 公分見方的箱子裝滿。不滿 1 份的會記著，湊滿了才給。</small></div>` : ''}</div>
    <div class="bagR"><h3>製作</h3>${craftHTML()}</div></div>`);
}
function bagTap(i) {
  if (BAGSEL === null) { if (SLOTS[i]) BAGSEL = i; }
  else if (BAGSEL === i) BAGSEL = null;
  else {
    const a = SLOTS[BAGSEL], b = SLOTS[i];
    if (b && b.id === a.id && !DUR[a.id]) { const mx = STACK[a.id] || 100, m = Math.min(a.n, mx - b.n); b.n += m; a.n -= m; if (!a.n) SLOTS[BAGSEL] = null; }
    else { SLOTS[i] = a; SLOTS[BAGSEL] = b; }
    BAGSEL = null; syncInv(); renderBar(); refreshHeld(); dirty = true;
  }
  sfx('tick'); renderBag();
}
function craftHTML() {
  const nb = nearBench(); let html = '', g0 = '';
  for (const r of RECIPES) {
    if (r.g !== g0) { g0 = r.g; html += `<div class="rg">${g0}${!r.hand && !nb ? '<span>（要站在工作台旁邊）</span>' : ''}</div>`; }
    const ok = canPay(r.need) && (r.hand || nb), n = SLOTS.reduce((a, x) => a + (x && x.id === r.id ? x.n : 0), 0), [ic, nm] = info(r.id);
    html += `<div class="rec"><div class="ic">${ic}</div><div class="tx"><b>${nm}${r.n > 1 ? ` ×${r.n}` : ''}</b>${n ? `<span class="have">（有 ${n}）</span>` : ''}${r.d ? `<br>${r.d}${DUR[r.id] ? `，可以用 ${DUR[r.id]} 次` : ''}` : ''}<br>${Object.keys(r.need).map(k => `<span class="need${INV[k] < r.need[k] ? ' no' : ''}">${ITEM[k][0]}${INV[k]}/${r.need[k]}</span>`).join('　')}</div><button data-c="${r.id}" ${ok ? '' : 'disabled'}>做</button></div>`;
  }
  return html;
}
function renderCraft() { renderBag(); }
$('#bCraft').onclick = () => { BAGSEL = null; renderBag(); sfx('tick'); };
$('#pBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.cs !== undefined) { chestTap(true, +b.dataset.cs); return; }
  if (b.dataset.s !== undefined && $('.chestw')) { chestTap(false, +b.dataset.s); return; }
  if (b.dataset.fuel) { const k = b.dataset.fuel; if (!INV[k]) return; removeItem(k, 1); usingPc.data.fuel += k === 'coal' ? 4 : 1; sfx('tick'); renderBar(); renderFurnace(); dirty = true; return; }
  if (b.dataset.cook !== undefined) { const r = COOK[+b.dataset.cook]; if (!canPay(r.in)) return; pay(r.in); usingPc.data.q.push({ out: r.out, t: r.t }); sfx('place'); renderFurnace(); dirty = true; return; }
  if (b.dataset.smelt !== undefined) { const r = SMELT[+b.dataset.smelt]; if (!canPay(r.in)) return; pay(r.in); usingPc.data.q.push({ out: r.out, t: r.t }); sfx('place'); renderFurnace(); dirty = true; if (!usingPc.data.fuel) toast('記得放燃料'); return; }
  if (b.dataset.take) { const F = usingPc.data; for (const k of Object.keys(F.out)) { const left = addItem(k, F.out[k]); if (left) F.out[k] = left; else delete F.out[k]; feed(`${info(k)[0]} ${info(k)[1]}`); } renderBar(); renderFurnace(); dirty = true; return; }
  if (b.dataset.s !== undefined) { bagTap(+b.dataset.s); return; }
  if (b.id === 'bDrop' && BAGSEL !== null) { if (b.dataset.sure) { const it = SLOTS[BAGSEL]; SLOTS[BAGSEL] = null; BAGSEL = null; syncInv(); renderBar(); refreshHeld(); dropFront(it.id, it.n, it.dur); toast(`${info(it.id)[1]} 放在地上了，誰都可以撿`); renderBag(); dirty = true; } else { b.dataset.sure = 1; b.textContent = '確定放到地上？'; } return; }
  if (b.dataset.c) {
    const r = RECIPES.find(x => x.id === b.dataset.c); if (!r.hand && !nearBench()) { toast('要走到工作台旁邊'); return; } if (!canPay(r.need)) return;
    pay(r.need); { const left = addItem(r.id, r.n || 1); if (left) dropFront(r.id, left); }
    const hi = SLOTS.slice(0, NH).findIndex(x => x && x.id === r.id && (!DUR[r.id] || x.dur === DUR[r.id])); if (hi >= 0) HB = hi;
    syncInv(); STAT.crafted[r.id] = (STAT.crafted[r.id] || 0) + 1; renderBar(); refreshHeld(); renderBag(); toast(`做好了：${info(r.id)[1]}，在${hi >= 0 ? '快捷欄' : '背包'}裡`); sfx('ok'); dirty = true; checkGuide();
  }
  if (b.id === 'mReset') { if (b.dataset.sure) { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('isle_water'); } catch (x) {} saving = false; const r = indexedDB.deleteDatabase('isle_vox'); r.onsuccess = r.onerror = r.onblocked = () => location.reload(); } else { b.dataset.sure = 1; b.textContent = '真的要重來？再點一次'; } }
  if (b.id === 'mHelp') showHelp();
  if (b.id === 'mView') { setView(VIEW === 'fp' ? 'tp' : 'fp'); renderMenu(); }
  if (b.id === 'mGuide') { guideOff = !guideOff; checkGuide(); renderMenu(); dirty = true; }
});
function showHelp() {
  openPanel(`<h3>怎麼玩</h3><div class="help">
  <p>🕹️ 左邊拖曳走路，右邊拖曳看四周，畫面中間的點就是你瞄準的地方。電腦：WASD 走、Shift 跑、空白鍵跳、E 動作、1～9 換快捷欄、G 收東西、I 打開背包。</p>
  <p>🦌 島上有兔子、鹿、野豬。兔子和鹿看到你會跑，慢慢走靠近比較不會嚇到牠們；野豬被打會衝過來撞你。用弓射比較打得到。倒下的動物對著按「剝」拿肉、皮、骨頭，用刀子剝拿得比較多。生肉放在營火上烤。</p>
  <p>💧 水照現實流動：挖一條溝接到河或海，水就會流進來，可以做水道、護城河、池塘。下雨會積在低的地方，沒有水源的水會慢慢滲進土裡。牆和地板擋得住水。水深的地方會游泳。</p>
  <p>🔥 熔爐：放煤或木頭當燃料，可以把銅礦、鐵礦煉成錠（做銅、鐵工具，更快更耐用），黏土燒成磚，沙燒成玻璃。儲物箱放 18 格，大家都能開。床晚上睡覺直接天亮。</p>
  <p>🔺 燧石：撿小石頭、挖碎石和岩石偶爾會拿到，可以做石刀，割草叢拿更多草和樹葉。</p>
  <p>🎒 右上「背包」：27 格背包＋9 格快捷欄（畫面下方那排），一格最多疊 100 個。點一格再點另一格就能搬。工具用久了會壞。</p>
  <p>✋ 先撿地上的樹枝、小石頭、草叢，做一個工作台，站在工作台旁邊才能做石斧、石鎬這些工具。</p>
  <p>🧱 建材（地板、牆、門、窗、屋頂…）在工作台做好會進背包。放在快捷欄拿出來，綠色就按「放」，紅色是放不了（太遠、沒東西撐）。「↑↓」調高低，「轉」換方向。對著蓋好的東西按「收」可以整個收回背包。</p>
  <p>🏚️ 每個零件都要有東西撐：底下要有一大半踩在土上，或接在有撐的零件上。柱子、牆往上撐不會變弱，橫著接出去最多 3 格。把下面的土挖空或把柱子打掉，上面會真的倒下來、滾到洞裡，留下殘骸，對著殘骸按「收」可以撿回來。</p>
  <p>🪏 挖一下 = 1 份（1 份 = 一個 46 公分見方的箱子那麼多）。鏟子：泥土、沙一下 1 份，黏土、碎石 2 下 1 份。石鎬：岩石 3 下 1 份，礦更硬。空手也能挖鬆土，4 下 1 份。對著地面會先看到一顆黃色的球，就是這一下要挖掉的大小。按「改填」可以把土填回去，填一下也是 1 份。</p>
  <p>👣 常走的地方草會被踩禿，變成小路；很久沒人走會長回來。</p>
  <p>🌙 一天 20 分鐘，晚上 6 分鐘。現在是 ${VERSION}，晚上還沒有怪物，存檔只在這支手機。</p></div>`);
}
function renderMenu() {
  openPanel(`<h3>選單</h3><div class="mrow"><button id="mHelp">怎麼玩</button><button id="mView">${VIEW === 'fp' ? '換第三人稱' : '換第一人稱'}</button><button id="mGuide">${guideOff ? '打開' : '收起'}提示</button><button id="mReset" class="red">整座島重來</button></div><p style="font-size:12px;opacity:.6;margin-top:12px">荒島共居 ${VERSION}・第 ${day} 天</p>`);
}
$('#bMenu').onclick = () => { renderMenu(); sfx('tick'); };
$('#bMap').onclick = () => { renderMap(); sfx('tick'); };
function renderMap() {
  openPanel(`<h3>地圖 <small style="font-size:12px;font-weight:600;opacity:.65">深色小路是大家走出來的</small></h3><canvas id="mapc" width="${N}" height="${N}"></canvas>`);
  const c = $('#mapc'), x = c.getContext('2d'), img = x.createImageData(N, N), tmp = [0, 0, 0];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const h = H[K(i, j)], o = (j * N + i) * 4;
    if (h < 0) { const f = smooth(0, -7, h); img.data[o] = 90 - f * 40; img.data[o + 1] = 175 - f * 50; img.data[o + 2] = 220 - f * 30; }
    else { tcol(i, j, tmp, 0); const sh = 0.85 + Math.min(0.3, h / 60); img.data[o] = tmp[0] * 255 * sh; img.data[o + 1] = tmp[1] * 255 * sh; img.data[o + 2] = tmp[2] * 255 * sh; }
    img.data[o + 3] = 255;
  }
  for (const p of RIVER) for (let a = -2; a <= 2; a++) { const i = Math.round(p.x + p.px * a), j = Math.round(p.z + p.pz * a); if (i >= 0 && j >= 0 && i < N && j < N && H[K(i, j)] >= 0) { const o = (j * N + i) * 4; img.data[o] = 90; img.data[o + 1] = 180; img.data[o + 2] = 225; } }
  x.putImageData(img, 0, 0);
  x.fillStyle = '#6b4426'; for (const p of PCS) x.fillRect(p.box[0], p.box[2], Math.max(1, p.box[3] - p.box[0]), Math.max(1, p.box[5] - p.box[2]));
  x.save(); x.translate(P.pos.x, P.pos.z); x.rotate(-P.yaw + Math.PI); x.fillStyle = '#e63946'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -8); x.lineTo(6, 6); x.lineTo(-6, 6); x.closePath(); x.stroke(); x.fill(); x.restore();
}

// ---------------- 野生動物（真的住在島上：會吃草、走來走去、看到人會跑；野豬被打會衝過來） ----------------
const ADEF = {
  rabbit: { n: '兔子', hp: 6, walk: 1.6, run: 7.5, flee: 7, size: 0.32, drop: { meat: 1, hide: 1 }, count: 16 },
  deer: { n: '鹿', hp: 24, walk: 1.4, run: 8.5, flee: 13, size: 0.9, drop: { meat: 4, hide: 3, bone: 2 }, count: 10 },
  boar: { n: '野豬', hp: 34, walk: 1.2, run: 6.8, flee: 0, size: 0.7, drop: { meat: 5, hide: 2, bone: 2 }, count: 7 },
};
const ANIMALS = [];
function animalModel(type) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const legs = [];
  const leg = (x, z, h, w, col) => { const p2 = new THREE.Group(); p2.position.set(x, h, z); p2.add(new THREE.Mesh(bx(w, h, w, 0, -h / 2, 0, col), vcFlat)); body.add(p2); legs.push(p2); };
  if (type === 'rabbit') {
    body.add(new THREE.Mesh(mergeGeometries([prep(new THREE.SphereGeometry(0.2, 10, 8), 0xb59a7a, mat(0, 0.2, 0, 0, 0, 0, 1)), prep(new THREE.SphereGeometry(0.13, 10, 8), 0xbfa585, mat(0, 0.32, 0.18)), prep(new THREE.CylinderGeometry(0.035, 0.03, 0.2, 5), 0xbfa585, mat(-0.05, 0.48, 0.15, 0.2)), prep(new THREE.CylinderGeometry(0.035, 0.03, 0.2, 5), 0xbfa585, mat(0.05, 0.48, 0.15, 0.2)), prep(new THREE.SphereGeometry(0.06, 6, 5), 0xf4efe6, mat(0, 0.24, -0.2)), prep(new THREE.SphereGeometry(0.022, 5, 4), 0x222222, mat(-0.06, 0.35, 0.29)), prep(new THREE.SphereGeometry(0.022, 5, 4), 0x222222, mat(0.06, 0.35, 0.29))]), vcFlat));
    leg(-0.09, 0.1, 0.1, 0.06, 0xa88d6d); leg(0.09, 0.1, 0.1, 0.06, 0xa88d6d); leg(-0.1, -0.1, 0.1, 0.08, 0xa88d6d); leg(0.1, -0.1, 0.1, 0.08, 0xa88d6d);
  } else if (type === 'deer') {
    body.add(new THREE.Mesh(mergeGeometries([
      prep(new THREE.CapsuleGeometry(0.28, 0.75, 4, 8), 0xa46a3c, mat(0, 0.95, 0, Math.PI / 2)),
      prep(new THREE.CylinderGeometry(0.11, 0.15, 0.55, 7), 0xa46a3c, mat(0, 1.25, 0.5, -0.5)),
      prep(new THREE.SphereGeometry(0.17, 9, 7), 0xae7444, mat(0, 1.5, 0.68, 0, 0, 0, 1)), prep(new THREE.ConeGeometry(0.09, 0.22, 6), 0xae7444, mat(0, 1.45, 0.86, Math.PI / 2)),
      prep(new THREE.SphereGeometry(0.03, 5, 4), 0x1c1c1c, mat(-0.1, 1.55, 0.78)), prep(new THREE.SphereGeometry(0.03, 5, 4), 0x1c1c1c, mat(0.1, 1.55, 0.78)),
      prep(new THREE.ConeGeometry(0.06, 0.16, 5), 0xa46a3c, mat(-0.15, 1.66, 0.62, 0, 0, 0.7)), prep(new THREE.ConeGeometry(0.06, 0.16, 5), 0xa46a3c, mat(0.15, 1.66, 0.62, 0, 0, -0.7)),
      bx(0.03, 0.35, 0.03, -0.1, 1.82, 0.62, 0xd9c9a0, 0, 0, 0.25), bx(0.03, 0.35, 0.03, 0.1, 1.82, 0.62, 0xd9c9a0, 0, 0, -0.25), bx(0.03, 0.15, 0.03, -0.17, 1.9, 0.66, 0xd9c9a0, 0.4, 0, 0.8), bx(0.03, 0.15, 0.03, 0.17, 1.9, 0.66, 0xd9c9a0, 0.4, 0, -0.8),
      prep(new THREE.SphereGeometry(0.08, 6, 5), 0xf4efe6, mat(0, 1.0, -0.62)),
    ]), vcFlat));
    for (const [x, z] of [[-0.16, 0.38], [0.16, 0.38], [-0.16, -0.38], [0.16, -0.38]]) leg(x, z, 0.75, 0.08, 0x8a5a33);
  } else {
    body.add(new THREE.Mesh(mergeGeometries([
      prep(new THREE.CapsuleGeometry(0.33, 0.55, 4, 8), 0x5a4636, mat(0, 0.62, 0, Math.PI / 2)),
      prep(new THREE.SphereGeometry(0.27, 8, 7), 0x4e3c2e, mat(0, 0.65, 0.52, 0, 0, 0, 1)), prep(new THREE.CylinderGeometry(0.1, 0.13, 0.2, 7), 0x7a6252, mat(0, 0.58, 0.78, Math.PI / 2)),
      prep(new THREE.ConeGeometry(0.03, 0.14, 5), 0xf0e8d6, mat(-0.12, 0.62, 0.8, -0.9)), prep(new THREE.ConeGeometry(0.03, 0.14, 5), 0xf0e8d6, mat(0.12, 0.62, 0.8, -0.9)),
      prep(new THREE.SphereGeometry(0.03, 5, 4), 0x111111, mat(-0.13, 0.75, 0.68)), prep(new THREE.SphereGeometry(0.03, 5, 4), 0x111111, mat(0.13, 0.75, 0.68)),
      prep(new THREE.ConeGeometry(0.07, 0.14, 5), 0x4e3c2e, mat(-0.15, 0.92, 0.45, 0, 0, 0.5)), prep(new THREE.ConeGeometry(0.07, 0.14, 5), 0x4e3c2e, mat(0.15, 0.92, 0.45, 0, 0, -0.5)),
      bx(0.1, 0.12, 0.6, 0, 0.98, 0.0, 0x3c2e24),
    ]), vcFlat));
    for (const [x, z] of [[-0.17, 0.28], [0.17, 0.28], [-0.17, -0.28], [0.17, -0.28]]) leg(x, z, 0.38, 0.1, 0x3c2e24);
  }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  g.userData = { body, legs };
  return g;
}
function animalSpot(far) {
  for (let k = 0; k < 60; k++) {
    const x = 20 + Math.random() * (N - 40), z = 20 + Math.random() * (N - 40), h = hAt(x, z);
    if (h < 2.6 || h > 16) continue;
    if (far && Math.hypot(x - P.pos.x, z - P.pos.z) < 60) continue;
    if (WATER && WATER.levelAt(x, z) > h) continue;
    return { x, z };
  }
  return null;
}
function spawnAnimal(type, far) {
  const sp = animalSpot(far); if (!sp) return;
  const a = { type, x: sp.x, z: sp.z, y: hAt(sp.x, sp.z), yaw: Math.random() * 6.28, hp: ADEF[type].hp, st: 'idle', tm: Math.random() * 3, tx: sp.x, tz: sp.z, ph: Math.random() * 6, flash: 0, obj: animalModel(type), dead: 0 };
  a.obj.position.set(a.x, a.y, a.z); scene.add(a.obj); ANIMALS.push(a);
}
function initAnimals() { for (const t in ADEF) for (let i = 0; i < ADEF[t].count; i++) spawnAnimal(t, false); }
let respawnT = 0;
function animalTick(dt) {
  const px = P.pos.x, pz = P.pos.z;
  for (const a of ANIMALS) {
    const D = ADEF[a.type], dx = a.x - px, dz = a.z - pz, dist = Math.hypot(dx, dz);
    a.obj.visible = dist < 110;
    if (a.dead) { a.dead += dt; if (a.dead > 300) { scene.remove(a.obj); a.gone = true; } continue; }
    if (dist > 110) continue;
    a.tm -= dt; a.flash = Math.max(0, a.flash - dt);
    // 看到人：兔子、鹿會跑
    if (D.flee && dist < D.flee && a.st !== 'flee' && !(held === 'hand' && dist > D.flee * 0.6 && P.speed < 1)) { a.st = 'flee'; a.tm = 4 + Math.random() * 2; }
    let sp = 0, ty = null;
    if (a.st === 'flee') { sp = D.run; ty = Math.atan2(dx, dz) + Math.sin(a.ph * 2) * 0.4; if (a.tm < 0 && dist > D.flee * 1.5) { a.st = 'idle'; a.tm = 2; } }
    else if (a.st === 'charge') {
      sp = D.run; ty = Math.atan2(-dx, -dz);
      if (dist < 1.3 && a.hitCd <= 0) { // 撞到人：把人撞飛
        a.hitCd = 1.4; const l = dist || 1; P.vy = 5.5; P.ground = false; P.kx = -dx / l * 7; P.kz = -dz / l * 7; shake = 0.4; sfx('thud'); toast(`${D.n}撞到你了！`);
      }
      a.hitCd = (a.hitCd || 0) - dt;
      if (a.tm < 0) { a.st = 'idle'; a.tm = 3; }
    }
    else if (a.st === 'walk') { sp = D.walk; ty = Math.atan2(a.tx - a.x, a.tz - a.z); if (Math.hypot(a.tx - a.x, a.tz - a.z) < 0.5 || a.tm < 0) { a.st = 'idle'; a.tm = 2 + Math.random() * 5; } }
    else { if (a.tm < 0) { a.st = 'walk'; a.tm = 8; const r = 4 + Math.random() * 10, an = Math.random() * 6.28; a.tx = a.x + Math.cos(an) * r; a.tz = a.z + Math.sin(an) * r; } }
    if (ty !== null) { let d2 = ty - a.yaw; while (d2 > Math.PI) d2 -= Math.PI * 2; while (d2 < -Math.PI) d2 += Math.PI * 2; a.yaw += d2 * Math.min(1, dt * 6); }
    if (sp > 0) {
      const nx = clamp(a.x + Math.sin(a.yaw) * sp * dt, 5, N - 5), nz = clamp(a.z + Math.cos(a.yaw) * sp * dt, 5, N - 5);
      const gh = groundAt(nx, nz, a.y + 0.5), wl = WATER.levelAt(nx, nz);
      const blocked = gh - a.y > 0.7 || wl - gh > 0.45 || PCS.some(pc => pc.cols.some(b => nx > b[0] - 0.2 && nx < b[3] + 0.2 && nz > b[2] - 0.2 && nz < b[5] + 0.2 && b[4] > a.y + 0.4 && b[1] < a.y + 1));
      if (blocked) { a.yaw += 1.6 + Math.random(); if (a.st === 'walk') { a.st = 'idle'; a.tm = 1; } }
      else { a.x = nx; a.z = nz; a.y += (gh - a.y) * Math.min(1, dt * 12); }
      a.ph += dt * sp * (a.type === 'rabbit' ? 3 : 2.2);
    }
    // 動畫
    const u = a.obj.userData, run = Math.min(1, sp / 3);
    if (a.type === 'rabbit') { u.body.position.y = Math.abs(Math.sin(a.ph)) * 0.18 * run; u.legs.forEach((l, i) => l.rotation.x = Math.sin(a.ph + (i < 2 ? 0 : Math.PI)) * 0.8 * run); }
    else { u.legs.forEach((l, i) => l.rotation.x = Math.sin(a.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 * Math.min(1, sp / 1.2)); u.body.position.y = Math.abs(Math.sin(a.ph)) * 0.04 * run; if (!sp) u.body.rotation.x = a.st === 'idle' ? Math.sin(a.tm * 0.7) * 0.05 + 0.08 : 0; else u.body.rotation.x = 0; }
    a.obj.position.set(a.x, a.y, a.z); a.obj.rotation.y = a.yaw;
    if (a.flash > 0) a.obj.position.x += Math.sin(a.flash * 60) * 0.04;
  }
  for (let i = ANIMALS.length - 1; i >= 0; i--) if (ANIMALS[i].gone) ANIMALS.splice(i, 1);
  // 被打光了，過一陣子遠處會再出現
  respawnT -= dt; if (respawnT <= 0) { respawnT = 30; for (const t in ADEF) if (ANIMALS.filter(a => a.type === t && !a.dead).length < ADEF[t].count) spawnAnimal(t, true); }
}
const ADMG = { hand: 2, knife: 6, axe: 8, pick: 6, shovel: 4 };
function hitAnimal(a, dmg) {
  const D = ADEF[a.type];
  a.hp -= dmg; a.flash = 0.3; sfx('chop'); particles(a.x, a.y + D.size, a.z, 0xb03a2e, 5);
  if (a.hp <= 0) { a.dead = 0.01; a.obj.rotation.z = Math.PI / 2; a.obj.position.y = a.y + D.size * 0.35; a.obj.userData.legs.forEach(l => l.rotation.x = 0.3); toast(`${D.n}倒下了，對著牠按「剝」可以拿肉和皮`); return; }
  if (a.type === 'boar') { a.st = 'charge'; a.tm = 7; a.hitCd = 0.6; } else { a.st = 'flee'; a.tm = 6; }
}
function butcher(a) {
  const D = ADEF[a.type], c = {};
  for (const k in D.drop) c[k] = held === 'knife' ? D.drop[k] : Math.max(1, Math.floor(D.drop[k] / 2));
  if (held === 'knife') useTool();
  gain(c, held === 'knife' ? `剝好了` : `用手剝只拿到一半，用刀子會比較多`);
  particles(a.x, a.y + 0.3, a.z, 0xb03a2e, 8); scene.remove(a.obj); a.gone = true; sfx('chop');
}
// ---------- 弓箭 ----------
const ARROWS = [];
const arrowGeo = mergeGeometries([bx(0.02, 0.02, 0.7, 0, 0, 0, 0x9a6a3c), prep(new THREE.ConeGeometry(0.03, 0.08, 4), 0x3c3a40, mat(0, 0, 0.38, Math.PI / 2)), bx(0.005, 0.06, 0.12, 0, 0, -0.3, 0xe8e2d0)]);
function shoot() {
  if (!INV.arrow) { toast('沒有箭了，用樹枝、燧石、樹葉做'); sfx('no'); return; }
  removeItem('arrow', 1); renderBar(); useTool();
  const dir = new V3(0, 0, -1).applyQuaternion(camera.quaternion);
  if (VIEW !== 'fp') dir.set(Math.sin(P.yaw), 0.08, Math.cos(P.yaw)).normalize();
  const o = new THREE.Mesh(arrowGeo, vcFlat); const pos = (VIEW === 'fp' ? camera.position.clone() : P.pos.clone().add(new V3(0, 1.4, 0))).addScaledVector(dir, 0.6);
  o.position.copy(pos); scene.add(o);
  ARROWS.push({ o, p: pos, v: dir.multiplyScalar(34), t: 0 });
  sfx('tick');
}
function arrowTick(dt) {
  for (let i = ARROWS.length - 1; i >= 0; i--) {
    const A = ARROWS[i]; A.t += dt; A.v.y -= 9.8 * dt * 0.7;
    // 箭飛很快：一小段一小段檢查，才不會穿過去
    const steps = Math.max(1, Math.ceil(A.v.length() * dt / 0.2));
    let np = A.p.clone(), hit = null, ground = false, wall = false;
    for (let q = 0; q < steps && !hit && !ground && !wall; q++) {
      np.addScaledVector(A.v, dt / steps);
      for (const a of ANIMALS) { if (a.dead || a.gone) continue; const D = ADEF[a.type]; if (Math.abs(a.x - np.x) > 2 || Math.abs(a.z - np.z) > 2) continue; const c = new V3(a.x, a.y + D.size * 0.9, a.z); if (c.distanceTo(np) < D.size * 0.8 + 0.12) { hit = a; break; } }
      ground = VOX.solidAt(np.x, np.y, np.z);
      wall = PCS.some(pc => np.x > pc.box[0] && np.x < pc.box[3] && np.y > pc.box[1] && np.y < pc.box[4] && np.z > pc.box[2] && np.z < pc.box[5] && pc.t !== 'floor');
    }
    A.o.position.copy(np); A.o.lookAt(np.clone().add(A.v));
    A.p = np;
    if (hit) { hitAnimal(hit, 14); scene.remove(A.o); ARROWS.splice(i, 1); if (Math.random() < 0.6) dropItem('arrow', 1, undefined, hit.x, hit.z); continue; }
    if (ground || wall || A.t > 5) { scene.remove(A.o); ARROWS.splice(i, 1); if (A.t <= 5 && Math.random() < 0.8) dropItem('arrow', 1, undefined, np.x, np.z); continue; }
  }
}

// ---------------- 熔爐、儲物箱、床 ----------------
const SMELT = [
  { in: { copper: 2 }, out: 'cuIngot', t: 8, n: '銅礦 2 → 銅錠 1' },
  { in: { iron: 2 }, out: 'feIngot', t: 12, n: '鐵礦 2 → 鐵錠 1' },
  { in: { clay: 1 }, out: 'brick', t: 5, n: '黏土 1 → 磚 1' },
  { in: { sand: 2 }, out: 'glass', t: 8, n: '沙 2 → 玻璃 1' },
];
let usingPc = null;
function usePiece(pc) {
  usingPc = pc;
  if (pc.t === 'bed') {
    STAT.bed = [pc.x, pc.y + 0.6, pc.z];
    if (hour >= 19 || hour < 5.5) { hour = 6; day += 1; toast('睡了一覺，天亮了。這張床是你的重生點'); sfx('ok'); dirty = true; }
    else toast('白天睡不著。這張床已經設成你的重生點');
    return;
  }
  if (pc.t === 'chest') return renderChest();
  if (pc.t === 'furnace' || pc.t === 'fire') return renderFurnace();
}
function renderChest() {
  const pc = usingPc, S = pc.data.s;
  openPanel(`<div id="bagw" class="chestw"><div class="bagL"><h3>🧰 儲物箱 <small class="wt">點一格就搬到另一邊</small></h3><div class="grid">${S.map((x, i) => slotHTML(x, i).replace('data-s=', 'data-cs=')).join('')}</div>
    <div class="lbl">你的背包</div><div class="grid">${SLOTS.slice(NH).map((x, i) => slotHTML(x, i + NH)).join('')}</div><div class="lbl">快捷欄</div><div class="grid hb">${SLOTS.slice(0, NH).map((x, i) => slotHTML(x, i)).join('')}</div></div></div>`);
}
function chestTap(isChest, i) {
  const S = usingPc.data.s;
  if (isChest) { const it = S[i]; if (!it) return; const left = addItem(it.id, it.n, it.dur); if (left === it.n) { toast('背包滿了'); return; } if (left) it.n = left; else S[i] = null; }
  else {
    const it = SLOTS[i]; if (!it) return;
    let left = it.n; const mx = isPiece(it.id) ? 20 : (STACK[it.id] || 100);
    if (!DUR[it.id]) for (const x of S) if (x && x.id === it.id && x.n < mx && left) { const a = Math.min(left, mx - x.n); x.n += a; left -= a; }
    for (let k = 0; k < S.length && left; k++) if (!S[k]) { S[k] = { id: it.id, n: DUR[it.id] ? 1 : Math.min(left, mx), dur: it.dur }; left -= S[k].n; }
    if (left === it.n) { toast('箱子滿了'); return; }
    if (left) it.n = left; else SLOTS[i] = null;
    syncInv();
  }
  sfx('tick'); renderBar(); refreshHeld(); renderChest(); dirty = true;
}
const COOK = [{ in: { meat: 1 }, out: 'cooked', t: 6, n: '生肉 1 → 烤肉 1' }];
function renderFurnace() {
  const pc = usingPc, F = pc.data;
  if (pc.t === 'fire') {   // 營火：一直燒著，不用另外放燃料
    const q = F.q.map((j, i) => `<div class="fq">${info(j.out)[0]} ${info(j.out)[1]} ${i === 0 ? `<span class="nb"><i style="width:${Math.min(100, F.t / j.t * 100)}%"></i></span>` : '（排隊）'}</div>`).join('');
    const outs = Object.keys(F.out).map(k => `${info(k)[0]} ${info(k)[1]} ×${F.out[k]}`).join('、');
    return openPanel(`<h3>🔥 營火</h3><div class="help">${COOK.map((r, i) => `<div class="rec"><div class="tx"><b>${r.n}</b>　烤 ${r.t} 秒</div><button data-cook="${i}" ${canPay(r.in) ? '' : 'disabled'}>放上去</button></div>`).join('')}<p>${q || '架子上沒東西'}</p>${outs ? `<p>烤好了：${outs} <button class="sm" data-take="1">拿起來</button></p>` : ''}</div>`);
  }
  const q = F.q.map((j, i) => `<div class="fq">${info(j.out)[0]} ${info(j.out)[1]} ${i === 0 ? `<span class="nb"><i style="width:${Math.min(100, F.t / j.t * 100)}%"></i></span>` : '（排隊）'}</div>`).join('');
  const outs = Object.keys(F.out).map(k => `${info(k)[0]} ${info(k)[1]} ×${F.out[k]}`).join('、');
  openPanel(`<h3>🔥 熔爐</h3><div class="help"><p>燃料：<b>${F.fuel}</b> 次（1 塊煤 = 4 次、1 塊木頭 = 1 次）<button class="sm" data-fuel="coal" ${INV.coal ? '' : 'disabled'}>放煤</button><button class="sm" data-fuel="wood" ${INV.wood ? '' : 'disabled'}>放木頭</button></p>
    ${SMELT.map((r, i) => `<div class="rec"><div class="tx"><b>${r.n}</b>　${r.t} 秒、燒 1 次燃料</div><button data-smelt="${i}" ${canPay(r.in) ? '' : 'disabled'}>放進去</button></div>`).join('')}
    <p>${q || '裡面沒在燒東西'}</p>${outs ? `<p>燒好了：${outs} <button class="sm" data-take="1">拿出來</button></p>` : ''}</div>`);
}
function furnaceTick(dt) {
  for (const pc of PCS) {
    if (pc.t !== 'furnace' && pc.t !== 'fire') continue;
    const F = pc.data, j = F.q[0], burning = !!(j && (F.fuel > 0 || pc.t === 'fire'));
    if (pc.obj.userData.glow) pc.obj.userData.glow.visible = burning;
    if (!burning) continue;
    F.t += dt;
    if (F.t >= j.t) { F.t = 0; if (pc.t === 'furnace') F.fuel--; F.q.shift(); F.out[j.out] = (F.out[j.out] || 0) + 1; dirty = true; if (usingPc === pc && !$('#panel').hidden) renderFurnace(); else if (Math.hypot(pc.x - P.pos.x, pc.z - P.pos.z) < 12) feed(`🔥 熔爐燒好了 ${info(j.out)[1]}`); }
    else if (usingPc === pc && !$('#panel').hidden && Math.random() < dt * 4) renderFurnace();
  }
}

// ---------------- 聲音 ----------------
let AC = null;
function sfx(k) {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime, o = AC.createGain(); o.connect(AC.destination);
    const noise = (dur, f, q, vol) => { const b = AC.createBuffer(1, AC.sampleRate * dur, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); const s = AC.createBufferSource(); s.buffer = b; const fl = AC.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; s.connect(fl); fl.connect(o); o.gain.value = vol; s.start(t); };
    const tone = (f1, f2, dur, vol, type = 'sine') => { const s = AC.createOscillator(); s.type = type; s.frequency.setValueAtTime(f1, t); s.frequency.exponentialRampToValueAtTime(f2, t + dur); o.gain.setValueAtTime(vol, t); o.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(o); s.start(t); s.stop(t + dur); };
    if (k === 'chop') noise(0.12, 700, 2, 0.5);
    else if (k === 'stone') noise(0.08, 2200, 4, 0.4);
    else if (k === 'pick') tone(900, 1300, 0.09, 0.12, 'triangle');
    else if (k === 'dig') noise(0.18, 300, 1, 0.5);
    else if (k === 'place') noise(0.1, 220, 1.5, 0.7);
    else if (k === 'thud' || k === 'crash') noise(0.5, 120, 0.8, 0.9);
    else if (k === 'ok') tone(660, 990, 0.18, 0.12, 'triangle');
    else if (k === 'no') tone(300, 200, 0.15, 0.1, 'square');
    else if (k === 'tick') tone(1200, 1000, 0.04, 0.05);
  } catch (e) {}
}

// ---------------- 操作 ----------------
const input = { jx: 0, jy: 0, act: false, jump: false, keys: {} };
let joyId = null, joyO = { x: 0, y: 0 }, camId = null, camLast = { x: 0, y: 0 };
cv.addEventListener('pointerdown', e => {
  sfxUnlock();
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && joyId === null) {
    joyId = e.pointerId; joyO = { x: e.clientX, y: e.clientY };
    const j = $('#joy'); j.style.display = 'block'; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; $('#knob').style.transform = '';
  } else if (camId === null) { camId = e.pointerId; camLast = { x: e.clientX, y: e.clientY }; }
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId === joyId) {
    let dx = e.clientX - joyO.x, dy = e.clientY - joyO.y; const l = Math.hypot(dx, dy), m = 48;
    if (l > m) { dx *= m / l; dy *= m / l; }
    input.jx = dx / m; input.jy = dy / m; $('#knob').style.transform = `translate(${dx}px,${dy}px)`;
  } else if (e.pointerId === camId) {
    if (VIEW === 'fp') { camYaw -= (e.clientX - camLast.x) * 0.0052; fpPitch = clamp(fpPitch - (e.clientY - camLast.y) * 0.0045, -1.45, 1.45); }
    else { camYaw -= (e.clientX - camLast.x) * 0.0065; camPitch = clamp(camPitch + (e.clientY - camLast.y) * 0.005, 0.05, 1.25); }
    camLast = { x: e.clientX, y: e.clientY };
  }
});
const endPtr = e => { if (e.pointerId === joyId) { joyId = null; input.jx = input.jy = 0; $('#joy').style.display = 'none'; } if (e.pointerId === camId) camId = null; };
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => { camDist = clamp(camDist + e.deltaY * 0.01, 4, 14); }, { passive: true });
const holdBtn = (id, key) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); input[key] = true; b.classList.add('press'); sfxUnlock(); }); const up = () => { input[key] = false; b.classList.remove('press'); }; b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up); };
holdBtn('#bAct', 'act'); holdBtn('#bJump', 'jump');
addEventListener('keydown', e => {
  if (e.repeat) return; const k = e.key.toLowerCase(); input.keys[k] = true;
  if (k === 'e' || k === 'f') input.act = true; if (k === ' ') input.jump = true;
  if (/^[1-9]$/.test(k)) selectHB(+k - 1);
  if (k === 'i' || k === 'tab') { e.preventDefault(); if ($('#panel').hidden) $('#bCraft').onclick(); else closePanel(); }
  if (k === 'r' && held === 'place') $('#bRot').onclick();
  if (k === 'q' && held === 'place') $('#bUp').onclick();
  if (k === 'z' && held === 'place') $('#bDn').onclick();
  if (k === 'g') takePiece();
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); input.keys[k] = false; if (k === 'e' || k === 'f') input.act = false; if (k === ' ') input.jump = false; });
// 全螢幕：Android 第一次碰畫面就自動全螢幕、鎖橫向；iPhone 的 Safari 不給網頁全螢幕，要「加入主畫面」
const FS_EL = document.documentElement;
const canFS = !!(FS_EL.requestFullscreen || FS_EL.webkitRequestFullscreen);
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
let fsTried = false;
async function goFS() {
  try { if (!document.fullscreenElement && !document.webkitFullscreenElement) await (FS_EL.requestFullscreen ? FS_EL.requestFullscreen({ navigationUI: 'hide' }) : FS_EL.webkitRequestFullscreen()); } catch (e) {}
  try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
  setTimeout(resize, 300);
}
function fsBtn() { const on = !!(document.fullscreenElement || document.webkitFullscreenElement); $('#bFs').hidden = standalone || on || (!canFS && !isIOS); }
$('#bFs').onclick = () => {
  if (canFS) goFS();
  else openPanel(`<h3>iPhone 全螢幕</h3><div class="help"><p>iPhone 的 Safari 不讓網頁自己全螢幕，要這樣做一次：</p><p>1. 點下面中間的「分享」按鈕（方框加往上的箭頭）</p><p>2. 選「加入主畫面」</p><p>3. 之後從主畫面的「荒島共居」圖示打開，就是全螢幕了。</p></div>`);
};
document.addEventListener('fullscreenchange', () => { fsBtn(); setTimeout(resize, 200); });
document.addEventListener('webkitfullscreenchange', () => { fsBtn(); setTimeout(resize, 200); });
function sfxUnlock() {
  if (!fsTried && canFS && !standalone) { fsTried = true; goFS(); } if (AC && AC.state === 'suspended') AC.resume(); }

// ---------------- 人物、鏡頭 ----------------
const me = makeChar(); scene.add(me);
let heldMesh = null;
function refreshHeld() { if (heldMesh) me.userData.hand.remove(heldMesh); heldMesh = toolMesh(heldId); if (heldMesh) me.userData.hand.add(heldMesh); if (typeof vmRefresh === 'function') vmRefresh(); }
const marker = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 4), new THREE.MeshBasicMaterial({ color: 0xffd166 })); marker.rotation.x = Math.PI; scene.add(marker);
const ghostOk = new THREE.MeshBasicMaterial({ color: 0x6fe08a, transparent: true, opacity: 0.45, depthWrite: false });
const ghostNo = new THREE.MeshBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.45, depthWrite: false });
let ghost = new THREE.Group(); scene.add(ghost);
function rebuildGhost() {
  scene.remove(ghost); ghost = makePieceObj(BUILD.t, BUILD.m, ghostOk); ghost.visible = false; scene.add(ghost);
}
function spawnPoint() {
  for (let d = 175; d > 40; d -= 0.5) { const x = CX + 8, z = CZ + d, h = hAt(x, z); if (h > 0.6 && h < 2) return { x, z }; }
  return { x: CX, z: CZ };
}

function voxBlocked(x, z, foot) { // 隧道的牆、洞壁：腰和頭的位置是不是土
  if (!VOX || !VOX.isCol(x, z)) return false;
  for (const [ox, oz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0, 0]]) for (const hy of [0.85, 1.55]) if (VOX.solidAt(x + ox, foot + hy, z + oz)) return true;
  return false;
}
function moveCollide(nx, nz) {
  const R = 0.35, foot = P.pos.y;
  if (voxBlocked(nx, nz, foot)) { if (!voxBlocked(nx, P.pos.z, foot)) nz = P.pos.z; else if (!voxBlocked(P.pos.x, nz, foot)) nx = P.pos.x; else { nx = P.pos.x; nz = P.pos.z; } }
  for (const pc of PCS) {
    if (Math.abs(pc.x - nx) > 4 || Math.abs(pc.z - nz) > 4) continue;
    for (const b of pc.cols) {
      if (foot + 0.3 > b[4] || foot + 1.6 < b[1] || b[4] - foot <= 0.55) continue;
      const cx = clamp(nx, b[0], b[3]), cz = clamp(nz, b[2], b[5]);
      let dx = nx - cx, dz = nz - cz; const d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = cx + dx / d * R; nz = cz + dz / d * R; }
      else { const pen = [nx - b[0], b[3] - nx, nz - b[2], b[5] - nz], m = Math.min(...pen), i = pen.indexOf(m); if (i === 0) nx = b[0] - R; else if (i === 1) nx = b[3] + R; else if (i === 2) nz = b[2] - R; else nz = b[5] + R; }
    }
  }
  return [nx, nz];
}
function groundAt(x, z, foot) {
  let g = VOX && VOX.isCol(x, z) ? VOX.groundBelow(x, z, foot + 0.6) : hAt(x, z);
  for (const pc of PCS) {
    if (Math.abs(pc.x - x) > 3 || Math.abs(pc.z - z) > 3) continue;
    const s = pieceSurface(pc, x, z); if (s <= foot + 0.6 && s > g) g = s;
    for (const b of pc.cols) if (x > b[0] && x < b[3] && z > b[2] && z < b[5] && b[4] <= foot + 0.6 && b[4] > g) g = b[4];
  }
  return g;
}

// ---------------- 第一人稱：準心瞄準 ----------------
const _ro = new V3(), _rd = new V3();
const AIM = { best: null, ground: null, hit: null };
function raySphere(cx, cy, cz, r) { const ox = _ro.x - cx, oy = _ro.y - cy, oz = _ro.z - cz; const b = ox * _rd.x + oy * _rd.y + oz * _rd.z, c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - c; if (h < 0) return null; const t = -b - Math.sqrt(h); return t > 0 ? t : (c < 0 ? 0 : null); }
function rayVCyl(cx, cz, r, y0, y1) {
  const ox = _ro.x - cx, oz = _ro.z - cz, a = _rd.x * _rd.x + _rd.z * _rd.z; if (a < 1e-6) return null;
  const b = ox * _rd.x + oz * _rd.z, c = ox * ox + oz * oz - r * r, h = b * b - a * c; if (h < 0) return null;
  let t = (-b - Math.sqrt(h)) / a; if (t < 0) { if (c >= 0) return null; t = 0; }
  const y = _ro.y + _rd.y * t; return y >= y0 && y <= y1 ? t : null;
}
function rayBox(b) {
  let t0 = 0, t1 = 1e9; const o = [_ro.x, _ro.y, _ro.z], d = [_rd.x, _rd.y, _rd.z];
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-8) { if (o[a] < b[a] || o[a] > b[a + 3]) return null; continue; }
    let ta = (b[a] - o[a]) / d[a], tb = (b[a + 3] - o[a]) / d[a]; if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return null;
  }
  return t0;
}
function rayGround(max) {
  let prev = 0;
  for (let st = 0.15; st <= max; st += 0.12) {
    if (VOX.solidAt(_ro.x + _rd.x * st, _ro.y + _rd.y * st, _ro.z + _rd.z * st)) {
      let a = prev, b = st; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (VOX.solidAt(_ro.x + _rd.x * m, _ro.y + _rd.y * m, _ro.z + _rd.z * m)) b = m; else a = m; }
      return b;
    }
    prev = st;
  }
  return null;
}
const REACH = 3.4;
function aimUpdate() {
  _ro.copy(camera.position); _rd.set(0, 0, -1).applyQuaternion(camera.quaternion);
  let best = null, bt = REACH;
  for (const o of RES) {
    if (o.gone || Math.abs(o.x - _ro.x) > 7 || Math.abs(o.z - _ro.z) > 7) continue;
    let t = null;
    if (o.type === 'tree') { t = rayVCyl(o.x, o.z, 0.3 * o.s + 0.15, o.y - 0.3, o.y + 2.4 * o.s); if (t === null) t = raySphere(o.x, o.y + 2.9 * o.s, o.z, 1.25 * o.s); }
    else if (o.type === 'rock') t = raySphere(o.x, o.y + 0.2 * o.s, o.z, 1.05 * o.s);
    else if (o.type === 'bush') t = raySphere(o.x, o.y + 0.3, o.z, 0.62 * o.s);
    else t = raySphere(o.x, o.y + 0.12, o.z, 0.45);
    if (t !== null && t < bt) { bt = t; best = { kind: 'res', o }; }
  }
  for (const o of DROPS) { if (Math.abs(o.x - _ro.x) > 5 || Math.abs(o.z - _ro.z) > 5) continue; const t = raySphere(o.x, o.y + 0.25, o.z, 0.45); if (t !== null && t < bt) { bt = t; best = { kind: 'drop', o }; } }
  for (const d of DEBRIS) { if (Math.abs(d.c.x - _ro.x) > 6 || Math.abs(d.c.z - _ro.z) > 6) continue; const t = raySphere(d.c.x, d.c.y, d.c.z, Math.min(1, d.r + 0.2)); if (t !== null && t < bt) { bt = t; best = { kind: 'debris', o: d }; } }
  for (const a of ANIMALS) { if (a.gone || Math.abs(a.x - _ro.x) > 6 || Math.abs(a.z - _ro.z) > 6) continue; const D = ADEF[a.type]; const t = raySphere(a.x, a.y + D.size * (a.dead ? 0.3 : 0.9), a.z, D.size * 0.9 + 0.1); if (t !== null && t < bt) { bt = t; best = { kind: 'ani', o: a }; } }
  let pt = 1e9;
  for (const pc of PCS) {
    if (Math.abs(pc.x - _ro.x) > 9 || Math.abs(pc.z - _ro.z) > 9) continue;
    const t = rayBox(pc.box); if (t === null) continue;
    if (t < bt) { bt = t; best = { kind: 'pc', o: pc }; }
    pt = Math.min(pt, t);
  }
  const gt = rayGround(7);
  if (gt !== null && gt < bt) best = null;                     // 地面擋住了
  AIM.best = best;
  AIM.ground = gt !== null && gt <= REACH + 1.2 && gt < pt ? _ro.clone().addScaledVector(_rd, gt) : null;
  const ht = Math.min(gt === null ? 1e9 : gt, pt);
  AIM.hit = ht <= 7 ? _ro.clone().addScaledVector(_rd, ht) : null;
}

// ---------------- 目標、動作 ----------------
let target = null, actCd = 0;
function camFwd() { return new V3(-Math.sin(camYaw), 0, -Math.cos(camYaw)); }
function findTarget() {
  if (VIEW === 'fp') { aimUpdate(); return AIM.best; }
  const f = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  let best = null, bs = 1e9;
  const px = P.pos.x, pz = P.pos.z;
  for (const o of RES) {
    if (o.gone) continue;
    const dx = o.x - px, dz = o.z - pz; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
    let d = Math.hypot(dx, dz); if (o.type === 'tree') d -= 0.25 * o.s; if (o.type === 'rock') d -= 0.9 * o.s;
    if (d > RDEF[o.type].max) continue;
    const ang = d > 0.4 ? Math.acos(clamp((dx * f.x + dz * f.z) / Math.max(0.01, Math.hypot(dx, dz)), -1, 1)) : 0;
    if (ang > 1.4 && d > 1.0) continue;
    const sc = d + ang * 1.1 + (o.type === 'stick' || o.type === 'pebble' ? -0.3 : 0) + (held === 'axe' && o.type === 'tree' ? -0.6 : 0) + (held === 'pick' && o.type === 'rock' ? -0.6 : 0);
    if (sc < bs) { bs = sc; best = { kind: 'res', o }; }
  }
  for (const o of DROPS) { const d = Math.hypot(o.x - px, o.z - pz); if (d < 1.8 && d - 0.4 < bs) { bs = d - 0.4; best = { kind: 'drop', o }; } }
  for (const a of ANIMALS) { if (a.gone) continue; const d = Math.hypot(a.x - px, a.z - pz) - ADEF[a.type].size; if (d < 1.6 && d - 0.5 < bs) { bs = d - 0.5; best = { kind: 'ani', o: a }; } }
  const cy = P.pos.y + 1;
  for (const pc of PCS) {
    const b = pc.box; if (Math.abs(pc.x - px) > 4 || Math.abs(pc.z - pz) > 4) continue;
    const qx = clamp(px, b[0], b[3]), qy = clamp(cy, b[1], b[4]), qz = clamp(pz, b[2], b[5]);
    const d = Math.hypot(qx - px, qy - cy, qz - pz); if (d > 1.9) continue;
    const dx = (b[0] + b[3]) / 2 - px, dz = (b[2] + b[5]) / 2 - pz;
    const ang = Math.hypot(dx, dz) > 0.3 ? Math.acos(clamp((dx * f.x + dz * f.z) / Math.hypot(dx, dz), -1, 1)) : 0;
    if (ang > 1.5) continue;
    const sc = d + ang * 0.8 + 0.4;
    if (sc < bs) { bs = sc; best = { kind: 'pc', o: pc }; }
  }
  return best;
}
function actLabel() {
  if (held === 'place') return '放';
  if (target && target.kind === 'drop') return '撿';
  if (target && target.kind === 'debris') return '收';
  if (held === 'bow') return '射';
  if (target && target.kind === 'ani') return target.o.dead ? '剝' : held === 'axe' ? '砍' : '打';
  if (held === 'shovel') return digFill ? '填' : '挖';
  if (!target) return (held === 'pick' || held === 'hand') && (VIEW !== 'fp' || AIM.ground) ? '挖' : '—';
  const o = target.o;
  if (target.kind === 'pc') { if (held === 'hand' && o.t === 'door') return o.open ? '關' : '開'; if (held === 'hand' && PDEF[o.t].use) return o.t === 'bed' ? '睡' : '用'; return held === 'axe' ? '砍' : '敲'; }
  if (o.type === 'stick' || o.type === 'pebble') return '撿';
  if (o.type === 'bush') return held === 'knife' ? '割' : '撿';
  if (o.type === 'tree') return held === 'axe' ? '砍' : '搖';
  if (o.type === 'rock') return '敲';
  return '—';
}
const DMG = { knife: { wood: 4, stone: 1 }, hand: { wood: 3, stone: 1 }, axe: { wood: 18, stone: 5 }, pick: { wood: 8, stone: 22 }, shovel: { wood: 5, stone: 3 } };
function doAction() {
  P.swing = 0.32;
  if (held === 'place') return buildAction();
  if (target && target.kind === 'drop') return pickDrop(target.o);
  if (target && target.kind === 'debris') return takeDebris(target.o);
  if (held === 'bow') return shoot();
  if (target && target.kind === 'ani') { const a = target.o; if (a.dead) return butcher(a); hitAnimal(a, (ADMG[held] || 2) * tier); if (held !== 'hand') useTool(); return; }
  if (held === 'shovel') return digAction(false);
  if (!target) { if (held === 'pick') digAction(true); else if (held === 'hand') digAction(false); return; }
  const o = target.o;
  if (target.kind === 'pc') {
    if (held === 'hand' && o.t === 'door') { o.open = !o.open; o.cols = pieceColliders(o); sfx('place'); dirty = true; return; }
    if (held === 'hand' && PDEF[o.t].use) { input.act = false; return usePiece(o); }
    o.hp -= (DMG[held] || DMG.hand)[o.m === 'wood' || o.m === 'thatch' ? 'wood' : 'stone'] * tier; useTool();
    sfx(o.m === 'stone' ? 'stone' : 'chop'); particles((o.box[0] + o.box[3]) / 2, P.pos.y + 1.1, (o.box[2] + o.box[5]) / 2, o.m === 'stone' ? 0x9a958c : 0xb4804b, 4);
    o.obj.position.x = o.x + (Math.random() - 0.5) * 0.08; setTimeout(() => o.obj.position.x = o.x, 90);
    if (o.hp <= 0) { if (o.t === 'chest') for (const it of o.data.s) if (it) dropItem(it.id, it.n, it.dur, o.x + (Math.random() - 0.5), o.z + (Math.random() - 0.5)); removePiece(o); scene.remove(o.obj); particles((o.box[0] + o.box[3]) / 2, o.y + 0.8, (o.box[2] + o.box[5]) / 2, 0xb9a88c, 10); toast(`${PDEF[o.t].n}被打壞了`); recomputeSupport(); target = null; }
    dirty = true; return;
  }
  if (o.type === 'stick') { pickRes(o); gain({ stick: 1 }); sfx('tick'); return; }
  if (o.type === 'pebble') { pickRes(o); gain(Math.random() < 0.15 ? { flint: 1 } : { stone: 1 }); sfx('stone'); return; }
  if (o.type === 'bush') { pickRes(o); if (held === 'knife') { useTool(); gain({ fiber: 3, leaves: 2 }); } else gain({ fiber: 1 + (Math.random() < 0.5 ? 1 : 0), leaves: Math.random() < 0.5 ? 1 : 0 }); sfx('chop'); particles(o.x, o.y + 0.4, o.z, 0x6aa84f, 6); return; }
  if (o.type === 'tree') {
    o.shake = 0.3; setRes(o);
    if (held === 'axe') { useTool(); sfx('chop'); particles(o.x, o.y + 1.1, o.z, 0xc8955f, 5); o.hp -= tier; if (o.hp <= 0) fellTree(o, P.pos.x, P.pos.z); }
    else { sfx('chop'); o.shook = (o.shook || 0) + 1; if (o.shook <= 3) gain(o.shook === 3 ? { leaves: 2 } : { stick: 1 }); else toast('這棵樹的樹枝搖光了，地上找找看'); }
    return;
  }
  if (o.type === 'rock') {
    if (held !== 'pick') { toast('要石鎬才敲得動。地上的小石頭可以直接撿'); sfx('no'); return; }
    useTool(); sfx('pick'); particles(o.x, o.y + 0.6 * o.s, o.z, 0x9a958c, 6); o.shake = 0.2; setRes(o); o.hp--;
    gain({ stone: 1 });
    if (o.hp <= 0) { o.gone = Date.now() + 15 * 60 * 1000; setRes(o); gain({ stone: 3 }, '石頭碎了'); particles(o.x, o.y + 0.5, o.z, 0x9a958c, 14, 4); }
  }
}
function pickRes(o) { o.gone = Date.now() + 6 * 60 * 1000; setRes(o); dirty = true; }

// ---------------- 挖地（體積地形，0.25 公尺） ----------------
// 一次挖多少：每挖一下就是固定的份量，1 份 = 0.1 立方公尺（一個 46 公分見方的箱子）
// 硬的東西要多挖幾下才湊成 1 份。數字就是「一下幾份」：
const SPEED = {
  shovel: { 1: 1, 2: 1, 3: 1, 4: 0.5, 5: 0.5 },                                              // 鏟子：泥土、沙一下 1 份；黏土、碎石 2 下 1 份；岩石挖不動
  pick: { 1: 0.5, 2: 0.5, 3: 0.5, 4: 0.5, 5: 0.5, 6: 1 / 3, 7: 1 / 3, 8: 1 / 4, 9: 1 / 5 },  // 石鎬：岩石 3 下 1 份、銅 4 下、鐵 5 下
  hand: { 1: 0.25, 2: 0.25, 3: 0.5 },                                                         // 空手：表土、泥土 4 下 1 份，沙 2 下
};
const UNIT = 0.1;   // 1 份材料 = 0.1 立方公尺
const DIGACC = {};  // 還不到 1 份的零頭，留著下次一起給
let fillCredit = 0; // 填土時已經付了、還沒用完的體積
const FILLMAT = { dirt: MAT.DIRT, sand: MAT.SAND, clay: MAT.CLAY, gravel: MAT.GRAVEL };
const hitsFor = s => Math.round(1 / s);
const TIERSP = { shovel: [0, 1, 2, 3], pick: [0, 1, 1.5, 3], hand: [0, 1, 1, 1] };
function spd(tool, m) { return (SPEED[tool][m] || 0) * (TIERSP[tool] ? TIERSP[tool][tool === 'hand' ? 1 : tier] : 1); }
function speedText(tool, m) {
  const sp = spd(tool, m), n = MATINFO[m] ? MATINFO[m].n : '';
  if (!sp) return null;
  return sp >= 1 ? `挖一下 = ${+sp.toFixed(1)} 份${n}` : `${n}：挖 ${hitsFor(sp)} 下 = 1 份`;
}
// 挖之前：準心對著地面時，畫出這一下會挖到的範圍，旁邊寫會挖到多少
const pvMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.28, depthWrite: false });
const pvMatNo = new THREE.MeshBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.28, depthWrite: false });
const pvRingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false });
const digPv = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), pvMat); digPv.renderOrder = 5; digPv.visible = false; scene.add(digPv);
const digRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 40), pvRingMat); digRing.renderOrder = 6; digRing.visible = false; scene.add(digRing);
let pvTimer = 0;
function digPreviewTick(dt) {
  const tool = held === 'shovel' ? (digFill ? null : 'shovel') : held === 'pick' && !target ? 'pick' : held === 'hand' && !target ? 'hand' : null;
  const fillMode = held === 'shovel' && digFill;
  if ((!tool && !fillMode) || (target && target.kind === 'drop')) { digPv.visible = digRing.visible = false; $('#digPv').classList.remove('on'); return; }
  const pt = digPoint();
  if (!pt) { digPv.visible = digRing.visible = false; $('#digPv').classList.remove('on'); return; }
  digPv.visible = digRing.visible = true;
  const m0 = fillMode ? 0 : VOX.firstSolid(pt.x, pt.y, pt.z), sp = fillMode ? 1 : spd(tool, m0);
  const r = 0.29 * Math.cbrt(Math.max(sp, 0.25));   // 1 份 = 0.1 m³ 的球，半徑 29 公分
  digPv.position.copy(pt); digPv.scale.setScalar(r);
  digRing.position.set(pt.x, pt.y + 0.02, pt.z); digRing.rotation.x = Math.PI / 2; digRing.scale.setScalar(r);
  pvTimer -= dt; if (pvTimer > 0) return; pvTimer = 0.12;
  const el = $('#digPv');
  if (fillMode) { const fid = ['dirt', 'sand', 'gravel', 'clay'].find(k => INV[k] > 0); digPv.material = fid || fillCredit > 0 ? pvMat : pvMatNo; el.innerHTML = fid || fillCredit > 0 ? `填一下 = 1 份${info(fid || 'dirt')[1]}` : '沒有土可以填'; el.classList.add('on'); return; }
  const t = m0 ? speedText(tool, m0) : null;
  digPv.material = t ? pvMat : pvMatNo;
  el.innerHTML = !m0 ? '這裡沒東西可挖' : t || `${MATINFO[m0].n}${tool === 'shovel' ? '太硬，要用石鎬' : '挖不動'}`;
  el.classList.add('on');
}
function digPoint() {
  if (VIEW === 'fp') { aimUpdate(); if (!AIM.ground) return null; return AIM.ground.clone().addScaledVector(_rd, digFill ? -0.25 : 0.15); }
  const f = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), x = P.pos.x + f.x * 1.6, z = P.pos.z + f.z * 1.6;
  return new V3(x, groundAt(x, z, P.pos.y + 0.5) + (digFill ? 0.25 : -0.15), z);
}
function digAction(rockTool) {
  const pt = digPoint();
  if (!pt) { toast('對著近一點的地面、牆壁'); sfx('no'); return; }
  const fill = digFill && !rockTool && held === 'shovel';
  let res;
  if (fill) {
    const fid = ['dirt', 'sand', 'gravel', 'clay'].find(k => INV[k] > 0);
    if (!fid && fillCredit <= 0) { toast('沒有泥土、沙或碎石可以填'); sfx('no'); return; }
    if (fillCredit < UNIT * 0.5 && fid) { removeItem(fid, 1); fillCredit += UNIT; FILLMAT.cur = FILLMAT[fid]; }
    if (Math.hypot(pt.x - P.pos.x, pt.z - P.pos.z) < 0.7 && pt.y > P.pos.y - 0.3 && pt.y < P.pos.y + 1.8) { toast('不能填在自己站的地方'); sfx('no'); return; }
    res = VOX.amount(pt.x, pt.y, pt.z, Math.min(fillCredit, UNIT), () => true, 1, FILLMAT.cur || MAT.DIRT);
    fillCredit = Math.max(0, fillCredit - res.total);
    if (res.total <= 0) { toast('這裡已經滿了'); sfx('no'); return; }
    STAT.filled = (STAT.filled || 0) + res.total;
    digHud(`填回 1 份<br><small>總共填回 ${fen(STAT.filled)} 份</small>`);
    sfx('dig'); particles(pt.x, pt.y, pt.z, 0x8a6a45, 5);
  } else {
    const tool = rockTool ? 'pick' : held === 'shovel' ? 'shovel' : 'hand';
    const m0 = VOX.firstSolid(pt.x, pt.y, pt.z);
    const sp = spd(tool, m0);
    if (!m0) { toast('這裡沒東西可挖'); sfx('no'); return; }
    if (!sp) { toast(m0 === MAT.BEDROCK ? '岩盤，挖不動' : tool === 'shovel' ? `${MATINFO[m0].n}太硬，鏟子挖不動，要用石鎬` : tool === 'hand' ? `${MATINFO[m0].n}用手挖不動，要用鏟子或石鎬` : '挖不動'); sfx('no'); return; }
    res = VOX.amount(pt.x, pt.y, pt.z, UNIT * sp, m => spd(tool, m) > 0, -1);
    if (res.total < 0.0005) { toast('這裡挖不下去了'); sfx('no'); return; }
    STAT.vol = STAT.vol || {}; STAT.volTotal = (STAT.volTotal || 0) + res.total;
    const give = {}; let rocky = 0;
    for (const m in res.vol) {
      const mi = MATINFO[m]; STAT.vol[m] = (STAT.vol[m] || 0) + res.vol[m];
      if (!mi.soft) rocky += res.vol[m];
      if (!mi.item) continue;
      DIGACC[mi.item] = (DIGACC[mi.item] || 0) + res.vol[m];
      const n = Math.floor(DIGACC[mi.item] / UNIT + 1e-6); if (n > 0) { give[mi.item] = n; DIGACC[mi.item] = Math.max(0, DIGACC[mi.item] - n * UNIT); }
    }
    STAT.dug++; useTool();
    sfx(rocky > res.total / 2 ? 'pick' : 'dig');
    const c = MATINFO[m0].col;
    particles(pt.x, pt.y + 0.1, pt.z, new THREE.Color(c[0], c[1], c[2]).getHex(), 7);
    // 背包滿了：變成一袋一袋的物品放在旁邊地上（不是土堆），之後可以撿
    let full = false;
    for (const k in give) { const left = addItem(k, give[k]); if (left) { dropFront(k, left); full = true; } if (give[k] - left) { STAT.got[k] = (STAT.got[k] || 0) + give[k] - left; feed(`${info(k)[0]} ${info(k)[1]} +${give[k] - left} 份`); } }
    if (full && !digFullTold) { toast('背包滿了，挖出來的裝成袋子放在地上，可以撿'); digFullTold = true; setTimeout(() => digFullTold = false, 8000); }
    renderBar();
    // 硬的東西：顯示還要挖幾下
    const it = MATINFO[m0].item;
    if (sp < 1 && it && !give[it]) { const done = Math.round((DIGACC[it] || 0) / UNIT * hitsFor(sp)); digHud(`${MATINFO[m0].n}：已經挖 ${done} 下，${hitsFor(sp)} 下 = 1 份${nextBar(it)}<br><small>再挖 ${hitsFor(sp) - done} 下就得到 1 份</small>`); }
    else digHud(`${info(it || 'dirt')[0]} +${+sp.toFixed(1)} 份${MATINFO[m0].n}<br><small>總共挖了 ${fen(STAT.volTotal)} 份</small>`);
    // 碎石、岩石裡偶爾挖到燧石
    if ((m0 === MAT.GRAVEL || m0 === MAT.ROCK) && Math.random() < 0.18) gain({ flint: 1 }, '挖到一顆燧石！');
  }
  for (const o of RES) if (Math.abs(o.x - pt.x) < 1.5 && Math.abs(o.z - pt.z) < 1.5) { o.y = groundAt(o.x, o.z, o.y + 0.5); setRes(o); }
  for (const o of DROPS) if (Math.abs(o.x - pt.x) < 1.5 && Math.abs(o.z - pt.z) < 1.5) { o.y = groundAt(o.x, o.z, o.y + 0.5); o.obj.position.y = o.y; }
  VOX.smooth(pt.x, pt.y, pt.z, 0.8, 2);
  VOX.update(P.pos.x, P.pos.z, 8);
  WATER.touch(pt.x, pt.z, 1.2);
  GR.again = true;
  checkGuide();
  if (PCS.some(p => Math.abs(p.x - pt.x) < 4 && Math.abs(p.z - pt.z) < 4)) recomputeSupport();
  dirty = true; voxDirty = true;
}
let digHudT = null, digFullTold = false;
const fen = v => { const n = v / UNIT; return n >= 10 ? Math.round(n) + '' : n.toFixed(1).replace(/\.0$/, ''); };   // 立方公尺 → 份
function digHud(t) {
  const el = $('#digHud'); el.innerHTML = t;
  el.classList.add('on'); clearTimeout(digHudT); digHudT = setTimeout(() => el.classList.remove('on'), 3000);
}
// 下一份還差多少：小長條
function nextBar(item) { const f = Math.min(1, (DIGACC[item] || 0) / UNIT); return `<span class="nb"><i style="width:${f * 100}%"></i></span>`; }

function buildSpot() {
  const d = PDEF[BUILD.t], f = camFwd();
  let tx = P.pos.x + f.x * 2.6, tz = P.pos.z + f.z * 2.6, aimY = P.pos.y;
  if (VIEW === 'fp') {
    if (AIM.hit) { tx = AIM.hit.x - _rd.x * 0.05; tz = AIM.hit.z - _rd.z * 0.05; aimY = AIM.hit.y; }
    else { tx = P.pos.x + f.x * 4; tz = P.pos.z + f.z * 4; }
  }
  let x, z, r = BUILD.r;
  if (d.snap === 'cell') { x = Math.floor(tx / 2) * 2 + 1; z = Math.floor(tz / 2) * 2 + 1; }
  else if (d.snap === 'corner') { x = Math.round(tx / 2) * 2; z = Math.round(tz / 2) * 2; }
  else if (d.snap === 'edge') { if (r % 2 === 0) { x = Math.floor(tx / 2) * 2 + 1; z = Math.round(tz / 2) * 2; } else { x = Math.round(tx / 2) * 2; z = Math.floor(tz / 2) * 2 + 1; } }
  else { x = Math.round(tx * 2) / 2; z = Math.round(tz * 2) / 2; }
  const b0 = boxWorld(d.box, x, 0, z, r);
  let tl = -99;
  for (const sx of [b0[0] + 0.05, (b0[0] + b0[3]) / 2, b0[3] - 0.05]) for (const sz of [b0[2] + 0.05, (b0[2] + b0[5]) / 2, b0[5] - 0.05]) tl = Math.max(tl, hAt(sx, sz));
  const L = [Math.round(tl * 20) / 20];
  for (const p of PCS) if (Math.abs(p.x - x) < 4.5 && Math.abs(p.z - z) < 4.5) L.push(p.box[1], p.box[4]);
  L.sort((a, b) => a - b);
  const U = []; for (const v of L) if (!U.length || v - U[U.length - 1] > 0.05) U.push(v);
  // 預設高度：旁邊有地板就跟它對齊，不然跟腳下一樣高
  let pref = VIEW === 'fp' ? aimY : P.pos.y;
  const nf = PCS.filter(p => p.t === 'floor' && Math.abs(p.x - x) < 3.2 && Math.abs(p.z - z) < 3.2).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  if (nf) { if (BUILD.t === 'floor') { if (Math.abs(nf.y - tl) < 0.9) pref = nf.y; } else if (Math.abs(nf.box[4] - P.pos.y) < 1.2) pref = nf.box[4]; }
  let i0 = 0, bd = 1e9; U.forEach((v, i) => { const dd = Math.abs(v - pref); if (dd < bd) { bd = dd; i0 = i; } });
  const i = i0 + BUILD.lv;
  const y = i < 0 ? U[0] + i * 0.5 : i >= U.length ? U[U.length - 1] + (i - U.length + 1) * 0.5 : U[i];
  const box = boxWorld(d.box, x, y, z, r);
  const c = {};
  let why = '';
  if (Math.hypot(x - P.pos.x, z - P.pos.z) > 6.5) why = '太遠了';
  else if (PCS.some(p => p.t === BUILD.t && Math.abs(p.x - x) < 0.05 && Math.abs(p.y - y) < 0.05 && Math.abs(p.z - z) < 0.05 && (p.r % 2) === (r % 2))) why = '這裡已經有了';
  else if (y < hAt(x, z) - 2.4) why = '埋在土裡了';
  else if (supportFor(box) <= 0) why = '沒有東西撐';
  else if (!heldPiece) why = '手上沒有建材';
  return { x, y, z, r, box, why, c };
}
// 收起來：對著自己蓋的東西按「收」，整個放回背包（上面靠它撐的會垮）
function takePiece() {
  if (!target || target.kind !== 'pc') { toast('對著要收起來的東西按「收」'); sfx('no'); return; }
  const pc = target.o, id = pieceId(pc.t, pc.m);
  if (pc.t === 'chest' && pc.data.s.some(Boolean)) { toast('箱子裡還有東西，先拿出來'); sfx('no'); return; }
  if (pc.t === 'furnace' && (pc.data.q.length || Object.keys(pc.data.out).length)) { toast('熔爐裡還有東西，先拿出來'); sfx('no'); return; }
  if (addItem(id, 1)) { toast('背包滿了，收不下'); sfx('no'); return; }
  removePiece(pc); scene.remove(pc.obj); particles(pc.x, pc.y + 0.8, pc.z, 0xb9a88c, 6);
  feed(`${info(id)[0]} ${info(id)[1]} +1`);
  recomputeSupport(); target = null; sfx('place'); renderBar(); dirty = true; GR.again = true;
}
function buildAction() {
  const s = BUILD.spot || buildSpot();
  if (s.why) { toast(s.why); sfx('no'); return; }
  removeItem(heldPiece.id, 1); renderBar();
  const pc = addPiece(BUILD.t, BUILD.m, s.x, s.y, s.z, s.r);
  pc.obj.scale.setScalar(0.6); FX.push({ t: 0, life: 0.25, upd() { pc.obj.scale.setScalar(0.6 + 0.4 * Math.sin(this.t / 0.25 * Math.PI / 2) + Math.sin(this.t / 0.25 * Math.PI) * 0.08); }, end() { pc.obj.scale.setScalar(1); } });
  STAT.placed[BUILD.t] = (STAT.placed[BUILD.t] || 0) + 1;
  sfx('place'); particles(s.x, s.y + 0.2, s.z, 0xd9c9a8, 5, 1.5);
  recomputeSupport(); checkGuide(); dirty = true; GR.again = true;
}

// ---------------- 第一人稱：看得到自己的手和工具 ----------------
const vmScene = new THREE.Scene();
const vmHemi = new THREE.HemisphereLight(0xdff3ff, 0x6b8a4a, 0.85), vmSun = new THREE.DirectionalLight(0xfff1d6, 1); vmSun.position.set(0.5, 1, 0.6);
vmScene.add(vmHemi);
const vm = new THREE.Group(); vmScene.add(vm); vm.add(vmSun); vm.add(vmSun.target); vmSun.target.position.set(-0.3, -1, -0.8);
const vmArm = new THREE.Group(); vmArm.position.set(0.3, -0.33, -0.42); vm.add(vmArm);
vmArm.add(new THREE.Mesh(mergeGeometries([bx(0.13, 0.13, 0.42, 0, 0, 0.12, 0x4f9dde), prep(new THREE.SphereGeometry(0.085, 10, 8), 0xf3c9a5, mat(0, 0.01, -0.12))]), vcMat));
const vmHand = new THREE.Group(); vmHand.position.set(0, 0.02, -0.13); vmArm.add(vmHand);
const vmLeft = new THREE.Mesh(mergeGeometries([bx(0.13, 0.13, 0.42, 0, 0, 0.12, 0x4f9dde), prep(new THREE.SphereGeometry(0.085, 10, 8), 0xf3c9a5, mat(0, 0.01, -0.12))]), vcMat);
vmLeft.position.set(-0.36, -0.42, -0.4); vm.add(vmLeft);
let vmTool = null;
function vmRefresh() {
  if (vmTool) vmHand.remove(vmTool);
  vmTool = toolMesh(heldId);
  if (vmTool) { vmTool.rotation.set(-0.35, 0.5, 0.1); vmTool.position.set(0, 0.0, 0); vmTool.scale.setScalar(0.5); vmHand.add(vmTool); }
  vmArm.rotation.set(0, 0, 0);
}
function vmTick(dt, sp, t) {
  const walkB = Math.min(1, sp / 4);
  vmArm.position.set(0.32 + Math.sin(P.walk) * 0.015 * walkB, -0.36 + Math.abs(Math.cos(P.walk)) * 0.02 * walkB + Math.sin(t * 1.6) * 0.004, -0.5);
  vmLeft.visible = held === 'hand';
  vmLeft.position.y = -0.42 + Math.abs(Math.sin(P.walk)) * 0.02 * walkB;
  if (P.swing > 0) {
    const k = 1 - P.swing / 0.32;
    vmArm.rotation.x = k < 0.35 ? 0.9 * (k / 0.35) : 0.9 - 1.7 * ((k - 0.35) / 0.65);
    vmArm.rotation.z = Math.sin(k * Math.PI) * 0.25;
  } else { vmArm.rotation.x *= 0.8; vmArm.rotation.z *= 0.8; }
}
function setView(v) {
  VIEW = v; camera.near = v === 'fp' ? 0.05 : 0.1; camera.updateProjectionMatrix();
  $('#xh').hidden = v !== 'fp'; dirty = true;
}

// ---------------- 白天晚上 ----------------
const SKY = [[0, 0x0d1730, 0.2, 0.3], [4.8, 0x14213f, 0.2, 0.3], [6, 0xf2a36b, 0.6, 0.55], [7.5, 0x8fd3f4, 1.05, 0.8], [12, 0x7cc4e8, 1.2, 0.9], [17, 0x8fd3f4, 1.05, 0.8], [18.6, 0xf39c6b, 0.65, 0.6], [19.6, 0x3a2f5a, 0.3, 0.38], [20.6, 0x0d1730, 0.2, 0.3], [24, 0x0d1730, 0.2, 0.3]];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function updSky() {
  let a = SKY[0], b = SKY[1];
  for (let i = 0; i < SKY.length - 1; i++) if (hour >= SKY[i][0] && hour <= SKY[i + 1][0]) { a = SKY[i]; b = SKY[i + 1]; break; }
  const t = (hour - a[0]) / Math.max(0.001, b[0] - a[0]);
  _c1.set(a[1]).lerp(_c2.set(b[1]), t);
  scene.background = _c1.clone(); scene.fog.color.copy(_c1);
  const day = hour >= 6 && hour <= 19.3;
  const sa = day ? (hour - 6) / 13.3 * Math.PI : ((hour + 24 - 19.3) % 24) / 10.7 * Math.PI;
  const dir = new V3(Math.cos(sa) * 0.8, Math.max(0.25, Math.sin(sa)), 0.45).normalize();
  sun.position.copy(P.pos).addScaledVector(dir, 80); sun.target.position.copy(P.pos);
  sun.intensity = lerp(a[2], b[2], t);
  sun.color.set(day ? (hour < 7.5 || hour > 17.5 ? 0xffc890 : 0xfff1d6) : 0x9fb4ff);
  hemi.intensity = lerp(a[3], b[3], t);
  if (WX.rain) { sun.intensity *= 0.45; hemi.intensity *= 0.75; scene.fog.color.lerp(_c2.set(0x8a96a3), 0.6); scene.background = scene.fog.color.clone(); }
  hemi.color.set(day ? 0xdff3ff : 0x8fa4d8);
  const night = 1 - smooth(5, 6.5, hour) + smooth(19, 20.5, hour);
  stars.material.opacity = clamp(night, 0, 1); stars.position.copy(camera.position);
  seaMat.color.setScalar(lerp(1, 0.5, clamp(night, 0, 1)));
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 6) * 10;
  $('#clock').textContent = `${WX.rain ? '🌧️' : day ? '☀️' : '🌙'} 第 ${dayNum()} 天 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
function dayNum() { return day; }
const lights = [];
for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffa94d, 0, 14, 1.6); scene.add(l); lights.push(l); }
function updLights(t) {
  const near = FLAMES.slice().sort((a, b) => (a.x - P.pos.x) ** 2 + (a.z - P.pos.z) ** 2 - ((b.x - P.pos.x) ** 2 + (b.z - P.pos.z) ** 2));
  const night = 1 - smooth(5.5, 7, hour) + smooth(18, 19.5, hour);
  for (let i = 0; i < lights.length; i++) {
    const p = near[i];
    if (!p) { lights[i].intensity = 0; continue; }
    lights[i].position.set(p.x, p.y + (p.t === 'fire' ? 0.8 : 1.7), p.z);
    lights[i].intensity = (p.t === 'fire' ? 2.2 : 1.3) * (0.35 + night * 0.9) * (0.88 + Math.sin(t * 13 + i) * 0.06 + Math.sin(t * 7.3 + i * 2) * 0.06);
    lights[i].distance = p.t === 'fire' ? 15 : 10;
  }
  for (const p of FLAMES) { const f = p.obj.userData.flame; f.scale.set(1 + Math.sin(t * 11 + p.id) * 0.1, 1 + Math.sin(t * 14 + p.id * 2) * 0.18, 1 + Math.sin(t * 9 + p.id) * 0.1); }
}

// ---------------- 存檔 ----------------
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
// 體積地形存在手機的 IndexedDB（比 localStorage 大很多）
let voxDirty = false, voxDB = null;
function idb() { return voxDB || (voxDB = new Promise((ok, no) => { const r = indexedDB.open('isle_vox', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); }
async function saveVox() {
  const list = VOX.serialize(true); if (!list.length) return;
  try { const db = await idb(); const tx = db.transaction('c', 'readwrite'), st = tx.objectStore('c'); for (const o of list) st.put(o, o.k); await new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); }
  catch (e) { console.warn('地形存檔失敗', e); for (const o of list) { const c = VOX.chunks.get(o.k); if (c) c.dirty = true; } }
}
async function loadVox() {
  try { const db = await idb(); const tx = db.transaction('c', 'readonly'); const all = await new Promise((ok, no) => { const r = tx.objectStore('c').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); VOX.restore(all); return all.length; }
  catch (e) { console.warn('地形讀檔失敗', e); return 0; }
}
function save() {
  if (voxDirty) { voxDirty = false; saveVox(); }
  try { localStorage.setItem('isle_water', JSON.stringify(WATER.serialize())); } catch (e) {}
  const dh = []; for (let k = 0; k < H.length; k++) { const d = H[k] - H0[k]; if (Math.abs(d) > 0.004) dh.push(k, Math.round(d * 100)); }
  const w = new Uint8Array(WEAR.length); for (let k = 0; k < WEAR.length; k++) w[k] = Math.round(WEAR[k] * 255);
  const data = {
    v: 1, hour, day, debris: DEBRIS.map(d => [d.t, d.m, ...d.obj.position.toArray().map(v => +v.toFixed(3)), ...d.obj.quaternion.toArray().map(v => +v.toFixed(4))]), wx: [WX.rain ? 1 : 0, +WX.t.toFixed(2), +WX.next.toFixed(2)], digacc: DIGACC, fillc: fillCredit, drops: DROPS.map(o => [o.id, o.n, o.dur || 0, +o.x.toFixed(2), +o.y.toFixed(2), +o.z.toFixed(2)]), p: [+P.pos.x.toFixed(2), +P.pos.y.toFixed(2), +P.pos.z.toFixed(2), +P.yaw.toFixed(2)], cam: [+camYaw.toFixed(2), +camPitch.toFixed(2)],
    slots: SLOTS.map(x => x ? [x.id, x.n, x.dur || 0] : 0), hb: HB, view: VIEW, fpp: +fpPitch.toFixed(2), stat: STAT, gi, guideOff, dh, wear: b64(w),
    res: RES.map((o, i) => o.gone || o.hp < RDEF[o.type].hp ? [i, o.gone, o.hp] : null).filter(Boolean),
    pcs: PCS.map(p => [p.t, p.m, p.x, +p.y.toFixed(3), p.z, p.r, p.hp, p.open ? 1 : 0, p.data || 0]),
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); dirty = false; } catch (e) { console.warn('存檔失敗', e); }
}
function load() {
  let d = null; try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
  if (!d || d.v !== 1) return false;
  for (let i = 0; i < d.dh.length; i += 2) H[d.dh[i]] = H0[d.dh[i]] + d.dh[i + 1] / 100;
  const w = unb64(d.wear); for (let k = 0; k < WEAR.length && k < w.length; k++) WEAR[k] = w[k] / 255;
  hour = d.hour; day = d.day; if (d.slots && d.slots.length === NS) { d.slots.forEach((x, i) => { SLOTS[i] = x ? { id: x[0], n: x[1], dur: x[2] || undefined } : null; }); HB = d.hb || 0; syncInv(); }
  else if (d.slots) { for (const x of d.slots) if (x && (ITEM[x[0]] || DUR[x[0]])) addItem(x[0], x[1], x[2] || undefined); }
  else { for (const t of d.owned || []) if (DUR[t]) addItem(t, 1); for (const k in d.inv || {}) if (d.inv[k] > 0 && ITEM[k]) addItem(k, d.inv[k]); }   // 舊存檔搬進格子
  if (d.view) VIEW = d.view; if (d.fpp !== undefined) fpPitch = d.fpp;
  if (d.wx) { WX.rain = !!d.wx[0]; WX.t = d.wx[1]; WX.next = d.wx[2]; }
  Object.assign(STAT, d.stat); Object.assign(DIGACC, d.digacc || {}); fillCredit = d.fillc || 0;
  for (const x of d.debris || []) addDebris(x[0], x[1], x.slice(2, 5), x.slice(5, 9));
  for (const x of d.drops || []) dropItem(x[0], x[1], x[2] || undefined, x[3], x[5], x[4]); gi = d.gi; guideOff = !!d.guideOff;
  P.pos.set(d.p[0], d.p[1], d.p[2]); P.yaw = d.p[3]; if (d.cam) { camYaw = d.cam[0]; camPitch = d.cam[1]; }
  for (const [i, gone, hp] of d.res) if (RES[i]) { RES[i].gone = gone; RES[i].hp = hp; }
  for (const p of d.pcs) addPiece(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8] || null);
  return true;
}
let saving = true;
addEventListener('visibilitychange', () => { if (document.hidden && saving) save(); });
addEventListener('pagehide', () => { if (saving) save(); });

// ---------------- 主迴圈 ----------------
let waterAcc = 0, rainAcc = 0, soakAcc = 0;
// ---------- 下雨 ----------
const rainGeo = new THREE.BufferGeometry(); { const a = new Float32Array(1400 * 6); rainGeo.setAttribute('position', new THREE.BufferAttribute(a, 3)); }
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xbfd8ee, transparent: true, opacity: 0.5 })); rainLines.frustumCulled = false; rainLines.visible = false; scene.add(rainLines);
const rainDrops = Array.from({ length: 1400 }, () => [Math.random() * 60 - 30, Math.random() * 25, Math.random() * 60 - 30]);
function weatherTick(dt) {
  const gh = dt * (hour >= 6 && hour < 19 ? 13 / 840 : 11 / 360);   // 遊戲裡過了幾小時
  WX.t += gh;
  if (WX.t >= WX.next) { WX.t = 0; if (WX.rain) { WX.rain = false; WX.next = 4 + Math.random() * 10; } else if (Math.random() < 0.45) { WX.rain = true; WX.next = 1.5 + Math.random() * 3; toast('🌧️ 開始下雨了'); } else WX.next = 3 + Math.random() * 6; dirty = true; }
  rainLines.visible = WX.rain;
  if (WX.rain) {
    const a = rainGeo.attributes.position.array, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    for (let k = 0; k < rainDrops.length; k++) { const d = rainDrops[k]; d[1] -= dt * 22; if (d[1] < -8) { d[0] = Math.random() * 60 - 30; d[1] = 18 + Math.random() * 6; d[2] = Math.random() * 60 - 30; } const o = k * 6; a[o] = cx + d[0]; a[o + 1] = cy + d[1]; a[o + 2] = cz + d[2]; a[o + 3] = cx + d[0] + 0.05; a[o + 4] = cy + d[1] - 0.7; a[o + 5] = cz + d[2]; }
    rainGeo.attributes.position.needsUpdate = true;
    rainAcc += dt; if (rainAcc > 1) { rainAcc = 0; WATER.rain(P.pos.x, P.pos.z, 0.00005); }
  }
  soakAcc += dt; if (soakAcc > 10) { soakAcc = 0; WATER.soak(WX.rain ? 0.0002 : 0.002); }   // 沒有水源的水慢慢滲進土裡
}
let lastT = performance.now() / 1000, wearAcc = 0, wearTimer = 0, colTimer = 0, regrowTimer = 0, saveTimer = 0, tgtTimer = 0;
const _lp = new V3();
function stampWear(x, z) {
  const R = 1.25;
  for (let j = Math.floor(z - R); j <= z + R + 1; j++) for (let i = Math.floor(x - R); i <= x + R + 1; i++) {
    if (i < 0 || j < 0 || i > N || j > N) continue;
    const d = Math.hypot(i - x, j - z); if (d > R) continue;
    const k = K(i, j); WEAR[k] = Math.min(1, WEAR[k] + 0.05 * (1 - d / R));
  }
  markArea(x, z, R, false);
}
function tick(dt) {
  dt = Math.min(dt, 0.05);
  const t = performance.now() / 1000;
  // 時間：白天慢、晚上快（白天 14 分鐘、晚上 6 分鐘）
  const isDay = hour >= 6 && hour < 19;
  hour += dt * (isDay ? 13 / 840 : 11 / 360);
  if (hour >= 24) { hour -= 24; day++; }
  // 移動
  let mx = input.jx, mz = input.jy;
  if (input.keys.w || input.keys.arrowup) mz = -1; if (input.keys.s || input.keys.arrowdown) mz = 1;
  if (input.keys.a || input.keys.arrowleft) mx = -1; if (input.keys.d || input.keys.arrowright) mx = 1;
  const ml = Math.min(1, Math.hypot(mx, mz));
  const fw = camFwd(), rt = new V3(Math.cos(camYaw), 0, -Math.sin(camYaw));
  const mv = new V3().addScaledVector(fw, -mz).addScaledVector(rt, mx);
  const wl = WATER.levelAt(P.pos.x, P.pos.z), inWater = wl - groundAt(P.pos.x, P.pos.z, P.pos.y) > 0.9 && P.pos.y < wl - 0.4;
  let sp = (inWater ? 2.6 : (input.keys.shift ? 7.5 : 5.2)) * ml;
  if (ml > 0.08) {
    mv.normalize();
    const ty = Math.atan2(mv.x, mv.z); let dy = ty - P.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    if (VIEW !== 'fp') P.yaw += dy * Math.min(1, dt * 12);
    let nx = clamp(P.pos.x + mv.x * sp * dt, 3, N - 3), nz = clamp(P.pos.z + mv.z * sp * dt, 3, N - 3);
    if (h0At(nx, nz) < -5) { nx = P.pos.x; nz = P.pos.z; }
    [nx, nz] = moveCollide(nx, nz);
    _lp.copy(P.pos); P.pos.x = nx; P.pos.z = nz;
    if (P.ground && !inWater) { wearAcc += Math.hypot(P.pos.x - _lp.x, P.pos.z - _lp.z); if (wearAcc > 0.5) { wearAcc = 0; stampWear(P.pos.x, P.pos.z); } }
  } else if (held === 'place') {
    const ty = camYaw + Math.PI; let dy = ty - P.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; P.yaw += dy * Math.min(1, dt * 6);
  }
  if (VIEW === 'fp') P.yaw = camYaw + Math.PI;
  P.speed = sp;
  // 重力
  const g = groundAt(P.pos.x, P.pos.z, P.pos.y);
  if (input.jump && P.ground) { P.vy = 6.2; P.ground = false; }
  if (P.kx || P.kz) { const [kx2, kz2] = moveCollide(P.pos.x + (P.kx || 0) * dt, P.pos.z + (P.kz || 0) * dt); P.pos.x = clamp(kx2, 3, N - 3); P.pos.z = clamp(kz2, 3, N - 3); P.kx *= Math.max(0, 1 - dt * 4); P.kz *= Math.max(0, 1 - dt * 4); if (Math.abs(P.kx) + Math.abs(P.kz) < 0.2) P.kx = P.kz = 0; }
  P.vy -= 20 * dt; P.pos.y += P.vy * dt;
  if (P.vy > 0 && VOX.isCol(P.pos.x, P.pos.z) && VOX.solidAt(P.pos.x, P.pos.y + 1.8, P.pos.z)) P.vy = 0;
  const floor = inWater ? Math.max(g, wl - 1.25) : g;
  if (P.pos.y <= floor) { P.pos.y = floor; P.vy = 0; P.ground = true; } else if (P.pos.y - floor > 0.08) P.ground = false;
  // 人物動作
  const ud = me.userData;
  P.walk += sp * dt * 2.2;
  const sw = Math.sin(P.walk) * Math.min(1, sp / 4) * 0.8;
  ud.legL.rotation.x = sw; ud.legR.rotation.x = -sw; ud.armL.rotation.x = -sw * 0.8;
  if (P.swing > 0) { P.swing -= dt; const k = 1 - P.swing / 0.32; ud.armR.rotation.x = k < 0.35 ? -2.6 * (k / 0.35) : -2.6 + 3.2 * ((k - 0.35) / 0.65); }
  else ud.armR.rotation.x = held === 'hand' ? sw * 0.8 : -0.5;
  ud.head.rotation.y = Math.sin(t * 0.7) * 0.08;
  me.position.copy(P.pos); me.position.y += Math.abs(Math.sin(P.walk)) * Math.min(1, sp / 4) * 0.06;
  me.rotation.y = P.yaw;
  // 動作
  actCd -= dt;
  tgtTimer -= dt; if (tgtTimer <= 0) { tgtTimer = VIEW === 'fp' ? 0.05 : 0.1; target = findTarget(); }
  if (input.act && actCd <= 0) { actCd = held === 'place' ? 0.35 : 0.42; doAction(); if (held === 'place') input.act = false; }
  // 建造的影子
  if (held === 'place') {
    const s = buildSpot(); BUILD.spot = s;
    ghost.visible = true; ghost.position.set(s.x, s.y, s.z); ghost.rotation.y = s.r * Math.PI / 2;
    const m = s.why ? ghostNo : ghostOk; ghost.traverse(o => { if (o.isMesh) o.material = m; });
  } else { ghost.visible = false; BUILD.spot = null; }
  // 目標顯示
  const lab = actLabel(); if ($('#bAct').textContent !== lab) $('#bAct').textContent = lab;
  const showT = target && held !== 'place' && (held !== 'shovel' || target.kind === 'drop');
  $('#bTake').hidden = !(target && target.kind === 'pc');
  if (VIEW === 'fp' && (held === 'shovel' || (held === 'pick' && !target))) $('#xh').classList.toggle('dig', !!AIM.ground); else $('#xh').classList.remove('dig');
  marker.visible = !!showT && VIEW !== 'fp';
  $('#xh').classList.toggle('on', !!target);
  if (showT) {
    const o = target.o;
    if (target.kind === 'drop') marker.position.set(o.x, o.y + 1.0, o.z);
    else if (target.kind === 'debris') marker.position.set(o.c.x, o.c.y + o.r + 0.4, o.c.z);
    else if (target.kind === 'ani') marker.position.set(o.x, o.y + ADEF[o.type].size * 2 + 0.4, o.z);
    else if (target.kind === 'res') marker.position.set(o.x, o.y + (o.type === 'tree' ? 4.6 * o.s : o.type === 'rock' ? 1.6 * o.s : 0.9), o.z);
    else marker.position.set((o.box[0] + o.box[3]) / 2, o.box[4] + 0.5, (o.box[2] + o.box[5]) / 2);
    marker.position.y += Math.sin(t * 5) * 0.08; marker.rotation.y = t * 2;
    const name = target.kind === 'debris' ? `${PDEF[o.t].one ? '' : MATN[o.m]}${PDEF[o.t].n}的殘骸` : target.kind === 'ani' ? ADEF[o.type].n + (o.dead ? '（倒下了）' : '') : target.kind === 'drop' ? `${info(o.id)[1]}${o.n > 1 ? ' × ' + o.n : ''}` : target.kind === 'res' ? RDEF[o.type].n : `${PDEF[o.t].one ? '' : MATN[o.m]}${PDEF[o.t].n}`;
    const hp = target.kind === 'debris' ? -1 : target.kind === 'ani' ? (o.dead ? -1 : o.hp / ADEF[o.type].hp) : target.kind === 'drop' ? -1 : target.kind === 'res' ? (o.type === 'tree' || o.type === 'rock' ? o.hp / RDEF[o.type].hp : -1) : o.hp / o.mx;
    $('#tgt').classList.add('on'); $('#tgtN').textContent = name;
    $('#tgtHp').classList.toggle('no', hp < 0); $('#tgtHp').firstChild.style.width = Math.max(0, hp * 100) + '%';
  } else $('#tgt').classList.remove('on');
  // 搖晃中的樹、石頭
  for (const o of RES) if (o.shake > 0) { o.shake = Math.max(0, o.shake - dt); setRes(o); }
  // 特效
  for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; f.t += dt; f.upd(dt); if (f.t >= f.life) { f.end && f.end(); FX.splice(i, 1); } }
  // 地形顏色、路長回來
  if (VOX.update(P.pos.x, P.pos.z, 2)) GR.again = true;
  furnaceTick(dt); animalTick(dt); arrowTick(dt); PHYS.step(Math.min(dt, 0.033));
  waterAcc += dt; let ws = 0; while (waterAcc >= 0.05 && ws < 3) { waterAcc -= 0.05; for (let q = 0; q < 4; q++) WATER.step(0.0125); ws++; } if (waterAcc > 0.2) waterAcc = 0;
  WATER.draw(3);
  weatherTick(dt);
  if (usingPc && !$('#panel').hidden && Math.hypot(usingPc.x - P.pos.x, usingPc.z - P.pos.z) > 5) { closePanel(); usingPc = null; }   // 走開超過 5 公尺就關掉
  digPreviewTick(dt); dropLabels();
  colTimer -= dt; if (colTimer <= 0) { colTimer = 0.4; let any = false; for (const c of chunks) if (c.dirtyC || c.dirtyG) { updChunk(c, c.dirtyG); any = true; } if (any) GR.again = true; }
  if ((P.pos.x - GR.cx) ** 2 + (P.pos.z - GR.cz) ** 2 > 36 || (GR.again && colTimer > 0.35)) rebuildGrass();
  U.uTime.value = t;
  wearTimer += dt; if (wearTimer > 20) { wearTimer = 0; for (let k = 0; k < WEAR.length; k++) if (WEAR[k] > 0) { WEAR[k] = Math.max(0, WEAR[k] - 0.004); const i = k % VN, j = (k / VN) | 0; chunks[Math.min(NC - 1, (j / CH) | 0) * NC + Math.min(NC - 1, (i / CH) | 0)].dirtyC = true; } }
  regrowTimer -= dt; if (regrowTimer <= 0) { regrowTimer = 5; const now = Date.now(); for (const o of RES) if (o.gone && o.gone < now && Math.hypot(o.x - P.pos.x, o.z - P.pos.z) > 14) { o.gone = 0; o.hp = RDEF[o.type].hp; o.shook = 0; o.y = hAt(o.x, o.z); setRes(o); } }
  saveTimer += dt; if (saveTimer > 8) { saveTimer = 0; if (dirty && saving) save(); }
  // 鏡頭
  if (shake > 0) shake = Math.max(0, shake - dt);
  me.visible = VIEW !== 'fp';
  if (VIEW === 'fp') {
    const bob = P.ground ? Math.sin(P.walk * 2) * 0.045 * Math.min(1, sp / 4) : 0;
    camera.position.set(P.pos.x, P.pos.y + 1.58 + bob, P.pos.z);
    camera.rotation.set(fpPitch, camYaw, 0, 'YXZ');
    if (shake > 0) camera.position.add(new V3((Math.random() - 0.5) * shake * 0.4, (Math.random() - 0.5) * shake * 0.4, 0));
    vmTick(dt, sp, t);
    updSky(); updLights(t);
    return;
  }
  const tgtC = P.pos.clone(); tgtC.y += 1.5;
  const cp = new V3(Math.sin(camYaw) * Math.cos(camPitch), Math.sin(camPitch), Math.cos(camYaw) * Math.cos(camPitch)).multiplyScalar(camDist).add(tgtC);
  // 樹擋住鏡頭就拉近
  { const dv = cp.clone().sub(tgtC), L = dv.length(); dv.divideScalar(L); let lim = L;
    for (const o of RES) { if (o.gone || o.type !== 'tree') continue; const cx = o.x, cy = o.y + 2.9 * o.s, cz = o.z, r = 1.5 * o.s;
      if (Math.abs(cx - tgtC.x) > L + 2 || Math.abs(cz - tgtC.z) > L + 2) continue;
      const ox = cx - tgtC.x, oy = cy - tgtC.y, oz = cz - tgtC.z, tp = ox * dv.x + oy * dv.y + oz * dv.z; if (tp < 0.5) continue;
      const d2 = ox * ox + oy * oy + oz * oz - tp * tp; if (d2 < r * r) lim = Math.min(lim, tp - Math.sqrt(r * r - d2) - 0.2); }
    // 地形擋住（例如站在挖出來的洞裡）也拉近
    for (let st = 0.6; st < lim; st += 0.35) { const qx = tgtC.x + dv.x * st, qy = tgtC.y + dv.y * st, qz = tgtC.z + dv.z * st; if (hAt(qx, qz) > qy - 0.25) { lim = Math.max(0.9, st - 0.35); break; } }
    if (lim < L) cp.copy(tgtC).addScaledVector(dv, Math.max(0.9, lim)); }
  if (cp.y < hAt(cp.x, cp.z) + 0.4) cp.y = hAt(cp.x, cp.z) + 0.4;
  camera.position.lerp(cp, Math.min(1, dt * 10));
  if (camera.position.y < hAt(camera.position.x, camera.position.z) + 0.3) camera.position.y = hAt(camera.position.x, camera.position.z) + 0.3;
  if (shake > 0) camera.position.add(new V3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
  camera.lookAt(tgtC);
  updSky(); updLights(t);
}
function frame() {
  const now = performance.now() / 1000, dt = now - lastT; lastT = now;
  if (!I.manual) tick(dt);
  renderer.clear();
  renderer.render(scene, camera);
  if (VIEW === 'fp') { renderer.clearDepth(); vm.position.copy(camera.position); vm.quaternion.copy(camera.quaternion); vmHemi.intensity = hemi.intensity; vmSun.intensity = sun.intensity * 0.8; vmSun.color.copy(sun.color); renderer.render(vmScene, camera); }
  requestAnimationFrame(frame);
}
const I = window.__I = { manual: false, P, INV, PCS, RES, BUILD, STAT, owned, tick, input, setHeld: (id, n = 1) => { if (id === 'hand') { const e = SLOTS.slice(0, NH).findIndex(x => !x); selectHB(e < 0 ? NH - 1 : e); return; } if (!SLOTS.some(x => x && x.id === id)) addItem(id, n); let i = SLOTS.slice(0, NH).findIndex(x => x && x.id === id); if (i < 0) { const j = SLOTS.findIndex(x => x && x.id === id); [SLOTS[NH - 1], SLOTS[j]] = [SLOTS[j], SLOTS[NH - 1]]; i = NH - 1; } selectHB(i); }, addItem, takePiece, get target() { return target; }, SLOTS, get view() { return VIEW; }, set view(v) { setView(v); }, set fp(v) { fpPitch = v; }, aim: () => AIM, get hour() { return hour; }, set hour(v) { hour = v; }, set cam(v) { [camYaw, camPitch, camDist] = v; }, doAction, save, recomputeSupport, DEBRIS, get PHYS() { return PHYS; }, toDebris, ANIMALS, hitAnimal, get WATER() { return WATER; }, WX, get RIVER() { return RIVER; }, DROPS, dropItem, get VOX() { return VOX; }, digAction, DIGACC, saveVox, loadVox, set digFill(v) { digFill = v; }, addPiece, hAt, WEAR, stampWear, gain };

// ---------------- 開始 ----------------
resize();
genWorld();
buildChunks();
buildRiver();
buildSea();
function riverNear(x, z) { for (let k = 0; k < RIVER.length; k += 3) if (Math.abs(RIVER[k].x - x) < 9 && Math.abs(RIVER[k].z - z) < 9) return true; return false; }
const _gcTmp = [0, 0, 0];
VOX = makeVox({
  hAt, h0At, riverNear, scene, material: voxMat,
  groundColor(x, z, out) { tcol(clamp(Math.round(x), 0, N), clamp(Math.round(z), 0, N), out, 0); },
  onMask() { for (const k of VOX.cols) { const [cx, cz] = k.split(',').map(Number); if (cx >= 0 && cz >= 0 && cx < MASKN && cz < MASKN) maskData[(cz * MASKN + cx) * 4] = 255; } maskTex.needsUpdate = true; },
});
genRes();
// 水：海和河是水源
function waterGround(x, z) {
  let g = VOX.isCol(x, z) ? VOX.groundBelow(x, z, hAt(x, z) + 6) : hAt(x, z);
  for (const pc of PCS) {   // 牆、地板會擋水（可以做水壩、蓋屋頂的地方不會淋到雨）
    if (Math.abs(pc.x - x) > 2.5 || Math.abs(pc.z - z) > 2.5) continue;
    const sfc = pieceSurface(pc, x, z); if (sfc > g) g = sfc;
    for (const b of pc.cols) if (x > b[0] && x < b[3] && z > b[2] && z < b[5] && b[4] > g) g = b[4];
  }
  return g;
}
const RSRC = new Float32Array((N / WC) ** 2).fill(NaN);
{ const M = N / WC; for (const p of RIVER) { const lv = Math.max(p.bed + 1.2, 0.02); for (let j = Math.floor((p.z - 3.6) / WC); j <= (p.z + 3.6) / WC; j++) for (let i = Math.floor((p.x - 3.6) / WC); i <= (p.x + 3.6) / WC; i++) { if (i < 0 || j < 0 || i >= M || j >= M) continue; const x = (i + 0.5) * WC, z = (j + 0.5) * WC; if (Math.hypot(x - p.x, z - p.z) > 3.5 || hAt(x, z) > lv + 0.05) continue; const c = j * M + i; if (Number.isNaN(RSRC[c]) || RSRC[c] < lv) RSRC[c] = lv; } } }
WATER = makeWater({ N, scene, material: seaMat, ground: waterGround,
  srcLevel(x, z) { if (h0At(x, z) < 0.3) return 0; const M = N / WC, i = Math.floor(x / WC), j = Math.floor(z / WC); return RSRC[j * M + i]; } });
const _nT = new V3();
PHYS = makePhys({
  groundAt: (x, z, yTop) => groundAt(x, z, yTop - 0.6),
  normalAt(x, z, out, y) { const e = 0.3; const hx = groundAt(x + e, z, y) - groundAt(x - e, z, y), hz = groundAt(x, z + e, y) - groundAt(x, z - e, y); out.set(-hx, 2 * e, -hz).normalize(); if (out.y < 0.3) out.set(0, 1, 0); return out; },
});
const had = load();
initAnimals();
if (had) for (const c of chunks) updChunk(c, true);
else { const s = spawnPoint(); P.pos.set(s.x, hAt(s.x, s.z), s.z); P.yaw = Math.PI; camYaw = 0; }
try { const wa = JSON.parse(localStorage.getItem('isle_water') || '[]'); if (wa.length) WATER.restore(wa); } catch (e) {}
loadVox().then(n => { if (n) { for (const k of VOX.cols) { const [cx, cz] = k.split(',').map(Number); WATER.touch((cx + 0.5) * VOXCW, (cz + 0.5) * VOXCW, VOXCW / 2 + 1); } VOX.update(P.pos.x, P.pos.z, 60); GR.again = true; P.pos.y = Math.max(P.pos.y, groundAt(P.pos.x, P.pos.z, P.pos.y + 1)); } if (had) recomputeSupport(); });
syncInv(); setView(VIEW); renderBar(); refreshHeld(); checkGuide(); updSky(); fsBtn();
camera.position.set(P.pos.x, P.pos.y + 5, P.pos.z + 8);
setTimeout(() => { $('#loading').classList.add('off'); if (!had) showHelp(); }, 300);
requestAnimationFrame(frame);
