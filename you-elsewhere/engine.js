import {day,room,spend,offer,enter,details,t} from './season.js'
import {world,setting,personalize} from './worlds.js?v=49';import {spaces,exit} from './map.js?v=49';
import {job,tasks} from './paths.js?v=49';
export const PEOPLE = [
 {id:'alex',name:'Alex',role:'新能源项目协调者',color:'#cf773e',mark:'A',bio:'正在把能源数据变成社区居民能看懂的信息。技术不是他唯一关心的事，沟通同样重要。',invite:'社区能源说明图',message:'那张图终于让大家愿意停下来问问题了。谢谢你。'},
 {id:'noah',name:'Noah',role:'社区花园组织者',color:'#65824e',mark:'N',bio:'负责街区花园与志愿者活动，希望第一次来的人也能自在参与。',invite:'花园新手指引',message:'这周来了三位新志愿者，大家直接拿着你的指引开始了。'},
 {id:'june',name:'June',role:'材料研究者',color:'#8170aa',mark:'J',bio:'研究可重复使用的材料，想邀请设计学生一起探索实验室之外的用途。',invite:'材料体验小卡',message:'你的卡片让实验室的讨论有了新的切入点。'},
 {id:'leah',name:'Leah',role:'独立音乐制作人',color:'#b8647b',mark:'L',bio:'正在筹备一场小型声音展，对地图、空间和视觉叙事很感兴趣。',invite:'声音散步地图',message:'有人照着地图听完了整条街的声音。这个体验很特别。'},
 {id:'sam',name:'Sam',role:'食品创业者',color:'#458b98',mark:'S',bio:'试做一种减少包装的小型食品服务，正在寻找更容易理解的使用说明。',invite:'循环包装说明卡',message:'这次大家终于知道盒子应该怎么归还了。'}
];
export const TILES=spaces;
export const INNER=world?['deep','opportunity','special']:['opportunity','deep','special','opportunity'];
export const TILE_LABEL={health:t('Health','健康'),start:t('Start','起点'),exit:'工作室出口',daily:'金币',meet:'偶遇',connect:'联络',rest:'休息',project:'项目',gate:'工作室',special:'奇遇',opportunity:'新机会',deep:'深入联络'};
export const TOPICS=job?Object.fromEntries(tasks.map(o=>[o.id,o.title])):{waste:'循环校园',sound:'听见校园',welcome:'初来这里'};
export const METHODS=job?Object.fromEntries(tasks.map(o=>[o.id,o.title])):{test:'访谈与方向探索',polish:'收集视觉灵感',reduce:'聚焦一个问题'};
export const FORMATS=job?Object.fromEntries(tasks.map(o=>[o.id,o.title])):{digital:'数字灵感集',print:'探索过程展板',small:'初步发现分享'};
export function random(seed,key,max){let h=seed>>>0;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>16;return (h>>>0)%max;}
export function fresh(seed){return {v:1,seed,started:false,month:0,phase:'intro',energy:4,health:10,coins:3,time:2,pos:0,ring:'outer',people:[],encounters:[],projects:[],works:[],log:[],snapshots:[],appointment:true,main:[],pending:null,moved:false,branch:'原始旅程',lastDie:null};}
export const copy=x=>JSON.parse(JSON.stringify(x));
function note(s,text){s.log.push({month:s.month,text});}
function gain(s,e=0,c=0,h=0){s.energy=Math.min(8,s.energy+e);s.coins=Math.max(0,s.coins+c);s.health=Math.min(10,s.health+h);}
function cost(s,e=0,t=0,c=0){if(s.energy<e||s.time<t||s.coins<c)throw Error('当前资源不足，请选择另一种安排。');s.energy-=e;s.time-=t;s.coins-=c;}
function person(s,id){return s.people.find(p=>p.id===id);}
function newPerson(s,key){const pool=PEOPLE.filter(p=>!person(s,p.id));return pool.length?pool[random(s.seed,key,pool.length)].id:null;}
function discover(s,id){if(!id)return;s.encounters??=[];if(!s.encounters.some(p=>p.id===id))s.encounters.push({id,month:s.month});}
function meet(s,id){discover(s,id);if(id&&!person(s,id)){s.people.push({id,hearts:0,active:false});note(s,`认识了 ${PEOPLE.find(p=>p.id===id).name}，关系从三颗空心开始。`);}}
function connect(s,id){const p=person(s,id);if(!p)throw Error('还没有认识这个人。');if(p.hearts===3)throw Error('已经是稳定伙伴，可以打开合作项目。');if(!p.active&&s.people.filter(p=>p.active).length>=3)throw Error('三个月试玩最多维护三人；其他人保留在通讯录。');cost(s,1,1);p.active=true;p.hearts++;note(s,`与 ${PEOPLE.find(x=>x.id===id).name} 联络，关系变为 ${p.hearts} 颗心。`);}
function beginMonth(s){s.month++;s.phase='main';s.pending=null;s.time=2;s.moved=false;s.lastDie=null;gain(s,1,1);personalize(s);if(world&&s.month===1)note(s,setting);else note(s,'月初：日常消耗已扣除，净补充 1 Energy、1 金币。');const snapshot=copy({...s,snapshots:[]});s.snapshots.push(snapshot);}
export function options(s){
 if(job&&s.phase==='main')return tasks.slice(3*s.month-3,3*s.month);
 if(s.phase==='main')return s.month===1?[
  {id:'waste',title:'观察校园里的浪费',desc:'把可重复使用的物品与地点连起来。',e:1,t:0,c:0},
  {id:'sound',title:'收集校园的声音',desc:'把陌生的校园变成可以聆听的地图。',e:1,t:0,c:0},
  {id:'welcome',title:'给新生做一份指引',desc:'从自己刚到这里的困惑开始。',e:0,t:0,c:0}
 ]:s.month===2?[
  {id:'test',title:'找两个人聊聊设计方向',desc:'用访谈检验自己的好奇心，记下研究生期间想继续探索的问题。',e:2,t:0,c:0},
  {id:'polish',title:'整理一份视觉灵感集',desc:'收集参考、材料与草图，规划未来作品集的方向，暂不制作成熟作品集。',e:1,t:0,c:2},
  {id:'reduce',title:'先聚焦一个感兴趣的问题',desc:'从观察笔记里选一个小问题，允许其他方向暂时悬而未决。',e:0,t:0,c:0}
 ]:[
  {id:'digital',title:'整理成数字灵感集',desc:'汇集这学期的观察、参考和初步尝试，形成可以继续修改的探索记录。',e:2,t:0,c:0},
  {id:'print',title:'制作探索过程展板',desc:'把草图与材料样本带到期末交流，呈现问题和尝试，而非成熟作品。',e:1,t:0,c:2},
  {id:'small',title:'做一次小型分享',desc:'用现有笔记与草稿，分享一个发现和一个还未解决的问题。',e:0,t:0,c:0}
 ];
 const type=s.pending?.type;
 if(type==='welcome'||type==='meet')return [{id:'keep',title:'保留联系',desc:'加入通讯录，三颗心仍为空。',e:0,t:0,c:0},{id:'pass',title:'友好道别',desc:'这次先专注自己的事情。',e:0,t:0,c:0}];
 if(type==='connect'||type==='deep')return [...s.people.filter(p=>p.hearts<3&& (p.active||s.people.filter(x=>x.active).length<3)).map(p=>({id:p.id,title:`联系 ${PEOPLE.find(x=>x.id===p.id).name}`,desc:`${'♥'.repeat(p.hearts)}${'♡'.repeat(3-p.hearts)} · 本次点亮下一颗心`,e:1,t:1,c:0})),{id:'skip',title:'先整理自己的想法',desc:'不推进关系，恢复 1 Energy。',e:0,t:0,c:0}];
 if(type==='rest')return [{id:'quiet',title:'独处，慢下来',desc:'恢复 2 Energy，花 1 个时间。',e:0,t:1,c:0},{id:'friends',title:'和熟人轻松小聚',desc:'恢复 1 Energy，收到一段日常消息，不自动增加爱心。',e:0,t:1,c:0},{id:'party',title:'去一场开放活动',desc:'花 1 Energy、1 时间，随机认识一位跨行业人物。',e:1,t:1,c:0},{id:'skip',title:'留一点空白',desc:'不花资源，继续自己的安排。',e:0,t:0,c:0}];
 if(type==='gate')return [...(s.pending.offer?[{id:'enter',title:details(s.pending.offer),desc:t('Enter · Save and leave via the matching OUT.','进入 · 可保存并从同色出口返回。'),e:0,t:0,c:0}]:[]),{id:'stay',title:'留在室外',desc:'继续走主路。',e:0,t:0,c:0}];
 if(type==='project'||type==='opportunity')return [...s.people.filter(p=>p.hearts>=1&&!s.projects.some(x=>x.person===p.id)).map(p=>({id:p.id,title:PEOPLE.find(x=>x.id===p.id).invite,desc:'先保留合作。需要 1 时间、2 Energy 完成一次试做，完成获得 2 金币。',e:0,t:0,c:0})),{id:'prepare',title:'整理灵感与探索笔记',desc:'暂不接新项目，恢复 1 Energy。',e:0,t:0,c:0}];
 if(job&&type==='daily')return [{id:'task',title:'帮同事评审样稿',desc:'获得 2 金币。',e:1,t:1,c:0},{id:'walk',title:'午饭后散步',desc:'恢复 1 精力。',e:0,t:1,c:0},{id:'skip',title:'留出下午',desc:'',e:0,t:0,c:0}];
 if(type==='special')return s.pending.variant===0?[{id:'save',title:'把意外的小奖金存下来',desc:'活动抽奖中了，获得 2 金币。',e:0,t:0,c:0},{id:'treat',title:'用奖金和自己好好过一晚',desc:'不增加金币，恢复 2 Energy。',e:0,t:0,c:0}]:[{id:'borrow',title:'借用工作室的设备',desc:'自己的工具临时坏了，花 1 时间解决。',e:0,t:1,c:0},{id:'repair',title:'花钱修好',desc:'支付 1 金币，保留时间。',e:0,t:0,c:1},{id:'adapt',title:'换一种不需要工具的做法',desc:'花 1 Energy，调整原本的计划。',e:1,t:0,c:0},{id:'defer',title:'先暂停这件小事',desc:'本月不处理，不影响已完成的主线。',e:0,t:0,c:0}];
 return [{id:'task',title:'帮工作室整理展览资料',desc:'花 1 时间、1 Energy，获得 2 金币。',e:1,t:1,c:0},{id:'walk',title:'沿着校园散步',desc:'花 1 时间，恢复 1 Energy。',e:0,t:1,c:0},{id:'skip',title:'保留余下时间',desc:'把空间留给联系或合作。',e:0,t:0,c:0}];
}
export function canAfford(s,o){return s.energy>=o.e&&s.time>=o.t&&s.coins>=o.c;}
export function movementPath(s,die){
 if(!Number.isInteger(die)||die<1||die>6)throw Error('需要一枚六面骰。');
 let {ring,pos}=s;const path=[];
 for(let i=0;i<die;i++){if(ring==='inner'){pos++;if(pos>=INNER.length){ring='outer';pos=world?exit:6;}}else pos=(pos+1)%TILES.length;path.push({ring,pos});}
 return path;
}
export function act(input,action){const s=copy(input);const {type,id}=action;
 if(type==='start'){if(s.started)throw Error('旅程已经开始。');s.started=true;beginMonth(s);}
 else if(type==='reveal'){if(s.phase!=='event'||!['welcome','meet'].includes(s.pending?.type)||!s.pending.person)throw Error('当前没有待翻开的人物卡。');s.pending.revealed=true;discover(s,s.pending.person);}
 else if(type==='choose'){
  if(!['main','event'].includes(s.phase))throw Error('这个选择已经处理。');
  const o=options(s).find(x=>x.id===id);if(!o)throw Error('请选择当前可用的选项。');cost(s,o.e,o.t,o.c);
  if(s.phase==='main'){
   if(job)gain(s,0,1);s.main.push({month:s.month,id,title:o.title});note(s,`主线：${o.title}。`);
   if(s.month===3){s.works.push({kind:'main',briefId:s.main[0].id,title:TOPICS[s.main[0].id],format:FORMATS[id],method:METHODS[s.main[1].id]});job?note(s,o.title):note(s,'整理了第一份学期探索成果，仍可继续调整方向。');}
   if(s.month===1){s.phase='event';s.pending={type:'welcome',person:world?.contact||newPerson(s,'welcome')};}else{s.phase='explore';s.pending=null;}
  }else{
   const p=s.pending;
   if(['welcome','meet'].includes(p.type))discover(s,p.person);
   if(['welcome','meet'].includes(p.type)&&id==='keep')meet(s,p.person);
   if(['connect','deep'].includes(p.type)){if(id==='skip'){gain(s,1);note(s,'整理自己的想法，恢复 1 Energy，不推进关系。');}else{ // 选项已扣成本，这里只处理关系。
     const c=person(s,id);c.active=true;c.hearts++;note(s,`与 ${PEOPLE.find(x=>x.id===id).name} 联络，关系变为 ${c.hearts} 颗心。`);
   }}
   if(p.type==='rest'){if(id==='quiet')gain(s,2);if(id==='friends'){gain(s,1);note(s,'和熟人聊了聊最近的生活，不需要产出也很好。');}if(id==='party')meet(s,newPerson(s,`party-${s.month}`));}
   if(p.type==='gate'&&id==='enter'){enter(s,p.offer)};
   if(['project','opportunity'].includes(p.type)){if(id==='prepare')gain(s,1);else{s.projects.push({person:id,title:PEOPLE.find(x=>x.id===id).invite,status:'active'});note(s,`保留合作：${PEOPLE.find(x=>x.id===id).invite}。`);}}
   if(p.type==='special'){if(p.variant===0){if(id==='save')gain(s,0,2);else gain(s,2);}note(s,`奇遇：${o.title}。`);}
   if(p.type==='daily'){if(id==='task')gain(s,0,2);if(id==='walk')gain(s,1);}
   if(!['connect','deep','special'].includes(p.type))note(s,o.title+'。');
   if(world&&s.ring==='inner'&&s.energy===0){s.ring='outer';s.pos=exit;note(s,'精力用尽，返回日常路线。')}s.phase=p.type==='welcome'?'explore':'ready';s.pending=null;
  }
 }
 else if(type==='roll'){
  if(!['explore','ready'].includes(s.phase)||room(s)<5||s.studioOpen)throw Error('本月已经选择主要行动。');
  spend(s,5);const die=random(s.seed,`dice-${day(s)}`,6)+1;s.lastDie=die;s.moved=true;
  const steps=movementPath(s,die);const end=steps.at(-1);if(s.ring==='inner'&&end.ring==='outer'){meet(s,newPerson(s,`exit-${s.month}`));note(s,'走出机会小径，保留一位新联系。');}s.ring=end.ring;s.pos=end.pos;
  const tile=s.ring==='inner'?INNER[s.pos]:TILES[s.pos];
  if(tile==='health'){gain(s,1,0,1);note(s,t('A quiet day · Energy and health restored','放松一天，恢复精力与健康'))} if(['start','exit','health'].includes(tile)){s.phase='ready';s.pending=null;return s}
  if(tile==='daily'){gain(s,0,1);s.phase='ready';s.pending=null;note(s,'拾取金币 · +1');return s}
  s.pending={type:tile,offer:tile==='gate'?offer(s,job,random(s.seed,'studio-'+day(s),600)):null,person:tile==='meet'?newPerson(s,`meet-${s.month}`):null,variant:random(s.seed,`event-${s.month}`,2)};s.phase='event';note(s,`投出 ${die}，落到${TILE_LABEL[tile]}格。`);
 }
 else if(type==='recoverDay'&&['ready','explore'].includes(s.phase)&&room(s)>=5&&!s.studioOpen){spend(s,5);gain(s,2,0,1);s.phase='ready';note(s,t('Rested for five days','休息五天'))}
 else if(type==='restMonth'){spend(s,room(s));if(s.phase!=='explore')throw Error('本月主要行动已安排。');gain(s,2,0,1);s.time=0;s.moved=true;s.phase='ready';note(s,'完成主线后，余下月份留给恢复；不投骰，也不再安排额外合作。');}
 else if(type==='contact'){
  if(!['explore','ready'].includes(s.phase)||!s.appointment)throw Error('本季预约已使用，或请先处理当前事件。');connect(s,id);s.appointment=false;note(s,'使用本季唯一一次预约，不占投骰机会。');
 }
 else if(type==='startProject'){
  if(!['explore','ready'].includes(s.phase))throw Error('请先处理当前事件。');const p=person(s,id);if(!p||p.hearts<1)throw Error('先建立一颗心的联系。');if(s.projects.some(x=>x.person===id))throw Error('这份合作已经记录。');s.projects.push({person:id,title:PEOPLE.find(x=>x.id===id).invite,status:'active'});note(s,'接受小合作：'+PEOPLE.find(x=>x.id===id).invite+'。');
 }
 else if(type==='work'){
  if(!['explore','ready'].includes(s.phase))throw Error('请先处理当前事件。');const p=s.projects.find(x=>x.person===id&&x.status==='active');if(!p)throw Error('没有待完成的合作。');cost(s,2,1);p.status='complete';gain(s,0,2);s.works.push({kind:'side',title:p.title,format:'跨领域试做',person:id});note(s,`完成 ${p.title}，获得 2 金币。${PEOPLE.find(x=>x.id===id).message}`);
 }
 else if(type==='endProject'){
  if(!['explore','ready'].includes(s.phase))throw Error('请先处理当前事件。');const p=s.projects.find(x=>x.person===id&&x.status==='active');if(!p)throw Error('没有进行中的合作。');p.status='ended';note(s,'结束合作：'+p.title+'。保留联系，不扣爱心。');
 }
 else if(type==='next'){spend(s,room(s));s.freeLeft??={};s.freeLeft[s.month]=s.time;if(s.phase!=='ready')throw Error('先完成本月事件。');if(s.month===3){s.phase='report';note(s,'前三个月试玩结束，后续生活仍然开放。');}else beginMonth(s);}
 else throw Error('未知操作。');
 if(s.energy<0||s.energy>8||s.time<0||s.time>2||s.coins<0||s.health<0||s.health>10)throw Error('资源校验失败。');
 return s;
}
export function rewind(s,month){if(s.phase!=='report')throw Error('试玩结束后可以建立分支。');const snap=s.snapshots.find(x=>x.month===month);if(!snap)throw Error('找不到该月份。');return {...copy(snap),branch:`从${month+8}月分支`,snapshots:copy(s.snapshots.filter(x=>x.month<=month))};}
