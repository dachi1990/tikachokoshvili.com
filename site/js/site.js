/* The page around it: where one is, how one gets from there to there, the words, the pointer and the hands. */
const home=$('#home'),canvas=$('#world'),ui=$('#ui'),brand=$('.brand'),menu=$('.menu'),flag=$('.lang'),more=$('.more'),fold=$('.fold'),mid=$('.mid'),names=$('.names'),box=$('.project'),words=$('.words'),about=$('.about'),cursor=$('.cursor'),step=$('.step'),said=$('.now');
const tall=()=>W/H<.95,small=()=>tall()||(W<=760&&H>480);
const byId=id=>PROJECTS.findIndex(p=>p.id===id);
flag.innerHTML=[...Array(23).keys()].map(i=>`<i style="--i:${i}"></i>`).join('');

/* ---- addresses: real ones on the site itself, # where only one page can be served. Georgian lives under ka/ ---- */
const REAL=/(^|\.)(tikachokoshvili\.com|vercel\.app)$/.test(location.hostname);
const where=()=>{const p=(REAL?location.pathname:location.hash.slice(1)).replace(/index\.html$/,'').split('/').filter(Boolean),ka=p[0]==='ka';if(ka)p.shift();return {lang:ka?1:0,to:kind(p[0]||'')==='home'?'':p[0],bare:!p.length&&!ka}};
const link=(to,l=LANG)=>(REAL?'/':'#')+[l?'ka':'',to].filter(Boolean).join('/');
const kind=to=>to==='projects'?'ring':to==='about'||to==='contact'?to:byId(to)>=0?'project':'home';
const ORDER={home:0,about:1,ring:2,project:2,contact:3},drawn=k=>k==='home'||k==='contact';       // drawn: these two are the drawing, all others the wall

