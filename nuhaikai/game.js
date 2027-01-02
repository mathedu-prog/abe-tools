{
const $=i=>document.getElementById(i), W=240, TAU=Math.PI*2;
let H=380;
const cv=$('cv'), R=window.Render;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const pick=a=>a[Math.random()*a.length|0], clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- saved progress ---------- */
const KEY='nuhai-kai-v1';
let save={hi:0,stage:0,score:0,up:null,diff:1,mute:false,pl:0};
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};

/* ---------- sprites: n is the atlas name, w and h the size in game units ---------- */
const S={};for(const[n,w,h]of[['pl',36,34],['f1',24,22],['f2',24,24],['red',24,22],['mid',50,42],['big',98,72],['zf',24,22],['boat',30,58],['dd',44,140],['ca',54,182],['tone',45,253],['kaga',60,307],['akagi',60,320],['fuso',62,266],['yama',62,266],['ise',63,274],['nagato',65,280],['yamato',74,326],['ayako',190,134],['hiryu',200,140],['vj',24,22],['bat',24,20],['rotor',54,44],['ray',108,62],['buoy',24,24],['balloon',24,36],['rail',28,28],['dock',92,116],['narukami',82,262],['tenho',232,216],['kigan',196,214],['mizuchi',106,292],['sekki',214,234],['rago',256,156],['amaterasu',214,214],['yamatokai',112,372],['tank',32,38],['lamp',26,28],['tur',16,24],['turB',28,42],['core',30,30]])S[n]={n,w,h};
Object.assign(S,{floe:{n:'floe0',w:92,h:80,still:1},rock:{n:'floe1',w:92,h:80,still:1,c:[.3,.2,.18]},subm:{n:'subm',w:40,h:112},sat:{n:'sat0',w:36,h:36},berg:{n:'berg0',w:46,h:46},ace:{n:'kshiden',w:36,h:34}});
/* on-screen lift of parts above the waterline, and of the bridge the aiming mark sits on */
const DECK={boat:1.1,dd:1.5,ca:1.8,dock:1.4,narukami:1.9,tenho:0,kigan:0,floe0:1,floe1:1,mizuchi:4.1,sekki:6,rago:1.6,amaterasu:0,yamatokai:3},TOP={narukami:2.6,tenho:0,kigan:0,mizuchi:4.3,sekki:7.2,rago:3.7,amaterasu:0,yamatokai:12};
/* boss part types: n sprite, d drawn directions, sc scale, r hit radius */
const PT={0:{n:'aa',d:16,sc:1/1.8,r:9},t20:{n:'t20',d:16,sc:1/1.5,r:8},t36:{n:'t36',d:16,sc:1/1.5,r:10},t41:{n:'t36',d:16,sc:1.15/1.5,r:11},t46:{n:'t46',d:16,sc:.6,r:15},t15:{n:'t46',d:16,sc:.31,r:8},t46k:{n:'t46',d:16,sc:.77,r:14},t15k:{n:'t46',d:16,sc:.42,r:8},eng:{r:11},coil:{r:9},fan:{r:12},rail:{n:'rail',d:16,sc:1,r:12},ki:{n:'hiryu',sc:.68,r:22}};

/* supplies */
const ITEMS={
 E:['能量','回復 25 點能量','#4fd69c'],S:['散彈','射程短、火網寬，能抵消敵彈','#ff8a3c'],T:['三向','前方三個方向同時射擊','#5cc8f0'],
 A:['速射','射速加倍的集中火線','#ffd166'],H:['重砲','貫穿敵機並抵消敵彈','#ff6c8c'],L:['雷射','貫穿敵機的筆直光束','#30c8d8'],W:['僚機','兩架護航機隨你開火','#f0f8f4']};
const WNAME={M:'雙管機槍',S:'散彈',T:'三向',A:'速射',H:'重砲',L:'雷射'};
/* ---------- fused weapons: two supplies held at once become one of these ----------
 cd delay, n shots across sp radians, k sprite, v speed, d damage, w half width, z sprite scale; cx shots cancel enemy fire */
const FUSE={ST:{n:'孔雀',t:'九道散彈鋪滿整個前方',cd:.16,c:9,sp:1.2,k:'S',v:360,d:1,cx:1,w:3,g:['shotgun',.5]},SA:{n:'暴雨',t:'密集彈雨，能抵消敵彈',cd:.036,c:1,j:.42,k:'S',v:430,d:1.05,cx:1,w:3,g:['rapid',.32]},SH:{n:'榴霰',t:'砲彈命中後炸成一圈碎片',cd:.3,c:1,k:'H',v:300,d:4,cx:1,w:7,burst:10,l:.72,g:['cannon',.75]},SL:{n:'極光扇',t:'五道光束張成扇形',cd:.075,c:5,sp:.72,k:'L',v:620,d:.62,pr:1,w:2,g:['laser',.34]},
 TA:{n:'鐮鼬',t:'三方向高速連射',cd:.056,c:3,sp:.5,k:'A',v:450,d:.85,w:2,g:['rapid',.34]},TH:{n:'三叉戟',t:'三發貫穿重砲',cd:.27,c:3,sp:.56,k:'H',v:320,d:3,pr:1,cx:1,w:7,g:['cannon',.75]},TL:{n:'稜鏡追光',t:'光束會轉向追擊敵機',cd:.1,c:3,sp:1,k:'L',v:430,d:1.25,w:3,home:5,g:['laser',.34]},
 AH:{n:'破城機砲',t:'連發的貫穿砲彈',cd:.09,c:1,alt:6,k:'H',v:380,d:1.9,pr:1,cx:1,w:5,z:.72,g:['cannon',.42]},AL:{n:'電漿連弩',t:'高速電漿彈，貫穿一切',cd:.07,c:1,alt:4,k:'P',v:560,d:2.1,pr:1,w:7,g:['laser',.45]},HL:{n:'超重波動',t:'巨大的波動彈，掃平航線上的敵彈',cd:.5,c:1,k:'P',v:330,d:13,pr:1,cx:1,w:20,z:2.7,g:['plasma',.8]}};
