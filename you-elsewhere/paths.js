import {reportArt} from './report-art.js'
import {resourceSummary} from './outcomes.js?v=49'
import {job,index,fields,preview,saveKey,noteKey} from './worlds.js?v=49';export {job};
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
return '<main class="intro"><section><p class="eyebrow">'+t('MAYA’S FIRST AUTUMN · SEPTEMBER – NOVEMBER','MAYA 的第一个秋天 · 9 至 11 月')+'</p><h1>'+t('What if you tried<br><em>another kind of life?</em>','如果先试着，<br><em>过另一种生活。</em>')+'</h1><p class="lede">'+t('Enter your own paths or leave the examples as they are.','输入自己的路线，留空时将使用灰色示例。')+'</p><form id="paths">'+[0,1].map(i=>{const example=i?t('Full-time job','全职工作'):t('Graduate school','读研究生');return '<div class="pathfield"><label for="p'+i+'">'+(i?t('Path B','路线 B'):t('Path A','路线 A'))+'</label><div class="entry"><input id="p'+i+'" maxlength="45" autocomplete="off" name="p'+i+'" placeholder=" "><button class="example" type="button" data-example="'+i+'">'+example+'</button></div></div>'}).join('')+fields()+(done.some(s=>s?.started)?'<details class="savedPaths"><summary>'+t('Saved journeys','已有存档')+'</summary>'+done.map((s,i)=>s?.started?'<button type="button" class="secondary" data-path="'+i+'">'+safe(n[i])+' · '+(s.phase==='report'?t('Report','报告'):t('Resume','继续'))+'</button>':'').join('')+'</details>':'')+'</section><div class="twomap"><img src="/Manda/you-elsewhere/assets/inspiration.png" alt=""></div></main>'
}
globalThis.document?.addEventListener('submit',e=>{
if(e.target.id!=='paths')return
e.preventDefault()
const n=['p0','p1'].map((k,i)=>{
 const input=e.target.elements[k]
 input.value=input.value.trim()||input.nextElementSibling.textContent
 return input.value
})
if(n.some(x=>!x)||n[0].toLowerCase()===n[1].toLowerCase())return alert(t('Enter two different paths.','请输入两个不同的方向。'))
preview(n)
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
import {records} from './studio-record.js?v=49'
export function compareButton(){
 const ready=get(1-index)?.phase==='report'
 return `<button class="primary" data-compare="open" ${ready?'':'disabled'}>${t('Compare both paths','对比两条路线')} ⇄</button>`
}
function studioPanel(r){
 const {stage,steps,coins,rests,health,ill,time}=r
 const status=r.expired?t("Expired","已过期"):stage===5?t('Published','已发布'):stage?t('On hold','搁置中'):t('Not started','未开始')
 const labels=t(['Idea','Plan','Prototype','Test','Publish'],['想法','方案','原型','测试','发布'])
 const title=ill?(stage===5&&steps[4]==='push'?t('Published, then fell ill','发布后生病'):t('Worked through exhaustion','透支后生病')):coins?t('Coffee & recovery','咖啡与休养'):t('No borrowed energy','未透支精力')
 return `<section class="rwork"><div class="rline"><small>${t('STUDIO PROJECT','工作室项目')}</small><b>${status}　${stage}/5</b></div>
 <h3>${stage===5&&r.art?'<img class="miniProject" alt="" src="/Manda/you-elsewhere/assets/reports/'+r.art+'.jpg">':''}${safe(r.name)}${r.days!=null?" · "+r.days+t("d"," 天"):""}</h3>
 <div class="rsteps">${labels.map((v,i)=>'<span class="'+(steps[i]||(i<stage?'regular':''))+'">'+v+'</span>').join('')}</div>
 <div class="rcost ${ill?'ill':coins?'rested':''}"><div class="rline"><b>${title}</b><small>${t('Coffee','咖啡')} × ${coins} · ${t('Required rest','强制休养')} × ${rests} · ${t('Illness','生病')} × ${ill}</small></div>
 ${coins?`<div class="rline losses"><b>−${coins} ${t(coins===1?'coin':'coins','金币')}</b><b>${r.unknown?'—':'−'+time} ${t(time===1?'time slot':'time slots','格时间')}</b><b>${health?'−'+health+t(' health',' 健康'):t('No health loss','健康无损')}</b></div>
 ${steps.map((v,i)=>v==='coffee'?t('Coffee at ','咖啡用于')+labels[i]:v==='push'?t('Pushed through ','硬撑完成')+labels[i]:'').filter(Boolean).join(' · ')}`:
 stage?t('Studio energy used · ','工作室消耗精力 · ')+stage:t('No studio steps taken.','尚未推进工作室项目。')}</div></section>`
}
function card(s,i,scale,single,ready){
 const n=names()
 const main=s.works.find(w=>w.kind==='main')
 const image=reportArt(s,i===index?job:!job)
 const work=i===index?job:!job
 const people=s.people.map(p=>{
 const id=['alex','sam','june','noah','leah'].find(id=>id===p.id)
 return id?'<span><i style="background-image:url(/Manda/you-elsewhere/assets/choices/contact-'+id+'.jpg)"></i>'+id[0].toUpperCase()+id.slice(1)+'</span>':''
 }).join('')
 return `<article class="rcard ${work?'rcity':''}">
 <div class="rhero" style="background-image:linear-gradient(transparent,#132d29eb),url(/Manda/you-elsewhere/assets/${work?'loop':'a'}-49.jpg)">
 <small>${i?'B':'A'} · ${work?'San Francisco':'Berkeley'}</small>
 ${single?`<div class="rheroControls"><strong>${t('Your autumn','你的秋天')} · ${ready?2:1}/2</strong>${compareButton()}</div>`:""}
 <h3>${safe(n[i]||(work?t('Full-time job','全职工作'):t('Graduate school','读研')))}</h3></div>
 <div class="rbody">
 <div class="rproject">${image?'<img src="'+image+'" alt="">':''}<div><small>${work?t('CLIENT BRIEF','客户委托'):t('CAMPUS RESEARCH','校园研究')}</small><h3>${safe(main?.title||s.main[0]?.title||'—')}</h3>
 ${s.main.map(m=>'<div><b>'+(en?['Sep','Oct','Nov'][m.month-1]:(8+m.month)+'月')+'</b> '+safe(m.title)+'</div>').join('')}</div></div>
 <div class="rstudios">${records(s,work).map(studioPanel).join('')}</div>
 ${resourceSummary(s,scale)}
 <div class="rcontacts"><div><small>${t('PEOPLE MET','遇见的人')}</small><div class="rpeople">${people||'—'}</div></div>
 <div><small>${t('COLLABORATIONS','合作项目')}</small>${s.projects.map(p=>'<div>'+safe(p.title)+' · '+(p.status==='complete'?t('Completed','完成'):p.status==='ended'?t('Closed','结束'):t('On hold','搁置'))+'</div>').join('')||'<div>'+t('None','暂无')+'</div>'}</div></div>
 <div class="rline rend"><b>ϟ ${t('Energy','精力')} ${s.energy}/8　 ♥ ${t('Health','健康')} ${s.health}/10</b>
 ${single?'':`<button class="secondary" data-path="${i}">${t('Full report','单独报告')}</button>`}</div></div></article>`
}
export function season(s){
 const other=get(1-index),ready=other?.phase==='report'
 return `<main class="season47 single47">
 ${card(s,index,10,true,ready)}
 <div class="rline rbottom"><button class="secondary" data-action="report-tab" data-id="people">${t('Projects, journal & replay','项目、日志和回溯')}</button>
 ${ready?t('Both paths are ready to compare.','两条路线均已完成，可对比。'):t('Finish the other path to unlock comparison.','完成另一条路线后解锁对比。')}
 <button class="primary" data-path="${1-index}">${ready?t('View other report','查看另一份报告'):t('Explore ','体验 ')+safe(names()[1-index])} →</button></div></main>`
}
export function comparison(){
 const pair=[get(0),get(1)]
 if(pair.some(s=>s?.phase!=='report'))return season(pair[index])
 const scale=Math.max(10,...pair.flatMap(v=>[v.coins,v.snapshots?.[0]?.coins??0]))
 return `<main class="season47"><div class="rline rtop"><strong>${t('Two paths, one autumn','一个秋天，两条路线')}</strong><button class="secondary" data-compare="back">← ${t('Back to report','返回单份报告')}</button></div><div class="rpair">${pair.map((s,i)=>card(s,i,scale,false)).join('')}</div><label for="insight">${t('What would you take from each path?','你想从两条道路中分别带走什么？')}</label><textarea maxlength="500" id="insight">${safe(localStorage.getItem(noteKey)||'')}</textarea></main>`
}
globalThis.document?.addEventListener('input',e=>{if(e.target.id==='insight')localStorage.setItem(noteKey,e.target.value)})
