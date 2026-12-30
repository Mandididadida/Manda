'use strict';
const E=BeadEngine,$=id=>document.getElementById(id);
const state={tone:'neutral',raw:null,source:null,levels:[],pattern:null,mode:'none',view:'chart',experience:'beginner',selected:null,zoom:1,x:0,y:0,image:null,matched:false,expanded:false,autoColor:true};
let creditJob=null,creditPending=false;
let task=0,debounce,pendingRebuild=false,imageTask=0,previousUrl;
function brandLabel(){return state.brandMatch?.matched?state.brandMatch.name+' · 社区参考色卡':'通用配色 · 未匹配品牌色号'}
const brandList=$('brandList');
for(const option of BeadBrands.options)brandList.add(new Option(option.label,option.value));
brandList.add(new Option('手动输入','custom'));
let manualBrand='';
function setBrand(value,manual=!BeadBrands.options.some(o=>o.value===value)){
 const input=$('brand');
 input.hidden=!manual;
 input.value=value;
 if(manual)manualBrand=value;
 brandList.value=manual?'custom':value;
 matchBrand();
}
brandList.onchange=()=>{
 const manual=brandList.value==='custom';
 setBrand(manual?manualBrand:brandList.value,manual);
 if(manual){$('brand').focus();$('brand').select()}
 schedule(false);
};
function matchBrand(){
 state.brandMatch=BeadBrands.resolve($('brand').value);state.matched=state.brandMatch.matched;
 $('brandNote').textContent=state.brandMatch.note;
}
function time(){if(!state.pattern)return;const p=state.pattern;
 $('time').textContent=Making.minutes(p.total,p.colors.filter(c=>c.count).length,StudioSession.speed())+StudioSession.tr(' 分钟',' min');
 $('timeNote').textContent=StudioSession.note();planner.forecast();}
