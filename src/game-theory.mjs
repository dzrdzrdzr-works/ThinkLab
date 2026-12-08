const pct = p => (100*p).toFixed(1).replace(/\.0$/,"")+"%";
const n = x => Number(x.toFixed(3)).toString();
function rng(seed) {
  let a=(seed>>>0);
  return ()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
}
const variants = {
 dilemma:["两家商户的联合售后","两个小组共建资料库","两支团队互相检查实验记录"],
 nash:["两队争一段独占排练时间","两支团队争用同一台实验装置","两个摊位争同一个展示位置"],
 price:["两家 AI 转写服务","两家同城配送商","两家视频剪辑平台"],
 align:["两家充电运营商","两支团队的共享文档","两家平台的设备协议"],
 entry:["两家快充站","同一街区的咖啡店","区域云服务商"],
 contest:["两场直播带货","两座城市的快闪活动","两条地铁线的广告推广"],
 auction:["云算力包","二手相机","设计软件的可转让席位"],
 repeat:["两个创作者联推","两个长期开源维护团队","两家商户联合售后"],
 public:["社区充电棚","开源依赖维护","社区防汛储备"],
};
const choice=(a,b)=>a>b?[0]:b>a?[1]:[0,1];
const cmp=(a,b)=>a>b?">":a<b?"<":"=";
export function pureNash(matrix){
  const cells=[];
  for(const [i,row] of matrix.entries())for(const [j,[a,b]] of row.entries()){
    if(matrix.every(other=>a>=other[j][0])&&row.every(other=>b>=other[1]))cells.push([i,j]);
  }
  return cells;
}
export function cooperationGame(reward,penalty){
  const temptation=reward+2-penalty;
  return [[[reward,reward],[0,temptation]],[[temptation,0],[1,1]]];
}
const pair=values=>`（${values.join('，')}）`;
const matrixTable=(matrix,actions)=>[["你 ＼ 对方",...actions],...matrix.map((row,i)=>[actions[i],...row.map(pair)])];
const eqText=(cells,actions)=>cells.map(([i,j])=>pair([actions[i],actions[j]])).join('、');
function equilibriumResult(matrix,actions,answers){
  const equilibria=pureNash(matrix),mask=equilibria.reduce((m,[i,j])=>m|(1<<(2*i+j)),0);
  const payoffs=equilibria.map(([i,j])=>`${pair([actions[i],actions[j]])} 得分 ${pair(matrix[i][j])}`).join('、');
  return {matrix,equilibria,table:matrixTable(matrix,actions),options:answers.map(([,label])=>label),
    winners:[answers.findIndex(([value])=>value===mask)],
    after:i=>`你选了「${answers[i][1]}」。本局的纯策略纳什均衡为 ${payoffs}。`};
}
export const labs=[
 {id:"dilemma",concept:"囚徒困境",title:"都合作更好，为什么做不到？",skill:"改一条规则，看看单方面背弃还划不划算",param:"趁对方合作而背弃的扣分",min:0,max:6,unit:"分",
  make(r,x,scene){
    const reward=r(3,5),matrix=cooperationGame(reward,x),temptation=matrix[1][0][0],actions=["合作","不合作"];
    return {setting:`在「${scene}」中，你和对方同时决定是否合作。只有对方合作、自己不合作时，才会扣除滑块上的分数。每格依次显示（你的收益，对方的收益）。`,
     prompt:"哪一组选项列出了本局全部纯策略纳什均衡？",
     ...equilibriumResult(matrix,actions,[[8,"只有双方不合作"],[1,"只有双方合作"],[9,"双方合作、双方不合作，都是均衡"],[0,"没有纯策略均衡"]]),
     strategy:temptation>reward?`对方合作时，背弃得 ${temptation} 分，比合作的 ${reward} 分高。双方都会这么算，最后落在双方不合作。`:`双方合作或双方不合作都可以稳定下来。对方合作时，你单独背弃已不能多拿分。`,
     proof:[`固定对方合作，比较你的两行。合作得 ${reward} 分，不合作得 ${reward} + 2 − ${x} = ${temptation} 分。`,"固定对方不合作，你合作得 0 分、不合作得 1 分，所以不合作更好。对方也按同样的两步比较。",
      temptation>reward?`双方唯一的纯策略均衡是（不合作，不合作），各得 1 分。双方合作各得 ${reward} 分，但有人能单独改选来提高收益。这就是囚徒困境。`:`双方合作时，谁单独背弃都不能提高收益。双方不合作时，也没人愿意单独合作。扣分改变了激励，这已经不是标准的囚徒困境。`]};
  }},
 {id:"nash",concept:"纳什均衡",title:"抢先，还是让一步？",skill:"同时检查两个人有没有改选的动机",param:"两人都坚持时各自的冲突成本",min:0,max:12,unit:"分",
  make(r,x,scene){
    const share=r(2,4),win=share+r(2,4),yielded=1,conflict=win-x,actions=["坚持","让步"];
    const matrix=[[[conflict,conflict],[win,yielded]],[[yielded,win],[share,share]]];
    return {setting:`情境是「${scene}」。你和对方同时选坚持或让步。一人坚持可独占资源；都让步就轮换使用；都坚持各自承担冲突成本。每格依次显示（你的收益，对方的收益）。`,
     prompt:"双方各自都不想单独改选的纯策略组合有哪些？",
     ...equilibriumResult(matrix,actions,[[1,"只有双方坚持"],[6,"一人坚持、一人让步，两种分工都是均衡"],[7,"双方坚持，以及一人坚持一人让步的两种分工"],[8,"只有双方让步"]]),
     strategy:conflict>yielded?"冲突成本低，双方都坚持时，没人愿意单独让步。":conflict<yielded?"冲突成本高。有一个人坚持时，另一个人让步更划算；谁坚持都能形成均衡。":"双方都坚持时，让步不会多拿分；一人坚持、一人让步也没人能靠改选多拿分。因此有三组均衡。",
     proof:[`对方让步时，你坚持得 ${win} 分，大于让步的 ${share} 分，所以双方让步不是均衡。`,`对方坚持时，你坚持得 ${win} − ${x} = ${conflict} 分，让步得 ${yielded} 分。对方的比较也一样。`,`逐格核对两个人的最佳回应，得到${eqText(pureNash(matrix),actions)}。改选收益相等不算更好，所以平局仍可以是最佳回应。此题只找纯策略均衡。`]};
  }},
 {id:"price",concept:"占优策略",title:"降价还是守价",skill:"逐个比较对手动作",param:"守价能保住的服务收入",min:0,max:8,unit:"千元",
  make(r,x,scene){
    const m=6+r(0,4),l=m-4,g=m+5,b=m-2;
    const hold=[m+x,l+x],cut=[g,b],other=r(0,1);
    const winners=hold.every((v,i)=>v>=cut[i])?[0]:cut.every((v,i)=>v>=hold[i])?[1]:[2];
    return {setting:scene+"同时报价。表里是你的单周利润（千元），不是现实报价。",
     prompt:"不知道对手怎么动。有没有一个动作，无论对手怎么选，都不吃亏？",
     table:[["你的动作","对手守价","对手降价"],["守价",...hold],["降价",...cut]],
     options:["直接守价","直接降价","先判断对手会不会降价"],winners,
     strategy:["守价。两列分别比较，守价都不差。","降价。不管对方怎么选，你的利润都更高或相同。","不要固定一种打法。对方守价时降价；对方降价时守价。"][winners[0]],
     after:i=>"这轮对手"+["守价","降价"][other]+"。守价赚 "+hold[other]+"，降价赚 "+cut[other]+" 千元。"+(i===2?"你选择了按对手动作分别判断。":""),
     proof:["把对手守价当固定条件：守价 "+hold[0]+" "+cmp(hold[0],cut[0])+" 降价 "+cut[0]+"。","把对手降价当固定条件：守价 "+hold[1]+" "+cmp(hold[1],cut[1])+" 降价 "+cut[1]+"。","同一个动作在每一列都更好，叫严格占优；若一列打平、另一列更好，叫弱占优。两列偏好相反，就不存在占优动作。不能把单次抽到的结果当成证明。"]};
  }},
 {id:"align",concept:"最佳回应",title:"换标准还是沿用旧版",skill:"按概率比较平均收益",param:"你估计对方采用新标准的概率",min:0,max:100,unit:"%",
  make(r,x,scene){
    const hi=8+r(0,6),lo=2+r(0,3),ev=x*hi/100,threshold=lo/hi,winners=choice(x*hi,lo*100);
    return {setting:scene+"要选兼容方式。采用新标准并与对方匹配可获 "+hi+" 分；对方不跟则得 0 分。沿用旧版稳定得 "+lo+" 分（假设旧版始终有适配器）。",
     prompt:"不能先观察对方动作。哪种选择的平均收益更高？",
     options:["采用新标准","沿用旧版"],winners,strategy:winners.length===2?"两个方案的平均收益相同，按迁移成本或风险偏好选。":winners[0]===0?"采用新标准，兼容收益抵得过落单风险。":"沿用旧版。除非对方更可能跟进。",
     after:i=>"按你给的概率，新标准平均 "+n(ev)+" 分；旧版 "+lo+" 分。",
     proof:["给两种对方行动分别加权：新标准 = "+x+"% × "+hi+" + "+(100-x)+"% × 0 = "+n(ev)+"。","旧版 = "+x+"% × "+lo+" + "+(100-x)+"% × "+lo+" = "+lo+"。","令期望收益相等：p × "+hi+" = "+lo+"，所以临界概率是 "+pct(threshold)+"。这是给定对方行动信念的最佳回应，不是已经证明的双方均衡。"]};
  }},
 {id:"entry",concept:"逆向归纳",title:"进场还是撤退",skill:"从对手最后一步往回算",param:"对手发起价格战的成本",min:0,max:14,unit:"千元",
  make(r,x,scene){
    const benefit=7+r(1,4),yielded=3+r(0,3),share=4+r(1,4),loss=2+r(0,5);
    const fight=benefit-x;const respond=fight>=yielded;
    return {setting:scene+"考虑进入新市场。你先决定，对方见到你进场才选应战或共存。如果对方两种回应赚得一样，题设规定对方应战。单位：千元。",
     prompt:"退出可以保住 0。你应该进场吗？",
     table:[["对方回应","你赚","对方赚"],["应战",-loss,fight],["共存",share,yielded]],
     options:["进入","暂不进入"],winners:[respond?1:0],strategy:respond?"不进。对手真会应战，不只是口头威胁。":"进场。对手真打会少赚，所以更有可能选共存（按题设只看利润）。",
     after:i=>i===0?"对手选"+(respond?"应战，你亏 "+loss:"共存，你赚 "+share)+" 千元。":"退出实际收益为 0；如果进场，本局会 "+(respond?"亏 "+loss:"赚 "+share)+" 千元。",
     proof:["你进场以后，对手应战净赚 "+benefit+" − "+x+" = "+fight+"；共存净赚 "+yielded+"。","比较对方收益，预测 "+(respond?"应战":"共存")+"。平局时按题中约定应战。","再回到第一步，对比进场 "+(respond?-loss:share)+" 与退出 0。这是逆向归纳；它依赖对方收益可知、且对方会按自己收益作决定。"]};
  }},
 {id:"contest",concept:"混合策略",title:"把投放随机分流",skill:"让对手无法压低你的底线",param:"投 A 遇到对手也投 A 时，你的损失",min:1,max:12,unit:"分",
  make(r,x,scene){
    const a=r(2,8),b=r(2,8),y=r(1,9),p=(a+y)/(x+b+a+y);
    const options=[0,p,1];const evalAt=t=>[a-(x+a)*t,(b+y)*t-y];
    const worst=t=>Math.min(...evalAt(t));
    return {setting:scene+"在 A、B 两个档期争同一批观众。对手总想把你的分压低，双方同时选；每次可以按事先公布的比例随机选档，但对手看不到本轮随机结果。",
     prompt:"哪种安排能保证最高的长期平均分下限？",
     table:[["你的安排","对手投 A","对手投 B"],["投 A",-x,b],["投 B",a,-y]],
     options:["每次投 B","以 "+pct(p)+" 的概率投 A（按等式精确抽签）","每次投 A"],winners:[1],strategy:"每轮独立抽签，投 A 约 "+pct(p)+"，否则投 B。别固定轮流，让对方猜不出下一次。",
     after:(i,random)=>{
       const q=options[i],e=evalAt(q),opp=e[0]<=e[1]?0:1; let tally=0,total=0;
       for(let k=0;k<100;k++){const isA=random()<q;tally+=Number(isA);total+=isA?[-x,b][opp]:[a,-y][opp];}
       return "对手固定投 "+"AB"[opp]+" 压低你的分。模拟 100 轮，你投了 "+tally+" 次 A，样本平均 "+n(total/100)+"；所选策略的理论保底平均 "+n(worst(q))+"。";
     },proof:["若你以 p 投 A，对手投 A 时你的期望 = "+a+" − "+(x+a)+"p。","对手投 B 时你的期望 = "+(b+y)+"p − "+y+"。对手会选其中较低者。","一条随 p 降、另一条随 p 升。令两者相等，p = "+(a+y)+"/"+(x+b+a+y)+"，保底平均 "+n(worst(p))+"。这是二人零和下的极小极大混合策略；100 轮的样本均值不是保证。"]};
  }},
 {id:"auction",concept:"二价拍卖",title:"密封竞价出多少",skill:"对照出价与实际成交价",param:"你认为标的最多值",min:4,max:22,unit:"千元",
  make(r,x,scene){
    const rival=r(2,24);const offers=[x-3,x,x+3];const score=b=>b>rival?x-rival:0;
    return {setting:"你要竞买"+scene+"。密封报价，最高者得标，却只支付第二高报价。仅一个对手；同价判你输；你只关心自己的收益。",
     prompt:"不知道对手出价，哪一种报价对任何对手出价都不会比另外两种出价更差？",
     options:offers.map(v=>"报 "+v+" 千元"),winners:[1],strategy:"报你的真实估值 "+x+" 千元，不为了捡漏压价，也不为了稳赢抬价。",
     after:i=>"揭晓：对手报 "+rival+" 千元。你这次"+(offers[i]>rival?"得标，成交价是 "+rival+" 千元":"没得标")+"；你的净收益 "+score(offers[i])+" 千元。三种报价对应净收益： "+offers.map(score).join(" / ")+"。",
     proof:["赢了不是付自己报的数，而是付对手的价 b。净收益 = "+x+" − b；输了为 0。","如 b < "+x+"，该赢：出价等于估值就会赢，不会因为降低报价而多省一点；低报反而可能错失正收益。","如 b > "+x+"，该输：高报可能赢下一笔亏损交易。b = "+x+" 时输赢净收益均为 0。这就是独立私人估值二价拍卖的如实报价弱占优；并不适用于最高价中标且支付自己报价。"]};
  }},
 {id:"repeat",concept:"重复博弈",title:"这次占便宜，还是继续合作",skill:"把未来回合折算到今天",param:"你给下一轮的价值权重",min:5,max:95,unit:"%",
  make(r,x,scene){
    const c=5+r(0,6),g=c+r(2,8),bad=r(0,3),d=x/100,co=c/(1-d),def=g+d*bad/(1-d);
    const w=choice(c*100,g*(100-x)+x*bad);
    return {setting:scene+"长期互动。每次都合作，每轮你得 "+c+" 分。今天单方面占便宜得 "+g+" 分，但对方以后永远不合作，你以后每轮只得 "+bad+" 分。假设双方观察到违约，轮数没有预定终点。",
     prompt:"对手确实会执行这个后果。你今天选什么，折算后的总收益更高？",
     options:["继续合作","今天占一次便宜"],winners:w,strategy:w.length===2?"在本题条件下两种策略折算后等值。":w[0]===0?"继续合作，保住以后每一轮。":"若完全按本题给定的短期权重计算，今天占便宜的总收益更高。",
     after:i=>"你的选择折算得 "+n([co,def][i])+" 分；另一个选择为 "+n([def,co][i])+" 分。",
     proof:["每隔一轮乘 δ = "+n(d)+"。一直合作 = "+c+"/(1 − δ) = "+n(co)+"。","只背弃这一次后，今天得 "+g+"，以后平均按同一权重折算： "+g+" + δ×"+bad+"/(1 − δ) = "+n(def)+"。","比较两式，合作的临界 δ = ("+g+" − "+c+")/("+g+" − "+bad+") = "+pct((g-c)/(g-bad))+"。这里检验的是给定严厉触发回应下的一方偏离动机；双方均衡还需要核验双方及惩罚阶段的激励。"]};
  }},
 {id:"public",concept:"公共品博弈",title:"大家都受益，谁先出钱",skill:"拆开个人回报和全体回报",param:"你的贡献成本",min:1,max:22,unit:"点",
  make(r,x,scene){
    const players=r(3,6),gain=r(3,7),d=gain-x,total=players*gain-x;
    return {setting:scene+"由 "+players+" 人共同受益。每个人无论有没有捐，都能从你的这笔贡献获得 "+gain+" 点利益；只有你承担 "+x+" 点成本。别人的贡献不因你的动作而变。",
     prompt:"只算你自己的净收益，该贡献还是不贡献？",
     options:["自己贡献","自己不贡献"],winners:choice(gain,x),strategy:d>0?"贡献。光算你的回报都足以弥补成本。":d<0?"只按你的净收益，不贡献。若这笔投入对全体有利，可以另谈共同分摊。":"对你个人，两种做法刚好打平。",
     after:i=>"你选的动作给你带来 "+(i===0?d:0)+" 点增量。若投入，全体净增 "+total+" 点；个人和全体不一定选同一个方案。",
     proof:["比较个人增量：贡献 "+gain+" − "+x+" = "+d+"；不贡献 0。","比较全体增量： "+players+" × "+gain+" − "+x+" = "+total+"。","若个人增量为负而全体为正，会有搭便车的激励。此处算边际，不把别人已经提供的收益再加一次。改变分摊规则会改变收益矩阵，不能假定现实由同一套规则决定。"]};
  }},
];
export function experiment(index,seed,override) {
 const lab=labs[index],roll=rng(seed);
 const rand=(lo,hi)=>lo+Math.floor(roll()*(hi-lo+1));
 const scenes=variants[lab.id],scene=scenes[rand(0,scenes.length-1)];
 const initial=rand(lab.min,lab.max);
 const value=override===undefined?initial:Math.max(lab.min,Math.min(lab.max,Math.round(override)));
 const result=lab.make(rand,value,scene);
 return {...result,value,scene,observe:i=>result.after(i,rng(seed^0x90751bc))};
}

