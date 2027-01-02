/* 蝕星突擊: a side-scrolling shooter in the spirit of late-80s arcades.
   Fixed 60 Hz step, units: 224 high, W wide. Terrain lives in a layer that scrolls by (cx,cy). */
(()=>{
const R=window.Render,S=window.Snd,$=i=>document.getElementById(i),cv=$('cv'),cab=$('cab'),ov=$('ov');
const H=224,PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),hyp=Math.hypot;
let W=300,rsMax=3;
const save=Object.assign({hi:0,un:1,df:1,mute:0},(()=>{try{return JSON.parse(localStorage.getItem('shishi')||'{}')}catch(e){return{}}})());
const keep=()=>{try{localStorage.setItem('shishi',JSON.stringify(save))}catch(e){}};

/* ---------- stages ---------- */
const ST=[,
{n:'環站殘骸',d:'失聯的軌道環站，蝕群從這裡登陸',b:'閘門獸',m:'stage1',v:42,stars:1,deep:[.010,.018,.050],mid:[.07,.10,.24],lit:[.42,.22,.30],gain:[1.04,1.02,1],lift:[.004,.006,.014],vig:.30,ter:[.92,.94,1],wall:[.16,.20,.30],planet:1},
{n:'血色巢洞',d:'隕石內部已被血肉填滿',b:'血核',m:'stage2',v:42,stars:0,deep:[.04,.006,.012],mid:[.12,.02,.04],lit:[.4,.1,.1],gain:[1.06,1,.98],lift:[.014,.002,.006],vig:.42,ter:[.98,.94,.92],wall:[.34,.27,.30]},
{n:'巨艦鯨骨',d:'沿著艦腹前進，繞過艦尾，再從甲板殺回艦橋',b:'鯨骨艦橋',m:'stage3',v:0,stars:1.2,deep:[.008,.022,.034],mid:[.03,.16,.20],lit:[.18,.44,.40],gain:[1,1.03,1.03],lift:[.002,.008,.012],vig:.30,ter:[1,1,1],wall:0},
{n:'結晶礦脈',d:'會折射光束的礦洞，小心交叉火線',b:'三稜',m:'stage4',v:44,stars:.3,deep:[.008,.014,.05],mid:[.04,.08,.22],lit:[.1,.4,.6],gain:[1,1.02,1.06],lift:[.002,.006,.016],vig:.40,ter:[.9,.92,1],wall:[.20,.22,.36]},
{n:'蛇廊',d:'巨蟲鑿出的長廊，牠們還在裡面',b:'環殼',m:'stage5',v:45,stars:0,deep:[.012,.024,.010],mid:[.04,.08,.03],lit:[.2,.4,.1],gain:[1.02,1.05,.97],lift:[.004,.010,.004],vig:.42,ter:[1,1,.94],wall:[.34,.38,.35]},
{n:'蝕核',d:'一切的源頭，摧毀它',b:'蝕星之眼',m:'stage6',v:45,stars:0,deep:[.03,.008,.05],mid:[.10,.03,.16],lit:[.4,.1,.5],gain:[1.04,.99,1.06],lift:[.010,.002,.016],vig:.42,ter:[1,.96,1],wall:[.34,.28,.40]}];
const LAST=6,DF=[{n:'輕鬆',d:'護盾可擋 2 次，碰到地形只會被推開',sh:2,bs:.78,fr:1.45},{n:'標準',d:'護盾可擋 1 次，撞上地形會受損',sh:1,bs:1,fr:1},{n:'硬派',d:'一擊即毀，從檢查點重來',sh:0,bs:1.12,fr:.84}];

/* ---------- state ---------- */
let state='title',stage=1,T=0,stT=0,score=0,lives=3,df=DF[1],map=null,cells=null,cx=0,cy=0,pcx=0,pcy=0,scroll=0,ev=[],evi=0,cp=0,path=null,
 p,pod,shots=[],eb=[],foes=[],items=[],fx=[],parts=[],deb=[],beams=[],shocks=[],boss=null,shake=0,flash=0,ab=0,stop=0,kills=0,total=0,dead=0,drops=0,bossT=-1,outro=-1,chain=0,chT=0,best=0,miss=0,nextUp=60000,credits=3,rng=1,slowT=0,halt=null,midN=0,wrecks=[],fgA=0,demo=0,idle=0,end=null;
const mult=()=>1+Math.min(7,chain/8|0);
const sr=()=>{rng=(rng*16807)%2147483647;return(rng&0xffffff)/0x1000000};
const solid=(x,y)=>{if(!map)return false;const i=(x+cx)/4|0,j=(y+cy)/4|0;if(x+cx<0||y+cy<0||i>=map.cw||j>=map.ch)return false;const k=j*map.cw+i;return(cells[k>>3]>>(7-(k&7))&1)===1};
/* surface below / above a free point, in screen units; null when there is none */
function down(x,y=112){let n=0;while(y<H&&solid(x,y)&&n++<60)y+=4;while(y<H){if(solid(x,y))return Math.floor((y+cy)/4)*4-cy;y+=4}return null}
function up(x,y=112){let n=0;while(y>0&&solid(x,y)&&n++<60)y-=4;while(y>0){if(solid(x,y))return Math.floor((y+cy)/4)*4+4-cy;y-=4}return null}
const sfx=(k,x,v,g)=>S.sfx(k,x===undefined?undefined:x/W*240,v,g);

/* ---------- effects ---------- */
function boom(x,y,d,o={}){fx.push({x,y,d,t:-(o.dl||0),l:o.l||(.5+d/130),v:rnd()<.5?0:1,r:rnd(6.28),g:o.g?1:0});
 if(!o.q){const n=Math.min(16,d/4|0);for(let i=0;i<n;i++){const a=rnd(6.28),v=rnd(20,60+d*1.8);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,l:rnd(.25,.7),s:rnd(.6,1.5),c:[1,rnd(.55,.9),.3]})}
  const m=Math.min(9,d/9|0);for(let i=0;i<m;i++){const a=rnd(6.28),v=rnd(15,40+d);deb.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:rnd(6.28),w:rnd(-9,9),k:o.k===undefined?rnd(5)|0:o.k,t:0,l:rnd(.6,1.4),s:rnd(.4,1.1)})}}
 if(d>40&&!o.k2){for(let i=0;i<(d>80?5:3);i++){const a=rnd(6.28),q=d*rnd(.25,.5);fx.push({x:x+Math.cos(a)*q,y:y+Math.sin(a)*q,d:d*rnd(.4,.65),t:-(o.dl||0)-rnd(.04,.28),l:rnd(.45,.8),v:rnd()<.5?0:1,r:rnd(6.28),g:0})}fx.push({x,y,d:d*1.5,t:-(o.dl||0),l:.16,fl:1,r:rnd(6)})}
 if(d>46){shocks.push([x,y,4,Math.min(7,d/16)]);shake=Math.max(shake,Math.min(8,d/18))}}
const spark=(x,y,c,n=4,v=90)=>{for(let i=0;i<n;i++){const a=rnd(6.28),q=rnd(v*.3,v);parts.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,t:0,l:rnd(.1,.3),s:rnd(.4,1),c})}};
const BL=[.45,.85,1],OR=[1,.6,.25],WH=[1,1,1],RD=[1,.3,.25],GR=[.5,1,.3],VI=[.8,.35,1],CY=[.35,.95,1],YE=[1,.85,.35];

/* ---------- player ---------- */
function newShip(){p={x:-20,y:112,vx:0,vy:0,bank:0,inv:3,sh:df.sh,chg:0,spd:p?Math.max(0,p.spd):0,mis:p?p.mis:0,bits:0,ft:0,mt:0,lt:0,in:1,tr:[]}}
function launch(){if(!pod||state!='play'||dead>0||outro>=0)return;if(pod.st=='front'||pod.st=='rear'){const d=pod.st=='front'?1:-1;pod.st='fly';pod.vx=d*300;pod.t=0;sfx('launch',p.x,.7)}else{pod.st='come';sfx('recall',p.x,.55)}}
let hold=false;
function charge(b){if(b==hold)return;hold=b;if(!b&&p&&p.chg>.35&&state=='play'&&dead<=0)wave();if(!b){if(p)p.chg=0;S.engine(null)}}
function wave(){const lv=p.chg>=1.8?3:p.chg>=1?2:1,nose=pod&&pod.st=='front'?28:18;shots.push({k:'wave',lv,x:p.x+nose,y:p.y+1,vx:lv==3?520:470,vy:0,d:[0,14,32,80][lv],r:[0,7,13,27][lv],hit:new Set,t:0});sfx('wave'+lv,p.x,lv==3?1:.7);if(lv==3){shocks.push([p.x+nose,p.y,3,5]);shake=Math.max(shake,4);flash=Math.max(flash,.12);ab=1}p.chg=0;if(lv==3)buzz(35)}
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
function hurtMe(why){if(p.inv>0||dead>0||outro>=0||state!='play'||demo)return;miss++;chain=0;buzz(60);if(p.sh>0){p.sh--;p.inv=2;flash=.25;shake=5;ab=1;shocks.push([p.x,p.y,3,5]);spark(p.x,p.y,BL,18,160);sfx('hurt',p.x);hud();return}
 boom(p.x,p.y,66);boom(p.x-6,p.y+4,40,{dl:.12});boom(p.x+8,p.y-5,36,{dl:.2});sfx('boom2',p.x);flash=.35;ab=1.5;stop=.12;lives--;dead=1.5;p.chg=0;S.engine(null);if(pod){pod.st='fly';pod.vx=0}hud()}
function respawn(){if(lives<0){askContinue();return}const lv=pod?pod.lv-1:0,col=pod&&pod.col;if(df.sh==0){p.spd=Math.max(0,p.spd-1);p.mis=0;const q=pod?{lv:Math.max(2,lv),col}:null;begin(stage,cp);if(q)pod=mkPod(q.lv,q.col)}else{p.spd=Math.max(0,p.spd-1);p.mis=Math.max(0,p.mis-1);if(pod)pod.lv=Math.max(Math.min(2,pod.lv),lv);newShip();eb=eb.filter(b=>b.x>W*.55)}hud()}
const mkPod=(lv,col='b')=>({x:-30,y:60,vx:0,st:'come',lv,col,t:0,ft:0,f:0});
function stepMe(dt){if(dead>0){dead-=dt;if(dead<=0)respawn();return}
 p.inv-=dt;const sp=92+p.spd*26;let ax=0,ay=0;
 if(outro>=0){p.x+=(outro>1?60+(outro-1)*260:0)*dt;if(outro<1){p.y+=(112-p.y)*dt*2}}
 else if(p.in){p.x+=90*dt;if(p.x>W*.2)p.in=0;mv.x=mv.y=0}
 else{const k=keys();ax=k[0]*sp*dt;ay=k[1]*sp*dt;if(mv.x||mv.y){const m=hyp(mv.x,mv.y),q=Math.min(1,sp*1.9*dt/m);ax+=mv.x*q;ay+=mv.y*q;mv.x*=1-q;mv.y*=1-q;if(Math.abs(mv.x)+Math.abs(mv.y)<.05)mv.x=mv.y=0}
  p.x=clamp(p.x+ax,14,W-16);p.y=clamp(p.y+ay,7,H-7)}
 p.bank+=(clamp(ay/dt/70,-1,1)-p.bank)*Math.min(1,dt*9);
 /* terrain */
 const hitT=()=>solid(p.x+14,p.y+1)||solid(p.x-11,p.y)||solid(p.x,p.y-4)||solid(p.x+2,p.y+5);
 if(outro<0&&!p.in&&hitT()){if(df===DF[0]){let ok=0;for(let d=1;d<=24&&!ok;d++)for(const[qx,qy]of[[0,-1],[0,1],[-1,0]]){const ox=p.x,oy=p.y;p.x=ox+qx*d;p.y=oy+qy*d;if(!hitT()&&p.y>6&&p.y<H-6&&p.x>10){ok=1;break}p.x=ox;p.y=oy}if(!ok||p.x<11)hurtMe()}else{if(p.inv<=0)hurtMe()}if(rnd()<.3)spark(p.x+8,p.y+3,OR,2)}
 /* charge and fire */
 if(hold&&outro<0){const a=p.chg;p.chg=Math.min(2,p.chg+dt);if(p.chg>.15)S.engine('chg',.7+p.chg*.5,.10+p.chg*.05);if(a<1&&p.chg>=1||a<1.8&&p.chg>=1.8)sfx('ready',p.x,a<1?.35:.6);if(rnd()<p.chg*.5){const a=rnd(6.28),d=rnd(14,26);const X=nose(),Y=p.y+1;parts.push({x:X+Math.cos(a)*d,y:Y+Math.sin(a)*d,vx:-Math.cos(a)*d*4,vy:-Math.sin(a)*d*4,t:0,l:.24,s:.8,c:CY})}}
 const fire=!hold&&outro<0&&!p.in;p.ft-=dt;p.mt-=dt;p.lt-=dt;
 if(fire&&p.ft<=0){p.ft=.135;shots.push({k:'sN',x:p.x+18,y:p.y+3,vx:430,vy:0,d:1,r:2});sfx('shot',p.x,.20,.03)}
 if(fire&&p.mis&&p.mt<=0){p.mt=p.mis>1?.75:1.1;for(const s of[-1,1])shots.push({k:'mis',x:p.x-2,y:p.y+s*6,vx:60,vy:s*70,d:3,r:3,t:0,tg:null});sfx('missile',p.x,.28)}
 if(p.bits){for(let i=0;i<p.bits;i++){const b=bitPos(i);for(const q of eb)if(!q.x0&&hyp(q.x-b[0],q.y-b[1])<7+q.r){q.dead=1;spark(q.x,q.y,BL,3)}for(const f of foes)if(!f.inv&&near(f,b[0],b[1],5))hurt(f,18*dt,b[0],b[1],1)}}
 /* the pod */
 if(pod)stepPod(dt,fire)}
const nose=()=>p.x+(pod&&pod.st=='front'?30:19),bitPos=i=>[p.x-4+Math.sin(T*3+i*3)*3,p.y+(i?25:-25)];
const podHit=(x,y)=>solid(x+8,y)||solid(x-8,y)||solid(x,y+8)||solid(x,y-8)||solid(x,y);
function stepPod(dt,fire){const q=pod;q.f=(q.f+dt*(q.st=='fly'?16:9))%8;q.t+=dt;q.ft-=dt;const a=q.st;
 if(a=='front'||a=='rear'){q.x=p.x+(a=='front'?21:-22);q.y=p.y+1;
  if(fire&&q.ft<=0)laser(a=='front'?1:-1)}
 else if(a=='fly'){
  if(q.vx){let n=Math.ceil(Math.abs(q.vx)*dt/2);const d=q.vx*dt/n;while(n--){const x=q.x+d;if(x>W-24||x<22||podHit(x,q.y)){q.vx=0;q.bl=0;break}q.x=x}}
  else if(podHit(q.x,q.y)){let b=null,bd=1e9;for(let r=4;r<=72&&!b;r+=4)for(let k=0;k<16;k++){const x=q.x+Math.cos(k*PI/8)*r,y=q.y+Math.sin(k*PI/8)*r;if(x<20||x>W-20||y<12||y>H-12||podHit(x,y))continue;const c=Math.abs(y-p.y)+Math.abs(x-q.x)*.4;if(c<bd){bd=c;b=[x,y]}}
   if(b){const l=hyp(b[0]-q.x,b[1]-q.y)||1,v=Math.min(l,190*dt);q.x+=(b[0]-q.x)/l*v;q.y+=(b[1]-q.y)/l*v}q.bl=(q.bl||0)+dt}
  else{const ty=clamp(p.y,14,H-14),d=clamp(ty-q.y,-64*dt,64*dt);if(Math.abs(d)<.01)q.bl=0;else if(!podHit(q.x,q.y+d)){q.y+=d;q.bl=Math.max(0,(q.bl||0)-dt)}else{const g=Math.sign(p.x-q.x)*70*dt;if(Math.abs(p.x-q.x)>24&&!podHit(q.x+g,q.y))q.x+=g;q.bl=(q.bl||0)+dt*(Math.abs(ty-q.y)>18?1:0)}}
  if(!q.vx&&q.bl>1.6&&dead<=0){q.st='come';q.t=0;q.bl=0;sfx('recall',q.x,.55);hud();return}
  if(fire&&q.ft<=0){q.ft=.16;const n=q.lv;const A=n==1?[0]:n==2?[-.32,.32]:[-.5,0,.5];for(const r of A)shots.push({k:'sP',x:q.x+6,y:q.y,vx:Math.cos(r)*400,vy:Math.sin(r)*400,d:n==1?1.3:1.1,r:2})}}
 else{const dx=p.x-q.x,dy=p.y+1-q.y,d=hyp(dx,dy),v=Math.min(d,(240+q.t*80)*dt);q.x+=dx/d*v||0;q.y+=dy/d*v||0;if(d<20){q.st=dx<=0?'front':'rear';q.t=0;sfx('dock',p.x,.6);spark(q.x,q.y,CY,8);hud()}else q.t+=dt}
 /* it blocks fire and grinds whatever it touches */
 for(const b of eb)if(!b.x0&&hyp(b.x-q.x,b.y-q.y)<9+q.lv+b.r){b.dead=1;spark(b.x,b.y,CY,3);sfx('block',q.x,.2)}
 for(const f of foes)if(near(f,q.x,q.y,8+q.lv)){if(f.inv){continue}hurt(f,(26+q.lv*9)*dt,q.x,q.y,1);if(rnd()<.35)spark((q.x+f.x)/2,(q.y+f.y)/2,CY,2)}}
