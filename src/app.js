
const $=s=>document.querySelector(s),main=$('#main'),storeKey='thinklab:1',online=location.protocol.startsWith('http');
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1;
let records=[],saved=true,protectedCopy=false,run=null,route='home',level=1,notice='',clock=0,draft=null;
try{const raw=localStorage.getItem(storeKey);if(raw)records=mergeRecords([],JSON.parse(raw))}catch{saved=false;protectedCopy=true}
function persist(){if(protectedCopy)return;try{localStorage.setItem(storeKey,JSON.stringify(backup()));saved=true}catch{saved=false}}
function backup(){return {format:'thinklab-1',records}}
const button=(text,cmd,cls='')=>`<button type="button" class="${cls}" data-go="${cmd}">${text}</button>`;
const actions=(...items)=>`<div class="actions">${items.join('')}</div>`;
const badge=t=>`<span class="pill">${t}</span>`;
const list=arr=>`<ol>${arr.map(x=>`<li>${x}</li>`).join('')}</ol>`;
const count=arr=>`${arr.filter(a=>grade(a).ok).length} / ${arr.length}`;
const time=a=>new Date(a.at).toLocaleString('zh-CN',{hour12:false});
const metric=(label,n)=>`<div><small>${label}</small><b>${n}</b></div>`;
const col=h=>`<div class="col">${h}</div>`;
const icon=k=>`<span class="symbol ${k}"><svg width="29" height="29" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({choice:'<path d="M4 7l2 2 4-5M14 7h12M4 16l2 2 4-5M14 16h12M4 23h6m4 0h12"/>',planning:'<path d="M4 4v22h23M9 8h9m-9 7h5m4 0h8m-11 7h10" stroke-width="2.6"/>',evidence:'<circle cx="13" cy="13" r="9"/><path d="m20 20 7 7M9 15v-3m4 3V8m4 7v-5"/>'})[k]}</svg></span>`;
const table=(cols,rows)=>`<div class="table" tabindex="0" role="region" aria-label="数据表，可横向滚动"><table><thead><tr>${cols.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function page(html,active=route){
 $('#nav').innerHTML=[['home','测评'],['train','训练'],['library','方法库'],['history','我的记录']].map(([id,t])=>button(t,id,id===active?'active':'')).join('');
 $('#nav .active')?.setAttribute('aria-current','page');
 $('#download').href=online?'./index.html':location.href.split('#')[0];
 $('#download').textContent=online?'↓ 离线版':'↓ 保存副本';
 $('#persist').textContent=saved?'记录只保存在此浏览器，可在「我的记录」中备份。':'本地存储不可用或读取失败，请及时导出本次记录。';
 main.innerHTML=(notice?`<p class="note" role="status">${notice}</p>`:'')+html;notice='';
 window.scrollTo(0,0);main.focus({preventScroll:true});
}
function cards(mode){
 const text={path:'开始专项',practice:'选择训练',method:'学习方法'};
 return `<div class="grid">${keys.map(k=>`<button class="card" data-go="${mode}:${k}">${icon(k)}<h3>${titles[k]}</h3><span class="muted">${mode==='method'?packs[k].skill:packs[k].problem}</span><span class="end">${text[mode]} →</span></button>`).join('')}</div>`;
}
function daily(){
 const d=dailySpec(),done=records.some(a=>a.p==='daily'&&a.seed===d.seed);
 return `<div class="strip spread"><div><b>每日挑战　${question(d).name}</b><br><small>${day()} · ${titles[d.k]} · 进阶 · ${done?'已完成，再做会标为重复题':'每天一道，各设备按本地日期出题'}</small></div>${button(done?'再试一次':'挑战今日题','daily:all')}</div>`;
}
function home(){
 page(`<section class="hero"><div><div class="kicker">思维实验室　/　个人自测与练习</div><h1>资料都给你，<br>你会怎么解决？</h1><p class="lead">从日常选择、计划和数据判断中，找出容易出错的步骤。学一个方法，再换一道题试试。</p>${actions(button('开始综合测评　→','survey:all','primary'),button('选一项练习','jump'))}<p class="fine" style="margin-top:12px">6 道题 · 不限时 · 免注册 · 可离线</p></div>
 <aside class="demo"><div class="spread"><span class="kicker">热身题　/　不计入记录</span>${badge('任务规划')}</div><h2>两组人同时准备一场展览</h2><p>挂画要 30 分钟，布展台要 20 分钟。两组都结束后，还要一起验收 10 分钟。</p>
 <div class="lines" aria-hidden="true"><b>甲组</b><div class="track"><span class="a">挂画 30</span><span class="c">验收 10</span></div><b>乙组</b><div class="track"><span class="b">展台 20</span></div></div>
 <b>如果布展台快了 8 分钟，最早多久完成？</b><div class="row" style="margin-top:12px">${[32,40,52].map(n=>button(n+' 分钟','warm:'+n)).join('')}</div><div id="warm" aria-live="polite"></div></aside></section>
 <div class="spread" id="paths" tabindex="-1"><h2>从一个熟悉的困扰开始</h2><small>每项含初测、方法示范、练习和复测</small></div>${cards('path')}${daily()}`);
}
function method(k){
 const p=packs[k];
 return `<div class="panel">${icon(k)}<div class="kicker">${titles[k]}　/　方法卡</div><h2>${p.skill}</h2>${list(p.lesson)}<div class="result"><b>看一个例子</b><p>${p.example}</p></div><h3>再学一点</h3><p>${p.study}</p><h3>带到生活里</h3><p>${p.field}</p></div>`;
}
function setup(mode,k){
 const survey=mode==='survey',path=mode==='path',free=mode==='practice',dailyMode=mode==='daily';
 const info=survey?'三项各做两题。先独立完成，最后一起看解法和优先练习建议。':path?'规则确认 → 2 道独立初测 → 学方法 → 2 道带提示练习 → 2 道无提示复测。':free?'自由选题，遇到困难可以查看提示。练习和独立测评分开记录。':dailyMode?'每天一道固定的进阶题。答完就能看到解法。':'在两个场景里独立完成。尽量选择与初测相同的难度，便于比较。';
 page(col(`<div class="kicker">${modes[mode]}　/　开始前</div><h1>${survey?'看看自己在哪一步容易出错':titles[dailyMode?dailySpec().k:k]}</h1><p>${info}</p><div class="panel"><h3>可以随时查看题面资料、用纸笔和计算器</h3><p>想了解自己的独立表现，请自己作答。时间只作参考。选项题支持键盘操作。</p>
 ${survey?keys.map(x=>`<p><b>${titles[x]}</b>　${packs[x].intro}</p>`).join(''):`<p>${packs[dailyMode?dailySpec().k:k].intro}</p>`}
 ${dailyMode?'':`<label>难度　<select id="level">${levels.slice(1).map((t,i)=>`<option value="${i+1}" ${level===i+1?'selected':''}>${t}</option>`).join('')}</select></label><p class="fine">难度越高，需要同时考虑的条件、依赖或比较因素越多。不同专项之间不能直接比较。</p>`}
 ${free?`<label>场景　<select id="variant"><option value="-1">随机场景</option>${Array.from({length:8},(_,v)=>`<option value="${v}">${packs[k].make(123,1,v).name}</option>`).join('')}</select></label>`:''}
 ${actions(button('开始作答','begin:'+mode+':'+k,'primary'),button('返回首页','home'))}</div><p class="fine">每次提交后保存单题记录。刷新或离开会结束本轮，已提交记录仍可查看。样题用于自我练习，不能据此判断智力或职业适合度。</p>`),free?'train':'home');
}
function begin(mode,k){
 level=Number($('#level')?.value||2);
 let v=Number($('#variant')?.value??0);if(v<0)v=seed()%8;
 run={mode,items:sequence(mode,k,level,seed(),v),i:0,answers:[],rules:new Set(),taught:false,group:Date.now()+'-'+seed(),feedback:false};
 draft=null;step();
}
function frame(title,h){
 const a=run.items[run.i];
 page(col(`<div class="spread"><span class="kicker">${modes[run.mode]}　/　${titles[a.k]}　/　${levels[a.l]}</span>${button('结束本轮','home','link')}</div>
 <progress aria-label="已提交题数" max="${run.items.length}" value="${run.answers.length}"></progress><h1>${title}</h1>${h}`),run.mode==='practice'?'train':'home');
}
function opt(name,i,label,check=false,selected=false){
 return `<label class="opt"><input type="${check?'checkbox':'radio'}" name="${name}" value="${i}" ${selected?'checked':''} ${check?'':'required'}><span>${label}</span></label>`;
}
function reference(k){
 const notes={
  choice:'“最多”和“不超过”都包含写出的上限。每单固定费只收一次。按件报价时，总费用等于实际数量乘单价，再加每单固定费。题目未列出的条件视为相同。',
  planning:'每项工作都有独立人员和设备。没有前置条件的工作能同时开始。有多个前置条件时，必须等它们全部完成。缩短某项工作只改变它本身的耗时。',
  evidence:'一类任务的总用时等于数量乘该类平均用时。总体平均用时等于各类总用时之和除以总数量。单变量对照要求目标条件不同，其余列出的设置相同。'
 };
 return '<details><summary>随时查阅基础知识 · 不影响计分</summary><p>'+notes[k]+'</p></details>';
}
function step(){
 if(run.i>=run.items.length){const arr=run.answers;run=null;route='history';return showReport(arr)}
 const a=run.items[run.i],p=packs[a.k],q=question(a);
 if(!run.rules.has(a.k)&&['survey','path'].includes(run.mode)){
  const t=p.rule;
  return frame('先确认一条基础规则',`<div class="panel"><p class="muted">这一步不计分。读懂规则后再进入正式题目。</p><form id="rule"><fieldset><legend>${t.ask}</legend>${t.options.map((x,i)=>opt('pick',i,x)).join('')}</fieldset><div id="rulemsg" aria-live="polite"></div><button class="primary">核对规则</button></form></div>`);
 }
 if(a.p==='train'&&!run.taught){
  return frame('看看刚才的两道题',`<p>初测完整答对 ${count(run.answers)} 题。展开题目可核对你的选择与解法。</p>${run.answers.map(review).join('')}${method(a.k)}${actions(button('用这个方法练两题 →','taught','primary'))}`);
 }
 if(!draft){draft={help:false};clock=Date.now()}
 const canHint=['train','free'].includes(a.p);
 frame(q.name,`<p>${badge(phases[a.p])}　${run.i+1} / ${run.items.length}</p><div class="panel"><p>${q.brief}</p>${table(q.cols,q.rows)}${reference(a.k)}
 <form id="answer">${q.feasible?`<fieldset><legend>① 勾选所有满足硬性要求的方案（多选）</legend><div class="row">${q.options.map((o,i)=>opt('set',i,o.label,true)).join('')}</div></fieldset>`:''}
 <fieldset><legend>${q.feasible?'② ':''}${q.ask}</legend>${q.options.map((o,i)=>opt('pick',i,o.label)).join('')}</fieldset>
 <label class="opt"><input type="checkbox" name="sure">我对这次回答有把握（选填，便于复盘）</label>
 ${canHint?`<details id="hint"><summary>查看提示（会标记为使用过帮助）</summary><p>${q.hint}</p></details>`:''}
 <p id="warning" class="bad" role="alert"></p><button class="primary">提交本题</button></form></div><p class="fine">${q.feasible?'可行集合和最终选择均正确才算完整答对。':''}${['base','post'].includes(a.p)?'本组全部答完后一起看解法。':'提交后可查看解法。'}</p>`);
 if($('#hint'))$('#hint').ontoggle=()=>{if(draft&&$('#hint')?.open)draft.help=true};
}

function advance(){run.i++;run.feedback=false;draft=null;step()}
function submit(form){
 const data=new FormData(form),pick=Number(data.get('pick')),spec=run.items[run.i],q=question(spec);
 if(form.id==='rule'){
  const t=packs[spec.k].rule,ok=pick===t.correct;
  $('#rulemsg').innerHTML=`<div class="${ok?'result':'note'}">${ok?'理解正确。':'再看一次规则。'}${t.explain}</div>`;
  if(ok){form.querySelector('fieldset').disabled=true;form.querySelector('button').remove();form.insertAdjacentHTML('beforeend',button('进入本组题目 →','understood','primary'))}
  return;
 }
 if(run.feedback||!data.has('pick'))return;
 const set=data.getAll('set').map(Number);
 if(q.feasible&&!set.length){$('#warning').textContent='请先勾选你认为可行的方案。';return}
 const at=Date.now(),a=checked({...spec,mode:run.mode,group:run.group,pick,set,at,sec:Math.max(0,Math.round((at-clock)/1000)),help:draft.help||!!$('#hint')?.open,sure:data.has('sure')});
 records.push(a);run.answers.push(a);persist();
 if(a.p==='train'){
  run.feedback=true;
  frame(grade(a).ok?'这题答对了':'看看哪里可以调整',review(a,0,true)+actions(button(run.i===3?'开始无提示复测 →':'继续练习 →','advance','primary')));
 }else advance();
}
function review(a,i,open=false){
 const {q,ok,choiceOK,filterOK}=grade(a),names=ids=>ids.map(j=>q.options[j].label).join('、')||'无';
 const result=ok?'答对':choiceOK?'最终选择正确，筛选有误':'待复盘';
 const earlier=records.some(b=>b.at<a.at&&b.k===a.k&&b.l===a.l&&b.v===a.v&&b.seed===a.seed);
 const diff=q.feasible?`<p>你勾选了 ${names(a.set)}。完整可行集合为 ${names(q.feasible)}。</p>${filterOK?'':`<p class="bad">漏选 ${names(q.feasible.filter(j=>!a.set.includes(j)))}　·　误选 ${names(a.set.filter(j=>!q.feasible.includes(j)))}</p>`}`:'';
 return `<details ${open?'open':''}><summary><span class="${ok?'good':'bad'}">${result}</span>　${q.name}　<small>${phases[a.p]}${a.help?' · 用过提示':''}${earlier?' · 重复题':''}</small></summary>
 <p class="fine">${time(a)} · ${levels[a.l]} · 页面停留 ${a.sec} 秒${a.sure?' · 作答时有把握':''}</p><p>${q.brief}</p>${table(q.cols,q.rows)}<b>${q.ask}</b>${diff}
 <p>你的选择为「${q.options[a.pick].label}」。${q.options[a.pick].why}</p>
 <div class="result"><b>参考答案　${q.options[q.correct].label}</b><p>${q.explain}</p></div><p><b>练习建议　</b>${!filterOK?'先给每个被排除的方案标出一条违反的条件，再回头检查边界值。':q.tip}</p>
 <details><summary>逐个比较选项</summary>${list(q.options.map(o=>`<b>${o.label}</b>　${o.why}`))}</details></details>`;
}
function advice(arr,k){
 const independent=arr.filter(a=>a.p==='post'),sample=independent.length?independent:arr;
 const misses=sample.filter(a=>!grade(a).ok),p=packs[k];
 if(!misses.length)return `<p>这组${independent.length?'复测':''}题全部答对。可以隔天再做一次，或在现实中试用这个方法。</p><p>${p.field}</p>`;
 const a=misses.find(a=>a.sure)||misses[0],{q,filterOK,choiceOK}=grade(a);
 let focus=q.focus,tip=q.tip;
 if(!filterOK){focus='核对可行方案';tip='画一张候选方案与限制条件的对照表。每个被排除的方案都写一条具体原因，检查刚好达到边界的选项。'}
 return `<p><b>建议先练「${focus}」</b></p><p>在「${q.name}」中，${!filterOK?(choiceOK?'你选对了最终方案，但可行集合有出入。':'你标出的可行集合与题面要求有出入。'):`你选了「${q.options[a.pick].label}」。${q.options[a.pick].why}`}${a.sure?'你当时勾选了有把握，值得优先回看。':''}</p><p>${tip}</p>`;
}
function priorities(arr){
 if(arr[0].mode!=='survey'||arr.length<6)return '';
 const ranked=keys.map(k=>{
  const misses=arr.filter(a=>a.k===k&&!grade(a).ok);
  return {k,n:misses.length,sure:misses.filter(a=>a.sure).length};
 }).sort((a,b)=>b.n-a.n||b.sure-a.sure);
 const first=ranked[0];
 if(!first.n)return '<div class="result"><b>本轮六题全部答对</b><p>当前没有明显需要优先练习的题型。可以提高难度，或换一天独立复测。</p></div>';
 const tied=ranked.filter(x=>x.n===first.n&&x.sure===first.sure);
 return '<div class="result"><b>接下来，先练一项</b><p>'+tied.map(x=>titles[x.k]).join('、')+'各有 '+first.n+' 道没有完整答对，其中有把握的错题为 '+first.sure+' 道。按本轮错题数优先安排，同分时先看有把握的错题。'+(tied.length>1?'这几项并列，选最贴近日常需要的一项。':'')+'</p>'+actions(...tied.map(x=>button('练习'+titles[x.k],'path:'+x.k,'primary')))+'</div>';
}
function showReport(arr){
 if(!arr.length)return home();
 const head=arr[0],high=arr.filter(a=>a.sure&&!grade(a).ok).length;
 const groups=keys.filter(k=>arr.some(a=>a.k===k)).map(k=>{
  const items=arr.filter(a=>a.k===k),p=packs[k];
  const scores=Object.keys(phases).map(phase=>{
   const set=items.filter(a=>a.p===phase);
   return set.length?metric(phases[phase]+'答对',count(set)):'';
  }).join('');
  return `<section class="panel"><div class="spread"><h2>${titles[k]}</h2>${badge(levels[items[0].l])}</div><div class="metrics">${scores}</div>
   ${k==='choice'?`<p class="muted">本组共 ${items.length} 题，其中可行集合正确 ${items.filter(a=>grade(a).filterOK).length} 题，最终选择正确 ${items.filter(a=>grade(a).choiceOK).length} 题。</p>`:''}
   <div class="result">${advice(items,k)}</div><h3>逐题核对</h3>${items.map((a,i)=>review(a,i,arr.length===1)).join('')}
   <div class="note"><b>可以学什么　·　${p.skill}</b><p>${p.study}</p></div>
   ${actions(button('看方法和例子','method:'+k,'primary'),button(head.mode==='survey'?'进入专项学习':'继续练习',head.mode==='survey'?'path:'+k:'practice:'+k),button('换题复测','retest:'+k))}</section>`;
 }).join('');
 page(col(`<div class="kicker">${modes[head.mode]}　/　${time(head)}</div><h1>本轮复盘</h1>
 <p>共提交 ${arr.length} 题，${arr.filter(a=>a.help).length} 题查看过提示。${high?`其中 ${high} 题有把握但没有完整答对，可以先看这些题。`:''}</p>
 <p class="muted">初测和复测分别计数。题量较少，题目也有差异，一次变化不能说明能力已经改变。建议隔天在同一难度下再试。</p>${priorities(arr)}${groups}
 ${actions(button('保存或打印报告','print'),button('查看全部记录','history'),button('返回首页','home'))}`),'history');
}
function showHistory(){
 const grouped=new Map();
 for(const a of records){if(!grouped.has(a.group))grouped.set(a.group,[]);grouped.get(a.group).push(a)}
 const l=level;
 function key(a){return [a.k,a.l,a.seed,a.v].join('/')}
 const seen=new Set(),seenBefore=new Set();
 for(const a of records){const id=key(a);if(seen.has(id))seenBefore.add(a);seen.add(id)}
 const summary=keys.map(k=>{
  const rows=records.filter(a=>a.k===k&&a.l===l&&!a.help&&['base','post'].includes(a.p));
  const eligible=rows.filter(a=>!seenBefore.has(a));
  const phasesFor=p=>eligible.filter(a=>a.p===p);
  return [titles[k],...['base','post'].map(p=>phasesFor(p).length?count(phasesFor(p)):'—'),eligible.filter(a=>a.sure&&!grade(a).ok).length];
 });
 const changes=keys.map(k=>{
  const points=[];
  for(const arr of grouped.values())for(const phase of ['base','post']){
   const slice=arr.filter(a=>a.k===k&&a.l===l&&a.p===phase&&!a.help&&!seenBefore.has(a));
   if(slice.length===2)points.push([time(slice[0]),phases[phase],count(slice)]);
  }
  return points.length?'<details><summary>'+titles[k]+' · '+points.length+' 组</summary>'+table(['日期','阶段','答对 / 提交'],points.slice(-10).reverse())+'</details>':'';
 }).join('');
 const sessions=[...grouped].reverse().map(([id,arr])=>{
  const a=arr[0],end=arr.at(-1);
  return `<div class="strip spread"><div><b>${modes[a.mode]} · ${a.mode==='survey'?'三项':titles[a.k]} · ${levels[a.l]}</b><br><small>${time(end)}　已提交 ${arr.length} 题</small></div>${button('看报告','report:'+id)}</div>`;
 }).join('');
 page(col(`<div class="kicker">个人记录　/　当前浏览器</div><h1>我的练习记录</h1><p>只在相同难度、相同专项内比较。换设备或从在线版切到离线版时，用备份迁移记录。</p>
 <div class="panel"><div class="spread"><h2>独立完成情况</h2><select aria-label="查看难度" id="historyLevel">${levels.slice(1).map((t,i)=>`<option value="${i+1}" ${level===i+1?'selected':''}>${t}</option>`).join('')}</select></div>${table(['专项','初测答对 / 提交','复测答对 / 提交','有把握但答错'],summary)}<p class="fine">仅统计初测和复测中首次见到的题。练习、挑战和完全相同的重复题仍可在下方逐轮回看。横线表示暂无记录。</p></div>
 ${changes?'<div class="panel"><h2>同难度的历次表现</h2><p class="fine">每项最近十组，按时间倒序。只列两题均独立提交的完整组。</p>'+changes+'</div>':''}
 ${actions(button('导出 JSON 备份','export','primary'),button('合并导入','import'),button('清空此处记录','clear','danger'))}
 <h2 style="margin-top:30px">每轮报告</h2>${sessions||'<p class="empty">还没有记录。完成一道题后，就可以在这里查看。</p>'}`));
}
function navigate(cmd){
 const [op,k,x]=cmd.split(':');
 if(op==='warm'){const n=Number(k);$('#warm').innerHTML=`<p style="margin-top:12px"><b>${n===40?'答对了。':'再看两组的结束时间。'}</b>展台在第 12 分钟完成，仍要等挂画到第 30 分钟。加上验收，还是 40 分钟。</p>`;return}
 if(op==='jump'){$('#paths').focus();$('#paths').scrollIntoView();return}
 if(op==='begin')return begin(k,x);
 if(op==='advance')return advance();
 if(op==='taught'){run.taught=true;return step()}
 if(op==='understood'){run.rules.add(run.items[run.i].k);return step()}
 if(run&&!confirm('结束本轮并离开？已提交的题目可在「我的记录」中回看。'))return;
 run=null;draft=null;
 if(Object.hasOwn(modes,op))return setup(op,k);
 if(op==='report'){const arr=records.filter(a=>a.group===k);if(arr.length)level=arr[0].l;return showReport(arr)}
 if(op==='print'){
  const closed=[...document.querySelectorAll('main details:not([open])')];closed.forEach(d=>d.open=true);
  window.addEventListener('afterprint',()=>closed.forEach(d=>d.open=false),{once:true});window.print();return;
 }
 if(op==='export'){
  const url=URL.createObjectURL(new Blob([JSON.stringify(backup(),null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='ThinkLab-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);return;
 }
 if(op==='import')return $('#upload').click();
 if(op==='clear'){
  if(confirm('清空当前浏览器中本应用的全部练习记录？此操作无法撤销，建议先导出备份。')){
   records=[];protectedCopy=false;persist();notice=saved?'已清空。':'未能更新本地存储，请检查浏览器设置。';showHistory()
  }return;
 }
 route=op;
 if(op==='home')return home();
 if(op==='history')return showHistory();
 if(op==='train')return page(`<div class="kicker">按需练习</div><h1>今天想练什么？</h1><p>选一个场景，只做一道。遇到困难可展开提示，系统会单独标记。</p>${cards('practice')}${daily()}<h2>隔一段时间，再独立做两题</h2><p>选与初测相同的难度，看看能否在另一个场景里用上学过的方法。</p>${actions(...keys.map(t=>button(titles[t]+'复测','retest:'+t)))}`);
 if(op==='library')return page(`<div class="kicker">可带走的方法</div><h1>思维方法库</h1><p>每张方法卡都有操作步骤、一个例子和可以在生活中尝试的练习。</p>${cards('method')}`);
 if(op==='method')return page(col(method(k)+actions(button('做一道练习','practice:'+k,'primary'),button('完整专项学习','path:'+k),button('返回方法库','library'))),'library');
 if(op==='about')return page(col(`<h1>评分、数据与使用边界</h1><div class="panel"><h3>解题所需的条件都在题面里</h3><p>可回看资料、打草稿和用计算器。规则确认只用于熟悉题意。综合测评和专项初测各题独立作答，练习允许提示，复测换场景。不同场景的难度尚未经过人群校准。</p><h3>分数如何计算</h3><p>每题由题目规则算出参考解。决策题需要同时选对可行集合与最优项。其他题比较所选答案。报告中的建议取自具体错题，优先复盘有把握但答错的题。用时包含离开页面的时间，不参与评分。</p><p>题型重复会带来熟悉效应。报告仅描述这些题的表现，不提供智商、排名、职业预测或心理诊断。这里的题目和方法卡为自学示例。</p><h3>记录由你保管</h3><p>应用不设账户、统计脚本或答题上传接口。网站托管方仍可收到一般访问请求。答题记录保存在当前浏览器的本地存储，包含题目参数、选择、用时、时间戳、把握和提示使用情况。共享电脑的其他使用者也可能看到。</p><p>清除站点数据、隐私窗口关闭或移动离线文件可能使记录不可用。请定期导出 JSON。备份是可读的明文，导入会合并并去重。下载的程序本身不带个人答案。</p><h3>离线使用</h3><p>在线时点顶部“离线版”，保存后双击 HTML 即可。支持安装的浏览器也可以从菜单安装或添加到主屏幕。首次访问须先加载完成。各入口的记录可能分开保存。</p></div>${actions(button('管理记录','history'),button('返回首页','home'))}`));
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)navigate(b.dataset.go)});
document.addEventListener('submit',e=>{e.preventDefault();if(run)submit(e.target)});
document.addEventListener('change',e=>{if(e.target.id==='historyLevel'){level=Number(e.target.value);showHistory()}});
$('#upload').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>10*1024*1024)throw Error('size');
  const n=records.length;records=mergeRecords(records,JSON.parse(await file.text()));persist();
  notice=`已合并，新增 ${records.length-n} 条。`+(saved?'':'当前无法持久保存，请导出备份。');
 }catch{notice='未能导入，原记录未变。请使用本版本导出的完整 JSON 文件，最多 10 MB、15000 条。'}
 e.target.value='';route='history';showHistory();
};
home();