function notify(message){$('status').textContent=message}
function fileNotice(message){$('fileNotice').textContent=message}
async function build(rebuild){
 if(!state.raw)return;const current=++task;$('busy').hidden=false;
 await new Promise(r=>setTimeout(r,25));if(current!==task)return;
 try{
  matchBrand();
  const access=BeadMembership.policy(Membership.isPro()),safe=BeadMembership.clamp(Membership.isPro(),{mode:state.mode,expanded:state.expanded,maxColors:$('colors').value});state.mode=safe.mode;state.expanded=safe.expanded;$('colors').max=access.colors;$('colors').value=safe.maxColors;
  if(rebuild){state.source=E.prepare(E.tone(state.raw.data,state.tone),state.raw.width,state.raw.height,false);if(state.chartGrid)Object.assign(state.source,{chartGrid:true,x0:0,y0:0,cropW:state.raw.width,cropH:state.raw.height});
   state.levels=E.levels(state.source,state.mode,state.expanded?20000:10000)}
  if(state.newSample){state.firstSample=true;$('amount').value=E.initialAmount(state.levels);state.newSample=false}
  if(state.restoreTotal){
   $('amount').value=E.amountForTotal(state.levels,state.restoreTotal);
   state.restoreTotal=null;
  }
  const planData=planner.choose(access),{level,levels}=planData;state.allowed=levels;const min=levels[0].total,max=levels.at(-1).total;
  if(state.autoColor){$('colors').value=E.autoColors(state.source,level.total,access.colors);$('colorValue').textContent=$('colors').value}
  $('autoColors').textContent=state.autoColor?'自动配色 · 已开启':'恢复自动配色';$('autoColors').setAttribute('aria-pressed',String(state.autoColor));
  const generated=planData.current(level);correct.bind(generated,planData);planData.report(generated);sizeGuide.show(document.querySelector('.range-labels'),generated);

  state.pattern=generated;state.selected=null;$('clearColor').hidden=true;$('colorFocus').hidden=true;
  $('amount').disabled=false;$('empty').hidden=true;$('pattern').hidden=false;
  const p=state.pattern;$('total').textContent=p.total.toLocaleString();$('minCount').textContent=min.toLocaleString()+' 颗';$('maxCount').textContent=max.toLocaleString()+' 颗';$('difficulty').textContent=p.total<1000?'轻松入门':p.total<4000?'慢慢进阶':'耐心挑战';
  $('gridInfo').textContent=p.width+' × '+p.height+' 格 · '+p.colors.filter(c=>c.count).length+' 种颜色';$('previewBadge').textContent=state.view==='original'?'原始图片':state.view==='chart'?'每格一颗 · 色号图纸':'包边预览 · 已计入用量';
  $('materialNote').textContent='点击颜色单独定位，再点一次恢复。'+(state.matched?' '+state.brandMatch.name+' 色号':' 通用编号，待匹配品牌');
  $('borderNote').textContent=p.borderCount?'已计入 '+p.borderCount+' 颗透明包边豆（色号待匹配）。效果为排豆示意。':'未添加包边。选择半包边或全包边，可对比当前作品效果。';
  $('plans').replaceChildren(...E.plans(levels,p.total).map(plan=>{
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-pressed',String(plan.active));
    const option=plan.total===p.total?p:planData.chart(levels.find(x=>x.total===plan.total));
    const {work,colors}=Making.timing(option,StudioSession.speed());
    const tr=StudioSession.tr;
    button.textContent=tr(plan.label,BeadLocale.translate(plan.label))+'\n'+plan.total+tr(' 颗',' beads')+'\n'+tr(colors+' 色',colors+' colors')+'\n'+work+tr(' 分钟',' min');
    button.title=plan.grid+' · '+BeadBoards.plan(option.width,option.height).count+tr(' 块板',' boards');
    button.onclick=()=>{planner.free();$('amount').value=E.amountForTotal(state.levels,plan.total);schedule(false)};
    return button;
  }));
  updateBoards();swatches();time();reset();renderBorderPreviews();notify('');window.studioSaved?.(creditJob);showMaker(p);
 }catch(e){notify(e.message||'生成失败，请换一张图片重试。');}
 finally{if(current===task)$('busy').hidden=true}
}
function schedule(rebuild){pendingRebuild=pendingRebuild||rebuild;if(debounce)return;debounce=setTimeout(()=>{debounce=null;const refresh=pendingRebuild;pendingRebuild=false;build(refresh)},80)}
function swatches(){
 const p=state.pattern;$('swatches').replaceChildren();$('colorCount').textContent=p.colors.filter(c=>c.count).length+' 色';
 p.colors.filter(c=>c.count).sort((a,b)=>b.count-a.count).forEach(c=>{const b=document.createElement('button');b.className='swatch';b.dataset.code=c.code;b.setAttribute('aria-pressed','false');b.title=(c.transparent?'透明包边豆，色号待匹配':c.code)+' · '+c.count+' 颗';const chip=document.createElement('span');chip.className='swatch-color';chip.style.background=c.hex;chip.style.color=c.rgb[0]*.299+c.rgb[1]*.587+c.rgb[2]*.114>145?'#25382b':'#fff';chip.textContent=c.transparent?'透明':c.code;const count=document.createElement('span');count.className='swatch-count';count.textContent=c.count+' 颗';b.append(chip,count);b.onclick=()=>{state.selected=state.selected===c.code?null:c.code;if(state.view==='original')setView('chart');focusColor();draw()};$('swatches').append(b)});
 focusColor();
}
function focusColor(){document.querySelectorAll('.swatch').forEach(b=>{b.classList.toggle('active',b.dataset.code===state.selected);b.setAttribute('aria-pressed',String(b.dataset.code===state.selected))});$('clearColor').hidden=!state.selected;$('colorFocus').hidden=!state.selected;$('colorFocus').textContent=!state.selected?'':state.selected==='EDGE'?'定位：透明包边豆':'定位：'+state.selected;}
function draw(){
 if(!state.pattern)return;const canvas=$('pattern'),stage=$('stage'),dpr=Math.min(devicePixelRatio||1,2),sizeW=stage.clientWidth,sizeH=stage.clientHeight;
 const density=dpr;canvas.width=Math.round(sizeW*density);canvas.height=Math.round(sizeH*density);canvas.style.width=sizeW+'px';canvas.style.height=sizeH+'px';canvas.style.transform='none';const ctx=canvas.getContext('2d');
 if(state.view==='original'){ctx.clearRect(0,0,canvas.width,canvas.height);let s=Math.min((canvas.width-70)/state.image.width,(canvas.height-70)/state.image.height);ctx.translate(state.x*density,state.y*density);ctx.scale(state.zoom,state.zoom);ctx.imageSmoothingEnabled=false;ctx.drawImage(state.image,(canvas.width-state.image.width*s)/2,(canvas.height-state.image.height*s)/2,state.image.width*s,state.image.height*s)}
 else {if(state.view==='chart')$('previewBadge').textContent=Math.min((canvas.width-36)/state.pattern.width,(canvas.height-36)/state.pattern.height)*state.zoom<14*dpr?'全图预览 · 放大显示色号':'每格一颗 · 色号图纸';E.draw(ctx,state.pattern,canvas.width,canvas.height,{beads:false,labels:true,adaptive:14*dpr,selected:state.selected,zoom:state.zoom,panX:state.x*density,panY:state.y*density});}
 $('resetZoom').textContent=Math.round(state.zoom*100)+'%';
}
function reset(){state.zoom=1;state.x=0;state.y=0;draw()}
function setView(view){if(view==='border'&&!Membership.isPro())return Membership.open();state.view=view;$('borderPanel').hidden=view!=='border';document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('previewBadge').textContent=view==='original'?'原始图片':view==='chart'?'每格一颗 · 色号图纸':'包边预览 · 已计入用量';draw()}
function zoom(factor,cx,cy){if(!state.pattern)return;const next=Math.max(1,Math.min(32,state.zoom*factor)),ratio=next/state.zoom;cx=cx===undefined?$('stage').clientWidth/2:cx;cy=cy===undefined?$('stage').clientHeight/2:cy;state.x=cx-(cx-state.x)*ratio;state.y=cy-(cy-state.y)*ratio;state.zoom=next;if(next===1){state.x=0;state.y=0}clampPan();draw()}
function clampPan(){const w=$('stage').clientWidth,h=$('stage').clientHeight;state.x=Math.max(-w*(state.zoom-1)-w*.3,Math.min(w*.3,state.x));state.y=Math.max(-h*(state.zoom-1)-h*.3,Math.min(h*.3,state.y))}
const pointers=new Map();let gesture=null,tapStart=null,fullscreen=false,savedView=null;
function metrics(){const p=Array.from(pointers.values());return p.length>=2?{cx:(p[0].x+p[1].x)/2,cy:(p[0].y+p[1].y)/2,d:Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)}:{cx:p[0].x,cy:p[0].y,d:0}}
$('stage').addEventListener('pointerdown',e=>{if(!state.pattern||e.target.closest('button'))return;const r=$('stage').getBoundingClientRect();pointers.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top});if(pointers.size===1)tapStart={x:e.clientX,y:e.clientY,time:Date.now(),moved:false};else if(tapStart)tapStart.moved=true;$('stage').setPointerCapture(e.pointerId);gesture=metrics()});
$('stage').addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;if(tapStart&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>8)tapStart.moved=true;const r=$('stage').getBoundingClientRect();pointers.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top});const m=metrics();if(gesture){if(m.d&&gesture.d)zoom(m.d/gesture.d,gesture.cx,gesture.cy);state.x+=m.cx-gesture.cx;state.y+=m.cy-gesture.cy;clampPan();draw()}gesture=m});
function endPointer(e){pointers.delete(e.pointerId);gesture=pointers.size?metrics():null;if(!pointers.size){const tap=tapStart;tapStart=null;if(e.type==='pointerup'&&tap&&!tap.moved&&Date.now()-tap.time<450)toggleFullscreen()}}
$('stage').addEventListener('pointerup',endPointer);$('stage').addEventListener('pointercancel',endPointer);
$('stage').addEventListener('wheel',e=>{if(!state.pattern)return;e.preventDefault();const r=$('stage').getBoundingClientRect();zoom(e.deltaY<0?1.12:1/1.12,e.clientX-r.left,e.clientY-r.top)},{passive:false});
async function loadImage(url,name,withAI=false,previous=null,originalFile=null){
 fileNotice('');
 const token=++imageTask,image=new Image();
 image.onload=async()=>{try{
  if(token!==imageTask)return;if(image.width*image.height>40000000)throw Error('图片过大，请选择 4000 万像素以内的图片。');
  const c=document.createElement('canvas'),pick=url.startsWith('blob:');
  let choice,styled,selection=previous;
  do{
   if(pick){
    selection=await ChartCrop.open(image,{previous:selection,mode:withAI?'photo':ChartCrop.mode()});
    if(!selection||token!==imageTask)return;
   }
   const source=selection?.box||{left:0,top:0,right:image.width,bottom:image.height};
   const width=source.right-source.left,height=source.bottom-source.top;
   const ratio=Math.min(1,1600/Math.max(width,height));
   c.width=Math.max(1,Math.round(width*ratio));c.height=Math.max(1,Math.round(height*ratio));
   c.getContext('2d').drawImage(image,source.left,source.top,width,height,0,0,c.width,c.height);
   styled=new Image();styled.src=c.toDataURL('image/png');await styled.decode();
   if(token!==imageTask)return;
   if(selection?.grid){
    const g=selection.grid;
    c.width=g.cols;c.height=g.rows;
    c.getContext('2d').putImageData(new ImageData(GridImport.toPixels(g),g.cols,g.rows),0,0);
    const native=new Image();native.src=c.toDataURL();await native.decode();
    choice={image:native};
   }else choice=pick||withAI?await PhotoChoice.open(styled,{withAI,recrop:pick,fitTime:planner.fitTime(),amount:16,mode:state.mode,cap:state.expanded?20000:10000,tone:state.tone,palette:BeadBrands.resolve($('brand').value).colors}):{image:styled};
   if(!choice||token!==imageTask)return;
  }while(choice.recrop);
  let accepted=choice.image;
  if(choice.cartoon){
   const ctx=c.getContext('2d');c.width=accepted.width;c.height=accepted.height;ctx.drawImage(accepted,0,0);
   const data=ctx.getImageData(0,0,c.width,c.height);data.data.set(E.cartoon(data.data,c.width,c.height));ctx.putImageData(data,0,0);
   accepted=new Image();accepted.src=c.toDataURL();await accepted.decode();
  }
  state.chartGrid=!!selection?.grid;
  correct.load();state.restoreTotal=selection?.count||null;state.newSample=url===sampleImage;
  if(state.chartGrid){
   state.expanded=selection.count>10000;
   $('moreBeads').setAttribute('aria-expanded',String(state.expanded));
   $('moreBeads').textContent=state.expanded?'更少':'更多豆';
   state.mode='none';state.tone='neutral';
   for(const [key,value] of [['tone',state.tone],['border',state.mode]])document.querySelectorAll('[data-'+key+']').forEach(b=>{
    b.classList.toggle('active',b.dataset[key]===value);b.setAttribute('aria-pressed',String(b.dataset[key]===value));
   });
  }
  planner.start();creditJob='chart-'+Date.now()+'-'+Math.random().toString(36).slice(2);creditPending=false;
  c.width=accepted.width;c.height=accepted.height;const ctx=c.getContext('2d');ctx.drawImage(accepted,0,0);state.raw=ctx.getImageData(0,0,c.width,c.height);state.image=styled;
  $('uploadTitle').textContent='已选择 · 点击更换';$('thumb').src=accepted.src;$('thumb').hidden=false;$('thumb').alt=name;$('amount').max=100;$('amount').value=choice.amount??16;state.autoColor=true;setView('chart');await build(true);
  if(selection)ChartCrop.remember(originalFile,selection);
  else ChartCrop.forget();
  if(state.chartGrid&&state.pattern&&token===imageTask&&!$('status').textContent)ColorFinder.open();
 }catch(e){if(token===imageTask)fileNotice(e.message||'图片读取失败，请重试。')}finally{if(url.startsWith('blob:'))URL.revokeObjectURL(url)}};
 image.onerror=()=>{if(token===imageTask)fileNotice('无法读取图片，请使用 JPG、PNG 或 WebP。');if(url.startsWith('blob:'))URL.revokeObjectURL(url)};image.src=url;
}
function file(f,withAI=false,previous=null){if(!f||!planner.valid())return;if(!/^image\/(png|jpeg|webp)$/.test(f.type)){fileNotice('请选择 JPG、PNG 或 WebP 图片。');return}if(f.size>15*1024*1024){fileNotice('图片超过 15 MB，请压缩后重试。');return}loadImage(URL.createObjectURL(f),f.name,withAI,previous,f)}
$('file').onchange=e=>{file(e.target.files[0]);e.target.value=''};$('dropzone').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click()}};
['dragenter','dragover'].forEach(t=>$('dropzone').addEventListener(t,e=>{e.preventDefault();$('dropzone').classList.add('drag')}));$('dropzone').ondragleave=()=>$('dropzone').classList.remove('drag');$('dropzone').ondrop=e=>{e.preventDefault();$('dropzone').classList.remove('drag');file(e.dataTransfer.files[0])};
// Inline the tiny bundled sample so file:// previews can safely read its pixels.
const sampleImage='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABQklEQVR4nO3XvQ3CMBCG4WzEDNQsgMQc2YCGhpadaFgBNqCiDaKI5QT/5seXS95PuiqJ5XtMjFNVhBBCCCFK83mcG7uk51M8AADQBaivJ1PScyseu3kA1gzga1QM4LjfNb6aY7zFrbQ0gDhEO7nn7WBqCgDfeJsH6EcEwPXzdE14TIXGA2ApAPYkX5e6U/a13PKNtRoA30oDoBnAVfaHSg5ADA4A7QBDSwXA0NVNeRaAESdMAAAoBDBnqQZIOfMDoA1gyAdQTuP98QHQBNC8785qn/Vd/1UqgOuVKgoQWr1Qg7FK3QMAsOYBAAACAKH/9KkAQu85AFIAPpBSAC54ANYOENsYAdgygEjTpQFCJd0/ACUApHv8S+pBqL0Warh/z+I2OVcAiOzOqbt47j3SfZsAkLA7z1HSfZtsHoAQQgjRnS+13OubxwYxpgAAAABJRU5ErkJggg==';
$('sample').onclick=()=>planner.valid()&&loadImage(sampleImage,'小猫示例');$('amount').oninput=()=>{planner.free();schedule(false)};$('colors').oninput=()=>{state.autoColor=false;$('colorValue').textContent=$('colors').value;schedule(false)};$('brand').oninput=()=>{manualBrand=$('brand').value;matchBrand();schedule(false)};
$('moreBeads').onclick=()=>{if(!Membership.isPro())return Membership.open();state.expanded=!state.expanded;$('moreBeads').textContent=state.expanded?'更少':'更多豆';$('moreBeads').setAttribute('aria-expanded',String(state.expanded));$('maxCount').textContent=state.expanded?'≤ 20,000':'≤ 10,000';if(state.source){state.levels=E.levels(state.source,state.mode,state.expanded?20000:10000);$('amount').value=E.amountForTotal(state.levels,state.pattern?state.pattern.total:0);schedule(false)}};
$('autoColors').onclick=()=>{state.autoColor=true;schedule(false);$('autoColors').textContent='自动配色 · 已开启'};
let demoSource;
function renderBorderPreviews(){const source=state.source||demoSource;if(!source)return;document.querySelectorAll('[data-border]').forEach(b=>{const canvas=b.querySelector('canvas'),p=E.generate(source,{long:28},b.dataset.border,8,state.brandMatch?.colors||null);E.draw(canvas.getContext('2d'),p,canvas.width,canvas.height,{beads:false});b.setAttribute('aria-pressed',String(b.dataset.border===state.mode))})}
document.querySelectorAll('[data-border]').forEach(b=>b.onclick=()=>{if(b.dataset.border!=='none'&&!Membership.isPro())return Membership.open();state.mode=b.dataset.border;document.querySelectorAll('[data-border]').forEach(el=>el.classList.toggle('active',el===b));if(state.raw)build(true);else renderBorderPreviews()});
document.querySelectorAll('[data-experience]').forEach(b=>b.onclick=()=>{state.experience=b.dataset.experience;document.querySelectorAll('[data-experience]').forEach(el=>el.classList.toggle('active',el===b));time();planner.pace()});document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));$('clearColor').onclick=()=>{state.selected=null;focusColor();draw()};$('resetZoom').onclick=reset;$('zoomIn').onclick=()=>zoom(1.4);$('zoomOut').onclick=()=>zoom(1/1.4);window.addEventListener('resize',()=>{reset()});
function info(html){$('infoContent').innerHTML=html;$('info').showModal()}
$('help').onclick=()=>info('<h2>第一件作品，慢慢来。</h2><ol><li>用照片制图，或导入现成图纸，框选时排除坐标和色卡。</li><li>在本机直接制图，也可以用自己的 AI 处理照片，回来导入结果。</li><li>拖动豆量滑轨，看精细度和时间一起变化。</li><li>选择“图纸”，每格都有编号，放大可看清；点击色块，逐色完成。</li><li>比较包边效果，轻点图纸进入全屏，开始拼豆。</li></ol><p>先从少量豆子开始。每完成一小块，都是进度。</p>');
$('about').onclick=()=>info('<h2>关于配色与时间</h2><p>品牌选填。未匹配品牌时，C01 等是本图内部编号，不能用作商品色号。</p><p>MARD 221 使用 <a href="https://github.com/maxcleme/beadcolors" target="_blank" rel="noopener">maxcleme/beadcolors</a> 社区数据（MIT，2026-09-10 收录）。屏幕色值为近似参考，实物以店内色卡为准。透明包边豆暂未匹配商品色号。</p><p>'+StudioSession.note()+'</p><p>半包边沿直边添加透明豆，全包边包含对角邻接位置；预览不模拟熨烫后的融化效果。</p>');$('closeInfo').onclick=()=>$('info').close();$('info').addEventListener('click',e=>{if(e.target===$('info'))$('info').close()});
const demo=new Image();demo.onload=()=>{const c=document.createElement('canvas');c.width=demo.width;c.height=demo.height;c.getContext('2d').drawImage(demo,0,0);demoSource=E.prepare(c.getContext('2d').getImageData(0,0,c.width,c.height).data,c.width,c.height,false);const p=E.generate(demoSource,{long:36},'none',8,null);const ctx=$('demoArt').getContext('2d');E.draw(ctx,p,360,360,{beads:true});renderBorderPreviews()};demo.src=sampleImage;

