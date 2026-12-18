const en=document.documentElement.lang.startsWith('en')
const t=(a,b)=>en?a:b
const stages=t(['Sketch the idea','Plan the work','Build a prototype','Test with people','Publish'],['画出想法','制定方案','制作原型','邀请试用','发布成品'])
const name=(s,job)=>s.edition?t('Collaboration ','合作项目 ')+s.edition:job?t('Audio player','音频播放器'):t('Sustainable packaging','可持续包装')
export function taskLink(s){
 if(!s.studioVisited)return ''
 const n=s.stage||0
 return '<button class="secondary" data-studio="open">'+t('Studio','工作室')+' · '+n+'/5 · '+(n===5?t('New invitation','新邀请'):t('Resume','继续'))+' →</button>'
}
export function stepStudio(s,action,job){
 const n=s.stage||0
 if(action==='open'){s.studioOpen=true;s.studioVisited=true;return}
 if(!s.studioOpen)return
 s.studioVisited=true
 if(action==='leave'){s.studioOpen=false;return}
 if(action==='next'&&n===5){s.stage=0;s.edition=(s.edition||0)+1;return}
 if(action!=='advance'||n>=5||s.energy<1)return
 s.energy--
 s.stage=n+1
 s.log.push({month:s.month,text:name(s,job)+' · '+stages[n]+' ✓'})
 if(!s.energy)s.studioOpen=false
}
export function studio(s,job){
 const n=s.stage||0
 return `<main class="shell studio"><div class="room"><img src="/Manda/you-elsewhere/assets/${job?'office':'lab'}.png" alt=""></div>
 <section><p class="eyebrow">${t('Project studio','项目工作室')} · ${n}/5</p><h1>${name(s,job)}</h1>
 <p>${t('Energy','精力')} · ${s.energy}/8</p>
 <ol>${stages.map((a,i)=>'<li class="'+(i===n?'now':'')+'">'+(i<n?'✓ ':'')+a+'</li>').join('')}</ol>
 ${n===5?'<p>'+t('Published! A collaborator has invited you to a new project.','已发布！你收到了一份新的合作邀请。')+'</p><button class="primary" data-studio="next">'+t('Start collaboration','开始合作')+'</button>':s.energy?'<button class="primary" data-studio="advance">'+stages[n]+' · −1 '+t('Energy','精力')+'</button>':'<p>'+t('Rest outside to regain energy.','请回室外休息恢复精力。')+'</p>'}
 <button class="secondary" data-studio="leave">${t('Save & return to map','保存并回到主地图')}</button>
 <p class="muted">${t('At zero energy you return to the same space. Resume from your task list.','精力耗尽自动回到原格，稍后可从待办继续。')}</p></section></main>`
}
