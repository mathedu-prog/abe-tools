"use strict";
{
const $=i=>document.getElementById(i),TAU=Math.PI*2,R=11,G=720,VW=1200,VH=1560;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,pick=a=>a[Math.random()*a.length|0];
const SANS='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',NUM='"Saira Stencil One",sans-serif';

/* ---------- 階級、任務、劇情 ---------- */
const RANKS=['見習航員','三等領航員','二等領航員','一等領航員','副艦長','艦長','分艦隊長','艦隊司令','星海元帥'];
const MISSIONS=[
 {n:'近軌偵察',st:4,s:[['bump',8]]},
 {n:'護盾校準',st:5,s:[['bank',1]]},
 {n:'躍遷試航',st:5,s:[['ramp',2]]},
 {n:'異星登陸',st:7,s:[['away',1]]},
 {n:'恆星風充能',st:7,s:[['spin',30]]},
 {n:'雙星救援',st:8,s:[['ramp',2],['bank',1]]},
 {n:'追蹤彗星',st:9,s:[['orbit',3],['hole',1]]},
 {n:'黑洞脫離',st:12,s:[['bank',2],['ramp',2],['hole',1]]},
 {n:'古文明的訊號',st:12,s:[['away',1],['ramp',3],['bump',20],['hole',1]]}];
const VERB={bump:'撞擊行星緩衝器',bank:'擊破整排護盾',ramp:'衝上躍遷航道',hole:'進入傳送台',spin:'轉動能量風車',orbit:'衝過右側軌道',away:'傳送到異星並帶回晶體'};
const SAY={
 launch:['北辰：推進器點火，祝航行順利。','北辰：離港完成，星圖已展開。','輪機長：引擎熱好了，放手飛吧！'],
 tp:['北辰：鎖定座標，開始傳送。','輪機長：抓緊了，要拆成原子囉！','北辰：相位同步，傳送啟動。'],
 back:['北辰：重組完成，一顆螺絲都沒少。','輪機長：接到了！人還完整吧？','北辰：傳送成功，航行繼續。'],
 away:['北辰：偵測到異星晶體訊號，派遣登陸！','輪機長：下面有好東西，快去快回！'],
 land:['北辰：已抵達地表。收集 5 顆晶體，再回到中央傳送點。'],
 open:['北辰：晶體到手！返航傳送點已開啟。'],
 home:['輪機長：滿載而歸！這些晶體能讓引擎唱歌。'],
 late:['北辰：傳送窗口關閉，緊急召回！'],
 fall:['輪機長：你掉下去了？別怕，抓到你了！']};

/* ---------- 檯面幾何（與 3D 模型相同） ---------- */
const mir=x=>560-x,Z1=[],Z2=[];
const wall=(z,pts,o={})=>{for(let i=0;i<pts.length-1;i++)z.push({a:pts[i],b:pts[i+1],t:4,e:.35,...o})};
const LW=[[20,300],[20,540],[44,575],[44,680],[20,718],[20,1030]],RW=[[540,300],[540,420],[516,455],[516,680],[540,718],[540,1030]];
wall(Z1,LW,{t:0});wall(Z1,RW,{t:0});wall(Z1,[[580,300],[580,1030]],{t:0});wall(Z1,[[540,945],[580,945]],{t:0,e:.05});
const GL=[[58,722],[58,810],[176,873]],GR=GL.map(([x,y])=>[mir(x),y]);
for(const z of[Z1,Z2]){wall(z,GL,{e:.2});wall(z,GR,{e:.2})}
wall(Z1,[[495,275],[495,388]],{t:5});
for(const x of[225,275,325,375])wall(Z1,[[x,114],[x,150]],{t:5,e:.4});
const SL=[[96,712],[96,788],[160,822]],slings=[{p:SL,f:0},{p:SL.map(([x,y])=>[mir(x),y]),f:0}];
slings.forEach(s=>{wall(Z1,s.p,{e:.3});wall(Z1,[s.p[2],s.p[0]],{e:.5,sling:s})});
Z1.push({a:[540,300],b:[581,262],t:2,e:.2,gate:1});
wall(Z2,[[20,280],[20,1030]],{t:0});wall(Z2,[[540,280],[540,1030]],{t:0});
const ARC=[,{x:300,y:300,r:280},{x:280,y:280,r:260}];
const bumps=[{x:232,y:248,r:31,f:0,c:'#58c8ff'},{x:358,y:228,r:31,f:0,c:'#ff6fc0'},{x:297,y:330,r:31,f:0,c:'#ffae4a'}];
const tgts=[594,627,660].map(y=>({x:44,y,h:13,f:0})),drops=[0,1,2,3].map(i=>({x:516,y:482+i*46,h:20,down:0}));
const HOLE={x:438,y:322},SPIN={x:517,y:330,a:0,v:0},DIAL={x:280,y:645},PAD2={x:280,y:300};
const PADS=[{x:280,y:645,v:()=>[pick([-1,1])*rnd(110,220),-680]},{x:108,y:238,v:()=>[rnd(220,320),-90]},{x:300,y:70,v:()=>[rnd(-70,70),40]}];
const lanes=[250,300,350].map(x=>({x,y:134,on:0,c:0}));
const gems=[[130,330],[210,215],[350,215],[430,330],[280,430]].map(([x,y])=>({x,y,r:19,got:0,f:0})),rocks=[[150,530],[410,530]].map(([x,y])=>({x,y,r:25}));
const ramp=(()=>{const k=[[150,560],[160,470],[158,390],[128,322],[88,318],[72,370],[73,480],[75,600],[77,705]],o=[];
 for(let i=0;i<k.length-1;i++){const p=[k[i-1]||k[i],k[i],k[i+1],k[i+2]||k[i+1]];for(let s=0;s<14;s++){const t=s/14;o.push([0,1].map(d=>.5*(2*p[1][d]+(p[2][d]-p[0][d])*t+(2*p[0][d]-5*p[1][d]+4*p[2][d]-p[3][d])*t*t+(3*p[1][d]-p[0][d]-3*p[2][d]+p[3][d])*t**3)))}}
 o.push(k.at(-1));const s=[0];for(let i=1;i<o.length;i++)s.push(s[i-1]+Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]));return{p:o,s,len:s.at(-1)}})();
const rampAt=s=>{let i=1;while(i<ramp.s.length-1&&ramp.s[i]<s)i++;const a=ramp.p[i-1],b=ramp.p[i],l=ramp.s[i]-ramp.s[i-1]||1,t=clamp((s-ramp.s[i-1])/l,0,1),u=(i-1+t)/(ramp.p.length-1);
 return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,z:8+46*Math.min(1,u/.3)*(u<.55?1:1-.7*(u-.55)/.45),dx:(b[0]-a[0])/l,dy:(b[1]-a[1])/l}};
const flips=[{x:185,y:880,d:1,a:.5,w:0,on:0},{x:375,y:880,d:-1,a:.5,w:0,on:0}],FL=80;

/* ---------- 狀態 ---------- */
let g=null,balls=[],zone=1,mode='load',time=0,charge=0,charging=false,shake=0,tilt=0,pops=[],sparks=[],rings=[],later=[],note='',noteT=0,show=0,showK=0,warp=null,flash=0;
const fresh=()=>({score:0,ball:1,mult:1,lvl:0,rank:0,stamps:0,pick:0,m:null,step:0,cnt:0,fuel:0,ramps:0,lock:0,kick:1,save:0,bonus:0,extra:0,tilted:0,done:0,combo:0,tp:0,awayT:0,aways:0});
const need=()=>8+g.rank*2,after=(t,f)=>later.push({t,f});
function say(t,s=2.6){note=Array.isArray(t)?pick(t):t;noteT=s}
function lights(t,k=1){show=Math.max(show,t);showK=k}
function add(n,x,y,z=20){n*=g.mult;g.score+=n;g.bonus+=n*.04;if(x!=null)pops.push({x,y,z,t:0,s:n.toLocaleString()})}
function burst(x,y,z,c,n=8,v=1){for(let i=0;i<n&&sparks.length<160;i++){const a=rnd(0,TAU),s=rnd(40,230)*v;sparks.push({x,y,z,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(60,260)*v,t:rnd(.3,.75),c,g:1})}}
const newBall=(x,y,vx=0,vy=0)=>({x,y,z:R,vx,vy,lane:0,ramp:null,tp:null,still:0,px:x,py:y,cool:0});
function toLane(){const b=newBall(560,930);b.lane=1;balls.push(b)}

