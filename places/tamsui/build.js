// 潮汐釣魚村・淡水漁人碼頭的場景（全球主城第 1 階段 v1058：每座城的蓋法放在自己的資料夾，進城才下載）。
// 原本寫在 js/game.js 的 tsuBuild 裡，原封不動搬過來；需要的東西由 game.js 傳進來（A）。
// 本地座標 px＝往西、pz＝往北（群組轉 180 度）。資料在 city.json，真實地形高度在 dem.bin（地形資料：AWS Terrain Tiles（SRTM 等公開資料））。
export async function build(A){
  const { GLTFLoader } = A; const { THREE, RoundedBoxGeometry, mergeGeometries, scene, colliders, WATER_LEVEL, TSU, TSU_BR, TSU_DK, TSU_G, TSU_R, tsuW, tsuBridgeY, tsuTex, cityData, cityApplyTsu } = A;
  const C = await cityData('tamsui'), CD = (C && C.dem) || { file: 'places/tamsui/dem.bin', n: 151, cell: 103.74, scale: 0.032 }; if (C) cityApplyTsu(C);
  const buf = await (await fetch(CD.file + '?v=1057')).arrayBuffer(), DEM = new Int16Array(buf), N = CD.n, CELL = CD.cell;
  const g = new THREE.Group(); g.position.set(TSU.ox, TSU_G, TSU.oz); g.rotation.y = Math.PI; scene.add(g); g.visible = false;   /* 木棧道比水面高 1.36 公尺（不到要撈網的 1.6） */
  let sd = 11; const rand = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), pick = a => a[Math.floor(rand() * a.length)];
  const Mt = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o || {})), BOX = new THREE.BoxGeometry(1, 1, 1), RB = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);
  const box = (p, w, h, d, m, x, y, z, rnd) => { const o = new THREE.Mesh(rnd ? RB : BOX, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.receiveShadow = true; p.add(o); return o; };
  const cyl = (p, r0, r1, h, m, x, y, z, seg) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg || 14), m); o.position.set(x, y, z); p.add(o); return o; };
  const GL = TSU.glow = []; const glow = (c, d0, n1, base) => { const m = new THREE.MeshStandardMaterial({ color: base || '#222', emissive: c, emissiveIntensity: n1, roughness: 0.6 }); GL.push([m, d0, n1]); return m; };
  const sign = (p, txt, bg, fg, w, h, x, y, z, ry, lit) => { const t = tsuTex(txt, bg, fg, 512, Math.round(512 * h / w)), m = lit ? new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.1, roughness: 0.6 }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
    if (lit) GL.push([m, 0.1, 0.9]); const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); s.position.set(x, y, z); s.rotation.y = ry || 0; p.add(s); return s; };
  const noFog = gr => { const keep = new Set(GL.map(q => q[0])), done = new Map(); gr.traverse(o => { const m = o.material; if (!m || keep.has(m) || (TSU.led && TSU.led.includes(o))) return; if (!done.has(m)){ const c = m.clone(); c.fog = false; done.set(m, c); } o.material = done.get(m); }); };   /* v1060 不吃霧（照燈的材質不動，晚上才會亮） */
  const WY = TSU.WY = WATER_LEVEL - TSU_G;   /* 群組裡的水面高度 */
  const wood = Mt('#9a7d68'), wood2 = Mt('#76604f'), rail = Mt('#efe9dc', { roughness: 0.5 }), stone = Mt('#a49d92'), tile = Mt('#c9b79c'), tile2 = Mt('#b49f83'), white = Mt('#f6f4ef', { roughness: 0.45 }), blue = Mt('#2f6fb3', { roughness: 0.5 });
  /* ---- 弧形木棧道（29 段）＋欄杆＋長椅 ---- */
  const BW = []; for (let i = -14; i <= 14; i++){ const a = i * 0.045; BW.push([Math.sin(a) * TSU_R, -Math.cos(a) * TSU_R + TSU_R, a]); }
  /* v1066 作者給了真的照片：「差很多的感覺」→ 照片的樣子：灰褐色的窄木板橫著鋪、深咖啡木欄杆（直條）＋白色方柱、靠欄杆放的深色長椅、頂上一顆白燈罩的直路燈、木棧道上一座灰屋頂的涼亭 */
  const G1 = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const plankG = mergeGeometries(Array.from({ length: 8 }, (_, k) => G1(0.03, 0.02, 6.96, -1.22 + k * 0.35, 0.13, 2.5)));
  const railBG = mergeGeometries([G1(2.8, 0.09, 0.16, 0, 1.12, -0.95), G1(2.8, 0.06, 0.08, 0, 0.2, -0.95), ...Array.from({ length: 10 }, (_, k) => G1(0.05, 0.9, 0.05, -1.1 + k * 0.245, 0.66, -0.95))]);
  const railWG = mergeGeometries([G1(0.2, 1.2, 0.2, -1.375, 0.6, -0.95), G1(0.26, 0.06, 0.26, -1.375, 1.22, -0.95)]);
  const railB = Mt('#5a3a2a', { roughness: 0.8 });
  for (const [x, z, a] of BW){ const s = new THREE.Group(); box(s, 2.75, 0.25, 7, wood, 0, 0, 2.5); s.add(new THREE.Mesh(plankG, wood2));
    if (Math.abs(a - TSU_DK.a) > 0.03){ s.add(new THREE.Mesh(railBG, railB)); s.add(new THREE.Mesh(railWG, white)); } box(s, 2.8, 3.2, 0.5, stone, 0, -1.8, -0.7);   /* v1049 作者：「還有柵欄」→ 接浮動碼頭的那一段木棧道不放欄杆，走出去不會穿過欄杆 */
    s.position.set(x, 0, z); s.rotation.y = -a; g.add(s); }
  /* 長椅：面向河口，每隔幾段一張 */
  const benchM = Mt('#5a4232');
  const bench = (x, z, ry, m) => { const b = new THREE.Group(); box(b, 1.8, 0.08, 0.5, m || wood, 0, 0.45, 0); box(b, 1.8, 0.5, 0.06, m || wood, 0, 0.75, 0.24); for (const s of [-0.75, 0.75]) box(b, 0.08, 0.45, 0.5, Mt('#444'), s, 0.22, 0); b.position.set(x, 0.12, z); b.rotation.y = ry; g.add(b); };
  /* 長椅：靠著欄杆，面向木棧道（照片的樣子） */
  for (const i of [-10, -6, -2, 3, 7, 11]){ const [x, z, a] = BW[i + 14], lz = -0.42, bx = x - Math.sin(a) * lz, bz = z + Math.cos(a) * lz; bench(bx, bz, Math.PI - a, benchM); const [wx, wz] = tsuW(bx, bz); colliders.push({ t: 'c', x: wx, z: wz, r: 0.6 }); }
  /* ---- 廣場：地磚、花台、彩旗 ---- */
  box(g, 95, 0.2, 38, tile, 10.5, -0.2, 25); for (let i = 0; i < 18; i++) box(g, 0.08, 0.01, 38, tile2, -37 + i * 5.5, -0.09, 25); for (let j = 0; j < 7; j++) box(g, 95, 0.01, 0.08, tile2, 10.5, -0.09, 6.5 + j * 5.5);
  for (const [x, z] of [[-30, 30], [-14, 32], [34, 30], [48, 22]]){ box(g, 4, 0.6, 2, Mt('#9a8a74'), x, 0.2, z); for (let k = 0; k < 6; k++){ const f = new THREE.Mesh(new THREE.SphereGeometry(0.35 + rand() * 0.2, 8, 6), Mt(pick(['#ff7fa8', '#ffd25a', '#ff6a3d', '#c48cff', '#6fd06f']))); f.position.set(x - 1.5 + k * 0.6, 0.65, z + (rand() - 0.5)); g.add(f); } const [wx, wz] = tsuW(x, z); colliders.push({ t: 'b', x: wx, z: wz, hw: 2.1, hd: 1.1 }); }
  const flags = TSU.flags = []; for (const i of [-13, -10, 10, 13]){ const [x, z, a] = BW[i + 14], p = new THREE.Group(); cyl(p, 0.05, 0.06, 5, Mt('#888'), 0, 2.5, 0, 6);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.6, 6, 1), new THREE.MeshStandardMaterial({ color: pick(['#ff6a3d', '#2f89c7', '#ffd25a', '#3fbf9d', '#e8473a']), side: THREE.DoubleSide, roughness: 0.7 })); fl.position.set(0.32, 4, 0); p.add(fl); flags.push(fl);
    p.position.set(x, 0, z + 6.2 * Math.cos(a)); p.rotation.y = -a; g.add(p); }
  /* ---- 路燈（暖黃色，晚上會亮） ---- */
  const lampM = glow('#ffe2a8', 0, 2.4, '#fff4d6'), post = Mt('#2f3439');
  /* v1066 照片的路燈：深色直柱子，頂上一顆白色燈罩，沿著靠海那邊的欄杆一路排過去 */
  const globeG = new THREE.SphereGeometry(0.26, 14, 10); globeG.scale(1, 1.3, 1);
  for (const i of [-13, -10, -7, -4, 4, 7, 10, 13]){ const [x, z, a] = BW[i + 14], lx = 1.35, lz = -0.55, px = x + Math.cos(a) * lx - Math.sin(a) * lz, pz = z + Math.sin(a) * lx + Math.cos(a) * lz, p = new THREE.Group();
    cyl(p, 0.06, 0.1, 3.9, post, 0, 1.95, 0, 8); cyl(p, 0.14, 0.14, 0.12, post, 0, 0.2, 0, 10); cyl(p, 0.1, 0.07, 0.14, post, 0, 3.92, 0, 10);
    const b = new THREE.Mesh(globeG, lampM); b.position.y = 4.27; p.add(b); const cp = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 10), post); cp.position.y = 4.66; p.add(cp);
    p.position.set(px, 0, pz); g.add(p); const [wx, wz] = tsuW(px, pz); colliders.push({ t: 'c', x: wx, z: wz, r: 0.2 }); }
  /* v1066 木棧道中間的涼亭：四根深色柱子、灰色四角屋頂（照片裡木棧道上那座） */
  { const [x, z, a] = BW[14], pv = new THREE.Group(), colM = Mt('#4a3426'), roofM = Mt('#59606a', { roughness: 0.7 });
    for (const lx of [-2.6, 2.6]) for (const lz of [-0.25, 5.25]){ box(pv, 0.32, 3.2, 0.32, colM, lx, 1.6, lz); const qx = x + Math.cos(a) * lx - Math.sin(a) * lz, qz = z + Math.sin(a) * lx + Math.cos(a) * lz, [wx, wz] = tsuW(qx, qz); colliders.push({ t: 'c', x: wx, z: wz, r: 0.25 }); }
    box(pv, 6.0, 0.25, 6.2, colM, 0, 3.3, 2.5); const rf = new THREE.Mesh(new THREE.ConeGeometry(4.9, 1.7, 4, 1), roofM); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 1.05); rf.position.set(0, 4.25, 2.5); pv.add(rf);
    box(pv, 6.6, 0.12, 6.8, roofM, 0, 3.47, 2.5); cyl(pv, 0.04, 0.04, 0.7, post, 0, 5.3, 2.5, 6);
    pv.position.set(x, 0, z); pv.rotation.y = -a; g.add(pv); }
  /* ---- 攤車：烤魷魚、霜淇淋、魚丸湯、酸梅湯（陽傘＋車＋招牌） ---- */
  const STALL = [['烤魷魚', '#c8402e', -22, 14], ['霜淇淋', '#2f89c7', -8, 16], ['魚丸湯', '#3f9a5a', 8, 16], ['酸梅湯', '#8a3a7a', 24, 14]];
  TSU.stalls = [];
  for (const [nm, col, x, z] of STALL){ const s = new THREE.Group(); box(s, 2.2, 0.9, 1.1, Mt(col, { roughness: 0.5 }), 0, 0.75, 0, true); box(s, 2.3, 0.08, 1.2, white, 0, 1.24, 0);
    for (const k of [-0.7, 0.7]){ const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 14), Mt('#222')); w.rotation.x = Math.PI / 2; w.position.set(k, 0.28, -0.58); s.add(w); }
    cyl(s, 0.04, 0.04, 2.4, Mt('#ddd'), 0, 2.1, 0.2, 6); const um = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.7, 8, 1, true), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.6 })); um.position.set(0, 3.3, 0.2); s.add(um);
    const um2 = new THREE.Mesh(new THREE.ConeGeometry(1.71, 0.7, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.9 })); um2.position.copy(um.position); um2.rotation.y = Math.PI / 8; um2.scale.set(1.001, 1, 1.001); s.add(um2);
    sign(s, nm, '#fff7e0', col, 1.9, 0.5, 0, 1.6, -0.62, Math.PI, true); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow('#fff2b0', 0.2, 2.6, '#fff')); bl.position.set(0, 2.85, -0.3); s.add(bl);
    if (nm === '霜淇淋'){ const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 10), Mt('#e8b66a')); c.position.set(0.9, 1.7, 0); c.rotation.x = Math.PI; s.add(c); const ic = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), Mt('#fff6e0')); ic.position.set(0.9, 2.05, 0); s.add(ic); }
    s.position.set(x, 0, z); g.add(s); const [wx, wz] = tsuW(x, z); colliders.push({ t: 'b', x: wx, z: wz, hw: 1.2, hd: 0.7 }); TSU.stalls.push([x, z + 1.3]); }
  /* ---- 「淡水漁人碼頭」立牌（石頭底座） ---- */
  box(g, 6.4, 1.2, 1.1, Mt('#8d857a'), 40, 0.5, 9, true); sign(g, '淡水漁人碼頭', '#1d4f7a', '#ffffff', 6, 1.2, 40, 1.75, 8.42, Math.PI, true); box(g, 6.2, 1.3, 0.12, Mt('#1d4f7a'), 40, 1.75, 8.5);
  { const [wx, wz] = tsuW(40, 9); colliders.push({ t: 'b', x: wx, z: wz, hw: 3.3, hd: 0.7 }); }
  /* ---- 情人橋：白色、一根斜斜的帆形塔、鋼索像一片帆；可以走過去，晚上燈會換顏色 ---- */
  { const bg = new THREE.Group(), wh = Mt('#f8f8f6', { roughness: 0.35 }), B = TSU_BR, L = B.x0 - B.x1, pts = [];
    for (let i = 0; i <= 40; i++){ const u = i / 40, px = B.x0 - L * u; pts.push(new THREE.Vector3(px, tsuBridgeY(px) - TSU_G - 0.12, B.z + Math.sin(u * Math.PI) * 1.2)); }
    const cur = new THREE.CatmullRomCurve3(pts);
    /* v1060 作者：「那你這些沒打算改嗎」（走在橋上像走在一根圓管上）→ 改成平的橋面：上面木頭步道、兩邊白色橋身，人踩的高度不變 */
    { const sp = cur.getSpacedPoints(80), W = 1.62, top = 0.12, P = [], Wp = [], I = [], Iw = [];
      for (let i = 0; i < sp.length; i++){ const a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, p = sp[i];
        for (const [s, y] of [[-1, top - 0.02], [1, top - 0.02], [1, -0.75], [-1, -0.75]]) P.push(p.x + nx * W * s, p.y + y, p.z + nz * W * s);
        for (const s of [-1, 1]) Wp.push(p.x + nx * (W - 0.12) * s, p.y + top, p.z + nz * (W - 0.12) * s); }
      for (let i = 0; i < sp.length - 1; i++){ const o = i * 4, n = o + 4; for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) I.push(o + a, n + a, o + b, o + b, n + a, n + b); const w = i * 2, wn = w + 2; Iw.push(w, wn, w + 1, w + 1, wn, wn + 1); }
      const gd = new THREE.BufferGeometry(); gd.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gd.setIndex(I); gd.computeVertexNormals(); const dm = Mt('#f8f8f6', { roughness: 0.35, side: THREE.DoubleSide }); bg.add(new THREE.Mesh(gd, dm));
      const gw = new THREE.BufferGeometry(); gw.setAttribute('position', new THREE.Float32BufferAttribute(Wp, 3)); gw.setIndex(Iw); gw.computeVertexNormals(); bg.add(new THREE.Mesh(gw, Mt('#b98a5e', { side: THREE.DoubleSide })));
      for (let i = 2; i < sp.length - 1; i += 3){ const p = sp[i]; box(bg, 0.06, 0.012, 3.0, Mt('#8e6646'), p.x, p.y + top + 0.006, p.z); } }
    for (const s of [-1, 1]){ const rp = pts.map(p => new THREE.Vector3(p.x, p.y + 1.15, p.z + s * 1.45)); const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 80, 0.06, 5, false), rail); bg.add(r);
      for (let i = 0; i <= 40; i += 2){ const p = rp[i]; box(bg, 0.06, 1.1, 0.06, rail, p.x, p.y - 0.55, p.z); } }
    const LED = TSU.led = []; for (let i = 0; i <= 40; i++){ const p = pts[i]; const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 4), new THREE.MeshStandardMaterial({ color: '#222', emissive: '#ffffff', emissiveIntensity: 0 })); l.position.set(p.x, p.y - 0.85, p.z + (i % 2 ? 1.05 : -1.05)); bg.add(l); LED.push(l); }
    /* v1067 作者給的夜景照：橋的欄杆上一整排暖黃色小燈 */
    { const lm = glow('#ffd27a', 0, 2.6, '#fff1cf'), im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), lm, 82), m4 = new THREE.Matrix4(); let k = 0;
      for (let i = 0; i <= 40; i++){ const p = pts[i], a0 = pts[Math.max(0, i - 1)], b0 = pts[Math.min(40, i + 1)], dx = b0.x - a0.x, dz = b0.z - a0.z, l = Math.hypot(dx, dz) || 1; for (const sd of [-1, 1]){ m4.makeTranslation(p.x - dz / l * 1.5 * sd, p.y + 1.25, p.z + dx / l * 1.5 * sd); im.setMatrixAt(k++, m4); } }
      bg.add(im); }
    for (const i of [8, 32]){ const p = pts[i]; cyl(bg, 0.55, 0.7, p.y - WY + 0.2, Mt('#e6e6e2'), p.x, (p.y + WY) / 2 - 0.4, p.z, 10); }
    /* 帆形塔：在港口東岸，往西斜，像一面立起來的帆 */
    const base = new THREE.Vector3(B.x1 - 4, WY + 1.2, B.z - 6), top = new THREE.Vector3(B.x1 + 16, 36, B.z + 4), mh = base.distanceTo(top);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.5, mh, 12), wh); mast.position.copy(base).lerp(top, 0.5); mast.lookAt(top); mast.rotateX(Math.PI / 2); bg.add(mast);
    const ml = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), glow('#ff3b2f', 0.3, 2.4, '#fff')); ml.position.copy(top); bg.add(ml);
    const cm = new THREE.LineBasicMaterial({ color: '#f2f2f2', transparent: true, opacity: 0.55 }), cp = [];
    for (let i = 4; i <= 40; i += 4){ const p = pts[i]; const k = 0.25 + 0.72 * (i / 40);   /* v1060 纜線少一半（從橋上看不會整片天空都是線） */ const q = base.clone().lerp(top, k); cp.push(new THREE.Vector3(p.x, p.y + 1.2, p.z + 1.5), q); }
    bg.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cp), cm)); noFog(bg); g.add(bg); }   /* v1060 橋和帆形塔不吃霧：遠遠看不會變一片淡白 */
  /* ---- 漁港：漁船、遊艇（桅桿）、浮筒 ---- */
  const boats = TSU.boats = [];
  /* v1060 作者截圖：船是方塊疊的 → 船身改成有尖船頭、圓圓的（擠出來的形狀＋圓角），船艙有一圈窗戶，桅杆變細變淺 */
  const hullGeo = (w, l, h) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, -l / 2); sh.lineTo(w / 2, -l / 2); sh.lineTo(w / 2, l * 0.18); sh.quadraticCurveTo(w / 2, l * 0.42, 0, l / 2); sh.quadraticCurveTo(-w / 2, l * 0.42, -w / 2, l * 0.18); sh.closePath();
    const gg = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.18, bevelSegments: 2, curveSegments: 8 }); gg.rotateX(-Math.PI / 2); gg.translate(0, -h / 2, 0); return gg; };
  const HG = hullGeo(2.8, 8.6, 1.1), HGy = hullGeo(2.4, 7.8, 0.9), glass = Mt('#2b4258', { roughness: 0.15, metalness: 0.2 }), mastM = Mt('#d9d9d4', { roughness: 0.5 });
  const boat = (x, z, ry, yacht) => { const b = new THREE.Group();
    if (yacht){ const h = new THREE.Mesh(HGy, white); b.add(h); box(b, 2.5, 0.16, 6.4, blue, 0, 0.28, -0.4); box(b, 1.7, 0.75, 2.8, white, 0, 0.85, -0.3, true); box(b, 1.72, 0.3, 2.5, glass, 0, 0.95, -0.3); box(b, 1.5, 0.06, 1.6, Mt('#b98a5e'), 0, 0.5, -2.8);
      cyl(b, 0.045, 0.06, 10, mastM, 0, 5.8, 0.4, 6); const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.8, 8), Mt('#ecece4')); sl.rotation.x = Math.PI / 2; sl.position.set(0, 1.7, -1.6); b.add(sl); }
    else { const c = pick(['#e9edf0', '#2a62b8', '#c8402e', '#f2c230', '#3f9a5a']); const h = new THREE.Mesh(HG, Mt(c, { roughness: 0.5 })); b.add(h); box(b, 2.95, 0.22, 7.2, white, 0, 0.62, -0.5);
      box(b, 2.0, 1.7, 2.4, white, 0, 1.45, -1.8, true); box(b, 2.04, 0.45, 2.1, glass, 0, 1.75, -1.8); box(b, 2.2, 0.16, 2.6, Mt(c, { roughness: 0.5 }), 0, 2.36, -1.8);
      cyl(b, 0.05, 0.06, 3.6, mastM, 0, 2.5, 1.2, 6); for (let k = 0; k < 4; k++){ const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), glow('#fff2b0', 0.1, 2.2, '#fff')); l.position.set(0, 3.0 - k * 0.55, 1.45); b.add(l); }
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshStandardMaterial({ color: pick(['#e8473a', '#ffd25a', '#2f89c7']), side: THREE.DoubleSide })); fl.position.set(0.36, 4.1, 1.2); b.add(fl);
      for (const sx of [-1.3, 1.3]) box(b, 0.12, 0.5, 0.5, Mt('#f6f0e0'), sx, 0.5, 2.2); }
    b.position.set(x, WY + 0.25, z); b.rotation.y = ry; g.add(b); boats.push(b); };
  for (let i = 0; i < 7; i++) boat(-50 - i * 9.5, 27 + (i % 2) * 3, Math.PI / 2 + (rand() - 0.5) * 0.1, i % 3 === 1);
  /* v1064 作者：船看起來擋在木棧道前面 → 照真的：船都停在情人橋圍起來的漁港裡（橋的北邊），木棧道前面是開闊的河口 */
  for (let i = 0; i < 8; i++) boat(-50 - i * 9, 18.5 + (i % 2) * 0.6, Math.PI / 2 + (rand() - 0.5) * 0.1, i % 2 === 0);
  for (let i = 0; i < 8; i++) boat(-50 - i * 9, 27.5, -Math.PI / 2 + (rand() - 0.5) * 0.1, i % 3 === 0);
  for (let i = 0; i < 7; i++) boat(-55 - i * 9.5, 38.5, Math.PI / 2, i % 2 === 1);
  box(g, 76, 0.5, 1.6, wood, -82, WY + 0.3, 23); box(g, 76, 0.5, 1.6, wood, -82, WY + 0.3, 34);   /* 港內的浮動棧橋 */
  /* 港口兩邊的岸：東邊是情人塔那一邊 */
  box(g, 50, 1.6, 56, tile, -144, -0.9, 19); box(g, 50, 3, 1, stone, -144, -1.5, -9.5);
  /* v1067 作者給的空拍照：木棧道外面是一整排大石頭（護岸），不是直接下水 */
  { const rg = new THREE.DodecahedronGeometry(1, 0), n = 150, im = new THREE.InstancedMesh(rg, Mt('#7d7a74', { roughness: 0.95 }), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
    for (let i = 0; i < n; i++){ const a = -0.66 + 1.32 * (i / n) + (rand() - 0.5) * 0.02, d = 61.4 + rand() * 2.6, s0 = 0.8 + rand() * 0.7; q.setFromEuler(e.set(rand() * 6, rand() * 6, rand() * 6)); sc.set(s0 * (1 + rand() * 0.4), s0 * 0.75, s0);
      m4.compose(new THREE.Vector3(Math.sin(a) * d, WY - 0.55 + rand() * 0.7 - (d - 61.4) * 0.25, TSU_R - Math.cos(a) * d), q, sc); im.setMatrixAt(i, m4); }
    g.add(im); }
  /* 消波塊、防波堤、紅白小燈塔（西邊出海口） */
  { const leg = new THREE.CylinderGeometry(0.35, 0.6, 1.6, 7); leg.translate(0, 0.8, 0); const parts = [[0, 1, 0], [0.94, -0.33, 0], [-0.47, -0.33, 0.82], [-0.47, -0.33, -0.82]].map(d => { const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d))); return leg.clone().applyMatrix4(m); });
    const tg = mergeGeometries(parts), n = 120, im = new THREE.InstancedMesh(tg, Mt('#bdb8ae'), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++){ q.setFromEuler(e.set(rand() * 6, rand() * 6, rand() * 6)); m4.compose(new THREE.Vector3(40 + rand() * 75, WY + rand() * 1.4 - 0.4 + (i % 3) * 0.4, -12 - rand() * 22 - i * 0.28), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); }
    g.add(im); }
  box(g, 85, 2.2, 6, Mt('#9b968c'), 76, WY + 0.6, -36);
  { const lh = new THREE.Group(); cyl(lh, 1.1, 1.4, 8, white, 0, 4, 0); for (let k = 0; k < 3; k++) cyl(lh, 1.42 - k * 0.1, 1.45 - k * 0.1, 0.8, Mt('#c8402e'), 0, 1.4 + k * 2.4, 0);
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), glow('#fff2c0', 0.5, 3, '#fff')); t.position.y = 8.6; lh.add(t); lh.position.set(116, WY + 1.7, -36); g.add(lh); TSU.lhLamp = t; }
  /* ---- 情人塔：白色的高柱，一圈玻璃觀景艙慢慢上下、一邊轉 ---- */
  { const tw = new THREE.Group(); box(tw, 14, 4, 14, white, 0, 2, 0, true); box(tw, 14.2, 0.4, 14.2, blue, 0, 4.1, 0); cyl(tw, 1.4, 1.8, 62, white, 0, 33, 0, 20);
    for (let k = 0; k < 6; k++) cyl(tw, 1.45, 1.45, 0.25, Mt('#9fc6e8'), 0, 10 + k * 9, 0, 20);
    cyl(tw, 0.3, 0.5, 6, Mt('#d8d8d8'), 0, 67, 0, 8); const tl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), glow('#ff3b2f', 0.4, 2.6, '#fff')); tl.position.y = 70.3; tw.add(tl);
    const cab = new THREE.Group(); cab.add(new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 3.4, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#6fb6e8', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.7, side: THREE.DoubleSide })));
    for (const y of [-1.8, 1.8]){ const r = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.9, 0.4, 28), white); r.position.y = y; cab.add(r); }
    const cl = glow('#fff1cf', 0, 1.4, '#ffffff'); for (let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2, l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.18), cl); l.position.set(Math.cos(a) * 5.9, -1.5, Math.sin(a) * 5.9); cab.add(l); }
    cab.position.y = 8; tw.add(cab); TSU.cab = cab; tw.position.set(-148, -0.1, 30); noFog(tw); g.add(tw); }   /* v1060 情人塔不吃霧（以前遠遠看是一片淡白、像透明的） */
  /* ---- 地中海風的飯店（白牆、藍屋頂、拱門），一樓是商店街 ---- */
  { const ht = new THREE.Group(), W2 = 74, D = 16, FL = 4, FH = 3.6;
    box(ht, W2, FL * FH, D, white, 0, FL * FH / 2, 0);
    for (let f = 1; f < FL; f++){ for (let k = 0; k < 16; k++){ const x = -W2 / 2 + 2.6 + k * 4.6; box(ht, 2.2, 1.8, 0.2, glow('#ffe2b0', 0, 0.75, '#3a5a78'), x, f * FH + 1.6, -D / 2 - 0.05); box(ht, 2.6, 0.18, 0.7, white, x, f * FH + 0.6, -D / 2 - 0.35); box(ht, 2.6, 0.5, 0.06, rail, x, f * FH + 0.9, -D / 2 - 0.68); } }
    for (let k = 0; k < 12; k++){ const x = -W2 / 2 + 3.6 + k * 6, ar = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.25, 6, 14, Math.PI), white); ar.position.set(x, 2.6, -D / 2 - 0.4); ht.add(ar); box(ht, 0.5, 2.6, 0.5, white, x - 1.6, 1.3, -D / 2 - 0.4); box(ht, 0.5, 2.6, 0.5, white, x + 1.6, 1.3, -D / 2 - 0.4);
      box(ht, 2.6, 2.4, 0.1, glow('#ffd79a', 0.15, 1.0, '#6a8aa8'), x, 1.6, -D / 2 + 0.1); }
    for (const [x, w] of [[-26, 14], [0, 18], [26, 14]]){ const roof = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, D - 2, 18, 1, false, 0, Math.PI), blue); roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.y = 0.35; roof.position.set(x, FL * FH, 0); ht.add(roof); }
    sign(ht, ['海風飯店', '咖啡・冰淇淋・伴手禮'], '#ffffff', '#1d4f7a', 9, 1.6, 0, FL * FH - 1.2, -D / 2 - 0.12, Math.PI, true);
    /* v1060 牆面加層次：每層一條白色腰線、窗間的壁柱，兩側也有窗 */
    for (let f = 1; f <= FL; f++) box(ht, W2 + 0.6, 0.35, D + 0.6, Mt('#e9e3d6', { roughness: 0.5 }), 0, f * FH - 0.1, 0);
    for (let k = 0; k <= 16; k++) box(ht, 0.5, FL * FH - FH, 0.3, Mt('#efe9dc', { roughness: 0.5 }), -W2 / 2 + 0.3 + k * 4.6, FH + (FL * FH - FH) / 2, -D / 2 - 0.15);
    for (const sx of [-1, 1]) for (let f = 1; f < FL; f++) for (let k = 0; k < 3; k++){ box(ht, 0.2, 1.8, 2.2, glow('#ffe2b0', 0, 0.75, '#3a5a78'), sx * (W2 / 2 + 0.05), f * FH + 1.6, -D / 2 + 3.5 + k * 4.5); box(ht, 0.5, 0.18, 2.6, white, sx * (W2 / 2 + 0.25), f * FH + 0.6, -D / 2 + 3.5 + k * 4.5); }
    ht.position.set(8, -0.1, 54); ht.rotation.y = 0; g.add(ht); }
  box(g, 95, 0.2, 4, tile, 10.5, -0.2, 45.5);   /* v1060 廣場一直鋪到飯店門口（以前中間隔一條水） */
  /* ---- 浮動碼頭和渡輪（一直來回） ---- */
  { const dk = new THREE.Group(), a = TSU_DK.a, sa = Math.sin(a), ca = Math.cos(a), L = TSU_DK.d1 - TSU_DK.d0, mid = (TSU_DK.d0 + TSU_DK.d1) / 2;
    box(dk, TSU_DK.w * 2, 0.35, L, wood, 0, 0, 0); for (const s of [-1, 1]){ box(dk, 0.08, 1, L, rail, s * TSU_DK.w, 0.55, 0); for (let k = 0; k < L; k += 2.5) box(dk, 0.08, 1, 0.08, rail, s * TSU_DK.w, 0.5, -L / 2 + k); }
    for (let k = 0; k < L; k += 3){ const f = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 10), Mt('#d84a3a')); f.rotation.z = Math.PI / 2; f.position.set(0, -0.35, -L / 2 + k); dk.add(f); }
    dk.position.set(sa * mid, -0.05, TSU_R - ca * mid); dk.rotation.y = -a; g.add(dk);   /* v1049 碼頭面跟木棧道面一樣高（木棧道面在 0.125） */
    const fe = new THREE.Group(); box(fe, 4.2, 1.6, 16, white, 0, 0, 0, true); box(fe, 4.25, 0.5, 16.05, Mt('#1d5fa8'), 0, -0.4, 0); box(fe, 3.6, 1.8, 9, white, 0, 1.6, -1, true);
    for (let k = 0; k < 6; k++){ box(fe, 0.06, 0.8, 1.1, glow('#ffe7b0', 0.05, 1.3, '#2a3a50'), 1.82, 1.7, -4.6 + k * 1.45); box(fe, 0.06, 0.8, 1.1, glow('#ffe7b0', 0.05, 1.3, '#2a3a50'), -1.82, 1.7, -4.6 + k * 1.45); }
    box(fe, 3.2, 0.2, 8, Mt('#1d5fa8'), 0, 2.6, -1); sign(fe, '藍色航線', '#1d5fa8', '#ffffff', 3.2, 0.6, 0, 2.2, 3.52, 0, true); cyl(fe, 0.25, 0.3, 1.5, Mt('#c8402e'), 0, 3.4, -3, 10);
    g.add(fe); TSU.ferry = fe; TSU.ferryP = { a, sa, ca }; }
  /* ---- 渡船頭：坐船回家的牌子 ---- */
  { const sx = 16.5, sz = 4.6, p = new THREE.Group(); cyl(p, 0.06, 0.06, 2.4, Mt('#444'), 0, 1.2, 0, 6); sign(p, '⛴️ 渡船頭・回家', '#1c3f7a', '#ffffff', 2.6, 0.8, 0, 2.3, 0, Math.PI, true);
    p.position.set(sx, 0, sz); g.add(p); TSU.sign = { x: TSU.ox - sx, z: TSU.oz - sz }; colliders.push({ t: 'c', x: TSU.sign.x, z: TSU.sign.z, r: 0.2 }); }
  /* ---- 天上的風箏、海鷗 ---- */
  TSU.kites = []; for (const [x, z, c] of []){   /* v1060 作者：「沒有人在拉風箏」→ 先不放風箏（線拉到地上沒有人） */ const k = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6 })); k.rotation.z = Math.PI / 4; g.add(k);
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })); g.add(ln); TSU.kites.push({ k, ln, x, z, ph: rand() * 6 }); }
  TSU.gulls = []; { const gm = Mt('#f4f4f4'); for (let i = 0; i < 8; i++){ const b = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), gm); body.scale.set(1, 0.7, 1.8); b.add(body); for (const s of [-1, 1]){ const w = box(b, 1.1, 0.04, 0.4, gm, s * 0.6, 0, 0); w.userData.s = s; } b.userData = { r: 20 + rand() * 30, c: new THREE.Vector3((rand() - 0.5) * 80, 14 + rand() * 10, -30 - rand() * 40), sp: 0.15 + rand() * 0.2, ph: rand() * 6 }; g.add(b); TSU.gulls.push(b); } }
  /* ---- 遠方：真實高度資料做的觀音山、淡水河、對岸（縮小 0.032 倍放遠處，不吃霧，自己加一點空氣色） ---- */
  { const S = CD.scale || 0.032, n = N, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = [];
    const cS = new THREE.Color('#d8c79a'), cG = new THREE.Color('#5f8a4f'), cD = new THREE.Color('#3f6640'), cT = new THREE.Color('#8fa874'), cU = new THREE.Color('#a39d92'), tmp = new THREE.Color();
    const X = c => -(c - 75) * CELL, Z = r => (75 - r) * CELL, OLDCUT = () => false;   /* v1059 老街那一塊（往東）也拿掉遠方縮小的地，不然會疊在老街上 */
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++){ const i = r * n + c, e = DEM[i], x = X(c), z = Z(r), d = Math.hypot(x, z);
      const y = e <= 0 || d < 450 || (z > -700 && d < 2350) ? -60 : 1.2 + e * 1.3;   /* v1064 作者：「看不出來是什麼東西，距離比例不對」→ 遠景放大成 0.18 倍（對岸八里約 200 公尺外、觀音山約 1 公里外），碼頭這一岸近的地（含老街那一段）挖掉 */   /* 碼頭這一岸（北邊）近的地拿掉：近的地方是手做的港口、飯店，遠方縮小的地會疊在港口裡 */ pos[i * 3] = x * S; pos[i * 3 + 1] = y * S; pos[i * 3 + 2] = z * S;
      const sl = Math.abs(DEM[Math.min(n * n - 1, i + 1)] - DEM[Math.max(0, i - 1)]) + Math.abs(DEM[Math.min(n * n - 1, i + n)] - DEM[Math.max(0, i - n)]);
      if (e <= 3) tmp.copy(cS); else if (e < 40 && sl < 12) tmp.copy(cU).lerp(cG, 0.3); else tmp.copy(cG).lerp(cD, Math.min(1, sl / 90)).lerp(cT, Math.min(1, Math.max(0, (e - 250) / 350)));
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b; }
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++){ const a = r * n + c, b = a + 1, d = a + n, e2 = d + 1; idx.push(a, d, b, b, d, e2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const bm = TSU.farM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, fog: false, emissive: '#000000' }), far = new THREE.Mesh(geo, bm); far.position.y = WY; far.frustumCulled = false; far.renderOrder = -2; g.add(far);
    const hm = TSU.farB = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, fog: false, emissive: '#ffcf8a', emissiveIntensity: 0 }), cand = [];
    for (let r = 2; r < n - 2; r++) for (let c = 2; c < n - 2; c++){ const i = r * n + c, e = DEM[i]; if (e < 4 || e > 45) continue; const sl = Math.abs(DEM[i + 1] - DEM[i - 1]) + Math.abs(DEM[i + n] - DEM[i - n]); if (sl > 16) continue; const d = Math.hypot(X(c), Z(r)); if (d < 900 || d > 7000 || (Z(r) > -700 && d < 2350)) continue; cand.push(i); }
    const K = Math.min(1400, cand.length * 3), im = new THREE.InstancedMesh(BOX, hm, K), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), cc = new THREE.Color();
    for (let k = 0; k < K; k++){ const i = cand[Math.floor(rand() * cand.length)], r = Math.floor(i / n), c = i % n, w = (16 + rand() * 24) * S, h = (8 + rand() * (DEM[i] < 15 ? 40 : 22)) * S;
      m4.compose(new THREE.Vector3((X(c) + (rand() - 0.5) * CELL) * S, (1.2 + DEM[i] * 1.3) * S + h / 2 + WY, (Z(r) + (rand() - 0.5) * CELL) * S), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand()), new THREE.Vector3(w, h, w)); im.setMatrixAt(k, m4); im.setColorAt(k, cc.set(pick(['#e8e2d6', '#d6cfc2', '#c9c3b8', '#b8c0c4']))); }
    im.frustumCulled = false; g.add(im);
    /* v1064 遠方的水：近的水面只跟著鏡頭 400 公尺，遠景放大以後外面要有一大片水接著 */
    const fw = new THREE.Mesh(new THREE.CircleGeometry(2600, 48), TSU.farW = new THREE.MeshStandardMaterial({ color: '#3b6d93', roughness: 0.35, metalness: 0.1, fog: false })); fw.rotation.x = -Math.PI / 2; fw.position.y = WY - 0.06; fw.renderOrder = -3; g.add(fw); }
  try { await oldStreet(A, g, { Mt, box, sign, stone, tile, tile2, white, wood, glow, rand, pick }); } catch(e){ console.warn('tsu old street', e); }
  g.traverse(o => { if (o.isMesh) o.userData.keep = true; });
  return { g, BW };
}

