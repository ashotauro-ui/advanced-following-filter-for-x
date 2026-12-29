const path=require('node:path');
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const url='https://x.com/i/api/graphql/example/HomeLatestTimeline?variables='+encodeURIComponent(JSON.stringify({count:20}));
const post=(id,name,likes,hours=1,extra={})=>({entryId:id,content:{itemContent:{tweet_results:{result:{rest_id:id,legacy:{favorite_count:likes,created_at:new Date(Date.now()-hours*36e5).toUTCString(),...extra},core:{user_results:{result:{core:{screen_name:name}}}}}}}}});
const cursor={entryId:'cursor',content:{cursorType:'Bottom',value:'next'}};
const batch=rows=>({data:{home:{home_timeline_urt:{instructions:[{entries:[...rows,cursor]}]}}}});
const ids=d=>d.data.home.home_timeline_urt.instructions[0].entries.map(r=>r.entryId);

const calls=[],timers=[],messages=[];
const page=(rows,next)=>{const d=structuredClone(batch(rows));d.data.home.home_timeline_urt.instructions[0].entries.at(-1).content.value=next;return d;};
async function run(display,rank,expected,terminal=false){
 const slot=(p,key)=>({...p,sortIndex:String(key)});
 const start=page([slot(post('1','science',4,.76),100),slot(post('2','other',25,1),90),slot(post('3','news',2,.25),80)],'a');
 const older=page([slot(post('4','science',100,10),70)],'b');
 if(terminal){
   const list=older.data.home.home_timeline_urt.instructions;
   list[0].entries.pop();list.push({type:'TimelineTerminateTimeline',direction:'Bottom'});
 }
 let listen,n=0;
 const location=new URL('https://x.com/home');
 const window={postMessage(){},addEventListener(k,fn){listen=fn},fetch:async()=>[Response.json(start),Response.json(older)][n++]||new Response('',{status:429})};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../filter.js'),'utf8'),{window,location,URL,Request,Response,Headers,AbortController,document:{hidden:false},setTimeout(fn,ms){if(ms!==10000)setImmediate(fn);return 1},clearTimeout(){}});
 listen({source:window,origin:location.origin,data:{source:'dh20-config',config:{display,rank,hours:168,waitForPreload:true}}});
 const d=await (await window.fetch(url)).json();
 assert.deepEqual(ids(d),terminal?expected:[...expected,'cursor']);
 const list=d.data.home.home_timeline_urt.instructions;
 assert.deepEqual(list[0].entries.slice(0,3).map(e=>e.sortIndex),rank==='recent'?['100','90','80']:['90','80','70']);
 if(terminal)assert.equal(list[1].direction,'Bottom');
 else assert.equal(list[0].entries.at(-1).content.value,'b');
}
(async()=>{
 await run(undefined,'hourly',['2','4','3']);
 await run('engagement','hourly',['4','2','3']);
 await run('recent','hourly',['3','2','4']);
 await run('hourly','recent',['2','1','3']);
 await run('hourly','hourly',['2','4','3'],true);
 console.log('PASS initial combined comparison, independent selection and display, sort keys, cursor and terminal page');
})().catch(e=>{console.error(e);process.exitCode=1});