const WORD='STAHL',pairKey=(a,b)=>WORD.indexOf(a)<WORD.indexOf(b)?a+b:b+a;for(const k in FUSE)WNAME[k]=FUSE[k].n;
const KEYS=[['移動','拖曳畫面，或方向鍵／WASD'],['射擊','全程自動'],['絕技','按鈕或 X 鍵。海上喚來巨浪，空中降下雷電，會消耗能量'],['翻滾','按鈕或 C 鍵。翻越敵彈，次數有限'],['逆風','貼著敵彈飛過會集氣，集滿後按「逆風」或 V 鍵，把整片敵彈變成金幣'],['改裝','擊墜敵機撿零件，過關後進機庫升級。升到 6 級，戰機會變成「改」型'],['暫停','P 鍵或右上角按鈕']];
const keysHtml=KEYS.map(k=>`<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('');
let itemsHtml='';
function buildHelp(){itemsHtml=Object.entries(ITEMS).map(([k,v])=>`<dt><img alt="${k}" src="${R.icon('i'+k)}"></dt><dd><b>${v[0]}</b>${v[1]}</dd>`).join('');document.querySelector('.keys').innerHTML=keysHtml;document.querySelector('.items').innerHTML=itemsHtml;itemsHtml+=`<dt class="fz">融合</dt><dd>拿著一種武器再撿另一種，兩種會合成新武器：${Object.values(FUSE).map(f=>'<b>'+f.n+'</b>'+f.t).join('')}</dd>`}
const REAR=()=>up.kai?1:3;

/* ---------- player aircraft ----------
 spd speed, hp energy, arm damage taken, dmg damage, gnd bonus against ships and turrets, drain energy use,
 roll rolls per stage, hit hit radius, art special power; g gun lanes, mz muzzle y, pr propellers [x,y,width] */
const PLANES=[
 {k:'pl',kn:'Bf 110 改「雙雷」',kd:'雙渦輪噴射。追蹤火箭四發齊射，後座機槍射速大增',jx:[[-5.9,12,5],[5.9,12,5]],n:'Bf 110',sub:'雙發長程重型戰鬥機',d:'結實耐飛，機鼻火力集中。後座機槍手會自動射擊後方敵機，適合第一次出擊。',st:[5,8,7,8,4],spd:.96,hp:118,arm:1,dmg:1.12,gnd:1,drain:.85,roll:3,hit:3.1,art:1,rear:1,g:[-2,2],mz:-14,pr:[[-5.9,-12,9.5],[5.9,-12,9.5]],e:'eng_v'},
 {k:'p51',kn:'P-51 改「天馬」',kd:'機翼加裝雙聯雷射，速度再提升',jx:[[-4.2,10,5],[4.2,10,5]],n:'P-51 野馬',sub:'長程護航與空戰主力',d:'速度最快，油耗低。六挺機槍火線穩定，追擊與走位都順手。',st:[9,5,6,9,7],spd:1.18,hp:95,arm:1,dmg:1.05,gnd:1,drain:.68,roll:3,hit:2.3,art:1,g:[-6,6],mz:-7,pr:[[0,-12.5,10]],e:'eng_v'},
 {k:'p47',kn:'P-47 改「重雷」',kd:'六聯裝火箭定時齊射，絕技威力更強',jx:[[-4.2,10,5.5],[4.2,10,5.5]],n:'P-47 雷霆',sub:'重裝甲多用途戰鬥轟炸機',d:'最耐打。八挺機槍對艦艇傷害 +35%，絕技威力 +50%，但轉向較慢。',st:[4,10,7,6,3],spd:.86,hp:140,arm:.8,dmg:1.05,gnd:1.35,drain:1,roll:2,hit:3,art:1.5,g:[-8,-5.5,5.5,8],mz:-7,pr:[[0,-14.5,11]],e:'eng_r'},
 {k:'p38',kn:'P-38 改「夜叉」',kd:'機鼻改裝電漿砲，貫穿整排敵機',jx:[[-6.6,12,5],[6.6,12,5]],n:'P-38 閃電',sub:'雙尾椼重型戰機',d:'火砲集中在機鼻，單線傷害最高。機身寬，較容易中彈。',st:[7,7,9,7,4],spd:1.06,hp:115,arm:1,dmg:1.3,gnd:1,drain:.88,roll:2,hit:3.4,art:1,g:[-1.6,1.6],mz:-14,pr:[[-6.6,-11.5,10],[6.6,-11.5,10]],e:'eng_v'},
 {k:'zero',kn:'零戰 改「緋燕」',kd:'擦彈範圍加大，集氣速度加倍',jx:[[-4.2,10,4.6],[4.2,10,4.6]],n:'零式艦上戰鬥機',sub:'早期航程與纏鬥優勢顯著',d:'受彈判定最小，翻滾 6 次，最省能量。裝甲薄弱，挨不了幾下。',st:[7,2,5,10,10],spd:1.1,hp:72,arm:1.15,dmg:.95,gnd:1,drain:.55,roll:6,hit:1.7,art:1,g:[-3,3],mz:-9,pr:[[0,-12.3,9]],e:'eng_r'},
 {k:'shiden',kn:'紫電改 二型「雷切」',kd:'翼下 30 公厘電磁砲，交替連射',jx:[[-4.2,10,5],[4.2,10,5]],n:'紫電改',sub:'末期制空攔截主力',d:'四門 20 公厘機砲火力強，又夠靈活。航程普通，能量掉得較快。',st:[8,5,9,4,8],spd:1.1,hp:90,arm:1,dmg:1.25,gnd:1,drain:1.12,roll:4,hit:2.1,art:1,g:[-5.4,5.4],mz:-8,pr:[[0,-12.7,9.5]],e:'eng_r'}];
const PL=()=>PLANES[save.pl]||PLANES[0],KX=()=>up.kai?'k'+PL().k:PL().k;
const NEWUP=()=>({eng:0,gun:0,arm:0,pay:0,kai:0,parts:0}),lvSum=()=>up.eng+up.gun+up.arm+up.pay,COST=[24,52,92,140],KAI=6;

/* ---------- audio ---------- */
const initAudio=()=>Snd.init();
const play=(n,rate)=>Snd.music(n,rate);
const SFX={boom:['boom0',.55],mid:['boom1',.75],big:['boom2',.95],end:['boom3',1],hit:['hit',.3],hurt:['hurt',.9],item:['item',.8],swap:['swap',.5],roll:['roll',.8],wave:['wave',1],zap:['zap',1],warn:['warn',.8],low:['low',.7],splash:['splash',.45],join:['join',.9],click:['click',.8],graze:['graze',.3],coin:['coin',.3],gear:['gear',.45],fuse:['fuse',.9],wind:['wind',1],ready:['ready',.8],buy:['buy',.9],kai:['kai',1],tesla:['tesla',.75],rail:['rail',.9],aim:['aim',.35],rocket:['rocket',.35]};
function sfx(k,x,v=1){const q=SFX[k];q&&Snd.sfx(q[0],x,q[1]*v,k=='big'?.12:.05)}
const GUN={M:['gun0',.4],T:['gun1',.38],A:['rapid',.34],S:['shotgun',.55],H:['cannon',.75],L:['laser',.36]};for(const k in FUSE)GUN[k]=FUSE[k].g;
Snd.mute(save.mute);

/* ---------- stages ---------- */
const DIFF=[{n:'輕鬆',b:.8,f:1.45,d:.65},{n:'標準',b:1,f:1,d:1},{n:'王牌',b:1.2,f:.72,d:1.3}];
/* look of each stage. amb tints sprites, cl tints clouds, gain/lift grade the final picture */
const STAGES=[
 {n:'雷雨之海',boss:'narukami',song:'stage1',rain:1,bolt:1,d:'暴風雨夜戰。看到天上亮起細線就快閃開，落雷馬上打下來。',p:{deep:[.010,.030,.075],mid:[.045,.13,.23],lit:[.36,.54,.80],sun:[.62,.80,1.15],sunk:.7,storm:.62,cl:[.36,.44,.62],amb:[.76,.84,1],vig:.85,gain:[.98,1.02,1.08],lift:[.008,.012,.026]}},
 {n:'天空航路',boss:'tenho',song:'stage2',sky:1,d:'雲海之上的空中基地。防空氣球爆炸會散出彈片，也能引爆旁邊的氣球。',p:{deep:[.10,.11,.27],mid:[.34,.27,.42],lit:[1,.72,.50],sun:[1.35,.95,.62],sunk:1.1,cl:[1,.84,.74],amb:[1,.94,.88],vig:.6,gain:[1.05,1,.99],lift:[.02,.01,.026]}},
 {n:'冰峽要塞',boss:'kigan',song:'stage3',side:'cliff',mid:'進入要塞水道',snow:1,d:'兩側雪山架滿電磁砲。紅線出現後砲彈才會射出，先離開紅線。',p:{deep:[.012,.07,.11],mid:[.05,.20,.26],lit:[.66,.80,.90],sun:[1,1,1.02],sunk:.7,storm:.2,cl:[.86,.92,1],amb:[.94,.98,1.02],vig:.6,gain:[1,1.02,1.05],lift:[.012,.018,.026]}},
 {n:'冰海獵場',boss:'mizuchi',song:'stage4',snow:1,ice:1,fleet:['floe','dd','floe','ca','floe'],mid:'進入浮冰區',d:'潛艦會從冰下冒出來。看到水面翻白就別停在那裡。浮上之後才打得到。',p:{deep:[.02,.08,.14],mid:[.07,.21,.31],lit:[.62,.80,.92],sun:[.9,1,1.1],sunk:.8,storm:.1,cl:[.88,.94,1],amb:[.90,.97,1.04],vig:.6,gain:[.98,1.02,1.07],lift:[.010,.016,.028]}},
 {n:'熔岩列島',boss:'sekki',song:'stage5',side:'basalt',ember:1,fleet:['rock','rock','rock','rock','rock'],mid:'火山活動加劇',d:'火山彈落地前，地面會出現橘色圓圈。圓圈縮到最小就爆炸。',p:{deep:[.15,.014,.004],mid:[.42,.065,.008],lit:[1.0,.40,.07],sun:[1.1,.5,.14],sunk:.7,storm:.35,foam:[1.35,.72,.18],cl:[.32,.25,.24],amb:[1,.87,.79],vig:.85,gain:[1.04,.98,.93],lift:[.024,.008,.006]}},
 {n:'不夜軍港',boss:'rago',song:'stage6',side:'harb',fleet:['boat','dd','ca','dd','ca'],mid:'突入內港',d:'別被探照燈照到。被照住的時候，敵人的射速會快上一倍。',p:{deep:[.006,.014,.04],mid:[.03,.07,.16],lit:[.46,.38,.62],sun:[1.2,.8,.6],sunk:.9,cl:[.20,.24,.38],amb:[.78,.84,1],vig:.85,gain:[1,1,1.05],lift:[.010,.008,.028]}},
 {n:'平流層',boss:'amaterasu',song:'stage7',sky:1,high:1,mid:'敵王牌中隊攔截',d:'衛星之間連著電弧，會一邊轉一邊落下。王牌機俯衝前會亮出紅線。',p:{deep:[.012,.035,.11],mid:[.05,.13,.30],lit:[.36,.56,.95],sun:[.8,.9,1.2],sunk:.7,cl:[.55,.66,.95],amb:[.90,.95,1.08],vig:.75,gain:[1,1,1.06],lift:[.008,.010,.034]}},
 {n:'赤色黃昏',boss:'yamatokai',song:'stage8',fleet:['ca','dd','ca','dd','ca'],mid:'敵主力艦隊',d:'最後一戰。「大和改」被擊破後還會變形，留一點能量給第二戰。',p:{deep:[.05,.018,.045],mid:[.24,.09,.11],lit:[1,.42,.25],sun:[1.4,.6,.35],sunk:1,storm:.7,cl:[.62,.34,.32],amb:[1,.85,.81],vig:.9,gain:[1.05,.98,.97],lift:[.026,.008,.018]}}];
const LAST=STAGES.length-1,lv=(n=stage)=>[.5,1.9,2.9,3.6,4.2,4.8,5.4,5.6][n]; /* difficulty on the original 0..5 scale */
const DAWN={n:'',p:{deep:[.03,.10,.20],mid:[.20,.27,.38],lit:[1,.72,.46],sun:[1.3,.92,.55],sunk:1.1,cl:[1,.86,.76],amb:[1,.95,.9],vig:.9,gain:[1.05,1,.96],lift:[.02,.01,.02]}};
/* part: dx, dy, hp, gun, type, height above deck. Positions follow the modelled ships: bow is -y */
/* z enlarges a boss; zs corrects for the resolution its sprite was rendered at */
const SIZE={narukami:1.25,tenho:1,kigan:1,mizuchi:1.1,sekki:1,rago:.96,amaterasu:1,yamatokai:1.45},ZS={};
const pair=(x,y,hp,g,t,z)=>[[-x,y,hp,g,t,z],[x,y,hp,g,t,z]];
const BOSS={
 narukami:{n:'雷擊戰艦「鳴神」',core:[0,0,330],pat:['salvo','tesla','ring','sweep'],parts:[[0,-82,62,'shell2','t36'],[0,74,62,'shell2','t36'],[0,94,48,'aim3','t36',-1],...pair(21,-30,42,'aim3','t20'),...pair(21,34,42,'aim3','t20'),...pair(18,-58,40,'tesla','coil',20),...pair(23,-4,40,'tesla','coil',20),...pair(19,58,40,'tesla','coil',20)]},
 tenho:{n:'空中航空母艦「天鳳」',air:1,ty:112,core:[0,-22,540],pat:['launch','missile','spiral','carpet','launch','sweep'],parts:[[0,62,62,'shell2','t36'],[0,-60,56,'aim3','t36'],...pair(86,12,64,'fan','fan'),...pair(88,-22,56,'aim3','fan'),...pair(50,62,40,'aim',0),...pair(50,-52,40,'aim3',0)]},
 kigan:{n:'機動要塞「鬼岩」',air:1,ty:104,intro:'全幅 180 公尺　中央裝備巨型電磁砲',core:[0,-9,760],pat:['salvo','cannon','ring','missile','cannon','wall'],parts:[...pair(74,-41,70,'rail','rail'),...pair(80,11,70,'shell3','t36'),...pair(52,58,64,'rail','rail'),...pair(26,-62,44,'aim3',0),...pair(30,36,44,'fan',0)]},
 mizuchi:{n:'潛水戰艦「蛟龍」',core:[0,30,900],pat:['missile','ring','dive','salvo','spiral','dive'],parts:[[0,-74,80,'shell3','t36'],...pair(15,-54,46,'aim3',0),...pair(9,-92,46,'aim',0),...pair(24,-22,64,'homing','eng'),...pair(24,46,64,'fan','eng')]},
 sekki:{n:'陸上戰艦「赤鬼」',ty:128,core:[0,-2,980],pat:['magma','twin','salvo','magma','ring','wall'],parts:[[0,42,86,'shell3','t36'],[0,-54,86,'shell2','t36'],...pair(76,-48,78,'aim3','eng'),...pair(76,46,78,'fan','eng'),...pair(30,-62,60,'lob','eng')]},
 rago:{n:'全翼要塞「羅睺」',air:1,ty:104,mz:70,core:[0,2,1040],pat:['launch','eclipse','spiral','cannon','missile','eclipse','sweep'],parts:[...pair(92,-24,76,'fan','fan'),...pair(66,-13,70,'homing','eng'),...pair(40,6,70,'aim3','eng'),...pair(24,-34,50,'aim3','t20')]},
 amaterasu:{n:'軌道砲台「天照」',air:1,ty:126,spin:.16,mz:24,core:[0,0,1160],pat:['sunray','ring','tesla','spiral','sunray','cannon','launch'],parts:[[0,88,80,'shell2','t36'],[0,-88,80,'shell2','t36'],...pair(88,0,80,'aim3','t36'),...pair(62,62,70,'rail','eng'),...pair(62,-62,70,'rail','eng')]},
 yamatokai:{n:'決戰兵器「大和改」',intro:'全長 480 公尺　改裝反應爐　三座巨砲',core:[0,-22,820],pat:['salvo','missile','ring','sweep','salvo','tesla'],
  parts:[[0,-104,110,'shell3','t46k'],[0,-70,110,'shell3','t46k',5],[0,96,110,'shell3','t46k'],[0,-46,60,'aim3','t15k'],[0,66,60,'aim3','t15k'],...pair(30,-26,56,'aim3','t15k'),...pair(30,30,56,'fan','t15k')],
  p2:{n:'大和改「解放形態」',mz:10,cw:46,core:[0,0,1350],pat:['cannon','sunray','missile','ring','sweep','spiral','cannon','tesla','wall'],parts:[...pair(25,-78,84,'rail','rail'),...pair(25,70,84,'rail','rail'),...pair(25,-10,80,'shell3','t15k'),[0,-62,70,'tesla','coil'],[0,62,70,'tesla','coil']]}}};
for(const k in BOSS){const b=BOSS[k],z=b.z=SIZE[k];for(const o of[b,b.p2])if(o){o.z=z;o.core[0]*=z;o.core[1]*=z;for(const q of o.parts){q[0]*=z;q[1]*=z;if(q[5])q[5]*=z}}b.low=Math.max(...b.parts.map(q=>q[1]));DECK[k]*=z;TOP[k]*=z;S[k].w=(S[k].w-16)*z+16;S[k].h=(S[k].h-22)*z+22}
const partR=(b,ty)=>PT[ty].r*b.z*.9,coreR=b=>15*Math.max(1,b.z*.85);

/* ---------- state ---------- */
let state='title',paused=false,T=0,shake=0,flash=0;
let lit=0,litT=0,dark=0,ps0=0,haz=[],loot=[],wind=0,windT=0,grz=0,SV=40;
let stage=0,st=STAGES[0],score=0,up=NEWUP(),D=DIFF[1];
let p,foes=[],eb=[],sh=[],fx=[],items=[],decor=[],pops=[],ev=[],ships=[],boss=null,alt=1,altTo=1,stT=0,bomb=null,endT=0,tally={all:0,hit:0};
let parts=[],falls=[],shocks=[],stop=0,muzzle=0,seaY=0,rolls=3,entry=1;
const maxE=()=>PL().hp+up.arm*20+up.kai*20, cost=()=>12-Math.round(up.pay*1.5), atk=()=>(.85+up.gun*.2+up.kai*.25)*PL().dmg;
let mate=null,uid=0;
/* co-op link state, see the co-op section */
const net={on:false,g:false};
const alive=()=>{const a=[];if(p&&!p.dead)a.push(p);if(net.on&&mate&&!mate.dead)a.push(mate);return a};
const target=(x,y)=>{const a=alive();return a.length<2?a[0]||p:Math.hypot(a[0].x-x,a[0].y-y)<Math.hypot(a[1].x-x,a[1].y-y)?a[0]:a[1]};

function setScene(s){st=s;decor=[];parts=[];falls=[];shocks=[];lit=dark=0;for(let i=0;i<6;i++)decor.push(cloudAt(rnd(W),rnd(H),rnd(50,80)))}
const cloudAt=(x,y,v,top)=>({k:'c',i:rnd(4)|0,x,y,v,z:rnd(.75,1.35)*(st.high?.5:1),f:Math.random()<.5?-1:1,top});

/* ---------- particles ---------- */
/* layer 0 sea surface, 1 below aircraft, 2 above everything */
function pt(n,x,y,o){if(parts.length>520)return;parts.push(Object.assign({n,x,y,vx:0,vy:0,r:rnd(TAU),vr:0,s0:1,s1:1,a:1,l:.6,t:0,lay:1,c:null,add:false,dr:0,fi:0},o))}
function sparks(x,y,n,v,c=[1,.8,.4],lay=2){for(let i=0;i<n;i++){const a=rnd(TAU),q=rnd(.3,1)*v;pt('streak',x,y,{vx:Math.cos(a)*q,vy:Math.sin(a)*q,r:a+Math.PI/2,s0:rnd(.5,.9),s1:.1,l:rnd(.25,.6),c,add:true,dr:3,lay})}}
function smoke(x,y,s,o){pt('smoke'+(rnd(3)|0),x,y,Object.assign({s0:s*.5,s1:s*1.5,vr:rnd(-.8,.8),l:rnd(.6,1.1),a:.55,c:[.26,.25,.25],fi:.1,vy:22},o))}
function foam(x,y,s,o){if(st.p.foam)o={...o,c:[1,.5,.14],a:.35};pt('smoke'+(rnd(3)|0),x,y,Object.assign({s0:s*.5,s1:s,l:rnd(.8,1.4),a:.5,lay:0,vy:30,vr:rnd(-.3,.3)},o))}
function splash(x,y,d){fx.push({x,y,sp:2,d,t:0,l:.62,r:rnd(TAU)})}
function shock(x,y,r,a,l=.5){if(!calm)shocks.push({x,y,r,a,l,t:0})}
function tickFx(dt){for(const q of parts){q.t+=dt;const k=Math.max(0,1-q.dr*dt);q.vx*=k;q.vy*=k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.vr*dt}parts=parts.filter(q=>q.t<q.l);
 for(const q of shocks)q.t+=dt;shocks=shocks.filter(q=>q.t<q.l);muzzle=Math.max(0,muzzle-dt);
 for(const f of falls){f.t+=dt;f.rot+=f.vr*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=26*dt;if((f.sm=(f.sm||0)-dt)<0){f.sm=.045;smoke(f.x,f.y,.34*(1-f.t/f.l*.5),{a:.6});if(Math.random()<.5)pt('glow',f.x,f.y,{s0:.5,s1:.1,l:.22,c:[1,.5,.15],add:true})}if(f.t>f.l){f.dead=1;if(alt<.5||1){if(st.p.foam)boom(f.x,f.y,0);else splash(f.x,f.y,24),sfx('splash',f.x)}}}falls=falls.filter(f=>!f.dead);
 for(const s of ships){if(s.air||s.gone||s.s.still||s.sub>.3)continue;const hw=(s.s.w-16)/2,hl=(s.s.h-22)/2;s.fm=(s.fm||0)-dt;if(s.fm<0){s.fm=.07;for(const d of[-1,1]){foam(s.x+d*hw*rnd(.15,.55),s.y-hl*rnd(.72,.95),.24+hw*.006,{vx:d*rnd(8,18),a:.6});foam(s.x+d*hw*rnd(.9,1.06),s.y+hl*rnd(-.5,.8),.2+hw*.004,{vx:d*rnd(3,9)});foam(s.x+d*hw*rnd(0,.5),s.y+hl*rnd(.96,1.06),.3+hw*.011,{vx:d*rnd(0,6),l:rnd(1.2,2.2),vy:44,a:.6})}}}
 for(const s of ships){if(s.gone||!s.wr)continue;s.sk=(s.sk||0)-dt;if(s.sk<0){s.sk=.055;const[dx,dy]=pick(s.wr);smoke(s.x+dx+rnd(-2,2),s.y+dy+rnd(-2,2),rnd(.4,.7),{vy:-16,vx:rnd(4,14),l:rnd(.9,1.5),a:.5});pt('glow',s.x+dx+rnd(-4,4),s.y+dy+rnd(-4,4),{s0:rnd(.3,.7),s1:.1,l:.3,c:[1,.45,.12],add:true,vy:-14})}}
}
const spawnX=()=>net.on?W*(net.g?.66:.34):W/2;
const newP=()=>({pl:save.pl,mz:0,x:spawnX(),y:H+30,hp:maxE(),inv:2,cd:0,w:'M',wt:0,wm:20,wing:0,roll:0,dead:0,bank:0,warned:0});

function startStage(n,fresh){
 stage=n;setScene(STAGES[n]);foes=[];eb=[];sh=[];fx=[];items=[];pops=[];ships=[];boss=null;bomb=null;haz=[];loot=[];windT=0;grz=0;ps0=up.parts;if(fresh)wind=0;alt=altTo=st.side?0:1;stT=0;endT=0;tally={all:0,hit:0};entry=1;netStage();
 if(fresh||!p||p.dead){const d=p&&p.dead&&!fresh;p=newP();if(d)p.hp*=.6}else{p.hp=Math.min(maxE(),p.hp+maxE()*.45);p.y=H+30;p.x=spawnX();p.inv=2}
 rolls=PL().roll+(up.eng>>1)+up.kai;ev=net.g?[]:script(n);state='play';$('boss').hidden=true;stop=0;setPause(false);hideOv();
 if(!net.on){save.stage=n;save.score=score;save.up={...up};store()}
 $('bBomb').dataset.c='';say(`<small>第 ${n+1} 關</small>${st.n}`,2.6);if(fresh&&n==0&&!save.tip){save.tip=1;store()}play(st.song);
}
/* waves: [time, fn] */
function script(n){const e=[],at=(t,f)=>e.push([t,f]),L=lv(n);
 const waves=[()=>vee(L),()=>swoop(L),()=>side(L),()=>uturn(L)];if(L>0)waves.push(()=>divers(L));if(L>1)waves.push(()=>behind(L));
 const gap=3.1-L*.16;let i=0;
 for(let t=3;t<40;t+=gap,i++){const f=waves[(i*3+n+(i>>2))%waves.length];at(t,f)}
 [8,21,34].forEach((t,j)=>at(t,()=>reds(j%2)));
 at(13,()=>mid(70));at(17,()=>mid(170));at(24,()=>mid(120));at(30,()=>mid(64));at(31,()=>mid(176));at(27,()=>big());
 special(n,at);special2(n,at);
 at(43,()=>{altTo=st.sky?1:0;say(st.mid||(st.sky?'敵空中基地接近':'下降，攻擊艦隊'),2)});
 if(st.high){at(46,()=>aces(3));at(66,()=>addShip('dock',70));at(69,()=>vee(L));at(73,()=>addShip('dock',170));at(75,()=>reds(0));at(60,()=>big(120))}
 else if(st.sky){[[47,64],[55,176],[63,120],[71,70],[74,176]].forEach(([t,x],j)=>{at(t,()=>addShip('dock',x));at(t+3.5,waves[(j+n)%waves.length])});at(59,()=>big(120));at(60,()=>reds(0));at(67,()=>mid(190))}
 else{const fleet=st.fleet||(L<2?['boat','dd','boat','dd','boat']:['dd','boat','ca','dd','ca']);
  fleet.forEach((k,j)=>{const t=47+j*6.4;if(k=='boat'){at(t,()=>addShip('boat',st.side?92:50));at(t+.8,()=>addShip('boat',st.side?148:190));at(t+2,()=>addShip('boat',120))}else at(t,()=>addShip(k,st.side?(j%2?142:98):j%2?170:72));at(t+3,waves[(j+n)%waves.length])});at(62,()=>reds(1))}
 at(83,()=>{say('<small>巨大敵影接近</small>'+BOSS[st.boss].n.replace(/.*「|」/g,''),3.2,1);sfx('warn');play(null)});
 at(86.5,()=>{spawnBoss(st.boss);play('boss',1)});
 return e.sort((a,b)=>a[0]-b[0])}

/* what each stage adds to the common waves */
function special(n,at){
 if(n==0){for(let t=10,i=0;t<80;t+=t<43?5.2:4.1,i++)at(t,()=>{bolt(target(0,0).x+rnd(-26,26));if(stT>24)bolt(rnd(20,W-20),.35);if(stT>50)bolt(rnd(20,W-20),.7)});for(const[t,a,b]of[[49.5,46,128],[56,104,196],[61,40,118],[67,60,180],[73,120,206]])at(t,()=>buoys(a,b))}
 if(n==1)for(const[t,l]of[[8,[40,70,100]],[20,[200,172,144,116]],[36,[50,120,190]],[51,[120,96,144]],[65,[36,62,178,204]],[77,[60,120,180]]])at(t,()=>l.forEach((x,i)=>add({s:S.balloon,x,y:-26-Math.abs(i-(l.length-1)/2)*22,v:36,hp:7,r:13,pts:300,mode:'float',gun:'none',f:99,blast:1})));
 if(n==2)for(let t=5,i=0;t<82;t+=t<43?4.6:3.5,i++)at(t,()=>{const a=i%2?1:-1;for(const d of i%4==3?[-1,1]:[a])add({s:S.rail,x:W/2+d*98,y:-18,v:0,hp:20,r:12,pts:600,mode:'cliff',gun:'rail',f:rnd(1,1.8),air:0,gears:2})})}
/* stages 4 to 8 */
function special2(n,at){const sub=(x,y)=>subUp(x,y),T_=()=>target(0,0);
 if(n==3){for(let t=7,i=0;t<81;t+=t<43?6.4:5.4,i++)at(t,()=>{subUp(i%2?rnd(150,205):rnd(35,90),rnd(70,H*.38));if(i%3==2)subUp(i%2?rnd(35,90):rnd(150,205),rnd(70,H*.3))});for(let t=5;t<82;t+=4.3)at(t,()=>add({s:S.berg,k:rnd(2)|0,x:rnd(24,W-24),y:-26,v:0,hp:22,r:16,pts:300,mode:'sea',gun:'none',f:99,air:0,gears:2,ice:1}))}
 if(n==4){for(let t=6,i=0;t<81;t+=t<43?4.6:3.8,i++)at(t,()=>{const q=T_();lava(q.x+rnd(-12,12),q.y+rnd(-12,12));for(let j=0;j<2+(stT>43);j++)lava(rnd(30,W-30),rnd(H*.3,H-30),.2+j*.22)});for(let t=5,i=0;t<82;t+=4.4,i++)at(t,()=>{for(const d of i%3==2?[-1,1]:[i%2?1:-1])cliffGun('tank',d,'aim3',26)})}
 if(n==5){for(let t=5,i=0;t<80;t+=6.2,i++)at(t,()=>cliffGun('lamp',i%2?1:-1,'none',24,{ph:rnd(TAU),gears:3}));for(let t=8,i=0;t<82;t+=5.1,i++)at(t,()=>cliffGun(i%2?'rail':'tank',i%2?1:-1,i%2?'rail':'aim3',26))}
 if(n==6)for(const[t,x]of[[7,80],[15,165],[23,70],[32,120],[39,175],[70,120],[77,60]])at(t,()=>satellites(x));
 if(n==7){for(const t of[9,26,38])at(t,()=>subUp(pick([50,190]),rnd(70,H*.3)));for(const t of[49,60,71])at(t,()=>{subUp(44,rnd(80,H*.35));subUp(196,rnd(80,H*.35))});at(15,()=>aces(2));at(65,()=>aces(2));for(const t of[20,33,54,68,78])at(t,()=>{bolt(T_().x+rnd(-20,20));bolt(rnd(20,W-20),.3);bolt(rnd(20,W-20),.6)});for(const t of[29,57,74])at(t,()=>satellites(rnd(70,170)))}}
function subUp(x,y){for(let i=0;i<3;i++)splash(x+rnd(-12,12),y+rnd(-34,34),rnd(20,34));sfx('splash',x);add({s:S.subm,x,y,v:0,hp:26+lv()*5,r:15,pts:1500,mode:'sub',gun:'homing',f:2.1,air:0,gears:5,inv:1.3,drop:Math.random()<.3})}
const cliffGun=(k,d,gun,hp,o)=>add({s:S[k],x:W/2+d*99,y:-18,v:0,hp,r:12,pts:700,mode:'cliff',gun,f:rnd(1,1.8),air:0,gears:2,...o});
const lava=(x,y,dl=0)=>hazard({circ:1,x:clamp(x,20,W-20),y:clamp(y,40,H-14),t:-dl,w:46,warn:1.25,dur:.18,c:[1,.45,.1],snd:'mid',get:h=>[h.x,h.y,h.x,h.y+.1]});
/* three satellites turn around a common centre with arcs between them */
function satellites(x){const g={x,y:-40,a:rnd(TAU),d:pick([-1,1])},q=[0,1,2].map(i=>add({s:S.sat,sat:1,g,i,x,y:-40,v:0,hp:15+lv()*2,r:12,pts:600,mode:'orbit',gun:'aim',f:rnd(1.5,3),gears:2}));g.q=q;for(let i=0;i<3;i++){const a=q[i],b=q[(i+1)%3];hazard({q:1,link:[a,b],loop:3.2,zig:1,w:7,warn:1.7,dur:1.4,t:i*.25,get:()=>[a.x,a.y,b.x,b.y]})}}
/* enemy aces: weave, mark a line, then dive down it */
function aces(n){say(`<small>警告</small>王牌機 ${n} 架`,1.8,1);sfx('warn');for(let i=0;i<n;i++)add({s:S.ace,ace:1,i,x:W/2+(i-(n-1)/2)*70,y:-30-i*14,v:0,hp:58+lv()*6,r:13,pts:4000,mode:'ace',gun:'aim3',f:1.5+i*.5,gears:8,drop:i==0,ph:i*TAU/n})}

/* ---------- lightning, rails and beams: a thin warning line, then the strike ---------- */
const segD=(x,y,[a,b,c,d])=>{const vx=c-a,vy=d-b,l=vx*vx+vy*vy||1,k=clamp(((x-a)*vx+(y-b)*vy)/l,0,1);return Math.hypot(x-a-vx*k,y-b-vy*k)};
function hazard(o){if(haz.length>17)return;const h=Object.assign({t:0,warn:1,dur:.3,w:10,c:[.35,.75,1],snd:'tesla'},o);haz.push(h);if(!o.q)sfx('aim',h.get(h)[0]);return h}
const bolt=(x,dl=0,y=-10,src)=>{x=clamp(x,10,W-10);hazard({x,t:-dl,zig:1,w:9,dur:.32,src,get:h=>[h.src&&!h.src.dead?h.src.x:h.x,h.src&&!h.src.dead?h.src.y:y,h.x,H+10]})};
function buoys(a,b){const q=[a,b].map(x=>add({s:S.buoy,x,y:-20,v:0,hp:13,r:11,pts:500,mode:'sea',gun:'none',f:99,air:0,gears:2}));hazard({q:1,link:q,loop:2.9,zig:1,w:7,warn:1.5,dur:1.4,get:()=>[q[0].x,q[0].y-4,q[1].x,q[1].y-4]})}
function hazStep(dt){for(const h of haz){const a=h.t;h.t+=dt;if(h.link&&h.link.some(e=>e.dead)||h.src&&h.src.dead||h.own&&(h.own.dying||boss!==h.own))h.t=1e9;if(h.loop&&h.t>h.loop)h.t-=h.loop;if(a<h.warn&&h.t>=h.warn&&h.t<1e8){const g=h.get(h);if(g[1]>-60&&g[1]<H+30)sfx(h.snd,g[0],h.link?.5:1);if(h.circ){boom(h.x,h.y,1);for(let i=0;i<7;i++)pt('glow',h.x,h.y,{vx:rnd(-90,90),vy:rnd(-110,30),s0:.35,s1:.05,l:rnd(.4,.9),c:[1,.5,.12],add:true,lay:2})}shake=Math.max(shake,h.w/7);if(h.zig&&!h.link&&!calm)flash=Math.max(flash,.16)}
  if(h.t>h.warn&&h.t<h.warn+h.dur&&p&&!p.dead&&segD(p.x,p.y,h.get(h))<h.w*.5+PL().hit)hurt(15)}haz=haz.filter(h=>h.t<h.warn+h.dur+.14||h.loop&&h.t<1e8)}
function drawHaz(){for(const h of haz){if(h.t<0)continue;if(h.circ){drawRock(h);continue}const g=h.get(h),on=h.t>h.warn,k=on?clamp(1-(h.t-h.warn-h.dur)/.14,0,1):0;if(!on){const a=h.link?.12+.3*(h.t/h.warn):.25+.55*((h.t*13|0)%2);R.beam(...g,h.link?2:1.8,h.c,a);continue}if(k<=0)continue;
  if(h.zig){const n=Math.max(3,Math.hypot(g[2]-g[0],g[3]-g[1])/15|0);for(let m=0;m<2;m++){let x=g[0],y=g[1];for(let i=1;i<=n;i++){const t=i/n,e=i==n?0:1,X=lerp_(g[0],g[2],t)+rnd(-8,8)*e,Y=lerp_(g[1],g[3],t)+rnd(-4,4)*e;R.beam(x,y,X,Y,13,h.c,.75*k);R.beam(x,y,X,Y,3.6,[1,1,1],k);if(Math.random()<.12)R.beam(X,Y,X+rnd(-22,22),Y+rnd(4,26),4,h.c,.8*k);x=X;y=Y}}}
  else{const w=h.w*(1+.1*Math.sin(T*70));R.beam(...g,w*2.7,h.c,.7*k);R.beam(...g,w*1.25,[1,1,1],k)}for(const q of[0,2])R.spr('glow',g[q],g[q+1],{s:h.w*.13,c:h.c,a:.9*k,add:true})}}
/* a volcanic bomb: the circle on the ground closes as it falls */
function drawRock(h){const k=clamp(h.t/h.warn,0,1);if(k>=1){R.spr('glow',h.x,h.y,{s:2.4,c:h.c,a:clamp(1-(h.t-h.warn)/.3,0,1),add:true});return}R.spr('glow',h.x,h.y,{s:1.1,c:h.c,a:.25+.35*k,add:true});R.spr('ring',h.x,h.y,{s:h.w/30,c:[1,.55,.15],a:.9,add:true});R.spr('ring',h.x,h.y,{s:h.w/30*(1+1.6*(1-k)),c:[1,.8,.3],a:.35+.5*k,add:true});
 const q=1-k,x=h.x+q*46,y=h.y-q*260;R.beam(x+q*4+3,y-34,x,y,13,[1,.4,.08],.85);R.spr('berg0',x,y,{s:.42+.3*q,r:h.t*6,c:[.42,.2,.13]});R.spr('glow',x,y,{s:.9,c:[1,.5,.12],a:.7,add:true})}
const lerp_=(a,b,k)=>a+(b-a)*k;

/* ---------- parts, coins, grazing and the headwind ---------- */
function gears(x,y,n){for(let i=0;i<n;i++){const a=rnd(TAU),v=rnd(20,80);loot.push({k:'g',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:rnd(1),a:0})}}
function lootStep(dt){for(const l of loot){l.t+=dt;l.a+=dt;const q=p&&!p.dead?p:null,d=q?Math.hypot(q.x-l.x,q.y-l.y):1e9,go=l.k=='c'?l.a>.45:d<66||state!='play'||boss&&boss.dying;if(go&&q){const v=Math.min(420,90+l.a*260);l.x+=(q.x-l.x)/d*v*dt;l.y+=(q.y-l.y)/d*v*dt}else{l.x=clamp(l.x+l.vx*dt,8,W-8);l.y+=(l.vy+(l.k=='g'?30:0))*dt;l.vx*=1-2.4*dt;l.vy*=1-2.4*dt}
  if(d<11){l.dead=1;if(l.k=='g'){up.parts++;score+=200;sfx('gear',l.x)}else{score+=100;if(++grz%6==0)up.parts++;sfx('coin',l.x)}sparks(l.x,l.y,2,60,[1,.9,.5])}if(l.y>H+12)l.dead=1}loot=loot.filter(l=>!l.dead)}
const grazeR=()=>up.kai&&PL().k=='zero'?19:11;
function graze(b){b.gz=1;score+=50;const w0=wind;wind=Math.min(100,wind+(up.kai&&PL().k=='zero'?5:2.6)*(1+up.pay*.12)*(b.big?1.5:1));sfx('graze',b.x);sparks((b.x+p.x)/2,(b.y+p.y)/2,3,90,[.7,.95,1]);if(w0<100&&wind>=100){sfx('ready');say('逆風就緒',1.1)}}
function useWind(){if(state!='play'||paused||!p||p.dead||entry>0||inIntro()||boss&&boss.dying)return;if(wind<100){sfx('low');return}wind=0;windT=.9;p.inv=Math.max(p.inv,1.6);sfx('wind');shake=5;shock(p.x,p.y,300,26,.9);const n=eb.length;for(const b of eb){b.dead=1;loot.push({k:'c',x:b.x,y:b.y,vx:rnd(-30,30),vy:rnd(-60,10),t:rnd(1),a:-Math.hypot(b.x-p.x,b.y-p.y)/420})}eb=[];for(const h of haz)if(!h.loop)h.t=1e9;
 const d=(10+Math.min(50,n*.8))*(1+up.pay*.15);for(const e of[...foes])if(!e.dead&&e.y>-10&&e.y<H){e.hp-=d;e.fl=.12;if(e.hp<=0)kill(e)}say(n?`逆風<small>${n} 發敵彈變成金幣</small>`:'逆風',1.4)}

/* ---------- enemies ---------- */
const F1=()=>stage==0&&Math.random()<.5?S.f1:S.vj,F2=()=>stage?S.bat:S.zf;
function add(o){const e=Object.assign({t:0,hp:1,r:9,a:Math.PI/2,v:80,turn:null,f:rnd(1,2.5),pts:100,fl:0,air:1},o);if(!e.part||!e.boss){tally.all++}e.id=++uid;if(net.on&&e.hp>2){const m=e.boss?1.6:1.3;e.hp*=m;if(e.max)e.max*=m}e.h0=e.hp;foes.push(e);return e}
const q=(n,gap,f)=>{for(let i=0;i<n;i++)ev.push([stT+i*gap,()=>f(i)]);ev.sort((a,b)=>a[0]-b[0])};
function vee(L){const x=rnd(70,170);for(let i=-2;i<=2;i++)add({s:F1(),x:x+i*24,y:-20-Math.abs(i)*16,v:78+L*5,turn:t=>t>1.6?i*.25:0})}
function swoop(L){const d=pick([-1,1]);q(5+(L>2),.3,()=>add({s:stage?S.vj:S.f2,x:W/2-d*70,y:-16,v:96+L*5,turn:t=>t>.8&&t<2.3?-d*.95:0}))}
function side(L){const d=pick([-1,1]),y=rnd(40,H*.35);q(5,.34,()=>add({s:F1(),x:d>0?-16:W+16,y,a:d>0?0:Math.PI,v:92+L*5,turn:t=>t>.9&&t<2.6?d*.8:0}))}
function uturn(L){for(const d of[-1,1])q(3,.36,()=>add({s:F2(),x:W/2+d*34,y:-16,v:105+L*5,hp:2,pts:150,turn:t=>t>1.5&&t<2.7?-d*2.6:0}))}
function divers(L){q(6,.45,()=>add({s:F2(),x:rnd(20,W-20),y:-16,v:60,hp:2,pts:150,mode:'dive'}))}
function behind(L){const xs=[34,W-34];xs.forEach(x=>pops.push({arrow:1,x,t:0,l:1.3}));q(3,.4,()=>{}) ;ev.push([stT+1.3,()=>xs.forEach((x,i)=>{for(let j=0;j<2;j++)add({s:F1(),x,y:H+16+j*26,a:-Math.PI/2,v:88,turn:t=>t>2.2+j*.3&&t<4.2+j*.3?(i?-1:1)*1.5:0})})]);ev.sort((a,b)=>a[0]-b[0])}
function reds(s){const d=s?1:-1,grp={n:6,k:0};q(6,.27,()=>add({s:S.red,x:W/2-d*96,y:-16,v:104,f:99,pts:200,grp,turn:t=>t>.7&&t<2.1?-d*1.05:t>2.1&&t<3.9?d*1.7:0}))}
function mid(x){add({s:stage||x<100?S.rotor:S.mid,rot:stage||x<100?1:0,x,y:-26,v:46,hp:16+lv()*3,r:15,pts:800,mode:'hover',gun:'aim3',f:1.2,drop:Math.random()<.42})}
function big(x=W/2){add({s:stage?S.ray:S.big,ray:stage?1:0,x:clamp(x,55,W-55),y:-44,v:24,hp:60+lv()*12,r:26,pts:2500,gun:'fan',f:1.6,drop:1})}
const SHIPS={floe:{pts:2000,parts:[[-12,-8,22,'aim3',1],[16,10,16,'aim']]},rock:{pts:2000,parts:[[-14,2,26,'fan',1],[16,-8,16,'aim']]},dock:{air:1,pts:4000,parts:[[0,-34,26,'aim3',1],[0,34,26,'fan',1],[-21,-14,14,'aim'],[21,-14,14,'aim']]},boat:{hp:0,pts:400,parts:[[0,-6,7,'aim']]},dd:{pts:1500,parts:[[0,-40,12,'aim'],[0,42,12,'aim'],[0,-16,18,'aim3']]},ca:{pts:3000,parts:[[0,-58,18,'aim3',1],[0,56,18,'aim3',1],[-11,12,12,'aim'],[11,12,12,'aim'],[0,-26,24,'fan']]}};
function addShip(k,x){const d=SHIPS[k],s={id:++uid,k,air:d.air,s:S[k],x,y:-S[k].h/2,v:k=='boat'?40:30,pts:d.pts,left:d.parts.length,t:0,sink:0,drop:k=='ca'||(k=='floe'||k=='rock')&&Math.random()<.4||k=='dock'||k=='dd'&&Math.random()<.5};ships.push(s);
 d.parts.forEach(([dx,dy,hp,gun,bg],pi)=>add({pi,s:bg?S.turB:S.tur,part:s,dx,dy,x:x+dx,y:-200,hp:hp+lv()*2,gun,r:bg?12:8,air:0,pts:300,f:rnd(1,2.5)}))}
function spawnBoss(k){const b=BOSS[k],s=S[k];boss={id:++uid,k,s,def:b,x:W/2,y:-s.h/2-10,t:0,pt:3,pi:0,air:b.air,dying:0,ang:0,pat:null};ships.push(boss);if(b.intro){boss.introT=PASS+2.8;eb=[];sh=[];net.bl=[];for(const f of foes)f.dead=2;foes=[]}
 const sc=.8+.2*save.diff;
 b.parts.forEach(([dx,dy,hp,gun,ty,dz=0],pi)=>add({pi,s:S.tur,pt:PT[ty],ty,dz,part:boss,boss:1,dx,dy,x:0,y:-300,hp:hp*sc*.82,gun,r:partR(b,ty),air:0,pts:1000,f:rnd(2.5,4)}));
 boss.core=add({pi:b.parts.length,s:S.core,part:boss,boss:1,isCore:1,dx:b.core[0],dy:b.core[1],x:0,y:-300,hp:b.core[2]*sc*1.18,max:b.core[2]*sc*1.18,r:15,air:0,pts:10000*(stage+1),f:1e9});
 if(!b.intro)bossBar(b)}
function bossBar(b){$('boss').hidden=false;$('boss').firstElementChild.textContent=b.n}

function shoot(x,y,a,v,big){if(eb.length>240)return;v*=D.b*(1+lv()*.035);const b={x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,big,r:big?4:2.6};eb.push(b);if(net.on)net.bl.push([net.tick,b.x*4|0,b.y*4|0,Math.round(b.vx*4),Math.round(b.vy*4),big?1:0]),net.bn++}
const lampA=e=>(e.x<W/2?0:Math.PI)+(e.x<W/2?1:-1)*(.35+Math.sin(T*.75+e.ph)*.85);
const aim=(x,y)=>{const q=target(x,y);return Math.atan2(q.y-y,q.x-x)};
function fire(e,k){const x=e.x,y=e.y;if(e.inv>0||e.part&&(e.part.sub>.2||e.part.tf>0)||e.ace&&(e.t%7>4.4||e.t>26)||inIntro()||y<-4||y>(e.boss?H:H*.86)||x<0||x>W||!alive().length)return;const a=aim(x,y),q=target(x,y);
 if(Math.hypot(q.x-x,q.y-y)<36)return;
 if(k=='homing'){for(const d of[-1,1])if(eb.length<220)eb.push({x,y,vx:d*70,vy:20,r:3.4,k:'eG',home:1.5,sp:100*D.b});sfx('rocket',x);return}
 if(k=='lob'){lava(q.x+rnd(-26,26),q.y+rnd(-20,20));pt('glow',x,y,{s0:1.6,s1:.3,l:.3,c:[1,.5,.12],add:true,lay:2});return}
 if(k=='aim')shoot(x,y,a,92);else if(k=='aim3')for(const d of[-.24,0,.24])shoot(x,y,a+d,86);
 else if(k=='fan')for(let i=-2;i<=2;i++)shoot(x,y,Math.PI/2+i*.33,76);
 else if(k=='shell2')for(const d of[-.11,.11])shoot(x,y,a+d,70,1);
 else if(k=='tesla')bolt(q.x+rnd(-14,14),0,y,e);
 else if(k=='rail'){const h=hazard({a,src:e,w:8,warn:1.15,dur:.28,c:[1,.45,.2],snd:'rail',get:h=>{const c=Math.cos(h.a),s=Math.sin(h.a);return[h.src.x+c*14,h.src.y+s*14,h.src.x+c*620,h.src.y+s*620]}});if(h)e.lock=a}
 else if(k=='shell3')for(const d of[-.3,0,.3])shoot(x,y,a+d,66,1)}
const RATE={homing:4,lob:4.4,tesla:5.2,rail:4.2,none:99,aim:2,aim3:2.9,fan:3.1,shell3:3.3,shell2:3};
/* before the last battle the whole ship steams past: nobody fires until introT runs out */
const PASS=9.5,inIntro=()=>!!(boss&&boss.introT>0);
function introStep(b,dt){const hl=(b.s.h-22)/2;b.t=0;b.x=W/2;b.introT-=dt;if(b.introT>2){b.ie=(b.ie||0)+dt;const k=clamp(b.ie/PASS,0,1);b.y=-hl-20+(2*hl+66)*(.6*k+.4*k*k*(3-2*k))}
 else{if(b.y0===undefined)b.y0=b.y;const k=clamp(1-b.introT/2,0,1);b.y=b.y0+(shipY(b)-b.y0)*k*k*(3-2*k)}if(b.introT<=0)introEnd(b)}
function introEnd(b){b.introT=0;if(stage==LAST){drop(W/2,40);items[items.length-1].k='E'}bossBar(b.def);say('開戰',1.3);sfx('warn')}
function skipIntro(){if(inIntro()&&!net.g)boss.introT=Math.min(boss.introT,2)}
function shipY(b){const hl=(b.s.h-22)/2,cy=b.def.core[1],hi=Math.min(hl+30,H*.57-cy),lo=Math.min(hi-24,Math.max(H*.62-b.def.low,46-cy));return(hi+lo)/2+Math.sin(b.t*(b.def.z>2?.24:.3))*(hi-lo)/2}
/* the submarine slips under, moves, and breaks the surface somewhere else */
function diveStep(b,dt){const a=b.dv;b.dv+=dt;if(b.dv<1.2)b.sub=b.dv/1.2;else if(b.dv<2.9){b.sub=1;if(a<1.2){b.nx=(b.ox||0)>0?-46:46;b.ox0=b.ox||0}const k=clamp((b.dv-1.2)/1.5,0,1);b.ox=b.ox0+(b.nx-b.ox0)*k*k*(3-2*k)}else{b.sub=Math.max(0,1-(b.dv-2.9)/1);if(a<2.9){sfx('wave',b.x);shake=5;shock(b.x,b.y,200,30,.9)}}
 if(Math.random()<dt*40)foam(b.x+rnd(-44,44),b.y+rnd(-140,140),rnd(.6,1.3),{a:.7});if(Math.random()<dt*7)splash(b.x+rnd(-40,40),b.y+rnd(-130,130),rnd(26,48));
 if(b.dv>=3.9){b.dv=0;b.sub=0;b.pt=Math.max(b.pt,1.2);for(let j=0;j<2;j++)for(let i=0;i<18;i++)shoot(b.core.x,b.core.y,(i+j*.5)/18*TAU,56+j*22)}}
/* the hull opens along its centre line and the reactor takes over */
function form2(b){const q=b.def.p2,z=b.def.z;b.tf=.01;b.p2=1;b.split=0;b.pat=null;eb=[];haz=[];b.core.hp=0;for(const f of foes)if(!f.dead&&(f.part===b||!f.part)){f.dead=1;boom(f.x,f.y,1)}b.wr=null;sfx('end');stop=.3;shock(b.x,b.y,260,60,1);if(!calm)flash=1;play(null);$('boss').hidden=true;gears(b.x,b.y,14);for(let i=0;i<2;i++)drop(b.x+(i?40:-40),H*.3);items[items.length-1].k='E';if(!p.dead)p.hp=Math.min(maxE(),p.hp+50)}
function formStep(b,dt){const a=b.tf;b.tf+=dt;const k=clamp((b.tf-1.3)/2.2,0,1),e=k*k*(3-2*k);b.split=e*32*b.def.z*.72;if(b.tf<1.4&&Math.random()<dt*22){boom(b.x+rnd(-40,40),b.y+rnd(-.42,.42)*b.s.h,pick([0,1,1]));shake=3;sfx(pick(['boom','mid']),b.x)}if(a<1.3&&b.tf>=1.3){sfx('kai');say('<small>艦體分離</small>反應爐解放',2.6,1);b.air=1}if(k>0&&k<1){shake=Math.max(shake,2);if(Math.random()<dt*50)pt('streak',b.x+rnd(-8,8),b.y+rnd(-200,200),{vx:rnd(-120,120),vy:rnd(-60,60),s0:.8,s1:.1,l:.4,c:[1,.5,.15],add:true,lay:2,r:rnd(TAU)})}
 if(b.tf>4){b.tf=0;const q=b.def.p2,sc=.8+.2*save.diff;b.def=Object.assign({},q,{low:95*q.z});q.parts.forEach(([dx,dy,hp,gun,ty,dz=0],pi)=>add({pi,s:S.tur,pt:PT[ty],ty,dz,part:b,boss:1,dx,dy,x:0,y:-300,hp:hp*sc*.82,gun,r:partR(b,ty),air:0,pts:1000,f:rnd(1.5,3)}));b.core=add({pi:9,s:S.core,part:b,boss:1,isCore:1,p2:1,dx:0,dy:0,x:b.x,y:b.y,hp:q.core[2]*sc*1.18,max:q.core[2]*sc*1.18,r:20,air:0,pts:150000,f:1e9});b.pi=0;b.pt=1.4;b.r2=0;bossBar(b.def);play('final');if(!calm)flash=.7}}
function bossPat(b,dt){b.pt-=dt;const rage=b.core.hp/b.core.max<.5?1:0,c=b.core;if(rage&&!b.r2&&!(b.def.p2&&!b.p2)){b.r2=1;say(b.p2?'<small>最終階段</small>反應爐過熱':'<small>第二階段</small>全砲門解放',1.8,1);sfx('warn');shock(c.x,c.y,240,40,.9);if(!calm)flash=.6;for(let i=0;i<7;i++)boom(c.x+rnd(-50,50),c.y+rnd(-40,40),1);b.pt=Math.max(b.pt,1.2)}
 if(b.pt<=0){b.pat=b.def.pat[b.pi++%b.def.pat.length];b.pd=b.pat=='ring'||b.pat=='salvo'?1.9:({launch:.6,tesla:.5,missile:.9,cannon:2.6,sweep:3.4,magma:1.9,twin:2.3,sunray:4.4,eclipse:4.2,dive:.1})[b.pat]||2.6;b.pc=0;b.pt=b.pd+(rage?1.7:2.6)*D.f}
 if(!b.pat)return;b.pd-=dt;b.pc-=dt;if(b.pd<=0){b.pat=null;return}if(b.pc>0||!alive().length)return;
 if(b.pat=='ring'){b.pc=.72;const n=(14+rage*4);b.ang+=.13;for(let i=0;i<n;i++)shoot(c.x,c.y,b.ang+i/n*TAU,68)}
 if(b.pat=='spiral'){b.pc=.1;b.ang+=.37;for(let i=0;i<2+rage;i++)shoot(c.x,c.y,b.ang+i*TAU/(2+rage),80)}
 /* every main gun still standing fires together */
 if(b.pat=='salvo'){b.pc=.95;const gs=foes.filter(e=>e.part===b&&!e.dead&&e.pt&&/^t[234]/.test(e.ty)&&e.y>0&&e.y<H&&Math.hypot(target(e.x,e.y).x-e.x,target(e.x,e.y).y-e.y)>36);for(const e of gs.length?gs:[c]){const a=aim(e.x,e.y);for(const d of gs.length?[-.09,.09]:[-.4,-.2,0,.2,.4])shoot(e.x,e.y,a+d,74,1);e.fl=.05;pt('flare',e.x+Math.cos(a)*14,e.y+Math.sin(a)*14,{s0:1.1,s1:.2,l:.14,c:[1,.7,.3],add:true,lay:2})}sfx('mid',c.x,.7);shake=Math.max(shake,2)}
 /* bombs dropped across the whole formation */
 if(b.pat=='carpet'){b.pc=.17;shoot(clamp(c.x+rnd(-105,105),8,W-8),c.y+10,Math.PI/2+rnd(-.1,.1),72+rage*12,1)}
 if(b.pat=='wall'){b.pc=.8;const gap=rnd(20,W-60);for(let x=8;x<W;x+=17)if(x<gap||x>gap+46)shoot(x,c.y,Math.PI/2,62)}
 if(b.pat=='tesla'){b.pc=9;const q=target(c.x,c.y);bolt(q.x);for(let i=0;i<4+rage*2;i++)bolt(20+(W-40)*(i+rnd(.2,.8))/(4+rage*2),.25+i*.16)}
 if(b.pat=='missile'){b.pc=.15;const i=b.mi=(b.mi||0)+1,d=i%2?1:-1;if(eb.length<220)eb.push({x:c.x+d*30,y:c.y,vx:d*90,vy:-30,r:3.4,k:'eG',home:1.7+rage*.5,sp:108*D.b});sfx('rocket',c.x)}
 if(b.pat=='magma'){b.pc=9;const q=target(c.x,c.y);lava(q.x,q.y);for(let i=0;i<5+rage*3;i++)lava(rnd(24,W-24),rnd(H*.5,H-24),.25+i*.2)}
 if(b.pat=='twin'){b.pc=9;for(const d of[-1,1])hazard({own:b,w:18,warn:1.25,dur:.9,c:[1,.5,.16],snd:'rail',q:d>0,get:h=>{if(h.t<h.warn*.7||h.cx===undefined)h.cx=b.x+d*26;return[h.cx,b.y+108,h.cx,H+30]}})}
 /* beams turning slowly around the core, always leaving room between them */
 if(b.pat=='sunray'){b.pc=9;const n=4+rage,a0=rnd(TAU),d=rnd()<.5?1:-1;for(let i=0;i<n;i++)hazard({own:b,w:8,warn:1.3,dur:3,q:i>0,c:b.p2?[1,.35,.12]:[1,.7,.2],snd:'tesla',get:h=>{const a=a0+i/n*TAU+d*.30*Math.max(0,h.t-h.warn);return[c.x+Math.cos(a)*18,c.y+Math.sin(a)*18,c.x+Math.cos(a)*640,c.y+Math.sin(a)*640]}})}
 if(b.pat=='eclipse'){if(!(b.dk>0)){b.dk=7;say('<small>全翼要塞「羅睺」</small>日蝕',1.6,1);sfx('warn')}b.pc=.13;b.ang+=.29;for(let i=0;i<2+rage;i++)shoot(c.x,c.y,b.ang+i*TAU/(2+rage),70)}
 if(b.pat=='dive'){b.pat=null;b.dv=.01;sfx('splash',b.x);return}
 /* a fixed heavy beam straight down the barrel */
 if(b.pat=='cannon'){b.pc=9;hazard({own:b,w:b.def.cw||30,warn:1.35,dur:.95,c:[1,.5,.16],snd:'rail',get:h=>{if(h.t<h.warn*.72||h.cx===undefined)h.cx=b.x;return[h.cx,b.y+(b.def.mz||98),h.cx,H+30]}})}
 /* two beams swing across from the core */
 if(b.pat=='sweep'){b.pc=9;const d=rnd()<.5?1:-1;for(const q of rage?[-1,1]:[d])hazard({own:b,w:9,warn:1,dur:2.1,c:[.3,.85,1],snd:'tesla',get:h=>{const k=clamp((h.t-h.warn)/h.dur,0,1),a=Math.PI/2+q*(1.05-1.5*k*(rage?.72:1));return[c.x,c.y,c.x+Math.cos(a)*640,c.y+Math.sin(a)*640]}})}
 if(b.pat=='launch'){b.pc=9;for(let i=0;i<4+rage*2;i++){const d=i%2?1:-1;add({s:b.air?S.vj:F2(),x:b.x+d*(b.air?50:12+i*5),y:b.y-20-i*12,a:Math.PI/2-d*.5,v:88,hp:2,turn:t=>t>.5&&t<1.3?d*.7:0})}}
}
const BSZ=[40,74,132],BLN=[.55,.85,1.2];
function boom(x,y,z=0){fx.push({x,y,z,v:rnd(2)|0,r:rnd(TAU),d:BSZ[z]*rnd(.88,1.15),t:0,l:BLN[z]*rnd(.9,1.1)});
 pt('glow',x,y,{s0:[2,3.6,7][z],s1:.4,l:[.16,.24,.4][z],c:[1,.72,.36],add:true,lay:2,a:.9});sparks(x,y,[5,11,20][z],[90,150,230][z]);
 if(z){for(let i=0;i<z*4;i++){const a=rnd(TAU),v=rnd(40,130)*z*.7;pt('deb'+(rnd(4)|0),x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,s0:rnd(.5,1.1),s1:.3,vr:rnd(-14,14),l:rnd(.5,1.1),dr:1.6,lay:2})}for(let i=0;i<z*2;i++)smoke(x+rnd(-8,8)*z,y+rnd(-8,8)*z,.9*z*.7,{l:rnd(1,1.7),a:.42})}
 if(z==2){shock(x,y,110,26);pt('ring',x,y,{s0:.4,s1:5,l:.4,c:[1,.85,.6],add:true,a:.7,lay:2});stop=Math.max(stop,.05)}else if(z)shock(x,y,46,9,.32)}
function kill(e){e.dead=1;gears(e.x,e.y,e.gears||(e.isCore?26:e.boss?3:e.r>20?10:e.r>11&&!e.blast&&!e.part?5:e.grp||Math.random()<.16?1:0));if(e.blast)blast(e);if(!e.part&&e.r<12&&Math.random()<.5)falls.push({k:e.s.n,a:e.a,x:e.x,y:e.y,vx:Math.cos(e.a)*e.v*.55,vy:Math.sin(e.a)*e.v*.55,rot:0,vr:rnd(3,7)*pick([-1,1]),t:0,l:rnd(.8,1.3)});score+=e.pts;if(!e.boss)tally.hit++;const z=e.r>20?2:e.r>11?1:0;boom(e.x,e.y,z);sfx(['boom','mid','big'][z],e.x);netKill(e.x,e.y,z,e.pts,!e.part&&e.r<12?e:null);if(z)shake=Math.max(shake,z*2);
 if(e.pts>=400)pops.push({n:e.pts,x:e.x,y:e.y,t:0,l:.9});
 if(e.grp&&++e.grp.k==e.grp.n){drop(e.x,e.y);score+=1000;pops.push({n:1000,x:e.x,y:e.y-8,t:0,l:1.2})}
 if(e.drop)drop(e.x,e.y);
 if(e.part){const s=e.part;if(s===boss){partLost(s,e);if(e.isCore)s.def.p2&&!s.p2?form2(s):bossDown();else if(Math.random()<.34)drop(e.x,e.y)}
  else{(s.wr=s.wr||[]).push([e.dx,e.dy]);if(--s.left==0){s.sink=.01;score+=s.pts;gears(s.x,s.y,s.k=='boat'?2:6);pops.push({n:s.pts,x:s.x,y:s.y,t:0,l:1.2});boom(s.x,s.y,2);sfx('big',s.x);netKill(s.x,s.y,2,s.pts);shake=4;if(s.drop)drop(s.x,s.y)}}}}
/* a barrage balloon bursts into shrapnel and sets off its neighbours */
function blast(e){if(p&&!p.dead)for(let i=0;i<8;i++)shoot(e.x,e.y,i/8*TAU+.2,58);shock(e.x,e.y,70,14,.4);for(const o of foes)if(!o.dead&&o!==e&&Math.hypot(o.x-e.x,o.y-e.y)<46){o.hp-=12;o.fl=.1;if(o.hp<=0)o.fuse=.09+rnd(.08)}}
/* a wrecked part burns where it stood; an escort bomber falls out of formation */
function partLost(s,e){if(e.ty==='ki'&&!e.isCore)falls.push({big:1,a:0,x:e.x,y:e.y,vx:e.dx>0?26:-26,vy:12,rot:0,vr:e.dx>0?.7:-.7,t:0,l:2.1});else(s.wr=s.wr||[]).push([e.dx,e.dy,(DECK[s.s.n]||0)+(e.dz||0)*.24])}
function bossDown(){boss.dying=.01;eb=[];haz=[];net.bl=[];sfx('end');for(const f of foes)if(!f.dead){f.dead=1;boom(f.x,f.y,1)}$('boss').hidden=true;play(null);stop=.35;shock(boss.x,boss.y,260,60,1);if(!calm)flash=1}
function drop(x,y){items.push({id:++uid,k:p.hp<maxE()*.55||net.on&&mate&&mate.hp<mate.max*.4?'E':pick(['E','S','T','A','H','L','S','T','A','H','L','W']),x:clamp(x,16,W-16),y:clamp(y,20,H*.6),t:0,n:0})}
function take(i){sfx('item',i.x);score+=500;pt('ring',i.x,i.y,{s0:.3,s1:2,l:.35,c:[1,.95,.7],add:true,lay:2});sparks(i.x,i.y,9,110,[1,.95,.6]);const k=i.k;pops.push({n:500,x:i.x,y:i.y,t:0,l:.8});if(k=='E')p.hp=Math.min(maxE(),p.hp+25);else if(k=='W')p.wing=Math.min(2,p.wing+2),p.whp=3;else{const d=20*(1+up.pay*.2),o=p.w;if(o=='M'||o==k){p.wt=Math.min(34,(o==k?p.wt:0)+d);p.w=k}else if(o.includes(k))p.wt=Math.min(34,p.wt+d);else{p.w=pairKey(o.length==1?o:o.includes(p.wl)?p.wl:o[1],k);p.wt=Math.min(32,Math.max(p.wt,d)+4);sfx('fuse');say(`<small>武器融合</small>${FUSE[p.w].n}`,1.6);shock(p.x,p.y,90,16,.5);if(!calm)flash=Math.max(flash,.22);sparks(p.x,p.y,22,190,[.7,.95,1])}p.wl=k;p.wm=p.wt}}
function hurt(n){if(p.inv>0||p.roll>0||p.dead||inIntro()||boss&&boss.dying)return;
 if(p.hp<=0){die();return}
 p.hp=Math.max(0,p.hp-n*D.d*PL().arm*(.8+.06*stage));p.inv=1.3;sfx('hurt');shake=5;boom(p.x,p.y,0);if(p.wing&&--p.whp<=0)p.wing=0;if(navigator.vibrate)try{navigator.vibrate(40)}catch(e){}}
function die(){p.dead=.01;boom(p.x,p.y,2);sfx('big');shake=8;p.wing=0;if(net.on)say('戰機墜毀<small>搭檔撐住 8 秒，你就能重返戰場</small>',3);else play(null)}

function useBomb(){if(state!='play'||paused||p.dead||bomb||entry>0||inIntro()||boss&&boss.dying)return;if(p.hp<=cost()){sfx('low');say('能量不足',1);return}
 p.hp-=cost();p.inv=Math.max(p.inv,1.6);const k=alt>.5?'zap':'wave';bomb={k,t:0,hit:new Set(),pw:(22+up.pay*9)*PL().art*(up.kai&&PL().k=='p47'?1.3:1)};net.z=[(net.z?net.z[0]:0)+1,k=='zap'?0:1,Math.round(bomb.pw)];sfx(k);shake=6}
function useRoll(){if(state!='play'||paused||p.dead||p.roll>0||entry>0||inIntro())return;if(rolls<=0){sfx('low');return}rolls--;p.roll=1.05;sfx('roll')}

/* ---------- player fire ---------- */
/* q is the local plane or, with gh set, the partner's: those shots are only drawn, the partner's own game counts them */
function playerFire(dt,q,gh){q.cd-=dt;if(q.cd>0||q.roll>0)return;const P=PLANES[q.pl],gun=gh?q.gun:up.gun,x=q.x,y=q.y+P.mz+3,pw=gh?0:atk();
 const S=(x,y,vx,vy,d,o)=>sh.push(Object.assign({x,y,vx,vy,d:d*pw,l:9,k:'M',w:2,gh},o));
 if(FUSE[q.w]){const f=FUSE[q.w];q.cd=f.cd;q.mz=.045;Snd.sfx(f.g[0],x,f.g[1],.045);q.alt=!q.alt;for(let i=0;i<f.c;i++){const a=(f.c>1?(i/(f.c-1)-.5)*f.sp:0)+(f.j?rnd(-f.j,f.j)*.5:0),o=f.alt?(q.alt?f.alt:-f.alt):0;S(x+o+Math.sin(a)*6,y,Math.sin(a)*f.v,-Math.cos(a)*f.v,f.d,{k:f.k,w:f.w,z:f.z,cx:f.cx,pierce:f.pr?new Set():undefined,home:f.home,burst:f.burst,l:f.l||9})}extra(q,S);return}
 const[gs,gv]=GUN[q.w];Snd.sfx(gs,x,gv*(gh?.4:1)*(P.dmg>1.2?1.15:1),.045);q.mz=.045;if(Math.random()<.5)pt('case',x+rnd(-5,5),q.y,{vx:rnd(-30,30),vy:rnd(40,80),vr:rnd(-20,20),s0:.5,s1:.4,l:.5});
 if(q.w=='S'){q.cd=.2;for(let i=-4;i<=4;i++)S(x+i*2,y,Math.sin(i*.14)*330,-Math.cos(i*.14)*330,1,{l:.5,k:'S',cx:1,w:3})}
 else if(q.w=='T'){q.cd=.125;for(const a of[-.38,0,.38])for(const k of[-3,3])S(x+k,y,Math.sin(a)*360,-Math.cos(a)*360,.85,{k:'T'})}
 else if(q.w=='A'){q.cd=.058;const k=(q.alt=!q.alt)?-4:4;S(x+k,y,0,-430,1.25,{k:'A'});S(x-k*.4,y+4,0,-430,.8,{k:'A'})}
 else if(q.w=='L'){q.cd=.055;S(x,y,0,-640,1.05,{k:'L',w:3,pierce:new Set()})}
 else if(q.w=='H'){q.cd=.26;S(x,y-4,0,-300,3.4,{k:'H',cx:1,pierce:new Set(),w:7})}
 else{q.cd=.115;let n=P.g;if(gun>1&&n.length<4)n=[n[0]-4,n[0],n[1],n[1]+4];const d=(gun>1?2.6:2)/n.length;for(const k of n)S(x+k,y,0,-380,d)}
 extra(q,S);
 if(q.wing)for(const d of[-1,1])S(x+d*25,q.y,0,-360,.5);
 /* rear gunner: aims at the nearest aircraft behind */
 if(P.rear&&(q.rg=(q.rg||0)+1)%REAR()==0){let t=null,b=110;for(const e of foes)if(e.air&&!e.dead&&e.y>q.y+10){const l=Math.hypot(e.x-x,e.y-q.y);if(l<b){b=l;t=e}}if(t){const k=Math.atan2(t.x-x,t.y-q.y);S(x,q.y+8,Math.sin(k)*300,Math.cos(k)*300,.9,{l:.6})}}}

/* fitted modules and the upgraded plane's own weapon, fired alongside the main guns */
function extra(q,S){const k=PL().k,x=q.x,y=q.y,K=up.kai,due=(n,t)=>{q.xt=q.xt||{};if(T>=(q.xt[n]||0)){q.xt[n]=T+t;return true}},rk=(dx,a,o)=>S(x+dx,y,Math.sin(a)*170,-Math.cos(a)*170,2.6,{k:'R',w:4,acc:420,home:3.4,...o});
 if(up.pay&&due('r',2.7/(up.pay*.55+.45))){for(const d of[-1,1])rk(d*9,d*.5);sfx('rocket',x)}if(!K)return;
 if(k=='pl'&&due('k',1.5)){for(const a of[-1.1,-.6,.6,1.1])rk(a*8,a);sfx('rocket',x)}
 if(k=='p51'&&due('k',.13))for(const d of[-9,9])S(x+d,y-4,0,-620,.62,{k:'L',w:2,pierce:new Set()});
 if(k=='p47'&&due('k',1.7)){for(let i=0;i<6;i++)rk((i-2.5)*5,(i-2.5)*.1,{home:0,d:4.4*atk(),w:6});sfx('rocket',x,1.5)}
 if(k=='p38'&&due('k',.52)){S(x,y-14,0,-520,5,{k:'P',w:9,z:1.15,pierce:new Set()});Snd.sfx('plasma',x,.34)}
 if(k=='zero'&&due('k',.2))for(const d of[-1,1])S(x+d*9,y-4,d*36,-430,.7,{k:'A'});
 if(k=='shiden'&&due('k',.24)){const d=(q.sd=!q.sd)?1:-1;S(x+d*6.8,y-9,0,-470,2.5,{k:'P',w:5,z:.62,pierce:new Set()});Snd.sfx('gun1',x,.3)}}
function steer(s,dt){let t=null,b=170;for(const e of foes)if(!e.dead&&e.y>0&&e.y<s.y+30){const d=Math.hypot(e.x-s.x,e.y-s.y);if(d<b){b=d;t=e}}let v=Math.hypot(s.vx,s.vy);if(s.acc)v=Math.min(440,v+s.acc*dt);let a=Math.atan2(s.vy,s.vx);if(t&&s.home){const q=Math.atan2(t.y-s.y,t.x-s.x),d=((q-a+Math.PI*3)%TAU)-Math.PI;a+=clamp(d,-s.home*dt,s.home*dt)}s.vx=Math.cos(a)*v;s.vy=Math.sin(a)*v;if(s.k=='R'&&Math.random()<.5)smoke(s.x,s.y+4,.16,{l:.35,a:.5,c:[.7,.7,.72],lay:1})}

/* ---------- input ---------- */
const key={};let drag=null,mv={x:0,y:0};
addEventListener('keydown',e=>{if(e.target.tagName=='BUTTON'&&(e.code=='Space'||e.code=='Enter'))return;key[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault();if(e.repeat)return;
 if(e.code=='KeyX'||e.code=='KeyK')useBomb();if(e.code=='KeyC'||e.code=='KeyL')useRoll();if(e.code=='KeyV'||e.code=='KeyJ')useWind();if(e.code=='KeyP'||e.code=='Escape')togglePause();if(e.code=='KeyM')mute();
 if((e.code=='Enter'||e.code=='Space')&&state!='play'||e.code=='Enter'&&paused){const b=$('ov').querySelector('.go');b&&b.click()}});
addEventListener('keyup',e=>key[e.code]=0);addEventListener('blur',()=>{for(const k in key)key[k]=0});
const cab=$('cab');
cab.addEventListener('pointerdown',e=>{if(e.target.closest('button,#ov'))return;if(!drag)drag={id:e.pointerId,x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const k=W/cv.clientWidth*1.25;mv.x+=(e.clientX-drag.x)*k;mv.y+=(e.clientY-drag.y)*k;drag.x=e.clientX;drag.y=e.clientY});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(drag&&e.pointerId==drag.id)drag=null});
cab.addEventListener('touchmove',e=>{if(!e.target.closest('#ov'))e.preventDefault()},{passive:false});
cab.addEventListener('contextmenu',e=>e.preventDefault());
$('bBomb').addEventListener('pointerdown',useBomb);$('bRoll').addEventListener('pointerdown',useRoll);
$('bBomb').addEventListener('click',e=>{if(!e.detail)useBomb()});$('bRoll').addEventListener('click',e=>{if(!e.detail)useRoll()});
$('bWind').addEventListener('pointerdown',useWind);$('bWind').addEventListener('click',e=>{if(!e.detail)useWind()});$('bPause').onclick=togglePause;$('bSkip').onclick=skipIntro;$('bMute').onclick=mute;
function mute(){save.mute=!save.mute;store();showMute();Snd.mute(save.mute)}
function showMute(){$('snd').style.display=save.mute?'none':''}showMute();
let gpb={};
function pad(){const gp=navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean);if(!gp)return[0,0];const b=i=>gp.buttons[i]&&gp.buttons[i].pressed;
 const edge=(i,f)=>{if(b(i)&&!gpb[i])f();gpb[i]=b(i)};edge(0,()=>state=='play'&&!paused?useBomb():$('ov').querySelector('.go')?.click());edge(1,useRoll);edge(9,togglePause);
 const z=v=>Math.abs(v)<.2?0:v;return[clamp(z(gp.axes[0]||0)+(b(15)?1:0)-(b(14)?1:0),-1,1),clamp(z(gp.axes[1]||0)+(b(13)?1:0)-(b(12)?1:0),-1,1)]}
let padV=[0,0];

/* ---------- update ---------- */
function update(dt){T+=dt;shake=Math.max(0,shake-dt*14);flash=Math.max(0,flash-dt*2);
 alt+=clamp(altTo-alt,-dt*.45,dt*.45);const rush=alt>.02&&alt<.98;
 const sv=(state=='title'?34:28+(1-alt)*16);SV=sv;seaY=(seaY+sv*dt)%55200;windT=Math.max(0,windT-dt);
 const calmSea=boss&&!boss.air;
 if(Math.random()<dt*(rush?8:state=='title'?1.5:st.sky?1.7:alt>.5?.8:.22)&&!(calmSea&&Math.random()<.7))decor.push(cloudAt(rnd(-10,W+10),-70,rush?rnd(240,380):state=='title'?rnd(90,170):rnd(55,95),state=='title'?Math.random()<.25:rush&&Math.random()<.5));
 if(!st.sky&&!st.side&&!st.ice&&!boss&&alt<.1&&stT<80&&Math.random()<dt*.1||false)decor.push({k:'i',i:rnd(3)|0,x:pick([rnd(-10,40),rnd(W-40,W+10)]),y:-90,z:rnd(.8,1.15)});
 for(const d of decor)d.y+=(d.k=='i'?sv/(1+alt*1.15):d.v)*dt;decor=decor.filter(d=>d.y<H+95);tickFx(dt);
 for(const f of fx)f.t+=dt;fx=fx.filter(f=>f.t<f.l);for(const o of pops){o.t+=dt}pops=pops.filter(o=>o.t<o.l);
 if(st.ember&&Math.random()<dt*16)pt('glow',rnd(W),rnd(H*.3,H+10),{vx:rnd(-12,12),vy:rnd(-60,-25),s0:rnd(.1,.2),s1:.03,l:rnd(1.4,2.6),c:[1,.5,.14],add:true,lay:2});
 if(msgT>0&&(msgT-=dt)<=0)$('msg').hidden=true;
 if(state!='play')return;
 net.tick++;if(net.on)netStep(dt);if(state!='play')return;
 stT+=dt;while(ev.length&&ev[0][0]<=stT)ev.shift()[1]();
 /* player */
 if(p.dead){p.dead+=dt;if(net.on){if(mate&&!mate.dead){if(p.dead>8&&!(boss&&boss.dying)){p=newP();p.hp*=.5;p.inv=3;p.y=H-60;entry=0;sfx('join')}}else if(!net.g&&mate&&mate.dead&&p.dead>1.8){state='over';overScreen()}}else if(p.dead>1.8){state='over';overScreen()}}
 else if(boss&&boss.dying>3){p.y-=dt*(60+(boss.dying-3)*260);}
 else if(entry>0){entry-=dt;p.y+=(H-70-p.y)*Math.min(1,dt*4);mv.x=mv.y=0}
 else{let dx=(key.ArrowRight||key.KeyD?1:0)-(key.ArrowLeft||key.KeyA?1:0)+padV[0],dy=(key.ArrowDown||key.KeyS?1:0)-(key.ArrowUp||key.KeyW?1:0)+padV[1];const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}
  const sp=PL().spd*(1+up.eng*.05+up.kai*.08),ox=p.x,cap=420*sp*dt;let mx=clamp(mv.x,-cap,cap),my=clamp(mv.y,-cap,cap);mv.x-=mx;mv.y-=my;if(!drag){mv.x*=.5;mv.y*=.5}
  p.x=clamp(p.x+dx*158*sp*dt+mx,12,W-12);p.y=clamp(p.y+dy*158*sp*dt+my,20,H-16);
  p.bank+=(clamp((p.x-ox)/dt/120,-1,1)-p.bank)*Math.min(1,dt*9);
  if(!(boss&&boss.dying)&&!inIntro()){playerFire(dt,p);p.hp=Math.max(0,p.hp-dt*.42*D.d*PL().drain*(1-up.eng*.08))}
  if(p.w!='M'&&!inIntro()&&(p.wt-=dt)<=0){p.w='M';p.wt=0}}
 p.inv=Math.max(0,p.inv-dt);p.roll=Math.max(0,p.roll-dt);p.mz=Math.max(0,p.mz-dt);
 if(net.on&&mate)mateStep(dt);
 if(p.hp<=0&&!p.dead){if(!p.warned){p.warned=1;say('能量耗盡<small>再中彈就會墜毀</small>',2.2,1)}p.beep=(p.beep||0)-dt;if(p.beep<0){p.beep=.7;sfx('low')}}else if(p.hp>10)p.warned=0;
 /* ships */
 for(const s of ships){s.t+=dt;if(s===boss)continue;if(!net.g)s.y+=s.v*dt;if(s.sink){s.sink+=dt;if(Math.random()<dt*9)boom(s.x+rnd(-.3,.3)*s.s.w,s.y+rnd(-.4,.4)*s.s.h,Math.random()<.3?1:0)}}
 ships=ships.filter(s=>s===boss||s.y<H+s.s.h/2+10&&!(s.sink>2.4));
 if(boss){const b=boss;if(b.dying){b.dying+=dt;b.y+=dt*8;if(b.dying<3.2&&Math.random()<dt*16){boom(b.x+rnd(-.42,.42)*b.s.w,b.y+rnd(-.42,.42)*b.s.h,pick([0,1,1,2]));sfx(pick(['boom','mid','big']));shake=4}
   if(b.dying>3&&!b.gone){b.gone=1;if(!calm)flash=1;sfx('end');for(let i=0;i<9;i++)boom(b.x+rnd(-.4,.4)*b.s.w,b.y+rnd(-.4,.4)*b.s.h,2)}if(b.dying>5.2&&!net.g){state='clear';clearScreen();return}}
  else if(!net.g&&b.introT>0)introStep(b,dt);
  else if(!net.g){b.dk=Math.max(0,(b.dk||0)-dt);if(b.def.spin)b.rot=(b.rot||0)+b.def.spin*dt*(b.r2?1.5:1);if(b.tf>0){formStep(b,dt);b.t+=0}if(b.dv>0)diveStep(b,dt);const ty=b.def.ty?Math.min(b.def.ty,H*.36):shipY(b);b.y+=(ty-b.y)*Math.min(1,dt*(b.t<4?.9:1.6));b.x=W/2+(b.ox||0)+Math.sin(b.t*(b.air?.55:.35))*(b.k=='yamatokai'?12:b.air?16:b.s.w>200?14:b.s.w>110?30:42)*Math.min(1,b.t/5)*(b.ox?.3:1);if(b.t>3.5&&!(b.tf>0)&&!(b.dv>0))bossPat(b,dt);if((b.sup=(b.sup||0)+dt)>17){b.sup=0;drop(rnd(40,W-40),20)}}}
 hazStep(dt);lootStep(dt);lit=Math.max(0,lit-dt);dark+=((boss&&boss.dk>0&&!boss.dying?1:0)-dark)*Math.min(1,dt*3.5);
 for(const e of foes)if(e.s===S.lamp&&!e.dead&&!p.dead){const a=lampA(e),d=Math.atan2(p.y-e.y,p.x-e.x)-a,q=Math.abs(((d+Math.PI*3)%TAU)-Math.PI);if(q<.15&&p.roll<=0&&Math.hypot(p.x-e.x,p.y-e.y)<250){if(lit<=0&&T>litT){litT=T+6;say('被探照燈鎖定<small>敵人射速加倍</small>',1.3,1);sfx('aim',p.x)}lit=.9}}if(state!='play')return;
 /* foes */
 for(const e of foes){if(e.fuse&&!e.dead&&(e.fuse-=dt)<=0){kill(e);continue}const a0=e.a;e.t+=dt;e.fl=Math.max(0,e.fl-dt);
  if(e.part){const P=e.part;if(P.rot){const c=Math.cos(P.rot),q=Math.sin(P.rot);e.x=P.x+e.dx*c-e.dy*q;e.y=P.y+e.dx*q+e.dy*c}else{e.x=P.x+e.dx+(P.split?Math.sign(e.dx)*P.split:0);e.y=P.y+e.dy}if(e.ty==='ki')e.x+=Math.sin(e.t*1.3+e.dx)*4,e.y+=Math.sin(e.t*.9+e.dx)*3;if(e.isCore&&e.hp<e.max*.5&&!boss.dying&&Math.random()<dt*16){smoke(e.x+rnd(-8,8),e.y-(TOP[boss.k]||0)+rnd(-6,6),rnd(.5,.9),{vy:-18,vx:rnd(4,14),l:rnd(.8,1.4)});pt('glow',e.x+rnd(-8,8),e.y+rnd(-8,4),{s0:rnd(.4,.9),s1:.1,l:.3,c:[1,.45,.12],add:true})}}
  else if(net.g){}
  else if(e.mode=='hover'){const go=e.t>6.5;e.y+=(go?90:Math.max(0,(H*.24-e.y))*1.3)*dt;e.x+=Math.sin(e.t*1.1)*18*dt}
  else if(e.mode=='sea'||e.mode=='cliff')e.y+=SV*dt;
  else if(e.mode=='sub'){e.y+=SV*.35*dt;e.inv=e.t<1.3||e.t>8.2?1:0;if(e.inv&&Math.random()<dt*16)foam(e.x+rnd(-10,10),e.y+rnd(-44,44),rnd(.3,.6));if(e.t>9.4)e.dead=2}
  else if(e.mode=='orbit'){const g=e.g;if(g.q.find(o=>!o.dead)===e){g.y+=30*dt;g.a+=g.d*.55*dt;g.x+=Math.sin(e.t*.8)*10*dt}const a=g.a+e.i*TAU/3;e.x=g.x+Math.cos(a)*46;e.y=g.y+Math.sin(a)*46}
  else if(e.mode=='ace'){const c=e.t%7;if(e.t>27){e.y-=170*dt}else if(c>5.4){if(e.lx===undefined)e.lx=e.x;e.y=Math.min(H+44,e.y+470*dt)}else if(c>4.5)e.x+=0;else{if(e.y>H){e.y=-30}e.lx=undefined;const k=Math.min(1,dt*2.4);e.a=Math.PI/2;e.x+=(W/2+Math.sin(e.t*.95+e.ph)*84-e.x)*k;e.y+=(H*.2+Math.cos(e.t*1.6+e.ph)*H*.09-e.y)*k}if(Math.random()<dt*9)pt('glow',e.x,e.y-14,{s0:.4,s1:.1,l:.3,c:[1,.35,.15],add:true})}
  else if(e.mode=='float'){e.y+=e.v*dt;e.x+=Math.sin(e.t*1.1+e.id)*6*dt}
  else if(e.mode=='dive'){if(e.t<.9){e.y+=e.v*dt;e.a=aim(e.x,e.y)}else{e.v=Math.min(200,e.v+190*dt);e.x+=Math.cos(e.a)*e.v*dt;e.y+=Math.sin(e.a)*e.v*dt}}
  else{if(e.turn)e.a+=e.turn(e.t)*dt;e.x+=Math.cos(e.a)*e.v*dt;e.y+=Math.sin(e.a)*e.v*dt}
  if(!e.part&&!net.g)e.bk=(e.bk||0)+(clamp((e.a-a0)/dt*.8,-1,1)-(e.bk||0))*Math.min(1,dt*9);if(e.hp<e.h0*.5&&e.r>11&&!e.part&&Math.random()<dt*14)smoke(e.x+rnd(-.5,.5)*e.r,e.y-6,.45,{vy:-30});e.f-=dt*(lit>0?1.9:1);if(e.f<=0&&!net.g){const k=e.gun||'aim';if(!e.isCore&&(!boss||!boss.dying)&&(e.gun||Math.random()<.22+lv()*.05))fire(e,k);e.f=(e.gun?RATE[k]*rnd(.8,1.2):rnd(1.5,2.8))*D.f}
  if(!net.g&&!e.part&&e.t>2&&(e.y>H+50||e.y<-60||e.x<-50||e.x>W+50))e.dead=2;
  if(e.part&&e.part!==boss&&(e.y>H+20||!ships.includes(e.part)))e.dead=2;
  if(!e.dead&&e.air&&!p.dead&&p.roll<=0&&p.inv<=0&&Math.hypot(e.x-p.x,e.y-p.y)<e.r+PL().hit+3.4){hurt(16);if(net.g)net.dmg(e,e.r<12?99:6);else if(e.r<12)kill(e);else e.hp-=6}}
 /* shots */
 for(const s of sh){if(s.home||s.acc)steer(s,dt);s.l-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.y<-12||s.l<=0){s.dead=1;if(s.k=='S'&&s.y>0&&Math.random()<.3)pt('glow',s.x,s.y,{s0:.3,s1:.05,l:.12,c:[1,.5,.2],add:true});continue}
  if(s.cx&&!s.gh)for(const b of eb)if(Math.abs(b.x-s.x)<s.w+4&&Math.abs(b.y-s.y)<8){b.dead=1;score+=10;pt('flare',b.x,b.y,{s0:.5,s1:.1,l:.18,c:[1,.6,.8],add:true,lay:2})}
  if(!net.g)for(const i of items)if(!s.it&&!s.pierce&&Math.abs(i.x-s.x)<10&&Math.abs(i.y-s.y)<9){s.it=1;i.y=Math.max(14,i.y-1);if(++i.n>=8){i.n=0;const o='ESTAHLW';i.k=o[(o.indexOf(i.k)+1)%7];sfx('swap')}}
  if(!s.dead)for(const e of foes){if(e.dead||e.y<-12||e.inv>0||e.part&&e.part.sub>.35)continue;if(Math.abs(e.x-s.x)<e.r+s.w*.5&&Math.abs(e.y-s.y)<e.r+3){if(s.pierce){if(s.pierce.has(e))continue;s.pierce.add(e)}else s.dead=1;
   const d=s.d*(e.part?PL().gnd:1);e.fl=.06;if(s.gh){}else if(net.g)net.dmg(e,d);else e.hp-=d;if(e.hp<=0)kill(e);else{if(!s.gh)sfx('hit',s.x);if(!s.pierce){pt('flare',s.x,s.y,{s0:.42,s1:.12,l:.1,c:[1,.9,.6],add:true,lay:2});if(Math.random()<.35)sparks(s.x,s.y,2,90)}}if(s.dead)break}}}
 /* enemy bullets */
 for(const b of eb){if(b.home>0&&!p.dead){b.home-=dt;const a=Math.atan2(b.vy,b.vx),q=aim(b.x,b.y),d=((q-a+Math.PI*3)%TAU)-Math.PI,n=a+clamp(d,-2.6*dt,2.6*dt);b.vx=Math.cos(n)*b.sp;b.vy=Math.sin(n)*b.sp}b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<-10||b.x>W+10||b.y<-20||b.y>H+10)b.dead=1;else if(!p.dead&&p.roll<=0&&Math.hypot(b.x-p.x,b.y-p.y)<b.r+PL().hit){if(p.inv<=0)b.dead=1;hurt(b.big?13:9)}else if(!b.gz&&!p.dead&&p.roll<=0&&p.inv<=0&&entry<=0&&Math.hypot(b.x-p.x,b.y-p.y)<b.r+PL().hit+grazeR())graze(b)}
 for(const i of items){i.t+=dt;i.y+=24*dt;i.x=clamp(i.x+Math.sin(i.t*2)*14*dt,12,W-12);if(!p.dead&&Math.hypot(i.x-p.x,i.y-p.y)<20){take(i);i.dead=1;if(net.g)net.take(i.id)}if(i.y>H+14)i.dead=1}
 /* special */
 if(bomb){const b=bomb;b.t+=dt;const y=H-(H+60)*b.t/1.15;for(const o of eb)if(b.k=='zap'||o.y>y)o.dead=1;
  for(const e of foes)if(!e.dead&&!b.hit.has(e)&&e.y>-10&&(b.k=='zap'?b.t>.2:e.y>y)){b.hit.add(e);e.fl=.12;if(!net.g){e.hp-=b.pw;if(e.hp<=0)kill(e)}}if(b.t>1.2)bomb=null}
 for(const s of sh)if(s.dead&&s.burst&&s.y>0){const n=s.burst;s.burst=0;boom(s.x,s.y,0);for(let i=0;i<n;i++){const a=i/n*TAU;sh.push({x:s.x,y:s.y,vx:Math.cos(a)*300,vy:Math.sin(a)*300,d:s.d*.32,l:.26,k:'S',w:3,cx:1})}}
 foes=foes.filter(e=>!e.dead);sh=sh.filter(s=>!s.dead);eb=eb.filter(b=>!b.dead);items=items.filter(i=>!i.dead);
}

/* ---------- draw ---------- */
const HEAD=TAU/32,norm=a=>((a%TAU)+TAU)%TAU;
function turned(k,a,x,y,o,n=32){a=norm(a);const h=TAU/n,i=Math.round(a/h);R.spr(k+(i%n),x,y,Object.assign({r:a-i*h},o))}
const SHC=[0,.02,.05];
const off=()=>{const o=8+alt*14;return[o*.75,o*1.45]};
function fighter(k,a,b,x,y,o){turned(`${k}_${Math.round((b||0)+1)}_`,a,x,y,o)}
function prop(x,y,w,a=0){R.spr('streak',x,y,{sx:.22,sy:w/10.5,r:Math.PI/2+a,a:(T*47|0)%2?.34:.14,add:true})}
function digits(n,x,y,a,s=.62){const t=''+n,w=6.3*s;x-=w*(t.length-1)/2;for(let i=0;i<t.length;i++)R.spr('d'+t[i],x+i*w,y,{s,a})}
function drawParts(lay){const A=st.p.amb;for(const q of parts)if(q.lay==lay){const k=q.t/q.l,a=q.a*(q.fi&&k<q.fi?k/q.fi:1)*(1-k)*(q.add?1:1.15);R.spr(q.n,q.x,q.y,{r:q.r,s:q.s0+(q.s1-q.s0)*k,a:Math.min(1,a),c:q.c||(q.add?null:A),add:q.add})}}
function cloud(d,sh){const z=d.z*(d.top?1.5:1);if(sh){const[ox,oy]=off();R.spr('cloud'+d.i,d.x+ox*3.2,d.y+oy*3,{sx:z*d.f,sy:z,a:.20,c:SHC})}else R.spr('cloud'+d.i,d.x,d.y,{sx:z*d.f,sy:z,a:d.top?.72:.9,c:st.p.cl.map(v=>v*.93)})}
function draw(){if(dark>.02&&state=='play'){const o=st,k=1-.86*dark,m=v=>v.map(x=>x*k),q=st.p;st={...st,p:{...q,amb:m(q.amb),deep:m(q.deep),mid:m(q.mid),lit:m(q.lit),sun:m(q.sun),cl:m(q.cl)}};draw_();st=o}else draw_()}
function draw_(){const P=st.p,A=P.amb,q=calm?0:shake;
 R.begin({t:T,scroll:seaY,alt,p:P,ox:rnd(-q,q)*.5,oy:rnd(-q,q)*.5});
 for(const d of decor)if(d.k=='i')R.spr('isle'+d.i,d.x,d.y,{s:d.z*1.15/(1+alt*.9),c:A});
 if(st.high){for(let i=0;i<30;i++){const x=i*8.8-8,a=.13+.10*Math.sin(i*.45+T*.5)+.05*Math.sin(i*1.1-T*.8),y=H*.36+Math.sin(i*.25+T*.2)*H*.15+Math.sin(i*.11-T*.13)*H*.14,h=9+2.5*Math.sin(i*.6+T*.6);if(a>0){R.spr('streak',x,y,{sx:9,sy:h,r:.05,c:[.10,.85,.52],a,add:true});R.spr('streak',x+3,y-h*9,{sx:9,sy:h*.8,r:.05,c:[.48,.22,1],a:a*.7,add:true})}}}
 for(const d of decor)if(d.k=='c'&&!d.top)cloud(d,1);
 if(st.side){const o=(seaY*1)%480,c0=st.side+0,c1=st.side+1;for(let y=o-480;y<H+240;y+=480){R.spr(c0,44,y+12,{c:SHC,a:.35});R.spr(c1,W-24,y+12,{c:SHC,a:.35});R.spr(c0,34,y,{c:A});R.spr(c1,W-34,y,{c:A})}}
 for(const s of ships)if(!s.air&&!s.gone)shipSpr(s,s.x+7,s.y+9,{s:ZS[s.s.n]||1,a:.26*(s.sink?Math.max(0,1-s.sink/2.4):1)*(1-(s.sub||0)),c:SHC});
 drawParts(0);
 for(const s of ships)if(!s.air)drawShip(s);
 for(const e of foes)if(e.part&&!e.part.air)drawPart(e);
 for(const e of foes)if(e.mode=='cliff'){const a=e.s===S.lamp?0:e.lock!==undefined&&haz.some(h=>h.src===e)?e.lock:aim(e.x,e.y);R.spr('glow',e.x+3,e.y+4,{s:1.1,c:SHC,a:.5});if(e.s===S.lamp)R.spr('lamp',e.x,e.y,{c:A.map(v=>Math.max(v,.8)),w:e.fl>0?.7:0});else if(e.s===S.tank){R.spr('tank',e.x,e.y,{c:A,w:e.fl>0?.7:0});turned('turB_',a+Math.PI/2,e.x,e.y-1.6,{c:A,s:.72},16)}else turned('rail_',a+Math.PI/2,e.x,e.y,{c:A,w:e.fl>0?.7:0},16)}
 else if(e.mode=='sub'){const k=e.t<1.3?e.t/1.3:e.t>8.2?Math.max(0,1-(e.t-8.2)/1.2):1;R.spr('subm',e.x+4,e.y+5,{c:SHC,a:.25*k});R.spr('subm',e.x,e.y,{c:A.map((v,i)=>v*(i==2?1:.4+.6*k)),a:.15+.85*k,w:e.fl>0?.6:0})}else if(e.ice)R.spr('berg'+e.k,e.x,e.y,{c:A,w:e.fl>0?.6:0});else if(e.mode=='sea'){R.spr('buoy',e.x,e.y+Math.sin(e.t*2)*1.2,{c:A,w:e.fl>0?.7:0});R.spr('glow',e.x,e.y-4,{s:.6+.15*Math.sin(T*9),c:[.35,.8,1],a:.8,add:true})}
 for(const f of fx)if(f.sp==2)R.frame('X_splash',Math.min(15,f.t/f.l*16|0),96,4,f.x,f.y,f.d,f.r,A,.95);
 if(!(boss&&!boss.air)||alt>.1)for(const d of decor)if(d.k=='c'&&!d.top)cloud(d);
 for(const f of falls){const z=1-f.t/f.l*.62;if(f.big){R.spr('hiryu',f.x,f.y,{s:.68*z,r:f.rot,c:[.6*A[0],.5*A[1],.46*A[2]]});continue}fighter(f.k,f.a+Math.PI/2+f.rot,Math.sin(f.t*9),f.x,f.y,{s:z*1.14,c:[.6*A[0],.5*A[1],.46*A[2]]})}
 const[ox,oy]=off(),sh={a:.27,c:SHC,s:.86};
 for(const s of ships)if(s.air&&!s.gone){shipSpr(s,s.x+ox*1.5,s.y+oy*1.4,sh);drawShip(s)}
 for(const e of foes)if(e.part&&e.part.air)drawPart(e);
 const ground=e=>e.mode=='cliff'||e.mode=='sea'||e.mode=='sub';
 for(const e of foes)if(!e.part&&!ground(e)){if(e.r<12)fighter(e.s.n,e.a+Math.PI/2,e.bk,e.x+ox,e.y+oy,sh);else if(e.ace)R.spr('kshiden_b4',e.x+ox,e.y+oy,{...sh,r:Math.PI});else R.spr(e.s.n,e.x+ox*1.1,e.y+oy*1.1,sh)}
 if(state!='title')drawPlanes(1);
 drawParts(1);
 for(const i of items){const b=Math.sin(i.t*4)*1.6,w=1+Math.sin(i.t*7)*.12;R.spr('glow',i.x,i.y+b,{s:1.5*w,a:.6,c:[1,.9,.55],add:true});R.spr('i'+i.k,i.x+3,i.y+6,{a:.25,c:SHC});R.spr('i'+i.k,i.x,i.y+b,{s:1.02});const g=(i.t*.9)%1.5;if(g<.35)R.spr('flare',i.x-8+g*46,i.y+b-5,{s:.5,a:Math.sin(g/.35*Math.PI),add:true})}
 for(const e of foes)if(!e.part&&!ground(e)){const w=e.fl>0?.75:0;if(e.r<12){const a=e.a+Math.PI/2;fighter(e.s.n,a,e.bk,e.x,e.y,{c:A,w,s:1.14});if(e.s===S.vj||e.s===S.bat){const q=e.s===S.vj?10:5,X=e.x-Math.sin(a)*q,Y=e.y+Math.cos(a)*q,f=7+Math.sin(T*50+e.id)*2;R.beam(X,Y,X-Math.sin(a)*f,Y+Math.cos(a)*f,5,e.s===S.vj?[.25,.75,1]:[1,.3,.2],.9)}else prop(e.x+Math.sin(a)*11.3,e.y-Math.cos(a)*11.3,10,a)}
   else if(e.sat){R.spr('sat'+((T*9+e.i*2|0)%6),e.x,e.y,{c:A.map(v=>Math.max(v,.6)),w});R.spr('glow',e.x,e.y,{s:.55+.15*Math.sin(T*8+e.i),c:[1,.7,.25],a:.8,add:true})}
   else if(e.ace){const c=e.t%7,b=clamp(Math.round(4-Math.cos(e.t*.95+e.ph)*4*(c<4.5)),0,8);if(c>4.5&&c<5.4&&e.t<27&&(c*14|0)%2)R.beam(e.x,e.y+16,e.x,H+20,2,[1,.25,.15],.9);for(const d of[-4.2,4.2])R.beam(e.x+d,e.y-10,e.x+d,e.y-25-Math.sin(T*50+d)*4,8,[1,.35,.12],.95);R.spr('kshiden_b'+b,e.x,e.y,{r:Math.PI,w,s:1.06,c:[A[0]*.95,A[1]*.34,A[2]*.34]})}
   else{const bob=Math.sin(e.t*1.3)*.02;R.spr(e.s.n,e.x,e.y,{c:A,w,r:bob});if(e.ray)for(const k of[-25,-13,13,25])R.beam(e.x+k,e.y-16+Math.abs(k)*.1,e.x+k,e.y-27+Math.sin(T*40+k)*3,5,[1,.5,.2],.85);else if(e.blast);else if(e.rot)for(const k of[-17.5,17.5])R.spr('ring',e.x+k,e.y-.5,{s:.52,a:.25+.1*Math.sin(T*60),add:true,c:[1,.8,.6]});else if(e.r>20)for(const k of[-28,-14,14,28])prop(e.x+k,e.y+17,14);else for(const k of[-8.6,8.6])prop(e.x+k,e.y+12.5,11)}}
 const SC={M:[1,.62,.2],T:[.3,.7,1],A:[1,.8,.25],S:[1,.45,.15],H:[1,.25,.5],L:[.15,.8,1],P:[.65,.25,1],R:[1,.5,.2]};
 for(const s of sh_())R.spr('glow',s.x,s.y,{sx:(s.k=='H'?1.1:s.k=='P'?.8:.42)*(s.z||1),sy:(s.k=='H'?1.9:s.k=='L'||s.k=='P'?2:1.1)*(s.z||1),a:.42,c:SC[s.k],add:true,r:s.vx?Math.atan2(s.vx,-s.vy):0});
 for(const s of sh_())R.spr('s'+s.k,s.x,s.y,{r:s.vx?Math.atan2(s.vx,-s.vy):0,s:1.06*(s.z||1)});
 if(state=='title')drawTitle();else drawPlanes();
 for(const f of fx)if(!f.sp){const k=f.t/f.l;R.frame('X_boom'+f.v,Math.min(27,k*28|0),144,7,f.x,f.y-k*4,f.d*1.25,f.r,k>.5?A:null,1)}
 drawParts(2);
  for(const l of loot)if(l.a>=0){R.spr('glow',l.x,l.y,{s:l.k=='g'?.5:.36,a:.55,c:l.k=='g'?[.5,.85,1]:[1,.8,.3],add:true});R.spr(l.k=='g'?'gear'+((l.t*9|0)%6):'coin'+((l.t*14|0)%8),l.x,l.y,{s:l.k=='g'?.92:.95})}else R.spr('coin0',l.x,l.y,{s:.6,a:.8});
 for(const b of eb)R.spr('glow',b.x,b.y,{s:b.big?1.15:.72,a:.55,c:b.k?[.2,.7,1]:b.big?[1,.5,.1]:[1,.15,.45],add:true});
 const pu=1+Math.sin(T*22)*.09;for(const b of eb)R.spr(b.k||(b.big?'eB':'eb'),b.x,b.y,{s:(b.big?1.02:1.05)*pu});
 for(const e of foes)if(e.s===S.lamp&&e.y>-30){const a=lampA(e);for(let i=-5;i<=5;i++){const q=a+i*.03;R.beam(e.x+Math.cos(q)*8,e.y+Math.sin(q)*8,e.x+Math.cos(q)*270,e.y+Math.sin(q)*270,15,[1,.93,.7],.085)}R.spr('glow',e.x,e.y-2,{s:1.3,c:[1,.95,.75],a:.9,add:true})}
 if(lit>0&&p&&!p.dead)R.spr('ring',p.x,p.y,{s:1.5+.15*Math.sin(T*16),c:[1,.85,.4],a:.9*Math.min(1,lit*2),add:true});
 drawHaz();if(windT>0){const k=1-windT/.9;for(let i=0;i<3;i++)R.spr('ring',p.x,p.y,{s:(k*13-i*1.6)>0?k*13-i*1.6:0,a:(1-k)*.8,c:[.6,.95,1],add:true});for(let i=0;i<26;i++){const x=(i*37.7)%W,y=H-((i*53+k*900)%(H+80));R.beam(x,y,x+4,y+44,2.4,[.75,.95,1],(1-k)*.6)}}
 for(const d of decor)if(d.top)cloud(d);
 if(st.snow)for(let i=0;i<60;i++){const v=.5+i%4*.28,y=(i*53+T*95*v)%(H+20)-10,x=((i*37.7+T*26*v+Math.sin(T+i)*8)%W+W)%W;R.spr('glow',x,y,{s:.07+.05*(i%3),a:.75,c:[1,1,1],add:true})}
 if(bomb&&bomb.k=='zap')drawZap();
 if(st.rain){for(let i=0;i<70;i++){const v=i%3*.3+.8,y=(i*53+T*620*v)%(H+40)-20,x=((i*37.7-y*.16)%W+W)%W;R.spr('streak',x,y,{sx:.16,sy:1.1*v,r:.15,a:.3*v,c:[.75,.85,.92]})}if(!calm&&Math.sin(T*1.7)+Math.sin(T*.73)>1.97)flash=Math.max(flash,.3)}
 for(const o of pops){if(o.arrow){if((o.t*8|0)%2==0)for(let i=0;i<3;i++)R.spr('flare',o.x,H-16-i*9-o.t*10%9,{sx:.8,sy:.5,a:.9-i*.25,c:[1,.3,.1],add:true})}else{const k=o.t/o.l,z=k<.15?.6+k*3.6:1.14-Math.min(.14,(k-.15)*.6);digits(o.n,o.x,o.y-4-k*16,k>.7?(1-k)/.3:1,(o.n>=1000?.8:.62)*z)}}
 R.end({t:T,p:P,flash:Math.min(1,flash*.85),wave:bomb&&bomb.k=='wave'?H-(H+60)*bomb.t/1.15-14:undefined,shocks:shocks.map(s=>{const k=s.t/s.l;return[s.x,s.y,s.r*(1-(1-k)**2),s.a*(1-k)]})});
}
const sh_=()=>sh;
/* the last ship is drawn as two halves with the reactor between them */
function shipSpr(s,x,y,o){if(s.k!='yamatokai')return R.spr(s.s.n,x,y,o);const d=s.split||0;if(d>0&&o.c!==SHC)R.spr('reactor',x,y,{...o,a:(o.a===undefined?1:o.a)});R.spr('ymkL',x-d,y,o);R.spr('ymkR',x+d,y,o)}
function shipFx(s){const A=st.p.amb;if(s.split>0){const d=s.split,k=clamp(d/20,0,1),f=.7+.3*Math.sin(T*17);for(const q of[-1,1]){R.beam(s.x+q*d,s.y-205,s.x+q*d,s.y+205,7,[1,.35,.1],.75*k*f);R.beam(s.x+q*d,s.y-200,s.x+q*d,s.y+200,2,[1,.9,.6],.8*k)}for(const y of[-62,62,0])R.spr('glow',s.x,s.y+y*s.def.z,{s:(y?1.1:2.2)*f,c:[1,.45,.12],a:.6*k,add:true});for(const y of[-46,-28,28,46])if(Math.sin(T*9+y)>.3)R.beam(s.x-d+2,s.y+y*1.45,s.x+d-2,s.y+y*1.45+rnd(-5,5),3.5,[1,.6,.25],.8*k)}
 if(s.k=='rago'){const a=.25+.6*dark;for(const q of[-1,1]){const z=s.def.z,L=[[12,58],[32,38],[112,-26],[119,-48]];for(let i=0;i<3;i++)R.beam(s.x+q*L[i][0]*z,s.y+L[i][1]*z,s.x+q*L[i+1][0]*z,s.y+L[i+1][1]*z,4,[.75,.35,1],a);for(const[x,y]of[[40,-20],[66,-39]])R.beam(s.x+q*x*z,s.y+y*z,s.x+q*x*z,s.y+(y-24-Math.sin(T*50+x)*4)*z,9,[.7,.3,1],.9)}}
 if(s.k=='sekki')for(const q of[-1,1]){R.spr('glow',s.x+q*30,s.y-71,{s:.9+.2*Math.sin(T*8+q),c:[1,.45,.1],a:.7,add:true});if(Math.random()<.25)smoke(s.x+q*30,s.y-74,rnd(.4,.7),{vy:-34,vx:rnd(-6,14),l:1.3,a:.5})}}
function drawShip(s){if(s.gone)return;const A=st.p.amb,k=s.sink?Math.max(0,1-s.sink/2.4):1,d=s.sink?.45+.55*k:1;{const u=s.sub||0,c=s.s.c||[1,1,1],e=1-u*.6;shipSpr(s,s.x,s.y,{a:Math.min(1,k*1.6)*(1-.9*u),r:s.rot||0,c:[A[0]*d*c[0]*e,A[1]*d*c[1]*e,A[2]*d*c[2]],s:(ZS[s.s.n]||1)*(s.sink?1-s.sink*.02:1)})}if(!s.dying)shipFx(s);if(s.sub>.3)return;
 const h=DECK[s.s.n]||0;for(let[dx,dy,hh=h]of s.wr||[])if(s.rot&&!hh.z){const c=Math.cos(s.rot),q=Math.sin(s.rot);R.spr('scorch',s.x+dx*c-dy*q,s.y+dx*q+dy*c,{a:.9*k,s:.8})}else R.spr('scorch',s.x+dx+(s.split?Math.sign(dx)*s.split:0),s.y+dy-hh,{a:.9*k,s:.8*(s.def?s.def.z**.8:1)})}
function drawPart(e){if(e.y<-40||e.y>H+40||e.part.sub>.3||e.part.tf>0)return;const A=st.p.amb,w=e.fl>0?.7:0,k=e.part.s.n,Z=e.part.def?e.part.def.z**.7:1;if(e.isCore&&inIntro())return;if(e.isCore){const y=e.y-(e.p2?0:TOP[k]||0),b=.5+.5*Math.sin(T*5),low=e.hp/e.max<.4?1:0;R.spr('glow',e.x,y,{s:(1+b*.3+(w?.5:0))*Z,a:.16+b*.14+(w?.5:0),c:[1,.35,.08],add:true});R.spr('ret',e.x,y+.8,{s:(.93+b*.12)*Z,r:T*.5,a:.7,c:SHC});R.spr('ret',e.x,y,{s:(.9+b*.12)*Z,r:T*.5,a:1,c:low&&(T*9|0)%2?[1,.95,.5]:[1,.34,.12]})}
 else if(e.ty==='coil'){const y=e.y-e.dz*.24*1.25;R.spr('glow',e.x,y,{s:.7+.2*Math.sin(T*11+e.dx)+(w?.5:0),c:[.35,.8,1],a:.8,add:true});if(Math.random()<.16)R.beam(e.x,y,e.x+rnd(-13,13),y+rnd(-13,13),3,[.6,.9,1],.9)}
 else if(e.ty==='fan'){R.spr('ring',e.x,e.y,{s:.75,a:.3+.12*Math.sin(T*60),add:true,c:[.5,.9,1]});if(w)R.spr('glow',e.x,e.y,{s:1.1,a:.8,c:[1,.75,.4],add:true})}
 else if(e.ty==='eng'){if(w)R.spr('glow',e.x,e.y,{s:1,a:.8,c:[1,.75,.4],add:true})}
 else if(e.ty==='ki'){const[ox,oy]=off();R.spr('hiryu',e.x+ox*1.3,e.y+oy*1.2,{a:.24,c:SHC,s:.6});R.spr('hiryu',e.x,e.y,{c:A,w,s:.68,r:Math.sin(e.t*1.3+e.dx)*.03});for(const m of[-1,1])prop(e.x+m*15.3,e.y+27.6,20)}
 else if(e.pt){const y=e.y-(DECK[k]||0)-e.dz*.24;turned(e.pt.n+'_',(e.lock!==undefined&&haz.some(h=>h.src===e)?e.lock:aim(e.x,e.y))+Math.PI/2,e.x,y,{c:A,w,s:e.pt.sc*e.part.def.z},e.pt.d)}
 else turned(e.s.n+'_',aim(e.x,e.y)+Math.PI/2,e.x,e.y-(DECK[k]||0),{c:A,w})}
function drawPlanes(shadow){if(boss&&boss.dying>5)return;if(net.on&&mate&&!mate.dead&&mate.seen)drawPlayer(mate,shadow);if(p&&!p.dead)drawPlayer(p,shadow)}
function drawPlayer(p,shadow){const A=st.p.amb,[ox,oy]=off(),L=[Math.max(A[0],.85),Math.max(A[1],.85),Math.max(A[2],.85)],P=PLANES[p.pl],K=(up.kai?'k':'')+P.k,other=p===mate;
 if(other&&!shadow){R.spr('glow',p.x,p.y,{s:1.5,a:.34,c:[.3,.75,1],add:true});R.spr('d'+(net.g?1:2),p.x+17,p.y+13,{s:.55,a:.9})}
 if(p.roll>0){const t=1-p.roll/1.05,z=1+Math.sin(t*Math.PI)*.95,i=clamp(t*24|0,0,23);if(shadow)R.spr(K+'_l'+i,p.x+ox*(1+z*.8),p.y+oy*(1+z*.8),{a:.2,c:SHC,s:.8});else R.spr(K+'_l'+i,p.x,p.y-Math.sin(t*TAU)*20,{s:z,c:L});return}
 const i=clamp(Math.round(4+p.bank*4),0,8);if(shadow){R.spr(K+'_b'+i,p.x+ox,p.y+oy,{a:.3,c:SHC,s:.86});if(p.wing)for(const d of[-1,1])R.spr(K+'_b'+i,p.x+d*25+ox,p.y+8+oy,{a:.26,c:SHC,s:.44});return}
 const blink=p.inv>0&&!(boss&&boss.dying)&&(T*15|0)%2,o={c:L,w:blink?.55:0,a:blink?.6:1};
 const c=Math.cos(p.bank*.68);if(up.kai)for(const[x,y,w]of P.jx){const f=(13+Math.sin(T*55+x)*3)*(1+up.eng*.08);R.beam(p.x+x*c,p.y+y,p.x+x*c,p.y+y+f,w*1.5,[.3,.65,1],.95);R.beam(p.x+x*c,p.y+y,p.x+x*c,p.y+y+f*.55,w*.7,[1,1,1],1)}
 R.spr(K+'_b'+i,p.x,p.y,o);if(!up.kai){for(const[x,y,w]of P.pr)prop(p.x+x*c,p.y+y,w);const wx=P.k=='pl'||P.k=='p38'?11:8.6;if(up.gun>1)for(const d of[-1,1])R.spr('gunpod',p.x+d*wx*c,p.y-4,{...o,s:.9});if(up.pay)for(const d of[-1,1])R.spr('rack',p.x+d*(wx-2.6)*c,p.y+1,{...o,s:.9});if(up.eng>1)for(const d of[-1,1])R.beam(p.x+d*2,p.y+11,p.x+d*2,p.y+17+up.eng*2+Math.sin(T*50)*2,3,[1,.55,.2],.9)}
 if(p.mz>0)for(const k of p.w=='H'||p.w=='S'?[0]:p.w=='M'?P.g:[-3,3])R.spr('flare',p.x+k*c,p.y+P.mz,{s:p.w=='H'?1.1:P.dmg>1.2?.75:.55,a:.9,c:[1,.75,.35],add:true,r:rnd(1)});
 if(p.wing)for(const d of[-1,1]){R.spr(K+'_b'+i,p.x+d*25,p.y+8,{...o,s:.52});if(!up.kai)prop(p.x+d*25,p.y+1.5,5)}}
function drawTitle(){if(noHero)return;const x=W*.5+Math.sin(T*.6)*5,y=H*.455+Math.sin(T*.95)*5,s=.7;R.spr('glow',W*.16,-6,{s:13,a:.2,c:[1,.66,.34],add:true});R.spr('HEROK',x+44,y+96,{s:s*.62,a:.22,c:SHC,r:Math.sin(T*.6)*.03});R.spr('HEROK',x,y,{s,r:Math.sin(T*.6)*.035,c:[1.02,.98,.94]});
 for(let i=0;i<9;i++){const v=(T*(1.1+i%3*.35)+i*.37)%1;R.spr('streak',(i*71+20)%W,-40+v*(H+80),{sx:.18,sy:4.2,a:.20,add:true,c:[1,.9,.8]})}
 R.spr('flare',x+22,y-10,{s:1+Math.max(0,Math.sin(T*1.3))*1.1,a:Math.max(0,Math.sin(T*1.3)),c:[1,.95,.85],add:true})}
function drawZap(){const b=bomb;if(!calm&&b.t<.14)flash=Math.max(flash,.55);if(b.t>1)return;const k=1-b.t;for(let i=0;i<4;i++){let x=(i+.5)*W/4+rnd(-14,14);for(let y=-4;y<H;y+=13){const n=x+rnd(-14,14);R.beam(x,y,n,y+13,15,[.25,.55,1],.8*k+.1);R.beam(x,y,n,y+13,4,[.9,1,1],1);if(Math.random()<.1)R.beam(n,y+13,n+rnd(-34,34),y+rnd(20,44),5,[.45,.75,1],.8);x=n}R.spr('glow',x,H-rnd(H),{s:rnd(1,3),a:.5,c:[.4,.7,1],add:true})}}

/* ---------- HUD and screens ---------- */
let msgT=0;const shown={};
function say(h,t,w){const m=$('msg');m.innerHTML=h;m.className='';void m.offsetWidth;m.className=w?'warn':'in';m.hidden=false;msgT=t}
function set(id,v){if(shown[id]!==v){shown[id]=v;$(id).textContent=v}}
let sc0=0;
function hud(){if(score>save.hi)save.hi=score;sc0=score<sc0?score:Math.min(score,sc0+Math.max(10,Math.ceil((score-sc0)*.18/10)*10));set('hS',sc0.toLocaleString());set('hH',save.hi.toLocaleString());set('hL',state=='title'?'–':`${stage+1}/${LAST+1}`);set('hB','−'+cost());
 const rk=p?rolls:PL().roll;if(shown.rk!==rk){shown.rk=rk;$('hR').innerHTML='<i></i>'.repeat(Math.max(0,rk));$('bRoll').classList.toggle('off',rk<1)}
 const bk=alt>.5?'zap':'wave';if(shown.bk!==bk){shown.bk=bk;$('bBomb').dataset.k=bk}
 const e=p?p.hp:maxE();set('hE',net.on&&p&&p.dead?Math.max(0,Math.ceil(8-p.dead))+' 秒後歸隊':Math.ceil(e));$('eb').style.transform=`scaleX(${clamp(e/maxE(),0,1)})`;$('gauge').classList.toggle('low',e<maxE()*.25);$('bBomb').classList.toggle('off',e<=cost());
 $('bWind').style.setProperty('--c',wind/100);$('bWind').classList.toggle('on',wind>=100);$('bWind').hidden=state!='play';$('pt').hidden=state!='play';set('hP',up.parts);const w=p?p.w:'M';set('hW',WNAME[w]);set('hT',w=='M'?'':Math.ceil(p.wt)+' 秒');$('wb').parentNode.classList.toggle('idle',w=='M');$('wb').style.transform=`scaleX(${w=='M'?0:clamp(p.wt/p.wm,0,1)})`;
 const ci=inIntro()&&state=='play';if(shown.ci!==ci){shown.ci=ci;$('cine').hidden=!ci;if(ci){$('cN').textContent=boss.def.n;$('cD').textContent=boss.def.intro;$('bSkip').hidden=net.g}}
 if(net.on&&mate){$('mate').hidden=state!='play';set('mN',(net.g?'1P ':'2P ')+PLANES[mate.pl].n+(mate.dead?'　修復中':''));$('mB').style.transform=`scaleX(${mate.dead?0:clamp(mate.hp/mate.max,0,1)})`}else $('mate').hidden=true;
 Snd.engine(state=='play'&&!halted()&&p&&!p.dead?PL().e:null,(up.kai?1.75:1)+(1-clamp(p?p.y/H:1,0,1))*.22+(p&&p.roll>0?.25:0),.085);
 if(boss&&boss.core)$('boss').querySelector('i').style.transform=`scaleX(${clamp(boss.core.hp/boss.core.max,0,1)})`}
const ov=$('ov');
function showOv(html,cls=''){ov.className=cls;ov.innerHTML=html;ov.hidden=false;ov.scrollTop=0;$('msg').hidden=true}
function hideOv(){ov.hidden=true;ov.innerHTML='';document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}
const on=(s,f)=>ov.querySelectorAll(s).forEach(b=>b.onclick=()=>{initAudio();sfx('click');f(b)});
let noHero=false;addEventListener('pointerdown',initAudio,{once:true});addEventListener('keydown',initAudio,{once:true});
function scene0(){state='title';paused=false;stage=0;setScene(DAWN);foes=[];eb=[];sh=[];items=[];ships=[];fx=[];pops=[];boss=null;bomb=null;alt=altTo=.55;$('boss').hidden=true;score=0;p=null}
function title(){netEnd();scene0();noHero=false;play('title');
 showOv(`<div><h1><img src="logo.webp" alt="怒海戰鷹・改"></h1><p>撿零件、改戰機、融合武器</p></div><div class="stack"><button class="go" id="go">出擊</button>
 ${save.stage&&save.stage<=LAST?`<button class="alt" id="cont">從第 ${save.stage+1} 關繼續</button>`:''}<div class="row"><button class="alt" id="help">玩法說明</button>${window.HOME?`<a class="alt" href="${HOME.href}">${HOME.text}</a>`:''}</div>
 <div class="row" role="group" aria-label="難度">${DIFF.map((d,i)=>`<button class="alt dif${i==save.diff?' on':''}" data-i="${i}">${d.n}</button>`).join('')}</div></div>`,'title');
 on('#go',()=>hangar('出擊',newRun,title));
 on('#cont',()=>hangar(`從第 ${save.stage+1} 關出擊`,()=>{D=DIFF[save.diff];up={...NEWUP(),...save.up};score=save.score||0;startStage(save.stage,1)},title));
 on('.dif',b=>{save.diff=+b.dataset.i;store();ov.querySelectorAll('.dif').forEach(x=>x.classList.toggle('on',x==b))});on('#help',()=>help(title))}
function newRun(){D=DIFF[save.diff];up=NEWUP();score=0;startStage(0,1)}
/* aircraft selection */
function hangar(label,go,back){noHero=true;let kv=0;const SN=['速度','裝甲','火力','航程','靈活'];
 showOv(`<div class="hg"><button class="ar" id="hp" aria-label="上一架"><svg viewBox="0 0 24 24"><path d="M16 3L6 12l10 9z"/></svg></button><div class="pic">${PLANES.map(q=>`<img src="sel_${q.k}.webp" alt="" hidden>`).concat(PLANES.map(q=>`<img src="sel_k${q.k}.webp" alt="" hidden>`)).join('')}</div><button class="ar" id="hn" aria-label="下一架"><svg viewBox="0 0 24 24"><path d="M8 3l10 9-10 9z"/></svg></button></div>
 <div class="pn"><h2></h2><p class="sub"></p><p class="ds"></p></div><dl class="stat">${SN.map(n=>`<dt>${n}</dt><dd><i></i></dd>`).join('')}</dl>
 <div class="th" role="group" aria-label="戰機">${PLANES.map((q,i)=>`<button data-i="${i}" aria-label="${q.n}"><img src="${R.icon(q.k+'_b4')}" alt=""></button>`).join('')}</div><div class="stack"><button class="go">${label}</button><div class="row"><button class="alt" id="kv"></button><button class="alt" id="bk">返回</button></div></div>`,'hang');
 const show=i=>{save.pl=(i+PLANES.length)%PLANES.length;store();const q=PL();ov.querySelectorAll('.pic img').forEach((m,k)=>m.hidden=k!=save.pl+kv*PLANES.length);ov.querySelector('h2').textContent=kv?q.kn:q.n;ov.querySelector('.sub').textContent=kv?'改裝滿 6 級後解放':q.sub;ov.querySelector('.ds').textContent=kv?q.kd:q.d;$('kv').textContent=kv?'看原型':'看「改」型';ov.querySelectorAll('.stat i').forEach((b,k)=>b.style.transform=`scaleX(${q.st[k]/10})`);ov.querySelectorAll('.th button').forEach((b,k)=>{b.classList.toggle('on',k==save.pl);b.setAttribute('aria-pressed',k==save.pl)})};show(save.pl);
 on('#kv',()=>{kv^=1;show(save.pl)});on('#hp',()=>show(save.pl-1));on('#hn',()=>show(save.pl+1));on('.th button',b=>show(+b.dataset.i));on('.go',go);on('#bk',back);
 let x0=null;const pc=ov.querySelector('.hg');pc.onpointerdown=e=>x0=e.clientX;pc.onpointerup=e=>{if(x0!==null&&Math.abs(e.clientX-x0)>40)show(save.pl+(e.clientX<x0?1:-1));x0=null}}
function help(back){showOv(`<h2>玩法說明</h2><div class="help"><dl>${keysHtml}</dl><p style="margin-bottom:16px">能量就是生命，會隨時間下降。歸零後再中彈就墜毀。全滅一隊橘色敵機會掉補給，朝補給連續射擊可以切換種類。</p><dl>${itemsHtml}</dl></div><button class="go">返回</button>`,'top');on('.go',back)}
function setPause(v){paused=v;if(v)pauseScreen()}
function pauseScreen(){showOv(`<h2>暫停</h2><div class="stack"><button class="go">繼續</button><button class="alt" id="h">玩法說明</button><button class="alt" id="q">回到標題</button></div>`);on('.go',()=>{paused=false;hideOv();if(net.on)netSend(1)});on('#h',()=>help(pauseScreen));on('#q',title);if(net.on)netSend(1)}
function togglePause(){if(state!='play')return;if(paused){paused=false;hideOv();if(net.on)netSend(1)}else setPause(true)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state=='play'&&!paused)setPause(true);Snd.hold(true)}else Snd.hold(false)});
const MOD={eng:['引擎','移動加快，更省能量','M12 2c3 3 5 7 5 12l3 4v3l-5-2-1 3h-4l-1-3-5 2v-3l3-4c0-5 2-9 5-12zm0 6a2 2 0 100 4 2 2 0 000-4z'],gun:['機砲','傷害 +20%，兩級加裝砲莢','M8 2l2 4v9H6V6zM16 2l2 4v9h-4V6zM5 17h6v4H5zM13 17h6v4h-6z'],arm:['裝甲','能量上限 +20','M12 2l8 3v6c0 5-3.400 9-8 11-4.600-2-8-6-8-11V5z'],pay:['掛載','追蹤火箭，武器時間加長','M9 1l3 5v9l3 3v3l-4-2-1 4H8l-1-4-4 2v-3l3-3V6z M18 4l2 4v6l2 2v3l-3-1-1 2-1-2z']};
let endScore=0,endSc=0;
function clearScreen(){$('boss').hidden=true;play('clear');const r=tally.all?Math.round(tally.hit/tally.all*100):100,bonus=r*50*(stage+1)+(r>=90?10000:0),pb=r>=90?12:r>=70?6:0;score+=bonus;up.parts+=pb;endScore=score;hud();store();
 const head=`<div class="res"><h2>${st.n}<br>突破</h2><div class="dial" style="--p:${r}"><b class="num">${r}<small>%</small></b><span>擊墜率</span></div><p>獎勵 <span class="num">+${bonus.toLocaleString()}</span>${pb?`　零件 <span class="num">+${pb}</span>`:''}</p></div>`;
 if(stage==LAST){save.stage=0;const pbn=Math.min(600,up.parts)*200;score+=pbn;const nr=score>=save.hi;hud();store();play('ending');const keep={...up,parts:0};scene0();noHero=false;play('ending');showOv(`<div class="res"><h2>大和改沉沒</h2><p>海面慢慢恢復平靜，晨光照在機翼上。<br>${PL().n} 帶著滿身彈痕，獨自飛回家。</p></div><p>剩餘零件獎勵 <span class="num">+${pbn.toLocaleString()}</span></p><p class="num big">${(endSc=save.last=Math.round(endScore+pbn)).toLocaleString()}</p>${nr?'<p>刷新最高分</p>':''}<p>${DIFF[save.diff].n}難度　全 8 關突破</p><div class="stack"><button class="go" id="ng">帶著改裝再飛一輪</button><button class="alt" id="q">回到標題</button></div>`,'end');store();on('#ng',()=>{D=DIFF[save.diff];up=keep;score=0;startStage(0,1)});on('#q',title);return}
 showOv(`${head}<div class="stack"><button class="go">進機庫改裝</button></div>`);on('.go',()=>garage(stage+1))}
/* spend the parts picked up on the way */
function garage(n){play('hangar');const q=PL();showOv(`<div class="gh"><h2></h2><p><span class="pn2"></span></p></div><div class="gp"><img alt=""></div><div class="kb"><span></span><div class="bar"><i></i></div></div><div class="mods">${Object.entries(MOD).map(([k,m])=>`<button class="alt up" data-k="${k}"><svg viewBox="0 0 24 24"><path d="${m[2]}"/></svg><span><b>${m[0]}<em></em></b>${m[1]}</span><strong class="num"></strong></button>`).join('')}</div><div class="stack"><button class="go">前往 ${STAGES[n].n}</button></div><p class="tip">${STAGES[n].d}</p>`,'gar');
 const im=ov.querySelector('.gp img'),draw_=()=>{ov.querySelector('h2').textContent=up.kai?q.kn:q.n;ov.querySelector('.pn2').innerHTML=`零件 <b class="num">${up.parts}</b>`;im.src=`sel_${KX()}.webp`;const l=lvSum();ov.querySelector('.kb span').textContent=up.kai?q.kd:`再升 ${KAI-l} 級，解放「改」型`;ov.querySelector('.kb i').style.transform=`scaleX(${Math.min(1,l/KAI)})`;
  ov.querySelectorAll('.up').forEach(b=>{const v=up[b.dataset.k];b.querySelector('em').innerHTML='<i class="y"></i>'.repeat(v)+'<i></i>'.repeat(4-v);b.querySelector('strong').textContent=v>3?'滿':COST[v];b.classList.toggle('no',v>3||up.parts<COST[v]);b.setAttribute('aria-disabled',v>3||up.parts<COST[v])})};draw_();
 ov.querySelectorAll('.up').forEach(b=>b.onclick=()=>{initAudio();const k=b.dataset.k,v=up[k];if(v>3||up.parts<COST[v]){sfx('low');return}up.parts-=COST[v];up[k]++;sfx('buy');
  if(!up.kai&&lvSum()>=KAI){up.kai=1;sfx('kai');ov.querySelector('.gp').classList.add('tr');setTimeout(()=>{if(ov.querySelector('.gp')){draw_();ov.querySelector('.gp').classList.add('dn')}},1250);ov.querySelectorAll('.up,.go').forEach(x=>x.disabled=true);setTimeout(()=>ov.querySelectorAll('.up,.go').forEach(x=>x.disabled=false),1700)}else draw_()});
 on('.go',()=>startStage(n,p&&p.dead?1:0))}
function overScreen(){up.parts=ps0+Math.round(Math.max(0,up.parts-ps0)*.4);const shop=Object.keys(MOD).some(k=>up[k]<4&&up.parts>=COST[up[k]]);hud();store();play('over');$('boss').hidden=true;if(net.g){showOv(`<h2>編隊全滅</h2><p>第 ${stage+1} 關　${st.n}</p><p class="num big">${score.toLocaleString()}</p><p>等待房主決定是否重新出擊</p><div class="stack"><button class="alt" id="q">離開連線</button></div>`);on('#q',title);return}
 showOv(`<h2>${net.on?'編隊全滅':'戰機墜毀'}</h2><p>第 ${stage+1} 關　${st.n}</p><p class="num big">${score.toLocaleString()}</p>${score&&score>=save.hi?'<p>刷新最高分</p>':''}<div class="stack"><button class="go">從本關重新出擊</button>${shop?'<button class="alt" id="gs">先進機庫改裝</button>':''}<button class="alt" id="q">回到標題</button></div><p style="font-size:14px">重新出擊時，分數從零計算。這次撿的零件保留四成</p>`);
 const again=()=>{score=0;startStage(stage,1)};on('.go',again);on('#gs',()=>{score=0;garage(stage)});on('#q',title)}

/* ---------- loop ---------- */
let rsMax=3,natH=380;

/* ---------- co-op ----------
 The host runs the enemies. The guest draws them from the host's packets, a few frames late, and reports the
 damage its own shots do. Each side decides hits on its own plane, so lag never kills a player unseen. */
const FK=['f1','f2','red','mid','big','zf'],FR=[9,9,9,15,26,9],SK=['boat','dd','ca','tone','kaga','ayako','fuso','akagi','hiryu','ise','yama','nagato','yamato'],WK='MSTAH',IK='ESTAHW',LAG=7;
const halted=()=>paused||net.on&&!!mate&&!!mate.pz&&state=='play';
Object.assign(net,{bl:[],bn:0,tick:0,kl:[],kn:0,run:0,ls:0,dm:new Map(),tk:[],gone:new Set(),buf:[],gt:0,bnext:0,kseen:-1,zs:0,seen:new Map(),q:[],pick:0,H:0,z:null,
 dmg(e,d){const v=(net.dm.get(e.id)||0)+Math.round(d*10);net.dm.set(e.id,v)},take(id){net.gone.add(id);net.tk.push(id);if(net.tk.length>10)net.tk.shift()}});
function netStage(){net.bl=[];net.q=[];net.buf=[];net.ents=new Map();net.dm.clear();net.seen.clear();net.gone.clear();net.tk=[];net.pick=0;if(net.on&&!net.g)net.run++;if(mate){mate.y=H+30;mate.dead=0;mate.seen=false}}
function netKill(x,y,z,pts,e){if(!net.on||net.g)return;net.kl.push([net.kn++,x|0,y|0,z,pts,e?FK.indexOf(e.s.n):-1,e?Math.round(e.a*50):0]);if(net.kl.length>14)net.kl.shift()}
const mates=()=>p?[save.pl,Math.round(p.x*4),Math.round(p.y*4),Math.ceil(p.hp),maxE(),WK.indexOf(p.w),Math.round(p.roll*100),p.dead?1:0,p.wing?1:0,Math.round(p.bank*50),up.gun,entry>0?1:0]:[save.pl];
function netSend(now){const t=performance.now();if(!now&&t-net.ls<(halted()||state!='play'?160:48))return;net.ls=t;let d;
 if(net.g||Net.role=='g')d={q:net.sq=(net.sq|0)+1,pz:paused?1:0,rn:net.run,ps:mates(),nh:natH,dm:[...net.dm].slice(-60).flat(),tk:net.tk,z:net.z,pk:net.pick};
 else{d={q:net.sq=(net.sq|0)+1,t:net.tick,st:net.on?state:'lobby',rn:net.run,sg:stage,df:save.diff,pz:paused?1:0,al:Math.round(alt*100),ao:altTo,tt:Math.round(stT*10),sc:score,ps:mates(),h:net.H,z:net.z,pk:net.pick,tl:[tally.all,tally.hit]};
  if(net.on&&state=='play'){const f=[];for(const e of foes)if(!e.part&&!e.dead)f.push(e.id,FK.indexOf(e.s.n),Math.round(e.x*4),Math.round(e.y*4),Math.round(e.a*50),Math.round((e.bk||0)*10),Math.round(e.hp/e.h0*100));d.f=f;
   const sp=[];for(const s of ships){let m=0,p0=0;for(const e of foes)if(e.part===s&&!e.dead){m|=1<<e.pi;p0=e.id-e.pi}sp.push(s.id,SK.indexOf(s.k),Math.round(s.x*4),Math.round(s.y*4),m,p0,s===boss?(s.dying?1:s.introT>0?2:0):(s.sink?1:0),s.core?Math.round(s.core.hp/s.core.max*1000):0)}d.s=sp;
   d.i=items.flatMap(i=>[i.id,IK.indexOf(i.k),Math.round(i.x*4),Math.round(i.y*4)]);d.k=net.kl;
   while(net.bl.length&&net.tick-net.bl[0][0]>18)net.bl.shift();const b=net.bl.slice(-95);d.b=[net.bn-b.length,...b.flatMap(q=>[net.tick-q[0],q[1],q[2],q[3],q[4],q[5]])];
   while(JSON.stringify(d).length>3800&&d.b.length>13){d.b.splice(1,60);d.b[0]+=10}}}
 Net.send(d)}
function readMate(a){if(!Array.isArray(a))return;const n=a.map(v=>+v||0);if(!mate)mate={x:0,y:0,cd:0,mz:0,inv:0,alt:false,roll:0,roll0:0,dead:0,bank:0,hp:1,max:1,w:'M',gun:0};const m=mate;m.pl=clamp(n[0]|0,0,PLANES.length-1);if(n.length<12)return;
 m.tx=clamp(n[1]/4,0,W);m.ty=clamp(n[2]/4,-60,H+60);if(!m.seen){m.x=m.tx;m.y=m.ty;m.seen=true}m.hp=n[3];m.max=Math.max(1,n[4]);m.w=WK[n[5]]||'M';const ro=n[6]/100;if(ro>m.roll0+.3)m.roll=ro;if(ro<=0)m.roll=Math.min(m.roll||0,.12);m.roll0=ro;
 if(n[7]&&!m.dead&&state=='play'){boom(m.x,m.y,2);sfx('big',m.x);say('搭檔墜毀<small>撐住 8 秒等他歸隊</small>',2.4)}else if(!n[7]&&m.dead){m.x=m.tx;m.y=m.ty;m.inv=2.5;sfx('join')}m.dead=n[7];m.wing=n[8];m.tb=n[9]/50;m.gun=n[10];m.ent=n[11]}
function mateStep(dt){const m=mate;if(!m.seen)return;const k=Math.min(1,dt*15);m.x+=(m.tx-m.x)*k;m.y+=(m.ty-m.y)*k;m.bank=(m.bank||0)+((m.tb||0)-(m.bank||0))*k;m.roll=Math.max(0,(m.roll||0)-dt);m.mz=Math.max(0,m.mz-dt);m.inv=Math.max(0,m.inv-dt);
 if(!m.dead&&!m.ent&&!(boss&&boss.dying)&&!inIntro())playerFire(dt,m,1)}
Net.on.packet=d=>{const was=mate&&mate.pz;readMate(d.ps);if(!mate)return;mate.pz=d.pz?1:0;
 if(net.on&&state=='play'&&was!=mate.pz){if(mate.pz)say('搭檔暫停中',1e9);else $('msg').hidden=true}
 if(Net.role=='h'){mate.nh=clamp(+d.nh||380,240,560);if(net.wait)lobbyShow();if(!net.on)return;
  if(d.rn===net.run&&state=='play'){const a=d.dm||[];for(let i=0;i+1<a.length;i+=2){const id=a[i],v=+a[i+1]||0,o=net.seen.get(id)||0;if(v>o){net.seen.set(id,v);const e=foes.find(e=>e.id===id&&!e.dead);if(e&&!(boss&&boss.dying)){e.hp-=(v-o)/10;e.fl=.06;if(e.hp<=0)kill(e)}}}
   for(const id of d.tk||[]){const i=items.find(i=>i.id===id);if(i&&!i.dead){i.dead=1;score+=500}}items=items.filter(i=>!i.dead)}
  mateBomb(d);if(d.pk===net.run&&d.pk)mate.pk=d.pk;if(state=='clear')bothPicked()}
 else if(Net.role=='g'){if(net.wait&&d.st=='lobby'){net.df=clamp(d.df|0,0,2);lobbyShow();return}
  if(d.st=='lobby'&&net.on){net.on=net.g=false;net.H=0;fit();net.wait=true;scene0();noHero=true;play('title');lobbyShow();return}
  if(d.st=='play'&&d.rn!==net.run){net.on=net.g=true;net.wait=false;net.run=d.rn;net.H=clamp(d.h|0,240,560);fit();D=DIFF[clamp(d.df|0,0,2)];if(d.sg===0&&!net.ran||d.sg===0&&stage!==0){up=NEWUP()}net.ran=1;const sg=clamp(d.sg|0,0,LAST),fresh=state!='clear';net.bnext=0;net.kseen=-1;startStage(sg,fresh)}
  if(!net.on||d.rn!==net.run)return;score=+d.sc||0;
  if(d.st=='clear'&&state=='play'){tally={all:d.tl[0]|0,hit:d.tl[1]|0};state='clear';clearScreen();return}
  if(d.st=='over'&&state=='play'){state='over';overScreen();return}
  if(state!='play'||!d.f)return;mateBomb(d);snapIn(d)}};
function mateBomb(d){if(d.z&&d.z[0]!==net.zs){const first=!net.zs&&d.z[0]>1;net.zs=d.z[0];if(first||state!='play')return;const k=d.z[1]?'wave':'zap';bomb={k,t:0,hit:new Set(),pw:clamp(+d.z[2]||22,0,120)};sfx(k);shake=5}}
/* guest: take in a host packet */
function snapIn(d){const m={t:d.t,f:new Map(),s:new Map(),al:d.al/100,ao:d.ao,tt:d.tt/10,i:d.i||[]};for(let i=0;i+6<d.f.length;i+=7)m.f.set(d.f[i],d.f.slice(i+1,i+7));for(let i=0;i+7<(d.s||[]).length;i+=8)m.s.set(d.s[i],d.s.slice(i+1,i+8));
 net.buf.push(m);if(net.buf.length>12)net.buf.shift();if(net.buf.length==1||Math.abs(m.t-LAG-net.gt)>40)net.gt=m.t-LAG;
 const b=d.b||[0];let n=b[0];for(let i=1;i+5<b.length;i+=6,n++)if(n>=net.bnext){net.bnext=n+1;net.q.push([d.t-b[i],b[i+1]/4,b[i+2]/4,b[i+3]/4,b[i+4]/4,b[i+5]])}
 for(const k of d.k||[])if(k[0]>net.kseen){const first=net.kseen<0;net.kseen=k[0];if(first&&stT<1)continue;const z=clamp(k[3]|0,0,2);boom(k[1],k[2],z);sfx(['boom','mid','big'][z],k[1]);if(k[4]>=400)pops.push({n:k[4]|0,x:k[1],y:k[2],t:0,l:.9});if(FK[k[5]]&&Math.random()<.5){const a=k[6]/50;falls.push({k:FK[k[5]],a,x:k[1],y:k[2],vx:Math.cos(a)*50,vy:Math.sin(a)*50,rot:0,vr:rnd(3,7)*pick([-1,1]),t:0,l:rnd(.8,1.3)})}}}
function bsIntro(s,on){if(s.introT>0&&!on)introEnd(s);s.introT=on?1:0}
/* runs once per game step on both sides */
function netStep(dt){if(!net.g||!net.buf.length)return;const last=net.buf[net.buf.length-1];net.gt=Math.min(last.t+2,net.gt+1+clamp((last.t-LAG-net.gt)*.05,-.5,.8));
 let a=net.buf[0],b=last;for(let i=net.buf.length-1;i>0;i--)if(net.buf[i-1].t<=net.gt){a=net.buf[i-1];b=net.buf[i];break}const k=b.t>a.t?clamp((net.gt-a.t)/(b.t-a.t),0,1):1,mix=(u,v)=>u+(v-u)*k;
 altTo=b.ao;if(Math.abs(alt-b.al)>.15)alt=b.al;if(stT<82.9&&b.tt>=83)say('<small>巨大敵影接近</small>'+BOSS[st.boss].n.replace(/.*「|」/g,''),3.2,1),sfx('warn'),play(null);if(stT<42.9&&b.tt>=43&&!st.sky)say('下降，攻擊艦隊',2);stT=b.tt;
 const E=net.ents,keep=[];
 for(const[id,v]of b.s){let s=E.get(id);const o=a.s.get(id)||v,nm=SK[v[0]];if(!nm)continue;if(!s){const bs=BOSS[nm],def=bs||SHIPS[nm];s={id,k:nm,s:S[nm],x:0,y:0,v:0,t:0,sink:0,air:bs&&bs.air,ps:[]};const ps=bs?[...bs.parts,bs.core]:def.parts;
   ps.forEach((q,i)=>{const core=bs&&i==ps.length-1,e={id:v[4]+i,pi:i,part:s,dx:q[0],dy:q[1],s:core?S.core:!bs&&q[4]?S.turB:S.tur,pt:bs&&!core?PT[q[4]]:null,ty:q[4],dz:bs&&!core&&q[5]||0,r:core?coreR(bs):bs?partR(bs,q[4]):q[4]?12:8,t:0,hp:1,h0:1,fl:0,air:0,a:0,f:1e9,boss:bs?1:0,isCore:core?1:0,max:1};s.ps.push(e);if(core)s.core=e;if(v[3]>>i&1)foes.push(e);else e.dead=1});
   if(bs){boss=Object.assign(s,{def:bs,dying:0});if(!bs.intro)bossBar(bs);play('boss',stage==LAST?1.05:1)}E.set(id,s)}
  s.x=mix(o[1],v[1])/4;if(!s.dying)s.y=mix(o[2],v[2])/4;if(s.core&&v[6])s.core.hp=v[6]/1000;
  for(const e of s.ps){if(v[4])e.id=v[4]+e.pi;if(!e.dead&&!(v[3]>>e.pi&1)){e.dead=1;partLost(s,e)}}
  if(s===boss&&bsIntro(s,v[5]===2)){}if(v[5]===1){if(s===boss){if(!s.dying){bossDown();s.core&&(s.core.hp=0)}}else if(!s.sink)s.sink=.01}keep.push(s)}
 ships=keep;if(boss&&!keep.includes(boss))ships.push(boss);
 const list=foes.filter(e=>e.part&&!e.dead&&ships.includes(e.part));
 for(const[id,v]of b.f){let e=E.get(id);const o=a.f.get(id)||v;if(!FK[v[0]])continue;if(!e){e={id,s:S[FK[v[0]]],r:FR[v[0]],t:0,hp:100,h0:100,fl:0,air:1,a:0,bk:0,f:1e9,v:80};E.set(id,e)}
  e.x=mix(o[1],v[1])/4;e.y=mix(o[2],v[2])/4;let da=v[3]-o[3];e.a=(o[3]+da*k)/50;e.bk=mix(o[4],v[4])/10;e.hp=Math.max(1,v[5]);if(!(boss&&boss.dying))list.push(e)}
 foes=list;
 const it=last.i,ni=[];for(let j=0;j+3<it.length;j+=4){const id=it[j];if(net.gone.has(id))continue;let i=items.find(q=>q.id===id);const kk=IK[it[j+1]]||'E';if(!i)i={id,k:kk,x:it[j+2]/4,y:it[j+3]/4,t:0,n:0};if(i.k!=kk){i.k=kk;sfx('swap')}i.x+=(it[j+2]/4-i.x)*.15;i.y+=(it[j+3]/4-i.y)*.15;ni.push(i)}items=ni;
 if(boss&&boss.dying)net.q=[];net.q=net.q.filter(q=>{if(q[0]>net.gt)return true;const age=Math.min(.35,(net.gt-q[0])/60);eb.push({x:q[1]+q[3]*age,y:q[2]+q[4]*age,vx:q[3],vy:q[4],big:q[5],r:q[5]?4:2.6});return false});
 for(const id of net.dm.keys())if(!foes.some(e=>e.id===id)&&!b.f.has(id))net.dm.delete(id)}
/* upgrade choice: the host moves on when both have chosen */
function picked(){net.pick=net.run;netSend(1);showOv(`<h2>改裝完成</h2><p>${net.g?'等待房主出發':'等待搭檔選擇改裝'}</p>${net.g?'':'<div class="stack"><button class="alt" id="nw">不等了，直接出發</button></div>'}`);on('#nw',()=>startStage(stage+1));if(!net.g)bothPicked()}
function bothPicked(){if(net.pick===net.run&&mate&&mate.pk===net.run&&stage<LAST)startStage(stage+1)}
/* lobby */
let unwatch=null;
function netEnd(){if(unwatch){unwatch();unwatch=null}Net.leave();Object.assign(net,{on:false,g:false,wait:false,H:0,run:0,zs:0,z:null,ran:0});mate=null;fit()}
const ERR='<p>這個畫面連不上連線服務。</p><p>兩位玩家都要登入 Claude，並用有權限的帳號開啟這個頁面。用公開連結進來的訪客只能單人遊玩。</p>';
const WHY={missing:'找不到這個房號。請確認號碼，也請房主留在房間畫面。',full:'這個房間已經有兩個人了。',version:'兩邊的遊戲版本不同。請兩人都關掉頁面再重新開啟，更新後再試。',link:'連不到搭檔。兩邊的網路可能擋住直接連線，換個 Wi-Fi 或改用行動網路再試。',service:'連不上配對服務。請檢查網路，稍後再試。'};
const P2PTIP='配對使用 PeerJS 的公用伺服器，配對後兩台裝置直接對連，過程中會看得到對方的網路位址。請只和認識的人連線。';
async function joinRoom(c){showOv('<h2>雙人連線</h2><p>正在尋找房間 <span class="num" id="jc"></span></p><div class="stack"><button class="alt" id="bk">返回</button></div>');$('jc').textContent=c;on('#bk',lobby);net.wait=true;try{await Net.join(c)}catch(e){net.wait=false;if(e.code!='left')lobbyFail(e);return}lobbyShow()}
function lobbyP2P(){showOv(`<h2>雙人連線</h2><div class="stack"><button class="go" id="mk">建立房間</button></div><p><b>或輸入搭檔的房號</b></p><form class="stack" id="jf"><input id="rc" class="num" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="六位數字" aria-label="房號"><button class="alt">加入房間</button></form><p class="tip">${P2PTIP}</p><div class="stack"><button class="alt" id="bk">返回</button></div>`);
 on('#mk',async()=>{showOv('<h2>雙人連線</h2><p>正在建立房間</p><div class="stack"><button class="alt" id="bk">返回</button></div>');on('#bk',lobby);try{await Net.host()}catch(e){if(e.code!='left')lobbyFail(e);return}net.wait=true;lobbyShow()});on('#bk',title);
 const rc=$('rc');rc.onkeydown=e=>e.stopPropagation();rc.oninput=()=>rc.value=rc.value.replace(/\D/g,'');$('jf').onsubmit=e=>{e.preventDefault();initAudio();if(rc.value.length==6){rc.blur();joinRoom(rc.value)}else{rc.focus();rc.classList.add('bad')}}}
const inviteUrl=()=>location.href.split('#')[0]+'#r'+Net.code;
async function invite(b){const url=inviteUrl(),text=`一起玩《怒海戰鷹》，房號 ${Net.code}`;if(navigator.share)try{await navigator.share({title:'怒海戰鷹',text,url});return}catch(e){if(e.name=='AbortError')return}try{await navigator.clipboard.writeText(text+' '+url);b.textContent='已複製，貼給搭檔就行'}catch(e){b.textContent='無法複製，請直接告訴搭檔房號'}}
/* an invitation link opens straight into choosing a plane, then the room */
function fromLink(){const m=Net.p2p&&/^#r(\d{6})$/.exec(location.hash);if(!m)return false;history.replaceState(null,'',location.pathname);hangar('加入房間 '+m[1],()=>joinRoom(m[1]),title);return true}
addEventListener('hashchange',()=>{if(state=='title'&&!net.wait)fromLink()});
async function lobby(){netEnd();noHero=true;showOv('<h2>雙人連線</h2><p>正在連線</p><div class="stack"><button class="alt" id="bk">返回</button></div>');let live=true;on('#bk',()=>{live=false;title()});let ok=false;try{ok=await Net.open()}catch(e){}if(!live)return;
 if(!ok){showOv(`<h2>雙人連線</h2>${Net.p2p?'<p>現在沒有網路，或這個瀏覽器不支援連線遊玩。單人模式照樣能玩。</p>':ERR}<div class="stack"><button class="go">再試一次</button><button class="alt" id="bk">返回</button></div>`);on('.go',lobby);on('#bk',title);return}
 if(Net.p2p){lobbyP2P();return}
 showOv(`<h2>雙人連線</h2><div class="stack"><button class="go" id="mk">建立房間</button></div><p><b>可加入的房間</b></p><div class="stack" id="rl"></div><p class="tip">邀請搭檔：把這個頁面分享給他，兩人同時開著就會看到彼此的房間。自己也能用手機和電腦各開一份來玩。</p><div class="stack"><claude-share hidden><button class="alt">分享頁面給搭檔</button></claude-share><button class="alt" id="bk">返回</button></div>`);
 on('#mk',async()=>{if(unwatch){unwatch();unwatch=null}try{await Net.host({pl:save.pl,df:save.diff})}catch(e){lobbyFail();return}net.wait=true;lobbyShow()});on('#bk',title);
 const list=a=>{const el=$('rl');if(!el)return;el.replaceChildren(...a.filter(q=>!q.full&&PLANES[q.pl]&&DIFF[q.df]).map(q=>{const b=document.createElement('button');b.className='alt';b.textContent=`房間 ${q.code}　${PLANES[q.pl].n}　${DIFF[q.df].n}`;b.onclick=async()=>{sfx('click');if(unwatch){unwatch();unwatch=null}try{await Net.join(q.code)}catch(e){lobbyFail();return}net.wait=true;lobbyShow()};return b}));if(!el.children.length)el.textContent='還沒有人開房間'};
 unwatch=Net.watch(list);list(Net.rooms())}
function lobbyFail(e){const w=WHY[e&&e.code]||'進不了房間，請再試一次。';showOv(`<h2>雙人連線</h2><p>${w}</p><div class="stack"><button class="go">回大廳</button><button class="alt" id="bk">返回</button></div>`);on('.go',lobby);on('#bk',title)}
let lbKey='';
function lobbyShow(){const h=Net.role=='h',rdy=!!Net.mate&&!!mate,key=[h,rdy,mate&&mate.pl,Net.code,net.df].join();if(ov.querySelector('.lb')&&key==lbKey)return;lbKey=key;const card=(t,q)=>`<div class="seat${q?'':' em'}">${q?`<img src="sel_${q.k}.webp" alt="">`:''}<b>${t}</b><span>${q?q.n:'等待加入'}</span></div>`,me=PL(),ot=rdy?PLANES[mate.pl]:null;
 showOv(`<h2 class="lb">房間 <span class="num">${Net.code}</span></h2><div class="seats">${card('1P'+(h?'（你）':''),h?me:ot)}${card('2P'+(h?'':'（你）'),h?ot:me)}</div><p>${h?(rdy?'搭檔已就位，可以出擊':''+(Net.p2p?'把連結或房號傳給搭檔，他加入後就能出擊。等待時請留在這個畫面':'請搭檔開啟這個頁面，選「雙人連線」，再點這個房間')):(rdy?`難度 ${DIFF[net.df||0].n}，等待房主出擊`:'正在進入房間')}</p><div class="stack">${h?`<button class="go" ${rdy?'':'disabled'}>雙人出擊</button>${Net.p2p&&!rdy?'<button class="alt" id="iv">傳送邀請給搭檔</button>':''}`:''}<button class="alt" id="bk">離開房間</button></div>`);
 on('.go',()=>{net.wait=false;net.on=true;net.g=false;net.H=Math.min(natH,mate.nh||natH);Net.ad({pl:save.pl,df:save.diff,full:true});fit();newRun()});on('#iv',invite);on('#bk',lobby)}
Net.on.joined=()=>{sfx('join');net.ls=0};
Net.on.full=()=>{Net.leave();net.wait=false;showOv('<h2>房間已滿</h2><div class="stack"><button class="go">回大廳</button></div>');on('.go',lobby)};
Net.on.lost=()=>{if(net.wait){mate=null;if(Net.role=='h'){lobbyShow();Net.ad({pl:save.pl,df:save.diff})}else{lobbyFail()}return}if(!net.on)return;if(stage==LAST&&state=='clear'){netEnd();return}const was=net.g,sg=stage;netEnd();
 if(!was){if(state=='play'){p.x=clamp(p.x,12,W-12);say('搭檔離線<small>繼續單人作戰</small>',3)}return}
 scene0();noHero=true;showOv(`<h2>連線中斷</h2><p>與房主失去聯繫</p><div class="stack"><button class="go">從第 ${sg+1} 關單人接續</button><button class="alt" id="bk">回到標題</button></div>`);on('.go',()=>startStage(sg,1));on('#bk',title)};

function fit(){const r=$('view').getBoundingClientRect();if(!r.width)return;natH=H=clamp(Math.round(W*r.height/r.width),240,560);if(net.on&&net.H){H=net.H;const h=Math.min(r.height,r.width*H/W);cv.style.cssText=`height:${h}px;width:${h*W/H}px;top:${(r.height-h)/2}px;left:${(r.width-h*W/H)/2}px`}else cv.style.cssText='';R.size(H,clamp(Math.ceil(r.width*(window.devicePixelRatio||1)/W*2)/2,1.5,rsMax));if(p)p.y=Math.min(p.y,H-16)}
const ro=new ResizeObserver(fit);
let prev=0,acc=0,slow=0,cnt=0;const DT=1/60;
function frame(t){requestAnimationFrame(frame);const d=t-prev;prev=t;acc=Math.min(.1,acc+d/1000);
 /* drop render resolution if the device cannot keep up */
 if(d<200){slow+=d;if(++cnt==120){if(slow/cnt>21&&rsMax>1.5){rsMax=Math.max(1.5,Math.min(rsMax,R.rs)-.5);fit()}slow=cnt=0}}
 padV=pad();while(acc>=DT){acc-=DT;if(halted())continue;if(stop>0){stop-=DT;continue}update(DT)}
 draw();hud();if(net.on||net.wait)netSend()}
R.init(cv,k=>{$('load').style.setProperty('--k',k)}).then(()=>{buildHelp();fit();ro.observe($('view'));title();fromLink();$('load').remove();requestAnimationFrame(frame)})
 .catch(e=>{console.error(e);$('load').innerHTML=e.message=='webgl'?'這個瀏覽器沒有開啟 WebGL，無法顯示遊戲畫面。請更新瀏覽器，或換一台裝置。':'素材載入失敗，請重新整理頁面。'});
}
