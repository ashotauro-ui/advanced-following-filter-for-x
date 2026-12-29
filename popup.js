(async()=>{
 const api=globalThis.browser || chrome;
 const fields=[...document.querySelectorAll('input,select,textarea')], status=document.getElementById('status');
 const {dhNativeSettings:v={}}=await api.storage.local.get('dhNativeSettings');
 for(const f of fields)if(f.id in v){if(f.type==='checkbox')f.checked=v[f.id];else f.value=v[f.id];}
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
   const settings={};
   for(const f of fields)settings[f.id]=f.type==='checkbox'?f.checked:['rank','display','roster'].includes(f.id)?f.value:Number(f.value);
   await api.storage.local.set({dhNativeSettings:settings});
   saved=true;
   if (connected) {
     try {
       if (await api.tabs.sendMessage(tabId,'reload')) { window.close(); return; }
     } catch {}
   }
   status.textContent='Settings saved. Open or refresh X to apply them.';
 };
})();
