function readEntry(id){
 return book[id]||{star:false,done:false,text:'',quiz:null,at:0};
}
function saveEntry(id,changes){
 book[id]={...readEntry(id),...changes,at:Date.now()};persist();
}
function lessonCard(id){
 const k=id.split('-')[0],c=lessonFor(id),e=readEntry(id);
 return `<button class="card" data-go="lesson:${id}" data-lesson="${id}"><span class="cardtop">${badge(titles[k])}<span>${e.star?'★ 已收藏':'↗'}</span></span><strong>${c.title}</strong><span class="muted">${c.when}</span><span class="end">${e.done?'已实践':e.quiz===c.quiz.correct?'自检答对':'学习方法'} · ${c.subject}</span></button>`;
}
function library(){
 page(`<div class="kicker">方法库　/　12 节小课</div><h1>遇到这种问题，可以怎么想？</h1>
 <p>按困扰或学科查找。每节都可以先看例子、做一次自检，再试着解决一件自己的事。</p>
 <div class="row tools"><label>搜索 <input type="search" id="find" placeholder="如预算、概率、延期"></label>
 <label>范围 <select id="subject"><option value="">全部方法</option><option value="star">我的收藏</option><option value="todo">还没实践</option>${keys.map(k=>`<option value="${k}">${titles[k]}</option>`).join('')}</select></label></div>
 <div class="grid" id="lessons"></div><p id="found" role="status"></p>`,'library');
 function filter(){
  const s=$('#find').value.trim().toLowerCase(),t=$('#subject').value;
  const ids=bookIds().filter(id=>{
   const k=id.split('-')[0],e=readEntry(id);
   return (!t||t===k||(t==='star'&&e.star)||(t==='todo'&&!e.done))&&
    (titles[k]+packs[k].problem+JSON.stringify(lessonFor(id))).toLowerCase().includes(s);
  });
  $('#lessons').innerHTML=ids.map(lessonCard).join('');
  $('#found').textContent=ids.length?`找到 ${ids.length} 节。`:'没有符合条件的小课。换个关键词或范围试试。';
 }
 $('#find').oninput=filter;$('#subject').onchange=filter;filter();
}
function quizResult(id){
 const c=lessonFor(id),q=c.quiz,e=readEntry(id);
 if(e.quiz===null)return '';
 return `<div class="${e.quiz===q.correct?'result':'note'}"><b>${e.quiz===q.correct?'答对了':'还可以再想想'}　·　${q.options[q.correct]}</b><p>${q.explain}</p></div>`;
}
function lesson(id){
 const [k,n]=id.split('-'),c=lessonFor(id),e=readEntry(id);
 page(col(`<div class="spread"><div class="kicker">${titles[k]}　/　${c.subject}</div>${button(e.star?'★ 已收藏':'☆ 收藏','star:'+id)}</div>
 <h1>${c.title}</h1><p>${c.when}</p>
 <div class="panel"><h2>试试这三步</h2>${list(c.steps)}<div class="result"><b>例子</b><p>${c.example}</p></div><p><b>容易踩的坑　</b>${c.mistake}</p></div>
 <div class="panel"><h2>换个情境试一下</h2><form id="quiz" data-id="${id}"><fieldset><legend>${esc(c.quiz.ask)}</legend>${c.quiz.options.map((t,i)=>opt('pick',i,t,false,e.quiz===i)).join('')}</fieldset><button class="primary">核对答案</button> <small>自检不计入测评</small><div id="quizResult" role="status">${quizResult(id)}</div></form></div>
 <div class="panel"><h2>把方法用在自己的事上</h2><p>${c.field}</p>
 <label>我的实践记录<textarea id="reflection" maxlength="500" placeholder="准备在哪件事上试？做完之后，哪个决定发生了变化？">${esc(e.text)}</textarea></label>
 <label class="opt"><input id="done" type="checkbox" ${e.done?'checked':''}>我已经在现实中试过一次</label><small id="fieldStatus" role="status">自动保存在当前浏览器，可随备份导出。</small></div>
 ${actions(button('练一道相关题','drill:'+k+':'+n,'primary'),button('独立复测','retest:'+k),button('全部方法','library'))}`),'library');
 $('#reflection').oninput=()=>{saveEntry(id,{text:$('#reflection').value});$('#fieldStatus').textContent=saved?'实践记录已保存。':'请导出备份保留本次记录。'};
 $('#done').onchange=()=>saveEntry(id,{done:$('#done').checked});
}
function reviewSchedule(){
 const due=openReviews(records,reminders);
 if(!due.length)return '<p class="muted">还没有安排。完成一轮后，可以约定隔天、3 天或 7 天后用新题再试。提醒只在这里和首页显示。</p>';
 return due.map(r=>`<div class="lineitem"><div><b>${titles[r.k]} · ${levels[r.l]}</b><br><small>${day(new Date(r.due))} ${Date.now()>=r.due?'· 可以复测了':'· 到期后独立完成两题即可结束提醒'}</small></div><div class="row">${button('去复测','due:'+r.id,'primary')}${button('取消安排','unschedule:'+r.id,'link')}</div></div>`).join('');
}
function schedule(k,l,n){
 const d=new Date();d.setDate(d.getDate()+n);d.setHours(0,0,0,0);
 reminders[k+'-'+l]={at:Date.now(),due:d.getTime()};persist();
 const msg=$('#due-'+k);
 if(msg)msg.textContent=`已安排在 ${day(d)}，${levels[l]}难度。到时打开「训练」即可复测。`;
}
function training(){
 const misses=stats().mistakes.length;
 page(`<div class="kicker">训练　/　下一次练习</div><h1>今天想练什么？</h1>
 <div class="split"><section class="panel"><h2>从错题继续</h2><p>${misses?`有 ${misses} 道题可以复盘。换一组数据，练同一个判断。`:'初测或练习中没有完整答对的题，会自动收进错题本。'}</p>${button('打开错题本','errors','primary')}</section>
 <section class="panel"><h2>稍后复测</h2>${reviewSchedule()}</section></div>${daily()}
 <h2>自由训练</h2><p>每次一道。可选场景、难度，也可查看提示。结果单独记录。</p>${cards('practice')}
 <h2>独立复测</h2><p>同一专项换两个场景，不提供解题提示。选择与上次相同的难度，便于回看。</p>${actions(...keys.map(k=>button(titles[k],'retest:'+k)))}`,'train');
}
function errorBook(){
 page(col(`<div class="kicker">训练　/　错题本</div><h1>回到出错的那一步</h1>
 <p>变式会保留原题的考点与难度，换一组条件。后续答对仍保留原始错题，方便对照。</p>
 <div class="row tools"><label>专项 <select id="errKey"><option value="">全部</option>${keys.map(k=>`<option value="${k}">${titles[k]}</option>`).join('')}</select></label>
 <label>筛选 <select id="errKind"><option value="">全部错误</option><option value="mid">中间判断有误</option><option value="end">最终答案有误</option><option value="sure">有把握但出错</option><option value="untried">还没独立答对新题</option></select></label></div>
 <p id="errCount" role="status"></p><div id="mistakes"></div><div id="moreMistakes"></div>${actions(button('返回训练','train'))}`),'train');
 let limit=15;
 const solved=new Map();
 for(const a of stats().fresh)if(grade(a).ok)solved.set(lessonId(a)+a.l,a.at);
 const later=a=>(solved.get(lessonId(a)+a.l)||0)>a.at;
 function refresh(){
  const k=$('#errKey').value,t=$('#errKind').value;
  const a=stats().mistakes.filter(x=>(!k||x.k===k)&&(!t||({mid:!grade(x).filterOK,end:!grade(x).choiceOK,sure:x.sure,untried:!later(x)})[t])).reverse();
  $('#errCount').textContent=a.length?`共 ${a.length} 题，按最近作答排序。`:'这里暂时没有符合条件的错题。';
  $('#mistakes').innerHTML=a.slice(0,limit).map(x=>`<div class="panel"><small>${titles[x.k]} · ${levels[x.l]} · ${later(x)?'后来独立答对过同考点新题':'尚无后续同难度独立答对记录'}</small>${review(x,false,false)}${actions(button('换数据再练','retry:'+recordId(x),'primary'),button('学对应方法','lesson:'+studyId(x)))}</div>`).join('');
  $('#moreMistakes').innerHTML=a.length>limit?'<button id="more">再看 15 题</button>':'';
  if($('#more'))$('#more').onclick=()=>{limit+=15;refresh()};
 }
 $('#errKey').onchange=$('#errKind').onchange=()=>{limit=15;refresh()};refresh();
}
