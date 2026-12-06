// 山海列車：異獸的卡通畫（全部自己畫，粗線條、圓滾滾）。依《山海經》的文字描述設計。
const K = '#2b2118', SW = 3.6;
const st = `stroke="${K}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;
const stw = w => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const eye = (x, y, r = 6, look = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${st}/><circle cx="${x + look}" cy="${y + 1}" r="${r * .5}" fill="${K}"/><circle cx="${x + look - r * .2}" cy="${y - r * .2}" r="${r * .18}" fill="#fff"/>`;
const blush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#ff8f8f" opacity=".6"/>`;
const smile = (x, y, w = 8) => `<path d="M${x - w / 2} ${y} Q${x} ${y + w * .6} ${x + w / 2} ${y}" fill="none" ${st}/>`;
const leg = (x, y, h = 14, w = 9, c = '#ccc') => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}" ${st}/>`;
const ART = {
  qiongqi: () => `
    <path d="M38 52 Q20 30 30 22 Q44 30 50 48Z" fill="#c9b3ff" ${st}/><path d="M60 50 Q66 26 82 24 Q86 40 70 54Z" fill="#c9b3ff" ${st}/>
    <path d="M88 70 Q106 62 104 46" fill="none" ${stw(6)}/>
    ${leg(42, 78, 16, 10, '#f29a3a')}${leg(76, 78, 16, 10, '#f29a3a')}
    <ellipse cx="60" cy="72" rx="32" ry="20" fill="#f29a3a" ${st}/>
    <path d="M50 58 l4 10 M62 56 l2 11 M74 58 l-2 10" ${st} fill="none"/>
    <path d="M24 34 L28 18 L38 30Z" fill="#f29a3a" ${st}/><path d="M54 30 L56 16 L44 26Z" fill="#f29a3a" ${st}/>
    <circle cx="40" cy="46" r="20" fill="#f6b25a" ${st}/>
    ${eye(33, 42, 5.5)}${eye(48, 42, 5.5)}<path d="M34 54 Q41 60 48 54" fill="#fff" ${st}/><path d="M37 55 l2 4 l2 -4 M43 55 l2 4 l2 -4" fill="#fff" stroke="${K}" stroke-width="2"/>`,
  kui: () => `
    <path d="M86 26 l-8 14 h8 l-10 16" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linejoin="round"/>
    ${leg(60, 84, 20, 16, '#7f93ad')}
    <ellipse cx="60" cy="66" rx="34" ry="24" fill="#8fa5c1" ${st}/>
    <ellipse cx="24" cy="54" rx="8" ry="5" fill="#8fa5c1" ${st}/><ellipse cx="96" cy="54" rx="8" ry="5" fill="#8fa5c1" ${st}/>
    ${eye(48, 58, 6.5)}${eye(72, 58, 6.5)}<ellipse cx="60" cy="74" rx="10" ry="6" fill="#c9d6e6" ${st}/><circle cx="56" cy="74" r="1.6" fill="${K}"/><circle cx="64" cy="74" r="1.6" fill="${K}"/>`,
  zhuyan: () => `
    <path d="M84 80 Q104 70 96 50" fill="none" ${stw(5)}/>
    ${leg(46, 84, 14, 11, '#e2483b')}${leg(72, 84, 14, 11, '#e2483b')}
    <ellipse cx="60" cy="76" rx="24" ry="16" fill="#9a6a42" ${st}/>
    <circle cx="36" cy="48" r="8" fill="#f3efe6" ${st}/><circle cx="84" cy="48" r="8" fill="#f3efe6" ${st}/>
    <circle cx="60" cy="48" r="22" fill="#f3efe6" ${st}/><ellipse cx="60" cy="54" rx="13" ry="10" fill="#f6d9c0" ${st}/>
    ${eye(52, 44, 5)}${eye(68, 44, 5)}${smile(60, 57, 8)}`,
  xiezhi: () => `
    <path d="M60 14 Q66 26 62 36" fill="#ffe08a" ${st}/>
    ${leg(44, 80, 16, 9, '#e9f2e6')}${leg(76, 80, 16, 9, '#e9f2e6')}
    <ellipse cx="60" cy="72" rx="30" ry="18" fill="#e9f2e6" ${st}/>
    <path d="M34 40 Q26 34 22 42 Q28 46 36 46Z" fill="#e9f2e6" ${st}/><path d="M86 40 Q94 34 98 42 Q92 46 84 46Z" fill="#e9f2e6" ${st}/>
    <circle cx="60" cy="48" r="20" fill="#f6fbf4" ${st}/>${eye(52, 46, 5)}${eye(68, 46, 5)}
    <path d="M56 60 Q60 72 64 60" fill="#e9f2e6" ${st}/>${blush(46, 54)}${blush(74, 54)}`,
  wenyao: () => `
    <path d="M40 54 Q30 20 58 32 Q50 44 52 56Z" fill="#c8e9ff" ${st}/><path d="M66 56 Q74 22 96 36 Q82 44 78 58Z" fill="#c8e9ff" ${st}/>
    <path d="M94 70 L112 58 L110 84Z" fill="#8f6bd8" ${st}/>
    <ellipse cx="62" cy="70" rx="34" ry="18" fill="#9b7be6" ${st}/>
    <path d="M44 62 l6 14 M58 58 l4 18 M72 58 l2 18" ${st} fill="none" opacity=".5"/>
    <circle cx="34" cy="66" r="14" fill="#fff6f0" ${st}/>${eye(32, 63, 4.5)}<path d="M20 68 L12 70 L20 73Z" fill="#ff6b4a" ${st}/>`,
  xuangui: () => `
    <path d="M90 78 Q110 84 106 66 Q100 60 104 54" fill="none" stroke="#5aa86a" stroke-width="6" stroke-linecap="round"/><path d="M90 78 Q110 84 106 66 Q100 60 104 54" fill="none" ${st} opacity=".0"/>
    ${leg(42, 84, 10, 12, '#7ab07a')}${leg(76, 84, 10, 12, '#7ab07a')}
    <path d="M28 84 Q30 46 60 44 Q90 46 92 84Z" fill="#8a3a3a" ${st}/>
    <path d="M44 62 L60 54 L76 62 L72 78 L48 78Z" fill="#a95252" ${st}/>
    <circle cx="26" cy="62" r="13" fill="#d9a441" ${st}/>${eye(24, 59, 4.5)}<path d="M14 64 L6 66 L14 69Z" fill="#ff9a3a" ${st}/>`,
  kun: () => `
    <path d="M96 60 L116 40 L114 86Z" fill="#2f78a8" ${st}/>
    <path d="M60 30 Q66 14 78 22 Q70 28 70 34Z" fill="#2f78a8" ${st}/>
    <ellipse cx="58" cy="62" rx="44" ry="28" fill="#3e8ac0" ${st}/>
    <path d="M18 70 Q58 92 98 70 Q90 86 58 88 Q26 86 18 70Z" fill="#cfe8f6" ${st}/>
    ${eye(32, 52, 7)}<path d="M14 66 Q22 70 30 66" fill="none" ${st}/>
    <circle cx="70" cy="50" r="4" fill="#8cc6e8" stroke="none"/><circle cx="82" cy="58" r="3" fill="#8cc6e8" stroke="none"/><circle cx="62" cy="64" r="3" fill="#8cc6e8" stroke="none"/>`,
  jingwei: () => `
    <path d="M80 70 L104 64 L98 80Z" fill="#6a5a8a" ${st}/>
    ${leg(52, 84, 12, 5, '#ff5a3a')}${leg(66, 84, 12, 5, '#ff5a3a')}
    <ellipse cx="62" cy="70" rx="24" ry="16" fill="#8a7ab0" ${st}/>
    <path d="M58 64 Q70 56 82 66 Q72 72 60 72Z" fill="#a99ad0" ${st}/>
    <circle cx="44" cy="48" r="16" fill="#f0e9ff" ${st}/><path d="M36 40 Q44 30 52 40" fill="#6a5a8a" ${st}/>
    ${eye(44, 48, 5)}<path d="M30 52 L20 54 L30 57Z" fill="#fff" ${st}/><circle cx="18" cy="56" r="4" fill="#b5a58a" ${st}/>`,
  jiuweihu: () => {
    let t = ''; for (let i = 0; i < 9; i++) { const a = -1.1 + i * .27; const x = 80 + Math.cos(a) * 28, y = 66 + Math.sin(a) * 28; t += `<path d="M78 72 Q${80 + Math.cos(a) * 16} ${66 + Math.sin(a) * 16} ${x} ${y}" fill="none" stroke="${K}" stroke-width="12" stroke-linecap="round"/><path d="M78 72 Q${80 + Math.cos(a) * 16} ${66 + Math.sin(a) * 16} ${x} ${y}" fill="none" stroke="#ffb04a" stroke-width="6" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="3.5" fill="#fff" ${stw(2)}/>`; }
    return t + `${leg(44, 82, 14, 9, '#ff9a3a')}${leg(66, 82, 14, 9, '#ff9a3a')}
    <ellipse cx="56" cy="74" rx="24" ry="15" fill="#ff9a3a" ${st}/><ellipse cx="50" cy="80" rx="10" ry="6" fill="#fff4e6" stroke="none"/>
    <path d="M24 34 L28 14 L40 30Z" fill="#ff9a3a" ${st}/><path d="M48 30 L58 14 L60 34Z" fill="#ff9a3a" ${st}/>
    <path d="M22 46 Q22 30 42 30 Q62 30 60 48 Q58 60 42 62 Q26 62 22 46Z" fill="#ffad55" ${st}/><path d="M30 52 Q42 64 54 52 Q50 62 42 64 Q34 62 30 52Z" fill="#fff4e6" stroke="none"/>
    ${eye(34, 44, 5)}${eye(50, 44, 5)}<circle cx="42" cy="54" r="2.5" fill="${K}"/>`; },
  lushu: () => `
    <path d="M88 64 Q104 60 104 76" fill="none" stroke="#e2483b" stroke-width="7" stroke-linecap="round"/>
    ${leg(44, 80, 16, 9, '#e8b04a')}${leg(76, 80, 16, 9, '#e8b04a')}
    <ellipse cx="62" cy="70" rx="30" ry="17" fill="#e8b04a" ${st}/>
    <path d="M52 56 l3 12 M64 54 l1 14 M76 56 l-2 12" ${st} fill="none"/>
    <path d="M30 30 L34 18 L40 30Z" fill="#fff" ${st}/>
    <rect x="22" y="28" width="26" height="34" rx="12" fill="#fbfaf6" ${st}/>${eye(31, 40, 4.5)}${eye(42, 40, 4.5)}<ellipse cx="35" cy="54" rx="7" ry="4" fill="#f0dccc" ${st}/>`,
  dangkang: () => `
    ${leg(42, 82, 12, 10, '#f3a6b4')}${leg(78, 82, 12, 10, '#f3a6b4')}
    <ellipse cx="60" cy="68" rx="36" ry="24" fill="#f6b8c4" ${st}/>
    <path d="M30 44 L24 32 L38 40Z" fill="#f6b8c4" ${st}/><path d="M90 44 L96 32 L82 40Z" fill="#f6b8c4" ${st}/>
    ${eye(48, 58, 5.5)}${eye(72, 58, 5.5)}<ellipse cx="60" cy="72" rx="11" ry="8" fill="#f9d3da" ${st}/><circle cx="56" cy="72" r="2" fill="${K}"/><circle cx="64" cy="72" r="2" fill="${K}"/>
    <path d="M47 76 Q44 70 46 64" fill="#fff" ${st}/><path d="M73 76 Q76 70 74 64" fill="#fff" ${st}/>`,
  xingxing: () => `
    <path d="M82 84 Q102 80 98 60" fill="none" ${stw(5)}/>
    ${leg(48, 84, 12, 10, '#7a5a3a')}${leg(70, 84, 12, 10, '#7a5a3a')}
    <ellipse cx="60" cy="76" rx="22" ry="15" fill="#8a6644" ${st}/>
    <ellipse cx="34" cy="44" rx="10" ry="13" fill="#fff" ${st}/><ellipse cx="86" cy="44" rx="10" ry="13" fill="#fff" ${st}/>
    <circle cx="60" cy="48" r="21" fill="#8a6644" ${st}/><ellipse cx="60" cy="52" rx="14" ry="12" fill="#e9c7a0" ${st}/>
    ${eye(53, 47, 4.5)}${eye(67, 47, 4.5)}${smile(60, 56, 7)}`,
  taotie: () => `
    <path d="M28 30 Q16 12 30 10 Q34 22 40 28Z" fill="#c9a24a" ${st}/><path d="M92 30 Q104 12 90 10 Q86 22 80 28Z" fill="#c9a24a" ${st}/>
    <path d="M20 46 Q20 22 60 22 Q100 22 100 46 L100 80 Q60 104 20 80Z" fill="#6a8a5a" ${st}/>
    <path d="M34 34 Q46 28 52 40 M86 34 Q74 28 68 40" fill="none" ${st}/>
    ${eye(44, 46, 8)}${eye(76, 46, 8)}
    <path d="M30 66 Q60 58 90 66 Q86 92 60 94 Q34 92 30 66Z" fill="#3a1a1a" ${st}/>
    <path d="M36 66 l5 8 l5 -9 l5 9 l5 -9 l5 9 l5 -9 l5 9 l5 -8" fill="#fff" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/>
    <ellipse cx="60" cy="86" rx="12" ry="5" fill="#e2483b" stroke="none"/>`,
  bifang: () => `
    <path d="M86 40 Q96 28 92 16 Q100 24 104 36 Q100 46 90 48Z" fill="#ff7a2a" ${st}/><path d="M90 36 Q94 30 92 24" fill="none" stroke="#ffd23f" stroke-width="3"/>
    ${leg(60, 80, 20, 6, '#e2483b')}
    <ellipse cx="62" cy="66" rx="26" ry="16" fill="#3a8ad0" ${st}/>
    <path d="M52 60 l6 6 M64 58 l6 6 M76 62 l4 4" stroke="#e2483b" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 58 Q30 40 40 26" fill="none" ${stw(8)}/><path d="M40 58 Q30 40 40 26" fill="none" stroke="#3a8ad0" stroke-width="3"/>
    <circle cx="42" cy="24" r="12" fill="#3a8ad0" ${st}/>${eye(44, 22, 4.5)}<path d="M30 26 L14 30 L30 32Z" fill="#fff" ${st}/>`,
  dijiang: () => `
    <path d="M24 50 Q6 40 12 26 Q24 34 30 46Z" fill="#ffd23f" ${st}/><path d="M26 64 Q6 66 6 52 Q20 52 30 60Z" fill="#ffd23f" ${st}/>
    <path d="M96 50 Q114 40 108 26 Q96 34 90 46Z" fill="#ffd23f" ${st}/><path d="M94 64 Q114 66 114 52 Q100 52 90 60Z" fill="#ffd23f" ${st}/>
    ${leg(38, 80, 16, 7, '#e2483b')}${leg(52, 82, 16, 7, '#e2483b')}${leg(66, 82, 16, 7, '#e2483b')}${leg(80, 80, 16, 7, '#e2483b')}
    <ellipse cx="60" cy="58" rx="34" ry="30" fill="#ff5a3a" ${st}/>
    <path d="M40 40 Q50 34 56 42" fill="none" stroke="#ffb0a0" stroke-width="4" stroke-linecap="round"/>
    <path d="M50 14 Q54 22 50 28 M70 12 Q66 20 70 28" fill="none" ${st}/><circle cx="50" cy="12" r="4" fill="#ffd23f" ${st}/><circle cx="70" cy="10" r="4" fill="#ffd23f" ${st}/>`,
  jiao: () => `
    <path d="M86 66 Q100 58 100 46" fill="none" ${stw(6)}/>
    ${leg(44, 80, 14, 9, '#efe0b0')}${leg(74, 80, 14, 9, '#efe0b0')}
    <ellipse cx="60" cy="70" rx="28" ry="16" fill="#efe0b0" ${st}/>
    <circle cx="52" cy="64" r="3.5" fill="#6a4a2a"/><circle cx="66" cy="70" r="3" fill="#6a4a2a"/><circle cx="74" cy="62" r="3" fill="#6a4a2a"/><circle cx="58" cy="76" r="2.5" fill="#6a4a2a"/>
    <path d="M26 30 Q20 20 28 16 Q30 24 34 28Z" fill="#fff" ${st}/><path d="M50 30 Q56 20 48 16 Q46 24 42 28Z" fill="#fff" ${st}/>
    <ellipse cx="22" cy="46" rx="7" ry="11" fill="#c9a27a" ${st}/><ellipse cx="54" cy="46" rx="7" ry="11" fill="#c9a27a" ${st}/>
    <circle cx="38" cy="44" r="16" fill="#f6ead0" ${st}/>${eye(32, 42, 4.5)}${eye(44, 42, 4.5)}<ellipse cx="38" cy="52" rx="4" ry="3" fill="${K}"/>${smile(38, 56, 6)}`,
  zhulong: () => `
    <path d="M100 96 Q60 108 40 86 Q22 66 44 56 Q70 46 96 60" fill="none" stroke="${K}" stroke-width="20" stroke-linecap="round"/>
    <path d="M100 96 Q60 108 40 86 Q22 66 44 56 Q70 46 96 60" fill="none" stroke="#e2483b" stroke-width="13" stroke-linecap="round"/>
    <path d="M60 30 Q66 14 80 16 Q74 26 72 34Z" fill="#ffd23f" ${st}/>
    <circle cx="60" cy="40" r="20" fill="#ffd9c0" ${st}/><path d="M48 38 Q54 42 58 38 M62 38 Q66 42 72 38" fill="none" ${st}/>${smile(60, 48, 8)}
    <path d="M40 28 Q60 16 80 28" fill="none" stroke="#e2483b" stroke-width="6" stroke-linecap="round"/>`,
};
// 法術、建築的圖示
const ICON = {
  thunder: `<path d="M64 16 L36 64 H56 L46 104 L84 50 H62 L74 16Z" fill="#ffd23f" ${st}/>`,
  heal: `<path d="M60 100 Q14 70 22 42 Q30 22 50 30 Q56 32 60 40 Q64 32 70 30 Q90 22 98 42 Q106 70 60 100Z" fill="#ff7a8a" ${st}/><path d="M52 58 h16 M60 50 v16" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  wind: `<path d="M18 46 Q70 46 70 32 Q70 20 58 22 M18 64 Q92 64 92 48 Q92 36 80 38 M18 82 Q66 82 66 94 Q66 104 56 102" fill="none" stroke="#8fd3ff" stroke-width="9" stroke-linecap="round"/><path d="M18 46 Q70 46 70 32 Q70 20 58 22 M18 64 Q92 64 92 48 Q92 36 80 38 M18 82 Q66 82 66 94 Q66 104 56 102" fill="none" ${st} opacity=".5"/>`,
  scroll: `<rect x="26" y="26" width="68" height="70" rx="6" fill="#f6e7c4" ${st}/><rect x="20" y="20" width="80" height="12" rx="6" fill="#c98a5a" ${st}/><rect x="20" y="90" width="80" height="12" rx="6" fill="#c98a5a" ${st}/><path d="M40 46 h40 M40 58 h40 M40 70 h28" ${st}/>`,
  wall: `<rect x="16" y="50" width="88" height="46" fill="#c9b08a" ${st}/><path d="M16 50 v-14 h14 v14 M44 50 v-14 h14 v14 M72 50 v-14 h14 v14 M90 50 v-14 h14 v14" fill="#c9b08a" ${st}/><path d="M16 66 h88 M16 82 h88 M40 50 v16 M70 66 v16 M50 82 v14" ${st}/>`,
  tower: `<rect x="42" y="40" width="36" height="58" fill="#b08a6a" ${st}/><path d="M36 42 L60 18 L84 42Z" fill="#e2483b" ${st}/><path d="M60 18 Q54 6 62 2 Q70 8 64 18" fill="#ff9a3a" ${st}/><rect x="54" y="60" width="12" height="16" fill="${K}"/>`,
  altar: `<rect x="24" y="70" width="72" height="26" fill="#a98a6a" ${st}/><rect x="34" y="54" width="52" height="18" fill="#c9a98a" ${st}/><path d="M50 54 Q46 36 56 30 Q54 42 62 46 Q66 36 64 28 Q76 40 70 54Z" fill="#ff9a3a" ${st}/>`,
  shrine: `<path d="M18 46 L60 20 L102 46Z" fill="#3a7a5a" ${st}/><rect x="30" y="46" width="60" height="50" fill="#e9d6b0" ${st}/><rect x="52" y="64" width="16" height="32" fill="#8a3a3a" ${st}/>`,
  gold: `<ellipse cx="60" cy="70" rx="36" ry="22" fill="#ffd23f" ${st}/><ellipse cx="60" cy="62" rx="36" ry="22" fill="#ffe27a" ${st}/><rect x="52" y="54" width="16" height="16" fill="none" ${st}/>`,
};
function artSVG(key, size = '100%') { const f = ART[key]; const body = f ? f() : ICON[key] || ''; return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" style="overflow:visible">${body}</svg>`; }