function laser(s){const q=pod,l=q.lv,y=q.y,x=solid(q.x+s*9,y)?p.x+s*6:q.x+s*9;
 if(q.col=='b'){q.ft=.30-.02*l;const n=l==1?[-.62,.62]:[-.72,0,.72];for(const a of n)shots.push({k:'ref',x,y,vx:Math.cos(a)*s*330,vy:Math.sin(a)*330,d:.9+.45*l,r:2.5,n:3+l,tr:[[x,y]],t:0,hit:new Set});sfx('ref',p.x,.3)}
 else if(q.col=='r'){q.ft=.085;q.ph=(q.ph||0)+.55;for(const k of[0,PI])shots.push({k:'hel',x,y,y0:y,ph:q.ph+k,am:9+l*3.5,vx:s*380,vy:0,d:.62+.30*l,r:3,t:0});sfx('hel',p.x,.16,.08)}
 else{q.ft=.36-.03*l;for(const k of[-1,1])shots.push({k:'arc',x,y,vx:s*120,vy:k*260,sd:k,s,d:1.5+.7*l,r:5,t:0,st:0,hit:{}});sfx('arc',p.x,.26)}}

/* ---------- foes ---------- */
const near=(f,x,y,r=0)=>f.at?f.at(x,y,r):Math.abs(x-f.x)<f.w+r&&Math.abs(y-f.y)<f.h+r;
function hurt(f,d,x,y,quiet){if(f.hp<=0)return;if(f.inv){if(!quiet){spark(x,y,WH,2,70);sfx('ping',x,.16,.07)}return}f.hp-=d;f.fl=.07;if(!quiet&&rnd()<.5)sfx('hit',x,.22,.05);if(f.hp<=0)kill(f)}
function gain(n){score+=n;if(score>=nextUp&&!demo&&state=='play'){nextUp+=nextUp<100000?140000:300000;lives++;sfx('extend',undefined,.9);toast('殘機 +1')}}
function link(n=1){const m=mult();chain+=n;chT=2.6;best=Math.max(best,chain);if(mult()>m){sfx('ready',undefined,.5);toast(`得分 ${mult()} 倍`)}}
function kill(f){f.dead=1;gain((f.sc||100)*mult());if(f.cnt){kills++;link()}const no=f.mid?14:f.sc>=800?6:f.cnt&&f.sc>=200?2:f.cnt?1:0;for(let i=0;i<no;i++)items.push({k:'ore',x:f.x+rnd(-6,6),y:f.y+rnd(-6,6),vx:rnd(-50,40),vy:rnd(-60,60),t:rnd(1)});if(f.k=='tur'||f.k=='hatch')wrecks.push({k:f.k,x:f.x,y:f.y,c:f.c,t:0});if(f.mid)midDown(f);const d=f.ex||30;if(f.onDie){f.onDie(f);return}boom(f.x,f.y,d,{k:f.bio?2+(rnd(2)|0):undefined});sfx(d>70?'boom2':d>36?'boom1':'boom0',f.x,d>36?.8:.5);
 if(f.drop)items.push(f.drop=='gem'?{k:'gem',x:f.x,y:f.y,t:rnd(3)|0,c:0}:{k:f.drop,x:f.x,y:f.y,t:0})}
function shoot(x,y,a,v,k='eb',o){if(x<8||x>W+6||solid(x,y))return;/* slower fire on narrow screens, where it has less way to go */v*=df.bs*clamp(.78+(W-250)/150*.22,.78,1);eb.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,k,r:k=='eB'?4:2.6,t:0,...o})}
const aim=(x,y)=>Math.atan2(p.y-y,p.x-x);
const fanAt=(x,y,a,n,w,v,k)=>{for(let i=0;i<n;i++)shoot(x,y,a+(n>1?(i/(n-1)-.5)*w:0),v,k)};
function ring(x,y,n,v,k,a=0){for(let i=0;i<n;i++)shoot(x,y,a+i/n*2*PI,v,k)}
const add=f=>{f.t=f.t||0;f.fl=0;f.max=f.hp;f.ft=f.ft===undefined?rnd(.8,1.8)*df.fr:f.ft;foes.push(f);if(f.cnt)total++;return f};
const beam=(x,y,a,o)=>{const b={x,y,a,l:600,w:8,t:0,warn:.8,dur:.45,c:RD,...o};beams.push(b);sfx('aim',x,.3);return b};
const hpm=()=>1+stage*.10;
const steer=(f,dt)=>{if(solid(f.x-14,f.y-11))f.y+=55*dt;if(solid(f.x-14,f.y+11))f.y-=55*dt};
const SP={
 gnat(y,n=5,am=16,back){for(let i=0;i<n;i++)add({k:'gnat',x:back?-14-i*20:W+14+i*20,y,y0:y,i,am,w:8,h:6,hp:1,sc:100,cnt:1,ex:26,bio:1,back,up(f,dt){f.x+=(back?74:-82)*dt;steer(f,dt);f.y+=Math.cos(f.t*3.1+i*.1)*am*2.2*dt;if(f.ft<0&&f.x>40&&f.x<W&&stage>1){f.ft=rnd(2,3.5)*df.fr;if(rnd()<.35+stage*.05)shoot(f.x,f.y,aim(f.x,f.y),84)}}})},
 disc(y,sd=1){add({k:'disc',x:W+14,y,w:9,h:6,hp:4*hpm(),sc:200,cnt:1,ex:34,up(f,dt){const tx=W*.66+Math.sin(y)*26;if(f.t<5){f.x+=(tx-f.x)*dt*1.9;f.y+=Math.sin(f.t*2.2)*sd*20*dt;steer(f,dt)}else f.x-=110*dt;if(f.ft<0&&f.t>1){f.ft=1.7*df.fr;fanAt(f.x-6,f.y,aim(f.x,f.y),stage>3?3:1,.5,92);sfx('eshot',f.x,.3)}}})},
 walk(lx){const x=lx-cx,y=down(x);if(y===null)return;add({k:'walker',g:1,x,y:y-13,w:9,h:10,hp:5*hpm(),sc:250,cnt:1,ex:36,bio:1,up(f,dt){const d=Math.sin(f.t*.8+lx)>0?-16:10,nx=f.x+d*dt,g=down(nx,f.y);if(g!==null&&Math.abs(g-13-f.y)<7){f.x=nx;f.y+=(g-13-f.y)*Math.min(1,dt*10);f.wk=(f.wk||0)+Math.abs(d)*dt*.35}if(f.ft<0&&f.x<W-4){f.ft=2*df.fr;const a=aim(f.x-9,f.y+2);shoot(f.x-9,f.y,a,88);sfx('eshot',f.x,.3)}}})},
 tur(lx,c){const x=lx-cx,y=c?up(x):down(x);if(y===null)return;tur(x,c?y+6:y-6,c)},
 car(y,d){add({k:'carrier',x:W+22,y,w:15,h:9,hp:6,sc:300,cnt:1,ex:44,drop:d||nextDrop(),up(f,dt){f.x-=34*dt;f.y+=Math.sin(f.t*1.6)*9*dt;steer(f,dt)}})},
 gun(y){add({k:'gunship',x:W+36,y,w:25,h:11,hp:66*hpm(),sc:1500,cnt:1,ex:84,up(f,dt){if(f.t<16){f.x+=(W-52-f.x)*dt*1.3;f.lk=(f.lk||0)-dt;if(f.lk<0)f.y+=clamp(p.y-f.y,-1,1)*13*dt;steer(f,dt)}else f.x-=90*dt;if(f.ft<0&&f.t>1.2){f.n=(f.n||0)+1;if(f.n%3){f.ft=.8*df.fr;fanAt(f.x-26,f.y+6,aim(f.x-26,f.y+6),stage>3?5:3,.62,96);sfx('eshot',f.x,.45)}else{f.ft=1.7*df.fr;f.lk=1.3;beam(f.x-26,f.y+6,PI,{w:9,f,ox:-26,oy:6});}}if(f.hp<f.max*.5&&rnd()<dt*9)fx.push({x:f.x+rnd(-14,16),y:f.y-6,d:16,t:0,l:.5,v:0,r:rnd(6)})}})},
 worm(y,n=9,sd=1){const a=18,w={h:[],n};const head=add({k:'whead',x:W+18,y,y0:y,w:11,h:10,hp:20*hpm(),sc:1000,cnt:1,ex:50,bio:1,z:1,tr:[],ang:PI,up(f,dt){const v=66,wv=Math.cos(f.t*1.5)*sd*.95;let ta=PI+wv*(f.x>p.x?1:.6);if(solid(f.x-22,f.y-12))ta=PI-.9;if(solid(f.x-22,f.y+12))ta=PI+.9;if(f.y<24)ta=PI-.7;if(f.y>H-24)ta=PI+.7;f.ang+=clamp(ta-f.ang,-2.4*dt,2.4*dt);f.x+=Math.cos(f.ang)*v*dt;f.y+=Math.sin(f.ang)*v*dt;f.tr.unshift([f.x,f.y]);if(f.tr.length>n*13+20)f.tr.pop();if(f.ft<0&&f.x<W&&f.x>p.x+20){f.ft=2.3*df.fr;fanAt(f.x-12,f.y,aim(f.x,f.y),3,.4,90,'eG');sfx('eshot',f.x,.4)}},onDie(f){boom(f.x,f.y,50,{k:2});sfx('boom1',f.x,.8);w.h.forEach((s,i)=>{if(!s.dead){s.hp=0;s.dead=1;score+=50;boom(s.x,s.y,34,{dl:i*.06,k:2})}})}});
  for(let i=0;i<n;i++)w.h.push(add({k:'wseg',x:W+40,y,w:8,h:8,hp:7*hpm(),sc:80,ex:30,bio:1,s:1-i*.045,up(f){const q=head.tr[Math.min(head.tr.length-1,(i+1)*13)];if(q){f.x=q[0];f.y=q[1];const r=head.tr[Math.min(head.tr.length-1,(i+1)*13-5)];f.ang=Math.atan2(r[1]-q[1],r[0]-q[0])}if(head.dead)f.dead=1}}))},
 mine(y){add({k:'spore',x:W+14,y,w:8,h:8,hp:3*hpm(),sc:150,cnt:1,ex:34,bio:1,r:rnd(6),up(f,dt){f.x-=30*dt;const d=hyp(p.x-f.x,p.y-f.y);if(d<120&&dead<=0){f.y+=clamp(p.y-f.y,-1,1)*20*dt}f.r+=dt*.7;f.hot=d<52?(f.hot||0)+dt:0;if(f.hot>.55){f.dead=1;boom(f.x,f.y,34,{k:2});ring(f.x,f.y,stage>4?8:6,78,'eb',rnd(1));sfx('boom0',f.x,.5)}}})},
 hatch(lx,c){const x=lx-cx,y=c?up(x):down(x);if(y===null)return;add({k:'hatch',g:1,x,y:c?y+5:y-5,c,w:14,h:6,hp:18*hpm(),sc:800,cnt:1,ex:56,ft:.6,n:0,up(f,dt){if(f.ft<0&&f.x<W+4&&f.x>60&&f.n<8){f.ft=.75;f.n++;const o=f;add({k:'gnat',x:f.x,y:f.y,i:f.n,w:8,h:6,hp:1,sc:100,ex:26,bio:1,up(g,dt){if(g.t<.5)g.y+=(c?1:-1)*90*dt;else{g.x-=84*dt;g.y+=clamp(p.y-g.y,-1,1)*26*dt;steer(g,dt)}}})}}})},
 dart(y){add({k:'dart',x:W+18,y,w:11,h:6,hp:3*hpm(),sc:250,cnt:1,ex:38,up(f,dt){if(f.t<1.25){f.x+=(W*.84-f.x)*dt*4;f.y+=clamp(p.y-f.y,-1,1)*44*dt;steer(f,dt);f.a=0;if(f.t>.8&&!f.w1){f.w1=1;sfx('aim',f.x,.2)}}else{if(!f.go){f.go=1;f.a=clamp(Math.atan2(p.y-f.y,f.x-p.x),-.5,.5);sfx('launch',f.x,.35)}f.v=Math.min(330,(f.v||60)+620*dt);f.x-=Math.cos(f.a)*f.v*dt;f.y+=Math.sin(f.a)*f.v*dt;if(solid(f.x-12,f.y)){f.hp=0;kill(f)}}}})},
 maw(lx,c){const x=lx-cx,y=c?up(x):down(x);if(y===null)return;const d=c?1:-1;add({k:'maw',g:1,x,y:y+d*8,bx:x,by:y,c,w:9,h:9,hp:9*hpm(),sc:400,cnt:1,ex:44,bio:1,z:1,e:0,ang:c?PI/2:-PI/2,up(f,dt){f.bx-=cx-pcx;f.by-=cy-pcy;const near_=f.bx-p.x<118&&f.bx-p.x>-60&&dead<=0;f.e=clamp(f.e+(near_?1.5:-1)*dt,0,1);const e=f.e*f.e*(3-2*f.e),a=Math.atan2(p.y-f.by,p.x-f.bx),L=10+e*72;const tx=f.bx+Math.cos(a)*L*.75+Math.sin(f.t*2)*4,ty=f.by+d*10+(Math.sin(a)*L-d*0)*.8;f.x+=(lerp(f.bx,tx,e)-f.x)*Math.min(1,dt*5);f.y+=(lerp(f.by+d*7,ty,e)-f.y)*Math.min(1,dt*5);f.ang=lerp(f.ang,e>.2?a:d*PI/2,Math.min(1,dt*6));if(f.ft<0&&e>.7){f.ft=1.5*df.fr;shoot(f.x+Math.cos(f.ang)*10,f.y+Math.sin(f.ang)*10,f.ang,96,'eG');sfx('eshot',f.x,.35)}}})},
 lens(lx){const x=lx-cx,a=up(x)||0,b=down(x)||H;add({k:'lens',g:1,x,y:(a+b)/2,w:8,h:13,hp:11*hpm(),sc:500,cnt:1,ex:48,ft:1,shard:1,up(f,dt){f.lk=(f.lk||0)-dt;f.y+=Math.sin(f.t*1.7)*(f.lk>0?0:9)*dt;if(f.ft<0&&f.x<W-6&&f.x>p.x+30){f.ft=3.1*df.fr;f.lk=1.5;const a0=aim(f.x,f.y);beam(f.x+Math.cos(a0)*10,f.y+Math.sin(a0)*10,a0,{w:6,c:VI,warn:1,dur:.35,bounce:1})}}})},
 scarab(lx){const x=lx-cx,y=down(x);if(y===null)return;add({k:'scarab',g:1,x,y:y-11,w:14,h:9,hp:13*hpm(),sc:450,cnt:1,ex:48,bio:1,up(f,dt){const nx=f.x-16*dt,g=down(nx,f.y);if(g!==null&&Math.abs(g-11-f.y)<8){f.x=nx;f.y+=(g-11-f.y)*Math.min(1,dt*9)}f.wk=(f.wk||0)+dt*6;if(f.ft<0&&f.x<W-4&&f.x>20){f.ft=2.4*df.fr;for(const q of[-1,0,1]){const T_=1.15+q*.18;eb.push({x:f.x-4,y:f.y-9,vx:(p.x-f.x)/T_/1.1+q*16,vy:-118,ay:170,k:'eB',r:4,t:0})}f.mz=.12;sfx('eshot',f.x,.45)}}})},
 sentry(y){add({k:'sentry',x:W+26,y,w:13,h:13,hp:22*hpm(),sc:700,cnt:1,ex:60,up(f,dt){f.x+=f.t<11?(W*.72-f.x)*dt*1.1:-80*dt;f.y+=Math.sin(f.t*.9)*16*dt;steer(f,dt);f.a=(f.a||0)+dt*.9;if(f.ft<0&&f.t>1){f.ft=.42*df.fr;for(let i=0;i<4;i++)shoot(f.x+Math.cos(f.a+i*PI/2)*19,f.y+Math.sin(f.a+i*PI/2)*19,f.a+i*PI/2,82);sfx('eshot',f.x,.2)}}})},
 emis(x,y,a){add({k:'emis',x,y,w:6,h:4,hp:1,sc:80,ex:24,a,up(f,dt){let d=((aim(f.x,f.y)-f.a+PI*3)%(2*PI))-PI;if(f.t<2.4)f.a+=clamp(d,-1.7*dt,1.7*dt);const v=Math.min(150,50+f.t*90);f.x+=Math.cos(f.a)*v*dt;f.y+=Math.sin(f.a)*v*dt;if(rnd()<.6)parts.push({x:f.x-Math.cos(f.a)*7,y:f.y-Math.sin(f.a)*7,vx:0,vy:rnd(-6,6),t:0,l:.3,s:1.1,c:[1,.6,.35]});if(f.t>.3&&solid(f.x,f.y)){f.hp=0;kill(f)}}})}};
