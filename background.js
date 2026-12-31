const extension = globalThis.browser || chrome;
const menu = extension.menus || extension.contextMenus;

extension.action.onClicked.addListener(() => {
  extension.tabs.create({url: 'https://x.com/'});
});

extension.runtime.onInstalled.addListener(async () => {
  const {dhNativeSettings:old}=await extension.storage.local.get("dhNativeSettings");
  if(old && "roster" in old){delete old.roster;await extension.storage.local.set({dhNativeSettings:old});}
  await menu.removeAll();
  menu.create({id: 'filter-settings', title: 'Filter settings', contexts: ['action']});
});

menu.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== 'filter-settings') return;
  const url = new URL(extension.runtime.getURL('popup.html'));
  if (Number.isInteger(tab?.id)) url.searchParams.set('source', tab.id);
  extension.tabs.create({url: url.href});
});

// One writer for all windows. Each tab reports only its latest active interval.
// Persist the last endpoint too, so concurrent intervals cannot be billed twice.
const minute=60000, breakMs=5*minute;
function dayStart(now, reset){
  const [h,m]=(reset||'00:00').split(':').map(Number);
  const date=new Date(now);
  date.setHours(h,m,0,0);
  if(+date>now) date.setDate(date.getDate()-1);
  return +date;
}
function budget(state, prefs, now, elapsed, extend){
  const start=dayStart(now,prefs.resetAt);
  if(!state || state.start!==start)
    state={start,last:start,used:0,extra:0,session:0,bonus:0};
  if(now-state.last>=breakMs){state.session=0;state.bonus=0;}
  const daily=prefs.daily*minute;
  const session=prefs.sessionMinutes*minute;
  const left=()=>[daily+state.extra-state.used,session?session+state.bonus-state.session:Infinity];
  let [day,run]=left();
  if(extend && prefs.override && Math.min(day,run)<=0){
    state.extra+=Math.max(0,breakMs-day);
    state.bonus+=Math.max(0,breakMs-run);
    [day,run]=left();
  }
  const add=Math.max(0,Math.min(day,run,now-state.last,elapsed<=3000?elapsed:0));
  if(add){state.used+=add;state.session+=add;state.last=now;}
  [day,run]=left();
  return {state,remaining:Math.max(0,Math.min(day,run)),daily:day<=run,
          rest:Math.max(0,state.last+breakMs-now)};
}
let serial=Promise.resolve();
async function updateTimer(msg,id){
  const db=extension.storage.local;
  const {feedLimit:p,feedUsage:old}=await db.get(['feedLimit','feedUsage']);
  if(!p?.timeEnabled)return null;
  if(msg.command==='close'){await extension.tabs.remove(id);return null;}
  const before=JSON.stringify(old);
  const result=budget(old,p,Date.now(),Number(msg.elapsed)||0,msg.command==='extend');
  if(before!==JSON.stringify(result.state))await db.set({feedUsage:result.state});
  return result;
}
extension.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg?.type!=='feedClock'||!Number.isInteger(sender.tab?.id))return;
  serial=serial.then(()=>updateTimer(msg,sender.tab.id)).then(respond,()=>respond(null)).catch(()=>{});
  return true;
});
