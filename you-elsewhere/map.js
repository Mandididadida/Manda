import {sprite} from './wardrobe.js?v=50'
import {job,art,city,world} from './worlds.js?v=49'
const boards=[
[[115,344],[175,362],[238,369],[300,363],[360,351],[420,345],[480,351],[541,364],[603,370],[665,364],[724,344],[769,313],[791,271],[781,229],[749,196],[697,179],[641,174],[586,179],[530,187],[474,193],[418,195],[362,192],[306,185],[250,176],[195,171],[140,175],[89,191],[53,221],[41,265],[63,310]],
[[114,351],[172,375],[235,390],[300,398],[368,400],[437,399],[505,393],[572,383],[637,368],[699,349],[753,322],[788,287],[801,241],[790,197],[757,161],[707,136],[651,125],[594,124],[538,130],[482,140],[426,145],[370,138],[314,140],[258,146],[202,146],[146,151],[92,166],[49,197],[30,249],[57,308]]]
const gates={5:[1,'#ad5b15'],18:[0,'#ad5b15'],15:[1,'#007971'],28:[0,'#007971'],25:[1,'#73468e'],8:[0,'#73468e']}

const main=boards[+!!job].map(([x,y])=>[2*x,y*941/470])
export const entry=4,exit=17,pos=i=>main[i]||main[0]
export const spaces='start daily meet rest gate daily connect exit health project connect daily special rest gate daily meet exit health project rest daily meet rest gate daily special exit health project'.split(' ')
const en=globalThis.document?.documentElement.lang.startsWith('en')??true
const glyph={start:'➜',health:'♥',exit:'➜',daily:'',meet:'♟♟',connect:'•••',rest:'☕︎',project:'★',special:'?',gate:'✉'}
const ink={start:'#234838',health:'#c05249',exit:'#285f96',daily:'#91a36a',meet:'#188f93',connect:'#896785',rest:'#a96635',project:'#287457',special:'#8157aa',gate:'#c48717'}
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
 const [x,y]=pos(v.pos),bg=base+(job?'loop':'a')+'-49.jpg'
 const tiles=outer.map((id,i)=>{
 const [u,w]=main[i],gate=id==='gate'||id==='exit'

 const g=gates[i+1],n=i+1,color=g?.[1]||ink[id],s=w<420?.76:w<600?.9:1
 const icon=g?(g[0]?'↓':'↑'):glyph[id]
 return `<g role="button" tabindex="0" aria-label="${n} ${labels[id]}" data-tile="${id}" data-number="${n}" transform="translate(${u} ${w}) scale(${2*s})" text-anchor="middle" font-family="Arial" font-weight="bold">
<ellipse cy="2" rx="19" ry="12" fill="#784421"/>
<ellipse rx="19" ry="12" fill="${color}" stroke="${g?'#ffcd65':'#fff4cf'}" stroke-width="2"/>
<ellipse rx="16.5" ry="10" fill="none" stroke="#fff6d7" opacity=".5" stroke-width=".6"/>
<text y="5" font-size="${id==="meet"?10:15}" fill="#fff9df">${icon}</text>
${g||n===1?`<path d="M-18 -31Q-18 -35 -13 -35H13Q18 -35 18 -31V-21Q18 -17 13 -17H4L0 -12L-4 -17H-13Q-18 -17 -18 -21Z" fill="${color}" stroke="#ffdb8a" stroke-width="1.4"/><text y="-23" font-size="9" fill="white">${g?g[0]?(en?'IN':'入口'):(en?'OUT':'出口'):(en?'START':'起点')}</text>`:''}</g>`}).join('')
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
 ${sprite(job?4:0,37,job?158:183)}
 <path transform="translate(0 ${job?25:0})" d="M-12 -163H12L0 -147Z" fill="#ffc956" stroke="white" stroke-width="2"/></g></svg>
 <button class="cam" data-camera aria-label="${en?'Toggle zoom':'缩放地图'}">⊞ ±</button><output class="mapHint" hidden></output>`
}