function toggleFullscreen(){
 if(!state.pattern||!$('busy').hidden)return;
 fullscreen=!fullscreen;
 if(fullscreen){savedView={zoom:state.zoom,x:state.x,y:state.y,scroll:window.scrollY};document.body.classList.add('viewing');$('stage').classList.add('fullscreen');$('stage').setAttribute('role','dialog');$('stage').setAttribute('aria-modal','true');$('exitFullscreen').hidden=false;document.querySelector('header').inert=true;document.querySelector('.controls').inert=true;document.querySelectorAll('.preview-heading,.materials,.border-section,.view-footer,footer,.intro').forEach(e=>e.inert=true);reset();$('exitFullscreen').focus()}
 else{document.body.classList.remove('viewing');$('stage').classList.remove('fullscreen');$('stage').removeAttribute('role');$('stage').removeAttribute('aria-modal');$('exitFullscreen').hidden=true;document.querySelectorAll('[inert]').forEach(e=>e.inert=false);if(savedView){state.zoom=savedView.zoom;state.x=savedView.x;state.y=savedView.y;window.scrollTo(0,savedView.scroll)}draw();$('stage').focus({preventScroll:true})}
}
$('exitFullscreen').onclick=toggleFullscreen;
$('stage').addEventListener('keydown',e=>{if(e.target!==$('stage'))return;if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleFullscreen()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fullscreen)toggleFullscreen()});

