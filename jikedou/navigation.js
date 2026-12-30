(()=>{
const header=document.querySelector('body>header'),home=document.querySelector('main');
const nav=document.createElement('nav');nav.className='studio-nav';
const icons=['M3 11 12 3l9 8v10h-6v-7H9v7H3Z','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 22a9 8 0 0 1 18 0'];
icons.splice(1,0,'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 7v5l4 2');
nav.innerHTML=['制图','估算','去拼','我的'].map((label,i)=>'<button><svg aria-hidden="true" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg><span>'+label+'</span></button>').join('');
header.querySelector('.logo').after(nav);
function panel(html){const el=document.createElement('section');el.className='studio-panel';el.hidden=true;el.innerHTML=html;home.after(el);return el}
const library=panel('<div class="lib-title"><h1>我的图纸</h1><button class="new-chart">＋ 新建图纸</button></div><p>本机保存最近 12 张图纸，清除浏览器数据后无法恢复。</p><input id="searchPatterns" type="search" placeholder="搜索名称、品牌或尺寸"><div class="filters"><button>全部</button><button>制作中</button><button>已完成</button></div><div class="library-grid"></div>');
const profile=panel('<h1>我的</h1><div class="profile-menu"></div>');
const menu=profile.querySelector('.profile-menu'),entry=header.querySelector('.upgrade-entry');
const savedLink=document.createElement('button');
savedLink.textContent='我的图纸';savedLink.onclick=()=>show(1);menu.append(savedLink);
const invite=null;
for(const button of [invite,$('purchaseEntry'),$('help')])if(button)menu.append(button);
const notes=document.createElement('button');notes.textContent='色卡与耗时说明';notes.onclick=()=>$('about').click();menu.append(notes);
const tips=document.createElement('section');tips.className='photo-tips';tips.innerHTML='<h3>拍照小提示</h3><div><span>主体清晰</span><span>光线充足</span><span>背景简单</span></div><div class="recent"></div>';
document.querySelector('.upload-section').after(tips);
const savedHome=savedLink.cloneNode(true);savedHome.onclick=savedLink.onclick;savedHome.className='saved-home';tips.before(savedHome);
const key='studio-'+(new URLSearchParams(location.search).get('edition')!=='admin'?'guest':'owner');
let rows=[],filter=0,tab=0;
const db=new Promise((resolve,reject)=>{
 const request=indexedDB.open(key,1);
 request.onupgradeneeded=()=>request.result.createObjectStore('patterns',{keyPath:'id'});
 request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
});
async function storeRows(changes=[],remove=[]){
 const database=await db;
 return new Promise((resolve,reject)=>{
 const tx=database.transaction('patterns','readwrite'),s=tx.objectStore('patterns');
 changes.forEach(row=>s.put(row));remove.forEach(id=>s.delete(id));
 const query=s.getAll();
 tx.oncomplete=()=>{rows=query.result.sort((a,b)=>b.date-a.date);renderList();window.dispatchEvent(new Event('librarychange'));resolve()};
 tx.onabort=()=>reject(tx.error);
 });
}
function failure(){notify('本机存储空间不足，图纸未保存。')}
storeRows().catch(failure);
function show(i){
 tab=i;[home,library,profile].forEach((el,n)=>el.hidden=n!==i);
 syncNav();

 window.scrollTo(0,0);if(!i)requestAnimationFrame(draw);
}
function syncNav(){
 const current=tab?3:[0,1,0,2][Number(document.body.dataset.phase)||0];
 [...nav.children].forEach((b,n)=>b.setAttribute('aria-current',current===n?'page':'false'));
}
new MutationObserver(syncNav).observe(document.body,{attributes:true,attributeFilter:['data-phase']});
[...nav.children].forEach((b,i)=>b.onclick=()=>{
 if(i===3)return show(2);
 show(0);
 const phases=document.querySelectorAll('#flow button');
 if(!i)return phases[0].click();
 if(!state.pattern){
  if(i===1){$('fromPhoto').click();$('visit').scrollIntoView({block:'center'});$('visit').querySelector('button').focus({preventScroll:true});return}
  // Nothing to resume. Show chart import and saved patterns together.
  $('fromGrid').click();
  $('fromGrid').focus({preventScroll:true});
  $('dropzone').scrollIntoView({block:'center'});return;
 }
 if(i===1){phases[1].click();return}
 if(state.chartGrid)return ColorFinder.open(state.selected);
 if(+document.body.dataset.phase===2)return phases[3].click();
 if(+document.body.dataset.phase===0)phases[1].click();
 phases[2].click();
 const note=document.createElement('p');note.textContent='先检查图纸和包边，再开始拼豆。';
 document.querySelector('#makeNow').before(note);setTimeout(()=>note.remove(),4000);
});
header.querySelector('.logo').onclick=e=>{e.preventDefault();show(0)};
library.querySelector('.new-chart').onclick=()=>{show(0);document.querySelector('#flow button').click();$('file').click()};
[...library.querySelector('.filters').children].forEach((b,i)=>b.onclick=()=>{filter=i;renderList()});
$('searchPatterns').oninput=renderList;
window.savedBeadCounts=()=>rows.map(r=>({total:r.total,label:(r.name||r.size)+' · '+r.total}));
function renderList(){
 const grid=library.querySelector('.library-grid'),recent=tips.querySelector('.recent');
 grid.replaceChildren();recent.replaceChildren();
 [...library.querySelector('.filters').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(filter===i)));
 for(const row of rows){
 if(![row.name,row.brand,row.size].join(' ').toLowerCase().replace(/[ ×]/g,'x').replace(/x+/g,'x').includes($('searchPatterns').value.trim().toLowerCase().replace(/[ ×]/g,'x').replace(/x+/g,'x')))continue;
 const card=document.createElement('article');
 card.innerHTML='<button class="open-pattern"><img alt=""><strong></strong><small></small></button><div><button></button><button>删除</button></div>';
 card.querySelector('img').src=row.preview;
 card.querySelector('strong').textContent=row.name||row.size;
 card.querySelector('small').textContent=(row.name?row.size+' · ':'')+(row.brand||'MARD')+' · '+row.total+' 颗';
 card.firstChild.onclick=()=>restore(row);
 const rename=document.createElement('button');rename.textContent='改名';
 rename.onclick=()=>{const name=prompt(document.documentElement.lang==='en'?'Pattern name':'图纸名称',row.name||'');if(name!==null)storeRows([{...row,name:name.trim().slice(0,32)}]).catch(failure)};
 card.lastChild.firstChild.after(rename);
 const done=card.lastChild.firstChild;done.textContent=row.done?'继续编辑':'标记完成';
 done.onclick=()=>storeRows([{...row,done:!row.done}]).catch(failure);
 card.lastChild.lastChild.onclick=()=>{if(confirm(document.documentElement.lang==='en'?'Delete this pattern?':'删除这张图纸？'))storeRows([],[row.id]).catch(failure)};
 if(!recent.children.length&&!row.done){const b=document.createElement('button');b.innerHTML='<img alt=""><span>继续制作</span><strong>'+row.size+' ↗</strong>';b.firstChild.src=row.preview;b.onclick=()=>restore(row);recent.append(b)}
 if(!filter||Boolean(row.done)===(filter===2))grid.append(card);
 }
 if(!grid.children.length)grid.innerHTML='<p>还没有图纸</p>';
}
// Opening an older chart must not write a regenerated preview over its stored record.
let readingId=null,legacy=null;
function signature(row){
 return JSON.stringify([row.id,row.total,row.brand,row.manualBrand,row.tone,row.mode,row.expanded,row.autoColor,row.colors,row.corrections]);
}
function oldStockNote(){
 let note=document.querySelector('.stock-migration');
 if(!note){note=document.createElement('p');note.className='stock-migration';$('stockReview').before(note)}
 note.textContent=document.documentElement.lang==='en'?'Older stock pattern. Viewing the full palette leaves your old save unchanged.':'旧版库存图纸现按完整色卡显示。仅查看不会覆盖原存档。';
}
window.studioSaved=id=>{
 document.querySelector('.stock-migration')?.remove();
 const p=state.pattern,c=document.createElement('canvas');c.width=c.height=240;
 E.draw(c.getContext('2d'),p,240,240,{labels:false,zoom:1,panX:0,panY:0});
 const row={id,chartGrid:!!state.chartGrid,corrections:correct.history(),planning:planner.snapshot(),name:rows.find(r=>r.id===id)?.name||'',done:rows.find(r=>r.id===id)?.done||false,date:Date.now(),preview:c.toDataURL(),size:p.width+' × '+p.height,total:p.total,photo:state.image.src,source:$('thumb').src,amount:$('amount').value,colors:$('colors').value,brand:$('brand').value,manualBrand:!$('brand').hidden};
 for(const k of ['tone','mode','experience','expanded','autoColor'])row[k]=state[k];
 const first=!document.body.classList.contains('editing');
 document.body.classList.add('editing');requestAnimationFrame(()=>{draw();if(first&&!tab&&innerWidth<900)$('planner').scrollIntoView({block:'start'})});
 if(readingId===id){
  if(legacy?.id===id)legacy.base=signature(row);
  return;
 }
 if(legacy?.id===id&&legacy.base===signature(row)){oldStockNote();return}
 legacy=null;
 storeRows([row],rows.filter(r=>r.id!==id).slice(11).map(r=>r.id)).catch(failure);
};
async function restore(row){
 if(creditPending||!$('busy').hidden)return;
 const image=new Image(),source=new Image();image.src=row.photo;source.src=row.source;
 await Promise.all([image.decode(),source.decode()]);
 const c=document.createElement('canvas');c.width=source.width;c.height=source.height;
 const ctx=c.getContext('2d');ctx.drawImage(source,0,0);state.raw=ctx.getImageData(0,0,c.width,c.height);
 state.chartGrid=!!row.chartGrid;ChartCrop.forget();correct.load(row.corrections);creditJob=row.id;state.image=image;
 for(const k of ['tone','mode','experience','expanded','autoColor'])state[k]=row[k];
 state.restoreTotal=row.total;planner.restore(row.planning);for(const k of ['amount','colors'])$(k).value=row[k];
 setBrand(row.brand,row.manualBrand);
 $('thumb').src=row.source;$('thumb').hidden=false;$('uploadTitle').textContent='已选择 · 点击更换';
 $('moreBeads').textContent=row.expanded?'更少':'更多豆';$('colorValue').textContent=row.colors;
 for(const [key,value] of [['tone',row.tone],['border',row.mode],['experience',row.experience]])document.querySelectorAll('[data-'+key+']').forEach(b=>{b.classList.toggle('active',b.dataset[key]===value);b.setAttribute('aria-pressed',String(b.dataset[key]===value))});
 legacy=row.planning?.mode===3&&!row.planning.stockVersion?{id:row.id}:null;
 show(0);setView('chart');readingId=row.id;
 try{await build(true)}finally{readingId=null}
 if(creditJob===row.id&&state.pattern){
  if(state.chartGrid)ColorFinder.open();else window.reviewSaved();
  if(legacy)oldStockNote();
 }
}
show(0);
})();
