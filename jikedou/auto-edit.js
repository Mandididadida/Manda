// Only the web trial uses Puter. No developer key, account or payment fallback.
const AutoEdit=(()=>{
 const available=location.protocol==='https:' ||
   (location.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname));
 let ready,active=false;
 function load(){
  if(!available)return Promise.reject(Error('origin'));
  if(!ready)ready=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='vendor/puter/puter-2.6.5.js';
   script.onload=()=>window.puter?.ai?.txt2img?resolve(window.puter):reject(Error('sdk'));
   script.onerror=()=>reject(Error('sdk'));
   document.head.append(script);
  }).catch(err=>{ready=null;throw err});
  return ready;
 }
 function options(photo,prompt,cut){
  if(!prompt.trim()||!photo.startsWith('data:image/png;base64,'))throw Error('input');
  // Use the documented Replicate route for explicit alpha output.
  return {model:'replicate:google/nano-banana-3',quality:'1K',input_image:photo,prompt,
   providerOptions:{transparentBackground:cut}};
 }
 function reason(err,t){
  const code=String(err?.error?.code||err?.code||err?.error||err?.status||err?.message||'');
  if(/popup_blocked/.test(code))return t('登录窗口被拦截，请允许弹窗后重试。','Allow pop-ups to sign in to Puter.');
  if(/auth_window_closed|auth_timeout/.test(code))return t('授权未完成，没有发送图片。','Sign-in did not finish. No image was sent.');
  if(/fund|credit|quota|payment|balance|402|usage_limit/.test(code))return t('Puter 额度不足或受限。请查看你的用量，或使用原图。','Check your Puter allowance or use the original.');
  if(/401|auth|access_denied/.test(code))return t('请重新连接你的 Puter 账号。','Reconnect your Puter account.');
  if(/verification_required/.test(code))return t('请在 Puter 完成账号验证。','Please finish verification in Puter.');
  if(/sdk|origin/.test(code))return t('自动处理暂不可用。请切换到手动导入。','Automatic editing is unavailable. Try manual import.');
  if(/429|rate_limit/.test(code))return t('请求过于频繁，请稍后再试。','Rate limit reached. Please wait.');
  if(code==='busy')return t('上一次处理还未结束，请稍后再试。','The previous request is still running.');
  return t('未能完成处理，请检查网络和 Puter 账号。','Could not finish. Check your connection and Puter account.');
 }
 function safeURL(src){
  if(typeof src!=='string')return '';
  if(/^data:(?:image\/(?:png|jpe?g|webp)|application\/octet-stream);base64,/i.test(src))return src;
  try{
   const url=new URL(src);
   if(url.protocol==='blob:'&&url.origin===location.origin)return src;
   if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;
  }catch{}
  return '';
 }
 async function resultFile(url){
  if(!url)throw Error('missing');
  const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout?.(30000)});
  if(!res.ok||Number(res.headers.get('content-length'))>15*1024*1024)throw Error('invalid');
  const blob=await res.blob();
  if(!blob.size||blob.size>15*1024*1024)throw Error('invalid');
  if(!blob.type||blob.type==='application/octet-stream'){
   const bytes=new Uint8Array(await blob.slice(0,12).arrayBuffer());
   const type=bytes[0]===137&&bytes[1]===80?'png':bytes[0]===255&&bytes[1]===216?'jpeg':
    String.fromCharCode(...bytes.slice(8,12))==='WEBP'?'webp':'';
   if(type)return blob.slice(0,blob.size,'image/'+type);
  }
  return blob;
 }
 function bind({q,t,sendImage,accept,lock,live,reading}){
  const run=q('#autoRun'),logout=q('#autoLogout'),account=q('#autoAccount'),feedback=q('#autoFeedback'),
   recovery=q('#autoRecovery'),recoverLink=q('#autoLink'),cancel=q('#autoStop');
  let sdk,user,working=false,epoch=0,connected=false;
  const message=(text,error=false)=>{
   feedback.textContent=text;feedback.classList.toggle('failed',error);
   if(error)feedback.scrollIntoView({block:'nearest'});
  };
  function render(){
   run.disabled=working||reading()||!sdk||!q('#aiPrompt').value.trim();
   run.textContent=working?(connected?t('正在处理图片…','Editing photo…'):t('正在连接…','Connecting…')):
    !sdk?t('正在准备…','Preparing…'):connected?t('发送照片并自动导入','Send photo & import result'):t('连接我的 Puter 账号','Connect my Puter account');
   logout.hidden=!sdk||!sdk.auth.isSignedIn()||working;
   q('#autoPick').disabled=working;
   cancel.hidden=!working;
   account.textContent=connected?('Puter · '+user.username):t('首次使用需登录 Puter','Sign in to Puter to start');
  }
  function progress(on){
   working=on;lock(on);render();
  }
  function stop(){
   ++epoch;progress(false);message(t('已停止等待。如图片已发出，平台仍可能扣除额度。','Stopped waiting. An edit already submitted may still use credits.'));
  }
  cancel.onclick=stop;
  async function identify(ticket){
   const u=await sdk.auth.getUser();
   if(!live()||ticket!==epoch)return;
   if(!u?.username)throw Error('auth');
   user=u;connected=true;
  }
  async function start(){
   if(sdk||working)return;
   const ticket=++epoch;
   try{
    const loaded=await load();
    if(!live()||ticket!==epoch)return;
    sdk=loaded;
    if(sdk.auth.isSignedIn()){
     progress(true);
     await identify(ticket);
    }
   }catch(e){
    if(live()&&ticket===epoch)message(reason(e,t),true);
   }finally{if(live()&&ticket===epoch)progress(false)}
  }
  logout.onclick=async()=>{
   if(working)return;
   const ticket=++epoch;
   connected=false;user=null;progress(true);
   try{await sdk.auth.signOut();if(live()&&ticket===epoch)message('')}
   catch(e){if(live()&&ticket===epoch)message(reason(e,t),true)}
   finally{if(live()&&ticket===epoch)progress(false)}
  };
  run.onclick=async()=>{
   if(!sdk||working||reading()||!live()||run.disabled||q('#autoPanel').hidden||q('#external').hidden)return;
   const ticket=++epoch,valid=()=>live()&&ticket===epoch;
   let submitted=false;
   const authorized=connected&&sdk.auth.isSignedIn();
   if(!authorized)connected=false;
   if(authorized&&active){message(reason(Error('busy'),t),true);return}
   progress(true);message('');
   try{
    if(!authorized){
     await sdk.auth.signIn({attempt_temp_user_creation:false,request_auth:sdk.auth.isSignedIn()});
     if(!valid())return;
     await identify(ticket);
     if(valid())message(t('已连接。确认发送后才会使用额度。','Connected. Credits are used only when you submit.'));
     return;
    }
    const args=options(sendImage(),q('#aiPrompt').value,q('#cut').getAttribute('aria-pressed')==='true');
    const current=await sdk.auth.getUser();
    if(!valid())return;
    if(!current?.username||current.username!==user.username||!sdk.auth.isSignedIn()){
     connected=false;throw Error('auth');
    }
    message(t('处理完成后会自动更新预览，请保留此页。','Keep this page open. Your preview will update automatically.'));
    active=true;submitted=true;
    let out;
    try{out=await sdk.ai.txt2img(args)}finally{active=false}
    if(!valid())return;
    const src=safeURL(out?.src);
    if(!src)throw Error('missing');
    try{
     const blob=await resultFile(src);
     if(!valid())return;
     await accept(blob,valid);
     if(valid()){message('');recovery.hidden=true;recoverLink.removeAttribute('href')}
    }catch{
     if(!valid())return;
     recoverLink.href=src;
     if(src.startsWith('https:'))recoverLink.removeAttribute('download');
     else recoverLink.download='BeadTempo-edit.png';
     recovery.hidden=false;
     message(t('已出图，但无法自动读取。先保存原结果再手动导入，避免重复扣费。','The edit is ready. Save and import it manually to avoid another charge.'),true);
    }
   }catch(e){
    if(!valid())return;
    if(!sdk.auth.isSignedIn()||e?.status===401)connected=false;
    message(reason(e,t)+(submitted?t(' 请先核对用量，系统不会自动重试。',' Check usage before retrying. No automatic retry.'):''),true);
   }finally{if(valid())progress(false)}
  };
  q('#autoPick').onclick=()=>q('#importAI').click();
  return {start,render,dispose(){++epoch},busy:()=>working};
 }
 return {bind,available};
})();
