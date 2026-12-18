/* Site interface, optional resource preferences and loading diagnostics. */
(() => {
  'use strict';
  const q=(s,r=document)=>r.querySelector(s), qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const local={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
  const session={get(k){try{return sessionStorage.getItem(k)}catch{return null}},set(k,v){try{sessionStorage.setItem(k,v)}catch{}}};
  // Clean routes on a real HTTP server, while preserving double-click file previews.
  if(/^https?:$/.test(location.protocol)) qa('a[href]').forEach(a=>{const h=a.getAttribute('href');if(/^(oferta|delivery|returns|payment-security|cookies|privacy)\/index\.html(?:#.*)?$/.test(h))a.setAttribute('href',h.replace('/index.html','/'))});
  // Native details fallback without JS, animated opening AND closing when JS is available.
  qa('.animated-disclosure').forEach(d=>{
    const summary=q('summary',d), body=q('.disclosure-body,.service-answer-body',d); let animation=null, desired=d.open;
    if(!summary||!body)return;
    function settle(open){d.open=open;d.style.height='';d.style.overflow='';body.style.opacity='';body.style.transform='';d.dataset.expanded=String(open);summary.setAttribute('aria-expanded',String(open));}
    settle(d.open);
    summary.addEventListener('click',e=>{
      e.preventDefault(); const target=!desired;desired=target;
      const start=d.getBoundingClientRect().height, opacity=getComputedStyle(body).opacity;
      if(animation){animation.cancel();animation=null;}
      if(motion.matches||!d.animate){settle(target);return;}
      d.open=true;d.style.height='auto';d.style.overflow='hidden';
      const end=target?d.getBoundingClientRect().height:summary.getBoundingClientRect().height+2;
      d.style.height=start+'px';d.dataset.expanded=String(target);summary.setAttribute('aria-expanded',String(target));
      const fade=body.animate([{opacity:target?(d.open&&start>summary.getBoundingClientRect().height+3?Number(opacity):0):Number(opacity),transform:target?'translateY(-5px)':'translateY(0)'},{opacity:target?1:0,transform:target?'translateY(0)':'translateY(-5px)'}],{duration:target?420:280,easing:'ease-out',fill:'both'});
      animation=d.animate([{height:start+'px'},{height:end+'px'}],{duration:520,easing:'cubic-bezier(.22,1,.36,1)'});
      animation.onfinish=()=>{fade.cancel();animation=null;settle(target)};
      animation.oncancel=()=>fade.cancel();
    });
  });
  // V9: one frame loop for vertical mouse-wheel scrolling. Native touch,
  // keyboard, zoom, links, nested scroll containers and reduced motion are preserved.
  const wheelLimit=(value,min,max)=>Math.min(max,Math.max(min,value));
  const wheelStep=(from,to,dt)=>from+(to-from)*(1-Math.exp(-wheelLimit(dt,1,50)/150));
  const wheelDelta=(mode,dy)=>mode===1?dy*40:dy;
  const isDiscreteWheel=(mode,dy,dx)=>Number.isFinite(dy)&&dy!==0&&dx===0&&(mode===1||mode===0&&Math.abs(dy)>=50&&Number.isInteger(dy));
  // Use browser-managed smooth scrolling for discrete wheels on WebKit home/catalog.
  // Native touch/trackpad remain untouched. Other engines retain the V18.5 curve.
  const wheelUA=typeof navigator==='undefined'?'':navigator.userAgent||'';
  const webkitWheel=/AppleWebKit\//.test(wheelUA)&&(!/(?:Chrome|Chromium|Edg|OPR|SamsungBrowser)\//.test(wheelUA)||/iP(?:hone|ad|od)/.test(wheelUA));
  let nativeWheel=webkitWheel&&['index','catalog'].includes(document.body?.dataset?.page)&&typeof CSS!=='undefined'&&CSS.supports('scroll-behavior','smooth');
  if(nativeWheel){document.body?.classList?.add('gs-webkit-scroll');document.documentElement.classList.add('gs-native-wheel');}
  // One-time reveal completion, only after an accepted desktop home wheel.
  // Does not affect touch, other pages, the scroll target, or the native curve.
  let heroInteracted=false;
  function finishHeroOnWheel(){
    if(heroInteracted||!nativeWheel||document.body?.dataset?.page!=='index'||typeof innerWidth==='undefined'||innerWidth<781)return;
    heroInteracted=true;document.body?.classList?.add('gs-hero-interacted');
  }
  function finishMobileHeroOnWheel(){
    if(!nativeWheel||document.body?.dataset?.page!=='index'||typeof innerWidth==='undefined'||innerWidth>=781)return;
    if(!document.body.classList.contains('gs-mobile-hero-interacted'))document.body.classList.add('gs-mobile-hero-interacted');
  }
  let nativeActive=false,nativeTimer=0,nativeDirection=0,nativeRetargetTimer=0,nativeDeadline=0,nativeTimerDue=0;
  const batchCatalogWheel=()=>nativeWheel&&typeof innerWidth!=='undefined'&&(document.body?.dataset?.page==='index'||(document.body?.dataset?.page==='catalog'&&innerWidth>=781));
  function clearNativeRetarget(){if(nativeRetargetTimer)clearTimeout(nativeRetargetTimer);nativeRetargetTimer=0;}
  let wheelFrame=0,wheelTarget=0,wheelPosition=0,wheelLast=0,wheelWritten=0,wheelMax=0,wheelNode=null,wheelNative=false,wheelAge=0;
  function nativeFinish(){clearNativeRetarget();nativeActive=false;nativeDirection=0;clearTimeout(nativeTimer);nativeTimer=0;nativeDeadline=nativeTimerDue=0;wheelLast=0;wheelAge=0;document.documentElement.classList.remove('gs-wheel-active');}
  // A single quiet-deadline timer. Scroll events only update the deadline,
  // instead of allocating/cancelling a timeout for every rendered frame.
  function nativeCheck(){
    nativeTimer=0;nativeTimerDue=0;
    if(!nativeActive)return;
    const remaining=nativeDeadline-performance.now();
    if(remaining>0||nativeRetargetTimer||wheelFrame){armNativeCheck(Math.max(16,remaining));return;}
    nativeFinish();
  }
  function armNativeCheck(delay){nativeTimerDue=performance.now()+delay;nativeTimer=setTimeout(nativeCheck,delay);}
  function nativeIdle(delay){
    nativeDeadline=performance.now()+delay;
    // The first actual scroll can shorten the initial no-motion watchdog.
    // Later frames extend the deadline without churning timer objects.
    if(!nativeTimer||nativeDeadline<nativeTimerDue-32){clearTimeout(nativeTimer);armNativeCheck(delay);}
  }
  function wheelInstant(top){try{window.scrollTo({top,behavior:'instant'})}catch{window.scrollTo(0,top)}}
  const wheelCancel=()=>{clearNativeRetarget();if(wheelFrame)cancelAnimationFrame(wheelFrame);wheelFrame=0;wheelLast=0;wheelAge=0;if(nativeActive){nativeFinish();wheelInstant(window.scrollY);}else if(nativeTimer){nativeFinish();}else{nativeDirection=0;document.documentElement.classList.remove('gs-wheel-active')}};
  function wheelTick(now){
    wheelFrame=0;
    if(nativeWheel){
      if(motion.matches){wheelCancel();return;}
      // A single command per coalesced input batch, not one write per rendered frame.
      nativeActive=true;nativeIdle(650);
      try{window.scrollTo({top:Math.round(wheelTarget),behavior:'smooth'});return;}
      catch{nativeFinish();nativeWheel=false;document.documentElement.classList.remove('gs-native-wheel');wheelPosition=wheelWritten=window.scrollY;document.documentElement.classList.add('gs-wheel-active');}
    }
    if(motion.matches||Math.abs(window.scrollY-wheelWritten)>5){wheelCancel();return;}
    const max=wheelMax;
    const dt=wheelLast?now-wheelLast:16.67;wheelAge+=wheelLimit(dt,1,50);
    wheelTarget=wheelLimit(wheelTarget,0,max);wheelPosition=wheelLimit(wheelStep(wheelPosition,wheelTarget,dt*Math.min(1,.48+wheelAge/95)),0,max);wheelLast=now;
    const done=Math.abs(wheelTarget-wheelPosition)<1.5;
    // Avoid redundant main-thread scroll writes for the subpixel tail.
    const next=Math.round(done?wheelTarget:wheelPosition);
    if(next!==wheelWritten){wheelInstant(next);wheelWritten=next;}
    if(!done)wheelFrame=requestAnimationFrame(wheelTick);else{wheelLast=0;wheelAge=0;document.documentElement.classList.remove('gs-wheel-active');}
  }
  window.addEventListener('wheel',e=>{
    const continuing=!nativeWheel&&wheelFrame&&e.deltaMode===0&&Number.isInteger(e.deltaY)&&Math.abs(e.deltaY)>=15&&e.deltaX===0;
    if(e.defaultPrevented||!e.cancelable||motion.matches||e.ctrlKey||e.metaKey||e.shiftKey||!(isDiscreteWheel(e.deltaMode,e.deltaY,e.deltaX)||continuing)||q('dialog[open]')){wheelCancel();return;}
    if(!(wheelFrame||nativeActive)||wheelNode!==e.target){wheelNode=e.target;wheelNative=false;
      for(let node=e.target instanceof Element?e.target:null;node&&node!==document.body&&node!==document.documentElement;node=node.parentElement){
        if(node.matches('input,textarea,select,[contenteditable=true]')||/auto|scroll|overlay/.test(getComputedStyle(node).overflowY)&&node.scrollHeight>node.clientHeight+1){wheelNative=true;break;}
      }
    }
    if(wheelNative){wheelCancel();return;}
    const max=(wheelFrame||nativeActive)?wheelMax:Math.max(0,document.documentElement.scrollHeight-innerHeight),y=window.scrollY;wheelMax=max;
    if(!max){wheelCancel();return;}
    if(nativeWheel){if(!wheelFrame&&!nativeActive)wheelTarget=y;}
    else if(!wheelFrame||Math.abs(y-wheelWritten)>4){wheelCancel();wheelTarget=wheelPosition=wheelWritten=y;}
    const delta=wheelLimit(wheelDelta(e.deltaMode,e.deltaY),-innerHeight*.9,innerHeight*.9);
    let reversed=false;if(nativeWheel){const direction=Math.sign(delta);reversed=!!nativeDirection&&nativeDirection!==direction;if(reversed){wheelTarget=y;clearNativeRetarget();}nativeDirection=direction;}
    if((delta>0&&wheelTarget<y)||(delta<0&&wheelTarget>y))wheelTarget=y;
    wheelTarget=wheelLimit(wheelTarget+delta,Math.max(0,y-innerHeight*1.6),Math.min(max,y+innerHeight*1.6));
    if(Math.abs(wheelTarget-y)<1){if(nativeWheel&&(nativeActive||wheelFrame)){e.preventDefault();wheelCancel();return;}wheelCancel();return;}
    e.preventDefault();finishHeroOnWheel();finishMobileHeroOnWheel();
    // WebKit home and desktop catalog: preserve the first response and coalesce same-direction
    // retargets. Repeated commands restart WebKit's smooth animation and can repaint
    // the same tiles several times. Direction reversals remain immediate.
    if(batchCatalogWheel()&&nativeActive&&!reversed&&!wheelFrame){
      if(!nativeRetargetTimer)nativeRetargetTimer=setTimeout(()=>{nativeRetargetTimer=0;if(!nativeActive||motion.matches||wheelFrame)return;wheelFrame=requestAnimationFrame(wheelTick);},130);nativeIdle(650);return;
    }
    if(!wheelFrame){document.documentElement.classList.add('gs-wheel-active');wheelFrame=requestAnimationFrame(wheelTick);}
    if(nativeWheel&&nativeActive)nativeIdle(650);
  },{passive:false});
  if(nativeWheel)window.addEventListener('scroll',()=>{
    // Passive progress bookkeeping only: no layout reads, scroll writes or
    // per-frame timer allocation; native touch is not intercepted.
    if(nativeActive)nativeIdle(220);
  },{passive:true});
  for(const event of ['pointerdown','touchstart','keydown','hashchange','popstate','resize','pagehide'])window.addEventListener(event,wheelCancel,{passive:true});
  motion.addEventListener?.('change',wheelCancel);
  document.addEventListener('visibilitychange',wheelCancel);

  // Cross-document transitions preserve real links, history and native navigation.
  const veil=q('.gs-page-veil');
  const isPageRoute=path=>/^\/(?:index\.html|catalog\.html|about\.html|contacts\.html|favorites\.html|cart\.html|checkout\.html|delivery\.html|404\.html|(?:oferta|delivery|returns|payment-security|cookies|privacy|licenses)(?:\/index\.html|\/)?)?$/.test(path);
  // Use one cross-browser document transition; no native snapshot opt-in.
  if(veil){
    let leaving=false,navTimer=0,navAnimation=null;
    function resetNavigation(reveal=false){
      clearTimeout(navTimer);navAnimation?.cancel();navAnimation=null;leaving=false;veil.classList.remove('gs-cover');
      if(reveal&&!motion.matches&&veil.animate){navAnimation=veil.animate([{opacity:.26},{opacity:0}],{duration:340,easing:'cubic-bezier(.22,1,.36,1)'});}
    }
    resetNavigation(true);
    window.addEventListener('pageshow',e=>{if(e.persisted||leaving)resetNavigation(true)});
    window.addEventListener('click',e=>{
      if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||motion.matches)return;
      const a=e.target instanceof Element?e.target.closest('a[href]'):null;
      if(!a||a.hasAttribute('download')||a.hasAttribute('data-product')||a.target&&a.target!=='_self')return;
      let u;try{u=new URL(a.href,location.href)}catch{return;}
      const localRoot=new URL('.',document.baseURI).pathname;
      const route=localRoot&&u.pathname.startsWith(localRoot)?'/'+u.pathname.slice(localRoot.length):u.pathname;
      if(u.origin!==location.origin||!(/^https?:$/.test(u.protocol)||localRoot&&u.pathname.startsWith(localRoot))||!isPageRoute(route)||u.pathname===location.pathname&&u.search===location.search)return;
      e.preventDefault();if(leaving)return;leaving=true;wheelCancel();
      const current=Number(getComputedStyle(veil).opacity)||0;navAnimation?.cancel();
      if(veil.animate){navAnimation=veil.animate([{opacity:current},{opacity:.26}],{duration:110,easing:'ease-out',fill:'forwards'});}else{veil.classList.add('gs-cover');}
      navTimer=setTimeout(()=>{try{location.assign(u.href)}catch{resetNavigation(true)}},110);
    });
    motion.addEventListener?.('change',()=>{if(motion.matches&&!leaving)resetNavigation()});
  }

  const stack=document.createElement('div');stack.className='site-notices';document.body.append(stack);
  const consentKey='gs-cookie-preferences-v1';let choice=local.get(consentKey);if(!['all','necessary'].includes(choice))choice=null;
  const fontUrl='https://api.fontshare.com/v2/css?f[]=clash-grotesk@400,500&f[]=boska@400,500&display=swap';
  function applyChoice(){let link=q('link[data-gs-fontshare]');if(choice==='all'&&!link){link=document.createElement('link');link.rel='stylesheet';link.href=fontUrl;link.dataset.gsFontshare='';document.head.append(link)}else if(choice!=='all'&&link)link.remove();document.dispatchEvent(new CustomEvent('gs:cookie-preferences',{detail:{optional:choice==='all'}}));}
  function closeCookie(){q('.cookie-notice',stack)?.remove();}
  function showCookie(){if(q('.cookie-notice',stack))return;const el=document.createElement('section');el.className='cookie-notice';el.setAttribute('aria-label','Настройки cookie');el.innerHTML='<div class="notice-copy"><strong>Использование cookie</strong><p>Корзина и избранное сохраняются в браузере. Дополнительные ресурсы можно разрешить или отключить. <a href="cookies/">Подробнее</a></p></div><div class="notice-actions"><button type="button" class="action outline" data-consent="necessary">Только необходимые</button><button type="button" class="action" data-consent="all">Принять все</button></div>';stack.append(el);if(/^https?:$/.test(location.protocol))q('a',el).href=new URL('/cookies',location.origin);qa('[data-consent]',el).forEach(b=>b.onclick=()=>{choice=b.dataset.consent;local.set(consentKey,choice);applyChoice();closeCookie();});}
  applyChoice();if(!choice)showCookie();
  document.addEventListener('click',e=>{const b=e.target.closest('[data-cookie-settings]');if(b){showCookie();q('.cookie-notice button',stack)?.focus({preventScroll:true});}const c=e.target.closest('[data-copy-requisites]');if(c){const text='ИП Колбя Станислав Константинович\nИНН 622505139913\nОГРНИП 326620000009401\nТелефон +7 (920) 991-67-98\nг. Рязань, ул. Полина, д. 3\ngenetic.scent@yandex.ru';(async()=>{try{await navigator.clipboard.writeText(text);toast('Реквизиты скопированы')}catch{const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();try{if(!document.execCommand('copy'))throw Error();toast('Реквизиты скопированы')}catch{toast('Не удалось скопировать. Выделите текст реквизитов.')}finally{t.remove();c.focus();}}})();}});
  window.addEventListener('storage',e=>{if(e.key!==consentKey)return;choice=local.get(consentKey);if(!['all','necessary'].includes(choice))choice=null;applyChoice();if(choice)closeCookie();else showCookie();});
  // Network hint: no VPN detection, IP lookup, tracking or external probes.
  let warned=session.get('gs-network-hint-v1')==='1',failures=0;
  function showNetworkHint(){if(warned)return;warned=true;session.set('gs-network-hint-v1','1');const el=document.createElement('aside');el.className='network-notice';el.setAttribute('role','status');el.innerHTML='<div><strong>Сайт загружается медленнее обычного</strong><p>Если включён VPN, попробуйте его отключить. Также проверьте соединение и обновите страницу.</p></div><button type="button" aria-label="Закрыть уведомление"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>';stack.prepend(el);q('button',el).onclick=()=>el.remove();}
  const nav=performance.getEntriesByType('navigation')[0];
  const check=()=>{const n=performance.getEntriesByType('navigation')[0];if(n&&(n.domContentLoadedEventEnd>3500||n.loadEventEnd>5000||n.responseStart-n.startTime>2500))showNetworkHint();};
  if(nav&&(nav.responseStart-nav.startTime>2500||performance.now()>5000&&document.readyState!=='complete'))showNetworkHint();
  if(document.readyState==='complete')check();else window.addEventListener('load',()=>setTimeout(check,0),{once:true});
  const slowTimer=setTimeout(()=>{if(document.readyState!=='complete')showNetworkHint()},Math.max(0,5000-performance.now()));window.addEventListener('load',()=>clearTimeout(slowTimer),{once:true});
  window.addEventListener('error',e=>{const t=e.target;if(!(t instanceof HTMLElement)||!t.matches('img,script,link'))return;try{const u=new URL(t.currentSrc||t.src||t.href,document.baseURI);if(u.origin!==location.origin||!/^https?:$/.test(u.protocol))return;if(++failures>=3)showNetworkHint()}catch{}},true);
  // Escape closes the most recent notice/expanded disclosure before app-level navigation.
  window.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.repeat||q('dialog[open]')||q('.volume-trigger[aria-expanded=true],.cart-volume[aria-expanded=true],.cert-trigger[aria-expanded=true]')||q('#menu-btn[aria-expanded=true]'))return;const n=q('.network-notice',stack);if(n){e.preventDefault();e.stopImmediatePropagation();n.remove();return;}const active=document.activeElement?.closest('.animated-disclosure[open]');if(active){e.preventDefault();e.stopImmediatePropagation();q('summary',active).click();q('summary',active).focus();}},true);
})();
