/* 烈風旋翼: an original vertical helicopter shooter */
{
const $=i=>document.getElementById(i),W=240,TAU=Math.PI*2;let H=380;
const cv=$('cv'),R=window.Render,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;
const KEY='lie-feng-v1';let save={hi:0,diff:1,mute:false,cont:null};try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
const PATHS=[[141.9,144.3,145.7,146.1,145.4,144.0,142.1,139.9,137.8,135.9,134.5,133.6,133.5,134.0,135.0,136.3,137.7,138.9,139.7,139.8,139.0,137.3,134.6,130.9,126.4,121.4,116.1,110.8,105.9,101.6,98.1,95.7,94.3,93.9,94.6,96.0,97.9,100.1,102.2,104.1,105.5,106.4,106.5,106.0,105.0,103.7,102.3,101.1,100.3,100.2,101.0,102.7,105.4,109.1,113.6,118.6,123.9,129.2,134.1,138.4],[161.7,160.2,157.3,153.3,148.5,143.4,138.2,133.3,129.1,125.7,123.3,121.9,121.4,121.5,122.0,122.7,123.0,122.8,121.8,119.8,116.7,112.7,107.9,102.5,96.9,91.4,86.5,82.5,79.6,78.2,78.3,79.8,82.7,86.7,91.5,96.6,101.8,106.7,110.9,114.3,116.7,118.1,118.6,118.5,118.0,117.3,117.0,117.2,118.2,120.2,123.3,127.3,132.1,137.5,143.1,148.6,153.5,157.5,160.4,161.8],[116.7,116.7,116.3,115.8,115.5,115.5,116.0,117.2,119.0,121.6,124.8,128.4,132.3,136.2,139.9,143.1,145.5,147.1,147.7,147.3,145.9,143.8,141.0,137.9,134.7,131.5,128.7,126.5,124.8,123.7,123.3,123.3,123.7,124.2,124.5,124.5,124.0,122.8,121.0,118.4,115.2,111.6,107.7,103.8,100.1,96.9,94.5,92.9,92.3,92.7,94.1,96.2,99.0,102.1,105.3,108.5,111.3,113.5,115.2,116.3],[128.3,125.3,123.2,122.0,121.5,121.6,122.1,122.7,123.0,122.8,121.9,120.1,117.4,113.8,109.5,104.6,99.6,94.7,90.3,86.7,84.2,82.9,82.9,84.3,86.8,90.3,94.5,99.1,103.7,108.0,111.7,114.7,116.8,118.0,118.5,118.4,117.9,117.3,117.0,117.2,118.1,119.9,122.6,126.2,130.5,135.4,140.4,145.3,149.7,153.3,155.8,157.1,157.1,155.7,153.2,149.7,145.5,140.9,136.3,132.0],[111.1,109.1,106.3,103.0,99.2,95.5,91.9,89.0,86.8,85.7,85.9,87.2,89.8,93.5,97.9,102.9,108.2,113.3,118.0,122.0,125.1,127.3,128.6,129.1,129.0,128.4,127.7,127.2,127.1,127.6,128.9,130.9,133.7,137.0,140.8,144.5,148.1,151.0,153.2,154.3,154.1,152.8,150.2,146.5,142.1,137.1,131.8,126.7,122.0,118.0,114.9,112.7,111.4,110.9,111.0,111.6,112.3,112.8,112.9,112.4]];

/* ---------- tables ---------- */
const WPN={G:{n:'機砲',d:'直線彈幕，升級後加寬'},R:{n:'火箭',d:'命中後爆炸，波及旁邊的敵人'},V:{n:'電弧',d:'自動連到最近的敵人，再跳向下一個'},B:{n:'迴旋刃',d:'左右擺動前進，貫穿敵人並切掉子彈'}};
const ITEM={G:['機砲',WPN.G.d],R:['火箭',WPN.R.d],V:['電弧',WPN.V.d],B:['迴旋刃',WPN.B.d],P:['強化','武器升一級，最高五級'],X:['炸彈','炸彈加一枚'],H:['維修','護甲全滿']};
const CARGO={gun:{n:'戰車砲',s:'cgun',t:'自動瞄準開砲'},pod:{n:'火箭艙',s:'cpod',t:'齊射追蹤火箭'},wall:{n:'裝甲板',s:'cwall',t:'替你擋下子彈'},beam:{n:'雷射塔',s:'cbeam',t:'光束貫穿正前方'}},SLOTS=2;
const KEYS=[['移動','拖曳畫面，或方向鍵／WASD'],['射擊','全程自動'],['吊掛','打壞砲台或飛彈車後，飛到發光的殘骸上方就會吊起來，替你作戰。最多同時吊兩個'],['投放','按鈕或 X 鍵。把吊著的東西砸出去，一次一個，爆炸會清掉附近敵彈'],['炸彈','按鈕或 C 鍵。大範圍轟炸，短時間無敵'],['星章','炸毀建築會掉。連續撿到，分數越來越高，漏掉就重算'],['暫停','P 鍵或右上角按鈕']];
const DIFF=[{n:'輕鬆',b:.8,f:1.4,h:.85,a:4},{n:'標準',b:1,f:1,h:1,a:3},{n:'王牌',b:1.2,f:.72,h:1.12,a:3}];
const WA={deep:[.01,.10,.10],mid:[.05,.24,.22],lit:[.55,.80,.74],sun:[1,1,.9],sunk:.8,storm:0,cl:[1,1,1],amb:[1,1,1],vig:.5,gain:[1.03,1.01,.98],lift:[.01,.012,.012]};
const STAGES=[
 {n:'黃沙補給線',g:'g1',path:0,boss:'scorpion',mark:[.25,.17,.1],d:'補給卡車會沿著公路逃走，全滅一隊就掉補給。',p:{...WA,amb:[1.02,.98,.92],cl:[1,.94,.82],gain:[1.05,1.01,.95]}},
 {n:'翠河峽谷',g:'g2',path:1,river:1,boss:'vulture',mark:[.12,.14,.07],d:'砲艇在河面巡邏。飛彈車藏在樹林邊，打壞就能吊走火箭艙。',p:{...WA,amb:[1,1.01,.95]}},
 {n:'不沉港',g:'g3',sea:1,boss:'kraken',mark:[.12,.12,.13],d:'碼頭火力很密。炸油槽可以順便帶走旁邊的敵人。',p:{...WA,deep:[.008,.05,.11],mid:[.04,.16,.27],lit:[.95,.72,.55],sun:[1.3,.95,.65],amb:[1,.95,.90],cl:[1,.88,.78],gain:[1.05,1,.98]}},
 {n:'白嶺隘口',g:'g4',path:2,snow:1,boss:'colossus',mark:[.28,.29,.33],d:'風雪裡視線很差，先看清楚子彈再移動。',p:{...WA,amb:[.96,1,1.06],cl:[.95,.98,1],gain:[.99,1.01,1.04]}},
 {n:'熔鐵要塞',g:'g5',ember:1,boss:'canopy',mark:[.10,.08,.09],d:'裝甲車隊從中央跑道一路開過來。',p:{...WA,amb:[1,.90,.86],cl:[.52,.42,.42],vig:.8,gain:[1.05,.98,.95],lift:[.022,.008,.012]}},
 {n:'珊瑚環礁',g:'g6',sea:1,isle:1,boss:'conch',mark:[.24,.19,.12],d:'新敵機「夜蛾」速度很快。島上的雷射塔打壞後可以吊走。',p:{...WA,deep:[.01,.13,.20],mid:[.04,.32,.38],lit:[.75,1,.95],sun:[1.2,1.15,1],amb:[1.03,1.01,.97],gain:[1.04,1.02,1]}},
 {n:'霓虹都心',g:'g7',roof:1,boss:'wyrm',mark:[.10,.09,.15],d:'成對的電塔會拉起電網，打掉其中一座就能通過。',p:{...WA,amb:[.92,.92,1.10],cl:[.30,.28,.46],vig:.75,gain:[1,.99,1.07],lift:[.014,.008,.030]}},
 {n:'廢鐵墓場',g:'g8',path:3,ember:1,boss:'magnet',mark:[.13,.10,.08],d:'機械蟹躲在廢鐵堆裡。頭目的磁鐵會把你吸過去，記得往下拉開距離。',p:{...WA,amb:[1.12,1.05,.97],cl:[.66,.56,.48],gain:[1.05,1,.95],lift:[.016,.010,.006]}},
 {n:'雷雲高原',g:'g9',path:4,rain:1,storm:1,boss:'gemini',mark:[.13,.14,.14],d:'地上出現細線就是落雷的位置，快點離開。',p:{...WA,amb:[1.16,1.2,1.3],cl:[.52,.58,.68],vig:.65,gain:[.98,1.01,1.06],lift:[.010,.014,.026]}},
 {n:'天軸',g:'g10',boss:'axis1',mark:[.16,.18,.20],d:'最後一關。「天軸」外殼打開後才是真正的決戰，留一點東西吊著。',p:{...WA,amb:[.94,1,1.02],cl:[.60,.72,.74],vig:.7,gain:[1,1.02,1.03],lift:[.008,.016,.018]}}];
const LAST=STAGES.length-1,LEN=92;
/* enemies: s sprite, r radius, hp, pts, air, gun, f first shot, drop cargo, star medals */
const TY={wasp:{air:1,hp:2.2,r:10,pts:100,gun:'aim',turn:1},hound:{air:1,hp:34,r:18,pts:1200,gun:'fan3',z:1},mule:{air:1,hp:170,r:22,pts:6000,gun:'fan5',z:2},
 tank:{s:'tk',hp:13,r:11,pts:300,gun:'aim',tur:.62,turn:1,grab:.22,c:'gun'},truck:{s:'trk',hp:9,r:10,pts:200,turn:1},jeep:{s:'jp',hp:4,r:8,pts:150,gun:'aim',turn:1},sam:{hp:15,r:12,pts:500,gun:'homing',turn:1,grab:.75,c:'pod'},
 pit:{hp:20,r:12,pts:500,gun:'aim3',tur:.78,grab:.6,c:'gun'},fuel:{hp:14,r:13,pts:600,star:2,blast:46},depot:{hp:38,r:17,pts:1000,star:3,grab:.35,c:'wall'},dish:{hp:18,r:13,pts:800,star:2,spin:1},tent:{hp:8,r:12,pts:300,star:1},
 car0:{hp:48,r:16,pts:800,star:2},car1:{hp:58,r:16,pts:1500,gun:'fan3',tur2:1,grab:.6,c:'wall'},boat:{hp:16,r:11,pts:400,gun:'aim',tur:.55,wake:1},dd:{hp:95,r:20,pts:3000,gun:'fan5',tur3:1,wake:1,drop:'P'},
 moth:{air:1,hp:5,r:11,pts:250,gun:'aim2',turn:1,jet:1},crab:{hp:26,r:13,pts:700,gun:'fan3',turn:1,tur:.6,grab:.4,c:'gun'},tower:{hp:30,r:12,pts:900,gun:'strike',grab:.7,c:'beam'}};
const BOSS={
 scorpion:{n:'採礦魔像「鐵蠍」',hp:900,core:[0,-14],ty:.27,pat:['aim','saw','ring','fan','saw','wall'],ro:[],parts:[{t:'gun',x:18,y:-42,hp:70,g:'aim3'},{t:'sawarm',x:61,y:75,hp:110,g:'none',r:20}]},
 vulture:{n:'三旋翼砲艇「老鷲」',air:1,hp:1050,core:[0,-8],ty:.25,sway:34,pat:['rocket','gust','fan','spiral','rocket','ring'],ro:[[0,-10,1.25],[84,-5,1.1]],parts:[{t:'gun',x:46,y:-8,hp:80,g:'aim3'},{t:'hit',x:84,y:-5,hp:130,g:'fan3',r:15},{t:'gun',x:0,y:30,hp:80,g:'aim2',one:1}]},
 kraken:{n:'氣墊戰艦「潮王」',hp:1250,core:[0,2],ty:.30,pat:['mine','beam','ring','rocket','mine','wall'],ro:[],parts:[{t:'gun',x:50,y:-11,hp:90,g:'aim3'},{t:'gun',x:0,y:87,hp:100,g:'aim2',one:1},{t:'gun',x:0,y:-77,hp:90,g:'aim2',one:1},{t:'hit',x:48,y:43,hp:110,g:'fan3',r:17},{t:'hit',x:48,y:-59,hp:110,g:'aim3',r:17}]},
 colossus:{n:'步行要塞「霜巨人」',hp:1350,core:[0,-15],ty:.27,legs:1,pat:['stomp','eye','fan','stomp','spiral','eye'],ro:[],parts:[{t:'gun',x:20,y:21,hp:100,g:'aim3'},{t:'gun',x:0,y:-51,hp:100,g:'aim2',one:1},{t:'hit',x:46,y:19,hp:130,g:'fan3',r:13},{t:'hit',x:46,y:-45,hp:130,g:'aim3',r:13}]},
 canopy:{n:'空中要塞「天蓋」',air:1,hp:2100,core:[0,-5],ty:.28,sway:8,pat:['cross','rocket','ring','mine','beam','spiral','wall'],ro:[[78,-73,.92],[78,67,.92]],parts:[{t:'rot',x:78,y:-73,hp:150,g:'aim3',r:18},{t:'rot',x:78,y:67,hp:150,g:'fan3',r:18},{t:'gun',x:48,y:-3,hp:110,g:'aim3'},{t:'gun',x:0,y:45,hp:120,g:'aim2',one:1},{t:'gun',x:0,y:-55,hp:120,g:'aim2',one:1}]},
 conch:{n:'海上堡壘「大法螺」',hp:1550,core:[0,0],ty:.30,spin:.2,pat:['ring','mine','spiral','wall','cross','rocket'],ro:[],parts:[{t:'gun',x:74,y:0,hp:120,g:'aim3'},{t:'gun',x:0,y:74,hp:120,g:'aim2',one:1},{t:'gun',x:0,y:-74,hp:120,g:'aim2',one:1},{t:'hit',x:52,y:52,hp:130,g:'fan3',r:13},{t:'hit',x:52,y:-52,hp:130,g:'aim3',r:13}]},
 wyrm:{n:'機械大蛇「虹蛟」',air:1,snake:1,hp:1250,core:[0,0],ty:.3,pat:['fan','rocket','ring','beam','spiral'],ro:[],parts:[0,1,2,3,4,5,6].map(i=>({t:'gun',x:0,y:0,seg:i,hp:105,g:i%3==0?'fan3':'aim2',one:1,r:19}))},
 magnet:{n:'廢鐵魔王「磁山」',hp:1750,core:[0,-22],ty:.27,pat:['pull','fan','saw2','ring','pull','wall','rocket'],ro:[],parts:[{t:'mag',x:64,y:56,hp:190,g:'fan3',r:20},{t:'gun',x:0,y:-54,hp:130,g:'aim2',one:1},{t:'hit',x:40,y:-4,hp:130,g:'aim3',r:12}]},
 gemini:{n:'雙生砲艇「風神・雷神」',air:1,twin:1,hp:900,core:[0,1],ty:.27,sway:12,pat:['bolt','fan','rocket','bolt','spiral','ring'],ro:[[52,-4,.6]],parts:[{t:'gun',x:30,y:6,hp:95,g:'aim3'}]},
 axis1:{n:'最終要塞「天軸」',hp:1250,core:[0,0],ty:.29,spin:.13,p2:'axis2',pat:['ring','cross','mine','spiral','beam','wall'],ro:[],parts:[{t:'gun',x:68,y:0,hp:140,g:'aim3'},{t:'gun',x:0,y:68,hp:140,g:'aim2',one:1},{t:'gun',x:0,y:-68,hp:140,g:'aim2',one:1},{t:'hit',x:48,y:48,hp:140,g:'fan3',r:14},{t:'hit',x:48,y:-48,hp:140,g:'homing',r:14}]},
 axis2:{n:'天軸「全開放」',hp:2000,core:[0,0],ty:.31,spin:-.24,z:1.075,pat:['cross','bolt','spiral','mine','beam','ring','rocket','wall'],ro:[],parts:[{t:'gun',x:58.7,y:58.7,hp:150,g:'aim3'},{t:'gun',x:58.7,y:-58.7,hp:150,g:'fan3'},{t:'hit',x:83,y:0,hp:150,g:'homing',r:13},{t:'hit',x:0,y:83,hp:150,g:'aim2',one:1,r:13},{t:'hit',x:0,y:-83,hp:150,g:'aim2',one:1,r:13}]}};

/* ---------- state ---------- */
let state='title',paused=false,T=0,shake=0,flash=0,stop=0,score=0,stage=0,st=STAGES[0],stT=0,gy=0,SV=34,D=DIFF[1],lives=3,ext=200000,chain=0,half=false;
let lasers=[],p=null,E=[],eb=[],sh=[],fx=[],it=[],wr=[],decal=[],ev=[],parts=[],shocks=[],haz=[],arcs=[],pops=[],clouds=[],bombs=[],trucks=null,boss=null,win=0,uid=0;
const lvl=()=>stage+1;

/* ---------- sound ---------- */
const SFX={boom:['boom0',.5],mid:['boom1',.75],big:['boom2',.95],end:['boom3',1],hit:['hit',.28],hurt:['hurt',.9],item:['item',.8],swap:['swap',.5],warn:['warn',.8],click:['click',.8],coin:['coin',.4],hook:['hook',.9],drop:['drop',.7],power:['fuse',.7],rocket:['rocket',.35],rail:['rail',.9],zig:['tesla',.7],aim:['aim',.35],arc:['tesla',.16],splash:['splash',.4],wind:['wind',.8],ready:['ready',.8],low:['low',.5]};
function sfx(k,x,v=1){const q=SFX[k];q&&Snd.sfx(q[0],x,q[1]*v,k=='arc'?.22:k=='big'?.12:.05)}Snd.mute(save.mute);

/* ---------- particles ---------- */
function pt(n,x,y,o){if(parts.length<520)parts.push(Object.assign({n,x,y,vx:0,vy:0,r:rnd(TAU),vr:0,s0:1,s1:1,a:1,l:.6,t:0,lay:1,c:null,add:false,dr:0,fi:0},o))}
function sparks(x,y,n,v,c=[1,.8,.4]){for(let i=0;i<n;i++){const a=rnd(TAU),q=rnd(.3,1)*v;pt('streak',x,y,{vx:Math.cos(a)*q,vy:Math.sin(a)*q,r:a+Math.PI/2,s0:rnd(.5,.9),s1:.1,l:rnd(.25,.6),c,add:true,dr:3,lay:2})}}
function smoke(x,y,s,o){pt('smoke'+(rnd(3)|0),x,y,Object.assign({s0:s*.5,s1:s*1.5,vr:rnd(-.8,.8),l:rnd(.6,1.1),a:.5,c:[.26,.25,.25],fi:.1,vy:SV*.8},o))}
function shock(x,y,r,a,l=.5){if(!calm)shocks.push({x,y,r,a,l,t:0})}
function boom(x,y,z=0,g){const q=[38,72,128][z];fx.push({x,y,v:rnd(2)|0,r:rnd(TAU),d:q*rnd(.88,1.15),t:0,l:[.5,.8,1.15][z]*rnd(.9,1.1),g});pt('glow',x,y,{s0:[2,3.6,7][z],s1:.4,l:[.16,.24,.4][z],c:[1,.72,.36],add:true,lay:2,a:.9});sparks(x,y,[5,11,20][z],[90,150,230][z]);
 if(z){for(let i=0;i<z*5;i++){const a=rnd(TAU),v=rnd(40,130)*z*.7;pt('deb'+(rnd(4)|0),x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,s0:rnd(.5,1.1),s1:.3,vr:rnd(-14,14),l:rnd(.5,1.1),dr:1.6,lay:2})}for(let i=0;i<z*2;i++)smoke(x+rnd(-8,8)*z,y+rnd(-8,8)*z,.9*z*.7,{l:rnd(1,1.7),a:.42})}
 if(z==2){shock(x,y,110,24);stop=Math.max(stop,.05)}else if(z)shock(x,y,46,8,.32)}
