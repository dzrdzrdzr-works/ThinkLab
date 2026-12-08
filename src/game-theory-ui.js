const $ = id=>document.getElementById(id);
const KEY="thinklab.game-theory.v1";
let stats={done:0,correct:0};
try {const saved=JSON.parse(localStorage.getItem(KEY));if(saved&&Number.isInteger(saved.done)&&Number.isInteger(saved.correct))stats=saved;} catch {}
let topic=0,seed=1,round,picked=false;
const newSeed=()=>Math.floor(Math.random()*0x100000000)>>>0;
function node(tag,text){const e=document.createElement(tag);e.textContent=text;return e;}
function renderStat(){$("stat").textContent=stats.done?"已试 "+stats.done+" 次 · 选中较优策略 "+stats.correct+" 次":"";}
function draw(override,moveFocus=false){
 const lab=labs[topic];round=experiment(topic,seed,override);picked=false;
 $("result").hidden=true;$("theory").open=false;
 $("tag").textContent=String(topic+1).padStart(2,"0")+" / "+lab.skill;
 $("title").textContent=lab.title;$("setting").textContent=round.setting;$("query").textContent=round.prompt;
 const slider=$("parameter");slider.min=lab.min;slider.max=lab.max;slider.value=round.value;
 $("label").textContent=lab.param;$("value").textContent=round.value+" "+lab.unit;
 $("seed").textContent="本轮编号："+seed;
 const source=$("source");source.hidden=!lab.link;if(lab.link){source.textContent=lab.link[0];source.href=lab.link[1];}
 const numbers=$("numbers");numbers.replaceChildren();
 if(round.table){
  const table=document.createElement("table"),head=table.createTHead().insertRow(),body=table.createTBody();
  table.setAttribute("aria-label","实验提供的收益数据");
  round.table[0].forEach(c=>{const th=node("th",c);th.scope="col";head.append(th);});
  for(const cells of round.table.slice(1)){
   const row=body.insertRow();
   cells.forEach((c,j)=>{const cell=node(j===0?"th":"td",c);if(j===0)cell.scope="row";row.append(cell);});
  }
  numbers.append(table);
 }
 const wrap=$("options");wrap.replaceChildren();
 for(const [i,text] of round.options.entries()){const b=node("button",text);b.type="button";b.setAttribute("aria-pressed","false");b.onclick=()=>answer(i,b);wrap.append(b);}
 document.querySelectorAll("#course button").forEach((btn,i)=>btn.setAttribute("aria-pressed",String(topic===i)));
 renderStat();
 if(moveFocus){$("title").tabIndex=-1;$("title").focus();}
}
function answer(i,b){
 if(picked)return;picked=true;
 const right=round.winners.includes(i);
 stats.done++;stats.correct+=Number(right);try{localStorage.setItem(KEY,JSON.stringify(stats));}catch{}
 $("verdict").textContent=right?"你选到了可取的策略":"换一种做法会更好";
 $("strategy").textContent=round.strategy;
 $("outcome").textContent=round.observe(i);
 $("steps").replaceChildren(...round.proof.map(line=>node("li",line)));
 $("options").querySelectorAll("button").forEach(btn=>{btn.setAttribute("aria-pressed",String(btn===b));btn.setAttribute("aria-disabled","true");});
 $("result").hidden=false;renderStat();
}
for(const [i,lab] of labs.entries()){
 const b=node("button",lab.title);b.type="button";b.append(node("span",lab.skill));
 b.onclick=()=>{topic=i;seed=newSeed();draw(undefined,true);};
 $("course").append(b);
}
$("new").onclick=()=>{seed=newSeed();draw(undefined,true);};
$("retry").onclick=()=>draw(round.value,true);
$("parameter").addEventListener("input",e=>draw(Number(e.currentTarget.value)));
seed=newSeed();draw();
