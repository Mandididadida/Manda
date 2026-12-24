(()=>{
 const rail=document.createElement('div');rail.id='flow';rail.setAttribute('role','navigation');
 document.querySelector('.intro').after(rail);
 const targets=['.upload-section','#planner','.preview-heading','#makeNow'];
 let active=0,job;
 const en=()=>document.documentElement.lang==='en';
 const buttons=targets.map((sel,i)=>{
  const b=document.createElement('button');b.innerHTML='<i></i><span></span>';rail.append(b);
  b.onclick=()=>{
   if(i===3){makeNow.click();return}
   render(i);document.querySelector(sel).scrollIntoView({block:'start'});
  };return b
 });
 function render(i=active){
  active=i;rail.setAttribute('aria-label',en()?'Pattern steps':'制图步骤');
  buttons.forEach((b,n)=>{
   b.disabled=n>0&&!state.pattern;
   b.classList.toggle('past',n<i);
   if(n===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
   b.firstChild.textContent=n<i?'✓':'0'+(n+1);
   b.lastChild.textContent=(en()?['Photo','Plan','Review','Make']:['选图','规划用量','检查图纸','开始制作'])[n];
  });
 }
 const save=window.studioSaved;
 window.studioSaved=id=>{save(id);if(job!==id){job=id;render(1)}else render()};
 new MutationObserver(()=>render()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.addEventListener('pointerdown',e=>{
  if(e.target.closest('dialog,#flow'))return;
  if(e.target.closest('.upload-section'))render(0);
  else if(e.target.closest('.controls'))render(1);
  else if(e.target.closest('.result'))render(2);
 },true);
 makeNow.addEventListener('click',()=>render(3));
 $('correct').addEventListener('click',()=>render(2));
 const stepTitle=(d,n)=>{
  const h=d.querySelector('b,#prepTitle');if(!h||h.querySelector('.phase'))return;
  const tag=document.createElement('small');tag.className='phase';tag.textContent=en()?'Step '+n+' of 4':'第 '+n+' 步，共 4 步';h.prepend(tag);
 };
 new MutationObserver(()=>{
  for(const d of document.querySelectorAll('dialog[open]')){
   if(d.querySelector('#made'))stepTitle(d,4);
   else if(d.id==='correction')stepTitle(d,3);
   else if(d.querySelector('#mask,#prepTitle'))stepTitle(d,1);
  }
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 let pending=false;
 window.addEventListener('scroll',()=>{
  if(pending||!state.pattern||innerWidth>=900||document.querySelector('dialog[open]')||rail.closest('[hidden]'))return;
  pending=true;requestAnimationFrame(()=>{pending=false;
   const top=Math.max(150,innerHeight*.36);
   const next=document.querySelector('.result').getBoundingClientRect().top<top?2:$('planner').getBoundingClientRect().top<top?1:0;
   if(active!==next)render(next);
  });
 },{passive:true});
 render();
})();
