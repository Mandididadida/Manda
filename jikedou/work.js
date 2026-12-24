'use strict';
function workSheet(title,t){
 const d=document.createElement('dialog');
 d.className='work';d.innerHTML='<div class="line"><b>'+title+'</b><button aria-label="'+t('关闭','Close')+'">×</button></div><section></section>';
 document.body.append(d);d.querySelector('button').onclick=()=>d.close();
 d.onclose=()=>d.remove();d.showModal();
 return d;
}
function localCutout(img,t,accept){
 const d=workSheet(t('本机抠图','Local cutout'),t),q=s=>d.querySelector(s);
 q('section').innerHTML=`
 <div class="mask-frame"><canvas class="ghost" aria-hidden="true"></canvas><canvas id="mask"></canvas></div><small role="status"></small>
 <div class="line"><button id="keep" aria-pressed="false">${t('＋ 恢复','Restore')}</button><button id="erase" aria-pressed="true">${t('－ 擦除','Erase')}</button><button id="undo">${t('撤销','Undo')}</button><button id="resetMask">${t('重置','Reset')}</button></div>
 <div class="line"><label>${t('笔刷','Brush')} <input type="range" min="1" max="22" value="6"></label><button id="applyMask" class="go">${t('使用主体','Use cutout')}</button></div>`;
 const canvas=q('#mask'),ctx=canvas.getContext('2d'),w=canvas.width=img.width,h=canvas.height=img.height;
 // The grey reference is outside the canvas so exported pixels stay transparent.
 const frame=q('.mask-frame');
 frame.style.width='min(100%, '+w+'px, '+(42*w/h)+'dvh)';
 const ghost=frame.querySelector(".ghost");ghost.width=w;ghost.height=h;ghost.getContext("2d").drawImage(img,0,0,w,h);
 const label=q('small'),apply=q('#applyMask');
 let worker,keep=false,base,automatic,stroke,paths=[],busy=false;
 function draw(){
  ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0);
  if(base){ctx.globalCompositeOperation='destination-in';ctx.drawImage(base,0,0,w,h)}
  for(const line of paths){
   ctx.save();ctx.beginPath();
   for(const [x,y] of line.points){ctx.moveTo(x+line.r,y);ctx.arc(x,y,line.r,0,Math.PI*2)}
   ctx.clip();ctx.clearRect(0,0,w,h);
   ctx.globalCompositeOperation='source-over';if(line.keep)ctx.drawImage(img,0,0);ctx.restore();
  }
  q('#undo').disabled=!paths.length&&!base;
  q('#undo').textContent=paths.length?(paths.at(-1).keep?t('撤销恢复','Undo restore'):t('撤销擦除','Undo erase')):base?t('撤销自动抠图','Undo cutout'):t('撤销','Undo');
 }
 function ready(mask){
  if(!d.open)return;
  clearTimeout(timer);worker?.terminate();
  let ok=mask instanceof Float32Array;
  if(ok){
   const a=mini.createImageData(320,320);let count=0;
   mask.forEach((v,i)=>{a.data[4*i+3]=(v-.35)*850;if(v>=.5)count++});
   ok=count>10&&count<mask.length-10;
   if(ok){mini.putImageData(a,0,0);automatic=base=small}
  }
  label.textContent=(ok?'':t('请手动擦除背景。','Erase the background manually. '))+t('浅灰部分不会出现在图纸中。选择「恢复」后涂抹，可找回细节。','Gray areas are excluded from the pattern. Brush over them with Restore to bring back details.');
  busy=false;apply.disabled=false;draw();
 }
 const small=document.createElement('canvas');small.width=small.height=320;
 const mini=small.getContext('2d');mini.drawImage(img,0,0,320,320);
 draw();busy=true;apply.disabled=true;label.textContent=t('正在设备上识别主体…','Finding the subject on this device…');
 const timer=setTimeout(()=>ready(null),45000);
 d.addEventListener('close',()=>{clearTimeout(timer);worker?.terminate()});
 try{
  worker=new Worker('device/segment.js');
  worker.onmessage=e=>ready(e.data);worker.onerror=()=>ready(null);
  worker.postMessage(mini.getImageData(0,0,320,320).data);
 }catch{ready(null)}
 for(const id of ['keep','erase'])q('#'+id).onclick=()=>{keep=id==='keep';q('#keep').setAttribute('aria-pressed',keep);q('#erase').setAttribute('aria-pressed',!keep)};
 function undo(){
  if(busy||(!paths.length&&!base))return;
  stroke=null;
  if(paths.length)paths.pop();else base=null;
  draw();
 }
 q('#undo').onclick=undo;
 q('#resetMask').onclick=()=>{stroke=null;paths=[];base=automatic;draw()};
 d.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
 });
 function move(e){
  if(!stroke||e.pointerId!==stroke.id)return;
  const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*w/b.width,y=(e.clientY-b.top)*h/b.height;
  const [px,py]=stroke.points.at(-1)||[x,y],steps=Math.max(1,Math.ceil(Math.hypot(x-px,y-py)/stroke.r*2));
  for(let i=1;i<=steps;i++)stroke.points.push([px+(x-px)*i/steps,py+(y-py)*i/steps]);
  draw();
 }
 canvas.onpointerdown=e=>{if(busy||stroke)return;canvas.setPointerCapture(e.pointerId);stroke={id:e.pointerId,keep,r:Math.max(1,Math.min(w,h)*q('input').value/200),points:[]};paths.push(stroke);move(e)};
 canvas.onpointermove=move;canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(stroke?.id===e.pointerId)stroke=null;
 };
 apply.onclick=()=>{apply.disabled=true;canvas.toBlob(async blob=>{
  if(!d.open)return;
  try{await accept(blob);d.close()}catch{label.textContent=t('请保留一部分主体。','Keep part of the subject.');apply.disabled=false}
 })};
}

