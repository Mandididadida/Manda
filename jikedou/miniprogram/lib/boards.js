(function(root){
'use strict';
// Reserve one peg in the assembled grid: reaching 52 requires the next board.
function plan(width,height,size=52){
 if(![width,height,size].every(v=>Number.isInteger(v)&&v>0))throw Error('板子和图纸尺寸必须为正整数');
 const columns=Math.ceil((width+1)/size),rows=Math.ceil((height+1)/size),side=Math.max(columns,rows);
 return {columns,rows,count:columns*rows,squareCount:side*side,size,width,height,text:`${size}×${size} 板 × ${columns*rows} 块（横 ${columns} × 纵 ${rows}）`,squareText:`方形铺板：${size}×${size} × ${side*side} 块`};
}
function ticks(levels){
 if(!levels.length)return [];
 const first=levels[0].total,last=levels[levels.length-1].total,result=[];let previous='';
 levels.forEach(l=>{const p=plan(l.width,l.height),key=p.columns+'x'+p.rows;if(key!==previous){result.push({value:last===first?0:(l.total-first)/(last-first)*100,label:`52×52 ×${p.count}`,detail:`横${p.columns}×纵${p.rows}`,squareCount:p.squareCount});previous=key}});
 return result;
}
function recommendation(pattern,custom){
 const p=plan(pattern.width,pattern.height),parts=[p.text,p.squareText,`图纸 ${pattern.width}×${pattern.height} 格，含包边；保持原比例。`];
 if(custom&&Number.isInteger(custom.width)&&Number.isInteger(custom.height)&&custom.width>0&&custom.height>0){
  const fits=(pattern.width<custom.width&&pattern.height<custom.height)||(pattern.width<custom.height&&pattern.height<custom.width);
  parts.unshift(fits?`优先用已确认适配的 ${custom.width}×${custom.height} 整板 × 1 块`:`${custom.width}×${custom.height} 整板放不下，请使用下方拼板方案`);
 }
 return parts.join(' · ');
}
const api={plan,ticks,recommendation};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BeadBoards=api;
})(typeof globalThis!=='undefined'?globalThis:this);
