// Count occupied cells in a flat, axis-aligned chart. Do not infer a grid from a photo.
(function(root){
'use strict';
function gridLines(edges,span,minPitch=9){
 const lines=[];
 // A thin rule produces two adjacent intensity changes. Collapse them to one line.
 for(let i=1;i<edges.length;i++){
  if(edges[i]<span*.26)continue;
  let high=edges[i],j=i;
  while(j+1<edges.length&&edges[j+1]>=span*.26)high=Math.max(high,edges[++j]);
  if(j-i<=3)lines.push({at:(i+j)/2,strength:high/span});
  else for(let k=i;k<=j;k++)if(edges[k]>.5*span&&edges[k]>=edges[k-1]&&edges[k]>edges[k+1])lines.push({at:k,strength:edges[k]/span});
  i=j;
 }
 // Fit regularly spaced strong lines, allowing subpixel rounding of rescaled images.
 let best=null;
 for(let first=0;first<lines.length-6;first++){
  const start=lines[first].at;
  for(let next=first+1;next<lines.length-5;next++){
   let pitch=lines[next].at-start;
   if(pitch<minPitch)continue;
   if(pitch>96)break;
   let score=lines[first].strength+lines[next].strength,idx=next+1;
   for(let n=2;idx<lines.length;n++){
    const expected=start+n*pitch;
    while(idx<lines.length-1&&Math.abs(lines[idx+1].at-expected)<Math.abs(lines[idx].at-expected))idx++;
    const line=lines[idx++];
    if(Math.abs(line.at-expected)>Math.min(2.3,pitch*.16))break;
    pitch=(line.at-start)/n;
    score+=line.strength;
    if(n>=6&&score/(n+1)>.35&&(!best||best.score<score))best={start,pitch,n,score};
   }
  }
 }
 return best;
}
function countChart({width:w,height:h,data}){
 if(w<60||h<60||w*h>4000000||data.length!==w*h*4)return null;
 const cols=new Uint16Array(w),rows=new Uint16Array(h);
 const edge=(i,j)=>Math.abs(data[i]-data[j])>=5||Math.abs(data[i+1]-data[j+1])>=5||Math.abs(data[i+2]-data[j+2])>=5||Math.abs(data[i+3]-data[j+3])>=5;
 for(let y=1;y<h;y++)for(let x=1;x<w;x++){
  const k=(y*w+x)*4;
  if(edge(k,k-4))cols[x]++;
  if(edge(k,k-4*w))rows[y]++;
 }
 const a=gridLines(cols,h),b=gridLines(rows,w);
 if(!a||!b||Math.abs(a.pitch-b.pitch)>.06*a.pitch)return null;
 const range=(line,n)=>[Math.ceil(line.start+(n+.17)*line.pitch),Math.floor(line.start+(n+.83)*line.pitch)];
 let count=0;
 for(let j=0;j<b.n;j++){
  const [top,bottom]=range(b,j);
  for(let i=0;i<a.n;i++){
   const [left,right]=range(a,i);
   let ink=0,dark=0;
   for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
    const k=(y*w+x)*4;if(data[k+3]<128)continue;
    const r=data[k],g=data[k+1],blue=data[k+2],min=Math.min(r,g,blue);
    if(min<224||Math.max(r,g,blue)-min>20)ink++;
    if(Math.max(r,g,blue)<154)dark++;
   }
   const area=(bottom-top)*(right-left);
   // Ignore faint guide dots. A dark printed code also counts on a white bead.
   if(ink>area*.35||dark>area*.047)count++;
  }
 }
 return count?{count,cols:a.n,rows:b.n}:null;
}
countChart.gridLines=gridLines;
if(typeof module!=='undefined'&&module.exports)module.exports=countChart;
else root.countChart=countChart;
})(typeof globalThis==='undefined'?this:globalThis);
