// Personal, non-commercial prototype. Protocol reference: github.com/tumao7/pindouban docs/02, v1.3.
(function(root){
const service='4fafc201-1fb5-459e-8fcc-c5c9c331914b', characteristic='beb5483e-36e1-4688-b7f5-ea07361b26a8';
const query=[161,0,161,0,191];
function rate(n,m){
 n=Number(n);m=Number(m);
 if(!Number.isSafeInteger(n)||n<=0||!Number.isFinite(m)||m<=0||!Number.isFinite(n/m)||n/m<=0)throw Error('invalid');
 return n/m;
}
function minutes(n,colors,speed=5){return Math.ceil(n/speed+Math.max(0,colors-1)*.5)}
// Budgets are in whole minutes. Count only colors that are actually placed.
function timing(p,speed=5,reserve=0){
 const colors=p.colors.filter(c=>c.count>0).length;
 const work=minutes(p.total,colors,speed);
 return {total:p.total,colors,work,reserve,visit:work+reserve};
}
function budget(available,reserve){
 const valid=(n,min)=>n!==''&&Number.isInteger(+n)&&+n>=min&&+n<=10080;
 if(!valid(available,1)||!valid(reserve,0)||+reserve>=+available)return null;
 return +available- +reserve;
}
// Larger grids sometimes use fewer colors. Only bead count is monotone.
// Starting at the bead-only bound avoids relying on monotone color counts.
function fit(levels,speed,limit,make){
 if(!Number.isFinite(speed)||speed<=0||!(limit>0))return null;
 for(let j=levels.length-1;j>=0;j--){
  const level=levels[j];
  if(level.total/speed>limit)continue;
  const pattern=make(level);
  if(timing(pattern,speed).work<=limit)return {level,pattern};
 }
 return null;
}
function timeLabel(value,en){
 const h=Math.floor(value/60),m=value%60;
 return [h?h+(en?' h':' 小时'):'',m||!h?m+(en?' min':' 分钟'):''].filter(Boolean).join(' ');
}
function remaining(p,marks,speed){
 const colors=new Set();let n=0;
 p.cells.forEach((c,i)=>{if(c>=0&&!marks.has(i)){colors.add(c);n++}});
 return minutes(n,colors.size,speed);
}
function clock(now=Date.now,initial=0){
 let accumulated=Number.isFinite(initial)&&initial>0?initial:0,start=null;
 return {resume(){if(start===null)start=now()},pause(){if(start!==null){accumulated+=Math.max(0,now()-start);start=null}},
 elapsed(){return accumulated+(start===null?0:Math.max(0,now()-start))},running(){return start!==null}};
}
function duration(ms){const s=Math.floor(ms/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')}
function info(bytes){
 if(bytes[0]!==161||bytes.length<7||bytes[1]!==1||!bytes[2]||!bytes[3])return null;
 return {w:bytes[2],h:bytes[3]};
}
function packets(p,code,board,ox=0,oy=0,w=p.width,h=p.height,marks=new Set()){
 if(!board||w>board.w||h>board.h)throw Error('size');
 const id=p.colors.findIndex(c=>c.code===code);
 if(id<0)throw Error('color');
 const out=[[1]],rgb=p.colors[id].rgb;let part;
 p.cells.forEach((c,i)=>{
  const x=i%p.width-ox,y=Math.floor(i/p.width)-oy;
  if(c!==id||marks.has(i)||x<0||y<0||x>=w||y>=h)return;
  if(!part||part.length>=20){part=[2,...rgb];out.push(part)}
  part.push(x,y);
 });
 out.push([3]);return out;
}
const api={timing,budget,fit,timeLabel,remaining,service,characteristic,query,rate,minutes,clock,duration,info,packets};
if(typeof module!=='undefined')module.exports=api;else root.Making=api;
})(typeof globalThis==='undefined'?this:globalThis);
