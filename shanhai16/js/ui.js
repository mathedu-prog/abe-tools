/* 山海十六 — 介面、流程與存檔 */
{
  'use strict';
  const $ = s => document.querySelector(s), D = DATA, app = $('#app'), view = $('#view'), modal = $('#modal');
  const VERSION = '1.0.0', KEY = 'shanhai16.save', GKEY = 'shanhai16.game';
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), fmt = n => Number(n).toLocaleString('en-US'), sign = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
  const nm = MJ.tileName, LV = { 1: '初心', 2: '熟手', 3: '宗師' }, RND = { 1: '東風圈', 2: '半將', 4: '一將' };

  /* ---------- 存檔 ---------- */
  const mem = {}, ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }, set: (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { } }, del: k => { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { } } };
  const fresh = () => ({
    v: 1, set: { sfx: 80, music: 35, voice: 90, speed: 2, land: false, one: false, idx: false, vib: true, calm: false, felt: 'tide', back: 'persimmon' },
    partner: 'yue', stage: 0, seen: false, free: { rounds: 1, lv: 2, multi: false, opp: [] }, ach: {}, daily: {}, hist: [],
    stats: { hands: 0, win: 0, self: 0, lose: 0, sumTai: 0, maxTai: 0, tingWin: 0, maxStreak: 0, games: 0, top: 0, sumRank: 0, dailyDays: 0, yaku: {} }
  });
  const merge = (base, x) => { // 只接受型別相符的已知欄位；損壞或外來的存檔不會弄壞遊戲
    if (!x || typeof x !== 'object') return base;
    for (const k in base) if (k in x) {
      if (['ach', 'daily', 'yaku'].includes(k)) { if (x[k] && typeof x[k] === 'object') for (const j of Object.keys(x[k]).slice(0, 4000)) if (Number.isFinite(x[k][j])) base[k][j] = x[k][j]; }
      else if (Array.isArray(base[k])) { if (Array.isArray(x[k])) base[k] = x[k].slice(0, 40); }
      else if (base[k] && typeof base[k] === 'object') merge(base[k], x[k]);
      else if (typeof x[k] === typeof base[k]) base[k] = x[k];
    }
    return base;
  };
  const clean = x => {
    const d = merge(fresh(), x); d.stage = Math.max(0, Math.min(12, d.stage | 0));
    if (!unlocked(d).includes(d.partner)) d.partner = 'yue';
    d.free.opp = d.free.opp.filter(i => D.by[i]).slice(0, 3); if (![1, 2, 4].includes(d.free.rounds)) d.free.rounds = 1; if (!LV[d.free.lv]) d.free.lv = 2;
    d.hist = d.hist.filter(h => h && Number.isFinite(h.d) && Number.isFinite(h.n)); return d;
  };
  const unlocked = d => ['yue', ...D.stages.slice(0, Math.min(11, d.stage)).map(s => s.boss)];
  const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  let db = clean(parse(ls.get(KEY)));
  const save = () => ls.set(KEY, JSON.stringify(db));

  const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const calm = () => db.set.calm || matchMedia('(prefers-reduced-motion:reduce)').matches;
  function applySet() {
    const s = db.set, r = document.documentElement.style, f = D.felts.find(x => x.id === s.felt) || D.felts[0], b = D.backs.find(x => x.id === s.back) || D.backs[0];
    r.setProperty('--felt1', f.c[0]); r.setProperty('--felt2', f.c[1]); r.setProperty('--back', b.c);
    SND.set({ sfx: s.sfx / 100, music: s.music / 100, voice: s.voice / 100 });
    app.classList.toggle('idx', s.idx); app.classList.toggle('calm', calm()); rotate();
  }
  function rotate() { app.classList.toggle('rot', db.set.land && innerHeight > innerWidth); }
  addEventListener('resize', rotate);
  const buzz = n => { if (db.set.vib && navigator.vibrate) try { navigator.vibrate(n); } catch (e) { } };
  let tt; const toast = (m, ms = 2600) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); };
  const live = m => { $('#live').textContent = m; };

  /* ---------- 元件 ---------- */
  const T = (t, c = '', tag = 'span', at = '') => `<${tag} class="t ${c}" ${at} ${tag === 'button' ? '' : t < 0 ? 'aria-hidden="true"' : `role="img" aria-label="${nm(t)}"`}>${t < 0 ? '' : `<svg viewBox="0 0 60 80" aria-hidden="true"><use href="#t${t}"/></svg>${t < 27 ? `<s>${t % 9 + 1}</s>` : t < 31 ? `<s>${'ESWN'[t - 27]}</s>` : ''}`}</${tag}>`;
  const Ts = a => a.map(t => T(t)).join('');
  const meldH = m => `<span>${m.k === 'angang' ? T(-1, 'b') + T(m.t) + T(m.t) + T(-1, 'b') : MJ.meldTiles(m).map((t, i) => T(t, (m.k === 'chi' ? t === m.got : i === 0) ? 'got' : '')).join('')}</span>`;
  const btn = (a, t, c = '', x = '') => `<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
  const page = (title, body, side = '') => `<div class="page"><header class="top"><button class="back" data-a="home" aria-label="返回首頁"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M15 4L7 12L15 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>${title}</h2><span>${side}</span></header><div class="body">${body}</div></div>`;
  let cur = 'home';
  function go(name, html) { cur = name; view.innerHTML = html; const b = view.querySelector('.body'); if (b) b.scrollTop = 0; }
  let lastFocus;
  function dialog(inner, foot, cls = '', label = '對話框') {
    if (!modal.innerHTML) lastFocus = document.activeElement;
    modal.innerHTML = `<div class="veil"><section class="dlg ${cls}" role="dialog" aria-modal="true" aria-label="${label}" tabindex="-1"><div class="in">${inner}</div><div class="ft row">${foot}</div></section></div>`;
    view.inert = true; modal.querySelector('.dlg').focus({ preventScroll: true });
  }
  function close() { modal.innerHTML = ''; view.inert = false; if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
  let onYes; const confirmBox = (h, p, yes, fn) => { onYes = fn; dialog(`<h2>${h}</h2><p>${p}</p>`, btn('close', '取消') + btn('yes', yes, 'pri'), '', h); };

  /* ---------- 頁面 ---------- */
  const savedGame = () => { const x = parse(ls.get(GKEY)); return x && x.s && x.s.v === 1 && x.meta && Array.isArray(x.meta.seats) && x.meta.seats.every(i => D.by[i]) ? x : null; };
  function home() {
    stopGame(); const sv = savedGame(), st = D.stages[db.stage], done = db.daily[today()] != null;
    go('home', `<div class="home">${ART.scene(db.stage)}<header class="brand"><h1>山海<br>十六</h1><p>台灣十六張麻將</p></header><nav class="menu" aria-label="主選單">
