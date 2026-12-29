const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const url='https://x.com/i/api/graphql/example/HomeLatestTimeline?variables='+encodeURIComponent(JSON.stringify({count:20}));
const post=(id,name,likes,hours=1,extra={})=>({entryId:id,content:{itemContent:{tweet_results:{result:{rest_id:id,legacy:{favorite_count:likes,created_at:new Date(Date.now()-hours*36e5).toUTCString(),...extra},core:{user_results:{result:{core:{screen_name:name}}}}}}}}});
const cursor={entryId:'cursor',content:{cursorType:'Bottom',value:'next'}};
const batch=rows=>({data:{home:{home_timeline_urt:{instructions:[{entries:[...rows,cursor]}]}}}});
const ids=d=>d.data.home.home_timeline_urt.instructions[0].entries.map(r=>r.entryId);
let raw=batch([post('1','a',2),post('2','B',5),post('3','A',50),post('4','C',10,25),post('5','D',2,1,{in_reply_to_status_id_str:'1'})]);
class XHR{open(m,u){this.url=u;this.readyState=4;this.status=200;this.responseType='';}get responseText(){return JSON.stringify(raw)}get response(){return this.responseType==='json'?raw:this.responseText}}
const messages=[];let requested, listener;
const window={fetch:async u=>{requested=u;return Response.json(raw)},XMLHttpRequest:XHR,addEventListener(k,fn){listener=fn},postMessage:m=>messages.push(m)};
const location=new URL('https://x.com/home');
const originalFetch=window.fetch,origOpen=XHR.prototype.open,origDescriptors=Object.getOwnPropertyDescriptors(XHR.prototype);
const store=new Map(),sessionStorage={getItem:k=>store.get(k),removeItem:k=>store.delete(k),setItem:(k,v)=>store.set(k,v)};
location.reload=()=>{};
function fresh(){
 window.fetch=originalFetch;Object.defineProperties(XHR.prototype,origDescriptors);
 vm.runInNewContext(fs.readFileSync(__dirname+'/../filter.js','utf8'),{window,location,URL,Request,Response,Headers,structuredClone,sessionStorage});}
