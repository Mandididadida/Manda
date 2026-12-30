// Inventory never participates in standard pattern generation.
(function(root){
'use strict';
const native=typeof module!=='undefined'&&module.exports;
const E=native?require('./engine'):root.BeadEngine;
function key(brand){return 'beads-stock:'+brand.name+'-'+brand.colors.length}
function normalize(values,palette){
 const clean={};
 if(!values||typeof values!=='object')return clean;
 for(const {code} of palette){
  if(!Object.prototype.hasOwnProperty.call(values,code))continue;
  const n=values[code];
  if(n==='')clean[code]='';
  else if(Number.isFinite(+n))clean[code]=Math.max(0,Math.floor(+n));
 }
 return clean;
}
function available(stock,code){return stock[code]===''||Number(stock[code])>0}
function check(p,stock){
 const used=p.colors.filter(c=>c.count&&!c.transparent).sort((a,b)=>b.count-a.count);
 const missing=[],low=[];
 let unknown=false;
 for(const {code,count} of used){
  if(!available(stock,code))missing.push(code);
  else if(stock[code]==='')unknown=true;
  else if(stock[code]<count)low.push(code);
 }
 return {used,missing,low,unknown,border:p.borderCount||0};
}
function describe(report,en,trial=false){
 const {missing,low,unknown,border}=report,join=a=>a.join(en?', ':'、');
 const parts=[];
 if(missing.length)parts.push(en?'Not marked in stock · '+join(missing):'未勾选或无库存 · '+join(missing));
 if(low.length)parts.push(en?'Check quantities · '+join(low):'数量不足 · '+join(low));
 if(trial&&low.length)parts.push(en?'Check supplies for the preview before starting.':'试配图也需要备齐再拼。');
 else if(missing.length||low.length)parts.push(en?'Original codes kept. Gather these beads before starting.':'原图和色号已保留，请备齐再拼。');
 else if(unknown)parts.push(en?'All codes marked. Check any blank quantities.':'色号已齐，留空的数量请自行核对。');
 else parts.push(en?'All pattern colors and quantities checked.':'图案所用色号和数量均已核对。');
 if(border)parts.push(en?'Check clear border beads separately.':'透明包边豆请另行核对。');
 return parts.join('\n');
}
// Invoked only on explicit preview. Preserve corrections, empty cells, and the clear border.
// Both the cell map and color records are detached from the saved chart.
function preview(p,palette,stock){
 const owned=palette.filter(c=>available(stock,c.code)&&!c.transparent);
 if(!owned.length)return null;
 const labs=owned.map(c=>E.lab(c.rgb)),colors=[],codes=new Map();
 const ids=p.colors.map(c=>{
  if(!c.count)return -1;
  let target=c;
  if(!c.transparent&&!available(stock,c.code)){
   const lab=E.lab(c.rgb);
   let best=Infinity;
   labs.forEach((l,i)=>{
    const distance=(l[0]-lab[0])**2+(l[1]-lab[1])**2+(l[2]-lab[2])**2;
    if(distance<best){best=distance;target=owned[i]}
   });
  }
  if(!codes.has(target.code)){
   codes.set(target.code,colors.length);
   colors.push({code:target.code,rgb:target.rgb.slice(),hex:target.hex,count:0,transparent:!!target.transparent});
  }
  const id=codes.get(target.code);
  colors[id].count+=c.count;
  return id;
 });
 return {...p,cells:p.cells.map(n=>n<0?n:ids[n]),colors};
}
const api={key,normalize,available,check,describe,preview};
if(native)module.exports=api;else root.BeadStock=api;
})(typeof globalThis!=='undefined'?globalThis:this);
