// 每个场景依次给出任务、计量单位、附加要求和候选名称。
packs.choice = (() => {
  const scenes = [
    ['给读书会订场地', '人', '有投影', '河畔 松林 东街 书屋 南山 青禾 临江'],
    ['印一批活动手册', '本', '能送货', '墨点 纸桥 云印 方格 蓝图 新页 小满'],
    ['预约团体合影', '人', '有室内场地', '晨光 快门 初见 胶片 映山 远景 木棉'],
    ['定制纪念徽章', '枚', '能单独包装', '铜星 微光 小鹿 圆点 海风 星野 拾贝'],
    ['安排团队培训', '人', '有录播', '知行 启明 远帆 方舟 望山 星桥 春晖'],
    ['订会议餐盒', '份', '能提供素餐', '青葱 谷雨 小灶 食光 麦田 四季 禾香'],
    ['预约展馆讲解', '人', '有耳机', '城南 西岸 石桥 新城 东港 青谷 北园'],
    ['定制礼品袋', '个', '可印图案', '竹青 布谷 青岚 梧桐 远山 木白 长川']
  ];
  function make(seed, level, variant) {
    const r = rng(seed), int = (a,b) => a + Math.floor(r() * (b-a+1));
    const [name,unit,extra,names] = scenes[variant % 8];
    const split = variant % 2 === 1;
    const n = split ? int(4,12)*10 : int(12,40);
    const days = int(3,9), rate = int(5,14);
    const base = split ? (rate+3)*n : int(22,65)*10;
    const step = split ? int(Math.ceil(n/3),n) : int(5,18), budget = base+4*step;
    const labels = shuffle(names.split(' '),r);
    const totalLabel = split ? '总费用' : '报价';
    const conditions = [`本次需要 ${n} ${unit}，一家必须全部接下`, `准备时间最多 ${days} 天`];
    if (level >= 2) conditions.push(`还要求${extra}`);
    if (level === 3) conditions.push(`总费用不超过 ${budget} 元`);
    const brief = conditions.join('，')+'。'+(split
      ? `按实际需要的 ${n} ${unit}计费，每单再付一次固定费。没有其他费用。`
      : '表中报价是本次全部费用。');
    const cols = ['方案',`上限（${unit}）`,'准备天数'];
    if (level >= 2) cols.push(extra);
    cols.push(...(split ? [`元/${unit}`,'固定费（元）'] : ['报价（元）']));

    // 构造边界、低价但违规、单价便宜但总价高的对照。打乱后再独立求解。
    const count = int(2,3);
    const offsets = shuffle([0,2,level===3 ? 4 : 3].slice(0,count),r);
    const reverse = r()<0.55;
    const records = offsets.map((k,i)=>[i===0?n:n+int(1,9), i===1?days:int(1,days-1),true,k,
      reverse ? (k===0 ? rate+int(1,3) : rate-int(0,2)) : rate+int(-2,3)]);
    records.push([n-int(1,3),days-1,true,-1,rate-1],
      [n+int(1,4),days+1,true,r()<0.5?-2:1,rate-1]);
    if (level>=2) records.push([n,days,false,r()<0.5?-3:3,rate-2]);
    if (level===3) records.push([n+2,days-1,true,5,rate+2]);
    const data = shuffle(records,r).map(([cap,d,has,k,unitPrice],i)=>{
      const target = base+k*step;
      const fixed = target-n*unitPrice;
      const price = split ? n*unitPrice+fixed : target;
      const invalid = [];
      if (cap<n) invalid.push(`上限只有 ${cap} ${unit}，还差 ${n-cap} ${unit}`);
      if (d>days) invalid.push(`需要 ${d} 天，超过 ${days} 天的期限`);
      if (level>=2 && !has) invalid.push(`不满足“${extra}”的要求`);
      if (level===3 && price>budget) invalid.push(`费用为 ${price} 元，超出预算 ${price-budget} 元`);
      const row = [labels[i],cap,d,...(level>=2 ? [has?'是':'否'] : []),...(split?[unitPrice,fixed]:[price])];
      const calc = split ? `${n} × ${unitPrice} + ${fixed} = ${price} 元` : `${price} 元`;
      return {row:row.map(String),price,invalid,calc};
    });
    const feasible = data.map((_,i)=>i).filter(i=>!data[i].invalid.length);
    const ranked = [...feasible].sort((a,b)=>data[a].price-data[b].price);
    const correct = ranked[0], best = data[correct].price;
    const options = data.map(({row,price,invalid,calc},i)=>({
      label:row[0],
      why:invalid.length ? invalid.join('，')+'。' :
        `符合全部要求，${totalLabel}为 ${calc}。`+(i===correct?'这是可行方案中的最低价。':`比最低价多 ${price-best} 元。`)
    }));
    const excluded = data.filter(x=>x.invalid.length).map(x=>x.row[0]+x.invalid.join('，')).join('。');
    const comparison = ranked.map(i=>data[i].row[0]+'需付 '+data[i].calc).join('。');
    return {name,brief,cols,rows:data.map(x=>x.row),options,correct,feasible,
      ask:'符合全部要求的方案中，哪一个总费用最低？',
      focus:split?'比较实际总费用':'逐项核对限制条件',
      hint:split?'检查哪些费用按数量收取，哪些只收一次。':'把每项要求写成一列，逐行打勾。注意刚好达到界限的情况。',
      explain:`先排除不符合要求的方案。${excluded}。再按总费用从低到高排列。${comparison}。应选${options[correct].label}。`,
      tip:split?'分别写出数量、单价、一次性费用，统一换算成同一批订单的总价，再比较。':'给每个被排除的方案标出一条违反的要求。再核对一次恰好等于上限或下限的方案。'
    };
  }
  return {
    title:'多条件决策',
    problem:'我做选择时，经常漏掉一个重要条件。',
    intro:'从几份报价中找出所有可行方案，再选出实际花费最低的一项。',
    skill:'先核对硬条件，再比较总成本',
    lesson:['列出必须满足的条件，标清上限、下限以及能否取等号。','逐行检查，给每个淘汰的方案写下一条理由，保留所有符合要求的选项。','统一数量和计费单位，把一次性费用算进去。最后比较总价。'],
    example:'给 10 人租车，必须同坐一辆。8 座车再便宜也应排除。其余两家都是 10 座，一家每人 15 元加 80 元服务费，另一家全包 200 元。前者共 230 元，选全包能省 30 元。',
    field:'下次订行程或选服务时，找三个真实候选。写下非满足不可的条件，圈出合格项，再按同一口径算一次总费用。',
    study:'从必要条件、边界值和约束优化入手。试着放宽一个限制，看看哪些方案重新可选，以及最低费用会怎样变化。',
    rule:{ask:'一次活动最多允许 20 人报名。以下哪个人数刚好达到上限且允许报名？',options:['19 人','20 人','21 人'],correct:1,explain:'“最多 20 人”允许正好 20 人。19 人也允许，但没有达到上限。'},
    make
  };
})();