fresh();
(async()=>{
 const r=await window.fetch(url);assert.equal(messages.at(-1).source,'dh20-report');
 assert.deepEqual(ids(await r.json()),['3','2','4','cursor']);
 assert.equal(JSON.parse(new URL(requested).searchParams.get('variables')).count,100);
 for(const type of ['','text','json']){
 fresh();const x=new XHR();x.open('GET',url);x.responseType=type;
 assert.deepEqual(ids(type==='json'?x.response:JSON.parse(x.responseText)),['3','2','4','cursor']);
 assert.deepEqual(ids(type==='json'?x.response:JSON.parse(x.response)),['3','2','4','cursor']);
 }
 assert.equal(ids(raw).length,6);
 const newer=structuredClone(raw);
 newer.data.home_timeline=newer.data.home;delete newer.data.home;
 for(const row of newer.data.home_timeline.home_timeline_urt.instructions[0].entries){
 if(row.content.itemContent){row.content.content=row.content.itemContent;delete row.content.itemContent;}
 }
 raw=newer;
 fresh();const query=url.replace('HomeLatestTimeline','HomeLatestTimelineQuery');
 assert.deepEqual(ids({data:{home:(await (await window.fetch(query)).json()).data.home_timeline}}),['3','2','4','cursor']);
 fresh();const xq=new XHR();xq.open('GET',query);
 assert.deepEqual(ids({data:{home:JSON.parse(xq.responseText).data.home_timeline}}),['3','2','4','cursor']);
 const next=url.split('?')[0]+'?variables='+encodeURIComponent(JSON.stringify({cursor:'next',count:20}));
 raw=batch([post('6','A',500),post('7','E',1)]);
 assert.deepEqual(ids(await (await window.fetch(next)).json()),['7','cursor']);
 assert.deepEqual(ids(await (await window.fetch(url.replace('HomeLatestTimeline','HomeTimeline'))).json()),['6','7','cursor']);
 const setConfig=config=>listener({origin:location.origin,source:window,data:{source:'dh20-config',config}});
 raw=batch([post('8','A',999,90),post('9','C',888,80),post('10','G',1000,300),post('11','g',1,40)]);
 assert.deepEqual(ids(await (await window.fetch(next)).json()),['11','cursor']);
 assert.match(messages.at(-1).message,/including 1 older/);
 raw=batch([post('20','A',10000,60),post('21','A',3,2),post('22','Quiet',4,120),post('23','quiet',7,500),post('24','Quiet',9,3,{in_reply_to_status_id_str:'5'}),post('25','R',1,30,{full_text:'RT @someone'})]);
 fresh();setConfig({limit:3});
 assert.deepEqual(ids(await (await window.fetch(url)).json()),['21','22','cursor']);
 fresh();setConfig({fallback:false});
 assert.deepEqual(ids(await (await window.fetch(url)).json()),['21','cursor']);
 fresh();setConfig({hours:48,reposts:true});
 assert.deepEqual(ids(await (await window.fetch(url)).json()),['21','22','25','cursor']);
 setConfig({});
 for(const hours of [168,720]){
   raw=batch([post('100','active',2,1),post('101','active',80,hours-1),post('102','active',500,hours+1),post('103','quiet',3,hours+4),post('104','quiet',90,hours+40)]);
   fresh();setConfig({hours,fallback:true});
   assert.deepEqual(ids(await (await window.fetch(url)).json()),['101','103','cursor']);
   fresh();setConfig({hours,fallback:false});
   assert.deepEqual(ids(await (await window.fetch(url)).json()),['101','cursor']);
 }
 console.log('PASS weekly and monthly ranking, cutoff and latest older fallback');
 fresh();setConfig({});
 raw=batch([post('201','sampleA',30,1),post('202','sampleA',240,24),
   post('203','sampleB',1,1/60),post('204','sampleB',24,2),
   post('205','sampleC',4,1,{retweet_count:4,reply_count:3}),post('206','sampleC',30,2),
   post('207','sampleD',1,52),post('208','sampleD',500,70),
   post('209','sampleE',24,1.5),post('210','sampleE',35,2)]);
 fresh();setConfig({rank:'hourly',hours:48});
 assert.deepEqual(ids(await (await window.fetch(url)).json()),['201','205','210','204','207','cursor']);
 fresh();setConfig({rank:'engagement',hours:48});
 assert.deepEqual(ids(await (await window.fetch(url)).json()),['210','206','204','202','207','cursor']);
 console.log('PASS hourly ranking, one-hour minimum, weights, fractional age, fallback and original ranking');
 fresh();setConfig({});
 const stamp=String((BigInt(Date.now()-7200000)-1288834974657n)<<22n);
 const variant=(id,likes,extra={})=>({entryId:'tweet-'+id,content:{itemContent:{tweet_results:{result:{__typename:'TweetWithVisibilityResults',tweet:{__typename:'Tweet',rest_id:id,author:{profile:{screenName:'sample'}},metrics:{likeCount:likes},...extra}}}}}});
 raw=batch([variant('11',1,{createdAt:new Date().toISOString()}),variant(stamp,40),variant('12',500,{createdAt:new Date().toISOString(),inReplyToStatusId:'90'})]);
 assert.deepEqual(ids(await (await window.fetch(query)).json()),['tweet-'+stamp,'cursor']);
 raw=batch([{entryId:'tweet-10',content:{itemContent:{tweet_results:{result:{__typename:'Tweet',rest_id:'10'}}}}}]);
 await window.fetch(query);assert.match(messages.at(-1).message,/author 1/);
 raw=batch([post("6","A",500),post("7","E",1)]);
 listener({origin:location.origin,source:window,data:{source:'dh20-config',config:{enabled:false}}});
 assert.deepEqual(ids(await (await window.fetch(next)).json()),['6','7','cursor']);
 fresh();
 raw=batch([post('80','Sample_A',1,100),post('81','Sample_A',45,110,{in_reply_to_user_id_str:'123'})]);
 assert.deepEqual(ids(await (await window.fetch(url)).json()),['80','cursor']);
 raw=batch([post('82','SAMPLE_A',50,150),post('83','Other',1,40,{in_reply_to_screen_name:'another'})]);
 assert.deepEqual(ids(await (await window.fetch(url)).json()),['cursor']);
 listener({origin:location.origin,source:window,data:{source:'dh24-continue'}});
 assert.equal(store.size,1);fresh();
 raw=batch([post('84','Sample_A',55,160),post('85','Quiet',1,180)]);
 assert.deepEqual(ids(await (await window.fetch(url)).json()),['85','cursor']);
 assert.equal(JSON.parse(new URL(requested).searchParams.get('variables')).cursor,'next');
 assert.equal(store.size,0);
 fresh();raw=batch([post('86','Sample_A',55,160)]);
 assert.deepEqual(ids(await (await window.fetch(url)).json()),['86','cursor']);
 fresh(); raw=batch([]);raw.data.home.home_timeline_urt.instructions=[{type:'TimelineTerminateTimeline',direction:'Bottom'}];
 await window.fetch(url);assert.equal(messages.filter(m=>m.source==='dh24-page').at(-1).ended,true);
 raw=batch([]);await window.fetch(url);assert.equal(messages.filter(m=>m.source==='dh24-page').at(-1).ended,false);
 await window.fetch(next);assert.equal(messages.filter(m=>m.source==='dh24-page').at(-1).stalled,true);
 console.log('PASS explicit end, empty batch and repeated cursor');
 console.log('PASS repeated initial request, alternate reply fields, continuation cursor, retained author cap, clean reset');
 console.log('PASS: filtered fetch before delivery, XHR text/JSON, intact cursors, case-insensitive cap, age, replies, pagination, For You isolation and disabled mode.');
})().catch(e=>{console.error(e);process.exitCode=1});
