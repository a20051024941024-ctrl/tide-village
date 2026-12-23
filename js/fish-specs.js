// 潮汐釣魚村：每一種魚的外形參數（照維基百科的體型比例、鰭的位置、尾鰭形狀、顏色和花紋整理）
// gen: 'fish'（預設）| 'shrimp' | 'crab'；c 是各部位的顏色；move 是游泳的擺動方式
// © 2026 a20051024941024-ctrl。保留所有權利。

const BARS = (n, t0, t1, w, y0 = -2, y1 = 2) => Array.from({ length: n }, (_, i) => { const t = t0 + (t1 - t0) * (n === 1 ? 0 : i / (n - 1)); return [t - w / 2, t + w / 2, y0, y1]; });
const GILLS = (t0, n = 5, gap = 0.022, y0 = -0.35, y1 = 0.35) => ({ k:'bars', bars: Array.from({ length: n }, (_, i) => [t0 + i * gap, t0 + i * gap + 0.006, y0 + i * 0.03, y1 - i * 0.03]), part:'Gill' });
const EYE = (t, y, r, o = {}) => Object.assign({ t, y, r }, o);

export const SPECS = {
  /* ---------------- 河、湖、溪 ---------------- */
  perch: { c:{ Top:'#4d6b2e', Mid:'#93a84c', Bottom:'#efe7c4', Stripes:'#26361a', Fins:'#8a9c55', Fins2:'#e0502e', Eye:'#15181c', EyeW:'#f0d86a' }, p:{
    bl:0.82, depth:0.3, wr:0.5, tm:0.36, nose:0.85, ped:0.2, up:[[0,0.12],[0.1,0.55],[0.24,0.95],[0.36,1],[0.62,0.72],[0.88,0.3],[1,0.2]], cs:0.25,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.25, part:'Mid' }, { k:'bars', bars:BARS(6, 0.24, 0.8, 0.045, -0.35, 1.1), part:'Stripes' }],
    dorsal:[{ s:0.24, e:0.48, h:0.42, shape:'spiny', back:0.55 }, { s:0.52, e:0.7, h:0.32, shape:'tri', peak:0.2 }], anal:{ s:0.63, e:0.74, h:0.3, part:'Fins2' },
    pect:{ t:0.27, y:-0.1, size:0.42 }, pelv:{ t:0.3, size:0.35, part:'Fins2' }, caudal:{ type:'emarginate', hk:1.15, part:'Fins2' }, eye:EYE(0.1, 0.35, 0.09, { ring:true }) } },
  crucian: { c:{ Top:'#5a5a34', Mid:'#c2a050', Bottom:'#efdc98', Stripes:'#7a6a3a', Fins:'#a06a3e', Eye:'#15181c', EyeW:'#e8d080' }, p:{
    bl:0.8, depth:0.42, wr:0.45, tm:0.4, nose:0.6, ped:0.28, cs:0.3, pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, { k:'wave', f:70, fy:9, t0:0.15, t1:0.92, y0:-0.6, y1:0.95, th:0.86, part:'Stripes' }],
    dorsal:{ s:0.38, e:0.78, h:0.3, shape:'rampd', back:0.35 }, anal:{ s:0.72, e:0.82, h:0.25 }, pect:{ t:0.28, y:-0.35, size:0.35 }, pelv:{ t:0.42, size:0.3 },
    caudal:{ type:'forked', notch:0.6, hk:1.05 }, eye:EYE(0.1, 0.3, 0.08, { ring:true }) } },
  catfish: { c:{ Top:'#4e4a2e', Mid:'#7f7344', Bottom:'#efeee6', Spots:'#cfc9a8', Fins:'#5a553a', Eye:'#15181c' }, move:'eel', p:{
    bl:0.9, depth:0.17, wr:0.85, tm:0.22, nose:0.45, ped:0.12, n:2.3, cs:-0.2, up:[[0,0.4],[0.08,0.75],[0.22,1],[0.5,0.85],[0.8,0.45],[1,0.12]], lo:[[0,0.35],[0.1,0.8],[0.25,1],[0.5,0.9],[0.8,0.5],[1,0.12]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.2, y1:0.3, part:'Mid' }], dots:{ n:22, t0:0.15, t1:0.9, y0:-0.1, y1:0.8, r:0.02, part:'Spots' },
    dorsal:{ s:0.3, e:0.34, h:0.25 }, anal:{ s:0.42, e:0.99, h:0.18, shape:'flat' }, pect:{ t:0.18, y:-0.55, size:0.45, shape:'round' }, pelv:{ t:0.4, size:0.25 },
    caudal:{ type:'truncate', hk:0.9, len:0.7 }, eye:EYE(0.07, 0.35, 0.05),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.01, yn:0.2, z:0.03 }, { x:0.86, y:0.06, z:0.12 }, { x:0.75, y:0.02, z:0.28 }, { x:0.55, y:-0.05, z:0.33 }], r0:0.008, r1:0.003, part:'Fins' },
           { k:'limb', sym:true, pts:[{ t:0.03, yn:-0.6, z:0.02 }, { x:0.78, y:-0.12, z:0.05 }, { x:0.72, y:-0.16, z:0.07 }], r0:0.006, r1:0.002, part:'Fins' }] } },
  koi: { c:{ Top:'#f6f3ec', Bottom:'#fbfaf6', Accent:'#d8231c', Fins:'#f3eee6', Eye:'#15181c' }, p:{
    bl:0.8, depth:0.3, wr:0.6, tm:0.38, nose:0.7, ped:0.24, cs:-0.4,
    pat:[{ k:'ell', t:0.1, y:0.75, rt:0.07, ry:0.5, part:'Accent' }, { k:'ell', t:0.36, y:0.7, rt:0.12, ry:0.65, part:'Accent' }, { k:'ell', t:0.66, y:0.6, rt:0.1, ry:0.55, part:'Accent' }],
    dorsal:{ s:0.36, e:0.76, h:0.32, shape:'rampd', back:0.3 }, anal:{ s:0.74, e:0.82, h:0.24 }, pect:{ t:0.26, y:-0.45, size:0.42, shape:'round' }, pelv:{ t:0.45, size:0.3 },
    caudal:{ type:'forked', notch:0.55, hk:1.25 }, eye:EYE(0.09, 0.2, 0.07),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.01, yn:-0.3, z:0.02 }, { x:0.82, y:-0.04, z:0.05 }, { x:0.79, y:-0.08, z:0.07 }], r0:0.007, r1:0.003, part:'Fins' }] } },
  kuhua: { c:{ Top:'#47533f', Mid:'#b2b9a8', Bottom:'#eef0e8', Stripes:'#3c4636', Fins:'#8a8e7a', Eye:'#15181c', EyeW:'#e0e0c8' }, p:{
    bl:0.8, depth:0.27, wr:0.6, tm:0.36, nose:0.75, ped:0.22, cs:0.25, yc:[[0,-0.15],[0.2,0],[1,0]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, { k:'line', t0:0.12, t1:0.98, y:[[0,0.08],[1,0.08]], w:0.05, part:'Stripes' }],
    dorsal:{ s:0.36, e:0.5, h:0.45, shape:'tri', peak:0.2 }, anal:{ s:0.7, e:0.78, h:0.28 }, pect:{ t:0.25, y:-0.5, size:0.4 }, pelv:{ t:0.45, size:0.3 },
    caudal:{ type:'forked', notch:0.45, hk:1.3 }, eye:EYE(0.1, 0.3, 0.09, { ring:true }) } },
  ayu: { c:{ Top:'#6b6a3e', Mid:'#c9c6a8', Bottom:'#f3f1e8', Accent:'#f2c51e', Fins:'#c9b860', Eye:'#15181c', EyeW:'#e8e4c0' }, p:{
    bl:0.82, depth:0.2, wr:0.6, tm:0.4, nose:0.9, ped:0.18, cs:0.2,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }, { k:'ell', t:0.26, y:0.05, rt:0.04, ry:0.22, part:'Accent' }],
    dorsal:[{ s:0.36, e:0.5, h:0.6, shape:'tri', peak:0.25 }, { s:0.8, e:0.84, h:0.12, shape:'round' }], anal:{ s:0.68, e:0.8, h:0.3 },
    pect:{ t:0.25, y:-0.5, size:0.4 }, pelv:{ t:0.45, size:0.3 }, caudal:{ type:'forked', notch:0.4, hk:1.5 }, eye:EYE(0.09, 0.3, 0.08, { ring:true }) } },
  // goby（紫晶蝦虎）：使用者比較喜歡原本會發紫光的模型，所以不重做，用 game.js 原本的 FISH_STYLE.goby
  trout: { c:{ Top:'#3f4e2c', Mid:'#75834a', Bottom:'#e07a40', Stripes:'#9aa868', Spots:'#d8283a', Accent:'#f2e2a0', Fins:'#5a6a3a', Fins2:'#d0583a', Eye:'#15181c', EyeW:'#e8d890' }, p:{
    bl:0.82, depth:0.24, wr:0.6, tm:0.38, nose:0.8, ped:0.25, cs:0.25,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, { k:'wave', f:80, fy:14, t0:0.15, t1:0.95, y0:0.35, th:0.65, part:'Stripes' }],
    dots:[{ n:18, t0:0.18, t1:0.9, y0:-0.35, y1:0.2, r:0.014, part:'Spots' }, { n:20, t0:0.15, t1:0.9, y0:-0.2, y1:0.45, r:0.015, part:'Accent', seed:7 }],
    dorsal:[{ s:0.38, e:0.52, h:0.42, shape:'tri', peak:0.25 }, { s:0.8, e:0.84, h:0.14, shape:'round' }], anal:{ s:0.68, e:0.79, h:0.3, part:'Fins2' },
    pect:{ t:0.25, y:-0.55, size:0.38, part:'Fins2' }, pelv:{ t:0.47, size:0.3, part:'Fins2' }, caudal:{ type:'truncate', hk:1.15 }, eye:EYE(0.09, 0.3, 0.08, { ring:true }) } },
  salmon: { c:{ Top:'#3f5a3a', Mid:'#d9a35a', Bottom:'#ecebe4', Stripes:'#4a4038', Spots:'#1d1d1a', Accent:'#e88aa8', Fins:'#d8b64a', Eye:'#15181c', EyeW:'#e8d890' }, p:{
    bl:0.82, depth:0.29, wr:0.55, tm:0.38, nose:0.8, ped:0.25, cs:0.2,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }, ...Array.from({ length:9 }, (_, i) => ({ k:'ell', t:0.2 + i * 0.075, y:0.0, rt:0.025, ry:0.32, part:'Stripes' }))],
    dots:[{ n:14, t0:0.15, t1:0.85, y0:0.35, y1:0.85, r:0.012, part:'Spots' }, { n:10, t0:0.2, t1:0.85, y0:-0.3, y1:0.3, r:0.016, part:'Accent', seed:3 }],
    dorsal:[{ s:0.36, e:0.5, h:0.42, shape:'tri', peak:0.25 }, { s:0.8, e:0.84, h:0.14, shape:'round' }], anal:{ s:0.68, e:0.79, h:0.3 },
    pect:{ t:0.25, y:-0.55, size:0.38 }, pelv:{ t:0.47, size:0.3 }, caudal:{ type:'emarginate', hk:1.15 }, eye:EYE(0.09, 0.3, 0.08, { ring:true }) } },
  tilapia: { c:{ Top:'#4a5236', Mid:'#8e9460', Bottom:'#dcd8b6', Stripes:'#5f6644', Fins:'#5a5a48', Accent:'#c43a30', Eye:'#15181c', EyeW:'#d8c060' }, p:{
    bl:0.8, depth:0.4, wr:0.42, tm:0.38, nose:0.65, ped:0.3, cs:0.25,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.25, part:'Mid' }, { k:'bars', bars:BARS(6, 0.28, 0.85, 0.05, -0.4, 0.95), part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.62, h:0.32, shape:'spiny', back:1 }, { s:0.62, e:0.84, h:0.45, shape:'tri', peak:0.5, back:0.1, part:'Fins' }], anal:{ s:0.64, e:0.82, h:0.4, shape:'tri', peak:0.5 },
    pect:{ t:0.27, y:-0.2, size:0.42 }, pelv:{ t:0.32, size:0.45 }, caudal:{ type:'truncate', hk:0.95, part:'Fins' }, eye:EYE(0.11, 0.35, 0.08, { ring:true }) } },
  eel: { c:{ Top:'#3b4030', Mid:'#7b7e60', Bottom:'#f0f0e8', Fins:'#4a4c3c', Eye:'#15181c' }, move:'eel', p:{
    bl:0.97, depth:0.065, wr:0.85, tm:0.2, nose:0.6, ped:0.05, tailK:1.0, cs:0.0, ns:56, pat:[{ k:'band', t0:0, t1:1, y0:-0.3, y1:0.1, part:'Mid' }],
    up:[[0,0.35],[0.06,0.8],[0.15,1],[0.6,0.85],[0.9,0.4],[1,0.1]], lo:[[0,0.3],[0.06,0.8],[0.15,1],[0.6,0.8],[0.9,0.35],[1,0.1]],
    dorsal:{ s:0.38, e:1.0, h:0.55, shape:'flat', sweep:0.1, seg:24 }, anal:{ s:0.48, e:1.0, h:0.5, shape:'flat', sweep:0.1, seg:20 },
    pect:{ t:0.13, y:0, size:0.9, shape:'round', w:0.8 }, caudal:{ type:'rounded', hk:2.2, len:0.9 }, eye:EYE(0.045, 0.35, 0.12) } },
  carp: { c:{ Top:'#5a4c28', Mid:'#c09a44', Bottom:'#ecdca4', Stripes:'#806a30', Fins:'#8a5a2a', Fins2:'#d0782a', Eye:'#15181c', EyeW:'#e8c860' }, p:{
    bl:0.8, depth:0.3, wr:0.6, tm:0.38, nose:0.7, ped:0.25, cs:0.35, up:[[0,0.15],[0.1,0.55],[0.3,0.95],[0.4,1],[0.7,0.65],[1,0.25]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.35, part:'Mid' }, { k:'wave', f:64, fy:8, t0:0.16, t1:0.94, y0:-0.6, y1:0.95, th:0.85, part:'Stripes' }],
    dorsal:{ s:0.38, e:0.78, h:0.38, shape:'rampd', back:0.25 }, anal:{ s:0.74, e:0.82, h:0.28, part:'Fins2' }, pect:{ t:0.26, y:-0.5, size:0.42 }, pelv:{ t:0.45, size:0.32 },
    caudal:{ type:'forked', notch:0.55, hk:1.2, part:'Fins2' }, eye:EYE(0.09, 0.25, 0.07, { ring:true }),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.01, yn:-0.35, z:0.02 }, { x:0.82, y:-0.06, z:0.05 }, { x:0.79, y:-0.1, z:0.07 }], r0:0.008, r1:0.003, part:'Fins' }] } },
  loach: { c:{ Top:'#6a6240', Mid:'#a69a6a', Bottom:'#e8e2c8', Spots:'#3a3424', Fins:'#8a8264', Accent:'#2e2a1e', Eye:'#15181c' }, move:'eel', p:{
    bl:0.9, depth:0.13, wr:0.8, tm:0.3, nose:0.55, ped:0.4, tailK:0.6, cs:0.1, ns:48, pat:[{ k:'band', t0:0, t1:1, y0:-0.4, y1:0.1, part:'Mid' }, { k:'spots', gt:0.03, gy:0.22, r:0.008, ar:5, t0:0.08, t1:0.96, y0:-0.3, y1:0.95, part:'Spots', fill:0.7 }, { k:'ell', t:0.98, y:0.5, rt:0.03, ry:0.35, part:'Accent' }],
    wd:[[0,0.5],[0.3,1],[0.7,0.65],[1,0.35]],
    dorsal:{ s:0.48, e:0.6, h:0.4, shape:'round' }, anal:{ s:0.72, e:0.8, h:0.3, shape:'round' }, pect:{ t:0.16, y:-0.6, size:0.45, shape:'round' }, pelv:{ t:0.5, size:0.3, shape:'round' },
    caudal:{ type:'rounded', hk:1.0 }, eye:EYE(0.06, 0.4, 0.07),
    extra:[0.02, 0.04, 0.06].flatMap(z => [{ k:'limb', sym:true, pts:[{ t:0.01, yn:-0.5, z }, { x:0.84, y:-0.05 - z * 0.4, z:z * 1.6 }], r0:0.004, r1:0.002, part:'Fins' }]) } },
  puffer: { c:{ Top:'#5e6a4a', Mid:'#8e9470', Bottom:'#f6f6f2', Spots:'#f4f2e0', Accent:'#1e2216', Fins:'#d8c040', Eye:'#15181c', EyeW:'#e8d040' }, p:{
    bl:0.84, depth:0.5, wr:0.92, tm:0.42, nose:0.45, ped:0.2, tailK:1.2, cs:0.0, up:[[0,0.32],[0.12,0.75],[0.4,1],[0.7,0.7],[1,0.2]], lo:[[0,0.25],[0.15,0.8],[0.45,1],[0.72,0.65],[1,0.2]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.3, y1:0.0, part:'Mid' }, { k:'ell', t:0.36, y:0.15, rt:0.06, ry:0.25, part:'Accent' }], dots:{ n:40, t0:0.1, t1:0.85, y0:0.05, y1:0.95, r:0.016, part:'Spots' },
    dorsal:{ s:0.72, e:0.8, h:0.28, shape:'round' }, anal:{ s:0.74, e:0.82, h:0.26, shape:'round' }, pect:{ t:0.3, y:0.0, size:0.22, shape:'round', w:1.0, out:0.2 },
    caudal:{ type:'truncate', hk:0.9, len:0.85 }, eye:EYE(0.16, 0.5, 0.075, { ring:true }) } },
  lantern: { c:{ Top:'#1a2a40', Mid:'#7a90a8', Bottom:'#c8d4dc', Glow:'#6cf0ff', Fins:'#3a4a5a', Eye:'#0d1018', EyeW:'#c8e8ff' }, glowParts:['Glow'], p:{
    bl:0.82, depth:0.24, wr:0.45, tm:0.3, nose:0.6, ped:0.2, cs:0.25, pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }],
    dots:[{ n:16, t0:0.18, t1:0.9, y0:-0.8, y1:-0.65, r:0.016, part:'Glow' }, { n:12, t0:0.2, t1:0.85, y0:-0.45, y1:-0.3, r:0.014, part:'Glow', seed:4 }],
    dorsal:[{ s:0.38, e:0.55, h:0.35, shape:'tri', peak:0.3 }, { s:0.82, e:0.86, h:0.1, shape:'round' }], anal:{ s:0.6, e:0.8, h:0.25 }, pect:{ t:0.24, y:-0.3, size:0.35 }, pelv:{ t:0.4, size:0.25 },
    caudal:{ type:'forked', notch:0.45, hk:1.3 }, eye:EYE(0.1, 0.25, 0.15, { ring:true }) } },
  snakehead: { c:{ Top:'#3a3a2e', Mid:'#7a7458', Bottom:'#dcd8c4', Spots:'#1c1c16', Accent:'#141410', Fins:'#4a4a3a', Eye:'#15181c' }, p:{
    bl:0.85, depth:0.18, wr:0.8, tm:0.3, nose:0.6, ped:0.45, tailK:0.7, cs:0.25, n:2.2,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, { k:'spots', gt:0.085, gy:0.5, r:0.03, ar:6, t0:0.2, t1:0.95, y0:-0.3, y1:0.6, part:'Spots', fill:0.8 }, { k:'line', t0:0.02, t1:0.16, y:[[0,0.2],[0.16,-0.25]], w:0.08, part:'Accent' }, { k:'ell', t:0.99, y:0.2, rt:0.025, ry:0.35, part:'Accent' }],
    dorsal:{ s:0.25, e:0.98, h:0.3, shape:'flat', sweep:0.2 }, anal:{ s:0.5, e:0.98, h:0.28, shape:'flat', sweep:0.2 }, pect:{ t:0.2, y:-0.4, size:0.5, shape:'round' }, pelv:{ t:0.3, size:0.25, shape:'round' },
    caudal:{ type:'rounded', hk:1.0 }, eye:EYE(0.07, 0.45, 0.08) } },
  bass: { c:{ Top:'#3e5228', Mid:'#8a9a60', Bottom:'#ece8d0', Stripes:'#1f2a12', Fins:'#6a7448', Eye:'#15181c', EyeW:'#c8a040' }, p:{
    bl:0.8, depth:0.3, wr:0.55, tm:0.38, nose:0.75, ped:0.24, cs:0.3, yc:[[0,-0.2],[0.15,0],[1,0]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, { k:'wave', f:46, fy:0, t0:0.15, t1:0.98, y0:-0.12, y1:0.22, th:-0.4, part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.5, h:0.4, shape:'spiny', back:0.4 }, { s:0.51, e:0.72, h:0.42, shape:'round' }], anal:{ s:0.64, e:0.76, h:0.32, shape:'round' },
    pect:{ t:0.27, y:-0.3, size:0.4 }, pelv:{ t:0.32, size:0.35 }, caudal:{ type:'emarginate', hk:1.15 }, eye:EYE(0.1, 0.35, 0.085, { ring:true }) } },
  goldfish: { c:{ Top:'#e8401a', Bottom:'#f8d0a0', Accent:'#ffffff', Fins:'#f06a30', Eye:'#15181c' }, p:{
    bl:0.62, depth:0.68, wr:0.62, tm:0.45, nose:0.5, ped:0.32, tailK:1.0, cs:-0.45, up:[[0,0.2],[0.12,0.55],[0.3,0.95],[0.42,1],[0.7,0.8],[1,0.3]],
    pat:[{ k:'ell', t:0.55, y:-0.2, rt:0.2, ry:0.5, part:'Accent' }],
    dorsal:{ s:0.32, e:0.72, h:0.5, shape:'tri', peak:0.2, sweep:0.6 }, anal:{ s:0.72, e:0.84, h:0.45, sweep:0.6 }, pect:{ t:0.3, y:-0.45, size:0.3, shape:'round' }, pelv:{ t:0.45, size:0.35, shape:'round' },
    caudal:{ type:'forked', notch:0.45, hk:1.7, len:1.0 }, eye:EYE(0.12, 0.2, 0.09, { pop:0.35 }),
    extra:[{ k:'plate', sym:true, pts:[{ x:-0.2, y:0.0, z:0.0 }, { x:-0.68, y:0.34, z:0.16 }, { x:-0.8, y:0.0, z:0.24 }, { x:-0.68, y:-0.34, z:0.16 }], part:'Fins' }] } },
  sturgeon: { c:{ Top:'#4a5560', Mid:'#7d8790', Bottom:'#ebe7df', Accent:'#cfc8b6', Fins:'#5a6570', Eye:'#15181c' }, move:'eel', p:{
    bl:0.78, depth:0.15, wr:0.9, tm:0.3, nose:1.4, ped:0.12, n:2.4, cs:0.0, pat:[{ k:'band', t0:0, t1:1, y0:-0.35, y1:0.0, part:'Mid' }, { k:'line', t0:0.1, t1:0.98, y:[[0,0.25],[1,0.15]], w:0.07, part:'Accent' }],
    up:[[0,0.05],[0.12,0.45],[0.3,1],[0.7,0.7],[1,0.12]], lo:[[0,0.03],[0.12,0.4],[0.3,1],[0.7,0.65],[1,0.12]], yc:[[0,0.2],[0.15,0],[1,0]],
    dorsal:{ s:0.72, e:0.82, h:0.4 }, anal:{ s:0.75, e:0.83, h:0.35 }, pect:{ t:0.26, y:-0.6, size:0.6, ang:-0.2 }, pelv:{ t:0.62, size:0.35 },
    caudal:{ type:'hetero', hk:1.5, len:1.0 }, eye:EYE(0.12, 0.45, 0.05),
    extra:[...Array.from({ length:12 }, (_, i) => ({ k:'cone', a:{ t:0.2 + i * 0.045, yn:0.98 }, b:{ t:0.205 + i * 0.045, yn:0.98, dy:0.03 }, r:0.016, n:4, part:'Accent' })),
      ...[0.03, 0.06].map(z => ({ k:'limb', sym:true, pts:[{ t:0.07, yn:-0.9, z }, { t:0.07, yn:-0.9, z:z * 1.3, dy:-0.05 }], r0:0.005, r1:0.003, part:'Fins' }))] } },
  arowana: { c:{ Top:'#6a5422', Mid:'#e2bc50', Bottom:'#f2d878', Stripes:'#a8842e', Fins:'#9a4222', Eye:'#15181c', EyeW:'#f0d070' }, p:{
    bl:0.82, depth:0.22, wr:0.45, tm:0.4, nose:1.0, ped:0.3, cs:0.55, yc:[[0,0.35],[0.15,0],[1,0]], up:[[0,0.05],[0.15,0.6],[0.4,0.9],[0.7,1],[1,0.4]], lo:[[0,0.15],[0.15,0.75],[0.4,1],[0.7,1],[1,0.4]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.55, part:'Mid' }, { k:'wave', f:46, fy:7, t0:0.15, t1:0.95, y0:-0.6, y1:0.9, th:0.82, part:'Stripes' }],
    dorsal:{ s:0.72, e:0.95, h:0.4, shape:'tri', peak:0.6, sweep:0.5 }, anal:{ s:0.58, e:0.95, h:0.55, shape:'tri', peak:0.65, sweep:0.5 },
    pect:{ t:0.2, y:-0.7, size:0.6, shape:'long', ang:-0.4 }, pelv:{ t:0.45, size:0.3 }, caudal:{ type:'rounded', hk:1.3 }, eye:EYE(0.08, 0.35, 0.1, { ring:true }),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.01, yn:-0.5, z:0.01 }, { x:0.86, y:0.04, z:0.03 }], r0:0.008, r1:0.004, part:'Fins' }] } },
  zacco: { c:{ Top:'#5a6a6a', Mid:'#e8a88a', Bottom:'#f2d8c8', Stripes:'#2f7aa8', Fins:'#e8784a', Eye:'#15181c', EyeW:'#e8d0b0' }, p:{
    bl:0.8, depth:0.24, wr:0.45, tm:0.38, nose:0.8, ped:0.2, cs:0.35, pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.35, part:'Mid' }, { k:'bars', bars:BARS(10, 0.22, 0.9, 0.035, -0.45, 0.6), part:'Stripes' }],
    dorsal:{ s:0.42, e:0.55, h:0.45 }, anal:{ s:0.6, e:0.78, h:0.55, shape:'tri', peak:0.2, back:0.5, sweep:0.6 }, pect:{ t:0.25, y:-0.55, size:0.45 }, pelv:{ t:0.45, size:0.35 },
    caudal:{ type:'forked', notch:0.45, hk:1.35 }, eye:EYE(0.1, 0.3, 0.08, { ring:true }) } },
  bighead: { c:{ Top:'#5a6068', Mid:'#a8acb0', Bottom:'#ebebe7', Spots:'#3a3e44', Fins:'#7a7e82', Eye:'#15181c', EyeW:'#e0e0d8' }, p:{
    bl:0.8, depth:0.3, wr:0.55, tm:0.3, nose:0.5, ped:0.24, cs:0.2, yc:[[0,-0.1],[0.3,0],[1,0]], up:[[0,0.35],[0.1,0.7],[0.25,0.92],[0.4,1],[0.7,0.7],[1,0.25]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }, { k:'spots', gt:0.09, gy:0.45, r:0.03, ar:5, t0:0.3, t1:0.95, y0:-0.3, y1:0.9, part:'Spots', fill:0.7 }],
    dorsal:{ s:0.52, e:0.62, h:0.4 }, anal:{ s:0.66, e:0.8, h:0.3 }, pect:{ t:0.32, y:-0.65, size:0.45 }, pelv:{ t:0.5, size:0.3 },
    caudal:{ type:'forked', notch:0.45, hk:1.25 }, eye:EYE(0.1, -0.25, 0.06) } },

  /* ---------------- 海邊、外海 ---------------- */
  mackerel: { c:{ Top:'#1f5f6f', Mid:'#c9d6da', Bottom:'#f2f4f4', Stripes:'#0c2730', Fins:'#6f8a92', Eye:'#15181c', EyeW:'#f2f2ea' }, p:{
    bl:0.84, depth:0.2, wr:0.7, nose:1.15, tm:0.38, ped:0.08, cs:0.1,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.3, y1:0.1, part:'Mid' }, { k:'wave', f:58, fy:6, t0:0.12, t1:0.95, y0:0.28, th:0.45, part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.45, h:0.45, shape:'tri', peak:0.25 }, { s:0.58, e:0.66, h:0.3, shape:'tri', peak:0.3 }], anal:{ s:0.6, e:0.68, h:0.25 }, finlets:{ n:5, s:0.7, e:0.93 },
    pect:{ t:0.24, y:0.05, size:0.45, w:0.3 }, pelv:{ t:0.3, size:0.25 }, caudal:{ type:'forked', notch:0.2, hk:1.55 }, eye:EYE(0.1, 0.25, 0.1, { ring:true }) } },
  scorpion: { c:{ Top:'#5b3a24', Mid:'#9a6235', Bottom:'#dcbc94', Spots:'#3a2416', Accent:'#f1e7d4', Fins:'#8a5530', Eye:'#15181c', EyeW:'#e8c080' }, p:{
    bl:0.8, depth:0.36, wr:0.55, tm:0.28, nose:0.5, ped:0.25, cs:0.15, up:[[0,0.25],[0.1,0.7],[0.25,1],[0.6,0.7],[1,0.25]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.15, part:'Mid' }, { k:'spots', gt:0.12, gy:0.55, r:0.04, ar:6, t0:0.1, t1:0.95, y0:-0.2, y1:0.95, part:'Spots', fill:0.85 }], dots:{ n:16, t0:0.15, t1:0.85, y0:-0.7, y1:-0.1, r:0.015, part:'Accent' },
    dorsal:[{ s:0.18, e:0.55, h:0.42, shape:'spiny', back:0.5 }, { s:0.56, e:0.78, h:0.35, shape:'round' }], anal:{ s:0.62, e:0.76, h:0.35, shape:'round' },
    pect:{ t:0.3, y:-0.3, size:0.6, shape:'round', w:0.9 }, pelv:{ t:0.33, size:0.4 }, caudal:{ type:'rounded', hk:1.0 }, eye:EYE(0.11, 0.6, 0.1, { ring:true, pop:0.3 }),
    extra:[0.12, 0.16, 0.2].map((t, i) => ({ k:'cone', sym:true, a:{ t, yn:0.55, z:0.05 }, b:{ t:t + 0.02, yn:0.55, z:0.07, dy:0.035 }, r:0.01, n:4, part:'Fins' })) } },
  moonbream: { c:{ Top:'#c8485a', Mid:'#e88a92', Bottom:'#f6dcd6', Spots:'#3fa6e0', Fins:'#d86070', Eye:'#15181c', EyeW:'#f0d090' }, p:{
    bl:0.8, depth:0.4, wr:0.4, tm:0.35, nose:0.65, ped:0.18, cs:0.2, up:[[0,0.2],[0.12,0.62],[0.3,1],[0.6,0.72],[1,0.18]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }], dots:{ n:30, t0:0.15, t1:0.85, y0:0.0, y1:0.9, r:0.012, part:'Spots' },
    dorsal:[{ s:0.28, e:0.56, h:0.34, shape:'spiny', back:0.7 }, { s:0.56, e:0.76, h:0.28, shape:'flat' }], anal:{ s:0.64, e:0.76, h:0.25 },
    pect:{ t:0.3, y:-0.2, size:0.55, shape:'long', ang:-0.25 }, pelv:{ t:0.33, size:0.35 }, caudal:{ type:'forked', notch:0.5, hk:1.15 }, eye:EYE(0.12, 0.3, 0.08, { ring:true }) } },
  marlin: { c:{ Top:'#0e1f4a', Mid:'#5e7fb0', Bottom:'#e8ecf2', Stripes:'#9cc8ff', Fins:'#1b2235', Eye:'#15181c', EyeW:'#c8d8f0' }, p:{
    bl:0.78, depth:0.22, wr:0.6, tm:0.32, nose:1.1, ped:0.06, cs:0.1, pat:[{ k:'band', t0:0, t1:1, y0:-0.35, y1:0.1, part:'Mid' }, { k:'bars', bars:BARS(12, 0.25, 0.8, 0.012, -0.3, 0.6), part:'Stripes' }],
    dorsal:[{ s:0.15, e:0.62, h:0.9, shape:'sail', sweep:0.25 }, { s:0.82, e:0.85, h:0.18 }], anal:[{ s:0.55, e:0.64, h:0.4, shape:'falcate' }, { s:0.82, e:0.85, h:0.15 }],
    pect:{ t:0.22, y:-0.5, size:0.8, shape:'long', ang:-0.55 }, pelv:{ t:0.26, size:0.5, shape:'long' }, caudal:{ type:'lunate', hk:1.9 }, eye:EYE(0.07, 0.15, 0.08, { ring:true }),
    extra:[{ k:'cone', a:{ t:0.02, yn:0.0 }, b:{ x:1.15, y:0.0, z:0 }, r:0.025, n:6, part:'Top' }] } },
  shark: { c:{ Top:'#8d8576', Mid:'#a59d8e', Bottom:'#f4f2ec', Accent:'#111111', Gill:'#5a554a', Fins:'#8d8576', Eye:'#15181c' }, p:{
    bl:0.8, depth:0.18, wr:0.8, tm:0.35, nose:0.95, ped:0.12, n:2.1, cs:-0.1, yc:[[0,0.25],[0.12,0],[1,0.15]], pat:[{ k:'band', t0:0.3, t1:0.8, y0:-0.35, y1:-0.1, part:'Mid' }, GILLS(0.17)],
    dorsal:[{ s:0.32, e:0.47, h:0.75, shape:'falcate', sweep:0.55 }, { s:0.75, e:0.79, h:0.25 }, { s:0.385, e:0.42, h:0.78, shape:'falcate', sweep:0.6, part:'Accent', inset:0 }], anal:{ s:0.77, e:0.8, h:0.22 },
    pect:{ t:0.26, y:-0.7, size:1.1, shape:'tri', ang:-0.6, out:0.6, w:0.4 }, pelv:{ t:0.6, size:0.4 }, caudal:{ type:'hetero', hk:1.7 }, eye:EYE(0.1, 0.25, 0.045) } },
  hammer: { c:{ Top:'#6d757a', Bottom:'#f0f0ec', Gill:'#4a5055', Fins:'#5f676c', Eye:'#15181c' }, p:{
    bl:0.8, depth:0.16, wr:0.8, tm:0.38, nose:0.6, ped:0.12, cs:-0.1, yc:[[0,0.15],[0.12,0],[1,0.15]], pat:[GILLS(0.17)],
    dorsal:[{ s:0.3, e:0.44, h:0.95, shape:'falcate', sweep:0.4 }, { s:0.76, e:0.79, h:0.2 }], anal:{ s:0.76, e:0.79, h:0.22 },
    pect:{ t:0.25, y:-0.7, size:0.9, shape:'tri', ang:-0.6, out:0.6, w:0.4 }, pelv:{ t:0.6, size:0.35 }, caudal:{ type:'hetero', hk:1.7 }, eye:false,
    extra:[{ k:'ellip', c:{ t:0.025, yn:0.15 }, r:[0.07, 0.022, 0.25], part:'Top', seg:14, rings:6 }, { k:'ellip', sym:true, c:{ x:0.77, y:0.03, z:0.245 }, r:[0.022, 0.02, 0.02], part:'Eye' }] } },
  whaleshark: { c:{ Top:'#3e4c5c', Bottom:'#f1f1ee', Spots:'#e8ecef', Accent:'#59697a', Gill:'#2a3440', Fins:'#3e4c5c', Eye:'#15181c' }, move:'vert', p:{
    bl:0.8, depth:0.2, wr:1.1, tm:0.3, nose:0.45, ped:0.12, n:2.4, cs:-0.25, yc:[[0,0],[0.12,0],[1,0.12]], up:[[0,0.4],[0.1,0.75],[0.3,1],[0.7,0.55],[1,0.12]],
    pat:[GILLS(0.15, 5, 0.022, -0.5, 0.2), { k:'line', t0:0.2, t1:0.95, y:[[0,0.45],[1,0.35]], w:0.04, part:'Accent' }, { k:'line', t0:0.2, t1:0.9, y:[[0,0.15],[1,0.1]], w:0.04, part:'Accent' }],
    dots:{ n:60, t0:0.08, t1:0.95, y0:-0.15, y1:0.98, r:0.018, part:'Spots' },
    dorsal:[{ s:0.5, e:0.62, h:0.55, shape:'falcate', sweep:0.5 }, { s:0.8, e:0.83, h:0.2 }], anal:{ s:0.8, e:0.83, h:0.18 },
    pect:{ t:0.24, y:-0.7, size:1.0, ang:-0.5, out:0.7, w:0.35 }, pelv:{ t:0.6, size:0.35 }, caudal:{ type:'hetero', hk:1.6, up:1 }, eye:EYE(0.06, 0.05, 0.035),
    extra:[{ k:'ellip', c:{ t:0.004, yn:-0.15 }, r:[0.012, 0.012, 0.1], part:'Gill', seg:10, rings:4 }] } },
  dolphin: { c:{ Top:'#5c6670', Mid:'#8f99a2', Bottom:'#eceeee', Fins:'#525b64', Eye:'#15181c' }, move:'vert', p:{
    bl:0.86, depth:0.24, wr:0.85, top:0.55,
    up:[[0,0.07],[0.05,0.13],[0.085,0.16],[0.12,0.5],[0.2,0.78],[0.4,1],[0.6,0.8],[0.8,0.38],[0.93,0.16],[1,0.1]],
    lo:[[0,0.06],[0.06,0.13],[0.1,0.35],[0.25,0.85],[0.42,1],[0.6,0.75],[0.8,0.32],[1,0.1]],
    wd:[[0,0.05],[0.08,0.14],[0.14,0.5],[0.38,1],[0.65,0.7],[0.85,0.25],[1,0.06]], yc:[[0,-0.18],[0.12,-0.05],[0.4,0],[1,0.05]], cs:-0.1,
    pat:[{ k:'band', t0:0.12, t1:0.95, y0:-0.1, y1:0.45, part:'Mid' }, { k:'line', t0:0.15, t1:0.75, y:[[0.15,0.75],[0.4,0.55],[0.75,0.62]], w:0.12, part:'Top' }],
    dorsal:{ s:0.45, e:0.62, h:0.55, shape:'falcate', sweep:0.75 }, pect:{ t:0.24, y:-0.45, size:0.75, w:0.35, shape:'flipper', ang:-0.55, out:0.45 },
    caudal:{ type:'flukes', horiz:true, len:1.0, hk:1.35 }, eye:EYE(0.14, 0.05, 0.05) } },
  orca: { c:{ Top:'#141518', Bottom:'#f5f5f2', Accent:'#f5f5f2', Mid:'#a9adb2', Fins:'#141518', Eye:'#141518' }, move:'vert', p:{
    bl:0.86, depth:0.26, wr:0.9, top:0.55, nose:0.5, tm:0.35, ped:0.12, cs:-0.35,
    up:[[0,0.25],[0.08,0.55],[0.2,0.85],[0.38,1],[0.6,0.8],[0.85,0.3],[1,0.12]], lo:[[0,0.2],[0.08,0.5],[0.25,0.9],[0.42,1],[0.6,0.75],[0.85,0.3],[1,0.12]],
    pat:[{ k:'band', t0:0, t1:0.6, y0:-2, y1:-0.25, part:'Bottom' }, { k:'band', t0:0.6, t1:1, y0:-2, y1:-0.7, part:'Top' }, { k:'ell', t:0.17, y:0.35, rt:0.055, ry:0.13, part:'Accent' }, { k:'ell', t:0.62, y:-0.2, rt:0.12, ry:0.35, part:'Accent' }, { k:'ell', t:0.47, y:0.92, rt:0.06, ry:0.12, part:'Mid' }],
    dorsal:{ s:0.4, e:0.52, h:1.1, shape:'tri', peak:0.3, sweep:0.1, back:0 }, pect:{ t:0.25, y:-0.6, size:0.8, w:0.6, shape:'round', ang:-0.7, out:0.4 },
    caudal:{ type:'flukes', horiz:true, hk:1.45 }, eye:EYE(0.15, 0.2, 0.03) } },
  beluga: { c:{ Top:'#eceff0', Bottom:'#f7f8f7', Fins:'#e0e4e3', Eye:'#2a3138' }, move:'vert', p:{
    bl:0.86, depth:0.26, wr:0.95, nose:0.4, tm:0.38, ped:0.12, cs:-0.3, yc:[[0,-0.1],[0.2,0],[1,0]],
    up:[[0,0.25],[0.04,0.32],[0.07,0.7],[0.15,0.85],[0.22,0.8],[0.4,1],[0.65,0.8],[0.88,0.3],[1,0.12]], lo:[[0,0.2],[0.06,0.4],[0.2,0.85],[0.42,1],[0.65,0.75],[0.88,0.3],[1,0.12]],
    dorsal:{ s:0.45, e:0.65, h:0.08, shape:'round' }, pect:{ t:0.24, y:-0.6, size:0.55, w:0.6, shape:'round', ang:-0.6, out:0.45 },
    caudal:{ type:'flukes', horiz:true, hk:1.35 }, eye:EYE(0.1, 0.0, 0.035) } },
  sunfish: { c:{ Top:'#7e8a96', Bottom:'#cfd6dc', Spots:'#b8c1c9', Fins:'#77838f', Eye:'#15181c', EyeW:'#e9edf0' }, move:'flap', p:{
    bl:0.9, depth:0.62, wr:0.32, tm:0.42, nose:0.45, ped:0.62, tailK:0.6,
    up:[[0,0.25],[0.08,0.62],[0.2,0.88],[0.45,1],[0.75,0.88],[1,0.6]], lo:[[0,0.2],[0.1,0.62],[0.3,0.92],[0.5,1],[0.78,0.88],[1,0.6]], wd:[[0,0.3],[0.2,0.9],[0.5,1],[0.85,0.75],[1,0.45]],
    cs:-0.25, dots:{ n:30, t0:0.2, t1:0.92, y0:-0.85, y1:0.85, r:0.022, part:'Spots' },
    dorsal:{ s:0.56, e:0.84, h:0.85, shape:'tri', peak:0.4, sweep:0.55, back:0.05 }, anal:{ s:0.58, e:0.86, h:0.8, shape:'tri', peak:0.4, sweep:0.55, back:0.05 },
    pect:{ t:0.3, y:0.0, size:0.12, w:0.6, shape:'round', ang:0.1, out:0.2 }, caudal:{ type:'clavus', len:1.4 }, eye:EYE(0.16, 0.15, 0.05, { ring:true }) } },
  sperm: { c:{ Top:'#4f5257', Bottom:'#6a6c70', Accent:'#e8e6e0', Fins:'#45474b', Eye:'#15181c' }, move:'vert', p:{
    bl:0.86, depth:0.22, wr:0.85, tm:0.25, nose:0.15, ped:0.12, n:2.6, cs:-0.2,
    up:[[0,0.85],[0.15,0.95],[0.3,1],[0.38,0.9],[0.55,0.85],[0.65,0.9],[0.75,0.6],[0.9,0.3],[1,0.12]], lo:[[0,0.35],[0.05,0.45],[0.3,0.95],[0.45,1],[0.7,0.6],[1,0.12]], yc:[[0,0.25],[0.3,0],[1,0]],
    pat:[{ k:'band', t0:0.02, t1:0.28, y0:-1.1, y1:-0.85, part:'Accent' }],
    dorsal:{ s:0.6, e:0.68, h:0.12, shape:'round' }, pect:{ t:0.35, y:-0.7, size:0.4, w:0.6, shape:'round', ang:-0.6 },
    caudal:{ type:'flukes', horiz:true, hk:1.4 }, eye:EYE(0.32, -0.45, 0.025),
    extra:[0.74, 0.79, 0.84, 0.89].map(t => ({ k:'ellip', c:{ t, yn:0.95 }, r:[0.018, 0.012, 0.02], part:'Top', seg:8, rings:4 })) } },
  whale: { c:{ Top:'#1d2228', Bottom:'#d9dbd6', Accent:'#e8e8e2', Gill:'#9a9e9a', Fins:'#e8e8e2', Eye:'#15181c' }, move:'vert', p:{
    bl:0.86, depth:0.24, wr:0.95, tm:0.35, nose:0.55, ped:0.1, cs:-0.45, yc:[[0,-0.1],[0.3,0],[1,0.05]],
    up:[[0,0.25],[0.15,0.6],[0.35,1],[0.65,0.8],[0.88,0.3],[1,0.1]], lo:[[0,0.4],[0.12,0.8],[0.35,1],[0.65,0.65],[0.88,0.25],[1,0.1]],
    pat:[{ k:'bars', bars:Array.from({ length:12 }, (_, i) => [0.05, 0.45, -0.95 + i * 0.045, -0.93 + i * 0.045]), part:'Gill' }],
    dots:{ n:14, t0:0.02, t1:0.14, y0:0.2, y1:0.95, r:0.012, part:'Top' },
    dorsal:{ s:0.62, e:0.7, h:0.15, shape:'tri', sweep:0.4 }, pect:{ t:0.28, y:-0.55, size:1.9, w:0.2, shape:'long', ang:-0.45, out:0.9 },
    caudal:{ type:'flukes', horiz:true, hk:1.55, part:'Top' }, eye:EYE(0.2, -0.3, 0.025) } },
  bonito: { c:{ Top:'#2a2f5a', Mid:'#b9c2d0', Bottom:'#eef0f4', Stripes:'#3a4060', Fins:'#3a405e', Eye:'#15181c', EyeW:'#e0e4f0' }, p:{
    bl:0.82, depth:0.27, wr:0.85, tm:0.38, nose:1.0, ped:0.05, cs:0.2,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.3, y1:0.2, part:'Mid' }, { k:'bars', bars:[0, 1, 2, 3].map(i => [0.3, 0.92, -0.75 + i * 0.16, -0.7 + i * 0.16]), part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.5, h:0.4, shape:'tri', peak:0.15 }, { s:0.56, e:0.62, h:0.3, shape:'falcate' }], anal:{ s:0.6, e:0.66, h:0.28, shape:'falcate' }, finlets:{ n:7, s:0.66, e:0.95 },
    pect:{ t:0.25, y:0.0, size:0.4 }, pelv:{ t:0.3, size:0.22 }, caudal:{ type:'lunate', hk:1.5 }, eye:EYE(0.09, 0.3, 0.08, { ring:true }) } },
  tuna: { c:{ Top:'#101a3a', Mid:'#8e9aac', Bottom:'#e8ecf0', Fins:'#2a3040', Fins2:'#e2c420', Eye:'#15181c', EyeW:'#e0e4f0' }, p:{
    bl:0.82, depth:0.28, wr:0.8, tm:0.38, nose:1.0, ped:0.04, cs:0.15, pat:[{ k:'band', t0:0, t1:1, y0:-0.35, y1:0.15, part:'Mid' }],
    dorsal:[{ s:0.28, e:0.46, h:0.35, shape:'tri', peak:0.15 }, { s:0.52, e:0.6, h:0.45, shape:'falcate' }], anal:{ s:0.58, e:0.65, h:0.4, shape:'falcate' }, finlets:{ n:8, s:0.66, e:0.95, part:'Fins2' },
    pect:{ t:0.25, y:0.0, size:0.45 }, pelv:{ t:0.3, size:0.22 }, caudal:{ type:'lunate', hk:1.6 }, eye:EYE(0.09, 0.3, 0.07, { ring:true }) } },
  grouper: { c:{ Top:'#5a5448', Mid:'#7a7262', Bottom:'#9e967f', Spots:'#3f3a32', Fins:'#3f3a32', Eye:'#15181c', EyeW:'#c8b878' }, p:{
    bl:0.8, depth:0.35, wr:0.65, tm:0.35, nose:0.6, ped:0.3, cs:0.2, yc:[[0,-0.15],[0.2,0],[1,0]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }, { k:'spots', gt:0.1, gy:0.5, r:0.035, ar:6, t0:0.12, t1:0.95, y0:-0.6, y1:0.95, part:'Spots', fill:0.7 }],
    dorsal:[{ s:0.3, e:0.6, h:0.3, shape:'spiny', back:0.9 }, { s:0.6, e:0.82, h:0.38, shape:'round' }], anal:{ s:0.64, e:0.8, h:0.35, shape:'round' },
    pect:{ t:0.3, y:-0.3, size:0.5, shape:'round' }, pelv:{ t:0.34, size:0.35 }, caudal:{ type:'rounded', hk:1.0 }, eye:EYE(0.1, 0.45, 0.06, { ring:true }) } },
  barracuda: { c:{ Top:'#4f6578', Mid:'#c4ccd2', Bottom:'#f2f2ee', Stripes:'#3a4a5a', Spots:'#1d2430', Fins:'#3a2d45', Eye:'#15181c', EyeW:'#e0e4e8' }, p:{
    bl:0.84, depth:0.15, wr:0.7, tm:0.45, nose:1.3, ped:0.25, tailK:1.0, cs:0.3, yc:[[0,-0.25],[0.12,0],[1,0]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, { k:'bars', bars:BARS(16, 0.25, 0.9, 0.018, 0.35, 0.95), part:'Stripes' }, { k:'line', t0:0.12, t1:1, y:[[0,0.05],[1,0.05]], w:0.04, part:'Stripes' }],
    dots:{ n:12, t0:0.45, t1:0.9, y0:-0.6, y1:-0.25, r:0.014, part:'Spots' },
    dorsal:[{ s:0.38, e:0.46, h:0.5, shape:'tri', peak:0.3 }, { s:0.68, e:0.74, h:0.45, shape:'falcate' }], anal:{ s:0.69, e:0.75, h:0.42, shape:'falcate' },
    pect:{ t:0.25, y:-0.4, size:0.5 }, pelv:{ t:0.4, size:0.35 }, caudal:{ type:'forked', notch:0.4, hk:1.6 }, eye:EYE(0.09, 0.45, 0.09, { ring:true }) } },
  oarfish: { c:{ Top:'#9fb0c8', Bottom:'#dfe3e8', Spots:'#3a3d48', Fins:'#c8283a', Eye:'#15181c', EyeW:'#e0e8f0' }, move:'eel', p:{
    bl:1.0, depth:0.08, wr:0.25, tm:0.12, nose:0.5, ped:0.05, tailK:1.0, cs:-0.2, ns:70, up:[[0,0.4],[0.08,1],[0.6,0.85],[1,0.1]], lo:[[0,0.4],[0.08,1],[0.6,0.85],[1,0.1]],
    pat:[{ k:'wave', f:110, fy:3, t0:0.1, t1:1, y0:-0.7, y1:0.7, th:0.8, part:'Spots' }],
    dorsal:{ s:0.04, e:1.0, h:0.55, shape:'flat', sweep:0.1, seg:40 }, pect:{ t:0.08, y:-0.3, size:0.4 }, caudal:{ type:'none' }, eye:EYE(0.03, 0.3, 0.12, { ring:true }),
    extra:[...Array.from({ length:7 }, (_, i) => ({ k:'limb', pts:[{ t:0.02 + i * 0.006, yn:1 }, { x:0.78 - i * 0.012, y:0.12 + i * 0.008, z:0 }, { x:0.72 - i * 0.03, y:0.17 + (6 - i) * 0.012, z:0 }], r0:0.006, r1:0.004, n:4, part:'Fins' })),
      { k:'limb', sym:true, pts:[{ t:0.07, yn:-0.95, z:0.005 }, { x:0.65, y:-0.12, z:0.03 }, { x:0.35, y:-0.2, z:0.05 }, { x:0.2, y:-0.17, z:0.05 }], r0:0.006, r1:0.004, n:4, part:'Fins' },
      { k:'ellip', sym:true, c:{ x:0.2, y:-0.17, z:0.05 }, r:[0.03, 0.012, 0.006], part:'Fins' }] } },
  lionfish: { c:{ Top:'#9c2a20', Bottom:'#f8f0e8', Stripes:'#f4ece4', Accent:'#5a1a14', Fins:'#f0d8c8', Fins2:'#9c2a20', Eye:'#15181c' }, p:{
    bl:0.8, depth:0.33, wr:0.5, tm:0.32, nose:0.55, ped:0.28, cs:-2, pat:[{ k:'bars', bars:BARS(9, 0.12, 0.95, 0.04), part:'Stripes' }, { k:'bars', bars:BARS(8, 0.17, 0.9, 0.012), part:'Accent' }],
    dorsal:[{ s:0.22, e:0.6, h:1.2, shape:'spiny', back:0.4, sweep:0.25, part:'Fins2' }, { s:0.62, e:0.82, h:0.4, shape:'round' }], anal:{ s:0.66, e:0.8, h:0.35, shape:'round' },
    pect:{ t:0.3, y:-0.2, size:1.5, shape:'fan', w:1.0, ang:-0.5, out:0.7, part:'Fins2' }, pelv:{ t:0.34, size:0.55, part:'Fins2' }, caudal:{ type:'rounded', hk:1.1 }, eye:EYE(0.1, 0.45, 0.09, { pop:0.3 }),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.08, yn:0.7, z:0.03 }, { t:0.06, yn:0.9, z:0.05, dy:0.06 }], r0:0.006, r1:0.002, part:'Fins' }] } },
  tilefish: { c:{ Top:'#d86a6a', Mid:'#e89a8a', Bottom:'#f0d8b0', Accent:'#f4f4f4', Stripes:'#f0d030', Fins:'#e8a090', Eye:'#15181c' }, p:{
    bl:0.82, depth:0.27, wr:0.5, tm:0.3, nose:0.3, ped:0.28, cs:0.2, up:[[0,0.6],[0.05,0.85],[0.15,1],[0.5,0.85],[1,0.3]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }, { k:'ell', t:0.1, y:0.05, rt:0.035, ry:0.2, part:'Accent' }],
    dorsal:{ s:0.25, e:0.92, h:0.25, shape:'flat', sweep:0.2 }, anal:{ s:0.5, e:0.92, h:0.22, shape:'flat', sweep:0.2 }, pect:{ t:0.25, y:-0.3, size:0.5 }, pelv:{ t:0.3, size:0.3 },
    caudal:{ type:'truncate', hk:1.05, part:'Stripes' }, eye:EYE(0.07, 0.5, 0.11) } },
  mahi: { c:{ Top:'#2a8a6a', Mid:'#e8c23a', Bottom:'#f2e494', Spots:'#3a7ac0', Fins:'#2a5aa0', Eye:'#15181c' }, p:{
    bl:0.82, depth:0.26, wr:0.4, tm:0.15, nose:0.25, ped:0.14, tailK:0.8, cs:0.45, up:[[0,0.55],[0.04,0.85],[0.12,1],[0.5,0.7],[1,0.14]], lo:[[0,0.4],[0.1,0.85],[0.3,1],[0.6,0.6],[1,0.14]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.6, y1:0.45, part:'Mid' }], dots:{ n:24, t0:0.12, t1:0.85, y0:-0.3, y1:0.6, r:0.01, part:'Spots' },
    dorsal:{ s:0.05, e:0.92, h:0.4, shape:'rampd', back:0.4, sweep:0.25, seg:24 }, anal:{ s:0.5, e:0.92, h:0.3, shape:'rampd', back:0.4, sweep:0.25 }, pect:{ t:0.25, y:-0.3, size:0.45, part:'Spots' }, pelv:{ t:0.28, size:0.35 },
    caudal:{ type:'forked', notch:0.25, hk:1.7 }, eye:EYE(0.08, 0.0, 0.07) } },
  trevally: { c:{ Top:'#5a6068', Mid:'#9aa2a8', Bottom:'#e2e4e2', Accent:'#2a2e32', Fins:'#4a4e52', Eye:'#15181c', EyeW:'#e0e0d8' }, p:{
    bl:0.8, depth:0.38, wr:0.42, tm:0.3, nose:0.45, ped:0.06, tailK:1.1, cs:0.25, up:[[0,0.4],[0.08,0.75],[0.25,1],[0.55,0.8],[0.8,0.3],[1,0.06]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.25, part:'Mid' }, { k:'line', t0:0.62, t1:1, y:[[0,0],[1,0]], w:0.09, part:'Accent' }], dots:{ n:10, t0:0.2, t1:0.7, y0:-0.2, y1:0.7, r:0.008, part:'Accent' },
    dorsal:[{ s:0.3, e:0.4, h:0.25, shape:'spiny' }, { s:0.43, e:0.75, h:0.4, shape:'falcate' }], anal:{ s:0.5, e:0.75, h:0.35, shape:'falcate' },
    pect:{ t:0.27, y:-0.1, size:0.85, shape:'long', ang:-0.2, w:0.3 }, pelv:{ t:0.3, size:0.3 }, caudal:{ type:'forked', notch:0.25, hk:1.45 }, eye:EYE(0.1, 0.35, 0.07, { ring:true }) } },
  saury: { c:{ Top:'#1f3a5a', Mid:'#c8d0d8', Bottom:'#f2f2f2', Spots:'#3a7ad0', Fins:'#3a4a5a', Eye:'#15181c', EyeW:'#e8ecf0' }, p:{
    bl:0.86, depth:0.12, wr:0.6, tm:0.45, nose:1.6, ped:0.25, tailK:1.0, cs:0.25, yc:[[0,-0.2],[0.1,0],[1,0]], pat:[{ k:'band', t0:0, t1:1, y0:-0.35, y1:0.25, part:'Mid' }],
    dots:{ n:6, t0:0.3, t1:0.8, y0:0.1, y1:0.2, r:0.012, part:'Spots' },
    dorsal:{ s:0.68, e:0.74, h:0.4 }, anal:{ s:0.66, e:0.73, h:0.38 }, finlets:{ n:6, s:0.75, e:0.95 }, pect:{ t:0.2, y:0.1, size:0.4 }, pelv:{ t:0.5, size:0.3 },
    caudal:{ type:'forked', notch:0.35, hk:1.7 }, eye:EYE(0.08, 0.2, 0.15, { ring:true }) } },
  horsemack: { c:{ Top:'#4a6a88', Mid:'#c8d0d6', Bottom:'#f2f2f0', Accent:'#1a1a1a', Stripes:'#a0aab4', Fins:'#5a6068', Fins2:'#e0c040', Eye:'#15181c', EyeW:'#e8ecf0' }, p:{
    bl:0.82, depth:0.24, wr:0.55, tm:0.35, nose:0.9, ped:0.08, cs:0.25,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.25, part:'Mid' }, { k:'line', t0:0.12, t1:1, y:[[0.12,0.45],[0.45,0.25],[0.6,0.05],[1,0.05]], w:0.06, part:'Stripes' }, { k:'ell', t:0.17, y:0.4, rt:0.02, ry:0.12, part:'Accent' }],
    dorsal:[{ s:0.3, e:0.44, h:0.45, shape:'spiny', back:0.4 }, { s:0.46, e:0.8, h:0.3, shape:'rampd', back:0.4 }], anal:{ s:0.56, e:0.8, h:0.25, shape:'rampd', back:0.4 },
    pect:{ t:0.25, y:0.0, size:0.55, shape:'long' }, pelv:{ t:0.3, size:0.3 }, caudal:{ type:'forked', notch:0.25, hk:1.45, part:'Fins2' }, eye:EYE(0.09, 0.3, 0.12, { ring:true }) } },
  hairtail: { c:{ Top:'#c8d4e0', Bottom:'#e8eef2', Fins:'#e8e0b0', Eye:'#15181c', EyeW:'#f0f0e0' }, move:'eel', p:{
    bl:1.0, depth:0.08, wr:0.3, tm:0.12, nose:0.7, ped:0.01, tailK:0.75, cs:-0.3, ns:64, yc:[[0,-0.2],[0.1,0],[1,0]],
    up:[[0,0.25],[0.06,0.8],[0.12,1],[0.5,0.8],[0.85,0.3],[1,0.02]], lo:[[0,0.45],[0.06,0.85],[0.12,1],[0.5,0.8],[0.85,0.3],[1,0.02]],
    dorsal:{ s:0.08, e:0.78, h:0.4, shape:'flat', sweep:0.1, seg:30 }, pect:{ t:0.1, y:-0.2, size:0.35 }, caudal:{ type:'none' }, eye:EYE(0.04, 0.35, 0.12, { ring:true }),
    extra:[0.01, 0.025].map(t => ({ k:'cone', sym:true, a:{ t, yn:-0.15, z:0.012 }, b:{ t, yn:-0.15, z:0.012, dy:-0.02 }, r:0.004, n:3, part:'Bottom' })) } },
  sardine: { c:{ Top:'#2a6a7a', Mid:'#e2e8ee', Bottom:'#f8f8f8', Spots:'#1a2a3a', Fins:'#c8d0d4', Eye:'#15181c', EyeW:'#e8ecf0' }, p:{
    bl:0.82, depth:0.2, wr:0.55, tm:0.38, nose:0.85, ped:0.18, cs:0.35, pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.35, part:'Mid' }],
    dots:{ n:9, t0:0.22, t1:0.75, y0:0.2, y1:0.25, r:0.013, part:'Spots' },
    dorsal:{ s:0.4, e:0.52, h:0.4 }, anal:{ s:0.72, e:0.82, h:0.2 }, pect:{ t:0.24, y:-0.55, size:0.35 }, pelv:{ t:0.48, size:0.25 },
    caudal:{ type:'forked', notch:0.35, hk:1.5 }, eye:EYE(0.09, 0.25, 0.1, { ring:true }) } },
  flyingfish: { c:{ Top:'#2a4a7a', Mid:'#c8d4e0', Bottom:'#f4f6f8', Fins:'#8aa0bc', Eye:'#15181c', EyeW:'#e8ecf0' }, p:{
    bl:0.82, depth:0.18, wr:0.75, tm:0.32, nose:0.75, ped:0.2, n:2.3, cs:0.25, pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.25, part:'Mid' }],
    dorsal:{ s:0.62, e:0.76, h:0.35 }, anal:{ s:0.66, e:0.76, h:0.3 }, pect:{ t:0.22, y:0.3, size:2.0, w:0.5, shape:'wing', ang:0.1, out:1.7, horiz:true }, pelv:{ t:0.5, size:0.8, w:0.5, shape:'wing', ang:0.0, out:1.4, horiz:true },
    caudal:{ type:'forked', notch:0.3, hk:1.5, up:0.8, lo:1.25 }, eye:EYE(0.08, 0.3, 0.11, { ring:true }) } },
  yellowtail: { c:{ Top:'#2a4a7a', Mid:'#c8d0d8', Bottom:'#f0f0f0', Stripes:'#e8c838', Fins:'#8a98a8', Fins2:'#e0c040', Eye:'#15181c', EyeW:'#e8ecf0' }, p:{
    bl:0.82, depth:0.25, wr:0.6, tm:0.38, nose:0.95, ped:0.1, cs:0.15, pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.15, part:'Mid' }, { k:'line', t0:0.06, t1:1, y:[[0,0.12],[1,0.05]], w:0.09, part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.4, h:0.2, shape:'spiny' }, { s:0.42, e:0.8, h:0.35, shape:'rampd', back:0.3 }], anal:{ s:0.6, e:0.8, h:0.25, shape:'rampd', back:0.3 },
    pect:{ t:0.25, y:-0.2, size:0.4 }, pelv:{ t:0.3, size:0.3 }, caudal:{ type:'forked', notch:0.25, hk:1.55, part:'Fins2' }, eye:EYE(0.09, 0.3, 0.07, { ring:true }) } },
  milkfish: { c:{ Top:'#6a7a5a', Mid:'#d8dcde', Bottom:'#f4f4f4', Fins:'#9aa0a0', Eye:'#15181c', EyeW:'#e8ecf0' }, p:{
    bl:0.8, depth:0.25, wr:0.55, tm:0.4, nose:0.9, ped:0.12, cs:0.35, pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.35, part:'Mid' }],
    dorsal:{ s:0.42, e:0.55, h:0.5, shape:'tri', peak:0.25 }, anal:{ s:0.75, e:0.82, h:0.22 }, pect:{ t:0.24, y:-0.6, size:0.4 }, pelv:{ t:0.52, size:0.3 },
    caudal:{ type:'forked', notch:0.2, hk:1.85 }, eye:EYE(0.09, 0.3, 0.08, { ring:true }) } },
  mullet: { c:{ Top:'#5a6a4a', Mid:'#c4c8c8', Bottom:'#f2f2f0', Stripes:'#646e5c', Fins:'#7a807e', Eye:'#15181c', EyeW:'#e0e0d0' }, p:{
    bl:0.82, depth:0.22, wr:0.75, tm:0.35, nose:0.5, ped:0.25, n:2.2, cs:0.3, up:[[0,0.3],[0.1,0.7],[0.35,1],[0.7,0.7],[1,0.25]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.3, part:'Mid' }, { k:'bars', bars:[0, 1, 2, 3, 4, 5].map(i => [0.2, 0.96, -0.45 + i * 0.17, -0.41 + i * 0.17]), part:'Stripes' }],
    dorsal:[{ s:0.4, e:0.48, h:0.4, shape:'spiny' }, { s:0.62, e:0.7, h:0.35 }], anal:{ s:0.62, e:0.72, h:0.3 }, pect:{ t:0.24, y:0.2, size:0.38 }, pelv:{ t:0.4, size:0.3 },
    caudal:{ type:'emarginate', hk:1.25 }, eye:EYE(0.08, 0.35, 0.08, { ring:true }) } },
  clown: { c:{ Top:'#f06a14', Bottom:'#f38a2e', Stripes:'#ffffff', Accent:'#16120f', Fins:'#ec6516', Fins2:'#16120f', Eye:'#15181c' }, p:{
    bl:0.8, depth:0.42, wr:0.5, nose:0.55, tm:0.4, ped:0.35, cs:-2,
    pat:[{ k:'bars', bars:[[0.15, 0.27], [0.47, 0.62], [0.93, 1.01]], part:'Accent' }, { k:'bars', bars:[[0.17, 0.25], [0.49, 0.6], [0.95, 1.01]], part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.55, h:0.28, shape:'spiny', back:0.7 }, { s:0.55, e:0.8, h:0.38, shape:'round' }], anal:{ s:0.6, e:0.8, h:0.35, shape:'round' },
    pect:{ t:0.3, y:-0.2, size:0.38, w:0.6, shape:'round' }, pelv:{ t:0.35, size:0.3 }, caudal:{ type:'rounded', hk:1.15, len:0.95 }, eye:EYE(0.14, 0.3, 0.09) } },
  parrot: { c:{ Top:'#2aa08a', Mid:'#40b89c', Bottom:'#f0a8b8', Stripes:'#e870a0', Accent:'#3a8ac8', Fins:'#3a8ac8', Beak:'#e8f0e8', Eye:'#15181c', EyeW:'#f0c040' }, p:{
    bl:0.8, depth:0.36, wr:0.5, tm:0.38, nose:0.5, ped:0.3, cs:0.3,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.3, part:'Mid' }, { k:'wave', f:52, fy:8, t0:0.15, t1:0.95, y0:-0.6, y1:0.95, th:0.85, part:'Stripes' }, { k:'line', t0:0.0, t1:0.14, y:[[0,-0.3],[0.14,0.1]], w:0.08, part:'Accent' }, { k:'line', t0:0.04, t1:0.13, y:[[0,0.65],[0.13,0.5]], w:0.07, part:'Stripes' }],
    dorsal:{ s:0.28, e:0.85, h:0.25, shape:'flat', sweep:0.15 }, anal:{ s:0.62, e:0.85, h:0.25, shape:'flat', sweep:0.15 }, pect:{ t:0.3, y:-0.1, size:0.45, part:'Accent' }, pelv:{ t:0.35, size:0.3 },
    caudal:{ type:'lunate', hk:1.15 }, eye:EYE(0.1, 0.4, 0.07, { ring:true }),
    extra:[{ k:'ellip', c:{ t:0.0, yn:-0.15 }, r:[0.035, 0.045, 0.05], part:'Beak', seg:10, rings:6 }] } },
  butterfly: { c:{ Top:'#f4f4f0', Bottom:'#f6f2e8', Stripes:'#2a2a2a', Accent:'#1a1a1a', Mid:'#f2c230', Fins:'#f2c230', Eye:'#15181c' }, p:{
    nr:44, ns:48, bl:0.82, depth:0.7, wr:0.3, tm:0.45, nose:0.5, ped:0.35, tailK:0.7, cs:-2, up:[[0,0.12],[0.12,0.5],[0.35,0.95],[0.5,1],[0.8,0.75],[1,0.35]], lo:[[0,0.1],[0.12,0.45],[0.4,0.95],[0.55,1],[0.8,0.7],[1,0.35]],
    pat:[{ k:'band', t0:0.62, t1:1, y0:-2, y1:2, part:'Mid' }, { k:'band', t0:0.1, t1:0.15, y0:-0.2, y1:1.1, part:'Accent' }, ...[0, 1].map(i => ({ k:'line', t0:0.2 + i * 0.12, t1:0.62, y:[[0.2 + i * 0.12, 1.0], [0.62, 0.15 + i * 0.3]], w:0.07, part:'Stripes' })), { k:'line', t0:0.32, t1:0.62, y:[[0.32, -0.95], [0.62, -0.35]], w:0.07, part:'Stripes' }, { k:'ell', t:0.8, y:0.75, rt:0.04, ry:0.12, part:'Accent' }],
    dorsal:{ s:0.22, e:0.92, h:0.16, shape:'flat', sweep:0.35 }, anal:{ s:0.55, e:0.92, h:0.16, shape:'flat', sweep:0.35 }, pect:{ t:0.32, y:-0.2, size:0.2 }, pelv:{ t:0.36, size:0.22 },
    caudal:{ type:'truncate', hk:0.6, len:0.8 }, eye:EYE(0.12, 0.25, 0.05),
    extra:[{ k:'limb', pts:[{ t:0.82, yn:1.0, dy:0.1 }, { x:-0.48, y:0.6, z:0 }, { x:-0.62, y:0.58, z:0 }], r0:0.008, r1:0.003, n:4, part:'Fins' }] } },
  angler: { c:{ Top:'#1a1612', Bottom:'#2a221c', Fins:'#14100e', Glow:'#d8f0ff', Teeth:'#e8e4d8', Eye:'#0a0a0a', EyeW:'#3a3a40' }, glowParts:['Glow'], p:{
    bl:0.84, depth:0.62, wr:0.75, tm:0.32, nose:0.25, ped:0.2, tailK:1.0, cs:-0.1, up:[[0,0.6],[0.1,0.85],[0.3,1],[0.6,0.75],[1,0.2]], lo:[[0,0.95],[0.1,1],[0.35,0.95],[0.65,0.6],[1,0.2]], yc:[[0,0.05],[1,0.1]],
    dorsal:{ s:0.72, e:0.84, h:0.3, shape:'round' }, anal:{ s:0.75, e:0.85, h:0.28, shape:'round' }, pect:{ t:0.45, y:-0.2, size:0.3, shape:'round' }, caudal:{ type:'rounded', hk:0.9 }, eye:EYE(0.2, 0.55, 0.035, { ring:true }),
    extra:[{ k:'limb', pts:[{ t:0.12, yn:1 }, { x:0.75, y:0.42, z:0 }, { x:0.86, y:0.42, z:0 }, { x:0.95, y:0.32, z:0 }], r0:0.01, r1:0.006, part:'Fins' }, { k:'ellip', c:{ x:0.96, y:0.28, z:0 }, r:[0.035, 0.04, 0.035], part:'Glow' },
      ...Array.from({ length:8 }, (_, i) => ({ k:'cone', sym:true, a:{ x:0.8, y:0.12 - i * 0.002, z:0.04 + i * 0.022 }, b:{ x:0.8, y:0.02, z:0.045 + i * 0.022 }, r:0.008, n:4, part:'Teeth' })),
      ...Array.from({ length:8 }, (_, i) => ({ k:'cone', sym:true, a:{ x:0.79, y:-0.16, z:0.04 + i * 0.022 }, b:{ x:0.8, y:-0.05, z:0.045 + i * 0.022 }, r:0.008, n:4, part:'Teeth' }))] } },

  /* ---------------- 第六批：常見的小魚 ---------------- */
  pomfret: { c:{ Top:'#aab4bc', Mid:'#d4dade', Bottom:'#eef1f3', Fins:'#b8c0c6', Eye:'#15181c' }, p:{
    bl:0.78, depth:0.62, wr:0.3, tm:0.42, nose:0.45, ped:0.12, tailK:1.1, cs:0.3, pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.3, part:'Mid' }],
    dorsal:{ s:0.4, e:0.85, h:0.35, shape:'tri', peak:0.1, back:0.2, sweep:0.6 }, anal:{ s:0.42, e:0.85, h:0.35, shape:'tri', peak:0.1, back:0.2, sweep:0.6 },
    pect:{ t:0.3, y:-0.1, size:0.4, shape:'long' }, caudal:{ type:'forked', notch:0.2, hk:1.0, lo:1.25 }, eye:EYE(0.1, 0.15, 0.05) } },
  grunt: { c:{ Top:'#6f6a48', Mid:'#b59a6a', Bottom:'#e8e0c8', Stripes:'#3e3a28', Fins:'#8a7a50', Eye:'#15181c', EyeW:'#e0d0a0' }, p:{
    bl:0.8, depth:0.3, wr:0.5, tm:0.35, nose:0.75, ped:0.22, cs:0.25,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, ...[0.55, 0.2, -0.15].map(y => ({ k:'line', t0:0.08, t1:1, y:[[0, y + 0.1], [1, y * 0.5]], w:0.05, part:'Stripes' }))],
    dorsal:[{ s:0.3, e:0.55, h:0.4, shape:'spiny', back:0.6 }, { s:0.56, e:0.76, h:0.3, shape:'flat' }], anal:{ s:0.64, e:0.76, h:0.28 }, pect:{ t:0.27, y:-0.2, size:0.4 }, pelv:{ t:0.32, size:0.35 },
    caudal:{ type:'forked', notch:0.5, hk:1.2 }, eye:EYE(0.1, 0.35, 0.09, { ring:true }) } },
  roundscad: { c:{ Top:'#2f6a80', Mid:'#c6d2d8', Bottom:'#f2f4f4', Accent:'#1a1a1a', Stripes:'#a0aab4', Fins:'#7a8a96', Eye:'#15181c', EyeW:'#e8ecf0' }, p:{
    bl:0.82, depth:0.22, wr:0.6, tm:0.38, nose:0.95, ped:0.08, cs:0.25, pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.25, part:'Mid' }, { k:'line', t0:0.6, t1:1, y:[[0, 0.05], [1, 0.05]], w:0.07, part:'Stripes' }, { k:'ell', t:0.17, y:0.35, rt:0.02, ry:0.12, part:'Accent' }],
    dorsal:[{ s:0.3, e:0.44, h:0.4, shape:'spiny', back:0.4 }, { s:0.46, e:0.8, h:0.25, shape:'rampd', back:0.4 }], anal:{ s:0.56, e:0.8, h:0.22, shape:'rampd', back:0.4 }, finlets:{ n:1, s:0.86, e:0.88 },
    pect:{ t:0.25, y:0.0, size:0.45, shape:'long' }, pelv:{ t:0.3, size:0.25 }, caudal:{ type:'forked', notch:0.25, hk:1.45 }, eye:EYE(0.09, 0.3, 0.12, { ring:true }) } },
  anchovy: { c:{ Top:'#3a6a8a', Mid:'#d8e0e6', Bottom:'#f6f8f8', Stripes:'#e8f0f6', Fins:'#c8d4dc', Eye:'#15181c', EyeW:'#e8ecf0' }, p:{
    bl:0.84, depth:0.17, wr:0.55, tm:0.4, nose:0.9, ped:0.15, cs:0.3, yc:[[0,0.15],[0.1,0],[1,0]], pat:[{ k:'band', t0:0, t1:1, y0:-0.6, y1:0.3, part:'Mid' }, { k:'line', t0:0.12, t1:1, y:[[0,0.05],[1,0.05]], w:0.1, part:'Stripes' }],
    dorsal:{ s:0.45, e:0.55, h:0.4 }, anal:{ s:0.7, e:0.8, h:0.2 }, pect:{ t:0.2, y:-0.6, size:0.3 }, pelv:{ t:0.45, size:0.2 },
    caudal:{ type:'forked', notch:0.3, hk:1.5 }, eye:EYE(0.08, 0.2, 0.13, { ring:true }) } },
  filefish: { c:{ Top:'#6f8078', Mid:'#9aa8a0', Bottom:'#d8dcd4', Spots:'#5a6a62', Fins:'#3fa070', Eye:'#15181c', EyeW:'#d8e0c0' }, p:{
    bl:0.82, depth:0.45, wr:0.3, tm:0.42, nose:1.1, ped:0.22, cs:0.2, yc:[[0,0.25],[0.2,0],[1,0]], pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }, { k:'spots', gt:0.1, gy:0.5, r:0.03, ar:5, t0:0.2, t1:0.9, y0:-0.4, y1:0.9, part:'Spots', fill:0.5 }],
    dorsal:[{ s:0.18, e:0.2, h:0.7, shape:'tri', peak:0.5, sweep:0.3, back:0 }, { s:0.48, e:0.86, h:0.28, shape:'round' }], anal:{ s:0.5, e:0.86, h:0.26, shape:'round' },
    pect:{ t:0.3, y:0.0, size:0.25, shape:'round' }, caudal:{ type:'truncate', hk:1.0 }, eye:EYE(0.18, 0.45, 0.07, { ring:true }) } },
  threadfin: { c:{ Top:'#e07a8a', Mid:'#f0a8b0', Bottom:'#f8e4e0', Stripes:'#f2c840', Fins:'#f0b0b8', Fins2:'#f2c840', Eye:'#15181c', EyeW:'#f0d0d8' }, p:{
    bl:0.8, depth:0.3, wr:0.45, tm:0.35, nose:0.8, ped:0.2, cs:0.3, pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, ...[0.45, 0.15, -0.2].map(y => ({ k:'line', t0:0.12, t1:1, y:[[0, y], [1, y * 0.6]], w:0.045, part:'Stripes' }))],
    dorsal:{ s:0.3, e:0.8, h:0.25, shape:'flat' }, anal:{ s:0.6, e:0.8, h:0.2, shape:'flat' }, pect:{ t:0.27, y:-0.2, size:0.45, shape:'long' }, pelv:{ t:0.3, size:0.35 },
    caudal:{ type:'forked', notch:0.45, hk:1.2, part:'Fins2' }, eye:EYE(0.1, 0.35, 0.1, { ring:true }),
    extra:[{ k:'limb', pts:[{ x:-0.62, y:0.2, z:0 }, { x:-0.85, y:0.3, z:0 }, { x:-1.0, y:0.33, z:0 }], r0:0.006, r1:0.002, n:3, part:'Fins2' }] } },
  sergeant: { c:{ Top:'#e8d870', Bottom:'#f2f2ec', Mid:'#dce6d8', Stripes:'#1d1d1d', Fins:'#d8d8c8', Eye:'#15181c' }, p:{
    bl:0.8, depth:0.5, wr:0.4, tm:0.4, nose:0.55, ped:0.25, cs:0.45, pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.45, part:'Mid' }, { k:'bars', bars:BARS(5, 0.22, 0.86, 0.06, -0.55, 1.1), part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.6, h:0.3, shape:'spiny', back:0.9 }, { s:0.6, e:0.8, h:0.35, shape:'round' }], anal:{ s:0.62, e:0.8, h:0.32, shape:'round' }, pect:{ t:0.3, y:-0.2, size:0.4 }, pelv:{ t:0.34, size:0.35 },
    caudal:{ type:'forked', notch:0.5, hk:1.0 }, eye:EYE(0.12, 0.3, 0.08) } },
  rabbitfish: { c:{ Top:'#7a6a40', Mid:'#9a8a5a', Bottom:'#d8d0b0', Spots:'#e0d8b8', Fins:'#8a7a50', Eye:'#15181c', EyeW:'#d8c880' }, p:{
    bl:0.8, depth:0.4, wr:0.4, tm:0.4, nose:0.7, ped:0.2, cs:0.2, pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }], dots:{ n:30, t0:0.15, t1:0.9, y0:-0.5, y1:0.9, r:0.014, part:'Spots' },
    dorsal:[{ s:0.25, e:0.62, h:0.3, shape:'spiny', back:0.9 }, { s:0.62, e:0.84, h:0.32, shape:'round' }], anal:{ s:0.5, e:0.84, h:0.28, shape:'spiny', back:0.9 }, pect:{ t:0.3, y:-0.1, size:0.4 }, pelv:{ t:0.35, size:0.35 },
    caudal:{ type:'emarginate', hk:1.1 }, eye:EYE(0.13, 0.35, 0.08, { ring:true }) } },
  bluetang: { c:{ Top:'#2a5ad8', Bottom:'#3a6ae0', Accent:'#121a2e', Fins:'#1f3a9a', Fins2:'#f2d23a', Eye:'#15181c' }, p:{
    bl:0.8, depth:0.5, wr:0.35, tm:0.42, nose:0.5, ped:0.22, cs:-2,
    pat:[{ k:'line', t0:0.14, t1:0.95, y:[[0.14, 0.55], [0.5, 0.65], [0.75, 0.2], [0.95, 0.1]], w:0.12, part:'Accent' }, { k:'ell', t:0.45, y:0.1, rt:0.12, ry:0.15, part:'Accent' }, { k:'band', t0:0.94, t1:1.01, y0:-2, y1:2, part:'Fins2' }],
    dorsal:{ s:0.28, e:0.92, h:0.22, shape:'flat', part:'Accent' }, anal:{ s:0.55, e:0.92, h:0.2, shape:'flat', part:'Accent' }, pect:{ t:0.32, y:-0.1, size:0.45, part:'Fins2' }, pelv:{ t:0.36, size:0.3 },
    caudal:{ type:'emarginate', hk:1.05, part:'Fins2' }, eye:EYE(0.13, 0.3, 0.08) } },
  moonwrasse: { c:{ Top:'#2fa880', Bottom:'#4fc89a', Stripes:'#e870b0', Accent:'#4a8ae0', Fins:'#e870b0', Fins2:'#f2d23a', Eye:'#15181c' }, p:{
    bl:0.8, depth:0.26, wr:0.45, tm:0.38, nose:0.7, ped:0.25, cs:-0.2, pat:[{ k:'bars', bars:BARS(14, 0.2, 0.95, 0.012, -0.8, 0.9), part:'Stripes' }, { k:'band', t0:0, t1:0.15, y0:-2, y1:2, part:'Accent' }, { k:'line', t0:0.0, t1:0.15, y:[[0, 0.1], [0.15, 0.3]], w:0.08, part:'Stripes' }],
    dorsal:{ s:0.25, e:0.85, h:0.25, shape:'flat' }, anal:{ s:0.55, e:0.85, h:0.22, shape:'flat' }, pect:{ t:0.27, y:-0.1, size:0.45, part:'Accent' }, pelv:{ t:0.32, size:0.25 },
    caudal:{ type:'lunate', hk:1.25, part:'Fins2' }, eye:EYE(0.08, 0.3, 0.08) } },
  acro: { c:{ Top:'#6a6a3a', Mid:'#b8aa6a', Bottom:'#eee8cc', Stripes:'#2e2e1e', Fins:'#a89060', Eye:'#15181c', EyeW:'#e0d090' }, p:{
    bl:0.8, depth:0.28, wr:0.55, tm:0.38, nose:0.75, ped:0.22, cs:0.3, pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, { k:'bars', bars:BARS(6, 0.24, 0.88, 0.05, -0.4, 1.1), part:'Stripes' }],
    dorsal:{ s:0.38, e:0.52, h:0.45, shape:'tri', peak:0.2 }, anal:{ s:0.7, e:0.78, h:0.28 }, pect:{ t:0.25, y:-0.55, size:0.4 }, pelv:{ t:0.45, size:0.3 }, caudal:{ type:'forked', notch:0.45, hk:1.3 }, eye:EYE(0.1, 0.3, 0.08, { ring:true }),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.02, yn:-0.4, z:0.02 }, { x:0.79, y:-0.06, z:0.05 }], r0:0.006, r1:0.003, part:'Fins' }] } },
  pseudorasbora: { c:{ Top:'#7a8068', Mid:'#c0c4b4', Bottom:'#eeeee6', Stripes:'#2f3428', Fins:'#a8ac98', Eye:'#15181c', EyeW:'#e0e0d0' }, p:{
    bl:0.82, depth:0.22, wr:0.55, tm:0.4, nose:0.85, ped:0.25, cs:0.3, yc:[[0,0.2],[0.1,0],[1,0]], pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, { k:'line', t0:0.05, t1:1, y:[[0,0.1],[1,0.05]], w:0.08, part:'Stripes' }],
    dorsal:{ s:0.4, e:0.52, h:0.4 }, anal:{ s:0.68, e:0.76, h:0.25 }, pect:{ t:0.22, y:-0.6, size:0.3 }, pelv:{ t:0.42, size:0.25 }, caudal:{ type:'forked', notch:0.45, hk:1.3 }, eye:EYE(0.08, 0.3, 0.1, { ring:true }) } },
  hillstream: { c:{ Top:'#7a6a42', Bottom:'#e8dfc4', Spots:'#d8c070', Fins:'#8a7a50', Eye:'#15181c' }, p:{
    bl:0.84, depth:0.11, wr:1.8, tm:0.25, nose:0.45, ped:0.35, tailK:0.8, n:2.2, cs:-0.1, wd:[[0,0.55],[0.2,1],[0.5,0.75],[1,0.35]], dots:{ n:24, t0:0.1, t1:0.9, y0:0.2, y1:0.95, r:0.02, part:'Spots' },
    dorsal:{ s:0.42, e:0.55, h:0.6, shape:'round' }, anal:{ s:0.7, e:0.78, h:0.4, shape:'round' }, pect:{ t:0.16, y:-0.2, size:1.3, shape:'round', w:1.1, horiz:true, out:1.0, ang:0 }, pelv:{ t:0.45, size:1.0, shape:'round', w:1.0, horiz:true, out:1.0, ang:0 },
    caudal:{ type:'emarginate', hk:1.6 }, eye:EYE(0.1, 0.75, 0.08, { pop:0.4 }) } },
  candidia: { c:{ Top:'#4f6f7a', Mid:'#c0ccd0', Bottom:'#eef0ee', Stripes:'#1f2f3a', Fins:'#e07a5a', Eye:'#15181c', EyeW:'#e0e8ea' }, p:{
    bl:0.82, depth:0.23, wr:0.5, tm:0.38, nose:0.8, ped:0.22, cs:0.3, pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, { k:'line', t0:0.1, t1:1, y:[[0,0.12],[1,0.05]], w:0.13, part:'Stripes' }],
    dorsal:{ s:0.42, e:0.54, h:0.45 }, anal:{ s:0.64, e:0.76, h:0.35 }, pect:{ t:0.24, y:-0.6, size:0.35 }, pelv:{ t:0.45, size:0.3 }, caudal:{ type:'forked', notch:0.45, hk:1.35 }, eye:EYE(0.09, 0.3, 0.09, { ring:true }),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.02, yn:-0.4, z:0.02 }, { x:0.8, y:-0.05, z:0.05 }], r0:0.005, r1:0.002, part:'Fins' }] } },
  medaka: { c:{ Top:'#8a8a60', Mid:'#c8c8a8', Bottom:'#f0eee0', Fins:'#d8d4c0', Eye:'#15181c', EyeW:'#d0e8f0' }, p:{
    bl:0.84, depth:0.22, wr:0.6, tm:0.45, nose:0.7, ped:0.35, tailK:0.9, cs:0.4, yc:[[0,0.2],[0.2,0],[1,0]], up:[[0,0.4],[0.15,0.7],[0.45,0.95],[0.6,1],[1,0.35]], pat:[{ k:'band', t0:0, t1:1, y0:-0.6, y1:0.4, part:'Mid' }],
    dorsal:{ s:0.74, e:0.82, h:0.35, shape:'round' }, anal:{ s:0.52, e:0.85, h:0.3, shape:'flat' }, pect:{ t:0.22, y:0.2, size:0.35 }, pelv:{ t:0.42, size:0.25 }, caudal:{ type:'truncate', hk:1.1 }, eye:EYE(0.1, 0.45, 0.16, { ring:true }) } },

  /* ---------------- 魟魚、比目魚 ---------------- */
  manta: { c:{ Top:'#1c1f26', Bottom:'#f2f2ee', Accent:'#e9e9e4', Fins:'#14161b', Eye:'#15181c' }, move:'wing', view:[-0.4, 0.7], p:{
    bl:0.66, depth:0.12, wr:13, tm:0.3, nose:0.6, ped:0.08, cs:0.0, ns:44, nr:36, up:[[0,0.5],[0.2,1],[0.6,0.7],[1,0.2]], lo:[[0,0.4],[0.2,0.8],[0.6,0.5],[1,0.2]],
    wd:[[0,0.17],[0.1,0.25],[0.32,1],[0.42,0.55],[0.62,0.14],[1,0.04]], pat:[{ k:'ellz', t:0.28, z:0.38, rt:0.13, rz:0.22, part:'Accent' }],
    dorsal:{ s:0.84, e:0.92, h:2.0, shape:'tri' }, caudal:{ type:'none' }, eye:false,
    extra:[{ k:'tube', a:{ t:1, yn:0 }, b:{ x:-0.85, y:0.0, z:0 }, r0:0.016, r1:0.004, part:'Top' }, { k:'ellip', sym:true, c:{ x:0.8, y:0.0, z:0.13 }, r:[0.012, 0.012, 0.012], part:'Eye' },
      { k:'plate', sym:true, pts:[{ x:0.79, y:0.0, z:0.09 }, { x:0.96, y:-0.02, z:0.1 }, { x:0.95, y:-0.04, z:0.14 }, { x:0.79, y:-0.01, z:0.15 }], part:'Top' }] } },
  stingray: { c:{ Top:'#b49a50', Bottom:'#f4f2ee', Spots:'#2aa0e8', Stripes:'#2a8ad8', Eye:'#e8c840', Fins:'#a08848' }, move:'wing', view:[-0.4, 0.75], p:{
    bl:0.6, depth:0.12, wr:7.5, tm:0.4, nose:0.6, ped:0.1, cs:0.0, ns:40, nr:36, up:[[0,0.6],[0.3,1],[0.7,0.8],[1,0.3]], lo:[[0,0.4],[0.3,0.7],[1,0.3]],
    wd:[[0,0.3],[0.1,0.72],[0.35,1],[0.65,0.88],[0.9,0.4],[1,0.12]], dots:{ n:40, t0:0.05, t1:0.95, y0:0.2, y1:0.98, r:0.014, part:'Spots' },
    caudal:{ type:'none' }, eye:false,
    extra:[{ k:'tube', a:{ t:1, yn:0 }, b:{ x:-0.75, y:0.0, z:0 }, r0:0.03, r1:0.006, part:'Top' }, { k:'tube', a:{ x:-0.25, y:0.022, z:0 }, b:{ x:-0.6, y:0.012, z:0 }, r0:0.008, r1:0.004, part:'Stripes' },
      { k:'cone', a:{ x:-0.45, y:0.02, z:0 }, b:{ x:-0.55, y:0.05, z:0 }, r:0.008, n:4, part:'Fins' }, { k:'ellip', sym:true, c:{ x:0.58, y:0.05, z:0.05 }, r:[0.02, 0.018, 0.018], part:'Eye' }] } },
  flounder: { c:{ Top:'#6b5a43', Bottom:'#f2efe8', Spots:'#3e3222', Accent:'#e8e0d0', Fins:'#6b5a43', Eye:'#15181c', EyeW:'#d8c8a0' }, move:'wing', view:[-0.4, 0.75], p:{
    flat:true, bl:0.82, depth:0.42, wr:0.2, tm:0.4, nose:0.55, ped:0.2, cs:-2, nr:30,
    pat:[{ k:'band', t0:0, t1:1.01, side:-1, part:'Bottom' }], dots:[{ n:16, t0:0.1, t1:0.9, y0:-0.6, y1:0.6, r:0.035, part:'Spots', side:1 }, { n:14, t0:0.1, t1:0.9, y0:-0.6, y1:0.6, r:0.012, part:'Accent', side:1, seed:5 }],
    dorsal:{ s:0.06, e:0.94, h:0.22, shape:'round', sweep:0.1, seg:24 }, anal:{ s:0.3, e:0.94, h:0.2, shape:'round', sweep:0.1, seg:20 }, pect:{ t:0.26, y:0, size:0.3, shape:'round', out:0.1 },
    caudal:{ type:'rounded', hk:1.0 }, eye:false,
    extra:[{ k:'ellip', c:{ t:0.09, yn:0.45, z:0.045 }, r:[0.025, 0.025, 0.02], part:'Eye' }, { k:'ellip', c:{ t:0.12, yn:0.1, z:0.05 }, r:[0.025, 0.025, 0.02], part:'Eye' }] } },

  /* ---------------- 頭足類、水母、海龜、海馬 ---------------- */
  squid: { gen:'squid', c:{ Top:'#f0c8b8', Bottom:'#f8ece6', Spots:'#b8584a', Fins:'#f4d4c4', Arms:'#f0c0b0', Eye:'#1a1414', EyeW:'#e8f0f0' }, p:{ mantle:0.5, R:0.085, armLen:0.2, tentLen:0.36, finS:0.45, finW:1.7, spots:40 } },
  ika: { gen:'squid', c:{ Top:'#d87a60', Bottom:'#f6e4dc', Spots:'#8a2a1e', Fins:'#e8a890', Arms:'#e09078', Eye:'#1a1414', EyeW:'#f0e8e0' }, p:{ mantle:0.56, R:0.08, armLen:0.2, tentLen:0.36, finS:0.5, finW:1.5, taper:1.2, spots:60 } },
  giantsquid: { gen:'squid', c:{ Top:'#9a3a2e', Bottom:'#e8c8bc', Spots:'#5a1a14', Fins:'#a84838', Arms:'#b85a48', Eye:'#ffd36a', EyeW:'#f2e2da' }, glow:true, p:{ mantle:0.42, R:0.1, armLen:0.3, tentLen:0.75, finS:0.72, finW:1.1, spots:30, eye:1.6 } },
  cuttle: { gen:'squid', c:{ Top:'#8a6448', Bottom:'#efe6da', Stripes:'#f6f2ea', Fins:'#d8c8b0', Arms:'#a88466', Eye:'#2a2418', EyeW:'#e8d8b8' }, p:{ mantle:0.55, R:0.17, my:0.55, mz:1.0, taper:0.5, armLen:0.16, tent:false, fin:'fringe', finW:0.28, bands:7, head:0.7 } },
  octopus: { gen:'octo', c:{ Top:'#b04a3a', Arms:'#c06a50', Bottom:'#f4e0d4', Spots:'#8a3428', Eye:'#2a1a14', EyeW:'#f0d890' }, move:'vert', p:{ R:0.22, armLen:0.7, spots:24 } },
  jelly: { gen:'jelly', c:{ Top:'#cfe6f6', Bottom:'#e8f4fc', Ring:'#ffffff', Spots:'#c9a0d8', Fins:'#e8e0f0' }, glow:true, move:'vert', p:{ R:0.38, H:0.24 } },
  turtle: { gen:'turtle', c:{ Top:'#6b6a3a', Spots:'#57562c', Bottom:'#e6cf7a', Skin:'#5a4a32', Eye:'#15140e' }, move:'wing', view:[-0.5, 0.55], p:{ cl:0.5, cw:0.4, ch:0.16 } },
  seahorse: { gen:'seahorse', c:{ Top:'#c89a3a', Stripes:'#a87a2a', Bottom:'#e0c070', Fins:'#f0e4c8', Eye:'#15140e', EyeW:'#f0e0b0' }, move:'vert', view:[-0.4, 0.05], p:{} },

  /* ---------------- 甲殼類 ---------------- */
  crab: { gen:'crab', c:{ Top:'#d8c8a0', Bottom:'#f0e6cc', Spots:'#8a7a58', Fins:'#e0d2b0', Claw:'#f0e6cc', Eye:'#141418' }, move:'vert', p:{
    cd:0.28, cr:0.34, ch:0.13, pairs:4, span:0.62, legR:0.026, eyeH:0.08, spots:10, claw:{ size:0.75, right:1.45 },
    shell:v => [v[0] * (v[0] > 0 ? 1 : 0.9), v[1], v[2] * (1 - Math.max(0, -v[0]) * 0.15)] } },
  kingcrab: { gen:'crab', c:{ Top:'#9a2a2c', Bottom:'#e8d8c0', Spots:'#c24a40', Fins:'#a83a34', Claw:'#a83a34', Eye:'#141418' }, move:'vert', p:{
    cd:0.27, cr:0.29, ch:0.13, pairs:3, span:0.8, legR:0.045, legBias:-0.1, legSpikes:true, spikes:{ n:70, h:0.045, r:0.014 }, claw:{ size:0.9, right:1.3 },
    shell:v => [v[0] * (v[0] > 0 ? 1.12 : 0.92), v[1], v[2] * (1 - Math.max(0, v[0]) * 0.25)] } },
  lobster: { gen:'shrimp', c:{ Ant:'#f4f4f4', Cara:'#e6d6e0', Top:'#3f7a5a', Bottom:'#e8e0d8', Stripes:'#1d2a24', Fins:'#1f2a45', Claw:'#1f2a45', Eye:'#141418' }, move:'vert', p:{
    len:0.6, cw:0.15, ch:0.15, cara:0.42, curl:0.15, rostrum:0, ant:0.55, legLen:0.24, bands:[1, 3, 5], scale:false, ridge:true, caraPart:'Cara', antR:0.022, antPart:'Ant' } },
  shrimp: { gen:'shrimp', c:{ Top:'#f4b8c0', Bottom:'#f8dde0', Stripes:'#e05060', Fins:'#f09aa8', Eye:'#141418' }, move:'vert', glow:true, p:{
    len:0.6, cw:0.09, ch:0.1, curl:0.35, rostrum:0.1, ant:1.4, legLen:0.32, bands:[2, 4] } },
  prawn: { gen:'shrimp', c:{ Top:'#6f7f70', Bottom:'#d9dcc8', Stripes:'#5a6a5c', Fins:'#8a9478', Claw:'#2f62b8', Eye:'#141418' }, move:'vert', p:{
    len:0.62, cw:0.14, ch:0.15, curl:0.3, rostrum:0.17, rostUp:0.05, ant:1.2, claw:{ leg:1, len:0.85, r:0.022, palm:1.3, finger:0.22 } } },
  whiteshrimp: { gen:'shrimp', c:{ Top:'#e8e8e0', Bottom:'#f8f8f4', Stripes:'#d8d8d0', Fins:'#d86a50', Eye:'#141418' }, move:'vert', p:{
    len:0.62, cw:0.12, ch:0.13, curl:0.35, rostrum:0.12, ant:1.3, legLen:0.3 } },
  tigerprawn: { gen:'shrimp', c:{ Top:'#e8e0c8', Bottom:'#f0e8d0', Stripes:'#3a2a2a', Fins:'#c84a3a', Eye:'#141418' }, move:'vert', p:{
    len:0.64, cw:0.13, ch:0.14, curl:0.33, rostrum:0.14, ant:1.25, legLen:0.3, bands:[0, 2, 4], ridge:true } },
  crayfish: { gen:'shrimp', c:{ Top:'#9a1e1e', Bottom:'#c8502a', Stripes:'#5a0e0e', Fins:'#a82a20', Claw:'#b8261e', Eye:'#141418' }, move:'vert', p:{
    len:0.6, cw:0.14, ch:0.14, cara:0.45, curl:0.12, rostrum:0.05, ant:0.7, legLen:0.26, scale:false, claw:{ leg:0, len:0.62, r:0.03, palm:2.0, finger:0.3 } } },
  blueclaw: { gen:'shrimp', c:{ Top:'#6a6050', Bottom:'#d8d0c0', Stripes:'#5a5040', Fins:'#7a7060', Claw:'#1e3a8a', Eye:'#141418' }, move:'vert', p:{
    len:0.55, cw:0.15, ch:0.16, curl:0.3, rostrum:0.15, rostUp:0.05, ant:1.2, claw:{ leg:1, len:1.15, r:0.028, palm:1.4, finger:0.22 } } },
  goldprawn: { gen:'shrimp', c:{ Top:'#d8a830', Bottom:'#fff0a0', Stripes:'#b88a20', Fins:'#e8c040', Claw:'#e8c040', Eye:'#1a1a1a' }, move:'vert', glow:true, p:{
    len:0.6, cw:0.15, ch:0.16, curl:0.3, rostrum:0.18, rostUp:0.06, ant:1.3, ridge:true, claw:{ leg:1, len:0.95, r:0.026, palm:1.4, finger:0.24 } } },
  bluelobster: { gen:'shrimp', c:{ Top:'#2f6fe0', Bottom:'#9cc4ff', Stripes:'#2458c0', Fins:'#2a5cc0', Claw:'#2f6fe0', Eye:'#141418' }, move:'vert', glow:true, p:{
    len:0.62, cw:0.15, ch:0.15, cara:0.42, curl:0.12, rostrum:0.06, ant:0.75, legLen:0.26, scale:false, claw:{ leg:0, len:0.66, r:0.032, palm:2.3, finger:0.32 } } },
  // ---- 紅樹林（2026-11-04，參考維基百科）----
  // 金錢魚 Scatophagus argus：側扁、很高的身體，黃褐色帶不規則黑斑，頭和嘴小，最大約 30 公分
  scat: { c:{ Top:'#8a7a3a', Mid:'#c8b45a', Bottom:'#e8dca0', Spots:'#1e1a10', Fins:'#a8963e', Eye:'#15181c', EyeW:'#e8d890' }, p:{
    bl:0.75, depth:0.62, wr:0.32, tm:0.32, nose:0.55, ped:0.14, cs:0.2, up:[[0,0.25],[0.15,0.75],[0.4,1],[0.7,0.8],[1,0.2]], lo:[[0,0.3],[0.2,0.8],[0.5,1],[0.8,0.6],[1,0.2]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }], dots:{ n:34, t0:0.12, t1:0.85, y0:-0.6, y1:0.9, r:0.03, part:'Spots' },
    dorsal:[{ s:0.3, e:0.55, h:0.4, shape:'spiny', back:0.6 }, { s:0.56, e:0.8, h:0.38, shape:'flat' }], anal:{ s:0.55, e:0.8, h:0.38 }, pect:{ t:0.26, y:-0.1, size:0.35 }, pelv:{ t:0.3, size:0.3 },
    caudal:{ type:'truncate', hk:1.0 }, eye:EYE(0.1, 0.35, 0.09, { ring:true }) } },
  // 花身鯻 Terapon jarbua：銀白色，身上有 3～4 條往後彎的黑色縱帶，尾鰭有黑色斜帶
  terapon: { c:{ Top:'#7a8288', Mid:'#c8ccce', Bottom:'#f2f2f0', Stripes:'#22262a', Fins:'#a8acae', Eye:'#15181c', EyeW:'#e8e8e0' }, p:{
    bl:0.8, depth:0.32, wr:0.5, tm:0.36, nose:0.7, ped:0.2, cs:0.25,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, ...[0.6, 0.25, -0.1, -0.4].map(y => ({ k:'line', t0:0.1, t1:1, y:[[0, y + 0.18], [0.5, y + 0.05], [1, y * 0.4]], w:0.055, part:'Stripes' }))],
    dorsal:[{ s:0.28, e:0.55, h:0.42, shape:'spiny', back:0.55 }, { s:0.55, e:0.72, h:0.3, shape:'flat' }], anal:{ s:0.64, e:0.75, h:0.28 }, pect:{ t:0.27, y:-0.2, size:0.38 }, pelv:{ t:0.32, size:0.32 },
    caudal:{ type:'emarginate', hk:1.2 }, eye:EYE(0.1, 0.33, 0.09, { ring:true }) } },
  // 黑鯛 Acanthopagrus schlegelii：灰黑色帶銀光的鯛，背鰭硬棘很強
  blackbream: { c:{ Top:'#2e3236', Mid:'#7a8086', Bottom:'#d8dade', Fins:'#2a2e32', Eye:'#15181c', EyeW:'#d8dce0' }, p:{
    bl:0.8, depth:0.42, wr:0.42, tm:0.35, nose:0.7, ped:0.18, cs:0.2, up:[[0,0.2],[0.12,0.62],[0.3,1],[0.6,0.72],[1,0.18]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }],
    dorsal:[{ s:0.28, e:0.56, h:0.38, shape:'spiny', back:0.7 }, { s:0.56, e:0.76, h:0.28, shape:'flat' }], anal:{ s:0.64, e:0.76, h:0.26 }, pect:{ t:0.27, y:-0.15, size:0.45 }, pelv:{ t:0.3, size:0.32 },
    caudal:{ type:'forked', notch:0.35, hk:1.3 }, eye:EYE(0.1, 0.35, 0.085, { ring:true }) } },
  // 銀紋笛鯛（紅樹林笛鯛）Lutjanus argentimaculatus：紅銅色到褐色，年輕時臉上有藍線
  mangsnapper: { c:{ Top:'#7a3a28', Mid:'#c06a48', Bottom:'#f0c8b0', Stripes:'#4ab0e0', Fins:'#a04a30', Eye:'#15181c', EyeW:'#e8c090' }, p:{
    bl:0.82, depth:0.33, wr:0.5, tm:0.36, nose:0.85, ped:0.2, cs:0.25,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, { k:'line', t0:0.02, t1:0.14, y:[[0, -0.15], [1, -0.25]], w:0.025, part:'Stripes' }],
    dorsal:[{ s:0.28, e:0.52, h:0.42, shape:'spiny', back:0.6 }, { s:0.52, e:0.72, h:0.34, shape:'flat' }], anal:{ s:0.64, e:0.76, h:0.32 }, pect:{ t:0.27, y:-0.2, size:0.42 }, pelv:{ t:0.32, size:0.34 },
    caudal:{ type:'emarginate', hk:1.25 }, eye:EYE(0.1, 0.35, 0.08, { ring:true }) } },
  // 尖吻鱸（金目鱸）Lates calcarifer：銀色、頭部輪廓凹、嘴很大，眼睛在光下發出金紅色
  barramundi: { c:{ Top:'#5a6a6a', Mid:'#c4cccc', Bottom:'#f2f4f2', Fins:'#8a9494', Eye:'#d8a040', EyeW:'#f0c060' }, p:{
    bl:0.82, depth:0.3, wr:0.55, tm:0.38, nose:0.9, ped:0.24, cs:0.25, up:[[0,0.15],[0.08,0.35],[0.2,0.85],[0.38,1],[0.65,0.75],[1,0.3]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.3, part:'Mid' }],
    dorsal:[{ s:0.3, e:0.5, h:0.45, shape:'spiny', back:0.5 }, { s:0.52, e:0.7, h:0.36 }], anal:{ s:0.64, e:0.75, h:0.32 }, pect:{ t:0.26, y:-0.25, size:0.4 }, pelv:{ t:0.32, size:0.34 },
    caudal:{ type:'rounded', hk:1.1 }, eye:EYE(0.09, 0.4, 0.075, { ring:true }) } },
  // 彈塗魚 Periophthalmus modestus：長條、眼睛長在頭頂突出來，胸鰭像手可以在泥上爬、跳，最大約 10 公分
  mudskipper: { c:{ Top:'#6a5a44', Mid:'#9a8a6a', Bottom:'#d8ccb0', Spots:'#2a221a', Fins:'#7a6a50', Fins2:'#3a7ac8', Eye:'#15181c', EyeW:'#c8b890' }, p:{
    bl:0.85, depth:0.2, wr:0.95, tm:0.4, nose:0.4, ped:0.28, n:1.8, cs:0.0, up:[[0,0.55],[0.1,0.9],[0.25,1],[0.6,0.7],[1,0.35]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.2, part:'Mid' }], dots:{ n:26, t0:0.15, t1:0.9, y0:0.0, y1:0.95, r:0.014, part:'Spots' },
    dorsal:[{ s:0.35, e:0.48, h:0.55, shape:'round', part:'Fins2' }, { s:0.55, e:0.82, h:0.4, shape:'flat', part:'Fins2' }], anal:{ s:0.58, e:0.82, h:0.25 },
    pect:{ t:0.24, y:-0.55, size:0.75, shape:'round', out:0.8 }, pelv:{ t:0.28, size:0.35 }, caudal:{ type:'rounded', hk:1.0 }, eye:EYE(0.06, 0.9, 0.13, { pop:0.9 }) } },
  // 大彈塗魚 Boleophthalmus pectinirostris：比較大、身上有很多藍綠色的亮點，背鰭很高
  bigskipper: { c:{ Top:'#4a5a48', Mid:'#7a8a6a', Bottom:'#d0d4bc', Spots:'#4ac8e8', Fins:'#5a6a50', Fins2:'#3ab0d8', Eye:'#15181c', EyeW:'#c8c8a0' }, p:{
    bl:0.85, depth:0.2, wr:0.95, tm:0.4, nose:0.4, ped:0.26, n:1.8, cs:0.0, up:[[0,0.55],[0.1,0.9],[0.25,1],[0.6,0.7],[1,0.35]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.2, part:'Mid' }], dots:{ n:44, t0:0.1, t1:0.95, y0:-0.3, y1:0.95, r:0.016, part:'Spots' },
    dorsal:[{ s:0.32, e:0.48, h:0.85, shape:'round', part:'Fins2' }, { s:0.55, e:0.85, h:0.45, shape:'flat', part:'Fins2' }], anal:{ s:0.58, e:0.84, h:0.28 },
    pect:{ t:0.24, y:-0.55, size:0.75, shape:'round', out:0.8 }, pelv:{ t:0.28, size:0.35 }, caudal:{ type:'rounded', hk:1.05 }, eye:EYE(0.06, 0.9, 0.12, { pop:0.9 }) } },
  // 弧邊招潮蟹 Tubuca arcuata：雄蟹一隻大螯特別大（橘紅色），用來揮動招潮
  fiddler: { gen:'crab', c:{ Top:'#3a3a40', Bottom:'#d8ccb8', Spots:'#8a6a4a', Fins:'#6a5a4a', Claw:'#e8602a', Eye:'#141418' }, move:'vert', p:{
    cd:0.24, cr:0.3, ch:0.11, pairs:4, span:0.55, legR:0.022, eyeH:0.16, spots:6, claw:{ size:0.45, right:3.4 },
    shell:v => [v[0] * (v[0] > 0 ? 1.1 : 0.85), v[1], v[2] * (1 - Math.max(0, -v[0]) * 0.2)] } },
  // 鋸緣青蟳（紅蟳）Scylla serrata：墨綠到褐色的大蟳，兩隻螯又大又有力
  mudcrab: { gen:'crab', c:{ Top:'#3e4a2e', Bottom:'#e0d4b0', Spots:'#2a321e', Fins:'#4e5a36', Claw:'#5a6a3a', Eye:'#141418' }, move:'vert', p:{
    cd:0.27, cr:0.36, ch:0.14, pairs:4, span:0.66, legR:0.03, eyeH:0.08, spots:4, claw:{ size:0.95, right:1.25 },
    shell:v => [v[0] * (v[0] > 0 ? 1.05 : 0.9), v[1], v[2] * (1 - Math.max(0, -v[0]) * 0.1)] } },
  // 鬥牛鯊 Carcharhinus leucas：灰色、壯碩、吻很短很鈍，會游進河口和紅樹林
  bullshark: { c:{ Top:'#7a8288', Mid:'#9aa0a4', Bottom:'#f2f2ee', Accent:'#4a5056', Gill:'#5a6066', Fins:'#747c82', Eye:'#15181c' }, p:{
    bl:0.8, depth:0.22, wr:0.85, tm:0.36, nose:0.6, ped:0.12, n:2.0, cs:-0.1, yc:[[0,0.15],[0.12,0],[1,0.15]], pat:[{ k:'band', t0:0.3, t1:0.8, y0:-0.35, y1:-0.1, part:'Mid' }, GILLS(0.17)],
    dorsal:[{ s:0.3, e:0.45, h:0.7, shape:'falcate', sweep:0.45 }, { s:0.74, e:0.78, h:0.22 }], anal:{ s:0.76, e:0.8, h:0.2 },
    pect:{ t:0.25, y:-0.7, size:1.2, shape:'tri', ang:-0.6, out:0.6, w:0.45 }, pelv:{ t:0.6, size:0.4 }, caudal:{ type:'hetero', hk:1.6 }, eye:EYE(0.08, 0.25, 0.035) } },
  // 鋸鰩 Pristis pristis：像鯊魚的扁身體，前面有一支長長的、兩邊都是齒的吻；會進紅樹林和河口，極度瀕危
  sawfish: { c:{ Top:'#9a8a5a', Mid:'#b0a070', Bottom:'#f0eee2', Accent:'#6a5e3e', Gill:'#7a6e4a', Fins:'#8a7a4e', Eye:'#15181c', Teeth:'#f4f0e0' }, p:{
    bl:0.75, depth:0.13, wr:1.25, tm:0.36, nose:0.5, ped:0.12, n:2.0, cs:-0.05, yc:[[0,0.05],[0.12,0],[1,0.12]], pat:[{ k:'band', t0:0.2, t1:0.8, y0:-0.35, y1:-0.1, part:'Mid' }],
    dorsal:[{ s:0.42, e:0.52, h:0.55, shape:'falcate', sweep:0.35 }, { s:0.68, e:0.75, h:0.45, shape:'falcate', sweep:0.35 }], anal:{ s:0.8, e:0.8, h:0 },
    pect:{ t:0.2, y:-0.75, size:1.1, shape:'tri', ang:-0.25, out:0.9, w:0.55 }, pelv:{ t:0.45, size:0.5 }, caudal:{ type:'hetero', hk:1.3 }, eye:EYE(0.1, 0.4, 0.03),
    extra:[{ k:'ellip', c:{ x:0.62, y:0.0, z:0 }, r:[0.27, 0.02, 0.055], part:'Top', seg:10, rings:5 },
      ...Array.from({ length: 24 }, (_, i) => ({ k:'ellip', c:{ x:0.42 + (i >> 1) * 0.036, y:0, z:(i % 2 ? 1 : -1) * 0.06 }, r:[0.006, 0.008, 0.022], part:'Teeth', seg:5, rings:3 }))] } },
  /* ---------------- 城市水圳（參考新竹湖口的水圳；2026-11-04）---------------- */
  // 食蚊魚（大肚魚）Gambusia affinis：3～6 公分，灰綠半透明、嘴往上翹吃水面的孑孓，背鰭很後面、尾鰭圓；母魚肚子大、肚子後面有一塊黑色的「懷孕斑」
  mosquitofish: { c:{ Top:'#7a7c5a', Mid:'#b8b898', Bottom:'#eeeadc', Spots:'#2a2a22', Accent:'#3a3a2a', Fins:'#c8c4a8', Eye:'#15181c', EyeW:'#d8e0d0' }, p:{
    bl:0.8, depth:0.26, wr:0.58, tm:0.36, nose:0.6, ped:0.34, tailK:0.9, cs:0.25, yc:[[0,0.12],[0.2,0],[1,0]], up:[[0,0.35],[0.15,0.7],[0.4,0.95],[0.6,1],[1,0.4]], lo:[[0,0.3],[0.15,0.8],[0.35,1.15],[0.5,1.1],[0.7,0.7],[1,0.35]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.35, part:'Mid' }, { k:'ell', t:0.45, y:-0.45, rt:0.05, ry:0.25, part:'Accent' }], dots:{ n:10, t0:0.3, t1:0.95, y0:0.1, y1:0.7, r:0.012, part:'Spots' },
    dorsal:{ s:0.6, e:0.7, h:0.38, shape:'round' }, anal:{ s:0.52, e:0.62, h:0.3, shape:'round' }, pect:{ t:0.22, y:0.0, size:0.35 }, pelv:{ t:0.4, size:0.22 },
    caudal:{ type:'rounded', hk:1.15 }, eye:EYE(0.1, 0.4, 0.13, { ring:true }) } },
  // 琵琶鼠魚（豹紋翼甲鯰）Pterygoplichthys pardalis：全身骨板、肚子扁平，嘴是吸盤在頭的下面，背鰭像一面大帆，深褐色帶豹紋；在台灣的水圳和河流裡大量繁殖的外來種
  pleco: { c:{ Top:'#3a3024', Mid:'#5a4a36', Bottom:'#8a7a60', Spots:'#d8c8a0', Fins:'#4a3e2e', Accent:'#2a221a', Eye:'#15181c' }, move:'eel', p:{
    bl:0.88, depth:0.15, wr:1.1, tm:0.24, nose:0.5, ped:0.18, n:2.0, cs:-0.1, yc:[[0,-0.15],[0.25,0],[1,0.05]], up:[[0,0.45],[0.1,0.85],[0.25,1],[0.5,0.8],[0.8,0.45],[1,0.22]], lo:[[0,0.25],[0.1,0.45],[0.3,0.5],[0.6,0.4],[1,0.2]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.3, y1:0.2, part:'Mid' }, { k:'wave', f:40, fy:14, t0:0.05, t1:0.98, y0:-0.3, y1:0.95, th:0.25, part:'Spots' }],
    dorsal:{ s:0.24, e:0.52, h:0.75, shape:'round', back:0.2 }, anal:{ s:0.7, e:0.76, h:0.15 }, pect:{ t:0.18, y:-0.85, size:0.7, shape:'tri', ang:-0.3, out:0.9, w:0.45 }, pelv:{ t:0.45, size:0.45 },
    caudal:{ type:'emarginate', hk:1.15, len:0.75 }, eye:EYE(0.08, 0.55, 0.06) } },
  // 小盾鱧（泰國鱧、魚虎）Channa micropeltes：可以長到 1 公尺、20 公斤；大魚背上藍黑色、肚子白，眼睛後面有一條黑帶。很兇，在台灣是會吃光其他魚的外來種
  giantsnake: { c:{ Top:'#1e2630', Mid:'#3e4a58', Bottom:'#eef0f0', Spots:'#9aa4b0', Accent:'#0e1216', Fins:'#26303a', Eye:'#c8402a', EyeW:'#e0a040' }, p:{
    bl:0.86, depth:0.17, wr:0.78, tm:0.3, nose:0.65, ped:0.45, tailK:0.7, cs:0.25, n:2.2,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.2, part:'Mid' }, { k:'spots', gt:0.09, gy:0.5, r:0.022, ar:5, t0:0.25, t1:0.95, y0:0.1, y1:0.6, part:'Spots', fill:0.55 }],
    dorsal:{ s:0.25, e:0.98, h:0.28, shape:'flat', sweep:0.2 }, anal:{ s:0.5, e:0.98, h:0.26, shape:'flat', sweep:0.2 }, pect:{ t:0.2, y:-0.4, size:0.5, shape:'round' }, pelv:{ t:0.3, size:0.22, shape:'round' },
    caudal:{ type:'rounded', hk:1.0 }, eye:EYE(0.07, 0.45, 0.075) } },
  // 革胡子鯰（埃及塘蝨）Clarias gariepinus：身體長得像鰻、頭扁平又硬，四對長鬍鬚，背鰭和臀鰭一路長到尾巴；灰黑色帶斑駁。台灣水溝、水圳裡最大的鯰魚，可以超過 1 公尺
  clarias: { c:{ Top:'#2e3230', Mid:'#5a605a', Bottom:'#d8d8cc', Spots:'#3a3e38', Fins:'#3a3e3a', Eye:'#15181c' }, move:'eel', p:{
    bl:0.92, depth:0.14, wr:0.95, tm:0.2, nose:0.4, ped:0.08, n:2.4, cs:-0.15, up:[[0,0.4],[0.06,0.75],[0.18,1],[0.5,0.9],[0.85,0.55],[1,0.18]], lo:[[0,0.3],[0.08,0.7],[0.2,0.95],[0.5,0.9],[0.85,0.55],[1,0.18]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.25, y1:0.25, part:'Mid' }, { k:'spots', gt:0.07, gy:0.45, r:0.03, ar:3, t0:0.15, t1:0.95, y0:-0.2, y1:0.8, part:'Spots', fill:0.6 }],
    dorsal:{ s:0.28, e:0.97, h:0.16, shape:'flat' }, anal:{ s:0.48, e:0.97, h:0.14, shape:'flat' }, pect:{ t:0.16, y:-0.55, size:0.4, shape:'round' }, pelv:{ t:0.42, size:0.22 },
    caudal:{ type:'rounded', hk:0.95, len:0.6 }, eye:EYE(0.05, 0.4, 0.04),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.005, yn:0.25, z:0.03 }, { x:0.88, y:0.07, z:0.14 }, { x:0.74, y:0.03, z:0.3 }, { x:0.56, y:-0.04, z:0.36 }], r0:0.008, r1:0.003, part:'Fins' },
           { k:'limb', sym:true, pts:[{ t:0.01, yn:0.45, z:0.02 }, { x:0.9, y:0.09, z:0.07 }, { x:0.82, y:0.12, z:0.12 }], r0:0.005, r1:0.002, part:'Fins' },
           { k:'limb', sym:true, pts:[{ t:0.02, yn:-0.6, z:0.03 }, { x:0.8, y:-0.12, z:0.07 }, { x:0.7, y:-0.17, z:0.12 }], r0:0.006, r1:0.002, part:'Fins' },
           { k:'limb', sym:true, pts:[{ t:0.03, yn:-0.75, z:0.015 }, { x:0.78, y:-0.13, z:0.03 }, { x:0.72, y:-0.18, z:0.05 }], r0:0.005, r1:0.002, part:'Fins' }] } },
};