const Site={at:'',state:null,s:0,n:0,line:null,clock:0,t0:0,busy:false,queue:null,
  /* ---- pictures ---- */
  cache:new Map(),
  file(name,w){const f=IMG[name][2],need=Math.min(w*.86,touch&&Math.min(W,H)<600?1700:9999);return `img/${name}-${f.find(x=>x>=need)||f[f.length-1]}.webp`},
  async picture(n,s){                                                 // picture s of project n, ready for the full screen
    if(!s)return this.cover(n);if(Film.is(PROJECTS[n].pics[s]))return Film.get(PROJECTS[n].pics[s]);
    const key=n+'/'+s+'/'+W+'x'+H;if(this.cache.has(key))return this.cache.get(key);
    const p=PROJECTS[n],item=p.pics[s],one=typeof item==='string'&&!item.startsWith('draw-')&&!(calm&&tall());
    const job=(async()=>{
      if(one){const [w,h]=IMG[item];return World.picture(await pixels(this.file(item,Math.max(W,H*w/h)*D)),{x:.5,y:.55})}
      // two or three pictures side by side (one above the other on a phone), or a drawing on dark green
      const c=document.createElement('canvas'),x=c.getContext('2d'),q=Math.min(D,3000/Math.max(W,H));c.width=Math.round(W*q);c.height=Math.round(H*q);x.scale(q,q);x.imageSmoothingQuality='high';
      if(typeof item==='string'){const plan=item.startsWith('draw-'),[w,h]=IMG[item],k=plan?Math.min(W*(tall()?.88:.80)/w,H*(tall()?.6:.70)/h):W/w,im=await pixels(this.file(item,w*k*D));x.fillStyle=plan?'#343e3b':'#0b0a09';x.fillRect(0,0,W,H);x.drawImage(im,(W-w*k)/2,(H-h*k)/2-H*(tall()?.05:.02),w*k,h*k);if(im.close)im.close()}
      else{
        const gap=Math.max(5,Math.min(W,H)*.009),v=tall(),A=item.map(i=>IMG[i][0]/IMG[i][1]).map(a=>v?1/a:a),sum=A.reduce((a,b)=>a+b),L=(v?H:W)-gap*(item.length-1);let o=0;
        x.fillStyle='#0b0a09';x.fillRect(0,0,W,H);
        const ims=await Promise.all(item.map((i,j)=>{const a=IMG[i],l=L*A[j]/sum,w=v?W:l,h=v?l:H;return pixels(this.file(i,Math.max(w,h*a[0]/a[1])*D))}));
        ims.forEach((im,j)=>{const l=L*A[j]/sum,[w,h]=v?[W,l]:[l,H];this.lay(x,im,v?0:o,v?o:0,w,h,.5,.5);o+=l+gap});
      }
      return World.picture(c,{x:.5,y:.5});
    })();
    this.cache.set(key,job);job.catch(()=>this.cache.delete(key));
    if(this.cache.size>7){const [k,old]=this.cache.entries().next().value;this.cache.delete(k);old.then(o=>World.drop(o),()=>{})}
    return job;
  },
  lay(x,im,l,t,w,h,px,py){const a=im.naturalWidth||im.width,b=im.naturalHeight||im.height,r=World.crop(a/b,w/h,px,py);x.drawImage(im,r[0]*a,r[1]*b,(r[2]-r[0])*a,(r[3]-r[1])*b,l,t,w,h);if(im.close)im.close()},
  covers:[],kept:[],
  cover(n){                                                           // there at once, sharp as soon as the large file has arrived
    if(this.covers[n]&&(this.covers[n].t||this.covers[n].busy))return this.covers[n];
    const p=PROJECTS[n],[w,h]=IMG[p.pics[0]],c=this.covers[n]={t:null,w,h,x:p.pos[2],y:p.pos[3],n,k:0,busy:true};
    pixels(this.file(p.pics[0],Math.max(W,H*w/h)*D)).then(im=>{World.fill(c,im);c.busy=false;this.kept=this.kept.filter(i=>i!==n);this.kept.push(n);if(this.kept.length>5){const k=this.kept.shift();World.drop(this.covers[k]);this.covers[k]=null}},()=>{c.busy=false});
    return c;
  },
  warm(n,s){if(n<0||!PROJECTS[n].pics[s])return;if(s)this.picture(n,s).catch(()=>{});else this.cover(n)},
  faces:[],
  face(k){                                                            // Tika's photo: the left third of the wall, on a phone all of it
    const key=W+'x'+H;if(this.faces.key!==key){this.faces.forEach(f=>f.then(World.drop));this.faces=[];this.faces.key=key}
    return this.faces[k]||(this.faces[k]=pixels(`img/${['portrait-sofa','portrait-red'][k]}.webp`).then(im=>{
      const c=document.createElement('canvas'),x=c.getContext('2d'),q=Math.min(D,3000/Math.max(W,H)),v=small()&&tall();c.width=Math.round(W*q);c.height=Math.round(H*q);x.scale(q,q);x.imageSmoothingQuality='high';x.fillStyle='#0b0a09';x.fillRect(0,0,W,H);
      this.lay(x,im,0,0,v?W:W/3,H,...[[.62,.9],[.6,.55]][k]);return World.picture(c,{x:.5,y:.5,still:true,veil:v?[1,.9]:[0,.75]})}));
  },

  /* ---- from there to there ---- */
  worldly:null,
  world(){return this.worldly||(this.worldly=this.sheet.then(im=>World.init(canvas,im)))},
  go(to,opt={}){
    const k=kind(to);if(k==='home')to='';
    if(fold.on)foldOut(false);
    if(this.busy){this.queue=[to,opt];this.wants=0;if(this.skip)this.skip();this.hurry();return}      // no click is lost: what still moves hurries up, then it is their turn
    if(to===this.at&&this.state)return;
    this.busy=true;this.wants=0;this.asked=false;gsap.globalTimeline.timeScale(1);
    if(!opt.back)this.address(to);
    this.move(this.state,k,to,opt).catch(e=>console.error(e)).then(()=>this.done());
  },
  wants:0,
  hurry(){if(!calm)gsap.globalTimeline.timeScale(3)},
  done(){                                                             // a movement has ended: is there something somebody has asked for meanwhile?
    this.busy=false;gsap.globalTimeline.timeScale(1);const q=this.queue,d=Math.sign(this.wants),t=this.asked,f=this.sought;this.queue=null;this.asked=this.sought=false;
    if(q)this.go(...q);else if(this.state==='project'){if(f)this.see();else if(t)this.words(true);else if(d){this.wants-=d;this.step(d)}}
  },
  address(to,swap){const u=link(to);try{if((REAL?location.pathname:location.hash)!==u)history[swap?'replaceState':'pushState'](null,'',u)}catch(e){if(!REAL)location.hash=u}},
  headline(){const k=kind(this.at),n=byId(this.at);document.title=k==='home'?tr(UI.name)+', '+(LANG?tr(UI.role):'architect and interior designer'):(k==='project'?tr(PROJECTS[n].name):tr(UI[k==='ring'?'projects':k]))+', '+tr(UI.name);
    for(const a of $$('[data-go]',ui)){const g=a.dataset.go;if(g&&(g===this.at||(g==='projects'&&k==='project')))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}},
  async move(from,next,to,opt){
    const n=byId(to),old=this.n,dir=opt.dir||(next==='project'&&from==='project'?1:Math.sign(ORDER[next]-ORDER[from])||1);this.at=to;this.headline();
    const cover=next==='project'&&this.worldly?this.cover(n):null;
    if(!this.worldly)cursor.classList.add('wait');await this.world();cursor.classList.remove('wait');if(drawn(next))await this.lined;
    // the words of the old page go
    this.words(false);if(from==='project'){this.title(null);if(World.st.info&&next!=='ring')World.info(false)}if(from==='ring')this.label(null);if(from==='about')this.leaf(false);stepper(null);
    // a page that is a drawing hands its picture over to the wall
    if(drawn(from))this.leave(from);
    this.state='on the way';let pic=null;const soon=(s,f)=>gsap.delayedCall(calm?0:s,f);
    if(next==='home')pic=this.shot();else if(next==='about')pic=await this.face(0);else if(next==='project')pic=cover||this.cover(n);
    if(next==='project'){this.n=n;this.s=0}
    if(next==='ring'){
      if(from==='project'){if(World.st.info>.02)await World.info(false,.5);soon(1.2,()=>this.state='ring');await World.shut(old,this.s!==0)}
      else if(from){soon(2.45,()=>this.state='ring');await World.rollIn()}
      else{soon(.8,()=>this.state='ring');await World.blow(true)}
    }else if(from==='ring'){
      if(next==='project'){soon(1.15,()=>this.title(n));await World.open(n,pic)}
      else if(pic){if(next==='about')soon(1.7,()=>this.leaf(true));await World.rollOut(pic)}
      else await World.blow(false);
    }else{if(next==='project')soon(.7,()=>this.title(n));if(next==='about')soon(.75,()=>this.leaf(true));await World.turn(pic,dir)}
    this.state=next;names.inert=next!=='ring';
    if(drawn(next))this.arrive(next);if(next==='project')this.warm(n,1);if(next==='ring')this.shown=-1;if(next==='about')this.face(1);
  },
  beside(d){const p=PROJECTS[this.n],s=this.s+d;return s<0||s>=p.pics.length?this.cover((this.n+d+PROJECTS.length)%PROJECTS.length):this.picture(this.n,s)},
  see(){                                                              // straight to the film of this project
    const s=Film.of(this.n);if(s<0)return;if(this.busy){this.sought=true;this.hurry();return}
    if(this.told&&small())this.words(false);if(this.s===s)Film.again();else this.step(Math.sign(s-this.s),s);
  },
  async step(d,to){                                                   // the next picture or the one before; after the last one the next project
    if(this.busy&&this.state==='project'&&!this.queue&&this.clock-this.began>.35){this.wants=clamp(this.wants+d,-2,2);this.hurry()}
    if(this.busy||this.state!=='project')return;const p=PROJECTS[this.n],s=to===undefined?this.s+d:to;this.began=this.clock;
    if(s>=p.pics.length||s<0){this.go(PROJECTS[(this.n+d+PROJECTS.length)%PROJECTS.length].id,{dir:d});return}
    this.busy=true;cursor.classList.add('wait');let pic;try{pic=await Promise.race([this.picture(this.n,s),new Promise(r=>this.skip=r)])}catch(e){}finally{cursor.classList.remove('wait');this.skip=null}
    if(!pic){World.back();this.done();return}                          // it did not arrive, or somebody wants to go elsewhere
    this.s=s;mark();this.tell();await World.turn(pic,d);this.warm(this.n,s+1);this.done();
  },

  /* ---- the drawing: it stops when one leaves and is finished when one comes back ---- */
  snap(){const a=$('.room',home),b=$('.ink',home),c=document.createElement('canvas'),x=c.getContext('2d');c.width=a.width;c.height=a.height;x.drawImage(a,0,0);if(b.style.visibility!=='hidden'){x.globalAlpha=+b.style.opacity||1;x.drawImage(b,0,0,c.width,c.height)}return World.picture(c,{x:.5,y:.5,still:true,once:true,veil:[0,0]})},
  shot(){const L=this.line,on=Ptr.on;L.set('home');L.size();L.tl.time(L.tl.duration());Ptr.on=0;L.draw(L.len+4,true);L.draw(L.len+4,true);Ptr.on=on;return this.snap()},
  leave(from){
    const L=this.line,on=Ptr.on;if(from==='home')Ptr.on=0;L.draw(this.clock-this.t0,true);Ptr.on=on;World.show(this.snap());
    const a=from==='home'&&$('.nm svg',home).getBoundingClientRect();home.style.visibility='hidden';canvas.style.visibility='visible';brand.style.visibility='visible';
    if(a){gsap.killTweensOf(brand);gsap.set(brand,{x:0,y:0,scale:1,opacity:1});$('.nm',home).style.opacity=1;const b=$('svg',brand).getBoundingClientRect();gsap.fromTo(brand,{x:a.left-b.left,y:a.top-b.top,scale:a.height/b.height},{x:0,y:0,scale:1,duration:calm?.01:1.5,ease:'slab'})}
  },
  arrive(k){
    const L=this.line;home.style.visibility='visible';canvas.style.visibility='hidden';World.show(null);
    if(k==='contact'){L.set(k);L.tl.time(0);this.t0=this.clock;return}
    this.t0=this.clock-L.len-4;L.tl.time(L.tl.duration());stepper('home');
    const a=$('.nm svg',home).getBoundingClientRect(),b=$('svg',brand).getBoundingClientRect();
    $('.nm',home).style.opacity=0;gsap.fromTo($('.ro',home),{opacity:0},{opacity:1,duration:1});
    gsap.to(brand,{x:a.left-b.left,y:a.top-b.top,scale:a.height/b.height,duration:calm?.01:1.1,ease:'slab',onComplete(){$('.nm',home).style.opacity=1;brand.style.visibility='hidden';gsap.set(brand,{x:0,y:0,scale:1})}});
  },

  /* ---- words ---- */
  lines(el,on,d=0){const s=$$('.up>span',el);gsap.killTweensOf(s);if(on)gsap.fromTo(s,{yPercent:118},{yPercent:0,duration:calm?.01:.95,ease:'rise',stagger:.07,delay:d});else gsap.to(s,{yPercent:-118,duration:calm?.01:.4,ease:'power2.in',stagger:.03})},
  label(n){                                                           // the project in the middle of the ring
    if(n===this.shown)return;this.shown=n;clearTimeout(this.lt);
    if(n===null){this.lines(mid,false);this.lt=setTimeout(()=>mid.style.visibility='hidden',450);return}
    const p=PROJECTS[n];$('h2',mid).innerHTML=up(tr(p.name));$('p',mid).innerHTML=up(tr(p.type)+', '+p.year);mid.style.visibility='visible';this.lines(mid,true);mark();
  },
  title(n){
    clearTimeout(this.tt);if(n===null){this.lines(box,false);gsap.to('.tools',{opacity:0,duration:.3});this.tt=setTimeout(()=>box.style.visibility='hidden',450);return}
    const p=PROJECTS[n];$('h1',box).innerHTML=up(tr(p.name));$('.meta',box).innerHTML=up([tr(p.type),tr(p.place),p.year].join(', '));box.style.visibility='visible';this.lines(box,true);gsap.fromTo('.tools',{opacity:0},{opacity:1,duration:.8,delay:.35});stepper('project');
    words.innerHTML=`<div>${tr(p.text).map(t=>`<p>${nb(t)}</p>`).join('')}<dl>${['type','place','year','area','scope'].filter(k=>p[k]).map(k=>`<dt>${tr(UI[k])}</dt><dd>${tr(p[k])}</dd>`).join('')}${Film.of(n)<0?'':`<dt>${tr(UI.film)}</dt><dd><button type="button" data-film>${tr(UI.before)}</button></dd>`}</dl></div>`;this.tell();
  },
  offer(){const s=Film.of(this.n);$('.see',box).classList.toggle('on',s>=0&&s!==this.s&&!this.told)},
  tell(){const p=PROJECTS[this.n],a=[].concat(p.pics[this.s]);this.offer();said.textContent=`${tr(UI.picture)} ${this.s+1}/${p.pics.length}. ${a.map(i=>tr(CAPTIONS[i])).join('. ')}`},
  words(on){
    if(!!on===!!this.told)return;this.told=on;const b=$('.tell',box);b.setAttribute('aria-expanded',!!on);b.textContent=tr(on?UI.less:UI.more);words.setAttribute('aria-hidden',!on);clearTimeout(this.wt);this.offer();
    const here=this.state==='project',c=$$('p,dl',words);if(here){World.info(on);stepper(on?null:'project')}this.lift(on,here);
    if(on){words.scrollTop=0;words.style.visibility='visible';gsap.fromTo(c,{opacity:0,y:22},{opacity:1,y:0,duration:.9,ease:'power2.out',stagger:.09,delay:calm?0:.4,overwrite:true})}else{if(c.length)gsap.to(c,{opacity:0,duration:.25,overwrite:true});this.wt=setTimeout(()=>words.style.visibility='hidden',280)}
  },

  lift(on,slow=true){                                                 // on a small screen the name of the project goes up and stands over its text
    const h=$('.head',box),top=Math.round(Math.max(76,H*.1));let y=0;
    if(small()){words.style.top=top+h.offsetHeight+Math.round(H*.03)-18+'px';if(on)y=top-h.offsetTop}else words.style.top='';
    if(slow)gsap.to(h,{y,duration:calm?.01:1.05,ease:'slab',overwrite:true});else gsap.set(h,{y,delay:on?0:.45,overwrite:true});
  },

  /* ---- about: the photo stands still, the text moves past it ---- */
  leaf(on){
    clearTimeout(this.at2);
    if(!on){gsap.to(about,{opacity:0,duration:.3});this.at2=setTimeout(()=>about.style.visibility='hidden',320);if(World.st.info>.5){World.show(null)}World.st.info=0;this.open=false;return}
    aboutText();about.scrollTop=0;about.style.visibility='visible';gsap.killTweensOf(about);gsap.set(about,{opacity:1});this.turned=0;this.open=true;this.lines(about,true,.05);about.focus({preventScroll:true});
  },
  read(){                                                             // called while one reads: the photo turns over, on a phone the fins open under the text
    if(!this.open||this.busy&&this.state!=='about')return;const y=about.scrollTop,end=about.scrollHeight-H,k=y>end*.5?1:0;
    if(tall()){
      World.st.info=k?1-part(y,end-H*.62,end-H*.04):part(y,H*.04,H*.6);
      if(k!==this.turned){this.turned=k;this.face(k).then(f=>{if(this.open&&this.turned===k)World.show(f)})}
    }else if(k!==this.turned&&!this.turning){this.turned=k;this.turning=true;this.face(k).then(f=>this.open?World.turn(f,k?1:-1,1.5):0).then(()=>{this.turning=false;if(this.open)this.read()})}
  },

  /* ---- the two languages ---- */
  speak(l,first){
    if(l===LANG&&!first)return;LANG=l;if(!first){try{localStorage.setItem('lang',l?'ka':'en')}catch(e){}this.address(this.at,true)}
    if(first){dress();return}
    const all=[ui,$('.ln',home)];gsap.to(all,{opacity:0,duration:calm?.01:.28,overwrite:true,onComplete:()=>{
      dress();const k=this.state,L=this.line;
      if(L&&drawn(k)){L.set(k);L.tl.time(Math.min(this.clock-this.t0,L.tl.duration()))}
      if(k==='ring'){const n=this.shown;this.shown=-1;this.label(n>=0&&n!==null?n:World.front())}if(k==='project'){const t=this.told;this.told=false;this.title(this.n);if(t)this.words(true)}
      if(this.open){const f=about.scrollTop/Math.max(1,about.scrollHeight-H);aboutText();about.scrollTop=f*(about.scrollHeight-H);this.lines(about,true)}
      gsap.to(all,{opacity:1,duration:calm?.01:.6})}});
  },

  /* ---- time ---- */
  tick(now){const S=Site,d=Math.min(.25,(now-(S.last||now))/1000);S.last=now;S.frame(d);requestAnimationFrame(S.tick)},
  frame(d){
    const dt=Math.min(.05,d);this.clock+=d;Ptr.step(dt,this.clock);
    if(this.line&&this.line.kind&&home.style.visibility!=='hidden'){const L=this.line,t=calm?L.len+4:this.clock-this.t0;L.tl.time(Math.min(t,L.tl.duration()));L.draw(t)}
    if(canvas.style.visibility==='visible'&&World.ready){Film.tick();World.draw(dt);
      if(this.state==='ring'){const o=World.st.over,n=o>=0?o:World.front();if(this.shown<0||this.clock-(this.since||0)>.16||o>=0){if(n!==this.shown)this.since=this.clock;this.label(n)}}}
    pointer(dt);
  }
};
const up=t=>`<span class="up"><span>${t}</span></span>`,nb=t=>t.replace(/\d{4}[-–]\d{4}|[\w\u00c0-\u024f]+-[\u10d0-\u10ff]+/g,'<span class="nb">$&</span>');      // nb: 2018–2024 or Häcker-ის stay on one line