/* ===== v1059 第 2 階段：淡水老街＋紅毛城（作者生的模型：紅毛城、老街店屋 A／B／C；Claude 縮成 3.5 萬／2.5 萬面，放在 places/tamsui/models/）=====
   位置照真的方向排：從漁人碼頭過情人橋、情人塔那一岸再往東（本地 px 往負的方向）就是老街；老街北邊的山坡上是紅毛城，走石階上去。
   真的距離有好幾公里，這裡縮成走路一兩分鐘。地面高度、能不能走在 game.js 的 tsuOld 回答（兩邊要一起改）。 */
export const OLD_SH = -80;   /* v1065 老街整組往東移（px 變小）；game.js 的 TSU_OLD 已經是移過的數字 */
export const OLD = { x0: -335, x1: -169, z0: -9, z1: 52, st: { z0: 19, z1: 27 }, steps: { x0: -255, x1: -245, z0: 37, z1: 52, up: 5 }, hill: { x0: -308, x1: -206, z0: 52, z1: 100 }, fort: { x: -268, z: 80, s: 7 } };
/* v1065 作者：「這樣我們有跟當地的場景很相近嗎」→ 淡水第二輪：碼頭跟老街中間加一段河岸步道（像金色水岸），走一段河邊才到老街 */
function promenade(A, og, U, tsuW){ const { THREE, colliders } = A, { Mt, box, sign, stone, white, wood, glow, rand } = U, O = OLD, x0 = O.x1, x1 = O.x1 + 80, cx = (x0 + x1) / 2, w = x1 - x0, zm = (O.z0 + O.z1) / 2;
  box(og, w, 1.6, O.z1 - O.z0, Mt('#86ad5e'), cx, -0.92, zm); box(og, w, 3, 1, stone, cx, -1.5, O.z0 - 0.5);   /* 草地＋河邊石牆 */
  box(og, w, 0.06, 12.4, Mt('#b59a78'), cx, -0.09, O.z0 + 6.4);   /* 河邊的木頭步道 */
  for (let x = x0 + 1.2; x < x1; x += 1.2) box(og, 0.05, 0.01, 12.2, Mt('#957a5a'), x, -0.05, O.z0 + 6.4);
  box(og, w, 0.05, O.st.z1 - O.st.z0, Mt('#9c8f80'), cx, -0.085, (O.st.z0 + O.st.z1) / 2);   /* 往老街的石板路，接著老街那條 */
  for (const [za, zb] of [[O.z0 + 12.6, O.st.z0], [O.st.z1, O.z1]]){ for (let k = 0; k < 4; k++){ const x = x0 + 10 + k * 19 + rand() * 4, z = za + 1.5 + rand() * Math.max(0.5, zb - za - 3); box(og, 3.2, 0.45, 1.4, Mt('#8a7a64'), x, 0.1, z); for (let f = 0; f < 5; f++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.3 + rand() * 0.15, 8, 6), Mt(['#ff7fa8', '#ffd25a', '#ff6a3d', '#c48cff', '#ffffff'][f])); b.position.set(x - 1.2 + f * 0.6, 0.5, z + (rand() - 0.5) * 0.6); og.add(b); } const [wx, wz] = tsuW(x, z); colliders.push({ t: 'b', x: wx, z: wz, hw: 1.7, hd: 0.8 }); } }   /* 花台 */
  /* 河邊欄杆 */
  for (let x = x0 + 1; x < x1; x += 3) box(og, 0.12, 1, 0.12, white, x, 0.4, O.z0 + 0.6); box(og, w - 1, 0.1, 0.12, white, cx, 0.95, O.z0 + 0.6);
  /* 大榕樹一排，樹下放長椅看河 */
  const bark = Mt('#6b4f36'), leafA = Mt('#3f7a3a'), leafB = Mt('#4d8a3f');
  for (let x = x0 + 6; x < x1 - 3; x += 11){ const t = new THREE.Group(), s = 0.9 + rand() * 0.3;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * s, 0.55 * s, 3.4 * s, 9), bark); tr.position.y = 1.6 * s; t.add(tr);
    for (let k = 0; k < 5; k++){ const a = k * 1.3 + rand(), r = k ? 1.6 * s : 0, c = new THREE.Mesh(new THREE.SphereGeometry((k ? 1.7 : 2.3) * s, 10, 8), k % 2 ? leafB : leafA); c.position.set(Math.cos(a) * r, (k ? 3.6 : 4.4) * s, Math.sin(a) * r); c.scale.y = 0.7; t.add(c); }
    for (const dx of [-0.6, 0.1, 0.7]){ const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6 * s, 4), bark); r2.position.set(dx, 2.0 * s, 0.9); t.add(r2); }   /* 榕樹的氣根 */
    t.position.set(x, -0.1, O.z0 + 9.5); t.rotation.y = rand() * 6; og.add(t); const [wx, wz] = tsuW(x, O.z0 + 9.5); colliders.push({ t: 'c', x: wx, z: wz, r: 0.7 * s });
    const b = new THREE.Group(); box(b, 1.8, 0.08, 0.5, wood, 0, 0.45, 0); box(b, 1.8, 0.5, 0.06, wood, 0, 0.75, 0.24); for (const q of [-0.75, 0.75]) box(b, 0.08, 0.45, 0.5, Mt('#444'), q, 0.22, 0); b.position.set(x + 5.5, -0.08, O.z0 + 3.2); og.add(b); { const [bx, bz] = tsuW(x + 5.5, O.z0 + 3.2); colliders.push({ t: 'c', x: bx, z: bz, r: 0.8 }); } }
  /* 石板路北邊的草地：幾棵圓圓的樹 */
  for (let k = 0; k < 7; k++){ const x = x0 + 6 + k * 11 + rand() * 4, z = O.st.z1 + 6 + rand() * (O.z1 - O.st.z1 - 10), s = 0.8 + rand() * 0.4, t = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2.4 * s, 8), bark); tr.position.y = 1.1 * s; t.add(tr); const c = new THREE.Mesh(new THREE.SphereGeometry(1.8 * s, 10, 8), k % 2 ? leafA : leafB); c.position.y = 3.2 * s; t.add(c);
    t.position.set(x, -0.1, z); og.add(t); const [wx, wz] = tsuW(x, z); colliders.push({ t: 'c', x: wx, z: wz, r: 0.5 * s }); }
  /* 路燈：河邊一排 */
  for (let x = x0 + 4; x < x1; x += 11){ box(og, 0.12, 3.4, 0.12, Mt('#3b3b3b'), x, 1.6, O.z0 + 1.6); const l = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), glow('#ffd79a', 0.15, 2.2, '#fff6e0')); l.position.set(x, 3.4, O.z0 + 1.6); og.add(l); const [wx, wz] = tsuW(x, O.z0 + 1.6); colliders.push({ t: 'c', x: wx, z: wz, r: 0.2 }); }
  /* 步道兩頭的牌子 */
  for (const [x, txt, ry] of [[x1 - 3, ['金色水岸', '→ 淡水老街'], Math.PI / 2], [x0 + 3, ['金色水岸', '← 漁人碼頭'], -Math.PI / 2]]){ box(og, 0.14, 1.6, 0.14, Mt('#555'), x, 0.7, O.z0 + 13.2); sign(og, txt, '#2f5d3a', '#ffffff', 2.6, 1.1, x, 1.9, O.z0 + 13.2, ry); }
}
async function oldStreet(A, g, U){ const { THREE, GLTFLoader, colliders, tsuW: tsuW0, TSU, tsuTex } = A, SH = OLD_SH, tsuW = (x, z) => tsuW0(x + SH, z), WY = TSU.WY, { Mt, box, sign, stone, tile, tile2, white, wood, glow, rand, pick } = U, O = OLD;
  const og = new THREE.Group(); og.position.x = SH; g.add(og); TSU.old = og;   /* v1065 整條老街往東搬 80 公尺，中間空出來的是河岸步道 */
  promenade(A, og, U, tsuW);
  const cx = (O.x0 + O.x1) / 2, w = O.x1 - O.x0;
  /* 地面：跟港口那一岸接起來，河邊一道石牆 */
  box(og, w, 1.6, O.z1 - O.z0, tile, cx, -0.9, (O.z0 + O.z1) / 2); box(og, w, 3, 1, stone, cx, -1.5, O.z0 - 0.5);
  box(og, w - 10, 0.05, O.st.z1 - O.st.z0, Mt('#9c8f80'), cx - 5, -0.075, (O.st.z0 + O.st.z1) / 2);   /* 老街的石板路 */
  for (let i = 0; i < 30; i++) box(og, 0.06, 0.01, O.st.z1 - O.st.z0, tile2, O.x1 - 8 - i * 5.3, -0.04, (O.st.z0 + O.st.z1) / 2);
  /* 河邊步道：木欄杆 */
  for (let x = O.x1 - 2; x > O.x0 + 2; x -= 3){ box(og, 0.12, 1, 0.12, white, x, 0.4, O.z0 + 0.6); } box(og, w - 4, 0.1, 0.12, white, cx, 0.95, O.z0 + 0.6);
  /* 山坡：草地＋石階 */
  const H = O.hill, S2 = O.steps, top = -0.1 + S2.up;
  box(og, H.x1 - H.x0, S2.up + 1.6, H.z1 - H.z0, Mt('#7fa65a'), (H.x0 + H.x1) / 2, top - (S2.up + 1.6) / 2, (H.z0 + H.z1) / 2);
  box(og, H.x1 - H.x0, S2.up, 1.2, stone, (H.x0 + H.x1) / 2, top - S2.up / 2, H.z0 + 0.3);
  { const n = 12, run = (S2.z1 - S2.z0) / n; for (let i = 0; i < n; i++){ const y = -0.1 + S2.up * (i + 1) / n; box(og, S2.x1 - S2.x0, y + 0.1, run, i % 2 ? Mt('#b9ab97') : Mt('#c8bba6'), (S2.x0 + S2.x1) / 2, y / 2 - 0.05, S2.z0 + run * (i + 0.5)); }
    for (const sx of [S2.x0 - 0.3, S2.x1 + 0.3]){ box(og, 0.4, 1, S2.z1 - S2.z0, white, sx, S2.up / 2 + 0.4, (S2.z0 + S2.z1) / 2).rotation.x = -Math.atan2(S2.up, S2.z1 - S2.z0); } }
  /* 山坡上的步道到紅毛城 */
  box(og, 10, 0.06, 12, Mt('#c8bba6'), -250, top + 0.02, H.z0 + 6); box(og, 80, 0.06, 6, Mt('#c8bba6'), -255, top + 0.02, H.z0 + 14);   /* v1062 山坡上一條橫的步道，接紅毛城、紅磚洋樓、小白宮 */
  /* 模型 */
  const L = new GLTFLoader(), get = f => L.loadAsync('places/tamsui/models/' + f + '?v=1067').then(r => r.scene, e => { console.warn('tsu model', f, e); return null; });
  const [fort, sA, sB, sC, villa, church, whitehouse, station, mangrove] = await Promise.all(['fort.glb', 'shopA.glb', 'shopB.glb', 'shopC.glb', 'villa.glb', 'church.glb', 'whitehouse.glb', 'station.glb', 'mangrove.glb'].map(get));
  const prep = o => { o.traverse(m => { if (m.isMesh){ m.castShadow = false; m.receiveShadow = true; if (m.material){ m.material.metalness = 0; m.material.roughness = 0.75; } } }); return o; };
  const place = (src, x, z, s, ry, y) => { if (!src) return null; const o = prep(src.clone()); o.scale.setScalar(s); const bb = new THREE.Box3().setFromObject(o); o.position.set(x, (y == null ? -0.1 : y) - bb.min.y, z); o.rotation.y = ry; o.updateMatrixWorld(true); o.userData.bb = new THREE.Box3().setFromObject(o); og.add(o); return o; };   /* bb：還沒放進群組前算，才是老街自己的座標 */
  /* 紅毛城：面向南邊的老街 */
  if (fort){ place(fort, O.fort.x, O.fort.z, O.fort.s, Math.PI, top); const r = 0.95 * O.fort.s, d = 0.74 * O.fort.s;
    sign(og, ['紅毛城'], '#f6eedb', '#7a2e1c', 3.4, 0.9, O.fort.x, top + 5.4, O.fort.z - d - 0.08, Math.PI);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){ const [wx, wz] = tsuW(O.fort.x + i * r * 0.62, O.fort.z + j * d * 0.62); colliders.push({ t: 'c', x: wx, z: wz, r: Math.min(r, d) * 0.45 }); } }
  /* 老街的店屋：兩排，騎樓朝著石板路。北邊一排中間留紅毛城石階的路口 */
  const SS = 3.4, names = ['河口魚丸', '潮汐阿給', '海風魚酥', '老街鐵蛋', '夕陽古早味', '阿嬤酸梅湯', '淡水伴手禮', '小鎮蝦捲', '古早味茶飲', '漁港手工餅', '紅磚咖啡'];
  const SP = 4.3, run = (a, b) => { const r = []; for (let x = a; x >= b; x -= SP) r.push(x); return r; }, north = [...run(-182, -226), ...run(-262, -290)], south = run(-184, -236);   /* v1070 作者：「房子不要密一點嗎」→ 一棟挨一棟，中間不留縫（真的老街是連在一起的街屋） */   /* 東邊（px -285 以東）留給之後的淡水車站廣場 */
  const kinds = [sA, sB, sC]; let ni = 0; TSU.oldShops = [];
  const shop = (x, z, face) => { const src = kinds[(ni + (face > 0 ? 1 : 0)) % 3]; const o = place(src, x, z, SS, face > 0 ? 0 : Math.PI); if (!o) return; const bb = o.userData.bb, fz = face > 0 ? bb.max.z : bb.min.z;
    const nm = names[ni % names.length]; ni++; sign(og, [nm], '#fbf6ea', '#5a3216', 3.4, 0.72, x, 0.5 * (bb.max.y + bb.min.y) + 0.05 * (bb.max.y - bb.min.y) - 0.2, fz + face * 0.06, face > 0 ? 0 : Math.PI);
    const back = face > 0 ? -1 : 1, dz = (bb.max.z - bb.min.z), [wx, wz] = tsuW(x, z + back * dz * 0.18); colliders.push({ t: 'c', x: wx, z: wz, r: Math.min(bb.max.x - bb.min.x, dz) * 0.42 });
    TSU.oldShops.push({ x, z: fz + face * 1.2, name: nm, fz, face, bb }); };
  for (const x of north) shop(x, 30.5, -1); for (const x of south) shop(x, 15.5, 1);
  /* v1062 作者生的另外五個：紅磚洋樓、小白宮（山坡上，紅毛城兩邊）、淡水禮拜堂（老街東邊）、淡水車站（老街最東邊，面向老街）、水筆仔（車站南邊的河邊，紅樹林） */
  const placeW = (src, x, z, wid, ry, y) => { if (!src) return null; const b0 = new THREE.Box3().setFromObject(src), w0 = Math.max(b0.max.x - b0.min.x, 0.01); return place(src, x, z, wid / w0, ry, y); };
  const ring = (o, k) => { if (!o) return; const bb = o.userData.bb, cx2 = (bb.min.x + bb.max.x) / 2, cz2 = (bb.min.z + bb.max.z) / 2, hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2;
    for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++){ const [wx, wz] = tsuW(cx2 + i * hx / (k + 0.5), cz2 + j * hz / (k + 0.5)); colliders.push({ t: 'c', x: wx, z: wz, r: Math.min(hx, hz) / (k + 0.6) }); } };
  const vl = placeW(villa, -228, 77, 19, Math.PI, top); ring(vl, 1);
  const wh2 = placeW(whitehouse, -292, 76, 17, Math.PI, top); ring(wh2, 1); if (wh2) sign(og, ['小白宮'], '#ffffff', '#2f4a66', 2.2, 0.6, -292, top + 0.9, wh2.userData.bb.min.z - 3.2, Math.PI);
  if (wh2) box(og, 0.1, 1.2, 0.1, Mt('#666'), -292, top + 0.4, wh2.userData.bb.min.z - 3.15);
  const ch = placeW(church, -250, 6.5, 10, 0); ring(ch, 1);
  const stn = placeW(station, -318, 23, 22, Math.PI / 2); ring(stn, 1); if (stn){ const bb = stn.userData.bb; sign(og, ['淡水車站'], '#fbf6ea', '#3a2a1a', 9.5, 1.3, bb.max.x + 0.25, bb.min.y + 0.47 * (bb.max.y - bb.min.y), 23, Math.PI / 2); }
  box(og, 24, 0.05, 30, Mt('#b8aa96'), -309, -0.07, 21);   /* 車站前的廣場 */
  if (mangrove){ for (let i = 0; i < 9; i++){ const x = -300 - i * 3.6 + (rand() - 0.5) * 1.5, z = -13 - (i % 3) * 3.2 - rand() * 1.5; placeW(mangrove, x, z, 3.2 + rand() * 1.2, rand() * 6, WY - 0.3); } }
  for (let x = -334; x < -296; x += 2.6) box(og, 0.12, 0.9, 0.12, Mt('#8e6646'), x, WY + 0.6, -10.6);
  /* 老街入口的牌樓 */
  { const ax = O.x1 - 4, az = (O.st.z0 + O.st.z1) / 2, red = Mt('#b8432f'); for (const dz of [-4.6, 4.6]){ box(og, 0.6, 5.2, 0.6, red, ax, 2.5, az + dz); const [wx, wz] = tsuW(ax, az + dz); colliders.push({ t: 'c', x: wx, z: wz, r: 0.45 }); }
    box(og, 0.8, 0.6, 10.6, red, ax, 5.2, az); box(og, 1.2, 0.5, 11.6, Mt('#3d3a36'), ax, 5.7, az); sign(og, ['淡水老街'], '#b8432f', '#fff3d0', 4.6, 1.1, ax - 0.42, 4.25, az, -Math.PI / 2); sign(og, ['淡水老街'], '#b8432f', '#fff3d0', 4.6, 1.1, ax + 0.42, 4.25, az, Math.PI / 2); }
  /* 往紅毛城的指標 */
  sign(og, ['↑ 紅毛城'], '#2f5d3a', '#ffffff', 2.4, 0.6, S2.x1 + 1.6, 1.6, S2.z0 - 0.5, Math.PI); box(og, 0.12, 1.4, 0.12, Mt('#555'), S2.x1 + 1.6, 0.6, S2.z0 - 0.45);
  /* 路燈 */
  for (let x = O.x1 - 12; x > O.x0 + 6; x -= 14) for (const z of [O.st.z0 + 0.4, O.st.z1 - 0.4]){ box(og, 0.12, 3.4, 0.12, Mt('#3b3b3b'), x, 1.6, z); const l = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), glow('#ffd79a', 0.15, 2.2, '#fff6e0')); l.position.set(x, 3.4, z); og.add(l); }
  oldDetail(A, og, U, tsuW);
}

