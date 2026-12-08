const $=selector=>document.querySelector(selector),main=$('#main');
const labIndex=new Map(labs.map((lab,index)=>[lab.id,index]));
const routeFor=id=>'strategy/'+id;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(text,go,cls='')=>'<button type="button" class="'+cls+'" data-go="'+go+'">'+text+'</button>';
const actions=(...items)=>'<div class="actions">'+items.join('')+'</div>';
const badge=text=>'<span class="pill">'+esc(text)+'</span>';
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1;
const marks={
 dilemma:'M3 9h22m-5-5 5 5-5 5M27 21H5m5-5-5 5 5 5',
 nash:'M4 4h22v22H4zM15 4v22M4 15h22m-9 5 2 2 4-4',
 price:'M4 4v22h22M8 9l7 7 4-3 7 7m-6 0h6v-6',
 align:'M12 10H8a5 5 0 0 0 0 10h4m6-10h4a5 5 0 0 1 0 10h-4m-8-5h10',
 entry:'M4 13h5v5H4zM21 4h5v5h-5zM21 21h5v5h-5zM9 15h6V7h6m-6 8v8h6',
 contest:'M14 4a11 11 0 1 0 12 12H14zM18 3v9h9a11 11 0 0 0-9-9z',
 auction:'M4 25h14m-2-10 9 9M10 7l4-4 9 9-4 4zM7 10l3-3 9 9-3 3z',
 repeat:'M5 13a10 10 0 0 1 17-5l3 3m0-6v6h-6M25 17a10 10 0 0 1-17 5l-3-3m0 6v-6h6',
 public:'M15 4v22M4 15h22M7 7h5v5H7zM18 18h5v5h-5zM18 7h5v5h-5zM7 18h5v5H7z'
};
const concepts={
 dilemma:['固定对方的动作，分别看合作和背弃谁更有利。再比较双方各自选择后得到的结果，与双方都合作的收益。','对双方都好的结果，并不意味着任何一方都愿意在该结果上留下。'],
 nash:['逐格固定对方的行动，检查自己单独改选会不会严格增益。两个人都不能获益的格子，就是纯策略纳什均衡。','可能有零个、一个或多个纯策略均衡。收益打平不算能通过改选获益。'],
 price:['固定对方的每个动作，分别比较自己的两种收益。在每一列都更高是严格占优，在所有列都不低且至少一列更高是弱占优。','一列有优势，不代表任何时候都该这样选。'],
 align:['给对方可能采取的每个动作分配概率，算出你的各个动作的期望收益。挑期望值最高的动作。','这是对给定信念的最佳回应，不代表对方也在对你做最佳回应。'],
 entry:['从对方最后一个决策点开始，圈出对方按自身收益会选的动作，再往回比较自己一开始的选项。','对方放话要应战，不等于进场后对方仍有动力兑现。'],
 contest:['找一个随机比例，让对手针对你的两种回应能压到的期望收益相同，从而在本题的零和矩阵里提高保底。','连续几轮都选一样并不违反随机策略。有限轮样本也不等于理论期望。'],
 auction:['赢标后付第二高价。对照对方出价高于、低于或等于你的估值时，分别判断该赢还是该输。','只对题设的私人估值二价规则成立。赢了付自己报的价时，激励不同。'],
 repeat:['分别写出合作和一次背弃的收益序列，把未来第 t 轮的收益乘以折现因子 δ 的 t 次方，再比总和。','给定对方会长期惩罚才能做这项计算。惩罚本身能否被兑现，需要另外检查。'],
 public:['先看自己出钱能拿回多少，再看所有受益者加起来拿回多少。用同一笔新增贡献分别算个人和集体净收益。','个人不出钱可能更划算，即使有人出钱对全体有利。受益者人数和分摊规则会影响结果。']
};
const routeTabs=[['home','首页'],['strategy','博弈实验'],['concepts','概念手册'],['history','实验记录']];
const icon=id=>'<span class="symbol '+id+'"><svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+marks[id]+'"/></svg></span>';
function table(cols,rows,label,decorate=()=>({})){
 return '<div class="table" tabindex="0" role="region" aria-label="'+esc(label)+'"><table><thead><tr>'+
  cols.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(([row,...values],i)=>'<tr><th scope="row">'+esc(row)+'</th>'+values.map((c,j)=>{
   const {changed,tag,tone}=decorate(i,j,c);
   return '<td'+(changed?' data-changed="true" aria-label="'+esc(c+'，收益变动'+(tag?'，'+tag:''))+'"':'')+
    (tone?' data-equilibrium="'+tone+'"':'')+'>'+esc(c)+
    (tag?'<span class="cell-tag">'+tag+'</span>':'')+'</td>';
  }).join('')+'</tr>').join('')+
  '</tbody></table></div>';
}
function page(html,active='home'){
 $('#nav').innerHTML=routeTabs.map(([id,text])=>button(text,id,id===active?'active':'')).join('');
 $('#nav .active')?.setAttribute('aria-current','page');
 main.innerHTML=html;
 window.scrollTo(0,0);
 main.focus({preventScroll:true});
}

