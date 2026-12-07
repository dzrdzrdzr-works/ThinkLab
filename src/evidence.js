(() => {
  const groups = [
    ['客服换了回复模板', '工单', ['查询', '退换', '申诉'], '旧模板', '新模板'],
    ['图书馆调整还书流程', '还书批次', ['小批', '中批', '大批'], '原流程', '新流程'],
    ['仓库试用分拣路线', '订单', ['小件', '中件', '大件'], '原路线', '新路线'],
    ['工作室更换剪辑工具', '视频', ['短片', '中片', '长片'], '旧工具', '新工具']
  ];
  const trials = [
    ['打印店调试设备', '印完同一份画册', ['速度', '慢速', '快速'], ['纸张', '薄纸', '厚纸'], ['色彩', '彩色', '黑白'], ['印面', '单面', '双面']],
    ['录音室导出音频', '导出同一段录音', ['软件', '旧版', '新版'], ['音质', '标准', '高清'], ['声道', '单声道', '双声道'], ['降噪', '开启', '关闭']],
    ['设计师导出图片', '导出同一套图片', ['画质', '普通', '精细'], ['格式', '甲格式', '乙格式'], ['电脑', '笔记本', '台式机'], ['水印', '添加', '不加']],
    ['工作室备份文件', '备份同一批文件', ['压缩', '开启', '关闭'], ['接口', '左侧', '右侧'], ['硬盘', '甲盘', '乙盘'], ['校验', '开启', '关闭']]
  ];
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const fmt = x => String(Math.round(x * 100) / 100);
  const answer = (q, good, others, r) => {
    const options = shuffle([good, ...others], r);
    return {...q, options, correct:options.findIndex(o => o.label === good.label)};
  };

  function weighted(scene, level, r) {
    const [name, unit, names, old, fresh] = groups[scene];
    const weights = level === 1 ? [50,50] : level === 2 ? [75,25] : [50,30,20];
    const a = shuffle(weights, r);
    const b = level === 1 ? shuffle([20,80], r) : a.slice(1).concat(a[0]);
    const kinds = a.map((_, i) => names[a.length === 2 ? 2*i : i]);
    const before = a.map((_, i) => 5 + 10*i + Math.floor(4*r()));
    const step = pick([-2,-1,0,1,2], r);
    const shift = level === 1 ? a.map(() => step) : a.map(() => pick([-3,-2,-1,1,2,3], r));
    const after = before.map((v,i) => v + shift[i]);
    const avg = (times, counts) => counts.reduce((s,n,i) => s+n*times[i],0)/100;
    const orig = avg(before,a), raw = avg(after,b), matched = avg(after,a);
    const calc = (times,counts) => '(' + times.map((v,i) => counts[i]+'×'+v).join('＋') + ') ÷ 100';
    const rows = kinds.flatMap((k,i) => [[old,k,String(a[i]),String(before[i])],[fresh,k,String(b[i]),String(after[i])]]);
    const label = x => fmt(x)+' 分钟';
    const why = '按原来的数量分配，使用新记录中各类的平均用时。'+calc(after,a)+' = '+fmt(matched)+' 分钟。';
    const decoys = [
      [raw,'这是新记录的实际平均值，沿用了新一批的类别比例。'],
      [orig,'这是原记录的平均值。题目只要求保留原来的比例，还需换成新的各类用时。'],
      [after.reduce((x,y)=>x+y,0)/a.length,'这是各类用时的简单平均，只有各类数量相同或恰好抵消时才适用。'],
      [avg(before,b),'这里用反了。应把原来的数量和新的用时配对。'],
      [avg(after,a.slice().reverse()),'请按类别名称配对数量和用时，核对有没有把两类的数量换反。'],
      [matched+1,'逐类计算总分钟数并相加，最后除以总数 100。'],
      [matched-1,'检查每一类所占的比例，以及最后相加的结果。'],
      [matched+2,'先按原来的比例分配 100 个任务，再加总各类用时。']
    ];
    const seen = new Set([label(matched)]), others = [];
    for (const [x,why] of decoys) {
      if (seen.has(label(x))) continue;
      seen.add(label(x)); others.push({label:label(x),why});
      if (others.length === 3) break;
    }
    return answer({
      name, focus:'分组比较',
      brief:'两批各有 100 个'+unit+'。从'+old+'换成'+fresh+'后，总平均用时从 '+fmt(orig)+' 分钟变成 '+fmt(raw)+' 分钟。两批的类别比例不同。',
      cols:['方案', '类别', '数量', '平均分钟数'], rows:level === 3 ? shuffle(rows,r) : rows,
      ask:'如果按“'+old+'”那批的类别比例安排 100 个任务，各类都用“'+fresh+'”记录的平均分钟数，每个任务平均要多久？结果如有需要保留两位小数，可用计算器。',
      explain:why+' 和原来的 '+fmt(orig)+' 分钟相比，这次比较固定了类别比例。记录中仍可能有其他差异，单凭这一步不能断定是方案造成了变化。',
      hint:'先写出原来每类有多少个任务，再找同一类别在新方案下的用时。总分钟数除以任务总数就是平均值。',
      tip:'练加权平均。把两批任务都按第一批的构成重算，分别写下实际平均值和固定比例后的结果。'
    },{label:label(matched),why},others,r);
  }

  function compare(scene,level,r) {
    const [name,job,...available] = trials[scene];
    const fields = shuffle(available.slice(0,level+1),r);
    const t = Math.floor(r()*fields.length), target = fields[t][0];
    const hasPair = level === 1 || r() >= 0.25;
    const n = [0,3,4,6][level];
    // Encode the non-target settings as distinct bit patterns. Repeat one
    // pattern with the target flipped only if a valid comparison should exist.
    const patterns = shuffle(Array.from({length:2**level},(_,i)=>i),r);
    const base = Array.from({length:n-Number(hasPair)},(_,i)=>{
      let p = patterns[i];
      return fields.map((f,j)=>j===t ? (i%2) : ((p>>(j<t?j:j-1))&1));
    });
    if (hasPair) base.push(base[0].map((v,j)=>j===t?1-v:v));
    const rows = shuffle(base,r).map((bits,i)=>['甲乙丙丁戊己'[i], ...bits.map((v,j)=>fields[j][1+v]),String(20+Math.floor(71*r()))]);
    const valid=[], wrong=[];
    rows.forEach((x,i)=>rows.slice(i+1).forEach(y=>{
      const diffs=fields.filter((_,j)=>x[j+1]!==y[j+1]).map(f=>f[0]);
      const label=x[0]+' 和 '+y[0];
      if(diffs.length===1 && diffs[0]===target) {
        valid.push({label,why:'这两轮只有'+target+'不同，用时分别为 '+x[x.length-1]+' 秒和 '+y[y.length-1]+' 秒。'});
      } else {
        const why=diffs.includes(target)?'这两轮同时改变了'+diffs.join('、')+'，无法单独比较'+target+'。':'这两轮的'+target+'相同，改变的是'+diffs.join('、')+'。';
        wrong.push({label,why});
      }
    }));
    const none={label:'没有符合条件的两轮',why:hasPair?'还可以再逐列核对。'+valid[0].label+'仅有'+target+'不同。':'每轮在其他设置上的组合都不同。想单独比较'+target+'，可以复制甲的设置，只切换'+target+'再测。'};
    const good=valid[0]||none;
    const others=shuffle(wrong,r).slice(0,hasPair?2:3);
    if(hasPair) others.push(none);
    return answer({
      name, focus:'选择对照',
      brief:'每轮都要'+job+'，表外条件保持一致。你想直接比较两种'+target+'设置下的耗时。每行代表一轮独立测试。',
      cols:['轮次',...fields.map(f=>f[0]),'秒'],rows,
      ask:'表里有没有两轮只改变了“'+target+'”，其余设置完全相同？找出这两轮，或选择“没有符合条件的两轮”。',
      explain:(hasPair?good.label+'符合条件。':'没有符合条件的两轮。')+good.why+' 耗时差距的大小不能用来挑选对照。要了解结果是否稳定，还可以重复测试。',
      hint:'先遮住耗时和要研究的那一列，把其余设置完全相同的轮次放在一起，再看目标列有没有变化。',
      tip:'练控制变量。给表格圈出目标列和结果列，其余列完全一致的两行才有可能组成合适的对照。'
    },good,others,r);
  }
  packs.evidence = {
    title:'判断证据够不够',
    problem:'我看得懂数字，却拿不准两组结果能不能直接比。',
    intro:'从日常记录中找出影响比较的条件，检查一个结论有多少依据。',
    skill:'分组比较与控制变量',
    lesson:['写下你想比较的条件和想观察的结果。把同时变化的其他条件圈出来。','两批对象的类别比例不同时，选一套共同的数量，分别乘以各类平均值。相加后除以总数，再比较。','比较单项设置时，找其他条件相同、只有目标设置不同的两轮。缺少这组记录时，说明还需补测什么。'],
    example:'两家店做小单都要 2 分钟，大单都要 8 分钟。甲店接了 8 个小单和 2 个大单，平均 3.2 分钟。乙店的比例相反，平均 6.8 分钟。如果都接 5 个小单和 5 个大单，两店就都是 5 分钟。想再比较两套点单界面，还要让客流、人员等条件尽量相同。',
    field:'明天找一句“换了方案，效率提高了”的说法。写出另一个可能同时变化的条件，再说明怎样比较能把它固定下来。',
    study:'先练加权平均和对照实验。遇到两批结果，分别检查样本构成和同时变化的条件。',
    rule:{ask:'表里一行写着“数量 10，平均分钟数 4”，表示这一类有 10 个任务，每个平均用 4 分钟。它们加起来用了多少分钟？',options:['4 分钟','14 分钟','40 分钟','无法确定'],correct:2,explain:'数量乘以每个任务的平均用时就是总用时。10 × 4 = 40 分钟。'},
    make(seed,level,variant){
      const r=rng(seed);
      return (variant%2?compare:weighted)(Math.floor(variant/2),level,r);
    }
  };
})();
