import {day,room,spend,offer,enter,details,t} from '../season.js'
import {world,setting,personalize} from '../worlds.js?v=49';import {spaces,exit} from '../map.js?v=49';
import {job,tasks} from '../paths.js?v=49';
export const PEOPLE = [
 {id:'alex',name:'Alex',role:'Renewable energy coordinator',color:'#cf773e',mark:'A',bio:'He turns energy data into information residents can understand. Communication matters to him as much as technology.',invite:'Community energy guide',message:'Your guide got people to stop and ask questions. Thank you.'},
 {id:'noah',name:'Noah',role:'Community garden organizer',color:'#65824e',mark:'N',bio:'He runs a neighborhood garden and volunteer events, helping newcomers feel welcome.',invite:'Garden starter guide',message:'Three new volunteers joined this week and got started with your guide.'},
 {id:'june',name:'June',role:'Materials researcher',color:'#8170aa',mark:'J',bio:'She studies reusable materials and invites design students to explore uses beyond the lab.',invite:'Material discovery cards',message:'Your cards gave our lab discussions a fresh starting point.'},
 {id:'leah',name:'Leah',role:'Independent music producer',color:'#b8647b',mark:'L',bio:'She is preparing a small sound exhibition and is interested in maps, spaces, and visual storytelling.',invite:'Sound walk map',message:'Someone followed the map and listened to the whole street. It was a special experience.'},
 {id:'sam',name:'Sam',role:'Food entrepreneur',color:'#458b98',mark:'S',bio:'He is testing a low-packaging food service and looking for clearer instructions.',invite:'Reusable packaging guide',message:'People finally know how to return the containers.'}
];
export const TILES=spaces;
export const INNER=world?['deep','opportunity','special']:['opportunity','deep','special','opportunity'];
export const TILE_LABEL={health:t('Health','健康'),start:t('Start','起点'),exit:'Studio exit',daily:'Coin',meet:'Meet',connect:'Connect',rest:'Rest',project:'Project',gate:'Studio',special:'Surprise',opportunity:'Opportunity',deep:'Connect further'};
export const TOPICS=job?Object.fromEntries(tasks.map(o=>[o.id,o.title])):{waste:'Circular campus',sound:'Campus in sound',welcome:'New here'};
export const METHODS=job?Object.fromEntries(tasks.map(o=>[o.id,o.title])):{test:'Interviews and exploration',polish:'Visual inspiration',reduce:'One focused question'};
export const FORMATS=job?Object.fromEntries(tasks.map(o=>[o.id,o.title])):{digital:'Digital moodboard',print:'Process display',small:'Early findings'};
export function random(seed,key,max){let h=seed>>>0;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>16;return (h>>>0)%max;}
export function fresh(seed){return {v:1,seed,started:false,month:0,phase:'intro',energy:4,health:10,coins:3,time:2,pos:0,ring:'outer',people:[],encounters:[],projects:[],works:[],log:[],snapshots:[],appointment:true,main:[],pending:null,moved:false,branch:'Original journey',lastDie:null};}
export const copy=x=>JSON.parse(JSON.stringify(x));
function note(s,text){s.log.push({month:s.month,text});}
function gain(s,e=0,c=0,h=0){s.energy=Math.min(8,s.energy+e);s.coins=Math.max(0,s.coins+c);s.health=Math.min(10,s.health+h);}
function cost(s,e=0,t=0,c=0){if(s.energy<e||s.time<t||s.coins<c)throw Error('Not enough resources. Please choose another option.');s.energy-=e;s.time-=t;s.coins-=c;}
function person(s,id){return s.people.find(p=>p.id===id);}
function newPerson(s,key){const pool=PEOPLE.filter(p=>!person(s,p.id));return pool.length?pool[random(s.seed,key,pool.length)].id:null;}
function discover(s,id){if(!id)return;s.encounters??=[];if(!s.encounters.some(p=>p.id===id))s.encounters.push({id,month:s.month});}
function meet(s,id){discover(s,id);if(id&&!person(s,id)){s.people.push({id,hearts:0,active:false});note(s,`Met ${PEOPLE.find(p=>p.id===id).name}. All three hearts start empty.`);}}
function connect(s,id){const p=person(s,id);if(!p)throw Error('You have not met this person yet.');if(p.hearts===3)throw Error('You are steady partners. You can open a collaboration.');if(!p.active&&s.people.filter(p=>p.active).length>=3)throw Error('Maintain up to three relationships in this demo. Others stay in your contacts.');cost(s,1,1);p.active=true;p.hearts++;note(s,`Connected with ${PEOPLE.find(x=>x.id===id).name}. Your relationship now has ${p.hearts} hearts.`);}
function beginMonth(s){s.month++;s.phase='main';s.pending=null;s.time=2;s.moved=false;s.lastDie=null;gain(s,1,1);personalize(s);if(world&&s.month===1)note(s,setting);else note(s,'Month begins: after everyday costs, gain 1 Energy and 1 coin.');const snapshot=copy({...s,snapshots:[]});s.snapshots.push(snapshot);}
export function options(s){
 if(job&&s.phase==='main')return tasks.slice(3*s.month-3,3*s.month);
 if(s.phase==='main')return s.month===1?[
  {id:'waste',title:'Notice waste on campus',desc:'Connect reusable items with places on campus.',e:1,t:0,c:0},
  {id:'sound',title:'Collect campus sounds',desc:'Turn an unfamiliar campus into a map you can hear.',e:1,t:0,c:0},
  {id:'welcome',title:'Create a guide for newcomers',desc:'Start with the questions you had when you arrived.',e:0,t:0,c:0}
 ]:s.month===2?[
  {id:'test',title:'Discuss ideas with two people',desc:'Test your curiosity through interviews. Note questions to explore in grad school.',e:2,t:0,c:0},
  {id:'polish',title:'Build a visual moodboard',desc:'Collect references, materials, and sketches to explore a future portfolio direction. No polished portfolio yet.',e:1,t:0,c:2},
  {id:'reduce',title:'Focus on one question',desc:'Choose one question from your notes. Leave other directions open for now.',e:0,t:0,c:0}
 ]:[
  {id:'digital',title:'Make a digital moodboard',desc:'Gather this term’s observations, references, and early experiments into an evolving record.',e:2,t:0,c:0},
  {id:'print',title:'Create a process display',desc:'Bring sketches and material samples to the term-end discussion. Share questions and experiments, not finished work.',e:1,t:0,c:2},
  {id:'small',title:'Share your early findings',desc:'Use your notes and drafts to share one discovery and one unanswered question.',e:0,t:0,c:0}
 ];
 const type=s.pending?.type;
 if(type==='welcome'||type==='meet')return [{id:'keep',title:'Keep in touch',desc:'Add to contacts. All three hearts stay empty.',e:0,t:0,c:0},{id:'pass',title:'Say a friendly goodbye',desc:'Focus on your own plans for now.',e:0,t:0,c:0}];
 if(type==='connect'||type==='deep')return [...s.people.filter(p=>p.hearts<3&& (p.active||s.people.filter(x=>x.active).length<3)).map(p=>({id:p.id,title:`Contact ${PEOPLE.find(x=>x.id===p.id).name}`,desc:`${'♥'.repeat(p.hearts)}${'♡'.repeat(3-p.hearts)} · Light up the next heart`,e:1,t:1,c:0})),{id:'skip',title:'Sort out your thoughts',desc:'Restore 1 Energy without advancing a relationship.',e:0,t:0,c:0}];
 if(type==='rest')return [{id:'quiet',title:'Slow down on your own',desc:'Restore 2 Energy. Use 1 Time.',e:0,t:1,c:0},{id:'friends',title:'Relax with friends',desc:'Restore 1 Energy and hear an everyday update. Hearts do not increase automatically.',e:0,t:1,c:0},{id:'party',title:'Go to an open meetup',desc:'Use 1 Energy and 1 Time to meet someone from a random field.',e:1,t:1,c:0},{id:'skip',title:'Leave some room',desc:'Keep your resources and carry on with your plans.',e:0,t:0,c:0}];
 if(type==='gate')return [...(s.pending.offer?[{id:'enter',title:details(s.pending.offer),desc:t('Enter · Save and leave via the matching OUT.','进入 · 可保存并从同色出口返回。'),e:0,t:0,c:0}]:[]),{id:'stay',title:'Stay outside',desc:'Keep following the main route.',e:0,t:0,c:0}];
 if(type==='project'||type==='opportunity')return [...s.people.filter(p=>p.hearts>=1&&!s.projects.some(x=>x.person===p.id)).map(p=>({id:p.id,title:PEOPLE.find(x=>x.id===p.id).invite,desc:'Accept now. A trial takes 1 Time and 2 Energy; completing it earns 2 coins.',e:0,t:0,c:0})),{id:'prepare',title:'Organize your exploration notes',desc:'Restore 1 Energy without taking on a new project.',e:0,t:0,c:0}];
 if(job&&type==='daily')return [{id:'task',title:'Review a teammate’s mockup',desc:'Earn 2 coins.',e:1,t:1,c:0},{id:'walk',title:'Walk after lunch',desc:'Recover 1 energy.',e:0,t:1,c:0},{id:'skip',title:'Keep the afternoon free',desc:'',e:0,t:0,c:0}];
 if(type==='special')return s.pending.variant===0?[{id:'save',title:'Save the surprise prize',desc:'Win a small event raffle prize: gain 2 coins.',e:0,t:0,c:0},{id:'treat',title:'Treat yourself with the prize',desc:'Restore 2 Energy instead of gaining coins.',e:0,t:0,c:0}]:[{id:'borrow',title:'Borrow studio equipment',desc:'Your equipment broke. Use 1 Time to find a solution.',e:0,t:1,c:0},{id:'repair',title:'Pay for a repair',desc:'Spend 1 coin and save your time.',e:0,t:0,c:1},{id:'adapt',title:'Try a tool-free approach',desc:'Use 1 Energy to adapt your plan.',e:1,t:0,c:0},{id:'defer',title:'Set it aside for now',desc:'Leave this for now. Your completed main task is unaffected.',e:0,t:0,c:0}];
 return [{id:'task',title:'Help organize exhibition materials',desc:'Use 1 Time and 1 Energy to earn 2 coins.',e:1,t:1,c:0},{id:'walk',title:'Take a campus walk',desc:'Use 1 Time to restore 1 Energy.',e:0,t:1,c:0},{id:'skip',title:'Keep your remaining time',desc:'Leave room for connections or collaborations.',e:0,t:0,c:0}];
}
export function canAfford(s,o){return s.energy>=o.e&&s.time>=o.t&&s.coins>=o.c;}
export function movementPath(s,die){
 if(!Number.isInteger(die)||die<1||die>6)throw Error('A six-sided die is required.');
 let {ring,pos}=s;const path=[];
 for(let i=0;i<die;i++){if(ring==='inner'){pos++;if(pos>=INNER.length){ring='outer';pos=world?exit:6;}}else pos=(pos+1)%TILES.length;path.push({ring,pos});}
 return path;
}
export function act(input,action){const s=copy(input);const {type,id}=action;
 if(type==='start'){if(s.started)throw Error('The journey has already started.');s.started=true;beginMonth(s);}
 else if(type==='reveal'){if(s.phase!=='event'||!['welcome','meet'].includes(s.pending?.type)||!s.pending.person)throw Error('There is no person card to reveal right now.');s.pending.revealed=true;discover(s,s.pending.person);}
 else if(type==='choose'){
  if(!['main','event'].includes(s.phase))throw Error('This choice has already been resolved.');
  const o=options(s).find(x=>x.id===id);if(!o)throw Error('Choose an available option.');cost(s,o.e,o.t,o.c);
  if(s.phase==='main'){
   if(job)gain(s,0,1);s.main.push({month:s.month,id,title:o.title});note(s,`Main task: ${o.title}.`);
   if(s.month===3){s.works.push({kind:'main',briefId:s.main[0].id,title:TOPICS[s.main[0].id],format:FORMATS[id],method:METHODS[s.main[1].id]});job?note(s,o.title):note(s,'Created a first record of the term’s exploration. The direction can still change.');}
   if(s.month===1){s.phase='event';s.pending={type:'welcome',person:world?.contact||newPerson(s,'welcome')};}else{s.phase='explore';s.pending=null;}
  }else{
   const p=s.pending;
   if(['welcome','meet'].includes(p.type))discover(s,p.person);
   if(['welcome','meet'].includes(p.type)&&id==='keep')meet(s,p.person);
   if(['connect','deep'].includes(p.type)){if(id==='skip'){gain(s,1);note(s,'Sorted out your thoughts: restored 1 Energy without advancing a relationship.');}else{ // Option costs are already applied; update the relationship only.
     const c=person(s,id);c.active=true;c.hearts++;note(s,`Connected with ${PEOPLE.find(x=>x.id===id).name}. Your relationship now has ${c.hearts} hearts.`);
   }}
   if(p.type==='rest'){if(id==='quiet')gain(s,2);if(id==='friends'){gain(s,1);note(s,'Caught up with friends. It was fine to spend time without producing anything.');}if(id==='party')meet(s,newPerson(s,`party-${s.month}`));}
   if(p.type==='gate'&&id==='enter'){enter(s,p.offer)};
   if(['project','opportunity'].includes(p.type)){if(id==='prepare')gain(s,1);else{s.projects.push({person:id,title:PEOPLE.find(x=>x.id===id).invite,status:'active'});note(s,`Accepted collaboration: ${PEOPLE.find(x=>x.id===id).invite}.`);}}
   if(p.type==='special'){if(p.variant===0){if(id==='save')gain(s,0,2);else gain(s,2);}note(s,`Special event: ${o.title}.`);}
   if(p.type==='daily'){if(id==='task')gain(s,0,2);if(id==='walk')gain(s,1);}
   if(!['connect','deep','special'].includes(p.type))note(s,o.title+'.');
   if(world&&s.ring==='inner'&&s.energy===0){s.ring='outer';s.pos=exit;note(s,'Out of energy. Return to the everyday route.')}s.phase=p.type==='welcome'?'explore':'ready';s.pending=null;
  }
 }
 else if(type==='roll'){
  if(!['explore','ready'].includes(s.phase)||room(s)<5||s.studioOpen)throw Error('You have already chosen this month’s main action.');
  spend(s,5);const die=random(s.seed,`dice-${day(s)}`,6)+1;s.lastDie=die;s.moved=true;
  const steps=movementPath(s,die);const end=steps.at(-1);if(s.ring==='inner'&&end.ring==='outer'){meet(s,newPerson(s,`exit-${s.month}`));note(s,'Left Opportunity Path with a new contact.');}s.ring=end.ring;s.pos=end.pos;
  const tile=s.ring==='inner'?INNER[s.pos]:TILES[s.pos];
  if(tile==='health'){gain(s,1,0,1);note(s,t('A quiet day · Energy and health restored','放松一天，恢复精力与健康'))} if(['start','exit','health'].includes(tile)){s.phase='ready';s.pending=null;return s}
  if(tile==='daily'){gain(s,0,1);s.phase='ready';s.pending=null;note(s,'Coin collected · +1');return s}
  s.pending={type:tile,offer:tile==='gate'?offer(s,job,random(s.seed,'studio-'+day(s),600)):null,person:tile==='meet'?newPerson(s,`meet-${s.month}`):null,variant:random(s.seed,`event-${s.month}`,2)};s.phase='event';note(s,`Rolled ${die} and landed on ${TILE_LABEL[tile]}.`);
 }
 else if(type==='recoverDay'&&['ready','explore'].includes(s.phase)&&room(s)>=5&&!s.studioOpen){spend(s,5);gain(s,2,0,1);s.phase='ready';note(s,t('Rested for five days','休息五天'))}
 else if(type==='restMonth'){spend(s,room(s));if(s.phase!=='explore')throw Error('This month’s main action is already set.');gain(s,2,0,1);s.time=0;s.moved=true;s.phase='ready';note(s,'After the main task, spent the rest of the month recovering. No roll or extra collaborations.');}
 else if(type==='contact'){
  if(!['explore','ready'].includes(s.phase)||!s.appointment)throw Error('Your seasonal appointment is used, or a current event needs your attention first.');connect(s,id);s.appointment=false;note(s,'Used this season’s one appointment without using the dice roll.');
 }
 else if(type==='startProject'){
  if(!['explore','ready'].includes(s.phase))throw Error('Resolve the current event first.');const p=person(s,id);if(!p||p.hearts<1)throw Error('Build a one-heart connection first.');if(s.projects.some(x=>x.person===id))throw Error('This collaboration is already recorded.');s.projects.push({person:id,title:PEOPLE.find(x=>x.id===id).invite,status:'active'});note(s,'Accepted a small collaboration: '+PEOPLE.find(x=>x.id===id).invite+'.');
 }
 else if(type==='work'){
  if(!['explore','ready'].includes(s.phase))throw Error('Resolve the current event first.');const p=s.projects.find(x=>x.person===id&&x.status==='active');if(!p)throw Error('There is no active collaboration to complete.');cost(s,2,1);p.status='complete';gain(s,0,2);s.works.push({kind:'side',title:p.title,format:'Cross-field trial',person:id});note(s,`Completed ${p.title} and earned 2 coins. ${PEOPLE.find(x=>x.id===id).message}`);
 }
 else if(type==='endProject'){
  if(!['explore','ready'].includes(s.phase))throw Error('Resolve the current event first.');const p=s.projects.find(x=>x.person===id&&x.status==='active');if(!p)throw Error('There is no active collaboration.');p.status='ended';note(s,'Ended collaboration: '+p.title+'. Kept the contact without losing hearts.');
 }
 else if(type==='next'){spend(s,room(s));s.freeLeft??={};s.freeLeft[s.month]=s.time;if(s.phase!=='ready')throw Error('Finish this month’s event first.');if(s.month===3){s.phase='report';note(s,'The three-month demo is complete. Life beyond it remains open.');}else beginMonth(s);}
 else throw Error('Unknown action.');
 if(s.energy<0||s.energy>8||s.time<0||s.time>2||s.coins<0||s.health<0||s.health>10)throw Error('Resource validation failed.');
 return s;
}
export function rewind(s,month){if(s.phase!=='report')throw Error('Create a branch after completing the demo.');const snap=s.snapshots.find(x=>x.month===month);if(!snap)throw Error('That month could not be found.');return {...copy(snap),branch:`Branch from ${['September','October','November'][month-1]}`,snapshots:copy(s.snapshots.filter(x=>x.month<=month))};}