function emit(ev,n=1){
 if(!g?.m)return;const s=g.m.s[g.step];if(s[0]!==ev)return;
 g.cnt+=n;if(g.cnt<s[1])return;
 g.step++;g.cnt=0;lights(.5);
 if(g.step<g.m.s.length){say('北辰：下一步，'+VERB[g.m.s[g.step][0]]+'。');snd.chime();return}
 const m=g.m;g.m=null;g.fuel=0;g.done++;g.stamps+=m.st;add(m.st*5000,280,600,40);say(`任務「${m.n}」完成！星圖 +${m.st}`,3);snd.win();lights(1.8,2);
 if(g.stamps>=need()&&g.rank<8){g.stamps-=need();g.rank++;add(50000*g.rank);if(g.rank%2===0)g.extra++;
  after(1.8,()=>{say(`晉升為${RANKS[g.rank]}！${g.rank%2===0?'獎勵一球':'全艦向你敬禮'}`,3.5);snd.rank();lights(3,3)})}
 else if(g.rank===8)g.stamps=Math.min(g.stamps,need());
 g.pick=(g.pick+1)%3;
}
const offer=i=>MISSIONS[clamp(Math.floor(g.rank*.75),0,6)+i];
function acceptJob(){g.m=offer(g.pick);g.step=0;g.cnt=0;g.fuel=100;say(`新任務「${g.m.n}」：${VERB[g.m.s[0][0]]}`,3.2)}

/* ---------- 傳送 ---------- */
const T_OUT=1,T_GAP=.45,T_IN=.95;
/* 球在原地分解，經過相位空間，再於目的地重組 */
function beam(b,to,opt={}){b.vx=b.vy=0;b.ramp=null;b.tp={t:0,to,opt,s:0};snd.beamOut();rings.push({x:b.x,y:b.y,t:0,c:'#9a7bff'});if(opt.zone)after(T_OUT*.75,()=>{warp={t:0,to:opt.zone};snd.warp()})}
function stepBeam(b,h){const q=b.tp;q.t+=h;
 if(q.s===0&&q.t>=T_OUT){q.s=1;q.t=0}
 else if(q.s===1&&q.t>=(q.opt.zone?1.15:T_GAP)){q.s=2;q.t=0;b.x=q.to.x;b.y=q.to.y;b.z=R;rings.push({x:b.x,y:b.y,t:0,c:'#6ff0ff'});snd.beamIn();lights(.6)}
 else if(q.s===2&&q.t>=T_IN){const v=q.to.v?q.to.v():[rnd(-60,60),-620];b.vx=v[0];b.vy=v[1];b.cool=.7;b.tp=null;burst(b.x,b.y,8,'#9ff4ff',18);flash=.25;q.opt.done?.()}}
function enterPad(b){
 add(3000,HOLE.x,HOLE.y-20,50);emit('hole');g.tp++;
 const wants=g.m&&g.m.s[g.step][0]==='away';
 if(g.lock){g.lock=0;say('輪機長：三道光束齊發，接好了！',3);snd.rank();lights(2.4,3);beam(b,PADS[0]);
  for(const i of[1,2]){const n=newBall(HOLE.x,HOLE.y);n.tp={t:0,to:PADS[i],opt:{},s:1};n.tp.t=-i*.5;balls.push(n)}return}
 if(!g.m)acceptJob();
 if(balls.length===1&&(wants||g.m?.s[g.step][0]==='away'||g.tp%2===0)){say(SAY.away,2.6);gems.forEach(k=>k.got=0);g.open=0;g.rescue=1;beam(b,{x:280,y:600,v:()=>[rnd(-90,90),-760]},{zone:2,done:()=>{g.awayT=45;say(SAY.land,3.6)}});return}
 if(noteT<2.9)say(SAY.tp,1.8);beam(b,pick(PADS),{done:()=>{if(noteT<=0)say(SAY.back,1.8)}});
}
function goHome(b,why){if(b.tp)return;const won=why==='home';g.awayT=0;g.open=0;say(SAY[why],3);if(won){g.aways++;add(60000,280,270,50);snd.win();lights(1.5,3);emit('away')}
 beam(b,PADS[0],{zone:1,done:()=>{if(won){g.stamps+=2;say('星圖 +2，倍率提升！',2.5);g.mult=Math.min(10,g.mult+1)}}})}

function drain(){
 if(balls.length)return;
 if(g.save>0&&!g.tilted){say('北辰：牽引光束啟動，球已救回。');snd.chime();g.saved=1;g.save=0;toLane();return}
 const bonus=Math.round(g.bonus/100)*100;if(!g.tilted){g.score+=bonus;say(`本球獎金 ${bonus.toLocaleString()}`,2.5)}
 snd.drain();mode='between';g.bonus=0;
 after(1.9,()=>{tilt=0;g.tilted=0;g.mult=1;g.lvl=0;g.kick=1;g.lock=0;lanes.forEach(l=>l.on=0);
  if(g.extra>0){g.extra--;say('獎勵球！')}else g.ball++;
  if(g.ball>3)return gameOver();
  mode='play';toLane();g.save=0;g.saved=0;if(!noteT)say(`第 ${g.ball} 球，準備離港`)});
}
/* ---------- 紀錄 ---------- */
const KEY='dawn-pinball-v1';let top5=[];try{top5=JSON.parse(localStorage.getItem(KEY))||[]}catch{}
function showTop(){$('top').replaceChildren(...top5.map((r,i)=>{const l=document.createElement('li'),a=document.createElement('span'),b=document.createElement('span');a.textContent=`${i+1}. ${RANKS[r.r]||''}`;b.textContent=(+r.s).toLocaleString();b.className='num';l.append(a,b);return l}))}
const INTRO='你是曙光號的新任艦長。把球送進傳送台，它會分解成光，在別處重組，有時還會降落到陌生的星球。完成任務、點亮星圖，一路升到星海元帥。';
function card(t,p,b,big){$('ct').textContent=t;$('cp').textContent=p;$('go').textContent=b;$('big').hidden=big==null;if(big!=null)$('big').textContent=big;$('cover').hidden=false}
function gameOver(){mode='menu';balls=[];if(g.score){top5.push({s:g.score,r:g.rank});top5.sort((a,b)=>b.s-a.s);top5=top5.slice(0,5);try{localStorage.setItem(KEY,JSON.stringify(top5))}catch{}}
 showTop();card(top5[0]?.s===g.score?'新紀錄！':'航程結束',`最終階級：${RANKS[g.rank]}。完成 ${g.done} 件任務，成功登陸異星 ${g.aways} 次。`,'再次出航',g.score.toLocaleString());snd.over()}
function start(){if(mode==='load')return;snd.init();if(mode==='pause')return pause();g=fresh();balls=[];later=[];zone=1;warp=null;tilt=0;drops.forEach(d=>d.down=0);lanes.forEach(l=>l.on=0);mode='play';$('cover').hidden=true;toLane();say('北辰：歡迎登艦，艦長。按住發射鈕蓄力。',4);lights(1.5,3)}
let wasMode='play';
function pause(){if(mode==='play'||mode==='between'){wasMode=mode;mode='pause';keysUp();card('暫停中','時間靜止了，慢慢來。','繼續航行')}else if(mode==='pause'){mode=wasMode;$('cover').hidden=true;last=0}}

