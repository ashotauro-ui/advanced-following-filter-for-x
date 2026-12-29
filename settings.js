(()=>{
 const api=globalThis.browser || chrome;
 let buffer='',report='',enabled=true;
 function currentTab(){
   if(!['/home','/home/','/'].includes(location.pathname))return 'Outside Home';
   const label=n=>(n.getAttribute('aria-label')||n.textContent||'').trim().replace(/\s+/g,' ');
   const kind=n=>/^Following(?:\b|Popular|Recent)/i.test(label(n))?'Following':/^For\s*you\b/i.test(label(n))?'For you':'';
   const options=[...document.querySelectorAll('[role="tab"],[role="tablist"] a,[role="tablist"] button,main a[href="/home"],main button,main [role="link"],main [role="button"],[data-testid="ScrollSnap-List"] > div')].filter(n=>!n.closest('article,aside,[role="article"]')&&kind(n)&&label(n).length<65);
   const active=options.find(n=>n.matches('[aria-selected="true"],[aria-current="true"],[aria-current="page"],[data-state="active"],[aria-pressed="true"]'));
   if(active)return kind(active);
   const pair=options.filter(n=>n.getBoundingClientRect().width>0);
   if(new Set(pair.map(kind)).size===2){
     const marked=pair.filter(n=>{
       const style=getComputedStyle(n);
       if(parseFloat(style.borderBottomWidth)>=2&&style.borderBottomStyle!=='none'&&!/transparent|, 0\)$/.test(style.borderBottomColor))return true;
       return [...n.querySelectorAll('div,span')].some(child=>{
         const r=child.getBoundingClientRect();
         return r.height>=2&&r.height<=6&&r.width>16&&!/transparent|, 0\)$/.test(getComputedStyle(child).backgroundColor);
       });
     });
     if(new Set(marked.map(kind)).size===1)return kind(marked[0]);
   }
   // Some desktop layouts use unlabelled divs and an underline on a sibling.
   const labels=[...document.querySelectorAll('span,div,a,button')].filter(n=>{
     if(n.childElementCount||! /^(Following|For you)$/i.test(n.textContent.trim())||n.closest('article,aside,[role="article"]'))return false;
     const r=n.getBoundingClientRect();return r.width>0&&r.top>=-3&&r.top<160;
   });
   for(const a of labels.filter(n=>kind(n)==='Following')){
     const b=labels.find(n=>kind(n)==='For you'&&Math.abs(n.getBoundingClientRect().top-a.getBoundingClientRect().top)<12);
     if(!b)continue;
     const score=n=>{
       let points=parseFloat(getComputedStyle(n).fontWeight)||400;
       for(let x=n,i=0;x&&i<6;x=x.parentElement,i++){
         if(x.contains(a)&&x.contains(b))break;
         if(x.matches('[aria-selected="true"],[aria-current="page"],[data-state="active"]'))return 5000;
         if([...x.querySelectorAll('span,div')].some(y=>{
           const r=y.getBoundingClientRect();return r.height>=1&&r.height<=6&&r.width>=18&&!/transparent|, 0\)$/.test(getComputedStyle(y).backgroundColor);
         }))return 3000;
       }
       return points;
     };
     const diff=score(a)-score(b);
     if(Math.abs(diff)>=50)return diff>0?'Following':'For you';
   }
   return 'Home · tab unconfirmed';
 }
 let available=false,prefs={},button,queued=false,ended=false,armed=false,busy=false,stalled=false;
 let timer=null,ready=false,target=new Set(),viewed=new Set(),hops=0,priorY=0,done=false;
 const progressKey='dh25-progress';
 try{
   const saved=JSON.parse(sessionStorage.getItem(progressKey)||'null');
   sessionStorage.removeItem(progressKey);
   if(saved?.until>Date.now()&&Array.isArray(saved.viewed)){
     viewed=new Set(saved.viewed);hops=Number(saved.hops)||0;
   }
 }catch{}
 const checked=new WeakMap();
 const history=new Map(),masked=new Set();
 function covered(){return target.size>0&&[...target].every(h=>viewed.has(h));}
 function progress(){
   return target.size?[...target].filter(h=>viewed.has(h)).length+' of '+target.size+' listed accounts seen.':viewed.size+' accounts seen.';
 }
 function cancelTimer(){if(timer!==null){clearTimeout(timer);timer=null;}}
 function atBottom(){return document.documentElement.scrollHeight-window.innerHeight-window.scrollY<=48;}
 function safe(){
   if([...document.querySelectorAll('[contenteditable="true"]')].some(n=>n.textContent?.trim()&&n.getAttribute?.('contenteditable')==='true'))return false;
   return ready&&enabled&&!document.hidden&&currentTab()==='Following'&&atBottom()&&!document.querySelector('[role="dialog"],[contenteditable="true"]:focus,[data-testid="tweetTextarea_0"]:not(:empty) [data-text="true"]');
 }
 function advance(){
   if(!available||busy||!safe()||covered())return;
   cancelTimer();busy=true;
   try{sessionStorage.setItem(progressKey,JSON.stringify({until:Date.now()+30000,viewed:[...viewed],hops:hops+1}));}catch{}
   window.postMessage({source:'dh24-continue'},location.origin);
   setTimeout(()=>{if(busy){busy=false;armed=false;stalled=true;schedule();}},6000);
   schedule();
 }
 window.addEventListener('message',e=>{
   if(e.source!==window||e.origin!==location.origin)return;
   if(e.data?.source==='dh25-loading'){cancelTimer();available=false;ended=false;schedule();}
   if(e.data?.source==='dh24-page'){
     cancelTimer();busy=false;available=e.data.available===true;ended=e.data.ended===true;
     stalled=e.data.stalled===true;
     if(hops>0&&e.data.empty&&hops<3)armed=true;
     schedule();
   }
 });
 function schedule(){
   if(queued||typeof requestAnimationFrame!=='function')return;
   queued=true;setTimeout(()=>requestAnimationFrame(()=>{queued=false;review();}),230);
 }
 function review(){
   const active=enabled&&currentTab()==='Following';
   if(!button){
     button=document.createElement('button');button.type='button';
     button.setAttribute('aria-live','polite');
     button.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:2147483640;border:1px solid #80b4b5;border-radius:24px;padding:12px 19px;background:#104f58;color:white;font:600 15px system-ui;cursor:pointer;box-shadow:0 3px 14px #0004;max-width:90vw';
     button.onclick=()=>{
       if(done||ended||!available){location.reload();return;}
       
       if(!busy){stalled=false;advance();}
     };
     document.documentElement.append(button);
   }
   const next=new Set();
   if(active){
     const seen=new Set();
     for(const a of document.querySelectorAll('article')){
       if(a.parentElement?.closest('article')||a.closest('aside,[role="dialog"]'))continue;
       const link=a.querySelector('time')?.closest('a[href*="/status/"]')||a.querySelector('a[href*="/status/"]');
       const m=link?.getAttribute('href')?.match(/^\/(\w+)\/status\/(\d+)/);
       if(!m||m[1]==='i')continue;
       const key=m[1].toLowerCase(),id=m[2];
       const previous=checked.get(a);
       const reply=!prefs.replies&&(previous?.id===id&&previous.reply||(!previous||previous.id!==id||previous.tries<2)&&[...a.querySelectorAll('span,div')].some(n=>!n.childElementCount&&/^Replying to(?:\s|$)/i.test(n.textContent.trim())&&!n.closest('[data-testid="tweetText"]')&&n.closest('article')===a));
       checked.set(a,{id,reply,tries:previous?.id===id?previous.tries+1:1});
       const group=history.get(key)||new Set();
       if(reply||seen.has(id)||(!group.has(id)&&group.size>=(prefs.limit||1))){
         next.add(a);if(!masked.has(a))a.setAttribute('data-dh24-skip','1');
       }else{group.add(id);history.set(key,group);seen.add(id);
         const box=a.getBoundingClientRect();
         if(ready&&!document.hidden&&box.height>0&&Math.min(box.bottom,window.innerHeight)-Math.max(70,box.top)>=Math.min(75,box.height*.5))viewed.add(key);}
     }
   }
   for(const a of masked)if(!next.has(a))a.removeAttribute('data-dh24-skip');
   masked.clear();for(const a of next)masked.add(a);
   const near=active&&atBottom();
   done=covered();
   button.hidden=!near||(!available&&!ended&&!done&&!stalled&&!busy);
   const title=done?'You’re all caught up · All listed accounts seen · Start over':
     ended?(target.size?'End of available posts · '+progress()+' Start over':'You’re all caught up on available posts · Start over'):
     busy?'Loading older posts…':stalled?'Loading paused · Retry':'Continue from here';
   if(button.textContent!==title)button.textContent=title;

 }
 if(typeof MutationObserver!=='undefined'){
   const init=()=>{
     const style=document.createElement('style');style.textContent='article[data-dh24-skip="1"]{display:none!important}';document.documentElement.append(style);
     new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-selected','href']});
     window.addEventListener('scroll',schedule,{passive:true});
     window.addEventListener('wheel',e=>{if(e.deltaY>0&&atBottom()){armed=true;schedule();}},{passive:true});
     document.addEventListener('visibilitychange',schedule);window.addEventListener('resize',schedule);schedule();
   };
   if(document.body)init();else document.addEventListener('DOMContentLoaded',init,{once:true});
 }
 const send=async()=>{const {dhNativeSettings={}}=await api.storage.local.get('dhNativeSettings');
 enabled=dhNativeSettings.enabled!==false;prefs=dhNativeSettings;ready=true;
 target=new Set((prefs.roster||'').split(/[\s,]+/).map(v=>v.replace(/^@/,'').toLowerCase()).filter(v=>/^\w{1,15}$/.test(v)));schedule();
 window.postMessage({source:'dh20-config',config:{...dhNativeSettings,roster:undefined}},location.origin);};
 window.addEventListener('message',e=>{
 if(e.source!==window||e.origin!==location.origin)return;
 if(e.data?.source==='dh20-ready')send();
 if(e.data?.source==='dh26-buffer')buffer=String(e.data.message).slice(0,90);
 if(e.data?.source==='dh20-report'&&typeof e.data.message==='string')report=e.data.message.slice(0,180);
 });
 api.runtime.onMessage.addListener((m,s,respond)=>{
 if(m==='report'){
   const tab=currentTab();
   const msg=!enabled?'Filtering is off.':tab==='For you'||tab==='Outside Home'?'Filtering only applies to Following.':report||'No matching response captured yet. Loaded posts may be cached.';
   respond(tab+' · '+msg+(tab==='Following'&&ready?' '+progress()+' '+buffer:''));
 }
 if(m==='reload'){respond(true);location.reload();}
 });
 api.storage.onChanged.addListener(ch=>{if(ch.dhNativeSettings)send();});
 send();
})();
