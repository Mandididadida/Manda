import {reportArt} from './report-art.js'
import {outcomes,resourceSummary} from './outcomes.js?v=45'
import {job,index,fields,preview,saveKey,noteKey} from './worlds.js?v=41';export {job};
import {localizeSave,cleanLabel} from './shared-save.js?v=23'
const lang=globalThis.document?.documentElement?.lang?.startsWith('en')?'en':'zh'
const en=globalThis.document?.documentElement?.lang?.startsWith('en')??true,t=(a,b)=>en?a:b
export const route=globalThis.sessionStorage?.getItem('mayaRoute')
const key='autumnPaths2',read=()=>JSON.parse(localStorage.getItem(key)||'null')
const names=()=>(read()||['','']).map(v=>cleanLabel(v,lang))
export const briefs=en?['Choose a client brief','Review the prototype','Decide what ships']:['选择客户需求','评审产品原型','决定交付范围']
const work=en?[
['Repair bookings','Map the steps from a broken device to a confirmed repair.'],
['Audio player','Sketch playback controls for a small podcast studio.'],
['First sign-in','Simplify a new customer’s first minute in the app.'],
['Run two user tests','Spend the afternoon watching customers try the flow.'],
['Commission a mockup','Pay for a polished demo before the client review.'],
['Cut one feature','Keep the deadline by narrowing the scope.'],
['Ship the full release','Stay late to finish the last accessibility checks.'],
['Stage a pilot','Pay for a small rollout with support on call.'],
['Hand off a draft','Leave the release open and document the remaining risks.']
]:[['预约维修','梳理从设备报修到确认预约的流程。'],['音频播放器','为播客工作室设计播放控件。'],['首次登录','简化新客户第一次使用产品的步骤。'],['做两次用户测试','花一个下午观察客户试用原型。'],['委托制作高保真样稿','为客户评审准备精细的演示。'],['精简一项功能','缩小范围，保住交付日期。'],['全量上线','留下加班，完成最后的无障碍检查。'],['小范围试点','投入预算，在客服支持下分批发布。'],['交接草稿','记录未解决的风险，暂缓上线。']]
export const tasks=work.map(([title,desc],i)=>({id:'waste sound welcome test polish reduce digital print small'.split(' ')[i],title,desc,e:[1,1,0,2,1,0,3,1,0][i],c:[0,0,0,0,2,0,0,2,0][i],t:0}))
export const jobDesc=t('Your team at Common Form Studio has three months. Pick a brief, test it and choose a release plan.','在 Common Form 工作室，用三个月选定需求、验证原型、决定如何交付。')
export const pathName=()=>names()[index]||t(job?'Full-time job':'Graduate school',job?'全职工作':'研究生')
const get=i=>{const raw=JSON.parse(localStorage.getItem(saveKey(i))||'null');return raw&&localizeSave(raw.state,raw.locale||lang,lang)}
const safe=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
export function hub(){
const n=names(),done=[get(0),get(1)]
return '<main class="intro"><section><p class="eyebrow">'+t('MAYA’S FIRST AUTUMN · SEPTEMBER – NOVEMBER','MAYA 的第一个秋天 · 9 至 11 月')+'</p><h1>'+t('What if you tried<br><em>another kind of life?</em>','如果先试着，<br><em>过另一种生活。</em>')+'</h1><p class="lede">'+t('Type your own paths or tap the gray examples to use them.','自由输入两条路线，或点一下灰色示例直接采用。')+'</p><form id="paths">'+[0,1].map(i=>{const example=i?t('Full-time job','全职工作'):t('Graduate school','读研究生');return '<div class="pathfield"><label for="p'+i+'">'+(i?t('Path B','路线 B'):t('Path A','路线 A'))+'</label><div class="entry"><input id="p'+i+'" maxlength="45" autocomplete="off" name="p'+i+'" required placeholder=" "><button class="example" type="button" data-example="'+i+'">'+example+'</button></div></div>'}).join('')+fields()+(done.some(s=>s?.started)?'<details class="savedPaths"><summary>'+t('Saved journeys','已有存档')+'</summary>'+done.map((s,i)=>s?.started?'<button type="button" class="secondary" data-path="'+i+'">'+safe(n[i])+' · '+(s.phase==='report'?t('Report','报告'):t('Resume','继续'))+'</button>':'').join('')+'</details>':'')+'</section><div class="twomap"><img src="/Manda/you-elsewhere/assets/inspiration.png" alt=""></div></main>'
}
globalThis.document?.addEventListener('submit',e=>{
if(e.target.id!=='paths')return
e.preventDefault()
const n=['p0','p1'].map((k,i)=>{
 const input=e.target.elements[k]
 input.value=input.value.trim()
 return input.value
})
if(n.some(x=>!x)||n[0].toLowerCase()===n[1].toLowerCase())return alert(t('Enter two different paths.','请输入两个不同的方向。'))
if(e.submitter?.id==='buildWorlds')preview(n)
})
globalThis.document?.addEventListener('click',e=>{
const example=e.target.closest('[data-example]')
if(example){
 const input=document.getElementById('p'+example.dataset.example)
 input.value=example.textContent
 input.focus()
 input.setSelectionRange(input.value.length,input.value.length)
 return
}
const b=e.target.closest('[data-path]');if(!b)return
const i=b.dataset.path;
if(i==='home')sessionStorage.removeItem('mayaRoute')
else sessionStorage.setItem('mayaRoute',i==='1'?'job':'grad')
location.reload()
},true)
export const home=()=>'<button class="secondary" data-path="home">'+t('My paths','我的路线')+'</button>'
export function comparison(){
 const pair=[get(0),get(1)],n=names()
 const missing=pair.findIndex(s=>s?.phase!=='report')
 const back='<button class="secondary" data-compare="back">'+t('Back to report','返回单份报告')+'</button>'
 if(missing>=0)return '<section class="pair">'+back+'<h2>'+t('One more autumn to explore','还有一条路线可体验')+'</h2><p>'+t('Finish the other three months to compare your choices. Your completed report is saved.','完成另一条路线的三个月体验后即可对比。当前报告已保存。')+'</p><button class="primary" data-path="'+missing+'">'+t('Explore ','体验 ')+safe(n[missing]|| (missing?t('Full-time job','全职工作'):t('Graduate school','读研')))+'</button></section>'
 return '<section class="pair">'+back+'<h2>'+t('Two paths, one autumn','两条道路的对比')+'</h2><div>'+pair.map((s,i)=>{
 const main=s.works.find(w=>w.kind==='main')
 const image=reportArt(s,i===index?job:!job)
 const work=i===index?job:!job
 const scale=Math.max(...pair.flatMap(v=>[v.coins,v.snapshots?.[0]?.coins??0]))
 const people=s.people.map(p=>{
 const id=['alex','sam','june','noah','leah'].find(id=>id===p.id)
 return id?'<span><i style="background-image:url(/Manda/you-elsewhere/assets/choices/contact-'+id+'.jpg)"></i>'+id[0].toUpperCase()+id.slice(1)+'</span>':''
 }).join('')
 return `<article class="rcard ${work?'rcity':''}">
 <div class="rhero" style="background-image:linear-gradient(transparent,#132d29eb),url(/Manda/you-elsewhere/assets/${work?'job':'grad'}-scene.png)">
 <small>${i?'B':'A'} · ${work?'San Francisco':'Berkeley'}</small>
 <h3>${safe(n[i]||(work?t('Full-time job','全职工作'):t('Graduate school','读研')))}</h3></div>
 <div class="rbody">${resourceSummary(s,scale)}
 <h4>${t('Main project','主线项目')}</h4>
 <div class="rproject">${image?'<img src="'+image+'" alt="">':''}<div><h3>${safe(main?.title||s.main[0]?.title||'—')}</h3>
 ${s.main.map(m=>'<div><b>'+(en?['Sep','Oct','Nov'][m.month-1]:(8+m.month)+'月')+'</b> '+safe(m.title)+'</div>').join('')}</div></div>
 <h4>${t('People you met','遇见的人')}</h4><div class="rpeople">${people||'—'}</div>
 <h4>ϟ ${t('Energy','精力')} ${s.energy}/8　 ♥ ${t('Health','健康')} ${s.health}/10</h4>
 ${outcomes(s,work,false)}
 <button class="secondary" data-path="${i}">${t('View full report','查看完整报告')}</button></div></article>`
 }).join('')+'</div><label for="insight">'+t('What would you take from each path?','你想从两条道路中分别带走什么？')+'</label><textarea maxlength="500" id="insight">'+safe(localStorage.getItem(noteKey)||'')+'</textarea></section>'
}
globalThis.document?.addEventListener('input',e=>{if(e.target.id==='insight')localStorage.setItem(noteKey,e.target.value)})
