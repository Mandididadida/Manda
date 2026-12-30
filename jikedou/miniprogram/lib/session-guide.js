// One ledger per pattern. An undo restores attribution, even across a pause.
(function(root){
 const M=typeof module!=='undefined'&&module.exports?require('./making'):root.Making;
 function ledger(p,marks,saved,now=Date.now){
  const old=saved?.version===2?saved:null;
  const watch=M.clock(now,old?.elapsed);
  const id=old?.id||String(now())+'-'+Math.random().toString(36).slice(2);
  const valid=i=>Number.isInteger(i)&&p.cells[i]>=0;
  const excluded=new Set((old?.excluded||[...marks]).filter(valid));
  const counted=new Set((old?.counted||[]).filter(i=>valid(i)&&marks.has(i)&&!excluded.has(i)));
  function record(indices,on,undo){
   const delta={id,counted:[],excluded:[]};
   for(const i of indices){
    if(!valid(i))continue;
    if(counted.has(i))delta.counted.push(i);
    if(excluded.has(i))delta.excluded.push(i);
    counted.delete(i);
    if(undo?.id===id)excluded.delete(i);
    else if(on&&(!watch.running()||undo))excluded.add(i);
    else if(on&&!excluded.has(i))counted.add(i);
   }
   if(undo?.id===id){
    for(const i of undo.excluded)excluded.add(i);
    for(const i of undo.counted)counted.add(i);
   }
   return delta;
  }
  function snapshot(){return {version:2,id,elapsed:watch.elapsed(),counted:[...counted],excluded:[...excluded]}}
  function result(){
   const active=[...counted].filter(i=>marks.has(i));
   const colors=new Set(active.map(i=>p.colors[p.cells[i]].code)).size;
   const elapsed=watch.elapsed(),deduct=Math.max(0,colors-1)*30000;
   const net=Math.max(0,elapsed-deduct),count=active.length;
   return {id,count,colors,elapsed,deduct,net,speed:count&&net>0?M.rate(count,net/60000):null};
  }
  return {watch,record,snapshot,result,size:()=>counted.size};
 }
 function adjust(speed,choice){
  if(![-1,0,1].includes(choice)||!Number.isFinite(speed)||speed<=0)throw Error('invalid');
  return speed*(1+choice*.05);
 }
 function position(p,x,y,en){
  const has=(a,b)=>a>=0&&a<p.width&&b>=0&&b<p.height&&p.cells[b*p.width+a]>=0;
  const dist=(dx,dy)=>{let d=0;while(has(x+(d+1)*dx,y+(d+1)*dy))d++;return d};
  function edge(a,b,first,last){
   const n=Math.min(a,b),word=a<=b?first:last;
   return en?(n?word+' '+n:word+' edge'):(n?word+' '+n+' 格':word+'侧贴边');
  }
  const label=en?'Row '+(y+1)+' · Col '+(x+1):'第 '+(y+1)+' 行 · 第 '+(x+1)+' 列';
  if(!has(x,y))return {label,anchor:en?'Blank':'空格',edges:en?'No bead here':'这里不用摆豆'};
  const c=p.colors[p.cells[y*p.width+x]];
  return {label,anchor:c.transparent?(en?'Clear':'透明'):c.code,
   edges:edge(dist(-1,0),dist(1,0),en?'Left':'左',en?'Right':'右')+' · '+edge(dist(0,-1),dist(0,1),en?'Top':'上',en?'Bottom':'下')};
 }
 function marker(ctx,x,y,s,filled){
  ctx.save();ctx.translate(x,y);ctx.scale(s/10,s/10);
  if(filled){
   ctx.fillStyle='#0b4039';ctx.fillRect(.35,.35,9.3,9.3);
   ctx.beginPath();ctx.moveTo(5,.9);
   for(const [a,b] of [[6.15,3.6],[9,4],[6.9,6],[7.5,8.9],[5,7.45],[2.5,8.9],[3.1,6],[1,4],[3.85,3.6]])ctx.lineTo(a,b);
   ctx.closePath();ctx.fillStyle='#ffffff';ctx.fill();
  }
  ctx.strokeStyle='#e59929';ctx.lineWidth=1;ctx.strokeRect(.5,.5,9,9);ctx.restore();
 }
 const api={ledger,adjust,position,marker};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SessionGuide=api;
})(typeof globalThis==='undefined'?this:globalThis);
