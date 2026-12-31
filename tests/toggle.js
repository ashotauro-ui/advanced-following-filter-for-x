// Combined MAIN script, isolated settings/timer, and real background clock.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const base=process.argv[2]||path.join(__dirname,'..');
const src=f=>fs.readFileSync(path.join(base,f+'.js'),'utf8');
const key='affx-filter-bypassed',reloadKey='affx-filter-toggle-reload';
const origin='https://x.com',url=origin+'/i/api/graphql/test/HomeLatestTimeline?variables='+encodeURIComponent(JSON.stringify({count:20}));
let now=+new Date(2026,11,31,12);
class Clock extends Date{static now(){return now;}}
const flush=()=>new Promise(r=>setImmediate(r));
const raw={data:{home:{home_timeline_urt:{instructions:[{entries:[
 ...[['1','alice',100],['2','alice',10],['3','bob',20],['4','carol',5,true]].map(([id,handle,likes,reply])=>({
 entryId:id,content:{itemContent:{tweet_results:{result:{rest_id:id,legacy:{favorite_count:likes,created_at:new Date(now).toISOString(),...(reply?{in_reply_to_status_id_str:'1'}:{})},core:{user_results:{result:{core:{screen_name:handle}}}}}}}}})),
 {entryId:'cursor',content:{cursorType:'Bottom',value:'next'}}
 ]}]}}}};
