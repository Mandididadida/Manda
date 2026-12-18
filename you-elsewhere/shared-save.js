import {pairs as base} from './save-copy.js?v=7';
const added=[["预约维修","Repair bookings"],["梳理从设备报修到确认预约的流程。","Map the steps from a broken device to a confirmed repair."],["音频播放器","Audio player"],["为播客工作室设计播放控件。","Sketch playback controls for a small podcast studio."],["首次登录","First sign-in"],["简化新客户第一次使用产品的步骤。","Simplify a new customer’s first minute in the app."],["做两次用户测试","Run two user tests"],["花一个下午观察客户试用原型。","Spend the afternoon watching customers try the flow."],["委托制作高保真样稿","Commission a mockup"],["为客户评审准备精细的演示。","Pay for a polished demo before the client review."],["精简一项功能","Cut one feature"],["缩小范围，保住交付日期。","Keep the deadline by narrowing the scope."],["全量上线","Ship the full release"],["留下加班，完成最后的无障碍检查。","Stay late to finish the last accessibility checks."],["小范围试点","Stage a pilot"],["投入预算，在客服支持下分批发布。","Pay for a small rollout with support on call."],["交接草稿","Hand off a draft"],["记录未解决的风险，暂缓上线。","Leave the release open and document the remaining risks."],["帮同事评审样稿","Review a teammate’s mockup"],["午饭后散步","Walk after lunch"],["留出下午","Keep the afternoon free"],["全职工作","Full-time job"],["读研究生","Graduate school"]]
const pairs=[...added,...base]
export function cleanLabel(value,to){
 if(typeof value!=='string')return value
 for(const [zh,en] of added)value=value.replaceAll(to==='en'?zh:en,to==='en'?en:zh)
 return value
}
export const SHARED_KEY='you-elsewhere-first-season-shared-v1';
const LEGACY={zh:'you-elsewhere-first-season-v1',en:'you-elsewhere-first-season-en-v1'};
const textKeys=new Set(['text','title','format','method','branch','label','next']);
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const compile=(from,to)=>{
 const slots=[...from.matchAll(/\$\{([^}]+)\}/g)].map(m=>m[1]);
 let i=0;const parts=from.split(/\$\{[^}]+\}/g);
 return {rx:new RegExp(parts.map(escape).join('(.+?)'),'g'),to,slots,size:from.length};
};
const rules={};
for(const lang of ['zh','en'])rules[lang]=pairs.filter(([a,b])=>a&&b&&!a.includes('<')&&!b.includes('<')).map(([a,b])=>lang==='en'?compile(a,b):compile(b,a)).sort((a,b)=>Number(b.slots.length>0)-Number(a.slots.length>0)||b.size-a.size);
export function translateText(text,lang,depth=0){
 if(depth>3)return text;
 const exact=pairs.find(([zh,en])=>(lang==='en'?zh:en)===text);if(exact)return lang==='en'?exact[1]:exact[0];
 const held=[];
 for(const rule of rules[lang])text=text.replace(rule.rx,(...args)=>{
  const captures=args.slice(1,1+rule.slots.length);
  const result=rule.to.replace(/\$\{([^}]+)\}/g,(_,slot)=>translateText(captures[rule.slots.indexOf(slot)]||'',lang,depth+1));
  held.push(result);return `\uE000${held.length-1}\uE001`;
 });
 // Only punctuation left outside a matched passage belongs to concatenated prose.
 if(lang==='en')text=text.replaceAll('。','.').replaceAll('：',': ').replaceAll('，',', ').replaceAll('；','; ').replaceAll('、',', ');
 else text=text.replaceAll('.','。');
 return text.replace(/\uE000(\d+)\uE001/g,(_,n)=>held[Number(n)]);
}
export function localizeSave(value,from,to,key=''){

 if(Array.isArray(value))return value.map(v=>localizeSave(v,from,to,key));
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,localizeSave(v,from,to,k)]));
 if(key==='art'&&typeof value==='string')return value.replace(/^(\.\.\/)?assets\//,'/Manda/you-elsewhere/assets/');
 if(from!==to&&key==='label'){const labels=[['精力','Energy'],['金币','coins'],['健康','Health'],['本月时间','Time this month']];const pair=labels.find(p=>p[from==='zh'?0:1]===value);if(pair)return pair[to==='zh'?0:1];}
 if(typeof value!=='string'||!textKeys.has(key))return value;
 const v=cleanLabel(value,to)
 return from!==to||to==='en'&&/\p{Script=Han}/u.test(v)?translateText(v,to):v;
}
const read=(storage,key)=>{try{const v=JSON.parse(storage.getItem(key));return v?.state?.v===1?v:null;}catch{return null;}};
export function loadSave(storage,locale){
 let saved=read(storage,SHARED_KEY);
 if(!saved){
  // Start from the language currently open. Retain both original keys unchanged.
  const other=locale==='zh'?'en':'zh';
  saved=read(storage,LEGACY[locale]);let source=locale;
  if(!saved){saved=read(storage,LEGACY[other]);source=other;}
  if(saved){saved={...saved,locale:source};storage.setItem(SHARED_KEY,JSON.stringify(saved));}
 }
 return saved?localizeSave(saved,saved.locale||locale,locale):null;
}
export function writeSave(storage,locale,payload){storage.setItem(SHARED_KEY,JSON.stringify({...payload,locale}));}