/* ---------------- 變種：同一種魚、長得不一樣（從原本那種魚的外形改顏色和一點點形狀） ---------------- */
const VAR = (base, c, p, extra) => Object.assign({}, SPECS[base], extra || {}, { c: Object.assign({}, SPECS[base].c, c), p: Object.assign({}, SPECS[base].p, p) });
/* 棺材魚（Chaunax）的身形：借 angler 改成大圓頭、尾巴小小的；頭上一根很短的小釣竿（藏在兩眼中間），小小的牙齒，胸鰭垂在下面像腳，滿身小斑點 */
const COFFIN_P = { depth:0.68, wr:1.0, tm:0.3, nose:0.3, up:[[0,0.72],[0.08,0.95],[0.25,1],[0.55,0.68],[1,0.18]], lo:[[0,0.8],[0.12,1],[0.4,0.92],[0.7,0.5],[1,0.18]],
  dorsal:{ s:0.48, e:0.72, h:0.1, shape:'round' }, anal:{ s:0.62, e:0.76, h:0.09, shape:'round' }, pect:{ t:0.42, y:-0.55, size:0.22, shape:'round' }, eye:EYE(0.17, 0.6, 0.032, { ring:true }),
  dots:{ n:34, t0:0.08, t1:0.8, y0:-0.2, y1:0.95, r:0.022, part:'Spots' },
  extra:[{ k:'limb', pts:[{ t:0.1, yn:1 }, { x:0.8, y:0.44, z:0 }, { x:0.84, y:0.4, z:0 }], r0:0.008, r1:0.006, part:'Fins' }, { k:'ellip', c:{ x:0.85, y:0.39, z:0 }, r:[0.022, 0.02, 0.024], part:'Glow' },
    ...Array.from({ length:5 }, (_, i) => ({ k:'cone', sym:true, a:{ x:0.805, y:0.06, z:0.03 + i * 0.03 }, b:{ x:0.805, y:0.0, z:0.032 + i * 0.03 }, r:0.004, n:4, part:'Teeth' }))] };
