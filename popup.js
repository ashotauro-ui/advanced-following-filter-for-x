(async()=>{
 const api=globalThis.browser || chrome;
 const fields=[...document.querySelectorAll('input,select,textarea')], status=document.getElementById('status');
 const {dhNativeSettings:v={}}=await api.storage.local.get('dhNativeSettings');
 for(const f of fields)if(f.id in v){if(f.type==='checkbox')f.checked=v[f.id];else f.value=v[f.id];}
 const rank=document.getElementById('rank');
 const order=document.getElementById('display');
 const updateHint=()=>{document.getElementById('hourHint').hidden=rank.value!=='hourly'&&order.value!=='hourly';};
 order.addEventListener('change',updateHint);rank.addEventListener('change',updateHint);updateHint();
 const [tab]=await api.tabs.query({active:true,currentWindow:true});
 async function refresh(){try{status.textContent=await api.tabs.sendMessage(tab.id,'report');}catch{status.textContent='Open X and refresh the Following tab.';}}
 await refresh();setInterval(refresh,1200);
 document.getElementById('save').onclick=async()=>{
 const settings={};for(const f of fields)settings[f.id]=f.type==='checkbox'?f.checked:['rank','display','roster'].includes(f.id)?f.value:Number(f.value);
 await api.storage.local.set({dhNativeSettings:settings});
 try{await api.tabs.sendMessage(tab.id,'reload');window.close();}catch{status.textContent='Saved. Refresh X to apply.';}
 };
})();
