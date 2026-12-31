/* 山海十六 — 電腦對手
 * 只使用該座位看得見的資訊（自己的手牌、牌河、副露、花牌、報聽），不偷看他家手牌或牌牆。 */
(function (root) {
  'use strict';
  const MJ = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.MJ;

  /* ---------- 向聽數（0 = 聽牌，-1 = 胡牌）---------- */
  const memo = new Map();
  // 單一花色：回傳 [面子m][有無將p] 對應的最大搭子數；-1 代表不可能
  function suitTable(c, honor) {
    const key = (honor ? 'z' : 's') + c.join('');
    let r = memo.get(key); if (r) return r;
    r = [[-1, -1], [-1, -1], [-1, -1], [-1, -1], [-1, -1], [-1, -1]];
    const n = c.length;
    const rec = (i, m, d, p) => {
      while (i < n && !c[i]) i++;
      if (i >= n) { if (d > r[m][p]) r[m][p] = d; return; }
      if (c[i] >= 3 && m < 5) { c[i] -= 3; rec(i, m + 1, d, p); c[i] += 3; }
      if (c[i] >= 2) {
        c[i] -= 2; rec(i, m, d + 1, p); if (!p) rec(i, m, d, 1); c[i] += 2;
      }
      if (!honor) {
        const a = i < n - 1 && c[i + 1], b = i < n - 2 && c[i + 2];
        if (a && b && m < 5) { c[i]--; c[i + 1]--; c[i + 2]--; rec(i, m + 1, d, p); c[i]++; c[i + 1]++; c[i + 2]++; }
        if (a) { c[i]--; c[i + 1]--; rec(i, m, d + 1, p); c[i]++; c[i + 1]++; }
        if (b) { c[i]--; c[i + 2]--; rec(i, m, d + 1, p); c[i]++; c[i + 2]++; }
      }
      const k = c[i]; c[i] = 0; rec(i + 1, m, d, p); c[i] = k;
    };
    rec(0, 0, 0, 0);
    if (memo.size > 60000) memo.clear();
    memo.set(key, r); return r;
  }
  function shanten(c, fixed) {
    const need = 5 - fixed;
    let cur = [[0, -1], [-1, -1], [-1, -1], [-1, -1], [-1, -1], [-1, -1]];
    for (let g = 0; g < 4; g++) {
      const T = suitTable(g < 3 ? c.slice(g * 9, g * 9 + 9) : c.slice(27, 34), g === 3);
      const nx = [[-1, -1], [-1, -1], [-1, -1], [-1, -1], [-1, -1], [-1, -1]];
      for (let m = 0; m <= need; m++) for (let p = 0; p < 2; p++) if (cur[m][p] >= 0)
        for (let a = 0; a + m <= need; a++) for (let q = 0; q + p < 2; q++) if (T[a][q] >= 0) {
          const v = cur[m][p] + T[a][q]; if (v > nx[a + m][p + q]) nx[a + m][p + q] = v;
        }
      cur = nx;
    }
    let best = 99;
    for (let m = 0; m <= need; m++) for (let p = 0; p < 2; p++) if (cur[m][p] >= 0) {
      const v = 2 * (need - m) - Math.min(cur[m][p], need - m) - p; if (v < best) best = v;
    }
    return best;
  }
  function accept(c, fixed, unseen, sh) { // 進張總數
    let n = 0; const list = [];
    for (let t = 0; t < 34; t++) {
      if (!unseen[t] || c[t] >= 4) continue;
      const k = t % 9;
      if (!c[t] && (t >= 27 || !((k > 0 && c[t - 1]) || (k > 1 && c[t - 2]) || (k < 8 && c[t + 1]) || (k < 7 && c[t + 2]))) && sh > 0) {
        if (sh < 4) { /* 孤張仍可能成對，列入考慮 */ } else continue;
      }
      c[t]++; if (shanten(c, fixed) < sh) { n += unseen[t]; list.push(t); } c[t]--;
    }
    return { n, list };
  }

  /* ---------- 手牌價值傾向 ---------- */
  function plan(g, i) { // 是否往混一色／清一色靠攏
    const s = g.s, c = [0, 0, 0, 0];
    for (const t of s.hands[i]) c[t < 27 ? t / 9 | 0 : 3]++;
    const ms = new Set();
    for (const m of s.melds[i]) if (m.t < 27) { ms.add(m.t / 9 | 0); c[m.t / 9 | 0] += 3; } else c[3] += 3;
    const suit = [0, 1, 2].sort((a, b) => c[b] - c[a])[0];
    if ([...ms].some(x => x !== suit)) return null;
    return { suit, n: c[suit] + c[3] };
  }
  function valueTile(g, i, t) { return t >= 31 || t === 27 + g.s.round || t === 27 + g.seatWind(i); }

  /* ---------- 危險度 0..~10 ---------- */
  function danger(g, i, t, unseen) {
    const s = g.s; let d = 0;
    for (let j = 0; j < 4; j++) if (j !== i) {
      const n = s.melds[j].length, late = Math.max(0, 1 - g.left() / 50);
      const threat = s.declared[j] ? 3 : n >= 4 ? 2.2 : n === 3 ? 1.3 : late * 1.1;
      if (threat < .5) continue;
      if (s.river[j].slice(-4).includes(t)) continue; // 剛打過，相對安全
      let r = s.river[j].includes(t) ? .35 : 1;
      if (t >= 27) r *= unseen[t] === 0 ? 0 : unseen[t] === 1 ? .35 : valueTile(g, j, t) ? 1.3 : .9;
      else {
        const k = t % 9; r *= k === 0 || k === 8 ? .75 : k === 1 || k === 7 ? .9 : 1.15;
        if (unseen[t] === 0) r *= .6;
        const p = new Set(s.melds[j].filter(m => m.t < 27).map(m => m.t / 9 | 0)); // 染色跡象
        if (n >= 3 && p.size === 1) r *= p.has(t / 9 | 0) ? 1.6 : .3;
      }
      d += threat * r;
    }
    return d;
  }

  const LEVEL = { 1: { noise: 30, def: 0, val: .3, miss: .5 }, 2: { noise: 8, def: .5, val: .8, miss: .1 }, 3: { noise: 0, def: 1, val: 1, miss: 0 } };
  const NEUTRAL = { attack: .5, call: .5, flush: .5, guard: .5 };

  /* 每張可打的牌打分，回傳由好到壞 */
  function rank(g, i, P = NEUTRAL, lv = 3, rnd = Math.random) {
    const s = g.s, L = LEVEL[lv], c = MJ.counts(s.hands[i]), fixed = s.melds[i].length, un = g.unseen(i);
    const pl = plan(g, i), flush = pl && pl.n >= 13 - P.flush * 4 ? pl.suit : -1;
    const out = [];
    for (let t = 0; t < 34; t++) if (c[t]) {
      c[t]--;
      const sh = shanten(c, fixed), ac = accept(c, fixed, un, sh);
      let v = -100 * sh + ac.n * (sh === 0 ? 2.2 : 1);
      if (sh >= 2) v *= .8;
      // 價值
      if (c[t] >= 1 && valueTile(g, i, t) && un[t]) v -= 7 * L.val;
      if (flush >= 0) v += (t < 27 && (t / 9 | 0) !== flush ? 28 : -14) * L.val * (.6 + P.flush) * (sh >= 1 ? 1 : .3);
      // 先打無用字牌、邊張
      if (!c[t]) v += t >= 27 ? (valueTile(g, i, t) ? 1.5 : 3) : [2, 1, 0, 0, 0, 0, 0, 1, 2][t % 9] * .8;
      c[t]++;
      const dg = danger(g, i, t, un) * L.def;
      const w = sh <= 0 ? 5 : sh === 1 ? 15 : 32;
      v -= dg * w * (1.3 - P.attack * .8) * (.6 + P.guard * .8);
      v += (rnd() - .5) * 2 * L.noise;
      out.push({ t, v, sh, n: ac.n, list: ac.list, dg });
    }
    return out.sort((a, b) => b.v - a.v);
  }

  /* 自己回合：{k:'hu'|'gang'|'discard', t, ting} */
  function act(g, i, P = NEUTRAL, lv = 2, rnd = Math.random) {
    const o = g.options(i), s = g.s;
    if (o.hu) return { k: 'hu' };
    if (s.declared[i]) return { k: 'discard', t: s.drawn };
    const c = MJ.counts(s.hands[i]), fixed = s.melds[i].length, base = rank(g, i, P, lv, rnd);
    for (const t of o.angang) { c[t] -= 4; const x = shanten(c, fixed + 1); c[t] += 4; if (x <= base[0].sh) return { k: 'gang', t }; }
    for (const t of o.jiagang) { c[t]--; const x = shanten(c, fixed); c[t]++; if (x <= base[0].sh && !s.declared.some((d, j) => d && j !== i)) return { k: 'gang', t }; }
    const b = base[0], ti = o.ting.find(x => x.t === b.t);
    let ting = false;
    if (ti) {
      const un = g.unseen(i), left = ti.waits.reduce((a, t) => a + un[t], 0);
      ting = left >= 2 && g.left() > 8 && rnd() < .45 + P.attack * .5;
    }
    return { k: 'discard', t: b.t, ting };
  }
  /* 攔牌 */
  function claim(g, i, P = NEUTRAL, lv = 2, rnd = Math.random) {
    const s = g.s, o = s.claims[i], t = s.last.t, L = LEVEL[lv];
    if (o.hu) return { k: 'hu' };
    if (rnd() < L.miss) return { k: 'pass' };
    const c = MJ.counts(s.hands[i]), fixed = s.melds[i].length, now = shanten(c, fixed), un = g.unseen(i);
    const nowN = accept(c, fixed, un, now).n;
    const pl = plan(g, i), flush = pl && pl.n >= 13 - P.flush * 4 ? pl.suit : -1;
    const best = () => { // 打出一張後的最佳狀態
      let r = { sh: 99, n: 0 };
      for (let k = 0; k < 34; k++) if (c[k]) {
        c[k]--; const sh = shanten(c, fixed + 1);
        if (sh <= r.sh) { const n = accept(c, fixed + 1, un, sh).n; if (sh < r.sh || n > r.n) r = { sh, n }; }
        c[k]++;
      }
      return r;
    };
    let pick = { k: 'pass' }, top = 0;
    const eager = (P.call - .5) * 14 + (g.left() < 30 ? 6 : 0) + (P.attack - .5) * 6;
    const consider = (a, use) => {
      for (const k of use) c[k]--;
      const r = best(); for (const k of use) c[k]++;
      let v = (now - r.sh) * 26 - 16 + eager;
      if (r.sh === now) v = (r.n - nowN) * .8 - 22 + eager;
      if (a.k === 'pon' && valueTile(g, i, t)) v += 14;
      if (flush >= 0) v += t < 27 && (t / 9 | 0) !== flush ? -30 * L.val : 12 * L.val;
      if (r.sh > now) v = -99;
      if (fixed === 0 && now >= 4) v -= 4;
      if (v > top) { top = v; pick = a; }
    };
    if (o.pon) consider({ k: 'pon' }, [t, t]);
    for (const b of o.chi || []) consider({ k: 'chi', t: b }, [b, b + 1, b + 2].filter(k => k !== t));
    if (o.gang) { c[t] -= 3; const x = shanten(c, fixed + 1); c[t] += 3; if (x <= now) return { k: 'gang' }; }
    return pick;
  }
  const AI = { shanten, accept, rank, act, claim, danger, NEUTRAL };
  if (typeof module !== 'undefined' && module.exports) module.exports = AI; else root.AI = AI;
})(typeof self !== 'undefined' ? self : globalThis);
