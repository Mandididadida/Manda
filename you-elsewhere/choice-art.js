const picture=key=>`assets/choices/${key}.jpg`;
export function choiceArt(before,action){
 const {type,id}=action,pending=before.pending?.type;
 if(type==='choose'){
  if(before.phase==='main')return id==='polish'?'assets/maya-studio-comic.png':picture(`main-${id}`);
  if(['welcome','meet'].includes(pending))return picture(`meet-${id}`);
  if(['connect','deep'].includes(pending))return picture(id==='skip'?'connect-skip':`contact-${id}`);
  if(['project','opportunity'].includes(pending))return picture(id==='prepare'?'project-prepare':`start-${id}`);
  return picture(`${pending}-${id}`);
 }
 if(type==='contact')return picture(`contact-${id}`);
 if(type==='startProject')return picture(`start-${id}`);
 if(type==='work')return picture(`work-${id}`);
 if(type==='endProject')return picture('endProject');
 if(type==='restMonth')return picture('restMonth');
 throw Error('这个选择还没有配图。');
}
// Upgrade pending feedback from older saves without applying the choice twice.
export function migrateFeedbackArt(f){
 if(f.art?.startsWith('/'))return f.art.replace(/\.png$/,f.art.includes('/choices/')?'.jpg':'.png');
 if(f.art?.startsWith('assets/choices/'))return f.art.replace(/\.png$/,'.jpg');
 const titles={'观察校园里的浪费':'main-waste','收集校园的声音':'main-sound','给新生做一份指引':'main-welcome','找两个人聊聊设计方向':'main-test','先聚焦一个感兴趣的问题':'main-reduce','整理成数字灵感集':'main-digital','制作探索过程展板':'main-print','做一次小型分享':'main-small','保留联系':'meet-keep','友好道别':'meet-pass','先整理自己的想法':'connect-skip','独处，慢下来':'rest-quiet','和熟人轻松小聚':'rest-friends','去一场开放活动':'rest-party','留一点空白':'rest-skip','进入机会小径':'gate-enter','沿日常路线继续':'gate-stay','整理灵感与探索笔记':'project-prepare','把意外的小奖金存下来':'special-save','用奖金和自己好好过一晚':'special-treat','借用工作室的设备':'special-borrow','花钱修好':'special-repair','换一种不需要工具的做法':'special-adapt','先暂停这件小事':'special-defer','帮工作室整理展览资料':'daily-task','沿着校园散步':'daily-walk','保留余下时间':'daily-skip','给自己留一点空白':'restMonth','给这段合作画个句号':'endProject'};
 if(titles[f.title])return picture(titles[f.title]);
 const projects={'社区能源说明图':'alex','花园新手指引':'noah','材料体验小卡':'june','声音散步地图':'leah','循环包装说明卡':'sam'};
 for(const [title,id] of Object.entries(projects))if((f.title+' '+f.text).includes(title))return picture(`${f.title==='小合作完成了'?'work':'start'}-${id}`);
 for(const [id,name] of Object.entries({alex:'Alex',noah:'Noah',june:'June',leah:'Leah',sam:'Sam'})){if((f.title+' '+f.text).includes(name))return picture(`${f.title==='小合作完成了'?'work':f.title==='合作邀请已保留'?'start':'contact'}-${id}`);}
 return 'assets/maya-studio-comic.png';
}