/* 大鰭魷魚：外套膜小、鰭很大（快跟外套膜一樣長）、8 隻腕和 2 條觸手一樣長、往四周張開 */
const BIGFIN_P = { mantle:0.3, R:0.08, armLen:0.55, tentLen:0.55, spread:0.6, finS:0.12, finW:2.2, spots:12, eye:1.2 };
/* 深海狗母魚（Bathysaurus）：借 barracuda 改成又細又長、頭扁扁寬寬的（像蜥蜴），背鰭一片在身體中間，嘴角拉到眼睛後面，上下兩排針狀尖牙 */
const LIZARD_P = { bl:0.86, depth:0.13, wr:1.0, ped:0.3, cs:-0.2, yc:[[0,-0.1],[0.15,0],[1,0]],
  up:[[0,0.25],[0.08,0.5],[0.3,1],[0.7,0.62],[1,0.25]], lo:[[0,0.35],[0.1,0.8],[0.35,1],[0.7,0.62],[1,0.25]], wd:[[0,0.6],[0.08,1],[0.25,0.9],[0.6,0.55],[1,0.25]],
  pat:[{ k:'band', t0:0.1, t1:1, y0:-0.3, y1:0.4, part:'Mid' }, { k:'line', t0:0.14, t1:1, y:[[0,0.0],[1,0.0]], w:0.06, part:'Stripes' }], dots:[],
  dorsal:[{ s:0.38, e:0.5, h:0.45, shape:'tri', peak:0.3 }], anal:{ s:0.68, e:0.8, h:0.3, shape:'flat' },
  pect:{ t:0.18, y:-0.45, size:0.55 }, pelv:{ t:0.42, size:0.4 }, caudal:{ type:'forked', notch:0.3, hk:1.05 }, eye:EYE(0.1, 0.55, 0.075, { ring:true }),
  extra:[...[0.063, 0.073, 0.083, 0.087, 0.086, 0.085].map((z, i) => ({ k:'cone', sym:true, a:{ t:0.025 + i * 0.022, yn:-0.02, z }, b:{ t:0.027 + i * 0.022, yn:-0.45, z:z * 1.02 }, r:0.004, n:4, part:'Teeth' })),
    ...[0.063, 0.073, 0.083, 0.087, 0.086, 0.085].map((z, i) => ({ k:'cone', sym:true, a:{ t:0.035 + i * 0.022, yn:-0.5, z:z * 0.98 }, b:{ t:0.033 + i * 0.022, yn:-0.12, z }, r:0.0035, n:4, part:'Teeth' }))] };