const mark=(x,y,s)=>{decal.push({x,y,s,r:rnd(TAU),sm:rnd(2.5,5)});if(decal.length>26)decal.shift()};

/* ---------- ground ---------- */
/* x of the road or river at a point on the screen */
function road(y){if(st.path===undefined)return 120;const P=PATHS[st.path],q=(((y-gy%480+240)%480+480)%480)/8,i=q|0,f=q-i;return P[i%60]*(1-f)+P[(i+1)%60]*f}
const landX=s=>st.roof?(s<0?pick([22,76]):pick([164,218])):st.isle?(s<0?rnd(14,30):rnd(212,228)):st.sea||st.river?(s<0?rnd(16,34):rnd(206,224)):st.g=='g5'?(s<0?rnd(18,62):rnd(178,222)):s<0?rnd(20,70):rnd(170,220);

/* ---------- spawning ---------- */
function add(k,x,y,o){const t=TY[k],e=Object.assign({k,t,s:t.s||k,x,y,a:Math.PI/2,v:0,hp:t.hp*D.h*(1+stage*.065),r:t.r,tm:0,f:rnd(.6,1.8),fl:0,id:++uid},o);e.h0=e.hp;E.push(e);return e}
const after=(d,f)=>{ev.push([stT+d,f]);ev.sort((a,b)=>a[0]-b[0])},line=(n,g,f)=>{for(let i=0;i<n;i++)after(i*g,()=>f(i))};
const AIRW=[
 ()=>{const d=pick([-1,1]);line(5,.32,()=>add('wasp',W/2-d*78,-16,{v:92,mv:t=>t>.9&&t<2.4?-d*.9:0}))},
 ()=>{const x=rnd(70,170);for(let i=-2;i<=2;i++)add('wasp',x+i*24,-16-Math.abs(i)*15,{v:76,mv:t=>t>1.9?i*.3:0})},
 ()=>{const d=pick([-1,1]),y=rnd(50,H*.32);line(5,.36,()=>add('wasp',d>0?-16:W+16,y,{a:d>0?0:Math.PI,v:88,mv:t=>t>.9&&t<2.5?d*.85:0}))},
 ()=>{for(const d of[-1,1])line(3,.4,()=>add('wasp',W/2+d*40,-16,{v:100,mv:t=>t>1.4&&t<2.6?-d*2.5:0}))},
 ()=>line(4,.55,i=>add('wasp',rnd(24,W-24),-16,{v:64,hunt:1}))];
