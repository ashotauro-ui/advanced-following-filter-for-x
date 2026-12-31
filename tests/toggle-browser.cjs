// End-to-end Chromium extension test against an intercepted X fixture.
// Run with the unpacked Chrome package path (or source root).
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'affx-toggle-'));
const extension=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const posts=[
 ['1','alice',100],['2','alice',10],['3','bob',20],['4','carol',5,true]
];
const rows=posts.map(([id,user,n,reply])=>({entryId:id,content:{itemContent:{tweet_results:{result:{
 rest_id:id,legacy:{favorite_count:n,created_at:new Date().toUTCString(),...(reply?{in_reply_to_status_id_str:'1'}:{})},
 core:{user_results:{result:{core:{screen_name:user}}}}
}}}}}));
const raw={data:{home:{home_timeline_urt:{instructions:[{entries:rows}]}}}};
const endpoint='/i/api/graphql/test/HomeLatestTimeline?variables='+encodeURIComponent(JSON.stringify({count:20}));
const html=`<!doctype html><meta charset="utf-8"><style>main{width:600px;margin:auto}article{min-height:110px;border:1px solid}button{padding:15px}</style>
<main data-testid="primaryColumn"><div role="tablist"><button role="tab" aria-selected="true">For you</button><button role="tab" aria-selected="false">Following</button></div><div id="feed"></div></main>
<script>
const tabs=[...document.querySelectorAll('[role=tab]')];
tabs.forEach(t=>t.onclick=()=>tabs.forEach(n=>n.setAttribute('aria-selected',n===t)));
fetch(${JSON.stringify(endpoint)}).then(r=>r.json()).then(d=>{
 document.querySelector('#feed').innerHTML=d.data.home.home_timeline_urt.instructions[0].entries.map(r=>{
 const t=r.content.itemContent.tweet_results.result,u=t.core.user_results.result.core.screen_name;
 return '<article><a href="/'+u+'/status/'+t.rest_id+'"><time>'+t.rest_id+'</time></a>'
 +(t.legacy.in_reply_to_status_id_str?'<span>Replying to @alice</span>':'')+'</article>';
 }).join('');
 window.loaded=true;
});
</script>`;
(async()=>{
 const context=await chromium.launchPersistentContext(profile,{channel:'chromium',executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,ignoreDefaultArgs:['--disable-extensions'],
 args:['--no-sandbox','--disable-extensions-except='+extension,'--load-extension='+extension]});
 try{
 const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
 const settings={enabled:true,limit:1,depth:0,count:100,openFollowing:false,replies:false};
 const clock={timeEnabled:true,daily:2,sessionMinutes:0,scope:'both',countdown:true,warning:0,override:false,resetAt:'00:00'};
 await worker.evaluate(({settings,clock})=>chrome.storage.local.set({dhNativeSettings:settings,feedLimit:clock}),{settings,clock});
 const counts=[];
 await context.route('https://x.com/**',route=>{
 const u=new URL(route.request().url());
 if(u.pathname.includes('/graphql/')){
   counts.push(JSON.parse(u.searchParams.get('variables')).count);
   return route.fulfill({json:raw});
 }
 return route.fulfill({contentType:'text/html',body:html});
 });
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const cdp=await context.newCDPSession(page);
 await cdp.send('DOM.enable');
 // Closed extension shadow root: use CDP for inspection and trusted mouse clicks.
 async function find(id){
   const {root}=await cdp.send('DOM.getDocument',{depth:-1,pierce:true});
   function visit(n){
     const a=n.attributes||[];
     if(a.some((v,i)=>i%2===0&&v==='id'&&a[i+1]===id))return n;
     for(const child of [...(n.children||[]),...(n.shadowRoots||[])]){const hit=visit(child);if(hit)return hit;}
   }
   return visit(root);
 }
 async function ui(id){
   const n=await find(id);if(!n)return null;
   const obj=await cdp.send('DOM.resolveNode',{nodeId:n.nodeId});
   try{
     return (await cdp.send('Runtime.callFunctionOn',{objectId:obj.object.objectId,returnByValue:true,functionDeclaration:
       'function(){const r=this.getBoundingClientRect();return {text:this.textContent,visible:r.width>0&&r.height>0,x:r.x+r.width/2,y:r.y+r.height/2,right:r.right,left:r.left}}'})).result.value;
   }finally{await cdp.send('Runtime.releaseObject',{objectId:obj.object.objectId});}
 }
 async function wait(fn,msg){
   for(let i=0;i<100;i++){const v=await fn();if(v)return v;await page.waitForTimeout(100);}
   throw Error(msg);
 }
 const loaded=()=>page.waitForFunction(()=>window.loaded===true);
 const visible=()=>page.locator('#feed article:visible time').allTextContents();
 const usage=()=>worker.evaluate(async()=>(await chrome.storage.local.get('feedUsage')).feedUsage);
 const button=async label=>wait(async()=>{let v=await ui('filter-toggle');return v?.visible&&v.text===label&&v},label);
 const click=async label=>{const v=await button(label);await Promise.all([page.waitForEvent('load'),page.mouse.click(v.x,v.y)]);await loaded();};
 await page.goto('https://x.com/home');await loaded();
 await page.getByRole('tab',{name:'Following'}).click();
 await button('Disable filter');
 assert.deepEqual((await visible()).sort(),['1','3']);
 assert.equal(counts.at(-1),100);
 const badge=await wait(async()=>{const v=await ui('badge');return v?.visible&&v},'countdown');
 assert(badge.right<= (await button('Disable filter')).left,'side by side');
 await page.waitForTimeout(2400);
 const before=(await usage()).used;assert(before>0);
 // Continuation keys must be discarded on changing modes.
 await page.evaluate(()=>{sessionStorage.setItem('dh24-next','stale');sessionStorage.setItem('dh25-progress','stale')});
 await click('Disable filter');await button('Enable filter');
 assert.deepEqual(await visible(),['1','2','3','4']);
 assert.equal(counts.at(-1),20,'first request already bypasses filter');
 assert(await page.evaluate(()=>sessionStorage.getItem('dh24-next')===null&&sessionStorage.getItem('dh25-progress')===null));
 assert((await usage()).used>=before,'usage preserved on disable');
 await page.waitForTimeout(2400);
 const after=(await usage()).used;assert(after>before,'timer accrues unfiltered');
 await page.reload();await loaded();
 // Native fixture resets to For You after ordinary refresh; manual tab selection must still work.
 await page.getByRole('tab',{name:'Following'}).click();
 await button('Enable filter');
 assert.equal(counts.at(-1),20);
 await click('Enable filter');await button('Disable filter');
 assert.deepEqual((await visible()).sort(),['1','3']);
 assert.equal(counts.at(-1),100);
 assert((await usage()).used>=after,'usage preserved on enable');
 assert.deepEqual(await worker.evaluate(async()=>(await chrome.storage.local.get('dhNativeSettings')).dhNativeSettings),settings);
 await page.getByRole('tab',{name:'For you'}).click();
 await wait(async()=>!(await ui('filter-toggle'))?.visible,'toggle hidden on For You');
 await page.getByRole('tab',{name:'Following'}).click();
 await click('Disable filter');await button('Enable filter');
 // Independent tabs are not globally bypassed.
 const second=await context.newPage();await second.goto('https://x.com/home');
 await second.waitForFunction(()=>window.loaded===true);
 assert.equal(counts.at(-1),100);await second.close();
 await page.bringToFront();
 // Expire the allowance while filtering is disabled.
 await worker.evaluate(async()=>{const {feedUsage}=await chrome.storage.local.get('feedUsage');feedUsage.used=120000;await chrome.storage.local.set({feedUsage})});
 await wait(async()=>await page.locator('[data-affx-locked]').count(),'timer lock');
 assert(!(await ui('filter-toggle'))?.visible,'toggle cannot bypass lock');
 await page.reload();await loaded();
 await wait(async()=>await page.locator('[data-affx-locked]').count(),'lock survives reload');
 await worker.evaluate(async()=>{const {feedLimit}=await chrome.storage.local.get('feedLimit');feedLimit.timeEnabled=false;await chrome.storage.local.set({feedLimit})});
 await wait(async()=>!(await page.locator('[data-affx-locked]').count()),'unlock');
 await page.getByRole('tab',{name:'Following'}).click();await button('Enable filter');
 assert(!(await ui('badge'))?.visible);
 await click('Enable filter');await button('Disable filter');
 assert.deepEqual((await visible()).sort(),['1','3']);
 assert.deepEqual(errors,[]);
 console.log('PASS Chromium: real extension injection, trusted toggle clicks, early bypass, native order, duplicate/reply restoration, re-enable, refresh, per-tab state, unchanged settings, timer usage and lock, hidden countdown, For You');
 }finally{await context.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(profile,{recursive:true,force:true}));
