(()=>{
 const rail=document.createElement('div');rail.id='flow';rail.setAttribute('role','navigation');
 document.querySelector('.intro').after(rail);
 const targets=['.upload-section','#planner','.preview-heading','#makeNow'];
 let active=0,job;
 const resume=document.createElement('button');
 resume.id='resumePlan';
 document.querySelector('.upload-section').append(resume);
 resume.onclick=()=>buttons[1].click();
 const review=document.createElement('button');
 review.id='reviewNext';
 document.querySelector('.controls > .step:not(.upload-section)').append(review);
 review.onclick=()=>buttons[2].click();
 const en=()=>document.documentElement.lang==='en';
 const buttons=targets.map((sel,i)=>{
  const b=document.createElement('button');b.innerHTML='<i></i><span></span>';rail.append(b);
  b.onclick=()=>{
   if(i>active&&!planner.valid())return;
   if(i===3){makeNow.click();return}
   render(i);document.querySelector(sel).scrollIntoView({block:'start'});
  };return b
 });
 function render(i=active){
  i=state.pattern?Math.min(i,active+1):0;
  if(i<2&&active>=2){
   state.selected=null;focusColor();setView('chart');reset();
  }
  active=i;
  resume.hidden=i!==0||!state.pattern;
  resume.textContent=en()?'Continue with this image →':'继续使用这张图 →';
  document.body.dataset.phase=i;
  if(state.pattern)requestAnimationFrame(draw);
  $('stage').inert=i<2;
  review.hidden=i!==1;
  review.textContent=en()?'Next · Review pattern →':'下一步 · 检查图纸 →';rail.setAttribute('aria-label',en()?'Pattern steps':'制图步骤');
  buttons.forEach((b,n)=>{
   b.disabled=n>0&&(!state.pattern||n>i+1);
   b.classList.toggle('past',n<i);
   if(n===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
   b.firstChild.textContent=n<i?'✓':'0'+(n+1);
   b.lastChild.textContent=(en()?['Image','Plan','Review','Make']:['选图','规划用量','检查图纸','开始制作'])[n];
  });
 }
 window.showChartReview=()=>{
  if(active===0)render(1);
  render(2);
  document.querySelector('.preview-heading').scrollIntoView({block:'start'});
 };
 const save=window.studioSaved;
 window.studioSaved=id=>{save(id);if(job!==id){
   job=id;render(1);if(state.chartGrid)render(2);
   requestAnimationFrame(()=>{if(active===1&&!rail.closest('[hidden]'))document.querySelector('#planner').scrollIntoView({block:'start'})});
  }else render()};
 new MutationObserver(()=>render()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.reviewSaved=()=>{render(1);buttons[2].click()};
 document.addEventListener('close',e=>{if(active===3&&e.target.querySelector('#made'))render(2)},true);
 const stepTitle=(d,n)=>{
  const h=d.querySelector('b,#prepTitle');if(!h||h.querySelector('.phase'))return;
  const tag=document.createElement('small');tag.className='phase';tag.textContent=en()?'Step '+n+' of 4':'第 '+n+' 步，共 4 步';h.prepend(tag);
 };
 new MutationObserver(()=>{
  for(const d of document.querySelectorAll('dialog[open]')){
   if(d.querySelector('#made')){if(active!==3)render(3);if(!state.chartGrid)stepTitle(d,4);}
   else if(d.id==='correction'&&!state.chartGrid)stepTitle(d,3);
   else if(d.querySelector('#mask,#prepTitle'))stepTitle(d,1);
  }
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 render();
})();
