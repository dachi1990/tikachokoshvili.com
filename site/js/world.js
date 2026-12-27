/* The ring and the full-screen pictures are made of the same part: upright fins, like the louvres of a facade.
   36 fins make the ring, three for each project. Three fins close up to one full-screen picture. Twelve turn over to show the next. */
const World=(()=>{
  const COUNT=PROJECTS.length,CUT=3,NF=COUNT*CUT,TAU=Math.PI*2,FAR=3.1;             // FAR: distance of the eye, the ring has the radius 1
  const STEP=TAU/COUNT,SLIT=STEP*.935/CUT,WIDE=2*Math.sin(SLIT/2)*.978,TALL=.302;
  const SHEET=[4,Math.ceil(COUNT/4)],NIGHT=-1;                                     // SHEET: columns and rows of img/ring.webp, made by tools/covers.py
  const wrap=a=>{a=(a+Math.PI)%TAU;return (a<0?a+TAU:a)-Math.PI};
  let gl,cv,u={},prog,buf,big=700,up=.05,low=.285,tall=false,M=12;
  const st={kind:'free',p:0,who:-1,flip:false,q:0,dir:1,info:0,vel:.055,spin:0,spin0:0,turn:0,over:-1,zoom:1,low:0,top:0,lead:-1};
  const lit=new Float32Array(COUNT),tw=new Float32Array(NF),front=new Uint8Array(NF),seen=new Uint8Array(NF),rank=new Float32Array(NF),ang=new Float32Array(NF),side=new Float32Array(NF);
  const list=[],V=new Float32Array(64*220),was=new Float32Array(64*220),hits=[];
  let room=null,cur=null,nxt=null,ripple=0,lastX=.5,shown='';

  /* ---- drawing ---- */
  const VS=`#version 300 es
precision highp float;layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;layout(location=3) in vec4 d;
out vec4 uv;flat out vec4 k;out vec4 m;void main(){gl_Position=a;uv=b;k=c;m=d;}`;
  const FS=`#version 300 es
precision highp float;in vec4 uv;flat in vec4 k;in vec4 m;       // k: first picture, second picture, how much of the second, light. m: opacity, how far it fills the screen
uniform sampler2D ring,one,two,room;uniform vec2 res,veil;uniform vec4 reel1,reel2;out vec4 o;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 cubic(sampler2D s,vec2 p){                                     // stays crisp when a picture is enlarged
  vec2 z=vec2(textureSize(s,0)),q=p*z-.5,f=fract(q),i=floor(q)+.5,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,t0=(i-1.)/z,t3=(i+2.)/z,t=(i+w2/w)/z;
  return max(vec3(0.),(textureLod(s,vec2(t.x,t0.y),0.).rgb*w.x*w0.y+textureLod(s,vec2(t0.x,t.y),0.).rgb*w0.x*w.y+textureLod(s,t,0.).rgb*w.x*w.y+textureLod(s,vec2(t3.x,t.y),0.).rgb*w3.x*w.y+textureLod(s,vec2(t.x,t3.y),0.).rgb*w.x*w3.y)/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y));}
vec3 large(sampler2D s,vec2 p,vec2 x,vec2 y){vec2 z=vec2(textureSize(s,0));return max(length(x*z),length(y*z))<.98?cubic(s,p):textureGrad(s,p,x,y).rgb;}
const vec3 dark=vec3(.043,.039,.035);
vec3 film(sampler2D s,vec4 r,vec2 p,vec2 x,vec2 y){                 // r: its middle and its width as parts of the screen, how many panes of glass, the gap beside it
  float f=(p.x-r.x)/r.y+.5,far=(max(-f,f-1.))*r.y;vec2 g=vec2(1./r.y,1.);
  if(far<=0.)return large(s,vec2(f,p.y),x*g,y*g);if(far<r.w)return dark;
  // beside it stand upright panes of dark glass. Each one is turned a little differently and gives the film back softly, the further away the less
  float n=floor(p.x*r.z),q=fract(p.x*r.z),h=hash(vec2(n,3.)),t=mod(f+(h-.5)*.09,2.);t=t>1.?2.-t:t;vec3 c=vec3(0.);
  for(int i=0;i<12;i++){float a=float(i)*2.39996,l=sqrt((float(i)+.5)/12.);c+=textureLod(s,vec2(t,p.y)+vec2(cos(a),sin(a)*.5625)*l*.022,2.6).rgb;}
  float seam=smoothstep(0.,.012,q)*smoothstep(1.,.988,q);
  return mix(dark,c/12.,exp(-far*4.6)*.46*(.78+.44*h)*mix(.35,1.,seam));}
vec3 pick(float i,vec2 p,vec2 x,vec2 y){if(i<-.5)return dark;if(i<.5)return textureGrad(ring,p,x,y).rgb;if(i<1.5)return reel1.y>0.?film(one,reel1,p,x,y):large(one,p,x,y);if(i<2.5)return reel2.y>0.?film(two,reel2,p,x,y):large(two,p,x,y);return textureGrad(room,p,x,y).rgb;}
void main(){
  vec2 x1=dFdx(uv.xy),y1=dFdy(uv.xy),x2=dFdx(uv.zw),y2=dFdy(uv.zw);vec3 c=pick(k.x,uv.xy,x1,y1);if(k.z>0.)c=mix(c,pick(k.y,uv.zw,x2,y2),k.z);
  c=pow(c,vec3(2.2));vec3 r=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.94)*k.w;r=r/(1.+.35*r);c=mix(r,c*k.w,m.y);
  float y=gl_FragCoord.y/res.y,x=gl_FragCoord.x/res.x;                // words stay readable on every picture
  c*=1.-m.y*m.z*(veil.x*.76*smoothstep(.36,0.,y)*mix(1.,.86,smoothstep(.3,.7,x))+veil.y*.66*smoothstep(.78,1.,y));
  o=vec4(pow(c,vec3(1./2.2))+(hash(gl_FragCoord.xy)-.5)*.007,m.x);}`;
  const texture=(unit,src)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
    for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
    const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);return t};
  function init(canvas,sheet){
    cv=canvas;gl=cv.getContext('webgl2',{alpha:false,antialias:true,depth:false,powerPreference:'high-performance',preserveDrawingBuffer:TEST});
    prog=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));gl.attachShader(prog,x)}
    gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
    ['ring','one','two','room'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(prog,n),i));for(const n of ['res','veil','reel1','reel2'])u[n]=gl.getUniformLocation(prog,n);
    const none=new ImageData(1,1);for(const i of [1,2,3])texture(i,none);texture(0,sheet);
    buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,V.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16)}
    const ix=new Uint16Array(220*6);for(let i=0;i<220;i++)ix.set([0,1,2,2,1,3].map(v=>v+i*4),i*6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault()});cv.addEventListener('webglcontextrestored',()=>location.reload());
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE);gl.clearColor(11/255,10/255,9/255,1);size();api.ready=true;
  }
  function size(){
    cv.width=Math.round(W*D);cv.height=Math.round(H*D);gl.viewport(0,0,cv.width,cv.height);
    tall=W/H<.95;big=tall?Math.min(W*1.04,H*.6):Math.min(W*.415,H*.84);low=tall?.44:.29;up=tall?.03:.062;M=tall?6:12;shown='';
  }

  /* ---- pictures ---- */
  // the part of a picture that shows when it fills a frame. A, T: width to height of the picture and of the frame
  const crop=(A,T,x,y)=>A>T?[(1-T/A)*x,0,(1-T/A)*x+T/A,1]:[0,(1-A/T)*y,1,(1-A/T)*y+A/T];
  const slice=(r,i,n)=>[r[0]+(r[2]-r[0])*i/n,r[1],r[0]+(r[2]-r[0])*(i+1)/n,r[3]];
  const mixr=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
  const close=(r,z,dx=0,dy=0)=>{const x=(r[0]+r[2])/2,y=(r[1]+r[3])/2,w=(r[2]-r[0])/2/z,h=(r[3]-r[1])/2/z;return [clamp(x-w+dx*w,0,1),clamp(y-h+dy*h,0,1),clamp(x+w+dx*w,0,1),clamp(y+h+dy*h,0,1)]};
  const tile=(n,r)=>{const c=n%SHEET[0],l=Math.floor(n/SHEET[0]),f=v=>.0015+v*.997;return [(c+f(r[0]))/SHEET[0],(l+f(r[1]))/SHEET[1],(c+f(r[2]))/SHEET[0],(l+f(r[3]))/SHEET[1]]};
  const ringCrop=PROJECTS.map(p=>{const s=IMG[p.pics[0]];return crop(s[0]/s[1],WIDE*3/TALL,p.pos[0],p.pos[1])});
  const full=(pic,z=1)=>!pic||!pic.w?[0,0,1,1]:close(crop(pic.w/pic.h,W/H,pic.at===undefined?pic.x:pic.at,pic.y),z*(pic.still?1:1.02),pic.still?0:(Ptr.x-.5)*.018*Ptr.on,pic.still?0:(Ptr.y-.5)*.018*Ptr.on);
  const face=(i,r,i2=0,r2=r,k=0)=>({i,r,i2,r2,k});
  // on an upright screen a wide picture moves slowly past, so that one gets to see all of it
  function glide(pic,dt){
    if(!pic||pic.still)return;const wide=pic.w*H/pic.h-W;if(!tall||calm||wide<W*.15){pic.at=pic.x;return}
    if(pic.way===undefined){const a=Math.acos(1-2*pic.x);pic.way=pic.x>.5?Math.PI*2-a:a;pic.go=0}      // the longer side first
    pic.go+=((st.kind==='pick'&&st.p>=1&&!st.q&&!st.info&&pic===cur?1:0)-pic.go)*(1-Math.exp(-dt*1.3));
    pic.way+=dt*pic.go*Math.PI/clamp(wide/58,7,19);pic.at=.5-.5*Math.cos(pic.way);
  }
  // a film stands upright in the middle of the wall: its middle and its width, as parts of the screen. When the text opens it moves up to the text
  const reel=p=>{const px=W*D,w=Math.round(H*p.film*D)/px,x=lerp(.5,Math.min(.5,7/12-w/2),tall||(W<=760&&H>480)?0:io2(st.info));return [(Math.round((x-w/2)*px)+w*px/2)/px,w]};
  const fresh=pic=>{if(pic){pic.way=undefined;pic.at=pic.x}};
  // a large picture; as long as it is loading, the small one from the sheet stands in
  const show=(pic,r,unit)=>!pic?face(NIGHT,r):pic.n>=0&&pic.k<1?face(0,tile(pic.n,r),unit,r,pic.t?pic.k:0):face(pic.t?unit:NIGHT,r);

  // one fin: where it stands (seen from the eye), how it is turned, how the whole is tilted, its size and what each side shows
  function fin(x,y,z,yaw,tau,w,h,rise,a,b,light,alpha,fill,id=-1,fade=0){
    const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(tau),sn=Math.sin(tau),rx=c*w/2,ry=s*sn*w/2,rz=-s*ct*w/2,uy=ct*h/2,uz=sn*h/2,out=-s*x+c*sn*y+c*ct*(FAR-z)>0,f=out?a:b;
    if(alpha>.004&&f){
      const kx=FAR*big*2/W,ky=FAR*big*2/H,q=new Array(16);let ok=true;
      [[-1,1],[-1,-1],[1,1],[1,-1]].forEach(([p,t],j)=>{const d=FAR-(z+p*rz+t*uz);if(d<.12)ok=false;q[j*4]=(x+p*rx)*kx;q[j*4+1]=(y+p*ry+t*uy)*ky+rise*2*d;q[j*4+2]=0;q[j*4+3]=d});
      if(ok){list.push({z,q,f,l:out?[f.r[0],f.r[2],f.r2[0],f.r2[2]]:[f.r[2],f.r[0],f.r2[2],f.r2[0]],light,alpha,fill,fade});
        if(id>=0)hits.push({z,id,p:[0,1,3,2].map(j=>[W/2+q[j*4]/q[j*4+3]*W/2,H/2-q[j*4+1]/q[j*4+3]*H/2])})}
    }
    return out;
  }
  function flush(){
    list.sort((a,b)=>a.z-b.z);let n=0;
    for(const s of list){const f=s.f;for(let j=0;j<4;j++){const o=n*64+j*16,right=j>1?1:0,down=j&1;
      V[o]=s.q[j*4];V[o+1]=s.q[j*4+1];V[o+2]=0;V[o+3]=s.q[j*4+3];
      V[o+4]=s.l[right];V[o+5]=down?f.r[3]:f.r[1];V[o+6]=s.l[2+right];V[o+7]=down?f.r2[3]:f.r2[1];
      V[o+8]=f.i;V[o+9]=f.i2;V[o+10]=f.k;V[o+11]=s.light;V[o+12]=s.fade?(down?0:s.alpha):s.alpha;V[o+13]=s.fill;V[o+14]=1;V[o+15]=0}
      if(++n>=220)break}
    // nothing has moved: the picture on the screen is still right
    const now=[n,st.low.toFixed(3),st.top.toFixed(3),...[cur,nxt,room].map(p=>p&&p.t?p.no:0),...[cur,nxt].map(p=>p&&p.film?reel(p)[0].toFixed(5):0)].join();let same=now===shown;
    if(same)for(let i=n*64;i--;)if(V[i]!==was[i]){same=false;break}
    if(same)return;shown=now;was.set(V.subarray(0,n*64));
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,V.subarray(0,n*64));gl.clear(gl.COLOR_BUFFER_BIT);
    [cur,nxt,room].forEach((p,i)=>{if(p&&p.t){gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,p.t)}});
    [cur,nxt].forEach((p,i)=>gl.uniform4f(i?u.reel2:u.reel1,...(p&&p.film?reel(p):[0,0]),M,Math.max(5,Math.min(W,H)*.009)/W));
    gl.uniform2f(u.res,cv.width,cv.height);gl.uniform2f(u.veil,st.low,st.top);gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0);
  }

  /* ---- the ring ---- */
  const place=i=>STEP*Math.floor(i/CUT)+(i%CUT-1)*SLIT;
  const glow=z=>lerp(.10,.95,Math.pow(smooth(-.8,.98,z),1.5));
  function ring(dt){
    const p=st.p,roll=st.kind==='roll',pick=st.kind==='pick',blow=st.kind==='blow',b=roll?io3(part(p,.26,1)):0,k=Math.max(1-b,1e-4),turn=roll?st.turn*(1-ioSine(part(p,.06,.74))):0,
      span=lerp(1,W/(big*TAU),b),zc=lerp(1,0,b),R=span/k,tilt=roll?lerp(low,0,b):low,rise=roll?lerp(up,0,b):up,ct=Math.cos(tilt),sn=Math.sin(tilt);
    for(let i=0;i<NF;i++){
      const n=Math.floor(i/CUT),c=i%CUT,mine=pick&&n===st.who,rc=ringCrop[n],h=1+lit[n]*.045;
      let a=roll?k*lerp(ang[i],((rank[i]+.5)/NF*2-1)*Math.PI,b)+turn:wrap(place(i)+st.spin),r=R,yaw=a,w=WIDE,t=TALL,al=1,dim=1,tn=tilt;
      if(roll){yaw+=side[i]*Math.PI*(1-io2(part(p,.14+.20*Math.abs(ang[i])/Math.PI,.58+.24*Math.abs(ang[i])/Math.PI)));w=lerp(WIDE,W/NF/big*1.004,b);t=lerp(TALL,H/big,io3(part(p,.30,1)))}
      else yaw+=tw[i];
      if((pick&&!mine)||blow){const e=part(p,.02,.92);r=1+2.3*e*e;yaw+=(c-1+1.6)*.72*io2(part(p,0,.5));al=1-smooth(.42,.86,p);dim=1-.55*smooth(0,.6,p)}
      if(!roll)r*=1+.035*Math.max(0,lit[n]);
      let x=Math.sin(a)*r,z=zc-R+Math.cos(a)*r,y=-z*sn;z*=ct;if(!roll){z=Math.cos(a)*r*ct;y=-Math.cos(a)*r*sn}
      const l=lerp(glow(Math.cos(a)*ct)*dim*(lit[n]>0?1+lit[n]*.22:1+lit[n]*.5),1,b)*lerp(.4,1,Math.abs(Math.cos(yaw-a)));
      if(mine){
        // it leaves the ring, comes to the eye and closes up to a full screen
        const e=io3(part(p,.05+.045*c,.90+.045*c)),W3=W/CUT/big,far=x,A=full(cur,1+.07*(1-out3(part(p,.5,1)))),sway=Math.sin(Math.PI*e);
        x=lerp(far,(c-1)*W3,e);y=lerp(y,0,e);z=lerp(z,0,e)+sway*.16;w=lerp(WIDE,W3*1.001,e);t=lerp(TALL,H/big,e);tn=lerp(tilt,0,e);
        const light=lerp(l,1,e)*(1-.35*sway*Math.abs(c-1)),re=lerp(rise,0,e);
        if(st.flip){yaw=lerp(a,0,e)+Math.PI*(1-e);fin(x,y,z,yaw,tn,w,t,re,show(cur,slice(A,c,CUT),1),face(0,tile(n,slice(rc,c,CUT))),light,1,e,n);continue}
        yaw=lerp(a,0,e)-sway*.62;
        const m=mixr(rc,A,e),big_=cur&&cur.t?smooth(.12,.55,e)*cur.k:0;
        fin(x,y,z,yaw,tn,w,t,re,face(0,tile(n,slice(m,c,CUT)),1,slice(m,c,CUT),big_),face(0,tile(n,slice(rc,CUT-1-c,CUT))),light,1,e,n);continue;
      }
      const out=face(0,tile(n,slice(rc,c,CUT))),back=face(0,tile(n,slice(rc,CUT-1-c,CUT)));
      if(roll){
        // while it is rolled up every side changes its picture at the moment when nobody sees it
        const strip=[rank[i]/NF,0,(rank[i]+1)/NF,1];let A=front[i]?back:face(3,strip);
        if(st.in&&!front[i]&&p<.24)A=face(3,strip,0,back.r,1-p/.24);if(!st.in&&front[i]&&p>.7)A=face(0,back.r,3,strip,part(p,.7,.95));
        const v=fin(x,y,z,yaw,tn,w,t,rise,A,out,l,al,b,n);if(!v&&p<.94&&p>.02)front[i]=st.in?1:0;
      }else fin(x,y,z,yaw,tn,w,t*h,rise,out,back,l,al,0,al>.5?n:-1);
      // the dark floor mirrors it
      const mir=(1-b)*(roll?smooth(.35,.0,p):1)*al*.15*smooth(-.9,.6,Math.cos(a));
      if(mir>.01){const d=t*h,yy=y-ct*d,zz=z-sn*d,F=f=>f&&face(f.i,[f.r[0],f.r[3],f.r[2],f.r[1]]);fin(x,yy,zz-.001,yaw,tn,w,d,rise,F(roll?(front[i]?back:null):out),F(roll?out:back),l,mir,0,-1,1)}
    }
  }

  /* ---- the full screen ---- */
  function wall(){
    const A=full(cur,st.zoom),B=full(nxt,1+.07*(1-out3(part(st.q,.45,1)))),W1=W/M/big,on=st.q>0||st.info>0||Math.abs(ripple)>.002;
    if(!on){fin(0,0,0,0,0,W/big,H/big,0,show(cur,A,1),null,1,1,1);return}
    for(let j=0;j<M;j++){
      const x=(j+.5)/M-.5,o=st.dir>0?1-j/(M-1):j/(M-1),e=io3(part(st.q*1.62-o*.62,0,1)),gate=(j+.5)/M,wide=tall||(W<=760&&H>480)?0:.58,i=st.info>0&&gate>wide?io3(part(st.info*1.5-(gate-wide)/(1-wide)*.5,0,1)):0;
      const s=Math.sin(Math.PI*e),yaw=-st.dir*Math.PI*e+i*Math.PI/2+ripple*Math.exp(-Math.pow((gate-Ptr.x)/.16,2))*(1-i),lean=Math.abs(Math.cos(yaw));
      fin(x*W/big,0,-.17*s,yaw,0,W1*1.0035,H/big,0,show(cur,slice(A,j,M),1),show(nxt,slice(B,j,M),2),lerp(.16,1,Math.pow(lean,1.3)),1-smooth(.9,1,i),1);
    }
  }

  function draw(dt){
    list.length=hits.length=0;
    const free=st.kind==='free';glide(cur,dt);glide(nxt,dt);
    if(st.lead>=0)st.q+=(st.lead-st.q)*(1-Math.exp(-dt*24));        // a finger turns the fins
    // the ring turns by itself, the pointer leads it, a drag spins it; the faster it turns, the further the fins open
    if(free||(st.kind!=='pick'&&st.p<.2)){const want=st.over>=0||calm?0:.055+(Ptr.x-.5)*-.30*Ptr.on;   // it waits while one points at a project
      if(!st.held&&!st.aim){st.vel+=(want-st.vel)*(1-Math.exp(-dt*1.5));if(free)st.spin+=st.vel*dt}}
    for(let i=0;i<NF;i++){const w=clamp(st.vel*.42,-1.35,1.35)*(Math.abs(st.vel)>.12?1:0),lag=3+5*rnd(i);tw[i]+=(w-tw[i])*(1-Math.exp(-dt*lag))}
    for(let n=0;n<COUNT;n++)lit[n]+=((st.over<0||!free?0:st.over===n?1:-1)-lit[n])*(1-Math.exp(-dt*7));
    const vx=(Ptr.x-lastX)/Math.max(dt,.004);lastX=Ptr.x;ripple+=((cur&&cur.film?0:clamp(vx*.10,-.20,.20)*Ptr.on)-ripple)*(1-Math.exp(-dt*5));if(calm)ripple=0;
    if(!free&&st.p>=1)wall();else ring(dt);flush();
  }

  /* ---- what the page asks for ---- */
  const move=(o,to,d,ease='none')=>new Promise(ok=>{gsap.to(o,{...to,duration:calm?.01:d,ease,overwrite:'auto',onComplete:ok})});
  function prepare(into){
    st.in=into;st.kind='roll';st.spin0=into?0:st.spin;const o=[...Array(NF).keys()];for(const i of o){ang[i]=wrap(place(i)+st.spin0);side[i]=ang[i]<0?-1:1;front[i]=into?0:1}
    o.sort((a,b)=>ang[a]-ang[b]);o.forEach((i,j)=>rank[i]=j);
  }
  const veil=(pic,d,delay=0)=>{const [low,top]=pic?pic.veil||[1,1]:[0,0];gsap.to(st,{low,top,duration:calm?.01:d,delay:calm?0:delay,ease:'none',overwrite:'auto'})};
  let count=0;
  // the brighter a picture is where words stand, the deeper the shadow under them
  const eye=document.createElement('canvas');eye.width=48;eye.height=32;const look=eye.getContext('2d',{willReadFrequently:true});
  async function shade(p,src){
    if(p.veil)return;
    try{
      const s=await(src.tiny||createImageBitmap(src,{resizeWidth:48,resizeHeight:32,resizeQuality:'medium'}));look.drawImage(s,0,0);s.close();
      const d=look.getImageData(0,0,48,32).data,r=crop(p.w/p.h,W/H,p.x,p.y),lin=v=>Math.pow(v/255,2.2);if(tall){r[0]=0;r[2]=1}
      const light=(x0,x1,y0,y1)=>{                                    // how bright it is there; the brighter spots decide
        const a=[],ya=Math.floor(lerp(r[1],r[3],y0)*32),yb=Math.max(ya+1,Math.ceil(lerp(r[1],r[3],y1)*32)),xa=Math.floor(lerp(r[0],r[2],x0)*48),xb=Math.max(xa+1,Math.ceil(lerp(r[0],r[2],x1)*48));
        for(let y=ya;y<Math.min(32,yb);y++)for(let x=xa;x<Math.min(48,xb);x++){const k=(y*48+x)*4;a.push(lin(d[k])*.2126+lin(d[k+1])*.7152+lin(d[k+2])*.0722)}
        return a.sort((a,b)=>a-b)[Math.floor(a.length*.9)]||0};
      const need=(l,k)=>(1-.13/Math.max(l,.13))/k;                    // k: how much of the shadow arrives at that height
      const low=tall?Math.max(need(light(0,1,.82,.9),.5),need(light(0,1,.9,.98),.7)):Math.max(need(light(.05,.3,.87,.95),.66),need(light(.78,.96,.88,.96),.567));
      const top=tall?need(light(0,1,0,.06),.62):Math.max(need(light(.66,.96,.01,.07),.58),need(light(.04,.2,.01,.06),.6)*.8);
      p.veil=[clamp(low,1,1.28),clamp(top,1,1.42)];if(p===cur&&st.low>.05)veil(p,.6);
    }catch(e){}
  }
  // is there a graphics chip that can draw this at all?
  const can=()=>{try{const g=document.createElement('canvas').getContext('webgl2');if(!g)return false;const x=g.getExtension('WEBGL_lose_context');if(x)x.loseContext();return true}catch(e){return false}};
  const api={st,can,init,size,draw,crop,ready:false,
    picture(src,o){const p={t:texture(1,src),no:++count,w:src.naturalWidth||src.width,h:src.naturalHeight||src.height,k:1,n:-1,...o};shown='';shade(p,src);if(src.close)src.close();return p},
    fill(p,src){p.t=texture(1,src);p.no=++count;shown='';shade(p,src);if(src.close)src.close();gsap.to(p,{k:1,duration:calm?.01:.5,ease:'none'})},
    frame(p,src){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,p.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);p.no=++count;shown=''},      // a film goes on
    reel,on:p=>p===cur||p===nxt,
    get film(){const p=nxt&&st.q>.55?nxt:cur;return st.kind==='pick'&&st.p>=1&&p&&p.film?p:null},                                    // the film one is looking at
    drop(p){if(!p||!p.t)return;if(p===cur||p===nxt||p===room)p.old=true;else{gl.deleteTexture(p.t);p.t=null}},
    get wall(){return cur},
    show(p){const old=cur;cur=p;nxt=null;st.q=0;st.lead=-1;fresh(p);if(old&&old!==p&&(old.old||old.once))api.drop(old)},
    // the wall splits into strips and rolls up; the strips turn over and are the projects. And the same way back.
    async rollIn(){prepare(true);room=cur;st.turn=-2.4;st.p=1;st.over=-1;veil(null,.6);await move(st,{p:0},3.1);st.spin=st.spin0+st.turn;st.vel=-.05;st.kind='free';const old=room;room=null;cur=null;if(old&&(old.old||old.once))api.drop(old)},
    async rollOut(pic){prepare(false);st.turn=0;st.p=0;room=cur=pic;veil(pic,.8,1.7);await move(st,{p:1},2.5);room=null},
    async open(n,pic){st.who=n;st.flip=false;st.kind='pick';cur=pic;nxt=null;fresh(pic);st.zoom=1;st.p=0;st.over=-1;const to=st.spin-wrap(STEP*n+st.spin);st.vel=0;gsap.to(st,{spin:to,duration:calm?.01:1.25,ease:'power2.inOut'});veil(pic,.7,1);await move(st,{p:1},1.75)},
    async shut(n,flip){st.who=n;st.flip=flip;st.kind='pick';st.q=0;st.info=0;st.spin=-STEP*n;st.vel=0;st.p=1;veil(null,.5);await move(st,{p:0},1.65);st.kind='free';st.flip=false},
    async blow(into){st.kind='blow';st.over=-1;if(into){st.p=1;await move(st,{p:0},1.7,'power1.out');st.kind='free'}else{st.p=0;await move(st,{p:1},1.1,'power1.in');api.show(null)}},
    async turn(pic,dir,d=1.35){
      const from=st.lead>=0?st.q:0;st.lead=-1;st.kind='pick';st.p=1;st.dir=dir;if(nxt!==pic)fresh(pic);nxt=pic;st.q=from;veil(pic,d);await move(st,{q:1},from?.25+.75*(1-from):d,from?'power2.out':'none');
      const old=cur;cur=nxt;nxt=null;st.q=0;st.zoom=1;if(old&&old!==cur&&(old.old||old.once))api.drop(old)},
    lead(pic,dir,q){if(nxt!==pic){fresh(pic);nxt=pic}st.dir=dir;st.lead=q},
    async back(){st.lead=-1;await move(st,{q:0},.2+.5*st.q,'power2.out');nxt=null},
    info(on,d=.95){return move(st,{info:on?1:0},d)},
    front(){let b=0,m=-2;const now=st.kind==='roll'&&st.in?st.spin0+st.turn:st.spin;for(let n=0;n<COUNT;n++){const c=Math.cos(STEP*n+now);if(c>m){m=c;b=n}}return b},
    face(n,d=.9){st.aim=1;st.vel=0;return new Promise(ok=>gsap.to(st,{spin:st.spin-wrap(STEP*n+st.spin),duration:calm?.01:d,ease:'power3.inOut',overwrite:'auto',onComplete(){st.aim=0;ok()}}))},
    at(x,y){let best=-1,z=-9;for(const h of hits){if(h.z<=z)continue;let s=0,ok=true;for(let i=0;i<4;i++){const a=h.p[i],b=h.p[(i+1)%4],c=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(c){if(s&&Math.sign(c)!==s){ok=false;break}s=Math.sign(c)}}if(ok){best=h.id;z=h.z}}return best},
    hit(x,y){let n=api.at(x,y);const r=Math.max(14,W*.012);for(const [a,b] of [[-r,0],[r,0],[0,-r],[0,r]])if(n<0)n=api.at(x+a,y+b);return n},                    // the gap between two pictures belongs to them
    get big(){return big},get tall(){return tall}
  };
  return api;
})();