/* ---- the texts that are always there ---- */
const LINKS=()=>['about','projects','contact'].map(k=>`<a data-go="${k}" href="${link(k)}">${tr(UI[k])}</a>`).join('');
function dress(){
  document.documentElement.lang=LANG?'ka':'en';
  brand.innerHTML=`<svg viewBox="0 -790 ${LETTERS[LANG].w} 1010" role="img" aria-label="${tr(UI.name)}">${LETTERS[LANG].p.map(d=>`<path d="${d}"/>`).join('')}</svg>`;brand.href=link('');
  menu.setAttribute('aria-label',tr(UI.main));menu.innerHTML=LINKS();
  flag.dataset.lang=1-LANG;flag.lang=LANG?'en':'ka';flag.title=LANG?'English':'ქართული';flag.setAttribute('aria-label',flag.title);
  more.textContent=tr(fold.on?UI.close:UI.menu);
  $('nav',fold).innerHTML=LINKS().replace(/<a ([^>]*)>([^<]*)<\/a>/g,(m,a,t)=>`<a ${a}>${up(t)}</a>`);
  $('.foot',fold).innerHTML=`<p><button type="button" data-lang="0" lang="en"${LANG?'':' aria-current="true"'}>English</button><button type="button" data-lang="1" lang="ka"${LANG?' aria-current="true"':''}>ქართული</button></p><a href="mailto:${CONTACT.mail}">${CONTACT.mail}</a>`;
  $('.see',box).textContent=tr(UI.before);Film.label();$('.tell',box).textContent=tr(Site.told?UI.less:UI.more);$('.shut',box).textContent=tr(UI.close);
  names.setAttribute('aria-label',tr(UI.projects));names.innerHTML=PROJECTS.map(p=>`<li><a data-go="${p.id}" href="${link(p.id)}">${tr(p.name)}</a></li>`).join('');names.inert=Site.state!=='ring';
  $$('a',names).forEach((a,i)=>a.addEventListener('focus',()=>{if(onRing()){World.st.over=-1;World.face(i)}}));
  step.setAttribute('aria-label',tr(step.mode==='home'?UI.enter:UI.next));cur.mode='-';Site.headline();
}
function aboutText(){
  about.innerHTML=`<h1 class="sr">${tr(UI.about)}</h1><p class="lead">${tr(ABOUT.lead)}</p>
  <section class="row"><i></i><div class="say">${tr(ABOUT.text).map(t=>`<p>${nb(t)}</p>`).join('')}</div></section>
  ${ABOUT.lists.map(l=>`<section class="row"><h2>${tr(l.head)}</h2>${l.line?`<p class="line">${l.line.join(', ')}</p>`:`<ul>${l.items.map(i=>`<li><b>${nb(tr(i.what))}</b><span>${nb(tr(i.when))}</span>${i.text?`<p>${nb(tr(i.text))}</p>`:''}</li>`).join('')}</ul>`}</section>`).join('')}
  <section class="end"><p>${tr(CONTACT.text)}</p><a data-go="contact" href="${link('contact')}">${tr(UI.contact)}</a></section>`;
  // the first sentence comes up line by line
  const lead=$('.lead',about),w=tr(ABOUT.lead).split(' ');lead.innerHTML=w.map(x=>`<s>${x}</s>`).join(' ');const L=[];let y=null;
  $$('s',lead).forEach((s,i)=>{if(s.offsetTop!==y){y=s.offsetTop;L.push([])}L[L.length-1].push(w[i])});lead.innerHTML=L.map(l=>up(l.join(' '))).join(' ');
  $$('.row,.end',about).forEach(r=>{if(calm)r.classList.add('in');else seen.observe(r)});
}
const seen=new IntersectionObserver(E=>E.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}}),{root:about,rootMargin:'0px 0px -7% 0px'});
about.addEventListener('scroll',()=>Site.read(),{passive:true});