Object.assign(SPECS, {
  koi_sanke: VAR('koi', { Spots:'#151515' }, { dots:{ n:10, t0:0.15, t1:0.85, y0:0.3, y1:0.95, r:0.025, part:'Spots' } }),
  koi_showa: VAR('koi', { Top:'#1a1a1a', Bottom:'#f2efe8', Accent:'#d8231c', Spots:'#f4f0ea', Fins:'#2a2a2a' }, { cs:0.1, dots:{ n:8, t0:0.2, t1:0.8, y0:0.0, y1:0.6, r:0.05, part:'Spots' } }),
  koi_ogon: VAR('koi', { Top:'#f2c040', Bottom:'#f8d870', Accent:'#f6cc50', Fins:'#f0c048' }, {}, { glow:true }),
  goldfish_ranchu: VAR('goldfish', { Top:'#ff5a1a', Bottom:'#ffd0a0', Accent:'#ff8a50', Fins:'#ff7a3a' }, { dorsal:[], up:[[0,0.4],[0.06,0.95],[0.15,1],[0.42,0.95],[0.7,0.75],[1,0.3]],
    extra:[...SPECS.goldfish.p.extra, ...[0, 1, 2, 3, 4, 5].map(i => ({ k:'ellip', sym:i % 2 === 1, c:{ t:0.03 + (i % 3) * 0.035, yn:0.85 - Math.floor(i / 3) * 0.3, z:0.02 + (i % 2) * 0.04 }, r:[0.035, 0.035, 0.035], part:'Accent', seg:8, rings:5 }))] }),
  goldfish_telescope: VAR('goldfish', { Top:'#1e1e22', Bottom:'#3a3a40', Accent:'#2a2a30', Fins:'#26262c', Eye:'#0a0a0a' }, { eye:{ t:0.12, y:0.25, r:0.16, pop:0.9 } }),
  goldfish_pearl: VAR('goldfish', { Top:'#f8a060', Bottom:'#fff0e0', Accent:'#ffffff', Spots:'#fff4e8', Fins:'#f8b880' }, { depth:0.85, dots:{ n:50, t0:0.15, t1:0.85, y0:-0.8, y1:0.9, r:0.02, part:'Spots' } }),
  clown_black: VAR('clown', { Top:'#1a1a1a', Bottom:'#2a2420', Fins:'#1f1a18', Accent:'#0a0a0a' }, {}),
  catfish_albino: VAR('catfish', { Top:'#f0d8d0', Mid:'#f6e4de', Bottom:'#fff4f0', Spots:'#f8e8e4', Fins:'#ecccc4', Eye:'#d02a3a' }, {}),
  trout_golden: VAR('trout', { Top:'#f0b830', Mid:'#f4cc50', Bottom:'#f8e8b0', Stripes:'#e8a828', Spots:'#e86a3a', Accent:'#f8d870', Fins:'#f0c040', Fins2:'#f0a838' },
    { pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, { k:'line', t0:0.08, t1:1, y:[[0,0.05],[1,0.05]], w:0.1, part:'Spots' }], dots:[] }),
  carp_mirror: VAR('carp', { Mid:'#b89048', Stripes:'#d8b060', Spots:'#e8c878' }, { pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.35, part:'Mid' }],
    dots:[{ n:9, t0:0.2, t1:0.85, y0:0.8, y1:0.92, r:0.045, part:'Spots' }, { n:8, t0:0.2, t1:0.9, y0:-0.02, y1:0.05, r:0.04, part:'Spots', seed:3 }] }),
  crayfish_blue: VAR('crayfish', { Top:'#2a5ec8', Bottom:'#6a9ae8', Stripes:'#1a3a8a', Fins:'#3a6ad0', Claw:'#2f6fe0' }, {}),
  tilapia_red: VAR('tilapia', { Top:'#e8503a', Mid:'#ff7a5a', Bottom:'#ffc8b0', Stripes:'#e86a50', Fins:'#f06a50' }, {}),
  // 赤紅霸王鯊：礁岩鯊的變種（全伺服器只有一公一母，會繁殖）；深紅身體、背上黑色虎紋、更高更尖的背鰭、黃眼睛
  shark_red: VAR('shark', { Top:'#8e1016', Mid:'#c8161c', Bottom:'#e9d9c8', Accent:'#2a0406', Gill:'#3a0408', Fins:'#8a0f14', Stripes:'#1e0204', Eye:'#f2c230' }, {
    depth:0.2, pat:[{ k:'band', t0:0.2, t1:0.85, y0:-0.4, y1:-0.05, part:'Mid' }, { k:'bars', bars:BARS(6, 0.25, 0.64, 0.032, 0.15, 1.2), part:'Stripes' }, GILLS(0.17)],
    dorsal:[{ s:0.31, e:0.47, h:0.95, shape:'falcate', sweep:0.7 }, { s:0.75, e:0.79, h:0.3 }, { s:0.39, e:0.425, h:0.98, shape:'falcate', sweep:0.75, part:'Accent', inset:0 }],
    pect:{ t:0.26, y:-0.7, size:1.25, shape:'tri', ang:-0.6, out:0.65, w:0.42 }, caudal:{ type:'hetero', hk:1.9 } }),
  scat_red: VAR('scat', { Top:'#a8402a', Mid:'#e0703a', Bottom:'#f0c8a0', Fins:'#c8502e' }, {}),
  mudskipper_albino: VAR('mudskipper', { Top:'#f0d4c8', Mid:'#f6e2da', Bottom:'#fff4ee', Spots:'#e8c4b8', Fins:'#ecc8bc', Fins2:'#f0b0b0', Eye:'#d02a3a' }, {}),
  fiddler_blue: VAR('fiddler', { Top:'#2a6ad8', Spots:'#8ac0f0', Fins:'#3a5a9a', Claw:'#f4f0e8' }, {}),
  // 城市水圳的變種（都是真的有的色型）
  mosquitofish_gold: VAR('mosquitofish', { Top:'#e8a040', Mid:'#f4c060', Bottom:'#fbe8c0', Spots:'#c87020', Accent:'#b86020', Fins:'#f4c880' }, {}),
  pleco_albino: VAR('pleco', { Top:'#f0d890', Mid:'#f6e4a8', Bottom:'#fff4d8', Spots:'#fff8e8', Fins:'#f0dca0', Accent:'#e8c880', Eye:'#d02a3a' }, {}),
  giantsnake_red: VAR('giantsnake', { Top:'#c8401e', Mid:'#f07a30', Bottom:'#f8d8b0', Spots:'#f8a050', Accent:'#1a1210', Fins:'#d8602a' }, {}, { glow:true }),
  clarias_albino: VAR('clarias', { Top:'#f0d8cc', Mid:'#f6e6dc', Bottom:'#fff6f0', Spots:'#ecd0c4', Fins:'#ecccc0', Eye:'#d02a3a' }, {}),
  arowana_red: VAR('arowana', { Top:'#8a2420', Mid:'#d8302a', Bottom:'#f06a50', Stripes:'#b8241e', Fins:'#a8201a' }, {}, { glow:true }),
});