${sv ? btn('resume', `繼續牌局<small>${modeName(sv.meta)}　${sv.s.points[0] < 0 ? '−' : ''}${fmt(Math.abs(sv.s.points[0]))} 盞</small>`, 'pri') : btn('journey', `點燈之旅<small>${st ? `下一站　${D.by[st.boss].home}` : '十二盞燈已全數點亮'}</small>`, 'pri')}
${sv ? btn('journey', `點燈之旅<small>${db.stage}／12 盞</small>`) : btn('free', '自由局<small>自選對手與長度</small>')}${sv ? btn('free', '自由局<small>自選對手與長度</small>') : btn('daily', `每日一局<small>${done ? '今日已完成' : '今日尚未挑戰'}</small>`)}
<div class="links">${sv ? btn('daily', '每日') : ''}${btn('spirits', '燈靈')}${btn('records', '戰績')}${btn('help', '規則')}${btn('settings', '設定')}</div></nav></div>`);
  }
  const modeName = m => m.mode === 'journey' ? `點燈之旅 ${m.stage + 1}` : m.mode === 'daily' ? '每日一局' : '自由局';
  function journey() {
    go('journey', page('點燈之旅', `<p class="prose">${db.stage >= 12 ? '望潮樓十二盞燈全亮了。每一站都可以隨時重訪。' : '走訪十二位燈靈，達成各自的條件，把望潮樓的燈一盞一盞點回來。通過後，那位燈靈會成為你的夥伴。'} <button data-a="story" style="text-decoration:underline;color:var(--lamp);min-height:32px">重看故事</button></p>
<ol class="stops">${D.stages.map((s, i) => { const b = D.by[s.boss], lock = i > db.stage; return `<li><button class="stop ${i === db.stage ? 'now' : ''} ${lock ? 'lock' : ''}" data-a="stage:${i}" ${lock ? 'disabled' : ''}><i>${ART.face(b.id)}</i><div><b>${i + 1}　${s.finale ? '望潮樓' : b.home}</b><span class="muted">${lock ? '尚未抵達' : `${s.finale ? '朔夜大局' : b.name + '，' + b.kind}`}</span><span>${i < db.stage ? '<em>已點亮</em>' : lock ? '' : s.goal}</span></div></button></li>`; }).join('')}</ol>`, `${db.stage}／12`));
    const n = view.querySelector('.now'); if (n && db.stage > 2) n.scrollIntoView({ block: 'center' });
  }
  function stageBox(i) {
    const s = D.stages[i], b = D.by[s.boss];
    dialog(`<div class="res"><i>${ART.face(b.id)}</i><div><h2>${s.finale ? '朔夜大局' : b.home}</h2><p class="muted">${b.name}，${b.kind}</p></div></div><p>${s.intro}</p><p><b>過關條件</b>　${s.goal}</p><p class="muted">${RND[s.rounds || 1]}，對手程度：${LV[s.lv]}。你的夥伴：${D.by[db.partner].name}</p>`, btn('close', '返回') + btn('stagego:' + i, '入座', 'pri'), '', '關卡');
  }
  const story = then => { onYes = then; dialog(`<h2>掌燈人的牌</h2>${D.story.map(p => `<p>${p}</p>`).join('')}`, btn('yes', '收下這副牌', 'pri'), '', '故事'); };
  function free() {
    const f = db.free;
    go('free', page('自由局', `<section><h3>對局長度</h3><div class="seg">${[1, 2, 4].map(r => `<button data-a="fr:${r}" class="${f.rounds === r ? 'on' : ''}" aria-pressed="${f.rounds === r}">${RND[r]}（${r} 圈）</button>`).join('')}</div></section>
<section><h3>對手程度</h3><div class="seg">${[1, 2, 3].map(r => `<button data-a="fl:${r}" class="${f.lv === r ? 'on' : ''}" aria-pressed="${f.lv === r}">${LV[r]}</button>`).join('')}</div><p class="muted" style="margin-top:8px">${{ 1: '常常看漏機會，也不太防守，適合剛學會的人。', 2: '懂得搶快與基本防守。', 3: '會算進張、做大牌，也會躲開危險牌。' }[f.lv]}</p></section>
<section><h3>放槍時</h3><div class="seg"><button data-a="fm:0" class="${f.multi ? '' : 'on'}" aria-pressed="${!f.multi}">截胡，下家優先</button><button data-a="fm:1" class="${f.multi ? 'on' : ''}" aria-pressed="${f.multi}">一炮多響</button></div></section>
<section><h3>指定對手（最多三位，未選則隨機）</h3><div class="gal">${D.spirits.filter(s => s.id !== db.partner).map(s => `<button data-a="fo:${s.id}" class="${f.opp.includes(s.id) ? 'on' : ''}" aria-pressed="${f.opp.includes(s.id)}"><i>${ART.face(s.id)}</i>${s.name}</button>`).join('')}</div></section>
<div class="row">${btn('freego', '開始牌局', 'pri')}</div>`));
  }
  function spirits(id = db.partner) {
    const s = D.by[id], un = unlocked(db), own = un.includes(id), bar = (n, v) => `<span>${n}</span><u style="--v:${v * 100}%"></u>`;
    go('spirits', page('燈靈', `<article class="spirit"><i>${ART.face(id)}</i><div><h3>${s.name}</h3><p class="muted">${s.kind}　${s.home}</p><p>${s.lore}</p><p><b>${s.skill}</b>　「${s.line}」</p><div class="bars">${bar('進攻', s.ai.attack)}${bar('吃碰', s.ai.call)}${bar('染色', s.ai.flush)}${bar('防守', s.ai.guard)}</div><p class="muted">當對手時：${s.style}</p><div class="row">${id === db.partner ? '<b>目前的夥伴</b>' : own ? btn('partner:' + id, '選為夥伴', 'pri') : '<span class="muted">在點燈之旅中通過牠的考驗，就能成為夥伴。</span>'}${btn('demo:' + id, '觀看燈戲')}</div></div></article>
<div class="gal">${D.spirits.map(x => `<button data-a="spirit:${x.id}" class="${x.id === id ? 'on' : ''} ${un.includes(x.id) ? '' : 'lock'}"><i>${ART.face(x.id)}</i>${x.name}</button>`).join('')}</div>`, `${un.length}／12`));
  }
  function records() {
    const s = db.stats, pc = (a, b) => b ? Math.round(a / b * 1000) / 10 + '%' : '尚無', yk = Object.entries(s.yaku).sort((a, b) => b[1] - a[1]).slice(0, 12);
    const lantern = on => `<svg width="30" height="38" viewBox="0 0 30 38"><path d="M15 0V6M9 6H21M9 32H21M15 32V38" stroke="#fff4e2" stroke-width="2.5"/><ellipse cx="15" cy="19" rx="13" ry="13" fill="${on ? '#ffd25e' : '#5c3050'}"/></svg>`;
    go('records', page('戰績', `<div class="nums">${[['局數', fmt(s.hands)], ['胡牌率', pc(s.win, s.hands)], ['自摸占胡牌', pc(s.self, s.win)], ['放槍率', pc(s.lose, s.hands)], ['平均台數', s.win ? (s.sumTai / s.win).toFixed(1) : '尚無'], ['最高台數', s.maxTai || '尚無'], ['完成場數', fmt(s.games)], ['平均名次', s.games ? (s.sumRank / s.games).toFixed(2) : '尚無']].map(a => `<div><span>${a[0]}</span><b>${a[1]}</b></div>`).join('')}</div>
