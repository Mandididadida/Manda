const en=globalThis.document?.documentElement.lang.startsWith('en')??true
export const t=(a,b)=>en?a:b
const pool=[
 [['Botanical prints','植物拓印'],['Campus light studies','校园光影集'],['Pocket type specimen','口袋字体集']],
 [['Co-op exhibition','共创展览'],['Community mural','社区壁画'],['Oral history archive','口述史档案']],
 [['Poster open call','海报征集赛'],['Lamp design challenge','灯具设计赛'],['Student book award','学生书籍奖']],
 [['Transit sketchbook','通勤速写本'],['Bay photo essay','海湾摄影集'],['Weekend typeface','周末字体']],
 [['Night market identity','夜市视觉合作'],['Local makers directory','手艺人名录'],['Neighborhood wayfinding','街区导视']],
 [['Civic design award','城市设计奖'],['Festival badge contest','节庆徽章赛'],['Public art open call','公共艺术征集']]
]
export const day=s=>s.elapsed??Math.max(0,(s.month-1)*30+(s.moved?5:0))
export const room=s=>30*s.month-day(s)
export const label=p=>p.legacy?p.legacy:pool[p.pool][p.pick][en?0:1]
export const kind=p=>t(['Personal','Collective','Competition'],['个人创作','团队合作','限时竞赛'])[p.pool%3]
export const current=s=>s.studios?.[s.edition]
export const duration=p=>p.costs.reduce((a,b)=>a+b,0)
export const details=p=>kind(p)+' · '+label(p)+' · '+duration(p)+t(' days',' 天')+(p.due?t(' · Due by day ',' · 截止第 ')+p.due+t('',' 天'):'')
export function spend(s,n){
 s.elapsed=day(s)+n
 for(const p of s.studios||[])if(p.due&&p.stage<5&&!p.expired&&day(s)>=p.due){
  p.expired=true
  s.log.push({month:s.month,text:label(p)+t(' · Deadline missed',' · 已错过截止日期')})
 }
}
export function offer(s,job,pick){
 const k=[4,14,24].indexOf(s.pos)
 if(k<0)return
 const group=k+3*Number(job)
 const available=[0,1,2].filter(i=>!s.studios?.some(p=>p.pool===group&&p.pick===i))
 if(!available.length)return
 return {pool:group,pick:available[pick%available.length],stage:0,days:0,costs:[[5,5,10,5,5],[5,10,15,10,5],[5,5,10,5,5]][k],due:k===2?day(s)+40:null}
}
export function enter(s,p){
 if(!p)return
 s.studios??=[]
 s.edition=s.studios.push(p)-1
 s.stage=0;s.studioId='side-'+p.pool+'-'+p.pick
 s.studioOpen=s.studioVisited=true
 s.returnPos=(s.pos+13)%30
}
export const clock=s=>t('Day ','第 ')+Math.min(day(s)+1,90)+t(' / 90',' 天 / 90')+' · '+Math.max(0,room(s))+t('d left this month',' 天至月底')
