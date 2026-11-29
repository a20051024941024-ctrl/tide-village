/* ===== v1072 淡水 1:1 第 1 區：漁人碼頭（照 OpenStreetMap 的真實位置蓋）=====
   作者 00:02：「我說你做場景沒辦法一開始就設定好嗎」→ 新流程：先抓真實地圖、給作者看配置圖、確認了才蓋。
   作者 00:10 選「完全 1:1、加渡輪」。資料在 places/tamsui/harbor.json（scratchpad/osmw/gen_harbor.py 從 OSM 產生）。
   本地座標 px 往西、pz 往北（公尺），原點＝city.json 的 earth（25.1834, 121.4108）。
   地圖資料 © OpenStreetMap 貢獻者（ODbL）。
   現在只在試做版（網址加 ?tsu2，或 localStorage tide.tsu2=1）用；確定了再換掉舊的。 */
export async function build(A){
  const { THREE, mergeGeometries, scene, colliders, WATER_LEVEL, TSU, TSU_G, TSU2_BR, tsuW, tsuTex, cityData, cityApplyTsu } = A;
  const C = await cityData('tamsui'), CD = (C && C.dem) || { file: 'places/tamsui/dem.bin', n: 151, cell: 103.74 }; if (C) cityApplyTsu(C);
  const H = TSU.H = await (await fetch('places/tamsui/harbor.json?v=1074')).json();
  const buf = await (await fetch(CD.file + '?v=1057')).arrayBuffer(), DEM = new Int16Array(buf), N = CD.n, CELL = CD.cell;
  const g = new THREE.Group(); g.position.set(TSU.ox, TSU_G, TSU.oz); g.rotation.y = Math.PI; scene.add(g); g.visible = false;
  let sd = 7; const rand = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), pick = a => a[Math.floor(rand() * a.length)];
  const Mt = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o || {})), BOX = new THREE.BoxGeometry(1, 1, 1);
  const box = (p, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(BOX, m); o.scale.set(w, h, d); o.position.set(x, y, z); p.add(o); return o; };
  const cyl = (p, r0, r1, h, m, x, y, z, seg) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg || 12), m); o.position.set(x, y, z); p.add(o); return o; };
  const GL = TSU.glow = []; const glow = (c, d0, n1, base) => { const m = new THREE.MeshStandardMaterial({ color: base || '#222', emissive: c, emissiveIntensity: n1, roughness: 0.6 }); GL.push([m, d0, n1]); return m; };
  const sign = (p, txt, bg, fg, w, h, x, y, z, ry, lit) => { const t = tsuTex(txt, bg, fg, 512, Math.round(512 * h / w)), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissiveMap: lit ? t : null, emissive: lit ? '#ffffff' : '#000000', emissiveIntensity: lit ? 0.1 : 0 }); if (lit) GL.push([m, 0.1, 0.9]);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); s.position.set(x, y, z); s.rotation.y = ry || 0; p.add(s); return s; };
  const canvasTex = (w, h, draw, rep) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.repeat.set(rep[0], rep[1]); return t; };
  const WY = TSU.WY = WATER_LEVEL - TSU_G, TOP = -0.1, DECK = 0.125;
  TSU.flags = []; TSU.kites = []; TSU.ferry = null; TSU.led = []; TSU.cab = null; TSU.boats = []; TSU.gulls = [];
  /* ---- 點在不在多邊形裡（遊戲邏輯也用同一份） ---- */
  const pipRing = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++){ const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const inPolys = (P, x, z) => P.some(p => pipRing(p.o, x, z) && !p.h.some(h => pipRing(h, x, z)));
  const isLand = (x, z) => inPolys(H.land, x, z);
  /* ---- 地面：照真實海岸線的一大塊地（漁港、河口挖空）＋防波堤＋木棧道 ---- */
  const shapeOf = p => { const s = new THREE.Shape(p.o.map(([x, z]) => new THREE.Vector2(x, -z))); for (const h of p.h) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); return s; };
  const slab = (P, depth, top, mat) => { const geo = new THREE.ExtrudeGeometry(P.map(shapeOf), { depth, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, top - depth, 0); const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); return m; };
  const tileT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d3cab7'; c.fillRect(0, 0, w, h); c.strokeStyle = '#bdb3a0'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); c.strokeRect(w / 2, 0, 0, h); c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); for (let i = 0; i < 60; i++){ c.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`; c.fillRect(Math.random() * w, Math.random() * h, 6, 6); } }, [1 / 4, 1 / 4]);
  const quayM = Mt('#9d978b'), stoneM = Mt('#a59f94', { roughness: 0.95 });
  /* v1074 作者：「那個路很明顯沒接好」→ 草地、水邊地磚、路全部畫在同一張地面圖上（路口、轉彎是圓的、接得起來），以前路是一段一段的長條疊在地上 */
  { const [X0, X1, Z0, Z1] = H.bounds, K = 1.6, W = Math.round((X1 - X0) * K), Hh = Math.round((Z1 - Z0) * K), cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const c = cv.getContext('2d');
    const P = (x, z) => [(x - X0) * K, (Z1 - z) * K], ring = r => { r.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.closePath(); };
    c.fillStyle = '#93c766'; c.fillRect(0, 0, W, Hh); for (let i = 0; i < W * Hh / 60; i++){ c.fillStyle = Math.random() < 0.5 ? 'rgba(70,130,50,.16)' : 'rgba(190,230,140,.2)'; c.fillRect(Math.random() * W, Math.random() * Hh, 2, 3); }
    if (H.quay){ c.save(); c.beginPath(); for (const p of H.quay){ ring(p.o); for (const h of p.h) ring(h); } c.clip('evenodd'); c.fillStyle = '#d6ccb8'; c.fillRect(0, 0, W, Hh); c.strokeStyle = 'rgba(150,138,118,.55)'; c.lineWidth = 1; for (let x = 0; x < W; x += 4 * K){ c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hh); c.stroke(); } for (let y = 0; y < Hh; y += 4 * K){ c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.restore(); }
    const road = (r, w, col) => { c.strokeStyle = col; c.lineWidth = w * K; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); r.p.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.stroke(); };
    const foot = H.roads.filter(r => /footway|cycleway|path|steps|pedestrian/.test(r.k)), car = H.roads.filter(r => !/footway|cycleway|path|steps|pedestrian/.test(r.k));
    for (const r of foot) road(r, r.w + 0.6, '#bfb29c'); for (const r of foot) road(r, r.w, '#e2d6bf');
    for (const r of car) road(r, r.w + 1.4, '#e8e2d6'); for (const r of car) road(r, r.w, '#6f7378');
    c.setLineDash([3 * K, 3 * K]); for (const r of car) if (r.w >= 8) road(r, 0.25, '#f4f1e6'); c.setLineDash([]);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / (X1 - X0), -1 / (Z1 - Z0)); t.offset.set(-X0 / (X1 - X0), -Z0 / (Z1 - Z0)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    slab(H.land, 4, TOP, [Mt('#ffffff', { map: t }), quayM]); }
  slab(H.breakwater, 0.1, TOP + 0.04, [stoneM, quayM]);
  const plankT = canvasTex(128, 32, (c, w, h) => { c.fillStyle = '#9a7d68'; c.fillRect(0, 0, w, h); c.fillStyle = '#7d6452'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 2, h); for (let i = 0; i < 40; i++){ c.fillStyle = `rgba(60,40,25,${Math.random() * 0.12})`; c.fillRect(Math.random() * w, Math.random() * h, 10, 2); } }, [1 / 2.6, 1 / 2.6]);
  slab(H.strip, 0.35, DECK, [Mt('#ffffff', { map: plankT }), Mt('#6e5442')]);
  /* ---- 沿著邊找「朝海的邊」：外面是河口那邊放護岸大石頭；木棧道朝海那邊放欄杆、路燈、長椅 ---- */
  const edges = (P, test) => { const out = []; for (const p of P) for (const r of [p.o, ...p.h]) for (let i = 0; i < r.length; i++){ const [x0, z0] = r[i], [x1, z1] = r[(i + 1) % r.length], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.5) continue; const tx = (x1 - x0) / L, tz = (z1 - z0) / L;
      let nx = tz, nz = -tx; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (inPolys([p], mx + nx * 1.5, mz + nz * 1.5)){ nx = -nx; nz = -nz; } if (test(mx, mz, nx, nz)) out.push({ x0, z0, x1, z1, L, tx, tz, nx, nz }); } return out; };
  const seaSide = (mx, mz, nx, nz) => !isLand(mx + nx * 4, mz + nz * 4) && (nz < -0.25 || mx > 440);
  { const E = edges(H.land, seaSide), rg = new THREE.DodecahedronGeometry(1, 0), pts = []; for (const e of E) for (let s = 0; s < e.L; s += 1.6) pts.push([e.x0 + e.tx * s + e.nx * (1 + rand() * 2.5), e.z0 + e.tz * s + e.nz * (1 + rand() * 2.5)]);
    const im = new THREE.InstancedMesh(rg, Mt('#7d7a74', { roughness: 0.95 }), pts.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3();
    pts.forEach(([x, z], i) => { const s0 = 0.8 + rand() * 0.8; q.setFromEuler(eu.set(rand() * 6, rand() * 6, rand() * 6)); sc.set(s0 * 1.3, s0 * 0.8, s0); m4.compose(new THREE.Vector3(x, WY - 0.3 + rand() * 0.8, z), q, sc); im.setMatrixAt(i, m4); }); g.add(im); }
  /* 木棧道：朝海那邊的欄杆（深咖啡直條＋白方柱）、路燈（白燈罩）、靠欄杆的長椅；兩座灰屋頂涼亭 */
  const railB = Mt('#5a3a2a', { roughness: 0.8 }), white = Mt('#f6f4ef', { roughness: 0.45 }), post = Mt('#2f3439'), lampM = glow('#ffe2a8', 0, 2.4, '#fff4d6'), benchM = Mt('#5a4232');
  const G1 = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const railBG = mergeGeometries([G1(2.8, 0.09, 0.16, 0, 1.12, 0), G1(2.8, 0.06, 0.08, 0, 0.2, 0), ...Array.from({ length: 10 }, (_, k) => G1(0.05, 0.9, 0.05, -1.1 + k * 0.245, 0.66, 0))]), railWG = mergeGeometries([G1(0.2, 1.2, 0.2, -1.4, 0.6, 0), G1(0.26, 0.06, 0.26, -1.4, 1.22, 0)]);
  const globeG = new THREE.SphereGeometry(0.26, 14, 10); globeG.scale(1, 1.3, 1);
  const SE = edges(H.strip, (mx, mz, nx, nz) => nz < -0.5); TSU.rail = SE; let acc = 0, bi = 0;
  for (const e of SE){ const ry = Math.atan2(-e.tz, e.tx); for (let s = 1.4; s < e.L - 1.4; s += 2.8){ const x = e.x0 + e.tx * s - e.nx * 0.25, z = e.z0 + e.tz * s - e.nz * 0.25;
      const r1 = new THREE.Mesh(railBG, railB), r2 = new THREE.Mesh(railWG, white); for (const r of [r1, r2]){ r.position.set(x, DECK, z); r.rotation.y = ry; g.add(r); }
      acc += 2.8; if (acc >= 14){ acc = 0; const p = new THREE.Group(); cyl(p, 0.06, 0.1, 3.9, post, 0, 1.95, 0, 8); const b = new THREE.Mesh(globeG, lampM); b.position.y = 4.27; p.add(b); p.position.set(x - e.nx * 0.5, DECK, z - e.nz * 0.5); g.add(p); const [wx, wz] = tsuW(p.position.x, p.position.z); colliders.push({ t: 'c', x: wx, z: wz, r: 0.2 }); }
      else if (acc === 8.4 && (bi++ % 2 === 0)){ const b = new THREE.Group(); box(b, 1.8, 0.08, 0.5, benchM, 0, 0.45, 0); box(b, 1.8, 0.5, 0.06, benchM, 0, 0.75, 0.24); for (const q of [-0.75, 0.75]) box(b, 0.08, 0.45, 0.5, Mt('#444'), q, 0.22, 0); const bx = x - e.nx * 0.7, bz = z - e.nz * 0.7; b.position.set(bx, DECK, bz); b.rotation.y = ry + Math.PI; g.add(b); const [wx, wz] = tsuW(bx, bz); colliders.push({ t: 'c', x: wx, z: wz, r: 0.6 }); } } }
  const pavilion = (x, z, ry) => { const pv = new THREE.Group(), colM = Mt('#4a3426'), roofM = Mt('#59606a', { roughness: 0.7 }); for (const lx of [-2.6, 2.6]) for (const lz of [-2.6, 2.6]){ box(pv, 0.32, 3.2, 0.32, colM, lx, 1.6, lz); const c = Math.cos(ry), s = Math.sin(ry), [wx, wz] = tsuW(x + lx * c + lz * s, z - lx * s + lz * c); colliders.push({ t: 'c', x: wx, z: wz, r: 0.25 }); }
    box(pv, 6.0, 0.25, 6.0, colM, 0, 3.3, 0); const rf = new THREE.Mesh(new THREE.ConeGeometry(4.9, 1.7, 4, 1), roofM); rf.rotation.y = Math.PI / 4; rf.position.set(0, 4.25, 0); pv.add(rf); box(pv, 6.6, 0.12, 6.6, roofM, 0, 3.47, 0); pv.position.set(x, DECK, z); pv.rotation.y = ry; g.add(pv); };
  pavilion(150, -112, 0.17); pavilion(-150, -162, 0.17);
  /* 路已經畫在地面圖上（v1074） */
  /* ---- 房子：真的位置和大小，長相用主島那套 Q 版街屋（圓角、暖色牆、窗框、遮雨棚、陽台、水塔）----
     v1073 作者：「雖然風格好像偏了對不對」→ 位置照真的、長相照我們的風格。每棟照地圖切成一間一間（7～9 公尺一間，彎的房子跟著彎），
     蓋完把同一種材質的合成一塊（幾百間房子也只有幾十個要畫的東西） */
  { const hg = new THREE.Group(), S = 1.6; TSU.bld = []; let k = 0;
    for (const b of H.buildings){ const hotel = b.id === H.hotel, fl = hotel ? 6 : Math.max(2, Math.min(6, b.lv || (2 + (rand() < 0.45 ? 1 : 0)))), [, , , , oa, sgn] = b.obb, Fx = -Math.sin(oa) * sgn, Fz = Math.cos(oa) * sgn; TSU.bld.push(b.p);
      const wallB = hotel ? '#fbf6ec' : null;
      for (const [cx, cz, uw, ud, ua] of b.u){ if (uw < 2.5 || ud < 2.5) continue; const sub = new THREE.Group(); sub.scale.setScalar(S); let th = -ua; if ((-Math.sin(ua)) * Fx + Math.cos(ua) * Fz < 0) th += Math.PI;
        sub.position.set(cx, TOP, cz); sub.rotation.y = th; hg.add(sub); const sd = (k++ * 7 + 3) | 0;
        try { A.twHouse(sub, { w: uw / S, d: ud / S, fl, front: ud / 2 / S, seed: sd, kind: hotel ? 'shop' : (rand() < 0.5 ? 'home' : 'shop'), wall: wallB || undefined, awn: hotel ? '#2f6fb3' : undefined }); } catch(e){ console.warn('tw', e); } } }
    hg.updateMatrixWorld(true); const bucket = new Map();
    hg.traverse(o => { if (!o.isMesh) return; let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const nm of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(nm)) geo.deleteAttribute(nm);
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); geo.applyMatrix4(o.matrixWorld); const m = o.material; if (!bucket.has(m)) bucket.set(m, []); bucket.get(m).push(geo); });
    for (const [m, list] of bucket){ const mg = mergeGeometries(list, false); if (!mg) continue; const mesh = new THREE.Mesh(mg, m); mesh.castShadow = false; mesh.receiveShadow = true; g.add(mesh); for (const q of list) q.dispose(); }
    hg.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  /* ---- 草地上的樹（Q 版圓樹，顏色深淺不一）＋路邊路燈 ---- */
  { const T = H.trees || [], trunkG = new THREE.CylinderGeometry(0.22, 0.32, 2.4, 7).translate(0, 1.2, 0), crownG = new THREE.IcosahedronGeometry(1.9, 1).translate(0, 3.6, 0);
    const ti = new THREE.InstancedMesh(trunkG, Mt('#7a5536'), T.length), ci = new THREE.InstancedMesh(crownG, Mt('#ffffff', { flatShading: true }), T.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), cc = new THREE.Color();
    T.forEach(([x, z, s0], i) => { m4.compose(new THREE.Vector3(x, TOP, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6), new THREE.Vector3(s0, s0 * (0.9 + rand() * 0.3), s0)); ti.setMatrixAt(i, m4); ci.setMatrixAt(i, m4); ci.setColorAt(i, cc.set(pick(['#5fae4e', '#4f9e45', '#78bd5a', '#3f8f44', '#8cc65e']))); const [wx, wz] = tsuW(x, z); colliders.push({ t: 'c', x: wx, z: wz, r: 0.4 * s0 }); });
    g.add(ti, ci);
    const LP = []; for (const r of H.roads){ if (/footway|cycleway|path|steps/.test(r.k)) continue; let acc2 = 0; for (let i = 0; i < r.p.length - 1; i++){ const [x0, z0] = r.p[i], [x1, z1] = r.p[i + 1], L = Math.hypot(x1 - x0, z1 - z0); for (let s2 = 0; s2 < L; s2 += 4){ acc2 += 4; if (acc2 < 28) continue; acc2 = 0; const nx = -(z1 - z0) / L, nz = (x1 - x0) / L, o = r.w / 2 + 0.8; LP.push([x0 + (x1 - x0) * s2 / L + nx * o, z0 + (z1 - z0) * s2 / L + nz * o]); } } }
    const pi2 = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 4.2, 6).translate(0, 2.1, 0), post, LP.length), gi = new THREE.InstancedMesh(globeG, lampM, LP.length);
    LP.forEach(([x, z], i) => { m4.makeTranslation(x, TOP, z); pi2.setMatrixAt(i, m4); m4.makeTranslation(x, TOP + 4.5, z); gi.setMatrixAt(i, m4); }); g.add(pi2, gi); }
  /* ---- 情人塔（真的位置）：白色高柱，玻璃觀景艙上下 ---- */
  { const tw = new THREE.Group(), blue = Mt('#2f6fb3', { roughness: 0.5 }); box(tw, 14, 4, 14, white, 0, 2, 0); box(tw, 14.2, 0.4, 14.2, blue, 0, 4.1, 0); cyl(tw, 1.4, 1.8, 62, white, 0, 33, 0, 20);
    for (let k = 0; k < 6; k++) cyl(tw, 1.45, 1.45, 0.25, Mt('#9fc6e8'), 0, 10 + k * 9, 0, 20); const tl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), glow('#ff3b2f', 0.4, 2.6, '#fff')); tl.position.y = 70.3; tw.add(tl); cyl(tw, 0.3, 0.5, 6, Mt('#d8d8d8'), 0, 67, 0, 8);
    const cab = new THREE.Group(); cab.add(new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 3.4, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#6fb6e8', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.7, side: THREE.DoubleSide })));
    for (const y of [-1.8, 1.8]){ const r = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.9, 0.4, 28), white); r.position.y = y; cab.add(r); } cab.position.y = 8; tw.add(cab); TSU.cab = cab; tw.position.set(H.tower[0], TOP, H.tower[1]); g.add(tw);
    const [wx, wz] = tsuW(H.tower[0], H.tower[1]); colliders.push({ t: 'b', x: wx, z: wz, hw: 7.2, hd: 7.2 }); }
  /* ---- 情人橋（真的位置）：從木棧道往北跨過漁港，白色斜塔在北岸，鋼索像一片帆 ---- */
  { const B = TSU2_BR, [ax, az] = B.a, [bx, bz] = B.b, L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, pts = [], wh = Mt('#f8f8f6', { roughness: 0.35 }), bg = new THREE.Group();
    const yAt = u => B.y0 + (B.y1 - B.y0) * u + B.up * Math.sin(u * Math.PI);
    for (let i = 0; i <= 60; i++){ const u = i / 60; pts.push([ax + tx * L * u, yAt(u), az + tz * L * u]); }
    const P = [], I = [], W = B.w + 0.1; for (const [x, y, z] of pts) for (const [s, dy] of [[-1, 0], [1, 0], [1, -0.9], [-1, -0.9]]) P.push(x + nx * W * s, y + dy, z + nz * W * s);
    for (let i = 0; i < pts.length - 1; i++){ const o = i * 4, n = o + 4; for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) I.push(o + a, n + a, o + b, o + b, n + a, n + b); }
    const gd = new THREE.BufferGeometry(); gd.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gd.setIndex(I); gd.computeVertexNormals(); bg.add(new THREE.Mesh(gd, Mt('#f3f1ec', { roughness: 0.4, side: THREE.DoubleSide })));
    const lm = glow('#ffd27a', 0, 2.6, '#fff1cf'), im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), lm, pts.length * 2), m4 = new THREE.Matrix4(); let k = 0;
    for (const [x, y, z] of pts) for (const s of [-1, 1]){ m4.makeTranslation(x + nx * W * s, y + 1.15, z + nz * W * s); im.setMatrixAt(k++, m4); } bg.add(im);
    for (let i = 0; i < pts.length; i += 2) for (const s of [-1, 1]){ const [x, y, z] = pts[i]; box(bg, 0.08, 1.1, 0.08, white, x + nx * W * s, y + 0.55, z + nz * W * s); }
    { const geoR = [], q = [-1, 1]; for (const s of q){ const c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x + nx * W * s, y + 1.12, z + nz * W * s))); bg.add(new THREE.Mesh(new THREE.TubeGeometry(c, 80, 0.06, 5), white)); } }
    for (const u of [0.25, 0.5, 0.75]){ const i = Math.round(u * 60), [x, y, z] = pts[i]; cyl(bg, 0.7, 0.9, y - WY + 0.1, Mt('#e6e6e2'), x, (y + WY) / 2 - 0.5, z, 10); }
    /* 斜塔：北岸那頭，往南斜 */
    const base = new THREE.Vector3(bx - tx * 6 + nx * 4, TOP, bz - tz * 6 + nz * 4), top = new THREE.Vector3(bx - tx * 30 + nx * 2, 42, bz - tz * 30 + nz * 2), mh = base.distanceTo(top);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, mh, 12), wh); mast.position.copy(base).lerp(top, 0.5); mast.lookAt(top); mast.rotateX(Math.PI / 2); bg.add(mast);
    const ml = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), glow('#ff3b2f', 0.3, 2.4, '#fff')); ml.position.copy(top); bg.add(ml);
    const cp = []; for (let i = 6; i <= 54; i += 4){ const [x, y, z] = pts[60 - i]; cp.push(new THREE.Vector3(x, y + 1.2, z), base.clone().lerp(top, 0.3 + 0.68 * (i / 54))); }
    bg.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cp), new THREE.LineBasicMaterial({ color: '#f2f2f2', transparent: true, opacity: 0.6 })));
    g.add(bg); const [wx, wz] = tsuW(base.x, base.z); colliders.push({ t: 'c', x: wx, z: wz, r: 1.8 }); TSU.brPts = pts; }
  /* ---- 漁港：遊艇碼頭的浮動棧橋、停著的漁船和遊艇 ---- */
  const hullGeo = (w, l, h) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, -l / 2); sh.lineTo(w / 2, -l / 2); sh.lineTo(w / 2, l * 0.18); sh.quadraticCurveTo(w / 2, l * 0.42, 0, l / 2); sh.quadraticCurveTo(-w / 2, l * 0.42, -w / 2, l * 0.18); sh.closePath();
    const gg = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.18, bevelSegments: 2, curveSegments: 8 }); gg.rotateX(-Math.PI / 2); gg.translate(0, -h / 2, 0); return gg; };
  const HG = hullGeo(2.8, 8.6, 1.1), HGy = hullGeo(2.4, 7.8, 0.9), glass = Mt('#2b4258', { roughness: 0.15, metalness: 0.2 }), mastM = Mt('#d9d9d4', { roughness: 0.5 }), blue = Mt('#2f6fb3', { roughness: 0.5 }), wood = Mt('#8a6a4e');
  const boat = (x, z, ry, yacht) => { const b = new THREE.Group();
    if (yacht){ b.add(new THREE.Mesh(HGy, white)); box(b, 2.5, 0.16, 6.4, blue, 0, 0.28, -0.4); box(b, 1.7, 0.75, 2.8, white, 0, 0.85, -0.3); box(b, 1.72, 0.3, 2.5, glass, 0, 0.95, -0.3); cyl(b, 0.045, 0.06, 10, mastM, 0, 5.8, 0.4, 6); }
    else { const c = pick(['#e9edf0', '#2a62b8', '#c8402e', '#f2c230', '#3f9a5a']); b.add(new THREE.Mesh(HG, Mt(c, { roughness: 0.5 }))); box(b, 2.95, 0.22, 7.2, white, 0, 0.62, -0.5); box(b, 2.0, 1.7, 2.4, white, 0, 1.45, -1.8); box(b, 2.04, 0.45, 2.1, glass, 0, 1.75, -1.8); cyl(b, 0.05, 0.06, 3.6, mastM, 0, 2.5, 1.2, 6); }
    b.position.set(x, WY + 0.25, z); b.rotation.y = ry; g.add(b); TSU.boats.push(b); };
  for (const pr of H.piers){ for (let i = 0; i < pr.length - 1; i++){ const [x0, z0] = pr[i], [x1, z1] = pr[i + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 2) continue; const m = box(g, 1.6, 0.4, L, wood, (x0 + x1) / 2, WY + 0.35, (z0 + z1) / 2); m.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      if (L > 8) for (let s = 5; s < L - 3; s += 7) if (rand() < 0.7){ const u = s / L, sd2 = rand() < 0.5 ? -1 : 1, ax = (z1 - z0) / L * 2.4 * sd2, az = -(x1 - x0) / L * 2.4 * sd2; boat(x0 + (x1 - x0) * u + ax, z0 + (z1 - z0) * u + az, Math.atan2(x1 - x0, z1 - z0), L < 30); } } }
  /* 防波堤內側（漁港那邊）停一排漁船 */
  { const E = edges(H.land, (mx, mz, nx, nz) => nz > 0.6 && mz < -50 && mz > -115 && mx > -40 && mx < 240 && !isLand(mx + nx * 6, mz + nz * 6)); for (const e of E) for (let s = 6; s < e.L - 6; s += 11) if (rand() < 0.75) boat(e.x0 + e.tx * s + e.nx * 3.2, e.z0 + e.tz * s + e.nz * 3.2, Math.atan2(e.tx, e.tz), false); }
  /* ---- 阿海的浮動碼頭（坐船來回）：防波堤內側、情人橋旁邊 ---- */
  { const D = TSU.dock2 = { x: 60, z0: -91.5, z1: -74, w: 1.4 }, dk = new THREE.Group(), L = D.z1 - D.z0; box(dk, D.w * 2, 0.35, L, wood, 0, 0, 0);
    for (let k = 0; k < L; k += 3){ const f = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 10), Mt('#d84a3a')); f.rotation.z = Math.PI / 2; f.position.set(0, -0.35, -L / 2 + k); dk.add(f); }
    for (const s of [-1, 1]) box(dk, 0.08, 1, L, white, s * D.w, 0.55, 0); dk.position.set(D.x, -0.05, (D.z0 + D.z1) / 2); g.add(dk);
    const p = new THREE.Group(); cyl(p, 0.06, 0.06, 2.4, Mt('#444'), 0, 1.2, 0, 6); sign(p, '⛴️ 渡船頭・回家', '#1c3f7a', '#ffffff', 2.6, 0.8, 0, 2.3, 0, Math.PI, true); p.position.set(D.x + 2.6, TOP, D.z0 - 3); g.add(p); TSU.sign = { x: TSU.ox - p.position.x, z: TSU.oz - p.position.z }; }
  /* ---- 外防波堤尾端的紅色燈塔（真的垂釣區就在這附近） ---- */
  { const lh = new THREE.Group(); cyl(lh, 1.1, 1.4, 8, Mt('#c8402e'), 0, 4, 0); for (let k = 0; k < 2; k++) cyl(lh, 1.42 - k * 0.1, 1.45 - k * 0.1, 0.6, white, 0, 2.6 + k * 3, 0);
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), glow('#fff2c0', 0.5, 3, '#fff')); t.position.y = 8.6; lh.add(t); lh.position.set(518, TOP, -70); g.add(lh); TSU.lhLamp = t; const [wx, wz] = tsuW(518, -70); colliders.push({ t: 'c', x: wx, z: wz, r: 1.5 }); }
  /* ---- 木棧道上的攤車和「淡水漁人碼頭」立牌（橋下那一段） ---- */
  TSU.stalls = []; { const STALL = [['烤魷魚', '#c8402e', 36, -124.5], ['霜淇淋', '#2f89c7', 52, -121.8], ['魚丸湯', '#3f9a5a', 68, -119.0], ['酸梅湯', '#8a3a7a', 84, -116.3]];
    for (const [nm, col, x, z] of STALL){ const s = new THREE.Group(); box(s, 2.2, 0.9, 1.1, Mt(col, { roughness: 0.5 }), 0, 0.75, 0); box(s, 2.3, 0.08, 1.2, white, 0, 1.24, 0); cyl(s, 0.04, 0.04, 2.4, Mt('#ddd'), 0, 2.1, 0.2, 6);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.7, 8, 1, true), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.6 })); um.position.set(0, 3.3, 0.2); s.add(um); sign(s, nm, '#fff7e0', col, 1.9, 0.5, 0, 1.6, 0.62, 0, true);
      s.position.set(x, DECK, z); s.rotation.y = 0.17 + Math.PI; g.add(s); const [wx, wz] = tsuW(x, z); colliders.push({ t: 'b', x: wx, z: wz, hw: 1.2, hd: 0.7 }); TSU.stalls.push([x, z - 1.3]); } }
  /* 小店（釣具、伴手禮、雜貨）：木棧道上三間小木屋 */
  for (const [nm, col, x, z] of [['釣具店', '#2f6fb3', 100, -110.6], ['海風伴手禮', '#d8602e', 116, -107.8], ['雜貨店', '#3f9a5a', 132, -105]]){ const s = new THREE.Group(); box(s, 4, 2.8, 2.6, Mt('#efe6d6'), 0, 1.4, 0); box(s, 4.4, 0.25, 3.0, Mt(col), 0, 2.95, 0); box(s, 2.2, 1.9, 0.06, Mt('#5c7896', { roughness: 0.3 }), 0, 1.1, 1.31);
    const aw = box(s, 4.2, 0.08, 1.2, Mt(col), 0, 2.5, 1.8); aw.rotation.x = 0.3; sign(s, nm, '#ffffff', col, 3.2, 0.6, 0, 3.4, 1.32, 0, true); s.position.set(x, DECK, z); s.rotation.y = Math.PI + 0.17; g.add(s); const [wx, wz] = tsuW(x, z); colliders.push({ t: 'b', x: wx, z: wz, hw: 2.1, hd: 1.4 }); }
  { const p = new THREE.Group(); box(p, 6.4, 1.2, 1.1, Mt('#8d857a'), 0, 0.5, 0); sign(p, '淡水漁人碼頭', '#1d4f7a', '#ffffff', 6, 1.2, 0, 1.75, 0.58, 0, true); box(p, 6.2, 1.3, 0.12, Mt('#1d4f7a'), 0, 1.75, 0.5); p.position.set(22, DECK, -116); p.rotation.y = Math.PI + 0.17; g.add(p); const [wx, wz] = tsuW(22, -116); colliders.push({ t: 'b', x: wx, z: wz, hw: 3.3, hd: 0.7 }); }
  /* ---- 海鷗 ---- */
  { const gm = Mt('#f4f4f4'); for (let i = 0; i < 10; i++){ const b = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), gm); body.scale.set(1, 0.7, 1.8); b.add(body); for (const s of [-1, 1]){ const w = box(b, 1.1, 0.04, 0.4, gm, s * 0.6, 0, 0); w.userData.s = s; } b.userData = { r: 20 + rand() * 40, c: new THREE.Vector3(-200 + rand() * 500, 14 + rand() * 12, -160 - rand() * 80), sp: 0.12 + rand() * 0.2, ph: rand() * 6 }; g.add(b); TSU.gulls.push(b); } }
  /* ---- 四周：真實高度資料，1:1（觀音山在南邊對岸約 5 公里、淡水鎮的山坡在北邊）；碼頭這一區挖掉 ---- */
  { const n = N, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = [], [X0, X1, Z0, Z1] = H.bounds;
    const cS = new THREE.Color('#d8c79a'), cG = new THREE.Color('#5f8a4f'), cD = new THREE.Color('#3f6640'), cT = new THREE.Color('#8fa874'), cU = new THREE.Color('#a39d92'), tmp = new THREE.Color();
    const X = c => -(c - 75) * CELL, Z = r => (75 - r) * CELL, inside = (x, z) => x > X0 - 110 && x < X1 + 110 && z > Z0 - 110 && z < Z1 + 110;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++){ const i = r * n + c, e = DEM[i], x = X(c), z = Z(r), y = e <= 0 || inside(x, z) ? -40 : 0.5 + e; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const sl = Math.abs(DEM[Math.min(n * n - 1, i + 1)] - DEM[Math.max(0, i - 1)]) + Math.abs(DEM[Math.min(n * n - 1, i + n)] - DEM[Math.max(0, i - n)]);
      if (e <= 3) tmp.copy(cS); else if (e < 40 && sl < 12) tmp.copy(cU).lerp(cG, 0.3); else tmp.copy(cG).lerp(cD, Math.min(1, sl / 90)).lerp(cT, Math.min(1, Math.max(0, (e - 250) / 350))); col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b; }
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++){ const a = r * n + c, b = a + 1, d = a + n, e2 = d + 1; idx.push(a, d, b, b, d, e2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const far = new THREE.Mesh(geo, TSU.farM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: '#000000' })); far.position.y = WY; far.frustumCulled = false; g.add(far);
    const hm = TSU.farB = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, emissive: '#ffcf8a', emissiveIntensity: 0 }), cand = [];
    for (let r = 2; r < n - 2; r++) for (let c = 2; c < n - 2; c++){ const i = r * n + c, e = DEM[i]; if (e < 4 || e > 60) continue; const sl = Math.abs(DEM[i + 1] - DEM[i - 1]) + Math.abs(DEM[i + n] - DEM[i - n]); if (sl > 18 || inside(X(c), Z(r))) continue; cand.push(i); }
    const K = Math.min(1800, cand.length * 3), im = new THREE.InstancedMesh(BOX, hm, K), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), cc = new THREE.Color();
    for (let k = 0; k < K; k++){ const i = cand[Math.floor(rand() * cand.length)], r = Math.floor(i / n), c = i % n, w = 12 + rand() * 18, h = 6 + rand() * (DEM[i] < 15 ? 30 : 16);
      m4.compose(new THREE.Vector3(X(c) + (rand() - 0.5) * CELL, 0.5 + DEM[i] + h / 2 + WY, Z(r) + (rand() - 0.5) * CELL), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand()), new THREE.Vector3(w, h, w)); im.setMatrixAt(k, m4); im.setColorAt(k, cc.set(pick(['#e8e2d6', '#d6cfc2', '#c9c3b8', '#b8c0c4']))); }
    im.frustumCulled = false; g.add(im);
    const fw = new THREE.Mesh(new THREE.CircleGeometry(9000, 64), TSU.farW = new THREE.MeshStandardMaterial({ color: '#3b6d93', roughness: 0.35, metalness: 0.1 })); fw.rotation.x = -Math.PI / 2; fw.position.y = WY - 0.06; fw.renderOrder = -3; g.add(fw); }
  g.traverse(o => { if (o.isMesh) o.userData.keep = true; });
  return { g, BW: null };
}