/* ---------- 物理 ---------- */
function hit(b,nx,ny,pen,e,vx=0,vy=0){b.x+=nx*pen;b.y+=ny*pen;const vn=(b.vx-vx)*nx+(b.vy-vy)*ny;if(vn<0){const k=(1+(vn>-40?0:e))*vn;b.vx-=k*nx;b.vy-=k*ny}return -vn}
function near(b,a,c){const dx=c[0]-a[0],dy=c[1]-a[1],t=clamp(((b.x-a[0])*dx+(b.y-a[1])*dy)/(dx*dx+dy*dy),0,1);return[a[0]+dx*t,a[1]+dy*t]}
const circ=(b,k,e)=>{const dx=b.x-k.x,dy=b.y-k.y,d=Math.hypot(dx,dy)||1;if(d>=R+k.r)return null;const v=hit(b,dx/d,dy/d,R+k.r-d,e);return{nx:dx/d,ny:dy/d,v}};
function stepBall(b,h){
 if(b.tp)return stepBeam(b,h);
 if(b.cool>0)b.cool-=h;
 if(b.ramp){const r=b.ramp,q=rampAt(r.s);r.v+=G*q.dy*h;r.v*=1-.08*h;r.s+=r.v*h;
  if(r.s<0){b.ramp=null;b.z=R;b.vx=0;b.vy=Math.abs(r.v);b.y=572;b.cool=.3;return}
  if(r.s>=ramp.len){b.ramp=null;b.z=R;b.x=77;b.y=705;b.vx=0;b.vy=Math.min(r.v,260);return}
  if(!r.ok&&r.s>ramp.len*.5){r.ok=1;rampDone()}
  b.x=q.x;b.y=q.y;b.z=q.z+6;return}
 b.vy+=G*h;const sp=Math.hypot(b.vx,b.vy);if(sp>1750){b.vx*=1750/sp;b.vy*=1750/sp}
 b.vx*=1-.06*h;b.vy*=1-.06*h;const oy=b.y;b.x+=b.vx*h;b.y+=b.vy*h;
 const A=ARC[zone];if(b.y<A.y){const dx=b.x-A.x,dy=b.y-A.y,d=Math.hypot(dx,dy);if(d>A.r-R)hit(b,-dx/d,-dy/d,d-(A.r-R),.12)}
 for(const w of zone===1?Z1:Z2){
  if(w.gate&&b.lane)continue;
  const p=near(b,w.a,w.b),dx=b.x-p[0],dy=b.y-p[1],r=R+w.t,d2=dx*dx+dy*dy;if(d2>=r*r||!d2)continue;
  const d=Math.sqrt(d2),v=hit(b,dx/d,dy/d,r-d,w.e);
  if(w.sling&&v>70&&!g.tilted){b.vx+=dx/d*430;b.vy+=dy/d*430;w.sling.f=.15;add(100);snd.sling();burst(p[0],p[1],12,'#ffb640',4)}
  else if(v>160)snd.tap(v)}
 if(zone===1)main(b,h,oy,sp);else alien(b);
 for(const f of flips){const c=Math.cos(f.a)*f.d,s=Math.sin(f.a),t=clamp((b.x-f.x)*c+(b.y-f.y)*s,0,FL),px=f.x+c*t,py=f.y+s*t,dx=b.x-px,dy=b.y-py,d=Math.hypot(dx,dy)||1,r=R+11-4*t/FL;
  if(d<r)hit(b,dx/d,dy/d,r-d,.3,-f.w*Math.sin(f.a)*f.d*t,f.w*Math.cos(f.a)*t)}
}
function main(b,h,oy,sp){
 if(b.lane&&(b.x<528||b.y<250)){b.lane=0;if(!g.launched){g.launched=1;g.save=g.saved?0:12;if(noteT<1)say(SAY.launch,2.2)}}
 for(const k of bumps){const c=circ(b,k,.5);if(c&&!g.tilted){const a=Math.max(0,560-(b.vx*c.nx+b.vy*c.ny));b.vx+=c.nx*a+rnd(-20,20);b.vy+=c.ny*a;k.f=.2;add(500*(g.lvl+1),k.x,k.y-20,60);burst(b.x-c.nx*R,b.y-c.ny*R,26,k.c,7);rings.push({x:k.x,y:k.y,t:0,c:k.c,q:1});snd.bump();emit('bump')}}
 circ(b,{x:438,y:278,r:17},.5);
 const near1=t=>Math.abs(b.y-t.y)<t.h+5&&Math.abs(b.x-t.x)<R+1.5&&b.cool<=0;
 for(const [i,t] of tgts.entries())if(near1(t)){b.cool=.12;t.f=.3;add(750,t.x+30,t.y);snd.target();burst(50,t.y,14,'#3cf5cf',5);if(!g.m){g.pick=i;say(`選定「${offer(i).n}」，進傳送台接令`,3)}break}
 for(const t of drops)if(!t.down&&near1(t)){b.cool=.06;t.down=1;add(1000,t.x-34,t.y);burst(t.x-4,t.y,12,'#59c4ff',12);snd.drop();
  if(drops.every(d=>d.down)){add(15000,450,560,40);g.kick=1;say('護盾全破！左側牽引光束充能');emit('bank');snd.chime();lights(.8);after(.7,()=>{drops.forEach(d=>d.down=0);snd.drop()})}break}
 for(const l of lanes){if(l.c>0)l.c-=h;if(Math.abs(b.x-l.x)<14&&Math.abs(b.y-l.y)<8&&l.c<=0){l.c=.5;add(l.on?500:1500,l.x,l.y-20);l.on=1;snd.lane();if(g.m)g.fuel=Math.min(100,g.fuel+12);
  if(lanes.every(q=>q.on)){lanes.forEach(q=>q.on=0);g.mult=Math.min(10,g.mult+1);g.lvl=Math.min(3,g.lvl+1);add(10000);say(`倍率提升 ×${g.mult}，緩衝器升級`);snd.chime();lights(1,2)}}}
 if(b.x>495&&b.x<540&&(oy-SPIN.y)*(b.y-SPIN.y)<=0&&oy!==b.y){SPIN.v=clamp(b.vy*.045,-45,45);if(b.vy<-250&&b.cool<=0){b.cool=.2;add(2500,470,SPIN.y-40);emit('orbit')}}
 const hx=b.x-HOLE.x,hy=b.y-HOLE.y,hd=Math.hypot(hx,hy);if(hd<15&&b.cool<=0&&sp<1350&&!g.tilted){b.x=HOLE.x;b.y=HOLE.y;return enterPad(b)}
 if(hd<25&&b.cool<=0){b.vx-=hx*140*h;b.vy-=hy*140*h}
 if(oy>=558&&b.y<558&&b.x>124&&b.x<176&&b.vy<-380){b.ramp={s:0,v:Math.hypot(b.vx,b.vy)*.97,ok:0};snd.ramp();return}
 if(g.kick&&b.x<56&&b.y>850&&b.y<960&&b.vy>0&&!g.tilted){g.kick=0;b.x=39;b.vx=0;b.vy=-1250;say('牽引光束發射！');snd.launch();burst(39,860,8,'#ff6a5a',16)}
}
function alien(b){
 for(const k of rocks){const c=circ(b,k,.55);if(c&&c.v>120)snd.tap(c.v)}
 for(const k of gems)if(!k.got){const c=circ(b,k,.4);if(c){k.got=1;b.vx+=c.nx*220;b.vy+=c.ny*220;add(10000,k.x,k.y,50);burst(k.x,k.y,22,'#ff5fb4',26,1.3);rings.push({x:k.x,y:k.y,t:0,c:'#ff6fc0',q:1});snd.gem(gems.filter(q=>q.got).length);flash=.15;
  if(gems.every(q=>q.got)){g.open=1;say(SAY.open,3);snd.chime();lights(1,2)}}}
 if(g.open&&b.cool<=0&&Math.hypot(b.x-PAD2.x,b.y-PAD2.y)<22){b.x=PAD2.x;b.y=PAD2.y;goHome(b,'home')}
 else if(b.y>975&&g.rescue){g.rescue=0;b.x=280;b.y=940;b.vx=rnd(-70,70);b.vy=-1150;say('北辰：牽引光束接住你了，只有這一次！');snd.launch();burst(280,930,10,'#5affe0',24)}
 else if(b.y>975)goHome(Object.assign(b,{y:960}),'fall');
}
function rampDone(){g.ramps++;g.combo=time-(g.lastRamp??-99)<7?g.combo+1:0;g.lastRamp=time;
 const n=balls.length>1?40000:5000*(1+g.combo);add(n,120,290,70);snd.rampOk();lights(.6);
 if(balls.length>1)say('躍遷大獎！'+(n*g.mult).toLocaleString());else if(g.combo)say(`連續躍遷 ×${g.combo+1}`);
 emit('ramp');if(g.ramps%4===0&&balls.length===1){g.lock=1;say('輪機長：傳送台超載，進去就是三球！',3.2)}}
