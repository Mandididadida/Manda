import {job,art,city,world} from './worlds.js?v=32'
const campus=[[248, 839], [359, 851], [523, 855], [647, 848], [759, 861], [960, 855], [1043, 830], [1152, 759], [1183, 697], [1167, 635], [1112, 598], [1200, 533], [1192, 355], [1110, 299], [975, 294], [966, 198], [889, 183], [805, 192], [743, 223], [656, 229], [548, 223], [461, 201], [387, 201], [291, 229], [142, 316], [77, 412], [93, 495], [142, 551], [195, 619], [203, 679]]
const sf=[[288, 833], [424, 848], [529, 848], [644, 848], [759, 848], [876, 848], [988, 845], [1078, 793], [1043, 715], [1000, 635], [972, 533], [1003, 455], [1031, 384], [1053, 313], [1006, 266], [932, 248], [858, 263], [759, 291], [660, 300], [570, 310], [477, 303], [393, 294], [307, 328], [269, 390], [272, 483], [319, 560], [331, 641], [359, 725]]
const main=job?sf:campus
export const entry=job?9:10, exit=entry
export const pos=(i,inner=false)=>main[inner?entry:i]||main[0]
export const spaces=main.map((_,i)=>['daily','meet','daily','special','connect','project','rest','daily','meet','daily'][i%10])
spaces[entry]='gate'
if(world)spaces[3]=world.tile
const en=globalThis.document?.documentElement.lang.startsWith('en')??true
const glyph={daily:'◆',meet:'♟♟',connect:'♥',rest:'☕︎',project:'✎',special:'?',gate:'✉'}
const ink={daily:'#ffce57',meet:'#188f93',connect:'#d65952',rest:'#a96635',project:'#287457',special:'#8157aa',gate:'#c48717'}
export function medal(id){
 return `<i class="medal" style="background:${ink[id]}">${glyph[id]}</i>`
}
let close=false,observer,tipTimer
function camera(x,y){
 const board=document.querySelector('.board')
 if(!board)return
 const r=board.clientWidth/board.clientHeight
 if(!Number.isFinite(r)||!r)return
 const w=close?Math.min(1240,Math.max(410,r*485)):1240,h=close?Math.min(872,w/r):872
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
 const left=clamp(x-w/2,0,1240-w),top=clamp(y-h*.62,68,940-h)
 board.setAttribute('viewBox',[left,top,w,h].join(' '))
 const b=document.querySelector('[data-camera]')
 b.dataset.x=x;b.dataset.y=y;b.textContent=close?'−':'+'
}
export function follow(x,y){close=true;camera(x,y)}
export function hint(text){
 const h=document.querySelector('.mapHint')
 if(!h)return
 clearTimeout(tipTimer);h.textContent=text;h.hidden=false
 tipTimer=setTimeout(()=>{h.hidden=true},2600)
}
globalThis.document?.addEventListener('click',e=>{
 const b=e.target.closest('[data-camera]')
 if(b){close=!close;camera(+b.dataset.x,+b.dataset.y)}
})
export function landscape(v,outer,inner,labels,rolling){
 const [x,y]=pos(v.pos),[sx,sy]=main[0]
 const art='/Manda/you-elsewhere/assets/'+(job?'job':'grad')+'-map.png'
 const tiles=outer.map((id,i)=>{
 if(!i)return ''
 const [u,w]=main[i],coin=id==='daily',gate=id==='gate'
 return `<g role="button" tabindex="0" data-tile="${id}" aria-label="${labels[id]}" transform="translate(${u} ${w})">
 <ellipse cy="6" rx="35" ry="25" fill="#4c341e" opacity=".65"/>
 <ellipse rx="35" ry="25" fill="${ink[id]}" stroke="${gate?'#ffdf71':'#fff3d3'}" stroke-width="${gate?6:3}"/>
 <ellipse rx="30" ry="21" fill="none" stroke="#fff9d4" opacity=".5" stroke-width="2"/>
 <text y="10" text-anchor="middle" font-size="${id==='meet'?21:32}" font-weight="bold" fill="${coin?'#92510d':'#fff'}">${glyph[id]}</text></g>`
 }).join('')
 const moving=v.pos!==0||rolling
 const start=moving?`<g transform="translate(${sx} ${sy-80})"><rect x="-57" y="-88" width="114" height="174" rx="54" fill="#214c40" stroke="#ffe2a2" stroke-width="6"/><text text-anchor="middle" y="12" fill="#ffe2a2" font-size="64">⌂</text></g>`:''
 queueMicrotask(()=>{
 observer?.disconnect()
 const b=document.querySelector('[data-camera]')
 if(!b)return
 observer=new ResizeObserver(()=>camera(+b.dataset.x,+b.dataset.y))
 observer.observe(document.querySelector('.board'))
 camera(x,y)
 })
 return `<div class="scenery" style="background-image:url(${art})"></div>
 <svg class="board" viewBox="0 68 1240 872" aria-label="${city}"><defs><clipPath id="land"><rect y="68" width="1240" height="872"/></clipPath></defs>
 <g clip-path="url(#land)"><image href="${art}" width="1672" height="940" preserveAspectRatio="none"/>${tiles}${start}
 <g class="pawn" transform="translate(${x} ${y-37})">${moving?`<ellipse cy="37" rx="42" ry="31" fill="none" stroke="#fff4a8" stroke-width="6"/><image href="/Manda/you-elsewhere/assets/maya-comic.png" x="-61" y="-124" width="122" height="164"/>`:''}
 <path class="pointer" d="M-13 -138 H13 L0 -121 Z" fill="#ffcf56" stroke="#fff" stroke-width="3"/></g></g></svg>
 <button class="cam" data-camera data-x="${x}" data-y="${y}" aria-label="${en?'Toggle zoom':'缩放地图'}"></button><output class="mapHint" hidden></output>`
}
