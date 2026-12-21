(()=>{
const btn=document.createElement('button');
btn.id='localeSwitch';btn.type='button';
document.querySelector('.admin-page nav,body > header').append(btn);
const originals=new WeakMap(),attributes=new WeakMap();
const fields=['placeholder','aria-label','title','alt','aria-valuetext'];
function chinese(raw){
 if(raw==='maxcleme/beadcolors')return '社区色卡库';
 if(raw==='JPG、PNG、WebP · 最大 15 MB')return '支持照片、透明图片和网页图片 · 最大 15 兆字节';
 if(raw==='用自己的 AI 去背景或转 Q 版 ↗')return '用自己的智能工具去背景或转卡通形象 ↗';
 return raw.replace('在本机直接制图，也可以用自己的 AI 处理照片，回来导入结果。','可以直接在本机制图，也可以用自己的智能工具处理照片，再导入结果。')
  .replace('社区数据（MIT，2026-09-10 收录）','社区数据（采用麻省理工学院许可协议，2026 年 9 月 10 日收录）')
  .replace('7.5 cm','7.5 厘米').replace('15 MB','15 兆字节')
  .replace('请选择 JPG、PNG 或 WebP 图片。','请选择支持的照片、透明图片或网页图片。')
  .replace('无法读取图片，请使用 JPG、PNG 或 WebP。','无法读取图片，请换一张照片或透明图片。');
}
function attribute(node,attr){
 const current=node.getAttribute(attr);
 if(current===null)return;
 if(!attributes.has(node))attributes.set(node,{});
 const record=attributes.get(node),prev=record[attr];
 const raw=prev&&prev.output===current?prev.raw:current;
 const output=en?BeadLocale.translate(raw):chinese(raw);
 record[attr]={raw,output};
 if(current!==output)node.setAttribute(attr,output);
}
let en=localStorage.getItem('jkd-demo-language')!=='zh';
function update(node){
 if(node===btn||node.nodeType===1&&node.matches('script,style'))return;
 if(node.nodeType===3){
 const old=originals.get(node),raw=old&&old.output===node.data?old.raw:node.data;
 const output=en?BeadLocale.translate(raw):chinese(raw);
 originals.set(node,{raw,output});if(output!==node.data)node.data=output;return;
 }
 if(node.nodeType!==1)return;
 for(const attr of fields)attribute(node,attr);
 node.childNodes.forEach(update);
}
function render(){
 document.documentElement.lang=en?'en':'zh-CN';btn.textContent=en?'中文':'英文';
 update(document.documentElement);
 window.dispatchEvent(new Event('resize'));
}
btn.onclick=()=>{en=!en;localStorage.setItem('jkd-demo-language',en?'en':'zh');render()};
render();
new MutationObserver(records=>{for(const r of records)if(r.type==='attributes')attribute(r.target,r.attributeName);else if(r.type==='characterData')update(r.target);else r.addedNodes.forEach(update)}).observe(document.body,{subtree:true,childList:true,characterData:true,attributeFilter:fields});
})();
