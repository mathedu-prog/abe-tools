/* WebGL renderer: water, batched sprites, bloom and final grade.
   Everything is given in game units (240 wide). */
window.Render=(()=>{
const W=240,VS2=`attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
let gl,cv,H=380,rs=3,prog={},tex={},quad,vb,ib,sceneT,bloomA,bloomB,lost=false;
const MAX=3000,FL=10,data=new Float32Array(MAX*4*FL);let n=0;
const A=window.ATLAS;let pageW=2048;

const WATER=`precision highp float;varying vec2 v;uniform sampler2D wt,nt;uniform vec2 res;uniform float t,scroll,alt,sunk,storm;uniform vec3 deep,mid,lit,sun;
void main(){
 vec2 s=vec2(v.x,1.-v.y)*res; float z=1.+alt*1.15; vec2 w=vec2((s.x-120.)*z+120.,(s.y-res.y*.5)*z-scroll);
 vec2 big=texture2D(nt,w/920.+vec2(t*.004,0.)).rg;
 vec2 q=w+(big-.5)*14.;
 vec3 a=texture2D(wt,q/170.+vec2(t*.016,t*.022)).rgb;
 vec3 b=texture2D(wt,q/83.+vec2(-t*.03,t*.018)+.37).rgb;
 vec3 c=texture2D(wt,q/37.+vec2(t*.05,-t*.035)).rgb;
 float cs=1.-alt*.6;
 vec2 nn=(a.rg-.5)*1.15+(b.rg-.5)*.85+(c.rg-.5)*.26*cs;
 float h=a.b*.58+b.b*.32+c.b*.10+(big.g-.5)*.35;
 vec3 N=normalize(vec3(-nn*(1.05+storm*.8),1.));
 vec3 col=mix(deep,mid,smoothstep(.22,.72,h+big.g*.12-.05));
 float slope=dot(N.xy,vec2(.55,.72));
 col=mix(col,lit,clamp(slope*.75+.06,0.,.62));
 col*=.86+.3*big.g;
 vec3 L=normalize(vec3(-.42,.62,.72));vec3 hv=normalize(L+vec3(0.,0.,1.));
 float sp=pow(max(dot(N,hv),0.),70.);col+=sun*sp*.42*sunk;
 float gl2=pow(max(dot(normalize(vec3(-nn*3.2,1.)),hv),0.),240.);col+=sun*gl2*1.3*sunk*cs;
 float fn=texture2D(nt,q/118.+vec2(t*.008,t*.014)).r;float fd=texture2D(nt,q/46.-t*.012).b;
 float crest=smoothstep(.60-storm*.07,.80,h+.12*(fd-.5));
 float foam=crest*smoothstep(.72,.97,fn)*(.5+fd)*(1.-alt*.35);col=mix(col,vec3(.93,.97,1.)*(.55+.45*sunk),clamp(foam*(.95+storm),0.,.85));
 float cl=texture2D(nt,(w+vec2(-t*6.,-t*10.))/760.).g;col*=1.-.24*smoothstep(.5,.72,cl);
 gl_FragColor=vec4(col,1.);}`;
const SPRV=`attribute vec2 p,u;attribute vec4 c;attribute vec2 e;uniform vec2 res,off;varying vec2 v;varying vec4 k;varying vec2 x;void main(){v=u;k=c;x=e;gl_Position=vec4((p.x+off.x)/res.x*2.-1.,1.-(p.y+off.y)/res.y*2.,0.,1.);}`;
const SPRF=`precision mediump float;varying vec2 v;varying vec4 k;varying vec2 x;uniform sampler2D t0,t1,t2,t3;void main(){vec4 s=x.y<1.5?(x.y<.5?texture2D(t0,v):texture2D(t1,v)):(x.y<2.5?texture2D(t2,v):texture2D(t3,v));
 float add=step(1.5,x.x);float wh=x.x-add*2.;vec3 c=mix(s.rgb,vec3(s.a),clamp(wh,0.,1.));gl_FragColor=vec4(c*k.rgb*k.a,s.a*k.a*(1.-add));}`;
const BRIGHT=`precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;c+=texture2D(s,v+o).rgb;}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.93,1.,l)*.9,1.);}`;
const BLUR=`precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec2 d;void main(){vec3 c=texture2D(s,v).rgb*.2;
 c+=(texture2D(s,v+d*1.4).rgb+texture2D(s,v-d*1.4).rgb)*.22;c+=(texture2D(s,v+d*3.3).rgb+texture2D(s,v-d*3.3).rgb)*.12;c+=(texture2D(s,v+d*5.3).rgb+texture2D(s,v-d*5.3).rgb)*.06;gl_FragColor=vec4(c,1.);}`;
const FINAL=`precision highp float;varying vec2 v;uniform sampler2D s,b,nt;uniform vec2 res;uniform float flash,wave,t,vig;uniform vec3 mid,gain,lift;uniform vec4 sh[3];
void main(){vec2 uv=v;vec2 g=vec2(v.x,1.-v.y)*res;
 for(int i=0;i<3;i++){if(sh[i].w>.001){vec2 d=g-sh[i].xy;float l=length(d);float k=exp(-pow((l-sh[i].z)/9.,2.))*sh[i].w;vec2 o=d/max(l,1.)*k;uv-=vec2(o.x,-o.y)/res;}}
 vec3 w=vec3(0.);float wa=0.,fo=0.;
 if(wave>-900.){float n1=texture2D(nt,vec2(g.x/430.,t*.16)).g,n2=texture2D(nt,vec2(g.x/190.+.3,t*.3)).g,n3=texture2D(nt,vec2(g.x/95.,g.y/95.+t*.8)).g;float top=wave+(n1-.5)*70.+(n2-.5)*30.+(n3-.5)*22.;float d=g.y-top;
  if(d>-10.){float body=smoothstep(0.,6.,d)*(1.-smoothstep(70.,150.,d));vec2 q=vec2(g.x/150.,(g.y-wave)/260.);float f=texture2D(nt,q+vec2(0.,t*.5)).r,f2=texture2D(nt,q*2.3+vec2(t*.1,t*.9)).b;
   uv+=vec2(f-.5,f2-.5)*.05*body;float ridge=exp(-pow(d-7.,2.)/90.);float streak=smoothstep(.62,.95,f)*(1.-smoothstep(20.,120.,d));
   fo=clamp(smoothstep(-5.,2.,d)*(1.-smoothstep(4.,34.,d+(f-.5)*40.))*1.1+streak*.75*body,0.,1.);
   w=mix(mid*1.15,mid*.5,smoothstep(8.,60.,d))+ridge*.25;wa=body*.74;}}
 vec3 c=texture2D(s,uv).rgb;c=mix(c,w,wa);c=mix(c,vec3(.95,.985,1.),fo);
 c+=texture2D(b,uv).rgb*.95;
 c=clamp(c*gain+lift*(1.-min(c,1.)),0.,1.);c=mix(c,c*c*(3.-2.*c),.28);
 vec2 e=v-.5;c*=1.-vig*smoothstep(.30,.95,dot(e,e)*2.2);
 c=mix(c,vec3(1.),flash);gl_FragColor=vec4(c,1.);}`;

function mk(vs,fs){const P=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(P,o)}
 gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(P));const u={},N=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);for(let i=0;i<N;i++){const q=gl.getActiveUniform(P,i).name.replace('[0]','');u[q]=gl.getUniformLocation(P,q)}return{P,u}}
function upload(im,repeat){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!repeat);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 const w=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR_MIPMAP_NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t}
function target(w,h){const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
const free=o=>{if(o){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f)}};
let imgs;
function build(){
 prog={water:mk(VS2,WATER),spr:mk(SPRV,SPRF),bright:mk(VS2,BRIGHT),blur:mk(VS2,BLUR),fin:mk(VS2,FINAL)};
 quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
 const ix=new Uint16Array(MAX*6);for(let i=0;i<MAX;i++)ix.set([0,1,2,2,1,3].map(k=>k+i*4),i*6);ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
 tex={a0:upload(imgs[0]),water:upload(imgs[1],1),noise:upload(imgs[2],1),a3:upload(imgs[3])};tex.a1=tex.a2=tex.a0;sceneT=null;size(H,rs)}
async function init(canvas,onp){cv=canvas;gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});if(!gl)throw new Error('webgl');
 const files=['atlas0.webp', 'water.webp', 'noise.webp', 'set0.webp'],tot=1745078;let got=0;
 imgs=await Promise.all(files.map(async f=>{const r=await fetch(f);if(!r.ok)throw new Error(f);const parts=[];if(r.body&&r.body.getReader){const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onp&&onp(Math.min(1,got/tot))}}else parts.push(await r.blob());
  const u=URL.createObjectURL(new Blob(parts,{type:'image/webp'}));const im=new Image();im.src=u;await im.decode();return im}));
 build();
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});cv.addEventListener('webglcontextrestored',()=>{build();lost=false})}
function size(h,r){H=h;rs=r;if(!gl||!tex.a0)return;const w=Math.round(W*rs),hh=Math.round(H*rs);if(sceneT&&sceneT.w==w&&sceneT.h==hh)return;cv.width=w;cv.height=hh;[sceneT,bloomA,bloomB].forEach(free);sceneT=target(w,hh);bloomA=target(w>>2,hh>>2);bloomB=target(w>>2,hh>>2)}
function full(P){gl.useProgram(P.P);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(let i=1;i<4;i++)gl.disableVertexAttribArray(i)}
const bind=(u,t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,i)};
let off=[0,0];
function begin(s){if(lost)return;off=[s.ox||0,s.oy||0];gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneT.f);gl.viewport(0,0,sceneT.w,sceneT.h);
 const P=prog.water,u=P.u;full(P);bind(u.wt,tex.water,0);bind(u.nt,tex.noise,1);gl.uniform2f(u.res,W,H);gl.uniform1f(u.t,s.t);gl.uniform1f(u.scroll,s.scroll);gl.uniform1f(u.alt,s.alt);gl.uniform1f(u.sunk,s.p.sunk);gl.uniform1f(u.storm,s.p.storm||0);
 gl.uniform3fv(u.deep,s.p.deep);gl.uniform3fv(u.mid,s.p.mid);gl.uniform3fv(u.lit,s.p.lit);gl.uniform3fv(u.sun,s.p.sun);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);n=0}
/* mode: 0 normal .. 1 white flash, add=true for glow */
function raw(pg,sx,sy,sw,sh,x,y,x0,y0,w,h,rot,r,g,b,a,wh,add){if(n>=MAX)flush();const c=rot?Math.cos(rot):1,s=rot?Math.sin(rot):0,e=(add?2:0)+(wh||0);let k=n*4*FL;
 for(let i=0;i<4;i++){const qx=i&1,qy=i>>1,px=x0+qx*w,py=y0+qy*h;data[k++]=x+px*c-py*s;data[k++]=y+px*s+py*c;data[k++]=(sx+qx*sw)/pageW;data[k++]=(sy+qy*sh)/pageW;data[k++]=r;data[k++]=g;data[k++]=b;data[k++]=a;data[k++]=e;data[k++]=pg}n++}
const WHT=[1,1,1];
function spr(name,x,y,o){const m=A[name];if(!m)return;o=o||{};const sc=o.s===undefined?1:o.s,sx=(o.sx===undefined?1:o.sx)*sc/3,sy=(o.sy===undefined?1:o.sy)*sc/3,t=o.c||WHT;raw(m[0],m[1],m[2],m[3],m[4],x,y,m[5]*sx,m[6]*sy,m[3]*sx,m[4]*sy,o.r||0,t[0],t[1],t[2],o.a===undefined?1:o.a,o.w||0,o.add)}
/* frame f of a sheet with cells of n px, c per row */
function frame(name,f,cell,c,x,y,d,rot,t,a,add){const m=A[name],i=f%c,j=f/c|0;t=t||WHT;raw(m[0],m[1]+i*cell+.5,m[2]+j*cell+.5,cell-1,cell-1,x,y,-d/2,-d/2,d,d,rot||0,t[0],t[1],t[2],a===undefined?1:a,0,add)}
function beam(x1,y1,x2,y2,w,t,a){const m=A.streak,dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy);raw(m[0],m[1],m[2]+m[4]*.35,m[3],m[4]*.3,(x1+x2)/2,(y1+y2)/2,-w/2,-l/2-.6,w,l+1.2,Math.atan2(dy,dx)+Math.PI/2,t[0],t[1],t[2],a,0,1)}
function flush(){if(!n||lost){n=0;return}const P=prog.spr,u=P.u;gl.useProgram(P.P);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);bind(u.t0,tex.a0,0);bind(u.t1,tex.a1,1);bind(u.t2,tex.a2,2);bind(u.t3,tex.a3,3);gl.uniform2f(u.res,W,H);gl.uniform2f(u.off,off[0],off[1]);
 gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,n*4*FL));gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
 const loc=P.loc||(P.loc=['p','u','c','e'].map(q=>gl.getAttribLocation(P.P,q)));[[2,0],[2,2],[4,4],[2,8]].forEach(([z,o],i)=>{gl.enableVertexAttribArray(loc[i]);gl.vertexAttribPointer(loc[i],z,gl.FLOAT,false,FL*4,o*4)});gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0);n=0}
const shv=new Float32Array(12);
function end(s){if(lost)return;flush();gl.disable(gl.BLEND);
 const pass=(P,src,dst,f)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:cv.width,dst?dst.h:cv.height);full(P);bind(P.u.s,src.t,0);f(P.u);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
 pass(prog.bright,sceneT,bloomA,u=>gl.uniform2f(u.px,1/sceneT.w,1/sceneT.h));
 for(let i=1;i<3;i++){pass(prog.blur,bloomA,bloomB,u=>gl.uniform2f(u.d,i/bloomA.w,0));pass(prog.blur,bloomB,bloomA,u=>gl.uniform2f(u.d,0,i/bloomA.h))}
 pass(prog.fin,sceneT,null,u=>{bind(u.b,bloomA.t,1);bind(u.nt,tex.noise,2);gl.uniform2f(u.res,W,H);gl.uniform1f(u.flash,s.flash);gl.uniform1f(u.wave,s.wave===undefined?-999:s.wave);gl.uniform1f(u.t,s.t);gl.uniform1f(u.vig,s.p.vig);gl.uniform3fv(u.mid,s.p.mid);gl.uniform3fv(u.gain,s.p.gain);gl.uniform3fv(u.lift,s.p.lift);
  shv.fill(0);s.shocks.slice(-3).forEach((q,i)=>shv.set(q,i*4));gl.uniform4fv(u.sh,shv)})}
/* data URL of a sprite, for the DOM */
function icon(name){const m=A[name],c=document.createElement('canvas');c.width=m[3];c.height=m[4];c.getContext('2d').drawImage(imgs[m[0]],m[1],m[2],m[3],m[4],0,0,m[3],m[4]);return c.toDataURL()}
const got_={};let cur=0;
function pre(k){return got_[k]||(got_[k]=(async()=>{const im=new Image();im.src='set'+k+'.webp';await im.decode();return im})().catch(e=>{delete got_[k];throw e}))}
async function set(k){if(k===cur)return;const im=await pre(k);if(!lost){gl.deleteTexture(tex.a3);tex.a3=upload(im)}imgs[imgs.length-1]=im;cur=k;for(const j in got_)if(+j!==k)delete got_[j]}
return{pre,set,get cur(){return cur},init,size,icon,begin,spr,frame,beam,flush,end,get rs(){return rs}}})();
