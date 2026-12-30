// Keep the file and the most recent frame in memory only. Saved projects contain the crop.
const ChartCrop=(()=>{
 'use strict';
 const t=StudioSession.tr;
 let kind=new URLSearchParams(location.search).get('import')==='chart'?'chart':'photo',last=null;
 const modes=document.createElement('div');
 modes.className='import-modes';
 modes.innerHTML='<button id="fromPhoto"></button><button id="fromGrid"></button>';
 const hint=document.createElement('p');hint.className='import-hint';
 const sample=document.createElement('button');sample.className='sample-button';sample.id='chartSample';
 const again=document.createElement('button');again.id='cropAgain';again.className='sample-button';
 $('dropzone').before(modes,hint);
 modes.after($('visit'));
 const intro=document.querySelector('.intro > div');
 const chartIntro=document.createElement('div');
 intro.after(chartIntro);
 $('dropzone').after(again,sample);
 function sync(){
  const grid=kind==='chart';
  document.body.classList.toggle('recognizing',grid);
  intro.hidden=grid;chartIntro.hidden=!grid;
  chartIntro.innerHTML='<div class="eyebrow">'+t('拼豆图纸识别','Read a bead chart')+'</div><h1>'+
    t('选一个色号，<br class="mobile-break">看清每颗豆的位置','Pick a color,<br class="mobile-break">find every bead')+
    '<span>'+t('。','.')+'</span></h1><p>'+t('保留原图行列和空格，按色号统计颗数。','Keep the original grid and blank cells. See how many beads you need for each color.')+'</p>';
  $('fromPhoto').textContent=t('照片制图','Photo');
  $('fromGrid').textContent=t('识别图纸','Read chart');
  $('fromPhoto').setAttribute('aria-pressed',!grid);
  $('fromGrid').setAttribute('aria-pressed',grid);
  $('paidCutout').hidden=$('sample').hidden=grid;
  document.querySelector('.photo-tips').hidden=grid;
  sample.hidden=!grid;
  sample.textContent=t('试试带坐标和色卡的小猫图纸 →','Try a chart with labels and a color key →');
  again.hidden=!last;
  again.textContent=t('重新框选上次的原图 ↗','Reopen original crop ↗');
  $('uploadTitle').textContent=grid?t('选择图纸或截图','Choose a chart or screenshot'):t('选择照片','Choose a photo');
  $('dropzone').setAttribute('aria-label',$('uploadTitle').textContent);
  hint.textContent=grid?t('只框选图纸网格，框外的坐标和色卡不计入用量。','Frame just the grid. Leave coordinates and the color key outside.'):t('先裁切照片，再调整细节或在本机抠图。','Crop first, then set detail or cut out the subject.');
 }
 $('fromPhoto').onclick=()=>{kind='photo';sync()};
 $('fromGrid').onclick=()=>{kind='chart';sync()};
 sample.onclick=async()=>{
  if(!planner.valid())return;
  try{
   const res=await fetch('chart-example.png');
   if(!res.ok)throw Error();
   file(new File([await res.blob()],'cat-chart.png',{type:'image/png'}));
  }catch{fileNotice(t('示例读取失败，请重新选择。','Sample unavailable. Try another image.'))}
 };
 again.onclick=()=>{if(last)file(last.file,false,last.selection)};
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 sync();
 function remember(file,selection){
  last=file?{file,selection}:null;
  kind=selection.grid?'chart':'photo';sync();
 }
 function forget(){last=null;kind=state.chartGrid?'chart':'photo';sync()}
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const copy=b=>({left:b.left,top:b.top,right:b.right,bottom:b.bottom});
 const w=b=>b.right-b.left,h=b=>b.bottom-b.top;
 // Read from the selected rectangle in source coordinates, independent of display zoom.
 function raster(image,b,limit){
  const scale=Math.min(1,Math.sqrt(limit/(w(b)*h(b))),7500/Math.max(w(b),h(b)));
  const c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(w(b)*scale));c.height=Math.max(1,Math.round(h(b)*scale));
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,b.left,b.top,w(b),h(b),0,0,c.width,c.height);
  const data=ctx.getImageData(0,0,c.width,c.height);
  c.width=c.height=1;return data;
 }
 function open(image,{previous,mode='chart',countOnly=false}={}){
  const W=image.naturalWidth,H=image.naturalHeight,full={left:0,top:0,right:W,bottom:H};
  if(W*H>40000000)throw Error(t('图片过大，请换一张图片。','Image too large.'));
  let box=previous?copy(previous.box):copy(full);
  let isChart=previous?!!previous.grid:mode==='chart',guide=previous?.guide||null;
  let grid=null,review=false,zoom=1,dx=0,dy=0,view,tool='erase',drag=null;
  let edits=[],lastRead=previous,activeEdge='bottom',changes=null;
  const d=document.createElement('dialog');d.id='cropper';d.setAttribute('aria-labelledby','cropHeading');
  const q=id=>d.querySelector('#'+id);
  d.innerHTML=`
   <div class="cr-head"><div><small>${countOnly?t('个人速度','Personal pace'):t('图片导入','Image import')}</small>
    <h2 id="cropHeading" tabindex="-1" autofocus></h2></div><button id="crClose" aria-label="${t('关闭','Close')}">×</button></div>
   <div class="cr-layout">
    <div class="cr-left">
     <div id="crBoard"><canvas id="crCanvas" aria-label="${t('框选或逐格修整图纸','Frame the source or edit cells')}"></canvas></div>
     <div class="cr-tools"><strong id="crSize"></strong>
      <button id="crPan" aria-pressed="false">${t('平移','Pan')}</button>
      <button id="crMinus" aria-label="${t('缩小','Zoom out')}">−</button>
      <button id="crFit" aria-label="${t('显示全图','Fit image')}">100%</button>
      <button id="crPlus" aria-label="${t('放大','Zoom in')}">＋</button>
     </div>
    </div>
    <div class="cr-side">
     <div id="crSelect">
      <div class="import-modes" ${countOnly?'hidden':''}><button id="crPhoto">${t('照片制图','Photo')}</button><button id="crGrid">${t('识别图纸','Read chart')}</button></div>
      <p id="crHelp"></p>
      <div class="cr-options" id="crOptions">
       <div class="cr-pair"><button id="crMatch">${t('贴合网格','Find grid')}</button>
        <label><input type="checkbox" id="crSnap">${t('吸附网格','Snap to grid')}</label></div>
       <div class="cr-pair cr-dims"><label>${t('列数','Cols')}<input id="crCols" type="number" min="1" max="600" inputmode="numeric" placeholder="—"></label>
        <label>${t('行数','Rows')}<input id="crRows" type="number" min="1" max="600" inputmode="numeric" placeholder="—"></label></div>
      </div>
      <div class="cr-fine"><select id="crSide" aria-label="${t('微调选框边缘','Fine-tune crop edge')}">
       ${['left','right','top','bottom'].map((s,i)=>'<option value="'+s+'">'+t(['左边','右边','上边','下边'][i],['Left','Right','Top','Bottom'][i])+'</option>').join('')}</select>
       <button id="crLess">${t('内收','Inset')}</button><button id="crMore">${t('外扩','Outset')}</button>
      </div>
     </div>
     <div id="crReview" hidden>
      <div id="crSummary" role="status"></div>
      <div class="cr-pair"><button id="crErase">${t('逐格擦除','Erase')}</button><button id="crRestore">${t('逐格恢复','Restore')}</button></div>
      <div class="cr-pair"><button id="crUndo">↶ ${t('撤销一笔','Undo stroke')}</button><button id="crResetCells">${t('还原全部','Reset edits')}</button></div>
      <label><input type="checkbox" id="crWhite">${t('把空白白格也计为白豆','Count blank white cells as beads')}</label>
      <p>${t('浅灰底纹表示空格。请核对白豆与浅色格。按格内颜色匹配色卡，不读取印刷色号。','Shaded cells are empty. Check whites and pale fills. Colors are matched by fill, not printed codes.')}</p>
     </div>
     <small id="crNote" role="status"></small>
    </div>
   </div>
   <div class="cr-actions"><button id="crReset"></button><button id="crNext"></button></div>`;
  document.body.append(d);
  const canvas=q('crCanvas'),ctx=canvas.getContext('2d'),cols=q('crCols'),rows=q('crRows'),snap=q('crSnap');
  q('crSide').value=activeEdge;
  if(previous?.grid){cols.value=previous.grid.cols;rows.value=previous.grid.rows;snap.checked=!!guide;q('crWhite').checked=!!previous.white}
  const note=(a='',b='')=>{q('crNote').textContent=t(a,b)};
  const dims=()=>GridImport.valid(+cols.value,+rows.value);
  const ptrs=new Map();
  const pitchX=()=>w(guide)/guide.cols,pitchY=()=>h(guide)/guide.rows;
  const snapping=()=>isChart&&snap.checked&&guide;
  function measure(){
   if(snapping()){
    cols.value=Math.max(1,Math.round(w(box)/pitchX()));
    rows.value=Math.max(1,Math.round(h(box)/pitchY()));
   }
  }
  function align(){
   if(!guide)return;
   for(const key of ['left','right','top','bottom']){
    const x=key==='left'||key==='right',origin=x?guide.left:guide.top,p=x?pitchX():pitchY();
    const target=origin+Math.round((box[key]-origin)/p)*p;
    if(Math.abs(target-box[key])<p*.51)box[key]=clamp(target,0,x?W:H);
   }
   if(w(box)<1||h(box)<1)box=copy(guide);
   measure();draw();
  }
  function detect(){
   try{
    const pad=Math.ceil(Math.max(w(box),h(box))*.035);
    const region={left:Math.max(0,box.left-pad),top:Math.max(0,box.top-pad),right:Math.min(W,box.right+pad),bottom:Math.min(H,box.bottom+pad)};
    const raw=raster(image,region,5500000);
    const match=GridImport.detect(raw);
    if(match){
     const sx=w(region)/raw.width,sy=h(region)/raw.height;
     guide={left:region.left+sx*match.left,top:region.top+sy*match.top,
      right:region.left+sx*match.right,bottom:region.top+sy*match.bottom,cols:match.cols,rows:match.rows};
     // A manual crop takes precedence over matching lines in adjacent numbered margins.
     const manual=w(box)<W||h(box)<H;
     snap.checked=true;
     if(manual){
      for(const key of ['left','right','top','bottom']){
       const p=key==='left'||key==='right'?pitchX():pitchY();
       if(Math.abs(box[key]-guide[key])<p*0.45)box[key]=guide[key];
       else if(key==='left'||key==='top')box[key]=Math.max(box[key],guide[key]);
       else box[key]=Math.min(box[key],guide[key]);
      }
      align();
     }else{box=copy(guide);measure()}
     note('已贴合网格，请核对四边和行列数。','Check the detected edges and grid dimensions.');
     draw();return;
    }
   }catch{}
   snap.checked=false;guide=null;
   note('未找到完整网格。请框住格子并填入列数和行数。','Grid unclear. Frame the cells and enter columns and rows.');
   draw();
  }
  function selectMode(chart,auto=false){
   isChart=chart;
   if(!countOnly)d.querySelector('.cr-head small').textContent=chart?t('识别图纸 · 1 / 3','Read chart · 1 / 3'):t('第 1 步，共 4 步','Step 1 of 4');
   q('crGrid').setAttribute('aria-pressed',chart);q('crPhoto').setAttribute('aria-pressed',!chart);
   q('crOptions').hidden=!chart;
   q('cropHeading').textContent=chart?t('框选图纸网格','Frame your grid'):t('裁切照片','Crop your photo');
   q('crHelp').textContent=chart?t('拖动四角或边框，把四周坐标和底部色卡留在框外。','Drag edges or corners. Leave coordinate labels and the color key outside.'):t('拖动边框裁切，拖动框内移动选区。原图会保留。','Drag edges to crop or move the frame from inside. Your original stays intact.');
   q('crReset').textContent=t('复原整图','Reset crop');
   note();
   if(chart&&auto)detect();
   draw();
  }
  function setTool(next){
   tool=next;
   q('crPan').setAttribute('aria-pressed',tool==='pan');
   q('crErase').setAttribute('aria-pressed',tool==='erase');
   q('crRestore').setAttribute('aria-pressed',tool==='restore');
   canvas.style.cursor=tool==='pan'?'grab':'crosshair';
  }
  function fit(){dx=dy=0;zoom=1;if(tool==='pan')setTool(review?'erase':'crop');draw()}

  function changeZoom(z,x=view.w/2,y=view.h/2){
   const next=clamp(z,1,16),r=next/zoom;
   dx=(dx+view.w/2-x)*r+x-view.w/2;dy=(dy+view.h/2-y)*r+y-view.h/2;
   zoom=next;if(zoom===1){dx=dy=0;if(tool==='pan')setTool(review?'erase':'crop')}
   draw();
  }
  function draw(){
   if(!d.open)return;
   const W0=review?grid.cols:W,H0=review?grid.rows:H;
   const a=canvas.clientWidth,b=canvas.clientHeight;
   if(a<1||b<1)return;
   const dpr=Math.min(3,window.devicePixelRatio||1);
   if(canvas.width!==Math.round(a*dpr)||canvas.height!==Math.round(b*dpr)){
    canvas.width=Math.round(a*dpr);canvas.height=Math.round(b*dpr);
   }
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,a,b);
   const pad=review?8:18;
   const s=Math.min((a-2*pad)/W0,(b-2*pad)/H0)*zoom;
   const limitX=Math.max(0,(W0*s-a)/2+pad),limitY=Math.max(0,(H0*s-b)/2+pad);
   dx=clamp(dx,-limitX,limitX);dy=clamp(dy,-limitY,limitY);
   const u=(a-W0*s)/2+dx,v=(b-H0*s)/2+dy;
   view={s,u,v,w:a,h:b};
   q('crMinus').disabled=zoom<=1;q('crPlus').disabled=zoom>=16;
   q('crFit').textContent=Math.round(100*zoom)+'%';
   q('crPan').disabled=zoom<=1;
   if(review){drawGrid();return}
   canvas.dataset.frame=JSON.stringify(copy(box));
   ctx.drawImage(image,u,v,W*s,H*s);
   const l=u+box.left*s,r=u+box.right*s,top=v+box.top*s,bt=v+box.bottom*s;
   ctx.beginPath();ctx.rect(u,v,W*s,H*s);ctx.rect(l,top,r-l,bt-top);
   ctx.fillStyle='rgba(13,39,33,.60)';ctx.fill('evenodd');
   if(isChart&&dims()){
    const nx=+cols.value,ny=+rows.value;
    ctx.lineWidth=.7;ctx.strokeStyle='rgba(0,86,74,.46)';ctx.beginPath();
    for(let i=1;i<nx;i++){const x=l+(r-l)*i/nx;ctx.moveTo(x,top);ctx.lineTo(x,bt)}
    for(let j=1;j<ny;j++){const y=top+(bt-top)*j/ny;ctx.moveTo(l,y);ctx.lineTo(r,y)}
    ctx.stroke();
   }
   ctx.lineWidth=3.5;ctx.strokeStyle='#fff';ctx.strokeRect(l,top,r-l,bt-top);
   ctx.lineWidth=2;ctx.strokeStyle='#00685c';ctx.strokeRect(l,top,r-l,bt-top);
   for(const x of [l,(l+r)/2,r])for(const y of [top,(top+bt)/2,bt]){
    if(x!==l&&x!==r&&y!==top&&y!==bt)continue;
    ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.stroke();
   }
   if(drag?.edge&&drag.point){
    const {x,y}=drag.point;
    const cx=x>a/2?47:a-47,cy=47;
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,40,0,Math.PI*2);ctx.clip();
    ctx.fillStyle='#fff';ctx.fill();
    ctx.drawImage(image,cx-(x-u)*3,cy-(y-v)*3,W*s*3,H*s*3);
    ctx.strokeStyle='#00685c';ctx.lineWidth=1.5;ctx.strokeRect(cx+(l-x)*3,cy+(top-y)*3,(r-l)*3,(bt-top)*3);
    ctx.restore();ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke();
   }
   q('crSize').textContent=isChart&&dims()?cols.value+t(' 列 × ',' × ')+rows.value+t(' 行',' grid'):Math.round(w(box))+' × '+Math.round(h(box))+t(' 像素',' px');
   q('crNext').textContent=isChart?t('检查格子 →','Check cells →'):w(box)===W&&h(box)===H?t('使用整张照片 →','Use full photo →'):t('使用选区 →','Use crop →');
  }

  function drawGrid(){
   const {s,u,v}=view,{cols:n,rows:m,occupied,pixels}=grid;
   ctx.fillStyle='#eef1ea';ctx.fillRect(u,v,n*s,m*s);
   let count=0;
   for(let i=0;i<occupied.length;i++){
    count+=occupied[i];
    const x=u+(i%n)*s,y=v+Math.floor(i/n)*s;
    if(x<-s||y<-s||x>view.w||y>view.h)continue;
    const k=i*4;
    if(occupied[i]){
     ctx.fillStyle='rgb('+pixels[k]+','+pixels[k+1]+','+pixels[k+2]+')';
     ctx.fillRect(x,y,s+.15,s+.15);
    }else{
     if(pixels[k+3]&&pixels[k]+pixels[k+1]+pixels[k+2]<740){
      ctx.fillStyle='rgba(40,61,54,.16)';ctx.fillRect(x,y,s,s);
     }
     if(s>5){
      ctx.fillStyle='#b4c1b7';ctx.beginPath();ctx.arc(x+s/2,y+s/2,Math.min(1.3,s*.11),0,Math.PI*2);ctx.fill();
     }
    }
   }
   ctx.strokeStyle='rgba(42,71,57,.28)';ctx.lineWidth=.6;ctx.beginPath();
   for(let i=0;i<=n;i++){ctx.moveTo(u+i*s,v);ctx.lineTo(u+i*s,v+m*s)}
   for(let j=0;j<=m;j++){ctx.moveTo(u,v+j*s);ctx.lineTo(u+n*s,v+j*s)}
   ctx.stroke();
   q('crSize').textContent=n+t(' 列 × ',' × ')+m+t(' 行',' grid');
   const text=count.toLocaleString()+t(' 颗',' beads')+'  ·  '+(n*m-count).toLocaleString()+t(' 个空格',' empty');
   if(q('crSummary').textContent!==text)q('crSummary').textContent=text;
   q('crUndo').disabled=!edits.length;
   q('crNext').disabled=!count||(!countOnly&&count>20000);
   if(!count)note('请恢复至少一颗豆。','Restore at least one cell.');
   else if(!countOnly&&count>20000)note('超过两万颗，请缩小选区。','Over 20,000 beads. Select a smaller area.');
   
   else note();
  }
  let originalMask;
  function resetCells(){
   grid.occupied=originalMask.slice();
   if(q('crWhite').checked)grid.occupied.forEach((_,i)=>grid.occupied[i]=+(grid.pixels[4*i+3]>0));
  }
  function scan(){
   if(!dims()){
    note('请填入 1 至 600 的整数行列数，最多 65,000 格。','Enter 1–600 for each side, up to 65,000 cells.');
    (!+cols.value?cols:rows).focus();return;
   }
   if(w(box)<+cols.value||h(box)<+rows.value){
    note('选区像素不足，请核对行列数或换用清晰原图。','Too few pixels. Check dimensions or use a larger image.');return;
   }
   const same=lastRead?.grid&&Object.keys(box).every(k=>lastRead.box[k]===box[k])&&lastRead.grid.cols===+cols.value&&lastRead.grid.rows===+rows.value;
   try{
    if(!same){
     grid=GridImport.read(raster(image,box,6400000),+cols.value,+rows.value);
     originalMask=grid.occupied.slice();resetCells();edits=[];
    }else{
     grid={...lastRead.grid,occupied:lastRead.grid.occupied.slice()};
     originalMask=lastRead.originalMask;edits=lastRead.edits.slice();
    }
   }catch{note('无法读取选区，请核对行列数。','Cannot read the selection. Check the cell counts.');return}
   review=true;q('crSelect').hidden=true;q('crReview').hidden=false;
   if(!countOnly)d.querySelector('.cr-head small').textContent=t('识别图纸 · 2 / 3','Read chart · 2 / 3');
   q('cropHeading').textContent=t('检查与修整','Check and refine');
   q('crReset').textContent=t('← 重新框选','← Reframe');
   q('crNext').textContent=countOnly?t('使用颗数','Use count'):t('按色找豆 →','Find by color →');
   setTool('erase');fit();
  }
  function snapshot(){
   return {grid:review?grid:null,guide:snapping()?guide:null,box:copy(box),edits:edits.slice(),originalMask,
    white:q('crWhite').checked,count:review?grid.occupied.reduce((a,b)=>a+b,0):null};
  }
  function record(m){
   if(!m?.size)return;
   edits.push({m,white:q('crWhite').checked});
   if(edits.length>100)edits.shift();
   draw();
  }
  function resetMask(toggle){
   const old=grid.occupied;
   resetCells();const m=new Map();
   // Toggling the blank-white convention must not reinstate an erased colored cell.
   if(toggle)originalMask.forEach((ink,i)=>{if(ink)grid.occupied[i]=old[i]});
   old.forEach((v,i)=>{if(v!==grid.occupied[i])m.set(i,v)});
   if(m.size||toggle){
    edits.push({m,white:toggle?!q('crWhite').checked:q('crWhite').checked});
    if(edits.length>100)edits.shift();
   }
   draw();
  }
  function undo(){
   if(!review||drag||!edits.length)return;
   const last=edits.pop();last.m.forEach((v,i)=>grid.occupied[i]=v);
   q('crWhite').checked=last.white;draw();
  }
  function stroke(point){
   const {u,v,s}=view;
   const x=(point.x-u)/s,y=(point.y-v)/s;
   const start=drag.last||{x,y};
   const steps=Math.max(1,Math.ceil(2*Math.hypot(x-start.x,y-start.y)));
   for(let a=1;a<=steps;a++){
    const col=Math.floor(start.x+(x-start.x)*a/steps),row=Math.floor(start.y+(y-start.y)*a/steps);
    if(col<0||row<0||col>=grid.cols||row>=grid.rows)continue;
    const i=row*grid.cols+col,value=+(tool==='restore');
    if(!grid.pixels[i*4+3]||grid.occupied[i]===value)continue;
    if(!changes.has(i))changes.set(i,grid.occupied[i]);
    grid.occupied[i]=value;
   }
   drag.last={x,y};draw();
  }
  function moveEdge(key,value){
   const x=['left','right'].includes(key),p=snapping()?(x?pitchX():pitchY()):1;
   if(snapping()){
    const start=x?guide.left:guide.top;
    value=start+Math.round((value-start)/p)*p;
   }else value=Math.round(value);
   const minSize=snapping()?p:1;
   if(key==='left')box.left=clamp(value,0,box.right-minSize);
   if(key==='right')box.right=clamp(value,box.left+minSize,W);
   if(key==='top')box.top=clamp(value,0,box.bottom-minSize);
   if(key==='bottom')box.bottom=clamp(value,box.top+minSize,H);
  }
  function nudge(dir){
   const key=q('crSide').value;
   const step=snapping()?(['left','right'].includes(key)?pitchX():pitchY()):1;
   moveEdge(key,box[key]+dir*step*(['left','top'].includes(key)?1:-1));
   measure();note();draw();
  }
  const position=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  const gesture=()=>{
   const [a,b]=ptrs.values();
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  };
  canvas.onpointerdown=e=>{
   if(e.button!==0||!view)return;
   const p=position(e);canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,p);
   if(ptrs.size>1){
    changes?.forEach((v,i)=>grid.occupied[i]=v);
    if(drag?.box){box=copy(drag.box);measure()}
    changes=null;drag={pinch:gesture()};draw();return;
   }
   drag={p,dx,dy,box:copy(box)};
   if(tool==='pan'){drag.pan=true;return}
   if(review){changes=new Map();stroke(p);return}
   const {s,u,v}=view,l=u+box.left*s,r=u+box.right*s,top=v+box.top*s,b=v+box.bottom*s;
   const tol=e.pointerType==='mouse'?12:21;
   const near=(a,b,c)=>Math.min(Math.abs(c-a),Math.abs(c-b))<=tol;
   const edges=[];
   if(near(l,r,p.x)&&p.y>top-tol&&p.y<b+tol)edges.push(p.x<(l+r)/2?'left':'right');
   if(near(top,b,p.y)&&p.x>l-tol&&p.x<r+tol)edges.push(p.y<(top+b)/2?'top':'bottom');
   if(edges.length){
    drag.edge=edges;activeEdge=edges[0];q('crSide').value=activeEdge;
   }else if(p.x>=l&&p.x<=r&&p.y>=top&&p.y<=b)drag.move=true;
   else drag.pan=true;
  };
  canvas.onpointermove=e=>{
   if(!ptrs.has(e.pointerId)||!drag)return;
   const p=position(e);ptrs.set(e.pointerId,p);
   if(drag.pinch){
    if(ptrs.size<2)return;
    const a=drag.pinch,b=gesture();dx+=b.x-a.x;dy+=b.y-a.y;
    changeZoom(zoom*b.d/a.d,b.x,b.y);drag.pinch=b;return;
   }
   const x=p.x-drag.p.x,y=p.y-drag.p.y;
   if(drag.pan){dx=drag.dx+x;dy=drag.dy+y;draw();return}
   if(review){stroke(p);return}
   const base=drag.box,{s}=view;
   if(drag.edge){
    for(const key of drag.edge)moveEdge(key,base[key]+(['left','right'].includes(key)?x:y)/s);
    drag.point=p;
   }else if(drag.move){
    const px=snapping()?pitchX():1,py=snapping()?pitchY():1;
    const a=clamp(Math.round(x/s/px)*px,-base.left,W-base.right),b=clamp(Math.round(y/s/py)*py,-base.top,H-base.bottom);
    box={left:base.left+a,right:base.right+a,top:base.top+b,bottom:base.bottom+b};
   }
   measure();note();draw();
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(!ptrs.delete(e.pointerId)||ptrs.size)return;
   if(changes)record(changes);changes=null;drag=null;draw();
  };
  q('crFit').onclick=fit;
  q('crPlus').onclick=()=>changeZoom(zoom*1.6);
  q('crMinus').onclick=()=>changeZoom(zoom/1.6);
  q('crPan').onclick=()=>setTool(tool==='pan'?(review?'erase':'crop'):'pan');
  q('crPhoto').onclick=()=>selectMode(false);
  q('crGrid').onclick=()=>selectMode(true,!guide&&!dims());
  q('crMatch').onclick=detect;
  snap.onchange=()=>{
   if(!snap.checked){note();return}
   if(dims()){
    guide={...copy(box),cols:+cols.value,rows:+rows.value};
    note('已按当前行列吸附。','Snapping to the current cell spacing.');
    draw();
   }else detect();
  };
  for(const field of [cols,rows])field.oninput=()=>{snap.checked=false;note();draw()};
  q('crLess').onclick=()=>nudge(1);
  q('crMore').onclick=()=>nudge(-1);
  q('crErase').onclick=()=>setTool('erase');
  q('crRestore').onclick=()=>setTool('restore');
  q('crUndo').onclick=undo;
  q('crResetCells').onclick=()=>resetMask(false);
  q('crWhite').onchange=()=>resetMask(true);
  d.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&review){e.preventDefault();undo()}};
  q('crReset').onclick=()=>{
   if(review){
    lastRead=snapshot();review=false;
    q('crSelect').hidden=false;q('crReview').hidden=true;q('crNext').disabled=false;
   }else{
    box=copy(full);snap.checked=false;cols.value=rows.value='';guide=null;
   }
   setTool('crop');selectMode(isChart);fit();
  };
  const observer=new ResizeObserver(draw);observer.observe(canvas);
  return new Promise(resolve=>{
   function close(result){observer.disconnect();d.close();d.remove();resolve(result)}
   d.oncancel=e=>{e.preventDefault();close(null)};
   q('crClose').onclick=()=>close(null);
   q('crNext').onclick=()=>{
    if(drag)return;
    if(isChart&&!review){scan();return}
    if(!isChart){
     const pixels=raster(image,box,1600*1600).data;
     if(!pixels.some((v,i)=>i%4===3&&v>=128)){
      note('选区内没有可见图像，请重新框选。','The crop is transparent. Select a visible area.');return;
     }
    }
    close(snapshot());
   };
   d.showModal();setTool('crop');selectMode(isChart,false);
   if(isChart&&!previous)requestAnimationFrame(()=>{
    if(d.open&&isChart&&!review&&!drag&&!dims()&&w(box)===W&&h(box)===H)detect();
   });
  });
 }
 return {mode:()=>kind,remember,forget,open};
})();