function stepAll(h){
 for(const f of flips){const to=f.on&&!g.tilted?-.52:.5,a=f.a,v=to<a?-21:13;f.a=to<a?Math.max(to,a+v*h):Math.min(to,a+v*h);f.w=(f.a-a)/h}
 for(const b of balls)stepBall(b,h);
 for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){const a=balls[i],b=balls[j];if(a.ramp||b.ramp||a.tp||b.tp)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
  if(d<2*R){const nx=dx/d,ny=dy/d,p=(2*R-d)/2;a.x-=nx*p;a.y-=ny*p;b.x+=nx*p;b.y+=ny*p;const v=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(v<0){const k=v*.95;a.vx+=k*nx;a.vy+=k*ny;b.vx-=k*nx;b.vy-=k*ny;snd.tap(-v)}}}
}
const inLane=()=>balls.find(b=>b.lane&&b.y>900&&Math.abs(b.vy)<60);
function tick(dt){
 time+=dt;if(noteT>0)noteT=Math.max(0,noteT-dt);if(show>0)show-=dt;if(flash>0)flash-=dt;
 for(const l of later)l.t-=dt;const due=later.filter(l=>l.t<=0);later=later.filter(l=>l.t>0);due.forEach(l=>l.f());
 if(warp){warp.t+=dt;if(warp.t>.55&&zone!==warp.to)zone=warp.to;if(warp.t>1.3)warp=null}
 if(mode!=='play'&&mode!=='between')return;
 if(charging)charge=Math.min(1,charge+dt*.95);
 const n=Math.ceil(dt*1200);for(let i=0;i<n;i++)stepAll(dt/n);
 const was=balls.length;balls=balls.filter(b=>b.y<1020&&isFinite(b.x+b.y));if(was&&mode==='play'&&balls.length<was)drain();
 const live=balls.some(b=>!b.lane),beaming=balls.some(b=>b.tp);
 if(live&&!beaming&&zone===1){if(g.save>0)g.save-=dt;if(g.m){g.fuel-=dt*100/75;if(g.fuel<=0){say(`能量耗盡，任務「${g.m.n}」中止`,3);g.m=null;snd.fail()}}}
 if(zone===2&&g.awayT>0&&!beaming){g.awayT-=dt;if(g.awayT<=0&&balls[0])goHome(balls[0],'late')}
 const pv=SPIN.v;if(Math.abs(pv)>.5){const a=SPIN.a;SPIN.a+=pv*dt;SPIN.v*=Math.exp(-1.1*dt);const k=Math.abs(Math.floor(SPIN.a/Math.PI)-Math.floor(a/Math.PI));if(k){add(300*k);emit('spin',k);snd.spin()}}
 for(const b of balls)if(!b.lane&&!b.ramp&&!b.tp){if(Math.hypot(b.x-b.px,b.y-b.py)>6){b.px=b.x;b.py=b.y;b.still=0}else if(!flips[0].on&&!flips[1].on&&(b.still+=dt)>2.5){b.still=0;b.vx=rnd(-250,250);b.vy=-350}}
 if(tilt>0)tilt=Math.max(0,tilt-dt*.55);
}
function fire(){if(!charging)return;charging=false;const b=inLane();if(b){b.vy=-(1060+charge*490);g.launched=0;snd.launch();shake=3}charge=0}
function hold(){if(mode==='play'&&inLane()&&!charging){charging=true;charge=0}}
function nudge(d=0){if(mode!=='play'||g.tilted)return;d=d||pick([-1,1]);balls.forEach(b=>{if(!b.ramp&&!b.lane&&!b.tp){b.vx+=d*130;b.vy-=110}});shake=9;snd.thud();tilt+=1;
 if(tilt>2.6&&zone===1){g.tilted=1;g.m=null;say('TILT！艦體失控，擋板鎖定',4);snd.fail()}else if(tilt>1.5)say('輪機長：別搖了，船要散了！')}
function flip(i,on){if(flips[i].on===on)return;flips[i].on=on;$(i?'pr':'pl').classList.toggle('on',!!on);if(on&&mode==='play'&&!g.tilted){snd.flip();const o=lanes.map(l=>l.on);lanes.forEach((l,k)=>l.on=o[(k+(i?2:1))%3])}}
function keysUp(){ptr.clear();flip(0,0);flip(1,0);charging=false;charge=0}