/* ---------- mid bosses: the scroll waits for them ---------- */
const MN=['','拆解機','食肉珊瑚','鯨骨護衛艦','晶甲蟹','巨蟲女王','蝕核守衛'];
const MIDX=w=>({1:640,2:820-w*.76,4:810-w*.76,5:660,6:200}[stage]);
const M=(o)=>add({k:'mid',mid:1,cnt:1,sc:6000,ex:110,ft:1.4,...o});
function mid(){midN=1;halt=[];const s=stage;card(MN[s],'中頭目');sfx('roar',W*.8,.8);
 if(s==1)halt.push(M({im:'loader',x:W+80,y:112,w:30,h:19,hp:120,up(f,dt){f.q=(f.q||0)+dt;const c=f.q%7,hx=W-64,hy=clamp(p.y,54,160);if(c<4.6||f.t<2){f.x+=(hx-f.x)*dt*2;f.y+=(hy-f.y)*dt*1.1;if(f.ft<0&&f.t>1.4){f.ft=1.15*df.fr;fanAt(f.x-24,f.y,aim(f.x-24,f.y),W<330?3:5,.9,92);sfx('eshot',f.x,.5)}}else if(c<5.4){f.x+=(hx+10-f.x)*dt*4+Math.sin(T*60)*.5;if(!f.al){f.al=1;sfx('aim',f.x,.5)}}else if(c<6.1){f.al=0;const tx=Math.max(104,p.x+92);f.x+=(tx-f.x)*dt*8}else f.x+=(hx-f.x)*dt*3},dr(f,w){for(const y of[7,-2])R.beam(f.x+38,f.y+y,f.x+62+Math.sin(T*50)*6,f.y+y,13,OR,.9);R.spr('loader',f.x,f.y,{w,r:clamp((f.x-(W-64))*-.002,-.12,.12)})},at:(x,y,rr)=>{const f=halt&&halt[0];return f&&(Math.abs(x-f.x-4)<32+rr&&Math.abs(y-f.y)<20+rr||Math.abs(x-f.x+54)<14+rr&&Math.abs(Math.abs(y-f.y)-19)<7+rr)}}));
 if(s==2){const lx=820,x=lx-cx,y=down(x);halt.push(M({im:'polyp',g:1,x,y:(y||190)-29,w:17,h:42,hp:130,bio:1,op:0,up(f,dt){const c=f.t%5.4,o=f.t>1&&c>1.6&&c<4.6;f.o=o;f.inv=!o;if(o&&f.ft<0){f.n=(f.n||0)+1;if(f.n%3){f.ft=.95*df.fr;for(let i=-2;i<3;i++)eb.push({x:f.x,y:f.y-34,vx:-72+i*34,vy:-96-Math.abs(i)*6,ay:112,k:'eB',r:4,t:0})}else{f.ft=1.1*df.fr;ring(f.x,f.y-34,12,70,'eG',f.t)}sfx('eshot',f.x,.6)}if(!o&&f.ft<-1){f.ft=.6;SP.gnat(60+rnd(40),4,12)}},dr(f,w){const b=1+Math.sin(f.t*3)*.015;if(f.o)R.spr('glow',f.x,f.y-34,{s:2,c:OR,a:.7,add:1});R.spr('polyp'+(f.o?1:0),f.x,f.y,{s:.8,sy:b,w})}}))}
 if(s==3)halt.push(M({im:'corvette',x:W+90,y:120,w:46,h:13,hp:190,up(f,dt){f.x+=(W-58-f.x)*dt*.9;f.y+=(112+Math.sin(f.t*.6)*56-f.y)*dt*.9;if(f.ft<0&&f.t>1.5){f.n=(f.n||0)+1;const k=f.n%4;if(k==0){f.ft=2*df.fr;beam(f.x-44,f.y+11,PI,{w:12,warn:.9,dur:.5,f,ox:-44,oy:11})}else if(k==2){f.ft=1.5*df.fr;for(const a of[-2.4,-1.9,1.9,2.4])SP.emis(f.x+4,f.y+(a<0?-12:12),a);sfx('missile',f.x,.6)}else{f.ft=.85*df.fr;fanAt(f.x-40,f.y,aim(f.x-40,f.y),5,.8,96);sfx('eshot',f.x,.5)}}},dr(f,w){for(const y of[-9,-1,7])R.beam(f.x+58,f.y+y,f.x+78+Math.sin(T*50+y)*5,f.y+y,9,BL,.9);R.spr('corvette',f.x,f.y,{w})}}));
 if(s==4)halt.push(M({im:'crab',g:1,x:W+70,y:down(W-40)-23,w:24,h:17,hp:170,up(f,dt){const tx=W-62+Math.sin(f.t*.55)*30-(f.t%9>6.5?64:0),v=clamp(tx-f.x,-46*dt,46*dt);f.x+=v;const g=down(clamp(f.x,10,W-6),f.y-10);if(g!==null)f.y+=(g-23-f.y)*Math.min(1,dt*7);f.wk=(f.wk||0)+Math.abs(v)*.16+dt*.6;if(f.ft<0&&f.t>1.6){f.n=(f.n||0)+1;if(f.n%3==0){f.ft=2*df.fr;const a=aim(f.x-16,f.y-4);for(const q of[-.22,.22])beam(f.x-16,f.y-4,a+q,{w:7,c:CY,warn:1,dur:.4,bounce:1})}else{f.ft=1.05*df.fr;for(let i=0;i<5;i++)eb.push({x:f.x+2,y:f.y-20,vx:-130+i*38,vy:-120+rnd(-8,8),ay:150,k:'eb',r:3,t:0})}sfx('eshot',f.x,.5)}},dr(f,w){R.spr('glow',f.x,f.y,{s:1.7,c:BL,a:.35,add:1});R.spr('crab'+((f.wk|0)%4),f.x,f.y,{s:.86,w})}}));
 if(s==5){const h=M({im:'queen',x:W+60,y:112,w:17,h:16,hp:150,bio:1,z:1,tr:[],ang:PI,up(f,dt){const a=f.t*.85+1.57,k=Math.min(1,f.t/2.5),tx=W*.64+Math.cos(a)*W*.25,ty=112+Math.sin(a*2)*58,ox=f.x,oy=f.y;f.x+=(tx-f.x)*dt*2.6*k;f.y+=(ty-f.y)*dt*2.6*k;if(f.t<1.2)f.x-=50*dt;if(hyp(f.x-ox,f.y-oy)>.05){const g=Math.atan2(f.y-oy,f.x-ox);f.ang+=((g-f.ang+PI*3)%(2*PI)-PI)*Math.min(1,dt*6)}f.tr.unshift([f.x,f.y]);if(f.tr.length>220)f.tr.pop();if(f.ft<0&&f.t>1.5){f.ft=1.25*df.fr;fanAt(f.x+Math.cos(f.ang)*18,f.y+Math.sin(f.ang)*18,aim(f.x,f.y),5,.9,90,'eG');sfx('eshot',f.x,.5)}},dr(f,w){R.spr('whead',f.x,f.y,{r:f.ang-PI,s:1.75,w})}});halt.push(h);
  for(let i=0;i<14;i++)add({k:'qseg',x:W+90,y:112,w:13,h:13,hp:24,sc:300,ex:50,bio:1,s:1.6-i*.055,up(f){const q=h.tr[Math.min(h.tr.length-1,(i+1)*10)],e=h.tr[Math.min(h.tr.length-1,(i+1)*10-5)];if(q){f.x=q[0];f.y=q[1];f.ang=Math.atan2(e[1]-q[1],e[0]-q[0])}if(h.dead){f.dead=1;boom(f.x,f.y,50,{dl:i*.07,k:2})}}})}
 if(s==6)for(const d of[-1,1])halt.push(M({im:'guard',x:W+80+(d>0?50:0),y:112+d*46,d,w:24,h:20,hp:105,sc:5000,up(f,dt){const sw=Math.sin(f.t*.45)>0?1:-1;f.x+=(W-(d*sw>0?52:96)-f.x)*dt*1.5;if(!(f.lk>0))f.y+=(112+d*(44+Math.sin(f.t*.8)*12)-f.y)*dt*1.5;f.lk=(f.lk||0)-dt;if(f.ft<0&&f.t>1.6){f.n=(f.n||0)+1;if((f.n+(d>0?1:0))%3==0){f.ft=2.2*df.fr;f.lk=1.8;for(const o of[-10,12])beam(f.x-34,f.y+o,PI,{w:7,c:VI,warn:1,dur:.5,f,ox:-34,oy:o})}else{f.ft=1.2*df.fr;fanAt(f.x-20,f.y+4,aim(f.x,f.y),4,.8,92);sfx('eshot',f.x,.5)}}},dr(f,w){R.spr('glow',f.x-12,f.y,{s:1.3,c:VI,a:.5,add:1});R.spr('guard',f.x,f.y,{s:.86,w})}}));
 for(const f of halt){f.hp*=1.45+stage*.05;f.max=f.hp}halt.max=halt.reduce((a,f)=>a+f.hp,0)}
function midDown(f){slowT=.5;shake=8;flash=.35;for(let i=0;i<7;i++)boom(f.x+rnd(-34,34),f.y+rnd(-20,20),rnd(34,64),{dl:.1+i*.08});if(halt.every(q=>q===f||q.dead)){items.push({k:'gem',x:clamp(f.x,30,W-40),y:f.y,t:rnd(3)|0},{k:pod&&pod.lv>2&&p.mis<2?'M':p.sh<Math.max(1,df.sh)?'G':p.spd<2?'S':'B',x:f.x+22,y:f.y-16,t:0});eb=[];beams=[]}}
function tur(x,y,c,o={}){return add({k:'tur',g:1,x,y,c,w:8,h:7,hp:5*hpm(),sc:200,cnt:1,ex:34,a:c?PI/2:-PI/2,up(f,dt){const a=aim(f.x,f.y);let d=((a-f.a+PI*3)%(2*PI))-PI;f.a+=clamp(d,-2.4*dt,2.4*dt);if(f.ft<0&&f.x<W&&f.x>-4&&f.y>0&&f.y<H&&Math.abs(d)<.4){f.ft=1.9*df.fr;shoot(f.x+Math.cos(f.a)*13,f.y+Math.sin(f.a)*13,f.a,92);f.mz=.1;sfx('eshot',f.x,.3)}},...o})}
function nextDrop(){drops++;const o=drops%8;if(!pod)return'gem';return[,'gem','S','gem','M','gem','B','G','S'][o==0?8:o]}

/* deterministic wave lists: [layer x, type, args] */
function script(s){rng=s*7919+13;const L=MAPS[s].w-470,a=[],seat=[0,90,84,0,80,74,70][s],pool={1:['gnat','dart','disc','tur','walk','turc','gnat','dart'],2:['gnat','maw','mawc','mine','walk','disc','worm','maw','turc'],4:['lens','tur','turc','mine','hatch','lens','back','disc','gun','dart'],5:['worm','scarab','mine','mawc','scarab','hatchc','back','gnat','disc'],6:['sentry','tur','turc','gun','hatch','worm','back','dart','sentry','lens','mawc']}[s];
 const mid=lx=>{const ox=cx,oy=cy;cx=lx-40;cy=0;const c=up(40,112)||8,f=down(40,112)||H-8;cx=ox;cy=oy;return[c+16,f-16]};let last='';
 for(let x=330,i=0;x<L;i++){if(i%5==1){const m=mid(x);a.push([x,'car',lerp(m[0],m[1],.3+.4*sr())]);x+=40;continue}
  let t;do t=pool[sr()*pool.length|0];while(t==last);last=t;const m=mid(x+50),y=lerp(m[0],m[1],sr());
  if(t=='gnat'){a.push([x,'gnat',y,4+(s>2)+(sr()*2|0),10+sr()*12]);if(s>1&&sr()<.5)a.push([x+34,'gnat',lerp(m[0],m[1],sr()),4,12])}
  else if(t=='back'){a.push([x,'gnat',y,5,12,1])}
  else if(t=='disc'){a.push([x,'disc',lerp(m[0],m[1],.2),1]);a.push([x+12,'disc',lerp(m[0],m[1],.8),-1])}
  else if(t=='tur'||t=='turc'){const c=t=='turc';a.push([x,'tur',x+10,c]);a.push([x+34,'tur',x+44,s>3?!c:c])}
  else if(t=='walk'){a.push([x,'walk',x+10]);a.push([x+30,'walk',x+42])}
  else if(t=='mine'){for(let k=0;k<3+(s>4);k++)a.push([x+k*22,'mine',lerp(m[0],m[1],sr())])}
  else if(t=='hatch'||t=='hatchc')a.push([x,'hatch',x+14,t=='hatchc']);
  else if(t=='dart'){for(let k=0;k<2+(s>3);k++)a.push([x+k*26,'dart',lerp(m[0],m[1],sr())])}
  else if(t=='maw'||t=='mawc'){const c=t=='mawc';a.push([x,'maw',x+12,c]);if(s>2||sr()<.5)a.push([x+46,'maw',x+58,!c])}
  else if(t=='lens'){a.push([x,'lens',x+16]);if(s>4)x+=20}
  else if(t=='scarab'){a.push([x,'scarab',x+12]);a.push([x+44,'scarab',x+56])}
  else if(t=='sentry')a.push([x,'sentry',(m[0]+m[1])/2+(sr()-.5)*30]);
  else if(t=='gun'){a.push([x,'gun',(m[0]+m[1])/2]);x+=150}
  else if(t=='worm'){a.push([x,'worm',y,s>4?11:8,sr()<.5?1:-1]);x+=50}
  x+=seat*(.75+.5*sr())}
 const mk=(x,...r)=>a.push([x,...r]);if(s==1){mk(2000,'gun',100)}if(s==2)mk(2280,'gun',110);
 return a.sort((u,v)=>u[0]-v[0])}