<section><h3>成就　${Object.keys(db.ach).filter(k => D.achievements.some(a => a.id === k)).length}／${D.achievements.length}</h3><div class="ach">${D.achievements.map(a => `<div class="${db.ach[a.id] ? 'on' : ''}">${lantern(db.ach[a.id])}<p><b>${a.name}</b><span>${a.desc}${db.ach[a.id] ? '（已達成）' : ''}</span></p></div>`).join('')}</div></section>
${yk.length ? `<section><h3>胡過的台型</h3><ul class="items">${yk.map(y => `<li>${esc(y[0])}<b>${y[1]} 次</b></li>`).join('')}</ul></section>` : ''}
<section><h3>最近牌局</h3>${db.hist.length ? `<table>${db.hist.slice(0, 20).map(h => `<tr><td>${esc(h.t)}<br><span class="muted">${new Date(h.d).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></td><td>${sign(h.n)}</td></tr>`).join('')}</table>` : '<p class="muted">打完第一局後，這裡會留下紀錄。</p>'}</section>`));
  }
  function help() {
    go('help', page('規則與台數', `<div class="row">${btn('lesson:0', '開始入門教學', 'pri')}</div>
<section class="prose"><h3>怎麼算燈火</h3><p>每次胡牌，付款的一家給出 300 盞，再加上每台 100 盞。自摸由三家各付，放槍由放槍的人獨付。每人從 10,000 盞開始，有人低於 0 盞時整場立刻結束。</p><p>莊家的「1＋2N 台」只算在莊家與贏家之間：莊家胡牌向每家多收，莊家輸牌也要多付。</p><h3>牌局流程</h3><p>共 144 張，含八張花牌。每人 16 張，莊家先拿 17 張，花牌自動補花。胡牌優先於碰與槓，碰與槓優先於吃，吃只能吃上家。莊家胡牌或流局就連莊，否則換下家作莊，四家輪完為一圈。牌牆剩 16 張時流局。</p><h3>報聽</h3><p>聽牌時可以按「報聽」再打牌，胡牌多 1 台，但之後不能換牌，也不能吃碰槓。</p><h3>過水</h3><p>放過一次胡別人的機會後，要等自己摸過牌，才能再胡別人打出的牌。</p></section>
<div class="tai">${D.taiTable.map(g => `<section><h3>${g[0]}</h3><table>${g[1].map(r => `<tr><td>${r[0]}</td><td>${r[1]} 台</td><td>${r[2]}</td></tr>`).join('')}</table></section>`).join('')}</div>
<section class="prose"><p class="muted">各地台數習慣不同，本遊戲以上表為準。大三元、小三元不另計三元牌，大四喜、小四喜不另計圈風門風，字一色不另計碰碰胡，天胡、地胡不另計門清、自摸、獨聽與報聽。</p><h3>鍵盤操作</h3><p>Tab 或左右鍵選牌，Enter 打出；H 胡、P 碰、C 吃、K 槓、T 報聽、空白鍵過；Esc 開選單。</p></section>`));
  }
  function settings(back) {
    const s = db.set, rng = (k, n) => `<label class="rng" for="v-${k}">${n}<input type="range" id="v-${k}" data-v="${k}" min="0" max="100" step="5" value="${s[k]}"><output>${s[k]}</output></label>`, chk = (k, n) => `<label class="chk" for="c-${k}"><input type="checkbox" id="c-${k}" data-c="${k}" ${s[k] ? 'checked' : ''}>${n}</label>`;
    const sk = (L, k) => `<div class="seg">${L.map(f => `<button data-a="skin:${k}:${f.id}" class="${s[k] === f.id ? 'on' : ''}" aria-pressed="${s[k] === f.id}" ${db.stage < f.need ? 'disabled' : ''}><span class="sw" style="background:${Array.isArray(f.c) ? f.c[0] : f.c}"></span>${f.name}${db.stage < f.need ? `（${f.need} 盞燈解鎖）` : ''}</button>`).join('')}</div>`;
    go('settings', page('設定', `<div class="set"><section><h3>聲音</h3>${rng('sfx', '音效')}${rng('music', '配樂')}${rng('voice', '語音')}<p class="muted" style="font-size:15px">語音使用裝置內建的中文語音，沒有安裝時不會發聲。</p></section>
<section><h3>操作</h3>${chk('one', '點一下就出牌')}${chk('land', '直拿時強制橫屏畫面')}${chk('idx', '牌角顯示數字')}${chk('vib', '輪到我時震動')}${chk('calm', '減少動畫')}</section>
<section><h3>牌局速度</h3><div class="seg">${[[1, '悠閒'], [2, '標準'], [3, '快速']].map(a => `<button data-a="spd:${a[0]}" class="${s.speed === a[0] ? 'on' : ''}" aria-pressed="${s.speed === a[0]}">${a[1]}</button>`).join('')}</div></section>
<section><h3>桌布</h3>${sk(D.felts, 'felt')}</section><section><h3>牌背</h3>${sk(D.backs, 'back')}</section>
<section><h3>存檔</h3><p class="muted" style="margin-bottom:10px">進度只存在這台裝置。換裝置前，請先複製存檔碼。</p><div class="row">${btn('export', '複製存檔碼')}${btn('import', '貼上存檔碼')}${btn('wipe', '清除全部進度')}</div></section></div>
<div class="row">${btn('privacy', '隱私權政策')}${btn('credits', '版本與授權')}</div>`));
  }
  const privacy = () => go('privacy', page('隱私權政策', `<div class="prose"><p><b>山海十六不收集、不傳送任何個人資料。</b></p><h3>資料存放</h3><p>設定、進度、戰績與未完成的牌局，只存在你的裝置裡。清除瀏覽器資料、移除 App，或在設定中選擇「清除全部進度」，就會永久刪除。</p><h3>沒有的東西</h3><p>沒有帳號、廣告、分析追蹤、第三方 SDK，也沒有內購。遊戲不會要求相機、麥克風、位置或聯絡人權限。</p><h3>語音</h3><p>喊牌語音由你的裝置或瀏覽器提供的語音合成功能播放，傳入的只有「碰」「自摸」這類固定台詞。部分裝置的語音引擎可能由其供應商在線上處理，可以把語音音量調為 0 關閉。</p><h3>燈火不是貨幣</h3><p>遊戲中的「燈火」只用來計分，不能購買、兌換或轉讓，也沒有任何現金價值。</p><h3>兒童</h3><p>本遊戲不向任何年齡的使用者收集資料。</p></div>`));
  const credits = () => go('credits', page('版本與授權', `<div class="prose"><p>山海十六　版本 ${VERSION}</p><h3>字型</h3><p>霞鶩文楷 TC（LXGW WenKai TC），Copyright 2024 The LXGW WenKai Project Authors，依 SIL Open Font License 1.1 授權，本遊戲使用其子集。授權全文隨遊戲附於 fonts/OFL.txt。</p><h3>美術與聲音</h3><p>牌面、角色、場景皆為本遊戲原創向量繪圖；音效與配樂由程式即時合成，沒有使用外部素材。</p><h3>關於燈靈</h3><p>角色取材自臺灣的野生動物，個性與故事皆為虛構。山裡海裡的牠們不需要餵食，遠遠看著就好。</p></div>`));

  /* ---------- 教學 ---------- */
  let les = 0, solved = false;
  function lesson(i, picked) {
    les = i; const L = D.lessons[i], ask = L.pick || L.opts; solved = !ask || picked === L.ans || (i === 1 && picked === 10);
    const tiles = L.hand.map((t, k) => (L.gap && L.gap.includes(k) ? '<span class="gap"></span>' : '') + T(t)).join('');
    dialog(`<div class="les"><h2>${L.h}</h2><p style="margin-bottom:14px">${L.p}</p><div class="tiles">${tiles}</div>${L.q ? `<p style="margin:14px 0 10px"><b>${L.q}</b></p><div class="tiles">${L.pick ? L.pick.map(t => T(t, picked == null ? '' : t === L.ans ? 'ok' : t === picked ? 'bad' : '', 'button', `data-a="ans:${t}" aria-label="${nm(t)}"`)).join('<span class="gap"></span>') : L.opts.map(o => btn('ans:' + o, o, picked === o && o === L.ans ? 'pri' : '')).join('<span class="gap"></span>')}</div><p style="min-height:52px;margin-top:10px" role="status">${picked == null ? '' : solved ? L.good : '再想一下。' + (L.pick ? '' : '字牌不能組成順子，而且還差很多才胡。')}</p>` : ''}</div>`,
      `<div style="flex:1 1 100%" class="dots">${D.lessons.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>` + (i ? btn('lesson:' + (i - 1), '上一頁') : btn('close', '先不學')) + (i < D.lessons.length - 1 ? btn('lesson:' + (i + 1), '下一頁', solved ? 'pri' : '') : btn('lesend', '我學會了', 'pri')), '', '入門教學');
  }

  /* ---------- 牌局 ---------- */
  let g = null, meta = null, run = 0, ask = null, sel = -1, tingMode = false, nocall = false, hint = -1, bubbles = {}, stopFx = null, skipShow = null, hintMsg = '';
  const wait = ms => new Promise(r => setTimeout(r, ms * ({ 1: 1.6, 2: 1, 3: .45 }[db.set.speed] || 1)));
  const sp = i => D.by[meta.seats[i]];
  function stopGame() { run++; ask = null; if (stopFx) { stopFx(); stopFx = null; } if (skipShow) skipShow(); }
  const store = () => ls.set(GKEY, JSON.stringify({ s: g.s, meta }));
  function start(m, opt) { stopGame(); close(); meta = m; g = new MJ.Game(opt); g.take(); g.events.push({ e: 'deal' }, ...g.s.flowers.flatMap((f, seat) => f.length ? [{ e: 'flower', seat, t: f[f.length - 1], n: f.length }] : [])); if (g.s.phase === 'over') g.events.push({ e: 'over' }); enter(); }
  function enter() { nocall = false; tingMode = false; sel = -1; hint = -1; hintMsg = ''; bubbles = {}; cache = {}; go('game', '<div class="game"><div class="hud"></div><div class="tools"></div><section class="seat s2"></section><section class="seat s3"></section><section class="seat s1"></section><div class="table"><div class="rv r3"></div><div class="rv r2"></div><div class="plate"></div><div class="rv r0"></div><div class="rv r1"></div></div><div class="mine"></div><div class="hand" role="group" aria-label="我的手牌"></div><div class="acts" role="group" aria-label="可用行動"></div></div>'); const id = ++run; loop(id).catch(e => { console.error(e); if (id === run) crash(); }); }
  function crash() { dialog('<h2>牌局中斷了</h2><p>發生未預期的錯誤。已儲存的進度不受影響，可以從上一步繼續，或放棄這場牌局。</p>', btn('abandon', '放棄牌局') + btn('resume', '從上一步繼續', 'pri')); }
  const others = (boss, n = 3, r = Math.random) => { const p = D.spirits.map(s => s.id).filter(i => i !== db.partner && !boss.includes(i)); while (boss.length < n) boss.push(p.splice(r() * p.length | 0, 1)[0]); return boss; };
  function startStage(i) {
    const s = D.stages[i]; const opp = others([s.boss, ...s.with].filter(x => x !== db.partner));
    start({ mode: 'journey', stage: i, seats: [db.partner, opp[1], opp[0], opp[2]], lv: s.lv }, { rounds: s.rounds || 1, dealer: Math.random() * 4 | 0 });
  }
  function startFree() { const f = db.free, opp = others(f.opp.filter(x => x !== db.partner)); start({ mode: 'free', seats: [db.partner, ...opp], lv: f.lv }, { rounds: f.rounds, multiWin: f.multi, dealer: Math.random() * 4 | 0 }); }
  function startDaily() { const d = today(), r = MJ.rng(d * 13); start({ mode: 'daily', day: d, seats: [db.partner, ...others([], 3, r)], lv: 2 }, { seed: d * 97, single: true, dealer: 0 }); }

  let cache = {};
  function put(sel, html, cls) { if (cache[sel] !== html) { cache[sel] = html; const e = view.querySelector(sel); if (e) e.innerHTML = html; } if (cls != null) { const e = view.querySelector(sel); if (e) e.className = cls; } }
  function waitsLine(w) { const u = g.unseen(0); return w.map(t => `<span class="w">${T(t)}剩 ${u[t]}</span>`).join(''); }
  function seatHTML(i) {
    const s = g.s, p = sp(i);
    return `<div class="av">${ART.face(p.id)}<em class="${i === s.dealer ? 'd' : ''}">${i === s.dealer ? '莊' : MJ.WIND[g.seatWind(i)]}</em></div><div class="who"><b>${p.name}</b>${s.declared[i] ? '<span class="tg">聽</span>' : ''}<span>${s.points[i] < 0 ? '−' : ''}${fmt(Math.abs(s.points[i]))}</span></div>`;
  }
  function render() {
    if (!g || cur !== 'game') return; const s = g.s, over = s.phase === 'over';
    const goal = meta.mode === 'journey' ? `<span class="goal">${D.stages[meta.stage].goal}</span>` : '';
    put('.hud', `<b>${MJ.WIND[s.round]}風${MJ.WIND[(s.dealer - s.first + 4) % 4]}局${s.streak ? `　連${s.streak}` : ''}</b>${goal}`);
    put('.tools', `<button data-a="hint">提示</button><button data-a="nocall" class="${nocall ? 'on' : ''}" aria-pressed="${nocall}" aria-label="不吃碰，自動略過吃碰槓">不吃碰</button><button data-a="menu">選單</button>`);
    for (const i of [1, 2, 3]) put('.s' + i, seatHTML(i) + `<div class="rest"><div class="melds">${s.melds[i].map(meldH).join('')}${s.flowers[i].length ? `<span>${Ts(s.flowers[i])}</span>` : ''}</div><div class="hid" aria-label="手牌 ${s.hands[i].length} 張">${T(-1, 'b').repeat(s.hands[i].length)}</div></div>${bubbles[i] || ''}`, `seat s${i} ${!over && s.turn === i && s.phase === 'act' ? 'turn' : ''}`);
    for (let i = 0; i < 4; i++) put('.r' + i, s.river[i].map((t, k) => T(t, s.last && s.last.seat === i && k === s.river[i].length - 1 && s.phase !== 'rob' ? 'new' : '')).join(''));
    put('.plate', `<div><span>剩<b>${g.left()}</b>張</span>${s.last ? `<span>剛棄出</span>${T(s.last.t)}` : ''}</div>`);
    const h = s.hands[0], my = !!ask && ask.type === 'act', o = my ? ask.o : null, canT = o ? o.ting.map(x => x.t) : [];
    let info = '';
    if (hintMsg) info = `<span class="lab">提示</span>${hintMsg}`;
    else if (my && sel >= 0 && o.ting.length && canT.includes(h[sel])) info = `<span class="lab">打出後聽</span>${waitsLine(o.ting.find(x => x.t === h[sel]).waits)}`;
    else if (tingMode) info = '選一張牌打出並報聽，之後不能換牌。';
    else if (h.length % 3 === 1) { const w = MJ.waits(h, s.melds[0]); if (w.length) info = `<span class="lab">聽</span>${waitsLine(w)}${s.passed[0] ? '<br><span class="muted">過水中，輪到自己摸牌前不能胡別人的牌</span>' : ''}`; }
    else if (my && s.declared[0]) info = '<span class="lab">已報聽</span>';
    else if (my) info = o.ting.length ? '可以聽牌了，選牌看看會聽什麼。' : db.set.one ? '輪到你，點牌打出。' : '輪到你，點一下選牌，再點一下打出。';
    put('.mine', `<div class="seat">${seatHTML(0)}${bubbles[0] || ''}</div><div class="melds">${s.melds[0].map(meldH).join('')}${s.flowers[0].length ? `<span>${Ts(s.flowers[0])}</span>` : ''}</div><div class="info">${info}</div>`, `mine ${!over && s.turn === 0 && s.phase === 'act' ? 'turn' : ''}`);
    const foc = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.i : null;
    const before = cache['.hand'];
    put('.hand', h.map((t, k) => T(t, `${s.drawn != null && k === h.length - 1 ? 'dr' : ''} ${k === sel ? 'up' : ''} ${tingMode && !canT.includes(t) ? 'no' : ''} ${hint === t && h.indexOf(t) === k ? 'hint' : ''}`, 'button', `data-a="tile:${k}" data-i="${k}" aria-label="${nm(t)}${k === sel ? '，已選取，再按一次打出' : ''}"`)).join(''));
    if (foc != null && cache['.hand'] !== before) { const e = view.querySelector(`.hand [data-i="${Math.min(foc, h.length - 1)}"]`); if (e) e.focus({ preventScroll: true }); }
    let a = '';
    if (ask && ask.type === 'act') {
      if (o.hu) a += btn('do:hu', '自摸', 'hu');
      for (const t of [...o.angang, ...o.jiagang]) a += btn('do:gang:' + t, '槓' + T(t));
      if (o.ting.length && !s.declared[0]) a += btn('tingmode', tingMode ? '取消報聽' : '報聽', 'tn');
    } else if (ask) {
      const c = ask.o; if (c.hu) a += btn('do:hu', '胡', 'hu');
      if (c.gang) a += btn('do:gang', '槓'); if (c.pon) a += btn('do:pon', '碰');
      for (const b of c.chi || []) a += btn('do:chi:' + b, '吃' + Ts([b, b + 1, b + 2]));
      a += btn('do:pass', '過', 'ps');
    }
    put('.acts', a);
  }
  function bubble(i, txt) { bubbles[i] = `<div class="bub">${txt}</div>`; render(); setTimeout(() => { if (bubbles[i] && bubbles[i].includes(txt)) { bubbles[i] = ''; render(); } }, 950); }
  const SEAT = ['我', '下家', '對家', '上家'];
  async function events(id) {
    for (const e of g.take()) {
      if (id !== run) return;
      if (e.e === 'deal') { SND.play('shuffle'); render(); await wait(850); }
      else if (e.e === 'flower') { SND.play('flower'); live(`${SEAT[e.seat]}補花 ${nm(e.t)}`); if (!e.n) { bubble(e.seat, '補花'); await wait(420); } else await wait(140); }
      else if (e.e === 'discard') { SND.play('discard'); live(`${SEAT[e.seat]}打出 ${nm(e.t)}`); render(); await wait(170); }
      else if (e.e === 'draw') { if (e.seat === 0) { SND.play('draw'); live('摸進 ' + nm(e.t)); buzz(18); } render(); }
      else if (e.e === 'ting') { bubble(e.seat, '聽'); SND.play('ting'); SND.say('聽牌', sp(e.seat).pitch); await wait(500); }
      else if (e.e === 'meld') { const w = { chi: '吃', pon: '碰' }[e.k] || '槓'; bubble(e.seat, w); SND.play('call'); SND.say(w, sp(e.seat).pitch); live(`${SEAT[e.seat]}${w} ${nm(e.t)}`); await wait(560); }
    }
  }
  const rnd = i => { const s = g.s; return MJ.rng((s.seed ^ 0x5bd1e995) + s.handNo * 977 + s.discards * 31 + s.calls * 7 + i); };
  const human = (type, o) => new Promise(r => { ask = { type, o, r }; sel = -1; tingMode = false; hint = -1; hintMsg = ''; render(); });
  const answer = a => { if (!ask) return; const r = ask.r; ask = null; sel = -1; tingMode = false; hint = -1; hintMsg = ''; r(a); };
  function apply(a) { a.k === 'hu' ? g.win() : a.k === 'gang' ? g.gang(a.t) : g.discard(a.t, a.ting); }
  async function loop(id) {
    render();
    for (; ;) {
      await events(id); if (id !== run) return;
      const s = g.s; store(); render();
      if (s.phase === 'over') { await finishHand(id); return; }
      if (s.phase === 'act') {
        const i = s.turn;
        if (i === 0) {
          const o = g.options(0);
          if (s.declared[0] && !o.hu) { await wait(520); if (id !== run) return; apply({ k: 'discard', t: s.drawn }); continue; }
          const a = await human('act', o); if (id !== run) return; apply(a);
        } else { await wait(620); if (id !== run) return; apply(AI.act(g, i, sp(i).ai, meta.lv, rnd(i))); }
      } else {
        const C = s.claims, mine = C[0] && !s.replies[0];
        if (mine) { let a = { k: 'pass' }; if (C[0].hu || !nocall) { buzz(18); a = await human('claim', C[0]); if (id !== run) return; } g.reply(0, a); }
        else { await wait(300); if (id !== run) return; }
        for (const k of Object.keys(C)) if (g.s.claims === C && !g.s.replies[k]) g.reply(+k, AI.claim(g, +k, sp(+k).ai, meta.lv, rnd(+k)));
      }
    }
  }

  /* ---------- 結算 ---------- */
  function show(id, w, res) { // 燈戲
    return new Promise(done => {
      const p = sp(w.seat), big = w.tai >= 4 || w.items.some(i => /大三元|小三元|大四喜|小四喜|一色|碰碰胡|門清一摸三|天胡|地胡|八仙|七搶一/.test(i.n));
      const main = w.items.slice().sort((a, b) => (typeof b.t === 'number' ? b.t : 0) - (typeof a.t === 'number' ? a.t : 0))[0];
      performance_(p, `<p>${p.name}　${w.self ? '自摸' : '胡牌'}　<b>${w.tai} 台</b></p><h2>${p.skill}</h2><p>「${p.line}」</p>${big ? `<p><b>${main.n}</b></p>` : ''}`, big, done);
      SND.play(big ? 'big' : 'win'); SND.say(`${w.self ? '自摸' : '胡'}！${p.line}`, p.pitch); buzz(w.seat === 0 ? [40, 60, 90] : 40);
    });
  }
  function performance_(p, html, big, done) {
    modal.innerHTML = `<button class="show" style="--c:${p.bg}" data-a="skip" aria-label="略過演出"><i>${ART.face(p.id)}</i><div>${html}</div></button>`;
    const end = FX.play($('#fx'), p.fx, p.cols, big, calm()); stopFx = end; let t;
    skipShow = () => { clearTimeout(t); skipShow = null; stopFx = null; end(); if (modal.querySelector('.show')) modal.innerHTML = ''; done(); };
    t = setTimeout(() => skipShow && skipShow(), calm() ? 1800 : big ? 4200 : 3200);
  }
  function record(res) {
    if (meta.rec === g.s.handNo) return; meta.rec = g.s.handNo;
    const st = db.stats, me = res.type === 'win' && res.wins.find(w => w.seat === 0); st.hands++;
    if (me) { st.win++; if (me.self) st.self++; st.sumTai += me.tai; st.maxTai = Math.max(st.maxTai, me.tai); for (const i of me.items) { const n = i.n.replace(/ .*|連\d+拉\d+/, ''); st.yaku[n] = (st.yaku[n] || 0) + 1; } if (me.items.some(i => /報聽|天聽|地聽/.test(i.n))) st.tingWin++; }
    if (res.loser === 0) st.lose++;
    if (res.dealer === 0 && res.keep) st.maxStreak = Math.max(st.maxStreak, res.streak + 1);
    db.hist.unshift({ d: Date.now(), n: res.delta[0], t: `${modeName(meta)}　${me ? `${me.self ? '自摸' : '胡牌'} ${me.tai} 台` : res.type === 'draw' ? '流局' : res.loser === 0 ? '放槍' : res.loser == null ? '他家自摸' : '他家胡牌'}` }); db.hist.length = Math.min(db.hist.length, 40);
    if (meta.mode === 'daily' && db.daily[meta.day] == null) { db.daily[meta.day] = res.delta[0]; st.dailyDays++; meta.official = true; }
    achieve(); save(); store();
  }
  function achieve() { const n = D.achievements.filter(a => !db.ach[a.id] && a.ok(db.stats, db)); for (const a of n) db.ach[a.id] = Date.now(); if (n.length) setTimeout(() => toast('達成成就：' + n.map(a => a.name).join('、'), 3600), 500); }
  async function finishHand(id) {
    const res = g.s.result, fr = meta.rec !== g.s.handNo; record(res); await wait(500); if (id !== run) return;
    if (res.type === 'win' && fr) { await show(id, res.wins[0], res); if (id !== run) return; } else if (res.type === 'draw' && fr) SND.play('lose');
    result(res);
  }
  function result(res) {
    const s = g.s; let h = '';
    if (res.type === 'draw') h = `<h2>流局</h2><p>牌牆已盡，沒有人胡牌。${res.tenpai.length ? `聽牌：${res.tenpai.map(i => i ? sp(i).name : '你').join('、')}。` : ''}莊家連莊。</p>`;
    else h = res.wins.map(w => `<div class="res"><i>${ART.face(sp(w.seat).id)}</i><div><h2>${w.seat ? sp(w.seat).name : '你'}${w.self ? '自摸' : '胡牌'}</h2><p class="muted">${w.self ? '三家付燈火' : `${res.loser ? sp(res.loser).name : '你'}放槍`}</p></div><strong>${w.tai}<small> 台</small></strong></div>
<div class="tiles">${(() => { const a = w.hand.slice(); const k = a.lastIndexOf(w.tile); if (k >= 0) a.splice(k, 1); return Ts(a) + '<span class="gap"></span>' + T(w.tile, 'win'); })()}${w.melds.map(m => '<span class="gap"></span>' + MJ.meldTiles(m).map(t => T(t)).join('')).join('')}${w.flowers.length && w.tile < 34 ? '<span class="gap"></span>' + Ts(w.flowers) : ''}</div>
<ul class="items">${w.items.map(i => `<li>${i.n}<b>${i.t} 台</b></li>`).join('')}</ul>${w.dealerPays ? `<p class="muted">付款給贏家的莊家，另加 ${w.dealerPays} 台。</p>` : ''}`).join('<hr style="border:0;border-top:2px solid var(--plum3)">');
    h += `<div class="pay">${[0, 1, 2, 3].map(i => `<div>${i ? sp(i).name : '你'}<b class="${res.delta[i] > 0 ? 'p' : res.delta[i] < 0 ? 'm' : ''}">${sign(res.delta[i])}</b>${res.points[i] < 0 ? '−' : ''}${fmt(Math.abs(res.points[i]))}</div>`).join('')}</div>
<details><summary>看四家手牌</summary><div class="others">${[0, 1, 2, 3].map(i => `<div>${i ? sp(i).name : '你'}<div class="tiles">${Ts(MJ.sortTiles(s.hands[i].slice()))}${s.melds[i].map(m => '<span class="gap"></span>' + Ts(MJ.meldTiles(m))).join('')}</div></div>`).join('')}</div></details>`;
    dialog(h, btn('home', '回首頁') + btn('next', res.ends ? '看結果' : res.keep ? '下一局（連莊）' : '下一局', 'pri'), 'big', '本局結算');
  }
  function next() {
    if (!g || g.s.phase !== 'over') return;
    if (g.next()) { const id = ++run; close(); cache = {}; sel = -1; g.take(); g.events.push({ e: 'deal' }); if (g.s.phase === 'over') g.events.push({ e: 'over' }); loop(id).catch(e => { console.error(e); if (id === run) crash(); }); }
    else final();
  }
  function final() {
    const s = g.s, rk = g.ranking(), rank = rk.indexOf(0) + 1, st = db.stats; ls.del(GKEY);
    let head, foot = '';
    if (meta.mode === 'daily') {
      const n = s.result.delta[0]; head = `<h2>每日一局</h2><p>${meta.official ? '今天的成績已記錄。明天會有一副新的牌。' : '這是練習，今天的正式成績是 ' + sign(db.daily[meta.day] || 0) + ' 盞。'}</p><p style="font-size:40px;line-height:1.1;color:var(--lamp)"><b>${sign(n)} 盞</b></p>`; foot = btn('share', '複製成績') + btn('dailygo', '再練一次');
    } else {
      if (!meta.done) { meta.done = 1; st.games++; st.sumRank += rank; if (rank === 1) st.top++; }
      head = `<h2>${rank === 1 ? '今晚由你點燈' : `第 ${rank} 名`}</h2>`;
      if (s.points.some(p => p < 0)) head += '<p>有人的燈火用盡，牌局提早結束。</p>';
      if (meta.mode === 'journey') {
        const S = D.stages[meta.stage], ok = S.ok({ log: s.log, rank, points: s.points[0] }), firstTime = ok && meta.stage === db.stage, b = D.by[S.boss];
        if (firstTime) db.stage++;
        head = `<h2>${ok ? (S.finale ? '望潮樓，十二盞燈全亮了' : `${b.home}的燈亮了`) : '燈還沒點起來'}</h2><p>過關條件：${S.goal}。${ok ? '已達成。' : '這次沒有達成，隨時可以再來。'}</p>` + (firstTime && !S.finale ? `<div class="res"><i>${ART.face(b.id)}</i><div><h2>${b.name}加入了</h2><p class="muted">現在可以在「燈靈」選為夥伴</p></div></div>` : '') + (firstTime && S.finale ? '<p>海面上一點一點的光，都是回家的船。阿岳把那副牌推到你面前：「現在，它真的是你的了。」</p>' : '');
        foot = ok && D.stages[meta.stage + 1] ? btn('stage:' + (meta.stage + 1), '下一站', 'pri') : btn('stagego:' + meta.stage, '再打一次', 'pri');
      } else foot = btn('freego', '再來一場', 'pri');
    }
    achieve(); save(); if (rank === 1) SND.play('win');
    dialog(head + `<div class="rank">${rk.map((i, k) => `<div class="${i ? '' : 'me'}"><b>${k + 1}</b><i>${ART.face(sp(i).id)}</i><span>${sp(i).name}${i ? '' : '（你）'}</span><b>${s.points[i] < 0 ? '−' : ''}${fmt(Math.abs(s.points[i]))}</b></div>`).join('')}</div>`, btn('home', '回首頁') + foot, '', '整場結果');
  }
  async function copy(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch (e) { dialog(`<h2>請手動複製</h2><textarea id="copybox" readonly>${esc(t)}</textarea>`, btn('close', '完成', 'pri')); $('#copybox').select(); } }
  const enc = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))), dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.trim()), c => c.charCodeAt(0)));

  /* ---------- 行動 ---------- */
  const guard = fn => { const sv = savedGame(); sv ? confirmBox('放棄目前的牌局？', `${modeName(sv.meta)}還沒打完，開始新牌局會放棄它。`, '開始新牌局', fn) : fn(); };
  const tutorialFirst = fn => { if (db.seen) return fn(); db.seen = true; save(); story(() => { close(); lesson(0); }); };
  const ACT = {
    home: () => { close(); home(); }, close, yes: () => { const f = onYes; onYes = null; close(); if (f) f(); },
    journey, free, spirits: () => spirits(), records, help, settings, privacy, credits, story: () => story(null),
    daily: () => { const d = db.daily[today()]; dialog(`<h2>每日一局</h2><p>每天一副固定的牌，你坐莊，一局定勝負。同一天所有人拿到的起手牌與牌牆都一樣。</p>${d != null ? `<p>今天的成績：<b>${sign(d)} 盞</b>。再打只算練習。</p>` : '<p>第一次打完的結果會成為今天的正式成績。</p>'}<p class="muted">累計完成 ${db.stats.dailyDays} 天</p>`, btn('close', '返回') + btn('dailygo', d != null ? '練習' : '開始', 'pri'), '', '每日一局'); },
    dailygo: () => guard(startDaily), stage: i => { if (cur === 'game') { stopGame(); journey(); } stageBox(+i); }, stagego: i => guard(() => startStage(+i)), freego: () => guard(startFree),
    resume: () => { const x = savedGame(); if (!x) return home(); stopGame(); close(); meta = x.meta; g = new MJ.Game({}, x.s); enter(); },
    abandon: () => { ls.del(GKEY); close(); home(); }, next,
    fr: v => { db.free.rounds = +v; save(); keep(free); }, fl: v => { db.free.lv = +v; save(); keep(free); }, fm: v => { db.free.multi = v === '1'; save(); keep(free); },
    fo: v => { const o = db.free.opp, k = o.indexOf(v); if (k >= 0) o.splice(k, 1); else { if (o.length >= 3) o.shift(); o.push(v); } save(); keep(free); },
    spirit: id => spirits(id), partner: id => { db.partner = id; save(); spirits(id); toast(`${D.by[id].name}和你一起上桌`); },
    demo: id => { const p = D.by[id]; SND.play('win'); SND.say(p.line, p.pitch); performance_(p, `<p>${p.name}</p><h2>${p.skill}</h2><p>「${p.line}」</p>`, false, () => { }); }, skip: () => skipShow && skipShow(),
    spd: v => { db.set.speed = +v; save(); keep(settings); }, skin: (k, v) => { db.set[k] = v; save(); applySet(); keep(settings); },
    export: () => copy(enc(JSON.stringify(db)), '已複製存檔碼'), import: () => dialog('<h2>貼上存檔碼</h2><p>會覆蓋這台裝置目前的進度。</p><textarea id="importbox" aria-label="存檔碼"></textarea>', btn('close', '取消') + btn('importgo', '匯入', 'pri')),
    importgo: () => { let x; try { x = JSON.parse(dec($('#importbox').value)); } catch (e) { } if (!x || x.v !== 1) return toast('這不是有效的存檔碼，請確認有完整貼上'); db = clean(x); save(); applySet(); close(); settings(); toast('進度已匯入'); },
    wipe: () => confirmBox('清除全部進度？', '旅程、戰績、成就與未完成的牌局都會刪除，無法復原。', '清除', () => { ls.del(GKEY); db = fresh(); save(); applySet(); home(); toast('已清除'); }),
    lesson: i => { if (+i > les && !solved && modal.querySelector('.les')) return toast('先回答這一題看看'); lesson(+i); }, ans: v => { const L = D.lessons[les]; lesson(les, L.pick ? +v : v); SND.play(solved ? 'ting' : 'tap'); }, lesend: () => { close(); toast('去找第一位燈靈打一局吧'); journey(); },
    share: () => copy(`山海十六　每日一局 ${String(meta.day).slice(4, 6)}/${String(meta.day).slice(6)}　${sign(db.daily[meta.day] || 0)} 盞`, '已複製成績'),
    menu: () => dialog(`<h2>${modeName(meta)}</h2><p>${esc(D.tips[Math.random() * D.tips.length | 0])}</p><p class="muted">離開後，牌局會保留在這一步，隨時可以繼續。</p>`, btn('gametai', '台數表') + btn('restart', '重開') + btn('home', '存檔離開') + btn('close', '繼續打', 'pri'), '', '遊戲選單'),
    gametai: () => dialog(`<h2>台數表</h2>${D.taiTable.map(t => `<h3>${t[0]}</h3><table>${t[1].map(r => `<tr><td>${r[0]}</td><td>${r[1]} 台</td><td>${r[2]}</td></tr>`).join('')}</table>`).join('')}`, btn('close', '繼續打', 'pri'), 'big', '台數表'),
    restart: () => confirmBox('重新開始這場牌局？', '四家燈火重設為 10,000 盞，目前的進度會放棄。', '重開', () => { ls.del(GKEY); const m = meta; m.mode === 'journey' ? startStage(m.stage) : m.mode === 'daily' ? startDaily() : startFree(); }),
    nocall: () => { nocall = !nocall; toast(nocall ? '自動略過吃、碰、槓；能胡時仍會詢問' : '恢復詢問吃、碰、槓'); render(); },
    hint: () => {
      if (!ask) return toast('輪到你行動時才能使用提示');
      if (ask.type === 'act') { if (ask.o.hu) hintMsg = '可以自摸了。'; else if (g.s.declared[0]) return; else { const b = AI.rank(g, 0, AI.NEUTRAL, 3)[0]; hint = b.t; hintMsg = `打${nm(b.t)}。${b.sh <= 0 ? `打出後聽牌，還剩 ${b.n} 張` : `再換 ${b.sh} 張好牌就聽牌，有用的牌剩 ${b.n} 張`}`; } }
      else { const a = AI.claim(g, 0, AI.NEUTRAL, 3); hintMsg = a.k === 'pass' ? '建議過，保持門清或等更好的牌。' : `建議${{ hu: '胡', pon: '碰', gang: '槓', chi: '吃' }[a.k]}${a.k === 'chi' ? '，用' + [a.t, a.t + 1, a.t + 2].filter(t => t !== g.s.last.t).map(nm).join('、') : ''}。`; }
      render();
    },
    tingmode: () => { tingMode = !tingMode; sel = -1; hintMsg = ''; render(); },
    tile: k => {
      k = +k; const t = g.s.hands[0][k]; if (t == null) return;
      if (!ask || ask.type !== 'act' || (g.s.declared[0] && k !== g.s.hands[0].length - 1)) { sel = sel === k ? -1 : k; return render(); }
      if (tingMode && !ask.o.ting.some(x => x.t === t)) return toast('打這張不會聽牌');
      if (sel === k || (db.set.one && !tingMode)) answer({ k: 'discard', t, ting: tingMode }); else { sel = k; hintMsg = ''; SND.play('pick'); render(); }
    },
    do: (k, t) => {
      if (!ask) return; const a = { k }; if (t != null) a.t = +t;
      answer(a);
    }
  };
  const keep = fn => { const y = view.querySelector('.body')?.scrollTop || 0, a = document.activeElement?.dataset?.a; fn(); const b = view.querySelector('.body'); if (b) b.scrollTop = y; if (a) view.querySelector(`[data-a="${a}"]`)?.focus({ preventScroll: true }); };
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; SND.start();
    const [a, ...x] = b.dataset.a.split(':'); if (!['tile', 'skip', 'do'].includes(a)) SND.play('tap');
    if (['journey', 'free'].includes(a) && !db.seen) return tutorialFirst();
    if (ACT[a]) ACT[a](...x);
  });
  app.addEventListener('input', e => { const v = e.target.dataset.v; if (!v) return; db.set[v] = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; save(); SND.init(); applySet(); });
  app.addEventListener('change', e => { const c = e.target.dataset.c; if (c) { db.set[c] = e.target.checked; save(); applySet(); } else if (e.target.dataset.v === 'sfx') SND.play('discard'); });
  function back() { // Esc 與 Android 返回鍵
    if (skipShow) return skipShow(), true; if (modal.innerHTML) { if (modal.querySelector('[data-a=close]')) close(); return true; }
    if (cur === 'game') return ACT.menu(), true; if (['privacy', 'credits'].includes(cur)) return settings(), true; if (cur !== 'home') return home(), true; return false;
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { back(); return; }
    if (cur !== 'game' || modal.innerHTML || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const L = [...view.querySelectorAll('.hand .t')], i = L.indexOf(document.activeElement); (L[(i + (e.key === 'ArrowLeft' ? -1 : 1) + L.length) % L.length] || L[0])?.focus(); e.preventDefault(); return; }
    const k = { h: 'do:hu', p: 'do:pon', c: 'do:chi', k: 'do:gang', t: 'tingmode', ' ': 'do:pass' }[e.key.toLowerCase()], b = k && view.querySelector(`.acts [data-a^="${k}"]`); if (b) { e.preventDefault(); b.click(); }
  });

  document.body.insertAdjacentHTML('afterbegin', ART.sprite(D.spirits));
  applySet(); home();
  try { window.Capacitor?.Plugins?.App?.addListener('backButton', () => { if (!back()) window.Capacitor.Plugins.App.exitApp(); }); } catch (e) { }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && self === top && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => { });
}
