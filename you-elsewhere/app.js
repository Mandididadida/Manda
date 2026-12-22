import {upgradeStudios} from './studio-record.js?v=49'
import {room,clock,day} from './season.js'
import {reportArt} from './report-art.js'
import {outcomes} from './outcomes.js?v=49'
import {studio,stepStudio,taskLink} from './studio.js?v=50'
import {world,setting,question,slot,city,art} from './worlds.js?v=49';import {pos,landscape,follow,hint,medal} from './map.js?v=50';
import {route,job,briefs,jobDesc,pathName,hub,home,comparison,season,compareButton} from './paths.js?v=49';

import {ATLAS_ROSTER} from '/Manda/you-elsewhere/atlas-roster.js?v=12';
import {loadSave,writeSave} from './shared-save.js?v=32';
const LOCALE='zh';
import {choiceArt, migrateFeedbackArt} from './choice-art.js?v=7';
import {PEOPLE,TILES,INNER,TILE_LABEL,TOPICS,METHODS,FORMATS,fresh,act,options,canAfford,rewind,copy,movementPath} from './engine.js?v=50';
const $=s=>document.querySelector(s);
let state,archives=[],mutedMotion=false,extra=null,rolling=false,revealing=false,toastTimer,feedback=null,visualPosition=null,sideTab='mission',reportTab='overview',reportMonth=1,recordPage=0,archivePage=0,peoplePage=0,projectPage=0,journalPage=0,helpPage=0;
try{const saved=loadSave(slot,LOCALE);state=saved?.state?.v===1?saved.state:null;archives=saved?.archives||[];mutedMotion=saved?.mutedMotion||false;feedback=saved?.feedback||null;const ui=saved?.ui||{};sideTab=ui.sideTab||sideTab;reportTab=ui.reportTab||reportTab;reportMonth=ui.reportMonth||reportMonth;recordPage=ui.recordPage||0;archivePage=ui.archivePage||0;peoplePage=ui.peoplePage||0;projectPage=ui.projectPage||0;extra=ui.extra||null;}catch{}
if(feedback)feedback.art=migrateFeedbackArt(feedback);
if(state?.pending?.type==='daily'&&state.phase==='event'){state.coins++;state.pending=null;state.phase='ready';state.log.push({month:state.month,text:'拾取金币 · +1'})}
if(state?.ring==='inner'){state.ring='outer';state.pos=job?9:10}
if(!state)state=fresh(crypto.getRandomValues(new Uint32Array(1))[0]);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const meta=id=>PEOPLE.find(p=>p.id===id);
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
function save(){try{writeSave(slot,LOCALE,{state,archives,mutedMotion,feedback,ui:{sideTab,reportTab,reportMonth,recordPage,archivePage,peoplePage,projectPage,extra}});}catch{toast('浏览器存储不可用；请暂时不要关闭页面。');}}
const sym={daily:'⌂',meet:'♧',connect:'♡',rest:'☕',project:'✎',gate:'⑂',special:'?',opportunity:'✦',deep:'♡'};
const colors={daily:'#d6e5c1',meet:'#c5e3df',connect:'#e3d8ed',rest:'#f6dfb9',project:'#c9ded1',gate:'#e9bf78',special:'#f0cdbb',opportunity:'#efbd85',deep:'#efc5b8'};
const hearts=n=>`<span class="hearts" aria-label="关系 ${n} 颗心，共三颗">${'♥'.repeat(n)}${'♡'.repeat(3-n)}</span>`;
function header(){return `<header><div class="brand">You, Elsewhere<i>.</i><small>生活还有别的可能</small></div><div class="header-right">${route?home():""}<span class="tag">三个月 · 可玩原型</span><nav class="language-switch" aria-label="Language"><a href="/Manda/you-elsewhere/" lang="zh-CN" aria-current="page">中文</a><a href="/Manda/you-elsewhere/en/index.html" lang="en">English</a></nav><button class="header-icon" data-action="help" aria-label="玩法说明" title="玩法说明"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 0 1 4.8 1c0 1.6-2.4 1.8-2.4 3.5"/><circle class="icon-dot" cx="12" cy="17" r=".8"/></svg></button><button class="header-icon" data-action="atlas" aria-label="相遇图鉴" title="相遇图鉴"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/><circle cx="7.5" cy="9" r="1.5"/><path d="M5.5 14c0-2 4-2 4 0m6-6h3m-3 4h3"/></svg></button><button class="header-icon" data-action="journal" aria-label="旅程记录" title="旅程记录"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="m7 8 1 1 2-2m2 1h5m-10 5 1 1 2-2m2 1h5m-10 4h2m3 0h5"/></svg></button></div></header>`;}
function intro(){return header()+hub()}
function board(){return landscape(visualPosition||state,TILES,INNER,TILE_LABEL,rolling)}
function peoplePanel(){return `<section class="panel"><div class="panel-title"><h2>遇见的人</h2><span>${state.people.filter(p=>p.active).length} / 3 正在维护</span></div>${state.people.length?state.people.slice(peoplePage*2,peoplePage*2+2).map(p=>{const m=meta(p.id);return `<button class="person" data-person="${p.id}"><span class="avatar" style="background:${m.color}">${m.mark}</span><span class="person-main"><strong>${m.name}</strong><small>${m.role}</small></span>${hearts(p.hearts)}</button>`;}).join(''):'<p class="muted">秋天刚开始。下一次相遇，可能来自完全不同的领域。</p>'}${pager('people',peoplePage,state.people.length,2)}${Array.from({length:Math.max(0,3-state.people.length)},()=>'<div class="empty-person">＋ 为新的相遇留一个位置</div>').join('')}<p class="muted" style="font-size:12px;margin-top:12px">认识不等于承诺。零爱心的人也会留在通讯录。</p></section>`;}
function projectsPanel(){return `<section class="panel"><div class="panel-title"><h2>小合作</h2><span>不接也可以</span></div>${state.projects.length?state.projects.slice(projectPage,projectPage+1).map(p=>`<div class="project-row"><strong>${esc(p.title)}</strong><p>${p.status==='complete'?'已完成 · 作品已存入记录':p.status==='ended'?'已结束 · 关系保留':'一次试做 · 2 Energy / 1 时间 · 完成 +2 金币'}</p>${p.status==='active'?`<button class="secondary" data-action="work" data-id="${p.person}" ${state.energy<2||state.time<1||!['explore','ready'].includes(state.phase)?'disabled':''}>投入并完成</button> <button class="mini-button" data-action="end-confirm" data-id="${p.person}">结束</button>`:''}</div>`).join(''):'<p class="muted">一颗心后，点击人物就能打开小合作，不必等项目格。</p>'}${pager('project',projectPage,state.projects.length,1)}</section>`;}
function controls(){if(!rolling&&state.pending?.type==='welcome')return '<button class="primary" data-action="reopen">认识第一位伙伴 →</button>';if(rolling)return `<div class="control-copy"><strong>骰子落下，Maya 正在前进…</strong><p>位置按点数移动，时间只推进一个月。</p></div><button class="primary move rolling" disabled><span class="die">⚄</span>移动中</button>`;
 if(state.phase==='explore')return `<div class="control-copy"><strong>这个月，往哪里走？</strong><p>投骰寻找新的经历，也可以把余下时间留给恢复。</p></div><button class="secondary" data-action="rest-confirm">放慢这个月</button><button class="primary move" data-action="roll"><span class="die">⚄</span>投骰 5 天</button>`;
 if(state.phase==='ready')return `<div class="control-copy"><strong>${state.time?'还可以安排联系或小合作':'这个月的额外时间已经用完'}</strong><p>${state.time?`剩余 ${state.time} 个时间；也可以直接继续。`:'不用把所有可能性都塞进一个月。'}</p></div>${room(state)>=5?'<button class="secondary" data-action="recoverDay">休息 5 天</button><button class="primary move" data-action="roll">⚄ 投骰 5 天</button>':''}<button class="primary" data-action="next">${state.month===3?'查看秋天的记录':'进入下个月'}</button>`;
 return `<div class="control-copy"><strong>${state.phase==='main'?'先处理本月主线':'一件事情正在发生'}</strong><p>所有已知成本会在选择前显示。</p></div><button class="primary" data-action="reopen">${state.phase==='main'?'打开本月任务':'继续当前事件'}</button>`;}