/* stage 3: camera path around the ship, [seconds, x, y] and waves by time */
const PATH=w=>[[0,-w-30,92],[9,-20,150],[16,240,158],[38,1000,158],[45,1326-w*.42,158],[52,1326-w*.16,60],[58,1326-w*.30,-66],[66,1010,-66],[80,770-w*.74,-70]];
const EV3=[[1.5,'gnat',70,5,14],[3,'gnat',150,5,14],[5,'car',180],[10,'gnat',185,5,8],[13,'car',176],[17,'disc',180,1],[20,'mine',190],[21,'mine',150],[22.5,'dart',170],[23,'dart',190],[24,'gnat',180,6,10],[27,'car',180],[30,'gnat',180,5,8,1],[33,'disc',170,1],[36,'car',186],[40,'mine',190],[42,'gnat',180,6,10],[48.5,'car',150],[50,'gnat',120,6,16],[54,'dart',60],[54.6,'dart',110],[55.2,'dart',40],[60,'gnat',50,6,12],[63,'car',40],[67,'gnat',60,6,10,1],[70,'disc',40,1],[73,'car',60],[76,'gnat',50,6,12]];
function crew3(){const ox=cx,oy=cy;cx=cy=0;for(const x of[120,190,262,300,420,470,560,640,700,830,900,960,1060,1130,1190]){let y=map.h-2;while(y>0&&!solid(x,y))y-=4;tur(x,y+7,1)}
 for(const x of[1230,1170,1110,1050,905,870,830,690,660,600,440,400]){let y=2;while(y<map.h&&!solid(x,y))y+=4;tur(x,y-6,0)}cx=ox;cy=oy;for(const f of foes)if(f.g){f.x-=cx;f.y-=cy}}

/* ---------- bosses ---------- */
const BOSS={
1(){const bx=()=>W-(W<330?52:66),y=112,sl=W<330?1.3:1;const B=boss={n:ST[1].b,hp:330,x:W+120,t:0,op:0};
 const arm=s=>add({k:'none',x:0,y:0,w:16,h:8,hp:46,sc:2000,ex:60,ft:1.5+s*.5,up(f,dt){f.x=B.x-44;f.y=y+s*69;if(f.ft<0&&B.x<W){f.ft=(2+rnd(.6))*df.fr*sl;const a=aim(f.x-22,f.y);fanAt(f.x-22,f.y,a,3,.36,96);f.mz=.1;sfx('eshot',f.x,.5)}},dr(f){if(f.mz>0)R.spr('flare',f.x-24,f.y,{s:.9,c:OR,add:1})},onDie(f){boom(f.x-10,f.y,60);boom(f.x+12,f.y,48,{dl:.15});sfx('boom2',f.x);f.smoke=1;B.sm=(B.sm||[]).concat(f.y-y)}});arm(-1);arm(1);
 add({k:'none',inv:1,x:0,y,w:0,h:0,at:(x,yy,r)=>hyp((x-B.x-14)/1.02,(yy-y)/1.06)<78&&x>B.x-34+Math.abs(yy-y)*.28,hp:1e9,up(){}});
 B.f=add({k:'boss',x:0,y:y+11,w:13,h:13,hp:B.hp,sc:20000,inv:1,up(f,dt){B.t+=dt;B.x+=(bx()-B.x)*dt*1.5;f.x=B.x-17;const c=B.t%8.4,o=B.t>3&&c>3.6&&c<7.8;B.op+=clamp((o?1:0)-B.op,-2.4*dt,2.4*dt);f.inv=B.op<.6;
  if(B.op>.9&&f.ft<0){const rage=f.hp<f.max*.5;B.q=(B.q||0)+1;if(rage&&B.q%4==3){f.ft=2.1;beam(f.x-6,f.y,PI,{w:22,warn:1,dur:.7});}else{f.ft=(rage?.7:.9)*df.fr*sl;fanAt(f.x-8,f.y,aim(f.x,f.y)+rnd(-.1,.1),rage&&sl==1?7:5,1.5,82,'eB');sfx('eshot',f.x,.6)}}
  if(B.sm&&rnd()<dt*12)fx.push({x:f.x-20+rnd(-8,8),y:y+B.sm[rnd(B.sm.length)|0],d:22,t:0,l:.7,v:1,r:rnd(6)})}});
 B.draw=()=>{const f=B.f,w=f.fl>0?.35:0;R.spr('b1',B.x,y,{w:w*.4});R.spr('glow',f.x,f.y,{s:1.1,c:RD,a:.35+.4*B.op,add:1});if(B.op>.04)R.spr('eyeR',f.x,f.y,{s:.74*B.op,w})}},
2(){const B=boss={n:ST[2].b,x:W+90,y:112,t:0,op:0};const seg=[];
 B.f=add({k:'boss',x:0,y:0,w:14,h:13,hp:470,sc:25000,inv:1,up(f,dt){B.t+=dt;B.x+=(W-70-B.x)*dt*1.3;B.y=112+Math.sin(B.t*.7)*24;f.x=B.x-14;f.y=B.y+8;const c=B.t%7,o=B.t>3&&c>2.6&&c<6.4;B.op+=clamp((o?1:0)-B.op,-2.5*dt,2.5*dt);f.inv=B.op<.6;
  if(f.ft<0&&B.t>2){const r=f.hp<f.max*.5;B.q=(B.q||0)+1;if(B.q%3==0){f.ft=1.3*df.fr;for(const s of[-1,1])SPm(B.x+6,B.y+s*50,s)}else if(B.op>.8){f.ft=(r?.9:1.25)*df.fr;ring(f.x,f.y,r?16:12,74,'eB',B.t);sfx('eshot',f.x,.6)}else f.ft=.5}}});
 const SPm=(x,y,s)=>add({k:'spore',x,y,w:8,h:8,hp:3,sc:150,ex:34,bio:1,r:0,up(f,dt){const k=Math.min(1,f.t);f.x-=44*k*dt;f.y+=(1-k)*s*90*dt+clamp(p.y-f.y,-1,1)*18*k*dt;f.r+=dt;if(hyp(p.x-f.x,p.y-f.y)<40){f.hot=(f.hot||0)+dt;if(f.hot>.5){f.dead=1;boom(f.x,f.y,34,{k:2});ring(f.x,f.y,6,76);sfx('boom0',f.x,.5)}}}});
 add({k:'none',inv:1,x:0,y:0,w:0,h:0,hp:1e9,at:(x,y,r)=>hyp((x-B.x)/46,(y-B.y)/52)<1&&!(Math.abs(y-B.y-8)<13&&x<B.x+2),up(){}});
 for(let i=0;i<18;i++)seg.push(add({k:i?'wseg':'whead',x:W+90,y:112,w:8,h:8,hp:i?30:80,sc:i?200:1500,ex:36,bio:1,z:i?0:1,s:i?1-i*.022:1,up(f,dt){const a=B.t*.95-i*.215+2,rx=70+Math.sin(B.t*.5)*16,ry=78,q=e=>[B.x+Math.cos(e)*rx,B.y*.5+56+Math.sin(e)*ry],u=q(a),v=q(a+.1);f.x=u[0];f.y=u[1];f.ang=Math.atan2(v[1]-u[1],v[0]-u[0]);if(!i&&f.ft<0&&B.t>2){f.ft=1.6*df.fr;shoot(f.x,f.y,aim(f.x,f.y),96,'eG')}}}));
 B.draw=()=>{const f=B.f,w=f.fl>0?.35:0,b=1+Math.max(0,Math.sin(B.t*5.2))**6*.035;R.spr('b2',B.x,B.y,{s:b,w:w*.4});R.spr('glow',f.x,f.y,{s:1,c:RD,a:.3+.5*B.op,add:1});if(B.op>.04)R.spr('eyeR',f.x-1,f.y,{s:.6*B.op,w})}},
3(){const B=boss={n:ST[3].b,t:0,op:0};const L=(x,y)=>[x-cx,y-cy];
 B.f=add({k:'boss',x:0,y:0,w:14,h:14,hp:400,sc:30000,inv:1,up(f,dt){B.t+=dt;[f.x,f.y]=L(700,62);const c=B.t%6.4,o=B.t>1.6&&c>1&&c<5.8;B.op+=clamp((o?1:0)-B.op,-2.5*dt,2.5*dt);f.inv=B.op<.6;const r=f.hp<f.max*.5;
  if(B.op>.85&&f.ft<0){B.q=(B.q||0)+1;if(B.q%4==0){f.ft=1.7;for(const a of r?[-.34,0,.34]:[-.2,.2])beam(f.x-8,f.y,aim(f.x,f.y)+a,{w:8,warn:.9,dur:.4})}else{f.ft=(r?.6:.85)*df.fr;fanAt(f.x-8,f.y,aim(f.x,f.y),r?7:5,1.3,90,'eB');sfx('eshot',f.x,.6)}}
  if((B.g=(B.g||4)-dt)<0){B.g=r?5:7.5;SP.gnat(40+rnd(70),5,14,rnd()<.4);if(rnd()<.3)SP.car(50)}}});
 for(const[x,y]of[[676,100],[650,100],[724,36]])tur(x-cx,y-cy,0,{hp:22});
 B.draw=()=>{const f=B.f,w=f.fl>0?.35:0;R.spr('glow',f.x,f.y,{s:1.5,c:RD,a:.35+.45*B.op,add:1});R.spr('ring',f.x,f.y,{s:1.05,c:[.35,.38,.42]});R.spr('glow',f.x,f.y,{s:.9,c:[0,0,0],a:.8});R.spr('eyeR',f.x,f.y,{s:.3+.4*B.op,w,c:B.op<.6?[.45,.4,.45]:null})}},
4(){const B=boss={n:ST[4].b,t:0,hp:0,fs:[]};B.max=3*200;for(let i=0;i<3;i++)B.fs.push(add({k:'none',x:W+60,y:112,w:20,h:11,hp:200,sc:10000,i,a:PI,ex:90,ft:2+i*1.1,up(f,dt){if(!i||B.fs.slice(0,i).every(q=>q.dead))B.t+=dt*(1+.28*(3-B.fs.filter(q=>!q.dead).length));const al=B.fs.filter(q=>!q.dead).length,a=B.t*.62+i*2.094,r=al>1?58:36,tx=W-92+Math.cos(a)*r*.9,ty=112+Math.sin(a)*r*1.12;if(!(f.lk>0)){/* holds still while it aims, so the warning line is where the beam lands */
   f.x+=(tx-f.x)*Math.min(1,dt*2.2);f.y+=(ty-f.y)*Math.min(1,dt*2.2);let d=((aim(f.x,f.y)-f.a+PI*3)%(2*PI))-PI;f.a+=clamp(d,-2*dt,2*dt)}f.lk-=dt;
   if(f.ft<0&&B.t>2){f.q=(f.q||0)+1;if(f.q%3){f.ft=(2.9-.5*(3-al))*df.fr;f.lk=1.5;beam(f.x+Math.cos(f.a)*30,f.y+Math.sin(f.a)*30,f.a,{w:8,c:CY,warn:1,dur:.4,f,bounce:1})}else{f.ft=1.6*df.fr;ring(f.x,f.y,al<2?14:10,84,'eb',f.a);sfx('eshot',f.x,.6)}}},
   dr(f){const w=f.fl>0?.4:0;R.spr('glow',f.x,f.y,{s:1.3,c:BL,a:.35,add:1});R.spr('prism'+((B.t*9|0)%6),f.x,f.y,{r:f.a-PI,w})},onDie(f){boom(f.x,f.y,90,{k:4});for(let k=0;k<14;k++)deb.push({x:f.x,y:f.y,vx:rnd(-120,120),vy:rnd(-120,120),r:0,w:rnd(-9,9),k:4,t:0,l:1.6,s:rnd(.7,1.8)});sfx('boom2',f.x);if(B.fs.every(q=>q.dead))bossDown(f)}}));
 B.draw=()=>{const a=B.fs.filter(q=>!q.dead);for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)R.beam(a[i].x,a[i].y,a[j].x,a[j].y,5+Math.sin(T*20)*1.5,BL,.4)}},
5(){const B=boss={n:ST[5].b,t:0,orb:1,x:W+80,y:112,sh:[]};const N=12;
 B.f=add({k:'none',x:0,y:0,w:22,h:22,hp:560,sc:30000,ex:120,up(f,dt){B.t+=dt;B.x+=(W-84+Math.sin(B.t*.5)*12-B.x)*dt*1.4;B.y=112+Math.sin(B.t*.83)*30;f.x=B.x;f.y=B.y;const r=f.hp<f.max*.5;if(f.ft<0&&B.t>2){f.ft=(r?.95:1.35)*df.fr;B.q=(B.q||0)+1;if(B.q%4==0)ring(f.x,f.y,16,70,'eG',B.t);else fanAt(f.x-20,f.y,aim(f.x,f.y),r?5:3,.7,98,'eG');sfx('eshot',f.x,.6)}
   if((B.l=(B.l===undefined?4:B.l)-dt)<0){B.l=r?4.6:6.5;let k=0;for(const s of B.sh)if(!s.dead&&!s.run&&k<6){s.run=.001;s.dl=k++*.22;s.ty=clamp(p.y,24,H-24);s.dir=rnd()<.5?1:-1}sfx('recall',f.x,.7)}
   if((B.g=(B.g||5)-dt)<0){B.g=3.2;const i=B.sh.findIndex(s=>s.dead);if(i>=0)B.sh[i]=shell(i)}},dr(f){R.spr('glow',f.x,f.y,{s:2.1,c:VI,a:.5,add:1});R.spr('orb',f.x,f.y,{r:B.t*.5,w:f.fl>0?.16:0})},onDie(f){for(const s of B.sh)if(!s.dead){s.dead=1;boom(s.x,s.y,40,{dl:rnd(.6)})}bossDown(f)}});
 const shell=i=>add({k:'none',x:B.x,y:B.y,w:10,h:11,hp:26,sc:300,ex:40,i,up(f,dt){const a=i/N*2*PI+B.t*1.1,r=48+Math.sin(B.t*1.3)*11,hx=B.x+Math.cos(a)*r,hy=B.y+Math.sin(a)*r*1.05;if(f.run){f.run+=dt;const t=f.run-f.dl;if(t<0){f.x+=(hx-f.x)*dt*5;f.y+=(hy-f.y)*dt*5}else if(t<2.5){const ox=f.x,oy=f.y;f.x+=-clamp(150-t*20,-90,150)*dt*(t<2?1:-1);const wy=f.ty+Math.sin(t*3.4)*36*f.dir;f.y+=(wy-f.y)*dt*4;f.a=Math.atan2(f.y-oy,f.x-ox)}else{f.x+=(hx-f.x)*dt*2.4;f.y+=(hy-f.y)*dt*2.4;if(hyp(hx-f.x,hy-f.y)<8)f.run=0}}else{f.x+=(hx-f.x)*Math.min(1,dt*7);f.y+=(hy-f.y)*Math.min(1,dt*7);f.a=a}},dr(f){R.spr('shell',f.x,f.y,{r:(f.a||0)+PI,s:.9,w:f.fl>0?.5:0})}});
 for(let i=0;i<N;i++)B.sh.push(shell(i));B.draw=()=>{}},
