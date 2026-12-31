const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=f=>fs.readFileSync(__dirname+'/../'+f+'.js','utf8');
async function test(firefox){
  const created=[],messages=[];
  let installed,click,choose,item,stored,closed=false;
  const api={
    runtime:{onMessage:{addListener(){}},getURL:p=>(firefox?'moz':'chrome')+'-extension://sample/'+p,onInstalled:{addListener:f=>installed=f}},
    action:{onClicked:{addListener:f=>click=f}},
    tabs:{create:opts=>created.push(opts.url),sendMessage:async(id,msg)=>{messages.push([id,msg]);return msg==='reload'?true:'Following';}},
    storage:{local:{get:async()=>({dhNativeSettings:{rank:'hourly'}}),set:async v=>stored=v}},
    [firefox?'menus':'contextMenus']:{removeAll:async()=>{},create:i=>item=i,onClicked:{addListener:f=>choose=f}}
  };
  const env=firefox?{browser:api}:{chrome:api};
  vm.runInNewContext(source('background'),{...env,URL});
  await installed();
  assert.equal(item.contexts[0],'action');
  click();assert.deepEqual(created,['https://x.com/']);
  choose({menuItemId:item.id},{id:19});
  assert.equal(created[1],api.runtime.getURL('popup.html?source=19'));
  for(const search of ['?source=19','']){
    const fields={timeEnabled:{addEventListener(){}},clockFields:{},rank:{id:'rank',addEventListener(){}},display:{id:'display',value:'recent',addEventListener(){}},hourHint:{},save:{},status:{}};
    fields.rank.closest=fields.display.closest=()=>null;
    const document={querySelectorAll:()=>[fields.rank,fields.display],getElementById:id=>fields[id]};
    messages.length=0;closed=false;
    await vm.runInNewContext(source('popup'),{...env,location:{search},window:{close(){closed=true}},document,URLSearchParams,setInterval(){}});
    await fields.save.onclick();
    assert.equal(stored.dhNativeSettings.rank,'hourly');
    assert.equal(closed,!!search);
    assert.deepEqual(messages,search?[[19,'report'],[19,'reload']]:[]);
  }
  console.log('PASS toolbar, settings and originating tab reload',firefox?'Firefox':'Chrome');
}
test(false).then(()=>test(true)).catch(e=>{console.error(e);process.exitCode=1});