/* ---- the menu of a phone: six fins close over the page ---- */
fold.insertAdjacentHTML('afterbegin',[0,1,2,3,4,5].map(i=>`<i style="left:${(i*16.667).toFixed(3)}%"></i>`).join(''));
function foldOut(on){
  if(!!fold.on===on)return;fold.on=on;more.setAttribute('aria-expanded',on);more.textContent=tr(on?UI.close:UI.menu);
  const f=$$('i',fold),t=$$('nav .up>span',fold),o=$('.foot',fold);gsap.killTweensOf([...f,...t,o,fold]);
  if(on){fold.style.visibility='visible';gsap.fromTo(f,{rotateY:90,backgroundColor:'#000'},{rotateY:0,backgroundColor:'#12100f',duration:calm?.01:.72,ease:'slab',stagger:calm?0:.045});gsap.fromTo(t,{yPercent:118},{yPercent:0,duration:calm?.01:.95,ease:'rise',stagger:.07,delay:calm?0:.42});gsap.fromTo(o,{opacity:0},{opacity:1,duration:.6,delay:calm?0:.75});if(!touch)$('nav a',fold).focus({preventScroll:true})}
  else{gsap.to(t,{yPercent:-118,duration:calm?.01:.3,ease:'power2.in',stagger:.02});gsap.to(o,{opacity:0,duration:.2});gsap.to(f,{rotateY:-90,backgroundColor:'#000',duration:calm?.01:.7,ease:'slab',stagger:calm?0:.045,delay:calm?0:.12,onComplete(){fold.style.visibility='hidden'}})}
}
more.addEventListener('click',()=>foldOut(!fold.on));