6(){const B=boss={n:ST[6].b,t:0,x:W+120,op:0,cl:[]};const y=112;
 const claw=s=>add({k:'none',x:B.x,y:y+s*70,w:14,h:11,hp:95,sc:5000,ex:70,s,up(f,dt){const bx=B.x+4,by=y+s*58;if(f.lg>0){f.lg-=dt;if(f.lg<1.3){f.x+=(f.tx-f.x)*dt*(f.lg>.5?5:0);f.y+=(f.ty-f.y)*dt*(f.lg>.5?5:0)}else{f.x+=Math.sin(T*60)*.6;f.y+=(f.ty-f.y)*dt*3}}else{const tx=B.x-58+Math.sin(B.t*1.1+s)*12,ty=by+s*-4+Math.cos(B.t*.9+s*2)*16;f.x+=(tx-f.x)*dt*2;f.y+=(ty-f.y)*dt*2;if(f.ft<0&&B.t>3){f.ft=(4.2+rnd(2))*df.fr;f.lg=2;f.tx=Math.max(44,p.x+26);f.ty=clamp(p.y,26,H-26);sfx('aim',f.x,.4)}}f.bx=bx;f.by=by},
   dr(f){for(let i=1;i<8;i++){const k=i/8,mx=lerp(f.bx,f.x+12,k),my=lerp(f.by,f.y,k)+Math.sin(k*PI)*f.s*(26-Math.min(24,Math.abs(f.x-f.bx)*.12));R.spr('wseg',mx,my,{s:.72+.2*(1-k),r:k*2,c:[.72,.6,.9]})}if(f.lg>1.3)R.spr('glow',f.x-8,f.y,{s:1,c:VI,a:.9,add:1});R.spr('claw',f.x,f.y,{w:f.fl>0?.45:0})},onDie(f){boom(f.x,f.y,70,{k:3});sfx('boom2',f.x);for(let i=1;i<8;i++)boom(lerp(f.bx,f.x,i/8),lerp(f.by,f.y,i/8),36,{dl:i*.05,k:3});B.rs=(B.rs||[]);B.rs.push([s,13])}});
 B.cl=[claw(-1),claw(1)];add({k:'none',inv:1,x:0,y,w:0,h:0,hp:1e9,at:(x,yy,r)=>hyp((x-B.x-12)/66,(yy-y)/88)<1&&!(Math.abs(yy-y-12)<14&&x<B.x-10),up(){}});
 B.f=add({k:'boss',x:0,y:y+12,w:15,h:14,hp:900,sc:100000,inv:1,up(f,dt){B.t+=dt;B.x+=(W-60-B.x)*dt;f.x=B.x-27;const ph=f.hp>f.max*.62?0:f.hp>f.max*.3?1:2,c=B.t%9,o=B.t>3.5&&c>2.4&&c<8.2;B.op+=clamp((o?1:0)-B.op,-2.2*dt,2.2*dt);f.inv=B.op<.6;B.ph=ph;if(B.rs)for(const r of B.rs){r[1]-=dt;if(r[1]<0){r[2]=1;claw(r[0])}}if(B.rs)B.rs=B.rs.filter(r=>!r[2]);
  if(B.op>.8){if(f.ft<0){B.q=(B.q||0)+1;const q=B.q%5;if(ph>0&&q==4){f.ft=2.3;beam(f.x-8,f.y,PI,{w:30,warn:1.2,dur:.8,c:VI});}else if(q%2){f.ft=(1.05-.15*ph)*df.fr;fanAt(f.x-8,f.y,aim(f.x,f.y),7+ph*2,1.9,80,'eB')}else{f.ft=1.15*df.fr;B.sp=1}sfx('eshot',f.x,.6)}if(B.sp>0){B.sp-=dt;if((B.sq=(B.sq||0)-dt)<0){B.sq=.07*df.fr;shoot(f.x-6,f.y,PI+Math.sin(B.t*3.3)*1.15,104,'eb');if(ph>1)shoot(f.x-6,f.y,PI-Math.sin(B.t*3.3)*1.15,104,'eb')}}}
  if((B.m=(B.m||6)-dt)<0){B.m=ph>1?5:8;SP.mine(40+rnd(140));if(ph)SP.gnat(40+rnd(140),5,12,rnd()<.5);if(rnd()<.35)SP.car(112)}}});
 B.draw=()=>{const f=B.f,w=f.fl>0?.35:0;R.spr('b6',B.x+4,y,{w:w*.35,s:1+Math.sin(B.t*2)*.006});R.spr('glow',f.x,f.y,{s:1.6+B.op*.5,c:VI,a:.35+.45*B.op,add:1});if(B.op>.04)R.spr('eyeP',f.x,f.y,{s:.72*B.op,w})}}};
function bossDown(f){const B=boss;if(B.over)return;B.over=1;B.dx=f.x;B.dy=f.y;gain(20000*stage);eb=[];beams=[];for(const q of foes)if(q!==f&&!q.dead){q.dead=1;if(q.hp<1e8)boom(q.x,q.y,36,{dl:rnd(.8)})}slowT=1.3;flash=.6;ab=2;shake=9;B.end=stage==3?5:4;const big=stage==3?46:28;for(let i=0;i<big;i++)boom(stage==3?rnd(W):f.x+rnd(-20,80),stage==3?H-rnd(110):f.y+rnd(-70,70),rnd(30,70),{dl:i/big*(B.end-1.4)});boom(f.x,f.y,110);sfx('boom2',f.x);buzz([60,40,60]);S.music(null);outro=-1;bossT=-2}
function bossFin(){const B=boss;B.fin=1;flash=1;ab=3;shake=12;buzz(220);sfx('boom3',B.dx);for(let k=0;k<4;k++)shocks.push([B.dx,B.dy,4+k*26,8]);for(let i=0;i<16;i++){const a=rnd(6.28),q=rnd(70);boom(B.dx+Math.cos(a)*q,B.dy+Math.sin(a)*q,rnd(70,130),{dl:rnd(.3)})}for(let i=0;i<34;i++){const a=rnd(6.28),v=rnd(60,260);deb.push({x:B.dx,y:B.dy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,r:rnd(6),w:rnd(-9,9),k:stage==4?4:stage==1||stage==3?rnd(2)|0:2+(rnd(2)|0),t:0,l:rnd(1,2.2),s:rnd(.8,2.4)})}for(let i=0;i<24;i++){const a=rnd(6.28),v=rnd(40,200);items.push({k:'ore',x:B.dx,y:B.dy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0})}}

/* ---------- flow ---------- */
function begin(s,from=0){const m=MAPS[s];map=m;if(m.bits===undefined){const q=atob(m.b);m.bits=new Uint8Array(q.length);for(let i=0;i<q.length;i++)m.bits[i]=q.charCodeAt(i)}cells=m.bits;stage=s;shots=[];eb=[];foes=[];items=[];fx=[];parts=[];deb=[];beams=[];shocks=[];boss=null;bossT=-1;outro=-1;dead=0;stT=0;halt=null;wrecks=[];chain=0;slowT=0;fgA=0;mv.x=mv.y=0;cp=from;if(!from){kills=total=0;best=miss=0}midN=0;
 if(s==3){path=PATH(W);stT=from;[cx,cy]=along(from);ev=EV3;evi=ev.findIndex(e=>e[0]>from);if(evi<0)evi=ev.length;crew3();}else{path=null;cx=from;cy=0;ev=script(s);evi=0;while(evi<ev.length&&ev[evi][0]<from+W+24)evi++}
 pcx=cx;pcy=cy;newShip();if(pod){pod.st='come';pod.x=-30;pod.y=60;pod.t=0}S.music(ST[s].m);card(ST[s].n,`第 ${s} 關`);if(!from)sfx('jet',60,.7);state='play';hud()}
function along(t){const q=path;let i=0;while(i<q.length-2&&t>q[i+1][0])i++;const a=q[i],b=q[i+1],k=clamp((t-a[0])/(b[0]-a[0]),0,1),e=k*k*(3-2*k),u=i==0||i==2?lerp(k,e,.3):lerp(k,e,.55);return[lerp(a[1],b[1],u),lerp(a[2],b[2],e)]}
const CP={1:[0,1250,2100,2560],2:[0,1160,2200,2560],3:[0,26,56,78],4:[0,1200,2240,2560],5:[0,1060,2160,2560],6:[0,900,1680,2180]};
async function go(s,fresh){hideOv();if(fresh){score=0;nextUp=60000;credits=3;lives=df===DF[0]?4:3;pod=null;p=null;drops=0;if(s>1){pod=mkPod(Math.min(3,s-1),'b');p={spd:1,mis:s>2?1:0}}}
 state='load';scene=null;$('load').hidden=false;$('load').style.setProperty('--k',0);try{const m=MAPS[s];await R.terrain(m.f,ST[s].wall?`b${s}.webp`:null,k=>$('load').style.setProperty('--k',k))}catch(e){console.error(e);$('load').hidden=true;showOv(`<h2>載入失敗</h2><p>這一關的素材沒有載入，請確認網路後再試。</p><div class="stack"><button class="go">重試</button><button class="alt" id="bk">回到標題</button></div>`);on('.go',()=>go(s,fresh));on('#bk',title);return}
 $('load').hidden=true;begin(s)}
function card(t,k){msg(`<small>${k}</small><b>${t}</b>`,'card');msgT=2.6}
const fmt=n=>n.toLocaleString();
function clear(){state='clear';const pc=total?Math.round(kills/total*100):100,rk=miss==0&&pc>=92?'S':pc>=82&&miss<2?'A':pc>=62?'B':'C',rows=[['擊墜率',pc+'%',pc*100],['最高連鎖',best,best*100],['零失誤',miss?'–':'達成',miss?0:15000],['殘機',lives,lives*2000]],sum=rows.reduce((a,q)=>a+q[2],0);
 score+=sum;if(stage<LAST)save.un=Math.max(save.un,stage+1);if(score>save.hi)save.hi=score;save.rk=save.rk||{};const old=save.rk[stage];if(!old||'SABC'.indexOf(rk)<'SABC'.indexOf(old))save.rk[stage]=rk;keep();hud();
 showOv(`<h2>第 ${stage} 關 完成</h2><div class="tally"><div class="rank r${rk}" aria-label="評價 ${rk}">${rk}</div><dl>${rows.map(q=>`<dt>${q[0]}</dt><dd>${q[1]}</dd><dd class="num" data-n="${q[2]}">0</dd>`).join('')}</dl></div><p>得分 <b class="num big">${fmt(score)}</b></p><div class="stack"><button class="go">${stage<LAST?'前往 '+ST[stage+1].n:'看結局'}</button></div>${stage<LAST?`<p class="tip">${ST[stage+1].d}</p>`:''}`);
 on('.go',()=>stage<LAST?go(stage+1):startEnd());const els=[...ov.querySelectorAll('[data-n]')],t0=performance.now(),iv=setInterval(()=>{const t=(performance.now()-t0)/1000;els.forEach((e,i)=>{const q=clamp((t-i*.32)/.4,0,1);e.textContent=fmt(Math.round(e.dataset.n*q));if(q>0&&!e._s){e._s=1;S.sfx('tick',undefined,.5)}});if(t>1.75){const q=ov.querySelector('.rank');if(q){q.classList.add('on');S.sfx(rk=='S'?'extend':'dock',undefined,.8)}}if(t>1.75||!els[0].isConnected)clearInterval(iv)},33)}
/* continue? nine seconds to decide */
function askContinue(){S.engine(null);if(!credits){gameOver();return}state='cont';S.music('over');let n=9;showOv(`<h2>接關？</h2><div class="num count" id="cn">9</div><div class="stack"><button class="go">接關（剩 ${credits} 次）</button><button class="alt" id="no">不接了</button></div><p class="tip">從原地繼續，分數歸零</p>`);
 const iv=setInterval(()=>{if(state!='cont'){clearInterval(iv);return}n--;if(n<0){clearInterval(iv);gameOver();return}$('cn').textContent=n;S.sfx('tick',undefined,.6)},1000);
 on('.go',()=>{clearInterval(iv);credits--;record();lives=df===DF[0]?3:2;score=0;nextUp=60000;hideOv();state='play';if(!pod)pod=mkPod(2,'b');pod.lv=Math.max(2,pod.lv);S.music(boss&&!boss.over?(stage==LAST?'last':'boss'):ST[stage].m);respawn();p.sh=Math.max(1,p.sh);p.mis=Math.max(1,p.mis);hud()});on('#no',()=>{clearInterval(iv);gameOver()})}
/* local top ten */
function record(){if(demo||!score)return-1;if(score>save.hi)save.hi=score;const L=save.top=save.top||[],e={n:save.nm||'AAA',s:score,g:stage,d:save.df};L.push(e);L.sort((a,b)=>b.s-a.s);L.length=Math.min(10,L.length);keep();return L.indexOf(e)}
const table=(hi=-1)=>{const L=save.top||[];return L.length?`<table><thead><tr><th>名次</th><th>代號</th><th>得分</th><th>關卡</th></tr></thead><tbody>${L.map((e,i)=>`<tr class="${i==hi?'me':''}"><td class="num">${i+1}</td><td class="num">${e.n.replace(/[^A-Z0-9]/g,'')}</td><td class="num">${fmt(e.s)}</td><td>${e.g}　${DF[e.d]?.n||''}</td></tr>`).join('')}</tbody></table>`:'<p>還沒有紀錄，打完一場就會出現在這裡。</p>'};
function ranks(back,hi){showOv(`<h2>排行榜</h2>${table(hi)}<div class="stack"><button class="go">${back==title?'回到標題':'繼續'}</button></div>`,'help');on('.go',back)}
function nameIn(next){const i=record();if(i<0){next();return}const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',v=[...(save.nm||'AAA')];showOv(`<h2>第 ${i+1} 名</h2><p><b class="num big">${fmt(score)}</b></p><p>輸入代號</p><div class="abc">${v.map((c,k)=>`<div><button data-k="${k}" data-v="1" aria-label="第 ${k+1} 個字往後">▲</button><b class="num" id="c${k}">${c}</b><button data-k="${k}" data-v="-1" aria-label="第 ${k+1} 個字往前">▼</button></div>`).join('')}</div><div class="stack"><button class="go">確定</button></div>`);
 ov.querySelectorAll('[data-k]').forEach(b=>on(b,()=>{const k=+b.dataset.k;v[k]=A[(A.indexOf(v[k])+ +b.dataset.v+A.length)%A.length];$('c'+k).textContent=v[k]}));on('.go',()=>{save.nm=v.join('');save.top[i].n=save.nm;keep();ranks(next,i)})}
function gameOver(){state='over';S.engine(null);S.music('over');const s0=score,sg=stage;const fin_=()=>{showOv(`<h2>任務失敗</h2><div class="res"><small>得分</small><b class="num big">${fmt(s0)}</b></div><div class="stack"><button class="go">從第 ${sg} 關再戰</button><button class="alt" id="bk">回到標題</button></div>`);on('.go',()=>go(sg,1));on('#bk',title)};nameIn(fin_)}
/* ---------- demo play while the title is idle ---------- */
async function startDemo(){idle=0;demo=38;const s=1+(Math.random()*Math.min(LAST,save.un)|0);hideOv();pod=mkPod(2,'bry'[rnd(3)|0]);state='load';try{await R.terrain(MAPS[s].f,ST[s].wall?`b${s}.webp`:null)}catch(e){demo=0;title();return}if(!demo)return;lives=3;score=0;p={spd:2,mis:1};begin(s);p.bits=1;card('示範播放','點一下回標題');$('demo').hidden=false}
function ai(dt){if(p.in||dead>0||outro>=0)return;const tg=boss?(boss.f||boss.fs.find(f=>!f.dead)):foes.filter(f=>!f.inv&&f.x>p.x+20&&f.x<W).sort((a,b)=>a.x-b.x)[0],it=items.find(i=>i.k!='ore')||items[0];let B=-1e9,bx=p.x,by=p.y;
 for(const[dx,dy]of[[0,0],[0,-8],[0,8],[0,-20],[0,20],[0,-40],[0,40],[-16,0],[16,0],[14,-14],[14,14],[-14,14],[-14,-14]]){const x=p.x+dx,y=p.y+dy;if(x<24||x>W*.6||y<14||y>210)continue;let v=0;for(const t of[0,.2,.45,.75]){const k=(stage==3||halt||boss?0:44)*t;for(const o of[-9,0,11])for(const q of[-14,8,26])if(solid(x+q+k,y+o))v-=60*(1-t*.8);for(const b of eb)if(Math.abs(b.x+b.vx*t-x)<15&&Math.abs(b.y+b.vy*t-y)<11)v-=40*(1-t*.6);for(const f of foes)if(!f.at&&Math.abs(f.x-44*t-x)<f.w+18&&Math.abs(f.y-y)<f.h+10)v-=45*(1-t*.6)}const q=it||tg;if(q)v-=Math.abs(q.y-y)*.12;v-=Math.abs(x-W*.25)*.05+hyp(dx,dy)*.03;if(v>B){B=v;bx=x;by=y}}
 mv.x=(bx-p.x)*.5;mv.y=(by-p.y)*.5;const c=T%4.4;if(c<2.3)charge(true);else charge(false);if(pod&&T%13<dt)launch();else if(pod&&pod.st=='fly'&&T%13>3)launch()}
