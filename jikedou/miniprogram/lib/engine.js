/* Platform-independent image-to-bead engine. Coordinates use an explicit empty cell (-1). */
(function(root){
'use strict';
const LIMIT=20000;
function lab(rgb){
 const v=rgb.map(x=>{x/=255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)});
 const f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
 const x=f((v[0]*.4124+v[1]*.3576+v[2]*.1805)/.95047),y=f(v[0]*.2126+v[1]*.7152+v[2]*.0722),z=f((v[0]*.0193+v[1]*.1192+v[2]*.9505)/1.08883);
 return [116*y-16,500*(x-y),200*(y-z)];
}
const distance=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
const hex=rgb=>'#'+rgb.map(n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0')).join('');
// Mild midtone-weighted temperature correction, without altering alpha or source pixels.
function tone(data,mode='neutral'){
 const out=new Uint8ClampedArray(data);const direction=mode==='warm'?1:mode==='cool'?-1:0;
 if(!direction)return out;
 for(let i=0;i<out.length;i+=4){if(!out[i+3])continue;const light=(data[i]+data[i+1]+data[i+2])/765,weight=4*light*(1-light);out[i]=Math.round(data[i]+direction*16*weight);out[i+2]=Math.round(data[i+2]-direction*16*weight)}
 return out;
}
function prepare(data,width,height,removeWhite){
 const mask=new Uint8Array(width*height);
 for(let i=0;i<mask.length;i++)mask[i]=data[i*4+3]>=128?1:0;
 // Only remove near-white pixels connected to the image edge, preserving white eyes/interiors.
 if(removeWhite){
  const queue=[],seen=new Uint8Array(mask.length);
  const push=i=>{if(i<0||i>=mask.length||seen[i])return;seen[i]=1;const k=i*4;if(!mask[i]||(data[k]>238&&data[k+1]>238&&data[k+2]>238)){mask[i]=0;queue.push(i)}};
  for(let x=0;x<width;x++){push(x);push((height-1)*width+x)}for(let y=0;y<height;y++){push(y*width);push(y*width+width-1)}
  for(let q=0;q<queue.length;q++){let i=queue[q],x=i%width;if(x)push(i-1);if(x<width-1)push(i+1);push(i-width);push(i+width)}
 }
 let x0=width,y0=height,x1=-1,y1=-1;
 for(let i=0;i<mask.length;i++)if(mask[i]){let x=i%width,y=Math.floor(i/width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 if(x1<0)throw new Error('图片中没有可用像素，请关闭去白底或换一张图片。');
 return {data,width,height,mask,x0,y0,cropW:x1-x0+1,cropH:y1-y0+1};
}
function cartoon(data,w,h){
 const out=new Uint8ClampedArray(data),step=Math.max(1,Math.round(Math.max(w,h)/450));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;if(data[i+3]<128)continue;
  let r=0,g=0,b=0,n=0,edge=0;
  for(let dy=-step;dy<=step;dy+=step)for(let dx=-step;dx<=step;dx+=step){
   if(x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
   const j=i+4*(dy*w+dx);if(data[j+3]<128)continue;
   const diff=(data[j]-data[i])*.3+(data[j+1]-data[i+1])*.59+(data[j+2]-data[i+2])*.11;
   if(diff>38)edge++;
   if(Math.abs(diff)>32)continue;
   r+=data[j];g+=data[j+1];b+=data[j+2];n++;
  }
  const lum=(r*.3+g*.59+b*.11)/n;
  for(let c=0;c<3;c++){
   const mean=(c===0?r:c===1?g:b)/n;
   out[i+c]=edge>=2?mean*.39:Math.round((mean+(mean-lum)*.22)/24)*24;
  }
 }
 return out;
}
function sample(source,long,detail=false,maskOnly=false){
 const ratio=source.cropW/source.cropH;
 const w=ratio>=1?long:Math.max(1,Math.round(long*ratio)),h=ratio>=1?Math.max(1,Math.round(long/ratio)):long;
 const mask=new Uint8Array(w*h),pixels=maskOnly?null:new Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let sx=Math.min(source.width-1,source.x0+Math.floor((x+.5)*source.cropW/w)),sy=Math.min(source.height-1,source.y0+Math.floor((y+.5)*source.cropH/h));
  let i=y*w+x,k=sy*source.width+sx;mask[i]=source.mask[k];if(maskOnly||!mask[i])continue;
  if(!detail||source.cropW/w<2){pixels[i]=[source.data[k*4],source.data[k*4+1],source.data[k*4+2]];continue}
  const rgb=[0,0,0];let count=0;
  for(let v=0;v<4;v++)for(let u=0;u<4;u++){
   const j=(source.y0+Math.floor((y+(v+.5)/4)*source.cropH/h))*source.width+source.x0+Math.floor((x+(u+.5)/4)*source.cropW/w);
   if(!source.mask[j])continue;
   for(let c=0;c<3;c++)rgb[c]+=source.data[j*4+c];
   count++;
  }
  pixels[i]=rgb.map((sum,c)=>Math.round((sum+4*source.data[k*4+c])/(count+4)));
 }
 return {w,h,mask,pixels,long};
}
function outline(grid,mode){
 // Levels only need occupancy. Avoid allocating millions of throwaway RGB triples.
 const pad=mode==='none'?0:1,w=grid.w+pad*2,h=grid.h+pad*2,mask=new Uint8Array(w*h),pixels=grid.pixels?new Array(w*h):null;
 for(let y=0;y<grid.h;y++)for(let x=0;x<grid.w;x++){const i=y*grid.w+x,j=(y+pad)*w+x+pad;mask[j]=grid.mask[i];if(pixels)pixels[j]=grid.pixels[i]}
 const border=new Uint8Array(w*h);
 if(pad){
  const exterior=new Uint8Array(w*h),queue=[0];exterior[0]=1;
  for(let q=0;q<queue.length;q++){
   const i=queue[q],x=i%w,y=Math.floor(i/w);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,j=ny*w+nx;if(nx>=0&&nx<w&&ny>=0&&ny<h&&!mask[j]&&!exterior[j]){exterior[j]=1;queue.push(j)}}
  }
  for(let i=0;i<mask.length;i++)if(mask[i]){
   const x=i%w,y=Math.floor(i/w);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if((!dx&&!dy)||(mode==='half'&&Math.abs(dx)+Math.abs(dy)!==1))continue;
    const nx=x+dx,ny=y+dy,j=ny*w+nx;if(nx>=0&&nx<w&&ny>=0&&ny<h&&exterior[j])border[j]=1;
   }
  }
 }
 let total=0,borderCount=0;for(let i=0;i<mask.length;i++){total+=mask[i]+border[i];borderCount+=border[i]}
 return {w,h,mask,pixels,border,total,borderCount,long:grid.long};
}
function levels(source,mode,cap=LIMIT){
 cap=Math.max(1,Math.min(LIMIT,cap));
 const result=[];let last=-1;
 // Every candidate is counted including its border. Skip non-increasing aliasing steps.
 const extra=[];
 for(let long=12;long<=600;long++){
  const ratio=Math.min(source.cropW/source.cropH,source.cropH/source.cropW);
  if(long*long*ratio>65000)break;
  const g=outline(sample(source,long,false,true),mode);
  if(g.total>cap)continue;
  const candidate={long,total:g.total,width:g.w,height:g.h};
  if(long%2){extra.push(candidate);continue}
  if(g.total>last&&g.total>0){result.push(candidate);last=g.total}
 }
 // Always offer the imported chart's exact grid, even below 12 or between aliasing steps.
 if(source.chartGrid){
  const long=Math.max(source.width,source.height);
  const g=outline(sample(source,long,false,true),mode);
  if(g.total>0&&g.total<=cap){
   const native={long,total:g.total,width:g.w,height:g.h};
   const candidates=result.concat(extra).sort((a,b)=>a.long-b.long);
   const smaller=[],larger=[];
   for(const l of candidates){
    if(l.long<long&&l.total<g.total&&l.total>(smaller.at(-1)?.total||0))smaller.push(l);
    if(l.long>long&&l.total>(larger.at(-1)?.total||g.total))larger.push(l);
   }
   return [...smaller,native,...larger];
  }
 }
 if(!result.length)throw new Error('无法生成有效图纸，请换一张图片。');
 // Keep every legacy grid. Insert odd widths only when they preserve the ordering.
 const fine=[];let j=0;
 for(const next of result){
  while(j<extra.length&&extra[j].long<next.long){
   const mid=extra[j++];
   if(fine.length&&mid.total>fine[fine.length-1].total&&mid.total<next.total)fine.push(mid);
  }
  fine.push(next);
 }
 for(;j<extra.length;j++)if(extra[j].total>fine[fine.length-1].total)fine.push(extra[j]);
 return fine;
}
// Image-aware automatic color budget; transparent border beads are separate.
function autoColors(source,total,maxColors=36){
 if(source.chartGrid)return maxColors;
 if(source.colorComplexity===undefined){
  const bins=new Map();let n=0;
  for(let i=0;i<source.mask.length;i+=Math.max(1,Math.floor(source.mask.length/16000))){
   if(!source.mask[i])continue;
   const k=[0,1,2].map(c=>Math.floor(source.data[i*4+c]/24)).join(',');bins.set(k,(bins.get(k)||0)+1);n++;
  }
  source.colorComplexity=Math.max(4,Math.min(221,Array.from(bins.values()).filter(v=>v>=Math.max(1,n*.001)).length));
 }
 return Math.min(source.colorComplexity,Math.max(4,Math.min(maxColors,Math.round(4+(maxColors-4)*Math.sqrt(Math.max(0,total)/LIMIT)))));
}
// Use the same discrete, attainable grid for the preview and the final chart.
function levelAt(levels,amount){
 const min=levels[0].total,max=levels[levels.length-1].total;
 const target=min+(max-min)*Math.min(100,Math.max(0,Number(amount)||0))/100;
 let i=0;
 while(i+1<levels.length && levels[i+1].total<=target+1e-8)i++;
 return levels[i];
}
// Retain the initial balanced layout from charts made with the two-peg slider.
function initialAmount(levels){
 const original=levels.filter(l=>l.long%2===0);
 return amountForTotal(levels,levelAt(original.length?original:levels,16).total);
}
function amountForTotal(levels,total){const min=levels[0].total,max=levels[levels.length-1].total;return max===min?0:Math.max(0,Math.min(100,(total-min)/(max-min)*100));}
function quantize(pixels,maxColors,palette){
 if(palette&&maxColors>=palette.length)return palette.map(c=>Object.assign({},c,{lab:lab(c.rgb)}));
 const bins=new Map();
 pixels.forEach(rgb=>{if(!rgb)return;const key=rgb.map(c=>Math.floor(c/16)).join(',');const b=bins.get(key)||{sum:[0,0,0],n:0};b.n++;rgb.forEach((v,i)=>b.sum[i]+=v);bins.set(key,b)});
 const points=Array.from(bins.values()).map(b=>({rgb:b.sum.map(x=>x/b.n),n:b.n})).sort((a,b)=>b.n-a.n);
 const k=Math.min(maxColors,points.length),centers=[];
 if(!k)return [];
 centers.push(points[0].rgb);
 // Only the newest center can lower the cached nearest distance.
 const nearest=new Float64Array(points.length).fill(Infinity);
 while(centers.length<k){
  const latest=centers[centers.length-1];
  let best=null,score=-1;
  for(let i=0;i<points.length;i++){
   const p=points[i];
   nearest[i]=Math.min(nearest[i],distance(latest,p.rgb));
   const d=nearest[i]*Math.sqrt(p.n);
   if(d>score){score=d;best=p.rgb}
  }
  if(score<1)break;
  centers.push(best);
 }
 for(let iter=0;iter<7;iter++){
  const sums=centers.map(()=>({v:[0,0,0],n:0}));
  for(const p of points){let j=0,d=Infinity;centers.forEach((c,i)=>{const v=distance(c,p.rgb);if(v<d){j=i;d=v}});sums[j].n+=p.n;p.rgb.forEach((v,i)=>sums[j].v[i]+=v*p.n)}
  sums.forEach((s,i)=>{if(s.n)centers[i]=s.v.map(v=>v/s.n)})
 }
 let colors;
 if(palette&&palette.length){
  const pal=palette.map(c=>Object.assign({},c,{lab:lab(c.rgb)}));
  colors=centers.map(c=>{const l=lab(c);return pal.reduce((a,b)=>distance(a.lab,l)<distance(b.lab,l)?a:b)});
 }else colors=centers.map(c=>({rgb:c.map(Math.round),hex:hex(c)}));
 colors=Array.from(new Map(colors.map(c=>[c.hex,c])).values()).sort((a,b)=>a.hex.localeCompare(b.hex));
 return colors.map((c,i)=>Object.assign({},c,{code:c.code||'C'+String(i+1).padStart(2,'0'),lab:lab(c.rgb)}));
}
// Suppress low contrast speckles while sharpening larger luminance edges.
function clarify({w,h,mask,pixels}){
 const old=pixels.slice(),lum=old.map(c=>.299*c[0]+.587*c[1]+.114*c[2]);
 for(let i=0;i<mask.length;i++)if(mask[i]){
  const near=[i-w,i+w];if(i%w)near.push(i-1);if(i%w<w-1)near.push(i+1);
  const neighbors=near.filter(j=>mask[j]);if(neighbors.length<2)continue;
  const similar=neighbors.filter(j=>Math.abs(lum[i]-lum[j])<15&&old[i].every((v,k)=>Math.abs(v-old[j][k])<26));
  const delta=lum[i]-neighbors.reduce((n,j)=>n+lum[j],0)/neighbors.length;
  const boost=Math.abs(delta)>12?Math.max(-18,Math.min(18,delta*.38)):0;
  pixels[i]=old[i].map((v,k)=>{
   const smooth=similar.length>=2?(2*v+similar.reduce((n,j)=>n+old[j][k],0))/(2+similar.length):v;
   return Math.round(Math.max(0,Math.min(255,smooth+boost)));
  });
 }
}
function generate(source,level,mode,maxColors,palette){
 const sampled=sample(source,level.long,true);
 if(level.long<=96 && source.cropW/sampled.w>=2)clarify(sampled);
 const grid=outline(sampled,mode);
 if(grid.total>LIMIT)throw new Error('当前方案超过 20,000 颗，请降低精细度。');
 const colors=quantize(grid.pixels,Math.max(2,Math.min(221,maxColors)),palette),cells=new Int16Array(grid.w*grid.h);cells.fill(-1);
 const cache=new Map();colors.forEach(c=>c.count=0);
 for(let i=0;i<cells.length;i++)if(grid.mask[i]){
  const rgb=grid.pixels[i],key=rgb.join(',');let best=cache.get(key);
  if(best===undefined){const l=lab(rgb);let d=Infinity;best=0;colors.forEach((c,j)=>{let v=distance(l,c.lab);if(v<d){d=v;best=j}});cache.set(key,best)}
  cells[i]=best;colors[best].count++;
 }
 if(grid.borderCount){const idx=colors.length;colors.push({code:'EDGE',hex:'#d7e5e3',rgb:[215,229,227],count:grid.borderCount,transparent:true});for(let i=0;i<cells.length;i++)if(grid.border[i])cells[i]=idx}
 return {width:grid.w,height:grid.h,cells,colors,total:grid.total,borderCount:grid.borderCount,mode,long:level.long};
}
function estimate(total,colors,experience){
 const expert=experience==='expert',prep=expert?15:25;
 const low=Math.ceil((prep+total/(expert?18:10)+colors*(expert?.5:1))/5)*5;
 const high=Math.ceil((prep+total/(expert?10:5)+colors*(expert?1:2))/5)*5;
 const fmt=m=>m<60?m+' 分钟':(m/60).toFixed(1).replace('.0','')+' 小时';
 return {low,high,text:fmt(low)+' – '+fmt(high)};
}
function pegGrid(ctx,W,H,x,y,s,d=1,showPegs=true){
 if(s<=0)return;
 ctx.save();
 ctx.fillStyle='#f2f4ef';ctx.fillRect(0,0,W,H);
 const stride=s<3*d?Math.ceil(3*d/s):1;
 ctx.lineWidth=.75*d;ctx.strokeStyle='#ccd6ce';ctx.beginPath();
 for(let a=x+Math.ceil(-x/(s*stride))*s*stride;a<W;a+=s*stride){ctx.moveTo(a,0);ctx.lineTo(a,H)}
 for(let b=y+Math.ceil(-y/(s*stride))*s*stride;b<H;b+=s*stride){ctx.moveTo(0,b);ctx.lineTo(W,b)}
 ctx.stroke();
 if(showPegs&&s>=7*d){
  ctx.fillStyle='#b9c7bc';ctx.beginPath();
  const r=Math.min(s*.14,3*d);
  for(let a=x+Math.floor(-x/s)*s+s/2;a<W;a+=s)for(let b=y+Math.floor(-y/s)*s+s/2;b<H;b+=s){
   ctx.moveTo(a+r,b);ctx.arc(a,b,r,0,Math.PI*2);
  }
  ctx.fill();
 }
 ctx.restore();
}
// A single upright, filled five-point star, 82% of the cell width.
// Canvas coordinates keep the same shape across devices and fonts.
const focusStar=[
 [.50,.11],[.62,.38],[.91,.41],[.69,.60],[.75,.89],
 [.50,.74],[.25,.89],[.31,.60],[.09,.41],[.38,.38]
];
function focusCell(ctx,x,y,s,active,done){
 const pending=active&&!done,gap=Math.min(1.2,s*.04);
 ctx.fillStyle=pending?'#00685C':'#e1e6e0';
 ctx.fillRect(x+gap,y+gap,s-2*gap,s-2*gap);
 if(!pending)return;
 ctx.fillStyle='#ffffff';
 ctx.beginPath();
 ctx.moveTo(x+s*focusStar[0][0],y+s*focusStar[0][1]);
 for(let i=1;i<focusStar.length;i++){
  const point=focusStar[i];
  ctx.lineTo(x+s*point[0],y+s*point[1]);
 }
 ctx.closePath();
 ctx.fill();
}
function draw(ctx,p,width,height,options){
 const o=options||{},base=Math.min((width-36)/p.width,(height-36)/p.height),z=o.zoom||1,s=base*z,ox=(width-p.width*base)/2*z+(o.panX||0),oy=(height-p.height*base)/2*z+(o.panY||0);
 ctx.clearRect(0,0,width,height);ctx.fillStyle='#fcfbf7';ctx.fillRect(0,0,width,height);
 const focus=o.focus&&o.selected;
 if(o.adaptive)pegGrid(ctx,width,height,ox,oy,s,o.adaptive/14,!focus);
 for(let i=0;i<p.cells.length;i++){
  const index=p.cells[i],x=ox+(i%p.width)*s,y=oy+Math.floor(i/p.width)*s;
  if(index<0||x+s<0||y+s<0||x>width||y>height)continue;const c=p.colors[index],muted=o.selected&&c.code!==o.selected;
  if(focus){focusCell(ctx,x,y,s,!muted,o.marks&&o.marks.has(i));continue}
  ctx.fillStyle=muted?(o.finder?'#d1d9d3':'#d8d7d3'):c.hex;
  if(o.beads){ctx.beginPath();ctx.arc(x+s/2,y+s/2,s*.45,0,Math.PI*2);ctx.fill();ctx.fillStyle=muted?'#efeeeb':'#fcfbf7';ctx.beginPath();ctx.arc(x+s/2,y+s/2,s*.13,0,Math.PI*2);ctx.fill()}
  else{ctx.fillRect(Math.round(x),Math.round(y),Math.round(x+s)-Math.round(x),Math.round(y+s)-Math.round(y));if(c.transparent){ctx.strokeStyle='#819994';ctx.lineWidth=Math.max(.5,s*.04);ctx.strokeRect(x+s*.2,y+s*.2,s*.6,s*.6)}}
  if(o.finder&&s>=4){
   ctx.strokeStyle=muted||!o.selected?'rgba(255,255,255,.53)':'#164536';
   ctx.lineWidth=o.selected&&!muted?Math.min(s*.09,1.6):.7;
   ctx.strokeRect(x+.3,y+.3,s-.6,s-.6);
  }
  if(o.labels&&(!o.adaptive||s>=o.adaptive)){ctx.fillStyle=muted?'#777':((c.rgb[0]*.299+c.rgb[1]*.587+c.rgb[2]*.114)>145?'#242722':'#fff');ctx.font=Math.min(28,s*.34)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.transparent?((o.en||typeof document!=='undefined'&&document.documentElement.lang==='en')?'CLR':'透'):c.code,x+s/2,y+s/2)}
 }
 if(o.labels&&(!o.adaptive||s>=o.adaptive)){
  for(let x=0;x<=p.width;x++){ctx.beginPath();ctx.strokeStyle=x%10===0?'#597c8490':'#48534d30';ctx.lineWidth=x%10===0?1:.4;ctx.moveTo(ox+x*s,oy);ctx.lineTo(ox+x*s,oy+p.height*s);ctx.stroke()}
  for(let y=0;y<=p.height;y++){ctx.beginPath();ctx.strokeStyle=y%10===0?'#597c8490':'#48534d30';ctx.lineWidth=y%10===0?1:.4;ctx.moveTo(ox,oy+y*s);ctx.lineTo(ox+p.width*s,oy+y*s);ctx.stroke()}
  ctx.fillStyle='#59655f';ctx.font='9px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';for(let x=0;x<p.width;x++)if(x===0||(x+1)%5===0)ctx.fillText(String(x+1),ox+(x+.5)*s,oy-9);for(let y=0;y<p.height;y++)if(y===0||(y+1)%5===0)ctx.fillText(String(y+1),ox-10,oy+(y+.5)*s)
 }
}
function drawExport(ctx,p,width,height,brand){
 ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.fillStyle='#273a31';ctx.font='bold 28px sans-serif';ctx.fillText('BeadTempo · 拼豆图纸',28,44);ctx.font='16px sans-serif';ctx.fillText(brand+'  |  '+p.width+' × '+p.height+' 格  |  '+p.total+' 颗  |  '+({none:'不包边',half:'半包边',full:'全包边'}[p.mode]),28,74);
 const gh=p.height*22+36;ctx.save();ctx.translate(20,96);draw(ctx,p,width-40,gh,{labels:true});ctx.restore();
 const cols=Math.max(1,Math.floor((width-40)/240));let y=gh+122;
 p.colors.filter(c=>c.count).sort((a,b)=>b.count-a.count).forEach((c,i)=>{let x=24+(i%cols)*240,cy=y+Math.floor(i/cols)*46;ctx.fillStyle=c.hex;ctx.fillRect(x,cy,24,24);ctx.strokeStyle='#89958e';ctx.strokeRect(x,cy,24,24);ctx.fillStyle='#263c30';ctx.font='14px sans-serif';ctx.fillText((c.transparent?'透明豆（待匹配）':c.code)+' × '+c.count,x+32,cy+18)});
 ctx.fillStyle='#59655f';ctx.font='13px sans-serif';ctx.fillText('屏幕配色仅供参考 · 透明包边不代表空格 · 社区色卡来源见应用说明',24,height-20);
}
// Presets select existing grid levels. Keep the fine slider available between them.
function plans(levels,current){
 const indices=[3,16,60].map(percent=>{
   return levels.indexOf(levelAt(levels,percent));
 });
 return indices.map((index,i)=>{
   const level=levels[index];
   return {label:['入门','均衡','精细'][i],total:level.total,grid:level.width+' × '+level.height,
     amount:Math.min(100,amountForTotal(levels,level.total)+1e-7),active:level.total===current};
 }).filter((item,i,all)=>!i||item.total!==all[i-1].total);
}
const api={initialAmount,pegGrid,focusCell,levelAt,cartoon,plans,tone,LIMIT,prepare,sample,outline,levels,autoColors,amountForTotal,generate,estimate,draw,drawExport,lab};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BeadEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
