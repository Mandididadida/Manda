// Small bilingual example corpus. Multi-label nearest-neighbor retrieval on device.
const samples=[
 ['focus',0,'learn design research skills creative project portfolio explore experiment grow creativity learning practice|学习设计 创意提升 作品集 科研 探索 成长 研究项目 积累经验'],
 ['focus',1,'friends family relationship relationships connections people meet network networking social community lonely collaborate teamwork|认识朋友 陪伴家人 社交 合作 拓展人脉 团队 交友 孤独'],
 ['focus',2,'rest sleep balance wellbeing exercise health exhausted tired recover burnout energy mental stress overwhelmed|休息 睡眠 健康 平衡 运动 疲惫 压力 精力 焦虑 恢复'],
 ['focus',3,'financial stability earn money rent income salary save savings debt tuition loans afford finances|收入稳定 赚钱 经济 财务 房租 工资 攒钱 学费 还贷 预算'],
 ['budget',1,'tight budget low income limited funds rent expensive debt loans tuition costs afford save money broke|预算有限 预算紧张 缺钱 没钱 省钱 手头紧 房租 学费 经济压力 负债'],
 ['budget',0,'comfortable finances flexible budget enough savings scholarship funded|预算宽裕 积蓄充足 奖学金 经济宽裕'],
 ['busy',1,'overloaded busy commute commuting overtime deadlines caregiving limited part-time evening shifts long hours|没时间 时间有限 很忙 加班 通勤 兼职 截止日期 照顾家人 忙碌 时间紧张'],
 ['busy',0,'plenty flexible schedule free afternoons open weekends|时间充裕 空闲很多 日程灵活 周末有空']
]
function features(s){
 const tokens=s.toLowerCase().match(/[a-z]+(?:-[a-z]+)?|[一-龥]+/g)||[]
 return new Set(tokens.flatMap(x=>/^[a-z]/.test(x)?[x]:Array.from(x.slice(1),(_,i)=>x.slice(i,i+2))))
}
const rows=samples.flatMap(([key,value,s])=>s.split('|').map(part=>({key,value,v:features(part)})))
const weight=x=>Math.log((1+rows.length)/(1+rows.filter(r=>r.v.has(x)).length))
export function infer(text){
 const q=features(text),out={}
 for(const {key,value,v} of rows){
 const common=[...q].filter(x=>v.has(x))
 const score=common.reduce((a,x)=>a+weight(x)**2,0)/Math.sqrt(v.size)
 if(score>(out[key]?.score||0))out[key]={score,value,common}
 }
 return out
}
