/* 山海十六 — 「燈戲」：十二種胡牌演出（Canvas 粒子），大牌另加牌雨 */
const FX = (() => {
  const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const petal = (c, s) => { c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s * .9, -s * .2, 0, s); c.quadraticCurveTo(-s * .9, -s * .2, 0, -s); c.fill(); };
  const disc = (c, s) => { c.beginPath(); c.arc(0, 0, s, 0, TAU); c.fill(); };
  const DRAW = {
    petal, disc,
    glow: (c, s) => { const a = c.globalAlpha; c.globalAlpha = a * .22; disc(c, s * 2.8); c.globalAlpha = a; disc(c, s * .8); },
    peach: (c, s) => { disc(c, s); c.fillStyle = '#5d9a5c'; c.save(); c.translate(s * .3, -s); c.rotate(1); petal(c, s * .6); c.restore(); },
    feather: (c, s) => { c.beginPath(); c.moveTo(0, -s * 2); c.quadraticCurveTo(s * .8, 0, 0, s * 2); c.quadraticCurveTo(-s * .8, 0, 0, -s * 2); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -s * 1.8); c.lineTo(0, s * 2.6); c.stroke(); },
    scale: (c, s) => { c.beginPath(); c.moveTo(-s, -s * .4); c.quadraticCurveTo(0, -s, s, -s * .4); c.quadraticCurveTo(s, s * .8, 0, s * 1.3); c.quadraticCurveTo(-s, s * .8, -s, -s * .4); c.fill(); },
    bird: (c, s) => { c.beginPath(); c.moveTo(-s * 2, -s * .7); c.quadraticCurveTo(-s * .8, -s * .8, 0, 0); c.quadraticCurveTo(s * .8, -s * .8, s * 2, -s * .7); c.quadraticCurveTo(s * .8, -s * .2, 0, s * .5); c.quadraticCurveTo(-s * .8, -s * .2, -s * 2, -s * .7); c.fill(); },
    fish: (c, s) => { c.beginPath(); c.moveTo(s * 1.8, 0); c.quadraticCurveTo(0, -s, -s * 1.3, 0); c.lineTo(-s * 2.2, -s * .7); c.lineTo(-s * 2, 0); c.lineTo(-s * 2.2, s * .7); c.lineTo(-s * 1.3, 0); c.quadraticCurveTo(0, s, s * 1.8, 0); c.fill(); c.beginPath(); c.moveTo(s * .4, -s * .3); c.lineTo(-s * .8, -s * 2); c.lineTo(-s * .6, -s * .2); c.fill(); },
    cloud: (c, s) => { c.globalAlpha *= .3; disc(c, s); c.beginPath(); c.arc(s, s * .3, s * .75, 0, TAU); c.arc(-s, s * .3, s * .7, 0, TAU); c.fill(); },
    ring: (c, s, p) => { c.lineWidth = 3; c.strokeStyle = c.fillStyle; c.beginPath(); c.arc(0, 0, s * (1 + p * 22), 0, TAU); c.stroke(); },
    tile: (c, s) => { c.fillStyle = '#e2703a'; c.beginPath(); c.roundRect ? c.roundRect(-s, -s * 1.3 + 3, s * 2, s * 2.6, 4) : c.rect(-s, -s * 1.3 + 3, s * 2, s * 2.6); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect ? c.roundRect(-s, -s * 1.3, s * 2, s * 2.5, 4) : c.rect(-s, -s * 1.3, s * 2, s * 2.5); c.fill(); c.font = `700 ${s * 1.7}px WenKai,serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; }
  };
  /* mode: 粒子的生成與運動 */
  const KIND = {
    moon: ['disc', 'burst', 110], peach: ['peach', 'fall', 70], firefly: ['glow', 'float', 90], plum: ['petal', 'spiral', 130], ring: ['ring', 'ring', 14], wave: ['disc', 'wave', 240],
    feather: ['feather', 'sweep', 80], scale: ['scale', 'spiral', 150], flock: ['bird', 'flock', 46], sakura: ['petal', 'up', 170], school: ['fish', 'leap', 60], mist: ['cloud', 'drift', 60]
  };
  function play(cv, kind, cols, big, calm) {
    const c = cv.getContext('2d'); let W, H, D; const size = () => { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; }; size();
    const [shape, mode, n0] = KIND[kind], M = Math.min(W, H), ps = [], cx = W / 2, cy = H / 2, chars = '東南西北中發萬一二三六九';
    const add = (o) => ps.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, r: R(0, TAU), vr: R(-3, 3), s: M * R(.008, .02), life: R(1.6, 3), born: R(0, 1.4), col: pick(cols), d: shape, ...o });
    for (let i = 0; i < n0; i++) {
      const a = R(0, TAU), v = M * R(.3, 1.3);
      if (mode === 'burst') add({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: M * .5, born: .25 + R(0, .3) });
      else if (mode === 'fall') add({ x: R(0, W), y: -30, vy: H * R(.3, .7), g: H * .5, s: M * R(.018, .035) });
      else if (mode === 'float') add({ x: R(0, W), y: R(H * .2, H), vx: R(-30, 30), vy: -H * R(.05, .2), s: M * R(.006, .013), wob: 1 });
      else if (mode === 'spiral') add({ spin: [a, R(.02, .1) * M, M * R(.25, .55), R(1.5, 3.2)], s: M * R(.012, .024) });
      else if (mode === 'ring') add({ x: cx + R(-.1, .1) * W, y: cy, s: M * .03, born: i * .16, life: 1.7, vr: 0 });
      else if (mode === 'wave') add({ x: R(-.05, 1.05) * W, y: H + 10, vy: -H * R(.7, 1.5), vx: W * R(.02, .2), g: H * 1.5, s: M * R(.004, .018), born: R(0, 2) });
      else if (mode === 'sweep') add({ x: -40, y: R(0, H), vx: W * R(.5, 1.1), vy: R(-.15, .15) * H, r: Math.PI / 2 + R(-.4, .4), vr: R(-.4, .4), s: M * R(.014, .032) });
      else if (mode === 'flock') { const k = i - n0 / 2; add({ x: -60 - Math.abs(k) * W * .018, y: H * .7 + k * H * .022, vx: W * .62, vy: -H * .24, r: -.15, vr: 0, flap: R(0, 6), s: M * R(.016, .024), born: 0, life: 3.4 }); }
      else if (mode === 'up') add({ x: R(0, W), y: H + 20, vx: W * R(-.15, .15), vy: -H * R(.35, .9), wob: 1, s: M * R(.01, .02) });
      else if (mode === 'leap') add({ x: R(-.2, .5) * W, y: H + 20, vx: W * R(.3, .6), vy: -H * R(.9, 1.35), g: H * 1.1, face: 1, s: M * R(.014, .026), vr: 0 });
      else add({ x: R(-.2, 1) * W, y: R(.1, .95) * H, vx: W * R(.04, .16), s: M * R(.07, .17), vr: 0, r: 0, life: 3.4, born: R(0, .5) });
    }
    if (big) for (let i = 0; i < 70; i++) add({ d: 'tile', spin: [R(0, TAU), M * .05, Math.hypot(W, H) * R(.2, .55), R(2, 4)], s: M * R(.018, .034), ch: pick([...chars]), born: R(0, 1.6), life: R(1.6, 2.6) });
    let raf, t0 = performance.now(), last = t0, dead = false;
    const LEN = calm ? 0 : 4.4;
    const frame = now => {
      if (dead) return; const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
      c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
      if (kind === 'moon') { const k = Math.min(1, Math.max(0, (t - .1) / .45)), a = Math.max(0, 1 - t / 2.6); c.save(); c.translate(cx, cy); c.rotate(-.5); c.globalAlpha = a; c.strokeStyle = cols[0]; c.lineCap = 'round'; for (let j = 0; j < 9; j++) { c.lineWidth = M * .05 * (1 - j / 9); c.beginPath(); c.arc(0, -M * .3, M * .62, .25 * Math.PI + (1 - k) * .3, (.25 + .5 * k * (.6 + j / 22)) * Math.PI + (1 - k) * .3); c.stroke(); } c.restore(); }
      if (kind === 'wave') for (let j = 0; j < 3; j++) { const up = Math.sin(Math.min(1, t / 3.4) * Math.PI); c.globalAlpha = .34; c.fillStyle = cols[j % 2 ? 0 : 1]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, H - up * H * (.4 - j * .09) + Math.sin(x / W * 7 + t * (2.4 + j) + j) * H * .045); c.lineTo(W, H); c.fill(); }
      if (kind === 'plum') { c.save(); c.translate(cx, cy); c.globalAlpha = .16 * Math.max(0, Math.sin(Math.min(1, t / 3.6) * Math.PI)); c.fillStyle = cols[2]; c.rotate(t * .2); for (let j = 0; j < 12; j++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(M * 1.3, -M * .1); c.lineTo(M * 1.3, M * .1); c.fill(); } c.restore(); }
      for (const p of ps) {
        const a = t - p.born; if (a < 0 || a > p.life) continue; const k = a / p.life;
        if (p.spin) { const [th, r0, r1, w] = p.spin; p.x = cx + Math.cos(th + a * w) * (r0 + (r1 - r0) * k); p.y = cy + Math.sin(th + a * w) * (r0 + (r1 - r0) * k) * .8; }
        else { p.vy += p.g * dt; p.x += (p.vx + (p.wob ? Math.sin(a * 4 + p.r) * 50 : 0)) * dt; p.y += p.vy * dt; }
        p.r = p.face ? Math.atan2(p.vy, p.vx) : p.r + p.vr * dt;
        c.save(); c.translate(p.x, p.y); c.rotate(p.r); if (p.flap != null) c.scale(1, .4 + Math.abs(Math.sin(a * 6 + p.flap)));
        c.globalAlpha = Math.min(1, a * 6) * Math.min(1, (1 - k) * 3); c.fillStyle = p.col; DRAW[p.d](c, p.s, k); if (p.ch) { c.fillStyle = '#c8372d'; c.fillText(p.ch, 0, 0); } c.restore();
      }
      if (t < LEN) raf = requestAnimationFrame(frame); else c.clearRect(0, 0, W, H);
    };
    if (!calm) raf = requestAnimationFrame(frame);
    return () => { dead = true; cancelAnimationFrame(raf); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); };
  }
  return { play };
})();
