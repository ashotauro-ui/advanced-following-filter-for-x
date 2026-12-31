(async()=>{
 const api=globalThis.browser || chrome;
 const fields=[...document.querySelectorAll('input,select')], status=document.getElementById('status');
 const {dhNativeSettings:feed={},feedLimit:clock={}}=await api.storage.local.get(['dhNativeSettings','feedLimit']);
 const v={...feed,...clock};
 for(const f of fields)if(f.id in v){if(f.type==='checkbox')f.checked=v[f.id];else f.value=v[f.id];}
 const toggle=document.getElementById('timeEnabled');
 const showClock=()=>{document.getElementById('clockFields').disabled=!toggle.checked;};
 toggle.addEventListener('change',showClock);showClock();
 const rank=document.getElementById('rank');
 const order=document.getElementById('display');
 const updateHint=()=>{document.getElementById('hourHint').hidden=rank.value!=='hourly'&&order.value!=='hourly';};
 order.addEventListener('change',updateHint);rank.addEventListener('change',updateHint);updateHint();
 // Only the originating X tab should be reloaded. Never reload an unrelated page.
 const source=new URLSearchParams(location.search).get('source');
 const tabId=source && /^\d+$/.test(source) ? Number(source) : null;
 const save=document.getElementById('save');
 let connected=false, saved=false;
 async function refresh(){
   if (saved) return;
   let report;
   if (tabId!==null) {
     try { report=await api.tabs.sendMessage(tabId,'report'); } catch {}
   }
   if (saved) return;
   connected=typeof report==='string';
   status.textContent=connected ? report : 'To see feed statistics, open Filter settings from an X tab.';
   save.textContent=connected ? 'Save and reload X' : 'Save settings';
 }
 await refresh();
 if(tabId!==null)setInterval(refresh,1200);
 save.onclick=async()=>{
   const settings={},feedLimit={};
   for(const f of fields){
     const timer=f.closest('#clock');
     if(timer && toggle.checked && !f.reportValidity())return;
     if(timer && !toggle.checked && f.required){
       const {rangeOverflow,rangeUnderflow,stepMismatch}=f.validity;
       if(!f.value||rangeOverflow||rangeUnderflow||stepMismatch)f.value=f.defaultValue;
     }
     const target=timer?feedLimit:settings;
     target[f.id]=f.type==='checkbox'?f.checked:['rank','display','scope','resetAt'].includes(f.id)?f.value:Number(f.value);
   }
   await api.storage.local.set({dhNativeSettings:settings,feedLimit});
   saved=true;
   if (connected) {
     try {
       if (await api.tabs.sendMessage(tabId,'reload')) { window.close(); return; }
     } catch {}
   }
   status.textContent='Settings saved. Open or refresh X to apply them.';
 };
})();
