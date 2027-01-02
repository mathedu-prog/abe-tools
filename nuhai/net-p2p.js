/* Two-player link for the public site: same interface as net.js, over WebRTC.
   PeerJS's public server only introduces the two browsers; game data then goes between them directly,
   or through a PeerJS relay when their networks do not allow a direct link. */
window.Net=(()=>{
const PRE='nuhai-abe-',VER=()=>window.GAME_V||'dev',on={};
let peer=null,conn=null,role='',code='',lastQ=-1,lastAt=0,held=false,timer=0,gen=0;
const err=c=>Object.assign(new Error(c),{code:c});
const cfg=()=>Object.assign({debug:0},window.PEER_CFG||{});
const open=async()=>!!(window.Peer&&window.RTCPeerConnection)&&navigator.onLine!==false;
function make(id){return new Promise((ok,no)=>{const p=new Peer(id,cfg()),t=setTimeout(()=>{p.destroy();no(err('service'))},12000);
 p.once('open',()=>{clearTimeout(t);ok(p)});p.on('error',e=>{clearTimeout(t);if(!p.open||e.type=='unavailable-id'){p.destroy();no(err(e.type=='unavailable-id'?'taken':'service'))}})})}
function lost(){if(!conn)return;const c=conn;conn=null;try{c.close()}catch(e){}on.lost&&on.lost()}
/* hook up the one connection that carries the game */
function use(c){conn=c;lastQ=-1;lastAt=performance.now();held=true;
 c.on('data',m=>{if(c!==conn||!m||typeof m!='object')return;const d=m.d;if(!d||typeof d!='object'||!(d.q>lastQ))return;lastQ=d.q;lastAt=performance.now();/* waiting in the room, the host may be away sending the invitation */held=!!d.pz||d.st==='lobby'||d.rn===0;try{on.packet&&on.packet(d)}catch(e){console.error(e)}});
 c.on('close',()=>{if(c===conn)lost()});c.on('error',()=>{if(c===conn)lost()});
 clearInterval(timer);timer=setInterval(()=>{if(conn&&performance.now()-lastAt>(held?120000:9000))lost()},1000);on.joined&&on.joined()}
async function host(){leave();const g=gen;for(let i=0;;i++){code=String(100000+Math.floor(Math.random()*900000));try{const p=await make(PRE+code);if(g!==gen){p.destroy();throw err('left')}peer=p;break}catch(e){if(e.code!='taken'||i>4)throw e}}
 role='h';peer.on('disconnected',()=>{if(peer&&!peer.destroyed&&role=='h')setTimeout(()=>{try{peer&&peer.disconnected&&!peer.destroyed&&peer.reconnect()}catch(e){}},1500)});
 peer.on('connection',c=>{c.on('open',()=>{const no=w=>{c.send({no:w});setTimeout(()=>c.close(),600)};const v=c.metadata&&c.metadata.v;if(conn)return no('full');if(v!==VER())return no('version');c.send({ok:1});use(c)})});return code}
async function join(k){leave();const g=gen;code=String(k);if(!/^\d{6}$/.test(code))throw err('missing');const p=await make();if(g!==gen){p.destroy();throw err('left')}peer=p;role='g';
 return new Promise((ok,no)=>{const c=p.connect(PRE+code,{reliable:false,serialization:'json',metadata:{v:VER()}});let done=false;const bad=w=>{if(done)return;done=true;clearTimeout(t);leave();no(err(w))},t=setTimeout(()=>bad('link'),20000);
  p.on('error',e=>bad(e.type=='peer-unavailable'?'missing':'link'));c.on('error',()=>bad('link'));c.on('close',()=>bad('link'));
  c.on('data',m=>{if(done||!m)return;if(m.no)return bad(m.no);if(m.ok){done=true;clearTimeout(t);use(c);ok()}})})}
function send(d){const c=conn;if(!c||!c.open)return;const q=c.dataChannel;if(q&&q.bufferedAmount>48000)return;try{c.send({d})}catch(e){}}
function leave(){gen++;clearInterval(timer);const c=conn,p=peer;conn=null;peer=null;role='';if(c)try{c.close()}catch(e){}if(p)setTimeout(()=>p.destroy(),c?250:0)}
addEventListener('pagehide',()=>{if(peer)peer.destroy()});
return{p2p:true,open,rooms:()=>[],watch:()=>()=>{},host,join,send,leave,ad(){},on,get role(){return role},get mate(){return conn?'mate':null},get code(){return code}}})();