const MOTHW=[()=>{const d=pick([-1,1]);line(4,.3,i=>add('moth',W/2-d*90+d*i*10,-16,{v:128,mv:t=>t>.7&&t<1.9?-d*1.25:0}))},()=>{for(const d of[-1,1])line(3,.34,()=>add('moth',d<0?-16:W+16,46,{a:d<0?.35:Math.PI-.35,v:122,mv:t=>t>.8&&t<1.7?-d*1.1:0}))},()=>{for(let i=-1;i<2;i++)add('moth',120+i*46,-16-Math.abs(i)*22,{v:100,hunt:1})}];
/* a pair of towers joined by an arc that switches on and off */
function gate(a,b,y=-26){const q=[add('tower',a,y,{solo:0}),add('tower',b,y-rnd(-16,16),{solo:0})];hazard({q:1,zig:1,link:q,loop:3.1,warn:1.6,dur:1.4,w:7,c:[.35,.75,1],get:()=>[q[0].x,q[0].y-10,q[1].x,q[1].y-10]})}
const strike=(x,dl=0)=>hazard({zig:1,x:clamp(x,8,W-8),t:-dl,warn:1,dur:.28,w:9,c:[.45,.75,1],q:dl>0,get:h=>[h.x,-10,h.x,H+10]});
const TEAM=()=>{const g={n:4,k:0};line(4,.9,()=>add('truck',0,-18,{road:1,v:-16,grp:g,off:0}))};
const ROAD=(k,n,gap=1,off=0,v=16)=>line(n,gap,i=>add(k,0,-20,{road:1,v,off:off*(i%2?1:-1)}));
const CROSS=(k,d,y)=>{const e=add(k,d>0?-18:W+18,rnd(40,y||H*.34),{vx:d*rnd(20,30)});e.hd=d>0?Math.PI/2:-Math.PI/2};
function site(s){const x=landX(s),k=pick(stage>4?['tower','depot','pit','dish','fuel']:stage==3?['dish','tent','pit','depot']:stage==4?['depot','fuel','pit','dish']:['tent','depot','fuel','pit','dish']);add(k,x,-34);if(Math.random()<.6){const q=pick(['tent','pit','fuel']);add(q,clamp(x+rnd(-30,30),16,W-16),-74)}}
function script(){const e=[],at=(t,f)=>e.push([t,f]);let i=0;const g=3.5-stage*.13;
 for(let t=2.5;t<LEN-7;t+=g*rnd(.85,1.15),i++)at(t,stage>4&&i%3==1?MOTHW[(i+stage)%3]:AIRW[(i*2+(i>>1)+stage)%AIRW.length]);
 for(let t=4,j=0;t<LEN-6;t+=4.2-stage*.13,j++)at(t,()=>site(j%2?1:-1));
 for(const t of[8,31,56,78])at(t,st.sea?()=>{const g={n:3,k:0};for(let j=0;j<3;j++)add('boat',120+(j-1)*30,-30-j*26,{v:8,grp:g})}:TEAM);
 for(const[t,x]of[[15,70],[25,175],[38,120],[62,60],[66,180],[74,120]])at(t,()=>add('hound',x,-34,{drop:Math.random()<.6?pick(['P','G','R','V','B']):null}));
 for(const t of[20,49,70])at(t,()=>{add('sam',landX(-1),-20,{a:Math.PI/2});if(stage)add('sam',landX(1),-46)});
 at(45,()=>{say('<small>大型運輸直升機</small>攔截',1.8);add('mule',pick([85,155]),-64,{drop:'P',drop2:'X'})});if(stage>2)at(71,()=>add('mule',120,-64,{drop:'P'}));
 if(stage==0)for(const t of[12,22,35,42,52,64,83])at(t,()=>{ROAD('tank',2,1.3);if(stT>40)CROSS('jeep',pick([-1,1]))});
 if(stage==1)for(const t of[5,12,19,27,36,52,60,68,76,84])at(t,()=>{ROAD('boat',1+(stT>30),1.4,13,6);if(stT>24)add('pit',landX(pick([-1,1])),-20)});
 if(stage==2){for(const t of[13,36,60,80])at(t,()=>add('dd',pick([95,145]),-76,{v:-6}));for(const t of[6,18,28,42,53,68,75])at(t,()=>{add('tank',landX(-1),-18,{v:-10,hd:0});add('tank',landX(1),-40,{v:12,hd:Math.PI});add('boat',rnd(95,145),-30,{v:10})})}
 if(stage==3)for(const t of[5,11,18,26,34,41,52,59,65,73,81])at(t,()=>{ROAD('tank',2,.9,14);if(stT>25)CROSS('tank',pick([-1,1]))});
 if(stage==4)for(const t of[6,17,28,39,52,64,76])at(t,()=>{const x=pick([104,136]);for(let j=0;j<4;j++)add(j%2?'car1':'car0',x,-40-j*67,{v:14,train:1});add('tank',landX(pick([-1,1])),-18,{v:8,hd:Math.PI})});
 if(stage==5){for(const t of[6,14,23,34,51,59,67,76])at(t,()=>{for(let j=0;j<2;j++)add('boat',rnd(92,150),-24-j*34,{v:8});if(stT>20)add('crab',landX(pick([-1,1])),-20,{v:-8,hd:Math.PI})});for(const t of[29,63])at(t,()=>add('dd',120,-76,{v:-4}))}
 if(stage==6)for(const t of[6,15,26,37,53,62,72,82])at(t,()=>{ROAD(pick(['jeep','tank']),3,.7,12);const l=pick([[22,76],[164,218],[76,164]]);gate(l[0],l[1])});
 if(stage==7)for(const t of[5,12,19,28,37,51,58,66,74,83])at(t,()=>{CROSS('crab',pick([-1,1]),H*.4);ROAD(pick(['tank','sam']),2,1,10);if(stT>30)add('crab',rnd(30,210),-22,{hd:Math.PI,vx:rnd(-10,10)})});
 if(stage==8){for(let t=6;t<LEN-7;t+=4.6)at(t,()=>{strike(p.x+rnd(-14,14));strike(rnd(14,226),.35);if(stT>45)strike(rnd(14,226),.7)});for(const t of[9,18,27,38,54,64,75])at(t,()=>{ROAD('tank',3,.8,12);add('sam',landX(pick([-1,1])),-20)})}
 if(stage==9)for(const t of[6,15,24,34,52,60,69,78])at(t,()=>{if((t/3|0)%2){const x=pick([106,134]);for(let j=0;j<3;j++)add(j%2?'car0':'car1',x,-40-j*67,{v:12,train:1})}else gate(70,170);CROSS('crab',pick([-1,1]),H*.36)});
 if(st.boss=='axis1')at(LEN-8,()=>R.pre(0).catch(()=>{}));
 at(LEN/2+1,()=>{half=true;save.cont={s:stage,h:1,w:p.w,l:p.lv};store()});
 at(LEN-5,()=>{say('<small>警告　巨大反應接近</small>'+BOSS[st.boss].n.replace(/.*「|」/g,''),3.2,1);sfx('warn');Snd.music(null)});
 at(LEN,()=>{spawnBoss();Snd.music('boss')});return e.sort((a,b)=>a[0]-b[0])}
function newP(){return{x:W/2,y:H+30,hp:D.a,w:'G',lv:1,bomb:3,inv:2.5,cd:0,bank:0,dead:0,in:1,cargo:[],q:0}}
function startStage(n,o={}){stage=n;st=STAGES[n];E=[];eb=[];sh=[];fx=[];it=[];wr=[];decal=[];parts=[];shocks=[];haz=[];arcs=[];pops=[];bombs=[];boss=null;win=0;stT=0;gy=0;stop=0;half=false;clouds=[];for(let i=0;i<3;i++)clouds.push(cloud(rnd(H)));
 if(!p||o.fresh)p=newP();if(o.w)p.w=o.w,p.lv=o.l;p.y=H+30;p.x=W/2;p.in=1;p.inv=2.5;p.dead=0;p.hp=D.a;ev=script();
 if(o.h){stT=LEN/2+.5;ev=ev.filter(q=>q[0]>stT);half=true}state='play';paused=false;hideOv();$('boss').hidden=true;save.cont={s:n,h:o.h?1:0,w:p.w,l:p.lv};store();say(`<small>第 ${n+1} 關</small>${st.n}`,2.6);Snd.music('stage'+(n+1))}
const cloud=y=>({i:rnd(4)|0,x:rnd(-10,W+10),y,v:rnd(60,95),z:rnd(.7,1.2),f:pick([-1,1])});

/* ---------- player ---------- */
function shot(x,y,a,v,d,o){sh.push(Object.assign({x,y,vx:Math.sin(a)*v,vy:-Math.cos(a)*v,d,w:3,l:2,k:'M'},o))}
function near(x,y,R,ex,cone){let t=null,b=R;for(const e of E)if(!e.dead&&!ex?.has(e)&&e.y>-4&&e.y<H){const d=hyp(e.x-x,e.y-y)-e.r*.6;if(d<b&&(!cone||e.y<y-4&&Math.abs(e.x-x)<(y-e.y)*.75+14)){b=d;t=e}}return t}
function fire(dt){p.cd-=dt;if(p.cd>0)return;const L=p.lv-1,x=p.x,y=p.y-16;
 if(p.w=='G'){p.cd=.075;const n=[2,3,4,5,6][L],s=[0,.05,.09,.13,.17][L];for(let i=0;i<n;i++){const k=i-(n-1)/2;shot(x+k*5,y+Math.abs(k)*2,k*s*.55,440,.95,{k:'M'})}Snd.sfx('gun0',x,.34,.05);p.mz=.05}
 if(p.w=='R'){p.cd=[.36,.44,.38,.44,.38][L];const n=[1,2,2,3,3][L];for(let i=0;i<n;i++){const k=i-(n-1)/2;shot(x+k*13,y+4,k*.07,190,5.6+L*.9,{k:'R',w:5,acc:520,sp:22+L*3})}Snd.sfx('rocket',x,.4);Snd.sfx('cannon',x,.3);p.mz=.05}
 if(p.w=='V'){p.cd=.075;const d=[1.55,1.9,2.25,2.6,3][L],n=[1,2,2,3,4][L],seen=new Set();let a={x,y},t=near(x,y,175+L*14,seen,1);if(!t){arcs.push({a:[x,y,x+rnd(-7,7),y-90-L*10],t:0,w:.8})}else for(let i=0;i<=n&&t;i++){arcs.push({a:[a.x,a.y,t.x,t.y],t:0,w:1+L*.16});hurtE(t,i?d*.55:d);seen.add(t);a=t;t=near(a.x,a.y,64,seen)}sfx('arc',x);p.mz=.05}
 if(p.w=='B'){p.cd=[.34,.38,.32,.36,.30][L];const n=[1,2,2,3,3][L];for(let i=0;i<n;i++)sh.push({k:'B',x,y,x0:x,d:2.9+L*.32,w:9,l:2.4,tm:0,am:[24,30,40,44,54][L],ph:i/n*TAU,hits:new Map(),vx:0,vy:-215});Snd.sfx('shotgun',x,.28)}}
function useBomb(){if(state!='play'||paused||p.dead||p.in>0||win)return;if(p.bomb<1){sfx('low');return}p.bomb--;p.inv=Math.max(p.inv,1.9);bombs.push({x:p.x,y:p.y-10,ty:clamp(p.y-H*.34,70,H),t:0,big:1});sfx('drop',p.x)}
function useHook(){if(state!='play'||paused||p.dead||win)return;const c=p.cargo.shift();if(!c){sfx('low');return}const t=near(p.x,p.y-40,150,null)||{x:p.x,y:p.y-130};bombs.push({x:c.x,y:c.y,tx:t.x,ty:t.y,t:0,c:c.k});sfx('drop',p.x)}
function blastAt(b){const R_=b.big?118:62,d=b.big?95:60;boom(b.x,b.y,2);sfx(b.big?'end':'big',b.x);shake=b.big?11:6;if(b.big&&!calm)flash=.75;for(let i=0;i<(b.big?10:3);i++){const a=rnd(TAU),q=rnd(.3,.95)*R_;after(i*.05,()=>boom(b.x+Math.cos(a)*q,b.y+Math.sin(a)*q,1))}shock(b.x,b.y,R_*2,40,.8);for(const e of[...E])if(!e.dead&&hyp(e.x-b.x,e.y-b.y)<R_+e.r)hurtE(e,d);for(const o of eb)if(b.big||hyp(o.x-b.x,o.y-b.y)<R_*1.25)zapB(o);mark(b.x,b.y,b.big?2.4:1.5)}
const zapB=o=>{if(!o.dead){o.dead=1;score+=10;pt('flare',o.x,o.y,{s0:.6,s1:.1,l:.25,c:[.5,1,.8],add:true,lay:2})}};
function hurt(){if(p.inv>0||p.dead||win||p.in>0)return;p.hp--;p.inv=1.6;shake=6;sfx('hurt');boom(p.x,p.y,0);if(navigator.vibrate)try{navigator.vibrate(50)}catch(e){}if(p.hp<=0){p.dead=.01;boom(p.x,p.y,2);sfx('big');shake=9;for(const c of p.cargo)wr.push({k:c.k,x:c.x,y:c.y,t:0});p.cargo=[];if(p.lv>1)it.push({k:'P',x:clamp(p.x,30,W-30),y:p.y-30,t:0,n:0,fix:1})}}
function gain(n){score+=n;if(score>=ext){ext+=ext<500000?300000:500000;lives++;say('增加一架機體',1.6);sfx('ready')}}
function take(i){sfx(i.k=='P'?'power':'item',i.x);gain(500);pt('ring',i.x,i.y,{s0:.3,s1:2,l:.35,c:[1,.95,.7],add:true,lay:2});sparks(i.x,i.y,9,110,[1,.95,.6]);
 if(i.k=='P'){if(p.lv<5)p.lv++;else gain(3000);say(`${WPN[p.w].n}　${p.lv} 級`,.9)}else if(i.k=='X')p.bomb=Math.min(6,p.bomb+1);else if(i.k=='H')p.hp=D.a;else{if(p.w==i.k)p.lv=Math.min(5,p.lv+1);p.w=i.k;p.cd=0;say(`<small>換裝</small>${WPN[i.k].n}　${p.lv} 級`,1)}}
const drop=(k,x,y)=>it.push({k:k||pick(['G','R','V','B']),x:clamp(x,18,W-18),y:clamp(y,16,H*.6),t:0,n:0,cy:!k||'GRVB'.includes(k)});

/* ---------- damage ---------- */
function hurtE(e,d){if(e.dead||e.y<-14||e.boss&&(boss.in>0||boss.dying))return;e.hp-=d;e.fl=.07;if(e.hp<=0)kill(e)}
function kill(e){e.dead=1;if(e.boss){partDown(e);return}const t=e.t,z=e.r>17?2:e.r>10.5?1:0;gain(t.pts);boom(e.x,e.y,z,!t.air);sfx(['boom','mid','big'][z],e.x);if(z)shake=Math.max(shake,z*2);if(t.pts>=500)pops.push({n:t.pts,x:e.x,y:e.y,t:0,l:.9});if(!t.air&&!t.wake)mark(e.x,e.y,e.r/13);
 if(e.grp&&++e.grp.k==e.grp.n){drop(null,e.x,e.y);gain(1500);pops.push({n:1500,x:e.x,y:e.y-10,t:0,l:1.2})}
 if(e.drop||t.drop)drop(e.drop||t.drop,e.x,e.y);if(e.drop2)drop(e.drop2,e.x+22,e.y-10);
 for(let i=0;i<(t.star||0);i++)it.push({k:'*',x:e.x+(i-((t.star-1)/2))*15,y:e.y+rnd(-5,5),t:rnd(1),n:0});
 if(t.grab&&Math.random()<t.grab&&wr.length<4&&!t.wake)wr.push({k:t.c,x:e.x,y:e.y,t:0});
 if(t.blast){boom(e.x,e.y,2,1);sfx('big',e.x);for(const o of E)if(!o.dead&&!o.t?.air&&!o.boss&&hyp(o.x-e.x,o.y-e.y)<t.blast)o.fuse=.12+rnd(.12)}}

