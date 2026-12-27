/* The page around it: where one is, how one gets from there to there, the words and the pointer. */
const home=$('#home'),canvas=$('#world'),ui=$('#ui'),brand=$('.brand'),menu=$('.menu'),mid=$('.mid'),names=$('.names'),box=$('.project'),words=$('.words'),page=$('.page'),cursor=$('.cursor');
const touch=matchMedia('(hover: none)').matches,tall=()=>W/H<.95,small=()=>tall()||W<=760;
const byId=id=>PROJECTS.findIndex(p=>p.id===id);

/* ---- addresses: real ones on the site itself, # where only one page can be served ---- */
const REAL=/(^|\.)(tikachokoshvili\.com|vercel\.app)$/.test(location.hostname);
const where=()=>(REAL?location.pathname:location.hash.slice(1)).replace(/^\/+|\/+$/g,'').replace(/^index\.html$/,'');
const link=to=>REAL?'/'+to:'#'+to;
const kind=to=>to===''?'home':to==='projects'?'ring':byId(to)>=0?'project':to==='about'||to==='contact'?'page':'home';

const Site={at:'',state:null,s:0,n:0,line:null,clock:0,t0:0,busy:false,queue:null,
  /* ---- pictures ---- */
  cache:new Map(),
  file(name,w){const f=IMG[name][2],need=w*.86;return `img/${name}-${f.find(x=>x>=need)||f[f.length-1]}.webp`},
  async picture(n,s){                                                 // picture s of project n, ready for the full screen
    if(!s)return this.cover(n);
    const key=n+'/'+s+'/'+W+'x'+H;if(this.cache.has(key))return this.cache.get(key);
    const p=PROJECTS[n],item=p.pics[s],one=typeof item==='string'&&!item.startsWith('draw-');
    const job=(async()=>{
      if(one){const [w,h]=IMG[item],im=await load(this.file(item,Math.max(W,H*w/h)*D));return World.picture(im,{x:.5,y:.55})}
      // two or three pictures side by side (one above the other on a phone), or a drawing on dark green
      const c=document.createElement('canvas'),x=c.getContext('2d'),q=Math.min(D,3000/Math.max(W,H));c.width=Math.round(W*q);c.height=Math.round(H*q);x.scale(q,q);x.imageSmoothingQuality='high';
      if(typeof item==='string'){const [w,h]=IMG[item],k=Math.min(W*(tall()?.86:.80)/w,H*(tall()?.6:.70)/h),im=await load(this.file(item,w*k*D));x.fillStyle='#343e3b';x.fillRect(0,0,W,H);x.drawImage(im,(W-w*k)/2,(H-h*k)/2-H*.02,w*k,h*k)}
      else{
        const gap=Math.max(5,Math.min(W,H)*.009),v=tall(),A=item.map(i=>IMG[i][0]/IMG[i][1]).map(a=>v?1/a:a),sum=A.reduce((a,b)=>a+b),L=(v?H:W)-gap*(item.length-1);let o=0;
        x.fillStyle='#0b0a09';x.fillRect(0,0,W,H);
        const ims=await Promise.all(item.map((i,j)=>{const a=IMG[i],l=L*A[j]/sum,w=v?W:l,h=v?l:H;return load(this.file(i,Math.max(w,h*a[0]/a[1])*D))}));
        ims.forEach((im,j)=>{const l=L*A[j]/sum,[w,h]=v?[W,l]:[l,H],a=im.naturalWidth/im.naturalHeight,r=World.crop(a,w/h,.5,.5);x.drawImage(im,r[0]*im.naturalWidth,r[1]*im.naturalHeight,(r[2]-r[0])*im.naturalWidth,(r[3]-r[1])*im.naturalHeight,v?0:o,v?o:0,w,h);o+=l+gap});
      }
      return World.picture(c,{x:.5,y:.5});
    })();
    this.cache.set(key,job);job.catch(()=>this.cache.delete(key));
    if(this.cache.size>9){const [k,old]=this.cache.entries().next().value;this.cache.delete(k);old.then(o=>World.drop(o))}
    return job;
  },
  covers:[],
  cover(n){                                                           // there at once, sharp as soon as the large file has arrived
    if(this.covers[n]&&(this.covers[n].t||this.covers[n].busy))return this.covers[n];
    const p=PROJECTS[n],[w,h]=IMG[p.pics[0]],c=this.covers[n]={t:null,w,h,x:p.pos[2],y:p.pos[3],n,k:0,busy:true};
    load(this.file(p.pics[0],Math.max(W,H*w/h)*D)).then(im=>{World.fill(c,im);c.busy=false;const o=this.kept=(this.kept||[]).filter(i=>i!==n);o.push(n);if(o.length>5){const k=o.shift();World.drop(this.covers[k]);this.covers[k]=null}},()=>{c.busy=false});
    return c;
  },
  warm(n,s){if(n<0||!PROJECTS[n].pics[s])return;if(s)this.picture(n,s).catch(()=>{});else this.cover(n)},

  /* ---- from there to there ---- */
  go(to,opt={}){
    if(kind(to)==='home')to='';
    if(this.busy){this.queue=[to,opt];return}
    if(to===this.at&&this.state)return;
    if(!opt.back){const u=link(to);if(REAL?location.pathname!==u:location.hash!==u)try{history.pushState(null,'',u)}catch(e){location.hash=u}}
    this.busy=true;document.body.classList.add('busy');
    this.move(this.state,kind(to),to).catch(e=>console.error(e)).then(()=>{this.busy=false;document.body.classList.remove('busy');if(this.queue){const q=this.queue;this.queue=null;this.go(...q)}});
  },
  async move(from,next,to){
    const before=this.at,n=byId(to),old=this.n;this.at=to;
    $$('a',menu).forEach(a=>{const on=a.dataset.go===to||(a.dataset.go==='projects'&&next==='project');if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
    const cover=next==='project'?this.cover(n):null;
    this.words(false);if(from==='project'){this.title(null);World.info(false)}if(from==='ring')this.label(null);if(from==='page')this.sheet(null);
    if(from==='home'){this.leave();if(next!=='ring')World.show(World.isRoom)}else if(next==='home')this.shot();
    this.state='on the way';
    if(from==='home'&&next==='ring'){gsap.delayedCall(calm?0:2.45,()=>this.state='ring');await World.rollIn()}
    else if(from==='ring'&&next==='home')await World.rollOut();
    else if(from==='ring'&&next==='project'){this.n=n;this.s=0;gsap.delayedCall(calm?0:1.15,()=>this.title(n));await World.open(n,cover)}
    else if(from==='project'&&next==='ring'){gsap.delayedCall(calm?0:1.2,()=>this.state='ring');await World.shut(old,this.s!==0)}
    else if(from==='ring'){await World.blow(false);World.show(null)}
    else if(next==='ring'){gsap.delayedCall(calm?0:.8,()=>this.state='ring');await World.blow(true)}
    else{const pic=next==='home'?World.isRoom:next==='project'?cover:null;if(next==='project'){this.n=n;this.s=0;gsap.delayedCall(calm?0:.7,()=>this.title(n))}await World.turn(pic,next==='home'?-1:1)}
    this.state=next;
    if(next==='home')this.arrive();if(next==='page')this.sheet(to);if(next==='project'){this.warm(n,1);this.s=0}
    if(next==='ring')this.shown=-1;
    names.inert=next!=='ring';
  },
  async step(d){                                                      // the next or the one before
    if(this.busy||this.state!=='project')return;const p=PROJECTS[this.n],s=this.s+d;
    if(s>=p.pics.length||s<0){const n=(this.n+(d>0?1:-1)+PROJECTS.length)%PROJECTS.length;this.go(PROJECTS[n].id);return}
    this.busy=true;cursor.classList.add('wait');let pic;try{pic=await this.picture(this.n,s)}catch(e){this.busy=false;return}finally{cursor.classList.remove('wait')}this.s=s;mark();await World.turn(pic,d>0?1:-1);this.busy=false;this.warm(this.n,s+1);
    if(this.queue){const q=this.queue;this.queue=null;this.go(...q)}
  },

  /* ---- the opening: it stops when one leaves and is finished when one comes back ---- */
  shot(){const L=this.line,t=L.len+4;L.tl.time(L.tl.duration());L.size();const on=Ptr.on;Ptr.on=0;L.draw(t);L.draw(t);Ptr.on=on;World.room([$('.room',home)])},
  leave(){
    const L=this.line,ink=$('.ink',home),on=Ptr.on;Ptr.on=0;L.draw(this.clock-this.t0);Ptr.on=on;World.room([$('.room',home),...(ink.style.visibility==='hidden'?[]:[ink])]);
    const a=$('.nm svg',home).getBoundingClientRect();home.style.visibility='hidden';canvas.style.visibility='visible';brand.style.visibility='visible';
    gsap.killTweensOf(brand);gsap.set(brand,{x:0,y:0,scale:1});gsap.set($('.nm',home),{opacity:1});const b=$('svg',brand).getBoundingClientRect();gsap.fromTo(brand,{x:a.left-b.left,y:a.top-b.top,scale:a.height/b.height},{x:0,y:0,scale:1,duration:calm?.01:1.5,ease:'slab'});
  },
  arrive(){
    const L=this.line;this.t0=this.clock-L.len-4;L.tl.time(L.tl.duration());
    const a=$('.nm svg',home).getBoundingClientRect(),b=$('svg',brand).getBoundingClientRect(),r=$('.ln p',home);
    home.style.visibility='visible';canvas.style.visibility='hidden';gsap.set($('.nm',home),{opacity:0});gsap.fromTo(r,{opacity:0},{opacity:1,duration:1});
    gsap.to(brand,{x:a.left-b.left,y:a.top-b.top,scale:a.height/b.height,duration:calm?.01:1.1,ease:'slab',onComplete(){gsap.set($('.nm',home),{opacity:1});brand.style.visibility='hidden';gsap.set(brand,{x:0,y:0,scale:1})}});
  },

  /* ---- words ---- */
  lines(el,on,d=0){const s=$$('.up>span',el);gsap.killTweensOf(s);if(on)gsap.fromTo(s,{yPercent:112},{yPercent:0,duration:calm?.01:.95,ease:'rise',stagger:.07,delay:d});else gsap.to(s,{yPercent:-112,duration:calm?.01:.4,ease:'power2.in',stagger:.03})},
  label(n){                                                           // the project in the middle of the ring
    if(n===this.shown)return;this.shown=n;clearTimeout(this.lt);
    if(n===null){this.lines(mid,false);this.lt=setTimeout(()=>mid.style.visibility='hidden',450);return}
    const p=PROJECTS[n];$('h2',mid).innerHTML=`<span class="up"><span>${p.name}</span></span>`;$('p',mid).innerHTML=`<span class="up"><span>${p.type}, ${p.year}</span></span>`;mid.style.visibility='visible';this.lines(mid,true);mark();
  },
  title(n){
    clearTimeout(this.tt2);if(n===null){this.lines(box,false);gsap.to('.tools,.step',{opacity:0,duration:.3});this.tt2=setTimeout(()=>box.style.visibility='hidden',450);return}
    const p=PROJECTS[n];$('h1',box).innerHTML=`<span class="up"><span>${p.name}</span></span>`;$('.meta',box).innerHTML=`<span class="up"><span>${p.type}, ${p.place}, ${p.year}</span></span>`;box.style.visibility='visible';this.lines(box,true);gsap.fromTo('.tools,.step',{opacity:0},{opacity:1,duration:.8,delay:.35});
    words.innerHTML=p.text.map(t=>`<p>${t}</p>`).join('')+`<dl>${[['Type',p.type],['Location',p.place],['Year',p.year],['Area',p.area],['Scope',p.scope]].filter(r=>r[1]).map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>`;mark();
  },
  words(on){
    if(on===this.told)return;this.told=on;$('.tell',box).setAttribute('aria-expanded',!!on);$('.tell',box).textContent=on?'Back to the picture':'About this project';words.setAttribute('aria-hidden',!on);clearTimeout(this.wt);
    if(this.state==='project')World.info(on);
    if(on){words.style.visibility='visible';gsap.fromTo(words.children,{opacity:0,y:22},{opacity:1,y:0,duration:.9,ease:'power2.out',stagger:.09,delay:calm?0:.4,overwrite:true})}else{if(words.children.length)gsap.to(words.children,{opacity:0,duration:.25,overwrite:true});this.wt=setTimeout(()=>words.style.visibility='hidden',280)}
  },
  sheet(to){if(!to){gsap.to(page,{opacity:0,duration:.3,onComplete(){page.style.visibility='hidden'}});return}$('p',page).textContent=to==='about'?'About comes after this step.':'Contact comes after this step.';page.style.visibility='visible';gsap.fromTo(page,{opacity:0},{opacity:1,duration:.8})},

  /* ---- time ---- */
  tick(now){
    const S=Site,d=Math.min(.25,(now-(S.last||now))/1000);S.last=now;S.frame(d);requestAnimationFrame(S.tick);
  },
  frame(d){
    const dt=Math.min(.05,d);this.clock+=d;Ptr.step(dt,this.clock);
    if(this.line&&home.style.visibility!=='hidden'){const t=calm?this.line.len+4:this.clock-this.t0;this.line.tl.time(Math.min(t,this.line.tl.duration()));this.line.draw(t,dt)}
    if(canvas.style.visibility==='visible')this.world(dt);
    pointer(dt);
  },
  world(dt){World.draw(dt);if(this.state==='ring'){const o=World.st.over,n=o>=0?o:World.front();if(this.shown<0||this.clock-(this.since||0)>.16||o>=0){if(n!==this.shown)this.since=this.clock;this.label(n)}}}
};

/* ---- the pointer ---- */
const cur={x:0,y:0,k:0,mode:''},svg=$('svg',cursor),stepBtn=$('.step',box);
const arcs=(n,on)=>{const g=n>1?Math.min(.16,.9/n):0;return [...Array(n).keys()].map(i=>{const a=(i/n)*Math.PI*2-Math.PI/2+g/2,b=((i+1)/n)*Math.PI*2-Math.PI/2-g/2,m=(a+b)/2,p=t=>`${(44*Math.cos(t)).toFixed(2)} ${(44*Math.sin(t)).toFixed(2)}`;return `<path class="${i===on?'on':''}" d="M${p(a)}A44 44 0 0 1 ${p(m)}A44 44 0 0 1 ${p(b)}"/>`}).join('')};
const ARROW='<path class="arrow" d="M-13 0H13M4 -8L13 0L4 8"/>';
function mark(){                                                      // one piece for each project, or for each picture of a project
  const inside=box.style.visibility==='visible'&&Site.state!=='ring',n=inside?PROJECTS[Site.n].pics.length:PROJECTS.length,on=inside?Site.s:Site.shown,key=(inside?'p':'r')+n;
  if(svg.dataset.k!==key){svg.dataset.k=key;svg.innerHTML=arcs(n,on)+ARROW;stepBtn.innerHTML=`<svg viewBox="-50 -50 100 100">${arcs(n,on)}${ARROW.replace('arrow','arrow on')}</svg>`}
  else for(const s of [svg,$('svg',stepBtn)])$$('path:not(.arrow)',s).forEach((p,i)=>p.classList.toggle('on',i===on));
}
function pointer(dt){
  const S=Site,st=S.state,over=World.st.over,on=!touch&&Ptr.ton&&!cur.off&&(st==='ring'||st==='project');let mode='';
  if(st==='ring')mode=World.st.held?'drag':over>=0?'open':'drag';else if(st==='project')mode=S.told&&Ptr.tx>.58?'':Ptr.tx<.5?'prev':'next';
  cur.x+=(Ptr.tx*W-cur.x)*(1-Math.exp(-dt*18));cur.y+=(Ptr.ty*H-cur.y)*(1-Math.exp(-dt*18));cur.k+=((on&&mode?1:0)-cur.k)*(1-Math.exp(-dt*10));
  cursor.style.opacity=cur.k;cursor.style.transform=`translate(${cur.x.toFixed(1)}px,${cur.y.toFixed(1)}px) scale(${(.6+.4*cur.k).toFixed(3)})`;
  document.body.classList.toggle('aim',!!(on&&mode));
  if(mode!==cur.mode){cur.mode=mode;$('b',cursor).textContent=mode==='open'?'Open':mode==='drag'?'Drag':'';const a=$('.arrow',svg);if(a){a.classList.toggle('on',mode==='prev'||mode==='next');a.style.transform=mode==='prev'?'rotate(180deg)':''}}
}

/* ---- hands ---- */
let grab=null,wheel=0,wheelAt=0,lock=0;
const onRing=()=>Site.state==='ring'&&!Site.gone;
canvas.addEventListener('pointerdown',e=>{if(e.button)return;grab={x:e.clientX,y:e.clientY,s:World.st.spin,at:performance.now(),lx:e.clientX,lt:performance.now(),v:0,far:0};if(onRing()){gsap.killTweensOf(World.st,'spin');World.st.aim=0;World.st.held=1}try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
canvas.addEventListener('pointermove',e=>{
  if(onRing()&&!(grab&&grab.far>6)){World.st.over=World.hit(e.clientX,e.clientY);Site.warm(World.st.over,0)}
  if(!grab)return;const dx=e.clientX-grab.x;grab.far=Math.max(grab.far,Math.hypot(dx,e.clientY-grab.y));
  if(World.st.held){const now=performance.now(),s=grab.s+dx/World.big*1.0,k=(e.clientX-grab.lx)/World.big/Math.max(.004,(now-grab.lt)/1000);grab.v=lerp(grab.v,k,.35);grab.lx=e.clientX;grab.lt=now;World.st.spin=s;World.st.vel=grab.v;if(grab.far>6)World.st.over=-1}
});
const drop=e=>{
  const g=grab;grab=null;const h=World.st.held;World.st.held=0;if(!g)return;
  if(h)World.st.vel=clamp(performance.now()-g.lt>90?0:g.v,-4,4);
  if(g.far<7){if(onRing()){const n=World.hit(e.clientX,e.clientY);if(n>=0)Site.go(PROJECTS[n].id)}else if(Site.state==='project'){if(!(Site.told&&(small()||e.clientX>W*.58)))Site.step(e.clientX<W*(touch?.3:.5)?-1:1)}return}
  if(Site.state==='project'&&Math.abs(e.clientX-g.x)>40)Site.step(e.clientX<g.x?1:-1);
};
canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',()=>{grab=null;World.st.held=0});
addEventListener('wheel',e=>{
  if(e.ctrlKey)return;const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,now=performance.now();
  if(onRing()){World.st.aim=0;World.st.vel=clamp(World.st.vel-d*.0042,-4.2,4.2);return}
  if(Site.state==='project'){if(now-wheelAt>160)wheel=0;wheelAt=now;if(now<lock)return;wheel+=d;if(Math.abs(wheel)>50){Site.step(wheel>0?1:-1);wheel=0;lock=now+1050}}
},{passive:true});
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key,s=Site.state,d=k==='ArrowRight'||k==='ArrowDown'?1:k==='ArrowLeft'||k==='ArrowUp'?-1:0;
  if(k==='Escape'){if(Site.told)Site.words(false);else if(s==='project')Site.go('projects');else if(s==='ring'||s==='page')Site.go('');return}
  if(s==='ring'){if(d){e.preventDefault();World.st.over=-1;World.face((World.front()+d+PROJECTS.length)%PROJECTS.length)}else if(k==='Enter'&&(document.activeElement===document.body))Site.go(PROJECTS[World.front()].id)}
  else if(s==='project'&&d){e.preventDefault();Site.step(d)}
});
document.addEventListener('click',e=>{const a=e.target.closest('[data-go]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();Site.go(a.dataset.go)});
$('.shut',box).addEventListener('click',()=>Site.go('projects'));$('.tell',box).addEventListener('click',()=>Site.words(!Site.told));stepBtn.addEventListener('click',()=>Site.step(1));
ui.addEventListener('pointerover',e=>{cur.off=!!e.target.closest('a,button')});ui.addEventListener('pointerout',()=>{cur.off=false});
addEventListener('popstate',()=>Site.go(where(),{back:true}));if(!REAL)addEventListener('hashchange',()=>Site.go(where(),{back:true}));

names.innerHTML=PROJECTS.map(p=>`<li><a data-go="${p.id}" href="${link(p.id)}">${p.name}</a></li>`).join('');names.inert=true;
$$('a',names).forEach((a,i)=>a.addEventListener('focus',()=>{if(onRing()){World.st.over=-1;World.face(i)}}));
if(REAL){$$('[data-go]').forEach(a=>a.href=link(a.dataset.go))}
brand.innerHTML=`<svg viewBox="0 -790 ${LETTERS.w} 1010" role="img" aria-label="${NAME}">${LETTERS.p.map(d=>`<path d="${d}"/>`).join('')}</svg>`;

let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(async()=>{
  if(!Site.ready)return;
  W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,2);World.size();ring_();if(home.style.visibility!=='hidden')Site.line.size();
  if(Site.state==='project')World.show(await Site.picture(Site.n,Site.s))},140)});
const ring_=()=>document.documentElement.style.setProperty('--mid',tall()?'44%':'41.5%');

(async()=>{
  ring_();const sheet=load('img/ring.webp');
  await Promise.race([document.fonts.ready.then(()=>Promise.all([document.fonts.load('700 30px "Libre Bodoni"'),document.fonts.load('300 17px "Source Sans 3"')])),new Promise(r=>setTimeout(r,2500))]);
  Site.line=await Openings[0].make(home);Site.t0=Site.clock;Site.line.tl.time(0);
  gsap.fromTo(menu,{opacity:0},{opacity:1,duration:1.4,delay:calm?0:2.1});
  const first=where();Site.at='';Site.state='home';
  if(!TEST)requestAnimationFrame(Site.tick);
  World.init(canvas,await sheet);
  if(kind(first)!=='home'){                                           // somebody opened a link to a page inside
    home.style.visibility='hidden';canvas.style.visibility='visible';brand.style.visibility='visible';gsap.killTweensOf(menu);gsap.set(menu,{opacity:1});World.show(null);World.st.kind='pick';World.st.p=1;Site.state='page';Site.go(first,{back:true});
  }
  if(TEST){gsap.ticker.sleep();gsap.globalTimeline.pause();window.Step=async(sec,dt=1/30)=>{for(let k=Math.max(1,Math.round(sec/dt));k--;){gsap.globalTimeline.time(gsap.globalTimeline.time()+dt);Site.frame(dt);await null;await null;await new Promise(r=>setTimeout(r,0))}}}
  Site.ready=true;
})();