const store='thinklab.game-theory.v2',maxRecent=20;
let saved=true;
const count=n=>Number.isSafeInteger(n)&&n>=0;
const stats=readStats();
function readStats(){
 const local={topics:Object.fromEntries(labs.map(lab=>[lab.id,{done:0,correct:0}])),recent:[]};
 try{
  const record=JSON.parse(localStorage.getItem(store));
  for(const lab of labs){
   const item=record?.topics?.[lab.id];
   if(count(item?.done)&&count(item?.correct)&&item.correct<=item.done)local.topics[lab.id]={done:item.done,correct:item.correct};
  }
  if(Array.isArray(record?.recent))local.recent=record.recent.slice(0,maxRecent).filter(item=>{
   const i=labIndex.get(item?.id);
   if(i===undefined||!count(item.seed)||item.seed>0xffffffff||!count(item.pick)||!count(item.at)||item.at>8.64e15||typeof item.ok!=='boolean')return false;
   const {min,max}=labs[i];
   return Number.isInteger(item.value)&&item.value>=min&&item.value<=max&&item.pick<experiment(i,item.seed,item.value).options.length;
  });
 }catch{saved=false;}
 return local;
}
function storageStatus(){
 $('#persist').textContent=saved?'实验记录仅保存在此浏览器。':'浏览器未能保存，本次记录仅在当前页面保留。';
}
function recordAttempt(lab,attempt){
 const {round,pick}=attempt,ok=round.winners.includes(pick),total=stats.topics[lab.id];
 total.done++;
 total.correct+=Number(ok);
 stats.recent.unshift({id:lab.id,seed:attempt.seed,value:round.value,pick,ok,at:Date.now()});
 stats.recent.length=Math.min(stats.recent.length,maxRecent);
 try{localStorage.setItem(store,JSON.stringify(stats));saved=true;}catch{saved=false;}
 storageStatus();
}