/* ---------------- 珊瑚礁群島（參考小琉球、澎湖石滬；2026-11-04）：外形從相近的魚改 ---------------- */
Object.assign(SPECS, {
  // 臭肚魚（褐籃子魚）Siganus fuscescens：側扁的橢圓形、小嘴，橄欖褐色帶很多淡色小點，背鰭硬棘有毒；石滬裡最常抓到的魚
  rabbitfish: VAR('scat', { Top:'#5a5a3a', Mid:'#8a8a5e', Bottom:'#d8d4b8', Spots:'#e8e4c8', Fins:'#7a7a52', EyeW:'#d8d0a0' }, { depth:0.5, nose:0.6, dots:{ n:46, t0:0.1, t1:0.9, y0:-0.5, y1:0.9, r:0.016, part:'Spots' }, caudal:{ type:'emarginate', hk:1.15 } }),
  // 白毛（瓜子鱲）Girella punctata：灰綠色、橢圓側扁、嘴很小，每片鱗中間有一個小黑點排成線；磯釣的人最愛的魚
  girella: VAR('blackbream', { Top:'#4e5a52', Mid:'#8e9a90', Bottom:'#d6dcd4', Spots:'#2e3630', Fins:'#5a665e' }, { depth:0.44, nose:0.55, dots:{ n:40, t0:0.15, t1:0.88, y0:-0.4, y1:0.8, r:0.01, part:'Spots' }, caudal:{ type:'emarginate', hk:1.25 } }),
  // 黑毛（黑瓜子鱲）Girella leonina：比白毛黑、比白毛大，鰓蓋邊緣黑黑的；力氣很大，會往礁石洞裡鑽
  blackgirella: VAR('blackbream', { Top:'#1e2422', Mid:'#3a4240', Bottom:'#9aa29e', Fins:'#1a201e', EyeW:'#c8ccc8' }, { depth:0.46, nose:0.55, caudal:{ type:'emarginate', hk:1.3 } }),
  // 青嘴龍占（正龍占）Lethrinus nebulosus：吻部長而尖、頭的輪廓斜斜的，黃灰色、鱗片上有藍色斑，臉頰有藍色線條
  lethrinus: VAR('mangsnapper', { Top:'#8a7a4a', Mid:'#c8b88a', Bottom:'#f0e8d0', Stripes:'#3a8ad8', Fins:'#c8a85a', EyeW:'#e8d8a0' }, { depth:0.34, nose:1.05, pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, { k:'line', t0:0.02, t1:0.16, y:[[0, -0.05], [1, -0.2]], w:0.022, part:'Stripes' }, { k:'line', t0:0.03, t1:0.15, y:[[0, -0.35], [1, -0.45]], w:0.02, part:'Stripes' }], caudal:{ type:'forked', notch:0.3, hk:1.3 } }),
  // 紅甘（杜氏鰤）Seriola dumerili：細長的紡錘形、背是琥珀橄欖色、肚子銀白，眼睛前後有一條深色的斜帶、身體中間一條琥珀色縱帶；深水礁區的大魚
  amberjack: VAR('trevally', { Top:'#6a5a3a', Mid:'#c8b07a', Bottom:'#eeeae0', Accent:'#d8a040', Fins:'#8a7040', EyeW:'#e8d8a8' }, { depth:0.26, nose:0.6, tm:0.32, ped:0.1, pat:[{ k:'band', t0:0, t1:1, y0:-0.4, y1:0.15, part:'Mid' }, { k:'line', t0:0.1, t1:0.95, y:[[0, 0.02], [1, 0.0]], w:0.07, part:'Accent' }], dots:null, pect:{ t:0.27, y:-0.15, size:0.5, shape:'long', ang:-0.2, w:0.3 }, caudal:{ type:'forked', notch:0.2, hk:1.5 } }),
});
Object.assign(SPECS, {
  rabbitfish_gold: VAR('rabbitfish', { Top:'#d8a830', Mid:'#f0c850', Bottom:'#fbe8b0', Spots:'#fff4d0', Fins:'#e8b840' }, {}),
  girella_gold: VAR('girella', { Top:'#c8a040', Mid:'#e8c870', Bottom:'#f8ecc8', Spots:'#a88030', Fins:'#d8b058' }, {}),
  blackgirella_albino: VAR('blackgirella', { Top:'#f0d8d0', Mid:'#f6e6de', Bottom:'#fff6f2', Fins:'#ecd0c8', Eye:'#d02a3a' }, {}),
  lethrinus_red: VAR('lethrinus', { Top:'#b8402a', Mid:'#e87a5a', Bottom:'#f8d8c8', Fins:'#d8604a' }, {}),
  amberjack_gold: VAR('amberjack', { Top:'#c89020', Mid:'#f0c040', Bottom:'#fbeab0', Accent:'#fff0a0', Fins:'#e0a830' }, {}, { glow:true }),
});

/* ---------------- 冰封群島（2026-11-04）：參考北海道阿寒湖（冰上開洞釣公魚）和知床半島（流冰、鄂霍次克海）---------------- */
Object.assign(SPECS, {
  // 西太公魚（ワカサギ，Hypomesus nipponensis）：細長、半透明的銀色小魚，側線一條淡淡的銀帶，有小小的脂鰭
  wakasagi: VAR('ayu', { Top:'#7a8a6a', Mid:'#d8dcd0', Bottom:'#f4f6f2', Accent:'#c8d8e4', Fins:'#d4d8cc', EyeW:'#e8ecf0' }, {
    bl:0.84, depth:0.17, nose:0.85, pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.15, part:'Mid' }, { k:'line', t0:0.15, t1:0.98, y:[[0,0.08],[1,0.04]], w:0.08, part:'Accent' }],
    dorsal:[{ s:0.42, e:0.52, h:0.45, shape:'tri', peak:0.25 }, { s:0.8, e:0.83, h:0.1, shape:'round' }], eye:EYE(0.085, 0.25, 0.11, { ring:true }) }),
  // 姬鱒（ヒメマス，陸封型紅鮭 Oncorhynchus nerka）：背是藍綠色、身體銀亮，阿寒湖是原產地
  himemasu: VAR('salmon', { Top:'#2f5a6a', Mid:'#c8d4d8', Bottom:'#f2f4f2', Spots:'#20303a', Fins:'#8aa0a8', Accent:'#c8d4d8' }, {
    depth:0.26, pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.25, part:'Mid' }], dots:[{ n:10, t0:0.3, t1:0.9, y0:0.5, y1:0.85, r:0.01, part:'Spots' }] }),
  // 白魚（シラウオ，Salangichthys microdon）：全身幾乎透明，看得到一點點骨頭，細細長長
  shirauo: VAR('anchovy', { Top:'#e4ece8', Mid:'#eef4f2', Bottom:'#f8fbfa', Stripes:'#c8d8d4', Fins:'#e8eeec', EyeW:'#d8e4e8' }, { bl:0.88, depth:0.13, nose:1.1 }, { glow:true }),
  // 遠東哲羅魚（イトウ，Parahucho perryi）：北海道的傳說大魚，身體長得像魚雷，背是橄欖褐色、滿是黑色小斑點，繁殖期尾巴和肚子會變紅
  ito: VAR('trout', { Top:'#4a4a34', Mid:'#7a7858', Bottom:'#d8c8a8', Stripes:'#6a6a4a', Spots:'#1d1d18', Accent:'#2a2a20', Fins:'#5a5440', Fins2:'#b8604a' }, {
    bl:0.86, depth:0.2, nose:1.0, pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.2, part:'Mid' }],
    dots:[{ n:40, t0:0.08, t1:0.95, y0:-0.2, y1:0.9, r:0.011, part:'Spots' }, { n:16, t0:0.15, t1:0.9, y0:-0.4, y1:0.1, r:0.009, part:'Accent', seed:5 }] }),
  // 毛鱗魚（カラフトシシャモ，Mallotus villosus）：背是橄欖綠、肚子銀白，鱗片很細
  capelin: VAR('sardine', { Top:'#4a6a4a', Mid:'#c8d4c4', Bottom:'#f2f4ee', Fins:'#a8b8a0' }, { bl:0.84, depth:0.16, nose:0.95, dots:[] }),
  // 太平洋鱈（マダラ，Gadus macrocephalus）：褐色底帶深色斑駁、白色側線、三個背鰭、下巴有一根鬚
  cod: VAR('grouper', { Top:'#6a5a40', Mid:'#9a8a68', Bottom:'#ece6d8', Spots:'#4a3e2c', Fins:'#5e5038', Accent:'#ece6d8', EyeW:'#d8d0b0' }, {
    depth:0.27, nose:0.75, pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.15, part:'Mid' }, { k:'spots', gt:0.08, gy:0.45, r:0.025, ar:6, t0:0.12, t1:0.95, y0:-0.2, y1:0.95, part:'Spots', fill:0.6 }, { k:'line', t0:0.2, t1:0.95, y:[[0,0.35],[0.5,0.25],[1,0.05]], w:0.04, part:'Accent' }],
    dorsal:[{ s:0.3, e:0.42, h:0.42, shape:'round' }, { s:0.46, e:0.62, h:0.34, shape:'round' }, { s:0.66, e:0.82, h:0.3, shape:'round' }], anal:[{ s:0.48, e:0.62, h:0.28, shape:'round' }, { s:0.66, e:0.8, h:0.26, shape:'round' }],
    caudal:{ type:'truncate', hk:1.2 } }),
  // 花羔紅點鮭（オショロコマ，Salvelinus malma）：知床溪流裡的鮭魚，橄欖色的身體上有紅橘色小點
  dolly: VAR('trout', { Top:'#4a5a3a', Mid:'#7a8a5a', Bottom:'#e8d0a8', Stripes:'#5a6a44', Spots:'#e8502a', Accent:'#e8d8a0', Fins:'#5a6a3a', Fins2:'#e8e0d0' }, {
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }], dots:[{ n:26, t0:0.15, t1:0.92, y0:-0.3, y1:0.6, r:0.014, part:'Spots' }, { n:18, t0:0.15, t1:0.9, y0:0.3, y1:0.9, r:0.012, part:'Accent', seed:9 }] }),
  // 遠東多線魚（ホッケ，Pleurogrammus azonus）：灰褐色帶暗色橫紋，身體上有好幾條側線，尾巴分叉
  hokke: VAR('mackerel', { Top:'#5a5a4a', Mid:'#a8a490', Bottom:'#eceae0', Stripes:'#3e3e32', Fins:'#8a8670' }, {
    depth:0.24, nose:0.85, pat:[{ k:'band', t0:0, t1:1, y0:-0.4, y1:0.15, part:'Mid' }, ...Array.from({ length:6 }, (_, i) => ({ k:'ell', t:0.25 + i * 0.11, y:0.25, rt:0.03, ry:0.5, part:'Stripes' }))],
    dorsal:[{ s:0.26, e:0.82, h:0.3, shape:'round' }], anal:{ s:0.52, e:0.82, h:0.25 }, finlets:null }),
});
Object.assign(SPECS, {
  // 太平洋睡鯊（Somniosus pacificus）：住在冰冷深海的巨大鯊魚，動作很慢；深灰褐色、背鰭很小、沒有臀鰭，尾巴上下差不多長
  sleepershark: VAR('shark', { Top:'#3e3a36', Mid:'#4a4642', Bottom:'#6a6660', Accent:'#2a2724', Gill:'#24211e', Fins:'#36322e', Eye:'#2a4a5a' }, {
    bl:0.8, depth:0.22, wr:1.0, tm:0.32, nose:0.55, n:2.4, pat:[GILLS(0.16)],
    dorsal:[{ s:0.42, e:0.5, h:0.25, shape:'round' }, { s:0.66, e:0.72, h:0.2, shape:'round' }], anal:null, caudal:{ type:'hetero', hk:1.3 } }),
});
Object.assign(SPECS, {
  // 變種（很稀有）
  wakasagi_gold: VAR('wakasagi', { Top:'#c8a030', Mid:'#f0d878', Bottom:'#fbf0c8', Accent:'#f8e8a0', Fins:'#e8c860' }, {}),
  himemasu_albino: VAR('himemasu', { Top:'#f0e0dc', Mid:'#f6eeec', Bottom:'#fdf8f6', Spots:'#e8d0cc', Fins:'#f0e0dc', Eye:'#c0303a' }, {}, { glow:true }),
  shirauo_gold: VAR('shirauo', { Top:'#f0d890', Mid:'#f8ecc0', Bottom:'#fdf6e0', Stripes:'#e8c870', Fins:'#f4e4b0' }, {}),
  ito_gold: VAR('ito', { Top:'#b88a30', Mid:'#e0b860', Bottom:'#f4e4c0', Stripes:'#c89a40', Spots:'#7a5a20', Accent:'#a07830', Fins:'#c89a40' }, {}),
  capelin_gold: VAR('capelin', { Top:'#c0a040', Mid:'#ecd890', Bottom:'#faf2d8', Fins:'#e0c870' }, {}),
  cod_albino: VAR('cod', { Top:'#ece2d8', Mid:'#f4ece4', Bottom:'#fcf8f4', Spots:'#e0d0c4', Fins:'#e8dcd0', Eye:'#c0303a' }, {}, { glow:true }),
  dolly_gold: VAR('dolly', { Top:'#b89838', Mid:'#e0c870', Bottom:'#f4e8c8', Stripes:'#c8a848', Spots:'#e8602a', Fins:'#c8a848' }, {}),
  hokke_albino: VAR('hokke', { Top:'#ece6dc', Mid:'#f4f0e8', Bottom:'#fcfaf6', Stripes:'#e0d6c8', Fins:'#e8e0d4', Eye:'#c0303a' }, {}, { glow:true }),
  sleepershark_albino: VAR('sleepershark', { Top:'#e8e0d8', Mid:'#efe8e2', Bottom:'#f8f4f0', Accent:'#d4c4bc', Gill:'#c8a8a0', Fins:'#e0d6cc', Eye:'#c0303a' }, {}, { glow:true }),
});