/* ---- the pointer ---- */
const cur={x:0,y:0,k:0,mode:''},svg=$('svg',cursor);
const arcs=(n,on)=>{const g=n>1?Math.min(.16,.9/n):0;return [...Array(n).keys()].map(i=>{const a=(i/n)*Math.PI*2-Math.PI/2+g/2,b=((i+1)/n)*Math.PI*2-Math.PI/2-g/2,m=(a+b)/2,p=t=>`${(44*Math.cos(t)).toFixed(2)} ${(44*Math.sin(t)).toFixed(2)}`;return `<path class="${i===on?'on':''}" d="M${p(a)}A44 44 0 0 1 ${p(m)}A44 44 0 0 1 ${p(b)}"/>`}).join('')};
const ARROW='<path class="arrow" d="M-13 0H13M4 -8L13 0L4 8"/>';
function mark(){                                                      // one piece for each project, or for each picture of a project
  const inside=box.style.visibility==='visible'&&Site.state!=='ring',n=inside?PROJECTS[Site.n].pics.length:PROJECTS.length,on=inside?Site.s:Site.shown,key=(inside?'p':'r')+n;
  if(svg.dataset.k!==key){svg.dataset.k=key;svg.innerHTML=arcs(n,on)+ARROW;step.innerHTML=`<svg viewBox="-50 -50 100 100">${arcs(n,on)}${ARROW.replace('arrow','arrow on')}</svg>`}
  else for(const s of [svg,$('svg',step)])$$('path:not(.arrow)',s).forEach((p,i)=>p.classList.toggle('on',i===on));
}
function stepper(m){step.mode=m;if(m){mark();step.setAttribute('aria-label',tr(m==='home'?UI.enter:UI.next))}gsap.to(step,{autoAlpha:m?1:0,duration:m?.8:.3,delay:m?.3:0,overwrite:true})}
function pointer(dt){
  const S=Site,st=S.state,over=World.st.over,on=!touch&&Ptr.ton&&!cur.off&&(st==='ring'||st==='project');let mode='',idle=false;
  if(st==='ring')mode=World.st.held?'drag':over>=0?'open':'drag';else if(st==='project'){mode=S.told&&Ptr.tx>.58?'':Ptr.tx<.5?'prev':'next';if(Film.hit(Ptr.tx*W)){mode='film';idle=!Film.halted&&S.clock-(cur.at||0)>1.3}}      // over a film that plays the pointer gets out of the way
  cur.x+=(Ptr.tx*W-cur.x)*(1-Math.exp(-dt*18));cur.y+=(Ptr.ty*H-cur.y)*(1-Math.exp(-dt*18));cur.k+=((on&&mode&&!idle?1:0)-cur.k)*(1-Math.exp(-dt*10));
  if(cur.k>.002||cur.was){cur.was=cur.k>.002;cursor.style.opacity=cur.was?cur.k:0;cursor.style.transform=`translate(${cur.x.toFixed(1)}px,${cur.y.toFixed(1)}px) scale(${(.6+.4*cur.k).toFixed(3)})`}
  document.body.classList.toggle('aim',!!(on&&mode));
  const word=mode==='open'?tr(UI.open):mode==='drag'?tr(UI.drag):mode==='film'?Film.word:'';
  if(mode+word!==cur.mode){cur.mode=mode+word;$('b',cursor).textContent=word;const a=$('.arrow',svg);if(a){a.classList.toggle('on',mode==='prev'||mode==='next');a.style.transform=mode==='prev'?'rotate(180deg)':''}}
}

