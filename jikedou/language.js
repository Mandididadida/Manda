(()=>{
const btn=document.createElement('button');
btn.id='localeSwitch';btn.type='button';
document.querySelector('.admin-page nav,body > header').append(btn);
const originals=new WeakMap();
let en=localStorage.getItem('jkd-demo-language')!=='zh';
function update(node){
 if(node===btn||node.nodeType===1&&node.matches('script,style,canvas'))return;
 if(node.nodeType===3){
 const old=originals.get(node),raw=old&&old.output===node.data?old.raw:node.data;
 const output=en?BeadLocale.translate(raw):raw;
 originals.set(node,{raw,output});if(output!==node.data)node.data=output;return;
 }
 if(node.nodeType!==1)return;
 for(const attr of ['placeholder','aria-label','title']){
 if(!node.hasAttribute(attr))continue;
 const key='data-zh-'+attr;
 if(!node.hasAttribute(key))node.setAttribute(key,node.getAttribute(attr));
 node.setAttribute(attr,en?BeadLocale.translate(node.getAttribute(key)):node.getAttribute(key));
 }
 node.childNodes.forEach(update);
}
function render(){
 document.documentElement.lang=en?'en':'zh-CN';btn.textContent=en?'中文':'EN';
 update(document.documentElement);
 window.dispatchEvent(new Event('resize'));
}
btn.onclick=()=>{en=!en;localStorage.setItem('jkd-demo-language',en?'en':'zh');render()};
render();
new MutationObserver(records=>{for(const r of records)if(r.type==='characterData')update(r.target);else r.addedNodes.forEach(update)}).observe(document.body,{subtree:true,childList:true,characterData:true});
})();
