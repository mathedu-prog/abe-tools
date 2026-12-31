/* 山海十六 — 台灣十六張麻將規則引擎
 * 純邏輯、無 DOM；狀態 (Game.s) 為純 JSON，可隨時存檔續局。
 * 牌編碼：0-8 萬 | 9-17 筒 | 18-26 條 | 27-30 東南西北 | 31-33 中發白 | 34-41 春夏秋冬梅蘭竹菊 */
(function (root) {
  'use strict';
  const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const HONOR = ['東', '南', '西', '北', '中', '發', '白'];
  const FLOWER = ['春', '夏', '秋', '冬', '梅', '蘭', '竹', '菊'];
  const WIND = ['東', '南', '西', '北'];
  const DEAD = 16; // 鐵八墩：牌尾保留 16 張
  const BASE = 300, PER = 100, START = 10000;

  const tileName = t => t < 27 ? NUM[t % 9] + '萬筒條'[t / 9 | 0] : t < 34 ? HONOR[t - 27] : FLOWER[t - 34];
  const isFlower = t => t >= 34;
  const isHonor = t => t >= 27 && t < 34;

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const newSeed = () => {
    try { return root.crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return Math.random() * 4294967296 >>> 0; }
  };
  const counts = tiles => { const c = new Array(34).fill(0); for (const t of tiles) if (t < 34) c[t]++; return c; };
  const sortTiles = a => a.sort((x, y) => x - y);

  /* ---------- 成牌判定 ---------- */
  function allMelds(c, i = 0) {
    while (i < 34 && !c[i]) i++;
    if (i >= 34) return true;
    if (c[i] >= 3) { c[i] -= 3; const r = allMelds(c, i); c[i] += 3; if (r) return true; }
    if (i < 27 && i % 9 < 7 && c[i + 1] && c[i + 2]) {
      c[i]--; c[i + 1]--; c[i + 2]--;
      const r = allMelds(c, i);
      c[i]++; c[i + 1]++; c[i + 2]++;
      if (r) return true;
    }
    return false;
  }
  function isWin(c) {
    let n = 0; for (const x of c) n += x;
    if (n % 3 !== 2) return false;
    for (let i = 0; i < 34; i++) if (c[i] >= 2) {
      c[i] -= 2; const r = allMelds(c); c[i] += 2;
      if (r) return true;
    }
    return false;
  }
  function decompose(c) { // 所有拆法：{pair, sets:[{k:'chi'|'pon', t}]}
    const out = [], sets = [];
    const rec = (i, pair) => {
      while (i < 34 && !c[i]) i++;
      if (i >= 34) { out.push({ pair, sets: sets.slice() }); return; }
      if (c[i] >= 3) { c[i] -= 3; sets.push({ k: 'pon', t: i }); rec(i, pair); sets.pop(); c[i] += 3; }
      if (i < 27 && i % 9 < 7 && c[i + 1] && c[i + 2]) {
        c[i]--; c[i + 1]--; c[i + 2]--; sets.push({ k: 'chi', t: i }); rec(i, pair); sets.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
      }
    };
    for (let i = 0; i < 34; i++) if (c[i] >= 2) { c[i] -= 2; rec(0, i); c[i] += 2; }
    return out;
  }
  const meldTiles = m => m.k === 'chi' ? [m.t, m.t + 1, m.t + 2] : m.k === 'pon' ? [m.t, m.t, m.t] : [m.t, m.t, m.t, m.t];
  function waits(hand, melds = []) { // hand 為 3n+1 張
    const c = counts(hand), own = c.slice(), out = [];
    for (const m of melds) for (const t of meldTiles(m)) own[t]++;
    for (let t = 0; t < 34; t++) {
      if (own[t] >= 4) continue;
      if (!c[t]) { // 快速排除：完全無關的牌不可能是聽張
        const n = t % 9;
        if (t >= 27 || !((n > 0 && c[t - 1]) || (n < 8 && c[t + 1]))) continue;
      }
      c[t]++; if (isWin(c)) out.push(t); c[t]--;
    }
    return out;
  }

  /* ---------- 計台 ----------
   * x: {hand(含胡的那張), melds, flowers, tile, self, seatWind(0-3), roundWind(0-3), waits(數量),
   *     heaven, earth, declared(0|1|'天聽'|'地聽'), kong, rob, last} —— 不含莊家台（莊家台依付款人另計） */
  function score(x) {
    const open = x.melds.filter(m => m.k !== 'angang');
    const concealed = open.length === 0;
    const all = x.hand.concat(...x.melds.map(meldTiles));
    const suits = new Set(all.filter(t => t < 27).map(t => t / 9 | 0)), honors = all.some(isHonor);
    let best = null;
    for (const d of decompose(counts(x.hand))) {
      const it = [], add = (n, t) => it.push({ n, t });
      const sets = d.sets.concat(x.melds.map(m => ({ k: m.k === 'chi' ? 'chi' : 'pon', t: m.t, open: true, an: m.k === 'angang' })));
      const pons = sets.filter(s => s.k === 'pon'), has = t => pons.some(s => s.t === t);
      const single = x.waits === 1;
      // 起手特殊
      if (x.heaven) add('天胡', 16);
      else if (x.earth) add('地胡', 8);
      else {
        if (x.declared === '天聽') add('天聽', 8);
        else if (x.declared === '地聽') add('地聽', 4);
        else if (x.declared) add('報聽', 1);
        if (concealed && x.self) add('門清一摸三', 3);
        else if (concealed) add('門清', 1);
        else if (x.melds.length === 5 && open.length === 5) add(x.self ? '半求人' : '全求人', x.self ? 1 : 2);
        if (x.self && !concealed) add('自摸', 1);
        if (single && open.length !== 5) add('獨聽', 1);
      }
      if (x.kong) add('槓上開花', 1);
      if (x.rob) add('搶槓', 1);
      if (x.last) add(x.self ? '海底撈月' : '河底撈魚', 1);
      // 花色
      const allHonor = suits.size === 0;
      if (allHonor) add('字一色', 16);
      else if (suits.size === 1) honors ? add('混一色', 4) : add('清一色', 8);
      // 風、三元
      const w = [27, 28, 29, 30].filter(has).length, z = [31, 32, 33].filter(has).length;
      if (w === 4) add('大四喜', 16);
      else if (w === 3 && d.pair >= 27 && d.pair <= 30) add('小四喜', 8);
      else {
        if (has(27 + x.roundWind)) add('圈風 ' + WIND[x.roundWind], 1);
        if (has(27 + x.seatWind)) add('門風 ' + WIND[x.seatWind], 1);
      }
      if (z === 3) add('大三元', 8);
      else if (z === 2 && d.pair >= 31) add('小三元', 4);
      else for (const t of [31, 32, 33]) if (has(t)) add({ 31: '紅中', 32: '青發', 33: '白板' }[t], 1);
      // 刻子、順子
      if (pons.length === 5 && !allHonor) add('碰碰胡', 4);
      const elsewhere = d.pair === x.tile || d.sets.some(s => s.k === 'chi' && x.tile >= s.t && x.tile <= s.t + 2);
      const an = pons.filter(s => s.an || (!s.open && (x.self || s.t !== x.tile || elsewhere))).length;
      if (an === 5) add('五暗刻', 8); else if (an === 4) add('四暗刻', 5); else if (an === 3) add('三暗刻', 2);
      if (!pons.length && !honors && !x.flowers.length && !x.self && !single) add('平胡', 2);
      // 花牌
      for (const [g, n] of [[0, '四季花槓'], [4, '君子花槓']]) {
        if ([0, 1, 2, 3].every(i => x.flowers.includes(34 + g + i))) add(n, 2);
        else if (x.flowers.includes(34 + g + x.seatWind)) add('正花 ' + FLOWER[g + x.seatWind], 1);
      }
      const total = it.reduce((a, b) => a + b.t, 0);
      if (!best || total > best.total) best = { items: it, total };
    }
    return best;
  }

  /* ---------- 牌局狀態機 ---------- */
  class Game {
    /* opt: {seed, rounds(圈數), multiWin, dealer, minimumScore} */
    constructor(opt = {}, saved) {
      if (saved) { this.s = saved; this.events = []; return; }
      this.s = {
        v: 1, opt: { rounds: 1, multiWin: false, ...opt }, seed: opt.seed == null ? newSeed() : opt.seed >>> 0, handNo: 0,
        points: [START, START, START, START], first: opt.dealer || 0, dealer: opt.dealer || 0, turns: 0, streak: 0, round: 0, over: false, log: []
      };
      this.events = [];
      this.deal();
    }
    emit(e, o) { this.events.push({ e, ...o }); }
    take() { const e = this.events; this.events = []; return e; }
    seatWind(i) { return (i - this.s.dealer + 4) % 4; }
    left() { return Math.max(0, this.s.wall.length - DEAD); }

    deal(wall) {
      const s = this.s, r = rng((s.seed + s.handNo * 7919) >>> 0);
      if (!wall) {
        wall = [];
        for (let t = 0; t < 34; t++) wall.push(t, t, t, t);
        for (let t = 34; t < 42; t++) wall.push(t);
        for (let i = wall.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[wall[i], wall[j]] = [wall[j], wall[i]]; }
      }
      Object.assign(s, {
        wall, hands: [[], [], [], []], melds: [[], [], [], []], flowers: [[], [], [], []], river: [[], [], [], []],
        declared: [0, 0, 0, 0], passed: [false, false, false, false], discards: 0, calls: 0, turn: s.dealer, drawn: null,
        phase: 'act', last: null, claims: null, replies: null, kongDraw: false, justCalled: false, result: null
      });
      for (let k = 0; k < 4; k++) for (let p = 0; p < 4; p++) s.hands[(s.dealer + p) % 4].push(...s.wall.splice(0, 4));
      s.hands[s.dealer].push(s.wall.shift());
      this.emit('deal', {});
      for (let p = 0; p < 4; p++) {
        const i = (s.dealer + p) % 4, h = s.hands[i];
        for (let j; (j = h.findIndex(isFlower)) >= 0;) {
          const f = h.splice(j, 1)[0];
          s.flowers[i].push(f); this.emit('flower', { seat: i, t: f });
          h.push(s.wall.pop());
          if (this.flowerWin(i, f)) return;
        }
        sortTiles(h);
      }
      s.drawn = null;
    }
    flowerWin(i, f) { // 八仙過海、七搶一
      const s = this.s;
      if (s.flowers[i].length === 8) { this.finish([{ seat: i, tile: f, special: { n: '八仙過海', t: 8 } }], null); return true; }
      const j = s.flowers.findIndex((x, k) => k !== i && x.length === 7);
      if (j >= 0 && s.flowers[i].length === 1) {
        s.flowers[i].pop(); s.flowers[j].push(f);
        this.finish([{ seat: j, tile: f, special: { n: '七搶一', t: 8 } }], i); return true;
      }
      return false;
    }
    draw(i, tail) {
      const s = this.s;
      s.turn = i; s.passed[i] = false; s.claims = null; s.replies = null; s.kongDraw = !!tail;
      for (; ;) {
        if (s.wall.length <= DEAD) { this.exhaust(); return; }
        const t = tail ? s.wall.pop() : s.wall.shift();
        if (!isFlower(t)) { s.hands[i].push(t); s.drawn = t; s.phase = 'act'; this.emit('draw', { seat: i, t, tail: !!tail }); return; }
        s.flowers[i].push(t); this.emit('flower', { seat: i, t });
        if (this.flowerWin(i, t)) return;
        tail = true;
      }
    }
    ctx(i, tile, self, extra) {
      const s = this.s, rest = s.hands[i].slice();
      if (self) rest.splice(rest.lastIndexOf(tile), 1);
      return {
        hand: rest.concat(tile), melds: s.melds[i], flowers: s.flowers[i], tile, self, seatWind: this.seatWind(i), roundWind: s.round,
        waits: waits(rest, s.melds[i]).length, declared: s.declared[i], last: s.wall.length <= DEAD, ...extra
      };
    }
    canWin(i, tile, self) {
      const c = counts(this.s.hands[i]); if (!self) c[tile]++;
      return isWin(c);
    }
    /* 自己回合可做的事 */
    options(i = this.s.turn) {
      const s = this.s, o = { hu: false, angang: [], jiagang: [], ting: [], discard: [] };
      if (s.phase !== 'act' || s.turn !== i) return o;
      const h = s.hands[i], c = counts(h);
      o.hu = !s.justCalled && isWin(c);
      if (s.declared[i]) { o.discard = [s.drawn]; return o; }
      if (!s.justCalled && s.wall.length > DEAD) {
        for (let t = 0; t < 34; t++) {
          if (c[t] === 4) o.angang.push(t);
          if (c[t] && s.melds[i].some(m => m.k === 'pon' && m.t === t)) o.jiagang.push(t);
        }
      }
      for (let t = 0; t < 34; t++) if (c[t]) {
        o.discard.push(t);
        const r = h.slice(); r.splice(r.indexOf(t), 1);
        const w = waits(r, s.melds[i]);
        if (w.length) o.ting.push({ t, waits: w });
      }
      return o;
    }
    win() {
      const s = this.s, i = s.turn, c = this.options(i);
      if (!c.hu) throw new Error('不能胡');
      const opening = s.drawn == null; // 莊家起手 17 張
      const tile = opening ? this.openingTile(i) : s.drawn;
      const x = this.ctx(i, tile, true, {
        heaven: i === s.dealer && s.discards === 0 && s.calls === 0 && opening,
        earth: i !== s.dealer && s.calls === 0 && s.river[i].length === 0 && s.discards < 4, kong: s.kongDraw
      });
      if (s.discards === 0 && opening) x.last = false;
      this.finish([{ seat: i, tile, x }], null);
    }
    openingTile(i) { // 天胡：取聽張最多的拆法作為胡牌張
      const h = this.s.hands[i]; return h[h.length - 1];
    }
    discard(t, declare) {
      const s = this.s, i = s.turn, h = s.hands[i], j = h.lastIndexOf(t);
      if (s.phase !== 'act' || j < 0) throw new Error('無法打出 ' + t);
      if (s.declared[i] && t !== s.drawn) throw new Error('報聽後不可換牌');
      const tsumogiri = s.drawn === t;
      h.splice(j, 1); sortTiles(h);
      if (declare && !s.declared[i] && waits(h, s.melds[i]).length) {
        const firstTurn = s.river[i].length === 0 && s.calls === 0;
        s.declared[i] = firstTurn ? (i === s.dealer ? '天聽' : '地聽') : 1;
        this.emit('ting', { seat: i });
      }
      s.river[i].push(t); s.discards++; s.drawn = null; s.justCalled = false; s.kongDraw = false;
      s.last = { seat: i, t };
      this.emit('discard', { seat: i, t, tsumogiri });
      this.openClaims('claim');
    }
    openClaims(phase) {
      const s = this.s, { seat: from, t } = s.last, claims = {};
      for (let p = 1; p < 4; p++) {
        const i = (from + p) % 4, c = counts(s.hands[i]), o = {};
        if (!s.passed[i] && this.canWin(i, t, false)) o.hu = true;
        if (phase === 'claim' && !s.declared[i] && s.wall.length > DEAD) {
          if (c[t] >= 2) o.pon = true;
          if (c[t] === 3) o.gang = true;
          if (p === 1 && t < 27) {
            const n = t % 9, chi = [];
            for (let a = Math.max(0, n - 2); a <= Math.min(6, n); a++) {
              const b = t - n + a;
              if ([b, b + 1, b + 2].every(k => k === t || c[k])) chi.push(b);
            }
            if (chi.length) o.chi = chi;
          }
        }
        if (Object.keys(o).length) claims[i] = o;
      }
      s.phase = phase; s.claims = claims; s.replies = {};
      if (!Object.keys(claims).length) this.resolve();
    }
    /* 回覆攔牌：a = {k:'hu'|'pon'|'gang'|'chi'|'pass', t?} */
    reply(i, a) {
      const s = this.s, o = s.claims && s.claims[i];
      if (!o) throw new Error('不可回覆');
      if (a.k !== 'pass' && !(a.k === 'chi' ? o.chi && o.chi.includes(a.t) : o[a.k])) throw new Error('不合法的 ' + a.k);
      if (o.hu && a.k !== 'hu') s.passed[i] = true; // 過水：過了這張，輪到自己摸牌前不能再胡放槍牌
      s.replies[i] = a;
      if (Object.keys(s.claims).every(k => s.replies[k])) this.resolve();
    }
    resolve() {
      const s = this.s, { seat: from, t } = s.last, rob = s.phase === 'rob', R = s.replies;
      const order = [1, 2, 3].map(p => (from + p) % 4);
      let hu = order.filter(i => R[i] && R[i].k === 'hu');
      if (hu.length) {
        if (!s.opt.multiWin) hu = hu.slice(0, 1);
        if (rob) { // 被搶走的那張回復為碰
          const m = s.melds[from].find(m => m.k === 'jiagang' && m.t === t); m.k = 'pon';
        }
        this.finish(hu.map(i => ({ seat: i, tile: t, x: this.ctx(i, t, false, { rob }) })), from); return;
      }
      if (rob) { this.draw(from, true); return; }
      const g = order.find(i => R[i] && (R[i].k === 'pon' || R[i].k === 'gang'));
      const who = g != null ? g : order.find(i => R[i] && R[i].k === 'chi');
      if (who == null) { this.draw((from + 1) % 4); return; }
      const a = R[who], h = s.hands[who], rm = k => h.splice(h.indexOf(k), 1);
      s.river[from].pop(); s.calls++; s.turn = who; s.drawn = null; s.passed[who] = false; s.claims = null;
      if (a.k === 'chi') { for (const k of [a.t, a.t + 1, a.t + 2]) if (k !== t) rm(k); s.melds[who].push({ k: 'chi', t: a.t, from, got: t }); }
      else { rm(t); rm(t); if (a.k === 'gang') rm(t); s.melds[who].push({ k: a.k === 'pon' ? 'pon' : 'minggang', t, from, got: t }); }
      s.last = null;
      this.emit('meld', { seat: who, k: a.k, t, from });
      if (a.k === 'gang') this.draw(who, true);
      else { s.phase = 'act'; s.justCalled = true; }
    }
    gang(t) {
      const s = this.s, i = s.turn, o = this.options(i), h = s.hands[i];
      if (o.angang.includes(t)) {
        s.hands[i] = sortTiles(h.filter(k => k !== t));
        s.melds[i].push({ k: 'angang', t }); s.calls++;
        this.emit('meld', { seat: i, k: 'angang', t }); this.draw(i, true);
      } else if (o.jiagang.includes(t)) {
        h.splice(h.indexOf(t), 1); sortTiles(h);
        s.melds[i].find(m => m.k === 'pon' && m.t === t).k = 'jiagang'; s.calls++;
        s.drawn = null; s.last = { seat: i, t };
        this.emit('meld', { seat: i, k: 'jiagang', t }); this.openClaims('rob');
      } else throw new Error('不能槓');
    }
    finish(wins, loser) {
      const s = this.s, delta = [0, 0, 0, 0], dealerTai = 1 + 2 * s.streak, list = [];
      for (const w of wins) {
        const sc = w.special ? { items: [w.special], total: w.special.t } : score(w.x);
        const isD = w.seat === s.dealer;
        if (!sc.total && !isD) { sc.items.push({ n: '雞胡', t: 1 }); sc.total = 1; }
        const payers = loser == null ? [0, 1, 2, 3].filter(i => i !== w.seat) : [loser];
        const pays = payers.map(i => {
          const tai = sc.total + (isD || i === s.dealer ? dealerTai : 0), n = BASE + tai * PER;
          delta[i] -= n; delta[w.seat] += n; return { seat: i, tai, n };
        });
        if (isD) sc.items.push({ n: s.streak ? `莊家連${s.streak}拉${s.streak}` : '莊家', t: dealerTai });
        list.push({
          seat: w.seat, tile: w.tile, self: loser == null, items: sc.items, tai: sc.total + (isD ? dealerTai : 0), pays,
          hand: w.x ? sortTiles(w.x.hand.slice()) : s.hands[w.seat].slice(), melds: s.melds[w.seat].slice(), flowers: s.flowers[w.seat].slice(),
          dealerPays: !isD && pays.some(p => p.seat === s.dealer) ? dealerTai : 0
        });
      }
      this.close({ type: 'win', wins: list, loser, delta });
    }
    exhaust() { this.close({ type: 'draw', delta: [0, 0, 0, 0], tenpai: [0, 1, 2, 3].filter(i => waits(this.s.hands[i], this.s.melds[i]).length) }); }
    close(res) {
      const s = this.s;
      res.dealer = s.dealer; res.streak = s.streak; res.round = s.round; res.handNo = s.handNo;
      s.points = s.points.map((p, i) => p + res.delta[i]);
      res.points = s.points.slice();
      s.phase = 'over'; s.claims = null; s.result = res;
      const keep = res.type === 'draw' || res.wins.some(w => w.seat === s.dealer); // 流局、莊家胡：連莊
      res.keep = keep;
      res.ends = s.points.some(p => p < 0) || !!s.opt.single || (!keep && s.turns + 1 >= 4 * s.opt.rounds);
      s.log.push({ type: res.type, delta: res.delta, wins: (res.wins || []).map(w => ({ seat: w.seat, tai: w.tai, self: w.self })), loser: res.loser });
      this.emit('over', { res });
    }
    next() { // 進入下一局；回傳 false 表示整場結束
      const s = this.s, r = s.result;
      if (!r) throw new Error('本局尚未結束');
      if (r.ends) { s.over = true; return false; }
      if (r.keep) s.streak++;
      else { s.streak = 0; s.dealer = (s.dealer + 1) % 4; s.turns++; s.round = (s.turns / 4 | 0) % 4; }
      s.handNo++; this.deal(); return true;
    }
    ranking() { return [0, 1, 2, 3].sort((a, b) => this.s.points[b] - this.s.points[a] || this.seatFromFirst(a) - this.seatFromFirst(b)); }
    seatFromFirst(i) { return (i - this.s.first + 4) % 4; }
    /* seat 視角下、場上看不到的牌數（公平 AI 與聽牌剩張皆由此計算，不讀他家手牌） */
    unseen(seat) {
      const s = this.s, u = new Array(34).fill(4);
      for (const t of s.hands[seat]) u[t]--;
      for (let i = 0; i < 4; i++) {
        for (const t of s.river[i]) u[t]--;
        for (const m of s.melds[i]) if (m.k !== 'angang' || i === seat) for (const t of meldTiles(m)) u[t]--;
      }
      return u.map(x => Math.max(0, x));
    }
  }
  const MJ = { NUM, HONOR, FLOWER, WIND, DEAD, BASE, PER, START, tileName, isFlower, isHonor, rng, newSeed, counts, sortTiles, isWin, decompose, meldTiles, waits, score, Game };
  if (typeof module !== 'undefined' && module.exports) module.exports = MJ; else root.MJ = MJ;
})(typeof self !== 'undefined' ? self : globalThis);
