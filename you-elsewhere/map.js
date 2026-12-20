import {job,art,city,world} from './worlds.js?v=32'
const campus=[[393,709],[487,725],[580,732],[683,722],[802,699],[921,697],[1039,723],[1154,732],[1271,719],[1377,679],[1454,614],[1481,537],[1440,466],[1355,432],[1251,430],[1147,442],[1043,455],[939,459],[835,455],[731,449],[627,439],[523,424],[419,414],[315,413],[231,438],[184,481],[172,535],[192,591],[235,641],[301,679]]
const sf=[[324,726],[448,741],[573,743],[698,738],[823,729],[948,719],[1073,709],[1198,697],[1318,675],[1416,624],[1456,548],[1449,475],[1394,392],[1309,348],[1210,328],[1109,327],[1008,332],[907,335],[806,331],[705,325],[604,321],[503,325],[402,334],[301,355],[207,391],[133,444],[87,514],[95,591],[151,655],[231,698]]
const main=job?sf:campus
export const entry=job?9:10, exit=entry+1
export const pos=(i,inner=false)=>main[inner?entry:i]||main[0]
export const spaces=main.map((_,i)=>['daily','meet','daily','special','connect','project','rest','daily','meet','daily'][i%10])
spaces[entry]='gate';spaces[exit]='exit'
if(world)spaces[3]=world.tile
const en=globalThis.document?.documentElement.lang.startsWith('en')??true
const glyph={exit:'➜',daily:'◆',meet:'♟♟',connect:'♥',rest:'☕︎',project:'✎',special:'?',gate:'✉'}
const ink={exit:'#285f96',daily:'#ffce57',meet:'#188f93',connect:'#d65952',rest:'#a96635',project:'#287457',special:'#8157aa',gate:'#c48717'}
export function medal(id){
 return `<i class="medal" style="background:${ink[id]}">${glyph[id]}</i>`
}
export function hint(text){
 const h=document.querySelector('.mapHint')
 if(!h)return
 clearTimeout(tipTimer);h.textContent=text;h.hidden=false
 tipTimer=setTimeout(()=>{h.hidden=true},2600)
}
let tipTimer,close=false,seen=false,observer,timer,frame
const base='/Manda/you-elsewhere/assets/'
function camera(board,x,y,duration=0){
 cancelAnimationFrame(frame)
 const r=board.clientWidth/board.clientHeight
 if(!r||!isFinite(r))return
 const w=Math.min(1210,Math.max(380,485*r)),h=Math.min(941,w/r)
 const target=close?[Math.max(0,Math.min(1672-w,x-w/2)),Math.max(0,Math.min(941-h,y-h*.62)),w,h]:[0,0,1672,941]
 const from=board.getAttribute('viewBox').split(' ').map(Number),start=performance.now()
 function tick(now){
 const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1
 board.setAttribute('viewBox',target.map((v,i)=>from[i]+(v-from[i])*t*t*(3-2*t)).join(' '))
 if(t<1)frame=requestAnimationFrame(tick)
 }
 tick(start)
}
export function follow(x,y){
 clearTimeout(timer)
 const b=document.querySelector('.board')
 if(!b)return
 close=true;b.dataset.x=x;b.dataset.y=y
 camera(b,x,y,matchMedia('(prefers-reduced-motion:reduce)').matches?0:365)
}
let book=false
globalThis.document?.addEventListener('click',e=>{
 if(e.target.closest('[data-studio]'))book=false; if(e.target.closest('[data-book]')){
 book=!book
 document.querySelector('.game-shell').classList.toggle('opened',book)
 document.querySelector('.manual').setAttribute('aria-expanded',book)
 }
 if(e.target.closest('[data-camera]')){
 clearTimeout(timer);close=!close
 const b=document.querySelector('.board')
 camera(b,+b.dataset.x,+b.dataset.y,450)
 }
})
export function landscape(v,outer,inner,labels,rolling){
 const [x,y]=pos(v.pos),bg=base+(job?'job':'grad')+'-scene.png'
 const tiles=outer.map((id,i)=>{
 const [u,w]=main[i],gate=id==='gate'||id==='exit'
 return `<g role="button" tabindex="0" data-tile="${id}" aria-label="${labels[id]}" transform="translate(${u} ${w}) scale(${(.3+w*.00071)*(gate?1.18:1)})">
 <ellipse cy="5" rx="48" ry="32" fill="#864714"/>
 <ellipse rx="48" ry="32" fill="${ink[id]}" stroke="#ffe3a0" stroke-width="4"/>
 <ellipse rx="43" ry="28" fill="url(#shine)" stroke="#fff8e3" stroke-width="1.4"/>
 <text y="11" text-anchor="middle" font-size="${id==='meet'?25:39}" font-weight="bold" fill="${id==='daily'?'#a25413':'#fff'}">${glyph[id]}</text></g>`
 }).join('')
 queueMicrotask(()=>{
 clearTimeout(timer);observer?.disconnect()
 const b=document.querySelector('.board')
 if(!b)return
 const shell=b.closest('.game-shell')
 if(rolling)book=false
 shell.classList.toggle('opened',book)
 shell.querySelector('.manual').setAttribute('aria-expanded',book)
 observer=new ResizeObserver(()=>camera(b,+b.dataset.x,+b.dataset.y))
 observer.observe(b);camera(b,x,y)
 if(!seen&&!rolling)timer=setTimeout(()=>{
 if(!b.isConnected)return
 seen=true
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches){close=true;camera(b,x,y,1050)}
 },2000)
 })
 return `<div class="scenery" style="background-image:url(${bg})"></div>
 <svg class="board" viewBox="0 0 1672 941" data-x="${x}" data-y="${y}" aria-label="${city}">
 <defs><linearGradient id="shine" x2="0" y2="1"><stop stop-color="white" stop-opacity=".28"/><stop offset="1" stop-color="#67200b" stop-opacity=".16"/></linearGradient></defs>
 <image href="${bg}" width="1672" height="941" preserveAspectRatio="none"/>${tiles}
 <g class="pawn" transform="translate(${x} ${y-37})"><ellipse cy="37" rx="44" ry="30" fill="#ffca4260" stroke="#fff6ba" stroke-width="5"/>
 <image href="${base}maya-comic.png" x="-60" y="-144" width="125" height="187"/>
 <path d="M-12 -163H12L0 -147Z" fill="#ffc956" stroke="white" stroke-width="2"/></g></svg>
 <button class="cam" data-camera aria-label="${en?'Toggle zoom':'缩放地图'}">⊞ ±</button><output class="mapHint" hidden></output>`
}
