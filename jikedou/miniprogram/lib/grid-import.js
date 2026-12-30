// Platform-independent grid detection and sampling. Coordinates are cell boundaries.
(function(root){
'use strict';
const reader=typeof module!=='undefined'?require('./read-chart.js'):root.countChart;
function fit({data,width:w,height:h},threshold){
 if(!w||!h||data.length!==w*h*4||w*h>6400000)return null;
 const x=new Uint16Array(w),y=new Uint16Array(h);
 // A rule must run along a material fraction of the selected part of the page.
 for(let j=1;j<h;j++)for(let i=1;i<w;i++){
  const k=(j*w+i)*4;
  for(let c=k;c<k+4;c++){
   if(Math.abs(data[c]-data[c-4])>=threshold){x[i]++;break}
  }
  for(let c=k;c<k+4;c++){
   if(Math.abs(data[c]-data[c-4*w])>=threshold){y[j]++;break}
  }
 }
 const a=reader.gridLines(x,h,5),b=reader.gridLines(y,w,5);
 if(!a||!b||Math.abs(a.pitch-b.pitch)>.08*a.pitch)return null;
 // Reject a legend, a strip of coordinates or a fragment of an obscured screenshot.
 if(a.pitch*a.n<w*.30||b.pitch*b.n<h*.30)return null;
 return {left:a.start,top:b.start,right:a.start+a.pitch*a.n,bottom:b.start+b.pitch*b.n,cols:a.n,rows:b.n};
}
function detect(image){
 return fit(image,12)||fit(image,5);
}
function valid(cols,rows){
 return Number.isInteger(cols)&&Number.isInteger(rows)&&cols>=1&&rows>=1&&
  cols<=600&&rows<=600&&cols*rows<=65000;
}
function read({data,width:w,height:h},cols,rows){
 if(!valid(cols,rows)||w<cols||h<rows||data.length!==w*h*4)throw RangeError('grid');
 const pixels=new Uint8ClampedArray(cols*rows*4);
 const occupied=new Uint8Array(cols*rows);
 // Sample within each cell. Use its dominant fill to avoid the rule and printed code.
 const nx=Math.max(1,Math.min(12,Math.round(w/cols*.72)));
 const ny=Math.max(1,Math.min(12,Math.round(h/rows*.72)));
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const i=row*cols+col, bins=new Map();
  let ink=0,printed=0,solid=0,winner=null;
  for(let py=0;py<ny;py++){
   const y=Math.floor((row+.14+.72*(py+.5)/ny)*h/rows);
   for(let px=0;px<nx;px++){
    const x=Math.floor((col+.14+.72*(px+.5)/nx)*w/cols);
    const k=(y*w+x)*4;
    if(data[k+3]<128)continue;
    solid++;
    const r=data[k],g=data[k+1],b=data[k+2];
    const key=(r>>4)*256+(g>>4)*16+(b>>4);
    const bin=bins.get(key)||[0,0,0,0];
    bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++;bins.set(key,bin);
    if(!winner||bin[3]>winner[3])winner=bin;
    if(Math.min(r,g,b)<232||Math.max(r,g,b)-Math.min(r,g,b)>12)ink++;
    if(Math.max(r,g,b)<155)printed++;
   }
  }
  if(solid<nx*ny*.45||!winner)continue;
  for(let c=0;c<3;c++)pixels[i*4+c]=Math.round(winner[c]/winner[3]);
  pixels[i*4+3]=255;
  occupied[i]=+(ink>solid*.34||printed>solid*.055);
 }
 return {cols,rows,pixels,occupied};
}
function toPixels({pixels,occupied}){
 const out=pixels.slice();
 for(let i=0;i<occupied.length;i++)if(!occupied[i])out[i*4+3]=0;
 return out;
}
const api={detect,read,valid,toPixels};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GridImport=api;
})(globalThis);