/* ---------- enemy fire ---------- */
function bul(x,y,a,v,o){if(eb.length>230)return;v*=D.b*(1+stage*.03);eb.push(Object.assign({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:2.6},o))}
const aim=(x,y)=>p?Math.atan2(p.y-y,p.x-x):Math.PI/2;
const GUN={aim:2.3,aim2:2.2,aim3:3,fan3:2.7,fan5:3.2,homing:3.6,strike:4.4};
function gun(e,k){const x=e.x,y=e.y;if(k=='none'||!k||p.dead||p.in>0||x<4||x>W-4||y<6||y>(e.boss?H*.7:p.y-34))return;const a=aim(x,y);if(hyp(p.x-x,p.y-y)<44)return;
 if(k=='aim')bul(x,y,a,84);if(k=='aim2')for(const d of[-.07,.07])bul(x,y,a+d,98,{big:1,r:3.8});if(k=='aim3')for(const d of[-.22,0,.22])bul(x,y,a+d,82);if(k=='fan3')for(const d of[-.34,0,.34])bul(x,y,Math.PI/2+d,76);if(k=='fan5')for(let i=-2;i<3;i++)bul(x,y,a+i*.27,72);
 if(k=='strike'){if(e.solo===0)return;const n=a;hazard({zig:1,q:1,warn:.95,dur:.25,w:8,c:[.45,.75,1],link:[e],get:()=>[e.x,e.y-10,e.x+Math.cos(n)*300,e.y-10+Math.sin(n)*300]});sfx('aim',x);return}
 if(k=='homing'){eb.push({x,y,vx:rnd(-20,20),vy:-40,r:3.4,k:'eG',home:2.1,sp:92*D.b});sfx('rocket',x)}pt('flare',x+Math.cos(a)*8,y+Math.sin(a)*8,{s0:.7,s1:.1,l:.1,c:[1,.7,.3],add:true,lay:2})}

/* ---------- bosses ---------- */
function spawnBoss(){const d=BOSS[st.boss];boss={d,k:st.boss,x:W/2,y:-130,in:3.2,t:0,pt:1,pi:0,ang:0,pat:null,hp:0,dying:0,wr:[]};boss.q=(o,sx,tw)=>{const e={boss:1,tw,seg:o.seg,t:{air:d.air,pts:3000},k:o.t,dx:sx*o.x,dy:o.y,hp:o.hp*D.h,r:o.r||11,g:o.g,tm:0,f:rnd(2,4),fl:0,x:0,y:-200,id:++uid};e.h0=e.hp;E.push(e)};boss.core=tw=>{const d=boss.d,c={boss:1,core:1,tw,t:{air:d.air,pts:20000*(stage+1)},dx:d.core[0],dy:d.core[1],hp:d.hp*D.h,r:16,tm:0,fl:0,f:1e9,x:0,y:-200,id:++uid};c.h0=c.hp;E.push(c);return c};boss.fill=()=>{for(const tw of boss.d.twin?[0,1]:[undefined]){for(const o of boss.d.parts)for(const s of o.one?[0]:[-1,1])boss.q(o,s,tw);const c=boss.core(tw);if(tw)boss.c1=c;else boss.c=c}};boss.fill();if(d.snake){boss.tr=[];for(let i=0;i<400;i++)boss.tr.push([W/2,-130-i*2]);boss.sd=[];boss.sp=[]}
 $('boss').hidden=false;$('boss').firstElementChild.textContent=d.n}
function partDown(e){gain(e.t.pts);pops.push({n:e.t.pts,x:e.x,y:e.y,t:0,l:1.1});if(e.core&&boss.d.twin&&[boss.c,boss.c1].some(c=>!c.dead)){boss.off=e.tw;boss.r=1;if(boss.c===e)boss.c=boss.c1;for(const o of E)if(!o.dead&&o.tw===e.tw){o.dead=1;boom(o.x,o.y,1)}for(let i=0;i<4;i++)boom(e.x+rnd(-40,40),e.y+rnd(-40,40),2);sfx('end');shake=8;if(!calm)flash=.7;boss.fall={x:boss.x+boss.tx[e.tw],y:boss.y+boss.ty_[e.tw],t:0,tw:e.tw};say('<small>剩下一架</small>'+(e.tw?'風神':'雷神'),1.5,1);boss.pt=1.5;boss.pat=null;drop('H',e.x,e.y+30);return}
 if(e.core&&boss.d.p2){const b=boss;b.tf=.01;b.pat=null;eb=[];haz=[];for(const o of E)if(!o.dead){o.dead=1;boom(o.x,o.y,1)}b.wr=[];sfx('end');stop=.3;shock(b.x,b.y,260,60,1);if(!calm)flash=1;Snd.music(null);$('boss').hidden=true;p.hp=D.a;drop('X',W/2,60);wr.push({k:pick(['gun','pod','beam']),x:60,y:H*.5,t:0},{k:'wall',x:180,y:H*.5,t:0});return}
 if(e.core){boss.dying=.01;eb=[];haz=[];for(const o of E)if(!o.dead){o.dead=1;boom(o.x,o.y,1)}$('boss').hidden=true;Snd.music(null);sfx('end');stop=.35;shock(boss.x,boss.y,260,60,1);if(!calm)flash=1;return}
 boom(e.x,e.y,2);sfx('big',e.x);shake=5;if(e.seg!==undefined)boss.sd[e.seg]=1;else if(e.tw===undefined)boss.wr.push([e.dx,e.dy,e.k]);if(Math.random()<.5)drop(pick([null,'P','X','H']),e.x,e.y)}
function hazard(o){haz.push(Object.assign({t:0,warn:1.1,dur:.6,w:12,c:[1,.5,.16]},o));if(!o.q)sfx('aim',W/2)}
/* the serpent: a head on a looping course, cars following its trail */
function snakeStep(b,dt){const v=b.sd.filter(Boolean).length,u=b.u=(b.u||0)+dt*(.62+v*.045),k=clamp(1-b.in/3.2,0,1),e=k*k*(3-2*k),X=W/2+Math.sin(u*1.05)*84*e,Y=-130+(H*.27+Math.sin(u*1.63+.4)*H*.17+130)*e,d=hyp(X-b.x,Y-b.y);if(d>.05)b.hd=Math.atan2(X-b.x,-(Y-b.y));b.x=X;b.y=Y;if(d>.4||!b.tr.length)b.tr.unshift([X,Y]);if(b.tr.length>900)b.tr.pop();
 let need=50,i=0,[x,y]=[X,Y],seg=0;b.sp.length=0;for(const q of b.tr){const l=hyp(q[0]-x,q[1]-y);need-=l;if(need<=0){b.sp[seg]=[q[0],q[1],Math.atan2(x-q[0],-(y-q[1]))];if(++seg>6)break;need=42}x=q[0];y=q[1]}}
function bossStep(dt){const b=boss,d=b.d,c=b.c;b.t+=dt;if(b.dying){b.dying+=dt;b.y+=dt*(d.air?26:SV*.3);if(b.dying<3&&Math.random()<dt*17){boom(b.x+rnd(-80,80),b.y+rnd(-80,80),pick([0,1,1,2]));sfx(pick(['boom','mid','big']));shake=4}if(b.dying>3&&!b.gone){b.gone=1;sfx('end');if(!calm)flash=1;for(let i=0;i<9;i++)boom(b.x+rnd(-80,80),b.y+rnd(-80,80),2)}if(b.dying>5){state='clear';clearScreen()}return}
 if(b.tf>0){const a=b.tf;b.tf+=dt;if(b.tf<1.5&&Math.random()<dt*20){boom(b.x+rnd(-80,80),b.y+rnd(-80,80),pick([0,1,1]));shake=3;sfx(pick(['boom','mid']),b.x)}if(a<1.5&&b.tf>=1.5){b.d=BOSS[d.p2];b.k=d.p2;b.nd=0;say('<small>外殼展開</small>天軸全開放',2.4,1);sfx('kai');shake=7;if(!calm)flash=.9;shock(b.x,b.y,260,60,1)}if(b.tf>3.4){b.tf=0;b.fill();b.pi=0;b.pt=1.2;b.r=0;b.pat=null;Snd.music('final');$('boss').hidden=false;$('boss').firstElementChild.textContent=b.d.n}b.rot=(b.rot||0)+(b.d.spin||0)*dt*(b.tf?4:1);return}
 if(b.fall){const f=b.fall;f.t+=dt;f.y+=46*dt;f.x+=(f.tw?24:-24)*dt;if(Math.random()<dt*14)boom(f.x+rnd(-30,30),f.y+rnd(-30,30),pick([0,1]));if(f.t>2.2){boom(f.x,f.y,2);sfx('big',f.x);b.fall=null}}
 if(d.spin)b.rot=(b.rot||0)+d.spin*dt*(b.r?1.45:1);if(d.twin){const a=b.t*.55,one=b.off!==undefined,s=one?Math.max(0,1-(b.ot=(b.ot||0)+dt)/1.5):1;b.tx=[Math.cos(a)*60*s,-Math.cos(a)*60*s];b.ty_=[Math.sin(a)*30*s,-Math.sin(a)*30*s]}
 if(d.snake)snakeStep(b,dt);const ty=H*d.ty+(H<420?10:0);if(d.snake){if(b.in>0){b.in-=dt;return}}else if(b.in>0){b.in-=dt;const k=1-Math.max(0,b.in)/3.2;b.y=-130+(ty+130)*k*k*(3-2*k);b.x=W/2;return}
 if(!d.snake){b.x=W/2+Math.sin(b.t*.5)*(d.sway||16);b.y=ty+Math.sin(b.t*.8)*9}
 const rage=c.hp<c.h0*.45;if(rage&&!b.r){b.r=1;say('<small>裝甲破損</small>猛攻',1.5,1);sfx('warn');shock(b.x,b.y,240,40,.9);for(let i=0;i<6;i++)boom(c.x+rnd(-50,50),c.y+rnd(-40,40),1);drop('H',b.x,b.y+40)}
 b.pt-=dt;if(b.pt<=0){b.pat=d.pat[b.pi++%d.pat.length];b.pd={ring:1.8,aim:1.6,fan:2,wall:2.4,spiral:2.8,rocket:1,saw:.5,mine:1.2,beam:2.2,stomp:2.4,eye:2.8,cross:4.2,gust:3.2,pull:3.2,bolt:1.6,saw2:.5}[b.pat];b.pc=0;b.pt=b.pd+(rage?1.1:1.9)*D.f}
 if(!b.pat)return;b.pd-=dt;b.pc-=dt;if(b.pat=='gust'&&b.pd>0&&!p.dead)p.y=Math.min(H-18,p.y+34*dt);if(b.pat=='pull'&&b.pd>0&&!p.dead&&E.some(e=>e.k=='mag'&&!e.dead||e.core)){const m=E.filter(e=>e.k=='mag'&&!e.dead).sort((u,v)=>Math.abs(u.x-p.x)-Math.abs(v.x-p.x))[0]||c,l=hyp(m.x-p.x,m.y-p.y)||1;p.x=clamp(p.x+(m.x-p.x)/l*46*dt,12,W-12);p.y=Math.max(24,p.y+(m.y-p.y)/l*46*dt);for(const o of p.cargo){o.vx+=(m.x-o.x)*2.2*dt;o.vy+=(m.y-o.y)*2.2*dt}b.pl=m}else b.pl=null;if(b.pd<=0){b.pat=null;return}if(b.pc>0||p.dead)return;const q=b.pat,x=c.x,y=c.y,a=aim(x,y);
 if(q=='ring'){b.pc=.6;b.ang+=.17;const n=14+rage*4;for(let i=0;i<n;i++)bul(x,y,b.ang+i/n*TAU,66)}
 if(q=='aim'){b.pc=.34;for(const e of[-.16,0,.16])bul(x,y,a+e,100,{big:1,r:3.8})}
 if(q=='fan'){b.pc=.5;for(let i=-4;i<=4;i++)bul(x,y+20,Math.PI/2+i*.21+(b.ang^=1)*.1,74)}
 if(q=='wall'){b.pc=.8;const g=rnd(24,W-70);for(let i=8;i<W;i+=17)if(i<g||i>g+48)bul(i,b.y+30,Math.PI/2,60)}
 if(q=='spiral'){b.pc=.09;b.ang+=.35;for(let i=0;i<2+rage;i++)bul(x,y,b.ang+i*TAU/(2+rage),78)}
 if(q=='rocket'){b.pc=.16;b.mi=(b.mi||0)+1;eb.push({x:x+(b.mi%2?-1:1)*48,y:y+20,vx:(b.mi%2?-1:1)*70,vy:-20,r:3.4,k:'eG',home:1.8,sp:104*D.b});sfx('rocket',x)}
 if(q=='saw'){b.pc=9;for(const s of[-1,1])if(E.some(e=>e.k=='sawarm'&&!e.dead&&e.dx*s>0)||rage)eb.push({x:b.x+s*61,y:b.y+75,vx:s*(58+rage*16),vy:64,r:9,k:'saw',bn:3});sfx('rail',x,.6)}
 if(q=='mine'){b.pc=.24;eb.push({x:x+rnd(-20,20),y:y+10,vx:rnd(-70,70),vy:rnd(50,110),r:5,k:'eM',mine:rnd(1.5,2.3),dr:1})}
 if(q=='beam'){b.pc=9;const X=clamp(p.x,30,W-30);for(const o of rage?[X,W-X]:[X])hazard({w:26,warn:1.2,dur:.8,q:o!=X,get:()=>[o,b.y+40,o,H+30]});sfx('aim',X)}
 if(q=='eye'){b.pc=9;const s=pick([-1,1]);hazard({w:10,warn:1,dur:1.7,c:[1,.2,.12],get:h=>{const k=clamp((h.t-h.warn)/h.dur,0,1),n=Math.PI/2+s*(.95-1.75*k);return[b.x,b.y+64,b.x+Math.cos(n)*640,b.y+64+Math.sin(n)*640]}})}
 if(q=='cross'){b.pc=9;const n=4,r0=rnd(TAU),s=pick([-1,1]);for(let i=0;i<n;i++)hazard({w:8,warn:1.2,dur:2.9,q:i,c:[1,.45,.14],get:h=>{const n=r0+i*TAU/4+s*.32*Math.max(0,h.t-h.warn);return[c.x+Math.cos(n)*18,c.y+Math.sin(n)*18,c.x+Math.cos(n)*640,c.y+Math.sin(n)*640]}})}
 if(q=='stomp'){b.pc=.62;b.sl=(b.sl||0)+1;const s=b.sl%2?1:-1,X=b.x+s*64,Y=b.y+(b.sl%4<2?46:-30);shake=5;sfx('mid',X);shock(X,Y,70,14,.4);for(let i=0;i<8;i++)smoke(X+rnd(-10,10),Y+rnd(-6,6),.7,{c:[.85,.9,.96],vx:rnd(-50,50)});b.st=[s,.35];const n=11+rage*3;for(let i=0;i<n;i++)bul(X,Y,i/n*TAU+rnd(.3),60)}
 if(q=='pull'){b.pc=.5;sfx('arc',x);for(let i=-2;i<=2;i++)bul(x,y,Math.PI/2+i*.36+rnd(-.1,.1),58)}
 if(q=='bolt'){b.pc=.42;strike(b.bn=(b.bn||0)+1,0);haz[haz.length-1].x=b.bn%3?rnd(14,W-14):clamp(p.x,10,W-10);if(rage)strike(rnd(14,W-14),.2)}
 if(q=='saw2'){b.pc=9;for(const s of[-1,1])eb.push({x:b.x+s*64,y:b.y+56,vx:s*(70+rage*16),vy:60,r:9,k:'saw',bn:3});sfx('rail',x,.6)}
 if(q=='gust'){b.pc=.22;sfx('wind',x,.35);for(let i=0;i<2;i++)bul(rnd(10,W-10),b.y+rnd(-10,20),Math.PI/2+rnd(-.12,.12),62)}}

