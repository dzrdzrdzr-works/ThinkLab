const $=s=>document.querySelector(s),main=$('#main'),online=/^https?:$/.test(location.protocol);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(text,cmd,cls='')=>`<button type="button" class="${cls}" data-go="${cmd}">${text}</button>`;
const actions=(...a)=>`<div class="actions">${a.join('')}</div>`;
const badge=t=>`<span class="pill">${t}</span>`;
const list=a=>`<ol>${a.map(x=>`<li>${x}</li>`).join('')}</ol>`;
const col=h=>`<div class="col">${h}</div>`;
const time=a=>new Date(a.at).toLocaleString('zh-CN',{hour12:false});
const metric=(label,n)=>`<div><small>${label}</small><b>${n}</b></div>`;
const count=arr=>`${arr.filter(a=>grade(a).ok).length} / ${arr.length}`;
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1;
const marks={
 choice:'M4 7l2 2 4-5M14 7h12M4 16l2 2 4-5M14 16h12M4 23h6m4 0h12',
 planning:'M4 4v22h23M9 8h9m-9 7h5m4 0h8m-11 7h10',
 evidence:'M22 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0M20 20l7 7M9 15v-3m4 3V8m4 7v-5',
 logic:'M4 6h7v6H4zM19 18h7v6h-7zM11 9h11v6m-3-3 3 3 3-3M7 16v6h8m-3-3 3 3-3 3',
 risk:'M14 4a11 11 0 1 0 12 12H14zM18 3v9h9a11 11 0 0 0-9-9z',
 search:'M4 4h8v13H4zM16 4h10v6H16zM16 14h10v12H16zM4 21h8v5H4z'
};
const icon=k=>`<span class="symbol ${k}"><svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${marks[k]}"/></svg></span>`;
const table=(cols,rows)=>`<div class="table" tabindex="0" role="region" aria-label="数据表，可横向滚动"><table><thead><tr>${cols.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function opt(name,i,label,check=false,selected=false){
 return `<label class="opt"><input type="${check?'checkbox':'radio'}" name="${name}" value="${i}" ${selected?'checked':''} ${check?'':'required'}><span>${esc(label)}</span></label>`;
}
function levelSelect(id){
 return `<label>难度　<select id="${id}">${levels.slice(1).map((t,i)=>`<option value="${i+1}" ${level===i+1?'selected':''}>${t}</option>`).join('')}</select></label>`;
}
function page(html,active='home'){
 $('#nav').innerHTML=[['home','测评'],['train','训练'],['strategy','博弈论实验'],['library','方法库'],['history','我的记录']].map(([id,t])=>button(t,id,id===active?'active':'')).join('');
 $('#nav .active')?.setAttribute('aria-current','page');
 $('#download').href=online?'./index.html':location.href.split('#')[0];
 $('#download').textContent=online?'↓ 离线版':'↓ 保存副本';
 $('#persist').textContent='仅在此浏览器保存。换设备前请导出备份。';
 main.innerHTML=`<div id="storage" role="alert"></div>`+(notice?`<p class="note" role="status">${esc(notice)}</p>`:'')+html;
 notice='';storageWarning();window.scrollTo(0,0);main.focus({preventScroll:true});
}
function cards(mode){
 return `<div class="grid">${keys.map(k=>`<button class="card" data-go="${mode}:${k}"><span class="cardtop">${icon(k)}<b aria-hidden="true">↗</b></span><strong>${titles[k]}</strong><span class="muted">${mode==='path'?packs[k].problem:packs[k].intro}</span><span class="end">${mode==='path'?'初测 → 学习 → 复测':'选择场景与难度'}</span></button>`).join('')}</div>`;
}
function daily(){
 const d=dailySpec(),done=records.some(a=>a.p==='daily'&&a.k===d.k&&a.seed===d.seed);
 return `<div class="strip spread"><div><b>每日挑战　${question(d).name}</b><br><small>${day()} · ${titles[d.k]} · 进阶 · ${done?'今天已完成':'按本地日期更新'}</small></div>${button(done?'再做一次':'挑战今日题','daily:all')}</div>`;
}
function home(){
 const due=openReviews(records,reminders).filter(x=>x.due<=Date.now());
 const n=pending?.items.length,current=pending?.items[pending.i];
 const last=records.at(-1);
 const resume=pending?`<section class="resume spread"><div><b>继续上次的${modes[pending.mode]}</b><br><small>${titles[current.k]} · ${levels[current.l]} · 已提交 ${pending.i+Number(pending.feedback)} / ${n} 题</small></div>${button('继续作答 →','resume','primary')}</section>`:'';
 const next=due.length?`<div class="note spread"><b>有 ${due.length} 项到了约定的复测日期</b>${button('查看复测安排','train')}</div>`:last&&!pending?`<div class="spread recent"><span>上次练习　${titles[last.k]} · ${question(last).name}</span>${button('回看报告','report:'+last.group,'link')}</div>`:'';
 page(`${resume}${next}<section class="hero"><div><div class="kicker">思维实验室　 /　 开卷自测</div><h1>资料都给你，<br>你会怎么解决？</h1><p class="lead">把解题拆成两步。即使最后答对，也能看出中途漏掉了什么。学一种方法，再换个场景试试。</p>
 ${actions(button('快速测评 · 6 题','quick:all','primary'),button('综合测评 · 12 题','survey:all'),button('博弈论实验','strategy'))}
 <p class="fine" style="margin-top:14px">免费 · 不限时 · 可中途暂停 · 支持离线</p></div>
 <aside class="demo"><div class="spread"><span class="kicker">先试一道　 /　 不计分</span>${badge('任务规划')}</div><h2>提前做完，就能提前结束吗？</h2><p>两组同时开工。挂画要 30 分钟，摆展台要 20 分钟。等两组都完成，再一起验收 10 分钟。</p>
 <div class="lines" aria-hidden="true"><b>甲组</b><div class="track"><span class="a">挂画 30</span><span class="c">验收 10</span></div><b>乙组</b><div class="track"><span id="bench" class="b">展台 20</span></div></div>
 <b>如果摆展台少用 8 分钟，最早多久结束？</b><div class="row" style="margin-top:12px">${[32,40,52].map(n=>button(n+' 分钟','warm:'+n)).join('')}</div><div id="warm" aria-live="polite"></div></aside></section>
 <div class="spread"><h2>想单独练哪一项？</h2><small>每项 6 题，包含示范、提示练习和独立复测</small></div>${cards('path')}${daily()}
 <section class="how"><h2>一次练习能带走什么？</h2><div class="grid"><div><b>01　看到具体失误</b><p>逐题对照中间判断和最终答案，找出第一次出现分歧的地方。</p></div><div><b>02　知道接下来学什么</b><p>从错题进入一节小课，看示范、做自检，再用到身边的事上。</p></div><div><b>03　看看过几天还会不会</b><p>同难度换题复测，按考点回看记录。每次都能查阅基础资料。</p></div></div></section>`);
}
function warm(n){
 $('#warm').innerHTML=`<p style="margin-top:14px"><b>${n===40?'答对了。':'答案是 40 分钟。'}</b>展台在第 12 分钟完成，仍要等挂画。试着拖动滑块，看看什么时候工期才会改变。</p><label>展台用时 <output id="benchTime"></output><input id="minutes" type="range" min="5" max="45" value="12"></label><p id="endTime" aria-live="polite"></p>${button('继续练任务规划','path:planning','link')}`;
 const recalc=()=>{
  const t=Number($('#minutes').value),end=Math.max(30,t)+10;
  $('#benchTime').textContent=t+' 分钟';
  $('.track .a').style.width=30/end*100+'%';
  $('.track .c').style.cssText=`width:${10/end*100}%;margin-left:${Math.max(0,t-30)/end*100}%`;
  $('#bench').style.width=t/end*100+'%';$('#bench').textContent=t<17?t:'展台 '+t;
  $('#endTime').textContent=`最早用时 ${end} 分钟。${t>30?'现在要等展台。':t===30?'两组正好同时完成。':'现在要等挂画。'}`;
 };
 $('#minutes').oninput=recalc;recalc();
}
function about(){
 page(col(`<div class="kicker">ThinkLab　/　使用说明</div><h1>怎样看待这次结果？</h1><section class="panel"><h2>开卷，独立完成</h2><p>题面和基础知识可以随时查阅，也可以打草稿、用计算器。想了解个人表现时，请自己完成。规则确认和方法自检不计入测评。难度随任务条件改变，各专项的分数不能直接换算。</p>
 <h2>为什么每题问两次？</h2><p>先做一个关键判断，再给最终答案。两步均正确才算完整答对。报告分别显示两步的表现，方便检查不同的错误。答题用时和自报把握不影响得分。</p>
 <p>这里只测这些任务上的表现。场景相似、熟悉题型或阅读差异都可能影响成绩。尚未建立常模，也未验证不同场景完全等难。请勿用于招聘筛选、智商排名、心理诊断或职业预测。</p>
 <h2>建议如何产生？</h2><p>系统从本轮有误的考点推荐一节课，优先考虑复测中仍有误的项目、错题次数和自报有把握的错误。并列时按作答顺序展示。建议只是一个可以验证的学习方向。</p>
 <h2>怎样保护和迁移记录？</h2><p>题目、判分和练习都在本机完成。应用不设账号、遥测或答题上传接口。托管方仍可收到网页请求。浏览器本地存储包含题目参数、选择、时间、提示、把握、笔记和未完成进度。同源网页或同一设备的其他使用者可能看到。请勿写入敏感资料。</p>
 <p>在「我的记录」导出明文 JSON，换设备后合并导入。下载的程序本身没有记录。清理浏览器、关闭隐私窗口、移动文件或更换网址可能丢失记录。尽量一次只打开一个答题页面。复测日期仅在应用内显示。</p>
 <h2>怎样离线使用？</h2><p>下载右上角的离线版，双击 HTML。在支持安装的浏览器中也可以从菜单安装或添加到主屏幕，首次加载需联网完成缓存。旧版离线文件需要重新下载。</p>
 <p>程序与问题反馈见 <a href="https://github.com/dzrdzrdzr-works/ThinkLab" target="_blank" rel="noopener noreferrer">GitHub 项目</a>。提交公开反馈时请去掉私人记录。</p></section>${actions(button('管理记录','history'),button('回首页','home'))}`));
}
