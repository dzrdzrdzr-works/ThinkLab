packs.logic = (() => {
  const scenes = [
    ['书店的橱窗', '店员在挑选橱窗摆件', '木船 纸鹤 沙漏 台灯 地球仪 画框 风车 书签 花瓶 邮筒'],
    ['露营夜的歌单', '营地正在挑选合唱曲目', '微风 海岸 旧桥 星河 回声 初雪 候鸟 青苔 细雨 晨光'],
    ['咖啡店的试吃盒', '店长在挑选试吃点心', '蛋挞 曲奇 麻薯 泡芙 松饼 枣糕 布丁 桃酥 麻花 米糕'],
    ['旧城徒步路线', '向导在挑选沿途的打卡点', '钟楼 花市 石桥 书院 老街 茶馆 戏台 渡口 画廊 码头'],
    ['周末电影放映', '社团在挑选放映的短片', '归途 潮汐 小镇 飞鸟 秋收 长夜 月台 灯塔 雾岛 来信'],
    ['市集限定贴纸', '画师在挑选贴纸的图案', '橙子 云朵 月亮 风筝 竹叶 雪花 纸船 气球 雨伞 彩虹'],
    ['桌游节的体验区', '主办方在挑选体验项目', '拼图 猜词 数独 华容道 七巧板 围棋 翻牌 象棋 魔方 接龙'],
    ['阳台花架', '花店在挑选展示的植物', '薄荷 罗勒 吊兰 绿萝 文竹 兰花 茉莉 迷迭香 月季 矮牵牛']
  ];
  const reference = '每项只有选和不选两种状态。每行都是单向约定。左边成立时，右边必须成立。左边不成立时，这一行不再限制右边，其他行仍要遵守。所有合规安排都成立才叫必然，至少一种合规安排成立就叫可能。';
  function make(seed,level,variant) {
    const r=rng(seed), odd=variant%2===1;
    const [name,setting,pool]=scenes[variant];
    const names=shuffle(pool.split(' '),r);
    // 正负整数代表选入和不选，同一条件可等价地写成逆否形式。
    const item=x=>names[Math.abs(x)-1], say=x=>(x>0?'选':'不选')+'「'+item(x)+'」';
    const chain=[1];
    for(let i=2;i<=level+2;i++) chain.push((i===level+2 || level>=2) && r()<0.5 ? -i : i);
    const z=chain[chain.length-1], a=Math.abs(z)+1, b=a+1, c=b+1, p=c+1, t=p+1;
    const steps=chain.slice(1).map((x,i)=>[chain[i],x]);
    // 第三档要求至少使用一次逆否推理。解释照实际题面指出方向。
    const reversed=level===3?Math.floor(r()*steps.length):-1;
    const rules=steps.map(([u,v],i)=>i===reversed?[-v,-u]:[u,v]);
    rules.push([t,z]);
    if (odd) rules.push([a,-z],[b,a],[c,r()<0.5?a:b],[p,z]);
    else rules.push([a,z],[b,a],[c,r()<0.5?a:b]);
    const rows=shuffle(rules,r).map(([u,v])=>[say(u),say(v)]);
    const brief=setting+'。已确定'+say(1)+'。表中每行都必须遵守，只在左侧条件满足时要求右侧成立。没有其他限制，数量不限。';
    const chainText=chain.map(say).join(' → ')+ '。' + (reversed<0?'':(()=>{
      const [u,v]=steps[reversed];
      return '其中，若'+say(-v)+'就得'+say(-u)+'，这与已知的“'+say(u)+'”冲突，故必须'+say(v)+'。';
    })());
    const arrangement=chosen=>'只选'+chosen.filter(x=>x>0).map(x=>'「'+item(x)+'」').join('、')+'，其余都不选';
    const base=arrangement(chain);
    const optional=r()<0.25;
    const probe=optional?t:odd?z:chain[1+Math.floor(r()*(chain.length-2))];
    const status=optional?'选和不选都可以':probe>0?'必须选':'必须不选';
    const states=shuffle(['必须选','必须不选','选和不选都可以'],r);
    const check={
      ask:'根据全部约定，「'+item(probe)+'」的状态是什么？',
      options:states,correct:[states.indexOf(status)],multi:false,
      explain:optional?base+'符合约定。再加上「'+item(t)+'」也合规，因为它要求的“'+say(z)+'”已经满足。两种安排都可行。':chainText+'所以对「'+item(probe)+'」的判断是“'+status+'”。',
      skill:'区分已确定和仍可选择的条件',
      tip:'画三列，分别写必选、必不选和待定。每用一条约定，都检查触发条件是否成立。想确认某项待定，就各找一个选它和不选它的完整例子。'
    };
    let options,explain;
    if (odd) {
      const witness=arrangement([...chain,p]);
      const trace=x=>{
        const path=[x];
        while(path[path.length-1]!==-z) path.push(rules.find(([u])=>u===path[path.length-1])[1]);
        return path.map(say).join(' → ')+'，与已经确定的“'+say(z)+'”冲突。';
      };
      options=[a,b,c,p].map(x=>({label:item(x),ok:x===p,why:x===p?witness+'，逐行检查都符合约定。':trace(x)}));
      explain=chainText+'假如'+say(a)+'，就要求'+say(-z)+'，产生矛盾。选「'+item(b)+'」或「'+item(c)+'」也都会要求'+say(a)+'。剩下的「'+item(p)+'」确实可选，例如'+witness+'。';
    } else {
      const both=arrangement([...chain,a,b,c]);
      options=[z,...[a,b,c].map(x=>r()<0.5?-x:x)].map(x=>({
        label:say(x),ok:x===z,why:x===z?chainText:'有一个反例。'+(x>0?base:both)+'，满足全部约定，却不满足“'+say(x)+'”。'
      }));
      explain=chainText+'其他三项可以改变。'+base+'符合约定，'+both+'也符合约定。对照这两种安排，就能排除另外三个结论。';
    }
    const ordered=shuffle(options,r);
    return {name,brief,cols:['如果','那么必须'],rows,check,
      ask:odd?'以下哪一项仍然可以选入？只要存在一种符合全部约定的安排即可。':'下面哪一个结论在每一种合规安排中都成立？',
      options:ordered.map(({label,why})=>({label,why})),correct:ordered.findIndex(o=>o.ok),explain,
      focus:odd?'排除矛盾，验证可能':'找出必然结论',
      hint:odd?'暂时选入一个候选项，沿表检查会带来哪些要求。遇到同一项既要选又不能选时，撤销这次假设。':'从已确定的那一项出发。除了看左边是否已满足，也要看右边是否已被排除。不要因为右边成立就认定左边成立。',
      tip:odd?'为每个被排除的选项写出冲突发生在哪一项，再给保留的选项写一份完整的合规名单。':'每次想说“一定”时，先试着安排一个相反的例子。只要它满足全部约定，就足以推翻这个结论。'};
  }
  return {
    title:'判断哪些结论一定成立',problem:'我常觉得一件事说得通，就认定它一定如此。',intro:'沿着几条约定推导，找出必须成立的结论，并用具体安排验证其余可能。',skill:'条件推理与反例',reference,
    lesson:['把每条“如果甲，那么乙”写成甲 → 乙。从已知事实出发，逐条标记能确定的结果。','乙不成立时，甲也不能成立。反过来，乙成立并不能证明甲，甲不成立也不能排除乙。','检验一个猜想时，先假设它成立。若推出矛盾就排除它。若想证明它可能，就列出一种满足全部约定的安排。'],
    example:'茶会规定，选柠檬就要选红茶，选红茶就要备杯子。已知备了杯子，不能断定选了柠檬。只备杯子也符合两条规定。如果确定没有杯子，红茶和柠檬都不能选。',
    field:'下次看到“做了甲就会有乙”的说法，写下一个有乙却没有甲的具体情形，检查原话有没有排除这种可能。',
    study:'从充分条件、必要条件和逆否命题学起。拿两条活动规则，分别写出一个符合规则的例子和一个违反规则的例子，再练习串联三条规则。',
    rule:{ask:'一条约定写着“如果选海报，那么必须选相框”。以下哪种搭配违反这一条约定？',options:['选海报，也选相框','选海报，不选相框','不选海报，只选相框'],correct:1,explain:'选海报时，必须同时选相框。没有选海报时，这条约定对相框没有要求。'},
    make
  };
})();