/* ---------- main step ---------- */
const segD=(x,y,[a,b,c,d])=>{const vx=c-a,vy=d-b,l=vx*vx+vy*vy||1,k=clamp(((x-a)*vx+(y-b)*vy)/l,0,1);return hyp(x-a-vx*k,y-b-vy*k)};
function ambient(dt){T+=dt;shake=Math.max(0,shake-dt*14);flash=Math.max(0,flash-dt*2);const g=SV*dt;gy=(gy+g)%48000;
 if(Math.random()<dt*.28)clouds.push(cloud(-70));for(const c of clouds)c.y+=c.v*dt;clouds=clouds.filter(c=>c.y<H+90);
 for(const q of parts){q.t+=dt;const k=Math.max(0,1-q.dr*dt);q.vx*=k;q.vy*=k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.vr*dt}parts=parts.filter(q=>q.t<q.l);
 for(const a of[shocks,fx,pops,arcs])for(const q of a)q.t+=dt;shocks=shocks.filter(q=>q.t<q.l);fx=fx.filter(f=>{if(f.g)f.y+=g;return f.t<f.l});pops=pops.filter(f=>f.t<f.l);arcs=arcs.filter(f=>f.t<.085);
 for(const d of decal){d.y+=g;if((d.sm-=dt)>0&&Math.random()<dt*9*Math.min(1.5,d.s)){smoke(d.x+rnd(-5,5)*d.s,d.y,.5*d.s**.5,{vx:rnd(4,14),l:rnd(1,1.7),a:.4});pt('glow',d.x+rnd(-5,5)*d.s,d.y+rnd(-5,5)*d.s,{s0:rnd(.3,.7),s1:.1,l:.3,c:[1,.45,.12],add:true,vy:SV})}}decal=decal.filter(d=>d.y<H+60);
 if(st.ember&&Math.random()<dt*14)pt('glow',rnd(W),rnd(H*.2,H),{vx:rnd(-10,10),vy:rnd(-20,30),s0:rnd(.1,.2),s1:.03,l:rnd(1.4,2.6),c:[1,.5,.14],add:true,lay:2});
 if(msgT>0&&(msgT-=dt)<=0)$('msg').hidden=true}