function game(){upgradeStudios(state,job);if(state.studioOpen)return header()+studio(state,job);const mainNames=job?briefs:['选择一个观察方向','规划方向与收集灵感','分享初步探索成果'];return `${header()}<main class="shell game-shell"><section class="topline"><div><p class="season-label">${city} · 2027 · ${8+state.month}月 · ${esc(pathName())}<br>${clock(state)}</p><h1>Maya 的第一个秋天</h1></div><div class="stats"><div class="stat coins"><span>金币 · 探索预算</span><b>${state.coins}</b></div><div class="stat energy" style="--meter:${state.energy*12.5}%"><span>Energy · 精力</span><b>${state.energy}<small> / 8</small></b></div><div class="stat health" style="--meter:${state.health*10}%"><span>Health · 健康</span><b>${state.health}<small> / 10</small></b></div><div class="stat"><span>本月额外时间</span><b>${state.time}<small> / ${world?.time||2}</small></b></div></div></section><div class="layout"><section><div class="board-panel"><div class="board-caption"><div class="timeline-strip">${[1,2,3].map(m=>`<div class="month-chip ${m===state.month?'active':m<state.month?'finished':''}"><span>${m<state.month?'✓':m}</span>${8+m}月</div>`).join('')}</div></div><div class="board-stage">${board()}</div><div class="board-footer"><div class="legend">${['daily','meet','connect','rest','project','special','gate','exit'].map(t=>`<span class="legend-item">${medal(t)}${TILE_LABEL[t]}</span>`).join('')}</div><div class="controlbar board-actions">${controls()}</div></div></div><div class="board-status"><p class="latest" aria-live="polite">${rolling?'每一点，都是一步。':esc(state.log.at(-1)?.text||'')}</p><span class="save-status">${state.branch} · 自动保存</span></div></section><button class="manual" data-book aria-expanded="false">手册 ✎</button><aside class="sidebar"><button data-book>× 收起</button><section class="panel mission-panel">${taskLink(state)}<small>${esc(setting)}</small><div class="panel-title"><h2>本月主线</h2><span>${state.month} / 3</span></div><h3 class="mission-title">${mainNames[state.month-1]}</h3><p class="muted">${state.main[0]?TOPICS[state.main[0].id]:'选择你的第一个项目。'}</p><div class="steps">${[1,2,3].map(n=>`<span class="${state.main.some(m=>m.month===n)?'done':''}"></span>`).join('')}</div><p class="muted" style="font-size:12px">${state.appointment?'本季还有 1 次主动预约。点击人物使用。':'本季预约已用完，仍可在联络格发展关系。'}</p></section><div class="connections-panel"><nav class="side-tabs" aria-label="旅程面板">${[["people","人物"],["projects","合作"]].map(([id,label])=>`<button data-action="side-tab" data-id="${id}" aria-pressed="${(sideTab==='mission'?'people':sideTab)===id}">${label} · ${id==='people'?state.people.length:state.projects.length}</button>`).join('')} </nav><div class="side-content" data-view="${sideTab==='mission'?'people':sideTab}">${peoplePanel()}${projectsPanel()}</div></div></aside></div><p class="footer-note">虚构的三个月生活，不评价人生，也不预测未来。金币只用于额外选择，基本食宿已包含在设定中。</p></main>`;}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-compare]')
 if(!b)return
 if(b.disabled)return
 reportTab='overview'
 if(b.dataset.compare==='open')$('#app').innerHTML=header()+comparison()
 else render(false)
 $('#app').scrollTop=0
 window.scrollTo(0,0)
})
function report(s=state,archived=false){
 if(!archived&&reportTab==='overview')return header()+season(s)
 const work=s.works.find(w=>w.kind==='main');
 const tabs=[['overview','秋天概览'],['people','相遇与合作'],['timeline','逐月记录'],['branches','换一种选择']];
 let content='';
 if(reportTab==='overview')content=`<div class="overview-art"><img src="${reportArt(s,job)||art(job)}" alt="Maya 本局探索成果的场景插画"><span>探索仍在继续</span></div><section class="overview-copy"><p class="eyebrow">${esc(setting||city)}</p><h2>${esc(work?.title||'仍在探索')}</h2><p>${esc(work?.method||'')} · ${esc(work?.format||'未完成主线产出')}</p><p class="muted">${esc(question(3))}</p><div class="report-metrics"><div><b>${s.coins}</b><span>剩余金币</span></div><div><b>${s.energy}/8</b><span>精力</span></div><div><b>${s.health}/10</b><span>健康</span></div></div><div class="fact-row"><span>${s.people.length} 位联系人</span><span>主线 ${s.main.length}/3</span></div>${outcomes(s,job)}</section>`;
 if(reportTab==='people')content=`<section class="report-persons"><h2>遇见的人</h2>${s.people.slice(peoplePage*2,peoplePage*2+2).map(p=>`<div class="person"><span class="avatar" style="background:${meta(p.id).color}">${meta(p.id).mark}</span><span class="person-main"><strong>${meta(p.id).name}</strong><small>${meta(p.id).role}</small></span>${hearts(p.hearts)}</div>`).join('')||'<p>这个秋天没有保留新联系。</p>'}${pager('people',peoplePage,s.people.length,2)}</section><section class="report-projects"><h2>留下的合作</h2>${s.projects.slice(projectPage,projectPage+1).map(p=>`<div class="project-row"><strong>${esc(p.title)}</strong><p>${p.status==='complete'?'已完成 · 记入产出':p.status==='ended'?'已结束 · 保留联系':'进行中 · 试玩结束不代表失败'}</p></div>`).join('')||'<p class="muted">本局没有接受额外合作，主线探索同样被记录下来。</p>'}${pager('project',projectPage,s.projects.length,1)}</section>`;
 if(reportTab==='timeline'){
 const logs=s.log.filter(l=>l.month===reportMonth);const pages=Math.max(1,Math.ceil(logs.length/3));recordPage=Math.min(recordPage,pages-1);
 content=`<section class="record-view"><div class="month-tabs">${[1,2,3].map(m=>`<button class="secondary" data-action="report-month" data-id="${m}" aria-pressed="${reportMonth===m}">${m+8}月</button>`).join('')}</div><h2>${esc(s.main.find(x=>x.month===reportMonth)?.title||'本月记录')}</h2><div class="log-lines">${logs.slice(recordPage*3,recordPage*3+3).map(l=>`<p>${esc(l.text)}</p>`).join('')}</div><div class="pagination"><button class="plain" data-action="record-prev" ${recordPage===0?'disabled':''}>上一页</button><span>${recordPage+1} / ${pages}</span><button class="plain" data-action="record-next" ${recordPage===pages-1?'disabled':''}>下一页</button></div></section>`;
 }
 if(reportTab==='branches')content=`<section><h2>如果那时，换一种选择。</h2><p class="muted">从该月开始前重玩，原分支保留。同月骰子与抽取线索保持稳定，后续结果按新选择重新计算。</p>${!archived?`<div class="branch-row">${[1,2,3].map(m=>`<button class="secondary" data-action="rewind" data-id="${m}">回到 ${m+8}月</button>`).join('')}</div>`:'<p>返回当前旅程后，可以建立新分支。</p>'}</section><section><h2>保留的分支</h2>${archives.slice(archivePage*3,archivePage*3+3).map((a,i)=>`<div class="saved-report"><strong>${esc(a.branch)}</strong><button class="plain" data-action="archive" data-id="${archivePage*3+i}">查看</button></div>`).join('')||'<p class="muted">建立新分支时，当前完整记录会保存在这里。</p>'}${archives.length>3?`<div class="pagination"><button class="plain" data-action="archive-prev" ${archivePage===0?'disabled':''}>上一页</button><span>${archivePage+1}/${Math.ceil(archives.length/3)}</span><button class="plain" data-action="archive-next" ${(archivePage+1)*3>=archives.length?'disabled':''}>下一页</button></div>`:''}</section>`;
 return `${header()}<main class="report"><div class="report-heading"><div><p class="season-label">2027 · 9—11月 · ${esc(pathName())} · ${esc(s.branch)}</p><h1>这个秋天，你留下了什么。</h1></div>${archived?`<span class="tag">${archived?'已保存的分支':'三个月试玩完成'}</span>`:compareButton()}</div><nav class="report-tabs" aria-label="秋天报告">${tabs.map(([id,label])=>`<button data-action="report-tab" data-id="${id}" aria-pressed="${reportTab===id}">${label}</button>`).join('')}</nav><div class="report-body ${reportTab}">${content}</div><div class="report-actions"><button class="primary" data-action="${archived?'back-report':'new-confirm'}">${archived?'回到当前旅程':'重新开始一个秋天'}</button><button class="secondary" data-action="export">下载记录</button><p class="muted">未来仍然开放。</p></div></main>`;
}
function optionButtons(){return options(state).map(o=>`<button class="option" data-choice="${o.id}" ${canAfford(state,o)?'':'disabled'}><strong>${esc(o.title)}</strong><p>${esc(o.desc)}</p><span class="cost ${o.e+o.t+o.c===0?'free':''}">${[o.e?`${o.e} Energy`:'',o.t?`${o.t} 时间`:'',o.c?`${o.c} 金币`:''].filter(Boolean).join(' · ')||'无需额外资源'}${canAfford(state,o)?'':' · 当前资源不足'}</span></button>`).join('');}
function eventContent(){if(state.phase==='event'&&['welcome','meet'].includes(state.pending?.type)&&meta(state.pending.person))return encounterContent();let title,desc,eyebrow,portrait='';if(state.phase==='main'){
 title=job?briefs[state.month-1]:['从一个你在意的小问题开始。','先探索，你想做怎样的设计？','把这个秋天的发现留下来。'][state.month-1];
 desc=job?jobDesc+" (+1 金币)":['新生工作室的第一项任务：用设计回应一个校园里的小问题。三个月后，你会带着探索笔记参加一次小型分享。','这才是开学第二个月，还不急着做成熟作品集。先了解自己想在研究生期间探索什么：访谈、收集灵感，或者聚焦一个小问题。','第一次学期交流即将开始。把观察、草图与尚未解决的问题整理出来，这是一份探索记录，不是定稿作品集。'][state.month-1];eyebrow=`${8+state.month}月 · 主线任务`;
 if(world)desc=esc(question(state.month))+"<br>"+desc;}else{const p=state.pending;eyebrow=p.type==='welcome'?'迎新活动 · 随机相遇':`${state.lastDie?`骰子 ${state.lastDie} · `:''}${TILE_LABEL[p.type]||'相遇'}`;
 if(p.type==='welcome'||p.type==='meet'){const m=meta(p.person);title=m?`遇见 ${m.name}`:'一次熟悉的招呼';desc=m?`${m.role}。${m.bio}`:'这里都是已经认识的人，可以继续联络。';portrait=m?`<div class="portrait-large" style="background:${m.color}">${m.mark}</div>`:'';}
 else{const data={daily:['日常也有自己的节奏。','工作室外的阳光很好。你可以做一点小事，也可以保留余下时间。'],connect:['给认识的人，一点时间。','选择一位已经遇见的人。一次联络只点亮下一颗心，合作不会自动完成。'],deep:['把一次交流，聊得更深。','机会小径里的相遇也需要时间。选择一位联系人，推进下一颗心。'],rest:['这段空闲，怎么过？','休息有不同的样子。独处、朋友小聚、开放活动，都可以是你的选择。'],gate:['进入工作室？','离开后到达同色出口，从手册续做。比赛暂停期间截止日仍在靠近。'],project:['一个小合作，正在等人。','已建立联系的人物可以邀请你试做。接受不是完成，你可以稍后投入，也可以结束。'],opportunity:['一扇新的合作入口。','这是三个月试玩中的短合作。更大的长期项目会在完整版本出现。'],special:state.pending.variant===0?['没想到，抽奖中了。','活动的小奖金，给今天多了一种安排。']:['工具突然不配合了。','原本要用的设备临时坏了。不是所有意外都要靠花钱解决。']};[title,desc]=data[p.type]||data.daily;}}
 return `<div class="modal-head"><button class="close" data-action="close" aria-label="暂时收起弹窗">×</button><p class="eyebrow">${eyebrow}</p>${portrait}<h2 id="dialog-title">${title}</h2><p>${desc}</p></div><div class="options">${optionButtons()}</div><p class="modal-foot">${state.phase==='main'?'主线的基础时间已包含在日常安排中，额外消耗列在选项下。':'关闭弹窗不会替你选择，可在操作区重新打开。'}</p>`;
}
function showModal(html){const d=$('#modal');d.className='modal';d.innerHTML=html;if(!d.open)d.showModal();const el=d.querySelector('button:not([disabled])');el?.focus();}
function closeModal(){if($('#modal').open)$('#modal').close();extra=null;}
function discoveredPeople(){return new Set([state,...archives].flatMap(s=>[...(s.encounters||[]).map(p=>p.id),...s.people.map(p=>p.id)]));}
let atlasView='planned',atlasPage=0;
function atlas(){const seen=discoveredPeople(),planned=atlasView==='planned';const roster=ATLAS_ROSTER.slice(atlasPage*12,atlasPage*12+12);showModal(`<div class="modal-head"><button class="close" data-action="close" aria-label="关闭">×</button><p class="eyebrow">PEOPLE, ELSEWHERE</p><h2 id="dialog-title">相遇图鉴</h2><p>有些人与你同行，有些人只打个照面。不必遇见所有人。</p></div><nav class="atlas-tabs"><button class="plain" data-action="atlas-planned" aria-pressed="${planned}">正式人物 · 36</button><button class="plain" data-action="atlas-demo" aria-pressed="${!planned}">本次试玩 · 5</button></nav><p class="atlas-note">${planned?'原设计的36位人物。当前可查看姓名与职业，尚未接入本次试玩抽卡。':'本次试玩使用5位临时人物；已遇见记录保留，与正式36人名单分开。'}</p><div class="atlas-grid">${planned?roster.map(m=>`<article class="atlas-card planned-person"><span class="roster-initial" aria-hidden="true">${m.name.split(' ').map(n=>n[0]).join('')}</span><div class="atlas-caption"><strong>${m.name}</strong><small>${LOCALE==='en'?m.roleEn:m.role}</small><small class="roster-status">尚未开放</small></div></article>`).join(''):PEOPLE.map(m=>`<button class="atlas-card ${seen.has(m.id)?'is-seen':''}" data-action="atlas-person" data-id="${m.id}"><div class="atlas-image"><img src="assets/choices/contact-${m.id}.jpg" alt="" loading="lazy"><span>${seen.has(m.id)?'已遇见':'尚未相遇'}</span></div><div class="atlas-caption"><strong>${m.name}</strong><small>${m.role}</small></div></button>`).join('')}</div>${planned?`<nav class="atlas-pages"><button class="plain" data-action="atlas-prev" ${atlasPage===0?'disabled':''}>上一页</button><span>${atlasPage+1} / 3</span><button class="plain" data-action="atlas-next" ${atlasPage===2?'disabled':''}>下一页</button></nav>`:''}<div class="atlas-card possibility beyond-game"><span aria-hidden="true">?</span><div><strong>现实中的更多可能</strong><p>在这个虚拟游戏之外，你仍可能在现实世界中遇见其他人，获得更多机会。</p></div></div><p class="modal-foot">这不是需要集齐的清单，也不是你人生可能性的边界。</p>`);$('#modal').classList.add('atlas-modal');}
function atlasPerson(id){const m=meta(id);if(!m)return;const seen=discoveredPeople().has(id),p=state.people.find(p=>p.id===id);showModal(`<div class="modal-head"><button class="close" data-action="close" aria-label="关闭">×</button><p class="eyebrow">${seen?'已遇见':'尚未相遇'}</p><h2 id="dialog-title">${m.name}</h2><p>${m.role}</p></div><div class="atlas-detail"><img src="assets/choices/contact-${m.id}.jpg" alt="${m.name}"><p>${m.bio}</p><p class="muted">${p?'你们在这段旅程中保留了联系。':seen?'曾经相遇，也可以各自继续生活。':'也许在下一次偶遇里，你们会认识。'}</p>${p&&p.hearts>=1?`<p class="atlas-opportunity"><strong>已打开的合作</strong><br>${m.invite}</p>`:'<p class="muted">具体合作会在相遇、建立联系之后逐步打开。</p>'}<div class="atlas-actions"><button class="secondary" data-action="atlas">返回图鉴</button>${p?`<button class="primary" data-person="${id}">查看当前联系</button>`:''}</div></div>`);}
function encounterContent(){const m=meta(state.pending.person);if(!state.pending.revealed)return `<div class="modal-head"><button class="close" data-action="close" aria-label="暂时收起弹窗">×</button><p class="eyebrow">A CHANCE ENCOUNTER</p><h2 id="dialog-title">这次，会遇见谁？</h2><p>一张人物卡，一次意料之外的相遇。</p></div><div class="draw-stage"><button class="card-back" data-action="reveal-person" aria-label="翻开人物卡"><span class="card-motif" aria-hidden="true">✦</span><span>You, Elsewhere.</span><strong>翻开人物卡</strong></button></div><p class="modal-foot">人物随机出现，可能来自与你不同的领域。</p>`;
 return `<div class="encounter-front"><div class="modal-head"><button class="close" data-action="close" aria-label="暂时收起弹窗">×</button><p class="eyebrow">相遇已点亮 · ${8+state.month}月</p><h2 id="dialog-title">遇见 ${m.name}</h2><p>${m.role}</p></div><div class="encounter-profile"><img src="assets/choices/contact-${m.id}.jpg" alt="${m.name}"><div><p>${m.bio}</p><p class="muted">${state.pending.type==='welcome'?'你们在迎新活动里聊了起来。':'在活动间隙，你们开始了一段交谈。'}</p><span class="hearts" aria-label="三颗爱心仍为空">♡♡♡</span></div></div><div class="options">${optionButtons()}</div><p class="modal-foot">相遇会留在图鉴里。保留联系不点亮爱心，友好道别也不会抹去相遇。</p></div>`;
}
async function revealPerson(){if(revealing)return;revealing=true;try{state=act(state,{type:'reveal'});save();const card=$('.card-back');const short=mutedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;if(card&&!short)await card.animate([{transform:'rotateY(0)'},{transform:'rotateY(90deg)'}],{duration:250,easing:'ease-in',fill:'forwards'}).finished;showModal(eventContent());const front=$('.encounter-front');if(front&&!short)await front.animate([{opacity:0,transform:'rotateY(-18deg) scale(.97)'},{opacity:1,transform:'none'}],{duration:400,easing:'ease-out'}).finished;}finally{revealing=false;}}

