const points=[
[[158,555],[485,588],[827,620],[1152,580],[1450,539]],
[[147,574],[474,540],[827,610],[1160,588],[1450,535]],
[[150,518],[491,534],[830,582],[1160,539],[1450,517]],
[[174,608],[498,634],[815,560],[1140,603],[1435,594]],
[[197,571],[498,631],[801,612],[1107,590],[1425,528]],
[[180,528],[489,584],[822,549],[1118,506],[1415,482]]]
const icons=['M-6 6C-6 0 -13 0 -13 -9A13 13 0 1 1 13 -9C13 0 6 0 6 6ZM-6 12H6M-3 17H3','M-13 -13H13V17H-13ZM-5 -10V-17H5V-10ZM-7 -2H7M-7 5H7M-7 11H1','M0 -17L17 -8V9L0 18L-17 9V-8ZM-17 -8L0 1L17 -8M0 1V18M-9 -13L8 -4','M9 8L18 17M-2 -17A14 14 0 1 0 -2 11A14 14 0 1 0 -2 -17M-9 -3L-4 2L4 -7','M-11 18V-18M-11 -16C1 -22 5 -9 17 -15V3C6 9 2 -3 -11 3']
export function roomBoard(job,mode,n,en){
const i=(job?3:0)+mode,xy=points[i],base="/Manda/you-elsewhere/assets/v50/"
const c=['#aa5218','#076d69','#71418a'][i%3]
let line='M'+xy[0];xy.slice(1).forEach(([x,y],j)=>{let [a,h]=xy[j],m=(x+a)/2;line+='C'+[m,h,m,y,x,y]})
const board=xy.map(([x,y],j)=>`<g data-stop="${j}" transform="translate(${x} ${y})">
<ellipse cy="6" rx="59" ry="35" fill="#693714" stroke="#f3b568" stroke-width="2"/>
<ellipse rx="59" ry="35" fill="url(#rim)" stroke="#fff4cb" stroke-width="2"/>
<ellipse rx="51" ry="29" fill="${j<n?"#376545":c}" stroke="#773b1b" stroke-width="2"/>
<ellipse rx="48" ry="27" fill="url(#light)" stroke="#fff6ce" stroke-width="1.4"/>
<path d="${icons[j]}" stroke="#fff9dc" stroke-width="3.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
<rect x="-81" y="42" width="162" height="39" rx="19" fill="#fff2d3" stroke="#ac6b32" stroke-width="2"/>
<circle cx="-60" cy="61.5" r="15" fill="${c}"/><text x="-60" y="68" fill="white" font-size="19">${j<n?'✓':j+1}</text>
<text x="13" y="69" font-size="21" fill="#293e36">${(en?['Idea','Plan','Prototype','Test',i%3===2?'Submit':'Publish']:['想法','方案','原型','测试',mode===2?'提交':'发布'])[j]}</text></g>`).join('')
const [x,y]=xy[Math.min(4,n)]
return `<svg viewBox="0 0 1672 941" data-room="${i}"><image width="1672" height="941" preserveAspectRatio="none" href="${base}room${i}.webp"/><defs><linearGradient id="rim" x2="0" y2="1"><stop stop-color="#fffbd8"/><stop offset=".55" stop-color="#edab3f"/><stop offset="1" stop-color="#ffe2a3"/></linearGradient><linearGradient id="light" x2="0" y2="1"><stop stop-color="white" stop-opacity=".29"/><stop offset="1" stop-color="#40130b" stop-opacity=".2"/></linearGradient></defs><g style="filter:drop-shadow(0 5px 4px #2d140b80)" font-family="Trebuchet MS,Arial" font-weight="bold" text-anchor="middle"><path d="${line}" stroke="#55322185" stroke-width="12" fill="none" stroke-dasharray="1 20" stroke-linecap="round"/><path d="${line}" stroke="#ffeab5" stroke-width="8" fill="none" stroke-dasharray="1 20" stroke-linecap="round"/>${board}</g><g transform="translate(${x} ${y})" class="studioPawn">
<ellipse rx="55" ry="32" stroke="#fff6b2" stroke-width="6" fill="#e6a72b"/>
<ellipse rx="45" ry="11" fill="#572a1844"/>
${sprite((job?4:0)+mode+1,0,220)}
</g></svg>`
}
export function sprite(id,foot,height){
 const width=height*.8
 return `<image data-outfit="${id}" href="/Manda/you-elsewhere/assets/v50/maya${id}.png" x="${-width/2}" y="${foot-height*.98}" width="${width}" height="${height}" pointer-events="none"/>`
}