/* ---------- 音效與音樂：全部即時合成的原創聲音 ---------- */
const snd=(()=>{let ac,out,mus,echo,nb,on=true,mOn=true,lastTap=0,next=0,pos=0;const hz=n=>440*2**(n/12);
 const o=(f,t,d,v,ty='triangle',f2=f,dst=out)=>{if(!ac)return;const c=ac.createOscillator(),q=ac.createGain(),s=ac.currentTime+t;c.type=ty;c.frequency.setValueAtTime(f,s);c.frequency.exponentialRampToValueAtTime(Math.max(20,f2),s+d);q.gain.setValueAtTime(v,s);q.gain.exponentialRampToValueAtTime(.0001,s+d);c.connect(q).connect(dst||out);c.start(s);c.stop(s+d+.02)};
 const soft=(f,t,d,v,f2=f,ty='sine')=>{if(!ac)return;const c=ac.createOscillator(),q=ac.createGain(),s=ac.currentTime+t;c.type=ty;c.frequency.setValueAtTime(f,s);c.frequency.exponentialRampToValueAtTime(f2,s+d);q.gain.setValueAtTime(.0001,s);q.gain.linearRampToValueAtTime(v,s+d*.45);q.gain.linearRampToValueAtTime(.0001,s+d);c.connect(q);q.connect(out);q.connect(echo);c.start(s);c.stop(s+d+.02)};
 const z=(t,d,v,f,ty='bandpass',f2=f,q0=1)=>{if(!ac)return;const c=ac.createBufferSource(),q=ac.createGain(),b=ac.createBiquadFilter(),s=ac.currentTime+t;c.buffer=nb;c.loop=true;b.type=ty;b.Q.value=q0;b.frequency.setValueAtTime(f,s);b.frequency.exponentialRampToValueAtTime(f2,s+d);q.gain.setValueAtTime(v,s);q.gain.exponentialRampToValueAtTime(.0001,s+d);c.connect(b).connect(q).connect(out);c.start(s,rnd(0,.5));c.stop(s+d+.05)};
 const seq=(a,g=.09,v=.14,ty='square')=>a.forEach((n,i)=>o(hz(n),i*g,g*2.2,v,ty));
 const R1=[-24,-20,-29,-26,-24,-15,-19,-17],A1=[0,7,12,14,19,14,12,7],R2=[-29,-29,-28,-31],A2=[0,6,12,13,18,13,12,6];
 return{init(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A}catch{return}const c=ac.createDynamicsCompressor();c.connect(ac.destination);out=ac.createGain();out.gain.value=on?.55:0;out.connect(c);mus=ac.createGain();mus.gain.value=mOn?.28:0;mus.connect(out);
   echo=ac.createDelay(1);echo.delayTime.value=.19;const fb=ac.createGain();fb.gain.value=.42;echo.connect(fb).connect(echo);fb.connect(out);
   nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}ac.resume?.()},
 music(){if(!ac||!mOn||!on||mode!=='play'){next=0;return}const t=ac.currentTime,al=zone===2;if(next<t)next=t+.05;while(next<t+.2){const s=pos%16,w=next-t,r=al?R2[(pos>>4)%4]:R1[(pos>>4)%8],A=al?A2:A1;
   if(al?s%8===0:s%4===0||s===10)o(hz(r),w,al?.9:.22,.5,'triangle',hz(r),mus);if(s%2===0)o(hz(r+12+A[(s>>1)%8]),w,al?.3:.16,.11,al?'sine':'square',undefined,mus);
   if(!al&&(pos>>7)&1&&[0,3,6,10,12].includes(s))o(hz(r+36+[7,4,2,0,4][[0,3,6,10,12].indexOf(s)]),w,.3,.13,'sawtooth',undefined,mus);next+=al?.17:.135;pos++}},
 set(a,m){on=a;mOn=m;if(out)out.gain.value=a?.55:0;if(mus)mus.gain.value=m?.28:0},get on(){return on},get mOn(){return mOn},
 tap(v){const t=ac?.currentTime||0;if(t-lastTap<.05)return;lastTap=t;z(0,.05,clamp(v/2600,.03,.3),2600)},
 /* 分解：玻璃般的音粒先疏後密、往上散開，底下一股氣流被吸走 */
 beamOut(){const S=[0,3,7,10,14,15,19,22];for(let i=0;i<30;i++){const t=.95*(1-(1-i/30)**1.7);soft(hz(S[i%8]+(i/30)*17+(i%3)*12-12),t,.16+.1*Math.random(),.055,hz(S[i%8]+(i/30)*17+(i%3)*12-10.5))}soft(110,0,1.15,.16,330,'triangle');z(.05,1.1,.12,500,'bandpass',5200,3)},
 /* 重組：音粒由高處收攏成和弦，最後「叮」一聲落定 */
 beamIn(){const S=[24,19,15,12,10,7,3,0];for(let i=0;i<24;i++)soft(hz(S[i%8]+20*(1-i/24)),i*.034,.2,.05,hz(S[i%8]+18*(1-i/24)));z(0,.85,.1,5600,'bandpass',420,3);soft(330,.05,.85,.15,110,'triangle');for(const n of[3,10,15,22]){o(hz(n),.9,.9,.13,'sine');o(hz(n),.9,.5,.07,'triangle',undefined,echo)}},
 warp(){z(0,1.1,.35,160,'lowpass',2600);soft(55,0,1.2,.35,165,'sawtooth')},gem(n){seq([12+n*2,19+n*2,24+n*2],.06,.16,'triangle')},
 flip(){z(0,.05,.5,900);o(150,0,.06,.3,'square',70)},bump(){o(520,0,.16,.35,'square',150);z(0,.06,.35,1800);o(1560,0,.25,.08,'sine')},sling(){o(300,0,.09,.3,'sawtooth',120);z(0,.05,.3,2400)},
 target(){o(880,0,.16,.25,'square',860)},drop(){z(0,.16,.45,3800,'bandpass',900);o(260,0,.12,.3,'triangle',90)},lane(){o(1180,0,.2,.2);o(1570,.06,.25,.16)},
 chime(){seq([3,7,10,15],.08)},win(){seq([3,3,10,7,10,15,19],.1,.18)},rank(){seq([3,7,10,15,10,15,19,22,27],.1,.18)},fail(){seq([3,0,-4,-9],.14,.18,'sawtooth')},over(){seq([10,7,3,0,-2,-9],.2,.16)},
 launch(){z(0,.5,.5,400,'bandpass',3200);o(80,0,.45,.4,'sawtooth',520)},drain(){o(330,0,.9,.28,'sawtooth',50)},
 ramp(){z(0,.7,.25,700,'bandpass',4200)},rampOk(){seq([15,19,22,27],.06,.15)},spin(){o(1900,0,.03,.14,'square',1500)},thud(){o(85,0,.15,.6,'sine',40);z(0,.1,.35,220,'lowpass')}}})();

/* ---------- 投影 ---------- */
const M=TABLE.m;
const P=(x,y,z=0)=>{const w=M[3][0]*x+M[3][1]*y+M[3][2]*z+M[3][3];return[((M[0][0]*x+M[0][1]*y+M[0][2]*z+M[0][3])/w+1)/2*VW,(1-(M[1][0]*x+M[1][1]*y+M[1][2]*z+M[1][3])/w)/2*VH,w]};
const SC=(x,y,z=0)=>P(x+1,y,z)[0]-P(x,y,z)[0];

/* ---------- 素材 ---------- */
const img={},cv=$('cv'),cx=cv.getContext('2d');let K=1,hmap=[];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function loadAll(){const N=['z1_base','z1_lit','z1_atlas','z1_height','z2_base','z2_lit','z2_atlas','z2_height'];let n=0;
 return Promise.all(N.map(k=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{n++;$('go').textContent=`載入檯面 ${Math.round(n/N.length*100)}%`;ok()};i.onerror=()=>no(new Error(k));i.src='./'+k+(k.endsWith('height')?'.png':'.webp');img[k]=i})))}
