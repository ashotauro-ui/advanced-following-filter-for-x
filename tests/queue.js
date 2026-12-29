const path=require('node:path');
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const url='https://x.com/i/api/graphql/example/HomeLatestTimeline?variables='+encodeURIComponent(JSON.stringify({count:20}));
const post=(id,name,likes,hours=1,extra={})=>({entryId:id,content:{itemContent:{tweet_results:{result:{rest_id:id,legacy:{favorite_count:likes,created_at:new Date(Date.now()-hours*36e5).toUTCString(),...extra},core:{user_results:{result:{core:{screen_name:name}}}}}}}}});
const cursor={entryId:'cursor',content:{cursorType:'Bottom',value:'next'}};
const batch=rows=>({data:{home:{home_timeline_urt:{instructions:[{entries:[...rows,cursor]}]}}}});
const ids=d=>d.data.home.home_timeline_urt.instructions[0].entries.map(r=>r.entryId);

const calls=[],timers=[],messages=[];
const page=(rows,next)=>{const d=structuredClone(batch(rows));d.data.home.home_timeline_urt.instructions[0].entries.at(-1).content.value=next;return d;};
const pages=[page([post('1','first',3)],'a'),page([post('2','second',4),post('3','first',500)],'b'),page([post('4','second',90),post('5','third',30,96)],'c')];
let listener;
const window={postMessage:m=>messages.push(m),addEventListener(k,fn){listener=fn},fetch:async input=>{
 const c=JSON.parse(new URL(input.url||input).searchParams.get('variables')).cursor;
 calls.push(c);return pages.length?Response.json(pages.shift()):new Response('',{status:429});
}};
const location=new URL('https://x.com/home');
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../filter.js'),'utf8'),{window,location,URL,Request,Response,Headers,AbortController,document:{hidden:false},setTimeout:(f,ms)=>{if(ms===1500)timers.push(f);return 1},clearTimeout(){}});
// The old development default must not opt users into waiting on upgrade.
listener({source:window,origin:location.origin,data:{source:'dh20-config',config:{initial:true}}});
(async()=>{
 const first=await window.fetch(url);assert.deepEqual(ids(await first.json()),['1','cursor']);assert.equal(calls.length,1);
 await timers.shift()();await timers.shift()();await timers.shift()();
 assert.deepEqual(calls,[undefined,'a','b','c']);assert.equal(timers.length,0);
 const next=new URL(url);next.searchParams.set('variables',JSON.stringify({count:20,cursor:'a'}));
 const d=await (await window.fetch(next.href)).json();
 assert.deepEqual(ids(d),['4','5','cursor']);assert.equal(calls.length,4);
 assert.equal(d.data.home.home_timeline_urt.instructions[0].entries.at(-1).content.value,'c');
 console.log('PASS first page before preload, buffered pages combined, ranked, cursor preserved, stops at HTTP 429');
})().catch(e=>{console.error(e);process.exitCode=1});
