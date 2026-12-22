(()=>{'use strict';const section=document.querySelector('#promotions');if(!section)return;const grid=section.querySelector('#promo-cards'),status=section.querySelector('#promo-copy-status'),message=section.querySelector('#promo-message'),retry=section.querySelector('#promo-retry');let controller,serial=0,retryTimer=0,failures=0;
function cancelRetry(){clearTimeout(retryTimer);retryTimer=0;}
function state(value,detail=''){section.dataset.promoState=value;section.hidden=value==='empty';grid.hidden=value!=='ready';message.hidden=value==='ready'||value==='empty';retry.hidden=value!=='error';message.textContent=detail;}
async function refresh(){state('ready');section.hidden=false;}
retry.addEventListener('click',()=>refresh());section.addEventListener('click',async e=>{const b=e.target.closest('[data-promo-code]');if(!b)return;if(b.dataset.state)return;
 const code=b.dataset.promoCode,label=b.querySelector('.code-feedback');b.dataset.state='pending';
 try{await navigator.clipboard.writeText(code);b.dataset.state='success';label.textContent='Скопировано';status.textContent='Скопировано';window.GSAnalytics?.event('promo_copy')}
 catch{b.dataset.state='error';label.textContent='Не удалось скопировать промокод';status.textContent=label.textContent}
 setTimeout(()=>{if(b.isConnected){delete b.dataset.state;label.textContent='Скопировать';status.textContent=''}},2600);
});
if(section.dataset.promoState==='preview'){if(location.protocol!=='file:')state('loading','Проверяем актуальные предложения.');refresh();}window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});window.addEventListener('online',()=>refresh());window.addEventListener('pagehide',()=>{++serial;cancelRetry();controller?.abort()});
})();