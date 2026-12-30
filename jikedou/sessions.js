const StudioSession=(()=>{
 const M=Making,key='personal-beads-v1';
 const tr=(a,b)=>document.documentElement.lang==='en'?b:a;
 let personal=0;
 try{personal=Number(localStorage.getItem(key))||0}catch{}
 const speed=()=>personal||5;
 function speedLabel(){return (personal?tr('个人','My pace'):tr('参考','Default'))+' · '+Number(speed().toFixed(2))+tr(' 颗/分',' beads/min')}
 function adjust(){
  const d=workSheet(tr('我的拼豆速度','My bead pace'),tr);
  d.id='myPace';
  calibration(d.querySelector('section'));
 }
 function note(){return (personal?tr('个人速度','Personal pace'):tr('参考假设','Assumed pace'))+' · '+Number(speed().toFixed(2))+tr(' 颗/分。假设换色每次 30 秒，不含熨烫。',' beads/min. Assumes 30 s per color change. Excludes ironing.')}
 function chartReader(pick,fill){
  const area=document.createElement('div');area.className='chart-reader';pick.after(area);
  area.innerHTML='<button type="button"></button><input type="file" hidden accept="image/png,image/jpeg,image/webp"><small role="status"></small><button type="button" hidden></button>';
  const [choose,file,note,use]=area.children;
  function reset(){
   choose.textContent=tr('从旧图纸图片识别颗数','Count beads from a chart image');
   note.textContent=tr('适用于正面、网格清晰的图纸。在本机识别。','Use a straight, clear grid. Counted on this device.');
   use.hidden=true;use.onclick=null;
  }
  choose.onclick=()=>file.click();
  file.onchange=async()=>{
   const f=file.files[0];file.value='';if(!f)return;
   const url=URL.createObjectURL(f);choose.disabled=true;use.hidden=true;
   note.textContent=tr('正在读取网格…','Reading the grid…');
   try{
    const image=new Image();image.src=url;await image.decode();
    const scale=Math.min(1,1600/Math.max(image.width,image.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const result=countChart(ctx.getImageData(0,0,canvas.width,canvas.height));
    if(!result)throw Error();
    const {cols,rows,count}=result;
    note.textContent=cols+' × '+rows+tr(' 格，约 '+count+' 颗。请对照原图核对空格和白色豆。',' grid, about '+count+' beads. Verify blank cells and white beads.');
    use.textContent=tr('填入 '+count+' 颗','Use '+count+' beads');
    use.hidden=false;use.onclick=()=>{fill(count);use.hidden=true};
   }catch{
    note.textContent=tr('没读清网格。请裁掉四周杂项重试，或手填颗数。','Grid unclear. Crop to the full grid and retry, or enter the count.');
   }finally{URL.revokeObjectURL(url);choose.disabled=false}
  };
  return reset;
 }
 function calibration(parent){
  const box=document.createElement('section');box.className='session';
  box.innerHTML='<strong></strong><p></p><input type="number" min="1"><input type="number" min="0.01" step="any"><button class="go"></button><button></button><small role="status"></small>';
  parent.append(box);
  const [n,m]=box.querySelectorAll('input'),[save,reset]=box.querySelectorAll('button'),status=box.lastChild;

  const pick=document.createElement('select');n.before(pick);
  const refill=()=>{
   pick.replaceChildren(new Option(tr('从已存图纸读取颗数','Use a saved bead count'),''));
   for(const row of window.savedBeadCounts())pick.add(new Option(row.label,row.total));
   if(!pick.options[1])pick.add(new Option(tr('还没有已存图纸，可手填','No saved patterns yet'),''));
   pick.setAttribute('aria-label',pick.options[0].text);
  };
  function fill(count){n.value=count;m.value='';status.textContent='';m.focus()}
  const resetScan=chartReader(pick,fill);
  pick.onchange=()=>{if(pick.value){fill(pick.value);resetScan()}pick.value=''};
  window.addEventListener('librarychange',refill);
  parent.closest('dialog')?.addEventListener('close',()=>window.removeEventListener('librarychange',refill),{once:true});
  const fields=document.createElement('div');fields.className='pace-fields';n.before(fields);
  const labels=[n,m].map(input=>{
   const label=document.createElement('label'),text=document.createElement('span');
   label.append(text,input);fields.append(label);return text;
  });
  function refresh(){
   refill();resetScan();box.firstChild.textContent=note();
   box.querySelector('p').textContent=tr('第一次拼或记不清？直接用参考速度。有经验可以选一张拼过的图纸，或手填颗数。请扣除换色、休息和熨烫的时间。','New or unsure? Keep the default. Otherwise, choose a past pattern or enter the count. Exclude color changes, breaks and ironing.');
   labels[0].textContent=tr('实际完成颗数','Beads placed');
   labels[1].textContent=tr('排豆分钟数','Active minutes');
   save.textContent=tr('保存个人速度','Save pace');reset.textContent=tr('恢复参考速度','Use reference');reset.hidden=!personal;
  }
  function commit(value){
   try{localStorage.setItem(key,String(value))}catch{status.textContent=tr('本机保存失败','Unable to save');return}
   personal=value;refresh();profileRefresh();time();
   planner.pace();
   status.textContent=tr('已保存','Saved');
   if(value)box.closest('#myPace')?.close();
  }
  save.onclick=()=>{let rate;try{rate=M.rate(n.value,m.value)}catch{status.textContent=tr('请输入正整数颗数和有效分钟数','Enter a positive whole count and valid minutes.');return}commit(rate)};
  reset.onclick=()=>commit(0);refresh();return refresh;
 }
 let profileRefresh=()=>{};
 function init(){
  profileRefresh=calibration(document.querySelector('.profile-menu').parentNode);
  new MutationObserver(()=>{profileRefresh();time();planner.locate()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 }
 function attach(d,patternKey,p,frame){
  const marks=frame(null)[6],timer=document.createElement('div'),review=document.createElement('div');
  timer.className='session';timer.id='sessionTimer';review.id='sessionReview';
  d.querySelector('.guide-extras').prepend(timer,review);
  const clockKey='clock:'+patternKey,choiceKey='pace-choice:'+patternKey;
  function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
  const saved=read(clockKey);
  let session=saved?.version===2?SessionGuide.ledger(p,marks,saved):null;
  let decision=read(choiceKey),ended=null,tick,hidden=false,skip=false,legacy=saved&&!session;
  if(session)decision=null;
  const complete=()=>marks.size===p.total;
  function persist(){
   try{
    if(session)localStorage.setItem(clockKey,JSON.stringify(session.snapshot()));
    else if(!legacy)localStorage.removeItem(clockKey);
   }catch{d.querySelector('#saveNote').textContent=tr('无法保存计时','Timer could not be saved')}
  }
  function pause(){if(session){session.watch.pause();persist();render()}}
  function start(){
   legacy=false;hidden=false;ended=null;skip=false;decision=null;
   session=SessionGuide.ledger(p,marks);session.watch.resume();persist();render();
  }
  function button(parent,name,fn,cls=''){
   const el=document.createElement('button');el.className=cls;el.textContent=name;el.onclick=fn;parent.append(el);return el
  }
  function line(parent,text,tag='p'){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
  function confirm(value,type){
   const previous=read(choiceKey);
   if(decision||previous&&(!ended||previous.id===ended.id||type!=='measured')){decision=previous||decision;render();return}
   const choice={type,speed:value,id:ended?.id||'untimed'};
   try{
    localStorage.setItem(choiceKey,JSON.stringify(choice));
    if(type!=='same'&&type!=='skip')localStorage.setItem(key,String(value));
   }catch{
    try{if(previous)localStorage.setItem(choiceKey,JSON.stringify(previous));else localStorage.removeItem(choiceKey)}catch{}
    line(review,tr('保存失败，请检查浏览器空间。','Could not save. Check browser storage.'));return
   }
   decision=choice;
   if(type!=='same'&&type!=='skip'){
    personal=value;profileRefresh();time();planner.pace();
   }
   render();
  }
  function result(){
   review.replaceChildren();
   if(session||(!ended&&!complete()))return;
   review.className='session';
   if(ended){
    line(review,tr('计时内新增 ','Timed beads · ')+ended.count+tr(' 颗 · ',' · ')+M.duration(ended.elapsed),'strong');
    line(review,tr('计入 '+ended.colors+' 色，扣除换色 '+ended.deduct/1000+' 秒。净排豆 ',ended.colors+(ended.colors===1?' color. Deducted ':' colors. Deducted ')+ended.deduct/1000+' s for changes. Active ')+M.duration(ended.net));
   }
   if(ended&&!ended.speed)line(review,tr('没有有效颗数或净用时，未更新速度。','No timed beads or active time. Pace unchanged.'));
   if(!decision&&(!ended?.speed||skip))decision=read(choiceKey);
   if(ended&&decision&&decision.id!==ended.id){
    if(skip)line(review,tr('已跳过，速度不变。','Skipped. Pace unchanged.'));
    return
   }
   if(decision){
    line(review,decision.type==='skip'?tr('已跳过，速度不变。','Skipped. Pace unchanged.'):decision.type==='same'?tr('已记录，速度不变。','Noted. Pace unchanged.'):tr('已确认速度 ','Saved pace · ')+Number(decision.speed.toFixed(2))+tr(' 颗/分',' beads/min'));
    return
   }
   if(ended?.speed&&!skip){
    line(review,tr('核对本次计时结果。仅保存后更新个人速度。','Check the timed result. Your pace changes only if you save.'));
    line(review,Number(ended.speed.toFixed(2))+tr(' 颗/分',' beads/min'),'strong');
    button(review,tr('保存个人速度','Save pace'),()=>confirm(ended.speed,'measured'),'go');
    button(review,tr('跳过','Skip'),()=>{skip=true;result()});return
   }
   if(!complete()){if(skip&&ended)line(review,tr('已跳过，速度不变。','Skipped. Pace unchanged.'));return}
   line(review,tr('这次比预计拼得怎么样？','How did the estimate compare?'),'strong');
   line(review,tr('选快或慢会将个人速度上调或下调 5%。可跳过。','Faster or slower adjusts your pace by 5%. You can skip.'));
   for(const [n,zh,en] of [[1,'比预计快一点','A bit faster'],[0,'差不多','About right'],[-1,'比预计慢一点','A bit slower']]){
    button(review,tr(zh,en),()=>confirm(SessionGuide.adjust(speed(),n),n?'adjusted':'same'),'pace-vote')
   }
   button(review,tr('跳过','Skip'),()=>confirm(speed(),'skip'));
  }
  function render(){
   clearInterval(tick);timer.replaceChildren();result();
   const btn=(name,fn)=>button(timer,name,fn);
   if(!session){
    if(legacy)line(timer,tr('旧计时缺少逐格记录，仅保留用时 ','Earlier timer has no mark history · ')+M.duration(saved.elapsed||+saved||0));
    if(!complete()&&!ended){
     if(!skip)timer.append(tr('要记录实际用时吗？','Track this session?'));
     btn(tr('开始正计时','Start stopwatch'),start);
     if(!skip)btn(tr('暂不记录','Not now'),()=>{skip=true;render()});
    }else if(!complete())btn(tr('重新计时','New session'),start);
    return
   }
   const watch=session.watch,label=line(timer,'','strong');
   const show=()=>{label.textContent=M.duration(watch.elapsed())+' · '+session.size()+tr(' 颗',' beads')};
   label.hidden=hidden;show();if(watch.running()&&!hidden)tick=setInterval(show,500);
   btn(watch.running()?tr('暂停','Pause'):tr('继续','Resume'),()=>{watch.running()?watch.pause():watch.resume();persist();render()});
   btn(hidden?tr('显示','Show'):tr('隐藏','Hide'),()=>{hidden=!hidden;render()});
   btn(tr('结束计时','Finish'),()=>{
    watch.pause();ended=session.result();session=null;persist();render();
   });
   line(timer,tr('只计运行时新增且保留的标记。休息时可暂停，让眼睛也歇一会儿。','Only new marks kept while timing count. Pause for a break and rest your eyes.'),'small');
  }
  d.recordMarks=(ids,on,undo)=>{
   if(ended&&undo&&!decision)ended=null;
   const delta=session?.record(ids,on,undo)||{};
   persist();render();return delta
  };
  window.addEventListener('pagehide',pause);
  render();

  const smart=document.createElement('details');smart.className='session';
  smart.innerHTML='<summary></summary><p></p><button></button><button disabled></button><button disabled></button><small role="status"></small>';
  review.after(smart);
  smart.firstChild.textContent=tr('普通板 · 可选智能板','Regular board · Optional smart board');
  smart.querySelector('p').textContent=tr('仅酷猫蓝牙协议，未实机验证。发送会替换板上显示，仅点亮当前拼板所选色的未完成位置。','Kumao BLE only, hardware untested. Sending replaces the display with unfinished positions of the selected color on this board.');
  const [connect,send,clear]=smart.querySelectorAll('button'),msg=smart.lastChild;
  send.textContent=tr('发送当前色','Send color');clear.textContent=tr('清屏','Clear');
  let device,ch,bounds,timeout,closed=false;
  function disconnect(){
   clearTimeout(timeout);bounds=null;ch=null;
   if(device){device.removeEventListener('gattserverdisconnected',lost);device.gatt.disconnect();device=null}
   connect.textContent=tr('连接酷猫','Connect Kumao');connect.disabled=false;send.disabled=clear.disabled=true;msg.textContent=''
  }
  function lost(){disconnect();msg.textContent=tr('连接已断开或设备不兼容','Disconnected or unsupported device')}
  disconnect();
  if(!navigator.bluetooth){connect.disabled=true;msg.textContent=tr('此浏览器不支持蓝牙，可继续使用普通板。','Bluetooth unavailable. Use a regular board.')}
  const write=a=>ch.writeValueWithResponse(new Uint8Array(a));
  connect.onclick=async()=>{
   if(device)return disconnect();
   connect.disabled=true;
   try{
    const dev=await navigator.bluetooth.requestDevice({filters:[{namePrefix:'kmpd-'},{namePrefix:'pindou-'}],optionalServices:[M.service]});
    if(closed)return;
    device=dev;device.addEventListener('gattserverdisconnected',lost);
    const server=await device.gatt.connect();
    if(closed){dev.gatt.disconnect();return}
    ch=await (await server.getPrimaryService(M.service)).getCharacteristic(M.characteristic);
    ch.addEventListener('characteristicvaluechanged',e=>{
     if(e.target!==ch)return;
     const v=e.target.value,a=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);
     if(a[0]>=225||a[0]===160&&a[2])return lost();
     if(a[0]!==161)return;
     bounds=M.info(a);if(!bounds)return lost();
     clearTimeout(timeout);connect.textContent=tr('断开','Disconnect');connect.disabled=send.disabled=clear.disabled=false;
     msg.textContent=dev.name+' · '+bounds.w+' × '+bounds.h;
    });
    await ch.startNotifications();timeout=setTimeout(lost,6000);await write(M.query)
   }catch{lost()}
  };
  async function transmit(clearOnly){
   send.disabled=clear.disabled=true;
   const target=ch;
   try{
    const frames=clearOnly?[[1],[3]]:M.packets(p,...frame(bounds));
    for(const packet of frames){if(!ch||target!==ch)return;await write(packet);await new Promise(r=>setTimeout(r,25))}
    msg.textContent=tr('已发送，请核对拼板','Sent. Check the board.')
   }catch(e){msg.textContent=e.message==='size'?tr('超出拼板范围，请选择单块拼板。','Too large. Select one board.'):tr('请核对颜色和连接','Check color and connection')}
   finally{if(ch===target&&bounds)send.disabled=clear.disabled=false}
  }
  send.onclick=()=>transmit(false);clear.onclick=()=>transmit(true);
  function cleanup(){
   closed=true;clearInterval(tick);session?.watch.pause();persist();window.removeEventListener('pagehide',pause);
   d.removeEventListener('close',cleanup);disconnect();
  }
  d.addEventListener('close',cleanup,{once:true});
 }
 return {init,attach,note,speed,speedLabel,adjust,tr}
})();