/* 燈：從「全亮」的渲染圖挖出每盞燈周圍，邊緣淡出 */
const LAMP=[];
function lamp(zn,key,x,y,r,c,z=2,glow=1){LAMP.push({zn,key,x,y,r,c,z,glow,v:0})}
function buildLamps(){
 const at=(k,l,c,r=34)=>l.forEach(([x,y])=>lamp(1,k,x,y,r,c));
 at('ramp',[[150,592]],'#35d8ff');at('hole',[[418,394]],'#a06aff');at('orbit',[[506,430]],'#ff5fcf');at('bank',[[464,492],[464,606]],'#ffb52e');at('bump',[[297,404]],'#5dff7a');
 for(let i=0;i<12;i++){const a=i/12*TAU-TAU/4;lamp(1,'st'+i,280+Math.cos(a)*86,645+Math.sin(a)*86,19,'#ffc23a')}
 for(let i=0;i<9;i++)lamp(1,'rk'+i,192+i*22,792+Math.sin(i/8*Math.PI)*16,15,['#45e2ff','#ffc23a','#ff4a4a'][i/3|0]);
 for(let i=0;i<5;i++)lamp(1,'mu'+i,213+i*42,462-Math.abs(i-2)*5,22,'#b56aff');
 [250,300,350].forEach((x,i)=>lamp(1,'ln'+i,x,170,21,'#dff2ff'));lamp(1,'kick',39,792,19,'#ff4a4a');lamp(1,'save',280,952,30,'#ffb52e');
 [594,627,660].forEach((y,i)=>lamp(1,'tg'+i,90,y,16,'#3cf5cf'));bumps.forEach((b,i)=>lamp(1,'bp'+i,b.x,b.y,42,b.c,34));
 lamp(1,'pad',438,322,30,'#9a6aff');lamp(1,'tower',438,278,30,'#9a6aff',26);lamp(1,'p1',108,238,32,'#9a8aff');lamp(1,'p2',300,70,32,'#9a8aff');
 lamp(2,'pad2',280,300,40,'#4dffe6');gems.forEach((k,i)=>lamp(2,'gm'+i,k.x,k.y,32,'#ff5fb4',18));
 const gi=[];for(let i=0;i<22;i++){const a=Math.PI*(i+.5)/22;gi.push([300+Math.cos(a)*293,300-Math.sin(a)*293])}
 for(let y=330;y<1000;y+=60)gi.push([y<560||y>710?8:24,y]);for(let y=330;y<1000;y+=60)gi.push([594,y]);gi.forEach(([x,y],i)=>lamp(1,'gi',x,y,13,i%2?'#ff6a5a':'#ffcf70',40,.8));
 for(const l of LAMP){const [X,Y]=P(l.x,l.y,l.z),s=SC(l.x,l.y,l.z),r=Math.ceil(l.r*s),c=mk(r*2,r*2),q=c.getContext('2d');l.X=X;l.Y=Y;l.s=r;q.drawImage(img[`z${l.zn}_lit`],X-r,Y-r,r*2,r*2,0,0,r*2,r*2);q.globalCompositeOperation='destination-in';const m=q.createRadialGradient(r,r,r*.55,r,r,r);m.addColorStop(0,'#000');m.addColorStop(1,'#0000');q.fillStyle=m;q.fillRect(0,0,r*2,r*2);l.im=c}
}
const glows={};function glow(c){if(glows[c])return glows[c];const k=mk(128,128),q=k.getContext('2d'),m=q.createRadialGradient(64,64,0,64,64,64);m.addColorStop(0,c);m.addColorStop(.25,c+'99');m.addColorStop(.6,c+'22');m.addColorStop(1,c+'00');q.fillStyle=m;q.fillRect(0,0,128,128);return glows[c]=k}
const shine=(c,X,Y,r,a)=>{cx.globalAlpha=clamp(a,0,1);cx.drawImage(glow(c),X-r,Y-r,r*2,r*2)};
function readHeights(){for(const z of[1,2]){const i=img[`z${z}_height`],c=mk(i.width,i.height),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(i,0,0);const d=q.getImageData(0,0,i.width,i.height).data,a=new Uint8Array(i.width*i.height);for(let k=0;k<a.length;k++)a[k]=d[k*4];hmap[z]={a,w:i.width,h:i.height,f:i.width/VW}}}
/* 依高度圖判斷檯面上哪些東西擋在球前面 */
const bb=mk(96,96),bq=bb.getContext('2d'),mb=mk(96,96),mq=mb.getContext('2d'),mi=mq.createImageData(96,96);
function drawBall(b){
 const [X,Y,w]=P(b.x,b.y,b.z),s=SC(b.x,b.y,b.z),r=R*s,A=TABLE.z1.ball,hm=hmap[zone],x0=Math.round(X)-48,y0=Math.round(Y)-48;
 if(b.z<20){const [sx,sy]=P(b.x+5,b.y+5,0);cx.globalAlpha=.62;cx.drawImage(glow('#000000'),sx-r*1.9,sy-r*1.55,r*3.8,r*3.1);cx.globalAlpha=1}
 const k=r/A.r,iw=A.w*k,draw=(q,dx,dy)=>q.drawImage(img.z1_atlas,A.x,A.y,A.w,A.h,X-iw/2-dx,Y-A.h*k/2-dy,iw,A.h*k);
 let any=0;const d=mi.data;
 for(let j=0;j<96;j++){const py=y0+j,vn=1-2*py/VH,den=M[1][1]-vn*M[3][1],row=Math.round(py*hm.f)*hm.w;
  for(let i=0;i<96;i++){const o=(j*96+i)*4+3;d[o]=0;const dx=i-48,dy=j-48;if(dx*dx+dy*dy>(r+3)*(r+3))continue;const h=hm.a[row+Math.round((x0+i)*hm.f)]/255*80;if(!(h>3))continue;
   const y=(vn*(M[3][2]*h+M[3][3])-M[1][2]*h-M[1][3])/den;if(M[3][1]*y+M[3][2]*h+M[3][3]<w-.035){d[o]=255;any=1}}}
 if(!any){draw(cx,0,0);return}
 mq.putImageData(mi,0,0);bq.clearRect(0,0,96,96);bq.globalCompositeOperation='source-over';draw(bq,x0,y0);bq.globalCompositeOperation='destination-out';bq.drawImage(mb,0,0);cx.drawImage(bb,x0,y0);
}
/* 傳送中的球：切成薄片錯位溶解，外面罩著六角光柱 */
function drawBeam(b){
 const q=b.tp;if(q.s===1||q.t<0)return;const k=q.s?1-clamp(q.t/T_IN,0,1):clamp(q.t/T_OUT,0,1),[X,Y]=P(b.x,b.y,R),s=SC(b.x,b.y),r=R*s,A=TABLE.z1.ball,env=Math.sin(Math.PI*clamp(q.t/(q.s?T_IN:T_OUT),0,1));
 cx.save();cx.globalCompositeOperation='lighter';
 const top=Y-r*(9+5*env),wd=r*(1.5+.5*env),m=cx.createLinearGradient(0,Y+r,0,top);m.addColorStop(0,`rgba(150,120,255,${.75*env})`);m.addColorStop(.35,`rgba(90,230,255,${.5*env})`);m.addColorStop(1,'rgba(90,230,255,0)');cx.fillStyle=m;cx.beginPath();cx.moveTo(X-wd,Y+r*.7);cx.lineTo(X+wd,Y+r*.7);cx.lineTo(X+wd*1.35,top);cx.lineTo(X-wd*1.35,top);cx.fill();
 shine('#8f7bff',X,Y,r*6,env*.9);shine('#7ff2ff',X,Y,r*3,env);cx.globalAlpha=1;
 for(let i=0;i<5;i++){const u=(time*1.5+i/5)%1,yy=Y+r*.6-u*r*9,rr=wd*(1+.3*u);cx.strokeStyle=`rgba(${i%2?'170,140,255':'120,240,255'},${env*(1-u)})`;cx.lineWidth=3.5*(1-u)+1;cx.beginPath();for(let j=0;j<=6;j++){const a=j/6*TAU+time*(i%2?2:-2);cx.lineTo(X+Math.cos(a)*rr,yy+Math.sin(a)*rr*.42)}cx.stroke()}
 cx.restore();
 const iw=A.w*r/A.r,n=14;for(let i=0;i<n;i++){const ph=Math.sin(i*12.9+time*26);if(k>.05&&Math.abs(ph)<k*1.05-.05)continue;const h=A.h/n;cx.globalAlpha=clamp(1.25-k,0,1);cx.drawImage(img.z1_atlas,A.x,A.y+i*h,A.w,h,X-iw/2+ph*k*r*1.6,Y-iw/2+i*iw/n-k*k*r*(1+i%3)*1.2,iw,iw/n+.6)}cx.globalAlpha=1;
 if(Math.random()<.75&&mode!=='pause')sparks.push({x:b.x+rnd(-14,14),y:b.y+rnd(-10,10),z:rnd(0,14),vx:rnd(-8,8),vy:0,vz:rnd(90,260),t:rnd(.4,.9),c:pick(['#9ff4ff','#b59aff','#ffffff']),g:0,hex:1});
}
const text=(t,X,Y,s,c,f=SANS,w=900)=>{cx.font=`${w} ${s}px ${f}`;cx.fillStyle=c;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(t,X,Y)};
const blit=(a,r,sx=0,sw=r.w,sy=0,sh=r.h)=>cx.drawImage(a,r.x+sx,r.y+sy,sw,sh,r.X+sx,r.Y+sy,sw,sh);