/* ---- hands ---- */
addEventListener('pointermove',()=>{cur.at=Site.clock},{passive:true});
let grab=null,wheel=0,wheelAt=0,lock=0;
const onRing=()=>Site.state==='ring';
canvas.addEventListener('pointerdown',e=>{
  if(e.button||(grab&&grab.id!==e.pointerId))return;grab={id:e.pointerId,x:e.clientX,y:e.clientY,s:World.st.spin,at:performance.now(),l:0,lt:performance.now(),v:0,far:0,way:'',dir:0,pic:null,q:0};
  if(onRing()){gsap.killTweensOf(World.st,'spin');World.st.aim=0;World.st.held=1;if(e.pointerType!=='mouse'){World.st.over=World.hit(e.clientX,e.clientY);Site.warm(World.st.over,0)}}try{canvas.setPointerCapture(e.pointerId)}catch(_){}
});
canvas.addEventListener('pointermove',e=>{
  if(grab&&e.pointerId!==grab.id)return;if(grab&&e.pointerType==='mouse'&&!(e.buttons&1)){drop(e);return}const g=grab;
  if(onRing()&&!(g&&g.far>6)){World.st.over=World.hit(e.clientX,e.clientY);if(e.pointerType==='mouse')Site.warm(World.st.over,0)}
  if(!g)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;g.far=Math.max(g.far,Math.hypot(dx,dy));if(g.far<7)return;if(!g.way)g.way=Math.abs(dx)>=Math.abs(dy)?'x':'y';
  const now=performance.now(),l=g.way==='x'?dx:dy;g.v=lerp(g.v,(l-g.l)/Math.max(4,now-g.lt)*1000,.35);g.l=l;g.lt=now;
  if(World.st.held){World.st.spin=g.s+l/World.big;World.st.vel=g.v/World.big;World.st.over=-1;return}
  if(Site.state!=='project'||Site.busy||(Site.told&&small()))return;
  // the fins follow the hand
  const far=l/(g.way==='x'?W*.8:H*.6),d=far<0?1:-1;g.q=clamp(Math.abs(far)-.015);
  if(g.dir!==d){g.dir=d;g.pic=null;Promise.resolve(Site.beside(d)).then(p=>{if(grab===g&&g.dir===d){g.pic=p;World.lead(p,d,g.q)}},()=>{})}
  if(g.pic)World.lead(g.pic,d,g.q);
});
const drop=e=>{
  const g=grab;if(!g||e.pointerId!==g.id)return;grab=null;const h=World.st.held,late=performance.now()-g.lt>90;World.st.held=0;if(e.pointerType!=='mouse')World.st.over=-1;
  if(h)World.st.vel=late?0:clamp(g.v/World.big,-4,4);
  if(g.far<7&&e.type==='pointerup'){
    if(onRing()){const n=World.hit(e.clientX,e.clientY);if(n>=0)Site.go(PROJECTS[n].id)}
    else if(Film.hit(e.clientX))Film.toggle();
    else if(Site.state==='project'){if(!Site.told)Site.step(e.clientX<W*(touch?.3:.5)?-1:1);else if(small()||e.clientX<W*.58)Site.words(false)}
    return}
  if(Site.state==='project'&&g.dir&&!Site.busy){if(e.type==='pointerup'&&(g.q>.3||(!late&&-g.v*g.dir>420)))Site.step(g.dir);else World.back()}
};
canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',drop);
let swipe=null;home.addEventListener('pointerdown',e=>{swipe={x:e.clientX,y:e.clientY}});
home.addEventListener('pointerup',e=>{if(swipe&&e.pointerType!=='mouse'&&Site.state==='home'&&Math.max(swipe.y-e.clientY,swipe.x-e.clientX)>54)Site.go('projects');swipe=null});
addEventListener('wheel',e=>{
  if(e.ctrlKey||fold.on)return;const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,now=performance.now();
  if(onRing()){World.st.aim=0;World.st.vel=clamp(World.st.vel-d*.0042,-4.2,4.2);return}
  if(Site.state!=='project'&&Site.state!=='home')return;if(words.contains(e.target)&&words.scrollHeight>words.clientHeight+2)return;
  if(now-wheelAt>160)wheel=0;wheelAt=now;if(now<lock)return;wheel+=d;
  if(Math.abs(wheel)>50){if(Site.state==='home'){if(wheel>0)Site.go('projects')}else if(!Site.busy)Site.step(wheel>0?1:-1);wheel=0;lock=now+1050}
},{passive:true});
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||(e.target.type==='range'&&/^Arrow|^Page|^Home|^End/.test(e.key)))return;const k=e.key,s=Site.state,d=k==='ArrowRight'||k==='ArrowDown'?1:k==='ArrowLeft'||k==='ArrowUp'?-1:0,free=document.activeElement===document.body;
  if(k==='Escape'){if(fold.on){foldOut(false);more.focus()}else if(Site.told)Site.words(false);else if(s==='project')Site.go('projects');else if(s&&s!=='home')Site.go('');return}
  if(fold.on)return;
  if(s==='home'&&d>0)Site.go('projects');
  else if(s==='ring'){if(d){e.preventDefault();World.st.over=-1;World.face((World.front()+d+PROJECTS.length)%PROJECTS.length)}else if(k==='Enter'&&free)Site.go(PROJECTS[World.front()].id)}
  else if(k===' '&&Film.on&&(free||e.target.type==='range')){e.preventDefault();if(!e.repeat)Film.toggle()}
  else if(s==='project'&&d&&!(Site.told&&small())){e.preventDefault();if(!e.repeat||!Site.busy)Site.step(d)}
});
document.addEventListener('dragstart',e=>e.preventDefault());               // a link that is pressed while the hand still moves is a click, not a drag
document.addEventListener('click',e=>{
  const l=e.target.closest('[data-lang]');if(l){Site.speak(+l.dataset.lang);if(fold.on)foldOut(false);return}
  const c=e.target.closest('.copy');if(c){const ok=()=>{c.textContent=tr(UI.copied);setTimeout(()=>{c.textContent=tr(UI.copy)},1800)};(navigator.clipboard?navigator.clipboard.writeText(CONTACT.mail):Promise.reject()).then(ok,()=>{const t=document.createElement('textarea');t.value=CONTACT.mail;document.body.append(t);t.select();try{document.execCommand('copy')&&ok()}catch(_){}t.remove()});return}
  if(e.target.closest('[data-film]')){if(Site.at&&byId(Site.at)>=0)Site.see();return}
  const a=e.target.closest('[data-go]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();if(a.dataset.go===Site.at&&fold.on)foldOut(false);Site.go(a.dataset.go);
});
$('.shut',box).addEventListener('click',()=>Site.go('projects'));$('.tell',box).addEventListener('click',()=>{if(Site.state==='project')Site.words(!Site.told);else if(Site.busy){Site.asked=true;Site.hurry()}});step.addEventListener('click',()=>{if(step.mode==='home')Site.go('projects');else Site.step(1)});
ui.addEventListener('pointerover',e=>{cur.off=!!e.target.closest('a,button,input')});ui.addEventListener('pointerout',()=>{cur.off=false});
const back=()=>{const w=where();if(w.lang!==LANG){LANG=w.lang;dress();if(Site.line&&drawn(Site.state))Site.line.set(Site.state)}Site.go(w.to,{back:true})};
addEventListener('popstate',back);if(!REAL)addEventListener('hashchange',back);

const middle=()=>{const s=document.documentElement.style;s.setProperty('--mid',tall()?'44%':'41.5%');s.setProperty('--vh',H/100+'px')};      // --vh: a phone counts its address bar in 1vh, the page does not
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(async()=>{
  if(!Site.ready||(W===innerWidth&&H===innerHeight))return;
  W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,2);middle();if(World.ready)World.size();if(Site.line)Site.line.size();
  if(Site.state==='project'){World.show(await Site.picture(Site.n,Site.s));if(Site.told){World.st.info=1;Site.lift(true,false)}}
  if(Site.open){aboutText();$$('.row,.end',about).forEach(r=>r.classList.add('in'));World.st.info=0;World.show(await Site.face(Site.turned||0));Site.read()}},140)});