function updateBoards(){
 if(!state.pattern)return;
 const custom=$('boardCompatible').checked?{width:Number($('boardWidth').value),height:Number($('boardHeight').value)}:null;
 $('boardAdvice').textContent=BeadBoards.recommendation(state.pattern,custom);
 const holder=$('boardTicks');holder.replaceChildren();const rail=$('boardRail');rail.replaceChildren();
 BeadBoards.ticks(state.allowed||state.levels).forEach(t=>{const mark=document.createElement('i');mark.style.left=t.value+'%';rail.append(mark);const button=document.createElement('button');button.type='button';button.textContent=t.label;button.title=t.detail+'；从滑轨 '+t.value.toFixed(1)+'% 起';button.onclick=()=>{planner.free();$('amount').value=Math.min(+$("amount").max,t.value*+$("amount").max/100+1e-7);schedule(false)};holder.append(button)});
}
['boardWidth','boardHeight','boardCompatible'].forEach(id=>$(id).addEventListener('change',updateBoards));

$('genericBrand').onclick=()=>{setBrand('其他／通用豆子');schedule(false)};

$('paidCutout').onclick=()=>{
 if(state.image)return loadImage(state.image.src,$('thumb').alt,true);
 const picker=document.createElement('input');
 picker.type='file';picker.accept=$('file').accept;
 picker.onchange=()=>file(picker.files[0],true);
 picker.click();
};

