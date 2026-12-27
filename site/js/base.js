'use strict';
/* What everything shares: small maths, the language, loading, the pointer and a full-screen shader. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(hover: none), (pointer: coarse)').matches,TEST=/[?&]test/.test(location.search);
let W=innerWidth,H=innerHeight,D=Math.min(devicePixelRatio||1,2);
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k,part=(t,a,b)=>clamp((t-a)/(b-a));
const out3=x=>1-(1-x)**3,out4=x=>1-(1-x)**4,io2=x=>x<.5?2*x*x:1-(2-2*x)**2/2,io3=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2,ioSine=x=>.5-.5*Math.cos(Math.PI*x),smooth=(a,b,x)=>{x=part(x,a,b);return x*x*(3-2*x)};
// a small random number that is always the same for the same place
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const wait=s=>new Promise(r=>gsap.delayedCall(calm?0:s,r));

let LANG=0;                                                           // 0 English, 1 Georgian
const tr=v=>Array.isArray(v)?v[LANG]:v;

const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>(i.decode?i.decode():Promise.resolve()).then(()=>ok(i),()=>ok(i));i.onerror=()=>no(new Error('picture '+src));i.src=src});
// the same for the wall: unpacked beside the page, so that nothing stands still while a large picture arrives
let beside=!!window.createImageBitmap&&location.protocol!=='file:';
const pixels=src=>!beside?load(src):fetch(src).then(r=>{if(!r.ok)throw new Error('picture '+src);return r.blob()}).then(async b=>{
  const im=await createImageBitmap(b);im.tiny=createImageBitmap(b,{resizeWidth:48,resizeHeight:32,resizeQuality:'medium'});im.tiny.catch(()=>{});return im}).catch(()=>{beside=false;return load(src)});

gsap.registerPlugin(CustomEase);gsap.ticker.lagSmoothing(0);
CustomEase.create('slab','M0,0 C.62,.02 .12,1 1,1');                 // slow start, long soft landing
CustomEase.create('rise','M0,0 C.16,1 .3,1 1,1');

// the pointer, eased; on a phone it wanders by itself
const Ptr={x:.5,y:.5,tx:.5,ty:.5,on:0,ton:0,
  step(dt,t){if(!this.ton&&touch){this.tx=.5+.32*Math.sin(t*.37);this.ty=.46+.2*Math.sin(t*.53)}const k=1-Math.exp(-dt*3.2);this.x+=(this.tx-this.x)*k;this.y+=(this.ty-this.y)*k;this.on+=(this.ton-this.on)*k}};
addEventListener('pointermove',e=>{Ptr.tx=e.clientX/W;Ptr.ty=e.clientY/H;Ptr.ton=1},{passive:true});
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerType!=='mouse')Ptr.ton=0},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{Ptr.ton=0});

// one shader over the whole screen
function Quad(cv,frag,names){
  const gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance',preserveDrawingBuffer:TEST});
  const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;\nout vec4 o;\nfloat hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n'+frag));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
  const u={};for(const n of names)u[n]=gl.getUniformLocation(pr,n);
  return {gl,u,
    tex(unit,name,src,mip=true){const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
      for(const s of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,s,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(u[name],unit);return x},
    size(){cv.width=Math.round(W*D);cv.height=Math.round(H*D);gl.viewport(0,0,cv.width,cv.height)},
    draw(){gl.drawArrays(gl.TRIANGLES,0,3)}};
}