function update(dt){ambient(dt);if(state!='play')return;stT+=dt;while(ev.length&&ev[0][0]<=stT)ev.shift()[1]();
 if(p.dead){p.dead+=dt;if(p.dead>1.5){if(lives>1){lives--;const q=p;p=newP();p.w=q.w;p.lv=Math.max(1,q.lv-1);p.bomb=Math.max(3,q.bomb);for(const o of eb)zapB(o)}else{state='over';overScreen();return}}}
 else if(boss&&boss.dying>3.2)p.y-=dt*(40+(boss.dying-3.2)*260);
 else if(p.in>0){p.in-=dt;p.y+=(H-76-p.y)*Math.min(1,dt*4);mv.x=mv.y=0}
 else{let dx=(key.ArrowRight||key.KeyD?1:0)-(key.ArrowLeft||key.KeyA?1:0)+padV[0],dy=(key.ArrowDown||key.KeyS?1:0)-(key.ArrowUp||key.KeyW?1:0)+padV[1];const m=hyp(dx,dy);if(m>1){dx/=m;dy/=m}const sp=1-p.cargo.length*.05,ox=p.x,cap=430*sp*dt,mx=clamp(mv.x,-cap,cap),my=clamp(mv.y,-cap,cap);mv.x-=mx;mv.y-=my;if(!drag){mv.x*=.5;mv.y*=.5}
  p.x=clamp(p.x+dx*165*sp*dt+mx,12,W-12);p.y=clamp(p.y+dy*165*sp*dt+my,24,H-18);p.bank+=(clamp((p.x-ox)/dt/120,-1,1)-p.bank)*Math.min(1,dt*9);if(!(boss&&boss.dying))fire(dt)}
 p.inv=Math.max(0,p.inv-dt);p.mz=Math.max(0,(p.mz||0)-dt);if(boss)bossStep(dt);if(state!='play')return;
 /* cargo on the cable */
 for(const[ci,c]of p.cargo.entries()){const tx=p.x+(p.cargo.length>1?ci?19:-19:0),ty=p.y+(p.cargo.length>1?27:32);c.vx+=((tx-c.x)*46-c.vx*3.4)*dt;c.vy+=((ty-c.y)*60-c.vy*6)*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.f-=dt;c.fl=Math.max(0,(c.fl||0)-dt);const t=near(c.x,c.y,230);c.a=t?Math.atan2(t.x-c.x,-(t.y-c.y)):0;
  if(c.f<=0&&t&&p.in<=0){if(c.k=='gun'){c.f=.62;shot(c.x+Math.sin(c.a)*12,c.y-Math.cos(c.a)*12,c.a,330,8,{k:'H',w:6,sp:13});Snd.sfx('cannon',c.x,.5)}if(c.k=='beam'){c.f=1.05;lasers.push({x:c.x,y:c.y-10,t:0});sfx('rail',c.x,.35);for(const e of[...E])if(!e.dead&&e.y<c.y&&e.y>-10&&Math.abs(e.x-c.x)<e.r+5)hurtE(e,10)}if(c.k=='pod'){c.f=1.5;for(let i=0;i<4;i++)shot(c.x+(i-1.5)*5,c.y-6,(i-1.5)*.3,120,5,{k:'R',w:4,acc:420,home:4.5,sp:12});sfx('rocket',c.x,1.6)}}
  if(c.k=='wall')for(const o of eb)if(!o.dead&&hyp(o.x-c.x,o.y-c.y)<17){zapB(o);c.fl=.1;sfx('hit',c.x);if(--c.hp<=0){boom(c.x,c.y,1);c.dead=1;say('裝甲板損毀',1);break}}}p.cargo=p.cargo.filter(c=>!c.dead);
 for(const w of wr){w.y+=SV*dt;w.t+=dt;if(!p.dead&&p.cargo.length<SLOTS&&p.in<=0&&w.t>.4&&hyp(w.x-p.x,w.y-p.y)<24){w.h=(w.h||0)+dt;if(w.h>.16){w.dead=1;p.cargo.push({k:w.k,x:w.x,y:w.y,vx:0,vy:0,f:.6,a:0,hp:18});sfx('hook',p.x);say(`<small>吊起${CARGO[w.k].n}</small>${CARGO[w.k].t}`,1.5)}}else w.h=0}wr=wr.filter(w=>!w.dead&&w.y<H+20);
 for(const b of bombs){b.t+=dt;if(b.big){b.y+=(b.ty-b.y)*dt*4.5;if(b.t>.55){b.dead=1;blastAt(b)}}else{const k=Math.min(1,b.t/.42);if(!b.x0){b.x0=b.x;b.y0=b.y}b.x=b.x0+(b.tx-b.x0)*k;b.y=b.y0+(b.ty-b.y0)*k;if(k>=1){b.dead=1;blastAt(b)}}}bombs=bombs.filter(b=>!b.dead);for(const l of lasers)l.t+=dt;lasers=lasers.filter(l=>l.t<.2);
 for(const h of haz){const a=h.t;h.t+=dt;if(h.link&&h.link.some(e=>e.dead))h.t=1e9;if(h.loop&&h.t<1e8&&h.t>h.loop)h.t-=h.loop;if(h.zig&&a<h.warn&&h.t>=h.warn&&h.t<1e8){const g=h.get(h);sfx('zig',g[0],h.link?.5:1);if(!h.link){shake=Math.max(shake,2);if(!calm)flash=Math.max(flash,.14)}}else if(a<h.warn&&h.t>=h.warn&&!h.q){sfx('rail',h.get(h)[0]);shake=Math.max(shake,h.w/6)}if(h.t>h.warn&&h.t<h.warn+h.dur&&segD(p.x,p.y,h.get(h))<h.w*.5+2.5)hurt()}haz=haz.filter(h=>h.t<h.warn+h.dur+.14||h.loop&&h.t<1e8);
 /* enemies */
 for(const e of E){if(e.dead)continue;if(e.fuse&&(e.fuse-=dt)<=0){kill(e);continue}e.tm+=dt;e.fl=Math.max(0,e.fl-dt);const t=e.t;
  if(e.boss){const b=boss;if(b.rot){const c=Math.cos(b.rot),q=Math.sin(b.rot);e.x=b.x+e.dx*c-e.dy*q;e.y=b.y+e.dx*q+e.dy*c}else if(e.seg!==undefined){const q=b.sp[e.seg]||[b.x,-200];e.x=q[0];e.y=q[1]}else{e.x=b.x+e.dx+(b.tx&&e.tw!==undefined?b.tx[e.tw]:0);e.y=b.y+e.dy+(b.tx&&e.tw!==undefined?b.ty_[e.tw]:0)}if(b.d.snake&&!p.dead&&p.inv<=0&&!b.dying&&hyp(e.x-p.x,e.y-p.y)<e.r+3)hurt();if(boss.in<=0&&!boss.dying&&!e.core&&(e.f-=dt)<=0){gun(e,e.g);e.f=(GUN[e.g]||3)*rnd(.85,1.25)*D.f}continue}
  if(t.air&&t.z){const stay=t.z==2?15:7;if(e.tm<stay){e.y+=Math.max(0,(H*(t.z==2?.2:.23)-e.y)*1.1)*dt;e.x+=Math.sin(e.tm*.9+e.id)*(t.z==2?12:22)*dt}else e.y+=(e.tm-stay)*60*dt}
  else if(t.air){if(e.hunt&&e.tm<2.4){const q=aim(e.x,e.y),d=((q-e.a+Math.PI*3)%TAU)-Math.PI;e.a+=clamp(d,-1.1*dt,1.1*dt);e.v=Math.min(150,e.v+28*dt)}if(e.mv)e.a+=e.mv(e.tm)*dt;e.x+=Math.cos(e.a)*e.v*dt;e.y+=Math.sin(e.a)*e.v*dt}
  else{const oy=e.y;e.y+=(SV+(e.v||0))*dt;if(e.road){const x0=road(oy),x1=road(e.y),s=e.v>=0?1:-1;e.x=x1+e.off;const gx=road(e.y+s*9)-road(e.y);e.hd=Math.atan2(gx,-s*9)}else if(e.vx)e.x+=e.vx*dt;if(t.wake&&Math.random()<dt*9)pt('smoke'+(rnd(3)|0),e.x+rnd(-4,4),e.y-e.r*1.4,{s0:.2,s1:.45,l:.9,a:.45,lay:0,vy:SV*.7})}
  if(t.gun&&(e.f-=dt)<=0){if(t.z||Math.random()<.5+stage*.045||t.hp>10)gun(e,t.gun);e.f=GUN[t.gun]*rnd(.8,1.3)*D.f*(t.air&&!t.z?1.25:1)}
  if(e.hp<e.h0*.5&&t.hp>20&&Math.random()<dt*12)smoke(e.x+rnd(-.5,.5)*e.r,e.y-6,.45,{vy:-20});
  if(e.y>H+80||e.tm>2&&(e.y<-90&&t.air||e.x<-44||e.x>W+44))e.dead=2;
  if(!e.dead&&t.air&&!p.dead&&p.inv<=0&&hyp(e.x-p.x,e.y-p.y)<e.r+4.5){hurt();hurtE(e,12)}}
 /* player shots */
 for(const s of sh){s.l-=dt;if(s.k=='B'){s.tm+=dt;s.y+=s.vy*dt;s.x=s.x0+Math.sin(s.tm*7.5+s.ph)*s.am*Math.min(1,s.tm*2.6);for(const b of eb)if(!b.dead&&!b.k&&hyp(b.x-s.x,b.y-s.y)<11)zapB(b)}
  else{if(s.acc||s.home){let v=hyp(s.vx,s.vy),a=Math.atan2(s.vy,s.vx);if(s.acc)v=Math.min(470,v+s.acc*dt);if(s.home){const t=near(s.x,s.y,180);if(t){const q=Math.atan2(t.y-s.y,t.x-s.x),d=((q-a+Math.PI*3)%TAU)-Math.PI;a+=clamp(d,-s.home*dt,s.home*dt)}}s.vx=Math.cos(a)*v;s.vy=Math.sin(a)*v;if(s.k=='R'&&Math.random()<.6)smoke(s.x,s.y+5,.17,{l:.35,c:[.7,.7,.72],lay:2})}s.x+=s.vx*dt;s.y+=s.vy*dt}
  if(s.l<=0||s.y<-14||s.x<-14||s.x>W+14||s.y>H+20){s.dead=1;continue}
  if(s.k!='B')for(const i of it)if(i.cy&&!s.it&&Math.abs(i.x-s.x)<10&&Math.abs(i.y-s.y)<9){s.it=1;if(++i.n>=9){i.n=0;const o='GRVB';i.k=o[(o.indexOf(i.k)+1)%4];sfx('swap')}}
  for(const e of E){if(e.dead||e.y<-12||Math.abs(e.x-s.x)>e.r+s.w||Math.abs(e.y-s.y)>e.r+5)continue;if(s.k=='B'){const l=s.hits.get(e);if(l!==undefined&&s.tm-l<.1)continue;s.hits.set(e,s.tm);hurtE(e,s.d);sparks(s.x,s.y,1,80,[.6,1,.8]);continue}
   s.dead=1;hurtE(e,s.d);if(s.sp){fx.push({x:s.x,y:s.y,v:rnd(2)|0,r:rnd(TAU),d:s.sp*2,t:0,l:.34});for(const o of[...E])if(o!==e&&!o.dead&&hyp(o.x-s.x,o.y-s.y)<s.sp+o.r*.5)hurtE(o,s.d*.5);Snd.sfx('boom0',s.x,.2)}else{sfx('hit',s.x);pt('flare',s.x,s.y,{s0:.42,s1:.12,l:.1,c:[1,.9,.6],add:true,lay:2})}break}}
 /* enemy bullets */
 for(const b of eb){if(b.home>0&&!p.dead){b.home-=dt;const a=Math.atan2(b.vy,b.vx),q=aim(b.x,b.y),d=((q-a+Math.PI*3)%TAU)-Math.PI,n=a+clamp(d,-2.5*dt,2.5*dt);b.vx=Math.cos(n)*b.sp;b.vy=Math.sin(n)*b.sp}if(b.dr){b.vx*=1-b.dr*dt;b.vy*=1-b.dr*dt}b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.mine&&(b.mine-=dt)<=0){b.dead=1;boom(b.x,b.y,0);sfx('boom',b.x);for(let i=0;i<8;i++)bul(b.x,b.y,i/8*TAU+rnd(.3),58);continue}if(b.bn&&(b.x<12&&b.vx<0||b.x>W-12&&b.vx>0)){b.vx*=-1;if(--b.bn<1)b.bn=0;sparks(b.x,b.y,5,120);sfx('hit',b.x,2)}
  if(b.x<-14||b.x>W+14||b.y<-24||b.y>H+14)b.dead=1;else if(!p.dead&&hyp(b.x-p.x,b.y-p.y)<b.r+2.4){if(p.inv<=0&&!b.bn)b.dead=1;hurt()}}
 for(const i of it){i.t+=dt;if(i.k=='*'){i.y+=SV*dt;if(!p.dead&&hyp(i.x-p.x,i.y-p.y)<26){i.dead=1;chain=Math.min(20,chain+1);const v=chain*100;gain(v);pops.push({n:v,x:i.x,y:i.y,t:0,l:.7});sfx('coin',i.x)}else if(i.y>H+10){i.dead=1;chain=0}}else{i.y+=(i.fix?16:25)*dt;i.x=clamp(i.x+Math.sin(i.t*1.8)*16*dt,14,W-14);if(!p.dead&&p.in<=0&&hyp(i.x-p.x,i.y-p.y)<21){take(i);i.dead=1}if(i.y>H+14)i.dead=1}}
 E=E.filter(e=>!e.dead);sh=sh.filter(s=>!s.dead);eb=eb.filter(b=>!b.dead);it=it.filter(i=>!i.dead)}

/* ---------- drawing ---------- */
const SHC=[.02,.02,.04];
function head(k,a,x,y,o,n=16){a=((a%TAU)+TAU)%TAU;const h=TAU/n,i=Math.round(a/h);R.spr(`${k}_${i%n}`,x,y,Object.assign({r:a-i*h},o))}
const rotor=(x,y,s,k=1,a=.9,sh_)=>R.spr('rotor',x,y,{s,r:T*(19*k)%TAU,a,c:sh_?SHC:null});
function drawParts(l){for(const q of parts)if(q.lay==l){const k=q.t/q.l,a=q.a*(q.fi&&k<q.fi?k/q.fi:1)*(1-k)*(q.add?1:1.15);R.spr(q.n,q.x,q.y,{r:q.r,s:q.s0+(q.s1-q.s0)*k,a:Math.min(1,a),c:q.c||(q.add?null:st.p.amb),add:q.add})}}
function digits(n,x,y,a,s){const t=''+n,w=6.3*s;x-=w*(t.length-1)/2;for(let i=0;i<t.length;i++)R.spr('d'+t[i],x+i*w,y,{s,a})}
function foe(e,A){const t=e.t,w=e.fl>0?.7:0,o={c:A,w};if(t.turn)head(e.s,e.hd!==undefined?e.hd:t.air?e.a+Math.PI/2:Math.PI,e.x,e.y,o);else if(t.spin)R.spr('dish'+((e.tm*3|0)%8),e.x,e.y,o);else R.spr(e.s,e.x,e.y,{...o,r:t.wake&&!t.tur3?0:0});
 if(e.k=='tower')R.spr('glow',e.x,e.y-11,{s:.7+.2*Math.sin(T*9+e.id),c:[.4,.8,1],a:.85,add:true});
 const a=p?aim(e.x,e.y)+Math.PI/2:0,tc=e.k=='tank'?[.66,.60,.42]:e.k=='pit'?[.68,.64,.54]:[.72,.76,.80],tu=(dy,s,dx=0)=>head('turB',a,e.x+dx,e.y+dy,{c:A.map((v,i)=>v*tc[i]),w:w*.7,s});if(t.tur)tu(t.s=='tk'?-1:e.k=='pit'?-1:-4,t.tur);if(t.tur2){tu(-18,.8);tu(14,.8)}if(t.tur3){tu(-41,.72);tu(38,.72)}}
function bossDraw(A,sha){const b=boss,d=b.d;if(b.gone)return;const o=sha?{c:SHC,a:.3,s:.94}:{c:b.dying?A.map(v=>v*.6):A,w:b.c.fl>0?.07:0},ox=sha?(d.air?22:7):0,oy=sha?(d.air?30:9):0;
 if(d.snake){const S_=b.sp,sx=sha?16:0,sy=sha?24:0;for(let i=S_.length-1;i>=0;i--){const[x,y,a]=S_[i],dd=b.sd[i];R.spr('wyrmS',x+sx,y+sy,{...o,r:a,c:sha?SHC:dd?A.map(v=>v*.38):A});if(dd&&!sha&&Math.random()<.16){smoke(x+rnd(-6,6),y,.5,{vy:-16});pt('glow',x+rnd(-8,8),y+rnd(-8,8),{s0:rnd(.3,.7),s1:.1,l:.3,c:[1,.45,.12],add:true})}if(!sha&&i<S_.length-1&&!dd){const n=S_[i+1];R.beam(x-Math.sin(a)*17,y+Math.cos(a)*17,n[0],n[1],5,[1,.3,.6],.5)}}const h=b.hd===undefined?Math.PI:b.hd,a=((h%TAU)+TAU)%TAU,i=Math.round(a/(TAU/8));R.spr('wyrmH_'+(i%8)*2,b.x+sx,b.y+sy,{...o,r:a-i*TAU/8})}
 else if(d.twin){for(const t of[0,1]){const f=b.fall&&b.fall.tw===t;if(b.off===t&&!f||!b.tx)continue;const x=(f?b.fall.x:b.x+b.tx[t])+ox,y=(f?b.fall.y:b.y+b.ty_[t])+oy,dk=f&&!sha?A.map(v=>v*.45):o.c,rr=f?b.fall.t*(t?.7:-.7):0;R.spr(t?'gemB':'gemA',x,y,{...o,c:dk,r:rr});for(const s of[-1,1])rotor(x+s*52,y-4,.62,s,sha?.3:.9,sha)}}
 else if(d.legs){const k=b.in>0||b.dying?0:1;for(const s of[-1,1])for(const[y,r,ph]of[[19,.62,0],[-45,2.2,2]]){const q=b.st&&b.st[0]==s&&y>0?Math.sin(clamp(b.st[1]/.35,0,1)*Math.PI)*.35:0,a=-s*(r+Math.sin(b.t*2.1+ph+(s>0?Math.PI:0))*.16*k+q);R.spr('leg',b.x+s*46-Math.sin(a)*33+ox,b.y+y+Math.cos(a)*33+oy,{...o,r:a,s:1})}if(b.st&&(b.st[1]-=1/60)<0)b.st=null}
 if(!d.snake&&!d.twin)R.spr(b.k,b.x+ox,b.y+oy,{...o,r:b.rot||0,s:(o.s||1)*(d.z||1)});if(b.pl&&!sha){const m=b.pl;for(let i=0;i<3;i++)zap([m.x+rnd(-10,10),m.y,p.x+rnd(-8,8),p.y-8],.35,[.5,.6,1],.55);R.spr('ring',m.x,m.y,{s:1.4+.8*((T*3)%1),c:[.5,.65,1],a:1-(T*3)%1,add:true})}if(d.twin)return bossParts(b,A,sha);if(sha){for(const[x,y,s]of d.ro)for(const q of x?[-1,1]:[1])rotor(b.x+q*x+ox,b.y+y+oy,s,q,.3,1);return}
 for(let[x,y,k]of b.wr){if(b.rot){const c=Math.cos(b.rot),q=Math.sin(b.rot);[x,y]=[x*c-y*q,x*q+y*c]}R.spr('scorch',b.x+x,b.y+y,{s:k=='hit'||k=='rot'?1.3:.8,a:.9});if(Math.random()<.3){smoke(b.x+x+rnd(-4,4),b.y+y,rnd(.4,.7),{vy:-20,vx:rnd(4,14)});pt('glow',b.x+x+rnd(-5,5),b.y+y,{s0:rnd(.3,.8),s1:.1,l:.3,c:[1,.45,.12],add:true,vy:-14})}}
 bossParts(b,A,0);
 for(const[x,y,s]of d.ro)for(const q of x?[-1,1]:[1])if(!b.wr.some(v=>v[2]!='gun'&&v[0]==q*x&&v[1]==y))rotor(b.x+q*x,b.y+y,s,q*.8)}
