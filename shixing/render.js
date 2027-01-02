/* WebGL renderer: deep space, lit terrain, batched sprites, bloom and final grade.
   Everything is given in game units (224 high, W wide). */
window.Render=(()=>{
let W=300;const VS2=`attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
let gl,cv,H=224,rs=3,prog={},tex={},quad,vb,ib,sceneT,bloomA,bloomB,lost=false;
const MAX=3000,FL=10,data=new Float32Array(MAX*4*FL);let n=0;
const A=window.ATLAS;let pageW=2048;

const SKY=`precision highp float;varying vec2 v;uniform sampler2D nt;uniform vec2 res;uniform float t,scroll,den;uniform vec3 deep,mid,lit;
float stars(vec2 p,float s){vec2 i=floor(p/s),f=fract(p/s)-.5;vec4 r=texture2D(nt,(i+.5)/512.);vec2 h=fract(r.rg*37.+vec2(i.x*.37,i.y*.61))-.5;float k=fract(r.b*53.+i.x*.13+i.y*.71);float d=length(f-h*.8)*s;return smoothstep(1.1,.15,d)*step(.62,k)*(.35+.65*k)*(.75+.25*sin(t*3.+k*60.));}
void main(){vec2 s=vec2(v.x,1.-v.y)*res;
 vec2 q=s+vec2(scroll*.06,0.);float a=texture2D(nt,q/900.+vec2(t*.0012,0.),1.).g,a2=texture2D(nt,q.yx/560.+.37,1.).g,b=texture2D(nt,q/430.+vec2(a*.5,a2*.35),2.).g,c=texture2D(nt,q/210.+vec2(b*.3,a*.3),2.).r;
 float n=smoothstep(.36,.80,a*.40+b*.36+a2*.14+c*.10);float l=smoothstep(.50,.88,b*.55+a2*.45);
 vec3 col=mix(deep,mid,n);col+=lit*l*l*(.25+.75*n)*.8;col*=.85+.3*c;
 float st=stars(s+vec2(scroll*.05,0.),15.)*.6+stars(s+vec2(scroll*.13,31.),24.)*.9+stars(s+vec2(scroll*.28,77.),41.)*1.2;col+=vec3(.8,.9,1.)*st*den*(1.-n*.55);
 gl_FragColor=vec4(col,1.);}`;
const TERV=`attribute vec2 p,u;attribute vec4 c;attribute vec2 e;uniform vec2 res,off;varying vec2 v,g;varying vec4 k;varying vec2 x;void main(){v=u;k=c;x=e;g=p;gl_Position=vec4((p.x+off.x)/res.x*2.-1.,1.-(p.y+off.y)/res.y*2.,0.,1.);}`;
const TERF=`precision highp float;varying vec2 v,g;varying vec4 k;varying vec2 x;uniform sampler2D t0,t1,t2;uniform vec4 lp[6];uniform vec3 lc[6];void main(){vec4 s=x.y<1.5?(x.y<.5?texture2D(t0,v):texture2D(t1,v)):texture2D(t2,v);
 vec3 l=k.rgb;for(int i=0;i<6;i++){vec2 d=(g-lp[i].xy)/max(lp[i].z,1.);l+=lc[i]*pow(max(0.,1.-dot(d,d)),2.)*(x.x+.35);}gl_FragColor=vec4(s.rgb*l*k.a,s.a*k.a);}`;
const SPRV=`attribute vec2 p,u;attribute vec4 c;attribute vec2 e;uniform vec2 res,off;varying vec2 v;varying vec4 k;varying vec2 x;void main(){v=u;k=c;x=e;gl_Position=vec4((p.x+off.x)/res.x*2.-1.,1.-(p.y+off.y)/res.y*2.,0.,1.);}`;
const SPRF=`precision mediump float;varying vec2 v;varying vec4 k;varying vec2 x;uniform sampler2D t0,t1;void main(){vec4 s=x.y<.5?texture2D(t0,v):texture2D(t1,v);
 float add=step(1.5,x.x);float wh=x.x-add*2.;vec3 c=mix(s.rgb,vec3(s.a),clamp(wh,0.,1.));gl_FragColor=vec4(c*k.rgb*k.a,s.a*k.a*(1.-add));}`;
const BRIGHT=`precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;c+=texture2D(s,v+o).rgb;}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.93,1.,l)*.9,1.);}`;
const BLUR=`precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec2 d;void main(){vec3 c=texture2D(s,v).rgb*.2;
 c+=(texture2D(s,v+d*1.4).rgb+texture2D(s,v-d*1.4).rgb)*.22;c+=(texture2D(s,v+d*3.3).rgb+texture2D(s,v-d*3.3).rgb)*.12;c+=(texture2D(s,v+d*5.3).rgb+texture2D(s,v-d*5.3).rgb)*.06;gl_FragColor=vec4(c,1.);}`;
const FINAL=`precision highp float;varying vec2 v;uniform sampler2D s,b;uniform vec2 res;uniform float flash,ab,vig;uniform vec3 gain,lift;uniform vec4 sh[3];
void main(){vec2 uv=v;vec2 g=vec2(v.x,1.-v.y)*res;
 for(int i=0;i<3;i++){if(sh[i].w>.001){vec2 d=g-sh[i].xy;float l=length(d);float k=exp(-pow((l-sh[i].z)/9.,2.))*sh[i].w;vec2 o=d/max(l,1.)*k;uv-=vec2(o.x,-o.y)/res;}}
 vec3 c=texture2D(s,uv).rgb;if(ab>.001){vec2 o=(v-.5)*ab*.006;c.r=texture2D(s,uv+o).r;c.b=texture2D(s,uv-o).b;}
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
 prog={sky:mk(VS2,SKY),ter:mk(TERV,TERF),spr:mk(SPRV,SPRF),bright:mk(VS2,BRIGHT),blur:mk(VS2,BLUR),fin:mk(VS2,FINAL)};
 quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
 const ix=new Uint16Array(MAX*6);for(let i=0;i<MAX;i++)ix.set([0,1,2,2,1,3].map(k=>k+i*4),i*6);ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
 tex={a0:upload(imgs[0]),a1:upload(imgs[2]),noise:upload(imgs[1],1)};upTer();sceneT=null;size(W,rs)}
