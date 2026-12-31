// Runs in the isolated extension world. Never send timing data to page scripts.
function startFeedTimer(api, currentTab, filter){
  let prefs, last=0, activity=Date.now(), interval, version=0, pending=false;
  let host, panel, badge, controls, filterButton, note, heading, more, other, blocked, warnedUntil=0, previous;
  const format=ms=>{
    const s=Math.max(0,Math.ceil(ms/1000));
    return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  };
  function clear(){
    if(blocked){
      blocked.removeAttribute('data-affx-locked');
      blocked=null;
    }
    if(host){panel.hidden=true;badge.hidden=true;refreshControls();}
    previous=undefined;warnedUntil=0;
  }
  function mount(){
    host=document.createElement('div');
    const root=host.attachShadow({mode:'closed'});
    const style=document.createElement('style');
    style.textContent=`
      :host{color-scheme:light dark;font:14px/1.5 system-ui;color:CanvasText}
      [hidden]{display:none!important}
      #controls,section{position:fixed;z-index:2147483646}
      #controls{display:flex;align-items:center;justify-content:flex-end;gap:6px;top:60px;max-width:calc(100vw - 20px);flex-wrap:wrap;pointer-events:none}
      #filter-toggle{pointer-events:auto;margin:0;padding:5px 11px;white-space:nowrap;
        background:Canvas;color:CanvasText;box-shadow:0 1px 6px #0003;font:600 13px/1.5 system-ui}
      #filter-toggle[aria-pressed="true"]{background:#115659;color:white;border-color:#115659}
      #filter-toggle:disabled{cursor:wait;opacity:.75}
      #badge{padding:5px 11px;background:#115659;color:white;box-shadow:0 1px 6px #0003;
        border-radius:24px;pointer-events:none;font:600 13px/1.5 system-ui;font-variant-numeric:tabular-nums}
      #badge.warn{background:#ffdf91;color:#492e06}
      section{inset:0;background:Canvas;overflow:auto;text-align:center}
      article{max-width:370px;margin:clamp(24px,19vh,220px) auto 20px;padding:20px}
      strong{color:light-dark(#146368,#88dbd3);letter-spacing:2px;font-size:12px}
      h2{font-size:26px;line-height:1.2;margin:14px 0}
      p{font-variant-numeric:tabular-nums;margin:0 0 20px}
      button,a{display:inline-block;cursor:pointer;font:600 14px system-ui;padding:11px;margin:4px;color:inherit}
      button{background:Canvas;border:1px solid #869697;border-radius:24px;padding:11px 18px}
      #more{background:#115659;border-color:#115659;color:white}
      nav{margin-top:16px}`;
    root.append(style);
    const add=(parent,tag,text,id)=>{
      const n=document.createElement(tag);if(id)n.id=id;n.textContent=text;parent.append(n);return n;
    };
    controls=add(root,'div','','controls');
    badge=add(controls,'div','','badge');badge.hidden=true;
    filterButton=add(controls,'button','Disable filter','filter-toggle');
    filterButton.type='button';filterButton.hidden=true;
    filterButton.onclick=e=>{
      if(!e.isTrusted||currentTab()!=='Following'||filterButton.disabled)return;
      if(filter?.toggle()){
        filterButton.disabled=true;
        filterButton.textContent='Refreshing…';
      }else{
        filterButton.textContent='Try again';
        filterButton.title='Could not change the filter. Please try again.';
      }
    };
    panel=add(root,'section','');panel.hidden=true;
    const card=add(panel,'article','');
    add(card,'strong','X TOP   /   TIME LIMIT');
    heading=add(card,'h2','');heading.setAttribute('role','alert');
    note=add(card,'p','');
    more=add(card,'button','Allow another 5 minutes','more');
    more.onclick=e=>{if(e.isTrusted)tick('extend');};
    add(card,'button','Close X').onclick=e=>{
      if(e.isTrusted)api.runtime.sendMessage({type:'feedClock',command:'close'}).catch(()=>{});
    };
    const nav=add(card,'nav','');
    other=add(nav,'button','');
    other.onclick=e=>{
      if(!e.isTrusted)return;
      const name=prefs.scope==='Following'?'for you':'following';
      const target=[...document.querySelectorAll('main [role="tab"],main [role="tablist"] a,main [role="tablist"] button,main span')]
        .find(n=>!n.closest('article,aside')&&n.textContent.trim().toLowerCase()===name);
      (target?.closest('[role="tab"],button,a')||target)?.click();
    };
    for(const [name,path] of [['Messages','/messages'],['Search','/explore'],['Bookmarks','/i/bookmarks']])
      add(nav,'a',name).href=path;
    const mask=document.createElement('style');
    mask.textContent='[data-affx-locked],[data-affx-locked] *{visibility:hidden!important;pointer-events:none!important}html:has([data-affx-locked]){overflow:hidden!important}html:has([data-affx-locked]) [data-affx-bottom]{display:none!important}';
    document.documentElement.append(mask,host);
  }
  function refreshControls(){
    const state=filter?.state();
    const show=!!state&&currentTab()==='Following'&&!document.querySelector('[role="dialog"]');
    if(!host&&!show)return;
    if(!host)mount();
    const column=document.querySelector('[data-testid="primaryColumn"]')||document.querySelector('main');
    const box=column?.getBoundingClientRect();
    controls.style.right=Math.max(10,innerWidth-(box?.right||innerWidth)+10)+'px';
    filterButton.hidden=!show;
    if(show){
      filterButton.disabled=!!state.switching;
      filterButton.textContent=state.switching?'Refreshing…':state.enabled?'Disable filter':'Enable filter';
      filterButton.title=state.enabled?'Show the original Following feed in this tab':'Restore your saved filter in this tab';
      filterButton.setAttribute('aria-pressed',String(!state.enabled));
    }
    controls.hidden=!panel.hidden||(badge.hidden&&filterButton.hidden);
    host.hidden=panel.hidden&&controls.hidden;
  }
  function paint(result,active){
    if(!host)mount();
    const {remaining,daily,rest,state}=result;
    const column=document.querySelector('[data-testid="primaryColumn"]')||document.querySelector('main');
    if(blocked && (remaining>0 || column!==blocked))clear();
    const box=column?.getBoundingClientRect();
    host.hidden=false;
    panel.hidden=remaining>0;
    badge.hidden=true;
    if(remaining<=0){
      if(column&&!blocked){
        blocked=column;
        blocked.setAttribute('data-affx-locked','');
      }
      panel.style.left=(box?.width>=300?Math.max(0,box.left):0)+'px';
      panel.style.right=(box?.width>=300?Math.max(0,innerWidth-box.right):0)+'px';
      const title=daily?'You’ve reached your daily limit':'Time for a break';
      if(heading.textContent!==title)heading.textContent=title;
      note.textContent='Feed time today: '+format(state.used)+'. '+(daily?'Your allowance resets at '+prefs.resetAt+' local time.':'Your session resets in '+format(rest)+'.');
      more.hidden=!prefs.override;
      other.hidden=prefs.scope==='both';
      other.textContent=prefs.scope==='Following'?'Switch to For You':'Switch to Following';
      refreshControls();
      return;
    }
    const threshold=prefs.warning*60000;
    if(remaining<=threshold && (previous===undefined||previous>threshold))warnedUntil=Date.now()+6000;
    previous=remaining;
    const warning=Date.now()<warnedUntil&&remaining<=threshold;
    badge.hidden=!prefs.countdown&&!warning;
    if(badge.hidden){refreshControls();return;}
    badge.className=warning?'warn':'';
    badge.textContent=(active?'':'Paused · ')+format(remaining)+' left';
    refreshControls();
  }
  function eligible(){
    if(!prefs?.timeEnabled||!['/','/home','/home/'].includes(location.pathname))return false;
    if(document.querySelector('[role="dialog"]'))return false;
    return prefs.scope==='both'?!!document.querySelector('main'):currentTab()===prefs.scope;
  }
  async function tick(command){
    if(!eligible()){last=0;version++;clear();return;}
    if(pending&&command!=='extend')return;
    const now=Date.now(), active=!document.hidden&&document.hasFocus()&&now-activity<60000;
    const elapsed=last?Math.max(0,Math.min(now,activity+60000)-last):0;
    last=active?now:0;
    if(document.hidden&&!elapsed)return;
    pending=true;
    const token=++version;
    try{
      const r=await api.runtime.sendMessage({type:'feedClock',elapsed,command});
      if(token!==version)return;
      if(!r||!eligible()){clear();last=0;return;}
      if(!r.remaining)last=0;
      paint(r,active);
    }catch{clear();last=0;}
    finally{pending=false;}
  }
  function input(e){
    if(!e.isTrusted||!prefs?.timeEnabled)return;
    const now=Date.now();
    if(now-activity>=60000)last=0;
    activity=now;
  }
  for(const name of ['pointermove','pointerdown','keydown','touchmove','wheel','focus'])
    window.addEventListener(name,input,{capture:true,passive:true});
  const refresh=()=>{if(prefs?.timeEnabled)tick();};
  for(const name of ['focus','blur','popstate','pageshow'])window.addEventListener(name,refresh);
  document.addEventListener('visibilitychange',refresh);
  window.navigation?.addEventListener('currententrychange',refresh);
  function configure(value){
    prefs=value;version++;last=0;clear();clearInterval(interval);
    if(prefs?.timeEnabled){activity=Date.now();interval=setInterval(refresh,1000);refresh();}
  }
  api.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&changes.feedLimit)configure(changes.feedLimit.newValue);
  });
  api.storage.local.get('feedLimit').then(r=>configure(r.feedLimit));
  return refreshControls;
}