function bossParts(b,A,sha){if(sha)return;
 for(const e of E)if(e.boss&&!e.dead){const w=e.fl>0?.7:0;if(e.k=='gun')head('turB',aim(e.x,e.y)+Math.PI/2,e.x,e.y-1,{c:A,w,s:.92});else if(e.k=='sawarm')R.spr('saw',e.x,e.y,{s:1.5,r:T*9*Math.sign(e.dx),c:A,w});else if(!e.core&&w)R.spr('glow',e.x,e.y,{s:1.2,a:.42,c:[1,.7,.35],add:true});else if(e.core){const k=.5+.5*Math.sin(T*5);R.spr('glow',e.x,e.y,{s:1.5+k*.4+(w?.3:0),a:.22+k*.13+(w?.2:0),c:[1,.45,.12],add:true});if(boss.in<=0)R.spr('ret',e.x,e.y,{s:.95+k*.12,r:T*.5,c:[1,.42,.16]})}}}
function zap(g,w,c,k){const n=Math.max(3,hyp(g[2]-g[0],g[3]-g[1])/15|0);for(let m=0;m<2;m++){let x=g[0],y=g[1];for(let i=1;i<=n;i++){const t=i/n,e=i==n?0:1,X=g[0]+(g[2]-g[0])*t+rnd(-8,8)*e,Y=g[1]+(g[3]-g[1])*t+rnd(-4,4)*e;R.beam(x,y,X,Y,12*w,c,.75*k);R.beam(x,y,X,Y,3.4*w,[1,1,1],k);x=X;y=Y}}for(const q of[0,2])R.spr('glow',g[q],g[q+1],{s:1.1*w,c,a:.9*k,add:true})}
function draw(){const P=st.p,A=P.amb,q=calm?0:shake;R.begin({t:T,scroll:gy,alt:0,p:P,ox:rnd(-q,q)*.5,oy:rnd(-q,q)*.5});
 drawParts(0);for(const e of E)if(e.t.wake)foe(e,A);
 const o=gy%480;for(let y=o-480;y<H+250;y+=480)R.spr(st.g,120,y,{c:A,sy:1.002});
 for(const d of decal)R.spr('scorch',d.x,d.y,{s:d.s*1.5,r:d.r,a:.75,c:st.mark.map(v=>v*2)});
 for(const e of E)if(!e.boss&&!e.t.air&&!e.t.wake)foe(e,A);
 if(boss&&!boss.d.air){bossDraw(A,1);bossDraw(A)}
 for(const w of wr){const k=.5+.5*Math.sin(T*7);R.spr('glow',w.x,w.y,{s:1.3+k*.4,c:[.2,1,.75],a:.45,add:true});R.spr(CARGO[w.k].s,w.x,w.y,{c:A});R.spr('ring',w.x,w.y,{s:1.1+k*.35,c:[.3,1,.8],a:.8,add:true})}
 drawParts(1);for(const f of fx)if(f.g)fxDraw(f,A);
 const ox=14,oy=22;for(const c of clouds)R.spr('cloud'+c.i,c.x+34,c.y+52,{sx:c.z*c.f,sy:c.z,a:.15,c:SHC});
 for(const e of E)if(e.t.air&&!e.boss){const s={c:SHC,a:.3,s:.86};if(e.t.turn){head(e.s,e.a+Math.PI/2,e.x+ox,e.y+oy,s);if(!e.t.jet)rotor(e.x+ox,e.y+oy,.38,1,.35,1)}else{R.spr(e.s,e.x+ox*1.4,e.y+oy*1.4,s);for(const y of e.k=='mule'?[-36,32]:[0])rotor(e.x+ox*1.4,e.y+y+oy*1.4,e.k=='mule'?.72:.78,1,.3,1)}}
 if(boss&&boss.d.air)bossDraw(A,1);if(p&&!p.dead&&state!='title'){const i=clamp(Math.round(4+p.bank*4),0,8);R.spr('pl_b'+i,p.x+ox,p.y+oy,{c:SHC,a:.32,s:.86});rotor(p.x+ox,p.y+oy,.5,1,.35,1)}
 if(boss&&boss.d.air)bossDraw(A);
 for(const i of it)if(i.k=='*'){R.spr('glow',i.x,i.y,{s:.8,c:[1,.8,.3],a:.5,add:true});R.spr('star'+((i.t*9|0)%8),i.x,i.y,{s:.9})}
 for(const e of E)if(e.t.air&&!e.boss){foe(e,A);if(e.t.jet){const c=Math.cos(e.a),q=Math.sin(e.a);for(const d of[-5,5])R.beam(e.x-c*6-q*d,e.y-q*6+c*d,e.x-c*(17+Math.sin(T*50)*3)-q*d,e.y-q*(17+Math.sin(T*50)*3)+c*d,4,[.75,.4,1],.9)}else if(e.t.turn)rotor(e.x,e.y,.42,1);else if(e.k=='mule'){rotor(e.x,e.y-36,.8,1);rotor(e.x,e.y+32,.8,-1)}else rotor(e.x,e.y+1,.86,1)}
 for(const s of sh){const a=s.vx?Math.atan2(s.vx,-s.vy):0;if(s.k=='B'){R.spr('glow',s.x,s.y,{s:1,a:.5,c:[.2,1,.7],add:true});R.spr('sB',s.x,s.y,{r:T*24+s.ph,s:.95});continue}R.spr('glow',s.x,s.y,{sx:s.k=='H'?1:.4,sy:s.k=='H'?1.6:1,a:.42,c:s.k=='H'?[1,.3,.4]:[1,.6,.2],add:true,r:a});R.spr('s'+s.k,s.x,s.y,{r:a,s:s.k=='R'?1.1:1})}
 if(p&&state!='title')for(const c of p.cargo){for(let i=0;i<7;i++){const k=i/7,k2=(i+1)/7,sag=v=>Math.sin(v*Math.PI)*c.vx*.02;const x0=p.x+(c.x-p.x)*k-sag(k),y0=p.y+4+(c.y-p.y-6)*k,x1=p.x+(c.x-p.x)*k2-sag(k2),y1=p.y+4+(c.y-p.y-6)*k2;R.beam(x0,y0,x1,y1,1.9,[.75,.95,.85],.9)}R.spr(CARGO[c.k].s,c.x+9,c.y+14,{c:SHC,a:.3});R.spr(CARGO[c.k].s,c.x,c.y,{c:A,r:c.k=='gun'?c.a:c.vx*.004,w:c.fl>0?.7:0})}
 if(p&&!p.dead&&state!='title'){const i=clamp(Math.round(4+p.bank*4),0,8),bl=p.inv>0&&!(boss&&boss.dying)&&(T*15|0)%2,o={w:bl?.5:0,a:bl?.65:1};for(const d of[-3.1,3.1])R.beam(p.x+d,p.y+7,p.x+d,p.y+14+Math.sin(T*50+d)*2,3.4,[1,.5,.16],.85);R.spr('pl_b'+i,p.x,p.y,o);rotor(p.x,p.y+.5,.55,1,bl?.5:.9);rotor(p.x,p.y-.5,.5,-1,bl?.3:.55);if(p.mz>0)for(const d of p.w=='V'?[0]:[-8.6,8.6])R.spr(p.w=='V'?'glow':'flare',p.x+d,p.y-(p.w=='V'?19:8),{s:p.w=='V'?.9:.7,a:.9,c:p.w=='V'?[.4,.75,1]:[1,.75,.35],add:true})}
 for(const b of bombs){const z=b.big?1.5-b.t*.9:1+Math.sin(Math.min(1,b.t/.42)*Math.PI)*.5;R.spr(b.big?'bombm':CARGO[b.c].s,b.x,b.y,{s:z,r:b.big?0:b.t*12});if(b.big){const k=b.t/.55;R.spr('ring',b.x,b.ty,{s:1+4*(1-k),c:[1,.7,.3],a:.8,add:true})}}
 for(const f of fx)if(!f.g)fxDraw(f,A);drawParts(2);
 for(const l of lasers){const k=1-l.t/.2;R.beam(l.x,l.y,l.x,-10,15*k,[.25,.7,1],.8*k);R.beam(l.x,l.y,l.x,-10,5*k,[1,1,1],k);R.spr('glow',l.x,l.y,{s:1.2,c:[.4,.8,1],a:k,add:true})}
 for(const a of arcs){const g=a.a,n=Math.max(3,hyp(g[2]-g[0],g[3]-g[1])/13|0);let x=g[0],y=g[1];for(let i=1;i<=n;i++){const k=i/n,e=i==n?0:1,X=g[0]+(g[2]-g[0])*k+rnd(-7,7)*e,Y=g[1]+(g[3]-g[1])*k+rnd(-3,3)*e;R.beam(x,y,X,Y,11*a.w,[.25,.6,1],.8);R.beam(x,y,X,Y,3.2*a.w,[.95,1,1],1);x=X;y=Y}R.spr('glow',g[2],g[3],{s:.9*a.w,c:[.4,.75,1],a:.8,add:true})}
 for(const i of it)if(i.k!='*'){const b=Math.sin(i.t*4)*1.6;R.spr('glow',i.x,i.y+b,{s:1.6+Math.sin(i.t*7)*.15,a:.6,c:[1,.9,.55],add:true});R.spr('i'+i.k,i.x+4,i.y+7,{a:.25,c:SHC});R.spr('i'+i.k,i.x,i.y+b)}
 for(const b of eb)R.spr('glow',b.x,b.y,{s:b.k=='saw'?1.3:b.big||b.k?1.15:.72,a:.55,c:b.k=='eG'?[.2,.7,1]:b.k||b.big?[1,.45,.12]:[1,.15,.45],add:true});const pu=1+Math.sin(T*22)*.09;for(const b of eb)R.spr(b.k||(b.big?'eB':'eb'),b.x,b.y,{s:b.k=='saw'?1:1.05*pu,r:b.k=='saw'?T*16:0});
 for(const h of haz){if(h.t<0)continue;const g=h.get(h),on=h.t>h.warn,k=on?clamp(1-(h.t-h.warn-h.dur)/.14,0,1):0;if(!on){R.beam(...g,1.9,h.c,h.link?.12+.3*h.t/h.warn:.25+.55*((h.t*13|0)%2));continue}if(h.zig){if(k>0)zap(g,h.w/7,h.c,k);continue}const w=h.w*(1+.1*Math.sin(T*70));R.beam(...g,w*2.7,h.c,.7*k);R.beam(...g,w*1.25,[1,1,1],k);R.spr('glow',g[0],g[1],{s:h.w*.14,c:h.c,a:.9*k,add:true})}
 if(boss&&boss.pat=='gust')for(let i=0;i<22;i++){const x=(i*37.7)%W,y=((i*53+T*520)%(H+80))-40;R.beam(x,y,x+2,y+38,2,[.8,.95,1],.3)}
 for(const c of clouds)R.spr('cloud'+c.i,c.x,c.y,{sx:c.z*c.f,sy:c.z,a:.38,c:P.cl});
 if(st.rain){for(let i=0;i<70;i++){const v=i%3*.3+.8,y=(i*53+T*620*v)%(H+40)-20,x=((i*37.7-y*.16)%W+W)%W;R.spr('streak',x,y,{sx:.16,sy:1.1*v,r:.15,a:.3*v,c:[.75,.85,.92]})}if(!calm&&Math.sin(T*1.7)+Math.sin(T*.73)>1.975)flash=Math.max(flash,.25)}
 if(st.snow)for(let i=0;i<80;i++){const v=.6+i%4*.3,y=(i*53+T*120*v)%(H+20)-10,x=((i*37.7+T*44*v+Math.sin(T+i)*8)%W+W)%W;R.spr('glow',x,y,{s:.08+.05*(i%3),a:.7,c:[1,1,1],add:true})}
 for(const o of pops){const k=o.t/o.l,z=k<.15?.6+k*3.6:1.14-Math.min(.14,(k-.15)*.6);digits(o.n,o.x,o.y-4-k*16,k>.7?(1-k)/.3:1,(o.n>=1000?.8:.62)*z)}
 R.end({t:T,p:P,flash:Math.min(1,flash*.85),shocks:shocks.map(s=>{const k=s.t/s.l;return[s.x,s.y,s.r*(1-(1-k)**2),s.a*(1-k)]})})}
