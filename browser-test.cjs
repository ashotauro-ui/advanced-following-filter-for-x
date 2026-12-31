// Browser fixture. Requires Playwright and Chromium. No live X requests.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 for(const mode of ['default','off','already','early','profile']){
   const page=await browser.newPage();
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<main></main>'}));
   await page.goto('https://x.com/'+(mode==='profile'?'someone':'home'));
   await page.evaluate(mode=>{
     window.browser={storage:{local:{get:async()=>({dhNativeSettings:mode==='off'?{openFollowing:false}:{}})},onChanged:{addListener(){}}},runtime:{onMessage:{addListener(){}}}};
     window.count=0;
     window.mount=()=>{
       document.querySelector('main').innerHTML='<div role="tablist"><button role="tab">For you</button><button role="tab">Following</button></div>';
       const tabs=[...document.querySelectorAll('[role=tab]')];
       tabs.forEach((t,i)=>{
         t.setAttribute('aria-selected',i===Number(mode==='already'));
         t.onclick=()=>{if(i)count++;tabs.forEach(n=>n.setAttribute('aria-selected',n===t));};
       });
     };
   },mode);
   await page.addScriptTag({path:__dirname+'/settings.js'});
   await page.waitForTimeout(350);
   await page.evaluate(()=>mount());
   if(mode==='early')await page.getByText('For you').click();
   await page.waitForTimeout(620);
   assert.equal(await page.evaluate(()=>count),Number(mode==='default'),mode);
   if(mode==='default'){
     await page.getByText('For you').click();
     await page.waitForTimeout(550);
     assert.equal(await page.evaluate(()=>count),1);
     await page.evaluate(()=>history.pushState({},'','/explore'));
     await page.waitForTimeout(350);
     await page.evaluate(()=>history.pushState({},'','/home'));
     await page.waitForTimeout(550);
     assert.equal(await page.evaluate(()=>count),2);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS Home',mode);
   await page.close();
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