/* fetch images with progress 0..1 */
const SZ=window.SIZES||{};
async function load(files,onp){const tot=files.reduce((a,f)=>a+(SZ[f]||1e5),0);let got=0;return Promise.all(files.map(async f=>{const r=await fetch(f);if(!r.ok)throw new Error(f);const parts=[];if(r.body&&r.body.getReader){const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onp&&onp(Math.min(1,got/tot))}}else parts.push(await r.blob());
  const u=URL.createObjectURL(new Blob(parts,{type:'image/webp'}));const im=new Image();im.src=u;await im.decode();return im}))}
/* terrain of one stage: two pages plus the far wall */
let ter=[];function upTer(){for(const k of['t0','t1','t2'])if(tex[k]){gl.deleteTexture(tex[k]);tex[k]=null}ter.forEach((im,i)=>{if(im)tex['t'+i]=upload(im)});for(const k of['t0','t1','t2'])if(!tex[k])tex[k]=tex.noise0||tex.a0}
async function terrain(pages,back,onp){const fs=[...pages,...(back?[back]:[])],r=await load(fs,onp);ter=[r[0],pages[1]?r[1]:null,back?r[r.length-1]:null];for(const k of['t0','t1','t2'])if(tex[k]==tex.a0)tex[k]=null;upTer()}
async function init(canvas,onp){cv=canvas;gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});if(!gl)throw new Error('webgl');
 imgs=await load(['atlas0.webp','noise.webp','atlas1.webp'],onp);
 build();
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});cv.addEventListener('webglcontextrestored',()=>{build();lost=false})}
function size(w0,r){W=w0;rs=r;if(!gl||!tex.a0)return;const w=Math.round(W*rs),hh=Math.round(H*rs);if(sceneT&&sceneT.w==w&&sceneT.h==hh)return;cv.width=w;cv.height=hh;[sceneT,bloomA,bloomB].forEach(free);sceneT=target(w,hh);bloomA=target(w>>2,hh>>2);bloomB=target(w>>2,hh>>2)}
function full(P){gl.useProgram(P.P);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(let i=1;i<4;i++)gl.disableVertexAttribArray(i)}
const bind=(u,t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,i)};
let off=[0,0];
function begin(s){if(lost)return;off=[s.ox||0,s.oy||0];gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneT.f);gl.viewport(0,0,sceneT.w,sceneT.h);
 const P=prog.sky,u=P.u;full(P);bind(u.nt,tex.noise,0);gl.uniform2f(u.res,W,H);gl.uniform1f(u.t,s.t);gl.uniform1f(u.scroll,s.scroll);gl.uniform1f(u.den,s.p.stars);
 gl.uniform3fv(u.deep,s.p.deep);gl.uniform3fv(u.mid,s.p.mid);gl.uniform3fv(u.lit,s.p.lit);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);n=0}
