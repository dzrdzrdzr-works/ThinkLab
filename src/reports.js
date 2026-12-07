const recordId=a=>records.indexOf(a);
const groupRows=id=>records.filter(a=>a.group===id);
const pct=(x,n)=>n?Math.round(100*x/n):0;
function scoreBar(label,right,total){
 return `<div class="score"><span>${label}</span><span class="bar" aria-hidden="true"><i style="width:${pct(right,total)}%"></i></span><b>${total?right+' / '+total:'未测'}</b></div>`;
}
function checkpointOf(a,q){
 if(a.ver===2)return q.check;
 if(!q.feasible)return null;
 return {ask:'哪些方案满足全部限制？',options:q.options.map(x=>x.label),correct:q.feasible,explain:'逐行核对要求，再比较所有可行方案。',skill:'筛选可行方案',tip:'把上下限单独写出来，检查刚好达到边界的选项。'};
}
function finding(a){
 const {q,filterOK,choiceOK}=grade(a),c=checkpointOf(a,q);
 if(!filterOK)return {name:c.skill,tip:c.tip,reason:choiceOK?'最终答案正确，但中间判断有出入。':'两步都有出入，先回看中间判断。'};
 if(a.k==='choice'&&!choiceOK)return {name:'核对最终报价',tip:'只在刚才勾选的合格方案中比较。把每个方案的总费用写在旁边，再选最低的一项。',reason:'合格方案都找对了。你选了「'+q.options[a.pick].label+'」。'+q.options[a.pick].why};
 return {name:q.focus,tip:q.tip,reason:choiceOK?'这题完整答对。':(c?'中间判断正确。':'')+`你选了「${q.options[a.pick].label}」。${q.options[a.pick].why}`};
}
function review(a,open=false,buttons=true){
 const {q,ok,choiceOK,filterOK}=grade(a),c=checkpointOf(a,q),f=finding(a);
 const status=ok?'完整答对':choiceOK?'中间有误':filterOK&&c?'结论有误':'待复盘';
 const labels=ids=>ids.map(i=>c.options[i]).join('、');
 const diff=c?`<h3>${filterOK?'✓':'需核对'}　${c.ask}</h3><p>你的判断为「${labels(a.set)}」。${filterOK?'':'参考判断为「'+labels(c.correct)+'」。'}</p>
 ${!filterOK&&c.multi?`<p class="bad">漏选 ${labels(c.correct.filter(i=>!a.set.includes(i)))||'无'}　·　多选 ${labels(a.set.filter(i=>!c.correct.includes(i)))||'无'}</p>`:''}<p>${c.explain}</p>`:'';
 return `<details class="review" ${open?'open':''}><summary><span class="${ok?'good':'bad'}">${status}</span>　${q.name}　<small>${phases[a.p]}${a.help?' · 用过提示':''}${stats().duplicate.has(a)?' · 重复题':''}${a.ver!==2?' · 旧版':''}</small></summary>
 <p class="fine">${time(a)} · ${levels[a.l]} · 记录用时 ${a.sec} 秒${a.sure?' · 作答时有把握':''}</p>
 <p>${q.brief}</p>${table(q.cols,q.rows)}${a.note?`<div class="note personal"><b>当时的笔记</b><p class="wraptext">${esc(a.note)}</p></div>`:''}
 ${diff}<h3>${choiceOK?'✓':'需核对'}　${q.ask}</h3><p>你选了「${q.options[a.pick].label}」。${q.options[a.pick].why}</p>
 <div class="result"><b>参考答案　${q.options[q.correct].label}</b><p>${q.explain}</p></div><p><b>下一步　</b>${f.tip}</p>
 <details><summary>逐个比较最终选项</summary>${list(q.options.map(o=>`<b>${o.label}</b>　${o.why}`))}</details>
 ${buttons?actions(button('同考点换题','retry:'+recordId(a)),button('学这个方法','lesson:'+studyId(a))):''}</details>`;
}
function advice(arr){
 const list=nextStudy(arr),hasPost=arr.some(a=>a.p==='post');
 if(!list.length){
  return `<div class="result"><h3>${hasPost?'本轮已提交的复测题都答对了':'这些题都答对了'}</h3><p>下一步可以隔几天换题再试，或把方法用到身边的一件事上。仅凭这一轮还不能判断是否稳定掌握。</p>${button('选一节实践课','lesson:'+lessonId(arr.at(-1)))}</div>`;
 }
 const {source:a,errors,id}=list[0],f=finding(a),c=lessonFor(id);
 return `<div class="result"><div class="kicker">${hasPost?'根据复测':'根据本轮'}　/　下一步建议</div><h2>先练「${c.title}」</h2>
 <p>有 ${errors.length} 道题值得用这个方法再试一次。在「${question(a).name}」中，${f.reason}${a.sure?'这题你原来有把握，适合优先核对。':''}</p>
 <p><b>下次可以这样做　</b>${f.tip}</p>
 <p class="muted">对应知识　${c.subject}。这是一项可尝试的练习，单次结果不足以判断长期能力。</p>
 ${actions(button('看示范与自检 →','lesson:'+id,'primary'),button('换数据再试','retry:'+recordId(a)))}</div>`;
}
function schedulePanel(k,l){
 const r=openReviews(records,reminders).find(x=>x.k===k&&x.l===l);
 return `<div class="schedule"><h3>约一次同难度复测</h3><p class="fine">到期后打开「训练」，独立做完一组两道新题。只在应用内提醒。</p>
 <div class="row">${[1,3,7].map(n=>button(n+' 天后',`schedule:${k}:${l}:${n}`)).join('')}</div>
 <p id="due-${k}" class="good" role="status">${r?'已安排在 '+day(new Date(r.due))+'。':''}</p></div>`;
}
function showReport(arr){
 if(!arr.length)return home();
 const head=arr[0],legacy=head.ver!==2;
 if(head.group===heldGroup())return showHistory();
 const groups=keys.filter(k=>arr.some(a=>a.k===k)).map(k=>{
  const items=arr.filter(a=>a.k===k),stages=groupBy(items,a=>a.p);
  const scores=[...stages].map(([p,part])=>{
   const mid=part.filter(a=>a.ver===2||k==='choice');
   return `<section class="scores"><b>${phases[p]}</b>${mid.length?scoreBar('中间判断',mid.filter(a=>grade(a).filterOK).length,mid.length):''}
    ${scoreBar('最终答案',part.filter(a=>grade(a).choiceOK).length,part.length)}
    ${scoreBar('完整答对',part.filter(a=>grade(a).ok).length,part.length)}</section>`;
  }).join('');
  return `<section class="panel"><div class="spread"><h2>${titles[k]}</h2>${badge(levels[items[0].l])}</div><div class="stageGrid">${scores}</div>
   <h3>逐题核对</h3>${items.map(a=>review(a,arr.length===1)).join('')}
   ${actions(button('看两种方法','method:'+k),button('专项学习','path:'+k),button('立即复测','retest:'+k))}
   ${schedulePanel(k,items[0].l)}</section>`;
 }).join('');
 currentReport=head.group;level=head.l;
 const high=arr.filter(a=>a.sure&&!grade(a).ok).length;
 page(col(`<div class="kicker">${modes[head.mode]}　/　${time(head)}</div><h1>本轮复盘</h1>
 <p>已提交 ${arr.length} 题，${arr.filter(a=>a.help).length} 题查看过提示。${high?`有 ${high} 题作答时有把握，但没有完整答对。`:''}</p>
 ${legacy?'<p class="note">这份旧版报告沿用当时的判分规则。旧题不计入新版独立统计。</p>':''}
 ${advice(arr)}
 <p class="muted">点开每道题可以核对原始选择和解法。不同阶段题量少、题目有差异，请分开看。</p>${groups}
 ${actions(button('生成匿名成绩卡','share','primary'),button('打印详细报告','print'),button('全部记录','history'))}
 <p class="fine">详细报告包含个人笔记。匿名卡只保留汇总，由你决定是否保存和分享。</p>`),'history');
}
function trend(rows,k,l){
 const items=rows.filter(a=>a.k===k&&a.l===l);
 const groups=[...groupBy(items,a=>a.group+'-'+a.p).values()].filter(g=>new Set(g.map(a=>a.v%2)).size===2);
 const chart=groups.slice(-10);
 if(!chart.length)return '<p class="muted">同难度独立完成两个不同考点后，这里会显示每组的结果。</p>';
 const bars=chart.map((g,i)=>{
  const n=g.filter(a=>grade(a).ok).length;
  return `<div class="column"><b>${n}/2</b><div><i class="${g[0].p}" style="height:${50*n}%"></i></div><small>${i+1}</small></div>`;
 }).join('');
 return `<div class="chart" aria-hidden="true">${bars}</div><small>最近 ${chart.length} 组，左早右晚。绿色为初测，蓝色为复测。每组两题，纵轴为完整答对数。</small>
 <details><summary>查看日期与分步结果</summary>${table(['组','日期','阶段','中间正确','最终正确','完整答对'],chart.map((g,i)=>[i+1,time(g[0]),phases[g[0].p],g.filter(a=>grade(a).filterOK).length,g.filter(a=>grade(a).choiceOK).length,count(g)]))}</details>`;
}
function profile(k,l){
 const {fresh,byTopic}=stats();
 const rows=fresh.filter(a=>a.k===k);
 const byLevel=levels.slice(1).map((name,i)=>{
  const part=rows.filter(x=>x.l===i+1);
  return [name,...['base','post'].map(p=>{const g=part.filter(x=>x.p===p);return g.length?count(g):'—'})];
 });
 const topic=lessons[k].map((c,i)=>{
  const arr=byTopic.get(k+'-'+i+'-'+l)||[];
  if(!arr.length)return `<div class="lineitem"><span>${c.title} · 暂无独立记录</span>${button('看方法','lesson:'+k+'-'+i,'link')}</div>`;
  const misses=arr.filter(a=>!grade(a).ok),different=new Set(misses.map(x=>question(x).name)).size;
  const observed=misses.length?`在 ${different} 个场景中有 ${misses.length} 题未完整答对。${different<2?'目前只有一个出错场景，可再换题核对。':'可以对照这几题，检查是否反复漏掉同一步。'}`:'目前这些题都完整答对了。';
  return `<section class="scores"><h3>${c.title}</h3>${scoreBar('中间判断',arr.filter(a=>grade(a).filterOK).length,arr.length)}${scoreBar('最终答案',arr.filter(a=>grade(a).choiceOK).length,arr.length)}
  <p>${observed}</p>${actions(button('看对应方法','lesson:'+k+'-'+i),misses.length?button('核对最近错题','report:'+misses.at(-1).group):'')}</section>`;
 }).join('');
 return `<h3>${titles[k]} · 各难度完整答对数</h3>${table(['难度','初测答对 / 提交','复测答对 / 提交'],byLevel)}
 <h3>${levels[l]} · 分步表现</h3>${topic}<h3>${levels[l]} · 历次表现</h3>${trend(fresh,k,l)}${actions(button('独立复测','retest:'+k),button('专项学习','path:'+k))}`;
}
let historyKey='choice';
function studyPlan(fresh,l){
 const picks=studyHistory(fresh,l);
 const measured=fresh.some(a=>a.l===l);
 if(!picks.length)return `<section class="panel"><h2>${levels[l]} · 下一步学什么</h2>
  <p>${measured?'各考点最近一次独立作答都完整答对了。隔几天再试，或选一种方法用到实际问题中。':'还没有这个难度的独立记录。完成一次快速测评后，这里会根据具体失误推荐小课。'}</p>
  ${measured?button('去方法库','library'):button('开始快速测评','quick:all')}</section>`;
 return `<section class="panel"><h2>${levels[l]} · 下一步学什么</h2>
 <p class="fine">每个考点看最近 5 道同难度独立新题。只看最近一次仍有出错的考点，优先列出在不同场景重复遇到的问题，最多推荐两节课。</p>
 ${picks.map(({id,source,scenes,errors,total})=>`<div class="scores"><h3>${lessonFor(id).title}</h3>
 <p>在「${lessonFor(lessonId(source)).title}」的最近 ${total} 题中，有 ${errors} 题建议练这个方法。${scenes>1?'涉及 '+scenes+' 个不同场景。':'目前只在一个场景中看到，建议换题核对。'}</p>
 <p>最近一次是「${question(source).name}」。${finding(source).tip}</p>
 ${actions(button('学这个方法 →','lesson:'+id,'primary'),button('回看依据','report:'+source.group),button('同难度复测','retest:'+source.k))}</div>`).join('')}</section>`;
}
function showHistory(){
 const {fresh,mistakes}=stats();
 const grouped=[...groupBy(records,a=>a.group)].reverse();
 const summary=keys.map(k=>{
  const arr=fresh.filter(a=>a.k===k&&a.l===level);
  return [titles[k],...['base','post'].map(p=>{const g=arr.filter(a=>a.p===p);return g.length?count(g):'—'}),arr.length?arr.filter(a=>a.sure&&!grade(a).ok).length:'—'];
 });
 page(col(`<div class="kicker">个人记录　/　当前浏览器</div><h1>我的练习记录</h1>
 <div class="metrics">${metric('累计作答',records.length)}${metric('独立统计题数',fresh.length)}${metric('已实践的方法',bookIds().filter(id=>readEntry(id).done).length+' / 12')}</div>
 ${actions(button('错题本 · '+mistakes.length,'errors'),button('学习与实践','library'),button('备份与迁移','backup','link'))}
 ${heldGroup()&&pending.i?`<section class="note"><b>本轮还有题目未完成</b><p>这轮已提交的题目已暂存。独立作答期间，暂不显示本轮的答案、错题和统计。</p>${actions(button('继续作答','resume','primary'),button('提前结束并看已答部分','finish:'+heldGroup()))}</section>`:''}
 <div class="panel"><div class="spread"><h2>独立完成情况</h2>${levelSelect('historyLevel')}</div>${table(['专项','初测答对 / 提交','复测答对 / 提交','有把握但出错'],summary)}
 <p class="fine">只统计新版初测和复测中首次见到且未用提示的题。练习、旧题与重复题可以在下方回看。横线代表暂无记录。难度跨专项不可直接比较。</p></div>
 ${studyPlan(fresh,level)}
 <div class="panel"><div class="spread"><h2>按考点看变化</h2><select id="historyKey" aria-label="选择专项">${keys.map(k=>`<option value="${k}" ${historyKey===k?'selected':''}>${titles[k]}</option>`).join('')}</select></div><div id="profile">${profile(historyKey,level)}</div></div>
 <section id="backups" class="panel" tabindex="-1"><h2>备份与迁移</h2><p>备份含答题、草稿、复测安排和私人笔记。请妥善保管明文文件。兼容旧版备份。合并时保留本机正在进行的一轮，方法笔记与安排按更新时间取新。</p>
 ${actions(button('导出 JSON 备份','export','primary'),button('合并导入','import'),button('清空此处记录','clear','danger'))}</section>
 <h2 style="margin-top:30px">每轮报告</h2><div id="sessions"></div>`),'history');
 $('#historyLevel').onchange=e=>{level=Number(e.target.value);showHistory();$('#historyLevel').focus()};
 $('#historyKey').onchange=e=>{historyKey=e.target.value;$('#profile').innerHTML=profile(historyKey,level)};
 let n=15;
 function render(){
  $('#sessions').innerHTML=grouped.slice(0,n).map(([id,arr])=>{
   const a=arr[0];
   if(id===heldGroup())return `<div class="strip spread">本轮进行中 · 已提交 ${arr.length} 题${button('继续作答','resume')}</div>`;
   return `<div class="strip spread"><div><b>${modes[a.mode]} · ${['survey','quick'].includes(a.mode)?'多项':titles[a.k]} · ${levels[a.l]}</b><br><small>${time(arr.at(-1))} · 已提交 ${arr.length} 题${a.ver!==2?' · 旧版':''}</small></div>${button('看报告','report:'+id)}</div>`;
  }).join('')+(grouped.length>n?'<button id="more">再看 15 轮</button>':'')+(grouped.length?'':'<p>还没有答题记录。</p>');
  if($('#more'))$('#more').onclick=()=>{n+=15;render()};
 }
 render();
}