function fxDraw(f,A){const k=f.t/f.l;R.frame('X_boom'+f.v,Math.min(27,k*28|0),144,7,f.x,f.y-k*4,f.d*1.25,f.r,k>.5?A:null,1)}

/* ---------- input ---------- */
const key={};let drag=null,mv={x:0,y:0},padV=[0,0],gpb={};
addEventListener('keydown',e=>{if(e.target.tagName=='BUTTON'&&(e.code=='Space'||e.code=='Enter'))return;key[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault();if(e.repeat)return;if(e.code=='KeyX'||e.code=='KeyK')useHook();if(e.code=='KeyC'||e.code=='KeyL')useBomb();if(e.code=='KeyP'||e.code=='Escape')togglePause();if(e.code=='KeyM')mute();if((e.code=='Enter'||e.code=='Space')&&(state!='play'||paused)){const b=$('ov').querySelector('.go');b&&b.click()}});
addEventListener('keyup',e=>key[e.code]=0);addEventListener('blur',()=>{for(const k in key)key[k]=0});const cab=$('cab');
cab.addEventListener('pointerdown',e=>{if(e.target.closest('button,#ov'))return;if(!drag)drag={id:e.pointerId,x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const k=W/cv.clientWidth*1.25;mv.x+=(e.clientX-drag.x)*k;mv.y+=(e.clientY-drag.y)*k;drag.x=e.clientX;drag.y=e.clientY});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(drag&&e.pointerId==drag.id)drag=null});
cab.addEventListener('touchmove',e=>{if(!e.target.closest('#ov'))e.preventDefault()},{passive:false});cab.addEventListener('contextmenu',e=>e.preventDefault());
for(const[i,f]of[['bHook',useHook],['bBomb',useBomb]]){$(i).addEventListener('pointerdown',f);$(i).addEventListener('click',e=>{if(!e.detail)f()})}
$('bPause').onclick=togglePause;$('bMute').onclick=mute;function mute(){save.mute=!save.mute;store();showMute();Snd.mute(save.mute)}function showMute(){$('snd').style.display=save.mute?'none':''}showMute();
function pad(){const gp=navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean);if(!gp)return[0,0];const b=i=>gp.buttons[i]&&gp.buttons[i].pressed,edge=(i,f)=>{if(b(i)&&!gpb[i])f();gpb[i]=b(i)};edge(0,()=>state=='play'&&!paused?useHook():$('ov').querySelector('.go')?.click());edge(1,useBomb);edge(9,togglePause);const z=v=>Math.abs(v)<.2?0:v;return[clamp(z(gp.axes[0]||0)+(b(15)?1:0)-(b(14)?1:0),-1,1),clamp(z(gp.axes[1]||0)+(b(13)?1:0)-(b(12)?1:0),-1,1)]}

/* ---------- HUD and screens ---------- */
let msgT=0;const shown={},ov=$('ov');
function say(h,t,w){const m=$('msg');m.innerHTML=h;m.className='';void m.offsetWidth;m.className=w?'warn':'in';m.hidden=false;msgT=t}
function put(id,v,html){if(shown[id]!==v){shown[id]=v;if(html)$(id).innerHTML=v;else $(id).textContent=v;return true}}
const pips=(n,m)=>'<i class="y"></i>'.repeat(Math.max(0,n))+'<i></i>'.repeat(Math.max(0,m-n));
function hud(){if(score>save.hi)save.hi=score;put('hS',score.toLocaleString());put('hH',save.hi.toLocaleString());const on=state!='title';put('hL',on?`${stage+1}/${LAST+1}`:'–');put('hN',on?lives:'–');const q=p||{hp:D.a,w:'G',lv:1,bomb:3};put('hA',pips(q.hp,D.a),1);$('hA').classList.toggle('low',q.hp<2);put('hW',WPN[q.w].n);put('hV',pips(q.lv,5),1);put('hB',q.bomb);$('bBomb').classList.toggle('off',q.bomb<1);
 const c=q.cargo||[],n=c.length;put('hC',n?c.map(v=>CARGO[v.k].n).join('＋'):'吊掛　無');$('hC').parentNode.classList.toggle('on',!!n);$('bHook').classList.toggle('off',!n);$('bHook').classList.toggle('on',!!n);put('hK',n+'/'+SLOTS);$('star').hidden=!(state=='play'&&chain>1);if(chain>1)put('hM','★ ×'+chain);
 Snd.engine(state=='play'&&!paused&&p&&!p.dead?'eng_h':null,1+(1-clamp(p?p.y/H:1,0,1))*.12+Math.abs(p?p.bank:0)*.06,.13);if(boss&&boss.c)$('boss').querySelector('.bar i').style.transform=`scaleX(${clamp(boss.c1?(Math.max(0,boss.c.hp)+(boss.c===boss.c1?0:Math.max(0,boss.c1.hp)))/(boss.c.h0*2):boss.c.hp/boss.c.h0,0,1)})`}
function showOv(h,c=''){ov.className=c;ov.innerHTML=h;ov.hidden=false;ov.scrollTop=0;$('msg').hidden=true}function hideOv(){ov.hidden=true;ov.innerHTML='';document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}
const on=(s,f)=>ov.querySelectorAll(s).forEach(b=>b.onclick=()=>{Snd.init();sfx('click');f(b)});addEventListener('pointerdown',()=>Snd.init(),{once:true});addEventListener('keydown',()=>Snd.init(),{once:true});
function back(n){state='title';paused=false;st=STAGES[n];E=[];eb=[];sh=[];it=[];fx=[];wr=[];decal=[];haz=[];arcs=[];bombs=[];pops=[];boss=null;ev=[];p=null;$('boss').hidden=true}
/* stage art comes two stages at a time; run f once the right pair is on the card */
function art(n,f){const k=n>>1;if(R.cur===k){f();return}showOv('<h2>航線載入中</h2>');ov.style.pointerEvents='none';R.set(k).then(()=>{ov.style.pointerEvents='';f()}).catch(()=>{ov.style.pointerEvents='';showOv('<h2>載入失敗</h2><p>請檢查網路後再試一次。</p><div class="stack"><button class="go">重試</button><button class="alt" id="q">回到標題</button></div>');on('.go',()=>art(n,f));on('#q',title)})}
function title(){back(R.cur*2+new Date().getSeconds()%2);score=0;Snd.music('title');const c=save.cont;showOv(`<div><h1><img src="logo.webp" alt="烈風旋翼"></h1><p>吊起敵人的砲，砸回敵人頭上</p></div><img class="hero" src="hero.webp" alt=""><div class="stack"><button class="go" id="go">出擊</button>${c&&(c.s||c.h)?`<button class="alt" id="ct">從第 ${c.s+1} 關${c.h?'中段':''}繼續</button>`:''}<div class="row"><button class="alt" id="hp">玩法說明</button><a class="alt" href="../">回陳列處</a></div><div class="row" role="group" aria-label="難度">${DIFF.map((d,i)=>`<button class="alt dif${i==save.diff?' on':''}" data-i="${i}">${d.n}</button>`).join('')}</div></div>`,'title');
 on('#go',()=>begin(0,{}));on('#ct',()=>begin(c.s,{h:c.h,w:c.w,l:c.l}));on('#hp',()=>help(title));on('.dif',b=>{save.diff=+b.dataset.i;store();ov.querySelectorAll('.dif').forEach(x=>x.classList.toggle('on',x==b))})}
function begin(s,o){D=DIFF[save.diff];score=0;lives=3;ext=200000;chain=0;p=null;boss=null;E=[];eb=[];haz=[];state='title';$('boss').hidden=true;art(s,()=>startStage(s,{fresh:1,...o}))}
const keysH=KEYS.map(k=>`<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('');let itemsH='';
function help(f){showOv(`<h2>玩法說明</h2><div class="help"><dl>${keysH}</dl><p style="margin-bottom:16px">朝武器補給連續射擊，可以切換種類。撿到相同武器會升級。</p><dl>${itemsH}</dl></div><button class="go">返回</button>`,'top');on('.go',f)}
function pauseScreen(){showOv('<h2>暫停</h2><div class="stack"><button class="go">繼續</button><button class="alt" id="h">玩法說明</button><button class="alt" id="q">回到標題</button></div>');on('.go',()=>{paused=false;hideOv()});on('#h',()=>help(pauseScreen));on('#q',title)}
function togglePause(){if(state!='play')return;if(paused){paused=false;hideOv()}else{paused=true;pauseScreen()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state=='play'&&!paused)togglePause();Snd.hold(true)}else Snd.hold(false)});
function clearScreen(){$('boss').hidden=true;const b=p.bomb*2000,l=p.hp*1000;gain(b+l);hud();store();if(stage==LAST){save.cont=null;store();Snd.music('ending');const s=score,d=D.n;back(LAST);art(0,()=>{back(0);score=s;Snd.music('ending');showOv(`<h2>天軸倒下</h2><p>最後的火光在身後慢慢變小。<br>烈隼調頭向南，飛回黃沙上的基地。</p><p class="num big">${s.toLocaleString()}</p>${s>=save.hi?'<p>刷新最高分</p>':''}<p>${d}難度　全 ${LAST+1} 關突破</p><div class="stack"><button class="go">回到標題</button></div>`,'end');on('.go',title)});return}
 Snd.music('clear');showOv(`<h2>${st.n}<br>突破</h2><p>護甲獎勵 <span class="num">+${l.toLocaleString()}</span></p><p>炸彈獎勵 <span class="num">+${b.toLocaleString()}</span></p><p class="num big">${score.toLocaleString()}</p><div class="stack"><button class="go">前往 ${STAGES[stage+1].n}</button></div><p class="tip">${STAGES[stage+1].d}</p>`);R.pre(stage+1>>1).catch(()=>{});on('.go',()=>art(stage+1,()=>startStage(stage+1)))}
function overScreen(){hud();store();Snd.music('over');const h=half,w=p.w,l=Math.max(2,p.lv);showOv(`<h2>全機墜毀</h2><p>第 ${stage+1} 關　${st.n}</p><p class="num big">${score.toLocaleString()}</p>${score&&score>=save.hi?'<p>刷新最高分</p>':''}<div class="stack"><button class="go">從${h?'本關中段':'本關開頭'}接關</button><button class="alt" id="q">回到標題</button></div><p class="tip">接關時，分數從零計算</p>`);on('.go',()=>begin(stage,{h:h?1:0,w,l}));on('#q',title)}

/* ---------- loop ---------- */
let rsMax=3,prev=0,acc=0,slow=0,cnt=0;const DT=1/60;
function fit(){const r=$('view').getBoundingClientRect();if(!r.width)return;H=clamp(Math.round(W*r.height/r.width),240,560);R.size(H,clamp(Math.ceil(r.width*(window.devicePixelRatio||1)/W*2)/2,1.5,rsMax));if(p)p.y=Math.min(p.y,H-16)}
function frame(t){requestAnimationFrame(frame);const d=t-prev;prev=t;acc=Math.min(.1,acc+d/1000);if(d<200){slow+=d;if(++cnt==120){if(slow/cnt>21&&rsMax>1.5){rsMax=Math.max(1.5,Math.min(rsMax,R.rs)-.5);fit()}slow=cnt=0}}
 padV=pad();while(acc>=DT){acc-=DT;if(paused)continue;if(stop>0){stop-=DT;continue}update(DT)}draw();hud()}
R.init(cv,k=>$('load').style.setProperty('--k',k)).then(()=>{itemsH=Object.entries(ITEM).map(([k,v])=>`<dt><img alt="" src="${R.icon('i'+k)}"></dt><dd><b>${v[0]}</b>${v[1]}</dd>`).join('');document.querySelector('.keys').innerHTML=keysH;document.querySelector('.items').innerHTML=itemsH;fit();new ResizeObserver(fit).observe($('view'));title();$('load').remove();requestAnimationFrame(frame)}).catch(e=>{console.error(e);$('load').innerHTML=e.message=='webgl'?'這個瀏覽器沒有開啟 WebGL，無法顯示遊戲畫面。請更新瀏覽器，或換一台裝置。':'素材載入失敗，請重新整理頁面。'});
}
