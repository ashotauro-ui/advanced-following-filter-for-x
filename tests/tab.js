const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const node=textContent=>({textContent,getAttribute:()=>null,matches(){return !!this.active},closest:()=>null,getBoundingClientRect:()=>({width:300}),querySelectorAll:()=>[]});
const tabs=[node('For you'),node('Following')];
let msg,receive;
const window={postMessage(){},addEventListener:(k,fn)=>receive=fn};
const location={pathname:'/home',origin:'https://x.com'};
vm.runInNewContext(fs.readFileSync(__dirname+'/../settings.js','utf8'),{window,location,document:{querySelectorAll:()=>tabs},getComputedStyle:n=>n.style||{},chrome:{storage:{local:{get:async()=>({})},onChanged:{addListener(){}}},runtime:{onMessage:{addListener:fn=>msg=fn}}}});
function status(){let t;msg('report',{},s=>t=s);return t}
tabs[1].active=true;assert.match(status(),/^Following · No matching/);
tabs[1].active=false;tabs[1].style={borderBottomWidth:'3px',borderBottomStyle:'solid',borderBottomColor:'white'};
assert.match(status(),/^Following ·/);
receive({source:window,origin:location.origin,data:{source:'dh20-report',message:'Latest batch: 10 posts checked, 4 kept.'}});
assert.match(status(),/^Following · Latest batch/);
tabs[0].active=true;assert.match(status(),/^For you · Filtering only/);
location.pathname='/search';assert.match(status(),/^Outside Home/);
console.log('PASS selected tab, underline, waiting, batch reporting, For you and outside Home');

location.pathname='/home';tabs[0].active=false;
for(const n of tabs){n.style={fontWeight:n===tabs[1]?'700':'400'};n.contains=x=>x===n;n.getBoundingClientRect=()=>({width:80,top:30});}
assert.match(status(),/^Following · Latest batch/);
console.log('PASS plain desktop header with weighted labels');