/* ---------------- 深海浮台（2026-11-05）：參考日本駿河灣的深海釣（深海魚、深海鯊） ---------------- */
Object.assign(SPECS, {
  // 青眼魚（メヒカリ，Chlorophthalmus）：銀灰色的小魚，一雙大大的綠色眼睛會反光
  mehikari: VAR('sardine', { Top:'#5a6a7a', Mid:'#b8c4cc', Bottom:'#eef2f4', Fins:'#9aa8b0', EyeW:'#b8f0a0' }, { depth:0.18, dots:[], eye:EYE(0.09, 0.22, 0.15, { ring:true }) }),
  // 鼠尾鱈（Coryphaenoides）：大頭、身體往後越來越細，尾巴像老鼠尾巴
  rattail: VAR('cod', { Top:'#6a6058', Mid:'#8a8076', Bottom:'#c8bcae', Spots:'#5a5048', Fins:'#5e544c', Accent:'#c8bcae', EyeW:'#c8d0d8' }, { depth:0.3, ped:0.02, tailK:0.3, up:[[0,0.45],[0.12,0.9],[0.25,1],[0.45,0.7],[0.75,0.3],[1,0.04]], lo:[[0,0.4],[0.15,0.9],[0.3,1],[0.5,0.6],[0.8,0.22],[1,0.04]], pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.2, part:'Mid' }], dorsal:[{ s:0.18, e:0.28, h:0.5, shape:'tri', peak:0.3 }, { s:0.32, e:0.98, h:0.07, shape:'flat' }], anal:{ s:0.3, e:0.98, h:0.07, shape:'flat' }, caudal:{ type:'rounded', hk:0.2, len:0.15 }, eye:EYE(0.12, 0.4, 0.11, { ring:true }) }),
  // 赤鯥（ノドグロ，Doederleinia berycoides）：全身紅色，嘴巴裡面是黑的，眼睛很大
  blackthroat: VAR('perch', { Top:'#d8483a', Mid:'#f07a62', Bottom:'#fbd8cc', Stripes:'#e05a48', Fins:'#e86050', Fins2:'#e86050', EyeW:'#e8e8e0' }, { pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }], eye:EYE(0.1, 0.3, 0.13, { ring:true }) }),
  // 水滴魚（Psychrolutes）：在深海裡其實是正常的魚形，拉上來以後鬆鬆垮垮、粉紅色
  blobfish: VAR('puffer', { Top:'#e6a6a4', Mid:'#f2c4bf', Bottom:'#fbe2dc', Spots:'#d99a98', Accent:'#f2c4bf', Fins:'#e2a2a0', Eye:'#2a1c1c', EyeW:'#f3d6d2', Nose:'#ec9e9c' }, { bl:0.84, depth:0.56, wr:1.0, tm:0.42, nose:0.15, ped:0.1, tailK:0.5, cs:0.0, up:[[0,0.22],[0.04,0.66],[0.1,0.9],[0.24,1],[0.46,0.7],[0.74,0.3],[1,0.12]], lo:[[0,0.26],[0.05,0.72],[0.13,0.97],[0.3,0.95],[0.55,0.52],[0.8,0.22],[1,0.12]], pat:[{ k:'band', t0:0, t1:1, y0:-0.9, y1:-0.25, part:'Bottom' }], dots:null, caudal:{ type:'rounded', hk:0.42, len:0.3 }, dorsal:{ s:0.5, e:0.66, h:0.1, shape:'round' }, anal:{ s:0.56, e:0.7, h:0.08, shape:'round' }, pect:{ t:0.3, y:-0.1, size:0.2, shape:'round', w:1.0, out:0.25 }, eye:EYE(0.13, 0.42, 0.05), extra:[{ k:'ellip', c:{ x:0.8, y:-0.04, z:0 }, r:[0.06, 0.07, 0.07], part:'Nose' }] }),   // v258 重畫：在深海裡的樣子（大頭、身體往後變細像蝌蚪、軟軟的粉紅色），鼻子小一點貼在臉上
  // 角高體金眼鯛（Anoplogaster）：黑黑的小魚，嘴巴裡有很長的尖牙
  fangtooth: VAR('angler', { Top:'#7a5c50', Bottom:'#9a7c6c', Fins:'#6a4c40', Teeth:'#f6f2ea', Eye:'#1a1a1a', EyeW:'#a8a8b0' }, { depth:0.55, extra:[...[-1, 1].map(sz => ({ k:'cone', a:{ x:0.82, y:-0.17, z:sz * 0.05 }, b:{ x:0.9, y:0.16, z:sz * 0.05 }, r:0.028, n:5, part:'Teeth' })), ...[-1, 1].map(sz => ({ k:'cone', a:{ x:0.8, y:0.15, z:sz * 0.09 }, b:{ x:0.86, y:-0.08, z:sz * 0.09 }, r:0.022, n:5, part:'Teeth' }))], eye:EYE(0.2, 0.55, 0.04, { ring:true }) }),
  // 歐氏尖吻鮫（ミツクリザメ，Mitsukurina owstoni）：粉紅色、鼻子又長又扁，像外星生物
  goblinshark: VAR('shark', { Top:'#d8a0a0', Mid:'#e0b0b0', Bottom:'#f0d0d0', Accent:'#c89090', Gill:'#a87070', Fins:'#c89898', Eye:'#3a2a2a' }, { nose:1.5 }),
  // 灰六鰓鯊（Hexanchus griseus）：住在深海的大鯊魚，鰓裂有 6 條，眼睛是綠色的
  sixgill: VAR('sleepershark', { Top:'#8e8a80', Mid:'#a6a298', Bottom:'#d0ccc2', Gill:'#4a4840', Fins:'#5e5a52', Eye:'#4a8a5a' }, { pat:[GILLS(0.16, 6)] }),
});
Object.assign(SPECS, {
  mehikari_gold: VAR('mehikari', { Top:'#c8a030', Mid:'#f0d878', Bottom:'#fbf0c8', Fins:'#e8c860' }, {}, { glow:true }),
  rattail_albino: VAR('rattail', { Top:'#e8e0d8', Mid:'#efe8e2', Bottom:'#f8f4f0', Spots:'#d8ccc4', Fins:'#e0d6cc' }, {}),
  blackthroat_gold: VAR('blackthroat', { Top:'#e0a020', Mid:'#f0c850', Bottom:'#fbeab0', Fins:'#e8b030' }, {}, { glow:true }),
  blobfish_albino: VAR('blobfish', { Top:'#f4f0ee', Mid:'#f8f4f2', Bottom:'#fcfaf8', Spots:'#e8e0dc', Fins:'#f0eae6' }, {}),
  // 黑淵裂縫（v237）
  deeplantern: VAR('lantern', { Top:'#1e3550', Mid:'#5a7a98', Bottom:'#b8c8d4', Glow:'#5ce0ff' }, {}),
  deeplantern_albino: VAR('lantern', { Top:'#e4ecf2', Mid:'#eef2f6', Bottom:'#f8fafc', Glow:'#5ce0ff', Fins:'#dce4ea' }, {}),
  vampsquid: VAR('squid', { Top:'#5a1424', Bottom:'#8a2a3a', Spots:'#2a0810', Fins:'#6a1a2a', Arms:'#4a0e1c', Eye:'#e83a3a', EyeW:'#f0c8c8' }, { mantle:0.4, R:0.11, armLen:0.24, tentLen:0.24 }, { glow:true }),
  vampsquid_albino: VAR('squid', { Top:'#f2e4e8', Bottom:'#f8eef0', Spots:'#e0c8d0', Fins:'#f0dee4', Arms:'#ecd8de', Eye:'#d8202a', EyeW:'#f8e8e8' }, { mantle:0.4, R:0.11, armLen:0.24, tentLen:0.24 }, { glow:true }),
  angler_albino: VAR('angler', { Top:'#eeeae6', Bottom:'#f6f2ee', Fins:'#e4ded8', Eye:'#c02a30', EyeW:'#f0e8e8' }, {}),
  // 馬里亞納海溝（v239）：獅子魚＝大頭、身體往後越來越細的蝌蚪形（借鼠尾鱈的身形、半透明粉紅）；鼬鳚＝細長鰻形；端足類＝蝦形；小飛象章魚、游泳海參的 3D 另外做（圖鑑卡片用這裡的）
  marsnail: VAR('rattail', { Top:'#f0c4c8', Mid:'#f6d6d8', Bottom:'#fbe6e6', Spots:'#e8a8b0', Fins:'#f4d0d4', Accent:'#f6d6d8', EyeW:'#e8e0e8' }, {}, { glow:true }),
  marsnail_albino: VAR('rattail', { Top:'#f4f0f0', Mid:'#f8f6f6', Bottom:'#fcfafa', Spots:'#ece6e6', Fins:'#f6f2f2', Accent:'#f8f6f6', EyeW:'#f0ecf0' }, {}, { glow:true }),
  cuskeel: VAR('eel', { Top:'#a8a098', Mid:'#c8c0b8', Bottom:'#e8e2dc', Fins:'#b8b0a8' }, {}),
  cuskeel_albino: VAR('eel', { Top:'#eeeae6', Mid:'#f4f0ec', Bottom:'#faf8f6', Fins:'#f0ece8', Eye:'#c03038' }, {}),
  dumbo: VAR('octopus', { Top:'#f0a8a0', Arms:'#f4bcb4', Bottom:'#fbe0dc', Spots:'#e88a80' }, { armLen:0.45, spots:0 }),
  dumbo_albino: VAR('octopus', { Top:'#f8f0f0', Arms:'#faf4f4', Bottom:'#fdfafa', Spots:'#f0e0e0' }, { armLen:0.45, spots:0 }),
  amphipod: VAR('shrimp', { Top:'#f2e2d6', Bottom:'#faf2ea', Stripes:'#e8cbb8', Fins:'#f0dccc' }, { curl:0.55, rostrum:0.02, ant:0.9, bands:[] }),
  amphipod_albino: VAR('shrimp', { Top:'#ffffff', Bottom:'#ffffff', Stripes:'#f0ecec', Fins:'#faf6f6' }, { curl:0.55, rostrum:0.02, ant:0.9, bands:[] }),
  seacuc: VAR('blobfish', { Top:'#9a4aae', Mid:'#b066c0', Bottom:'#c88ad4', Spots:'#7a2a8e', Accent:'#b066c0', Fins:'#a85ab8', EyeW:'#c88ad4', Nose:'#b066c0' }, {}, { glow:true }),
  seacuc_albino: VAR('blobfish', { Top:'#f0eaf2', Mid:'#f4eff6', Bottom:'#f8f4fa', Spots:'#e4d8e8', Accent:'#f4eff6', Fins:'#f0eaf2', EyeW:'#f4eff6', Nose:'#f0eaf2' }, {}, { glow:true }),
  // 深海生物排隊名單（v240，每週解鎖一種；js/game.js 的 DEEP_Q）
  barreleye: VAR('lantern', {"Top": "#2a2018", "Mid": "#4a3a2a", "Bottom": "#6a5a48", "Glow": "#7aff9a", "Fins": "#3a2e24"}, {}, { glow:true }),
  barreleye_albino: VAR('lantern', {"Top": "#efe8e2", "Mid": "#f4eee8", "Bottom": "#f8f4f0", "Glow": "#ffb0c0", "Fins": "#ebe2da"}, {}, { glow:true }),
  gulper: VAR('eel', {"Top": "#141418", "Mid": "#22222a", "Bottom": "#2e2e36", "Fins": "#18181e"}, {}, { glow:true }),
  gulper_albino: VAR('eel', {"Top": "#e8e6ea", "Mid": "#efedf0", "Bottom": "#f6f4f6", "Fins": "#e2e0e4"}, {}, { glow:true }),
  viperfish: VAR('fangtooth', {"Top": "#1a2a40", "Bottom": "#3a5a7a", "Fins": "#22344a"}, {}, { glow:true }),
  viperfish_albino: VAR('fangtooth', {"Top": "#e4eaf0", "Bottom": "#f2f6fa", "Fins": "#dce4ec"}, {}, { glow:true }),
  dragonfish: VAR('lantern', {"Top": "#0e0e12", "Mid": "#1a1a20", "Bottom": "#24242a", "Glow": "#bfe8ff", "Fins": "#141418"}, {}, { glow:true }),
  dragonfish_albino: VAR('lantern', {"Top": "#ecebef", "Mid": "#f2f1f4", "Bottom": "#f8f7f9", "Glow": "#8ad8ff", "Fins": "#e4e3e8"}, {}, { glow:true }),
  hatchetfish: VAR('pomfret', {"Top": "#9aa6b2", "Bottom": "#e8eef4", "Fins": "#c8d0d8"}, {}, { glow:true }),
  hatchetfish_albino: VAR('pomfret', {"Top": "#f4f2f2", "Bottom": "#fcfbfb", "Fins": "#f0eded"}, {}, { glow:true }),
  tripodfish: VAR('rattail', {"Top": "#5a5650", "Mid": "#7a756e", "Bottom": "#a8a29a", "Fins": "#4a4640"}, {}, { glow:true }),
  tripodfish_albino: VAR('rattail', {"Top": "#ece8e4", "Mid": "#f2efec", "Bottom": "#f8f6f4", "Fins": "#e6e2de"}, {}, { glow:true }),
  swallower: VAR('angler', {"Top": "#141414", "Bottom": "#2a2a2a", "Fins": "#101010"}, {}, { glow:true }),
  swallower_albino: VAR('angler', {"Top": "#efeceb", "Bottom": "#f6f4f3", "Fins": "#e8e5e4"}, {}, { glow:true }),
  chimaera: VAR('rattail', {"Top": "#8a8e98", "Mid": "#b0b4bc", "Bottom": "#dde0e4", "Fins": "#7a7e88"}, {}, { glow:true }),
  chimaera_albino: VAR('rattail', {"Top": "#f0eef0", "Mid": "#f6f4f6", "Bottom": "#fcfbfc", "Fins": "#e8e6e8"}, {}, { glow:true }),
  hagfish: VAR('eel', {"Top": "#8a6a6a", "Mid": "#a88888", "Bottom": "#d0b8b8", "Fins": "#7a5a5a"}, {}, { glow:true }),
  hagfish_albino: VAR('eel', {"Top": "#f4ecec", "Mid": "#f8f2f2", "Bottom": "#fcf8f8", "Fins": "#eee4e4"}, {}, { glow:true }),
  isopod: VAR('whiteshrimp', {"Top": "#b8aab0", "Bottom": "#d8ccd0", "Fins": "#a89aa0"}, {"curl": 0}, { glow:true }),
  isopod_albino: VAR('whiteshrimp', {"Top": "#f6f2f4", "Bottom": "#fcfafb", "Fins": "#eee8ea"}, {"curl": 0}, { glow:true }),
  redshrimp: VAR('shrimp', {"Top": "#c81e28", "Bottom": "#e8505a", "Stripes": "#8a0a12", "Fins": "#d8343e"}, {}, { glow:true }),
  redshrimp_albino: VAR('shrimp', {"Top": "#f8eeee", "Bottom": "#fdf8f8", "Stripes": "#efdcdc", "Fins": "#f6e8e8"}, {}, { glow:true }),
  frilledshark: VAR('eel', {"Top": "#5a4a3a", "Mid": "#7a6a58", "Bottom": "#a89888", "Fins": "#4a3a2e"}, {}, { glow:true }),
  frilledshark_albino: VAR('eel', {"Top": "#f2ece6", "Mid": "#f6f2ee", "Bottom": "#faf8f6", "Fins": "#ebe4dc"}, {}, { glow:true }),
  // v242 深海生物的螢光變種＋真實顏色變種
  barreleye_glow: VAR('lantern', {"Top": "#101820", "Mid": "#18303a", "Bottom": "#2a8a78", "Glow": "#b0ffe0", "Fins": "#5af0d0"}, {}, { glow:true, glowParts:["Glow", "Fins"] }),
  gulper_glow: VAR('eel', {"Top": "#0a0a14", "Mid": "#141428", "Bottom": "#ff5ad8", "Fins": "#ff8ae8"}, {}, { glow:true, glowParts:["Bottom", "Fins"] }),
  viperfish_glow: VAR('fangtooth', {"Top": "#0a1428", "Bottom": "#4ac8ff", "Fins": "#8ae0ff"}, {}, { glow:true, glowParts:["Bottom", "Fins"] }),
  dragonfish_glow: VAR('lantern', {"Top": "#08080c", "Mid": "#14141c", "Bottom": "#2a1a3a", "Glow": "#d070ff", "Fins": "#a050ff"}, {}, { glow:true, glowParts:["Glow", "Fins"] }),
  hatchetfish_glow: VAR('pomfret', {"Top": "#3a4a8a", "Bottom": "#9ad8ff", "Fins": "#c0f0ff"}, {}, { glow:true, glowParts:["Bottom", "Fins"] }),
  tripodfish_glow: VAR('rattail', {"Top": "#2a2620", "Mid": "#3a352e", "Bottom": "#5a5040", "Fins": "#ffd36a"}, {}, { glow:true, glowParts:["Fins"] }),
  swallower_glow: VAR('angler', {"Top": "#0e0e10", "Bottom": "#3aff9a", "Fins": "#2ad88a", "Glow": "#a0ffd0"}, {}, { glow:true, glowParts:["Bottom", "Glow", "Fins"] }),
  chimaera_glow: VAR('rattail', {"Top": "#2a3a5a", "Mid": "#4a6a9a", "Bottom": "#8ab0d0", "Fins": "#60d8ff"}, {}, { glow:true, glowParts:["Fins"] }),
  hagfish_glow: VAR('eel', {"Top": "#4a2a3a", "Mid": "#6a3a50", "Bottom": "#ff9ac0", "Fins": "#ffb0d0"}, {}, { glow:true, glowParts:["Bottom", "Fins"] }),
  isopod_glow: VAR('whiteshrimp', {"Top": "#3a3060", "Bottom": "#8a7aff", "Fins": "#b0a0ff"}, {"curl": 0}, { glow:true, glowParts:["Bottom", "Fins"] }),
  redshrimp_glow: VAR('shrimp', {"Top": "#8a0a18", "Bottom": "#c83040", "Stripes": "#5ad8ff", "Fins": "#7ae8ff"}, {}, { glow:true, glowParts:["Stripes", "Fins"] }),
  frilledshark_glow: VAR('eel', {"Top": "#2a2018", "Mid": "#3a2e22", "Bottom": "#ffb04a", "Fins": "#ffc870"}, {}, { glow:true, glowParts:["Bottom", "Fins"] }),
  dragonfish_red: VAR('lantern', {"Top": "#0a0606", "Mid": "#1a0e0e", "Bottom": "#2a1414", "Glow": "#ff2a2a", "Fins": "#200c0c"}, {}, { glow:true }),
  chimaera_spot: VAR('rattail', {"Top": "#6a4a30", "Mid": "#9a7a5a", "Bottom": "#e0d8cc", "Fins": "#5a3e28", "Spots": "#f6f2ea"}, { dots:{ n:26, t0:0.12, t1:0.75, y0:-0.3, y1:0.9, r:0.025, part:'Spots' } }, { glow:true }),
  frilledshark_af: VAR('eel', {"Top": "#7a7268", "Mid": "#958c80", "Bottom": "#c8c0b4", "Fins": "#6a6258"}, {}, { glow:true }),
  // 每週新增：雪人蟹（Kiwa hirsuta），毛用 Spots 的刺表示
  yeticrab: VAR('kingcrab', { Top:'#e6dfd0', Bottom:'#f2ede2', Spots:'#e0c878', Fins:'#ddd4c2', Claw:'#ebe3d2', Eye:'#c8c0b0' }, { claw:{ size:1.15, right:1.1 }, spikes:{ n:90, h:0.06, r:0.012, part:'Spots' } }, { glow:true }),
  yeticrab_albino: VAR('kingcrab', { Top:'#f6f3f0', Bottom:'#fcfaf8', Spots:'#f8eeee', Fins:'#f2eeea', Claw:'#f8f4f0', Eye:'#e8b8c0' }, { claw:{ size:1.15, right:1.1 }, spikes:{ n:90, h:0.06, r:0.012, part:'Spots' } }, { glow:true }),
  yeticrab_glow: VAR('kingcrab', { Top:'#1a2a2a', Bottom:'#2a3a3a', Spots:'#7affc8', Fins:'#3a6a5a', Claw:'#2a4a44', Eye:'#7affc8' }, { claw:{ size:1.15, right:1.1 }, spikes:{ n:90, h:0.06, r:0.012, part:'Spots' } }, { glow:true, glowParts:['Spots', 'Eye'] }),
  yeticrab_dance: VAR('kingcrab', { Top:'#efe2cc', Bottom:'#f6eee0', Spots:'#d8a060', Fins:'#e2d2b8', Claw:'#ecdcc2', Eye:'#c8b8a0' }, { claw:{ size:1.15, right:1.1 }, spikes:{ n:90, h:0.06, r:0.012, part:'Spots' } }, { glow:true }),
  // 每週新增：線鰻（Nemichthys scolopaceus），細長身體＋往外彎的鳥嘴（用兩根 limb 當上下顎）
  snipeeel: VAR('eel', { Top:'#5a4a3c', Mid:'#7a6854', Bottom:'#3a2e26', Fins:'#4a3c30' }, { depth:0.045, extra:[{ k:'limb', pts:[{ t:0, yn:0.25 }, { x:0.86, y:0.012, z:0 }, { x:0.93, y:0.035, z:0 }], r0:0.006, r1:0.002, part:'Fins' }, { k:'limb', pts:[{ t:0, yn:-0.25 }, { x:0.86, y:-0.014, z:0 }, { x:0.92, y:-0.04, z:0 }], r0:0.006, r1:0.002, part:'Fins' }] }, { glow:true }),
  snipeeel_albino: VAR('eel', { Top:'#f2eeea', Mid:'#f6f2ee', Bottom:'#faf6f4', Fins:'#ece6e2', Eye:'#d07080' }, { depth:0.045, extra:[{ k:'limb', pts:[{ t:0, yn:0.25 }, { x:0.86, y:0.012, z:0 }, { x:0.93, y:0.035, z:0 }], r0:0.006, r1:0.002, part:'Fins' }, { k:'limb', pts:[{ t:0, yn:-0.25 }, { x:0.86, y:-0.014, z:0 }, { x:0.92, y:-0.04, z:0 }], r0:0.006, r1:0.002, part:'Fins' }] }, { glow:true }),
  snipeeel_glow: VAR('eel', { Top:'#0a141a', Mid:'#12222a', Bottom:'#5af0ff', Fins:'#8af8ff' }, { depth:0.045, extra:[{ k:'limb', pts:[{ t:0, yn:0.25 }, { x:0.86, y:0.012, z:0 }, { x:0.93, y:0.035, z:0 }], r0:0.006, r1:0.002, part:'Fins' }, { k:'limb', pts:[{ t:0, yn:-0.25 }, { x:0.86, y:-0.014, z:0 }, { x:0.92, y:-0.04, z:0 }], r0:0.006, r1:0.002, part:'Fins' }] }, { glow:true, glowParts:['Bottom', 'Fins'] }),
  snipeeel_black: VAR('eel', { Top:'#1e1816', Mid:'#2a2220', Bottom:'#141010', Fins:'#1a1412' }, { depth:0.045, extra:[{ k:'limb', pts:[{ t:0, yn:0.25 }, { x:0.86, y:0.012, z:0 }, { x:0.93, y:0.035, z:0 }], r0:0.006, r1:0.002, part:'Fins' }, { k:'limb', pts:[{ t:0, yn:-0.25 }, { x:0.86, y:-0.014, z:0 }, { x:0.92, y:-0.04, z:0 }], r0:0.006, r1:0.002, part:'Fins' }] }, { glow:true }),
  // 每週新增：玻璃章魚（Vitreledonella richardi），幾乎透明的淡色章魚，借 octopus 的身形
  glassocto: VAR('octopus', { Top:'#dce8ec', Arms:'#e4eef0', Bottom:'#eef4f6', Spots:'#c8a868', Eye:'#2a2a30', EyeW:'#c8d0d8' }, { armLen:0.6, spots:0 }, { glow:true }),
  glassocto_albino: VAR('octopus', { Top:'#f6f2f2', Arms:'#f8f6f6', Bottom:'#fcfafa', Spots:'#f0e4e4', Eye:'#d07080', EyeW:'#f4e8ea' }, { armLen:0.6, spots:0 }, { glow:true }),
  glassocto_glow: VAR('octopus', { Top:'#16122a', Arms:'#b08aff', Bottom:'#221a3a', Spots:'#2a2040', Eye:'#d0b8ff', EyeW:'#e8dcff' }, { armLen:0.6, spots:0 }, { glow:true, glowParts:['Arms', 'Eye'] }),
  // 草莓魷魚（Histioteuthis heteropsis）：紫紅色、滿身發光點，左眼大右眼小
  cockeyed: VAR('squid', { Top:'#9a1a3a', Bottom:'#c84a64', Spots:'#f0e0e8', Fins:'#a82a48', Arms:'#8a1632', Eye:'#e8c030', EyeW:'#f4e0a0' }, { mantle:0.42, R:0.1, armLen:0.26, tentLen:0.42, finS:0.55, finW:1.2, spots:70, eye:1.5 }, { glow:true }),
  cockeyed_albino: VAR('squid', { Top:'#f4e8ec', Bottom:'#f8f0f2', Spots:'#fcf6f8', Fins:'#f0e2e6', Arms:'#efe0e4', Eye:'#d07080', EyeW:'#f6e4e8' }, { mantle:0.42, R:0.1, armLen:0.26, tentLen:0.42, finS:0.55, finW:1.2, spots:70, eye:1.5 }, { glow:true }),
  cockeyed_glow: VAR('squid', { Top:'#1a0e1e', Bottom:'#2a1630', Spots:'#5ab8ff', Fins:'#24142a', Arms:'#1e1024', Eye:'#9ad8ff', EyeW:'#d0ecff' }, { mantle:0.42, R:0.1, armLen:0.26, tentLen:0.42, finS:0.55, finW:1.2, spots:70, eye:1.5 }, { glow:true, glowParts:['Spots', 'Eye'] }),
  cockeyed_web: VAR('squid', { Top:'#5a1430', Bottom:'#7a2444', Spots:'#e8d0dc', Fins:'#4a0e26', Arms:'#4a0e26', Eye:'#e8c030', EyeW:'#f4e0a0' }, { mantle:0.4, R:0.11, armLen:0.34, tentLen:0.38, finS:0.55, finW:1.3, spots:60, eye:1.5 }, { glow:true }),
  // 每週新增：棺材魚（Chaunax endeavouri）粉紅身體＋黃色斑點；藍色海蟾魚（Chaunacops coloratus 的小時候）
  coffinfish: VAR('angler', { Top:'#e07a78', Bottom:'#f4b8a8', Fins:'#e8908a', Spots:'#e8d060', Glow:'#a8c870', Teeth:'#f6e8e0', Eye:'#1a1414', EyeW:'#e8d8b0' }, COFFIN_P, { glow:true, glowParts:[] }),
  coffinfish_albino: VAR('angler', { Top:'#f6eeec', Bottom:'#fcf6f4', Fins:'#f2e6e4', Spots:'#f4ecd2', Glow:'#f4e0e4', Teeth:'#fcf8f6', Eye:'#d07080', EyeW:'#f6e8ea' }, COFFIN_P, { glow:true, glowParts:[] }),
  coffinfish_glow: VAR('angler', { Top:'#1e1418', Bottom:'#2e2024', Fins:'#2a1c20', Spots:'#c8ff5a', Glow:'#e0ff90', Teeth:'#3a2c30', Eye:'#c8ff5a', EyeW:'#e8ffc0' }, COFFIN_P, { glow:true, glowParts:['Spots', 'Glow'] }),
  coffinfish_blue: VAR('angler', { Top:'#2a5ac0', Bottom:'#6a9ae8', Fins:'#3a6ad0', Spots:'#8ab8f4', Glow:'#a8d0ff', Teeth:'#d8e4f4', Eye:'#101420', EyeW:'#c8d8f0' }, Object.assign({}, COFFIN_P, { dots:{ n:16, t0:0.1, t1:0.75, y0:0.1, y1:0.95, r:0.015, part:'Spots' } }), { glow:true, glowParts:[] }),
  // 每週新增：大鰭魷魚（Magnapinna），大大的半透明鰭＋十隻一樣長、細細白白的長腳
  bigfin: VAR('squid', { Top:'#d8a890', Bottom:'#ecd0c0', Spots:'#c08a74', Fins:'#f0dcd0', Arms:'#f4ece6', Eye:'#141010', EyeW:'#d8c0b0' }, BIGFIN_P, { glow:true }),
  bigfin_albino: VAR('squid', { Top:'#f6f0ee', Bottom:'#fcf8f6', Spots:'#f0e4e2', Fins:'#faf6f4', Arms:'#fcfafa', Eye:'#d07080', EyeW:'#f6e8ea' }, BIGFIN_P, { glow:true }),
  bigfin_glow: VAR('squid', { Top:'#1a1020', Bottom:'#2a1a30', Spots:'#24162a', Fins:'#ff7ad8', Arms:'#ff9ae4', Eye:'#ffb8ec', EyeW:'#ffe0f6' }, BIGFIN_P, { glow:true, glowParts:['Fins', 'Arms'] }),
  // 每週新增：深海狗母魚（Bathysaurus ferox），扁扁的蜥蜴頭、大嘴、閉著嘴也看得到的針狀尖牙；鰭幾乎是黑的，肚子比背更黑
  lizardfish: VAR('barracuda', { Top:'#6e665c', Mid:'#7c7468', Bottom:'#2e2a28', Stripes:'#4a443e', Spots:'#4a443e', Fins:'#1e1c1c', Teeth:'#f2eee4', Mouth:'#101010', Eye:'#0c0c0c', EyeW:'#3a3a3a' }, LIZARD_P, { glow:true }),
  lizardfish_albino: VAR('barracuda', { Top:'#f4f0ec', Mid:'#f8f4f0', Bottom:'#fcf8f6', Stripes:'#ece4dc', Spots:'#ece4dc', Fins:'#f2e8dc', Teeth:'#fcfaf6', Mouth:'#e8b8c0', Eye:'#d07080', EyeW:'#f6e8ea' }, LIZARD_P, { glow:true, glowParts:[] }),
  lizardfish_glow: VAR('barracuda', { Top:'#16141a', Mid:'#1c1a22', Bottom:'#100e14', Stripes:'#3affc8', Spots:'#3affc8', Fins:'#1a1820', Teeth:'#9affe8', Mouth:'#0a0a0e', Eye:'#3affc8', EyeW:'#c0fff0' }, LIZARD_P, { glow:true, glowParts:['Stripes', 'Teeth'] }),
  lizardfish_high: VAR('barracuda', { Top:'#e0dcd6', Mid:'#ebe7e1', Bottom:'#f2eee8', Stripes:'#d0c8be', Spots:'#d0c8be', Fins:'#c8c2ba', Teeth:'#f6f4ee', Mouth:'#1a1416', Eye:'#141414', EyeW:'#5a5a5a' }, Object.assign({}, LIZARD_P, { dorsal:[{ s:0.36, e:0.5, h:0.75, shape:'tri', peak:0.35 }, { s:0.8, e:0.85, h:0.22, shape:'round' }] }), { glow:true, glowParts:[] }),
  fangtooth_gold: VAR('fangtooth', { Top:'#a07820', Mid:'#c89830', Bottom:'#e8c860', Spots:'#806010', Fins:'#a07820' }, {}, { glow:true }),
  goblinshark_albino: VAR('goblinshark', { Top:'#f4ecec', Mid:'#f8f0f0', Bottom:'#fcf8f8', Accent:'#e8d8d8', Gill:'#d8c0c0', Fins:'#f0e4e4', Eye:'#c0303a' }, {}, { glow:true }),
  sixgill_albino: VAR('sixgill', { Top:'#ece8e0', Mid:'#f0ece6', Bottom:'#f8f6f2', Gill:'#d0c8c0', Eye:'#c0303a' }, {}, { glow:true }),
});