const ids=d=>d.data.home.home_timeline_urt.instructions[0].entries.map(n=>n.entryId);
const original=['1','2','3','4','cursor'],filtered=['1','3','cursor'];
async function run(firefox){
 const prefs={enabled:true,showFilterToggle:true,openFollowing:false,depth:12,limit:1};
 const clock={timeEnabled:true,daily:2,sessionMinutes:0,override:false,scope:'both',countdown:true,warning:0,resetAt:'00:00'};
 const db={dhNativeSettings:prefs,feedLimit:clock};let handler,writes=[];
 const storage={local:{get:async()=>structuredClone(db),set:async patch=>{writes.push(Object.keys(patch));Object.assign(db,structuredClone(patch));}}};
 const bg={storage,runtime:{onMessage:{addListener:f=>handler=f},onInstalled:{addListener(){}}},action:{onClicked:{addListener(){}}},tabs:{},[firefox?'menus':'contextMenus']:{onClicked:{addListener(){}}}};
 const apiName=firefox?'browser':'chrome';
 vm.runInNewContext(src('background'),{[apiName]:bg,Date:Clock,URL});
 const session=new Map();
 function page(store=session){
  let frames=[],timers=new Map(),sequence=0,interval,select=0,reloads=0,changed=[],receiver,requested=[],nodes=[],articles=[],events=new Map();
  const location=new URL(origin+'/home');location.reload=()=>reloads++;
  const sessionStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
  function make(tag){
   const n={tag,style:{},children:[],append(...a){this.children.push(...a)},attachShadow:()=>make('shadow'),setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
    getBoundingClientRect:()=>({left:100,right:700,width:600,top:20,bottom:150,height:130}),closest:()=>null};
   nodes.push(n);return n;
  }
  const main=make('main'),strip={textContent:'For you Following'};
  const tabs=['For you','Following'].map((textContent,i)=>({textContent,getAttribute:()=>null,matches:s=>s!=='a'&&select===i,closest:s=>s.includes('article')?null:s.includes('tablist')?strip:null,getBoundingClientRect:()=>({width:100,height:40,top:0}),click(){select=i;}}));
  const document={hidden:false,body:{},documentElement:make('html'),hasFocus:()=>true,createElement:make,addEventListener(){},
   querySelector:s=>s==='main'||s==='[data-testid="primaryColumn"]'?main:null,
   querySelectorAll:s=>s==='article'?articles:s.includes('[role="tab"')?tabs:[]};
  document.documentElement.scrollHeight=2000;
  class XHR{open(method,u){this.url=u;this.readyState=4;this.status=200;this.responseType='';}get responseText(){return JSON.stringify(raw)}get response(){return this.responseType==='json'?raw:this.responseText}}
  const fire=(type,e)=>{for(const f of events.get(type)||[])f(e)};
  const window={innerHeight:900,scrollY:0,XMLHttpRequest:XHR,fetch:async input=>{requested.push(String(input.url||input));return Response.json(raw)},
   addEventListener(type,f){if(!events.has(type))events.set(type,[]);events.get(type).push(f)},postMessage:data=>fire('message',{source:window,origin,data})};
  const api={storage:{local:storage.local,onChanged:{addListener:f=>changed.push(f)}},runtime:{
   onMessage:{addListener:f=>receiver=f},sendMessage:msg=>new Promise(resolve=>handler(msg,{tab:{id:1}},resolve))}};
  const ctx=vm.createContext({window,document,location,sessionStorage,[apiName]:api,Date:Clock,URL,Request,Response,Headers,structuredClone,AbortController,innerWidth:1000,
   MutationObserver:class{observe(){}},requestAnimationFrame:f=>frames.push(f),setTimeout:(f,ms)=>{if(ms===230){f();return 0;}timers.set(++sequence,{f,ms});return sequence;},clearTimeout:id=>timers.delete(id),setInterval:f=>{interval=f;return 1},clearInterval:()=>{interval=null}});
  vm.runInContext(src('filter'),ctx);
  const get=()=>window.fetch(url).then(r=>r.json());
  const xhr=()=>{const x=new XHR();x.open('GET',url);return [ids(JSON.parse(x.responseText)),JSON.parse(new URL(x.url).searchParams.get('variables')).count];};
  function render(data){
   articles=ids(data).filter(i=>i!=='cursor').map(id=>{const user=id==='1'||id==='2'?'alice':id==='3'?'bob':'carol';
   const a=make('article');a.querySelector=()=>({closest:()=>({getAttribute:()=>'/'+user+'/status/'+id})});a.querySelectorAll=()=>id==='4'?[{textContent:'Replying to @alice',closest:()=>a}]:[];return a;});
  }
  async function review(){await flush();fire('scroll');while(frames.length)frames.shift()();await flush();}
  async function start(data){
   vm.runInContext(src('timer')+'\n'+src('settings'),ctx);render(data);
   await review();await review();
  }
  function node(id){return nodes.find(n=>n.id===id);}
  function click(label){const b=node('filter-toggle');assert.equal(b.textContent,label);assert(!b.hidden&&!node('controls').hidden);b.onclick({isTrusted:true});assert.equal(reloads,1);}
  async function advance(n){for(let i=0;i<n;i++){now+=1000;interval?.();await flush();}}
  async function config(patch){Object.assign(db.dhNativeSettings,patch);for(const f of changed)f({dhNativeSettings:{newValue:db.dhNativeSettings}},'local');await review();}
  return {get,xhr,start,review,click,node,advance,config,main,store,timers,requested,select:(n)=>{select=n},tab:()=>select, reloads:()=>reloads,receiver:()=>receiver,visible:()=>articles.filter(a=>!a['data-dh24-skip']).length,
    clock:async patch=>{Object.assign(clock,patch);for(const f of changed)f({feedLimit:{newValue:clock}},'local');await flush();await review();}};
 }
 let p=page(),data=await p.get();assert.deepEqual(ids(data),filtered);
 await p.start(data);p.select(1);await p.review();
 assert.equal(p.node('filter-toggle').textContent,'Disable filter');
 assert.equal(p.node('badge').hidden,false);
 await p.advance(3);const used=db.feedUsage.used;assert(used>0);
 session.set('dh24-next','stale');session.set('dh25-progress','stale');
 p.node('filter-toggle').onclick({isTrusted:false});assert.equal(p.reloads(),0);
 p.click('Disable filter');assert.equal(session.get(key),'1');assert.equal(session.get(reloadKey),'1');
 assert(!session.has('dh24-next')&&!session.has('dh25-progress'));assert.equal(p.timers.size,0);
 p=page();data=await p.get();assert.deepEqual(ids(data),original);assert.equal(JSON.parse(new URL(p.requested[0]).searchParams.get('variables')).count,20);
 assert.deepEqual(p.xhr(),[original,20]);
 await p.start(data);assert.equal(p.tab(),1,'toggle refresh returns to Following even when auto-select off');
 assert.equal(p.visible(),4);assert.equal(p.node('filter-toggle').textContent,'Enable filter');assert.equal(p.timers.size,0);
 assert.equal(db.feedUsage.used,used);
 await p.advance(3);assert(db.feedUsage.used>used);const used2=db.feedUsage.used;
 p.select(0);await p.review();assert(p.node('filter-toggle').hidden);
 p.select(1);await p.review();
 const other=page(new Map());assert.deepEqual(ids(await other.get()),filtered);
 // Hide setting while another tab is bypassed must leave a recovery control.
 await p.config({showFilterToggle:false});assert.equal(p.node('filter-toggle').hidden,false);
 p.click('Enable filter');assert(!session.has(key));
 p=page();data=await p.get();assert.deepEqual(ids(data),filtered);await p.start(data);
 assert.equal(db.feedUsage.used,used2);
 // Hidden toggle is honoured after the bypass has ended.
 assert(!p.node('filter-toggle')||p.node('filter-toggle').hidden);
 await p.config({showFilterToggle:true});await p.review();assert.equal(p.node('filter-toggle').textContent,'Disable filter');
 await p.config({enabled:false});assert(p.node('filter-toggle').hidden);
 await p.config({enabled:true});
 await p.clock({countdown:false});assert(p.node('badge').hidden);assert(!p.node('filter-toggle').hidden);
 await p.clock({countdown:true,scope:'For you'});assert(p.node('badge').hidden);assert(!p.node('filter-toggle').hidden);
 await p.clock({scope:'both',timeEnabled:false});assert(p.node('badge').hidden);assert(!p.node('filter-toggle').hidden);
 p.click('Disable filter');
 p=page();data=await p.get();await p.start(data);await p.clock({timeEnabled:true});
 db.feedUsage.used=clock.daily*60000;await p.advance(1);
 assert('data-affx-locked' in p.main);assert(p.node('controls').hidden);
 assert(!writes.some(keys=>keys.includes('dhNativeSettings')||keys.includes('feedLimit')));
 p.receiver()('reload',{},()=>{});assert(!session.has(key),'saving options clears bypass in originating tab');
 console.log('PASS',firefox?'Firefox':'Chrome','toggle lifecycle, pre-config fetch and XHR, native order, queue, settings visibility, timer usage, lock, tab isolation');
}
run(false).then(()=>run(true)).catch(e=>{console.error(e);process.exitCode=1});