/* terrain quads: px rect on page pg, game rect, tint, light response */
const LP=new Float32Array(24),LC=new Float32Array(18);let mode=0;
function lights(a){LP.fill(0);LC.fill(0);a.slice(0,6).forEach((l,i)=>{LP.set([l[0],l[1],l[2],0],i*4);LC.set([l[3],l[4],l[5]],i*3)})}
function quad2(pg,sx,sy,sw,sh,x,y,w,h,c,a,resp){if(mode!=1){flush();mode=1}const pw=pageW;if(pg==2)pageW=-1;raw(pg,sx,sy,sw,sh,x,y,0,0,w,h,0,c[0],c[1],c[2],a,resp,0);pageW=pw}
function sprites(){if(mode){flush();mode=0}}
/* mode: 0 normal .. 1 white flash, add=true for glow */
function raw(pg,sx,sy,sw,sh,x,y,x0,y0,w,h,rot,r,g,b,a,wh,add){if(n>=MAX)flush();const c=rot?Math.cos(rot):1,s=rot?Math.sin(rot):0,e=(add?2:0)+(wh||0);let k=n*4*FL;
 for(let i=0;i<4;i++){const qx=i&1,qy=i>>1,px=x0+qx*w,py=y0+qy*h;data[k++]=x+px*c-py*s;data[k++]=y+px*s+py*c;data[k++]=(sx+qx*sw)/(pageW<0?2048:pageW);data[k++]=(sy+qy*sh)/(pageW<0?512:pageW);data[k++]=r;data[k++]=g;data[k++]=b;data[k++]=a;data[k++]=e;data[k++]=pg}n++}
const WHT=[1,1,1];
function spr(name,x,y,o){const m=A[name];if(!m)return;o=o||{};const sc=(o.s===undefined?1:o.s)/(m[7]||3),sx=(o.sx===undefined?1:o.sx)*sc,sy=(o.sy===undefined?1:o.sy)*sc,t=o.c||WHT;raw(m[0],m[1],m[2],m[3],m[4],x,y,m[5]*sx,m[6]*sy,m[3]*sx,m[4]*sy,o.r||0,t[0],t[1],t[2],o.a===undefined?1:o.a,o.w||0,o.add)}
/* frame f of a sheet with cells of n px, c per row */
function frame(name,f,cell,c,x,y,d,rot,t,a,add){const m=A[name],i=f%c,j=f/c|0;t=t||WHT;raw(m[0],m[1]+i*cell+.5,m[2]+j*cell+.5,cell-1,cell-1,x,y,-d/2,-d/2,d,d,rot||0,t[0],t[1],t[2],a===undefined?1:a,0,add)}
function beam(x1,y1,x2,y2,w,t,a){const m=A.streak,dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy);raw(m[0],m[1],m[2]+m[4]*.35,m[3],m[4]*.3,(x1+x2)/2,(y1+y2)/2,-w/2,-l/2-.6,w,l+1.2,Math.atan2(dy,dx)+Math.PI/2,t[0],t[1],t[2],a,0,1)}
function flush(){if(!n||lost){n=0;return}const P=mode?prog.ter:prog.spr,u=P.u;gl.useProgram(P.P);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);if(mode){bind(u.t0,tex.t0,0);bind(u.t1,tex.t1,1);bind(u.t2,tex.t2,2);gl.uniform4fv(u.lp,LP);gl.uniform3fv(u.lc,LC)}else{bind(u.t0,tex.a0,0);bind(u.t1,tex.a1,1)}gl.uniform2f(u.res,W,H);gl.uniform2f(u.off,off[0],off[1]);
 gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,n*4*FL));gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
 const loc=P.loc||(P.loc=['p','u','c','e'].map(q=>gl.getAttribLocation(P.P,q)));[[2,0],[2,2],[4,4],[2,8]].forEach(([z,o],i)=>{gl.enableVertexAttribArray(loc[i]);gl.vertexAttribPointer(loc[i],z,gl.FLOAT,false,FL*4,o*4)});gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0);n=0}
const shv=new Float32Array(12);
function end(s){if(lost)return;flush();mode=0;gl.disable(gl.BLEND);
 const pass=(P,src,dst,f)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:cv.width,dst?dst.h:cv.height);full(P);bind(P.u.s,src.t,0);f(P.u);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
 pass(prog.bright,sceneT,bloomA,u=>gl.uniform2f(u.px,1/sceneT.w,1/sceneT.h));
 for(let i=1;i<3;i++){pass(prog.blur,bloomA,bloomB,u=>gl.uniform2f(u.d,i/bloomA.w,0));pass(prog.blur,bloomB,bloomA,u=>gl.uniform2f(u.d,0,i/bloomA.h))}
 pass(prog.fin,sceneT,null,u=>{bind(u.b,bloomA.t,1);gl.uniform2f(u.res,W,H);gl.uniform1f(u.flash,s.flash);gl.uniform1f(u.ab,s.ab||0);gl.uniform1f(u.vig,s.p.vig);gl.uniform3fv(u.gain,s.p.gain);gl.uniform3fv(u.lift,s.p.lift);
  shv.fill(0);s.shocks.slice(-3).forEach((q,i)=>shv.set(q,i*4));gl.uniform4fv(u.sh,shv)})}
/* data URL of a sprite, for the DOM */
function icon(name){const m=A[name],c=document.createElement('canvas');c.width=m[3];c.height=m[4];c.getContext('2d').drawImage(imgs[m[0]],m[1],m[2],m[3],m[4],0,0,m[3],m[4]);return c.toDataURL()}
return{init,size,icon,terrain,lights,quad2,sprites,begin,spr,frame,beam,flush,end,get rs(){return rs}}})();
