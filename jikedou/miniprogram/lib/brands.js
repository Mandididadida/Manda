(function(root){
const native=typeof module!=='undefined'&&module.exports;
const palettes=native?require('./brand-palettes'):root.BrandPalettes,mard=native?require('./palette'):root.BeadPalette;
const entries=[{id:'mard',name:'MARD',aliases:['mard','马尔德'],colors:mard.colors,version:221},{id:'coco-291',name:'COCO',aliases:['coco','可可']},{id:'manman-278',name:'漫漫',aliases:['漫漫','manman','mmbeads','mm拼豆']},{id:'panpan-289',name:'盼盼',aliases:['盼盼','panpan']},{id:'mixiaowo-290',name:'咪小窝',aliases:['咪小窝','咪小窩','mixiaowo']}];
const extra=native?require('./extra-palettes'):root.ExtraPalettes;
const versions=[
 ['MARD 291','mard-291-github',['mard291','马尔德291']],
 ['黄豆豆 291','mard-291-github',['黄豆豆','huangdoudou']],
 ['小舞家 291','mard-291-github',['小舞家','小舞','xiaowu']],
 ['Artkal C197','artkal-c-197-official',['artkalc','优肯c','优肯197','artkal197']],
 ['Artkal M221','artkal-m-221-official',['artkalm','优肯m','优肯221','artkal221']],
 ['优肯 174','youken-public-174',['优肯174','artkal174']]
];
const options=entries.map(e=>({value:e.name,label:e.name+' · '+(e.colors||palettes[e.id].colors).length})).concat(versions.map(([value,id])=>({value,label:value+' · '+extra[id].colors.length})),{value:'其他／通用豆子',label:'其他／通用豆子 · MARD 221'});
function normalize(value){return String(value||'').normalize('NFKC').toLowerCase().replace(/[\s·._-]/g,'')}
function resolve(value){
 const input=normalize(value),fallback={matched:false,colors:null,name:'通用配色',note:input?'暂时无法匹配色卡，请从上方选择品牌或使用通用编号。':'不填也可以，先用通用配色开始。'};
 if(!input||['其他','通用','通用豆子','其他/通用豆子','其他／通用豆子'].includes(input))return {matched:true,colors:mard.colors,name:'MARD',note:'默认采用 MARD 221 参考配色和色号；其他品牌实物请对照色卡选豆。'};
 const clean=input.replace(/官方旗舰店|旗舰店|官方店|专卖店|拼拼豆豆|拼豆|融合豆|色/g,'');
 for(const [name,id,aliases] of versions){
  const n=String(Number(name.match(/\d+$/)[0]));
  if(!aliases.some(a=>clean===a||(!/\d$/.test(a)&&clean===a+n)))continue;
  const colors=extra[id].colors;
  return {matched:true,name,colors,note:'已匹配 '+name+' · '+n+' 色版本（可用 '+colors.length+' 色）。'+(id==='mard-291-github'?'共用 MARD 291 社区参考值，请核对豆袋。':'透明色不参与自动配色，请核对实物。')};
 }
 if(/^(artkal|优肯)$/.test(clean))return {...fallback,note:'请选择优肯系列。C197、M221 和旧版 174 的编号不同。'};
 if(/星芒|dodo/.test(clean))return {...fallback,note:'此商家尚无已核对的独立色卡，请按豆袋选择系列或选择其他。'};
 const candidates=entries.filter(e=>e.aliases.some(a=>input.includes(normalize(a))));
 if(candidates.length>1)return {...fallback,note:'包含多个品牌，请只选择豆袋上实际标注的一个品牌。'};
 if(!candidates.length)return fallback;
 const entry=candidates[0];let stripped=input;
 entry.aliases.forEach(a=>{stripped=stripped.split(normalize(a)).join('')});
 stripped=stripped.replace(/官方旗舰店|旗舰店|官方店|专卖店|拼拼豆豆|拼豆|融合豆|家|色|\d+/g,'');
 if(stripped)return {...fallback,note:'商品标题或店铺名不能确定色卡，请点选豆袋上的实际品牌。'};
 const number=input.match(/(\d+)色/);const data=entry.id==='mard'?entry:palettes[entry.id];const version=entry.version||Number(entry.id.split('-').pop());
 if(number&&Number(number[1])!==version)return {...fallback,note:`识别到 ${entry.name}，但尚未收录该套装版本；当前可用 ${version} 色版本。`};
 return {matched:true,name:entry.name,colors:data.colors,note:`已匹配 ${entry.name} · ${version} 色版本（可用 ${data.colors.length} 色），社区参考色卡，实物以豆袋色号为准。`};
}
const api={resolve,options,names:options.slice(0,-1).map(e=>e.value)};if(native)module.exports=api;else root.BeadBrands=api;
})(typeof globalThis!=='undefined'?globalThis:this);