/* ---------------- 遠洋神秘島（2026-11-05）：參考厄瓜多的加拉巴哥群島（火山島、寒暖流交會） ---------------- */
Object.assign(SPECS, {
  // 克里奧鮨（Paranthias colonus）：橘紅色的魚，背上有一排白點，成群在礁岩邊游
  creolefish: VAR('grunt', { Top:'#c85a48', Mid:'#e88068', Bottom:'#f8c8b0', Stripes:'#e88068', Fins:'#d86048', Accent:'#ffffff' }, { pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, ...[0.36, 0.5, 0.64].map(t => ({ k:'ell', t, y:0.78, rt:0.025, ry:0.09, part:'Accent' }))] }),
  // 黃尾刺尾鯛（Prionurus laticlavius）：灰色的身體、尾巴根部是鮮黃色，成群在淺海吃藻類
  razorsurgeon: VAR('bluetang', { Top:'#828690', Bottom:'#9a9ea6', Accent:'#60646c', Fins:'#747882', Fins2:'#f4d840' }, { pat:[{ k:'band', t0:0.86, t1:1.01, y0:-2, y1:2, part:'Fins2' }, ...[0.82, 0.86, 0.9].map(t => ({ k:'ell', t, y:0, rt:0.012, ry:0.06, part:'Accent' }))], pect:{ t:0.32, y:-0.1, size:0.45, part:'Fins' }, caudal:{ type:'emarginate', hk:1.05, part:'Fins' } }),
  // 角蝶魚（Zanclus cornutus）：黑白黃三色的寬條紋，背鰭拉成一條長長的絲
  idol: VAR('butterfly', { Top:'#f6f6f0', Bottom:'#f8f6f0', Mid:'#f2d23a', Stripes:'#151515', Accent:'#151515', Fins:'#151515', Fil:'#f6f6f0' }, { pat:[{ k:'band', t0:0.14, t1:0.3, y0:-2, y1:2, part:'Accent' }, { k:'band', t0:0.55, t1:0.78, y0:-2, y1:2, part:'Accent' }, { k:'ell', t:0.86, y:0.2, rt:0.06, ry:0.35, part:'Mid' }, { k:'ell', t:0.06, y:-0.2, rt:0.03, ry:0.2, part:'Mid' }], extra:[{ k:'limb', pts:[{ t:0.4, yn:1.0, dy:0.1 }, { x:0.0, y:1.1, z:0 }, { x:-0.5, y:1.0, z:0 }], r0:0.012, r1:0.004, n:5, part:'Fil' }], caudal:{ type:'truncate', hk:0.6, len:0.8, part:'Accent' } }),
  // 紅唇蝙蝠魚（Ogcocephalus darwini）：用胸鰭在海底「走路」，嘴唇是鮮紅色的
  batfish: VAR('angler', { Top:'#9a8a6a', Bottom:'#e8dcc8', Fins:'#8a7a5a', Eye:'#15181c', EyeW:'#e8e0c8', Lip:'#e8302a' }, { depth:0.42, wr:1.25, extra:[{ k:'ellip', c:{ x:0.83, y:-0.02, z:0 }, r:[0.025, 0.035, 0.09], part:'Lip' }], eye:EYE(0.2, 0.55, 0.05, { ring:true }) }),
  // 加拉巴哥鯊（Carcharhinus galapagensis）：灰褐色、肚子白的大鯊魚，住在遠洋小島周圍
  galapagosshark: VAR('shark', { Top:'#9a9488', Mid:'#b6b0a4', Bottom:'#f4f2ec', Fins:'#8a8478' }, {}),
});
Object.assign(SPECS, {
  creolefish_gold: VAR('creolefish', { Top:'#e0a020', Mid:'#f0c850', Bottom:'#fbeab0', Fins:'#e8b030' }, {}, { glow:true }),
  razorsurgeon_albino: VAR('razorsurgeon', { Top:'#eceae6', Mid:'#f0eeea', Bottom:'#f8f6f4', Fins:'#e0dcd8' }, {}),
  idol_gold: VAR('idol', { Top:'#f8d020', Mid:'#fbe890', Stripes:'#c89020', Fins:'#c89020' }, {}, { glow:true }),
  batfish_albino: VAR('batfish', { Top:'#f0ebe4', Mid:'#f4f0ea', Bottom:'#faf8f4', Fins:'#ece6de' }, {}),
  galapagosshark_albino: VAR('galapagosshark', { Top:'#ece8e2', Mid:'#f0ece6', Bottom:'#f8f6f2', Fins:'#e4e0d8', Eye:'#c0303a' }, {}, { glow:true }),
});

Object.assign(SPECS, {
  // 姥鯊（Cetorhinus maximus，2026-11-04）：世界第二大的魚。灰褐色、吻端尖尖往前凸、超大的嘴、
  // 五條幾乎繞頭一圈的超長鰓裂，背鰭高大呈三角形，尾巴像新月。張著大嘴慢慢游、濾食浮游生物。
  baskingshark: VAR('shark', { Top:'#5f5b52', Mid:'#77716a', Bottom:'#b4aea2', Accent:'#3c3832', Gill:'#2e2a25', Fins:'#57524a', Eye:'#15181c' }, {
    bl:0.8, depth:0.2, wr:0.9, tm:0.3, nose:0.7, n:2.2, ns:64, pat:[{ k:'band', t0:0.18, t1:0.85, y0:-0.45, y1:-0.15, part:'Mid' }, { k:'bars', bars: Array.from({ length: 5 }, (_, i) => [0.135 + i * 0.036, 0.135 + i * 0.036 + 0.016, -0.8 + i * 0.03, 0.76 - i * 0.05]), part:'Gill' }],
    dorsal:[{ s:0.36, e:0.52, h:0.8, shape:'tri', sweep:0.35 }, { s:0.76, e:0.79, h:0.18 }], anal:{ s:0.78, e:0.81, h:0.16 },
    caudal:{ type:'lunate', hk:2.0 } }, { move:'vert' }),
  // 大白鯊（Carcharodon carcharias）：背是石板灰、肚子雪白，兩種顏色在身體側面分得很清楚；
  // 吻端圓錐形、黑眼睛、身體粗壯像魚雷，尾巴上下幾乎一樣長（新月形）。
  greatwhite: VAR('shark', { Top:'#6c7480', Mid:'#7c848e', Bottom:'#fafaf6', Accent:'#2a2e33', Gill:'#4a5058', Fins:'#5f6772', Eye:'#050608' }, {
    bl:0.8, depth:0.22, wr:0.85, tm:0.33, nose:0.9, n:2.0, pat:[{ k:'band', t0:0.05, t1:0.92, y0:-0.2, y1:-0.02, part:'Mid' }, GILLS(0.17)],
    dorsal:[{ s:0.34, e:0.48, h:0.78, shape:'tri', sweep:0.4 }, { s:0.76, e:0.79, h:0.16 }], anal:{ s:0.78, e:0.8, h:0.14 },
    caudal:{ type:'lunate', hk:1.9 } }),
});
Object.assign(SPECS, {
  // 變種（很稀有）：白化姥鯊、白化大白鯊（白中帶粉、紅眼睛）。白化在好幾種鯊魚身上都有報告
  baskingshark_albino: VAR('baskingshark', { Top:'#ece4da', Mid:'#f2ece4', Bottom:'#fbf7f2', Accent:'#d8c8bc', Gill:'#c8a8a0', Fins:'#e6dcd0', Eye:'#c0303a' }, {}, { glow:true }),
  greatwhite_albino: VAR('greatwhite', { Top:'#eee6de', Mid:'#f4eee8', Bottom:'#fdfaf6', Accent:'#d8c4bc', Gill:'#d4aaa2', Fins:'#e8ded4', Eye:'#c0303a' }, {}, { glow:true }),
  // 藍鯨（v227）：座頭鯨的身體拉長變細、頭扁平，藍灰色帶淡斑；白化版全身雪白
  bluewhale: VAR('whale', { Top:'#4d6f93', Bottom:'#a9bccf', Accent:'#8fa9c2', Gill:'#6f88a3', Fins:'#4d6f93', Eye:'#15181c' }, { bl:0.95, depth:0.17 }),
  bluewhale_albino: VAR('whale', { Top:'#e6ecf2', Bottom:'#f6f8fb', Accent:'#d8e0e8', Gill:'#cdd6e0', Fins:'#e6ecf2', Eye:'#c0303a' }, { bl:0.95, depth:0.17 }, { glow:true }),
});

Object.assign(SPECS, {
  // 白化赤紅霸王鯊：紅鯊繁殖時極少數會生出來的白化個體（粉白色、紅眼睛，背上的虎紋變成淡淡的粉紅）
  shark_red_albino: VAR('shark_red', { Top:'#f2dcd6', Mid:'#f8e8e2', Bottom:'#fff6f2', Accent:'#e8b8b0', Gill:'#d89a94', Fins:'#ecc8c0', Stripes:'#e0a8a0', Eye:'#d0202a' }, {}, { glow:true }),
});

/* ---------------- 孔雀魚（Poecilia reticulata；2026-11-04）：公魚尾巴又大又花，母魚灰灰的、尾巴小；玩家可以配種，尾巴顏色和形狀會遺傳 ----------------
   尾巴（Tail）和背鰭（Tail2）的顏色在遊戲裡依每一條魚的基因換；這裡的顏色只是預設。gpy_s / gpy_o 是劍尾、圓尾的形狀（不是另一種魚） */
const GPY = (caudal, dorsal) => ({ c:{ Top:'#7a8a7a', Mid:'#b8c0b0', Bottom:'#eeeee4', Tail:'#e8402a', Tail2:'#2f7ae8', Fins:'#c8d0c0', Eye:'#15181c', EyeW:'#e0e8e0' }, p:{
  bl:0.66, depth:0.24, wr:0.55, tm:0.38, nose:0.6, ped:0.3, tailK:0.9, cs:0.3, yc:[[0,0.1],[0.2,0],[1,0]], up:[[0,0.4],[0.15,0.75],[0.4,1],[0.6,0.95],[1,0.45]], lo:[[0,0.35],[0.15,0.8],[0.35,1.1],[0.55,1],[0.8,0.6],[1,0.45]],
  pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.35, part:'Mid' }, { k:'ell', t:0.72, y:0.2, rt:0.12, ry:0.5, part:'Tail2' }],
  dorsal:dorsal, anal:{ s:0.55, e:0.66, h:0.28 }, pect:{ t:0.22, y:0.0, size:0.32 }, pelv:{ t:0.4, size:0.2 },
  caudal:caudal, eye:EYE(0.1, 0.4, 0.13, { ring:true }) } });
Object.assign(SPECS, {
  guppy: GPY({ type:'truncate', hk:2.6, len:1.35, part:'Tail' }, { s:0.5, e:0.72, h:0.55, shape:'flat', sweep:0.5, part:'Tail2' }),   /* 三角扇尾 */
  gpy_s: GPY({ type:'forked', notch:0.18, hk:1.7, len:1.45, part:'Tail' }, { s:0.52, e:0.66, h:0.4, part:'Tail2' }),                 /* 雙劍尾 */
  gpy_o: GPY({ type:'rounded', hk:1.9, len:0.95, part:'Tail' }, { s:0.52, e:0.64, h:0.32, part:'Tail2' }),                           /* 圓尾（野生型） */
});
Object.assign(SPECS, { guppy_albino: VAR('guppy', { Top:'#f0dcc8', Mid:'#f8ece0', Bottom:'#fff8f0', Fins:'#f4e4d8', Eye:'#d02a3a' }, {}) });

/* ---------------- 苔森之島的溪流（2026-11-05；照維基百科各種魚的體型、鰭、花紋） ---------------- */
Object.assign(SPECS, {
  // 日本禿頭鯊 Sicyopterus japonicus：圓筒形的蝦虎、頭圓鈍、嘴在下面，腹鰭合成吸盤可以爬瀑布；兩個背鰭、圓尾；灰褐色、身上有暗色橫斑
  sicyo: { c:{ Top:'#5a5a48', Mid:'#9a9a82', Bottom:'#e4e0cc', Stripes:'#3a3a2e', Fins:'#7a7a64', Fins2:'#6a8aa0', Eye:'#15181c', EyeW:'#d8d4b8' }, p:{
    bl:0.86, depth:0.17, wr:0.9, tm:0.38, nose:0.35, ped:0.3, n:1.9, cs:0.0, up:[[0,0.55],[0.1,0.9],[0.25,1],[0.6,0.8],[1,0.45]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.2, part:'Mid' }, { k:'bars', bars:BARS(7, 0.2, 0.86, 0.05, -0.2, 1.1), part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.44, h:0.5, shape:'round', part:'Fins2' }, { s:0.5, e:0.8, h:0.36, shape:'flat', part:'Fins2' }], anal:{ s:0.56, e:0.8, h:0.26 },
    pect:{ t:0.22, y:-0.45, size:0.6, shape:'round' }, pelv:{ t:0.26, size:0.4, shape:'round' }, caudal:{ type:'rounded', hk:1.1 }, eye:EYE(0.07, 0.55, 0.09) } },
  // 尖頭塘鱧 Eleotris oxycephala：頭扁、吻尖、大嘴；深褐色，頰上有暗紋；兩個背鰭、圓尾；腹鰭分開（跟蝦虎不同）
  eleotris: { c:{ Top:'#3a3226', Mid:'#6a5a44', Bottom:'#c8b898', Stripes:'#2a2218', Fins:'#5a4a36', Eye:'#15181c', EyeW:'#c8b088' }, p:{
    bl:0.84, depth:0.22, wr:0.85, tm:0.38, nose:0.75, ped:0.3, n:2.0, cs:0.0, up:[[0,0.4],[0.12,0.8],[0.3,1],[0.6,0.85],[1,0.45]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.2, part:'Mid' }, { k:'line', t0:0.02, t1:0.22, y:[[0,0.1],[1,-0.1]], w:0.05, part:'Stripes' }, { k:'line', t0:0.02, t1:0.2, y:[[0,-0.25],[1,-0.4]], w:0.04, part:'Stripes' }],
    dorsal:[{ s:0.38, e:0.5, h:0.4, shape:'round' }, { s:0.56, e:0.78, h:0.38, shape:'flat' }], anal:{ s:0.6, e:0.78, h:0.3 },
    pect:{ t:0.24, y:-0.3, size:0.55, shape:'round' }, pelv:{ t:0.27, size:0.35 }, caudal:{ type:'rounded', hk:1.2 }, eye:EYE(0.09, 0.5, 0.07) } },
  // 黑邊湯鯉 Kuhlia marginata：銀色、側扁像鱸魚，背鰭有缺刻，尾鰭分叉、邊緣黑色；眼睛大
  kuhlia: { c:{ Top:'#5a6a6a', Mid:'#d0d8d8', Bottom:'#f4f6f4', Fins:'#c8cccc', Fins2:'#222428', Eye:'#15181c', EyeW:'#e8e8e0' }, p:{
    bl:0.8, depth:0.33, wr:0.45, tm:0.38, nose:0.7, ped:0.22, cs:0.2,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.3, part:'Mid' }, { k:'bars', bars:[[0.93, 1.0, -1.2, 1.2]], part:'Fins2' }],
    dorsal:[{ s:0.3, e:0.5, h:0.45, shape:'spiny', back:0.5 }, { s:0.52, e:0.7, h:0.32, shape:'tri', peak:0.2 }], anal:{ s:0.6, e:0.74, h:0.3 },
    pect:{ t:0.26, y:-0.2, size:0.4 }, pelv:{ t:0.3, size:0.32 }, caudal:{ type:'forked', notch:0.5, hk:1.3, part:'Fins2' }, eye:EYE(0.1, 0.32, 0.12, { ring:true }) } },
  // 日本絨螯蟹 Eriocheir japonica：橄欖綠的方形殼，兩隻螯上長滿毛（像戴手套），腳長
  mokuzu: { gen:'crab', c:{ Top:'#5a6a3a', Bottom:'#d8d0a8', Spots:'#3a4628', Fins:'#6a7a44', Claw:'#3a2e22', Eye:'#141418' }, move:'vert', p:{
    cd:0.26, cr:0.3, ch:0.13, pairs:4, span:0.78, legR:0.024, eyeH:0.07, spots:3, claw:{ size:0.8, right:1.0 },
    shell:v => [v[0] * 0.98, v[1], v[2] * 1.06] } },
});
Object.assign(SPECS, {
  // 鱸鰻 Anguilla marmorata：最大的淡水鰻之一，黃褐色底、全身布滿深色大理石花紋
  marmorata: VAR('eel', { Top:'#5a4a22', Mid:'#a08a44', Bottom:'#e8dcb0', Spots:'#2a2210', Fins:'#5a4a28' }, { depth:0.075, dots:{ n:46, t0:0.06, t1:0.95, y0:-0.3, y1:0.95, r:0.03, part:'Spots' } }),
});
Object.assign(SPECS, {
  marmorata_gold: VAR('marmorata', { Top:'#c8a030', Mid:'#f0d070', Bottom:'#fbf0c8', Spots:'#b08020', Fins:'#e0b848' }, {}, { glow:true }),
  sicyo_blue: VAR('sicyo', { Top:'#2a5a9a', Mid:'#5aa0d8', Bottom:'#d8ecf4', Stripes:'#1a3a6a', Fins:'#3a7ac8', Fins2:'#f0a030' }, {}),   /* 繁殖期公魚的藍色婚姻色 */
  eleotris_albino: VAR('eleotris', { Top:'#f0d8c0', Mid:'#f8e8d8', Bottom:'#fff8f0', Stripes:'#e8c0a0', Fins:'#f4e0cc', Eye:'#d02a3a' }, {}),
  kuhlia_gold: VAR('kuhlia', { Top:'#c8a030', Mid:'#f0d878', Bottom:'#fbf0c8', Fins:'#e8c860' }, {}, { glow:true }),
  mokuzu_blue: VAR('mokuzu', { Top:'#3a6aa8', Spots:'#2a4a7a', Fins:'#4a7ab8', Claw:'#24304a' }, {}),
});

/* ---------------- 節慶限定魚（2026-11-06）：只在節日期間釣得到 ---------------- */
Object.assign(SPECS, {
  // 煙火魚（跨年限定，虛構的魚）：深藍夜空色的身體、滿身彩色亮點像煙火、長長的鰭像煙火的尾巴，會發光
  fwfish: { c:{ Top:'#14204a', Mid:'#22306a', Bottom:'#3a3f7a', Spots:'#ffd36a', Accent:'#ff5a8a', Stripes:'#5fe0ff', Fins:'#ff7aa8', Fins2:'#ffd36a', Eye:'#15181c', EyeW:'#f8f0ff' }, glow:true, glowParts:['Spots', 'Accent', 'Stripes'], p:{
    bl:0.8, depth:0.34, wr:0.5, tm:0.38, nose:0.6, ped:0.25, cs:0.1,
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }], dots:{ n:30, t0:0.12, t1:0.9, y0:-0.6, y1:0.95, r:0.032, part:'Spots' },
    dorsal:[{ s:0.3, e:0.62, h:0.7, shape:'flat', sweep:0.6, part:'Fins' }], anal:{ s:0.6, e:0.78, h:0.55, shape:'flat', sweep:0.6, part:'Fins2' },
    pect:{ t:0.26, y:-0.2, size:0.55, shape:'round', part:'Fins2' }, pelv:{ t:0.34, size:0.5, part:'Fins' }, caudal:{ type:'forked', notch:0.25, hk:2.0, len:1.4, part:'Fins' }, eye:EYE(0.11, 0.3, 0.1, { ring:true }) } },
});
Object.assign(SPECS, {
  fwfish_gold: VAR('fwfish', { Top:'#5a3a08', Mid:'#8a6010', Bottom:'#c8a040', Spots:'#fff6c0', Accent:'#ffe080', Stripes:'#ffffff', Fins:'#ffd36a', Fins2:'#fff0a0' }, {}, { glow:true }),
  // 紅錦鯉（春節限定）：全身大紅、頭上一點白（「丹頂」反過來的紅白）；福錦鯉：紅身金鰭
  xclown: VAR('clown', { Top:'#ff3b4a', Bottom:'#ff6a70', Stripes:'#ffffff', Accent:'#2fbf5a', Fins:'#ff4a55', Fins2:'#2fbf5a' }, {}),
  xclown_gold: VAR('clown', { Top:'#ffc83a', Bottom:'#ffe08a', Stripes:'#ffffff', Accent:'#ff3b4a', Fins:'#ffd04a', Fins2:'#ff3b4a' }, {}),
  xwrasse: VAR('moonwrasse', { Top:'#1f9a4a', Bottom:'#4fd07a', Stripes:'#ff3b4a', Accent:'#ffffff', Fins:'#ff4a55', Fins2:'#ffd36a' }, {}),
  xwrasse_gold: VAR('moonwrasse', { Top:'#1f9a4a', Bottom:'#4fd07a', Stripes:'#ffd04a', Accent:'#fff6c0', Fins:'#ffd04a', Fins2:'#ffffff' }, {}),
  snowmoray: VAR('eel', { Top:'#f2f0ea', Mid:'#f6f4ee', Bottom:'#fffef8', Fins:'#e8e4da', Accent:'#1c1a18' }, { pat:[{ k:'ell', t:0.12, y:0.50, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.20, y:-0.30, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.30, y:0.60, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.38, y:-0.10, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.47, y:0.45, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.55, y:-0.40, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.63, y:0.30, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.72, y:-0.20, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.80, y:0.50, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.88, y:0.00, rt:0.035, ry:0.22, part:'Accent' }] }),
  snowmoray_gold: VAR('eel', { Top:'#fff0b0', Mid:'#ffe890', Bottom:'#fffbe8', Fins:'#f8d870', Accent:'#b8860b' }, { pat:[{ k:'ell', t:0.12, y:0.50, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.20, y:-0.30, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.30, y:0.60, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.38, y:-0.10, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.47, y:0.45, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.55, y:-0.40, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.63, y:0.30, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.72, y:-0.20, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.80, y:0.50, rt:0.035, ry:0.22, part:'Accent' }, { k:'ell', t:0.88, y:0.00, rt:0.035, ry:0.22, part:'Accent' }] }),
  koi_red: VAR('koi', { Top:'#d8231c', Bottom:'#e83a2a', Accent:'#f8f2ea', Fins:'#e85a40' }, { pat:[{ k:'ell', t:0.1, y:0.7, rt:0.07, ry:0.45, part:'Accent' }] }),
  koi_fuku: VAR('koi', { Top:'#d8231c', Bottom:'#e83a2a', Accent:'#ffd36a', Fins:'#f2c040' }, { pat:[{ k:'ell', t:0.1, y:0.7, rt:0.07, ry:0.45, part:'Accent' }, { k:'ell', t:0.5, y:0.8, rt:0.12, ry:0.3, part:'Accent' }] }, { glow:true }),
});

