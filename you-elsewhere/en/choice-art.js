const picture=key=>`../assets/choices/${key}.jpg`;
export function choiceArt(before,action){
 const {type,id}=action,pending=before.pending?.type;
 if(type==='choose'){
  if(before.phase==='main')return id==='polish'?'../assets/maya-studio-comic.png':picture(`main-${id}`);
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
 throw Error('This choice does not have an illustration yet.');
}
// Upgrade pending feedback from older saves without applying the choice twice.
export function migrateFeedbackArt(f){
 if(f.art?.startsWith('/'))return f.art.replace(/\.png$/,f.art.includes('/choices/')?'.jpg':'.png');
 if(f.art?.startsWith('../assets/choices/'))return f.art.replace(/\.png$/,'.jpg');
 const titles={'Notice waste on campus':'main-waste','Collect campus sounds':'main-sound','Create a guide for newcomers':'main-welcome','Discuss ideas with two people':'main-test','Focus on one question':'main-reduce','Make a digital moodboard':'main-digital','Create a process display':'main-print','Share your early findings':'main-small','Keep in touch':'meet-keep','Say a friendly goodbye':'meet-pass','Sort out your thoughts':'connect-skip','Slow down on your own':'rest-quiet','Relax with friends':'rest-friends','Go to an open meetup':'rest-party','Leave some room':'rest-skip','Enter Opportunity Path':'gate-enter','Stay on the everyday route':'gate-stay','Organize your exploration notes':'project-prepare','Save the surprise prize':'special-save','Treat yourself with the prize':'special-treat','Borrow studio equipment':'special-borrow','Pay for a repair':'special-repair','Try a tool-free approach':'special-adapt','Set it aside for now':'special-defer','Help organize exhibition materials':'daily-task','Take a campus walk':'daily-walk','Keep your remaining time':'daily-skip','Leave some room for yourself':'restMonth','Bring this collaboration to a close':'endProject'};
 if(titles[f.title])return picture(titles[f.title]);
 const projects={'Community energy guide':'alex','Garden starter guide':'noah','Material discovery cards':'june','Sound walk map':'leah','Reusable packaging guide':'sam'};
 for(const [title,id] of Object.entries(projects))if((f.title+' '+f.text).includes(title))return picture(`${f.title==='A small collaboration completed'?'work':'start'}-${id}`);
 for(const [id,name] of Object.entries({alex:'Alex',noah:'Noah',june:'June',leah:'Leah',sam:'Sam'})){if((f.title+' '+f.text).includes(name))return picture(`${f.title==='A small collaboration completed'?'work':f.title==='Collaboration invitation accepted'?'start':'contact'}-${id}`);}
 return '../assets/maya-studio-comic.png';
}