/* ---------- ending ---------- */
const TX=[[2,'蝕核崩解了。'],[7,'失去源頭的蝕群，在星塵裡化為灰燼。'],[13,'夜鶯收起護核，調轉機頭。'],[19,'家，就在前方。'],[27,'蝕星突擊'],[33,'感謝遊玩']];
function startEnd(){hideOv();state='ending';end={t:0,i:-1,bt:0};fx=[];parts=[];deb=[];shocks=[];eb=[];foes=[];items=[];S.music('ending');$('pad').style.visibility='hidden'}
function stepEnd(dt){const e=end;e.t+=dt;scroll+=26*dt;if(e.t<8&&(e.bt-=dt)<0){e.bt=rnd(.08,.3);const a=rnd(6.28),q=rnd(44);boom(W*.74+Math.cos(a)*q,92+Math.sin(a)*q,rnd(20,50),{k:3});sfx(rnd()<.3?'boom1':'boom0',W*.74,.35)}if(e.t>8&&!e.x){e.x=1;flash=1;ab=2;shake=9;for(let k=0;k<4;k++)shocks.push([W*.74,92,4+k*22,8]);for(let i=0;i<18;i++)boom(W*.74+rnd(-60,60),92+rnd(-60,60),rnd(60,120),{dl:rnd(.4),k:3});sfx('boom3',W*.7)}
 const i=TX.findIndex((q,k)=>e.t>=q[0]&&e.t<(TX[k+1]?TX[k+1][0]-.6:40));if(i!=e.i){e.i=i;$('cine').hidden=i<0;if(i>=0){$('cine').className=i>3?'big':'';$('cine').textContent=TX[i][1]}}if(e.t>39)endEnd()}
function endEnd(){if(state!='ending')return;$('cine').hidden=true;$('pad').style.visibility='';state='over';nameIn(title)}
function drawEnd(){const t=end.t,k=clamp((t-9)/10,0,1),e=k*k*(3-2*k);if(t<10){const a=t<8?1:Math.max(0,1-(t-8)*2);if(a>0){R.spr('glow',W*.74,92,{s:5,c:VI,a:.7*a,add:1});R.spr('b6',W*.74,92,{s:.62,c:[.8,.6,.8],a})}}if(t>8&&t<13)R.spr('ring',W*.74,92,{s:(t-8)*6,c:VI,a:Math.max(0,1-(t-8)/5),add:1});
 if(t>9)R.spr('home',lerp(W*1.5,W*.78,e),lerp(150,98,e),{s:lerp(.5,1,e)});
 const x=W*(t<9?.2:lerp(.2,.36,e))+Math.sin(t*.5)*6,y=132+Math.sin(t*.8)*7+(t>30?-((t-30)**2)*.1:0),z=lerp(.24,.44,e);for(let i=0;i<22;i++){const u=(i*73.7+T*(130+i*9))%(W+120),v=(i*47.3)%H;R.beam(W+40-u,v,W+50-u+i,v,1.1,[.6,.8,1],.12+.1*(i%3))}
 const E=x-69*z,Y=y-2*z,f=40+Math.sin(T*40)*7;R.spr('glow',E,Y,{s:2.2*z,c:BL,a:.9,add:1});R.beam(E,Y,E-f*1.6*z,Y+2,38*z,BL,.9);R.beam(E,Y,E-f*z,Y+1,17*z,WH,1);R.spr('SHIPBIG',x,y,{s:z});
 for(const f of fx)if(f.t>=0){const k=f.t/f.l;if(f.fl){R.spr('flare',f.x,f.y,{s:f.d/26,a:1-k,c:OR,add:1});continue}R.frame('X_boom'+f.v,Math.min(27,k*28|0),144,7,f.x,f.y,f.d*1.3,f.r,null,1)}for(const d of deb)R.spr('deb'+d.k,d.x,d.y,{r:d.r,s:d.s});for(const q of parts){const k=1-q.t/q.l;R.beam(q.x,q.y,q.x-q.vx*.02,q.y-q.vy*.02,q.s*2,q.c,k)}}

/* ---------- step ---------- */
function update(dt){T+=dt;for(const s of shocks){s[2]+=230*dt;s[3]*=1-3.2*dt}shocks=shocks.filter(s=>s[3]>.15&&s[2]<400);shake=Math.max(0,shake-dt*14);flash=Math.max(0,flash-dt*2.2);ab=Math.max(0,ab-dt*2.4);
 for(const q of parts){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=1-2*dt;q.vy*=1-2*dt}parts=parts.filter(q=>q.t<q.l);if(parts.length>420)parts.splice(0,parts.length-420);for(const q of deb){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=70*dt;q.r+=q.w*dt}deb=deb.filter(q=>q.t<q.l&&q.y<H+20);for(const f of fx)f.t+=dt;fx=fx.filter(f=>f.t<f.l);
 if(state=='ending'){stepEnd(dt);return}
 if(state!='play'){scroll+=20*dt;if(state=='title'&&!ov.hidden&&(idle+=dt)>16&&ov.classList.contains('title'))startDemo();return}
 if(demo){demo-=dt;ai(dt);if(demo<=0||dead>0){title();return}}
 if(chain&&!boss&&!(halt&&halt.length)&&(chT-=dt)<=0)chain=0;
 stT+=dt;const s=ST[stage];pcx=cx;pcy=cy;
 /* scroll */
 if(stage==3){const tt=path[path.length-1][0];if(!midN&&stT>47&&stT<50)mid();if(halt)stT-=dt;if(bossT<0&&!boss&&dead<=0||stT<tt)[cx,cy]=along(Math.min(stT,tt));if(stT>=tt+1&&bossT==-1)warn();while(evi<ev.length&&ev[evi][0]<=stT){const e=ev[evi++];run(e)}for(const c of CP[3])if(stT>c)cp=Math.max(cp,c)}
 else{const end=map.w-W;if(!midN&&cx>=MIDX(W)&&cx<MIDX(W)+260)mid();if(halt)0;else if(cx<end)cx=Math.min(end,cx+s.v*dt);else if(bossT==-1)warn();while(evi<ev.length&&ev[evi][0]<=cx+W+24)run(ev[evi++]);for(const c of CP[stage]){const q=Math.min(c,end-20);if(cx>q)cp=Math.max(cp,q)}}
 if(halt&&(halt.every(f=>f.dead)||halt[0].t>55)){for(const f of halt)if(!f.dead){f.dead=1}halt=null}
 const dx=cx-pcx,dy=cy-pcy;fgA+=((Math.abs(dx)>.1?1:0)-fgA)*dt*1.5;for(const w of wrecks){w.x-=dx;w.y-=dy;w.t+=dt}wrecks=wrecks.filter(w=>w.x>-60);scroll+=stage==3?dt*30+dx*.5:dx||dt*12;
 if(bossT>0){bossT-=dt;if(bossT<=0){bossT=0;BOSS[stage]();S.music(stage==LAST?'last':'boss');msg(null);sfx('roar',W*.8,1);shake=5;card(ST[stage].b,'頭目')}}
 stepMe(dt);
 if(stage==3&&cx>600&&T%3.6<2.1&&dead<=0&&p.x>1288-cx&&p.x<1362-cx)for(const y of[122,156,190])if(Math.abs(y-cy-p.y)<9)hurtMe();
 for(const f of fx)if(!f.a){f.x-=dx*.9;f.y-=dy*.9}for(const f of foes)if(f.g){f.x-=dx;f.y-=dy}
 /* foes */
 for(const f of foes){if(f.dead)continue;f.t+=dt;f.fl-=dt;f.ft-=dt;f.mz-=dt;f.up(f,dt);if(f.hp<1e8&&!boss&&!f.mid&&f.k!='qseg'&&(f.x<-46||f.x>W+260||f.y<-200||f.y>H+200)&&!(stage==3&&f.g))f.dead=1;if(stage==3&&f.g&&f.x<-70&&stT>62&&f.x<-500)f.dead=1;
  if(dead<=0&&p.inv<=0&&!p.in&&f.hp>0&&!f.dead&&near(f,p.x,p.y,4)){if(f.inv&&f.k=='boss')continue;hurtMe();if(f.hp<12&&!f.mid)hurt(f,12,f.x,f.y,1)}}
 stepShots(dt,dx,dy);foes=foes.filter(f=>!f.dead);
 /* enemy fire */
 for(const b of eb){b.t+=dt;if(b.ay)b.vy+=b.ay*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<-10||b.x>W+10||b.y<-10||b.y>H+10||solid(b.x,b.y))b.dead=1;else if(dead<=0&&!p.in&&Math.abs(b.x-p.x)<5+b.r*.8&&Math.abs(b.y-p.y-.5)<2.4+b.r*.8){b.dead=1;hurtMe()}}eb=eb.filter(b=>!b.dead);
 for(const b of beams){b.t+=dt;if(b.f){if(b.f.dead)b.t=99;else if(b.ox!==undefined){b.x=b.f.x+b.ox;b.y=b.f.y+b.oy}else if(b.t<b.warn){b.x=b.f.x+Math.cos(b.a)*30;b.y=b.f.y+Math.sin(b.a)*30}}
  if(!b.seg||b.t<b.warn||b.f){b.seg=[];let x=b.x,y=b.y,a=b.a,n=b.bounce?2:1,L=700;while(n-->0){let ex=x,ey=y;const ca=Math.cos(a),sa=Math.sin(a);let h=0;for(let d=0;d<L;d+=4){ex=x+ca*d;ey=y+sa*d;if(d>8&&solid(ex,ey)){h=1;break}if(ex<-30||ex>W+30||ey<-20||ey>H+20)break}b.seg.push([x,y,ex,ey]);if(!h||!b.bounce)break;a=solid(ex-ca*4,ey)||!solid(ex,ey-sa*5)?-a:PI-a;x=ex-ca*4;y=ey-sa*4;L*=.6}}
  if(b.t>=b.warn&&!b.on){b.on=1;sfx('beam',b.x,.8);shake=Math.max(shake,b.w/8)}
  if(b.on&&b.t<b.warn+b.dur&&dead<=0&&!p.in)for(const q of b.seg){const vx=q[2]-q[0],vy=q[3]-q[1],l=vx*vx+vy*vy||1,k=clamp(((p.x-q[0])*vx+(p.y-q[1])*vy)/l,0,1);if(hyp(p.x-q[0]-vx*k,p.y-q[1]-vy*k)<b.w*.42+2.5)hurtMe()}}
 beams=beams.filter(b=>b.t<b.warn+b.dur+.12);
 /* items */
 for(const i of items){if(i.k=='ore'){i.t+=dt;const d=hyp(p.x-i.x,p.y-i.y);if(dead<=0&&d<58){const k=(1-d/58)*900+160;i.vx+=(p.x-i.x)/d*k*dt;i.vy+=(p.y-i.y)/d*k*dt}else{i.vx+=(-38-i.vx)*dt*2;i.vy*=1-2*dt}i.x+=i.vx*dt;i.y+=i.vy*dt;if(solid(i.x,i.y))i.y+=i.y<112?40*dt:-40*dt;if(dead<=0&&d<13){i.dead=1;gain(100*mult());if(chain)chT=Math.max(chT,1.6);sfx('ore',i.x,.35,.03);spark(i.x,i.y,YE,3,60)}if(i.t>9)i.dead=1;continue}
  i.t+=dt;i.x-=(stage==3?10:22)*dt;i.y+=Math.sin(i.t*2.5)*6*dt;if(solid(i.x-8,i.y))i.y+=(i.y<112?30:-30)*dt;i.x=Math.max(i.x,i.t<14?16:-30);if(dead<=0&&Math.abs(i.x-p.x)<22&&Math.abs(i.y-p.y)<17){i.dead=1;take(i)}}items=items.filter(i=>!i.dead&&i.x>-20);
 /* a weak ship gets a supply carrier during long fights */
 if(boss&&!boss.over&&(boss.cr=(boss.cr||10)-dt)<0){boss.cr=12;if(!pod||pod.lv<2)SP.car(64)}
 /* end of the boss */
 if(boss&&boss.over){boss.end-=dt;if(!boss.fin){if(rnd()<dt*9)shake=Math.max(shake,4);if(boss.end<1.9&&!boss.im){boss.im=1;sfx('implode',boss.dx,.9)}if(boss.end<.7+(stage==3?.3:0))bossFin()}if(boss.end<=0&&outro<0){if(dead>0||lives<0){}else{outro=0;S.music('clear')}}}
 if(outro>=0){outro+=dt;if(outro>.9&&!boss.jet){boss.jet=1;sfx('jet',p.x,.9)}if(outro>2.6)clear()}}
function run(e){const k=e[1];SP[k](...e.slice(2))}
function warn(){bossT=2.6;S.music(null);sfx('warn',undefined,.8);msg(`警告<small>${ST[stage].b} 接近中</small>`,'warn')}
const GC=['b','r','y'],LN={b:'折射光',r:'雙螺旋光',y:'貼壁電弧'};
function take(i){gain(500*mult());sfx('item',p.x,.8);spark(i.x,i.y,i.k=='gem'?CY:YE,12,120);let t;if(i.k=='gem'){const c=GC[(i.t/1.5|0)%3];if(!pod){pod=mkPod(1,c);t='護核到手'}else{t=pod.lv<3?`${LN[c]}　護核 ${pod.lv+1} 級`:LN[c];pod.lv=Math.min(3,pod.lv+1);pod.col=c}}else if(i.k=='S'){t=p.spd<3?'加速':'加速已滿';p.spd=Math.min(3,p.spd+1)}else if(i.k=='M'){t='追蹤飛彈';p.mis=Math.min(2,p.mis+1)}else if(i.k=='B'){t='僚機';p.bits=Math.min(2,p.bits+1)}else{t='護盾補滿';p.sh=Math.max(1,df.sh)+(p.sh>=Math.max(1,df.sh)?1:0);p.sh=Math.min(3,p.sh)}toast(t);hud()}
function stepShots(dt,dx,dy){for(const s of shots){s.t=(s.t||0)+dt;let steps=s.k=='ref'?3:1;const d=dt/steps;while(steps--&&!s.dead){
  if(s.k=='mis'){if(!s.tg||s.tg.dead||s.tg.inv){let b=1e9;s.tg=null;for(const f of foes)if(!f.inv&&f.x<W&&f.x>p.x-20&&f.hp<1e8){const q=hyp(f.x-s.x,f.y-s.y);if(q<b){b=q;s.tg=f}}}const a=s.tg?Math.atan2(s.tg.y-s.y,s.tg.x-s.x):0,v=Math.min(300,70+s.t*420);if(s.t>.12){s.vx=lerp(s.vx,Math.cos(a)*v,Math.min(1,dt*8));s.vy=lerp(s.vy,Math.sin(a)*v,Math.min(1,dt*8))}if(rnd()<.7)parts.push({x:s.x-4,y:s.y,vx:-20,vy:rnd(-6,6),t:0,l:.25,s:1,c:[.6,.7,.9]})}
  if(s.k=='hel'){s.x+=s.vx*d;s.y=s.y0+Math.sin(s.ph+s.t*13)*s.am*Math.min(1,s.t*7)}
  else if(s.k=='arc'){if(!s.st){s.x+=s.vx*d;s.y+=s.vy*d;if(solid(s.x,s.y+s.sd*4)||s.y<5||s.y>H-5)s.st=1}else{s.x+=s.s*250*d-dx;s.y-=dy;let k=0;while(solid(s.x,s.y+s.sd*3)&&k++<5)s.y-=s.sd*3;if(k>5)s.dead=1;k=0;while(!solid(s.x,s.y+s.sd*6)&&s.y>5&&s.y<H-5&&k++<4)s.y+=s.sd*3}}
  else{s.x+=s.vx*d;s.y+=s.vy*d}
  if(s.k=='ref'){const hx=solid(s.x,s.y);if(hx||s.y<2||s.y>H-2){if(s.n--<=0){s.dead=1;break}const ox=s.x-s.vx*d,oy=s.y-s.vy*d,bx=solid(s.x,oy)&&hx,by=s.y<2||s.y>H-2||solid(ox,s.y)||!bx;s.x=ox;s.y=oy;if(by)s.vy*=-1;if(bx)s.vx*=-1;if(!s.vy)s.dead=1;s.tr.unshift([s.x,s.y]);s.hit.clear();spark(s.x,s.y,BL,3)}}
  else if(s.k=='wave'){if(s.lv<3&&solid(s.x+4,s.y)){s.dead=1;boom(s.x,s.y,30,{q:1});spark(s.x,s.y,CY,16,180)}}
  else if(s.k!='arc'&&solid(s.x+3,s.y)){s.dead=1;spark(s.x,s.y,s.k=='hel'?RD:OR,2,70)}
  if(s.x>W+30||s.x<-40||s.y<-20||s.y>H+20||s.t>3){s.dead=1;break}
  /* hits */
  if(s.k=='wave'){for(const b of eb)if(Math.abs(b.x-s.x)<14&&Math.abs(b.y-s.y)<s.r+2){b.dead=1;spark(b.x,b.y,CY,2)}}
  for(const f of foes){if(f.dead||f.hp<=0||!near(f,s.x,s.y,s.r))continue;if(s.k=='wave'){if(s.hit.has(f))continue;s.hit.add(f);const hp=f.hp;hurt(f,s.d,s.x,clamp(f.y||s.y,s.y-s.r,s.y+s.r));spark(s.x+6,s.y,CY,10,170);if(s.lv<3&&(f.inv||hp>s.d*1.2)){s.dead=1;break}continue}
   if(s.k=='ref'||s.k=='hel'){if(f.inv){s.dead=1;hurt(f,0,s.x,s.y);break}if(s.hit){if(s.hit.has(f))continue;s.hit.add(f);hurt(f,s.d,s.x,s.y)}else{hurt(f,s.d,s.x,s.y);s.dead=f.hp>0;if(s.dead)break}spark(s.x,s.y,s.k=='ref'?BL:RD,2);continue}
   if(s.k=='arc'){hurt(f,s.d,s.x,s.y);s.dead=1;spark(s.x,s.y,YE,5);break}
   hurt(f,s.d,s.x,s.y);s.dead=1;if(s.k=='mis'){boom(s.x,s.y,20,{q:1});sfx('boom0',s.x,.25)}else spark(s.x+2,s.y,OR,2);break}}
  if(s.tr){s.px=s.x;if(s.tr.length>6)s.tr.pop()}}
 shots=shots.filter(s=>!s.dead)}
