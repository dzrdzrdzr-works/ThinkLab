packs.search = (() => {
  // 奇数场景的第二项需要第一项。费用与收益均为题内给定的估计值。
  const scenes = [
    ['安排午休时间','分钟',5,'散步 阅读 整理相册 练字 听播客 拉伸'],
    ['布置社团展台','元',10,'租展板 加装展板灯 印传单 做桌牌 备贴纸 租音箱'],
    ['给阅读角添置用品','元',20,'购书 靠垫 台灯 期刊 绿植 书架'],
    ['编辑旅行短片','分钟',5,'录旁白 为旁白配字幕 调色 剪片头 整理配乐 设计封面'],
    ['安排工作坊经费','元',50,'补充材料 印制手册 布置茶歇 场地装饰 准备奖品 聘请助教'],
    ['整理个人主页','分钟',10,'建相册 为相册加分类 更新简介 校对文章 整理链接 更换头像'],
    ['安排周末家务','分钟',10,'擦窗 整理衣柜 清洁冰箱 浇花 收拾书桌 更换床单'],
    ['筹备社区放映会','元',50,'租屏幕 加装屏幕遮光罩 制作海报 租座椅 备饮水 印节目单']
  ];

  // 将项目依次加入当前所有组合。最多六项，保留超预算的组合作为反例。
  function solve(items, cap, dependency) {
    let sets = [{ids:[],cost:0,score:0}];
    items.forEach(({cost,score},i)=>{
      sets = sets.concat(sets.map(s=>({ids:[...s.ids,i],cost:s.cost+cost,score:s.score+score})));
    });
    const respects = s=>!dependency || !s.ids.includes(dependency.child) || s.ids.includes(dependency.parent);
    sets.sort((a,b)=>b.score-a.score || a.cost-b.cost);
    const affordable = sets.filter(s=>s.cost<=cap);
    const legal = affordable.filter(respects);
    const best = legal[0];
    const trap = dependency ? affordable.find(s=>!respects(s) && s.score>best.score)
      : sets.find(s=>s.cost>cap && s.score>best.score && s.ids.length<=3 && s.cost<=cap*1.4);
    return {legal,best,trap,sets};
  }

  function make(seed,level,variant) {
    const r=rng(seed), int=(lo,hi)=>lo+Math.floor(r()*(hi-lo+1));
    const [name,unit,scale,labels]=scenes[variant%8];
    const n=level+3, needs=variant%2===1;
    const names=labels.split(' ');
    const active=needs?[...names.slice(0,2),...shuffle(names.slice(2),r).slice(0,n-2)]:shuffle(names,r).slice(0,n);
    let items,cap,dep,result;
    for(let attempt=0;attempt<=100;attempt++){
      // 固定的可验证实例保证有界生成。其他实例按可解性、唯一性和反例筛选。
      const fallback=attempt===100;
      cap=(fallback?10:int(10,14))*scale;
      items=shuffle(active.map((label,i)=>({
        label,cost:(fallback?[5,4,6,7,8,9][i]:int(3,9))*scale,
        score:fallback?[9,15,12,16,18,19][i]:int(4,18)
      })),r);
      const idx=label=>items.findIndex(x=>x.label===label);
      dep=needs?{parent:idx(names[0]),child:idx(names[1])}:null;
      result=solve(items,cap,dep);
      const {legal,best,trap}=result;
      if(best.ids.length>=2 && best.ids.length<=3 && best.score>legal[1].score && trap &&
        legal.some(s=>s.score>0 && s.score<legal[1].score) &&
        (!needs || legal.some(s=>s.ids.includes(dep.child)))) break;
    }
    const {legal,best,trap,sets}=result;
    const label=i=>items[i].label;
    const list=s=>s.ids.map(label).join('、');
    const summary=s=>`选${list(s)}，共 ${s.cost} ${unit}，得 ${s.score} 分`;
    const prerequisite=needs?`选“${names[1]}”时必须同时选“${names[0]}”，两项都要${unit==='元'?'计费':'计时'}，分数都算。单选“${names[0]}”也允许。`:'各项目之间没有依赖。';
    const brief=`你有 ${cap} ${unit}。每个项目最多选一次，必须完整完成。所选项目的消耗相加，不能超出额度，可以有剩余。收益分数也直接相加。${prerequisite}`;
    const focus=needs?'处理项目依赖':'比较多种组合';
    const hint=needs?'把有前提的项目分成选和不选两种情况。选它时，记得把前提的消耗也算进去。':'先试一个单项高分的方案，再暂时拿掉它，看腾出的额度能否容纳总分更高的组合。';
    const tip=needs?'给有前提的项目画一条箭头。比较包含该项目和放弃该项目时各自最好的方案。':'找到一组可行解后，尝试用两项替换其中一项，同时核对总消耗和总分。';
    const pivot=needs?dep.child:items.reduce((top,x,i)=>x.score>items[top].score?i:top,0);
    const withItem=legal.find(s=>s.ids.includes(pivot)),withoutItem=legal.find(s=>!s.ids.includes(pivot));
    const explain=`按是否选择“${label(pivot)}”分两组。选它时分数最高的做法是${summary(withItem)}。不选它时最好可以${summary(withoutItem)}。比较两组即可确定最优方案。`;
    const sum=key=>best.ids.map(i=>items[i][key]).join(' + ');
    const proof=`最优组合为${list(best)}。消耗 ${sum('cost')} = ${best.cost} ${unit}，剩余 ${cap-best.cost} ${unit}。收益 ${sum('score')} = ${best.score} 分。次优组合为${list(legal[1])}，低 ${best.score-legal[1].score} 分。`;
    const lower=legal.find(s=>s.score>0 && s.score<legal[1].score);
    // 错项既可来自次优组合，也可来自违规组合，避免靠分值排序猜答案。
    const alternatives=[legal[1],lower,trap];
    const above=sets.filter(s=>s.score>best.score && s.score!==trap.score).reverse();
    const extra=above.find(s=>s.cost<=cap*1.45);
    if(extra && r()<0.5) alternatives[1]=extra;
    if(!needs && r()<0.25){
      const third=legal.find(s=>s.score>0 && s.score<lower.score);
      if(third) alternatives[2]=third;
    }
    const options=shuffle([best,...alternatives],r).map(s=>{
      let why;
      if(s===best) why='这正是最高可行收益。';
      else if(s.score<best.score) why=`例如${summary(s)}。这组可行，不过还可以再提高 ${best.score-s.score} 分。`;
      else {
        const issue=s.cost>cap?`超过额度 ${s.cost-cap} ${unit}`:`选了“${names[1]}”却漏掉了必需的“${names[0]}”`;
        why=`例如${summary(s)}，但${issue}。没有符合全部规则的组合能达到此分数。`;
      }
      return {label:s.score+' 分',why};
    });
    return {
      name,brief,cols:['项目',unit==='元'?'花费（元）':'用时（分钟）','收益（分）'],
      rows:items.map(x=>[x.label,String(x.cost),String(x.score)]),
      check:{
        ask:'你会选择哪些项目，使总收益最高？请勾选完整组合。',
        options:items.map(x=>x.label),correct:best.ids,explain,skill:focus,tip,multi:true
      },
      ask:'满足全部要求时，最高总收益是多少？',options,
      correct:options.findIndex(o=>o.label===best.score+' 分'),explain:proof,hint,focus,tip
    };
  }
  return {
    title:'组合优化',
    problem:'时间和预算有限，我常常选完才发现还有更好的搭配。',
    intro:'在有限额度内搭配多个项目，比较总收益，同时检查有没有漏掉必需的前提。',
    skill:'分情况比较可行组合',
    reference:'每一行代表一个完整项目，只能选或不选。总消耗等于所选各项消耗之和，刚好等于限额也可以。总收益按分数相加，剩余额度不加分。如果乙要求甲，选乙就要同时选甲，两项各计一次。只选甲仍然允许。题目中的分值已给定，无需自行估价。',
    lesson:[
      '先选一个影响大的项目，把所有方案分成包含它和不包含它两组。两组都要检查。',
      '每加入一项，就更新剩余额度和得分。如果它依赖另一个项目，一并核对。超出额度的组合可以直接划掉。',
      '分别记录两组的最高分和对应组合。比较总分，最后再核对一次所选项目、消耗和前提。'
    ],
    example:'有 60 分钟。甲用 50 分钟得 9 分，乙和丙各用 30 分钟得 6 分。先选单项最高的甲，只能得 9 分。放弃甲后，乙和丙一起得 12 分。若增加“选丙必须同时选甲”，丙就无法在限时内完成，甲才是最优选择。',
    field:'下次安排一个空闲下午，列出四件想做的事，估算耗时并给重要性打分。分别试一次保留和放弃最耗时的那件事，比较两种安排。真实任务若有重叠收益，先调整评分。',
    study:'先练习枚举和排除超额组合，再学习 0/1 背包问题。试着按剩余时间整理已算过的最高收益。遇到前置要求时，还要记录哪些项目已经选中。',
    rule:{ask:'每项只能选一次，乙要求同时选甲。甲耗时 20 分钟，乙耗时 10 分钟。两项恰好用完 30 分钟额度。哪种说法正确？',options:['只能选乙','甲和乙可以一起选，也可以只选甲','必须剩下一点时间，所以不能一起选'],correct:1,explain:'总用时正好等于额度时仍然可行。乙需要甲，甲可以单独完成。'},
    make
  };
})();