const makeNow=document.createElement('button');
makeNow.id='makeNow';makeNow.hidden=true;
document.querySelector('.preview-heading').after(makeNow);
function workKey(p){
 let hash=0;
 for(const n of p.cells)hash=(hash*31+n)|0;
 return 'make:'+creditJob+':'+p.width+'x'+p.height+':'+hash+':'+p.colors.map(c=>c.code+c.hex).join();
}
function showMaker(p){
 const t=(a,b)=>document.documentElement.lang==='en'?b:a,key=workKey(p);
 let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
 const marks=new Set(saved.marks||[]);
 function title(){
  makeNow.hidden=false;
  makeNow.textContent=(marks.size?t('继续制作','Resume'):t('开始制作','Start making'))+' · '+marks.size+' / '+p.total;
 }
 title();
 makeNow.onclick=()=>{
  const d=workSheet(t('按颜色制作','Make by color'),t),q=s=>d.querySelector(s);
  q('section').innerHTML=`<div class="line"><span id="made"></span><span id="remaining"></span></div><progress></progress>
  <div class="line"><select id="board" aria-label="${t('拼板','Board')}"></select><button id="less">−</button><button id="more">＋</button></div>
  <div class="paper"><canvas></canvas></div><small id="saveNote"></small>
  <div class="line"><i></i><select id="paint" aria-label="${t('颜色','Color')}"></select><button id="allColor" class="go"></button></div>
  <div class="line"><button id="undoMake">${t('撤销','Undo')}</button><button id="nextColor">${t('下一未完成色 →','Next unfinished →')}</button></div>`;
  const board=q('#board'),paint=q('#paint'),canvas=q('canvas'),ctx=canvas.getContext('2d'),past=[];
  const {columns,rows}=BeadBoards.plan(p.width,p.height);
  board.add(new Option(t('整幅图纸','All boards'),'-1'));
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++)board.add(new Option(t('第 '+(j+1)+' 行 · 第 '+(i+1)+' 列','Row '+(j+1)+' · Col '+(i+1)),j*columns+i));
  board.value=saved.board??'-1';
  let ids,colors,cell,ox,oy,w,h,z=saved.z||1;
  function loadBoard(prefer){
   const n=+board.value;
   ox=n<0?0:n%columns*52;oy=n<0?0:Math.floor(n/columns)*52;
   w=n<0?p.width:Math.min(52,p.width-ox);h=n<0?p.height:Math.min(52,p.height-oy);
   ids=[];colors=new Map();
   p.cells.forEach((c,i)=>{
    const x=i%p.width-ox,y=Math.floor(i/p.width)-oy;
    if(c<0||x<0||x>=w||y<0||y>=h)return;
    ids.push(i);if(!colors.has(c))colors.set(c,[]);colors.get(c).push(i);
   });
   paint.replaceChildren(...Array.from(colors.keys(),c=>new Option(p.colors[c].code,c)));
   if(colors.has(prefer))paint.value=prefer;
   render();
  }
  function render(){
   const chosen=+paint.value,list=colors.get(chosen)||[],left=list.filter(i=>!marks.has(i));
   q('#made').textContent=t('已完成 ','Done ')+marks.size+' / '+p.total;
   q('#remaining').textContent=t('剩余 ','Left ')+(p.total-marks.size);
   q('progress').max=p.total;q('progress').value=marks.size;
   q('#undoMake').disabled=!past.length;
   q('#allColor').disabled=!list.length;q('#allColor').textContent=left.length?t('标完本色','Finish color'):t('取消标记','Unmark');
   q('i').style.background=p.colors[chosen]?.hex||'';
   for(const o of paint.options){
    const a=colors.get(+o.value);o.textContent=(p.colors[+o.value].transparent?t('透明包边','Clear border'):p.colors[+o.value].code)+' · '+a.filter(i=>marks.has(i)).length+'/'+a.length;
   }
   cell=Math.max(4,Math.floor((q('.paper').clientWidth-2)/Math.max(1,w)))*z;
   cell=Math.min(38,cell);
   const W=Math.max(1,w*cell),H=Math.max(1,h*cell),scale=Math.min(2,4000/Math.max(W,H));
   canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);canvas.style.width=W+'px';canvas.style.height=H+'px';canvas.style.maxWidth='none';ctx.scale(scale,scale);
   for(const i of ids){
    const x=(i%p.width-ox)*cell,y=(Math.floor(i/p.width)-oy)*cell,c=p.colors[p.cells[i]],active=p.cells[i]===chosen;
    ctx.globalAlpha=active?1:.23;ctx.fillStyle=c.hex;ctx.fillRect(x,y,cell,cell);ctx.globalAlpha=1;
    ctx.strokeStyle=active?'#173f32':'#ffffff80';ctx.strokeRect(x,y,cell,cell);
    if(marks.has(i)||cell>=23){
     ctx.fillStyle=c.rgb[0]*.3+c.rgb[1]*.6+c.rgb[2]*.1>142?'#172f27':'white';ctx.font='bold '+cell*(marks.has(i)?.72:.3)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(marks.has(i)?'✓':c.code,x+cell/2,y+cell/2);
    }
   }
   title();
   saved={marks:[...marks],board:board.value,color:chosen,z};try{localStorage.setItem(key,JSON.stringify(saved));q('#saveNote').textContent=!ids.length?t('本板留空','Empty board'):t('点格子标记或取消 · 本机已保存','Tap to toggle · Saved on device')}
   catch{q('#saveNote').textContent=t('保存失败，请检查本机空间','Could not save progress')}
  }
  function change(a,on){past.push([a,on]);for(const i of a)on?marks.add(i):marks.delete(i);render()}
  canvas.onclick=e=>{
   const x=Math.floor(e.offsetX/cell),y=Math.floor(e.offsetY/cell),i=(y+oy)*p.width+x+ox;
   if(!ids.includes(i))return;
   paint.value=p.cells[i];change([i],!marks.has(i));
  };
  q('#allColor').onclick=()=>{const a=colors.get(+paint.value),left=a.filter(i=>!marks.has(i));change(left.length?left:a,!!left.length)};
  q('#undoMake').onclick=()=>{const [a,on]=past.pop();for(const i of a)on?marks.delete(i):marks.add(i);render()};
  q('#nextColor').onclick=()=>{
   const a=[...colors.keys()],j=a.indexOf(+paint.value);
   const next=a.slice(j+1).concat(a.slice(0,j+1)).find(c=>colors.get(c).some(i=>!marks.has(i)));
   if(next!==undefined){paint.value=next;render()}else q('#saveNote').textContent=t('当前范围已完成','This section is complete');
  };
  q('#more').onclick=()=>{z=Math.min(10,z+1);render()};q('#less').onclick=()=>{z=Math.max(1,z-1);render()};
  board.onchange=()=>loadBoard(+paint.value);paint.onchange=render;
  loadBoard(saved.color);
 };
}
