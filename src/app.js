const storeKey='thinklab:1';
let records=[],book={},reminders={},pending=null,run=null,currentReport='',level=1,notice='',saved=true,blocked=false,lastRaw=null,cache=null,clock=0;
const backup=()=>({format:'thinklab-2',records,book,reminders,pending});
function install(data){
 ({records,book,reminders,pending}=data);cache=null;
 level=pending?.items[0].l||records.at(-1)?.l||1;
}
// Hold back feedback while an independent set is unfinished, even after pause.
function heldGroup(){
 return pending&&['base','post'].includes(pending.items[pending.i].p)?pending.group:null;
}
function stats(){
 const held=heldGroup();
 if(!cache||cache.held!==held)cache={...analyze(records.filter(a=>a.group!==held)),held};
 return cache;
}
function storageWarning(){
 const el=$('#storage');if(!el)return;
 el.innerHTML=saved?'':`<div class="note">无法写入本机记录。可能有其他标签页更新了记录，或存储空间不足。请先导出本页备份，再刷新并合并导入。${button('导出本页备份','export','link')}</div>`;
}
function persist(){
 try{
  if(blocked||localStorage.getItem(storeKey)!==lastRaw)throw Error('storage conflict');
  const raw=JSON.stringify(backup());
  localStorage.setItem(storeKey,raw);lastRaw=raw;saved=true;
 }catch{saved=false}
 storageWarning();
}
function load(){
 try{
  lastRaw=localStorage.getItem(storeKey);
  if(lastRaw)install(readBackup(JSON.parse(lastRaw)));
  blocked=false;saved=true;
 }catch{blocked=true;saved=false}
}
function downloadBackup(){
 capture();
 const url=URL.createObjectURL(new Blob([JSON.stringify(backup(),null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='ThinkLab-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('#upload').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>16*1024*1024)throw Error('size');
  const other=JSON.parse(await file.text()),n=records.length;
  let data;
  try{data=combineBackup(backup(),other)}
  catch(e){
   if(e.code!=='replace-draft')throw e;
   if(!confirm('这份备份中，同一轮已提交了更多题目。继续合并会替换本机尚未提交的选择和草稿。需要保留时，请取消并先导出本机备份。继续合并吗？'))throw Object.assign(new Error(),{code:'cancel-import'});
   data=combineBackup(backup(),other,true);
  }
  const skipped=other.pending&&data.pending?.group!==other.pending.group;
  install(data);persist();
  notice=`已合并，新增 ${records.length-n} 条。`+(skipped?'另一份进度没有覆盖当前进度，已提交答卷仍可回看。':'')+(saved?'':'请导出备份保留当前记录。');
 }catch(error){
  notice=error.code==='round-fork'?'未能导入，原记录未变。两个设备在同一轮分别提交了不同记录。请保留两份备份，在不同浏览器中分别查看。':
   error.code==='cancel-import'?'已取消导入，原记录和草稿未变。':
   '未能导入，原记录未变。请使用 ThinkLab 导出的完整 JSON 备份（最大 16 MB）。';
 }
 e.target.value='';showHistory();
};
const difficulty={
 choice:'从数量和期限开始，逐步加入附加要求和总预算。',
 planning:'从两条并行任务线，逐步增加到多条任务线和多次汇合。',
 evidence:'逐步增加需要比较的类别、条件和对照组合。',
 logic:'增加推导步数和否定条件，检查结论能否被反例推翻。',
 risk:'逐步增加需要整理的数量、结果或方案。',
 search:'增加可供搭配的项目，检查限额与前置要求。'
};
function setup(mode,k,variant=-1){
 const all=['survey','quick'].includes(mode),dailyMode=mode==='daily',free=mode==='practice',target=dailyMode?dailySpec().k:k;
 const info={
  survey:'六个专项各做两题。每组开始前确认规则，整轮结束后统一复盘。适合想了解不同解题环节的人。',
  quick:'六个专项各抽一道题，先看看哪里值得多练。每项只看了一个场景，结果很初步。',
  path:'确认规则 → 独立做两题 → 看示范 → 练两题 → 换场景独立复测两题。',
  practice:'选一个场景做一道题。可以查看提示，练习结果单独记录。',
  daily:'每天一道进阶题。答完即可查看解法。重复挑战仍可回看。',
  retest:'独立完成两个考点各一道题。建议选择与上次相同的难度。复测优先换场景，同档题目也可能有难度差异。'
 }[mode];
 page(col(`<div class="kicker">${modes[mode]}　/　开始前</div><h1>${all?'看看自己在哪一步容易出错':titles[target]}</h1><p>${info}</p><div class="panel">
 <h3>可以查资料、打草稿和用计算器</h3><p>每题先给出一个中间判断，再提交最终答案。两步都正确才算完整答对。请独立作答，用时不计分。</p>
 ${all?`<p>${keys.map(x=>badge(titles[x])).join(' ')}</p>`:`<p>${packs[target].intro}</p>`}
 ${dailyMode?'':levelSelect('level')+`<p class="fine">${all?'第一次建议从基础开始。难度只在同一专项内比较。':difficulty[k]}</p>`}
 ${free?`<label>场景　<select id="variant"><option value="-1">随机场景</option>${Array.from({length:8},(_,v)=>`<option value="${v}" ${variant===v?'selected':''}>${packs[k].make(123,1,v).name}</option>`).join('')}</select></label>`:''}
 ${pending?'<p class="note">当前还有一轮未完成。开始新一轮会替换未提交的草稿，已提交的题目仍可回看。</p>':''}
 ${actions(button('开始作答','begin:'+mode+':'+k,'primary'),pending?button('继续上一轮','resume'):'',button('返回首页','home'))}</div>
 <p class="fine">可暂停并从首页继续。成绩只描述所做的题目，不提供智力排名。</p>`),free||mode==='retest'?'train':'home');
}
function begin(mode,k,old=null){
 if(pending&&!confirm('开始新一轮会替换未完成的进度。已经提交的答卷仍可回看。继续吗？'))return;
 remember('resume');
 level=old?.l||Number($('#level')?.value||2);
 let v=old?.v??Number($('#variant')?.value??0);if(v<0)v=seed()%8;
 let items=sequence(mode,k,level,seed(),v);
 if(['quick','survey','path','retest'].includes(mode))rotateScenes(items,records);
 // Avoid presenting the same exercise as independent evidence. Some finite
 // templates can run out, so duplicates are also marked in the report.
 if(mode!=='daily'){
  const seen=new Set(records.map(fingerprint));
  for(const a of items){
   for(let i=0;i<24&&seen.has(fingerprint(a));i++){
    a.seed=seed();
    if(i>=10&&mode==='retry')a.v=(a.v+2)%8;
   }
   seen.add(fingerprint(a));
  }
 }
 pending=run={mode,items,i:0,rules:[],taught:false,group:Date.now()+'-'+seed(),feedback:false,draft:null};
 step();
}
function frame(title,h){
 const a=run.items[run.i];
 page(`<div class="workhead"><div class="spread"><span class="kicker">${modes[run.mode]}　/　${titles[a.k]}　/　${levels[a.l]}</span>${button('暂停，稍后继续','home','link')}</div>
 <progress aria-label="已提交题数" max="${run.items.length}" value="${run.i+Number(run.feedback)}"></progress><h1>${title}</h1></div>${h}`,['practice','retry','retest'].includes(run.mode)?'train':'home');
}
function reference(k){
 const notes={
  choice:'“最多”和“不超过”包含上限。每单固定费只收一次。按件报价时，总费用等于实际数量乘单价，再加每单固定费。',
  planning:'每项工作都有独立人员和设备。没有前置条件的工作能同时开始。有多个前置条件时，必须等它们全部完成。缩短某项工作只改变它本身的耗时。',
  evidence:'每类总用时等于数量乘该类平均用时。总体平均用时等于所有类别总用时之和除以总数量。单变量对照要求目标条件不同，其余列出的设置相同。'
 };
 return `<details class="reference"><summary>查阅基础知识 · 不影响计分</summary><p>${notes[k]||packs[k].reference}</p></details>`;
}
function step(){
 clock=0;
 const arr=groupRows(run.group);
 if(run.i>=run.items.length){pending=run=null;persist();remember('report:'+arr[0].group,true);return showReport(arr)}
 const a=run.items[run.i],p=packs[a.k],q=question(a);
 remember('resume',true);
 if(run.feedback){
  persist();const prev=arr.at(-1);
  return frame(grade(prev).ok?'这题答对了':'看看哪里可以调整',col(review(prev,true,false)+actions(button(run.i===3?'开始无提示复测 →':'继续练习 →','advance','primary'))));
 }
 if(!run.rules.includes(a.k)&&['survey','path'].includes(run.mode)){
  persist();const t=p.rule;
  return frame('先确认一条基础规则',col(`<div class="panel"><p class="muted">这一步不计分。读懂规则后再进入正式题目。</p>${reference(a.k)}
   <form id="rule"><fieldset><legend>${t.ask}</legend>${t.options.map((x,i)=>opt('pick',i,x)).join('')}</fieldset><div id="rulemsg" aria-live="polite"></div><button class="primary">核对规则</button></form></div>`));
 }
 if(a.p==='train'&&!run.taught){
  persist();
  return frame('看看刚才的两道题',col(`<p>初测完整答对 ${count(arr)} 题。展开题目查看原始选择和解法。</p>${arr.map(x=>review(x,false,false)).join('')}
   <div class="panel"><h2>${p.skill}</h2>${list(p.lesson)}<div class="result"><b>看一个例子</b><p>${p.example}</p></div>
   ${lessons[a.k].map(c=>`<details><summary>${c.title}</summary>${list(c.steps)}<p>${c.example}</p><p>${c.mistake}</p></details>`).join('')}</div>${actions(button('用这个方法练两题 →','taught','primary'))}`));
 }
 if(!run.draft)run.draft={pick:null,set:[],sure:false,help:false,note:'',elapsed:0};
 const d=run.draft,c=q.check,canHint=['train','free','retry'].includes(a.p);
 persist();
 frame(q.name,`<div class="workspace"><section class="panel material"><div class="spread"><h2>题目资料</h2>${badge(phases[a.p])}</div><p>${q.brief}</p><p><b>任务　</b>${q.ask}</p>${table(q.cols,q.rows)}${reference(a.k)}
 <label class="scratch">草稿或理由（选填，随报告保存）<textarea id="note" name="note" form="answer" maxlength="500" placeholder="写下关键条件，或记下你为什么这样选。">${esc(d.note)}</textarea></label></section>
 <form id="answer" class="panel"><div class="spread"><b>第 ${run.i+1} / ${run.items.length} 题</b><span class="fine">两步均计分</span></div>
 <fieldset><legend><span class="num">1</span>${c.ask}（${c.multi?'多选':'单选'}）</legend><div class="${c.multi?'checks':''}">${c.options.map((o,i)=>opt('set',i,o,c.multi,d.set.includes(i))).join('')}</div></fieldset>
 <fieldset><legend><span class="num">2</span>${q.ask}</legend>${q.options.map((o,i)=>opt('pick',i,o.label,false,d.pick===i)).join('')}</fieldset>
 <label class="sure"><input type="checkbox" name="sure" ${d.sure?'checked':''}>我对这次回答有把握（选填）</label>
 ${canHint?`<details id="hint" ${d.help?'open':''}><summary>查看提示（会记录使用情况）</summary><p>${q.hint}</p></details>`:''}
 <p id="warning" class="bad" role="alert"></p><button class="primary">提交本题 →</button>
 <small>${['base','post'].includes(a.p)?'本组答完后一起看解法。':'提交后可以查看解法。'}</small></form></div>`);
 clock=document.hidden?0:Date.now();
 if($('#hint'))$('#hint').ontoggle=()=>capture();
}
function capture(){
 if(!run?.draft||!$('#answer'))return;
 const d=run.draft,data=new FormData($('#answer'));
 if(clock)d.elapsed+=Math.max(0,Date.now()-clock);
 clock=document.hidden?0:Date.now();
 d.pick=data.has('pick')?Number(data.get('pick')):null;d.set=data.getAll('set').map(Number);
 d.note=$('#note').value;d.sure=data.has('sure');d.help=d.help||!!$('#hint')?.open;
 persist();
}
function advance(){run.i++;run.feedback=false;run.draft=null;step()}
function submit(form){
 if(!run)return;
 const spec=run.items[run.i];
 if(form.id==='rule'){
  const t=packs[spec.k].rule,ok=Number(new FormData(form).get('pick'))===t.correct;
  $('#rulemsg').innerHTML=`<div class="${ok?'result':'note'}">${ok?'理解正确。':'再看一次规则。'}${t.explain}</div>`;
  if(ok){form.querySelector('fieldset').disabled=true;form.querySelector('button').remove();form.insertAdjacentHTML('beforeend',button('进入本组题目 →','understood','primary'));form.querySelector('button').focus()}
  return;
 }
 if(run.feedback||form.id!=='answer')return;
 capture();const d=run.draft;
 if(!d.set.length||d.pick===null){$('#warning').textContent='请完成两步选择后再提交。';return}
 const a=checked({...spec,mode:run.mode,group:run.group,pick:d.pick,set:d.set,at:Date.now(),sec:Math.round(d.elapsed/1000),help:d.help,sure:d.sure,note:d.note});
 records.push(a);cache=null;run.draft=null;
 if(a.p==='train'){run.feedback=true;step()}else advance();
}


const validPage=cmd=>typeof cmd==='string'&&(
 ['home','train','library','history','errors','about','resume','strategy'].includes(cmd)||
 (cmd.startsWith('report:')&&/^[0-9-]+$/.test(cmd.slice(7)))||
 (cmd.startsWith('lesson:')&&bookIds().includes(cmd.slice(7)))||
 (cmd.startsWith('method:')&&keys.includes(cmd.slice(7))));
function remember(cmd,replace=false){
 if(!validPage(cmd))return;
 try{
  const url=cmd==='strategy'?'#strategy':location.hash==='#strategy'?location.pathname+location.search:undefined;
  if(replace||window.history.state===cmd)window.history.replaceState(cmd,'',url);
  else window.history.pushState(cmd,'',url);
 }catch{/* Embedded file viewers may not allow the History API. */}
}
function showRoute(cmd){
 if(!validPage(cmd))return home();
 const [op,k]=cmd.split(':');
 if(op==='resume'&&pending){run=pending;return step()}
 if(op==='report')return showReport(groupRows(k));
 if(op==='strategy')return showStrategy();
 if(op==='lesson')return lesson(k);
 if(op==='method')return page(col(`<h1>${titles[k]}</h1><p>${packs[k].intro}</p><div class="stack">${lessons[k].map((_,i)=>lessonCard(k+'-'+i)).join('')}</div>${actions(button('完整专项学习','path:'+k),button('全部方法','library'))}`),'library');
 return ({train:training,errors:errorBook,history:showHistory,about,library,home}[op]||home)();
}
function printReport(){
 const closed=[...document.querySelectorAll('main details:not([open])')];
 closed.forEach(d=>d.open=true);
 window.addEventListener('afterprint',()=>closed.forEach(d=>d.open=false),{once:true});
 window.print();
}
function navigate(cmd){
 const [op,k,x,y]=cmd.split(':');
 if(op==='warm')return warm(Number(k));
 if(op==='begin')return begin(k,x);
 if(op==='finish'&&heldGroup()===k){
  if(!confirm('提前结束后无法继续这一轮，未提交的草稿会丢弃。只复盘已经提交的题目，确定结束吗？'))return;
  pending=run=null;persist();remember('report:'+k);return showReport(groupRows(k));
 }
 if(op==='advance')return advance();
 if(op==='taught'){run.taught=true;return step()}
 if(op==='understood'){run.rules.push(run.items[run.i].k);return step()}
 if(op==='export')return downloadBackup();
 if(op==='import')return $('#upload').click();
 if(op==='print')return printReport();
 if(op==='share')return showShare(groupRows(currentReport));
 if(op==='star'){
  const star=!readEntry(k).star;saveEntry(k,{star});
  $(`[data-go="star:${k}"]`).textContent=star?'★ 已收藏':'☆ 收藏';return;
 }
 if(op==='schedule')return schedule(k,Number(x),Number(y));
 if(op==='unschedule'){delete reminders[k];persist();return training()}
 if(op==='backup'){$('#backups').focus();$('#backups').scrollIntoView();return}
 if(op==='clear'){
  if(confirm('清空此浏览器内的全部答卷、进度、方法笔记与复测安排？此操作无法撤销。需要保留时请先导出备份。')){
   try{
    if(localStorage.getItem(storeKey)!==lastRaw){
     saved=false;notice='其他页面已更改记录，本次未清空。请先备份本页，再刷新核对。';
    }else{
     localStorage.removeItem(storeKey);
     install({records:[],book:{},reminders:{},pending:null});
     lastRaw=null;blocked=false;saved=true;notice='已清空此处记录。';
    }
   }catch{saved=false;notice='本地存储不可用，本次未清空。请先导出本页备份。'}
   showHistory();
  }return;
 }
 capture();run=null;
 if(op==='retry'){const a=records[Number(k)];return begin('retry',a.k,a)}
 if(op==='due'){const [key,l]=k.split('-');level=Number(l);return setup('retest',key)}
 if(op==='drill')return setup('practice',k,6+Number(x));
 if(Object.hasOwn(modes,op))return setup(op,k);
 remember(cmd);showRoute(cmd);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)navigate(b.dataset.go)});
document.addEventListener('submit',e=>{
 e.preventDefault();const form=e.target;
 if(form.id==='quiz'){
  const id=form.dataset.id;saveEntry(id,{quiz:Number(new FormData(form).get('pick'))});
  $('#quizResult').innerHTML=quizResult(id);return;
 }
 submit(form);
});
document.addEventListener('input',e=>{if(e.target.form?.id==='answer')capture()});
document.addEventListener('visibilitychange',capture);
window.addEventListener('pagehide',capture);
window.addEventListener('popstate',e=>{capture();run=null;showRoute(e.state)});
window.addEventListener('storage',e=>{
 if(e.key===storeKey||e.key===null){saved=false;storageWarning()}
});
load();const firstRoute=location.hash==='#strategy'?'strategy':'home';remember(firstRoute,true);showRoute(firstRoute);
