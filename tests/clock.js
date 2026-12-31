const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=file=>fs.readFileSync(__dirname+'/../'+file+'.js','utf8');
let now=+new Date(2026,11,31,12),handler,install,changed,closed;
const prefs={daily:2,timeEnabled:true,sessionMinutes:1,override:false,resetAt:'00:00',scope:'both',countdown:true,warning:1};
const db={dhNativeSettings:{roster:'old',limit:2},feedLimit:prefs};
class Clock extends Date{static now(){return now;}}
const chrome={storage:{local:{get:async()=>structuredClone(db),set:async data=>Object.assign(db,structuredClone(data))},
 onChanged:{addListener:f=>changed=f}},
 runtime:{onMessage:{addListener:f=>handler=f},onInstalled:{addListener:f=>install=f},
 sendMessage:msg=>new Promise(resolve=>handler(msg,{tab:{id:1}},resolve))},
 tabs:{remove:id=>closed=id},contextMenus:{removeAll(){},create(){},onClicked:{addListener(){}}},action:{onClicked:{addListener(){}}}};
const restart=()=>vm.runInNewContext(src('background'),{chrome,Date:Clock});
const get=(elapsed=0,command,id=2)=>new Promise(resolve=>handler({type:'feedClock',command,elapsed},{tab:{id}},resolve));
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
restart();await install();assert.deepEqual(db.dhNativeSettings,{limit:2});
await get();
for(let i=0;i<60;i++){
 now+=1000;await Promise.all([get(1000),get(1000,undefined,3)]);
}
restart();let r=await get(0,'extend');
assert.equal(r.state.used,60000);assert.equal(r.remaining,0);assert(!r.daily);
now+=300000;r=await get();assert.equal(r.remaining,60000);assert.equal(r.state.used,60000);
for(let i=0;i<60;i++){now+=1000;r=await get(1000);}
assert(r.daily);assert.equal(r.remaining,0);
prefs.override=true;r=await get(0,'extend');assert.equal(r.remaining,300000);
assert.equal((await get(0,'extend')).remaining,300000);
now+=120000;assert.equal((await get(120000)).state.used,120000);
prefs.resetAt='14:15';now=+new Date(2026,11,31,14,14,59);await get();now+=1000;
assert.equal((await get(1000)).state.used,0);
console.log('PASS migration, concurrent tabs, restart, session break, strict and extended limits, custom reset');
let tick,focus=true,tab='Following',nodes=[],events={};
function make(tag){
 const n={tag,style:{},append(){},attachShadow:()=>make('shadow'),
 getBoundingClientRect:()=>({left:200,width:600,right:800}),
 setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];}};
 nodes.push(n);return n;
}
const column=make('main'),location={pathname:'/home'};
const document={createElement:make,documentElement:make('html'),hasFocus:()=>focus,hidden:false,
 querySelector:s=>s==='main'?column:null,addEventListener(){}};
const window={addEventListener:(n,f)=>events[n]=f};
Object.assign(prefs,{daily:3,sessionMinutes:0,scope:'Following'});
vm.runInNewContext(src('timer')+';startFeedTimer(chrome,read)',{chrome,window,document,location,Date:Clock,innerWidth:1000,
 read:()=>tab,setInterval:f=>tick=f,clearInterval(){}});
await flush();
async function advance(n){for(let i=0;i<n;i++){now+=1000;tick();await flush();}}
await advance(65);assert.equal(db.feedUsage.used,60000);
const badge=nodes.find(n=>n.id==='badge');assert.match(badge.textContent,/Paused/);
focus=false;events.pointermove({isTrusted:true});await advance(5);assert.equal(db.feedUsage.used,60000);
focus=true;await advance(2);assert.equal(db.feedUsage.used,61000);
tab='For you';await advance(2);assert.equal(db.feedUsage.used,61000);
tab='Following';document.hidden=true;await advance(2);assert.equal(db.feedUsage.used,61000);
document.hidden=false;
const apply=async patch=>{Object.assign(prefs,patch);changed({feedLimit:{newValue:structuredClone(prefs)}},'local');await flush();};
await apply({daily:1});assert('data-affx-locked' in column);
for(const path of ['/messages','/explore','/i/bookmarks','/user','/user/status/1']){
 location.pathname=path;await advance(1);assert(!('data-affx-locked' in column));
}
location.pathname='/home';await advance(1);assert('data-affx-locked' in column);
tab='For you';await advance(1);assert(!('data-affx-locked' in column));
await apply({scope:'both'});assert('data-affx-locked' in column);
nodes.find(n=>n.id==='more').onclick({isTrusted:true});await flush();assert(!('data-affx-locked' in column));
assert.match(badge.textContent,/5:00/);
nodes.find(n=>n.textContent==='Close X').onclick({isTrusted:true});await flush();assert.equal(closed,1);
await apply({timeEnabled:false});assert(!('data-affx-locked' in column));
console.log('PASS idle, focus, background tabs, feed selection, blocking, exempt pages, extension and close');
})().catch(e=>{console.error(e);process.exitCode=1});
