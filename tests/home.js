const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
async function run(mode){
 const events={},frames=[],tabs=[];
 const strip={textContent:'For you Following'};
 let selected=mode==='already'?1:0,clicks=0;
 const location={pathname:mode==='profile'?'/user':'/home',origin:'https://x.com'};
 const window={addEventListener:(k,f)=>events[k]=f,postMessage(){},innerHeight:800,scrollY:0};
 const document={body:{},documentElement:{append(){},scrollHeight:1500},createElement:()=>({style:{},setAttribute(){}}),addEventListener(){},querySelector:()=>null,querySelectorAll:s=>s==='article'?[]:tabs};
 const storage={local:{get:async()=>({dhNativeSettings:mode==='off'?{openFollowing:false}:{}})},onChanged:{addListener(){}}};
 const api={storage,runtime:{onMessage:{addListener(){}}}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../settings.js','utf8'),{window,document,location,chrome:api,MutationObserver:class{observe(){}},requestAnimationFrame:f=>frames.push(f),setTimeout:f=>f()});
 await new Promise(resolve=>setImmediate(resolve));
 function flush(){events.scroll();while(frames.length)frames.shift()();}
 flush();
 for(const [i,textContent] of ['For you','Following'].entries()){
   tabs.push({textContent,getAttribute:()=>null,matches:s=>s!=='a'&&i===selected,
    closest(s){return s.includes('article')?null:s.includes('tablist')?strip:this},
    getBoundingClientRect:()=>({top:30,width:150,height:42}),click(){clicks++;selected=i}});
 }
 if(mode==='early')events.pointerdown({isTrusted:true,target:tabs[0]});
 flush();flush();
 assert.equal(clicks,mode==='default'?1:0,mode);
 if(mode==='default'){
   selected=0;flush();assert.equal(clicks,1);
   location.pathname='/explore';flush();location.pathname='/home';flush();assert.equal(clicks,2);
 }
 console.log('PASS Home',mode);
}
(async()=>{for(const mode of ['default','off','already','early','profile'])await run(mode)})();