/* v1069 作者：「跟現實的淡水老街有差距」「做出來還是形狀而已」→ 真的老街像，是靠房子外面那一層：伸出來的直招牌、騎樓下的攤子和遮雨棚、燈籠、停滿的機車、盆栽、電線桿電線、屋頂加蓋和水塔 */
function oldDetail(A, og, U, tsuW){ const { THREE, colliders, TSU, tsuTex, mergeGeometries } = A, { Mt, box, glow, rand, pick } = U, O = OLD, S = TSU.oldShops || [];
  /* 直招牌：每間店 1～2 塊，從牆上伸出來，兩面都有字 */
  const WORDS = [['魚', '丸'], ['阿', '給'], ['鐵', '蛋'], ['茶'], ['冰'], ['蝦', '捲'], ['魚', '酥'], ['咖', '啡'], ['伴', '手', '禮'], ['古', '早', '味'], ['酸', '梅', '湯'], ['旅', '社'], ['書', '局'], ['餅'], ['豆', '花'], ['燒', '烤'], ['甜', '品'], ['麵']];
  const COLS = [['#c8302a', '#fff3d0'], ['#1f7a4a', '#ffffff'], ['#1d4f9a', '#ffe680'], ['#f2c230', '#7a1d12'], ['#ffffff', '#c8302a'], ['#6a2a8a', '#ffffff'], ['#e8641e', '#ffffff']];
  const texC = new Map(), tex = (w, c) => { const k = w.join('') + c[0]; if (!texC.has(k)) texC.set(k, tsuTex(w, c[0], c[1], 96, 320)); return texC.get(k); }, frameM = Mt('#3a3330');
  const PG = new THREE.PlaneGeometry(0.56, 1.86);
  for (const sh of S){ const bb = sh.bb, h = bb.max.y - bb.min.y, w = bb.max.x - bb.min.x, n = rand() < 0.55 ? 2 : 1;
    for (let k = 0; k < n; k++){ const x = sh.x + (k ? -1 : 1) * w * 0.4, z = sh.fz + sh.face * 0.5, y = bb.min.y + h * (0.58 + rand() * 0.12), wd = pick(WORDS), c = pick(COLS);
      box(og, 0.1, 2.0, 0.66, frameM, x, y, z); box(og, 0.06, 0.06, 0.5, frameM, x, y + 0.8, sh.fz + sh.face * 0.08);   /* 板子＋固定在牆上的鐵條 */
      const m = new THREE.MeshStandardMaterial({ map: tex(wd, c), roughness: 0.6 }); for (const sd of [-1, 1]){ const pl = new THREE.Mesh(PG, m); pl.position.set(x + sd * 0.056, y, z); pl.rotation.y = sd * Math.PI / 2; og.add(pl); } } }
  /* 騎樓前：遮雨棚（條紋顏色輪流）、攤子、紅燈籠 */
  const AW = ['#d8402e', '#2f7fbf', '#3f9a5a', '#e8a21e'], lantM = glow('#ff5a3a', 0.25, 2.0, '#d8241a');
  S.forEach((sh, i) => { const bb = sh.bb, w = bb.max.x - bb.min.x, f = sh.face, ay = bb.min.y + (bb.max.y - bb.min.y) * 0.4;
    if (i % 3 !== 2){ const aw = box(og, w * 0.86, 0.08, 1.3, Mt(AW[i % AW.length], { roughness: 0.7 }), sh.x, ay, sh.fz + f * 0.62); aw.rotation.x = f * 0.28; box(og, w * 0.86, 0.22, 0.04, Mt('#ffffff'), sh.x, ay - 0.22, sh.fz + f * 1.24); }
    if (i % 2 === 0){ const tx = sh.x + (rand() - 0.5) * w * 0.3, tz = sh.fz + f * 0.75; box(og, 1.6, 0.85, 0.7, Mt('#8a6a4a'), tx, 0.33, tz); for (let k = 0; k < 4; k++) box(og, 0.32, 0.2, 0.3, Mt(pick(['#ffd25a', '#ff7f50', '#f6efe0', '#c8402e', '#7ac06a'])), tx - 0.54 + k * 0.36, 0.86, tz + (rand() - 0.5) * 0.2);
      const [wx, wz] = tsuW(tx, tz); colliders.push({ t: 'b', x: wx, z: wz, hw: 0.85, hd: 0.4 }); }
    if (i % 2 === 1) for (const dx of [-0.35, 0.35]){ const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lantM); l.scale.y = 1.2; l.position.set(sh.x + dx * w, ay - 0.55, sh.fz + f * 0.9); og.add(l); }
    /* 屋頂：鐵皮加蓋或水塔，房子高高低低 */
    const r = rand(), top = bb.max.y; if (r < 0.4){ box(og, w * 0.7, 1.5, (bb.max.z - bb.min.z) * 0.55, Mt(pick(['#b9c4cc', '#8fb0c8', '#c9c2b0'])), sh.x, top + 0.7, (bb.min.z + bb.max.z) / 2 - f * 0.3); box(og, w * 0.76, 0.1, (bb.max.z - bb.min.z) * 0.62, Mt('#7a8a96'), sh.x, top + 1.5, (bb.min.z + bb.max.z) / 2 - f * 0.3); }
    else if (r < 0.75){ const tx = sh.x + (rand() - 0.5) * w * 0.4, tz = (bb.min.z + bb.max.z) / 2 - f * 0.6; for (const q of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) box(og, 0.06, 0.8, 0.06, Mt('#888'), tx + q[0], top + 0.35, tz + q[1]); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 14), Mt('#d8dcdf', { metalness: 0.4, roughness: 0.35 })); tk.position.set(tx, top + 1.3, tz); og.add(tk); } });
  /* 機車：兩邊靠路邊一台挨一台（程式做的，沒有牌子），一種形狀、顏色每台不同 */
  { const G1 = (g, x, y, z) => g.translate(x, y, z), wheel = () => new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12).rotateZ(Math.PI / 2);
    const bodyG = mergeGeometries([G1(new THREE.BoxGeometry(0.34, 0.32, 1.1), 0, 0.42, -0.05), G1(new THREE.BoxGeometry(0.36, 0.55, 0.16), 0, 0.72, 0.52), G1(new THREE.BoxGeometry(0.3, 0.12, 0.5), 0, 0.3, 0.2)]);
    const darkG = mergeGeometries([G1(wheel(), 0, 0.22, 0.55), G1(wheel(), 0, 0.22, -0.55), G1(new THREE.BoxGeometry(0.3, 0.12, 0.62), 0, 0.64, -0.2), G1(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6).rotateZ(Math.PI / 2), 0, 1.02, 0.55), G1(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), 0, 0.88, 0.55)]);
    const spots = []; for (const [z, fz] of [[O.st.z0 + 0.75, 1], [O.st.z1 - 0.75, -1]]){ let x = O.x1 - 10; while (x > -290){ const run = 4 + Math.floor(rand() * 6); const x0 = x;
        for (let k = 0; k < run && x > -290; k++, x -= 0.82){ if (fz < 0 && x < -226 && x > -259) continue; spots.push([x, z, fz]); }   /* 北邊紅毛城石階的路口不要停 */
        x -= 2.5 + rand() * 4; } }
    /* v1071 作者：「卡住了」→ 以前一整段機車一個擋板，跳過的空位（紅毛城石階路口）也被擋住；改成真的有停車的那幾台連在一起才擋 */
    for (let i = 0; i < spots.length;){ let j = i; while (j + 1 < spots.length && spots[j + 1][1] === spots[i][1] && Math.abs(spots[j][0] - spots[j + 1][0]) < 0.9) j++; const xa = spots[i][0], xb = spots[j][0], [wx, wz] = tsuW((xa + xb) / 2, spots[i][1]); colliders.push({ t: 'b', x: wx, z: wz, hw: Math.abs(xa - xb) / 2 + 0.35, hd: 0.65 }); i = j + 1; }
    const n = spots.length, bi = new THREE.InstancedMesh(bodyG, Mt('#ffffff', { roughness: 0.45 }), n), di = new THREE.InstancedMesh(darkG, Mt('#2a2a2e'), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cc = new THREE.Color(), one = new THREE.Vector3(1, 1, 1);
    const BC = ['#e8e4dc', '#d8402e', '#2f6fb3', '#1f1f22', '#f2c230', '#9ad0e8', '#f5a5c8', '#7a8a96', '#3f9a5a', '#ffffff'];
    spots.forEach(([x, z, fz], i) => { q.setFromEuler(e.set(0, (fz > 0 ? Math.PI : 0) + (rand() - 0.5) * 0.25, 0)); m4.compose(new THREE.Vector3(x, -0.08, z), q, one); bi.setMatrixAt(i, m4); di.setMatrixAt(i, m4); bi.setColorAt(i, cc.set(pick(BC))); });
    og.add(bi, di); }
  /* 盆栽 */
  for (const sh of S) if (rand() < 0.45){ const x = sh.x + (rand() < 0.5 ? -1 : 1) * (sh.bb.max.x - sh.bb.min.x) * 0.44, z = sh.fz + sh.face * 0.35, p = new THREE.Group(); box(p, 0.5, 0.45, 0.5, Mt(pick(['#b86a3c', '#3a6aa8', '#e8e4dc'])), 0, 0.12, 0); const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 7), Mt(pick(['#3f8a3a', '#4d9a40', '#2f7a3a']))); b.position.y = 0.72; b.scale.y = 1.2; p.add(b); p.position.set(x, -0.1, z); og.add(p); }
  /* 電線桿和電線：南邊路邊一排，桿子之間拉三條線 */
  { const pts = [], pm = Mt('#8a8a86'), lines = []; for (let x = O.x1 - 20; x > -295; x -= 24){ const z = O.st.z0 + 0.25; box(og, 0.22, 8, 0.22, pm, x, 3.9, z); box(og, 1.4, 0.1, 0.1, pm, x, 7.4, z); pts.push([x, z]); const [wx, wz] = tsuW(x, z); colliders.push({ t: 'c', x: wx, z: wz, r: 0.2 }); }
    for (let i = 0; i + 1 < pts.length; i++) for (const dx of [-0.6, 0, 0.6]){ const [a, z] = pts[i], b = pts[i + 1][0]; for (let k = 0; k < 8; k++){ const u0 = k / 8, u1 = (k + 1) / 8, sag = u => 0.5 * Math.sin(u * Math.PI); lines.push(new THREE.Vector3(a + (b - a) * u0, 7.45 - sag(u0), z + dx * 0.2), new THREE.Vector3(a + (b - a) * u1, 7.45 - sag(u1), z + dx * 0.2)); } }
    og.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineBasicMaterial({ color: '#2a2a2a' }))); }
}
