/* GS 20.3. Static copies and non-production servers default to off. */
(()=>{
 'use strict';
 const live=/*GS_FLAG*/false;
 const host='https://genetic-scent.ru',id=113659548;
 const goals=new Set('product_view catalog_search filter_apply add_to_cart remove_from_cart add_to_favorites checkout_start order_success promo_applied promo_copy certificate_view certificate_order corporate_certificate_contact promotions_view telegram_click vk_click'.split(' '));
 const routes=/^\/(?:(?:index|catalog|about|contacts|favorites|cart|checkout|promotions|certificates|404|delivery)\.html|(?:delivery|returns|oferta|privacy|payment-security|cookies|consent)(?:\/index\.html|\/)?)?$/;
 function load(url,record){
  const cmd=window.ym=function(){(cmd.a=cmd.a||[]).push(arguments)};
  cmd.l=Date.now();
  window.dataLayer=[];
  const script=document.createElement('script');
  script.async=true;script.referrerPolicy='no-referrer';
  script.src='https://mc.yandex.ru/metrika/tag.js?id=113659548';
  const options={ssr:true,webvisor:record,clickmap:record,ecommerce:'dataLayer',accurateTrackBounce:true,trackLinks:record,referrer:'',url};
  if(record&&document.referrer){
   try{const source=new URL(document.referrer);if(source.origin===host&&routes.test(source.pathname))options.referrer=source.origin+source.pathname}catch{}
  }
  cmd(id,'init',options);
  document.head.append(script);
  return ({goal,params,commerce},done)=>{
   try{
    if(commerce)window.dataLayer.push(commerce);
    if(goals.has(goal))window.ym(id,'reachGoal',goal,params,done);
   }catch{}
  };
 }
 // A separate opaque origin keeps the counter away from checkout, search and unsafe addresses.
 if(window!==window.top){
  if(live&&location.href==='about:srcdoc'){
   // Announce readiness only after the receiving listener has been installed.
   // Parent must be the canonical shop origin; the child remains opaque.
   addEventListener('message',function start(e){
    if(e.origin!==host||e.source!==parent||e.data?.type!=='gs-analytics-start'||!e.ports[0]||!routes.test(e.data?.path))return;
    removeEventListener('message',start);
    const send=load(host+e.data.path,false);
    const pipe=e.ports[0];
    pipe.onmessage=msg=>send(msg.data,()=>pipe.postMessage(msg.data.goal));
   });
   parent.postMessage({type:'gs-analytics-ready'},host);
  }
  return;
 }
 if(!live||location.origin!==host||!routes.test(location.pathname)||!document.querySelector('.editorial-footer'))return;
 const path=location.pathname,page=document.body.dataset.page;
 let enabled=false,send,frame,port,disconnectFrame,direct=false,started=false;
 const once=new Set();
 const safe=(fn)=>{try{return fn()}catch{}};
 const emit=(goal,params,commerce)=>{
  if(enabled&&send&&(!goal||goals.has(goal)))safe(()=>send({goal,params,commerce}));
 };
 const single=(goal,params)=>{if(enabled&&!once.has(goal)){once.add(goal);emit(goal,params)}};
 const shop=(action,p,v,quantity=1)=>{
  if(!enabled||!p||!v||!Number.isSafeInteger(p.id)||!Number.isFinite(v.price)||quantity<1)return;
  const item={id:String(p.id),brand:p.brand,name:p.name,variant:v.size,price:v.price,quantity,
   category:p.certificateType?'Подарочные сертификаты':v.format||'Парфюмерия'};
  if(v.ml)item.dimension1=String(v.ml);
  if(v.certificateFormat)item.dimension2=v.certificateFormat;
  if(v.nominal)item.dimension3=String(v.nominal);
  emit(({add:'add_to_cart',remove:'remove_from_cart',detail:'product_view'})[action],undefined,
   {ecommerce:{currencyCode:'RUB',[action]:{products:[item]}}});
 };
 window.GSAnalytics=Object.freeze({
  active:()=>enabled,event:name=>emit(name),
  shop:(...args)=>safe(()=>shop(...args)),
  startCheckout:()=>single('checkout_start'),
  confirmed:(total,certificate)=>{
   if(!enabled||!Number.isFinite(total)||total<0)return;
   const params={application_value:total,currency:'RUB',stage:'application'};
   single('order_success',params);
   if(certificate)single('certificate_order',params);
   if(port)return new Promise(resolve=>{
    const timeout=setTimeout(resolve,350);
    port.onmessage=({data})=>{if(data===(certificate?'certificate_order':'order_success')){clearTimeout(timeout);resolve()}}
   });
  }
 });
 function begin(){
  if(enabled)return;
  enabled=true;
  const restricted=page==='checkout'||page==='catalog'||location.search||location.hash||
   safe(()=>!!sessionStorage.getItem('gs-order-success'))||document.querySelector('.order-success')||
   /[?#]/.test(document.referrer)||!!document.querySelector('input:not([type=checkbox]),textarea');
  if(restricted){
   const pipe=new MessageChannel();
   port=pipe.port1;
   send=data=>pipe.port1.postMessage(data);
   const el=frame=document.createElement('iframe');
   el.hidden=true;el.title='Аналитика';el.sandbox='allow-scripts';el.referrerPolicy='no-referrer';
   const ready=e=>{
    if(frame!==el||!enabled||e.source!==el.contentWindow||e.origin!=='null'||e.data?.type!=='gs-analytics-ready')return;
    removeEventListener('message',ready);disconnectFrame=null;
    el.contentWindow.postMessage({type:'gs-analytics-start',path},'*',[pipe.port2]);
   };
   disconnectFrame=()=>{removeEventListener('message',ready);pipe.port2.close()};
   addEventListener('message',ready);
   el.srcdoc='<!doctype html><meta name="referrer" content="no-referrer"><script src="https://genetic-scent.ru/analytics.js?v=20.6.2"></script>';
   document.body.append(el);
  }else{
   direct=true;
   send=load(host+path,true);
  }
  if(page==='promotions')single('promotions_view');
  if(page==='certificates')single('certificate_view');
  if(page==='checkout'&&document.querySelector('#checkout-summary .checkout-items'))single('checkout_start');
  started=true;
 }
 function purge(){
  safe(()=>{for(const key of Object.keys(localStorage))if(/^_ym/.test(key))localStorage.removeItem(key)});
  safe(()=>{for(const key of Object.keys(sessionStorage))if(/^_ym/.test(key))sessionStorage.removeItem(key)});
  safe(()=>{for(const row of document.cookie.split(';')){
   const name=row.trim().split('=')[0];
   if(/^_ym[\w-]*$/.test(name))for(const domain of ['','; Domain=genetic-scent.ru'])
    document.cookie=name+'=; Max-Age=0; Path=/; Secure'+domain;
  }});
 }
 function stop(){
  enabled=false;send=null;
  disconnectFrame?.();disconnectFrame=null;port?.close();port=null;frame?.remove();frame=null;
  if(direct)safe(()=>window.ym(id,'destruct'));
  purge();
  if(direct&&started){safe(()=>sessionStorage.setItem('gs-cookie-saved','1'));location.reload()}
 }
 document.addEventListener('gs:cookie-preferences',e=>safe(()=>e.detail.optional?begin():stop()));
 let corporate=false;
 document.addEventListener('click',e=>{
  if(!enabled)return;
  const contact=e.target.closest('[data-contact]');
  if(contact)corporate=!!contact.closest('#gift-team');
  const a=e.target.closest('a[href]');if(!a)return;
  const goal=({'t.me':'telegram_click','vk.com':'vk_click'})[a.hostname];
  if(goal){emit(goal);if(corporate&&a.closest('#contact-choice'))emit('corporate_certificate_contact')}
 },true);
})();