(async()=>{
  middle();const w=where();let l=w.lang;
  if(w.bare){let kept=null;try{kept=localStorage.getItem('lang')}catch(e){}if(kept?kept==='ka':/^ka\b/i.test(navigator.language||''))l=1}
  Site.speak(l,true);if(l!==w.lang)Site.address('',true);
  if(!World.can()){Plain(w.to);return}
  const first=kind(w.to),pause=s=>new Promise(r=>setTimeout(r,s*1000));
  Site.sheet=load(Math.max(W,H)*D<2000?'img/ring-s.webp':'img/ring.webp');Site.lined=Line.make(home).then(L=>{Site.line=L});
  const type=Promise.race([Promise.all([document.fonts.load('700 30px "Libre Bodoni"'),document.fonts.load('300 17px "Source Sans 3"'),...(LANG?[document.fonts.load('700 30px "Noto Serif Georgian"','თ'),document.fonts.load('300 17px "Noto Sans Georgian"','თ')]:[])]).catch(()=>{}),pause(2.5)]);
  document.body.classList.add('on');
  if(first==='home'){
    await Promise.all([Site.lined,type]);if(await Promise.race([Site.sheet.then(()=>1),pause(.7).then(()=>0)]))await Site.world();
    Site.line.set('home');Site.t0=Site.clock;Site.line.tl.time(0);Site.state='home';
    gsap.fromTo([menu,flag,more],{opacity:0},{opacity:1,duration:1.4,delay:calm?0:2.1});gsap.delayedCall(calm?0:5.4,()=>{if(Site.state==='home')stepper('home')});
    gsap.delayedCall(8.5,()=>Site.world());
  }else{                                                              // somebody opened a link to a page inside
    await Promise.all([Site.world(),type]);home.style.visibility='hidden';canvas.style.visibility='visible';brand.style.visibility='visible';World.st.kind='pick';World.st.p=1;World.show(null);Site.go(w.to,{back:true});
  }
  if(!TEST)requestAnimationFrame(Site.tick);
  else{gsap.ticker.sleep();gsap.globalTimeline.pause();window.Step=async(sec,dt=1/30)=>{for(let k=Math.max(1,Math.round(sec/dt));k--;){gsap.globalTimeline.time(gsap.globalTimeline.time()+dt);Site.frame(dt);await null;await null;await new Promise(r=>setTimeout(r,0))}}}
  Site.ready=true;
})();