document.querySelectorAll('[data-tone]').forEach(button=>button.onclick=()=>{state.tone=button.dataset.tone;document.querySelectorAll('[data-tone]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button))});schedule(true)});

// Planning uses the same discrete grids as the chart, including transparent edges.
const planner=(()=>{
 const panel=document.createElement('div');panel.id='planner';
 document.querySelector('.count-row').before(panel);
 panel.innerHTML=`<div class="modes"></div>
 <div id="clockPlan"></div>
 <div id="pegPlan"><label>52 × 52 <input type="number" id="boards" min="1" max="144" value="1"></label> <span></span></div>
 <div id="stash" hidden></div>
 <div id="limitNote" role="status"></div>`;
 const tr=(a,b)=>document.documentElement.lang==='en'?b:a;
 let mode=0,message='',lastLang='',maxed=false;
 const modes=panel.querySelector('.modes');
 const native=document.createElement('button');native.id='nativeGrid';native.hidden=true;
 panel.append(native);
 native.onclick=()=>{
  const findOriginal=()=>state.levels.find(l=>l.long===Math.max(state.raw.width,state.raw.height));
  if(!findOriginal()&&!state.expanded)$('moreBeads').click();
  const l=findOriginal();
  if(!l){$('limitNote').textContent=tr('包边后超过两万颗，请先取消包边。','Remove the border to fit within 20,000 beads.');return}
  if(mode===2){mode=0;paint()}
  free();$('amount').max=100;$('amount').value=E.amountForTotal(state.levels,l.total);schedule(false);
 };
 // A session may start with a time limit or with an existing design.
 const timeBox=document.querySelector('.time-box'),upload=document.querySelector('.upload-section');
 const visit=document.createElement('section');
 visit.id='visit';
 visit.innerHTML=`<div class="visit-heading"><strong></strong><button class="pace-link"></button></div>
   <div class="visit-chips"></div><div class="visit-inputs">
   <label><span></span><input type="number" inputmode="numeric" enterkeyhint="next" id="visitHours" min="0" max="168" placeholder="0" value="2"></label>
   <label><span></span><input type="number" inputmode="numeric" enterkeyhint="next" id="visitMins" min="0" max="59" placeholder="0" value="0"></label>
   <input type="hidden" id="minutes" max="10080" value="120">
   <label><span></span><input type="number" id="reserve" inputmode="numeric" enterkeyhint="done" min="0" max="10080" value="0"></label></div>
   <small role="status" id="visitHelp"></small>`;
 upload.prepend(visit);
 const chips=visit.querySelector('.visit-chips'),fields=visit.querySelector('.visit-inputs');
 const summary=document.createElement('div');summary.id='forecast';
 summary.innerHTML=`<div class="forecast-top"><div><small></small><strong id="visitTime"></strong><div id="mix"></div></div><canvas width="240" height="240"></canvas></div>
 <div id="budgetBar"><span></span></div><div id="balance" role="status"></div>
 <div class="forecast-actions"><button id="fitVisit"></button><button id="restoreDetail"></button></div>`;
 panel.after(summary);
 const thumbnail=summary.querySelector('canvas');
 thumbnail.tabIndex=0;thumbnail.setAttribute('role','button');
 thumbnail.onclick=()=>{
  const d=workSheet($('mix').textContent,tr);d.id='visitZoom';
  const c=document.createElement('canvas');c.width=c.height=1100;
  d.querySelector('section').append(c);E.draw(c.getContext('2d'),state.pattern,c.width,c.height,{});
 };
 thumbnail.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();thumbnail.click()}};
 const reviewTime=document.createElement('div');reviewTime.id='reviewTime';
 document.querySelector('.preview-heading').after(reviewTime);
 const inventory=inventoryPanel($('stash'),reviewTime,tr);
 const speedLink=visit.querySelector('button');
 speedLink.onclick=()=>StudioSession.adjust();
 const reference=document.createElement('button');reference.id='setPace';reference.onclick=speedLink.onclick;
 timeBox.append(reference);
 let compare=null,failed=false,enabled=false,resumeFit=false;
 const en=()=>document.documentElement.lang==='en';
 const fmt=n=>Making.timeLabel(n,en());
 const hh=$('visitHours'),mm=$('visitMins'),rr=$('reserve');
 let custom=false,submitted=false;
 function putTime(total){
  hh.value=total==null?'':Math.floor(total/60);
  mm.value=total==null?'':total%60;
  $('minutes').value=total??'';
 }
 const whole=f=>f.validity.valid&&/^\d*$/.test(f.value);
 function limit(){
  if([hh,mm,rr].some(f=>!whole(f)))return null;
  return Making.budget($('minutes').value,rr.value||0);
 }
 function valid(){
  if(phase()&&document.body.classList.contains('recognizing')||!enabled||limit()!==null)return true;
  submitted=true;visitText();
  const total=+$('minutes').value;
  const bad=[hh,mm,rr].find(f=>!whole(f))||(total>10080||!total?hh:rr);
  bad.focus();return false;
 }
 const hours=[0,60,120,180,-1];
 const phase=()=>!document.body.dataset.phase||document.body.dataset.phase==='0';
 function visitText(){
  visit.querySelector('strong').textContent=tr('有多少时间？','How much time do you have?');
  speedLink.textContent=StudioSession.speedLabel()+' ›';
  fields.hidden=!enabled;
  [...chips.children].forEach((b,i)=>{
   const h=hours[i];
   b.textContent=h>0?fmt(h):h===0?tr('不限','No limit'):tr('自定','Custom');
   b.setAttribute('aria-pressed',!enabled?h===0:custom?h<0:h===+$('minutes').value);
  });
  fields.children[0].firstElementChild.textContent=tr('小时','Hours');
  fields.children[1].firstElementChild.textContent=tr('分钟','Minutes');
  const waiting=!submitted&&!hh.value&&!mm.value&&!hh.validity.badInput&&!mm.validity.badInput;
  fields.lastElementChild.firstElementChild.textContent=tr('另预留（分）','Set aside (min)');
  $('visitHelp').textContent=!enabled?tr('先看这张图要拼多久，再决定买几小时。','Check the estimate before choosing a session.'):
    waiting?tr('填入总时长，小时或分钟可以留空。','Enter your visit length. You can leave hours or minutes blank.'):
    limit()===null?(!whole(mm)?tr('分钟请填 0 到 59 的整数。','Enter 0–59 whole minutes.'):
     !whole(hh)||+$('minutes').value>10080||!+$('minutes').value?tr('总时长至少 1 分钟，最多 168 小时。','Enter 1 minute to 168 hours.'):
     tr('预留分钟请填非负整数，且小于总时长。','Set aside fewer whole minutes than the visit.')):
    tr('可用 '+limit()+' 分钟排豆及换色。取豆、休息和熨烫请另预留。',limit()+' min to place beads and change colors. Allow extra time for setup, breaks and ironing.');
  $('visitHelp').classList.toggle('invalid',enabled&&!waiting&&limit()===null);
  reference.textContent=tr('用上次的作品校准速度 ›','Set pace from a past pattern ›');
 }
 function locate(){
  const target=phase()?upload:$('clockPlan');
  if(visit.parentNode!==target){
   if(phase())upload.querySelector('.import-modes').after(visit);else target.prepend(visit);
  }
  if(!phase()&&resumeFit){
   resumeFit=false;
   mode=enabled?1:0;
   paint();schedule(false);
  }
  visitText();
 }
 function requestFit(){
  failed=false;
  maxed=enabled&&limit()!==null&&!state.chartGrid;
  visitText();
  if(phase())resumeFit=!!state.pattern;else if(state.raw)schedule(false);
 }
 for(const h of hours){
  const b=document.createElement('button');chips.append(b);
  b.onclick=()=>{
   enabled=h!==0;custom=h<0;submitted=false;
   if(h>0)putTime(h);
   if(!enabled&&limit()===null){putTime(120);rr.value=0}
   if(!enabled&&mode===1){mode=0;paint()}
   if(h<0){putTime(null);requestFit();hh.focus();return}
   requestFit();
  }
 }
 for(const [index,el] of [hh,mm,rr].entries()){
  el.oninput=()=>{
   enabled=true;submitted=false;if(el!==rr)custom=true;
   $('minutes').value=+hh.value*60+ +mm.value;
   requestFit();
  };
  el.onkeydown=e=>{
   if(e.key==='Enter'){
    e.preventDefault();
    if(index<2)[mm,rr][index].focus();else if(valid())rr.blur();
   }
  };
  el.onfocus=()=>el.select();
 }
 $('dropzone').addEventListener('click',e=>{if(!valid())e.preventDefault()},true);
 new MutationObserver(locate).observe(document.body,{attributes:true,attributeFilter:['data-phase']});
 function enter(i){
  mode=i;failed=false;enabled=i===1;
  maxed=i===1&&!state.chartGrid||i===2;
  paint();schedule(false);
 }
 let initialLong=null,rememberInitial=false;
 function start(){
  initialLong=null;state.firstSample=false;rememberInitial=!state.chartGrid;
  inventory.reset();compare=null;failed=false;resumeFit=false;
  if(state.chartGrid&&limit()===null){enabled=false;putTime(120);rr.value=0;custom=false;submitted=false}
  mode=enabled?1:0;maxed=enabled&&!state.chartGrid&&limit()!==null;
  paint();
 }
 function free(){maxed=false;failed=false}
 function forecast(){
  const p=state.pattern;if(!p)return;
  const timed=mode===1&&enabled&&limit()!==null;
  const reserve=timed?+$('reserve').value:0;
  const a=Making.timing(p,StudioSession.speed(),reserve);
  const gap=timed?limit()-a.work:0;
  const duration=fmt(a.visit);thumbnail.setAttribute('aria-label',tr('放大预览','Enlarge preview'));
  const mix=tr(a.total.toLocaleString()+' 颗 · '+a.colors+' 色',a.total.toLocaleString()+' beads · '+a.colors+' colors');
  const extra=tr('预留 '+fmt(reserve),fmt(reserve)+' set aside');
  const estimate=tr('预计排豆及换色','Placement & color changes');
  summary.querySelector('small').textContent=reserve?tr('预计在店时间','Estimated visit'):estimate;
  $('visitTime').textContent=duration;
  $('mix').textContent=mix+' · '+p.width+' × '+p.height;
  const canvas=summary.querySelector('canvas');
  E.draw(canvas.getContext('2d'),p,240,240,{});
  $('budgetBar').hidden=!timed;
  summary.classList.toggle('over',gap<0);
  $('budgetBar').firstChild.style.width=timed?Math.min(100,a.visit*100/+$('minutes').value)+'%':'0';
  const diff=gap<0?tr('超出 ','Over by ')+fmt(-gap):gap?tr('还剩 ','Spare time ')+fmt(gap):tr('刚好用完，建议留点余量','No spare time. Allow a little extra.');
  const sub=reserve?fmt(a.work)+' + '+extra+' · ':'';
  $('balance').textContent=timed?sub+diff:tr('不含取豆、休息和熨烫。','Excludes setup, breaks and ironing.');
  if(timed&&failed)$('balance').textContent=tr('连最小图纸也放不下。已保留当前精细度，请增加时间。','Even the smallest pattern needs longer. Detail unchanged.');
  $('fitVisit').hidden=!timed||failed;
  $('fitVisit').textContent=tr('按时间匹配精细度','Fit detail to time');
  $('restoreDetail').hidden=!compare||compare.total===a.total;
  if(compare)$('restoreDetail').textContent=tr('换回 ','Restore ')+compare.total+tr(' 颗',' beads')+'\n'+fmt(Making.minutes(compare.total,compare.colors,StudioSession.speed()));
  summary.querySelector('.forecast-actions').hidden=$('fitVisit').hidden&&$('restoreDetail').hidden;
  reviewTime.textContent=mix+' · '+(reserve?tr('预计在店 ','Visit '):tr('预计排豆及换色 ','Placement & changes '))+duration+(timed?' · '+diff:'');
  reviewTime.classList.toggle('over',gap<0);
  adjust.firstChild.setAttribute('aria-label',tr('降低一档精细度','One level less detail'));
  adjust.lastChild.setAttribute('aria-label',tr('提高一档精细度','One level more detail'));
  adjust.firstChild.disabled=p.total===state.allowed[0].total;
  adjust.lastChild.disabled=p.total===state.allowed.at(-1).total;
  const amount=$('amount');
  amount.style.setProperty('--fill',(+amount.value/Math.max(1,+amount.max)*100)+'%');
  $('amount').setAttribute('aria-valuetext',mix+' · '+fmt(a.work));
  visitText();
 }
 $('fitVisit').onclick=()=>{requestFit();maxed=enabled&&limit()!==null};
 const controls=document.querySelector('.budget-control');
 summary.after(controls,$('amount'),$('plans'));
 const restoreSize=document.createElement('button');
 restoreSize.id='resetDefault';restoreSize.type='button';restoreSize.hidden=true;
 controls.firstElementChild.after(restoreSize);
 function updateDefault(level){
  restoreSize.hidden=state.chartGrid||!initialLong;
  if(restoreSize.hidden)return;
  restoreSize.textContent=tr('恢复默认','Restore default');
  const target=state.levels.find(l=>l.long===initialLong);
  const label=tr('恢复默认 · 首次推荐的主体尺寸','Restore default · First suggested design size');
  restoreSize.title=target?label+' '+target.width+' × '+target.height:label;
  restoreSize.setAttribute('aria-label',restoreSize.title);
  restoreSize.disabled=level.long===initialLong;
 }
 restoreSize.onclick=()=>{
  if(state.chartGrid||!initialLong)return;
  const lookup=()=>state.levels.find(l=>l.long===initialLong);
  if(!lookup()&&!state.expanded&&Membership.isPro()&&E.levels(state.source,state.mode,20000).some(l=>l.long===initialLong))$('moreBeads').click();
  const target=lookup();
  if(!target){$('limitNote').textContent=tr('当前包边或豆量上限无法容纳首次推荐尺寸。','The current border or bead limit cannot fit the initial size.');return}
  if(mode===2&&!state.allowed.includes(target)){mode=0;paint()}
  free();$('amount').max=100;$('amount').value=E.amountForTotal(state.levels,target.total);schedule(false);
 };
 const adjust=document.createElement('div');adjust.className='detail-step';
 $('amount').before(adjust);
 for(const dir of [-1,1]){
  const btn=document.createElement('button');btn.textContent=dir===1?'＋':'−';
  btn.onclick=()=>{
   const i=state.allowed.findIndex(l=>l.total===state.pattern.total);
   const next=state.allowed[i+dir];if(!next)return;
   $('amount').value=E.amountForTotal(state.levels,next.total);
   free();schedule(false);
  };
  adjust.append(btn);
 }
 adjust.firstChild.after($('amount'));
 const higher=document.querySelector('.range-labels');
 adjust.after(higher);
 $('restoreDetail').onclick=()=>{if(!compare)return;free();$('amount').max=100;$('amount').value=E.amountForTotal(state.levels,compare.total);compare=null;mode=0;enabled=false;paint();schedule(false)};
 locate();
 for(let i=0;i<4;i++){const b=document.createElement('button');modes.append(b);b.onclick=()=>enter(i)}
 function paint(){
  lastLang=document.documentElement.lang;
  [...modes.children].forEach((b,i)=>{b.textContent=tr(['按豆量','按时间','按拼板','按库存'][i],['Beads','Time','Boards','Stock'][i]);b.setAttribute('aria-pressed',i===mode)});
  ['clockPlan','pegPlan','stash'].forEach((id,i)=>$(id).hidden=mode!==i+1);
  visitText();
  panel.querySelector('#pegPlan span').textContent=tr('块 · 自动安排横纵布局','boards · auto layout');

  $('limitNote').textContent=message;
 }
 for(const id of ['boards']){
  $(id).oninput=()=>{maxed=true;schedule(false)};
  $(id).onchange=()=>{$(id).value=number(id);maxed=true;schedule(false)};
 }
 function number(id){return Math.min(+$(id).max,Math.max(1,Math.floor(+$(id).value)))}
 function choose(access){
  const pal=state.brandMatch.colors||null;
  let levels=state.levels;
  const budget=l=>state.autoColor?E.autoColors(state.source,l.total,access.colors):+$('colors').value;
  const cache=new Map();
  const make=l=>{
   if(!cache.has(l)){
    const p=E.generate(state.source,l,state.mode,budget(l),pal);
    cache.set(l,p);
   }
   return cache.get(l);
  };
  const chart=l=>{const p=make(l);correct.apply(p,{pal});return p};
  if(compare){
   const original=levels.find(l=>l.total===compare.total);
   compare=original?Making.timing(chart(original)):null;
  }
  if(mode===2)levels=levels.filter(l=>BeadBoards.plan(l.width,l.height).count<=number('boards'));
  const fits=levels.length>0;
  if(!fits)levels=[state.levels[0]];
  const cap=levels.at(-1),slider=$('amount');
  slider.max=levels===state.levels?100:E.amountForTotal(state.levels,cap.total);
  let level=E.levelAt(state.levels,slider.value);
  if(mode===1&&maxed&&limit()!==null){
   const before=level;
   const match=Making.fit(levels,StudioSession.speed(),limit(),chart);
   failed=!match;
   if(match){
    level=match.level;
    if(!compare&&before!==level)compare=Making.timing(chart(before));
    slider.value=E.amountForTotal(state.levels,level.total);
   }
  }else if(maxed&&mode===2){
   slider.value=slider.max;level=cap;
  }
  maxed=false;
  return {level,pal,levels,chart,current(l){return E.generate(state.source,l,state.mode,budget(l),pal)},report(p){
   // Record once after the first successful render, including any initial time fit.
   if(rememberInitial){
    initialLong=(mode===1||state.firstSample?level:E.levelAt(state.levels,16)).long;
    rememberInitial=false;
   }
   updateDefault(level);
   message='';
   if(state.chartGrid&&mode!==2)message=level.long===Math.max(state.raw.width,state.raw.height)
     ?tr('保留原图格数。调整精细度会重新取样。','Original grid retained. Changing detail resamples it.')
     :tr('已重新取样，可恢复原图格数。','Resampled. You can restore the original grid.');
   $('nativeGrid').hidden=!state.chartGrid||level.long===Math.max(state.raw.width,state.raw.height);
   $('nativeGrid').textContent=tr('恢复原图格数','Restore original grid');
   if(mode===2)message=fits?tr('建议上限 '+cap.total+' 颗，可继续下调。','Up to '+cap.total+' beads. Slide to reduce.'):tr('最小图纸仍超出限制，当前仅预览。请增加预算。','Even the smallest preview exceeds the limit. Increase the budget.');
   inventory.sync(p,state.brandMatch,mode===3);
   paint();
  }};
 }
 window.addEventListener('resize',()=>{if(lastLang!==document.documentElement.lang){paint();if(state.raw)schedule(false)}});
 paint();
 return {choose,start,free,forecast,locate,valid,fitTime:()=>enabled&&limit()!==null,pace(){failed=false;visitText();if(state.pattern){forecast();if(document.body.dataset.phase==='1')schedule(false)}},
 snapshot(){return {initialLong,stockVersion:1,mode,minutes:limit()===null?120:number('minutes'),reserve:limit()===null?0:+$('reserve').value,boards:number('boards'),compare}},
 restore(v){rememberInitial=false;initialLong=Number.isInteger(v?.initialLong)?v.initialLong:null;inventory.reset();resumeFit=false;mode=v?.mode||0;enabled=mode===1;compare=v?.compare||null;failed=false;$('reserve').value=v?.reserve||0;putTime(v?.minutes||120);custom=!hours.includes(+$('minutes').value);submitted=false;$('boards').value=v?.boards||1;$('amount').max=100;maxed=false;paint()}};
})();
