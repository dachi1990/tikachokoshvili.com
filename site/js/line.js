/* The drawing. On the first page two guide lines appear, the name is drawn between them, then a whole room in single strokes.
   Light fills the drawing and it is real; afterwards the pointer is a window back to the drawing underneath.
   On the contact page the same room is still a drawing, and it is the pointer that makes it real. */
const Line={async make(root){
  root.innerHTML='<div><canvas class="room"></canvas></div><div><canvas class="ink"></canvas></div><div class="ln"></div>';
  const [room,far]=await Promise.all([load('img/line-room.webp'),load('img/line-far.webp')]);
  const q=Quad($('.room',root),`
uniform sampler2D room,far,ink;uniform vec2 res;uniform vec4 fit;uniform float fill,inkOn,lensOn,rev;uniform vec3 lens;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y),uv=(p-fit.zw)/fit.xy;
  float d=texture(far,uv).r,w=length((uv-vec2(.51,.31))*vec2(1.48,1.))/1.15,n=vn(uv*vec2(12.,8.))*.6+vn(uv*vec2(46.,31.))*.4;
  float at=w*.74+d*.24+n*.08,r=smoothstep(at-.05,at+.26,fill*1.32);        // from the window outwards, and from every stroke into its surface
  float edge=r*(1.-r)*4.;
  float l=length(p*res-lens.xy)/lens.z,open=lensOn*(1.-smoothstep(.5,1.,l));r=mix(r*(1.-open*.86),smoothstep(0.,1.,open),rev);
  vec3 c=pow(texture(room,uv).rgb,vec3(2.2));float y=dot(c,vec3(.25,.65,.1));
  // evening: what light there is comes from the window and from the lamp on the left
  float win=exp(-pow(length((uv-vec2(.51,.33))*vec2(1.5,1.25))*2.05,2.)),lampL=exp(-pow(length((uv-vec2(.102,.60))*vec2(1.7,1.))*3.6,2.)),glass=exp(-pow(length((uv-vec2(.93,.36))*vec2(1.6,.9))*3.,2.));
  c=mix(vec3(y),c,.86)*(.05+.40*win+.085*glass+.10*rev)*vec3(.92,1.,1.08)+c*lampL*vec3(1.28,.84,.48)*.55;
  c*=1.-.45*smoothstep(.62,1.,p.y)*(1.-rev);
  c+=c*edge*1.3*(1.-open)*(1.-rev);
  vec3 bg=vec3(.043,.045,.042);float k=texture(ink,p).a*inkOn;
  vec3 draw=bg+k*vec3(.93,.90,.85)*(1.-bg),pic=pow(c,vec3(1./2.2));
  o=vec4(mix(draw,max(pic,bg),r)+(hash(gl_FragCoord.xy)-.5)*.010,1.);
}`,['room','far','ink','res','fit','fill','inkOn','lensOn','lens','rev']);
  const gl=q.gl,u=q.u;q.tex(0,'room',room);q.tex(1,'far',far,false);
  const inkTex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,inkTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  for(const [a,b] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  gl.uniform1i(u.ink,2);

  // the strokes: long ones first, each from its end nearest to the vanishing point outwards
  const V=[905,600],n=STROKES.l.length/4,S=[];
  for(let i=0;i<n;i++){
    let [a,b,c,d]=STROKES.l.slice(i*4,i*4+4);if(Math.hypot(a-V[0],b-V[1])>Math.hypot(c-V[0],d-V[1]))[a,b,c,d]=[c,d,a,b];
    const len=Math.hypot(c-a,d-b),ux=(c-a)/len,uy=(d-b)/len,over=len>70?6+rnd(i)*9:0;a-=ux*over;b-=uy*over;c+=ux*over;d+=uy*over;
    S.push({a,b,c,d,at:1.75+1.75*Math.pow(i/n,.62)+rnd(i+9)*.55,dur:.5+.85*Math.sqrt(len/735),al:clamp(.2+len/330,.22,.82)});
  }
  const DONE=Math.max(...S.map(s=>s.at+s.dur)),cv=$('.ink',root),x=cv.getContext('2d'),ln=$('.ln',root),FAST=1.7;
  let k=1,ox=0,oy=0,baked=0,kind='',tl=null,last='';
  const size=()=>{q.size();k=Math.max(W/STROKES.w,H/STROKES.h);ox=(W-STROKES.w*k)*(W>H?.5:.42);oy=(H-STROKES.h*k)*.42;cv.width=Math.round(W*D);cv.height=Math.round(H*D);baked=0;last=''};size();
  const strokes=t=>{
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.setTransform(D*k,0,0,D*k,D*ox,D*oy);x.lineWidth=.95/k;
    const lay=[[],[],[],[]],tips=[];
    for(const s of S){
      const p=part(t,s.at,s.at+s.dur);if(!p)continue;const e=out4(p),X=lerp(s.a,s.c,e),Y=lerp(s.b,s.d,e);
      lay[Math.min(3,Math.floor(s.al*4.4))].push(s,X,Y);
      if(p<1&&s.al>.35){const f=Math.max(0,e-.12);tips.push(lerp(s.a,s.c,f),lerp(s.b,s.d,f),X,Y)}
    }
    lay.forEach((l,i)=>{x.strokeStyle='rgba(237,230,218,'+[.2,.4,.6,.78][i]+')';x.beginPath();for(let j=0;j<l.length;j+=3){x.moveTo(l[j].a,l[j].b);x.lineTo(l[j+1],l[j+2])}x.stroke()});
    x.strokeStyle='rgba(255,250,240,.95)';x.beginPath();for(let j=0;j<tips.length;j+=4){x.moveTo(tips[j],tips[j+1]);x.lineTo(tips[j+2],tips[j+3])}x.stroke();
  };

  // the words of the page and the order in which they appear
  const outline=L=>`<svg viewBox="0 -790 ${L.w} 1010" aria-hidden="true">${L.p.map(d=>`<path class="o" pathLength="1" d="${d}"/>`).join('')}${L.p.map(d=>`<path class="f" d="${d}"/>`).join('')}</svg>`;
  function set(to){
    if(kind!==to){baked=0;last=''}kind=to;if(tl)tl.kill();const c=to==='contact',L=c?ADDRESS:LETTERS[LANG];
    ln.className='ln '+to;ln.style.setProperty('--cap',L.cap?L.cap/1000:.536);ln.style.setProperty('--long',L.w/1000);
    ln.innerHTML='<i class="g g1"></i><i class="g g2"></i>'+(c
      ?`<h1 class="sr">${tr(UI.contact)}</h1><a class="nm" href="mailto:${CONTACT.mail}" aria-label="${CONTACT.mail}">${outline(L)}</a><p class="ro">${tr(CONTACT.text)}<br>${tr(UI.city)}</p><button type="button" class="copy">${tr(UI.copy)}</button>`
      :`<h1 class="nm" aria-label="${tr(UI.name)}">${outline(L)}</h1><p class="ro">${tr(UI.role)}<br>${tr(UI.city)}</p>`);
    const g=$$('.g',ln),O=$$('.o',ln),F=$$('.f',ln),R=$$('.ro,.copy',ln),v=c?1.35:1;tl=gsap.timeline({paused:true});
    tl.fromTo(g,{scaleX:0},{scaleX:1,duration:1.5/v,ease:'slab',stagger:.12},.15);
    tl.fromTo(O,{strokeDashoffset:1},{strokeDashoffset:0,duration:1.25/v,ease:'power2.inOut',stagger:c?.022:.055},.55/v);
    tl.fromTo(F,{opacity:0},{opacity:1,duration:.7,ease:'power1.out',stagger:c?.02:.05},1.65/v);
    tl.to(O,{opacity:0,duration:.6},2.9/v);
    tl.fromTo(g,{opacity:1},{opacity:0,duration:1.4,ease:'power1.inOut'},4.2/v);
    tl.fromTo(R,{opacity:0,y:10},{opacity:1,y:0,duration:1.3,ease:'power2.out',stagger:.15},c?1.7:5.7);
  }
  return {set,size,q,
    get kind(){return kind},get tl(){return tl},get len(){return kind==='contact'?DONE/FAST+1:7.8},
    draw(t,force){
      const c=kind==='contact',z=c?(t-.1)*FAST:t,on=c?smooth(DONE*.55,DONE+.4,z)*(touch?1:Ptr.on):smooth(DONE+2.8,DONE+3.6,z)*Ptr.on;
      // nothing has moved: the picture on the screen is still right
      const now=[z>DONE+3.7&&baked,Ptr.x.toFixed(4),Ptr.y.toFixed(4),on.toFixed(3)].join();if(!force&&now===last&&baked&&z>DONE+3.7)return;last=now;
      if(z<DONE+.02||!baked){strokes(z);cv.style.visibility='visible';cv.style.opacity=c?.5:1}
      if(z>=DONE&&!baked){baked=1;gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,inkTex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv)}
      if(baked)cv.style.visibility='hidden';
      gl.uniform2f(u.res,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.uniform4f(u.fit,STROKES.w*k/W,STROKES.h*k/H,ox/W,oy/H);gl.uniform1f(u.inkOn,baked*(c?.5:1));gl.uniform1f(u.rev,c?1:0);
      gl.uniform1f(u.fill,c?0:ioSine(part(z,DONE-.1,DONE+3.1)));
      const s=gl.drawingBufferWidth/W,R=Math.min(W,H)*(c?.42:.27);gl.uniform1f(u.lensOn,on);gl.uniform3f(u.lens,Ptr.x*W*s,Ptr.y*H*s,R*s);
      q.draw();
    }};
}};
