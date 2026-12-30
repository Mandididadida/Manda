const Membership={isPro:()=>true};
document.body.classList.add('all-features-open');
document.querySelectorAll('.locked').forEach(el=>{el.classList.remove('locked');el.removeAttribute('aria-disabled')});
document.getElementById('colors').max=221;

const PhotoChoice=(()=>{
 const dialog=document.createElement('dialog');
 dialog.className='photo-choice';
 dialog.setAttribute('aria-labelledby','prepTitle');
 document.body.append(dialog);
 const q=s=>dialog.querySelector(s);

 async function decode(file){
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>15*1024*1024)throw Error();
  const img=new Image(),url=URL.createObjectURL(file);
  try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
  if(img.width*img.height>40000000)throw Error();
  const c=document.createElement('canvas'),r=Math.min(1,1600/Math.max(img.width,img.height));
  c.width=Math.max(1,Math.round(img.width*r));c.height=Math.max(1,Math.round(img.height*r));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const out=new Image();out.src=c.toDataURL();await out.decode();return out;
 }
 function open(image,settings){
  const en=document.documentElement.lang==='en',t=(zh,eng)=>en?eng:zh;
  const tools=Handoff.options(en);
  const canAuto=AutoEdit.available;
  let automatic=canAuto,closed=false,reading=false;
  const gemini=tools.find(tool=>tool.en==='Gemini');
  let provider=Handoff.preferred(localStorage.getItem('ai-choice'));
  let cut=settings.withAI,chibi=false,cartoon=false,photo=image;
  let source,levels,level,originalCanvas,frame,revision=0,done;
  const drafts=new Map();
  let draftKey='';
  function prepare(img,filter){
   const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
   const raw=ctx.getImageData(0,0,c.width,c.height);
   const pixels=filter?E.cartoon(raw.data,c.width,c.height):raw.data;
   const next=E.prepare(E.tone(pixels,settings.tone),c.width,c.height,false);
   const available=E.levels(next,settings.mode,settings.cap);
   source=next;levels=available;photo=img;cartoon=filter;
   if(!originalCanvas)originalCanvas=c;
  }
  prepare(image,false);
  dialog.innerHTML=`
   <div class="prep-heading"><h2 id="prepTitle" tabindex="-1" autofocus>${t('准备图纸','Prepare your pattern')}</h2>
    <button class="dialog-close" aria-label="${t('关闭','Close')}">×</button></div>
   <div class="prep-body">
    <div class="draft-controls">
    ${settings.recrop?'<button id="reframe">'+t('← 重新框选原图','← Adjust crop')+'</button>':''}
    <div class="draft">
     <div class="draft-pair"><img id="draftPhoto" alt="${t('制图来源','Source photo')}"><span aria-hidden="true">→</span><canvas width="200" height="200" aria-label="${t('拼豆预览','Pattern preview')}"></canvas></div>
     <div class="draft-stats"><label for="draftAmount" id="previewName"></label>
      <strong id="draftTotal"></strong><small id="draftMetrics"></small><small id="draftBoards"></small><small id="draftTime"></small>
     </div>
    </div>
    ${settings.fitTime?'<small id="timeMatchNote">'+t('这是调整前的预览。下一步会按可用时间匹配精细度。','This is your starting detail. The next step fits the pattern to your available time.')+'</small>':''}
    <input type="range" min="0" max="100" step="any" id="draftAmount" aria-label="${t('调整豆量','Adjust bead count')}">
    <div class="range-ends"><span>${t('少量','Fewer beads')}</span><span>${t('精细','More detail')}</span></div>
    <div class="prep-row" id="localControls"><button id="deviceCut" type="button">${t("本机抠图","Local cutout")}</button><button id="toon" aria-pressed="false">${t('本地卡通滤镜','Cartoon filter')}</button><span>${t('在本机处理，不消耗云端额度','On device · no AI credits')}</span></div>
    <p class="draft-note">${t('当前预览按原图计算。导入处理图后，会根据新轮廓重新计算豆量和板数。','Preview based on your original. We’ll recalculate beads and boards when you import an edit.')}</p>
    </div>
    <div id="aiOptions">
     <div class="prep-row"><h3>${t('用自己的云端智能工具','Use your own cloud AI')}</h3><span>${t('可多选','Optional · combine effects')}</span></div>
     <div class="prep-actions"><button id="cut" aria-pressed="false">${t('去除背景','Remove background')}</button><button id="chibi" aria-pressed="false">${t('转卡通形象','Chibi')}</button></div>
     <p id="portraitTip">${t('小图容易丢失五官细节。试试去背景、转卡通形象或增加豆量。','Small grids lose facial detail. Try a cutout, chibi or more beads.')}</p>
     <div id="external" hidden>
      <div id="editModes" ${canAuto?'':'hidden'}>
       <button id="autoMode">${t('自动导入','Auto import')}</button>
       <button id="manualMode">${t('手动导入','Manual import')}</button>
      </div>
      <div id="autoPanel" hidden>
       <div class="auto-line"><img alt="" width="24" height="24" src="./miniprogram/assets/ai/${gemini.icon}"><strong>Nano Banana 3</strong><small>${t('约一千像素','1K')} · Puter</small></div>
       <p>${t('确认发送后，照片和提示词将交给 Puter 和 Replicate 处理。使用你的 Puter 额度，可能付费。','Confirm to send the photo and prompt to Puter and Replicate. Your Puter allowance or charges apply.')}</p>
      </div>
      <div class="provider-picker">
       <button id="provider" aria-expanded="false" aria-controls="providerList"></button>
       <div id="providerList" hidden></div>
      </div>
      <div class="prep-row"><label for="aiPrompt" id="promptTitle"></label><div class="text-actions"><button id="expandPrompt" aria-expanded="false" aria-controls="aiPrompt">${t('展开','Expand')}</button><button id="copyPrompt">${t('复制提示词','Copy prompt')}</button></div></div>
      <textarea id="aiPrompt" rows="4" spellcheck="false"></textarea>
      <div id="autoAction" hidden>
       <div class="auto-line"><span id="autoAccount"></span><button id="autoLogout" hidden>${t('断开连接','Disconnect')}</button></div>
       <button id="autoRun" disabled></button>
       <div id="autoFeedback" role="status"></div>
       <button id="autoStop" hidden>${t('停止等待','Stop waiting')}</button>
       <div id="autoRecovery" hidden><a id="autoLink" target="_blank" rel="noopener noreferrer">${t('保存处理图','Save edit')}</a><button id="autoPick">${t('选择处理图','Choose edit')}</button></div>
      </div>
      <div id="manualAction">
      <p id="providerTip"></p>
      <a id="openAI" target="_blank" rel="noopener noreferrer"></a>
      <button id="sharePhoto" hidden>${t('系统分享照片和提示词','Share photo and prompt')}</button>
      <button id="importAI">${t('导入处理结果','Import AI image')}<span>${t('也可粘贴或拖入','Or paste or drop here')}</span></button>
      </div>
      <input type="file" accept="image/png,image/jpeg,image/webp" hidden>
     </div>
    </div>
    <div id="resultTools" hidden><p id="resultTip"></p><button id="revert">${t('返回原图和提示词','Back to photo and prompt')}</button></div>
    <div role="status"></div>
   </div>
   <div class="prep-foot"><button class="primary" id="direct"></button></div>`;
  const area=q('#aiPrompt'),amount=q('#draftAmount'),status=q('.prep-body > [role=status]');
  const list=q('#providerList'),picker=q('#provider'),external=q('#external');
  const body=q('.prep-body'),file=q('input[type=file]');
  const auto=AutoEdit.bind({q,t,live:()=>!closed,reading:()=>reading,sendImage:()=>image.src,accept:useEdit,
   lock(busy){
    for(const el of dialog.querySelectorAll('#draftAmount,#cut,#chibi,#autoMode,#manualMode,#revert'))el.disabled=busy;
    area.readOnly=busy;
    q('#direct').disabled=busy||reading;
   }
  });
  function switchMode(next){
   if(auto.busy()||reading)return;
   automatic=next;
   toggleList(false);
   q('#autoMode').setAttribute('aria-pressed',String(next));
   q('#manualMode').setAttribute('aria-pressed',String(!next));
   q('#autoPanel').hidden=q('#autoAction').hidden=!next;
   q('.provider-picker').hidden=q('#manualAction').hidden=next;
   q('#copyPrompt').hidden=next;
   status.textContent='';
   if(next&&!external.hidden)auto.start();
   if(level)updatePrompt();
  }
  q('#autoMode').onclick=()=>switchMode(true);
  q('#manualMode').onclick=()=>switchMode(false);
  amount.value=settings.amount;
  function finish(choice){
   if(closed)return;
   if(auto.busy()&&!confirm(t('要停止等待并关闭吗？已发出的处理请求可能消耗额度，结果将不会导入。','Close before completion? Submitted edits may still use credits and will not be imported.')))return;
   closed=true;auto.dispose();
   revision++;cancelAnimationFrame(frame);dialog.close();
   window.removeEventListener('resize',resizePrompt);
   dialog.onpaste=dialog.ondragover=dialog.ondrop=dialog.oncancel=dialog.onclick=dialog.onkeydown=dialog.onfocusin=null;
   dialog.replaceChildren();done(choice);
  }
  function updatePrompt(){
   if((!cut&&!chibi)||photo!==image)return;
   const tool=automatic?gemini:tools[provider];
   draftKey=[automatic?'auto':provider,cut,chibi,level.long].join('-');
   const pad=settings.mode==='none'?0:2;
   const suggested=Handoff.prompt({cut,chibi,en,provider:tool.id,level:{...level,width:level.width-pad,height:level.height-pad}});
   area.value=drafts.get(draftKey)??(en?suggested:suggested
    .replace('大头小身的 Q 版插画','大头小身的卡通插画').replace('透明 PNG','带透明背景的无损图片')
    .replace('可下载的 PNG','可下载的无损图片').replace('<brief>','【处理要求】').replace('</brief>','').trim());
   q('#promptTitle').textContent=automatic?t('和 Nano Banana 3 说','Ask Nano Banana 3'):t('和 '+tool.name+' 说','Ask '+tool.name);
   q('#openAI').textContent=t('复制并打开 '+tool.name+' ↗','Copy & open '+tool.name+' ↗');
   q('#providerTip').textContent=tool.assist
    ?t('仅辅助写提示词。把回复交给能编辑图片的智能工具，保存出图后回来导入。使用你自己的账号额度。','Prompt help only. Use the reply in an image editor, then import the result. Your AI account limits apply.')
    :t('用你的云端账号上传照片、粘贴提示词并发送。保存结果后回来导入。费用及额度由该平台决定。','Attach the photo and paste the prompt in your AI account. Save the result and import it here. Your plan and limits apply.');
   checkPrompt();
   resizePrompt();
  }
  function resizePrompt(){
   const full=q('#expandPrompt').getAttribute('aria-expanded')==='true';
   area.style.height='';
   if(full)area.style.height=area.scrollHeight+3+'px';
  }
  window.addEventListener('resize',resizePrompt);
  q('#expandPrompt').onclick=e=>{
   const full=e.target.getAttribute('aria-expanded')!=='true';
   e.target.setAttribute('aria-expanded',String(full));
   e.target.textContent=full?t('收起','Collapse'):t('展开','Expand');
   resizePrompt();
  };
  function checkPrompt(){
   const empty=!area.value.trim();
   auto.render();
   q('#copyPrompt').disabled=empty;q('#sharePhoto').disabled=empty;
   const link=q('#openAI');
   link.setAttribute('aria-disabled',String(empty));
   if(empty)link.removeAttribute('href');else link.href=tools[provider].url;
  }
  function renderDraft(){
   level=E.levelAt(levels,amount.value);
   const boards=BeadBoards.plan(level.width,level.height).count;
   const total=level.total.toLocaleString(en?'en-US':'zh-CN')+t(' 颗',' beads');
   q('#draftTotal').textContent=total;amount.setAttribute('aria-valuetext',total);
   q('#draftMetrics').textContent=level.width+' × '+level.height+t(' 格',' grid');
   q('#draftBoards').textContent='52×52 '+t('板 × ','boards × ')+boards;
   updatePrompt();
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
    const c=q('canvas'),colors=E.autoColors(source,level.total,221);
    const chart=E.generate(source,level,settings.mode,colors,settings.palette);
    const stats=Making.timing(chart,StudioSession.speed());
    q('#draftTime').textContent=t('约 ','About ')+Making.timeLabel(stats.work,en);
    sizeGuide.show(amount.nextElementSibling,chart);
    E.draw(c.getContext('2d'),chart,c.width,c.height,{});
   });
  }
  function refresh(){
   status.textContent='';
   const imported=photo!==image,ai=(cut||chibi)&&!imported;
   dialog.classList.toggle('with-ai',ai);
   q('#draftPhoto').src=photo.src;
   q('#previewName').textContent=imported?t('处理图预览','Edited photo'):cartoon?t('卡通预览','Cartoon preview'):t('原图预览','Original preview');
   q('#localControls').hidden=ai||imported;
   q('#toon').setAttribute('aria-pressed',String(cartoon));
   q('#cut').setAttribute('aria-pressed',String(cut));
   q('#chibi').setAttribute('aria-pressed',String(chibi));
   q('#aiOptions').hidden=imported;q('#resultTools').hidden=!imported;
   external.hidden=!ai;q('#portraitTip').hidden=ai;
   q('#direct').disabled=auto.busy();
   if(ai&&automatic)auto.start();
   q('#direct').textContent=ai?t('跳过云端处理，用原图生成图纸','Skip AI · Use original'):t('直接生成拼豆图纸','Make pattern on device');
   renderDraft();
  }
  function toggleList(show){
   list.hidden=!show;picker.setAttribute('aria-expanded',String(show));
   if(show)list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
   if(show)list.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'});
  }
  function logo(tool){
   return '<img alt="" width="24" height="24" src="./miniprogram/assets/ai/'+tool.icon+'"><span>'+tool.name+'</span>'+(tool.assist?'<small>'+t('提示词辅助','Prompt help')+'</small>':'');
  }
  function select(i){
   provider=i;picker.innerHTML=logo(tools[i])+'<span aria-hidden="true">⌄</span>';
   picker.setAttribute('aria-label',t('选择智能工具，当前 ','Choose AI, currently ')+tools[i].name);
   Array.from(list.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   toggleList(false);status.textContent='';
  }
  for(const tool of tools){
   const button=document.createElement('button');button.innerHTML=logo(tool);
   button.onclick=()=>{select(tool.id);updatePrompt();picker.focus();localStorage.setItem('ai-choice',String(provider))};
   list.append(button);
  }
  picker.onclick=()=>toggleList(list.hidden);
  dialog.onfocusin=dialog.onclick=e=>{if(!e.target.closest('.provider-picker'))toggleList(false)};
  dialog.onkeydown=e=>{
   if(e.key==='Escape'&&!list.hidden){e.preventDefault();toggleList(false);picker.focus();return}
   if(!e.target.closest('.provider-picker')||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
   e.preventDefault();
   if(list.hidden)return toggleList(true);
   const i=Array.from(list.children).indexOf(document.activeElement);
   list.children[e.key==='Home'?0:e.key==='End'?tools.length-1:(i+(e.key==='ArrowDown'?1:-1)+tools.length)%tools.length].focus();
  };
  select(provider);
  switchMode(automatic);
  area.oninput=()=>{
   drafts.set(draftKey,area.value);status.textContent='';checkPrompt();resizePrompt();
  };
  amount.oninput=()=>{status.textContent='';renderDraft()};
  q('#deviceCut').onclick=()=>localCutout(image,t,async blob=>{await useEdit(blob,()=>!closed,true);q('#resultTip').textContent=t('已在本机抠图，豆量已更新。','Cutout ready. Count updated locally.');q('#revert').textContent=t('返回原图','Back to original')});
  q('#toon').onclick=()=>{prepare(image,!cartoon);refresh()};
  for(const id of ['cut','chibi'])q('#'+id).onclick=()=>{
   revision++;
   if(cartoon)prepare(image,false);
   if(id==='cut')cut=!cut;else chibi=!chibi;
   refresh();
  };
  q('.dialog-close').onclick=()=>finish(null);
  dialog.oncancel=e=>{e.preventDefault();finish(null)};
  if(q('#reframe'))q('#reframe').onclick=()=>finish({recrop:true});
  q('#direct').onclick=()=>finish({image:photo,cartoon,amount:+amount.value});
  q('#revert').onclick=()=>{prepare(image,false);refresh();body.scrollTop=0};
  function announce(message){
   status.textContent=message;status.scrollIntoView({block:'nearest'});
  }
  async function copy(){
   const text=area.value;
   try{
    await navigator.clipboard.writeText(text);
   }catch{
    if(!area.isConnected||text!==area.value||external.hidden)return;
    area.select();
    try{if(!document.execCommand('copy'))throw Error()}catch{
     announce(t('复制未成功，请手动复制选中的提示词。','Select and copy the prompt manually.'));return;
    }
   }
   if(area.isConnected&&text===area.value)announce(t('已复制。请在所选工具中附图并粘贴。','Copied. Attach the photo and paste in your AI app.'));
  }
  q('#copyPrompt').onclick=copy;
  q('#openAI').onclick=e=>{if(!area.value.trim())e.preventDefault();else copy()};
  if(navigator.share&&navigator.canShare)originalCanvas.toBlob(blob=>{
   if(!blob||!area.isConnected)return;
   const files=[new File([blob],'photo.png',{type:'image/png'})];
   try{if(!navigator.canShare({files}))return}catch{return}
   const share=q('#sharePhoto');share.hidden=false;
   share.onclick=async()=>{
    try{await navigator.share({files,text:area.value})}
    catch(e){if(e.name!=='AbortError'&&area.isConnected)announce(t('分享不可用，请复制提示词。','Sharing unavailable. Copy the prompt instead.'))}
   };
  });
  async function useEdit(f,valid,local=false){
    const img=await decode(f);if(!valid()||(!local&&external.hidden))return;
    prepare(img,false);
    q('#revert').textContent=t('返回原图和提示词','Back to photo and prompt');q('#resultTip').textContent=cut&&!source.mask.includes(0)
     ?t('没有检测到透明区域，背景会计入豆量。可换成带透明背景的图片。','No transparent pixels found. The background will count as beads. Try a transparent PNG.')
     :t('已按处理图重新计算豆量，可以继续调整。','Bead count updated for this image. You can still adjust it.');
    refresh();body.scrollTop=0;
    requestAnimationFrame(()=>{if(!closed)q('#direct').focus({preventScroll:true})});
  }
  async function importFile(f){
   if(!f||external.hidden||photo!==image||auto.busy()||reading)return;
   const id=++revision;
   reading=true;auto.render();
   q('#direct').disabled=true;
   try{
    await useEdit(f,()=>id===revision);
   }catch{if(id===revision)announce(t('请用有可见内容的图片，限 15 兆字节 和 4000 万像素。','Choose a visible JPG, PNG or WebP up to 15 MB and 40 MP.'))}
   finally{reading=false;if(!closed){q('#direct').disabled=auto.busy();auto.render()}}
  }
  q('#importAI').onclick=()=>file.click();
  file.onchange=()=>{importFile(file.files[0]);file.value=''};
  dialog.onpaste=e=>{const f=e.clipboardData?.files[0];if(f&&!external.hidden){e.preventDefault();importFile(f)}};
  dialog.ondragover=e=>e.preventDefault();
  dialog.ondrop=e=>{e.preventDefault();importFile(e.dataTransfer.files[0])};
  return new Promise(resolve=>{done=resolve;refresh();dialog.showModal();body.scrollTop=0});
 }
 return {open};
})();
