const en=document.documentElement.lang.startsWith('en')
const t=(a,b)=>en?a:b
const stages=t(['Sketch the idea','Plan the work','Build a prototype','Test with people','Publish'],['画出想法','制定方案','制作原型','邀请试用','发布成品'])
const name=(s,job)=>s.edition?t('Collaboration ','合作项目 ')+s.edition:job?t('Audio player','音频播放器'):t('Sustainable packaging','可持续包装')
export function taskLink(s){
 if(!s.studioVisited)return ''
 const n=s.stage||0
 if(locked(s))return t("Studio · Recovering this month","工作室 · 本月休养中")
 return '<button class="secondary" data-studio="open">'+t('Studio','工作室')+' · '+n+'/5 · '+(available(s)&&n<5?t('Coffee available','可用咖啡'):n===5?t('New invitation','新邀请'):t('Resume','继续'))+' →</button>'
}
const locked=s=>s.sickMonth===s.month
const available=s=>s.energy===0&&s.coins>=1&&s.time>=1&&s.coffeeMonth!==s.month&&!locked(s)
const log=(s,text)=>s.log.push({month:s.month,text})
function finishStep(s,job,effort='regular'){
 const i=s.stage||0
 s.stage=i+1
 s.log.push({month:s.month,text:name(s,job)+' · '+stages[i]+' ✓',series:s.edition||0,step:i+1,effort})
}
export function stepStudio(s,action,job){
 const n=s.stage||0
 if(action==='open'){s.studioOpen=true;s.studioVisited=true;return}
 if(!s.studioOpen)return
 s.studioVisited=true
 // Debt stays separate from spendable energy. Only recovery can close this event.
 if(s.debt){
  if(action==='push'&&s.debt===1&&n<5){
   finishStep(s,job,'push')
   s.debt=2
   s.sickMonth=s.month
   s.health=Math.max(0,s.health-2)
   s.time=0
   log(s,t('Sick after working overtime. Lost 2 Health and the rest of this month’s extra time.','加班后生病，健康 −2，本月剩余空余时间用于休养。'))
  }else if(action==='recover'){
   s.debt=0
   s.energy=1
   s.studioOpen=false
   log(s,t('Rested and returned to the map with 1 Energy.','完成休养，恢复 1 点精力，返回原格。'))
  }
  return
 }
 if(action==='leave'){s.studioOpen=false;return}
 if(locked(s))return
 if(action==='next'&&n===5){s.stage=0;s.edition=(s.edition||0)+1;return}
 if(n>=5)return
 if(action==='coffee'&&available(s)){
  s.coffeeMonth=s.month
  s.coins--
  s.time-- // Reserve recovery immediately, even in November.
  s.debt=1
  log(s,t('Coffee bought one extra step. Spent 1 coin and reserved 1 extra time for rest.','咖啡透支一步，支付 1 金币，预留 1 格空余时间休养。'))
  finishStep(s,job,'coffee')
  return
 }
 if(action!=='advance'||s.energy<1)return
 s.energy--
 finishStep(s,job)
 if(!s.energy)s.studioOpen=false
}
const button=(id,label,style='secondary')=>`<button class="${style}" data-studio="${id}">${label}</button>`
function actions(s,n){
 const back=button('leave',t('Save & return to map','保存并回到主地图'))
 const warning=t('No more studio work this month. Your main task and map stay available.','本月暂停工作室项目，主线和地图仍可继续。')
 if(s.debt){
  const sick=s.debt===2
  return `<div class="recovery" role="status"><strong>${sick?t('Special event · Maya is sick','特殊事件 · Maya 生病了'):t('Time to recover','到了休养时间')}</strong>
  <p>${sick?t('Health −2. All remaining extra time goes to recovery. ','健康 −2，剩余空余时间全部用于休养。')+warning:t('One extra time slot is reserved for rest. Your progress is saved.','已预留 1 格空余时间休养，项目进度已保存。')}</p>
  ${button('recover',t('Rest & return · +1 Energy','休养并返回 · 精力 +1'),'primary')}
  ${!sick&&n<5?'<p>'+t('One more step will trigger illness: −2 Health, all remaining extra time lost, studio closed for this month.','再透支一步会生病，健康 −2，耗尽剩余空余时间，本月工作室关闭。')+'</p>'+button('push',t('Push through · ','硬撑一步 · ')+stages[n]):''}</div>`
 }
 if(locked(s))return '<p>'+warning+'</p>'+back
 if(n===5)return '<p>'+t('Published! A collaborator has invited you to a new project.','已发布！你收到了一份新的合作邀请。')+'</p>'+button('next',t('Start collaboration','开始合作'),'primary')+back
 let text=''
 if(s.energy>0)text=button('advance',stages[n]+t(' · −1 Energy',' · 精力 −1'),'primary')
 else if(available(s))text='<p>'+t('One coffee per month. Borrow one step for 1 coin, then spend 1 extra time resting.','每月限一杯。花 1 金币透支一步，之后必须用 1 格空余时间休养。')+'</p>'+button('coffee','☕ '+t('Coffee · ','咖啡 · ')+stages[n],'primary')
 else text='<p>'+t('Rest outside. Coffee needs 1 coin and 1 extra time, once a month.','请回室外恢复精力。咖啡每月限一次，需要 1 金币和 1 格空余时间。')+'</p>'
 return text+back
}
export function studio(s,job){
 const n=s.stage||0
 return `<main class="shell studio"><div class="room"><img src="/Manda/you-elsewhere/assets/${job?'office':'lab'}.png" alt=""></div>
 <section><p class="eyebrow">${t('Project studio','项目工作室')} · ${n}/5</p><h1>${name(s,job)}</h1>
 <p>${t('Energy','精力')} · ${s.debt?-s.debt:s.energy}/8 · ${t("Health","健康")} ${s.health}/10<br>${t("Coins","金币")} ${s.coins} · ${t("Extra time","空余时间")} ${s.time}</p>
 <ol>${stages.map((a,i)=>'<li class="'+(i===n?'now':'')+'">'+(i<n?'✓ ':'')+a+'</li>').join('')}</ol>
 ${actions(s,n)}</section></main>`
}