/* ---------------- v561 新魚（作者 11/18：「你不能做的更精緻一點嗎，連眼睛都沒有」→ 新魚一律寫外形參數，不再拿舊的簡單模型拉長） ---------------- */
Object.assign(SPECS, {
  // 沙鮻 Sillago sihama：細長圓筒身、尖吻；背沙黃、身體銀白；第一背鰭高而尖、第二背鰭和臀鰭又長又低；尾鰭淺凹
  whiting: { c:{ Top:'#b7aa7e', Mid:'#e4e0cc', Bottom:'#f8f8f2', Stripes:'#cfc08a', Fins:'#e6e0c2', Fins2:'#efe2a0', Eye:'#15181c', EyeW:'#f2f0e2' }, p:{
    bl:0.86, depth:0.16, wr:0.78, tm:0.33, nose:1.25, ped:0.2, cs:0.2, up:[[0,0.18],[0.1,0.58],[0.3,1],[0.6,0.8],[1,0.3]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.4, y1:0.3, part:'Mid' }, { k:'bars', bars:[[0.16, 0.95, 0.04, 0.1]], part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.43, h:0.55, shape:'spiny', back:0.3 }, { s:0.46, e:0.82, h:0.26, shape:'flat' }], anal:{ s:0.5, e:0.82, h:0.2, part:'Fins2' },
    pect:{ t:0.24, y:-0.1, size:0.36 }, pelv:{ t:0.28, size:0.28, part:'Fins2' }, caudal:{ type:'emarginate', hk:1.2 }, eye:EYE(0.085, 0.32, 0.1, { ring:true }) } },
  // 潮池蝦虎（深鰕虎類 Bathygobius）：頭大而鈍、眼睛在頭頂；沙褐色身體上有深色雲斑；兩個背鰭、扇形大胸鰭、圓尾
  tidegoby: { c:{ Top:'#a8966a', Mid:'#ccb88a', Bottom:'#f0e8d0', Spots:'#5e5038', Stripes:'#86744e', Fins:'#a89870', Fins2:'#c8b890', Eye:'#15181c', EyeW:'#d8c898' }, p:{
    bl:0.85, depth:0.2, wr:0.95, tm:0.3, nose:0.35, ped:0.32, n:1.9, cs:0.0, up:[[0,0.6],[0.08,0.92],[0.22,1],[0.6,0.78],[1,0.45]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.55, y1:0.2, part:'Mid' }, { k:'bars', bars:BARS(5, 0.24, 0.86, 0.07, 0.1, 1.1), part:'Stripes' }, { k:'spots', gt:0.09, gy:0.42, r:0.03, ar:5, t0:0.1, t1:0.92, y0:-0.5, y1:0.3, part:'Spots', fill:0.45 }],
    dorsal:[{ s:0.3, e:0.44, h:0.48, shape:'round', part:'Fins2' }, { s:0.5, e:0.8, h:0.38, shape:'flat', part:'Fins2' }], anal:{ s:0.56, e:0.8, h:0.26 },
    pect:{ t:0.22, y:-0.4, size:0.65, shape:'round' }, pelv:{ t:0.26, size:0.42, shape:'round' }, caudal:{ type:'rounded', hk:1.15 }, eye:EYE(0.075, 0.6, 0.1, { ring:true }) } },
  // 點帶石斑幼魚 Epinephelus coioides（幼魚）：比成魚修長一點；黃褐色底、全身橘褐色小圓點，身上幾道斜斜的深色寬帶
  groupie: { c:{ Top:'#9a7e52', Mid:'#c8ac78', Bottom:'#efe4c4', Spots:'#b8743a', Stripes:'#7a5e3a', Fins:'#a88a58', Eye:'#15181c', EyeW:'#d8b868' }, p:{
    bl:0.8, depth:0.31, wr:0.62, tm:0.35, nose:0.65, ped:0.3, cs:0.2, yc:[[0,-0.15],[0.2,0],[1,0]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, { k:'bars', bars:BARS(4, 0.3, 0.84, 0.09, -0.2, 1.1), part:'Stripes' }, { k:'spots', gt:0.07, gy:0.36, r:0.026, ar:6, t0:0.08, t1:0.95, y0:-0.7, y1:0.95, part:'Spots', fill:0.8 }],
    dorsal:[{ s:0.3, e:0.6, h:0.3, shape:'spiny', back:0.9 }, { s:0.6, e:0.82, h:0.36, shape:'round' }], anal:{ s:0.64, e:0.8, h:0.33, shape:'round' },
    pect:{ t:0.3, y:-0.3, size:0.5, shape:'round' }, pelv:{ t:0.34, size:0.35 }, caudal:{ type:'rounded', hk:1.0 }, eye:EYE(0.1, 0.45, 0.075, { ring:true }) } },
  // 攀鱸 Anabas testudineus：長橢圓、頭大；橄欖褐色，鰓蓋後面和尾柄各有一個黑斑；背鰭很長、前面全是硬棘；圓尾。下雨天會撐著鰓蓋和胸鰭爬上岸
  climbperch: { c:{ Top:'#7a7e4e', Mid:'#b0ac6c', Bottom:'#e8e2b8', Spots:'#1c1c14', Stripes:'#6a6c40', Fins:'#8a8a52', Fins2:'#c0a45a', Eye:'#15181c', EyeW:'#e0b85a' }, p:{
    bl:0.8, depth:0.33, wr:0.6, tm:0.36, nose:0.5, ped:0.42, cs:0.2, up:[[0,0.3],[0.1,0.75],[0.3,1],[0.7,0.85],[1,0.5]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, { k:'wave', f:60, fy:8, t0:0.2, t1:0.92, y0:-0.5, y1:0.9, th:0.88, part:'Stripes' }, { k:'ell', t:0.24, y:0.15, rt:0.022, ry:0.14, part:'Spots' }, { k:'ell', t:0.93, y:0.0, rt:0.03, ry:0.3, part:'Spots' }],
    dorsal:[{ s:0.28, e:0.68, h:0.24, shape:'spiny', back:0.95 }, { s:0.68, e:0.84, h:0.34, shape:'round' }], anal:{ s:0.5, e:0.84, h:0.26, shape:'round', part:'Fins2' },
    pect:{ t:0.27, y:-0.25, size:0.48, shape:'round', part:'Fins2' }, pelv:{ t:0.3, size:0.32, part:'Fins2' }, caudal:{ type:'rounded', hk:1.05, part:'Fins2' }, eye:EYE(0.09, 0.4, 0.09, { ring:true }) } },
  // 草魚 Ctenopharyngodon idella：長圓筒身、頭寬而平、沒有鬚；背橄欖綠、體側金黃，每一片大鱗片邊緣深色像網子；背鰭短、尾鰭深叉
  grasscarp: { c:{ Top:'#6a7644', Mid:'#c8b860', Bottom:'#f4f0d8', Stripes:'#8a8648', Fins:'#5a5a3a', Fins2:'#7a7248', Eye:'#15181c', EyeW:'#e8d070' }, p:{
    bl:0.84, depth:0.21, wr:0.82, tm:0.36, nose:0.55, ped:0.3, n:2.2, cs:0.3, up:[[0,0.35],[0.1,0.75],[0.3,1],[0.7,0.75],[1,0.32]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.35, part:'Mid' }, { k:'wave', f:46, fy:6, t0:0.16, t1:0.95, y0:-0.65, y1:0.95, th:0.8, part:'Stripes' }],
    dorsal:{ s:0.44, e:0.58, h:0.4, shape:'tri', peak:0.25 }, anal:{ s:0.72, e:0.8, h:0.26, part:'Fins2' }, pect:{ t:0.24, y:-0.5, size:0.42, part:'Fins2' }, pelv:{ t:0.48, size:0.32, part:'Fins2' },
    caudal:{ type:'forked', notch:0.5, hk:1.3 }, eye:EYE(0.075, 0.2, 0.07, { ring:true }) } },
  // 護士鯊 Ginglymostoma cirratum：頭寬而圓、嘴在頭下面、嘴邊兩條短鬚；兩個圓圓的背鰭都很後面、大小差不多；尾鰭長而低；全身黃褐色
  nurseshark: { c:{ Top:'#a88a5c', Mid:'#c0a474', Bottom:'#f4ecd4', Accent:'#7a6240', Gill:'#7a6444', Fins:'#9a7e52', Eye:'#15181c', EyeW:'#d8c8a0' }, p:{
    bl:0.74, depth:0.19, wr:1.05, tm:0.3, nose:0.38, ped:0.2, n:2.1, cs:-0.1, yc:[[0,0.05],[0.12,0],[1,0.1]], up:[[0,0.5],[0.08,0.85],[0.25,1],[0.6,0.8],[1,0.4]],
    pat:[{ k:'band', t0:0.1, t1:0.9, y0:-0.4, y1:-0.05, part:'Mid' }, GILLS(0.2)],
    dorsal:[{ s:0.5, e:0.64, h:0.5, shape:'round' }, { s:0.7, e:0.82, h:0.42, shape:'round' }], anal:{ s:0.8, e:0.88, h:0.24, shape:'round' },
    pect:{ t:0.24, y:-0.75, size:1.0, shape:'round', ang:-0.5, out:0.6, w:0.5 }, pelv:{ t:0.56, size:0.45, shape:'round' }, caudal:{ type:'hetero', hk:1.15 }, eye:EYE(0.085, 0.3, 0.03, { ring:true }),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.025, yn:-0.75, z:0.045 }, { x:0.715, y:-0.065, z:0.055 }, { x:0.705, y:-0.085, z:0.06 }], r0:0.008, r1:0.004, part:'Accent' }] } },
  // 拉氏清溪蟹 Candidiopotamon rathbunae：台灣特有的淡水蟹；圓圓的紫褐色殼、橘紅色的螯和腳尖，右螯比較大
  creekcrab: { gen:'crab', c:{ Top:'#8a5a6a', Bottom:'#f0e2cc', Spots:'#a87480', Fins:'#d07a4a', Claw:'#f08a48', Eye:'#141418' }, move:'vert', p:{
    cd:0.27, cr:0.29, ch:0.15, pairs:4, span:0.6, legR:0.026, eyeH:0.07, spots:4, claw:{ size:0.7, right:1.5 },
    shell:v => [v[0] * 1.02, v[1] * 1.05, v[2] * 0.98] } },
});
/* ---------------- v568 新的傳說魚（作者 11/18：「應該是要加新的傳說魚吧」） ---------------- */
Object.assign(SPECS, {
  // 大海鰱 Megalops cyprinoides：側扁的長身、整身大片銀鱗；下巴往上翹；背鰭最後一根拖成長絲；尾鰭深叉
  tarpon: { c:{ Top:'#6a8c98', Mid:'#dce6ea', Bottom:'#f8fafa', Stripes:'#b8c8d0', Fins:'#7a909a', Accent:'#5a7480', Eye:'#15181c', EyeW:'#f0f0e0' }, p:{
    bl:0.8, depth:0.27, wr:0.5, tm:0.36, nose:0.55, ped:0.24, cs:0.25, yc:[[0,0.25],[0.15,0],[1,0]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.6, y1:0.45, part:'Mid' }, { k:'wave', f:34, fy:5, t0:0.2, t1:0.95, y0:-0.7, y1:0.95, th:0.82, part:'Stripes' }],
    dorsal:{ s:0.46, e:0.58, h:0.48, shape:'tri', peak:0.2 }, anal:{ s:0.64, e:0.8, h:0.36, shape:'falcate' }, pect:{ t:0.24, y:-0.7, size:0.5, shape:'long', ang:-0.5 }, pelv:{ t:0.46, size:0.34 },
    caudal:{ type:'forked', notch:0.6, hk:1.55 }, eye:EYE(0.11, 0.35, 0.09, { ring:true }),
    extra:[{ k:'limb', pts:[{ t:0.58, yn:1.0, z:0 }, { x:-0.1, y:0.2, z:0 }, { x:-0.24, y:0.13, z:0 }], r0:0.008, r1:0.003, part:'Accent' }] } },
  // 海鱺 Rachycentron canadum：長筒身、頭又寬又扁；深褐色，體側兩條白色縱帶；第二背鰭和臀鰭很長；新月形尾。常被誤認成鯊魚
  cobia: { c:{ Top:'#6a5844', Mid:'#8e7a60', Bottom:'#f4eedc', Stripes:'#f4ecd8', Fins:'#5a4a38', Eye:'#15181c', EyeW:'#c8b890' }, p:{
    bl:0.82, depth:0.17, wr:0.95, tm:0.34, nose:0.7, ped:0.16, n:2.1, cs:0.1, yc:[[0,-0.2],[0.12,0],[1,0]], up:[[0,0.4],[0.08,0.78],[0.25,1],[0.6,0.8],[1,0.3]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.6, part:'Mid' }, { k:'line', t0:0.06, t1:0.98, y:[[0,0.3],[1,0.2]], w:0.09, part:'Stripes' }, { k:'line', t0:0.2, t1:0.95, y:[[0,-0.3],[1,-0.2]], w:0.07, part:'Stripes' }],
    dorsal:[{ s:0.3, e:0.42, h:0.12, shape:'spiny', back:0.9 }, { s:0.45, e:0.86, h:0.42, shape:'rampd' }], anal:{ s:0.56, e:0.86, h:0.32, shape:'rampd' },
    pect:{ t:0.24, y:-0.5, size:0.6, shape:'long', ang:-0.45 }, pelv:{ t:0.26, size:0.3 }, caudal:{ type:'lunate', hk:1.45 }, eye:EYE(0.07, 0.25, 0.06, { ring:true }) } },
  // 雨傘旗魚 Istiophorus platypterus：比身體還高的大背鰭像一面帆，帆上有深色圓點；細長的吻劍；身體深藍、體側淡藍色直條
  sailfish: { c:{ Top:'#24489a', Mid:'#7aa0d8', Bottom:'#eef2f6', Stripes:'#b8dcff', Fins:'#3a5ad0', Spots:'#0c1430', Fins2:'#2a3a6a', Eye:'#15181c', EyeW:'#c8d8f0' }, p:{
    bl:0.78, depth:0.18, wr:0.55, tm:0.32, nose:1.15, ped:0.06, cs:0.1, pat:[{ k:'band', t0:0, t1:1, y0:-0.35, y1:0.1, part:'Mid' }, { k:'bars', bars:BARS(14, 0.25, 0.82, 0.012, -0.3, 0.6), part:'Stripes' }],
    dorsal:[{ s:0.14, e:0.7, h:1.75, shape:'sail', sweep:0.12 }, { s:0.82, e:0.85, h:0.16, part:'Fins2' }], anal:[{ s:0.58, e:0.66, h:0.34, shape:'falcate', part:'Fins2' }, { s:0.82, e:0.85, h:0.14, part:'Fins2' }],
    pect:{ t:0.22, y:-0.5, size:0.7, shape:'long', ang:-0.55, part:'Fins2' }, pelv:{ t:0.26, size:0.85, shape:'long', part:'Fins2' }, caudal:{ type:'lunate', hk:1.9, part:'Fins2' }, eye:EYE(0.075, 0.15, 0.08, { ring:true }),
    extra:[{ k:'cone', a:{ t:0.02, yn:0.0 }, b:{ x:1.2, y:0.0, z:0 }, r:0.02, n:6, part:'Top' }] } },
  // 劍旗魚 Xiphias gladius：身體粗壯；又長又扁的劍佔了快三分之一；沒有腹鰭；背鰭高而硬像鐮刀、很前面；眼睛特別大；背部黑褐色
  swordfish: { c:{ Top:'#5a4e62', Mid:'#9a90a2', Bottom:'#f0ece6', Fins:'#4a4054', Accent:'#6a5e72', Eye:'#15181c', EyeW:'#9ab8d8' }, p:{
    bl:0.72, depth:0.24, wr:0.72, tm:0.3, nose:0.9, ped:0.07, n:2.1, cs:0.05, pat:[{ k:'band', t0:0, t1:1, y0:-0.4, y1:0.15, part:'Mid' }],
    dorsal:[{ s:0.2, e:0.34, h:0.95, shape:'falcate' }, { s:0.84, e:0.87, h:0.12 }], anal:[{ s:0.62, e:0.7, h:0.42, shape:'falcate' }, { s:0.84, e:0.87, h:0.1 }],
    pect:{ t:0.22, y:-0.75, size:0.8, shape:'long', ang:-0.7 }, caudal:{ type:'lunate', hk:2.0 }, eye:EYE(0.13, 0.25, 0.085, { ring:true }),
    extra:[{ k:'cone', a:{ t:0.02, yn:0.1 }, b:{ x:1.32, y:0.03, z:0 }, r:0.038, n:6, part:'Accent' }] } },
  // 鱤魚 Elopichthys bambusa：像魚雷一樣又長又尖，嘴裂很大；銀白色，鰓蓋金黃（所以也叫黃頰魚）；背鰭在身體後半；尾鰭深叉
  yellowcheek: { c:{ Top:'#7a8a7c', Mid:'#d4dad0', Bottom:'#f4f4ee', Accent:'#e8c040', Fins:'#7a7a5a', Fins2:'#c8a84a', Eye:'#15181c', EyeW:'#f0d870' }, p:{
    bl:0.86, depth:0.16, wr:0.72, tm:0.4, nose:1.35, ped:0.2, n:2.1, cs:0.3, yc:[[0,-0.15],[0.12,0],[1,0]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.35, part:'Mid' }, { k:'ell', t:0.17, y:-0.05, rt:0.035, ry:0.5, part:'Accent' }],
    dorsal:{ s:0.56, e:0.66, h:0.5, shape:'tri', peak:0.25 }, anal:{ s:0.72, e:0.82, h:0.36, shape:'falcate', part:'Fins2' }, pect:{ t:0.24, y:-0.6, size:0.4, part:'Fins2' }, pelv:{ t:0.5, size:0.3, part:'Fins2' },
    caudal:{ type:'forked', notch:0.6, hk:1.5 }, eye:EYE(0.07, 0.2, 0.1, { ring:true }) } },
  // 鱷雀鱔 Atractosteus spatula：鱷魚一樣又寬又長的嘴；身體像一根圓木，全身菱形硬鱗像盔甲；背鰭和臀鰭都擠在尾巴前面；圓尾；鰭上有黑點
  alligatorgar: { c:{ Top:'#7a7a52', Mid:'#a8a474', Bottom:'#ece4c8', Stripes:'#5c5c3a', Spots:'#1e1c12', Fins:'#9a8454', Accent:'#8a865c', Eye:'#15181c', EyeW:'#c8a850' }, p:{
    bl:0.76, depth:0.15, wr:0.95, tm:0.5, nose:0.9, ped:0.42, n:2.2, cs:0.0, up:[[0,0.45],[0.08,0.7],[0.3,1],[0.75,0.95],[1,0.55]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, { k:'wave', f:70, fy:9, t0:0.16, t1:0.97, y0:-0.6, y1:0.95, th:0.84, part:'Stripes' }, { k:'spots', gt:0.05, gy:0.4, r:0.02, ar:5, t0:0.78, t1:0.98, y0:-0.8, y1:0.8, part:'Spots', fill:0.5 }],
    dorsal:{ s:0.8, e:0.9, h:0.55, shape:'round' }, anal:{ s:0.78, e:0.88, h:0.5, shape:'round' }, pect:{ t:0.2, y:-0.8, size:0.45, shape:'round' }, pelv:{ t:0.5, size:0.38, shape:'round' },
    caudal:{ type:'rounded', hk:1.25 }, eye:EYE(0.06, 0.45, 0.1, { ring:true }),
    extra:[{ k:'cone', a:{ t:0.03, yn:0.15 }, b:{ x:1.06, y:0.012, z:0 }, r:0.05, n:8, part:'Accent' }, { k:'cone', a:{ t:0.04, yn:-0.55 }, b:{ x:1.04, y:-0.012, z:0 }, r:0.04, n:8, part:'Bottom' }] } },
  // 蘇眉魚（曲紋唇魚）Cheilinus undulatus：身體又高又厚，額頭一個大腫包、厚厚的嘴唇；藍綠色，每片鱗有深色直紋，臉上是橘色的迷宮花紋；眼睛後面兩條黑線
  napoleon: { c:{ Top:'#2f8a9a', Mid:'#48b8ac', Bottom:'#a8e0c8', Stripes:'#2a6a80', Accent:'#f0a850', Spots:'#12222e', Fins:'#3a9aaa', Fins2:'#58c8b8', Beak:'#8ad4c4', Eye:'#15181c', EyeW:'#f0d060' }, p:{
    bl:0.76, depth:0.42, wr:0.55, tm:0.4, nose:0.42, ped:0.36, cs:0.15, up:[[0,0.55],[0.06,0.85],[0.2,1],[0.6,0.9],[1,0.5]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.6, y1:0.4, part:'Mid' }, { k:'wave', f:58, fy:3, t0:0.3, t1:0.95, y0:-0.8, y1:0.95, th:0.86, part:'Stripes' }, { k:'wave', f:26, fy:14, t0:0.02, t1:0.28, y0:-0.7, y1:0.6, th:0.72, part:'Accent' },
      { k:'line', t0:0.17, t1:0.3, y:[[0,0.32],[0.3,0.5]], w:0.035, part:'Spots' }, { k:'line', t0:0.17, t1:0.29, y:[[0,0.2],[0.29,0.3]], w:0.03, part:'Spots' }],
    dorsal:{ s:0.3, e:0.86, h:0.24, shape:'flat', sweep:0.2 }, anal:{ s:0.6, e:0.86, h:0.24, shape:'flat', sweep:0.2 }, pect:{ t:0.32, y:-0.15, size:0.5, shape:'round', part:'Fins2' }, pelv:{ t:0.36, size:0.32, part:'Fins2' },
    caudal:{ type:'rounded', hk:1.1, part:'Fins2' }, eye:EYE(0.065, 0.42, 0.11, { ring:true }),
    extra:[{ k:'ellip', c:{ t:0.13, yn:0.8 }, r:[0.11, 0.075, 0.075], part:'Top', seg:12, rings:8 }, { k:'ellip', c:{ t:0.0, yn:-0.2 }, r:[0.03, 0.05, 0.06], part:'Beak', seg:10, rings:6 }] } },
});
// 黃化護士鯊：2024 年在哥斯大黎加真的記錄到的個體，全身金橘色、眼睛幾乎是白的
SPECS.nurseshark_xanthic = VAR('nurseshark', { Top:'#f6a640', Mid:'#fbc066', Bottom:'#fff0cc', Accent:'#e89030', Gill:'#e08a2a', Fins:'#f29a3a', Eye:'#f2efe6', EyeW:'#ffffff' });

/* ---------------- v593 🏝️ 漂流島（遠方荒島）的魚：只有在荒島用手作竹竿釣得到，不進村子的圖鑑 ---------------- */
Object.assign(SPECS, {
  // 條紋天竺鯛：小小一條、大眼睛、身上幾條黑色直條紋，兩個背鰭分開，尾巴微凹（Ostorhinchus 屬）
  wcardinal: { c:{ Top:'#c8a87a', Mid:'#e8d2a8', Bottom:'#f6eedc', Stripes:'#2a2420', Fins:'#e0c898', Eye:'#15181c', EyeW:'#e8c060' }, p:{
    bl:0.74, depth:0.36, wr:0.5, tm:0.36, nose:0.5, ped:0.22, cs:0.2, up:[[0,0.3],[0.12,0.75],[0.32,1],[0.62,0.8],[1,0.25]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.3, part:'Mid' }, { k:'line', t0:0.02, t1:1, y:[[0,0.05],[1,0.05]], w:0.05, part:'Stripes' }, { k:'line', t0:0.05, t1:0.9, y:[[0,0.45],[1,0.4]], w:0.04, part:'Stripes' }, { k:'line', t0:0.1, t1:0.8, y:[[0,-0.35],[1,-0.3]], w:0.035, part:'Stripes' }],
    dorsal:[{ s:0.28, e:0.42, h:0.45, shape:'spiny' }, { s:0.5, e:0.68, h:0.42, shape:'tri', peak:0.3 }], anal:{ s:0.56, e:0.72, h:0.36 },
    pect:{ t:0.26, y:-0.1, size:0.4 }, pelv:{ t:0.3, size:0.32 }, caudal:{ type:'emarginate', hk:1.2 }, eye:EYE(0.1, 0.32, 0.14, { ring:true }) } },
  // 條斑副緋鯉（鬚鯛）：長長的身體、下巴兩根觸鬚、側線上一條黑線接一個黑點，紅白帶黃
  wgoat: { c:{ Top:'#c86a5a', Mid:'#f0c0a8', Bottom:'#faeee4', Stripes:'#1e1a1a', Accent:'#f2cc3a', Fins:'#e8b090', Eye:'#15181c', EyeW:'#e8d090' }, p:{
    bl:0.84, depth:0.27, wr:0.55, tm:0.38, nose:0.95, ped:0.22, cs:0.2, yc:[[0,-0.15],[0.15,0],[1,0]], up:[[0,0.25],[0.12,0.65],[0.3,1],[0.65,0.75],[1,0.25]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.25, part:'Mid' }, { k:'line', t0:0.05, t1:0.62, y:[[0,0.05],[1,0.05]], w:0.07, part:'Stripes' }, { k:'line', t0:0.3, t1:0.62, y:[[0,0.38],[1,0.38]], w:0.05, part:'Accent' }],
    dots:{ n:1, t0:0.8, t1:0.81, y0:0.0, y1:0.05, r:0.06, part:'Stripes' },
    dorsal:[{ s:0.3, e:0.42, h:0.5, shape:'spiny' }, { s:0.56, e:0.66, h:0.38, shape:'tri', peak:0.3 }], anal:{ s:0.6, e:0.7, h:0.32 },
    pect:{ t:0.27, y:-0.15, size:0.42 }, pelv:{ t:0.32, size:0.34 }, caudal:{ type:'forked', notch:0.3, hk:1.3 }, eye:EYE(0.11, 0.35, 0.08, { ring:true }),
    extra:[{ k:'limb', sym:true, pts:[{ t:0.03, yn:-0.75, z:0.02 }, { x:0.95, y:-0.1, z:0.03 }, { x:0.88, y:-0.17, z:0.045 }], r0:0.009, r1:0.004, part:'Accent' }] } },
  // 扁鶴鱵：又細又長、上下顎變成尖尖的長嘴（滿嘴小牙），背鰭和臀鰭都在很後面，背藍綠、肚子銀白
  wneedle: { c:{ Top:'#2f6a7a', Mid:'#9fc8cc', Bottom:'#f2f4f2', Stripes:'#3a8ab0', Fins:'#2f5a6a', Eye:'#15181c', EyeW:'#e0e8e8' }, p:{
    bl:0.95, depth:0.075, wr:0.75, tm:0.5, nose:2.6, ped:0.12, tailK:1.0, cs:0.2, ns:44, yc:[[0,-0.1],[0.1,0],[1,0]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.4, y1:0.25, part:'Mid' }, { k:'line', t0:0.15, t1:0.95, y:[[0,0.15],[1,0.1]], w:0.05, part:'Stripes' }],
    dorsal:{ s:0.76, e:0.88, h:0.6, shape:'falcate' }, anal:{ s:0.74, e:0.87, h:0.55, shape:'falcate' },
    pect:{ t:0.2, y:0.1, size:0.4, shape:'long', ang:-0.1, w:0.3 }, pelv:{ t:0.58, size:0.3 }, caudal:{ type:'forked', notch:0.35, hk:1.6 }, eye:EYE(0.06, 0.35, 0.16, { ring:true }) } },
  // 波紋裸胸鯙（海鱔）：沒有胸鰭、背鰭從頭後一路連到尾巴，深褐色身體布滿淡色波浪紋，嘴大有尖牙
  wmoray: { c:{ Top:'#3e2e1e', Mid:'#5a4630', Bottom:'#8a7458', Spots:'#e8dca8', Fins:'#3a2a1c', Eye:'#15181c', EyeW:'#d8c070' }, move:'eel', p:{
    bl:0.97, depth:0.09, wr:0.75, tm:0.25, nose:0.8, ped:0.05, tailK:1.0, cs:0.0, ns:56, pat:[{ k:'band', t0:0, t1:1, y0:-0.5, y1:0.3, part:'Mid' }, { k:'wave', f:46, fy:4, t0:0.06, t1:0.98, y0:-0.9, y1:0.95, part:'Spots' }],
    up:[[0,0.4],[0.05,0.85],[0.12,1],[0.6,0.9],[0.9,0.45],[1,0.12]], lo:[[0,0.35],[0.06,0.85],[0.14,1],[0.6,0.85],[0.9,0.4],[1,0.12]],
    dorsal:{ s:0.1, e:1.0, h:0.45, shape:'flat', sweep:0.05, seg:28 }, anal:{ s:0.5, e:1.0, h:0.4, shape:'flat', sweep:0.05, seg:20 },
    caudal:{ type:'rounded', hk:1.6, len:0.6 }, eye:EYE(0.045, 0.45, 0.08) } },
  // 藍鰭鰺：銀藍色、背上有細小黑點、鰭是亮藍色，尾柄有一排硬鱗（稜鱗），島上最大的魚
  wbluejack: { c:{ Top:'#3a5a7a', Mid:'#9ab8c8', Bottom:'#e4ecef', Accent:'#2a3a48', Spots:'#1a2430', Fins:'#3a8ae0', Eye:'#15181c', EyeW:'#e0e8f0' }, p:{
    bl:0.8, depth:0.36, wr:0.42, tm:0.3, nose:0.5, ped:0.06, tailK:1.1, cs:0.25, up:[[0,0.4],[0.08,0.75],[0.25,1],[0.55,0.8],[0.8,0.3],[1,0.06]],
    pat:[{ k:'band', t0:0, t1:1, y0:-0.45, y1:0.25, part:'Mid' }, { k:'line', t0:0.62, t1:1, y:[[0,0],[1,0]], w:0.09, part:'Accent' }], dots:{ n:40, t0:0.15, t1:0.75, y0:0.0, y1:0.9, r:0.01, part:'Spots' },
    dorsal:[{ s:0.3, e:0.4, h:0.25, shape:'spiny' }, { s:0.43, e:0.75, h:0.42, shape:'falcate' }], anal:{ s:0.5, e:0.75, h:0.38, shape:'falcate' },
    pect:{ t:0.27, y:-0.1, size:0.85, shape:'long', ang:-0.2, w:0.3 }, pelv:{ t:0.3, size:0.3 }, caudal:{ type:'forked', notch:0.3, hk:1.5 }, eye:EYE(0.1, 0.35, 0.07, { ring:true }) } },
});

// ---- 嘴巴（2026-11-04）：照每種魚真正的嘴型。term＝嘴在吻端、sub＝嘴在頭的下面（鯊魚、鱘龍）、sup＝嘴往上翹（龍魚、鮟鱇）
// t＝嘴角往後延伸到哪裡（越大嘴越大），y＝嘴在吻端的高度（負的＝偏下），open＝張開的大小，lip＝嘴唇（用哪個顏色）
const MOUTH = {
  wcardinal:{ type:'sup', t:0.06, y:0.05 }, wgoat:{ type:'sub', t:0.04, y:-0.5, t0:0.03 }, wneedle:{ t:0.05, y:0.0 }, wmoray:{ t:0.09, y:-0.05, open:0.35 }, wbluejack:{ t:0.07, y:-0.15 },
  guppy:{ type:'sup', t:0.04, y:0.25 }, gpy:{ type:'sup', t:0.04, y:0.25 },
  rabbitfish:{ t:0.025, y:-0.1 }, girella:{ t:0.03, y:-0.1 }, blackgirella:{ t:0.03, y:-0.1 }, lethrinus:{ t:0.06, y:-0.2 }, amberjack:{ t:0.08, y:-0.05 },
  mosquitofish:{ type:'sup', t:0.04, y:0.3 }, pleco:{ type:'sub', t:0.06, y:-0.85, t0:0.04 }, giantsnake:{ t:0.12, y:-0.15 }, clarias:{ t:0.06, y:-0.1, open:0.3 },
  shark:{ type:'sub', t:0.13, y:-0.5, t0:0.05 }, hammer:{ type:'sub', t:0.1, y:-0.6, t0:0.05 }, bullshark:{ type:'sub', t:0.12, y:-0.5, t0:0.04 }, sawfish:{ type:'sub', t:0.12, y:-0.7, t0:0.08 },
  sturgeon:{ type:'sub', t:0.1, y:-0.8, t0:0.07 }, whaleshark:{ t:0.06, y:-0.05, open:0.5 }, baskingshark:{ type:'sub', t:0.16, y:-0.3, t0:0.035, open:0.9 }, greatwhite:{ type:'sub', t:0.13, y:-0.5, t0:0.05 }, manta:false, stingray:false, flounder:{ t:0.05, y:0.1 },
  arowana:{ type:'sup', t:0.1, y:0.2 }, angler:{ type:'sup', t:0.18, y:0.15, open:1.0 }, barramundi:{ type:'sup', t:0.09, y:-0.05 }, snakehead:{ t:0.1, y:-0.15 },
  bass:{ t:0.1, y:-0.15 }, grouper:{ t:0.11, y:-0.15, open:0.3 }, scorpion:{ t:0.09, y:-0.1 }, lionfish:{ t:0.08, y:-0.1 }, mangsnapper:{ t:0.08, y:-0.15 }, perch:{ t:0.08, y:-0.15 },
  barracuda:{ t:0.12, y:-0.05 }, lizardfish:{ t:0.16, y:-0.08, th:1.2 }, catfish:{ t:0.07, y:-0.2, th:1.3 }, eel:{ t:0.06, y:-0.05 }, marlin:{ t:0.05, y:-0.3 }, tuna:{ t:0.06, y:-0.15 }, trevally:{ t:0.07, y:-0.15 },
  scat:{ t:0.03, y:-0.1 }, butterfly:{ t:0.025, y:-0.05 }, bluetang:{ t:0.025, y:-0.1 }, clown:{ t:0.03, y:-0.1 }, goldfish:{ t:0.03, y:-0.1, lip:'Mid' }, koi:{ t:0.04, y:-0.2 }, carp:{ t:0.04, y:-0.25 },
  puffer:{ t:0.025, y:-0.05, th:1.4 }, parrot:{ t:0.035, y:-0.1, th:1.6, part:'EyeW' }, sunfish:{ t:0.03, y:-0.05, open:0.4 }, milkfish:{ t:0.035, y:-0.15 }, mullet:{ t:0.035, y:-0.2 },
  mudskipper:{ t:0.06, y:-0.35, th:1.2 }, bigskipper:{ t:0.06, y:-0.35, th:1.2 }, anchovy:{ type:'sub', t:0.09, y:-0.4, t0:0.02 }, loach:{ type:'sub', t:0.05, y:-0.6, t0:0.02 },
  hillstream:{ type:'sub', t:0.06, y:-0.8, t0:0.05 }, salmon:{ t:0.08, y:-0.15 }, trout:{ t:0.08, y:-0.15 }, ayu:{ t:0.06, y:-0.2 }, tilapia:{ t:0.05, y:-0.1, lip:'Mid' }, bonito:{ t:0.06, y:-0.15 },
  tarpon:{ t:0.07, y:0.15, th:1.2 }, cobia:{ t:0.07, y:-0.25 }, sailfish:{ t:0.05, y:-0.3 }, swordfish:{ t:0.05, y:-0.35 }, yellowcheek:{ t:0.1, y:-0.1, th:1.2 }, alligatorgar:{ t:0.03, y:-0.3 }, napoleon:{ t:0.045, y:-0.2, th:1.4 },
  whiting:{ t:0.045, y:-0.3 }, tidegoby:{ t:0.08, y:-0.3, th:1.2 }, groupie:{ t:0.1, y:-0.15, th:1.3 }, climbperch:{ t:0.06, y:-0.1 }, grasscarp:{ t:0.045, y:-0.15 }, nurseshark:{ type:'sub', t:0.1, y:-0.7, t0:0.03 }, nurseshark_xanthic:{ type:'sub', t:0.1, y:-0.7, t0:0.03 },
  mackerel:{ t:0.06, y:-0.15 }, oarfish:{ t:0.04, y:0.0 }, sicyo:{ type:'sub', t:0.06, y:-0.55, t0:0.03 }, eleotris:{ t:0.1, y:-0.05, open:0.25 }, kuhlia:{ t:0.06, y:-0.1 },
  dolphin:{ t:0.11, y:-0.3, th:1.1 }, orca:{ t:0.13, y:-0.3, th:1.2 }, beluga:{ t:0.08, y:-0.25 }, sperm:{ type:'sub', t:0.24, y:-0.65, t0:0.04, th:1.3 }, whale:{ t:0.2, y:-0.2, th:1.4 }, bluewhale:{ t:0.2, y:-0.2, th:1.4 }, bluewhale_albino:{ t:0.2, y:-0.2, th:1.4 },
};
for (const id of Object.keys(SPECS)){ const S = SPECS[id]; if (S.gen) continue; const m = id in MOUTH ? MOUTH[id] : MOUTH[id.split('_')[0]];
  S.p = Object.assign({}, S.p, { mouth: m === false ? false : Object.assign({}, m || {}) }); S.c = Object.assign({ Mouth:'#2a1a18' }, S.c); }