function lampState(l,s,bl,tgt){
 const k=l.key,i=+k.slice(2),menu=mode==='menu'||mode==='load';
 if(k==='gi'){const n=LAMP.indexOf(l);return show>0?(showK>1?Math.floor(time*16+n)%2:1):Math.floor(time*(zone===1?9:0)+n)%4===0?1:.12}
 if(show>0&&showK>2&&zone===1)return Math.sin(time*18-l.y*.02)>0?1:.1;
 if(menu)return Math.sin(time*3-l.y*.012+l.x*.004)>.35?1:0;
 if(k.startsWith('st'))return i<Math.floor(s.stamps/(8+s.rank*2)*12+.001)?1:0;
 if(k.startsWith('rk'))return i<s.rank?1:i===s.rank?(bl?1:.3):0;
 if(k.startsWith('mu'))return s.mult>=(i+1)*2?1:s.mult===(i+1)*2-1&&s.mult>1?.45:0;
 if(k.startsWith('ln'))return lanes[i].on?1:0;
 if(k.startsWith('tg'))return tgts[i].f>0?1:!s.m&&i===s.pick?+bl:0;
 if(k.startsWith('bp'))return bumps[i].f>0?1:.15+.12*s.lvl+(tgt==='bump'&&bl?.35:0);
 if(k.startsWith('gm'))return gems[i].got?0:.45+.35*Math.sin(time*4+i);
 if(k==='kick')return s.kick;if(k==='save')return s.save>0&&bl?1:0;if(k==='pad2')return s.open?(bl?1:.5):.15;
 if(k==='p1'||k==='p2')return .3+.25*Math.sin(time*2.4+(k==='p1'?0:2));
 if(k==='pad'||k==='tower')return s.lock?+bl:(!tgt||tgt==='hole'||tgt==='away')?.55+.45*Math.sin(time*6):.25;
 if(k==='hole')return(s.lock||!tgt||tgt==='hole'||tgt==='away')&&bl?1:0;
 if(k==='orbit')return(tgt==='orbit'||tgt==='spin')&&bl?1:0;
 return k===tgt&&bl?1:0;
}
function draw(dt){
 cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);cx.setTransform(K,0,0,K,0,0);if(shake>.3&&!calm)cx.translate(rnd(-shake,shake)*1.1,rnd(-shake,shake)*1.1);
 const s=g||(g=fresh()),T=TABLE['z'+zone],A=img[`z${zone}_atlas`],bl=Math.sin(time*9)>-.2,tgt=s.m?s.m.s[s.step][0]:null;
 cx.drawImage(img[`z${zone}_base`],0,0,VW,VH);
 const pulse=show>0?clamp(show,0,1)*(calm?.5:showK>1?.35+.45*Math.sin(time*15)**2:.5):.10+.06*Math.sin(time*1.7);
 cx.globalAlpha=pulse;cx.drawImage(img[`z${zone}_lit`],0,0,VW,VH);cx.globalAlpha=1;
 if(zone===1){drops.forEach(d=>{if(d.down){const a=P(503,d.y-23,30)[1],b=P(503,d.y+23,0)[1],r=T.drop,y=clamp(a-r.Y,0,r.h),e=clamp(b-r.Y,0,r.h);blit(A,r,0,r.w,y,e-y)}});
  const a=((SPIN.a%Math.PI)+Math.PI)%Math.PI;blit(A,T.spin[Math.round(a/Math.PI*6)%6]);blit(A,T.pl[Math.round(charge*4)])}
 else for(const k of gems)if(k.got){const a=P(k.x-27,k.y-27,55),b=P(k.x+27,k.y+27,0),r=T.cry,x=clamp(a[0]-r.X,0,r.w),y=clamp(a[1]-r.Y,0,r.h),e=clamp(b[0]-r.X,0,r.w),f=clamp(b[1]-r.Y,0,r.h);blit(A,r,x,e-x,y,f-y)}
 flips.forEach((f,i)=>{const r=T.flip[clamp(Math.round((.5-f.a)/1.02*7),0,7)],mid=P(280,880)[0]-r.X;i?blit(A,r,mid,r.w-mid):blit(A,r,0,mid)});
 for(const l of LAMP){if(l.zn!==zone)continue;const t=lampState(l,s,bl,tgt);l.v+=(t-l.v)*Math.min(1,dt*(t>l.v?30:9));if(l.v>.02){cx.globalAlpha=clamp(l.v,0,1);cx.drawImage(l.im,l.X-l.s,l.Y-l.s)}}
 cx.globalCompositeOperation='lighter';for(const l of LAMP)if(l.zn===zone&&l.v>.1)shine(l.c,l.X,l.Y,l.s*(l.key==='gi'?2:1.9),l.v*.5*l.glow);
 if(zone===1&&slings.some(q=>q.f>0))for(const q of slings)if(q.f>0){const c=P((q.p[0][0]+q.p[2][0])/2,770,18);shine('#ffb640',c[0],c[1],110,q.f*6)}
 cx.globalCompositeOperation='source-over';cx.globalAlpha=1;
 if(zone===1){const c=P(DIAL.x,DIAL.y),sx=SC(DIAL.x,DIAL.y),sy=(P(DIAL.x,DIAL.y+1)[1]-c[1]);cx.save();cx.translate(c[0],c[1]);cx.scale(sx,sy);cx.shadowColor='#46d8ff';cx.shadowBlur=14;text(String(s.rank+1),0,-10,54,'#d9f9ff',NUM,400);text(RANKS[s.rank],0,31,RANKS[s.rank].length>4?15:18,'#9befff');cx.restore();
  cx.save();cx.globalCompositeOperation='lighter';cx.translate(c[0],c[1]);cx.scale(sx,sy);cx.rotate(time*1.1);const m=cx.createConicGradient?cx.createConicGradient(0,0,0):null;if(m){m.addColorStop(0,'#3fe0ff00');m.addColorStop(.8,'#3fe0ff00');m.addColorStop(1,'#3fe0ff55');cx.fillStyle=m;cx.beginPath();cx.arc(0,0,52,0,TAU);cx.fill()}cx.restore()}
 if(zone===1){const c=P(HOLE.x,HOLE.y),r=17*SC(HOLE.x,HOLE.y);cx.save();cx.globalCompositeOperation='lighter';cx.translate(c[0],c[1]);cx.scale(1,.88);for(let i=0;i<3;i++){cx.rotate(time*(i%2?-1.7:2.3)+i);cx.strokeStyle=['#b79aff','#6ff0ff','#ffffff'][i];cx.globalAlpha=.7;cx.lineWidth=2.6;cx.beginPath();cx.arc(0,0,r*(1-i*.28),0,TAU*.6);cx.stroke()}cx.restore()}
 for(const r of rings){const [X,Y]=P(r.x,r.y,r.q?30:2),sc=SC(r.x,r.y),k=r.t/.5;cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=clamp(1-k,0,1);cx.strokeStyle=r.c;cx.lineWidth=9*(1-k)+1;cx.beginPath();cx.ellipse(X,Y,(28+k*62)*sc,(28+k*62)*sc*.88,0,0,TAU);cx.stroke();cx.restore()}
 balls.slice().sort((a,b)=>a.z-b.z||a.y-b.y).forEach(b=>{if(b.tp)drawBeam(b);else{trail(b);drawBall(b)}});
 cx.globalCompositeOperation='lighter';for(const p of sparks){const [X,Y]=P(p.x,p.y,Math.max(0,p.z));if(p.hex){const r=5;cx.globalAlpha=clamp(p.t*2.4,0,1);cx.fillStyle=p.c;cx.beginPath();for(let j=0;j<6;j++)cx.lineTo(X+Math.cos(j/6*TAU)*r,Y+Math.sin(j/6*TAU)*r);cx.fill()}shine(p.c,X,Y,p.hex?17:13,p.t*3)}
 if(flash>0){cx.globalAlpha=clamp(flash*1.1,0,.35);cx.fillStyle=zone===2?'#5affe0':'#8f9bff';cx.fillRect(0,0,VW,VH)}
 cx.globalCompositeOperation='source-over';
 for(const p of pops){cx.globalAlpha=clamp(2.6-p.t*3,0,1);const [X,Y]=P(p.x,p.y,p.z+p.t*70),z=36+14*Math.max(0,1-p.t*6);cx.font=`400 ${z}px ${NUM}`;cx.textAlign='center';cx.textBaseline='middle';cx.lineWidth=9;cx.lineJoin='round';cx.strokeStyle='#1a0730';cx.strokeText(p.s,X,Y);text(p.s,X,Y,z,'#ffe9a8',NUM,400)}cx.globalAlpha=1;
 if(zone===2&&s.awayT>0){const t=Math.ceil(s.awayT);cx.lineWidth=12;cx.strokeStyle='#04181c';cx.font=`400 84px ${NUM}`;const c=P(280,660);cx.globalAlpha=.9;cx.strokeText(t,c[0],c[1]);text(String(t),c[0],c[1],84,t<=10&&bl?'#ff6a5a':'#8ffff0',NUM,400);cx.globalAlpha=1}
 if(warp)drawWarp();
}
function trail(b){const v=Math.hypot(b.vx,b.vy);if(b.ramp||v<700)return;const n=6;cx.save();cx.globalCompositeOperation='lighter';for(let i=1;i<=n;i++){const [X,Y]=P(b.x-b.vx*i*.006,b.y-b.vy*i*.006,b.z);shine('#7fb8ff',X,Y,24-i*2,(v-700)/1000*(1-i/n)*.6)}cx.restore()}
/* 相位空間：切換檯面時的星光隧道 */
const ST=Array.from({length:150},()=>({a:rnd(0,TAU),r:rnd(.02,1),v:rnd(.6,1.6),c:pick(['#bfefff','#b59aff','#ffffff','#7ff2ff'])}));
function drawWarp(){const k=Math.sin(Math.PI*clamp(warp.t/1.3,0,1)),X=VW/2,Y=VH*.45;cx.save();cx.globalAlpha=clamp(k*2.2,0,1);cx.fillStyle='#07041c';cx.beginPath();cx.roundRect?.(40,20,VW-80,VH-20,60);cx.fill();cx.clip();cx.globalCompositeOperation='lighter';shine('#6a4cff',X,Y,760,k);shine('#5ff0ff',X,Y,300,k);cx.globalAlpha=k;
 for(const s of ST){const r=((s.r+warp.t*s.v)%1)**2*1100,l=r*.22+4;cx.strokeStyle=s.c;cx.lineWidth=1+r/180;cx.beginPath();cx.moveTo(X+Math.cos(s.a)*r,Y+Math.sin(s.a)*r);cx.lineTo(X+Math.cos(s.a)*(r+l),Y+Math.sin(s.a)*(r+l));cx.stroke()}
 for(let i=0;i<7;i++){const r=((i/7+warp.t*.9)%1)**2*900;cx.strokeStyle=i%2?'#8f7bff':'#6ff0ff';cx.lineWidth=3+r/90;cx.globalAlpha=k*(1-r/900);cx.beginPath();for(let j=0;j<=6;j++){const a=j/6*TAU+warp.t*1.5+i*.2;cx.lineTo(X+Math.cos(a)*r,Y+Math.sin(a)*r)}cx.stroke()}
 cx.restore()}

