const sizeGuide=(()=>{
 const cards=new Map();
 const pitch=2.6;
 function render(card,{w,h}){
  const en=document.documentElement.lang==='en', x=w*pitch,y=h*pitch;
  const unit=en?25.4:10;
  const [a,b]=x>y?[297,210]:[210,297];
  const scale=Math.min(80/Math.max(a,x),66/Math.max(b,y));
  const rect=(u,v,css)=>'<rect x="'+(44-u*scale/2)+'" y="'+(37-v*scale/2)+'" width="'+u*scale+'" height="'+v*scale+'" '+css+'/>';
  card.querySelector('svg').innerHTML=rect(a,b,'fill="white" stroke="#839384" stroke-dasharray="3 2"')+rect(x,y,'fill="#266548" fill-opacity=".72" stroke="#154832"');
  const ratio=x*y/(a*b);
  const percent=ratio<0.01?'<1%':Math.round(100*ratio)+'%';
  const sheets=Math.round(ratio*10)/10;
  card.querySelector('strong').textContent='≈ '+(x/unit).toFixed(1)+' × '+(y/unit).toFixed(1)+(en?' in':' 厘米');
  card.querySelector('small').textContent=ratio<1
   ? (en?'Footprint ≈ '+percent+' of an A4 sheet':'外框面积约为一张 A4 纸的 '+percent)
   : (en?'Footprint ≈ '+sheets+' A4 sheet'+(sheets===1?'':'s'):'外框面积约为 '+sheets+' 张 A4 纸');
 }
 function update(){
  for(const [card,data] of cards)if(card.isConnected)render(card,data);else cards.delete(card);
 }
 function show(anchor,p){
  let card=anchor.nextElementSibling;
  if(!card?.classList.contains('size-guide')){
   card=document.createElement('div');card.className='size-guide';
   card.innerHTML='<svg aria-hidden="true" viewBox="0 0 88 74"></svg><div><strong></strong><small></small></div>';
   anchor.after(card);
  }
  let l=p.width,r=-1,t=p.height,b=-1;
  p.cells.forEach((id,j)=>{if(id<0)return;const x=j%p.width,y=Math.floor(j/p.width);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)});
  card.hidden=r<0;
  if(card.hidden){cards.delete(card);return}
  cards.set(card,{w:r-l+1,h:b-t+1});update();
 }
 new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 return {show};
})();
