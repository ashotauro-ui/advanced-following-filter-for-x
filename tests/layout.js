const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../popup.'+name,'utf8');
const html=read('html'), [left,right]=html.split('<main>')[1].split('</main>')[0].split('<fieldset id="clock">');
assert(left.includes('Filter settings')&&right.includes('Timer settings'));
assert(html.includes('repeat(2,minmax(0,1fr))')&&html.includes('@media(max-width:819px)'));
const fields={clockFields:{},hourHint:{},save:{},status:{}},inputs=[];
for(const [group,count] of [[left,13],[right,8]]){
 const matches=[...group.matchAll(/<(?:input|select) [^>]*id="(\w+)"[^>]*>/g)];
 assert.equal(matches.length,count);
 for(const [tag,id] of matches){
  fields[id]={id,closest:()=>group===right,addEventListener(k,fn){this[k]=fn},reportValidity:()=>true,
    type:tag.includes('checkbox')?'checkbox':'',value:'1'};
  inputs.push(fields[id]);
 }
}
let saved;
const chrome={storage:{local:{get:async()=>({feedLimit:{daily:23,timeEnabled:false,resetAt:'10:15'},dhNativeSettings:{limit:2,showFilterToggle:false}}),set:async data=>saved=data}}};
(async()=>{
 await vm.runInNewContext(read('js'),{chrome,document:{querySelectorAll:()=>inputs,getElementById:id=>fields[id]},location:{search:''},URLSearchParams});
 assert(fields.clockFields.disabled);
 fields.timeEnabled.checked=true;fields.timeEnabled.change();assert(!fields.clockFields.disabled);
 await fields.save.onclick();
 assert.equal(saved.feedLimit.daily,23);assert.equal(saved.feedLimit.resetAt,'10:15');
 assert.equal(saved.dhNativeSettings.limit,2);
 assert.equal(saved.dhNativeSettings.showFilterToggle,false);
 assert.equal(Object.keys(saved.dhNativeSettings).length,13);assert.equal(Object.keys(saved.feedLimit).length,8);
 console.log('PASS column groups, timer toggle and shared save');
})().catch(e=>{console.error(e);process.exitCode=1});