function kill2(f){if(boss&&!boss.over&&f===boss.f)bossDown(f)}
{const k0=kill;kill=function(f){k0(f);if(!f.onDie)kill2(f)}}

/* ---------- drawing ---------- */
let LI=[];const lit=(x,y,r,c,k)=>LI.push([x,y,r,c[0]*k,c[1]*k,c[2]*k]);
function terrain(){const s=ST[stage],q=MAPS[stage];LI.sort((a,b)=>(b[3]+b[4]+b[5])*b[2]-(a[3]+a[4]+a[5])*a[2]);R.lights(LI);
 if(s.wall){const px=cx*.42%1020,w=1020;for(let x=-px;x<W;x+=w)R.quad2(2,2,1,2044,510,x,0,w,224,s.wall,1,.25)}
 if(q.ship){for(let i=0;i<6;i++){const x=i*221-cx;if(x<W+4&&x>-225)R.quad2(0,2+(i%3)*680,2+(i/3|0)*1000,663,969,x,-cy,221.05,323,s.ter,1,.9)}}
 else for(let i=Math.max(0,cx/680|0);i*680<cx+W&&i*680<q.w;i++){const k=Math.min(680,q.w-i*680);R.quad2(i/3|0,2,(i%3)*680+2,k*3,672,i*680-cx,0,k,224,s.ter,1,.9)}
 R.sprites()}
let scene=null;
function draw(){const s=ST[state=='title'||state=='load'&&!map?1:stage]||ST[1],q=shake>.1;R.begin({t:T,scroll,p:s,ox:q?rnd(-shake,shake):0,oy:q?rnd(-shake,shake)*.7:0});LI=[];
 if(state=='title'){title3d();fin(s);return}
 if(state=='load'){fin(s);return}
 if(state=='ending'){drawEnd();fin(ST[1]);return}
 if(s.planet){R.spr('planet',W*.66-scroll*.03,98,{s:.66});R.spr('moon',W*.16+30-scroll*.055,46,{s:.5})}if(stage==3)R.spr('moon',W*.8-scroll*.02,64,{s:.9})
 for(const f of fx)if(f.t>=0&&f.d>24&&!f.fl){const k=f.t/f.l;if(k<.45)lit(f.x,f.y,f.d*2.3,[1,.6,.3],(1-k/.45)*1.5)}
 for(const a of shots)if(a.k=='wave')lit(a.x,a.y,50+a.lv*34,[.3,.7,1],.7+a.lv*.28);if(p&&dead<=0&&p.chg>.2)lit(nose(),p.y,30+p.chg*40,[.3,.8,1],p.chg*.6);for(const b of beams)if(b.on)for(const g of b.seg)lit((g[0]+g[2])/2,(g[1]+g[3])/2,130,b.c,1);if(boss&&boss.f&&!boss.over&&boss.op)lit(boss.f.x,boss.f.y,120,stage==6?VI:RD,boss.op*.9);
 if(pod&&dead<=0&&p)lit(pod.x,pod.y,46,CY,.45);if(p&&dead<=0)lit(p.x+6,p.y,70,[.8,.85,1],.28);
 terrain();motes();
 if(stage==3&&cx>600){const ex=1292-cx,on=T%3.6<2.2;for(const y of[122,156,190]){const Y=y-cy,L=on?78+Math.sin(T*50+y)*8:16;R.beam(ex,Y,ex+L,Y,on?26:12,BL,.85);if(on)R.beam(ex,Y,ex+L*.6,Y,11,WH,.9);R.spr('glow',ex,Y,{s:on?1.1:.6,c:BL,add:1})}}
 if(boss&&!boss.fin&&boss.draw){if(boss.over){const j=rnd(-1.5,1.5);if(boss.x)boss.x+=j;if(boss.f)boss.f.fl=(T*16|0)%2?.05:0;boss.draw();if(boss.orb)R.spr('orb',boss.x,boss.y,{r:T,w:boss.f.fl>0?.3:0});if(boss.x)boss.x-=j;if(boss.end<1.9){const k=1-(boss.end-.7)/1.2;R.spr('glow',boss.dx,boss.dy,{s:1+k*5,c:WH,a:k,add:1});R.spr('ring',boss.dx,boss.dy,{s:7*(1-k),c:CY,a:k,add:1})}}else boss.draw()}
 for(const w of wrecks){if(w.k=='tur')R.spr('tbase',w.x,w.y+(w.c?-3:3),{sy:w.c?-1:1,c:[.3,.27,.26]});else R.spr('hatch',w.x,w.y,{sy:w.c?-1:1,c:[.3,.27,.26]});for(let i=0;i<4;i++){const k=(w.t*.7+i/4)%1;R.spr('puff',w.x+Math.sin(i*9+w.t)*3+k*-8,w.y+(w.c?k*26:-k*30),{s:.25+k*.7,c:[.32,.3,.3],a:(1-k)*.8,r:i+k})}if(rnd()<.02)spark(w.x,w.y,OR,3,60)}
 const Z=[...foes].sort((a,b)=>(a.z||0)-(b.z||0));const sg=f=>f.k=='wseg'||f.k=='qseg';for(let i=Z.length;i--;)if(sg(Z[i]))foe(Z[i]);for(const f of Z)if(!sg(f))foe(f);
 for(const i of items){if(i.k=='ore'){if(i.t>7&&(T*14|0)%2)continue;R.spr('glow',i.x,i.y,{s:.3,c:YE,a:.7,add:1});R.spr('ore'+((i.t*11|0)%6),i.x,i.y,{s:1});continue}const b=1+Math.sin(i.t*5)*.04;if(i.k=='gem'){const c=GC[(i.t/1.5|0)%3];R.spr('glow',i.x,i.y,{s:1.1,c:{r:RD,b:BL,y:YE}[c],a:.7,add:1});R.spr('gem_'+c,i.x,i.y,{s:b})}else{R.spr('glow',i.x,i.y,{s:1,c:WH,a:.3,add:1});R.spr('chip_'+i.k,i.x,i.y,{s:b})}}
 for(const a of shots)shot(a);
 if(p&&dead<=0&&!(p.inv>0&&!p.in&&(T*24|0)%2&&outro<0))me();if(pod&&state!='over'){R.spr('glow',pod.x,pod.y,{s:.9,c:CY,a:.45,add:1});R.spr(`pod${pod.lv}_${pod.f|0}`,pod.x,pod.y,{sx:pod.st=='rear'?-1:1})}
 for(const b of beams){const on=b.t>=b.warn,k=on?Math.max(0,1-Math.max(0,b.t-b.warn-b.dur)/.12):0;for(const g of b.seg){if(on){const w=b.w*(.9+.14*Math.sin(T*70));R.beam(g[0],g[1],g[2],g[3],w*2.6,b.c,.75*k);R.beam(g[0],g[1],g[2],g[3],w*1.1,WH,k)}else{R.beam(g[0],g[1],g[2],g[3],2,b.c,.35+.5*((b.t*12|0)%2));}}R.spr('glow',b.x,b.y,{s:on?b.w*.11:.3+b.t/b.warn*b.w*.06,c:b.c,add:1,a:.9})}
 for(const b of eb){const u=b.k;R.spr('glow',b.x,b.y,{s:u=='eB'?.5:.34,c:u=='eG'?GR:u=='eB'?OR:[1,.2,.5],a:.5,add:1});R.spr(u,b.x,b.y,{s:1+Math.sin(b.t*18)*.07})}
 for(const d of deb)R.spr('deb'+d.k,d.x,d.y,{r:d.r,s:d.s,a:Math.min(1,(d.l-d.t)*3)});
 for(const f of fx)if(f.t>=0){const k=f.t/f.l;if(f.fl){R.spr('flare',f.x,f.y,{s:f.d/26*(1+k),r:f.r,c:[1,.85,.6],a:1-k,add:1});R.spr('glow',f.x,f.y,{s:f.d/24,c:WH,a:1-k,add:1});continue}if(k<.3)R.spr('glow',f.x,f.y,{s:f.d/20*(1.5-k*2),c:OR,a:(1-k/.3)*.8,add:1});R.frame('X_boom'+f.v,Math.min(27,k*28|0),144,7,f.x,f.y,f.d*1.3,f.r,null,1)}
 for(const q of parts){const k=1-q.t/q.l,v=hyp(q.vx,q.vy)*.022;R.beam(q.x,q.y,q.x-q.vx*.022,q.y-q.vy*.022,q.s*2.2,q.c,k);if(v<1)R.spr('glow',q.x,q.y,{s:q.s*.1,c:q.c,a:k,add:1})}
 if(stage!=3&&fgA>.02){const q=scroll*1.7;for(let i=0;i<2;i++){const P_=W+420+i*170,x=W+160-(q+i*P_*.55)%P_;R.spr('fg'+stage,x,i?-9:H+9,{sy:i?-1:1,sx:i?-1:1,a:fgA})}}
 fin(s)}
const MO={1:[[1,.9,.75],.5],2:[[1,.35,.3],.9],3:[[.5,.9,1],.5],4:[[.6,.9,1],.8],5:[[.7,1,.35],1],6:[[.85,.45,1],1]};
function motes(){const[c,a]=MO[stage];for(let i=0;i<30;i++){const d=.5+(i%5)*.22,x=W+20-((i*61.7+scroll*d+T*(5+i%7))%(W+40)),y=(i*37.9+Math.sin(T*.5+i)*12+T*(i%3-1)*5)%H;R.spr('glow',x,y<0?y+H:y,{s:.05+.045*(i%4),c,a:a*(.35+.4*Math.sin(T*1.7+i*2)),add:1})}}
const fin=s=>R.end({t:T,flash:Math.min(.85,flash),ab,p:s,shocks});
function foe(f){const w=f.fl>0?.55:0;switch(f.k){
 case'none':f.dr&&f.dr(f);break;case'mid':f.dr(f,f.fl>0?.3:0);break;
 case'qseg':R.spr('wseg',f.x,f.y,{r:f.ang||0,s:f.s,w});break;
 case'dart':R.beam(f.x+13,f.y,f.x+20+(f.go?22:5),f.y-(f.go?Math.sin(f.a)*22:0),f.go?8:5,OR,.9);R.spr('dart',f.x,f.y,{r:-(f.a||0),w});break;
 case'maw':{const d=f.c?1:-1;for(let i=1;i<7;i++){const k=i/7;R.spr('wseg',lerp(f.bx,f.x,k)+Math.sin(k*3.1+f.t*2)*5*f.e,lerp(f.by,f.y,k),{r:f.ang+PI,s:.62+.1*(1-k),c:[.9,.75,.8]})}R.spr('maw'+(f.e>.75?2:f.e>.3?1:0),f.x,f.y,{r:f.ang-PI,w});break}
 case'lens':R.spr('glow',f.x,f.y,{s:1,c:VI,a:.5+.3*Math.sin(T*6),add:1});R.spr('lens'+((T*7|0)%4),f.x,f.y,{w});break;
 case'scarab':R.spr('scarab'+((f.wk|0)%4),f.x,f.y,{w});if(f.mz>0)R.spr('flare',f.x-4,f.y-10,{s:.6,c:OR,add:1});break;
 case'sentry':R.spr('glow',f.x,f.y,{s:.9,c:VI,a:.5,add:1});R.spr('sentry'+(((Math.round(-f.a/(PI/16))%8)+8)%8),f.x,f.y,{w});break;
 case'emis':R.spr('glow',f.x-Math.cos(f.a)*7,f.y-Math.sin(f.a)*7,{s:.35,c:OR,add:1});R.spr('emis',f.x,f.y,{r:f.a-PI,w});break;case'boss':break;
 case'gnat':R.spr('gnat'+((T*22+f.i|0)%4),f.x,f.y,{sx:f.back?-1:1,w});break;
 case'disc':R.spr('glow',f.x,f.y+6,{s:.5,c:OR,a:.6,add:1});R.spr('disc'+((T*12|0)%8),f.x,f.y,{w});break;
 case'walker':R.spr('walker'+((f.wk||0)*1|0)%4,f.x,f.y,{w});break;
 case'tur':{const i=((Math.round(-f.a/(PI/8))%16)+16)%16;R.spr('tbase',f.x,f.y+(f.c?-3:3),{sy:f.c?-1:1,w});R.spr('tgun'+i,f.x,f.y,{w});if(f.mz>0)R.spr('flare',f.x+Math.cos(f.a)*14,f.y+Math.sin(f.a)*14,{s:.5,c:OR,add:1});break}
 case'carrier':R.beam(f.x+16,f.y,f.x+30,f.y,6,OR,.8);R.spr('carrier',f.x,f.y,{w});break;
 case'gunship':R.beam(f.x+28,f.y,f.x+46+Math.sin(T*40)*4,f.y,9,OR,.9);R.spr('gunship',f.x,f.y,{w});break;
 case'whead':R.spr('whead',f.x,f.y,{r:(f.ang===undefined?PI:f.ang)-PI,w});break;
 case'wseg':R.spr('wseg',f.x,f.y,{r:(f.ang||0),s:f.s||1,w});break;
 case'spore':if(f.hot)R.spr('glow',f.x,f.y,{s:1+Math.sin(T*40)*.2,c:RD,add:1});R.spr('spore',f.x,f.y,{r:f.r,w});break;
 case'hatch':R.spr('hatch',f.x,f.y,{sy:f.c?-1:1,w});R.spr('glow',f.x,f.y,{s:.6,c:OR,a:.5+.3*Math.sin(T*8),add:1})}}
function shot(a){switch(a.k){
 case'wave':{const z=[0,.28,.5,1][a.lv],f=1+Math.sin(T*60)*.06;R.spr('glow',a.x,a.y,{s:z*3.4,c:BL,a:.7,add:1});R.spr('wave',a.x-10*z,a.y,{s:z*.72*f,add:1});R.spr('wave',a.x-10*z,a.y,{s:z*.72*f,a:.9});if(a.lv>1)for(let i=0;i<4;i++){const t=T*26+i*1.57;R.spr('glow',a.x-i*7*z,a.y+Math.sin(t)*a.r,{s:.26,c:CY,add:1})}break}
 case'ref':{let x=a.x,y=a.y,L=26;for(const t of a.tr){const d=hyp(x-t[0],y-t[1]);if(d<.1)continue;const k=Math.min(1,L/d),ex=lerp(x,t[0],k),ey=lerp(y,t[1],k);R.beam(x,y,ex,ey,8,[.15,.45,1],.9);R.beam(x,y,ex,ey,3.2,WH,1);L-=d;x=t[0];y=t[1];if(L<=0)break}break}
 case'hel':{const t=.016,py=a.y0+Math.sin(a.ph+(a.t-.02)*13)*a.am*Math.min(1,a.t*7),px=a.x-a.vx*.021;R.beam(a.x+a.vx*.016,a.y+(a.y-py)*.7,px,py,10,[1,.16,.25],.9);R.beam(a.x+a.vx*.016,a.y+(a.y-py)*.7,px,py,3.5,[1,.9,.9],1);break}
 case'arc':{const i=(a.t*18|0)%6;R.spr('glow',a.x,a.y,{s:.6,c:OR,a:.8,add:1});if(a.st)R.spr('fire'+i,a.x,a.y-a.sd*3,{sy:a.sd>0?1:-1,s:.95});else R.beam(a.x,a.y,a.x-a.vx*.04,a.y-a.vy*.06,8,YE,1);break}
 case'mis':R.spr('mis',a.x,a.y,{r:Math.atan2(a.vy,a.vx)});break;
 default:R.spr('glow',a.x,a.y,{s:.26,c:a.k=='sN'?OR:BL,a:.6,add:1});R.spr(a.k,a.x,a.y,{r:Math.atan2(a.vy,a.vx)})}}
