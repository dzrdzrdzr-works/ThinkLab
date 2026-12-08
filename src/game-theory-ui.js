const strategyKey='thinklab.game-theory.v1';
let strategyStats={done:0,correct:0},strategyTopic=0,strategySeed=0,strategyRound, strategyPick=null;
try {
 const saved=JSON.parse(localStorage.getItem(strategyKey));
 if(saved&&Number.isInteger(saved.done)&&Number.isInteger(saved.correct))strategyStats=saved;
} catch {}
function renderStrategy(){
 if(!strategySeed)strategySeed=seed();
 const lab=labs[strategyTopic];
 strategyRound ||= experiment(strategyTopic,strategySeed);
 const round=strategyRound;
 page(`<div class="workhead"><div class="spread"><span class="kicker">训练　/　博弈论实验</span>${button('返回训练','train','link')}</div>
 <h1>${esc(lab.title)}</h1><p>${esc(lab.skill)}</p></div>
 <div class="workspace"><section class="panel material"><div class="spread"><h2>题目资料</h2>${badge('可重复实验')}</div>
 <label>选择实验　<select id="strategy-topic">${labs.map((course,i)=>`<option value="${i}" ${i===strategyTopic?'selected':''}>${esc(course.title)}</option>`).join('')}</select></label>
 <div id="strategy-material"></div>
 <label for="parameter">${esc(lab.param)}： <output for="parameter" id="value"></output></label>
 <input type="range" id="parameter" min="${lab.min}" max="${lab.max}" value="${round.value}">
 <small>改一个条件后可重新作答，其他条件保持不变。</small>
 <p class="fine" id="seed">本轮编号：${strategySeed}</p>
 ${lab.link?`<p class="fine"><a target="_blank" rel="noopener noreferrer" href="${esc(lab.link[1])}">${esc(lab.link[0])}</a></p>`:''}
 </section><section class="panel"><form id="strategy-answer">
 <div class="spread"><b>你的策略</b><span class="fine" id="stat"></span></div>
 <fieldset id="strategy-choices"></fieldset><button class="primary" type="submit">提交本题 →</button></form>
 <div id="result" class="result" hidden><b id="verdict" role="status"></b><p id="strategy"></p><p id="outcome"></p>
 <details class="reference" id="theory"><summary>详尽解答：看每一步怎么算</summary><ol id="steps"></ol></details></div>
 <div class="actions"><button id="new" type="button">换一组条件</button><button id="retry" type="button">同条件重试</button></div>
 <p class="fine">参与者和数值为教学模拟；实验次数不计入原版测评成绩。</p></section></div>`,'strategy');
 const form=$('#strategy-answer');
 const redraw=()=>{
  const q=strategyRound;
  $('#value').textContent=q.value+' '+lab.unit;
  $('#strategy-material').innerHTML=`<p>${esc(q.setting)}</p>${q.table?table(q.table[0],q.table.slice(1)):''}`;
  $('#strategy-choices').innerHTML=`<legend><span class="num">1</span>${esc(q.prompt)}</legend>${q.options.map((label,i)=>opt('strategy-pick',i,label,false,strategyPick===i)).join('')}`;
  $('#stat').textContent=strategyStats.done?'已练 '+strategyStats.done+' 次 · 选对 '+strategyStats.correct+' 次':'';
  $('#theory').open=false;
  $('#result').hidden=strategyPick===null;
  form.querySelector('button[type=submit]').disabled=strategyPick!==null;
  $('#strategy-choices').disabled=strategyPick!==null;
  if(strategyPick===null)return;
  $('#verdict').textContent=q.winners.includes(strategyPick)?'你选到了可取的策略':'换一种做法会更好';
  $('#strategy').textContent=q.strategy;
  $('#outcome').textContent=q.observe(strategyPick);
  $('#steps').innerHTML=q.proof.map(line=>`<li>${esc(line)}</li>`).join('');
 };
 $('#strategy-topic').onchange=e=>{strategyTopic=Number(e.target.value);strategySeed=seed();strategyRound=null;strategyPick=null;renderStrategy();$('#strategy-topic').focus();};
 $('#parameter').oninput=e=>{strategyRound=experiment(strategyTopic,strategySeed,Number(e.currentTarget.value));strategyPick=null;redraw();};
 $('#new').onclick=()=>{strategySeed=seed();strategyRound=null;strategyPick=null;renderStrategy();$('#new').focus();};
 $('#retry').onclick=()=>{strategyPick=null;redraw();form.querySelector('input').focus();};
 form.onsubmit=e=>{
  e.preventDefault();e.stopPropagation();
  if(strategyPick!==null)return;
  const value=new FormData(form).get('strategy-pick');
  if(value===null)return;
  strategyPick=Number(value);
  strategyStats.done++; strategyStats.correct+=Number(strategyRound.winners.includes(strategyPick));
  try{localStorage.setItem(strategyKey,JSON.stringify(strategyStats));}catch{}
  redraw();$('#result').tabIndex=-1;$('#result').focus();
 };
 redraw();
}
return renderStrategy;
