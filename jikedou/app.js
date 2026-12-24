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
function time(){if(!state.pattern)return;const p=state.pattern,t=E.estimate(p.total,p.colors.filter(c=>c.count).length,state.experience);$('time').textContent=t.text;$('timeNote').textContent='含分豆、排豆、核对与熨烫。按时间规划时，熟练度也会影响豆量。';}
function notify(message){$('status').textContent=message}
function fileNotice(message){$('fileNotice').textContent=message}
async function build(rebuild){
 if(!state.raw)return;const current=++task;$('busy').hidden=false;
 await new Promise(r=>setTimeout(r,25));if(current!==task)return;
 try{
  matchBrand();
  const access=BeadMembership.policy(Membership.isPro()),safe=BeadMembership.clamp(Membership.isPro(),{mode:state.mode,expanded:state.expanded,maxColors:$('colors').value});state.mode=safe.mode;state.expanded=safe.expanded;$('colors').max=access.colors;$('colors').value=safe.maxColors;
  if(rebuild){state.source=E.prepare(E.tone(state.raw.data,state.tone),state.raw.width,state.raw.height,false);state.levels=E.levels(state.source,state.mode,state.expanded?20000:10000)}
  const planData=planner.choose(access),{level,levels}=planData;state.allowed=levels;const min=levels[0].total,max=levels.at(-1).total;
  if(state.autoColor){$('colors').value=E.autoColors(state.source,level.total,access.colors);$('colorValue').textContent=$('colors').value}
  $('autoColors').textContent=state.autoColor?'自动配色 · 已开启':'恢复自动配色';$('autoColors').setAttribute('aria-pressed',String(state.autoColor));
  const generated=E.generate(state.source,level,state.mode,+$('colors').value,planData.pal);correct.bind(generated,planData);planData.report(generated);sizeGuide.show(document.querySelector('.range-labels'),generated);

  state.pattern=generated;state.selected=null;$('clearColor').hidden=true;$('colorFocus').hidden=true;
  $('amount').disabled=false;$('empty').hidden=true;$('pattern').hidden=false;
  const p=state.pattern;$('total').textContent=p.total.toLocaleString();$('minCount').textContent=min.toLocaleString()+' 颗';$('maxCount').textContent=max.toLocaleString()+' 颗';$('difficulty').textContent=p.total<1000?'轻松入门':p.total<4000?'慢慢进阶':'耐心挑战';
  $('gridInfo').textContent=p.width+' × '+p.height+' 格 · '+p.colors.filter(c=>c.count).length+' 种颜色';$('previewBadge').textContent=state.view==='original'?'原始图片':state.view==='chart'?'每格一颗 · 色号图纸':'包边预览 · 已计入用量';
  $('materialNote').textContent=(Membership.isPro()?'点击颜色单独定位，再点一次恢复。':'清单免费：可查看颜色、色号与数量。高级版可点击逐色定位。')+(state.matched?' '+state.brandMatch.name+' 色号':' 通用编号，待匹配品牌');
  $('borderNote').textContent=p.borderCount?'已计入 '+p.borderCount+' 颗透明包边豆（色号待匹配）。效果为排豆示意。':'未添加包边。选择半包边或全包边，可对比当前作品效果。';
  $('plans').replaceChildren(...E.plans(levels,p.total).map(plan=>{
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-pressed',String(plan.active));
    button.textContent=plan.label+'\n'+plan.total+' 颗\n'+plan.grid;
    button.onclick=()=>{$('amount').value=E.amountForTotal(state.levels,plan.total);schedule(false)};
    return button;
  }));
  updateBoards();swatches();time();reset();renderBorderPreviews();notify('');window.studioSaved?.(creditJob);showMaker(p);
 }catch(e){notify(e.message||'生成失败，请换一张图片重试。');}
 finally{if(current===task)$('busy').hidden=true}
}
function schedule(rebuild){pendingRebuild=pendingRebuild||rebuild;if(debounce)return;debounce=setTimeout(()=>{debounce=null;const refresh=pendingRebuild;pendingRebuild=false;build(refresh)},80)}
function swatches(){
 const p=state.pattern;$('swatches').replaceChildren();$('colorCount').textContent=p.colors.filter(c=>c.count).length+' 色';
 p.colors.filter(c=>c.count).sort((a,b)=>b.count-a.count).forEach(c=>{const b=document.createElement('button');b.className='swatch';b.dataset.code=c.code;b.setAttribute('aria-pressed','false');b.title=(c.transparent?'透明包边豆，色号待匹配':c.code)+' · '+c.count+' 颗';const chip=document.createElement('span');chip.className='swatch-color';chip.style.background=c.hex;chip.style.color=c.rgb[0]*.299+c.rgb[1]*.587+c.rgb[2]*.114>145?'#25382b':'#fff';chip.textContent=c.transparent?'透明':c.code;const count=document.createElement('span');count.className='swatch-count';count.textContent=c.count+' 颗';b.append(chip,count);b.classList.toggle('locked-swatch',!Membership.isPro());b.disabled=!Membership.isPro();b.setAttribute('aria-disabled',String(!Membership.isPro()));b.onclick=()=>{if(!Membership.isPro())return;state.selected=state.selected===c.code?null:c.code;if(state.view==='original')setView('chart');focusColor();draw()};$('swatches').append(b)});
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
async function loadImage(url,name,withAI=false){
 fileNotice('');
 const token=++imageTask,image=new Image();
 image.onload=async()=>{try{
  if(token!==imageTask)return;if(image.width*image.height>40000000)throw Error('图片过大，请选择 4000 万像素以内的图片。');
  const c=document.createElement('canvas'),ratio=Math.min(1,1600/Math.max(image.width,image.height));c.width=Math.max(1,Math.round(image.width*ratio));c.height=Math.max(1,Math.round(image.height*ratio));c.getContext('2d').drawImage(image,0,0,c.width,c.height);
  const normalized=new Image();normalized.src=c.toDataURL('image/png');await normalized.decode();
  const styled=normalized;if(token!==imageTask)return;
  const choice=(withAI||url.startsWith('blob:'))?await PhotoChoice.open(styled,{withAI,amount:state.pattern?+$('amount').value:16,mode:state.mode,cap:state.expanded?20000:10000,tone:state.tone,palette:BeadBrands.resolve($('brand').value).colors}):{image:styled};if(!choice)return;let accepted=choice.image;if(token!==imageTask)return;
  if(choice.cartoon){
   const ctx=c.getContext('2d');c.width=accepted.width;c.height=accepted.height;ctx.drawImage(accepted,0,0);
   const data=ctx.getImageData(0,0,c.width,c.height);data.data.set(E.cartoon(data.data,c.width,c.height));ctx.putImageData(data,0,0);
   accepted=new Image();accepted.src=c.toDataURL();await accepted.decode();
  }
  correct.load();creditJob='chart-'+Date.now()+'-'+Math.random().toString(36).slice(2);creditPending=false;
  c.width=accepted.width;c.height=accepted.height;const ctx=c.getContext('2d');ctx.drawImage(accepted,0,0);state.raw=ctx.getImageData(0,0,c.width,c.height);state.image=styled;
  $('uploadTitle').textContent='已选择 · 点击更换';$('thumb').src=accepted.src;$('thumb').hidden=false;$('thumb').alt=name;$('amount').max=100;$('amount').value=choice.amount??16;state.autoColor=true;setView('chart');await build(true);
 }catch(e){if(token===imageTask)fileNotice(e.message||'图片读取失败，请重试。')}finally{if(url.startsWith('blob:'))URL.revokeObjectURL(url)}};
 image.onerror=()=>{if(token===imageTask)fileNotice('无法读取图片，请使用 JPG、PNG 或 WebP。');if(url.startsWith('blob:'))URL.revokeObjectURL(url)};image.src=url;
}
function file(f,withAI=false){if(!f)return;if(!/^image\/(png|jpeg|webp)$/.test(f.type)){fileNotice('请选择 JPG、PNG 或 WebP 图片。');return}if(f.size>15*1024*1024){fileNotice('图片超过 15 MB，请压缩后重试。');return}loadImage(URL.createObjectURL(f),f.name,withAI)}
$('file').onchange=e=>{file(e.target.files[0]);e.target.value=''};$('dropzone').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click()}};
['dragenter','dragover'].forEach(t=>$('dropzone').addEventListener(t,e=>{e.preventDefault();$('dropzone').classList.add('drag')}));$('dropzone').ondragleave=()=>$('dropzone').classList.remove('drag');$('dropzone').ondrop=e=>{e.preventDefault();$('dropzone').classList.remove('drag');file(e.dataTransfer.files[0])};
// Inline the tiny bundled sample so file:// previews can safely read its pixels.
const sampleImage='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABQklEQVR4nO3XvQ3CMBCG4WzEDNQsgMQc2YCGhpadaFgBNqCiDaKI5QT/5seXS95PuiqJ5XtMjFNVhBBCCCFK83mcG7uk51M8AADQBaivJ1PScyseu3kA1gzga1QM4LjfNb6aY7zFrbQ0gDhEO7nn7WBqCgDfeJsH6EcEwPXzdE14TIXGA2ApAPYkX5e6U/a13PKNtRoA30oDoBnAVfaHSg5ADA4A7QBDSwXA0NVNeRaAESdMAAAoBDBnqQZIOfMDoA1gyAdQTuP98QHQBNC8785qn/Vd/1UqgOuVKgoQWr1Qg7FK3QMAsOYBAAACAKH/9KkAQu85AFIAPpBSAC54ANYOENsYAdgygEjTpQFCJd0/ACUApHv8S+pBqL0Warh/z+I2OVcAiOzOqbt47j3SfZsAkLA7z1HSfZtsHoAQQgjRnS+13OubxwYxpgAAAABJRU5ErkJggg==';
$('sample').onclick=()=>loadImage(sampleImage,'小猫示例');$('amount').oninput=()=>schedule(false);$('colors').oninput=()=>{state.autoColor=false;$('colorValue').textContent=$('colors').value;schedule(false)};$('brand').oninput=()=>{manualBrand=$('brand').value;matchBrand();schedule(false)};
$('moreBeads').onclick=()=>{if(!Membership.isPro())return Membership.open();state.expanded=!state.expanded;$('moreBeads').textContent=state.expanded?'更少':'更多豆';$('moreBeads').setAttribute('aria-expanded',String(state.expanded));$('maxCount').textContent=state.expanded?'≤ 20,000':'≤ 10,000';if(state.source){state.levels=E.levels(state.source,state.mode,state.expanded?20000:10000);$('amount').value=E.amountForTotal(state.levels,state.pattern?state.pattern.total:0);schedule(false)}};
$('autoColors').onclick=()=>{state.autoColor=true;schedule(false);$('autoColors').textContent='自动配色 · 已开启'};
let demoSource;
function renderBorderPreviews(){const source=state.source||demoSource;if(!source)return;document.querySelectorAll('[data-border]').forEach(b=>{const canvas=b.querySelector('canvas'),p=E.generate(source,{long:28},b.dataset.border,8,state.brandMatch?.colors||null);E.draw(canvas.getContext('2d'),p,canvas.width,canvas.height,{beads:false});b.setAttribute('aria-pressed',String(b.dataset.border===state.mode))})}
document.querySelectorAll('[data-border]').forEach(b=>b.onclick=()=>{if(b.dataset.border!=='none'&&!Membership.isPro())return Membership.open();state.mode=b.dataset.border;document.querySelectorAll('[data-border]').forEach(el=>el.classList.toggle('active',el===b));if(state.raw)build(true);else renderBorderPreviews()});
document.querySelectorAll('[data-experience]').forEach(b=>b.onclick=()=>{state.experience=b.dataset.experience;document.querySelectorAll('[data-experience]').forEach(el=>el.classList.toggle('active',el===b));time();planner.pace()});document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));$('clearColor').onclick=()=>{state.selected=null;focusColor();draw()};$('resetZoom').onclick=reset;$('zoomIn').onclick=()=>zoom(1.4);$('zoomOut').onclick=()=>zoom(1/1.4);window.addEventListener('resize',()=>{reset()});
function info(html){$('infoContent').innerHTML=html;$('info').showModal()}
$('help').onclick=()=>info('<h2>第一件作品，慢慢来。</h2><ol><li>上传轮廓清楚的图片，或先试试小猫示例。</li><li>在本机直接制图，也可以用自己的 AI 处理照片，回来导入结果。</li><li>拖动豆量滑轨，看精细度和时间一起变化。</li><li>选择“图纸”，每格都有编号，放大可看清；点击色块，逐色完成。</li><li>比较包边效果，轻点图纸进入全屏，开始拼豆。</li></ol><p>先从少量豆子开始。每完成一小块，都是进度。</p>');
$('about').onclick=()=>info('<h2>关于配色与时间</h2><p>品牌选填。未匹配品牌时，C01 等是本图内部编号，不能用作商品色号。</p><p>MARD 221 使用 <a href="https://github.com/maxcleme/beadcolors" target="_blank" rel="noopener">maxcleme/beadcolors</a> 社区数据（MIT，2026-09-10 收录）。屏幕色值为近似参考，实物以店内色卡为准。透明包边豆暂未匹配商品色号。</p><p>新手按每分钟 5–10 颗、熟练按 10–18 颗估算，另加准备、换色、核对和熨烫时间。这些参数尚待实际使用校准。</p><p>半包边沿直边添加透明豆，全包边包含对角邻接位置；预览不模拟熨烫后的融化效果。</p>');$('closeInfo').onclick=()=>$('info').close();$('info').addEventListener('click',e=>{if(e.target===$('info'))$('info').close()});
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
 BeadBoards.ticks(state.allowed||state.levels).forEach(t=>{const mark=document.createElement('i');mark.style.left=t.value+'%';rail.append(mark);const button=document.createElement('button');button.type='button';button.textContent=t.label;button.title=t.detail+'；从滑轨 '+t.value.toFixed(1)+'% 起';button.onclick=()=>{$('amount').value=Math.min(+$("amount").max,t.value*+$("amount").max/100+1e-7);schedule(false)};holder.append(button)});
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
 <div id="clockPlan"><label><span></span> <input type="number" id="minutes" min="1" max="10080" value="120"></label><div id="pace"></div></div>
 <div id="pegPlan"><label>52 × 52 <input type="number" id="boards" min="1" max="144" value="1"></label> <span></span></div>
 <div id="stash"><div class="stockActions"><button id="useColors"></button><button id="clearStock"></button></div><input type="search" id="findCode"><div id="stockList"></div><small></small></div>
 <div id="limitNote" role="status"></div>`;
 const tr=(a,b)=>document.documentElement.lang==='en'?b:a;
 let mode=0,brand='',stock={},palette=[],message='',lastLang='',maxed=false;
 const modes=panel.querySelector('.modes');
 for(let i=0;i<4;i++){const b=document.createElement('button');modes.append(b);b.onclick=()=>{mode=i;maxed=i===1||i===2;paint();schedule(false)}}
 for(const source of document.querySelectorAll('.time-box [data-experience]')){
  const b=document.createElement('button');$('pace').append(b);b.onclick=()=>source.click();
 }
 function paint(){
  lastLang=document.documentElement.lang;
  [...modes.children].forEach((b,i)=>{b.textContent=tr(['按豆量','按时间','按拼板','按库存'][i],['Beads','Time','Boards','Stock'][i]);b.setAttribute('aria-pressed',i===mode)});
  ['clockPlan','pegPlan','stash'].forEach((id,i)=>$(id).hidden=mode!==i+1);
  panel.querySelector('#clockPlan span').textContent=tr('可用时间（分钟）','Minutes available');
  panel.querySelector('#pegPlan span').textContent=tr('块 · 自动安排横纵布局','boards · auto layout');
  [...$('pace').children].forEach((b,i)=>{b.textContent=i?tr('熟练','Skilled'):tr('新手','Beginner');b.setAttribute('aria-pressed',state.experience===(i?'expert':'beginner'))});
  $('useColors').textContent=tr('选中图纸用色','Select chart colors');$('clearStock').textContent=tr('清空','Clear');
  $('findCode').placeholder=tr('搜索色号，如 A1','Search codes, e.g. A1');
  panel.querySelector('#stash small').textContent=tr('勾选已有颜色，数量留空表示不限。透明包边豆另计。','Select owned colors. Blank counts are unlimited. Clear edges are separate.');
  $('limitNote').textContent=message;
 }
 function save(){try{localStorage.setItem('beads-stock:'+brand,JSON.stringify(stock))}catch{}schedule(false)}
 function list(){
  const f=$('findCode').value.trim().toUpperCase();
  $('stockList').replaceChildren();
  for(const c of palette.filter(c=>c.code.toUpperCase().includes(f))){
   const row=document.createElement('div'),label=document.createElement('label'),check=document.createElement('input'),dot=document.createElement('i'),num=document.createElement('input');
   check.type='checkbox';check.checked=Object.hasOwn(stock,c.code);dot.style.background=c.hex;
   label.append(check,dot,c.code);num.type='number';num.min=0;num.placeholder='∞';num.value=stock[c.code]??'';num.disabled=!check.checked;num.setAttribute('aria-label',c.code+' ×');
   check.onchange=()=>{num.disabled=!check.checked;if(check.checked)stock[c.code]=num.value;else delete stock[c.code];save()};
   num.oninput=()=>{stock[c.code]=num.value===''?'':Math.max(0,Math.floor(+num.value));save()};
   row.append(label,num);$('stockList').append(row);
  }
 }
 $('findCode').oninput=list;
 $('clearStock').onclick=()=>{stock={};list();save()};
 $('useColors').onclick=()=>{for(const c of state.pattern?.colors||[])if(c.count&&!c.transparent)stock[c.code]??='';list();save()};
 for(const id of ['minutes','boards']){
  $(id).oninput=()=>{maxed=true;schedule(false)};
  $(id).onchange=()=>{$(id).value=number(id);maxed=true;schedule(false)};
 }
 function number(id){return Math.min(+$(id).max,Math.max(1,Math.floor(+$(id).value)))}
 function choose(access){
  palette=state.brandMatch.colors||[];
  const key=state.brandMatch.name+'-'+palette.length;
  if(brand!==key){brand=key;try{stock=JSON.parse(localStorage.getItem('beads-stock:'+key))||{}}catch{stock={}}$('findCode').value='';list()}
  let pal=state.brandMatch.colors||null,levels=state.levels;
  const selected=palette.filter(c=>Object.hasOwn(stock,c.code)&&stock[c.code]!==0);
  if(mode===3&&selected.length)pal=selected;
  const budget=l=>state.autoColor?E.autoColors(state.source,l.total,access.colors):+$('colors').value;
  if(mode===1)levels=levels.filter(l=>E.estimate(l.total,Math.min(budget(l),pal?.length||Infinity)+(state.mode==='none'?0:1),state.experience).high<=number('minutes'));
  if(mode===2)levels=levels.filter(l=>BeadBoards.plan(l.width,l.height).count<=number('boards'));
  const fits=levels.length>0;
  if(!fits)levels=[state.levels[0]];
  const cap=levels.at(-1),slider=$('amount');
  slider.max=levels===state.levels?100:E.amountForTotal(state.levels,cap.total);
  if(maxed)slider.value=slider.max;maxed=false;
  const level=E.levelAt(state.levels,slider.value);
  return {level,pal,levels,report(p){
   message='';
   if(mode===1||mode===2)message=fits?tr('建议上限 '+cap.total+' 颗，可继续下调。','Up to '+cap.total+' beads. Slide to reduce.'):tr('最小图纸仍超出限制，当前仅预览。请增加预算。','Even the smallest preview exceeds the limit. Increase the budget.');
   if(mode===1)message+=tr(' 按预估耗时上限保守计算，实际因人而异。',' Based on the upper estimate. Actual time varies.');
   if(mode===3){
    const gaps=p.colors.filter(c=>!c.transparent&&stock[c.code]!==''&&c.count>stock[c.code]).map(c=>c.code+' × '+(c.count-stock[c.code]));
    message=!selected.length?tr('未选可用色，暂按完整色卡预览。','No usable colors selected. Preview uses the full palette.'):tr('可用 '+selected.length+' 色','Available colors: '+selected.length)+(gaps.length?tr(' · 还缺 ',' · Short by ')+gaps.join('、'):tr(' · 已填数量够用',' · Entered counts suffice'));
    if(p.borderCount)message+=tr(' · 另需透明豆 ',' · Clear beads needed: ')+p.borderCount;
   }
   paint();
  }};
 }
 window.addEventListener('resize',()=>{if(lastLang!==document.documentElement.lang){paint();if(state.raw)schedule(false)}});
 paint();
 return {choose,pace(){if(mode===1){maxed=true;schedule(false)}},snapshot(){return {mode,minutes:number('minutes'),boards:number('boards'),}},restore(v){mode=v?.mode||0;$('minutes').value=v?.minutes||120;$('boards').value=v?.boards||1;$('amount').max=100;maxed=false;paint()}};
})();
