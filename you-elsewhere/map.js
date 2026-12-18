import {job,art,city,world} from './worlds.js'
const campus=[[259,845],[392,862],[487,864],[581,869],[685,856],[790,859],[905,868],[1030,870],[1110,854],[1210,854],[1274,830],[1354,778],[1451,688],[1525,622],[1579,553],[1604,495],[1595,396],[1555,303],[1300,108],[1210,120],[1126,130],[1078,135],[982,165],[883,189],[800,195],[703,186],[575,164],[484,146],[342,182],[174,264],[125,327],[98,418],[103,484],[180,566],[243,621]]
const sf=[[342,848],[405,674],[386,585],[366,521],[345,453],[342,386],[359,311],[385,265],[455,225],[546,230],[648,230],[737,230],[814,230],[895,220],[973,205],[1050,196],[1128,180],[1220,176],[1270,212],[1308,264],[1288,321],[1244,388],[1205,449],[1204,515],[1230,612],[1260,687],[1280,758],[1287,828],[1190,850],[1090,851],[990,851],[900,851],[807,851],[711,852],[620,850],[531,850],[446,850]]
const main=job?sf:campus
const short=job?[[532,647],[473,539],[427,478]]:[[741,774],[841,708],[1017,731]]
export const entry=job?1:5, exit=job?5:8
export const pos=(i,inner=false)=>(inner?short[i]||main[entry]:main[i]||main[0])
export const spaces=main.map((_,i)=>['daily','meet','daily','special','connect','project','rest','daily','meet','daily'][i%10])
Object.assign(spaces,job?{1:'gate',2:'project',5:'daily',6:'special',8:'rest',13:'meet',25:'rest',31:'connect'}:{4:'connect',5:'gate',8:'daily',10:'special',14:'rest',20:'special',24:'meet',27:'rest',32:'meet'})
if(world)spaces[3]=world.tile
const icons={daily:'',meet:'♧',connect:'♥',project:'✎',gate:'»',opportunity:'★',special:'?',deep:'♥',rest:'☕'}
const colors={daily:'#759260',meet:'#267973',connect:'#bb5350',project:'#396952',gate:'#144f47',special:'#78567b',rest:'#b67931'}
let close=false
function camera(x,y){
 const map=document.querySelector('.terrain')
 if(!map)return
 const clamp=(a,b)=>Math.max(0,Math.min(a,b))
 map.style.transform=close?'translate('+(-100*clamp(x/836-.5,1))+'%,'+(-100*clamp(y/470-.5,1))+'%) scale(2)':'none'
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
 return '<svg class="board" viewBox="0 0 1672 940" aria-label="'+city+'"><g class="terrain"><image href="'+art(job)+'" width="1672" height="940" preserveAspectRatio="none"/>'+paint(outer,false)+paint(inner,true)+
 (moved||rolling?'<g transform="translate('+start[0]+' '+(start[1]-86)+')"><rect x="-59" y="-86" width="118" height="173" rx="58" fill="#214c40" stroke="#ffe2a2" stroke-width="6"/><text text-anchor="middle" y="5" fill="#ffe2a2" font-size="60">⌂</text><text text-anchor="middle" y="43" fill="white" font-size="22">'+(document.documentElement.lang.startsWith('en')?'Home':'家')+'</text></g>':'')+
 '<g class="pawn" transform="translate('+x+' '+(y-37)+')">'+(moved||rolling?'<ellipse cy="37" rx="38" ry="27" fill="#ffd57888" stroke="#fff" stroke-width="5"/><image href="/Manda/you-elsewhere/assets/maya-comic.png" x="-61" y="-124" width="122" height="164"/>':'')+'</g></g></svg><button class="cam" data-camera data-x="'+x+'" data-y="'+y+'" aria-label="'+(document.documentElement.lang.startsWith('en')?'Toggle map zoom':'切换地图缩放')+'">'+(close?'−':'+')+'</button>'
}
