// 只把汇总数字和固定文案画进图片。提示按使用过提示的题数统计。
function showShare(arr) {
  if (!arr.length) return;
  const rows = [];
  for (const k of keys) for (const p of Object.keys(phases)) {
    const group = arr.filter(a => a.k === k && a.p === p);
    if (!group.length) continue;
    rows.push({
      title:titles[k], phase:phases[p], total:group.length,
      correct:group.filter(a => grade(a).ok).length,
      hints:group.filter(a => a.help).length
    });
  }
  const total = rows.reduce((s,row)=>s+row.total,0);
  const hints = rows.reduce((s,row)=>s+row.hints,0);
  const correct = rows.reduce((s,row)=>s+row.correct,0);
  const mode = (arr[0].ver===2?'':'0.1 原判分 · ')+(new Set(arr.map(a=>a.mode)).size === 1 ? modes[arr[0].mode] : '本轮练习');
  const level = new Set(arr.map(a=>a.l)).size === 1 ? levels[arr[0].l]+'难度' : '混合难度';
  const url = 'dzrdzrdzr-works.github.io/ThinkLab/';
  const canvas = document.createElement('canvas');
  const step = 98, end = 490+step*rows.length;
  canvas.width = 1080;
  canvas.height = end+246;
  const ctx = canvas.getContext('2d');
  const green='#174f44', ink='#152f29', muted='#45645b', cream='#fffdf5', mint='#cbe8d6';
  function box(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  function text(value,x,y,size,color=ink,weight=500,align='left',max=950) {
    ctx.fillStyle=color;
    ctx.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",Arial,sans-serif';
    ctx.textAlign=align;
    ctx.textBaseline='middle';
    ctx.fillText(String(value),x,y,max);
  }
  box(0,0,1080,canvas.height,cream);
  box(0,0,1080,376,green);
  // 沿用站点的阶梯标志。
  ctx.beginPath();
  ctx.moveTo(66,96); ctx.lineTo(84,96); ctx.lineTo(84,78);
  ctx.lineTo(102,78); ctx.lineTo(102,60); ctx.lineTo(120,60);
  ctx.strokeStyle='#f5d394'; ctx.lineWidth=8; ctx.stroke();
  text('ThinkLab',145,78,47,cream,750);
  text(mode+'  ·  '+level,1014,78,35,mint,500,'right',560);
  text('完整答对 / 已提交',66,162,37,mint);
  text(correct+' / '+total,60,261,120,cream,700,'left',660);
  text('使用提示',1014,171,36,mint,500,'right');
  text(hints+' 题',1014,257,68,cream,700,'right',280);
  for (const [label,x,align] of [['专项',66,'left'],['阶段',357,'left'],['全对 / 提交',841,'right'],['提示',1014,'right']])
    text(label,x,435,34,muted,600,align);
  box(66,486,948,2,'#aac3b7');
  rows.forEach((row,i)=>{
    const y=490+i*step;
    text(row.title,66,y+46,40,ink,650,'left',260);
    text(row.phase,357,y+46,38,muted,500,'left',220);
    text(row.correct+' / '+row.total,841,y+46,43,green,700,'right',220);
    text(row.hints+' 题',1014,y+46,36,ink,500,'right',154);
    box(66,y+step-2,948,2,'#dce4da');
  });
  text('只记录本轮已提交题目。每题所有要求都答对才算全对。',66,end+53,32,muted);
  text('提示按题计。本次自测未经标准化，不能用于能力排名。',66,end+102,32,muted);
  box(0,end+157,1080,89,'#e6f0e7');
  text('思维实验室',66,end+202,34,green,650);
  text(url,1014,end+202,34,green,600,'right',690);

  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label','匿名分享图预览');
  dialog.style.cssText='width:min(94vw,560px);max-width:96vw;max-height:94vh;max-height:94dvh;border:1px solid #c2d4c8;border-radius:18px;color:#152f29;padding:18px;background:white';
  dialog.innerHTML='<style>dialog.think-share::backdrop{background:rgba(12,36,29,.58)}</style>'+
    '<h2>匿名分享图</h2><p class="muted">图片只含本轮汇总，不含姓名、日期、笔记或原始答案。图片在本机生成，不会上传。下载后可自行分享。</p>'+
    '<div style="overflow:auto;max-height:55vh;max-height:55dvh;border:1px solid #d5ded6;border-radius:10px"><img style="display:block;width:100%;height:auto"></div>'+
    '<div class="actions" style="margin-top:14px;justify-content:flex-end"><button type="button">关闭</button><button type="button" class="primary">下载 PNG</button></div>';
  dialog.className='think-share';
  const preview=dialog.querySelector('img');
  preview.alt=[mode,level,`共 ${total} 题，完整答对 ${correct} 题，使用提示 ${hints} 题。`,
    ...rows.map(r=>`${r.title}，${r.phase}，${r.total} 题中全对 ${r.correct} 题，使用提示 ${r.hints} 题。`),
    '自测未经标准化，不能用于能力排名。',url].join(' ');
  preview.src=canvas.toDataURL('image/png');
  const [close,download]=dialog.querySelectorAll('button');
  close.onclick=()=>dialog.close();
  download.onclick=()=>{
    const link=document.createElement('a');
    link.href=preview.src;
    link.download='ThinkLab.png';
    dialog.append(link);
    link.click();
    link.remove();
  };
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