function dailySpec(){
 const now=new Date(),day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
 return {lab:labs[(day%labs.length+labs.length)%labs.length],seed:(Math.imul(day,0x9e3779b1)>>>0)||1,
  date:[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')};
}
const demoSpec={seed:2,value:0},demoRound=experiment(labIndex.get('dilemma'),demoSpec.seed,demoSpec.value),demo=demoRound.matrix;
function home(){
 const daily=dailySpec();
 page('<section class="hero"><div><div class="kicker">博弈论　 /　 策略实验室</div><h1>对手也会算，<br>你会怎么选？</h1>'+
  '<p class="lead">先选策略，再改一条规则，看看双方的选择会不会变。</p>'+
  actions(button('试一局囚徒困境 →','intro','primary'),button('看概念手册','concepts'))+
  '<p class="fine hero-fine">'+labs.length+' 个实验 · 可反复试验 · 支持离线</p></div>'+
  '<aside class="demo"><div class="spread"><span class="kicker">热身 · 不计入记录</span>'+badge('囚徒困境')+
  '</div><h2>对方合作，你怎么选？</h2><p>只看自己的分。每格是（你的分，对方的分）。</p>'+
  table(demoRound.table[0],demoRound.table.slice(1),'囚徒困境收益矩阵，先你的分，再对方的分')+
  '<div class="row demo-actions">'+
  demoRound.table[0].slice(1).map((label,i)=>'<button type="button" data-warm="'+i+'" aria-pressed="false">'+esc(label)+'</button>').join('')+
  '</div><div id="warm" aria-live="polite"></div></aside></section>'+
  '<div class="spread"><h2>想试哪种博弈？</h2><small>读规则 → 选策略 → 改一个条件再试</small></div>'+
  '<section class="grid" aria-label="全部博弈实验">'+labs.map(lab=>button(
   '<span class="cardtop">'+icon(lab.id)+'<b aria-hidden="true">↗</b></span><strong>'+esc(lab.concept)+'</strong><span class="muted">'+esc(lab.title)+'</span><span class="end">'+esc(lab.skill)+'</span>',
   routeFor(lab.id),'card')).join('')+'</section>'+
  '<div class="strip spread"><div><b>今日博弈　'+esc(daily.lab.concept)+'</b><br><small>'+daily.date+' · '+esc(daily.lab.title)+' · 按本地日期换题</small></div>'+
  button('试试今日博弈 →','daily')+'</div>'+
  '<section class="how"><h2>一局博弈怎么拆？</h2><div class="grid">'+
  '<div><b>01　先看谁能选什么</b><p>是同时选择还是轮流行动？先动的人和后动的人各知道什么？</p></div>'+
  '<div><b>02　比较每一步的收益</b><p>把对方动作先固定住，看你单独改选值不值，也替对方比较一遍。</p></div>'+
  '<div><b>03　只改一个条件再试</b><p>把成本、对手概率或未来权重往另一边调，找出策略发生变化的临界点。</p></div></div></section>');
}
function warm(i){
 const best=demo[1][0][0],cooperate=demo[0][0][0];
 main.querySelectorAll('[data-warm]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
 $('#warm').innerHTML='<p><b>'+(i===1?'只看自己的分，不合作更高。':'如果只看自己的分，还有一个更高的选项。')+
  '</b> 对方合作时，你不合作得 '+best+' 分，合作得 '+cooperate+' 分。如果换成对方来选呢？</p>'+
  button('换到对方视角 →','intro-from-demo','link');
}

const rounds=new Map();
let activeLab=labs[0].id;
function newRound(lab,spec){
 const s=spec?.seed??seed(),attempt={seed:s,round:experiment(labIndex.get(lab.id),s,spec?.value),pick:null};
 rounds.set(lab.id,attempt);
 return attempt;
}
function compareCells(q,baseline,reveal){
 const has=(round,i,j)=>round?.equilibria?.some(([r,c])=>i===r&&j===c);
 return (i,j,value)=>{
  const before=baseline?.table?.[i+1]?.[j+1];
  const changed=before!==undefined&&value!==before;
  if(!reveal||!q.equilibria)return {changed};
  if(has(q,i,j)){
   const isNew=baseline?.equilibria&&!has(baseline,i,j);
   return {changed,tag:isNew?'新增均衡':'均衡',tone:isNew?'new':'stable'};
  }
  return has(baseline,i,j)?{changed,tag:'不再是均衡',tone:'lost'}:{changed};
 };
}
function guideText(round,step){
 const keep=round.matrix[0][0][step];
 const change=step===0?round.matrix[1][0][0]:round.matrix[0][1][1];
 return (step===0?'你':'对方')+'继续合作得 '+keep+' 分，改成不合作得 '+change+' 分。'+
  (change>keep?'按题设，改选能多拿分。':change===keep?'两边一样，改选也不会多拿分。':'按题设，继续合作更划算。');
}
function showStrategy(lab){
 activeLab=lab.id;
 const index=labIndex.get(lab.id),attempt=rounds.get(lab.id)||newRound(lab,lab.id==='dilemma'?demoSpec:undefined);
 const guided=attempt.guide!==undefined;
 page('<div class="workhead'+(guided?' guided-head':'')+'"><div class="spread"><span class="kicker">博弈实验　/　'+esc(lab.concept)+'</span>'+
   button('全部实验','home','link')+'</div><h1>'+esc(lab.title)+'</h1><p>'+esc(lab.skill)+'</p></div>'+
  '<div class="workspace'+(guided?' guided-workspace':'')+'"><section class="panel material"><div class="spread material-heading"><h2>博弈规则</h2>'+badge(lab.concept)+'</div>'+
  '<div class="lab-picker"><label for="strategy-topic">选择实验</label> <select id="strategy-topic">'+labs.map(l=>
   '<option value="'+l.id+'" '+(l.id===lab.id?'selected':'')+'>'+esc(l.concept)+'</option>').join('')+'</select></div>'+
  '<div id="strategy-material"></div><p class="fine" id="matrix-status" role="status" hidden></p><div class="parameter"><div class="spread"><label for="parameter">'+esc(lab.param)+'</label>'+
  '<output for="parameter" id="value"></output></div><input type="range" id="parameter" min="'+lab.min+'" max="'+lab.max+'" value="'+attempt.round.value+'">'+
  '<small>拖动滑块只改这一项，其余条件保持不变。</small></div><p class="fine" id="seed"></p></section>'+
  '<section class="panel strategy-panel"><div id="guided-steps" hidden></div><form id="strategy-answer"><div class="spread"><b>你的判断</b><span class="fine" id="stat"></span></div>'+
  '<fieldset id="strategy-choices" tabindex="-1"></fieldset><button class="primary" type="submit">提交判断 →</button></form>'+
  '<div id="result" class="result" hidden tabindex="-1"><b id="verdict" role="status"></b>'+
  '<p><strong id="feedback-label">推荐策略</strong> <span id="strategy"></span></p><p id="outcome"></p>'+
  '<div class="row feedback-actions"><button type="button" class="link" id="show-matrix">看矩阵标注</button>'+
  '<button type="button" class="link" id="tune">调一条规则，再试 →</button></div>'+
  '<details class="reference" id="theory"><summary>详尽解答 · 看每一步怎么算</summary><ol id="steps"></ol></details></div>'+
  actions('<button id="new" type="button">换一组条件</button>','<button id="retry" type="button">同条件重试</button>')+
  '<p class="fine strategy-fine">这些是按题设推演的模拟，不是对现实对手的预测。</p></section></div>','strategy');
 const form=$('#strategy-answer');
 const redraw=()=>{
  const q=attempt.round,submitted=attempt.pick!==null;
  const training=guided&&attempt.guide<2,decorate=compareCells(q,attempt.baseline,submitted);
  $('.workspace').dataset.guiding=String(training);
  $('#value').textContent=q.value+' '+lab.unit;
  $('#parameter').setAttribute('aria-valuetext',q.value+' '+lab.unit);
  $('#seed').textContent='本轮编号：'+attempt.seed;
  const setting=guided?'两人同时选合作或不合作。每格依次是（你的分，对方的分）。':q.setting;
  $('#strategy-material').innerHTML='<p>'+esc(setting)+'</p>'+(q.table?table(q.table[0],q.table.slice(1),'本局收益表',decorate):'');
  const changed=$('#strategy-material').querySelectorAll('[data-changed]').length;
  const matrixStatus=$('#matrix-status');
  matrixStatus.textContent=[changed?'浅金色标出 '+changed+' 个收益变动的格子。':'',submitted&&q.equilibria?'带标签的格子标出均衡及其变化。':''].filter(Boolean).join(' ');
  matrixStatus.hidden=!matrixStatus.textContent;
  const guide=$('#guided-steps');
  form.hidden=training;
  guide.hidden=!training;
  if(training){
   guide.innerHTML='<p class="kicker">先判断单方面改选　'+(attempt.guide+1)+' / 2</p>'+
    '<h2 id="guide-prompt" tabindex="-1">'+(attempt.guide===0?'对方继续合作，你会改成不合作吗？':'你继续合作，对方会改成不合作吗？')+'</h2>'+
    '<div class="row guided-options"><button type="button" data-guide-pick="1" aria-pressed="'+(attempt.guidePick===1)+'">会改</button>'+
    '<button type="button" data-guide-pick="0" aria-pressed="'+(attempt.guidePick===0)+'">不会改</button></div>'+
    (attempt.guidePick!==null?'<div class="guide-feedback"><p id="guide-feedback" tabindex="-1">'+esc(guideText(q,attempt.guide))+'</p>'+
     '<button class="primary" type="button" id="guide-next">'+(attempt.guide===0?'换到对方视角 →':'把两个判断合起来 →')+'</button></div>':'');
  }
  $('#strategy-choices').innerHTML='<legend>'+esc(guided?'哪些结果下，两边都不能靠改选多拿分？':q.prompt)+'</legend>'+
   (guided?'<p class="fine">把这个方法也用在其他格子上。只改自己的动作也不能多拿分，双方都满足时，这一格就是纳什均衡。</p>':'')+q.options.map((label,i)=>
   '<label class="opt"><input type="radio" required name="strategy-pick" value="'+i+'" '+(attempt.pick===i?'checked':'')+'><span>'+esc(label)+'</span></label>').join('');
  const {done,correct}=stats.topics[lab.id];
  $('#stat').textContent=done?'本专题 '+correct+' / '+done+' 次符合题设':'';
  $('#theory').open=false;
  $('#result').hidden=!submitted;
  $('#retry').disabled=!submitted;
  form.querySelector('button[type=submit]').disabled=submitted;
  $('#strategy-choices').disabled=submitted;
  if(!submitted)return;
  const ok=q.winners.includes(attempt.pick);
  $('#verdict').textContent=ok?'这个选择符合题设':'再看看两种做法的差别';
  $('#verdict').className=ok?'good':'bad';
  $('#feedback-label').textContent=q.equilibria?'均衡判断':'推荐策略';
  $('#show-matrix').hidden=!q.equilibria;
  $('#strategy').textContent=q.strategy;
  $('#outcome').textContent=q.observe(attempt.pick);
  $('#steps').innerHTML=q.proof.map(line=>'<li>'+esc(line)+'</li>').join('');
 };
 $('#guided-steps').onclick=e=>{
  const option=e.target.closest('[data-guide-pick]');
  if(option){
   attempt.guidePick=Number(option.dataset.guidePick);
   redraw();
   $('#guide-feedback').focus();
  }else if(e.target.closest('#guide-next')){
   attempt.guide++;
   attempt.guidePick=null;
   redraw();
   $(attempt.guide<2?'#guide-prompt':'#strategy-choices').focus();
  }
 };
 $('#strategy-topic').onchange=e=>{go(routeFor(e.target.value));$('#strategy-topic').focus();};
 $('#parameter').oninput=e=>{
  if(attempt.pick!==null||!attempt.baseline)attempt.baseline=attempt.round;
  attempt.round=experiment(index,attempt.seed,Number(e.currentTarget.value));
  attempt.pick=null;
  attempt.guidePick=null;
  redraw();
 };
 function focusInView(target){
  const el=$(target);
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'center'});
 }
 $('#tune').onclick=()=>focusInView('#parameter');
 $('#show-matrix').onclick=()=>focusInView('#strategy-material .table');
 $('#new').onclick=()=>{newRound(lab);showStrategy(lab);};
 $('#retry').onclick=()=>{attempt.pick=null;redraw();form.querySelector('input').focus();};
 form.onsubmit=e=>{
  e.preventDefault();
  if(attempt.pick!==null)return;
  const value=new FormData(form).get('strategy-pick');
  if(value===null)return;
  attempt.pick=Number(value);
  recordAttempt(lab,attempt);
  redraw();
  $('#result').focus();
 };
 redraw();
}
function showConcepts(){
 page('<div class="col"><div class="kicker">博弈论　/　概念手册</div><h1>先搞懂一条规则，再用一局验证</h1>'+
  '<p>先分清参与者、能选的动作、行动顺序和每种组合的收益。各个实验只改一个关键参数，让你看清是哪条规则改变了结论。</p>'+
  labs.map(({id,concept,title})=>'<section class="panel" id="concept-'+id+'"><div class="spread"><h2>'+esc(concept)+'</h2>'+badge(title)+
   '</div><p><b>怎么判断　</b>'+esc(concepts[id][0])+'</p><p class="muted"><b>容易混淆　</b>'+esc(concepts[id][1])+
   '</p>'+button('到实验里试试 →',routeFor(id),'link')+'</section>').join('')+'</div>','concepts');
}
function metric(label,value){return '<div><b>'+esc(value)+'</b><small>'+esc(label)+'</small></div>';}
function showHistory(){
 const totals=Object.values(stats.topics).reduce((a,b)=>({done:a.done+b.done,correct:a.correct+b.correct,topics:a.topics+Number(b.done>0)}),{done:0,correct:0,topics:0});
 const latest=stats.recent.map((item,i)=>{
  const index=labIndex.get(item.id),lab=labs[index],q=experiment(index,item.seed,item.value);
  return '<div class="lineitem"><div><b>'+esc(lab.concept)+'</b>　<span class="'+(item.ok?'good':'bad')+'">'+(item.ok?'符合题设':'可再推演')+
   '</span><p>你选：'+esc(q.options[item.pick])+'</p><small>'+esc(new Date(item.at).toLocaleString('zh-CN',{hour12:false}))+
   ' · '+esc(lab.param)+' '+item.value+' '+esc(lab.unit)+'</small></div>'+button('同条件再试','replay/'+i,'link')+'</div>';
 }).join('');
 page('<div class="col"><div class="kicker">博弈论　/　实验记录</div><h1>回看你走过的策略</h1>'+
  '<p>重试也记一次。这些次数只反映你在题设下的选择，不代表你对博弈论的整体掌握。</p>'+
  '<div class="metrics">'+metric('提交次数',totals.done)+metric('符合题设',totals.correct)+metric('已试主题',totals.topics+' / '+labs.length)+'</div>'+
  '<section class="panel"><div class="spread"><h2>最近实验</h2><small>最多保留 '+maxRecent+' 次，可按原条件再试</small></div>'+
  (latest||'<p class="muted">还没有实验记录。首页示例不记入记录，提交一局正式实验后再来看。</p>'+
   button('开始第一局 →',routeFor(labs[0].id),'primary'))+'</section>'+
  '<section class="panel"><h2>按主题查看</h2>'+table(['博弈主题','提交次数','符合题设'],labs.map(({id,concept})=>
   [concept,stats.topics[id].done,stats.topics[id].correct]),'各个博弈主题的提交与结果汇总')+'</section></div>','history');
}
function about(){
 page('<div class="col"><div class="kicker">ThinkLab　/　使用说明</div><h1>怎样做一局博弈实验？</h1><section class="panel">'+
  '<h2>先选策略，再看为什么</h2><p>读清规则和收益，再提交你的选择。先看直接策略和模拟结果，需要时展开详尽解答。改滑块仅改变一个条件；换一组条件则会重抽场景和参数。</p>'+
  '<h2>稳定不等于最好</h2><p>博弈结论依赖题设。均衡只说明没有参与者想单方面改选，不能说明结局对所有人最好，也不表示真实对手一定照做。</p>'+
  '<h2>记录与隐私</h2><p>练习、判分和记录都在浏览器内完成。没有账号或答题上传。实验记录只保存在当前浏览器和地址，下载 HTML 不会带走记录，清理站点数据会使这部分记录消失。</p>'+
  '<h2>离线使用</h2><p>保存右上角的单文件版并用浏览器打开，即可断网练习。在支持安装的浏览器中，联网缓存完成后也可安装网页应用。</p></section>'+
  actions(button('回首页','home'),button('去做一局 →','strategy','primary'))+'</div>');
}

function renderRoute(){
 const [section,id]=location.hash.slice(1).split('/');
 if(section==='strategy')return showStrategy(labs[labIndex.get(id)??labIndex.get(activeLab)]);
 if(section==='concepts')return showConcepts();
 if(section==='history')return showHistory();
 if(section==='about')return about();
 home();
}
function go(route){
 const url=new URL(location.href);
 url.hash=route==='home'?'':route;
 if(url.href!==location.href){
  try{history.pushState(null,'',url);}catch{location.hash=url.hash;}
 }
 renderRoute();
}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip')){e.preventDefault();main.focus();return;}
 const demoButton=e.target.closest('[data-warm]');
 if(demoButton)return warm(Number(demoButton.dataset.warm));
 const cmd=e.target.closest('[data-go]')?.dataset.go;
 if(!cmd)return;
 if(cmd==='intro'||cmd==='intro-from-demo'){
  const attempt=newRound(labs[labIndex.get('dilemma')],demoSpec);
  attempt.guide=cmd==='intro-from-demo'?1:0;
  attempt.guidePick=null;
  return go(routeFor('dilemma'));
 }
 if(cmd==='daily'){
  const spec=dailySpec();
  newRound(spec.lab,spec);
  return go(routeFor(spec.lab.id));
 }
 if(cmd.startsWith('replay/')){
  const item=stats.recent[Number(cmd.slice(7))];
  if(!item)return;
  newRound(labs[labIndex.get(item.id)],item);
  return go(routeFor(item.id));
 }
 go(cmd);
});
window.addEventListener('hashchange',renderRoute);
const online=/^https?:$/.test(location.protocol);
$('#download').href=online?'./index.html':location.href.split('#')[0];
$('#download').textContent=online?'↓ 离线版':'↓ 保存副本';
storageStatus();
renderRoute();
