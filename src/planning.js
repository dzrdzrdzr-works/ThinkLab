packs.planning = (() => {
  // 每组依次提供两条工作线、独立准备、合并处理和最后一步。
  const scenes = [
    ['准备直播', '搭景', '调灯', '接线', '调音', '核对提词稿', '联合试录', '开播检查'],
    ['发出一批订单', '分拣', '装箱', '整理单据', '复核单据', '安排车辆', '核对箱单', '装车'],
    ['开设临时展览', '布置展墙', '挂画', '安装投影', '调试投影', '备好导览册', '检查展区', '开馆验收'],
    ['交付活动海报', '整理文案', '校对文案', '绘制插图', '调整配色', '核对署名', '合成初稿', '导出成品'],
    ['布置读书会', '摆放座椅', '贴座位号', '搭台', '摆放讲桌', '整理签到册', '检查会场', '入场准备'],
    ['发布一集播客', '剪辑人声', '调整音量', '选配音乐', '剪辑音乐', '编写简介', '混音', '打包上传'],
    ['布置市集摊位', '搭起货架', '摆放商品', '摆放展板', '贴好海报', '清点包装袋', '调整陈列', '开摊检查'],
    ['交付培训材料', '整理讲义', '校对讲义', '制作插图', '校对插图', '核对名单', '图文排版', '打包交付']
  ];
  const graphs = [
    {0:[], 1:[0], 2:[], 6:[1,2]},
    {0:[], 1:[0], 2:[], 3:[2], 4:[], 6:[1,3,4]},
    {0:[], 1:[0], 2:[], 3:[2], 4:[], 5:[1,3], 6:[4,5]}
  ];
  function make(seed, level, variant) {
    const r = rng(seed);
    const draw = (a,b) => a + Math.floor(r() * (b-a+1));
    const [name,...labels] = scenes[variant];
    const deps = graphs[level-1], ids = Object.keys(deps).map(Number);
    const speed = variant % 2 === 1;
    const time = n => n + ' 分钟';
    // 每条从起点通往最后一步的路径都必须完成。枚举路径便于逐条解释。
    function pathsTo(i) {
      return deps[i].length ? deps[i].flatMap(j => pathsTo(j).map(p => [...p,i])) : [[i]];
    }
    const paths = pathsTo(6);
    let durations, lengths, total, choices, explain;
    for (;;) {
      durations = labels.map(() => draw(10,22));
      if (level > 1) durations[4] = draw(20,level === 2 ? 38 : 52);
      lengths = paths.map(p => p.reduce((n,i) => n + durations[i],0));
      if (new Set(lengths).size !== paths.length) continue;
      total = Math.max(...lengths);
      if (!speed) break;
      // 永远提供最后一步和三个前置步骤。只保留有唯一最佳选项的题。
      const actions = [...shuffle(ids.slice(0,-1),r).slice(0,3),6];
      choices = actions.map(i => {
        const cut = draw(2,Math.min(12,durations[i]-1));
        const after = lengths.map((n,j) => n - (paths[j].includes(i) ? cut : 0));
        const end = Math.max(...after);
        const gain = total-end;
        const reason = gain === 0 ? '原本决定工期的工作线没有缩短。'
          : gain < cut ? '另一条工作线也要等完，实际只能提前 ' + time(gain) + '。'
          : '总工期也缩短 ' + time(gain) + '。';
        return {label:labels[i] + '缩短 ' + time(cut), why:reason + '调整后需要 ' + time(end) + '。',end};
      });
      const best = Math.min(...choices.map(o => o.end));
      if (choices.filter(o => o.end === best).length === 1 && choices.filter(o=>o.end<total).length>=2) break;
    }
    const detail = paths.map((p,j) => p.map(i => labels[i]).join(' → ') + '共 ' + time(lengths[j])).join('，');
    explain = detail + '。各条线都要完成，最早用时为其中最长的 ' + time(total) + '。';
    if (speed) {
      const best = Math.min(...choices.map(o => o.end));
      explain += '逐项单独重算，' + choices.map(o => o.label + '后需 ' + time(o.end)).join('，') + '。最短是 ' + time(best) + '。';
      choices.forEach(o => { o.ok = o.end === best; });
    } else {
      const sum = ids.reduce((s,i)=>s+durations[i],0);
      const other = Math.max(...lengths.filter(n=>n<total));
      const wrong = [
        [sum, '这是所有工作逐项相加的时间。独立小组可以同时开工。'],
        [other, '这条工作线只需这么久，但还有一条工作线未能及时完成。'],
        [total-durations[6], '此时刚好能开始' + labels[6] + '，还需 ' + time(durations[6]) + '。'],
        [total+durations[6], '最后一步已经包含在最长工作线内，无需再加一次。']
      ];
      const unique = new Map(wrong.slice().reverse());
      choices = [{label:time(total),why:'这个用时覆盖了所有前置工作和最后一步，也利用了能同时进行的时间。',ok:true},
        ...[...unique].reverse().slice(0,3).map(([n,why])=>({label:time(n),why,ok:false}))];
    }
    const ordered = shuffle(choices,r);
    return {
      name,
      brief:'从现在开始计时。表中列出了全部工作，每项都有独立人员和设备。只需等待表中指定的前置工作全部完成，满足条件就立即开始，无其他等待。' + labels[6] + '完成即结束。' + (speed?'只能选一项提速，其他耗时保持不变。':''),
      cols:['工作','必须先完成','耗时'],
      rows:ids.map(i=>[labels[i],deps[i].map(j=>labels[j]).join('、') || '无',time(durations[i])]),
      ask:speed?'哪一项调整能让全部工作最早结束？':'完成全部工作最快需要多久？',
      options:ordered.map(({label,why})=>({label,why})),
      correct:ordered.findIndex(o=>o.ok),explain,
      hint:speed?'每次只改一行。重新检查所有必须等待的工作，看看最终能提前几分钟。':'从第 0 分钟开始，在每行旁写下最早结束时间。遇到多个前置条件，检查哪一项最后完成。',
      focus:speed?'比较提速效果':'估算最早完工时间',
      tip:speed?'给每种提速方案单独画一条时间线，圈出调整后最后完成的前置工作，再比较最终工期。':'把能同时开工的任务分行写。每一行都标出开始和结束时间，汇合处检查有没有漏等或重复相加。'
    };
  }
  return {
    title:'找出决定工期的步骤',
    problem:'我把每一步的时间都算过了，为什么安排还是会延期？',
    intro:'判断哪些事可以同时做、什么时候能完成，以及把时间省在哪里最有用。',
    skill:'关键路径法',
    lesson:['写下每一步必须等的事。没有前置条件、也不争用同一资源的事可以同时开始。','从第 0 分钟往后算。每一步的最早完成时间，等于前置步骤中最晚的完成时间加上这一步的耗时。','从终点倒着找每次让大家等得最久的那条线。改一个耗时再重算，原来较快的那条线也可能成为瓶颈。'],
    example:'两组人同时布置餐桌和准备餐点，分别要 20 和 15 分钟。两组都完成后还要摆盘 5 分钟，最快共用 25 分钟。即使布置餐桌节省 8 分钟，也要等餐点备好，最后用时 20 分钟，只提前了 5 分钟。',
    field:'挑明天一件需要多人配合的事，写下每一步在等谁。先估算最早结束时间，再选一个想加快的步骤重算。结束后核对实际等得最久的是哪一步。',
    study:'先学任务依赖图和关键路径法。拿自己的日程画两条同时进行的任务线，试着让其中一步晚 5 分钟，再判断最终交付会不会跟着推迟。进阶可学如何安排共用同一个人或设备的工作。',
    rule:{ask:'本练习中，每项工作都有独立人员和设备。如果表中写着“必须先完成甲、乙”，这项工作何时可以开始？',options:['甲、乙中任一项完成时','甲和乙都完成时','表中所有排在它上面的工作都完成时'],correct:1,explain:'这里列出的每个前置条件都必须满足。表格的行序不增加额外限制。'},
    make
  };
})();
