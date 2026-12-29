const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let button,frames=[],posts=[],reloads=0;
const events=[],messages=[];
const tab={textContent:'Following',getAttribute:()=>null,closest:()=>null,matches:()=>true};
function article(id,name,reply){
 const a={getBoundingClientRect:()=>({top:100,bottom:250,height:150}),closest:()=>null,querySelector:()=>({closest:()=>({getAttribute:()=>'/'+name+'/status/'+id})}),
 querySelectorAll:()=>reply?[{textContent:'Replying to @someone',closest:s=>s==='article'?a:null}]:[],
 setAttribute(){this.hidden=true},removeAttribute(){this.hidden=false}};
 return a;
}
posts=[article(1,'Sample_A',true),article(2,'Other',false),article(3,'Sample_A',true),article(4,'Other',false)];
const document={querySelector:()=>null,addEventListener(){},body:{},documentElement:{scrollHeight:2000,append(n){if(n.tag==='button')button=n}},createElement:tag=>({tag,style:{},setAttribute(){}}),querySelectorAll:s=>s==='article'?posts:[tab]};
const window={innerHeight:900,scrollY:0,addEventListener:(k,f)=>events.push([k,f]),postMessage:m=>messages.push(m)};
const location={pathname:'/home',origin:'https://x.com',reload(){reloads++}};
const fire=(type,e)=>events.filter(([k])=>k===type).forEach(([,f])=>f(e));
const flush=()=>{while(frames.length)frames.shift()()};
let timers=new Map(),seq=0,change,config={};
const later=(fn,ms)=>{if(ms===230){fn();return 0;}timers.set(++seq,{fn,ms});return seq};
const pending=()=>[...timers.values()].find(t=>t.ms===3200);
vm.runInNewContext(fs.readFileSync(__dirname+'/../settings.js','utf8'),{window,document,location,setTimeout:later,clearTimeout:id=>timers.delete(id),MutationObserver:class{observe(){}},requestAnimationFrame:f=>frames.push(f),chrome:{storage:{local:{get:async()=>({dhNativeSettings:config})},onChanged:{addListener(fn){change=fn}}},runtime:{onMessage:{addListener(){}}}}});

(async()=>{
const settle=async()=>{await new Promise(r=>setImmediate(r));flush()};
const page=d=>{fire('message',{source:window,origin:location.origin,data:{source:'dh24-page',...d}});flush()};
await settle();assert(button.hidden);assert.deepEqual(posts.map(a=>!!a.hidden),[true,false,true,true]);
window.scrollY=1100;fire('scroll');flush();page({available:true});
assert(!pending());assert.equal(reloads,0);assert.equal(button.textContent,'Continue from here');
assert(!messages.some(m=>m.source==='dh24-continue'));
button.onclick();flush();assert.equal(messages.at(-1).source,'dh24-continue');
page({available:false});assert(button.hidden);
page({ended:true});assert.match(button.textContent,/caught up on available/);
config={roster:'@Other @Quiet'};change({dhNativeSettings:true});await settle();assert.match(button.textContent,/1 of 2/);
posts.push(article(5,'Quiet',false));fire('scroll');flush();assert.match(button.textContent,/All listed accounts seen/);
tab.textContent='For you';fire('scroll');flush();assert(button.hidden);assert(posts.every(a=>!a.hidden));
console.log('PASS end-of-feed controls, no automatic reload, manual continuation, incomplete and complete rosters, duplicate and reply checks');
})().catch(e=>{console.error(e);process.exitCode=1});
