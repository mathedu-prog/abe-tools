/* 山海十六 — 全部美術皆為原創向量圖，載入時組成一份 SVG sprite */
const ART = (() => {
  const INK = '#2a1a30', RED = '#c8372d', GRN = '#1f7a52', BLU = '#24569b';
  const cir = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
  const ell = (x, y, a, b, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o}/>`;
  const pa = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
  const st = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
  const mir = s => s + `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;

  /* ---------- 牌面 60×80 ---------- */
  const txt = (s, x, y, z, f) => `<text x="${x}" y="${y}" font-size="${z}" fill="${f}" text-anchor="middle" font-family="WenKai,'LXGW WenKai TC','BiauKai','DFKai-SB','Kaiti TC',serif" font-weight="700">${s}</text>`;
  const dot = (x, y, r, c) => cir(x, y, r, c) + cir(x, y, r * .72, '#fffaf0') + cir(x, y, r * .5, c) + cir(x, y, r * .17, '#fffaf0');
  const P = {
    2: [[30, 21, GRN], [30, 59, BLU]], 3: [[15, 17, BLU], [30, 40, RED], [45, 63, GRN]], 4: [[17, 21, BLU], [43, 21, GRN], [17, 59, GRN], [43, 59, BLU]],
    5: [[15, 18, BLU], [45, 18, GRN], [30, 40, RED], [15, 62, GRN], [45, 62, BLU]], 6: [[18, 15, GRN], [42, 15, GRN], [18, 42, RED], [42, 42, RED], [18, 64, RED], [42, 64, RED]],
    7: [[13, 12, GRN], [30, 19, GRN], [47, 26, GRN], [19, 46, RED], [41, 46, RED], [19, 66, RED], [41, 66, RED]],
    8: [0, 1, 2, 3].flatMap(i => [[19, 13 + i * 18, BLU], [41, 13 + i * 18, BLU]]), 9: [0, 1, 2].flatMap(i => [[12, 16 + i * 24, [GRN, RED, BLU][i]], [30, 16 + i * 24, [GRN, RED, BLU][i]], [48, 16 + i * 24, [GRN, RED, BLU][i]]])
  };
  const R = { 2: 14.5, 3: 11.5, 4: 11.5, 5: 10.5, 6: 10.2, 7: 8.8, 8: 8.4, 9: 8.6 };
  const stick = (x, y, h, c, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-3.4" y="${-h / 2}" width="6.8" height="${h}" rx="3.2" fill="${c}"/><path d="M-3.4 0H3.4M-2.6 ${-h / 4}H2.6M-2.6 ${h / 4}H2.6" stroke="#fffaf0" stroke-width="1.3"/></g>`;
  const row = (y, h, cs) => cs.map((c, i) => stick(cs.length === 1 ? 30 : cs.length === 2 ? 19 + i * 22 : 13 + i * 17, y, h, c)).join('');
  const G = GRN, D = RED, B = BLU;
  const bam = {
    1: pa('M33 20Q50 34 40 54L24 60Q14 42 22 28Z', BLU) + pa('M30 52L20 76L27 74L30 78L34 73L40 74L37 52Z', '#3f7fd0') + pa('M34 30Q46 38 40 53Q30 50 34 30Z', '#1b3f78') + cir(27, 20, 9.5, INK) + pa('M19 18L6 22L19 25Z', RED) + cir(24, 18, 2.4, '#ffd35a') + cir(24, 18, 1, INK) + st('M26 60L24 68M33 59L34 68', RED, 2),
    2: row(22, 28, [G]) + row(58, 28, [B]), 3: row(22, 28, [G]) + row(58, 28, [B, B]), 4: row(22, 28, [G, B]) + row(58, 28, [B, G]),
    5: row(21, 27, [G, 0, B].map(c => c || 'none')).replace(/<g[^>]*><rect[^>]*fill="none".*?<\/g>/, '') + stick(30, 40, 30, D) + row(59, 27, [B, 0, G].map(c => c || 'none')).replace(/<g[^>]*><rect[^>]*fill="none".*?<\/g>/, ''),
    6: row(22, 28, [G, G, G]) + row(58, 28, [B, B, B]), 7: row(14, 20, [D]) + row(39, 21, [G, G, G]) + row(64, 21, [B, B, B]),
    8: [[12, 22, 0], [24, 22, 28], [36, 22, -28], [48, 22, 0]].map(a => stick(a[0], a[1], 28, G, a[2])).join('') + [[12, 58, 0], [24, 58, -28], [36, 58, 28], [48, 58, 0]].map(a => stick(a[0], a[1], 28, B, a[2])).join(''),
    9: row(15, 21, [G, D, B]) + row(40, 21, [G, D, B]) + row(65, 21, [G, D, B])
  };
  const petals = (x, y, r, n, c, m) => Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${y - r}" rx="${r * .55}" ry="${r * .8}" fill="${c}" transform="rotate(${i * 360 / n} ${x} ${y})"/>`).join('') + cir(x, y, r * .45, m);
  const flowerArt = [
    petals(20, 54, 8, 5, '#f08aa0', '#ffd35a') + petals(42, 62, 5, 5, '#f3a7b6', '#ffd35a') + st('M8 74Q26 70 40 74', '#7a4a34', 2.5),
    petals(28, 56, 9, 8, '#f2856d', '#ffe08a') + pa('M10 74Q30 64 52 74Q30 80 10 74Z', GRN), pa('M30 72Q8 66 10 50Q20 52 24 58Q22 46 30 42Q38 46 36 58Q40 52 50 50Q52 66 30 72Z', '#d9622b') + st('M30 48V77', '#8a3a1c', 2),
    [0, 60, 120].map(a => `<g transform="rotate(${a} 30 59)">${st('M30 43V75M26 47L30 51L34 47M26 71L30 67L34 71', '#4a86c8', 2.4)}</g>`).join(''),
    st('M10 76Q24 66 30 56T48 44', '#6b4433', 3) + petals(26, 60, 6, 5, RED, '#ffd35a') + petals(42, 50, 5, 5, RED, '#ffd35a'),
    st('M30 78Q14 60 8 48M30 78Q28 58 22 44M30 78Q46 62 54 52', GRN, 3) + petals(38, 52, 5.5, 5, '#a071c4', '#ffe08a'),
    stick(22, 60, 34, GRN) + stick(36, 62, 30, '#3f9a72') + pa('M38 50Q50 44 56 48Q48 54 38 52Z', GRN) + pa('M20 48Q10 42 5 46Q12 52 20 50Z', GRN),
    petals(30, 59, 10, 12, '#f0b429', '#b56a16') + pa('M12 76Q30 70 48 76Q30 80 12 76Z', GRN)
  ];
  function tile(t) {
    if (t < 9) return txt('一二三四伍六七八九'[t], 30, 34, 31, INK) + txt('萬', 30, 71, 34, RED);
    if (t < 18) return t === 9 ? cir(30, 40, 24, RED) + cir(30, 40, 20.5, '#fffaf0') + cir(30, 40, 18, GRN) + Array.from({ length: 8 }, (_, i) => cir(30 + 12.5 * Math.cos(i * .785), 40 + 12.5 * Math.sin(i * .785), 2.9, '#fffaf0')).join('') + cir(30, 40, 7.5, '#fffaf0') + cir(30, 40, 5.2, RED) : P[t - 8].map(a => dot(a[0], a[1], R[t - 8], a[2])).join('');
    if (t < 27) return bam[t - 17];
    if (t < 31) return txt('東南西北'[t - 27], 30, 57, 48, INK);
    if (t === 31) return txt('中', 30, 57, 50, RED);
    if (t === 32) return txt('發', 30, 57, 48, GRN);
    if (t === 33) return `<rect x="10" y="12" width="40" height="56" rx="3" fill="none" stroke="${BLU}" stroke-width="4"/><rect x="17" y="19" width="26" height="42" rx="1.5" fill="none" stroke="${BLU}" stroke-width="1.6"/>`;
    const k = t - 34; return flowerArt[k] + txt('春夏秋冬梅蘭竹菊'[k], 21, 31, 27, k < 4 ? RED : BLU) + `<text x="47" y="21" font-size="15" font-weight="700" fill="${k < 4 ? RED : BLU}" text-anchor="middle" font-family="WenKai,serif">${k % 4 + 1}</text>`;
  }

  /* ---------- 燈靈肖像 200×200，光源在左上 ---------- */
  let cid = 0;
  const shaded = (shape, body = '', sx = 118) => { const id = 'cp' + cid++; return `<clipPath id="${id}">${shape}</clipPath>${shape}<g clip-path="url(#${id})">${body}<path d="M${sx} -10H210V210H${sx - 20}Q${sx + 26} 100 ${sx} -10Z" fill="#1a0a24" opacity=".17"/></g>`; };
  const eye = (x, y, r, iris, pr = .55, slit) => cir(x, y, r, iris) + (slit ? ell(x, y, r * .28, r * .85, '#150c1a') : cir(x, y, r * pr, '#150c1a')) + cir(x - r * .32, y - r * .36, r * .26, '#fff');
  const eyes = (dx, y, r, iris, pr, slit) => eye(100 - dx, y, r, iris, pr, slit) + eye(100 + dx, y, r, iris, pr, slit);
  const whisk = c => mir(st('M72 132L36 126M72 138L38 142', c, 1.8));
  const A = {
    yue: () => shaded(pa('M14 210Q18 156 62 146H138Q182 156 186 210Z', '#2b2433')) + pa('M52 160Q100 206 148 160L139 151Q100 186 61 151Z', '#fbeecb') + mir(cir(50, 52, 21, '#2b2433') + cir(50, 54, 11, '#5b4756'))
      + shaded(pa('M100 34C146 34 168 66 166 98C164 134 138 158 100 158C62 158 36 134 34 98C32 66 54 34 100 34Z', '#362d40'), ell(78, 60, 34, 20, '#4b4056', 'opacity=".7"')) + ell(100, 124, 31, 24, '#c9a27c') + ell(100, 131, 24, 14, '#dcb993') + pa('M86 110Q100 102 114 110Q112 122 100 124Q88 122 86 110Z', '#17101c') + ell(95, 110, 4, 2, '#6b5a70') + st('M100 124V133M88 135Q100 145 112 135', '#4a3226', 3) + eyes(30, 90, 7.5, '#5a3a26', .7) + mir(st('M58 76Q66 70 76 74', '#5a4c66', 4)),
    tao: () => shaded(pa('M22 210Q30 160 70 150H130Q170 160 178 210Z', '#9a8063')) + mir(cir(36, 96, 17, '#8f7458') + cir(37, 97, 10, '#eeb394'))
      + shaded(pa('M100 28C148 28 164 62 160 100C158 138 134 160 100 160C66 160 42 138 40 100C36 62 52 28 100 28Z', '#a88c6b'), pa('M64 26Q100 58 136 26Z', '#c0a682')) + pa('M100 74Q118 56 138 72Q150 92 138 116Q134 152 100 154Q66 152 62 116Q50 92 62 72Q82 56 100 74Z', '#f2b999') + pa('M100 154Q134 152 138 116Q146 100 142 84Q132 128 100 154Z', '#d8906f', 'opacity=".45"') + eyes(20, 92, 9, '#8a4b22', .6) + mir(st('M66 78Q78 70 90 80', '#7d6248', 5)) + pa('M93 112Q100 108 107 112Q104 118 100 118Q96 118 93 112Z', '#a55a48') + st('M78 130Q100 148 122 130', '#8c4538', 3.5) + mir(cir(70, 118, 8, '#ef8f78', 'opacity=".55"'))
      + pa('M150 178Q142 156 158 150Q176 152 172 174Q164 188 150 178Z', '#ff9d76') + st('M160 150Q162 162 156 174', '#d9603f', 2) + pa('M160 150Q172 138 182 146Q172 156 160 150Z', '#5d9a5c'),
    shi: () => shaded(pa('M34 210Q40 164 74 152H126Q160 164 166 210Z', '#b88a55'), [50, 78, 122, 146].map((x, i) => ell(x, 178 + i % 2 * 14, 7, 5, '#4a3020')).join('')) + mir(pa('M40 88Q30 36 48 26Q72 36 84 56Z', '#8d6740') + pa('M48 78Q44 48 51 40Q64 48 72 60Z', '#f2cdb0') + ell(43, 40, 4, 6, '#fff7e6'))
      + shaded(pa('M100 44C144 44 166 74 164 104C160 138 132 156 100 156C68 156 40 138 36 104C34 74 56 44 100 44Z', '#c89a62')) + mir(st('M91 46Q88 66 90 86', '#fff7e6', 7) + st('M81 48Q76 64 78 80', '#5a3820', 5) + st('M100 44V74', '#5a3820', 4) + st('M50 98Q62 108 58 124M42 112Q50 118 48 130', '#5a3820', 4.5) + ell(66, 108, 12, 5, '#fff7e6', 'transform="rotate(20 66 108)"')) + ell(100, 132, 27, 19, '#fff7e6') + eyes(27, 95, 12.5, '#e2c04a', .5, false) + pa('M91 116H109L100 126Z', '#c8604e') + st('M100 126V132M86 136Q94 141 100 133Q106 141 114 136', '#5a3820', 2.8) + whisk('#fff7e6'),
    lu: () => mir(st('M76 52Q66 28 44 18M66 34Q54 40 42 38M74 44Q80 24 76 8', '#7c5236', 7.5) + st('M72 42Q64 26 46 18', '#a87a55', 2.5)) + shaded(pa('M58 210Q54 176 70 148H130Q146 176 142 210Z', '#c07a45'), [[74, 176], [92, 190], [124, 180], [108, 170], [80, 200], [130, 200]].map(a => cir(a[0], a[1], 5.5, '#fff0dc')).join('')) + mir(pa('M66 74Q34 52 16 66Q26 94 62 92Z', '#b06c3b') + pa('M58 76Q38 64 26 71Q36 86 58 86Z', '#f5c9ae'))
      + shaded(pa('M100 48C130 48 146 68 142 92C140 112 126 122 124 142C122 158 112 164 100 164C88 164 78 158 76 142C74 122 60 112 58 92C54 68 70 48 100 48Z', '#cf8950'), mir(cir(86, 62, 3.5, '#fff0dc') + cir(76, 72, 3, '#fff0dc'))) + ell(100, 146, 21, 16, '#fbe6cf') + eyes(29, 98, 9, '#4a2a18', .75) + mir(st('M60 88L54 82M63 85L59 78', '#4a2a18', 2.4)) + pa('M88 138Q100 130 112 138Q108 149 100 149Q92 149 88 138Z', '#2f1c1c') + ell(96, 138, 3.5, 1.8, '#806060') + st('M92 156Q100 160 108 156', '#8c5a40', 2.5),
    xiao: () => shaded(pa('M34 210Q28 130 100 126Q172 130 166 210Z', '#7a624c'), [[66, 168], [90, 178], [114, 170], [136, 182], [76, 196], [104, 198], [130, 200]].map(a => st(`M${a[0]} ${a[1]}v14M${a[0] - 5} ${a[1] + 5}q5 5 10 0`, '#3f2e28', 3)).join('')) + mir(pa('M50 74Q34 30 44 14Q66 30 88 50Z', '#66503f'))
      + shaded(pa('M100 40C148 40 168 72 164 102C160 138 132 152 100 152C68 152 40 138 36 102C32 72 52 40 100 40Z', '#8b725a')) + mir(cir(70, 96, 31, '#c9b08e') + cir(70, 96, 31, 'none', 'stroke="#4b382f" stroke-width="3.5"') + st('M98 66Q84 56 60 56', '#e8d6b8', 6)) + eyes(30, 96, 19, '#a8481e', .66) + pa('M100 100Q110 108 107 122L100 134L93 122Q90 108 100 100Z', '#e6cf9a') + pa('M100 100Q110 108 107 122L100 134Z', '#b89a62') + st('M44 146Q100 172 156 146', '#e8d6b8', 7),
    gui: () => shaded(pa('M-4 210Q0 120 80 112Q170 108 206 210Z', '#5c7a3f'), st('M40 130L62 168L20 206M62 168H118L142 126M118 168L142 210M142 126L190 156', '#3f5a2c', 5) + ell(70, 126, 40, 9, '#8aa75e', 'opacity=".6"'))
      + shaded(pa('M96 30C138 28 164 56 162 90C160 112 150 124 140 132L120 164H76L62 134C44 126 36 110 36 90C36 56 60 32 96 30Z', '#7fae7a'), [[84, 44, 13, 9], [114, 46, 13, 9], [100, 62, 13, 9], [66, 58, 10, 9], [134, 62, 10, 9], [52, 112, 7, 7], [68, 124, 8, 6], [146, 112, 7, 7], [130, 124, 8, 6], [84, 150, 9, 6], [112, 150, 9, 6]].map(a => ell(a[0], a[1], a[2], a[3], '#4d7a55')).join('')) + eyes(33, 88, 13, '#3b2a20', .75) + mir(st('M50 78Q66 66 84 80', '#a9cf9c', 5)) + pa('M82 104Q100 92 118 104Q122 122 100 130Q78 122 82 104Z', '#d9d39a') + st('M80 120Q100 134 120 120', '#4b5a35', 3) + cir(95, 106, 1.8, '#4b5a35') + cir(105, 106, 1.8, '#4b5a35'),
    que: () => pa('M120 150Q176 160 196 208L150 206Q128 188 108 176Z', '#2f6fd0') + pa('M150 206L196 208L190 194Z', '#fff') + shaded(pa('M44 210Q34 148 76 120H130Q168 150 160 210Z', '#2f78d6'), pa('M116 130Q164 150 160 210H116Q132 170 116 130Z', '#1d4fa0') + st('M124 158Q136 182 132 208M140 166Q148 186 146 208', '#8fc4f5', 3)) + shaded(pa('M104 26C146 26 162 58 158 88C154 126 134 146 104 148C72 148 52 124 52 88C52 56 68 26 104 26Z', '#231b2e'), pa('M124 22Q168 46 160 96Q150 60 124 22Z', '#e9f1fb')) + pa('M58 78Q20 84 4 104Q30 108 60 106Z', '#e23d2e') + pa('M58 94Q34 98 4 104Q30 110 62 108Z', '#a8261f') + eye(84, 78, 13, '#ffd23f', .5),
    lin: () => { const sc = (x, y, r) => pa(`M${x - r} ${y}Q${x - r} ${y + r * 1.25} ${x} ${y + r * 1.5}Q${x + r} ${y + r * 1.25} ${x + r} ${y}Q${x} ${y - r * .5} ${x - r} ${y}Z`, '#a8713f', 'stroke="#6d4425" stroke-width="2.4"') + st(`M${x - r * .4} ${y + 3}Q${x - r * .4} ${y + r * .7} ${x} ${y + r}`, '#d6a267', 2.2); let s = ''; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) s += sc(56 + i * 21 + (j % 2) * 10.5, 10 + j * 21, 13); return shaded(pa('M40 210Q36 150 74 128Q56 92 78 60Q112 22 160 52Q206 88 204 210Z', '#8a5a32'), s, 150) + pa('M84 64Q104 62 118 82Q122 116 92 132Q56 146 14 150Q4 146 8 138Q44 116 58 92Q68 68 84 64Z', '#d9a47c') + pa('M92 132Q56 146 14 150Q6 148 7 143Q60 136 100 104Q104 120 92 132Z', '#a86f4c', 'opacity=".6"') + ell(13, 142, 7, 6, '#3a2420') + eye(76, 98, 9, '#2e1c18', .7) + st('M66 86Q76 80 86 86', '#8a5a3c', 3) + ell(112, 98, 7, 11, '#b57b56') + st('M30 146Q44 146 54 141', '#7a4630', 2.5); },
    lu2: () => mir('') + shaded(pa('M60 210Q46 168 92 150Q82 118 92 96L136 92Q150 128 146 152Q176 172 172 210Z', '#fbfbf6'), pa('M92 176Q120 190 148 172L152 190Q120 204 88 190Z', '#f5dc9a')) + pa('M136 48Q176 44 192 72Q168 68 150 80Q176 84 182 104Q158 92 138 92Z', '#f3d88f') + pa('M138 58Q168 58 180 78Q156 74 140 84Z', '#fff4d0') + shaded(pa('M106 26C140 24 156 48 152 76C148 102 130 114 108 112C84 110 72 92 74 68C76 44 86 28 106 26Z', '#ffffff')) + pa('M100 48Q74 46 74 74Q76 98 100 104Q118 100 116 74Q114 54 100 48Z', '#1f1a24') + pa('M92 78Q56 100 40 136Q22 140 14 158Q14 178 32 182Q52 180 54 160Q54 148 66 130Q84 112 108 100Z', '#2f2a36') + st('M90 92Q62 112 48 146M34 166Q38 156 44 152', '#6a6474', 3) + eye(98, 72, 8.5, '#d4422e', .6) + pa('M106 84Q114 82 114 88Q110 92 106 90Z', '#f2c53d'),
    gui2: () => pa('M150 104Q184 66 198 64Q186 100 198 146Q176 142 150 118Z', '#c98a7c') + shaded(pa('M8 104Q30 56 92 54Q140 58 168 108Q136 152 88 154Q30 150 8 104Z', '#8f9a6a'), pa('M0 118Q80 128 180 108V170H0Z', '#f6e3d3') + pa('M20 112Q90 130 160 112Q100 122 20 112Z', '#ef8f96') + [58, 76, 94, 112, 130, 146].map((x, i) => ell(x, 104, 6, 15 - i, '#4c5638', 'opacity=".85"')).join('') + [[62, 72], [80, 66], [96, 76], [114, 70], [128, 80], [74, 82], [108, 84], [140, 88]].map(a => cir(a[0], a[1], 2.8, '#3c4430')).join(''), 190) + pa('M84 56Q100 26 124 34Q124 50 116 60Z', '#a8845c') + pa('M74 150Q80 176 100 178Q102 160 96 151Z', '#e07a72') + st('M50 76Q60 104 48 136', '#5f6a45', 3.5) + eye(32, 92, 9, '#f0d27a', .6) + st('M9 108Q22 112 32 116', '#4c3a2c', 3) + petals(152, 40, 11, 5, '#fff', '#ff9fb0') + petals(40, 176, 9, 5, '#fff', '#ff9fb0') + petals(174, 172, 7, 5, '#fff', '#ff9fb0'),
    yu: () => pa('M84 92Q80 20 150 4Q164 40 124 98Z', '#bfe3f7') + st('M92 88Q96 44 146 8M100 90Q116 52 154 22M110 94Q134 66 154 42', '#5a9bc8', 3) + pa('M82 112Q70 176 128 196Q152 168 122 112Z', '#93c9ea') + st('M90 116Q88 164 126 192M100 116Q112 160 138 178', '#4d8ab8', 3) + pa('M156 104Q186 84 198 58Q200 96 190 108Q202 134 196 168Q178 138 154 114Z', '#5a9bc8') + shaded(pa('M4 106Q22 76 78 78Q136 82 172 108Q130 132 76 134Q22 134 4 106Z', '#2f6496'), pa('M0 110Q80 116 180 108V150H0Z', '#eef7fb') + st('M30 108Q100 114 166 108', '#a8d4ee', 3), 190) + eye(34, 98, 11, '#f4f8fa', .6) + st('M54 86Q62 104 54 126', '#1f4a74', 3) + st('M5 107Q14 112 22 112', '#1f3a54', 3),
    wu: () => shaded(pa('M26 210Q32 162 70 150H130Q168 162 174 210Z', '#b9a07c'), [[60, 184], [100, 190], [142, 184]].map(a => pa(`M${a[0] - 17} ${a[1]}q4 -16 18 -12q18 0 16 14q-4 14 -18 12q-16 0 -16 -14z`, '#8d7658', 'stroke="#3b2d28" stroke-width="4"')).join('')) + mir(cir(52, 54, 20, '#8d7658') + cir(54, 57, 11, '#3b2d28'))
      + shaded(pa('M100 38C146 38 166 68 164 100C160 136 134 158 100 158C66 158 40 136 36 100C34 68 54 38 100 38Z', '#d3bb94')) + mir(st('M88 44Q84 58 88 68M74 50Q70 60 72 70', '#3b2d28', 5) + st('M46 92Q60 98 58 116M42 110Q52 114 54 128', '#3b2d28', 4.5) + cir(80, 128, 2, '#3b2d28') + cir(74, 134, 2, '#3b2d28')) + ell(100, 134, 30, 21, '#fbf3e2') + mir(ell(70, 108, 13, 5, '#fbf3e2')) + eyes(29, 94, 11.5, '#a9c08a', .5, true) + pa('M88 114Q100 110 112 114Q108 126 100 127Q92 126 88 114Z', '#b5574c') + st('M100 127V134M84 138Q93 145 100 135Q107 145 116 138', '#3b2d28', 3) + whisk('#fbf3e2') + pa('M-10 176Q20 156 50 172Q80 158 104 178Q140 160 168 176Q190 166 214 180V214H-10Z', '#eef2f4', 'opacity=".88"')
  };

  function sprite(spirits) {
    let s = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>';
    for (const x of spirits) s += `<symbol id="a-${x.id}" viewBox="0 0 200 200"><rect width="200" height="200" fill="${x.bg}"/><circle cx="66" cy="62" r="92" fill="#fff" opacity=".16"/>${A[x.id]()}</symbol>`;
    for (let t = 0; t < 42; t++) s += `<symbol id="t${t}" viewBox="0 0 60 80">${tile(t)}</symbol>`;
    return s + '</defs></svg>';
  }
  const face = id => `<svg class="face" viewBox="0 0 200 200" aria-hidden="true"><use href="#a-${id}"/></svg>`;

  /* ---------- 首頁場景：暮色、群山、望潮樓；lit = 已點亮的燈 (0-12) ---------- */
  function scene(lit) {
    const roof = (x, y, w, h = 26) => pa(`M${x - w / 2 - 26} ${y + h}Q${x - w / 2} ${y + h - 4} ${x - w / 2 + 14} ${y}H${x + w / 2 - 14}Q${x + w / 2} ${y + h - 4} ${x + w / 2 + 26} ${y + h}Q${x} ${y + h - 8} ${x - w / 2 - 26} ${y + h}Z`, '#8f2f2a') + pa(`M${x} ${y}H${x + w / 2 - 14}Q${x + w / 2} ${y + h - 4} ${x + w / 2 + 26} ${y + h}Q${x + 20} ${y + h - 8} ${x} ${y + h - 6}Z`, '#6b1f26');
    const lamp = (x, y, i) => { const on = i < lit; return `<g class="${on ? 'lamp' : ''}" style="animation-delay:${-i * .7}s">${on ? cir(x, y + 9, 24, '#ffdf8a', 'opacity=".28"') : ''}${st(`M${x} ${y - 7}V${y}`, '#3a1c30', 1.6)}${ell(x, y + 9, 8.5, 10, on ? '#ffd25e' : '#5d3a4c')}${on ? ell(x - 2.5, y + 7, 3, 6, '#fff4c8') : ''}<path d="M${x - 4} ${y}h8M${x - 4} ${y + 18}h8" stroke="#3a1c30" stroke-width="2.4"/></g>`; };
    const floor = (x, y, w, h, n) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" fill="#c8583a"/><rect x="${x}" y="${y}" width="${w / 2}" height="${h}" fill="#a3402f"/>` + Array.from({ length: n }, (_, i) => { const ww = w / n, a = x - w / 2 + i * ww + ww * .2; return `<rect x="${a}" y="${y + 9}" width="${ww * .6}" height="${h - 13}" rx="2" fill="${lit ? '#ffe3a0' : '#7d3440'}"/><path d="M${a + ww * .3} ${y + 9}v${h - 13}M${a} ${y + h * .5}h${ww * .6}" stroke="#8f2f2a" stroke-width="2"/>`; }).join('');
    const T = 880;
    return `<svg class="scene" viewBox="0 0 1200 800" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c94f3d"/><stop offset=".45" stop-color="#ee8a51"/><stop offset=".8" stop-color="#ffc98a"/></linearGradient>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9775a"/><stop offset=".3" stop-color="#8a4660"/><stop offset="1" stop-color="#3a1c3e"/></linearGradient>
<linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9606a"/><stop offset="1" stop-color="#ef9a72"/></linearGradient>
<linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e3f5c"/><stop offset="1" stop-color="#bd5f64"/></linearGradient></defs>
<rect width="1200" height="800" fill="url(#sky)"/><circle cx="540" cy="392" r="92" fill="#ffe6ae"/>
${pa('M700 96Q780 70 850 98Q930 84 980 108Q860 122 700 96ZM420 250Q500 232 570 252Q500 262 420 250Z', '#ffd9a8', 'opacity=".55"')}
${pa('M0 420Q90 330 170 372Q250 250 340 330Q420 296 500 388Q620 330 700 400Q800 300 900 372Q1010 270 1100 350Q1160 320 1200 350V560H0Z', 'url(#m1)')}
${pa('M0 500Q110 400 210 452Q300 366 400 452Q520 420 620 494Q760 452 860 476Q1000 392 1200 470V580H0Z', 'url(#m2)')}
<rect y="540" width="1200" height="260" fill="url(#sea)"/>
${pa('M486 548H634Q610 554 628 562H500Q516 555 486 548ZM508 574H616Q600 580 610 586H520Q528 580 508 574ZM530 602H596V607H530Z', '#ffe0a6', 'opacity=".75"')}
${st('M60 590H190M260 632H420M90 690H260M640 650H730M380 728H560', '#f0a07c', 3, 'opacity=".4"')}
${pa('M640 800Q660 690 740 664Q860 632 1010 650Q1130 656 1200 620V800Z', '#4a2140')}${pa('M640 800Q660 690 740 664Q860 632 1010 650Q900 690 860 800Z', '#6d3048')}
${floor(T, 566, 250, 90, 5)}${roof(T, 540, 270, 32)}${floor(T, 466, 190, 76, 4)}${roof(T, 440, 210, 30)}${floor(T, 384, 130, 58, 3)}${roof(T, 340, 130, 46)}
<path d="M${T} 340V312" stroke="#6b1f26" stroke-width="5"/>${lit >= 12 ? cir(T, 300, 46, '#ffdf8a', 'opacity=".35"') : ''}${cir(T, 303, 12, lit >= 12 ? '#fff0b8' : '#5d3a4c')}
${[0, 1, 2, 3, 4].map(i => lamp(T - 132 + i * 66, 584, i)).join('')}${[0, 1, 2, 3].map(i => lamp(T - 104 + i * 69, 482, 5 + i)).join('')}${[0, 1, 2].map(i => lamp(T - 66 + i * 66, 398, 9 + i)).join('')}
<rect x="${T - 150}" y="652" width="300" height="14" fill="#6d3048"/>${st(`M${T - 34} 666L${T - 70} 800M${T + 34} 666L${T + 44} 800`, '#a3525a', 4)}
${pa('M1040 800Q1030 700 1072 620Q1080 700 1076 800Z', '#2c1230') + pa('M1072 640Q1010 590 960 612Q1020 616 1066 660ZM1072 630Q1060 560 1000 536Q1040 580 1066 650ZM1072 630Q1100 560 1160 556Q1100 590 1076 650ZM1072 640Q1140 606 1186 640Q1120 632 1076 664Z', '#2c1230')}
${pa('M0 800V724Q90 690 190 726Q300 752 420 800Z', '#2c1230')}
<g transform="translate(170 -34)"><g class="boat">${pa('M236 668H338Q326 690 308 690H262Q244 688 236 668Z', '#2c1230') + st('M286 668V626', '#2c1230', 4) + ell(286, 632, 8, 10, '#ffd25e') + cir(286, 632, 22, '#ffdf8a', 'opacity=".25"')}</g></g></svg>`;
  }
  return { sprite, face, scene, tile };
})();
if (typeof module !== 'undefined') module.exports = ART;