/* ---------- 介面 ---------- */
const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};
function hud(){const s=g;if(!s)return;put($('score'),s.score.toLocaleString());put($('sb'),String(Math.min(3,s.ball))+(s.extra?`+${s.extra}`:''));put($('sm'),'×'+s.mult);put($('sr'),RANKS[s.rank]);
 if(mode==='menu'||mode==='load')return;
 let a,b,f=0;if(zone===2){a=s.open?'返回中央傳送點！':'異星地表：收集晶體';b=`晶體 ${gems.filter(k=>k.got).length}/5`;f=s.awayT/45*100}else if(s.m){const q=s.m.s[s.step];a=`任務「${s.m.n}」`;b=`${VERB[q[0]]} ${s.cnt}/${q[1]}`;f=s.fuel}else{a=`待命：「${offer(s.pick).n}」`;b='把球送進傳送台接令'}
 if(s.tilted){a='TILT';b='等球落下'}put($('msg'),noteT>0?note:a);put($('step'),b);$('fuel').firstElementChild.style.width=clamp(f,0,100)+'%';
 const r=mode==='play'&&(inLane()||charging);put($('fire').lastElementChild,r?'按住發射':'推檯');$('fire').firstElementChild.style.width=charge*100+'%'}
let last=0,slow=0;
function frame(t){const dt=last?Math.min(.034,(t-last)/1000):0;last=t;
 if(mode!=='pause'){tick(dt);shake*=Math.exp(-dt*12);for(const k of[...bumps,...tgts,...slings])if(k.f>0)k.f-=dt;pops=pops.filter(p=>(p.t+=dt)<.85);rings=rings.filter(p=>(p.t+=dt)<.5);sparks=sparks.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.g)p.vz-=700*dt;return(p.t-=dt)>0})}
 draw(dt);hud();snd.music();requestAnimationFrame(frame)}
function size(){const s=$('stage');if(innerWidth<=760){const h=innerHeight-$('panel').offsetHeight-$('pad').offsetHeight-36,w=Math.min(innerWidth-8,h*VW/VH);s.style.width=w+'px';s.style.height=w*VH/VW+'px';($('pad').contains($('fire')))||$('pad').insertBefore($('fire'),$('pr'))}else{s.style.width=s.style.height='';$('panel').contains($('fire'))||$('panel').append($('fire'))}
 const r=s.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);cv.width=clamp(Math.round(r.width*d),1,VW);cv.height=Math.round(cv.width*VH/VW);K=cv.width/VW}
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(size,80)});
/* 操作 */
const ptr=new Map,sync=()=>{const v=[...ptr.values()];flip(0,v.includes(0)?1:0);flip(1,v.includes(1)?1:0)};let firePtr=null;
const press=(e,i)=>{e.preventDefault();snd.init();ptr.set(e.pointerId,i);sync()};
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect();press(e,e.clientX-r.left<r.width*.47?0:1)});
$('pl').addEventListener('pointerdown',e=>press(e,0));$('pr').addEventListener('pointerdown',e=>press(e,1));
for(const k of['pointerup','pointercancel'])addEventListener(k,e=>{if(ptr.delete(e.pointerId))sync();if(e.pointerId===firePtr){firePtr=null;fire()}});
$('fire').addEventListener('pointerdown',e=>{e.preventDefault();snd.init();if(mode!=='play')return;if(inLane()){firePtr=e.pointerId;hold()}else nudge()});
$('cab').addEventListener('contextmenu',e=>e.preventDefault());
const KEYS={KeyZ:'l',ArrowLeft:'l',Slash:'r',ArrowRight:'r',Space:'p',ArrowDown:'p',KeyX:'n',ArrowUp:'n',Period:'n'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='KeyP'||e.code==='Escape')return e.repeat||pause();if(e.code==='KeyM')return e.repeat||$('sndB').click();
 const k=KEYS[e.code];if(!k||mode!=='play'&&mode!=='between')return;e.preventDefault();if(e.repeat)return;if(k==='l')flip(0,1);if(k==='r')flip(1,1);if(k==='p')hold();if(k==='n')nudge(e.code==='KeyX'?1:e.code==='Period'?-1:0)});
addEventListener('keyup',e=>{const k=KEYS[e.code];if(k==='l')flip(0,0);if(k==='r')flip(1,0);if(k==='p'){fire();if(mode==='play')e.preventDefault()}});
const tap=(id,f)=>$(id).addEventListener('click',e=>{f(e.currentTarget);e.currentTarget.blur()});
tap('go',start);tap('pauseB',pause);tap('nudgeB',()=>nudge());tap('sndB',b=>{snd.set(!snd.on,snd.mOn);b.setAttribute('aria-pressed',snd.on)});tap('musB',b=>{snd.set(snd.on,!snd.mOn);b.setAttribute('aria-pressed',snd.mOn)});
addEventListener('blur',()=>{if(mode==='play')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&(mode==='play'||mode==='between'))pause()});
/* 更新版本時保留進度 */
const hot=window.claude?.hot;hot?.snapshot?.(()=>g&&(mode==='play'||mode==='pause'||mode==='between')?{g:{...g,awayT:0,open:0}}:{});
const boot=d=>{if(mode==='menu'&&d?.g&&typeof d.g.score==='number'&&d.g.score){g={...fresh(),...d.g};balls=[];zone=1;toLane();mode='play';pause()}};
showTop();size();
loadAll().then(()=>{buildLamps();readHeights();mode='menu';$('go').disabled=false;card('星艦曙光號',INTRO,'登艦出航');size();requestAnimationFrame(frame);if(hot?.ready)hot.ready(boot);else boot(hot?.data)},e=>{$('cp').textContent='檯面圖片沒有載入完成，請重新整理。'+e.message});
}
