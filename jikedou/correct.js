'use strict';
const correct=(()=>{
 const open=document.createElement('button');
 open.id='correct';open.hidden=true;
 makeNow.before(open);
 let edits={},key,plan;
 const t=(a,b)=>document.documentElement.lang==='en'?b:a;
 function assign(p,i,c){
  const old=p.colors[p.cells[i]];
  if(!old||old.transparent||old.code===c.code)return;
  let j=p.colors.findIndex(x=>x.code===c.code);
  if(j<0)j=p.colors.push({...c,count:0})-1;
  old.count--;p.cells[i]=j;p.colors[j].count++;
 }
 function apply(p,options){
  const id=workKey(p)+'|'+state.brandMatch.name+'|'+state.tone+'|'+(options.pal||[]).map(c=>c.code).join(',');
  for(const [i,from,to] of edits[id]||[])assign(p,i,to);
  return id;
 }
 function bind(p,options){
  plan=options;
  key=apply(p,options);
  open.hidden=false;open.textContent=t('局部纠色','Edit bead colors')+'  ↗';
 }
 function edit(){
  const p=state.pattern,stack=edits[key]??=[],palette=plan.pal||p.colors.filter(c=>!c.transparent);
  const d=workSheet(t('局部纠色','Edit bead colors'),t),q=s=>d.querySelector(s);
  d.id='correction';d.querySelector('section').innerHTML=`
  <div class="line"><span id="sum"></span><button id="backColor">${t('撤销','Undo')}</button><button id="finish" class="go">${t('完成','Done')}</button></div>
  <div class="split"><div><div class="paper"><canvas id="pixels"></canvas></div>
  <div class="line"><button id="shrink">−</button><button id="fit">${t('全图','Fit')}</button><button id="grow">＋</button></div></div>
  <div><strong id="pos" role="status"></strong><small>${t('先点一格，再选新色。空白与透明包边已锁定。','Tap a bead, then a new color. Blanks and borders are locked.')}</small>
  <input id="findHue" type="search" placeholder="${t('搜索色号','Search codes')}">
  <div id="hues"></div></div></div>
  <small>${t('改色自动保存在当前方案。更改尺寸或配色后，回到相同方案可恢复。','Saved for this layout and palette. Return to these settings to restore edits.')}</small>`;
  const canvas=q('#pixels'),ctx=canvas.getContext('2d'),paper=q('.paper');
  let index=-1,cell,zoom=1;
  function paint(){
   cell=Math.min(42,Math.max(2,Math.floor(Math.min((paper.clientWidth-2)/p.width,(paper.clientHeight-2)/p.height)*zoom)));
   const w=cell*p.width,h=cell*p.height,r=Math.min(2,3800/Math.max(w,h));
   canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.scale(canvas.width/w,canvas.height/h);
   p.cells.forEach((id,i)=>{
    if(id<0)return;
    const c=p.colors[id],x=i%p.width*cell,y=Math.floor(i/p.width)*cell;
    ctx.fillStyle=c.hex;ctx.fillRect(x,y,cell,cell);
    ctx.strokeStyle='#ffffff55';ctx.strokeRect(x,y,cell,cell);
    if(cell>=25){ctx.font='bold '+Math.floor(cell*.31)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c.rgb[0]*.3+c.rgb[1]*.6+c.rgb[2]*.1>150?'#152b21':'white';ctx.fillText(c.transparent?'◇':c.code,x+cell/2,y+cell/2)}
   });
   const c=p.colors[p.cells[index]];
   if(c){
    const x=index%p.width,y=Math.floor(index/p.width);
    for(const [stroke,width] of [['#102e24',4],['#ffe189',2]]){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.strokeRect(x*cell,y*cell,cell,cell)}
    q('#pos').textContent=t('第 '+(y+1)+' 行 · 第 '+(x+1)+' 列','Row '+(y+1)+' · Col '+(x+1))+'  /  '+c.code+' × '+c.count;
   }else q('#pos').textContent=state.brandMatch.name=== '通用配色'?t('图纸用色','Chart colors'):t('品牌色卡','Brand palette');
   q('#sum').textContent=p.total+t(' 颗 · ',' beads · ')+p.colors.filter(c=>c.count).length+t(' 色',' colors');
   q('#backColor').disabled=!stack.length;
   for(const b of q('#hues').children){b.disabled=!c;b.setAttribute('aria-pressed',b.dataset.code===c?.code);b.lastChild.textContent=p.colors.find(x=>x.code===b.dataset.code)?.count||'–'}
  }
  function sync(previous,i){
   const next=workKey(p);
   try{
    const saved=JSON.parse(localStorage.getItem(previous)||'null');
    if(saved){saved.marks=saved.marks.filter(m=>m!==i);localStorage.setItem(next,JSON.stringify(saved))}
   }catch{}
   state.selected=null;swatches();time();draw();showMaker(p);plan.report(p);
   $('gridInfo').textContent=p.width+' × '+p.height+' 格 · '+p.colors.filter(c=>c.count).length+' 种颜色';
   window.studioSaved(creditJob);paint();
  }
  for(const color of palette){
   const b=document.createElement('button'),dot=document.createElement('i');
   dot.style.background=color.hex;b.dataset.code=color.code;
   b.append(dot,color.code,document.createElement('small'));q('#hues').append(b);
   b.onclick=()=>{
    const old=p.colors[p.cells[index]];if(!old||old.code===color.code)return;
    const prev=workKey(p);stack.push([index,{...old},color]);assign(p,index,color);sync(prev,index);
   };
  }
  q('#findHue').oninput=e=>{for(const b of q('#hues').children)b.hidden=!b.dataset.code.toUpperCase().includes(e.target.value.trim().toUpperCase())};
  canvas.onclick=e=>{
   const rect=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-rect.left)*p.width/rect.width),y=Math.floor((e.clientY-rect.top)*p.height/rect.height),i=y*p.width+x;
   const c=p.colors[p.cells[i]];index=c&&!c.transparent?i:-1;paint();
  };
  q('#backColor').onclick=()=>{
   if(!stack.length)return;
   const prev=workKey(p),[i,old]=stack.pop();index=i;assign(p,i,old);
   while(p.colors.length>baseLength&&!p.colors.at(-1).count)p.colors.pop();
   sync(prev,i);
  };
  function scale(f){
   const x=index<0?(paper.scrollLeft+paper.clientWidth/2)/cell:index%p.width+.5,y=index<0?(paper.scrollTop+paper.clientHeight/2)/cell:Math.floor(index/p.width)+.5;
   zoom=f?Math.max(1,Math.min(128,zoom*f)):1;paint();paper.scrollTo(x*cell-paper.clientWidth/2,y*cell-paper.clientHeight/2)
  }
  q('#grow').onclick=()=>scale(1.8);q('#shrink').onclick=()=>scale(1/1.8);q('#fit').onclick=()=>scale(0);
  q('#finish').onclick=()=>d.close();
  const observer=new ResizeObserver(paint);observer.observe(paper);d.addEventListener('close',()=>observer.disconnect());paint();
 }
 let baseLength;
 open.onclick=edit;
 return {apply,bind(p,o){baseLength=p.colors.length;bind(p,o)},history:()=>edits,load:(data)=>{edits=data||{}}};
})();
