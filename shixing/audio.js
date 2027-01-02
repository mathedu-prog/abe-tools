/* Sound: one effects sprite plus looping music files. Times come from sounds.js. */
window.Snd=(()=>{
let ac,out,mus,fxb,fxRaw=null,muted=false,cur=null,want=null,eng=null;const S=window.SOUNDS,buf={},last={};
const raw=f=>fetch(f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});
const dec=b=>new Promise((y,n)=>{const p=ac.decodeAudioData(b,y,n);p&&p.catch&&p.catch(n)});
fxRaw=raw('sfx.mp3').catch(()=>null);
function init(){if(ac){if(ac.state!='running')ac.resume().catch(()=>{});return}
 try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 out=ac.createGain();out.gain.value=muted?0:.9;const c=ac.createDynamicsCompressor();c.threshold.value=-12;c.ratio.value=5;c.attack.value=.004;c.release.value=.18;out.connect(c);c.connect(ac.destination);mus=ac.createGain();mus.gain.value=.46;mus.connect(out);
 ac.resume&&ac.resume().catch(()=>{});fxRaw.then(b=>b&&dec(b)).then(b=>fxb=b).catch(()=>{});if(want)start(...want)}
/* x is the screen position 0..240, v the volume */
function sfx(k,x,v=1,gap=.05){const m=S.sfx[k];if(!ac||!fxb||!m)return;const n=ac.currentTime;if(n-(last[k]||-1)<gap)return;last[k]=n;
 const s=ac.createBufferSource(),g=ac.createGain();s.buffer=fxb;s.playbackRate.value=.95+Math.random()*.1;g.gain.value=v;s.connect(g);let o=g;if(x!==undefined&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-.7,Math.min(.7,(x-120)/150));g.connect(p);o=p}o.connect(out);s.start(n,m[0],m[1]/.95);
 if(k=='boom2'||k=='boom3'||k=='wave3'){const q=mus.gain;q.cancelScheduledValues(n);q.setTargetAtTime(.2,n,.02);q.setTargetAtTime(.46,n+(k=='boom3'?1.6:.35),.4)}}
function fade(c,t){if(!c)return;const n=ac.currentTime;c.g.gain.cancelScheduledValues(n);c.g.gain.setTargetAtTime(0,n,t/3);try{c.s.stop(n+t*2)}catch(e){}}
async function start(name,rate=1){const id=want;try{buf[name]=buf[name]||raw('m_'+name+'.mp3').then(dec);const b=await buf[name];if(want!==id)return;const s=ac.createBufferSource(),g=ac.createGain(),m=S.music[name];s.buffer=b;s.playbackRate.value=rate;if(m){s.loop=true;s.loopStart=m[0];s.loopEnd=m[1]}s.connect(g);g.connect(mus);s.start(ac.currentTime+.02,m?m[0]:0);fade(cur,.5);cur={s,g}}catch(e){delete buf[name]}}
/* music(null) fades out */
function music(name,rate){want=name?[name,rate]:null;if(!ac)return;if(!name){fade(cur,.8);cur=null}else{for(const k in buf)if(k!=name&&k!='boss'&&Object.keys(buf).length>3)delete buf[k];start(...want)}}
function engine(kind,pitch=1,vol=.1){if(!ac||!fxb)return;if(eng&&eng.k!=kind){fade(eng,.3);eng=null}if(!kind)return;
 if(!eng){const m=S.sfx[kind],s=ac.createBufferSource(),g=ac.createGain();s.buffer=fxb;s.loop=true;s.loopStart=m[0];s.loopEnd=m[0]+m[1];g.gain.value=0;s.connect(g);g.connect(out);s.start(0,m[0]);eng={k:kind,s,g}}
 const n=ac.currentTime;eng.g.gain.setTargetAtTime(vol,n,.12);eng.s.playbackRate.setTargetAtTime(pitch,n,.1)}
return{init,sfx,music,engine,mute(b){muted=b;if(out)out.gain.setTargetAtTime(b?0:.9,ac.currentTime,.03)},hold(b){if(ac)b?ac.suspend().catch(()=>{}):ac.resume().catch(()=>{})},get ready(){return!!fxb}}})();