function personModal(id){const p=state.people.find(x=>x.id===id),m=meta(id);if(!p)return;const available=['explore','ready'].includes(state.phase);const existing=state.projects.find(x=>x.person===id);showModal(`<div class="modal-head"><button class="close" data-action="close" aria-label="关闭">×</button><div class="portrait-large" style="background:${m.color}">${m.mark}</div><p class="eyebrow">${m.role}</p><h2 id="dialog-title">${m.name} ${hearts(p.hearts)}</h2><p>${m.bio}</p></div><div class="options"><button class="option" data-action="contact" data-id="${id}" ${!available||!state.appointment||p.hearts===3||state.energy<1||state.time<1||(!p.active&&state.people.filter(x=>x.active).length>=3)?'disabled':''}><strong>主动约一次交流</strong><p>${state.appointment?'使用本季唯一一次预约，点亮下一颗心。不占本月投骰机会。':'本季预约已使用。还可以在联络格继续发展关系。'}</p><span class="cost">1 Energy · 1 时间</span></button><button class="option" data-action="startProject" data-id="${id}" ${!available||p.hearts<1||existing?'disabled':''}><strong>${m.invite}</strong><p>${existing?'这项合作已经在你的项目记录中。':p.hearts<1?'先点亮一颗心，就能主动开始这项小合作。':'先接受，再决定什么时候投入。一次试做即可完成。'}</p><span class="cost">完成需 2 Energy · 1 时间；完成获得 2 金币</span></button></div><p class="modal-foot">试玩只提供每人一项短合作。三颗心不会自动增加报酬或完成项目。</p>`);}
function pager(kind,page,count,size){const pages=Math.ceil(count/size);return pages>1?`<div class="pagination compact"><button class="plain" data-action="${kind}-prev" ${page===0?'disabled':''}>上一页</button><span>${page+1}/${pages}</span><button class="plain" data-action="${kind}-next" ${page>=pages-1?'disabled':''}>下一页</button></div>`:'';}
function help(){const pages=[['每个月怎么过？','先选择本月主线，再点 GO。六面骰自动摇动，Maya 按点数逐格前进，抵达后才出现事件。每次选择后先看反馈，再点击继续。','两条路线各三个月，可在我的路线里切换。'],['精力、金币与关系','从十月起每月补充 1 精力、1 金币，额外时间取决于你的日程。精力上限 8，健康上限 10。基本食宿已包含在设定中，零金币不会出局。','遇见人物时爱心全空。联络每次点亮一颗；本季还可主动预约一次。一颗心后可以接小合作，再决定是否投入。'],['休息与工作室','投骰消耗 5 天。停在入口发现项目，从同色出口返回。手册续做后返回原格。','选择“放慢这个月”保留本月主线，恢复精力、跳过投骰，并用掉余下的额外时间。'],['保存与重新选择','进度保存在当前浏览器。结束后可以回到任一月份建立分支，原记录保留。同月骰子不重新随机，结果随选择重算。','人物、学校、项目均为虚构。插画为预先生成的场景图，情境由本地文本匹配和规则生成，不预测现实职业或健康结果。']];const item=pages[helpPage];showModal(`<div class="modal-head"><button class="close" data-action="close" aria-label="关闭">×</button><p class="eyebrow">HOW TO PLAY · ${helpPage+1} / ${pages.length}</p><h2 id="dialog-title">${item[0]}</h2></div><div class="help-content"><p>${item[1]}</p><p>${item[2]}</p><button class="secondary" data-action="motion">${mutedMotion?'开启':'减少'}移动动画</button>${pager('help',helpPage,pages.length,1)}</div>`);}
function journal(){const s=extra?.archive!==undefined?archives[extra.archive]:state;const pages=Math.max(1,Math.ceil(s.log.length/3));journalPage=Math.min(journalPage,pages-1);showModal(`<div class="modal-head"><button class="close" data-action="close" aria-label="关闭">×</button><p class="eyebrow">YOUR JOURNAL</p><h2 id="dialog-title">已经发生的事。</h2><p>${esc(s.branch)} · 你的选择会留在这里。</p></div><div class="help-content">${s.log.length?s.log.slice(journalPage*3,journalPage*3+3).map(l=>`<p><b>${8+l.month}月</b> · ${esc(l.text)}</p>`).join(''):'<p>旅程还没有开始。</p>'}${pager('journal',journalPage,s.log.length,3)}</div>`);}
function render(auto=true){if(!route){$('#app').innerHTML=intro();return;}$('#app').innerHTML=extra?.archive!==undefined?report(archives[extra.archive],true):!state.started?intro():state.phase==='report'?report():game();if(auto&&!state.studioOpen&&!rolling&&!(state.phase==="main"&&state.month===1&&!state.main.length)){if(feedback)showFeedback();else if(state.phase==='event'&&state.pending?.type!=='welcome')showModal(eventContent());}}
function makeFeedback(before,action,selected){
 const changes=[['energy','精力'],['coins','金币'],['health','健康'],['time','本月时间']].map(([key,label])=>({label,value:state[key]-before[key]})).filter(x=>x.value);
 const added=state.people.filter(p=>!before.people.some(x=>x.id===p.id));
 const related=state.people.find(p=>p.hearts>(before.people.find(x=>x.id===p.id)?.hearts||0));
 let title=selected?.title||({contact:'一次认真交流',startProject:'合作邀请已保留',work:'小合作完成了',endProject:'给这段合作画个句号',restMonth:'给自己留一点空白'}[action.type]||'这次选择，留下了什么');
 let text=state.log.slice(before.log.length).map(l=>l.text).join(' '),next='回到棋盘，按自己的节奏继续。',art='assets/campus.png';
 if(before.phase==='main'){
  art='assets/maya-studio-comic.png';
  const stories={
   waste:'Maya 开始留意校园里被丢弃和重复使用的物品，把观察记在笔记本里。一个研究问题有了起点，答案还没有出现。',
   sound:'Maya 用声音记录陌生的校园：脚步、树叶、工作室里的交谈。她先收集感受，再慢慢想这些素材能变成什么。',
   welcome:'Maya 把自己初来校园时的困惑写下来。她先从一个新生真正需要的小问题开始，不急着给所有人设计答案。',
   test:'Maya 听了两个人对这个方向的看法，把感兴趣的问题和暂时的疑问分开记下。她还没有制作作品集，而是在测试自己愿不愿意继续研究这个主题。',
   polish:'Maya 把参考图片、材料样本和几张草图放进灵感集。开学第二个月，她决定先规划未来作品集的方向，看看自己想在研究生期间探索什么。',
   reduce:'Maya 收起了暂时无暇兼顾的想法，只留下一个最想弄明白的问题。范围变小了，但其他方向仍然可以在以后重新打开。',
   digital:'Maya 把这个秋天的观察与灵感整理成数字记录，留下初步尝试和未解决的问题。这是一份可以继续修改的探索成果。',
   print:'Maya 把草图、参考和材料样本整理在一块展板上。展示的是这段探索的过程，还不是成熟的作品集。',
   small:'Maya 用现有笔记做了一次小分享：一个发现、一次尝试，还有一个没想清楚的问题。第一学期不必回答所有问题。'
  };if(job)art="/Manda/you-elsewhere/assets/work"+before.month+".jpg";text=job?selected.desc:stories[action.id];next=before.month===1?'接下来，在迎新活动里遇见一位新朋友。':'接下来可以投骰探索，也可以安排联系、合作或休息。';
 }else if(action.type==='work'){art='assets/maya-studio-comic.png';text=`Maya 完成了「${meta(action.id).invite}」的一次小试做。${meta(action.id).name} 留下消息：“${meta(action.id).message}”`;}
 else if(action.type==='startProject'){art='assets/maya-studio-comic.png';text=`Maya 保留了「${meta(action.id).invite}」的邀请。现在还没有完成项目，也没有获得报酬。`;next='在「合作」面板投入 2 精力、1 时间，即可完成这次短合作。';}
 else if(['project','opportunity'].includes(before.pending?.type)&&action.id==='prepare'){art='assets/maya-studio-comic.png';text='Maya 暂时没有接新项目。她翻看已有观察和灵感，把下一步想探索的问题整理出来，恢复了一点精力。';}
 else if(action.type==='contact'||related){text=`Maya 和 ${meta(related?.id||action.id).name} 留出时间认真聊了一次。关系推进一颗心，合作仍然需要另外决定和投入。`;next='可以点击人物查看小合作，也可以保留本月余下时间。';}

 if(added.length)next=`${added.map(p=>meta(p.id).name).join('、')} 已加入人物面板，三颗爱心仍为空。`;
 art=choiceArt(before,action);
 return {title,text,next,art,changes,heart:related?`${meta(related.id).name} · ${'♥'.repeat(related.hearts)}${'♡'.repeat(3-related.hearts)}`:null};
}
function showFeedback(){showModal(`<div class="feedback-layout"><div class="feedback-art"><img src="${feedback.art}${feedback.art.includes('?')?'&':'?'}v=10" width="1536" height="1024" alt="${esc(feedback.title)}：Maya 的选择结果插画"><span>这一刻 · ${8+state.month}月</span></div><div class="feedback-copy"><p class="eyebrow">CHOICE, THEN A LITTLE CHANGE</p><h2 id="dialog-title">${esc(feedback.title)}</h2><p>${esc(feedback.text)}</p><div class="feedback-deltas">${feedback.changes.map(c=>`<span class="${c.value>0?'gain':'spent'}">${c.label} ${c.value>0?'+':''}${c.value}</span>`).join('')||'<span>资源没有变化</span>'}${feedback.heart?`<span>${feedback.heart}</span>`:''}</div><p class="next-hint">${esc(feedback.next)}</p><button class="primary" data-action="feedback-next">继续旅程</button></div></div>`);$('#modal').classList.add('feedback-modal');}
function run(action){if(rolling||feedback)return;try{const before=copy(state),selected=action.type==='choose'?options(state).find(o=>o.id===action.id):null;state=act(state,action);if(state.phase==='report')reportTab='overview';if(before.phase!=='main'&&!state.studioOpen&&!['start','next','recoverDay'].includes(action.type))feedback=makeFeedback(before,action,selected);save();closeModal();render();}catch(e){toast(e.message);}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function rollAndMove(){
 if(rolling||feedback||!['explore','ready'].includes(state.phase)||room(state)<5)return;
 const before=copy(state);rolling=true;visualPosition={ring:before.ring,pos:before.pos};
 try{
  state=act(state,{type:'roll'});save();closeModal();render(false);
  const short=mutedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage=$('.board-stage');const overlay=document.createElement('div');overlay.className='dice-overlay';overlay.setAttribute('role','status');
  overlay.innerHTML=`<div class="dice-scene"><div class="dice-cube">${[1,2,3,4,5,6].map(n=>`<div class="dice-face face-${n}" aria-hidden="true">${[1,2,3,4,5,6,7,8,9].map(i=>`<i class="${{1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]}[n].includes(i)?'pip':''}"></i>`).join('')}</div>`).join('')}</div></div><strong class="dice-result">六面骰正在摇动…</strong>`;
  stage.append(overlay);const cube=overlay.querySelector('.dice-cube');
  const rotations={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]},[rx,ry]=rotations[state.lastDie];
  const motion=cube.animate([{transform:'rotateX(0deg) rotateY(0deg) rotateZ(0deg)'},{transform:'rotateX(220deg) rotateY(310deg) rotateZ(16deg)',offset:.45},{transform:`rotateX(${720+rx}deg) rotateY(${720+ry}deg) rotateZ(0deg)`}],{duration:short?80:1150,easing:'cubic-bezier(.2,.5,.3,1)',fill:'forwards'});
  await motion.finished;overlay.querySelector('.dice-result').textContent=`投出 ${state.lastDie} · 前进 ${state.lastDie} 格`;await wait(short?150:600);overlay.remove();
  const pawn=$('.pawn');pawn.style.transition='none';const path=movementPath(before,state.lastDie);
  for(let i=0;i<path.length;i++){
   const from=pos(visualPosition.pos,visualPosition.ring==='inner'),to=pos(path[i].pos,path[i].ring==='inner');
   $('.control-copy strong').textContent=`Maya 正在前进 · ${i+1} / ${path.length} 格`;
   pawn.dataset.movingStep=String(i+1);
   follow(...to);const step=pawn.animate([{transform:`translate(${from[0]}px,${from[1]-37}px)`},{transform:`translate(${(from[0]+to[0])/2}px,${(from[1]+to[1])/2-48}px)`,offset:.5},{transform:`translate(${to[0]}px,${to[1]-37}px)`}],{duration:short?65:380,easing:'ease-in-out'});
   await step.finished;pawn.setAttribute('transform',`translate(${to[0]} ${to[1]-37})`);visualPosition=path[i];await wait(short?15:100);
  }
  await wait(short?50:300);
 }catch(err){toast(err.message);}finally{rolling=false;visualPosition=null;render();if(state.phase==='ready'&&TILES[state.pos]==='daily')hint('◆  金币 +1');}
}
function confirmBox(title,desc,action,id){showModal(`<div class="modal-head"><button class="close" data-action="close" aria-label="关闭">×</button><h2 id="dialog-title">${title}</h2><p>${desc}</p></div><div class="options"><button class="primary" data-action="${action}" ${id?`data-id="${id}"`:''}>确认</button><button class="secondary" data-action="close">返回</button></div>`);}
document.addEventListener('click',async e=>{
 const language=e.target.closest('.language-switch a');
 if(language&&!route)return;if(language){if(rolling||revealing){e.preventDefault();return;}save();return;}
 const b=e.target.closest('button,[data-tile]');if(!b||b.disabled||rolling||revealing)return;
 if(feedback){if(b.dataset.action==='feedback-next'){feedback=null;save();closeModal();render();}return;}
 if(b.dataset.tile==='exit')return hint('工作室返回点');if(b.dataset.tile){
 const id=b.dataset.tile
 hint(id==='daily'?'◆  落地自动获得 1 金币':TILE_LABEL[id]+' · 停在此格才触发')
 return
 }
 if(b.dataset.studio){
 
 if(state.phase==='event'){showModal(eventContent());return}
 const oldDay=day(state),inside=state.studioOpen
 stepStudio(state,b.dataset.studio||'open',job)
 const delta=day(state)-oldDay
 if(delta>0&&matchMedia('(prefers-reduced-motion:no-preference)').matches){
 const fx=document.createElement('output');fx.className='dayFlip';document.body.append(fx)
 let start=performance.now()
 const count=now=>{const u=Math.min(1,(now-start)/720)
 fx.textContent='+'+Math.max(1,Math.round(u*delta))+' 天'
 if(u<1)requestAnimationFrame(count);else setTimeout(()=>fx.remove(),220)}
 requestAnimationFrame(count)
 }
 if(inside&&!state.studioOpen&&state.phase==='explore'&&!room(state))state.phase='ready'
 save();render(false);window.scrollTo(0,0);return
 }
 if(b.dataset.choice){run({type:'choose',id:b.dataset.choice});return;}
 if(b.dataset.person){personModal(b.dataset.person);return;}

 const a=b.dataset.action,id=b.dataset.id;
 if(['people-prev','people-next'].includes(a)){peoplePage+=a.endsWith('next')?1:-1;return render(false);}
 if(['project-prev','project-next'].includes(a)){projectPage+=a.endsWith('next')?1:-1;return render(false);}
 if(['help-prev','help-next'].includes(a)){helpPage+=a.endsWith('next')?1:-1;return help();}
 if(['journal-prev','journal-next'].includes(a)){journalPage+=a.endsWith('next')?1:-1;return journal();}
 if(a==='side-tab'){sideTab=id;return render(false);}
 if(a==='report-tab'){reportTab=id;recordPage=0;return render(false);}
 if(a==='report-month'){reportMonth=Number(id);recordPage=0;return render(false);}
 if(a==='record-next'||a==='record-prev'){recordPage+=a==='record-next'?1:-1;return render(false);}
 if(a==='archive-next'||a==='archive-prev'){archivePage+=a==='archive-next'?1:-1;return render(false);}
 if(a==='atlas-planned'){atlasView='planned';atlasPage=0;return atlas();}if(a==='atlas-demo'){atlasView='demo';return atlas();}if(a==='atlas-prev'){atlasPage=Math.max(0,atlasPage-1);return atlas();}if(a==='atlas-next'){atlasPage=Math.min(2,atlasPage+1);return atlas();}if(a==='atlas')return atlas();if(a==='atlas-person')return atlasPerson(id);if(a==='reveal-person')return revealPerson();
 if(a==='help')return help();if(a==='journal')return journal();if(a==='close')return closeModal();if(a==='reopen')return showModal(eventContent());
 if(a==='motion'){mutedMotion=!mutedMotion;save();return help();}
 if(a==='recoverDay')return run({type:'recoverDay'});if(a==='roll')return rollAndMove();
 if(a==='rest-confirm')return confirmBox('把余下月份留给恢复？','本月主线选择保留。恢复 2 Energy 与最多1点健康，不投骰，余下时间归零。','restMonth');
 if(a==='end-confirm')return confirmBox('结束这项小合作？','尚未获得的作品与报酬不会发放。人物仍留在通讯录，爱心不减少。','endProject',id);
 if(a==='new-confirm')return confirmBox('重新开始一个秋天？','当前完成的记录会保留在本浏览器，新的旅程会重新随机人物与骰子。','new');
 if(a==='new'){archives.push(copy(state));state=act(fresh(crypto.getRandomValues(new Uint32Array(1))[0]),{type:'start'});extra=null;peoplePage=0;projectPage=0;reportTab='overview';save();closeModal();render();window.scrollTo(0,0);return;}
 if(a==='rewind'){try{archives.push(copy(state));state=rewind(state,Number(id));peoplePage=0;projectPage=0;reportTab='overview';save();closeModal();render();window.scrollTo(0,0);}catch(e){toast(e.message);}return;}
 if(a==='archive'){reportTab='overview';peoplePage=0;projectPage=0;extra={archive:Number(id)};closeModal();extra={archive:Number(id)};render(false);window.scrollTo(0,0);return;}
 if(a==='back-report'){extra=null;peoplePage=0;projectPage=0;render();return;}
 if(a==='export'){const s=extra?.archive!==undefined?archives[extra.archive]:state;const text=`You, Elsewhere · Maya的第一个秋天\n${s.branch}\n金币 ${s.coins} / Energy ${s.energy}/8 / Health ${s.health}/10\n\n`+s.log.map(l=>`${8+l.month}月：${l.text}`).join('\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='Maya的秋天记录.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 if(['start','next','restMonth','contact','startProject','work','endProject'].includes(a))run({type:a,id});
});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-tile]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
$('#modal').addEventListener('cancel',e=>{if(feedback||revealing)e.preventDefault();});
if(job)document.body.classList.add('workpath');
if(route&&!state.started)run({type:'start'});else render();
