const en=globalThis.document?.documentElement.lang.startsWith('en')??true
const t=(a,b)=>en?a:b
const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const stages=t(['Idea','Plan','Prototype','Testing','Publication'],['想法','方案','原型','测试','发布'])
const month=m=>en?['Sep','Oct','Nov'][m-1]:m+8+'月'
export function summarize(s,job){
 const done=[],paused=[],ended=[],events=[]
 const title=i=>i?t('Collaboration ','合作项目 ')+i:job?t('Audio player','音频播放器'):t('Sustainable packaging','可持续包装')
 const edition=s.edition||0
 for(let i=0;i<edition;i++)done.push(title(i))
 if(s.stage===5)done.push(title(edition))
 else if(s.stage||edition)paused.push(title(edition)+' · '+s.stage+'/5 · '+t('Next: ','下一步 · ')+stages[s.stage])
 for(const p of s.projects||[]){
  const list=p.status==='complete'?done:p.status==='ended'?ended:paused
  list.push(p.title)
 }
 // Earlier saves logged coffee immediately before its step and sickness immediately after.
 const logs=s.log||[]
 const counts=new Map()
 for(let i=0;i<logs.length;i++){
  const l=logs[i]
  if(!l.text?.endsWith(' ✓'))continue
  const label=l.text.split(' · ')[0]
  const id=l.series??Number(label.match(/^(?:Collaboration |合作项目 )(\d+)/)?.[1]||0)
  const stage=l.step??(counts.get(id)||0)+1
  counts.set(id,stage)
  const coffee=l.effort==='coffee'||/^(Coffee bought|咖啡透支)/.test(logs[i-1]?.text)
  const sick=l.effort==='push'||/^(Sick after|加班后生病)/.test(logs[i+1]?.text)
  if(coffee)events.push({month:l.month,title:title(id),stage})
  if(sick){
   const last=events.at(-1)
   if(last?.month===l.month)last.push=stage
  }
 }
 return {done,paused,ended,events}
}
export function outcomes(s,job){
 const {done,paused,ended,events}=summarize(s,job)
 const sick=events.filter(e=>e.push).length
 const row=(heading,values)=>`<div class="outrow"><b>${heading} · ${values.length}</b><span>${values.length?values.map(safe).join('<br>'):t('None','无')}</span></div>`
 return `<section class="outcomes">
 ${resourceSummary(s)}
 <h3>${t('Studio & collaborations','工作室与合作项目')}</h3>
 <div class="effort"><b>${t('Coffee','咖啡')} × ${events.length}</b><b>${t('Required rest','强制休养')} × ${events.length}</b><b>${t('Illness','生病')} × ${sick}</b></div>
 ${row(t('Completed','已完成'),done)}
 ${row(t('On hold','已搁置'),paused)}
 ${ended.length?row(t('Closed early','主动结束'),ended):''}
 <div class="effort-log"><b>${t('Working on borrowed energy','精力透支记录')}</b>
 ${events.length?events.map(e=>`<div><strong>${month(e.month)} · ${safe(e.title)}</strong><br>${stages[e.stage-1]} · ${e.push?t('Coffee, then pushed through ','喝咖啡后继续硬撑至')+stages[e.push-1]+t('. Sick leave · −2 Health.','。生病休养，健康 −2。'):t('One step on coffee, then rested for one time slot.','用咖啡透支一步，随后用 1 格时间休养。')}</div>`).join(''):t('<div>No energy borrowed for projects.</div>','<div>没有为项目透支精力。</div>')}</div></section>`
}
function resourceSummary(s){
 const first=s.snapshots?.find(v=>v.month===1)
 if(!first)return ''
 const values=[1,2,3].map(m=>{
 const cap=s.snapshots.find(v=>v.month===m)?.time
 const left=s.freeLeft?.[m]??(m===s.month?s.time:null)
 return month(m)+' '+(left==null||cap==null?'—':left+'/'+cap)
 })
 return `<h3>${t('Budget & time','预算与时间')}</h3>
 <div class="outrow"><b>${t('Coins · start → finish','金币 · 期初 → 期末')}</b><span>${Number(first.coins)} → ${Number(s.coins)}</span></div>
 <div class="outrow"><b>${t('Free slots left / available','月末剩余 / 当月可用')}</b><span>${safe(values.join(' · '))}</span></div>`
}