function me(){const f=10+Math.sin(T*55)*2+(outro>1?18:0);R.beam(p.x-16,p.y-.6,p.x-16-f,p.y-.6,7,BL,.9);R.beam(p.x-16,p.y-.6,p.x-16-f*.55,p.y-.6,3.4,WH,1);R.spr('glow',p.x-17,p.y-.6,{s:.35,c:BL,add:1});
 R.spr('ship'+clamp(Math.round(4+p.bank*4),0,8),p.x,p.y);for(let i=0;i<p.bits;i++){const b=bitPos(i);R.spr('glow',b[0],b[1],{s:.4,c:CY,a:.6,add:1});R.spr('bit',b[0],b[1])}
 if(p.sh>0){const a=.13+.06*Math.sin(T*4);R.spr('ring',p.x+1,p.y+1,{sx:1.25,sy:.62,c:p.sh>1?CY:BL,a:a+.1*p.sh,add:1})}
 if(p.chg>.12){const k=p.chg/2,x=nose(),y=p.y+1,j=1+Math.sin(T*70)*.12;R.spr('glow',x,y,{s:(.3+k*1.15)*j,c:BL,add:1});R.spr('glow',x,y,{s:(.12+k*.5)*j,c:WH,add:1});if(p.chg>1)R.spr('flare',x,y,{s:(.4+k*.9)*j,c:CY,a:.9,r:T*3,add:1});if(p.chg>=1.8)R.spr('ring',x,y,{s:.5*((T*3)%1),c:WH,a:1-(T*3)%1,add:1})}}
function title3d(){const tall=W<330,x=W*(tall?.52:.34),y=tall?158:150,b=Math.sin(T*.9)*3,s=tall?.66:.74;R.spr('planet',W*(tall?.8:.72),tall?80:120,{s:tall?.62:.95});R.spr('moon',W*(tall?.16:.5),tall?196:36,{s:.42});for(let i=0;i<26;i++){const u=(i*73.7+T*(160+i*9))%(W+120),v=(i*47.3)%H;R.beam(W+40-u,v,W+40-u+14+i,v,1.3,[.5,.7,1],.16+.2*(i%3)/3)}
 const e=x-69*s,ey=y+b-2*s,f=46+Math.sin(T*40)*7;R.spr('glow',e-4,ey,{s:2.3*s,c:BL,a:.9,add:1});R.beam(e,ey,e-f*1.6*s,ey+4,38*s,BL,.9);R.beam(e,ey,e-f*s,ey+3,17*s,WH,1);R.spr('SHIPBIG',x,y+b,{s})}

/* ---------- interface ---------- */
let msgT=0,toT=0;
function msg(h,c=''){const m=$('msg');if(!h){m.hidden=true;return}m.hidden=false;m.className='';void m.offsetWidth;m.className='in '+c;m.innerHTML=h;msgT=0}
function say(h,t){msg(h);msgT=t}
function toast(t){$('toast').textContent=t;$('toast').hidden=false;toT=1.8}
let hS='';function hud(){const s=`${score}|${save.hi}|${stage}|${lives}|${p?[p.sh,p.spd,p.mis,p.bits]:''}|${pod?pod.lv+pod.col+(pod.st=='fly'||pod.st=='come'):''}|${state}`;if(s==hS)return;hS=s;$('hS').textContent=score.toLocaleString();$('hH').textContent=Math.max(save.hi,score).toLocaleString();$('hL').textContent=state=='title'?'–':stage;
 $('hV').textContent=Math.max(0,lives);const i=[];if(p&&state!='title'){if(p.sh)i.push(`<i class="s">護盾 ${p.sh}</i>`);if(pod)i.push(`<i class="${pod.col}">${LN[pod.col]} ${pod.lv}</i>`);if(p.spd)i.push(`<i>加速 ${p.spd}</i>`);if(p.mis)i.push(`<i>飛彈 ${p.mis}</i>`);if(p.bits)i.push(`<i>僚機 ${p.bits}</i>`)}$('hP').innerHTML=i.join('');
 const b=$('bPod');b.classList.toggle('off',!pod);b.querySelector('span').textContent=!pod?'護核':pod.st=='front'||pod.st=='rear'?'射出':'召回'}
let gk=-1;function gauge(){const k=p&&state=='play'?Math.round(p.chg/1.8*50)/50:0;if(k!=gk){gk=k;$('bChg').style.setProperty('--c',Math.min(1,k));$('bChg').classList.toggle('full',k>=1)}const b=$('boss');const c=$('combo');if(state=='play'&&chain>1&&!demo){c.hidden=false;const t=`<b class="num">×${mult()}</b><span>連鎖 <i class="num">${chain}</i></span>`;if(c._t!=t){c._t=t;c.innerHTML=t+'<u></u>'}c.lastChild.style.transform=`scaleX(${clamp(chT/2.6,0,1)})`}else c.hidden=true;
 if(halt&&halt.length){b.hidden=false;b.firstElementChild.textContent=MN[stage];b.querySelector('i').style.transform=`scaleX(${clamp(halt.reduce((a,f)=>a+Math.max(0,f.hp),0)/halt.max,0,1)})`}else if(boss&&!boss.over){b.hidden=false;b.firstElementChild.textContent=boss.n;let h=boss.f?boss.f.hp/boss.f.max:boss.fs.reduce((a,f)=>a+Math.max(0,f.hp),0)/boss.max;b.querySelector('i').style.transform=`scaleX(${clamp(h,0,1)})`}else b.hidden=true}
const on=(q,f)=>{const e=typeof q=='string'?ov.querySelector(q):q;if(e)e.onclick=ev=>{S.init();S.sfx('click',undefined,.6);f(ev)}};
function showOv(h,c=''){ov.className=c;cab.classList.toggle('menu',c=='title'||c=='help'&&state=='title');ov.innerHTML=h;ov.hidden=false;ov.scrollTop=0;charge(false);const b=ov.querySelector('.go');if(b&&matchMedia('(hover:hover)').matches)b.focus({preventScroll:true})}
function hideOv(){cab.classList.remove('menu');ov.hidden=true;ov.innerHTML=''}
function title(){state='title';boss=null;halt=null;demo=0;idle=0;$('demo').hidden=true;$('cine').hidden=true;$('pad').style.visibility='';msg(null);$('toast').hidden=true;S.engine(null);S.music('title');hud();
 const lv=Math.min(LAST,save.un);let sel=clamp(title.s||lv,1,lv);showOv(`<div class="lg"><h1><img src="logo.webp" alt="蝕星突擊" width="900" height="317"></h1></div><div class="mn"><button class="go">出擊</button><div class="pick"><button class="ar" id="sl" aria-label="上一關"><svg viewBox="0 0 24 24"><path d="M16 3v18L5 12z"/></svg></button><p><small>第 <span class="num" id="sn"></span> 關</small><b id="sm"></b> <span id="sg"></span></p><button class="ar" id="sr" aria-label="下一關"><svg viewBox="0 0 24 24"><path d="M8 3v18l11-9z"/></svg></button></div><div class="seg" role="radiogroup" aria-label="難度">${DF.map((d,i)=>`<button role="radio" data-d="${i}">${d.n}</button>`).join('')}</div><p class="tip" id="dd"></p><div class="two"><button class="alt" id="hp">操作說明</button><button class="alt" id="rk">排行榜</button><a class="alt" href="../">回陳列處</a></div></div>`,'title');
 const upd=()=>{title.s=sel;$('sn').textContent=sel;$('sm').textContent=ST[sel].n;const g=save.rk&&save.rk[sel];$('sg').textContent=g?'評價 '+g:'';$('sl').disabled=sel<2;$('sr').disabled=sel>=lv;df=DF[save.df];ov.querySelectorAll('[data-d]').forEach(b=>{const o=+b.dataset.d==save.df;b.classList.toggle('on',o);b.setAttribute('aria-checked',o)});$('dd').textContent=df.d};upd();
 on('.go',()=>go(sel,1));on('#sl',()=>{sel--;upd()});on('#sr',()=>{sel++;upd()});ov.querySelectorAll('[data-d]').forEach(b=>on(b,()=>{save.df=+b.dataset.d;keep();upd()}));on('#hp',()=>help(title));on('#rk',()=>ranks(title))}
const ic=(n,t)=>`<dt><img alt="" src="${R.icon(n)}"></dt><dd>${t}</dd>`;
function help(back){showOv(`<h2>操作說明</h2><dl>
<dt>移動</dt><dd>在畫面任何地方拖曳；鍵盤用方向鍵或 WASD</dd><dt>射擊</dt><dd>自動連射</dd><dt>蓄力</dt><dd>按住「蓄力」再放開，發射波動砲，共三段；鍵盤 X 或空白鍵</dd><dt>護核</dt><dd>按一下射出，再按一下召回；鍵盤 C 或 Shift。從前方接回就裝在機頭，從後方接回就裝在機尾</dd>
${ic('pod3_1','<b>護核</b>能擋子彈，碰到敵人會造成傷害，射出後會自己開火')}${ic('gem_b','<b>藍：折射光</b>碰到牆會反彈')}${ic('gem_r','<b>紅：雙螺旋光</b>集中、威力高')}${ic('gem_y','<b>黃：貼壁電弧</b>沿著地面和天花板前進')}<dt></dt><dd>結晶會輪流變色，等到想要的顏色再撿；再撿一顆護核升一級</dd>${ic('chip_S','<b>加速</b>')}${ic('chip_M','<b>追蹤飛彈</b>')}${ic('chip_B','<b>僚機</b>護住上下方')}${ic('chip_G','<b>護盾</b>')}${ic('ore1','<b>晶屑</b>靠近會自動吸過來，也能延長連鎖')}<dt>連鎖</dt><dd>短時間內連續擊墜，得分最高 8 倍；中彈就中斷</dd></dl><p class="tip">手機橫放時，遊戲畫面會鋪滿整個螢幕。</p><div class="stack"><button class="go">知道了</button></div>`,'help');on('.go',back)}
function pause(){if(demo){title();return}if(state!='play')return;state='pause';S.hold(true);showOv(`<h2>暫停</h2><div class="stack"><button class="go">繼續</button><button class="alt" id="hp">操作說明</button><button class="alt" id="bk">放棄並回到標題</button></div>`);const r=()=>{hideOv();state='play';S.hold(false)};on('.go',r);on('#hp',()=>help(()=>{state='play';S.hold(false);pause()}));on('#bk',()=>{S.hold(false);title()})}

/* ---------- input ---------- */
const mv={x:0,y:0},kd={};let drag=null,padB=[0,0,0];
function keys(){let x=(kd.ArrowRight||kd.KeyD?1:0)-(kd.ArrowLeft||kd.KeyA?1:0),y=(kd.ArrowDown||kd.KeyS?1:0)-(kd.ArrowUp||kd.KeyW?1:0);const g=(navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean))||null;
 if(g){const a=g.axes,b=i=>g.buttons[i]&&g.buttons[i].pressed;if(Math.abs(a[0])>.2)x=a[0];if(Math.abs(a[1])>.2)y=a[1];if(b(14))x=-1;if(b(15))x=1;if(b(12))y=-1;if(b(13))y=1;const c=b(0)||b(7),q=b(2)||b(5),s=b(9);if(c!=padB[0]){padB[0]=c;charge(c)}if(q&&!padB[1])launch();padB[1]=q;if(s&&!padB[2])pause();padB[2]=s}
 const m=hyp(x,y);return m>1?[x/m,y/m]:[x,y]}
addEventListener('pointerdown',()=>{idle=0;if(demo){S.init();title()}else if(state=='ending'&&end.t>1.5){endEnd()}},true);addEventListener('keydown',()=>{idle=0;if(demo)title();else if(state=='ending'&&end.t>1.5)endEnd()},true);
cab.addEventListener('pointerdown',e=>{S.init();if(e.target.closest('button,#ov'))return;if(!drag)drag={id:e.pointerId,x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const k=W/cv.clientWidth*(W<330?1.15:1.3);mv.x+=(e.clientX-drag.x)*k;mv.y+=(e.clientY-drag.y)*k;drag.x=e.clientX;drag.y=e.clientY});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(drag&&e.pointerId==drag.id)drag=null});
cab.addEventListener('touchmove',e=>{if(!e.target.closest('#ov'))e.preventDefault()},{passive:false});cab.addEventListener('contextmenu',e=>e.preventDefault());
const bc=$('bChg');let chgId=null;bc.addEventListener('pointerdown',e=>{S.init();chgId=e.pointerId;if(state=='play')charge(true)});for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(e.pointerId===chgId){chgId=null;charge(false)}});
$('bPod').addEventListener('pointerdown',()=>{launch();hud()});$('bPause').onclick=()=>{S.init();state=='pause'?ov.querySelector('.go').click():pause()};
const muteUI=()=>{S.mute(!!save.mute);$('snd').style.display=save.mute?'none':''};$('bMute').onclick=()=>{S.init();save.mute=save.mute?0:1;keep();muteUI()};
const CH=['KeyX','Space','KeyJ'],PO=['KeyC','ShiftLeft','ShiftRight','KeyK'];
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;S.init();if(!ov.hidden){if(e.code=='Escape'&&state=='pause')ov.querySelector('.go').click();return}if(/Arrow|Space/.test(e.code))e.preventDefault();if(e.repeat)return;kd[e.code]=1;if(CH.includes(e.code))charge(true);if(PO.includes(e.code))launch();if(e.code=='KeyP'||e.code=='Escape')pause()});
addEventListener('keyup',e=>{kd[e.code]=0;if(CH.includes(e.code))charge(false)});addEventListener('blur',()=>{for(const k in kd)kd[k]=0;charge(false);pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

/* ---------- loop ---------- */
function fit(){const r=$('view').getBoundingClientRect();if(!r.width||!r.height)return;W=clamp(Math.round(H*r.width/r.height),250,486);R.size(W,clamp(Math.ceil(r.height*(window.devicePixelRatio||1)/H*2)/2,1.5,rsMax));if(p)p.x=Math.min(p.x,W-16);if(path)path=PATH(W)}
let prev=0,acc=0,slow=0,cnt=0;const DT=1/60;
function tick(dt){if(stop>0){stop-=dt;return}if(slowT>0){slowT-=dt;dt*=.38}if(state!='pause')update(dt);if(msgT>0&&(msgT-=dt)<=0)msg(null);if(toT>0&&(toT-=dt)<=0)$('toast').hidden=true}
function frame(t){requestAnimationFrame(frame);const d=t-prev;prev=t;acc=Math.min(.1,acc+d/1000);if(d<200){slow+=d;if(++cnt==120){if(slow/cnt>21&&rsMax>1.5){rsMax=Math.max(1.5,Math.min(rsMax,R.rs)-.5);fit()}slow=cnt=0}}
 while(acc>=DT){acc-=DT;tick(DT)}draw();hud();gauge()}
R.init(cv,k=>$('load').style.setProperty('--k',k)).then(()=>{muteUI();fit();new ResizeObserver(fit).observe($('view'));$('load').hidden=true;title();requestAnimationFrame(frame)})
 .catch(e=>{console.error(e);$('load').textContent=e.message=='webgl'?'這個瀏覽器沒有開啟 WebGL，無法顯示遊戲畫面。請更新瀏覽器，或換一台裝置。':'素材載入失敗，請重新整理頁面。'});
})();
