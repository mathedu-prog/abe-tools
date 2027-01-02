{
const META={"B": ["骨骼關節與肌肉解剖", "神經解剖", "內臟與循環解剖", "神經肌肉生理", "心肺與運動生理", "內分泌代謝腎臟生理", "生物力學", "關節肌動學", "步態與姿勢", "綜合／其他"], "G": ["歷史與專業發展", "倫理", "法規", "行政管理與健保長照", "研究方法與統計", "評估與臨床推理", "溝通與衛教", "疾病與症狀概論", "綜合／其他"], "T": ["電刺激治療", "肌電圖與生物回饋", "熱療與冷療", "光療與水療", "牽引、壓迫與按摩", "關節鬆動與徒手治療", "治療性運動", "矯具與副木", "義肢與截肢", "輔具、輪椅與轉位", "綜合／其他"], "N": ["中風", "脊髓損傷", "腦外傷", "巴金森氏症與基底核", "小腦與共濟失調", "前庭與暈眩", "周邊神經與神經肌肉疾病", "老化與失智", "動作控制與學習", "神經學評估", "綜合／其他"], "O": ["頸椎與胸椎", "腰椎與骨盆", "肩關節", "肘、腕與手", "髖關節與大腿", "膝關節", "踝與足", "骨折與手術", "關節炎與全身性疾病", "軟組織、燒燙傷與截肢", "綜合／其他"], "C": ["心臟疾病與復健", "周邊血管與代謝", "肺部疾病與評估", "呼吸道清潔與呼吸訓練", "加護與手術照護", "運動測試與運動處方", "兒童發展與評估", "腦性麻痺", "早產與高危險群", "兒童骨科與神經肌肉疾病", "其他兒童障礙與早療", "綜合／其他"]};
const COUNT={"B": [542, 115, 109, 119, 66, 72, 73, 57, 62, 65], "G": [101, 114, 142, 229, 273, 81, 30, 173, 137], "T": [223, 41, 76, 60, 133, 104, 212, 49, 43, 148, 191], "N": [291, 114, 82, 78, 41, 69, 136, 91, 108, 157, 113], "O": [194, 199, 180, 122, 69, 129, 138, 57, 27, 73, 92], "C": [174, 44, 240, 25, 73, 108, 202, 67, 31, 49, 152, 115]};
const K=['N','O','C','B','G','T'],CORE=['N','O','C'];
const NAME={B:'物理治療基礎學',G:'物理治療學概論',T:'物理治療技術學',N:'神經疾病物理治療學',O:'骨科疾病物理治療學',C:'心肺疾病與小兒疾病物理治療學'};
const SHORT={B:'基礎學',G:'概論',T:'技術學',N:'神經',O:'骨科',C:'心肺與小兒'};
const CODE={1081:108030,1082:108100,1091:109020,1092:109100,1101:110020,1102:110101,1111:111020,1112:111100,1121:112020,1122:112100,1131:113020,1132:113090,1141:114020,1142:114090,1151:115020,1152:115090};
const SES=Object.keys(CODE).sort().reverse(),YEARS=[115,114,113,112,111,110,109,108];
const $=i=>document.getElementById(i),L='ABCD';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>Math.floor(Date.now()/1000);
const isMock=i=>i[0]==='0';
const sesName=s=>isMock(s)?`AI 模擬卷 ${+s}`:`${s.slice(0,3)} 年第${s[3]==='1'?'一':'二'}次`;
const col=k=>CORE.includes(k)?'var(--pink)':'var(--blue)';
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const isVoid=q=>q.a.length===4;
const score=x=>(Math.round(x*100)/100).toString();

/* 儲存：本機快取，加上 Claude 帳號的私人資料 */
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('ptx_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('ptx_'+k,JSON.stringify(v))}catch{}}};
// 每題紀錄字串：作答次數,答對次數,上次對錯,連對,時間,收藏,主題
const R={},Z={};for(const k of K){const d=ls.get('r_'+k,{z:0,q:{}});R[k]=d.q||{};Z[k]=d.z||0}
let H=ls.get('hist',[]),S=ls.get('session',null),AI=ls.get('ai',{}),hz=ls.get('hz',0),UI=ls.get('ui',{});
let base=null,ready=false;const timers={};
const rec=(k,id)=>{const s=R[k][id];if(!s)return{n:0,r:0,l:0,s:0,t:0,f:0,p:0};const a=s.split(',').map(Number);return{n:a[0],r:a[1],l:a[2],s:a[3],t:a[4],f:a[5],p:a[6]}};
const isWrong=x=>x.n>x.r&&x.s<2;
const putRec=(k,id,x)=>{R[k][id]=[x.n,x.r,x.l,x.s,now(),x.f,x.p].join(',');saveR(k)};
function saveR(k){ls.set('r_'+k,{z:Z[k],q:R[k]});push('r_'+k,()=>({z:Z[k],q:R[k]}))}
const busy={},again={};
function push(name,make,wait=1200){
  if(!base||!ready)return;clearTimeout(timers[name]);
  timers[name]=setTimeout(async()=>{
    if(busy[name]){again[name]=1;return}busy[name]=1;
    try{await base.doc(name).set(make());syncMsg(true)}catch{syncMsg(false)}
    busy[name]=0;if(again[name]){again[name]=0;push(name,make,300)}
  },wait);
}
function syncMsg(ok){$('sync').textContent=ok===null?'作答紀錄只存在這個瀏覽器，不會上傳。清除瀏覽器資料會一起刪掉，請定期匯出備份。':ok?'作答紀錄已存到你的帳號，換裝置也能接續。紀錄只有你看得到。':'剛才的紀錄沒能存到帳號，已先留在這台裝置，下次作答時會再試。'}
function saveS(){if(S)S.u=now();ls.set('session',S);push('session',()=>({v:JSON.stringify(S)}),2500)}
function saveH(){H=H.slice(0,80);ls.set('hist',H);push('hist',()=>({z:hz,v:JSON.stringify(H)}))}
function mergeR(k,d){if(!d)return false;let ch=false;
  if((d.z||0)>Z[k]){Z[k]=d.z;for(const i in R[k])if(rec(k,i).t<=Z[k]){delete R[k][i];ch=true}}
  for(const i in d.q||{}){const t=+d.q[i].split(',')[4];if(t>Z[k]&&t>rec(k,i).t){R[k][i]=d.q[i];ch=true}}return ch}
async function connect(){
  try{
    const C=window.claude;if(!C?.use)return syncMsg(null);
    const [db,user]=await Promise.all([C.use('db'),C.use('user')]);if(!db||!user)return syncMsg(null);
    const id=await user.id();if(!id)return syncMsg(null);
    const c=db.collection('data/users/'+id),snap=await c.get();
    if(snap.metadata?.fromCache&&!snap.docs.length)return syncMsg(null);
    base={doc:n=>db.doc('data/users/'+id+'/'+n)};
    for(const d of snap.docs){const v=d.data(),n=d.id;
      if(n.startsWith('r_')&&R[n.slice(2)])mergeR(n.slice(2),v);
      else if(n==='hist'){if((v.z||0)>hz){hz=v.z;H=H.filter(h=>h.t>hz)}const seen=new Set(H.map(h=>h.t));for(const h of JSON.parse(v.v))if(h.t>hz&&!seen.has(h.t))H.push(h);H.sort((a,b)=>b.t-a.t)}
      else if(n==='session'){const s=JSON.parse(v.v);if(s&&(!S||s.u>S.u)&&$('run').hidden)S=s}
      else if(n.startsWith('x_')&&!AI[n.slice(2)])AI[n.slice(2)]=v.t}
    ready=true;syncMsg(true);ls.set('hist',H);ls.set('session',S);ls.set('ai',AI);ls.set('hz',hz);
    for(const k of K)if(Object.keys(R[k]).length)saveR(k);if(H.length)saveH();
    if(['home','exam','wrong'].includes(view()))show();
  }catch{syncMsg(null)}
}

/* 題庫 */
const DB={},IX={},MK={},pend={};let mockP=null; // MK：AI 自編模擬題，不混入考古題
const loadMock=()=>mockP||=fetch('data/mock1.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(a=>{for(const k of K)MK[k]=a.filter(q=>q.i[0]===k).map(q=>({...q,i:q.i.slice(2)}))}).catch(e=>{mockP=null;throw e});
const load=k=>pend[k]||(pend[k]=(async()=>{const [r]=await Promise.all([fetch('data/'+k+'.json'),loadMock()]);if(!r.ok)throw Error(r.status);DB[k]=await r.json();IX[k]=new Map([...DB[k],...MK[k]].map(q=>[q.i,q]));return DB[k]})().catch(e=>{delete pend[k];throw e}));
const loadAll=(ks,cb)=>{let n=0;return Promise.all(ks.map(k=>load(k).then(()=>cb&&cb(++n,ks.length))))};
const Q=ref=>IX[ref[0]].get(ref.slice(2));
const fail=()=>ask('題庫載入失敗','請確認網路連線後再試一次。',[['知道了']]);

/* 附圖按年度打包，畫面出現該圖時才載入 */
const packs={},blobs={};
const blob=async n=>{const y=n.slice(0,3);const m=await(packs[y]||=fetch(`data/fig${y}.json`).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(a=>new Map(a.map(x=>[x.n,x.d]))).catch(e=>{delete packs[y];throw e}));
  return blobs[n]||=new Blob([Uint8Array.from(atob(m.get(n)),c=>c.charCodeAt(0))],{type:n.endsWith('.jpg')?'image/jpeg':'image/webp'})};
const urls={};
const figWatch=new MutationObserver(()=>{for(const i of document.querySelectorAll('img[data-f]')){const n=i.dataset.f;i.removeAttribute('data-f');blob(n).then(b=>i.src=urls[n]||=URL.createObjectURL(b)).catch(()=>{i.alt='附圖載入失敗，請重新開啟這一題'})}});
figWatch.observe(document.body,{childList:true,subtree:true});

/* 題目內容 */
function fmt(s){
  const i=s.indexOf('①');
  if(i>4&&/[?？：:。]/.test(s.slice(0,i))&&/①[^①-⑨、,，→]{2}/.test(s))s=s.slice(0,i)+s.slice(i).replace(/\s*([①-⑨])(?=[^①-⑨、,，。→）)\s與和及]{2})/g,'\n$1');
  const out=[];let tb=null;
  for(const l of s.split('\n')){
    if(/^\|.*\|\s*$/.test(l.trim())){(tb??=[]).push(l.trim().slice(1,-1).split('|'));continue}
    if(tb){out.push(table(tb));tb=null}if(l.trim())out.push(`<div>${esc(l)}</div>`)}
  if(tb)out.push(table(tb));
  return out.join('').replace(/\[IMG:([\w.-]+):(\d+)x(\d+)\]/g,(m,n,w,h)=>`<img data-f="${n}" width="${w}" height="${h}" alt="試題附圖">`)
}
const table=t=>`<div class="tb"><table>${t.map(r=>`<tr>${r.map(c=>`<td>${esc(c.trim())}</td>`).join('')}</tr>`).join('')}</table></div>`;
const ansText=q=>isVoid(q)?'一律給分':q.a.length>1?[...q.a].join('、')+' 皆給分':q.a;
function card(ref,o={}){ // o: pick, reveal, live, pm（選項順序）, no（機考題號）
  const k=ref[0],q=Q(ref),x=rec(k,q.i),s=q.i.split('-');
  const ops=[...(o.pm||L)].map((c,i)=>{const t=q.o[L.indexOf(c)];let cls='';if(o.reveal){if(q.a.includes(c))cls='ok';else if(o.pick===c)cls='no'}else if(o.pick===c)cls='sel';
    const inner=`<b>${L[i]}</b><span>${fmt(t)}</span>`;
    return o.live?`<button class="${cls}" data-a="${c}" ${o.reveal?'disabled':''} aria-pressed="${o.pick===c}">${inner}</button>`:`<div class="o ${cls}">${inner}</div>`}).join('');
  const url=`https://wwwq.moex.gov.tw/exam/wHandExamQandA_File.ashx?t=Q&code=${CODE[s[0]]}&c=311&s=${paperCode(s[0],k)}&q=1`;
  let fb='';
  if(o.reveal){const hit=o.pick&&q.a.includes(o.pick);
    fb=`<div class="fb"><strong style="color:${hit||isVoid(q)?'var(--ok)':'var(--pink)'}">${isVoid(q)?'本題一律給分':o.pick?(hit?'答對了':`答錯了，答案是 ${ansText(q)}`):`答案 ${ansText(q)}`}</strong>${q.a.length>1&&!isVoid(q)&&hit?`<div class="m">官方更正答案：${ansText(q)}</div>`:''}
    ${hasEx(ref)?`<div style="margin-top:10px">${q.x?`<div>${esc(q.x)}</div>`:`<div data-ex="${ref}">載入解析…</div>`}<div class="m" style="margin-top:6px">AI 撰寫，未經專業審查，請與教科書核對。</div></div>`:''}<div class="row" style="margin-top:12px"><button class="b" data-star="${ref}" aria-pressed="${!!x.f}">${x.f?'已收藏':'收藏'}</button>${aiOK||AI[ref.replace('/','_')]?`<button class="b" data-ai="${ref}">${hasEx(ref)?'Claude 詳解':'Claude 解析'}</button>`:''}${isMock(q.i)?'':`<a href="${url}">看原卷</a>`}</div><div class="ai" data-aibox="${ref}" aria-live="polite"></div></div>`}
  return `<div class="meta m">${o.no?`<span>第 ${o.no} 題（${o.pt} 分）</span>`:`<span>${esc(SHORT[k])}</span><span>${sesName(s[0])}${isMock(q.i)?' ':''}第 ${s[1]} 題</span>${isMock(q.i)?'<span>AI 自編題，非考古題</span>':''}`}${o.reveal?`<span>${esc(META[k][q.t])}</span>`:''}</div>${q.c?`<div class="ctx"><div class="m">前一題題幹</div>${fmt(q.c)}</div>`:''}<div class="stem">${fmt(q.q)}</div><div class="op">${ops}</div>${fb}`}
function paperCode(s,k){const y=+s.slice(0,3),i=(+s<=1091?'BGTNOC':'NOCBGT').indexOf(k)+1;return y>=114?'070'+i:''+i+i}

/* 內建解析：115 年 960 題，AI 撰寫 */
const EX={};let exP=null;
const loadEx=()=>exP||=fetch('data/exp115.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(a=>{for(const e of a)EX[e.i]=e.x}).catch(e=>{exP=null;throw e});
const hasEx=ref=>ref.slice(2,5)==='115'||isMock(ref.slice(2));
const exWatch=new MutationObserver(()=>{const l=document.querySelectorAll('[data-ex]');if(!l.length)return;loadEx().then(()=>{for(const e of l){const t=EX[e.dataset.ex];e.removeAttribute('data-ex');if(t)e.textContent=t;else e.parentNode.hidden=true}}).catch(()=>{for(const e of l){e.removeAttribute('data-ex');e.textContent='解析載入失敗，請重新開啟這一題。'}})});
exWatch.observe(document.body,{childList:true,subtree:true});

/* Claude 解析 */
let sample=null,aiOK=false,aiImg=false;
async function initAI(){try{sample=await window.claude?.use?.('sample');aiOK=!!sample;if(sample)aiImg=!!(await sample.limits()).images;if(aiOK&&!$('run').hidden)draw()}catch{}}
async function explain(ref,btn){
  const box=document.querySelector(`[data-aibox="${ref}"]`),key=ref.replace('/','_');if(!box)return;
  const foot='\n\n由 Claude 產生，請與教科書核對。';
  if(AI[key]){box.textContent=AI[key]+foot;btn.hidden=true;return}
  btn.disabled=true;box.textContent='正在產生解析…';
  const q=Q(ref),strip=t=>t.replace(/\[IMG:([^\]]+)\]/g,'（附圖）'),figs=[...(q.q+(q.c||'')+q.o.join('')).matchAll(/\[IMG:([\w.-]+):/g)].map(m=>m[1]);
  try{
    const opts={onText:({text})=>{box.textContent=text}};
    if(figs.length&&aiImg)opts.images=await Promise.all(figs.slice(0,5).map(f=>blob(f)));
    const r=await sample(`你是物理治療師國考的解題老師。請用臺灣繁體中文解析這題，純文字、不用 Markdown 符號，約 200 至 350 字。
先用一兩句說明核心概念，再逐一說明 A 到 D 為何對或錯，最後給一句記憶重點。
若你認為答案有爭議，或不確定某個細節，請直接說明，不要編造文獻。${figs.length&&!aiImg?'\n本題有附圖但你看不到，請先說明這一點，只就文字能判斷的部分解析。':''}

科目：${NAME[ref[0]]}
${q.c?'前一題題幹：'+strip(q.c)+'\n':''}題目：${strip(q.q)}
${q.o.map((t,i)=>L[i]+'. '+strip(t)).join('\n')}
${isMock(q.i)?'參考答案（自編題）':'官方答案'}：${ansText(q)}`,opts);
    if(r.truncated||!r.text.trim())throw{};
    AI[key]=r.text.trim();ls.set('ai',AI);if(base&&ready)base.doc('x_'+key).set({t:AI[key]}).catch(()=>{});
    box.textContent=AI[key]+foot;btn.hidden=true;
  }catch(e){btn.disabled=false;box.textContent=e?.code==='rate_limited'?'目前使用量已達上限，請稍後再試。':e?.code==='not_granted'?'需要你允許這個頁面使用 Claude，才能產生解析。':'解析沒有完成，請再試一次。'}
}

/* 對話框 */
function ask(title,html,btns){return new Promise(res=>{const d=$('dlg');d.innerHTML=`<h2>${title}</h2><div>${html}</div><div class="row">${btns.map((b,i)=>`<button class="b ${b[2]||''}" data-i="${i}">${b[0]}</button>`).join('')}</div>`;let v;
  d.onclick=e=>{const b=e.target.closest('[data-i]');if(b){v=btns[b.dataset.i][1];d.close()}else if(e.target===d)d.close()};d.onclose=()=>{d.onclick=d.onclose=null;res(v)};d.showModal()})}

/* 作答 */
const part=()=>S.parts[S.p];
async function start(s){try{await loadAll([...new Set(s.parts.flatMap(p=>p.qs.map(r=>r[0])))])}catch{return fail()}S=s;saveS();nav('run')}
const mk=(k,qs,left)=>({k,qs,ans:qs.map(()=>''),flag:qs.map(()=>0),left,tot:left,i:0});
/* 機考模式：答案一律以原選項代號儲存，pm 只決定畫面順序 */
const MARK=['','▲','●','■'],MNAME=['不註記','三角形註記','圓形註記','方形註記'];
const canEnd=()=>{const p=part();return !S.c||p.tot-p.left>=p.tot*.75};
const shown=(p,i)=>p.ans[i]?L[p.pm[i].indexOf(p.ans[i])]:'';
function mixed(k,ids){const g=[];for(const id of ids){if(IX[k].get(id).c&&g.length)g[g.length-1].push(id);else g.push([id])}return shuffle(g).flat()}
let tick=null,last=0;
function run(){
  if(!S||S.done){nav('home');return}
  loadAll([...new Set(S.parts.flatMap(p=>p.qs.map(r=>r[0])))]).then(()=>{if(view()!=='run')return;draw();clearInterval(tick);last=Date.now();
    if(S.mode==='e')tick=setInterval(()=>{const n=Date.now(),p=part();p.left-=(n-last)/1000;last=n;clock();if(p.left<=0){p.left=0;submit(true)}else if(Math.floor(p.left)%10===0){S.u=now();ls.set('session',S)}},1000)}).catch(fail)}
function clock(){const t=Math.max(0,Math.ceil(part().left));$('tm').textContent=`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;$('tm').classList.toggle('lo',t<300);if(S.c&&$('ctm')){$('ctm').textContent=$('tm').textContent;$('ctm').classList.toggle('lo',t<300);const ok=canEnd();$('cend').hidden=!ok;$('cwait').hidden=ok}}
function drawC(top){
  const p=part(),n=p.qs.length,d=p.ans.filter(Boolean).length,f=+p.flag[p.i];
  $('cx').innerHTML=`<div class="cb"><div class="w"><strong>${esc(S.title)}<span class="who">${S.parts.length>1?`第 ${S.p+1}／${S.parts.length} 科　`:''}${NAME[p.k]}</span></strong><div class="cbt"><button class="b" id="cov">瀏覽作答情形</button><button class="b k" id="cend" hidden>結束作答</button><button class="b" id="cquit">離開</button></div>
  <div class="cst"><span>題數 <b>${n}</b></span><span>已作答 <b>${d}</b></span><span>未作答 <b>${n-d}</b></span><span>剩餘時間 <b id="ctm" role="timer"></b></span><span class="m" id="cwait">滿 ${p.tot*.75/60} 分鐘後可結束作答</span></div></div></div>`;
  $('qb').innerHTML=`<div class="ctl"><div class="pn"><button class="b" id="cprev" ${p.i?'':'disabled'}>上一題</button><button class="b k" id="cnext" ${p.i<n-1?'':'disabled'}>下一題</button></div><fieldset><legend hidden>註記</legend>${[1,2,3,0].map(x=>`<label><input type="radio" name="cmk" value="${x}" aria-label="${MNAME[x]}" ${f===x?'checked':''}>${x?`<span class="mk mk${x}">${MARK[x]}</span>`:'不註記'}</label>`).join('')}</fieldset><label>目前在<select id="cgo" aria-label="跳到題號">${p.qs.map((_,i)=>`<option value="${i}" ${i===p.i?'selected':''}>第 ${i+1} 題</option>`).join('')}</select></label></div><div class="q">${card(p.qs[p.i],{pick:p.ans[p.i],live:true,pm:p.pm[p.i],no:p.i+1,pt:100/n})}</div>`;
  $('prev').disabled=!p.i;$('next').disabled=p.i>=n-1;$('next').textContent='下一題';$('pal').textContent='作答情形';clock();if(top)scrollTo(0,0)}
function overview(){const p=part(),d=$('dlg'),n=p.ans.filter(Boolean).length,end=canEnd();d.classList.add('wide');
  const r=ask('瀏覽作答情形',`<p class="m">已作答 ${n} 題（黃底），未作答 ${p.qs.length-n} 題（粉紅底）。點題號可回到該題。</p><div class="ov">${p.qs.map((_,i)=>`<button data-j="${i}" class="${p.ans[i]?'y':''} ${i===p.i?'c':''}" aria-label="第 ${i+1} 題，${p.ans[i]?'已選 '+shown(p,i):'未作答'}${+p.flag[i]?'，'+MNAME[+p.flag[i]]:''}"><span>${i+1}${+p.flag[i]?` <span class="mk${+p.flag[i]}">${MARK[+p.flag[i]]}</span>`:''}</span><b>${shown(p,i)}</b></button>`).join('')}</div>`,[['繼續作答'],...(end?[['結束作答',1,'p']]:[])]);
  d.querySelector('.ov').onclick=e=>{const b=e.target.closest('[data-j]');if(b){p.i=+b.dataset.j;saveS();d.close();draw(true)}};r.then(v=>{d.classList.remove('wide');if(v)submit()})}
function draw(top){
  $('cx').hidden=!S.c;$('sx').hidden=!!S.c;$('run').classList.toggle('cbx',!!S.c);$('next').disabled=false;$('pal').textContent='題號表';if(S.c)return drawC(top);
  const p=part(),n=p.qs.length,e=S.mode==='e',rv=!e&&!!p.ans[p.i];
  $('rt').textContent=`${e&&S.parts.length>1?`第 ${S.p+1}／${S.parts.length} 科 ${SHORT[p.k]}`:S.title}　${p.i+1}／${n}`;
  if(e)clock();else{const d=p.ans.filter(Boolean).length,r=p.ans.filter((a,i)=>a&&Q(p.qs[i]).a.includes(a)).length;$('tm').textContent=d?`${r}／${d}`:'';$('tm').classList.remove('lo')}
  $('pr').style.width=p.ans.filter(Boolean).length/n*100+'%';
  $('qb').innerHTML=`<div class="q">${card(p.qs[p.i],{pick:p.ans[p.i],reveal:rv,live:true})}${e?`<div class="row" style="margin-top:16px"><button class="b" id="flag" aria-pressed="${!!p.flag[p.i]}">${p.flag[p.i]?'取消標記':'標記待查'}</button>${p.ans[p.i]?'<button class="b" id="clr">清除作答</button>':''}</div>`:''}</div>`;
  if(rv&&AI[p.qs[p.i].replace('/','_')]){const b=$('qb').querySelector('[data-ai]');if(b)explain(p.qs[p.i],b)}
  $('prev').disabled=!p.i;$('next').textContent=p.i<n-1?'下一題':e?'交卷':'結束';if(top)scrollTo(0,0)}
function pick(a){const p=part();if(S.mode==='p'){if(p.ans[p.i])return;p.ans[p.i]=a;note(p.qs[p.i],a)}else p.ans[p.i]=a;saveS();const y=scrollY;draw();scrollTo(0,y)}
function note(ref,a){const q=Q(ref);if(isVoid(q))return;const k=ref[0],x=rec(k,q.i),hit=q.a.includes(a);x.n++;if(hit){x.r++;x.s++}else x.s=0;x.l=hit?1:0;x.p=q.t;putRec(k,q.i,x)}
function move(d){const p=part(),j=p.i+d;if(j<0)return;if(j>=p.qs.length)return S.c?undefined:submit();p.i=j;saveS();draw(true)}
let subbing=false;
async function submit(auto){
  if(subbing||!auto&&!canEnd())return;subbing=true;try{
  const p=part(),e=S.mode==='e',un=p.ans.filter(a=>!a).length;
  if(!auto){const fl=p.flag.filter(x=>+x).length,ok=await ask(S.c?'結束作答視同交卷，確定結束？':e?'確定交卷？':'結束這次刷題？',`${un?`還有 ${un} 題沒作答。`:'全部題目都已作答。'}${fl?`${S.c?'有註記':'標記待查'} ${fl} 題。`:''}${e&&S.parts.length>1&&S.p<S.parts.length-1?'交卷後會進入下一科，無法回頭修改。':''}`,[['繼續作答'],[e?'交卷':'結束',1,'p']]);if(!ok)return}
  else if($('dlg').open)$('dlg').close();
  if(!S||part()!==p)return;
  if(e){p.qs.forEach((r,i)=>p.ans[i]&&note(r,p.ans[i]));p.done=1}
  if(e&&S.p<S.parts.length-1){S.p++;saveS();clearInterval(tick);const k=S.parts[S.p].k;
    const c=await ask(auto?'時間到，已自動交卷':'已交卷',`下一科：${NAME[k]}。${S.parts[S.p].qs.length} 題、${Math.round(S.parts[S.p].left/60)} 分鐘。`,[['稍後再考'],['開始下一科',1,'p']]);c?run():nav('home');if(c)scrollTo(0,0);return}
  clearInterval(tick);finish()}finally{subbing=false}}
const grade=p=>p.qs.reduce((s,r,i)=>s+(isVoid(Q(r))||p.ans[i]&&Q(r).a.includes(p.ans[i])?1:0),0);
function finish(){
  const h={t:now(),mode:S.mode,...(S.c?{c:1}:{}),title:S.title,parts:S.parts.map(p=>({k:p.k,qs:p.qs,ans:p.ans.map(a=>a||'-').join(''),r:grade(p),n:p.qs.length}))};
  if(S.mode==='p'){const p=h.parts[0],keep=[...p.ans].map((a,i)=>a!=='-'?i:-1).filter(i=>i>=0);if(!keep.length){S=null;saveS();nav('home');return}p.qs=keep.map(i=>p.qs[i]);p.ans=keep.map(i=>p.ans[i]).join('');p.n=keep.length;p.r=p.qs.filter((r,i)=>Q(r).a.includes(p.ans[i])).length}
  if(S.mode==='e'){H.unshift(h);saveH()}
  S=null;saveS();RES=h;nav('result')}

/* 成績 */
let RES=null,rf='w';
async function result(){
  const h=RES;if(!h){nav('exam');return}try{await loadAll([...new Set(h.parts.flatMap(p=>p.qs.map(r=>r[0])))])}catch{return fail()}
  const sc=h.parts.map(p=>p.r/p.n*100),avg=sc.reduce((a,b)=>a+b,0)/sc.length,full=h.parts.length===6,bad=full?h.parts.filter((p,i)=>CORE.includes(p.k)&&sc[i]<60||sc[i]===0):[];
  const pass=avg>=60&&!bad.length,tp={};
  h.parts.forEach(p=>p.qs.forEach((r,i)=>{const q=Q(r);if(isVoid(q))return;const t=tp[r[0]+q.t]??={k:r[0],t:q.t,n:0,r:0};t.n++;if(q.a.includes(p.ans[i]))t.r++}));
  const head=h.mode==='p'?`答對 ${h.parts[0].r}／${h.parts[0].n} 題`:full?(pass?'達到及格標準':avg<60?'六科平均未滿 60 分':`${bad.map(p=>SHORT[p.k]).join('、')}未達單科門檻`):(avg>=60?'達到 60 分':'未滿 60 分');
  $('result').innerHTML=`<div class="sc"><div class="w"><h1>${esc(h.title)}</h1><div class="big">${h.mode==='p'?Math.round(avg)+'%':score(avg)}</div><p style="font-weight:700;margin-top:8px">${head}</p>${full?`<div class="tapes" style="margin-top:20px">${h.parts.map((p,i)=>`<div class="tp" style="--c:${col(p.k)};--v:${sc[i]}%"><span>${SHORT[p.k]}<em>${score(sc[i])} 分</em></span><i></i></div>`).join('')}</div>`:''}</div></div>
  <div class="w"><div class="row" style="margin:20px 0">${h.mode==='p'?'<button class="b k" data-go="practice">再刷一組</button>':'<button class="b k" data-go="exam">回模擬考</button>'}<button class="b" id="redo">重練錯題</button></div>
  <div class="sec"><h2>各主題答對率</h2><div class="tr">${Object.values(tp).sort((a,b)=>a.r/a.n-b.r/b.n||b.n-a.n).map(t=>`<div style="--c:${col(t.k)};--v:${t.r/t.n*100}%"><span>${full?SHORT[t.k]+'：':''}${META[t.k][t.t]}</span><span>${t.r}／${t.n}</span><i></i></div>`).join('')}</div></div>
  <div class="sec"><h2>逐題檢討</h2><div class="ch" id="rf" style="margin-bottom:8px">${chips('rf',[['w','答錯與未答'],['a','全部']],rf)}</div>${h.c?'<p class="m" style="margin-bottom:8px">檢討時的選項改回原卷順序，和機考時看到的代號不同，顏色標示的是你當時選的內容。</p>':''}<div id="rl"></div></div></div>`;
  list()}
function list(){const all=RES.parts.flatMap(p=>p.qs.map((r,i)=>({r,a:p.ans[i]==='-'?'':p.ans[i]}))).filter(x=>rf==='a'||!isVoid(Q(x.r))&&!Q(x.r).a.includes(x.a||'x'));pages($('rl'),all,x=>card(x.r,{pick:x.a,reveal:true}),rf==='a'?'':'沒有答錯的題目。')}
function pages(el,items,f,empty){let n=0;el.innerHTML=items.length?'':`<p class="m">${empty}</p>`;const more=()=>{el.querySelector('.more')?.remove();el.insertAdjacentHTML('beforeend',items.slice(n,n+20).map(x=>`<div class="q card">${f(x)}</div>`).join(''));n+=20;if(n<items.length){el.insertAdjacentHTML('beforeend',`<button class="b more" style="width:100%;margin:10px 0">再顯示 20 題（還有 ${items.length-n} 題）</button>`);el.querySelector('.more').onclick=more}};more()}

/* 首頁 */
function home(){
  const d=Math.round((new Date(2027,0,16)-new Date(new Date().setHours(0,0,0,0)))/864e5);$('cd').hidden=d<0;$('cdn').textContent=d?d+' 天':'今天';
  let N=0,RR=0,T=0,W=0;const day=new Date().setHours(0,0,0,0)/1000,tp={};
  $('tapes').innerHTML=K.map(k=>{let n=0,l=0,m=0;for(const i in R[k]){const x=rec(k,i);if(!x.n)continue;n++;if(isMock(i))m++;l+=x.l;N+=x.n;RR+=x.r;if(x.t>=day)T++;if(isWrong(x))W++;const t=tp[k+x.p]??={k,t:x.p,n:0,r:0};t.n++;t.r+=x.l}
    return `<button class="tp" data-k="${k}" style="--c:${col(k)};--v:${n?l/n*100:0}%"><span>${NAME[k]}<em>${n?`${Math.round(l/n*100)}%`:'未作答'}</em></span><i></i><span class="m" style="font-size:13px;font-weight:400">已練 ${n-m}／${1280-vo[k]} 題${m?`，AI 模擬 ${m} 題`:''}</span></button>`}).join('');
  $('nums').innerHTML=[[T,'今天練習題數'],[N?Math.round(RR/N*100)+'%':'–','總答對率'],[W,'待複習錯題']].map(x=>`<div><b>${x[0]}</b>${x[1]}</div>`).join('');
  const w=Object.values(tp).filter(t=>t.n>=5&&t.r/t.n<.8).sort((a,b)=>a.r/a.n-b.r/b.n).slice(0,5);
  $('weak').innerHTML=w.length?w.map(t=>`<button data-k="${t.k}" data-t="${t.t}"><span style="font-weight:700">${META[t.k][t.t]}</span><b>${Math.round(t.r/t.n*100)}%</b><span class="m">${SHORT[t.k]}，練過 ${t.n} 題</span></button>`).join(''):'<p class="m">同一主題練滿 5 題後，答對率低於 80% 的會列在這裡，點一下就能加強練習。</p>';
  const s=S&&!S.done;$('resume').hidden=!s;if(s){const p=part();$('resume').textContent=`繼續：${S.title}（${S.parts.length>1?SHORT[p.k]+' ':''}${p.ans.filter(Boolean).length}／${p.qs.length}）`}}
const vo={B:6,G:2,T:3,N:5,O:4,C:3};

/* 表單 */
const chips=(n,o,v,multi)=>o.map(([a,t])=>`<label><input type="${multi?'checkbox':'radio'}" name="${n}" id="${n}_${a}" value="${a}" ${multi?v.includes(a)?'checked':'':String(v)===String(a)?'checked':''}><span>${t}</span></label>`).join('');
const val=n=>document.querySelector(`input[name=${n}]:checked`)?.value,vals=n=>[...document.querySelectorAll(`input[name=${n}]:checked`)].map(e=>e.value);
const opt=(a,v)=>a.map(([x,t])=>`<option value="${x}" ${String(x)===String(v)?'selected':''}>${t}</option>`).join('');
const kOpt=K.map(k=>[k,NAME[k]]);
function forms(){
  $('pk').innerHTML=chips('pk',K.map(k=>[k,SHORT[k]]),UI.pk||['N'],true);
  $('py1').innerHTML=opt([...YEARS].reverse().map(y=>[y,y+' 年起']),UI.py1||108);$('py2').innerHTML=opt(YEARS.map(y=>[y,'到 '+y+' 年']),UI.py2||115);
  $('pf').innerHTML=chips('pf',[['a','全部'],['n','沒做過'],['w','錯題'],['s','收藏'],['i','有附圖'],['e','有解析'],['m','AI 自編題']],UI.pf||'a');
  $('pn').innerHTML=chips('pn',[[10,'10'],[20,'20'],[40,'40'],[80,'80'],[9999,'全部']],UI.pn||20);
  $('po').innerHTML=chips('po',[['r','隨機'],['s','依年度題號']],UI.po||'r');
  $('em').innerHTML=chips('em',[['o','歷屆原卷'],['r','隨機組卷'],['m','AI 模擬卷']],UI.em||'o');
  $('ec').innerHTML=chips('ec',[['n','一般'],['c','機考模式']],UI.ec||'n');
  $('ek').innerHTML=opt([['all','全六科連考'],...kOpt],UI.ek||'N');$('ey').innerHTML=opt(SES.map(s=>[s,sesName(s)]),UI.ey||'1152');
  $('er').innerHTML=opt([[113,'近 3 年（113–115）'],[111,'近 5 年（111–115）'],[108,'全部（108–115）']],UI.er||108);
  $('wm').innerHTML=chips('wm',[['w','錯題'],['s','收藏']],UI.wm||'w');$('wk').innerHTML=opt([['all','全部科目'],...kOpt],UI.wk||'all');$('sk').innerHTML=opt([['all','全部科目'],...kOpt],UI.sk||'all');$('sq').value=UI.sq||'';
  topics(UI.pt)}
function topics(v){const ks=vals('pk');$('ptopic').innerHTML=ks.length===1?opt([['all','全部主題'],...META[ks[0]].map((t,i)=>[i,`${t}（${COUNT[ks[0]][i]}）`])],v):'<option value="all">選單一科目後可指定主題</option>';$('ptopic').disabled=ks.length!==1}
function keep(){Object.assign(UI,{pk:vals('pk'),pt:$('ptopic').value,py1:+$('py1').value,py2:+$('py2').value,pf:val('pf'),pn:+val('pn'),po:val('po'),em:val('em'),ec:val('ec'),ek:$('ek').value,ey:$('ey').value,er:+$('er').value,wm:val('wm'),wk:$('wk').value,sk:$('sk').value,sq:$('sq').value});ls.set('ui',UI)}
function pool(){const ks=vals('pk'),t=$('ptopic').value,a=+$('py1').value,b=+$('py2').value,lo=Math.min(a,b),hi=Math.max(a,b),f=val('pf'),o=[];
  for(const k of ks)for(const q of (f==='m'?MK:DB)[k]||[]){const y=+q.i.slice(0,3);if(isVoid(q)||f!=='m'&&(y<lo||y>hi)||ks.length===1&&t!=='all'&&q.t!=t)continue;const x=rec(k,q.i);
    if(f==='n'&&x.n||f==='w'&&!isWrong(x)||f==='s'&&!x.f||f==='e'&&y!==115||f==='i'&&!(q.q+(q.c||'')+q.o.join('')).includes('[IMG:'))continue;o.push(k+'/'+q.i)}return o}
let pcN=0;
async function count(){const ks=vals('pk'),me=++pcN;$('pgo').disabled=true;if(!ks.length){$('pc').textContent='請至少選一科';return}
  if(ks.some(k=>!DB[k]))$('pc').textContent='載入題庫…';try{await loadAll(ks,(a,b)=>{if(me===pcN&&a<b)$('pc').textContent=`載入題庫 ${a}／${b} 科`})}catch{$('pc').textContent='載入失敗，請重試';return}
  if(me!==pcN)return;const n=pool().length;$('pc').textContent=`符合條件 ${n} 題`;$('pgo').disabled=!n}
function practice(list,title,n){start({id:now(),mode:'p',title,p:0,parts:[mk(new Set(list.map(r=>r[0])).size===1?list[0][0]:'',n?list.slice(0,n):list,null)]})}
async function replaceOK(){return !S||S.parts.every(p=>!p.ans.some(Boolean))||await ask('放棄目前進度？',`「${esc(S.title)}」還沒完成，開始新的一組會取代它。`,[['取消'],['開始新的',1,'p']])}
function etoggle(){const m=val('em');$('ecn').textContent=val('ec')==='c'?`依考選部公開說明設計：題目與選項順序打亂，可加三種註記，滿 ${m==='m'?22.5:45} 分鐘才能交卷。這是練習用畫面，和正式系統不完全相同。`:'依題號順序作答，可隨時交卷。';$('ernd').hidden=m!=='r';$('eorig').hidden=m!=='o';$('emock').hidden=m!=='m';$('elen').textContent=m==='m'?'每科 40 題、30 分鐘，六科連考 3 小時。':'每科 80 題、60 分鐘，六科連考 6 小時。'}
async function examGo(){
  if(!await replaceOK())return;const k=$('ek').value,ks=k==='all'?K:[k],r=val('em')==='r',m=val('em')==='m',c=val('ec')==='c',s=m?'0001':$('ey').value,from=+$('er').value;$('ego').disabled=true;
  try{await loadAll(ks)}catch{$('ego').disabled=false;return fail()}$('ego').disabled=false;
  const parts=ks.map(k=>{let qs;if(!r)qs=(m?MK:DB)[k].filter(q=>q.i.startsWith(s+'-'));else{const by={};for(const q of DB[k])if(!isVoid(q)&&+q.i.slice(0,3)>=from)(by[q.i.split('-')[1]]??=[]).push(q);qs=Array.from({length:80},(_,i)=>by[i+1][Math.floor(Math.random()*by[i+1].length)])}const ids=qs.map(q=>q.i),p=mk(k,(c?mixed(k,ids):ids).map(i=>k+'/'+i),m?1800:3600);if(c)p.pm=p.qs.map(()=>shuffle([...L]).join(''));return p});
  start({id:now(),mode:'e',...(c?{c:1}:{}),title:`${r?'隨機組卷':sesName(s)} ${k==='all'?'六科':SHORT[k]}${c?'（機考）':''}`,p:0,parts})}
function hist(){$('hist').innerHTML=H.length?H.map((h,i)=>{const a=h.parts.reduce((s,p)=>s+p.r/p.n*100,0)/h.parts.length,d=new Date(h.t*1000);return `<button data-h="${i}"><span><strong>${esc(h.title)}</strong><br><span class="m">${d.getFullYear()-1911}/${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}</span></span><b style="color:${a>=60?'var(--ok)':'var(--pink)'}">${score(a)}</b></button>`}).join(''):'<p class="m">完成一次模擬考後，成績會列在這裡，可隨時回來檢討。</p>'}
let WL=[];
async function wrong(){const m=val('wm'),k=$('wk').value,ks=k==='all'?K:[k];WL=[];
  for(const k of ks)for(const i in R[k]){const x=rec(k,i);if(m==='w'?isWrong(x):x.f)WL.push([k+'/'+i,x.t])}WL.sort((a,b)=>b[1]-a[1]);WL=WL.map(x=>x[0]);
  $('wnote').textContent=m==='w'?'答錯的題目會自動收進來，連續答對 2 次就移出。':'作答後按「收藏」的題目。';$('wgo').disabled=!WL.length;$('wc').textContent=`${WL.length} 題`;
  if(!WL.length){$('wl').innerHTML=`<p class="m">${m==='w'?'目前沒有待複習的錯題。':'還沒有收藏題目。'}</p>`;return}
  try{await loadAll([...new Set(WL.map(r=>r[0]))])}catch{return fail()}if(view()==='wrong')pages($('wl'),WL,r=>card(r,{reveal:true}),'')}
let sqT=null,sqN=0;
async function find(){const s=$('sq').value.trim().toLowerCase(),k=$('sk').value,me=++sqN,el=$('sl');if(s.length<2){$('sc').textContent='輸入至少 2 個字，可用空格隔開多個關鍵字。';el.innerHTML='';return}
  const ks=k==='all'?K:[k];if(ks.some(k=>!DB[k]))$('sc').textContent='載入題庫…';try{await loadAll(ks,(a,b)=>{if(me===sqN&&a<b)$('sc').textContent=`載入題庫 ${a}／${b} 科`})}catch{return fail()}if(me!==sqN)return;
  const w=s.split(/\s+/),hit=[];for(const k of ks)for(const q of DB[k]){const t=(q.q+' '+q.o.join(' ')).replace(/\[IMG[^\]]*\]/g,'').toLowerCase();if(w.every(x=>t.includes(x)))hit.push(k+'/'+q.i)}
  $('sc').textContent=`找到 ${hit.length} 題`;pages(el,hit,r=>card(r,{reveal:true}),'換個關鍵字試試，英文與中文術語都可以搜尋。')}

/* 路由 */
const V=['home','practice','exam','wrong','search','run','result'],view=()=>V.find(v=>!$(v).hidden);
const nav=v=>{if(location.hash==='#'+v)show();else location.hash=v};
function show(){let v=location.hash.slice(1);if(!V.includes(v))v='home';if(v==='run'&&(!S||S.done))v='home';if(v==='result'&&!RES)v='exam';
  const ch=view()!==v;for(const x of V)$(x).hidden=x!==v;if(v!=='run'){clearInterval(tick);if(ch&&S)saveS()}document.querySelector('nav').hidden=v==='run';
  document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+v||v==='result'&&a.hash==='#exam')a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(ch)scrollTo(0,0);({home,practice:count,exam:()=>{etoggle();hist()},wrong,search:find,run,result})[v]()}

/* 事件 */
document.addEventListener('click',async e=>{const t=e.target,b=t.closest('button');
  if(t.matches('.q img')){const d=$('dlg');d.innerHTML=`<img src="${esc(t.src)}" alt="試題附圖放大" style="width:100%;background:#fff;border-radius:8px"><div class="row"><button class="b k">關閉</button></div>`;d.onclick=()=>d.close();d.onclose=null;d.showModal();return}
  if(!b||b.disabled)return;const s=b.dataset;
  if(s.go)nav(s.go);
  else if(b.closest('#qb')&&s.a)pick(s.a);
  else if(s.star){const k=s.star[0],id=s.star.slice(2),x=rec(k,id);x.f=x.f?0:1;x.p=Q(s.star).t;R[k][id]=[x.n,x.r,x.l,x.s,now(),x.f,x.p].join(',');saveR(k);b.textContent=x.f?'已收藏':'收藏';b.setAttribute('aria-pressed',!!x.f)}
  else if(s.ai)explain(s.ai,b);
  else if(b.closest('#tapes')||b.closest('#weak')){UI.pk=[s.k];UI.pt=s.t??'all';UI.pf='a';ls.set('ui',UI);forms();nav('practice')}
  else if(s.h){RES=H[s.h];rf='w';nav('result')}
  else if(b.id==='cprev')move(-1);else if(b.id==='cnext')move(1);else if(b.id==='cov')overview();else if(b.id==='cend')submit();else if(b.id==='cquit')nav('home');
  else if(b.id==='flag'){const p=part();p.flag[p.i]^=1;saveS();draw()}
  else if(b.id==='clr'){const p=part();p.ans[p.i]='';saveS();draw()}
  else if(b.id==='redo'){const l=RES.parts.flatMap(p=>p.qs.filter((r,i)=>!isVoid(Q(r))&&!Q(r).a.includes(p.ans[i])));if(!l.length)return ask('沒有錯題','這次全部答對，不需要重練。',[['知道了']]);if(await replaceOK())practice(l,'錯題重練')}});
$('resume').onclick=()=>nav('run');$('quit').onclick=()=>nav('home');$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('run').onchange=e=>{const p=part();if(e.target.name==='cmk'){p.flag[p.i]=+e.target.value;saveS()}else if(e.target.id==='cgo'){p.i=+e.target.value;saveS();draw(true)}};
$('pal').onclick=async()=>{if(S.c)return overview();const p=part(),e=S.mode==='e',d=$('dlg');
  const r=ask('題號表',`<p class="m">${e?'深色為已作答，底線為標記待查。':'綠色答對，粉紅答錯。'}</p><div class="pal">${p.qs.map((q,i)=>{const a=p.ans[i];return `<button data-j="${i}" class="${a?e?'a':Q(q).a.includes(a)?'g':'r':''} ${p.flag[i]?'f':''} ${i===p.i?'c':''}" aria-label="第 ${i+1} 題${a?'已作答':'未作答'}${p.flag[i]?'，已標記':''}">${i+1}</button>`}).join('')}</div>`,[['關閉'],[e?'交卷':'結束這組',1,'p']]);
  d.querySelector('.pal').onclick=ev=>{const j=ev.target.dataset.j;if(j!=null){p.i=+j;saveS();d.close();draw(true)}};if(await r)submit()};
$('pgo').onclick=async()=>{let l=pool();if(!l.length||!await replaceOK())return;if(val('po')==='r')l=shuffle(l);const ks=vals('pk'),t=$('ptopic').value;practice(l,ks.length===1?(t!=='all'?META[ks[0]][t]:SHORT[ks[0]]):'多科刷題',+val('pn'))};
$('ego').onclick=examGo;$('wgo').onclick=async()=>{if(WL.length&&await replaceOK())practice(shuffle(WL),val('wm')==='w'?'錯題練習':'收藏練習')};
$('practice').onchange=e=>{if(e.target.name==='pk')topics();keep();count()};$('exam').onchange=()=>{keep();etoggle()};$('wrong').onchange=()=>{keep();wrong()};
$('sq').oninput=()=>{clearTimeout(sqT);sqT=setTimeout(()=>{keep();find()},350)};$('sk').onchange=()=>{keep();find()};
$('result').onchange=e=>{if(e.target.name==='rf'){rf=e.target.value;list()}};
$('reset').onclick=async()=>{if(!await ask('清除所有紀錄？','作答紀錄、錯題、收藏、模考成績都會刪除，無法復原。已產生的解析會保留。',[['取消'],['全部清除',1,'p']]))return;const z=now();for(const k of K){Z[k]=z;R[k]={};saveR(k)}hz=z;ls.set('hz',z);H=[];saveH();S=null;saveS();home()};
/* 備份 */
$('exp').onclick=()=>{const d=new Date(),n=`國考題庫紀錄-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}.json`;
  const t=JSON.stringify({app:'ptexam',v:1,r:Object.fromEntries(K.map(k=>[k,{z:Z[k],q:R[k]}])),hist:H});
  if(window.Native)Native.save(n,t);else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}};
window.nativeMsg=m=>ask(m==='ok'?'已匯出':'匯出失敗',m==='ok'?'請妥善保存這個檔案，之後可在其他裝置匯入。':'檔案沒有寫入成功，請換個位置再試。',[['知道了']]);
window.nativeBack=()=>{if($('dlg').open){$('dlg').close();return true}return false};
$('imp').onclick=()=>$('impf').click();
$('impf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const d=JSON.parse(await f.text());if(d.app!=='ptexam'||!d.r)throw 0;
    const re=/^\d+(,\d+){6}$/,ids=/^\d{4}-\d{1,2}$/;let n=0;
    for(const k of K){const q={};for(const i in d.r[k]?.q||{})if(ids.test(i)&&re.test(d.r[k].q[i]))q[i]=d.r[k].q[i];
      for(const i in q)if(+q[i].split(',')[4]>rec(k,i).t){R[k][i]=q[i];n++}saveR(k)}
    const seen=new Set(H.map(h=>h.t)),ok=h=>Number.isInteger(h?.t)&&!seen.has(h.t)&&typeof h.title==='string'&&Array.isArray(h.parts)&&h.parts.length&&h.parts.every(p=>NAME[p.k]&&Array.isArray(p.qs)&&p.qs.every(x=>/^[BGTNOC]\/\d{4}-\d{1,2}$/.test(x))&&/^[ABCD-]*$/.test(p.ans)&&Number.isInteger(p.r)&&p.n===p.qs.length);
    const hs=(Array.isArray(d.hist)?d.hist:[]).filter(ok);H=[...H,...hs].sort((a,b)=>b.t-a.t);saveH();home();
    ask('匯入完成',`更新 ${n} 題作答紀錄、${hs.length} 次模考成績。這台裝置上較新的紀錄會保留。`,[['知道了']])
  }catch{ask('無法匯入','這不是本 App 匯出的紀錄檔，或檔案已損壞。',[['知道了']])}};
addEventListener('keydown',e=>{if(view()!=='run'||$('dlg').open||e.target.matches?.('input,select')||e.ctrlKey||e.metaKey||e.altKey)return;const i='abcd'.indexOf(e.key.toLowerCase()),n=i>=0?i:'1234'.indexOf(e.key);if(n>=0&&e.key.length===1)pick(S.c?part().pm[part().i][n]:L[n]);else if(e.key==='ArrowRight')move(1);else if(e.key==='ArrowLeft')move(-1)});
addEventListener('hashchange',show);addEventListener('pagehide',()=>{if(S)ls.set('session',S)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S){S.u=now();ls.set('session',S)}});

const hot=window.claude?.hot;
function boot(d){if(d?.S)S=d.S;if(d?.RES)RES=d.RES;if(d?.UI)UI=d.UI;forms();syncMsg(null);show();connect();initAI()}
hot?.snapshot?.(()=>{keep();return{S,RES,UI}});
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
}
