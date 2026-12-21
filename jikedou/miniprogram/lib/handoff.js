(function(root){
'use strict';
// Keep the original order so an existing local preference continues to select the same app.
const providers=[
 ['豆包','Doubao','https://www.doubao.com/chat/','doubao-color'],
 ['千问','Qwen','https://www.qianwen.com/chat/','qwen-color'],
 ['元宝','Yuanbao','https://yuanbao.tencent.com/','yuanbao-color'],
 ['DeepSeek','DeepSeek','https://chat.deepseek.com/','deepseek-color',true],
 ['Gemini','Gemini','https://gemini.google.com/app','gemini-color'],
 ['Claude','Claude','https://claude.ai/','claude-color',true],
 ['ChatGPT','ChatGPT','https://chatgpt.com/','openai']
].map(([zh,en,url,icon,assist=false],id)=>({id,zh,en,url,icon:icon+'.png',assist}));
function options(en){
 return providers.map(p=>({...p,name:en?p.en:p.zh}));
}
function preferred(value){
 const i=Number(value);
 return Number.isInteger(i)&&providers[i]?i:0;
}
function prompt({cut,chibi,en,provider,level}){
 if(!cut&&!chibi)return '';
 const t=(a,b)=>en?b:a;
 const tool=providers[preferred(provider)];
 const lead=[
  t('请用图片编辑功能处理这张原图，只输出一张成图。','Edit the attached photo. Return a single finished image.'),
  t('以附件为唯一参考，做一次图生图。沿用原图的主体和配色。','Use the attachment as the sole reference for one image. Match its subject and palette.'),
  t('帮我处理这张照片，保留主体和主要颜色，直接给我单张图片。','Edit this photo into one image, keeping the subject and main colors.'),
  t('请将下面的要求整理成一段可粘贴到图像编辑工具的精简提示词，只输出提示词。','Turn these requirements into one concise prompt for an image editor. Return only the prompt.'),
  t('用这张照片作为编辑底图，只改动下面指定的内容，输出一张图片。','Edit this exact photo. Change only what is specified below and return one image.'),
  t('请根据照片中可见的主体特征和以下要求，写一段给图像编辑模型的指令。只返回指令，不补全看不到的细节。','Write a single image editing prompt based on the visible subject and the brief below. Return only the prompt. Do not invent hidden details.'),
  t('请用图像编辑工具修改上传的照片，返回一张可下载的 PNG。','Use image editing on the uploaded photo. Return one downloadable PNG.')
 ][tool.id];
 const lines=[];
 if(chibi){
  lines.push(t('转成大头小身的 Q 版插画，保留发型、衣着、姿态和主色。按原图取景，不补画被裁掉的身体。','Draw a big-headed chibi with the same hair, clothing, pose and colors. Keep the visible framing. Do not invent missing limbs.'));
  lines.push(level&&level.total<1000
   ?t('突出眼睛和外轮廓，大色块平涂，省略纹理和细线。','Emphasize eyes and silhouette with large flat shapes. Omit texture and fine lines.')
   :t('用干净的轮廓和平涂色块保留标志性配饰，减少渐变。','Use crisp contours and flat colors. Keep distinctive accessories and minimize gradients.'));
 }else{
  lines.push(t('仅抠出主体，保留真实五官、发丝、边缘和原色，不重绘。','Isolate the subject without redrawing it. Preserve facial features, hair, edges and true colors.'));
 }
 lines.push(cut?t('去除背景，紧贴完整主体裁切，输出透明 PNG，不要白边或棋盘格。','Remove the background. Crop close without clipping. Return a transparent PNG without white halos or a checkerboard.'):t('保留并简化背景。','Keep and simplify the background.'));
 const grid=level?level.width+' × '+level.height:'';
 const target=grid?t('缩小到约 '+grid+' 格仍要能辨认主体。','Keep the subject readable at roughly '+grid+' cells.'):'';
 const avoid=t('不要画网格、文字或拼豆效果。','No grid, lettering or bead effects.');
 const join=parts=>parts.filter(Boolean).join(en?' ':'');
 const edit=join(lines);
 switch(tool.en){
  case 'Qwen':
   return [lead,t('主体与背景','Subject and background')+' · '+edit,t('输出要求','Output')+' · '+join([target,avoid])].join('\n');
  case 'Yuanbao':
   return [lead,...lines,join([target,avoid])].join('\n');
  case 'DeepSeek':
   return [lead,edit,join([target,avoid]),t('保留尺寸、透明度和原图特征的约束，不添加参数。','Keep all size, transparency and likeness requirements. Omit model parameters.')].join('\n');
  case 'Gemini':
   return [lead,edit,join([target,avoid,t('保持原图比例，不拉伸主体。','Keep natural proportions without stretching the subject.')])].join('\n');
  case 'Claude':
   return [lead,'<brief>',edit,join([target,avoid]),'</brief>'].join('\n');
  case 'ChatGPT':
   return join([lead,target,edit,avoid]);
  default:
   return join([lead,edit,target,avoid]);
 }
}
const api={providers,options,preferred,prompt};
if(typeof module!=='undefined')module.exports=api;else root.Handoff=api;
})(this);
