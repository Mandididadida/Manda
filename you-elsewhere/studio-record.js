import {label} from './season.js'
// A studio prototype is independently publishable, even when the client brief ends in a draft.
const en=document.documentElement.lang.startsWith('en')
const titles={
 'grad-waste':['Sustainable packaging','可持续包装'],
 'grad-sound':['Listening postcards','声音明信片'],
 'grad-welcome':['Orientation zine','新生口袋手册'],
 'job-waste':['Repair status widget','维修进度小组件'],
 'job-sound':['Playback demo','播放交互样机'],
 'job-welcome':['Sign-in walkthrough','登录引导样机']
}
export function studioId(s,job){
 if(s.studioId)return s.studioId
 // Existing saves used a single fixed studio in each city.
 const legacy=s.stage||s.edition||s.log?.some(l=>l.step)
 return (job?'job-':'grad-')+(legacy?(job?'sound':'waste'):s.main[0]?.id||'waste')
}
export function studioTitle(s,job,i=s.edition||0){
 if(s.studios?.[i])return label(s.studios[i])
 return i?(en?'Studio collaboration ':'工作室合作 ')+i:titles[studioId(s,job)]?.[en?0:1]||(en?'Studio':'工作室')
}
export function records(s,job){
 const rows=Array.from({length:s.studios?.length??((s.edition||0)+1)},(_,i)=>({
  days:s.studios?.[i]?.days,expired:s.studios?.[i]?.expired,art:!s.studios&&i===0&&Object.hasOwn(titles,studioId(s,job))?studioId(s,job):null,name:studioTitle(s,job,i),stage:s.studios?.[i]?.stage??(i<(s.edition||0)?5:s.stage||0),steps:[],time:0,health:0,coins:0,rests:0,ill:0
 }))
 let last
 for(const [i,l] of s.log.entries()){
  if(l.effort||l.text?.endsWith(' ✓')){
   const n=l.series??Number(l.text.match(/^(?:Collaboration |合作项目 )(\d+)/)?.[1]||0)
   const row=rows[n]
   if(!row)continue
   last=row
   const effort=l.effort||(/^(Coffee bought|咖啡透支)/.test(s.log[i-1]?.text)?'coffee':/^(Sick after|加班后生病)/.test(s.log[i+1]?.text)?'push':'regular')
   row.steps[(l.step||row.steps.length+1)-1]=effort
   if(effort==='coffee'){row.coins++;row.time++}
   if(effort==='push'){row.ill++;row.health+=l.healthLost??2;if(l.timeLost==null)row.unknown=true;else row.time+=l.timeLost}
  }else if(last&&(l.recovered||/^(Rested and returned|完成休养)/.test(l.text)))last.rests++
 }
 return rows
}

// Keep pre-v49 projects and series numbers so saved coffee costs stay attached.
export function upgradeStudios(s,job){
 if(!s||s.studios||!s.studioVisited)return
 const last=s.edition||0
 const old=Array.from({length:last+1},(_,i)=>({
  legacy:studioTitle(s,job,i),pool:job?3:0,pick:-1,
  stage:i===last?s.stage||0:5,days:0,costs:[5,5,10,5,5]
 }))
 s.studios=old;s.edition=last
}
