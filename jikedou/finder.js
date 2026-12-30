// Finding a color never marks a bead. Marking and timers stay in the existing maker.
const ColorFinder=(()=>{
 const t=StudioSession.tr;
 const reopen=document.createElement('button');reopen.id='findByCode';reopen.hidden=true;
 $('correct').before(reopen);
 function sync(){
  reopen.hidden=!state.chartGrid;
  reopen.textContent=t('按色找豆','Find by color')+' ↗';
 }
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-phase']});
 reopen.onclick=()=>open(state.selected);
 function open(code=null){
  if(!state.chartGrid||!state.pattern||document.querySelector('#finder[open]'))return;
  window.showChartReview();sync();
  const p=state.pattern,colors=p.colors.filter(c=>c.count).sort((a,b)=>b.count-a.count);
  const d=document.createElement('dialog');d.id='finder';d.setAttribute('aria-labelledby','findTitle');
  const q=id=>d.querySelector('#'+id);
  const brand=state.brandMatch.matched?state.brandMatch.name:t('通用色号','Generic codes');
  d.innerHTML=`<div class="find-head"><div><small>BeadTempo　/　${t('识别图纸','Read chart')}　3 / 3</small>
    <h2 id="findTitle" tabindex="-1" autofocus>${t('按色找豆','Find by color')}</h2></div>
   <button id="findClose" aria-label="${t('关闭','Close')}">×</button></div>
   <div class="find-layout">
    <div class="find-preview">
     <div id="findScroll"><canvas id="findCanvas"></canvas></div>
     <div class="find-tools"><strong id="findTotals"></strong>
      <button id="findMinus" aria-label="${t('缩小','Zoom out')}">−</button>
      <button id="findFit" aria-label="${t('全图','Fit')}">100%</button>
      <button id="findPlus" aria-label="${t('放大','Zoom in')}">＋</button>
     </div>
    </div>
    <div class="find-side">
     <div class="find-row"><strong id="findStatus" role="status"></strong><button id="findAll">${t('显示全部','Show all')}</button></div>
     <div id="findColors"></div>
     <div class="find-note"><span></span><button id="findCorrect">${t('局部纠色','Edit colors')} ↗</button></div>
    </div>
   </div>
   <div class="find-bottom"><button id="findPlan">${t('调整方案','Plan')}</button><button id="findMake"></button></div>`;
  document.body.append(d);
  q('findTotals').textContent=p.width+' × '+p.height+'  ·  '+colors.length+t(' 色',' colors')+'  ·  '+p.total.toLocaleString()+t(' 颗',' beads');
  d.querySelector('.find-note span').textContent=brand+t(' · 按格内颜色匹配，请核对色号。',' · Matched by fill. Check printed codes.');
  const canvas=q('findCanvas'),paper=q('findScroll');
  let zoom=1,selected=colors.find(c=>c.code===code)||null;
  const buttons=new Map();
  const label=c=>c.transparent?t('透明','Clear'):c.code;
  for(const c of colors){
   const b=document.createElement('button'),dot=document.createElement('i'),count=document.createElement('span');
   b.dataset.code=c.code;dot.style.background=c.hex;dot.setAttribute('aria-hidden','true');
   count.textContent='× '+c.count;
   b.append(dot,label(c),count);q('findColors').append(b);buttons.set(c,b);
   b.onclick=()=>choose(c);
  }
  function draw(){
   if(!d.open)return;
   const a=paper.clientWidth,b=paper.clientHeight;
   const den=Math.min(Math.max(2,window.devicePixelRatio||1),3900/Math.max(a*zoom,b*zoom));
   canvas.width=Math.round(a*zoom*den);canvas.height=Math.round(b*zoom*den);
   canvas.style.width=a*zoom+'px';canvas.style.height=b*zoom+'px';
   E.draw(canvas.getContext('2d'),p,canvas.width,canvas.height,{finder:true,adaptive:Math.max(18,den*19),labels:true,selected:selected?.code});
  }
  function choose(c,scroll=false){
   if(!c)return;
   selected=c===selected?null:c;refresh();
   if(scroll&&selected)revealSelection();
  }
  function revealSelection(){
    const btn=buttons.get(selected),parent=q('findColors');
    if(!btn)return;
    const b=btn.getBoundingClientRect(),r=parent.getBoundingClientRect();
    if(b.top<r.top||b.bottom>r.bottom)parent.scrollTop+=b.top-r.top;
  }
  function refresh(){
   const status=selected?t(label(selected)+' · '+selected.count+' 颗',label(selected)+' · '+selected.count+' beads'):t('点色号或格子定位','Tap a code or cell');
   q('findStatus').textContent=status;canvas.setAttribute('aria-label',status);
   for(const [c,b] of buttons)b.setAttribute('aria-pressed',c===selected);
   q('findAll').disabled=!selected;
   q('findMake').textContent=selected?t('从 '+label(selected)+' 开始拼 →','Start with '+label(selected)+' →'):t('开始拼豆 →','Start making →');
   draw();
  }
  function zoomTo(z){
   const factor=z/zoom;
   const x=(paper.scrollLeft+paper.clientWidth/2)*factor,y=(paper.scrollTop+paper.clientHeight/2)*factor;
   zoom=z;draw();paper.scrollLeft=x-paper.clientWidth/2;paper.scrollTop=y-paper.clientHeight/2;
   q('findFit').textContent=Math.round(z*100)+'%';
   q('findMinus').disabled=z===1;q('findPlus').disabled=z>=8;
  }
  q('findMinus').onclick=()=>zoomTo(Math.max(1,zoom/2));
  q('findPlus').onclick=()=>zoomTo(Math.min(8,zoom*2));
  q('findFit').onclick=()=>zoomTo(1);
  q('findAll').onclick=()=>{selected=null;refresh()};
  canvas.onclick=e=>{
   const r=canvas.getBoundingClientRect(),s=Math.min((canvas.width-36)/p.width,(canvas.height-36)/p.height);
   const col=Math.floor(((e.clientX-r.left)/r.width-.5)*canvas.width/s+p.width/2);
   const row=Math.floor(((e.clientY-r.top)/r.height-.5)*canvas.height/s+p.height/2);
   if(col<0||col>=p.width||row<0||row>=p.height)return;
   const n=p.cells[row*p.width+col];if(n>=0)choose(p.colors[n],true);
  };
  const observer=new ResizeObserver(draw);
  function close(){
   observer.disconnect();d.close();d.remove();
   state.selected=selected?.code||null;setView('chart');focusColor();
  }
  q('findClose').onclick=close;
  d.oncancel=e=>{e.preventDefault();close()};
  q('findPlan').onclick=()=>{close();document.querySelectorAll('#flow button')[1].click()};
  q('findMake').onclick=()=>{close();$('makeNow').click()};
  q('findCorrect').onclick=()=>{
   close();$('correct').click();
   $('correction')?.addEventListener('close',()=>open(selected?.code),{once:true});
  };
  d.showModal();observer.observe(paper);zoomTo(1);refresh();revealSelection();
 }
 return {open};
})();
