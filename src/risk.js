packs.risk = (() => {
  const counts = [
    ['筛选照片', '照片', '模糊', '相册', ['旅行','聚会','校园','街景']],
    ['整理邮箱', '邮件', '需要回复', '文件夹', ['活动','课程','社团','家用']],
    ['挑出重复文件', '文件', '重复', '目录', ['文档','图片','音频','视频']],
    ['找出错别字', '句子', '有错字', '栏目', ['读书','体育','校园','旅行']]
  ];
  const decisions = [
    ['上班走哪条路', '路线', '路况', ['畅通','缓行','轻度拥堵','严重拥堵']],
    ['午间去哪取餐', '窗口', '客流', ['很少','一般','较多','高峰']],
    ['图书馆还书', '还书点', '排队情况', ['无人','短队','中队','长队']],
    ['取件路线', '路线', '当日情况', ['平日晴天','平日雨天','周末晴天','周末雨天']]
  ];
  const num = x => String(Math.round(x*100)/100);
  const pct = (x,n) => num(100*x/n)+'%';
  const sum = a => a.reduce((s,x)=>s+x,0);
  const add = a => a.join('＋');
  const check = (ask,good,others,explain,skill,tip,r) => {
    const options = shuffle([good,...others],r);
    return {ask,options,correct:[options.indexOf(good)],explain,skill,tip,multi:false};
  };
  const finish = (q,correct,options,r) => {
    const mixed = shuffle(options,r);
    return {...q,options:mixed,correct:mixed.findIndex(o=>o.label===correct)};
  };

  function frequency(scene,level,r,int) {
    const [name,unit,event,group,tags] = counts[scene];
    const rows = shuffle(tags,r).slice(0,[0,1,2,4][level]).map(tag =>
      [tag, ...[int(10,45),int(3,21),int(2,18),int(25,80)].map(String)]);
    const selected = shuffle(rows,r).slice(0,level===1?1:2);
    const marked = r()<0.5, flag = marked?'已标记':'未标记', col = marked?1:3;
    const target = selected.map(x=>x[0]).join('、');
    const totals = [1,2,3,4].map(j=>sum(selected.map(x=>+x[j])));
    const hit = totals[col-1], miss = totals[col], n = hit+miss, total = sum(totals);
    const actual = totals[0]+totals[2], parts = selected.map(x=>+x[col]+ +x[col+1]);
    const denominator = '在指定'+group+'里，把“'+flag+'”的两列都算上，共 '+(parts.length>1?parts.join('＋')+' = ':'')+n+' 条记录。';
    const pool = [...new Set([total,actual,hit,total-n,miss,total-hit,n+1,n+2])].filter(x=>x!==n).slice(0,3);
    const tip = '把“已知什么”圈起来，先数符合已知条件的全部记录，再数其中符合目标的记录。';
    const options = [], seen = new Set();
    const put = (label,why) => {
      if(!seen.has(label) && options.length<4){options.push({label,why});seen.add(label);}
    };
    const good = pct(hit,n);
    put(good,'在符合抽取条件的 '+n+' 条中，有 '+hit+' 条实际'+event+'。');
    put(pct(hit,actual),'这是所有实际'+event+'的记录里“'+flag+'”的比例，把已知条件和所问结果对调了。');
    put(pct(hit,total),'分母用了指定'+group+'内的全部记录，包含不符合标记条件的记录。');
    put(pct(miss,n),'这算的是符合抽取条件、但实际不属于目标类别的比例。');
    put(pct(actual,total),'这是指定'+group+'内目标类别的总体比例，忽略了标记条件。');
    put(pct(n,total),'这是标记状态所占的比例，没有检查实际结果。');
    for(let i=1;options.length<4;i++) put(pct(hit,n+i),'先核对分母。符合抽取范围的记录共有 '+n+' 条。');
    return finish({
      name,focus:'条件概率',
      brief:'软件给可能“'+event+'”的'+unit+'做了标记。人工逐条核实后，实际属于这一类记为“是”，否则记为“否”。表中四列是互不重复的记录数。',
      cols:[group,'已标记·是','已标记·否','未标记·是','未标记·否'],rows,
      ask:'只看“'+target+'”中的“'+flag+'”记录。把这些记录合在一起，每条被抽到的机会相同。抽一条，实际“'+event+'”的概率是多少？如需舍入，百分数保留两位小数。',
      check:check('只从“'+target+'”里的“'+flag+'”记录抽取，一共有多少条记录可被抽到？',n+' 条',pool.map(x=>x+' 条'),denominator,'确定抽取范围',tip,r),
      explain:denominator+' 其中实际“是”的有 '+hit+' 条。'+hit+' ÷ '+n+' ≈ '+good+'。这个比例只描述题目给出的抽取范围。',
      hint:'先把不在抽取范围内的行和列遮住。剩下的记录中，有多少是“是”？',
      tip:'练条件概率。把同一张表反过来问一次，例如“在实际属于这一类的记录中，有多少被标记”。比较两次分母的区别。'
    },good,options,r);
  }

  function expected(scene,level,r,int) {
    const [name,kind,context,states] = decisions[scene], classifier = kind==='路线'?'条':'个';
    const variants = [null,[[70,30],[65,35],[80,20]],[[50,30,20],[60,30,10],[45,35,20]],[[45,30,15,10],[40,30,20,10],[50,25,20,5]]];
    const weights = shuffle(variants[level][int(0,2)],r);
    const labels = shuffle(['甲','乙','丙','丁'],r);
    const base = int(6,16), pivot = weights.indexOf(Math.max(...weights));
    const weightedTotal = times => sum(times.map((x,j)=>x*weights[j]));
    const used = new Set();
    const records = shuffle(labels.map((label,i)=>{
      const times = weights.map((_,j)=>base+6*j+int(0,3)+(j===pivot?i*2:6-i*2));
      while(used.has(weightedTotal(times))) times[pivot]++;
      const total = weightedTotal(times);
      used.add(total);
      return {label:kind+label,times,total,calc:add(times.map((x,j)=>x+'×'+weights[j]))};
    }),r);
    const best = records.reduce((a,b)=>a.total<b.total?a:b);
    const sample = records[int(0,3)], j = int(0,weights.length-1);
    const time = sample.times[j], p = weights[j], part = time*p;
    const intermediate = [...new Set([time,part+time,time*(100-p),sample.total,part+p,part+1])].filter(x=>x!==part).slice(0,3);
    const explain = records.map(x=>x.label+'的平均用时为（'+x.calc+'）÷ 100 = '+num(x.total/100)+' 分钟').join('。')+'。'+best.label+'长期平均用时最短，但某一次可能更慢。';
    const options = records.map(x=>({label:x.label,why:x===best?'按各种情况的概率加权，平均只需 '+num(x.total/100)+' 分钟，在四项中最短。':'平均需要 '+num(x.total/100)+' 分钟，比最短的多 '+num((x.total-best.total)/100)+' 分钟。'}));
    return finish({
      name,focus:'按期望用时决策',
      brief:'你要提前选一'+classifier+kind+'，今后固定使用。选择时还不知道每次的'+context+'。表头列出了所有可能的情况，每次只会出现其中一种。概率合计 100%，不会随选择改变。表中是每次的全部用时，单位为分钟。',
      cols:[kind,...weights.map((p,i)=>states[i]+' '+p+'%')],rows:records.map(x=>[x.label,...x.times.map(String)]),
      ask:'如果唯一目标是长期平均用时最短，应固定选哪一'+classifier+kind+'？',
      check:check('设想做 100 次，各情况恰好按表中比例出现。若固定选“'+sample.label+'”，仅“'+states[j]+'”这种情况合计占用多少分钟？',
        part+' 分钟',intermediate.map(x=>x+' 分钟'),
        '100 次中有 '+p+' 次属于这种情况，每次 '+time+' 分钟。这一部分共 '+p+' × '+time+' = '+part+' 分钟。',
        '按出现次数累计用时','先把百分比换成每 100 次中出现的次数。用次数乘以单次用时，得到这部分总用时。',r),
      explain,hint:'设想重复 100 次。按表头比例分配次数，各种情况分别花多少分钟？把同一方案的时间相加，再比较各方案。',
      tip:'练期望值。为每个方案写出 100 次总用时，再除以 100。另找出最坏一次用时最短的方案，看看目标变化时选择会不会改变。'
    },best.label,options,r);
  }

  return {
    title:'判断概率与取舍',
    problem:'我看到百分比容易搞混统计范围，也拿不准有多种结果时该怎么选。',
    intro:'先确定哪些情况算在内，再按出现的机会比较方案。',
    skill:'条件概率与期望值',
    reference:'等机会抽一条记录时，概率等于符合目标的条数除以可抽取的总条数。百分数 25% 表示 25/100。几种情况互不重叠且包含全部可能时，长期平均用时等于各情况的概率乘以对应分钟数后相加。可使用计算器。',
    rule:{ask:'一组有 20 条记录，其中 5 条带星号。每条被抽到的机会相同，抽到带星号记录的概率是多少？',options:['5%','20%','25%','75%'],correct:2,explain:'符合目标的有 5 条，可抽取的有 20 条。5 ÷ 20 = 0.25，也就是 25%。'},
    lesson:['把题目改写成“在这些对象中，有多少符合目标”。先圈出能被选中的对象，作为分母。','计算比例时合并各组的实际条数。两组大小不同时，直接平均两个百分比可能出错。','比较长期平均用时，可以设想做 100 次。把各种情况下的次数乘以单次用时，加总后除以 100。'],
    example:'100 次借车中，有 20 次提前预约，其中 4 次仍要排队。已知预约，排队比例是 4 ÷ 20 = 20%。若预约后排队时取车共用 12 分钟，其余只用 2 分钟，按这个比例算，平均是（4 × 12 ＋ 16 × 2）÷ 20 = 4 分钟。',
    field:'明天遇到一个百分比，写下它的分母和分子。再找一件反复做的事，按常见与少见两种情况估算平均用时，并标出哪些概率只是你的估计。',
    study:'先学自然频数和条件概率，把百分比换成具体条数。再练离散期望值，分别按平均用时和最坏用时比较同一组方案。',
    make(seed,level,variant){
      const r=rng(seed), int=(lo,hi)=>lo+Math.floor(r()*(hi-lo+1));
      return (variant%2?expected:frequency)(Math.floor(variant/2),level,r,int);
    }
  };
})();
