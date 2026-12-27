/* A film among the pictures of a project. It is upright and stands in the middle of the wall, and the dark glass beside it mirrors it.
   It plays by itself and without sound as soon as one gets to it, and it stops when one goes on. */
const Film=(()=>{
  const bar=$('.film'),play=$('.play',bar),time=$('.time',bar),sound=$('.sound',bar),all=new Map(),calls='requestVideoFrameCallback' in HTMLVideoElement.prototype;
  let now=null,halted=false,loud=false,rest=false,held=false,since=0,at='',size='',edge=0,second='';
  bar.inert=true;
  const is=i=>typeof i==='string'&&i.startsWith('film-'),of=n=>PROJECTS[n].pics.findIndex(is);

  function get(name){                                                 // the film as a picture for the wall: its first moment is there before the film itself has arrived
    let f=all.get(name);if(f){if(f.pic){f.pic.w=W;f.pic.h=H}return f.job}
    const [w,h,sizes]=IMG[name],v=document.createElement('video'),look=()=>{f.fresh=true};f={v,pic:null,fresh:false,t:-1};all.set(name,f);
    Object.assign(v,{muted:true,defaultMuted:true,loop:true,playsInline:true,preload:(navigator.connection||{}).saveData?'metadata':'auto',className:'reel',tabIndex:-1,disablePictureInPicture:true});v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');
    for(const [src,type] of FILMS[name]){const s=document.createElement('source');s.src=src;s.type=type;v.append(s)}
    v.lastChild.addEventListener('error',()=>{f.lost=true;if(now===f)bar.classList.remove('on')});       // no version of it can be played here: its picture stays
    if(calls){const next=()=>{look();v.requestVideoFrameCallback(next)};v.requestVideoFrameCallback(next)}
    v.addEventListener('loadeddata',look);v.addEventListener('seeked',look);document.body.prepend(v);
    f.job=pixels(`img/${name}-${sizes[0]}.webp`).then(im=>f.pic=World.picture(im,{w:W,h:H,x:.5,y:.5,still:true,film:w/h,veil:[1.08,tall()?1.5:1.3]}));
    f.job.catch(()=>{all.delete(name);v.remove()});return f.job;
  }

  function go(){                                                      // a browser may refuse sound, and on a phone that saves its battery even the film: then it waits for a tap
    const v=now.v;halted=false;gsap.killTweensOf(v);v.muted=!loud;v.volume=loud?0:1;if(loud)gsap.to(v,{volume:.9,duration:.9,ease:'none'});
    v.play().catch(e=>{if(e.name!=='NotAllowedError'||!now||now.v!==v)return;if(loud){loud=false;go()}else{halted=true;label()}});label();
  }
  function stop(f){const v=f.v;gsap.killTweensOf(v);gsap.to(v,{volume:0,duration:v.muted?.01:.4,ease:'none',onComplete(){if(now!==f){v.pause();if(v.readyState)v.currentTime=0}}})}
  function run(f){if(f===now)return;const old=now;now=f;if(old)stop(old);box.classList.toggle('reeling',!!f);bar.classList.toggle('on',!!f&&!f.lost);bar.inert=!f;if(!f)return;rest=false;if(calm){halted=true;label()}else go()}
  function label(){play.textContent=tr(halted?UI.play:UI.pause);sound.classList.toggle('loud',loud);sound.setAttribute('aria-label',tr(loud?UI.mute:UI.sound));time.setAttribute('aria-label',tr(UI.reel));bar.setAttribute('aria-label',tr(UI.before))}
  function toggle(){if(!now)return;if(halted)go();else{halted=true;now.v.pause();label()}}
  const span=()=>{const [x,w]=World.reel(now.pic);return [(x-w/2)*W,(x+w/2)*W]};
  const hit=x=>{if(!now||rest||now.lost)return false;const [a,b]=span();return x>=a&&x<=b};

  function tick(){                                                    // called for every picture on the screen
    const p=World.film;let f=null;for(const a of all.values()){if(a.pic&&a.pic===p)f=a;if(!calls&&a.v.currentTime!==a.t){a.t=a.v.currentTime;a.fresh=true}}
    run(f);
    for(const a of all.values())if(a.fresh&&a.pic&&a.v.readyState>1&&(a===now||!World.on(a.pic))){a.fresh=false;World.frame(a.pic,a.v)}
    if(!now)return;const v=now.v,under=!!Site.told&&small();
    if(under!==rest){rest=under;box.classList.toggle('reeling',!rest);bar.classList.toggle('on',!rest&&!now.lost);if(rest)v.pause();else if(!halted)go()}
    const k=v.duration?v.currentTime/v.duration:0,sec=Math.floor(v.currentTime)+' / '+Math.round(v.duration||0);if(!held)time.value=k;if(sec!==second){second=sec;time.setAttribute('aria-valuetext',sec)}time.style.setProperty('--p',(held?+time.value:k).toFixed(4));
    if(v.readyState>2||halted)since=Site.clock;bar.classList.toggle('wait',Site.clock-since>.5);
    if(size!==W+'x'+H){size=W+'x'+H;edge=parseFloat(getComputedStyle(brand).left)}
    const [a,b]=span(),pad=Math.max(16,Math.min(26,W*.012)),l=Math.max(a+pad,edge),key=l.toFixed(1)+'/'+Math.min(b-pad,W-edge).toFixed(1);
    if(key!==at){at=key;const [x,y]=key.split('/');bar.style.left=x+'px';bar.style.width=y-x+'px'}
  }

  play.addEventListener('click',toggle);
  sound.addEventListener('click',()=>{loud=!loud;const v=now&&now.v;if(v){gsap.killTweensOf(v);if(loud){v.volume=0;v.muted=false;gsap.to(v,{volume:.9,duration:.9,ease:'none'});if(halted||v.paused)go()}else gsap.to(v,{volume:0,duration:.35,ease:'none',onComplete(){v.muted=true}})}label()});
  time.addEventListener('input',()=>{held=true;const v=now&&now.v;if(v&&v.duration)v.currentTime=Math.min(v.duration-.05,time.value*v.duration)});
  for(const e of ['change','pointerup','pointercancel','blur'])time.addEventListener(e,()=>{held=false});
  document.addEventListener('visibilitychange',()=>{if(!now)return;if(document.hidden)now.v.pause();else if(!halted&&!rest)go()});
  return {get,is,of,tick,toggle,hit,label,again(){if(now){now.v.currentTime=0;go()}},get on(){return now},get word(){return tr(halted?UI.play:UI.pause)},get halted(){return halted}};
})();
