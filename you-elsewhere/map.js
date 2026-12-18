import {job,art,city,world} from './worlds.js?v=32'
const campus=[[248, 839], [359, 851], [523, 855], [647, 848], [759, 861], [960, 855], [1043, 830], [1152, 759], [1183, 697], [1167, 635], [1112, 598], [1200, 533], [1192, 355], [1110, 299], [975, 294], [966, 198], [889, 183], [805, 192], [743, 223], [656, 229], [548, 223], [461, 201], [387, 201], [291, 229], [142, 316], [77, 412], [93, 495], [142, 551], [195, 619], [203, 679]]
const sf=[[288, 833], [424, 848], [529, 848], [644, 848], [759, 848], [876, 848], [988, 845], [1078, 793], [1043, 715], [1000, 635], [972, 533], [1003, 455], [1031, 384], [1053, 313], [1006, 266], [932, 248], [858, 263], [759, 291], [660, 300], [570, 310], [477, 303], [393, 294], [307, 328], [269, 390], [272, 483], [319, 560], [331, 641], [359, 725]]
const main=job?sf:campus
export const entry=job?9:10, exit=entry
export const pos=(i,inner=false)=>main[inner?entry:i]||main[0]
export const spaces=main.map((_,i)=>['daily','meet','daily','special','connect','project','rest','daily','meet','daily'][i%10])
spaces[entry]='gate'
if(world)spaces[3]=world.tile
const icons={daily:'',meet:'♧',connect:'♥',project:'✎',gate:'✉',opportunity:'★',special:'?',deep:'♥',rest:'☕'}
const colors={daily:'#759260',meet:'#267973',connect:'#bb5350',project:'#396952',gate:'#ad690b',special:'#78567b',rest:'#b67931'}
let close=false
function camera(x,y){
 const map=document.querySelector('.terrain')
 if(!map)return
 const clamp=(a,b)=>Math.max(0,Math.min(a,b))
 map.style.transform=close?'translate('+(-100*clamp(x/620-.5,1))+'%,'+(-100*clamp((y-68)/436-.5,1))+'%) scale(2)':'none'
}
export function follow(x,y){close=true;camera(x,y)}
globalThis.document?.addEventListener('click',e=>{
 const b=e.target.closest('[data-camera]')
 if(b){close=!close;camera(+b.dataset.x,+b.dataset.y);b.textContent=close?'−':'+'}
})
export function landscape(v,outer,inner,labels,rolling){
 const [x,y]=pos(v.pos,v.ring==='inner')
 const start=main[0]
 const paint=(a,inset)=>a.map((id,i)=>{
 const [u,w]=pos(i,inset)
 if(!i&&!inset)return ''
 return '<g role="button" tabindex="0" data-tile="'+id+'" aria-label="'+labels[id]+'" transform="translate('+u+' '+w+')"><ellipse rx="32" ry="23" fill="'+(inset?'#cd7341':colors[id])+'" stroke="#ffedcb" stroke-width="2"/><text y="10" text-anchor="middle" font-size="30" font-weight="bold" fill="white">'+icons[id]+'</text></g>'
 }).join('')
 const moved=v.pos!==0||v.ring==='inner'
 if(close)queueMicrotask(()=>camera(x,y))
 return '<svg class="board" viewBox="0 68 1240 872" aria-label="'+city+'"><svg x="0" y="68" width="1240" height="872" viewBox="0 68 1240 872" overflow="hidden"><g class="terrain"><image href="/Manda/you-elsewhere/assets/'+(job?'job':'grad')+'-map.png" width="1672" height="940" preserveAspectRatio="none"/>'+paint(outer,false)+
 (moved||rolling?'<g transform="translate('+start[0]+' '+(start[1]-86)+')"><rect x="-59" y="-86" width="118" height="173" rx="58" fill="#214c40" stroke="#ffe2a2" stroke-width="6"/><text text-anchor="middle" y="5" fill="#ffe2a2" font-size="60">⌂</text><text text-anchor="middle" y="43" fill="white" font-size="22">'+(document.documentElement.lang.startsWith('en')?'Home':'家')+'</text></g>':'')+
 '<g class="pawn" transform="translate('+x+' '+(y-37)+')">'+(moved||rolling?'<ellipse cy="37" rx="38" ry="27" fill="#ffd57888" stroke="#fff" stroke-width="5"/><image href="/Manda/you-elsewhere/assets/maya-comic.png" x="-61" y="-124" width="122" height="164"/>':'')+'</g></g></svg></svg><button class="cam" data-camera data-x="'+x+'" data-y="'+y+'" aria-label="'+(document.documentElement.lang.startsWith('en')?'Toggle map zoom':'切换地图缩放')+'">'+(close?'−':'+')+'</button>'
}
