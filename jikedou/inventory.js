'use strict';
// This panel reads the finished, corrected pattern. Stock edits never call build().
function inventoryPanel(box,review,tr){
 const S=BeadStock;
 let pattern,brandKey='',palette=[],stock={},report,chartOnly=true,checked=false,unsaved=false;
 box.innerHTML=`<strong id="stockTitle"></strong>
  <div id="stockStatus" role="status"></div>
  <div id="stockTools">
   <div class="stockActions"><button id="useColors"></button><button id="wholePalette"></button></div>
   <input type="search" id="findCode">
   <div id="stockList"></div>
   <small id="stockHint"></small>
   <button id="stockPreview"></button>
   <button id="clearStock"></button>
  </div>`;
 const reminder=document.createElement('div');reminder.id='stockReview';reminder.hidden=true;
 review.after(reminder);
 const en=()=>document.documentElement.lang==='en';
 function paint(){
  if(!pattern)return;
  $('stockTools').hidden=!palette.length;
  if(!palette.length){
   $('stockTitle').textContent=tr('先匹配品牌色卡','Choose a brand palette');
   $('stockStatus').textContent=tr('通用编号无法核对库存。请在选图时选择品牌。','Generic codes cannot be checked. Choose a brand in Photo.');
   reminder.hidden=true;return;
  }
  report=S.check(pattern,stock);
  const have=palette.filter(c=>S.available(stock,c.code)).length;
  const missing=report.missing.length;
  $('stockTitle').textContent=tr('图纸用色 · 已有 ','Pattern colors · ')+(report.used.length-missing)+' / '+report.used.length+tr(' 色',' marked');
  const msg=S.describe(report,en());
  $('stockStatus').textContent=msg+(unsaved?tr('\n本次勾选未能保存。','\nChanges could not be saved.'):'');
  reminder.hidden=!checked&&!Object.keys(stock).length;
  reminder.textContent=msg;
  $('useColors').textContent=tr('图纸用色','On chart');
  $('wholePalette').textContent=tr('完整色卡','All codes');
  $('useColors').setAttribute('aria-pressed',chartOnly);
  $('wholePalette').setAttribute('aria-pressed',!chartOnly);
  $('findCode').placeholder=tr('搜索色号，如 G19','Search codes, e.g. G19');
  $('findCode').setAttribute('aria-label',$('findCode').placeholder);
  $('stockHint').textContent=tr('勾选已有色号。右侧可填现有颗数，留空只核对色号。','Mark codes you have. Leave quantities blank to check codes only.');
  $('stockPreview').textContent=tr('只用已有色预览','Preview owned colors')+' · '+have;
  $('stockPreview').disabled=!have||!missing;
  $('stockPreview').hidden=!missing;
  $('clearStock').textContent=tr('清空勾选','Clear marks');
  $('clearStock').disabled=!Object.keys(stock).length;
 }
 function save(){
  checked=true;
  try{localStorage.setItem(brandKey,JSON.stringify(stock));unsaved=false}catch{unsaved=true}
  paint();
 }
 function list(){
  const query=$('findCode').value.trim().toUpperCase();
  const rows=$('stockList');rows.replaceChildren();
  if(!palette.length)return;
  const usage=new Map(report.used.map(c=>[c.code,c.count]));
  for(const c of (chartOnly?report.used:palette)){
   if(!c.code.toUpperCase().includes(query))continue;
   const row=document.createElement('div'),label=document.createElement('label'),check=document.createElement('input'),dot=document.createElement('i'),num=document.createElement('input');
   check.type='checkbox';check.checked=Object.prototype.hasOwnProperty.call(stock,c.code);dot.style.background=c.hex;
   check.dataset.code=c.code;
   const count=usage.get(c.code);
   label.append(check,dot,c.code);
   const required=document.createElement('span');
   required.textContent=count?'× '+count:'';
   label.append(required);
   num.type='number';num.inputMode='numeric';num.min=0;num.placeholder=tr('已有','Qty');num.value=stock[c.code]??'';num.disabled=!check.checked;
   num.setAttribute('aria-label',c.code+tr(' 现有颗数',' quantity owned'));
   check.onchange=()=>{num.disabled=!check.checked;if(check.checked)stock[c.code]=num.value;else{delete stock[c.code];num.value=''}save()};
   num.oninput=()=>{stock[c.code]=num.value===''?'':Math.max(0,Math.floor(+num.value));save()};
   num.onchange=()=>{num.value=stock[c.code]??''};
   row.append(label,num);rows.append(row);
  }
  if(!rows.children.length)rows.textContent=tr('当前范围内没有匹配色号','No matching codes in this view');
 }
 function scope(value){chartOnly=value;$('findCode').value='';paint();list()}
 $('findCode').oninput=list;
 $('useColors').onclick=()=>scope(true);
 $('wholePalette').onclick=()=>scope(false);
 $('clearStock').onclick=()=>{if(confirm(tr('清空这套色卡的勾选和数量？','Clear marks and quantities for this palette?'))){stock={};save();list()}};
 function inspect(chart,title){
  const d=workSheet(title,tr);d.id='stockZoom';
  const section=d.querySelector('section');
  section.innerHTML='<div class="paper"><canvas></canvas></div><div class="line"><button>−</button><button></button><button>＋</button></div>';
  const paper=section.firstChild,canvas=paper.firstChild,[less,fit,more]=section.querySelectorAll('button');
  let zoom=1,cell=0;
  fit.textContent=tr('全图','Fit');
  less.setAttribute('aria-label',tr('缩小','Zoom out'));more.setAttribute('aria-label',tr('放大','Zoom in'));
  function draw(next){
   const x=cell?(paper.scrollLeft+Math.min(canvas.clientWidth,paper.clientWidth)/2)/cell:chart.width/2;
   const y=cell?(paper.scrollTop+Math.min(canvas.clientHeight,paper.clientHeight)/2)/cell:chart.height/2;
   zoom=next;
   cell=Math.min(44,Math.min((paper.clientWidth-36)/chart.width,(parseFloat(getComputedStyle(paper).maxHeight)-36)/chart.height)*zoom);
   const w=Math.ceil(chart.width*cell)+36,h=Math.ceil(chart.height*cell)+36;
   canvas.width=Math.min(4096,w);canvas.height=Math.min(4096,h);
   canvas.style.width=w+'px';canvas.style.height=h+'px';
   const ctx=canvas.getContext('2d');ctx.scale(canvas.width/w,canvas.height/h);
   E.draw(ctx,chart,w,h,{labels:true,adaptive:18});
   paper.scrollLeft=x*cell-paper.clientWidth/2;paper.scrollTop=y*cell-paper.clientHeight/2;
   fit.disabled=less.disabled=zoom===1;more.disabled=cell>=44;
  }
  less.onclick=()=>draw(Math.max(1,zoom/2));fit.onclick=()=>draw(1);more.onclick=()=>draw(zoom*2);draw(1);
 }
 $('stockPreview').onclick=()=>{
  const variant=S.preview(pattern,palette,stock);if(!variant)return;
  const d=workSheet(tr('已有色试配','Owned color preview'),tr),section=d.querySelector('section');
  d.id='stockCompare';
  section.innerHTML=`<div class="stock-pair"><figure><figcaption></figcaption><button><canvas></canvas><span>↗</span></button></figure><figure><figcaption></figcaption><button><canvas></canvas><span>↗</span></button></figure></div>
   <p></p><div class="preview-codes"></div><small></small><button class="go"></button>`;
  const trial=S.check(variant,stock);
  section.querySelectorAll('figure').forEach((el,i)=>{
   const chart=i?variant:pattern,canvas=el.querySelector('canvas');
   canvas.width=canvas.height=640;
   E.draw(canvas.getContext('2d'),chart,640,640,{});
   el.querySelector('figcaption').textContent=(i?tr('已有色','Owned'):tr('原图','Original'))+' · '+(i?trial:report).used.length+tr(' 色',' colors');
   const title=el.querySelector('figcaption').textContent,open=el.querySelector('button');
   open.setAttribute('aria-label',tr('放大查看 ','Enlarge ')+title);
   open.onclick=()=>inspect(chart,title);
  });
  section.querySelector('p').textContent=tr('试配会改变缺失色号的颜色，可能损失细节。原图、纠色和制作进度均已保留。','Changing missing colors may remove detail. Your original, edits and progress are unchanged.');
  for(const c of trial.used){
   const badge=document.createElement('span'),dot=document.createElement('i');
   dot.style.background=c.hex;badge.append(dot,c.code+' × '+c.count);section.querySelector('.preview-codes').append(badge);
  }
  section.querySelector('small').textContent=S.describe(trial,en(),true);
  const back=section.querySelector('.go');back.textContent=tr('保留原图，返回核对','Keep original and return');back.onclick=()=>d.close();
 };
 return {
  sync(p,brand,active){
   pattern=p;palette=brand.colors||[];
   const k=palette.length?S.key(brand):'';
   if(brandKey!==k){
    brandKey=k;unsaved=false;chartOnly=true;$('findCode').value='';
    try{stock=k?S.normalize(JSON.parse(localStorage.getItem(k)),palette):{}}catch{stock={}}
   }
   if(active)checked=true;
   paint();if(active)list();
  },
  reset(){checked=false;chartOnly=true;$('findCode').value=''}
 };
}
