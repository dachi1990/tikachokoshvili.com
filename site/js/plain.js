/* For a browser that cannot draw the wall and the ring: the same content as one plain page. */
function Plain(to){
  document.documentElement.classList.add('plain');
  const img=(n,first)=>{const [w,h,f]=IMG[n];if(FILMS[n])return `<video controls playsinline preload="none" poster="img/${n}-${f[0]}.webp" width="${w}" height="${h}" style="width:auto" aria-label="${tr(CAPTIONS[n])}">${FILMS[n].map(([src,type])=>`<source src="${src}" type='${type}'>`).join('')}</video>`;return `<img src="img/${n}-${f[Math.min(1,f.length-1)]}.webp" width="${w}" height="${h}" alt="${tr(CAPTIONS[n])||''}"${first?'':' loading="lazy"'}>`};
  const all=document.createElement('main');all.className='all';
  all.innerHTML=`<header><b>${tr(UI.name)}</b>${['about','projects','contact'].map(k=>`<a href="${link(k)}" data-to="${k}">${tr(UI[k])}</a>`).join('')}<a href="${link('',1-LANG)}" data-swap lang="${LANG?'en':'ka'}">${LANG?'English':'ქართული'}</a></header>
  <section><h1>${tr(UI.name)}</h1><p>${tr(UI.role)}, ${tr(UI.city)}</p></section>
  <div id="at-projects">${PROJECTS.map((p,i)=>`<section id="at-${p.id}"><h2>${tr(p.name)}</h2><p>${[tr(p.type),tr(p.place),p.year].join(', ')}</p>${tr(p.text).map(t=>`<p>${t}</p>`).join('')}${p.pics.flat().map((n,j)=>img(n,!i&&!j)).join('')}</section>`).join('')}</div>
  <section id="at-about"><h2>${tr(UI.about)}</h2><img src="img/portrait-sofa.webp" alt="${tr(CAPTIONS['portrait-sofa'])}" width="1290" height="2293" loading="lazy" style="max-height:70vh;width:auto">${[tr(ABOUT.lead),...tr(ABOUT.text)].map(t=>`<p>${t}</p>`).join('')}${ABOUT.lists.map(l=>`<h3>${tr(l.head)}</h3>${l.line?`<p>${l.line.join(', ')}</p>`:l.items.map(i=>`<p>${tr(i.what)}, ${tr(i.when)}${i.text?`<br>${tr(i.text)}`:''}</p>`).join('')}`).join('')}</section>
  <section id="at-contact"><h2>${tr(UI.contact)}</h2><p>${tr(CONTACT.text)}</p><p><a href="mailto:${CONTACT.mail}">${CONTACT.mail}</a></p></section>`;
  document.body.append(all);
  const jump=k=>{const e=$('#at-'+(k||'none'));if(e)e.scrollIntoView();else scrollTo(0,0)};
  all.addEventListener('click',e=>{const a=e.target.closest('[data-to],[data-swap]');if(!a)return;e.preventDefault();if('swap' in a.dataset){LANG=1-LANG;try{localStorage.setItem('lang',LANG?'ka':'en');history.replaceState(null,'',link(''))}catch(_){}all.remove();document.documentElement.lang=LANG?'ka':'en';Plain('')}else jump(a.dataset.to)});
  jump(to);
}
