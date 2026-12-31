(()=>{
  'use strict';
  const defaults={initial:false,display:'hourly',depth:12,enabled:true,fallback:true,limit:1,hours:24,rank:'engagement',reposts:false,replies:false,count:100};
  const bypassKey='affx-filter-bypassed';
  let bypass=false;
  try{bypass=sessionStorage.getItem(bypassKey)==='1';}catch{}
  let config={...defaults,enabled:!bypass};
  const delivered=new Map();
  const resumeKey='dh24-next';
  let bottom='',pending=null,lastUsed='';
  try{
    const raw=sessionStorage.getItem(resumeKey);
    sessionStorage.removeItem(resumeKey);
    if(raw&&!bypass){
      const saved=JSON.parse(raw);
      if(saved.until>Date.now()&&typeof saved.cursor==='string'&&saved.cursor.length<8192&&Array.isArray(saved.seen))pending=saved;
    }
  }catch{}
  const aliases=new Map();
  function identity(p){
    const name=p.handle?'@'+p.handle.trim().replace(/^@/,'').toLowerCase():'';
    const id=p.uid?'#'+p.uid:'';
    const canonical=aliases.get(id)||aliases.get(name)||id||name;
    if(name)aliases.set(name,canonical);
    if(id)aliases.set(id,canonical);
    return canonical;
  }
  function resume(vars){
    if(!pending||!vars||vars.cursor||typeof vars!=='object'||Array.isArray(vars))return false;
    vars.cursor=pending.cursor;lastUsed=pending.cursor;
    for(const [id,author] of pending.seen)if(typeof id==='string'&&typeof author==='string')delivered.set(id,{author});
    for(const [alias,key] of pending.aliases||[])if(typeof alias==='string'&&typeof key==='string')aliases.set(alias,key);
    pending=null;
    return true;
  }
  function postBody(body){
    if(!pending||typeof body!=='string')return body;
    try{
      const data=JSON.parse(body);
      if(resume(data.variables))return JSON.stringify(data);
    }catch{}
    return body;
  }
  function score(p, rank, now) {
    const n = v => Math.max(0, Number(v) || 0);
    const engagement = n(p.likes) + 2*n(p.reposts) + 2*n(p.replies);
    if(rank === 'hourly') return engagement / Math.max(1,(now-p.time)/3600000);
    if(rank === 'recent') return p.time;
    if(rank === 'likes') return n(p.likes);
    if(rank === 'rate') return p.views >= 100 ? engagement / p.views : -1;
    return engagement;
  }
  function select(posts, options={}, now=Date.now()) {
    const s = {...defaults,...options}, cutoff=now-s.hours*3600000, groups=new Map(), ids=new Set();
    const compare=(a,b)=>score(b,s.rank,now)-score(a,s.rank,now)||b.time-a.time||String(a.id).localeCompare(String(b.id));
    for(const p of posts){
      if(!p.id||!p.author||!Number.isFinite(p.time)||(!s.fallback&&p.time<cutoff)||p.time>now+60000||p.ad||(!s.reposts&&p.isRepost)||(!s.replies&&p.isReply)||ids.has(p.id)) continue;
      ids.add(p.id);
      const key=p.author.toLowerCase();
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(p);
    }
    let pool=[];
    for(const group of groups.values()) {
      const recent=group.filter(p=>p.time>=cutoff);
      if(!recent.length){
        if(s.fallback)pool.push({...group.reduce((a,b)=>b.time>a.time?b:a),position:1,fallback:true});
        continue;
      }
      recent.sort(compare);
      recent.slice(0,Math.max(1,Math.min(5,Number(s.limit)||1))).forEach((p,i)=>pool.push({...p,position:i+1,alternatives:group.length-1}));
    }
    // Round-robin tiers: every account's best post precedes second posts.
    return pool.sort((a,b)=>a.position-b.position||(s.order==='score'?compare(a,b):b.time-a.time)||compare(a,b));
  }
  function endpoint(url){
    try{
      const u=new URL(typeof url==='string'?url:url?.url||String(url),location.href);
      return /(^|\.)(x\.com|twitter\.com)$/.test(u.hostname)&&/\/graphql\/[^/]+\/(HomeLatestTimeline|HomeFollowingTimeline)(?:Query)?\/?$/.test(u.pathname);
    }catch{return false;}
  }
  // Walk structural fields only. Never follow quoted posts or recommendations.
  function nodes(root,skip){
    const list=[root],seen=new Set();
    for(let i=0;i<list.length&&i<160;i++){
      const obj=list[i];if(!obj||typeof obj!=='object'||seen.has(obj))continue;
      seen.add(obj);
      for(const [k,v] of Object.entries(obj)){
        if(v&&typeof v==='object'&&!Array.isArray(v)&&!skip.test(k))list.push(v);
      }
    }
    return [...seen];
  }
  const skip=/quot|promot|media|entit|card|community|recommend|note_tweet|mention|binding|context|related|article|suggest|retweet|repost/i;
  function item(content,row,diag){
    if(!content)return;
    let tree=nodes(content,skip);
    if(tree.some(n=>n.promotedMetadata||n.promoted_metadata))return;
    const key=String(row.entryId||row.entry_id||'');
    const rowId=key.match(/(?:^|-)tweet-(\d+)$/)?.[1];
    function findTweet(tree){
      return tree.find(n=>n.__typename==='Tweet'||n.__typename==='TweetResult'&&n.legacy)||
        tree.find(n=>(n.rest_id||n.restId||n.id_str||n.tweet_id||n.tweetId)&&
          (n.legacy?.full_text!=null||n.legacy?.favorite_count!=null||n.core?.user_results||n.author||n.full_text!=null||n.tweet_core||n.user_results||n.favorite_count!=null||n.tweet_create_time))||
        tree.find(n=>n.tweet_results||n.tweet_result||n.tweetResult||n.tweetResults||n.tweet);
    }
    let t=findTweet(tree);
    if(!t&&!rowId)return;
    diag.candidates++;
    if(!t)t=content;
    const outer=t.legacy||t;
    const rt=tree.map(o=>o.retweeted_status_result||o.retweetedStatusResult||o.retweeted_status||o.retweetedStatus||o.reposted_tweet).find(Boolean);
    const isRepost=!!rt||!!outer.retweeted_status_id_str||/^RT @/.test(outer.full_text||'');
    if(rt){tree=nodes(rt,skip);t=findTweet(tree)||rt.result||rt;}
    const fields=nodes(t,/quot|retweet|repost|user|author|media|entit|card|community|mention|context|related|note_tweet/i);
    const val=(keys)=>{for(const n of fields)for(const k of keys)if(n[k]!=null)return n[k];};
    const id=t.rest_id||t.restId||t.id_str||t.tweet_id||t.tweetId||val(['tweet_id','tweetId','id_str'])||rowId;
    const u=tree.find(n=>n.screen_name||n.screenName||n.username);
    const handle=u?.screen_name||u?.screenName||u?.username;
    const uid=val(['user_id_str','user_id','userId','author_id','authorId'])||
      tree.find(n=>n.__typename==='User'&&n.rest_id)?.rest_id||t.core?.user_results?.result?.rest_id;
    const author=handle||uid;
    if(!id){diag.id++;return;}
    if(!author){diag.author++;return;}
    const raw=val(['created_at','createdAt','created_at_ms','createdAtMs','timestamp_ms']);
    let time=Number(raw)>0?Number(raw)*(Number(raw)<1e11?1000:1):Date.parse(raw||'');
    if(!Number.isFinite(time)&&/^\d{15,21}$/.test(id))time=Number((BigInt(id)>>22n)+1288834974657n);
    if(!Number.isFinite(time)){diag.date++;return;}
    const count=keys=>Number(val(keys))||0;
    const likes=count(['favorite_count','favoriteCount','like_count','likeCount','likes']);
    if(val(['favorite_count','favoriteCount','like_count','likeCount','likes'])==null)diag.noLikes++;
    return {id:String(id),author:String(author),handle:handle&&String(handle),uid:uid&&String(uid),time,likes,
      reposts:count(['retweet_count','retweetCount','repost_count','repostCount']),
      replies:count(['reply_count','replyCount']),views:Number(t.views?.count)||count(['view_count','viewCount']),
      isReply:!!val(['in_reply_to_status_id_str','in_reply_to_status_id','inReplyToStatusId','inReplyToTweetId','in_reply_to_user_id_str','in_reply_to_user_id','in_reply_to_screen_name','inReplyToUserId','in_reply_to_tweet_id','inReplyToStatusIdStr','in_reply_to_tweet_id_str','reply_to_tweet_id'])||fields.some(n=>n.is_reply===true||n.isReply===true||n.reply?.in_reply_to_status_id||n.reply?.in_reply_to_user_id),isRepost};
  }
  const report=(message)=>window.postMessage({source:'dh20-report',message},location.origin);
  window.addEventListener('message',e=>{
    if(e.source!==window||e.origin!==location.origin)return;
    if(e.data?.source==='dh24-continue'&&bottom&&config.enabled){
      try{
        sessionStorage.setItem(resumeKey,JSON.stringify({cursor:bottom,until:Date.now()+30000,seen:[...delivered].map(([id,p])=>[id,p.author]),aliases:[...aliases]}));
        location.reload();
      }catch{report('Unable to save next page. Use a normal reload.');}
      return;
    }
    if(e.data?.source!=='dh20-config')return;
    const v=e.data.config||{};
    config={initial:v.waitForPreload===true,display:['hourly','engagement','recent'].includes(v.display)?v.display:'hourly',depth:[0,4,12,30].includes(v.depth)?v.depth:12,enabled:!bypass&&v.enabled!==false,limit:[1,2,3].includes(v.limit)?v.limit:1,
      hours:[12,24,48,168,720].includes(v.hours)?v.hours:24,count:[0,50,100].includes(v.count)?v.count:100,
      rank:['likes','recent','rate','engagement','hourly'].includes(v.rank)?v.rank:'engagement',
      fallback:v.fallback!==false,replies:v.replies===true,reposts:v.reposts===true};
    if(!config.enabled||!config.depth)resetQueue();
  });
  window.postMessage({source:'dh20-ready'},location.origin);
  function prepare(input,method){
    if(!config.enabled||!endpoint(input))return null;
    const u=new URL(input?.url||String(input),location.href);
    let vars=null;
    try{vars=JSON.parse(u.searchParams.get('variables'));}catch{}
    let url=null;
    if(method.toUpperCase()==='GET'&&resume(vars)){u.searchParams.set('variables',JSON.stringify(vars));url=u.href;}
    if(method.toUpperCase()==='GET'&&config.count&&vars&&Number.isInteger(vars.count)&&vars.count>0&&vars.count<config.count){
      vars.count=config.count;u.searchParams.set('variables',JSON.stringify(vars));url=u.href;
    }
    window.postMessage({source:'dh25-loading'},location.origin);
    report('Following request detected. Waiting for its response.');
    return {url,first:!!vars&&!vars.cursor,cursor:vars?.cursor};
  }
  function filter(data,meta){
    if(!config.enabled)return null;
    const home=data?.data?.home||data?.data?.home_timeline||data?.data?.home_latest_timeline;
    const instructions=(home?.home_timeline_urt||home?.home_timeline||home?.home_latest_timeline||home)?.instructions;
    if(!Array.isArray(instructions)){report('Unrecognised response. Passed through unchanged.');return null;}
    const edge=instructions.flatMap(i=>[...(i.entries||[]),i.entry]).find(e=>/bottom/i.test(e?.content?.cursorType||e?.content?.cursor_type||e?.entryId||e?.entry_id||''));
    const next=edge?.content?.value;
    const terminal=instructions.some(i=>/TerminateTimeline/i.test(i.type||i.__typename||'')&&/^bottom$/i.test(i.direction||''));
    const previous=bottom;
    bottom=terminal?'':typeof next==='string'?next:'';
    const stalled=!!bottom&&(bottom===previous||bottom===lastUsed||bottom===meta.cursor);
    function announce(empty){
      window.postMessage({source:'dh24-page',available:!!bottom,ended:terminal&&!data.errors?.length,stalled,empty},location.origin);
    }
    const rows=new Map(),posts=[],diag={entries:0,candidates:0,id:0,author:0,date:0,noLikes:0};
    function collect(row,c){
      diag.entries++;const p=item(c,row,diag);
      if(!p||p.ad)return;
      p.author=identity(p);rows.set(row,p);posts.push(p);
    }
    for(const ins of instructions){
      for(const entry of [...(ins.entries||[]),...(ins.entry?[ins.entry]:[])]){
        const c=entry.content;
        collect(entry,c?.itemContent||c?.item_content||c?.content||c);
        for(const sub of c?.items||[])collect(sub,sub.item?.itemContent||sub.item?.content||sub.content);
      }
      for(const sub of ins.moduleItems||ins.module_items||[])collect(sub,sub.item?.itemContent||sub.item?.content||sub.content);
    }
    if(!posts.length){announce(false);report('Following response · '+diag.entries+' entries, '+diag.candidates+' candidate posts. Missing ID '+diag.id+', author '+diag.author+', date '+diag.date+'. Passed through.');return null;}
    const now=Date.now();
    for(const p of posts)p.author=identity(p);
    // Retain previously shown authors across older pages, including fallback posts.
    const counts=new Map();
    for(const p of delivered.values())counts.set(p.author.toLowerCase(),(counts.get(p.author.toLowerCase())||0)+1);
    const keep=new Set(),older=new Set();
    for(const p of select(posts,config,now)){
      const key=p.author.toLowerCase();
      if(p.fallback&&counts.has(key))continue;
      if(delivered.has(p.id)||(counts.get(key)||0)>=config.limit)continue;
      counts.set(key,(counts.get(key)||0)+1);keep.add(p.id);if(p.fallback)older.add(p.id);
    }
    const shown=new Set();
    function accept(row){
      const p=rows.get(row);if(!p)return true;
      if(!keep.has(p.id)||shown.has(p.id))return false;
      shown.add(p.id);delivered.set(p.id,p);return true;
    }
    for(const ins of instructions){
      if(Array.isArray(ins.entries))ins.entries=ins.entries.filter(entry=>{
        if(!accept(entry))return false;
        const c=entry.content;
        if(c?.items?.length){c.items=c.items.filter(accept);return c.items.length>0;}
        return true;
      });
      if(Array.isArray(ins.module_items))ins.module_items=ins.module_items.filter(accept);
      if(Array.isArray(ins.moduleItems))ins.moduleItems=ins.moduleItems.filter(accept);
    }
    for(let i=instructions.length-1;i>=0;i--){
      const entry=instructions[i].entry;
      if(entry&&rows.has(entry)&&!accept(entry))instructions.splice(i,1);
    }
    // Keep each native timeline position's sort key and leave cursors in place.
    const slots=[];
    const compare=(a,b)=>score(b,config.display,now)-score(a,config.display,now)||b.time-a.time;
    for(const {entries} of instructions){
      if(!Array.isArray(entries))continue;
      entries.forEach((entry,i)=>{
        const p=rows.get(entry)||entry.content?.items?.map(sub=>rows.get(sub)).filter(Boolean).sort(compare)[0];
        if(p)slots.push({entries,i,entry,p});
      });
    }
    const ordered=slots.slice().sort((a,b)=>compare(a.p,b.p));
    slots.forEach(({entries,i,entry},index)=>{
      const copy={...ordered[index].entry};
      for(const key of ['sortIndex','sort_index']){
        if(key in entry)copy[key]=entry[key];
        else delete copy[key];
      }
      entries[i]=copy;
    });
    announce(!shown.size);
    report('Latest batch: '+posts.length+' posts checked, '+shown.size+' kept, including '+older.size+' older. '+delivered.size+' selected. '+diag.noLikes+' missing like counts.');
    return data;
  }
  const fetchOriginal=window.fetch;
  // Keep unfiltered batches in this page only. Consume them in cursor order
  // so a speculative request never uses up a slot for an unseen author.
  const pages=new Map(), visited=new Set();
  let generation=0, scheduled=0, busyCursor='', paused=false, buffered=0, job=null;
  const status=msg=>window.postMessage({source:'dh26-buffer',message:msg},location.origin);
  function resetQueue(){
    generation++;pages.clear();visited.clear();buffered=0;paused=false;busyCursor='';
    if(scheduled)clearTimeout(scheduled);scheduled=0;
    job?.abort();job=null;
  }
  function plan(args){
    try{
      const [input,init={}]=args;
      const url=new URL(input?.url||String(input),location.href);
      if(!endpoint(url)||url.protocol!=='https:'||!['x.com','api.x.com','twitter.com','api.twitter.com'].includes(url.hostname))return;
      const method=(init.method||input?.method||'GET').toUpperCase();
      if(method!=='GET'&&!(method==='POST'&&typeof init.body==='string'))return;
      const payload=method==='POST'?JSON.parse(init.body):null;
      const vars=payload?payload.variables:JSON.parse(url.searchParams.get('variables'));
      if(!vars||typeof vars!=='object'||Array.isArray(vars))return;
      const req=new Request(input instanceof Request?input.clone():url.href,init);
      return {cursor:vars.cursor,make(cursor,signal){
        const u=new URL(url.href),v={...vars,cursor};
        const opts={method,headers:req.headers,credentials:req.credentials,mode:req.mode,signal,redirect:'error'};
        if(payload)opts.body=JSON.stringify({...payload,variables:v});
        else u.searchParams.set('variables',JSON.stringify(v));
        return new Request(u.href,opts);
      }};
    }catch{return;}
  }
  function inspect(data){
    const home=data?.data?.home||data?.data?.home_timeline||data?.data?.home_latest_timeline;
    const list=(home?.home_timeline_urt||home?.home_timeline||home?.home_latest_timeline||home)?.instructions;
    if(!Array.isArray(list)||data.errors?.length)return;
    const rows=list.find(i=>Array.isArray(i.entries)&&i.entries.some(isBottom));
    const edge=rows?.entries.find(isBottom);
    if(!edge?.content?.value||list.some(i=>/TerminateTimeline/i.test(i.type||i.__typename||'')&&/^bottom$/i.test(i.direction||'')))return;
    return {rows,edge,next:edge.content.value};
  }
  function isBottom(e){return /bottom/i.test(e?.content?.cursorType||e?.content?.cursor_type||e?.entryId||e?.entry_id||'');}
  function fill(spec,cursor){
    if(!spec||!config.enabled||!config.depth||!cursor||paused||busyCursor||scheduled||pages.size>=config.depth||buffered>12000000||visited.has(cursor)||typeof document==='undefined')return;
    const gen=generation;
    scheduled=setTimeout(async()=>{
      scheduled=0;
      if(gen!==generation||paused||!config.enabled||document.hidden||!['/','/home','/home/'].includes(location.pathname)||visited.has(cursor))return;
      busyCursor=cursor;visited.add(cursor);
      const ctl=new AbortController();job=ctl;const timeout=setTimeout(()=>ctl.abort(),10000);
      let next;
      try{
        const r=await fetchOriginal.call(window,spec.make(cursor,ctl.signal));
        if(!r.ok)throw Error('HTTP '+r.status);
        const text=await r.text(),data=JSON.parse(text);
        if(gen!==generation||!config.enabled)return;
        if(data.errors?.length||!data.data||text.length>12000000)throw Error('unusable page');
        next=inspect(data)?.next;
        if(next===cursor)throw Error('repeated cursor');
        pages.set(cursor,{data,size:text.length,headers:r.headers,url:r.url,next});buffered+=text.length;
        status(pages.size+' older batches ready.');
      }catch{
        if(gen===generation){paused=true;status('Preloading paused. X will load normally.');}
      }finally{
        clearTimeout(timeout);
        if(gen===generation){busyCursor='';job=null;fill(spec,next);}
      }
    },1500);
  }
  function take(cursor){
    const p=pages.get(cursor);
    if(p){pages.delete(cursor);buffered-=p.size;}
    if(p&&!paused)status(pages.size+' older batches ready.');
    return p;
  }
  function combine(data){
    let current=inspect(data);
    if(!current)return;
    const dest=current.rows;
    // Combine ready pages before ranking. Preserve X's original top cursor.
    for(let i=0;i<30;i++){
      const page=pages.get(current.next),later=inspect(page?.data);
      if(!later){
        const home=page?.data?.data?.home||page?.data?.data?.home_timeline||page?.data?.data?.home_latest_timeline;
        const list=(home?.home_timeline_urt||home?.home_timeline||home?.home_latest_timeline||home)?.instructions;
        const end=list?.find(i=>/TerminateTimeline/i.test(i.type||i.__typename||'')&&/^bottom$/i.test(i.direction||''));
        if(end){
          const root=data.data.home||data.data.home_timeline||data.data.home_latest_timeline;
          const target=(root.home_timeline_urt||root.home_timeline||root.home_latest_timeline||root).instructions;
          take(current.next);
          dest.entries=dest.entries.filter(e=>!isBottom(e)).concat(list.flatMap(i=>i.entries||[]).filter(e=>!isBottom(e)&&!/^top$/i.test(e.content?.cursorType||e.content?.cursor_type||'')));
          target.push(end);
        }
        break;
      }
      if(later.next===current.next)break;
      take(current.next);
      const more=later.rows.entries.filter(e=>!(/top/i.test(e.content?.cursorType||e.content?.cursor_type||'')||/^cursor-top/i.test(e.entryId||e.entry_id||'')));
      dest.entries=dest.entries.filter(e=>!isBottom(e)).concat(more);
      current=later;
    }
  }
  if(fetchOriginal)window.fetch=async function(...args){
    let meta,spec;
    try{
      meta=prepare(args[0],args[1]?.method||args[0]?.method||'GET');
      if(meta&&args[1]?.body&&pending)args[1]={...args[1],body:postBody(args[1].body)};
      if(meta?.url)args[0]=args[0] instanceof Request?new Request(meta.url,args[0]):meta.url;
      if(meta&&config.depth)spec=plan(args);
    }catch{meta=null;}
    if(!meta)return Reflect.apply(fetchOriginal,this,args);
    const cached=spec?.cursor&&take(spec.cursor);
    if(spec&&!cached&&(!spec.cursor||spec.cursor===busyCursor||scheduled)){const hold=paused;resetQueue();paused=hold;}
    const gen=generation;
    const r=cached?new Response(JSON.stringify(cached.data),{headers:cached.headers}):await Reflect.apply(fetchOriginal,this,args);
    if(!r.ok||gen!==generation)return r;
    try{
      const data=await r.clone().json();
      if(gen!==generation)return r;
      let merged=false;
      if(spec&&!spec.cursor&&config.initial&&config.enabled&&config.depth&&!delivered.size){
        const deadline=Date.now()+20000;
        fill(spec,inspect(data)?.next);
        if(scheduled||busyCursor)report('Comparing older posts before display (up to 20 seconds).');
        while(gen===generation&&(scheduled||busyCursor)&&Date.now()<deadline&&!document.hidden){
          await new Promise(resolve=>setTimeout(resolve,100));
        }
        if(gen!==generation||!config.enabled)return r;
        const before=pages.size;
        combine(data);
        merged=pages.size<before;
      }else if(cached)combine(data);
      const result=filter(data,meta);
      const next=inspect(data)?.next;
      if(spec)fill(spec,next);
      else if(config.depth)status('Standard loading for this request format.');
      if(!result&&!cached&&!merged)return r;
      const headers=new Headers(r.headers);
      for(const k of ['content-length','content-encoding','etag'])headers.delete(k);
      const out=new Response(JSON.stringify(result||data),{status:r.status,statusText:r.statusText,headers});
      Object.defineProperty(out,'url',{value:cached?.url||r.url});return out;
    }catch{report('Could not filter this fetch response. Original returned.');return r;}
  };
  const proto=window.XMLHttpRequest?.prototype;
  if(!proto)return;
  const open=proto.open,states=new WeakMap();
  const textGetter=Object.getOwnPropertyDescriptor(proto,'responseText')?.get;
  const jsonGetter=Object.getOwnPropertyDescriptor(proto,'response')?.get;
  if(!textGetter||!jsonGetter)return;
  for(const key of ['response','responseText']){
    const desc=Object.getOwnPropertyDescriptor(proto,key);
    if(!desc.configurable)continue;
    Object.defineProperty(proto,key,{...desc,get(){
      const st=states.get(this);
      if(!st||this.readyState!==4||this.status!==200||!['','text','json'].includes(this.responseType)||
        (key==='responseText'&&this.responseType==='json'))return desc.get.call(this);
      if(!st.done){
        st.done=true;
        try{
          const json=this.responseType==='json';
          const data=json?structuredClone(jsonGetter.call(this)):JSON.parse(textGetter.call(this));
          const result=filter(data,st);
          if(result)st.value=json?result:JSON.stringify(result);
        }catch{report('Could not filter this XHR response. Original returned.');}
      }
      return st.value??desc.get.call(this);
    }});
  }
  const originalSend=proto.send;
  if(originalSend)proto.send=function(body){return originalSend.call(this,states.has(this)?postBody(body):body);};
  proto.open=function(method,url,...rest){
    states.delete(this);let st;
    try{st=prepare(url,method);}catch{}
    if(st){states.set(this,st);if(config.depth)status('Standard loading for XHR.');}
    return Reflect.apply(open,this,[method,st?.url||url,...rest]);
  };
})();
