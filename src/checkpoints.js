// Add a separately scored intermediate decision without changing legacy generators.
function checkpoint(a,q){
  const r=rng(a.seed ^ 0x71ac39d1);
  function single(ask,answer,alternatives,explain,skill,tip){
    const labels=[...new Set([answer,...alternatives].map(String))].slice(0,4);
    const options=shuffle(labels,r);
    return {ask,options,correct:[options.indexOf(String(answer))],explain,skill,tip,multi:false};
  }
  if(a.k==='choice'){
    const options=q.options.map(o=>o.label);
    return {ask:'哪些方案满足全部硬性要求？请选全。',options,correct:q.feasible.slice(),
      explain:'逐项核对要求后，可保留'+q.feasible.map(i=>options[i]).join('、')+'。',
      skill:'筛选可行方案',tip:'把每个硬性要求单独列一栏，逐行勾选。特别检查恰好等于上限或下限的情况。',multi:true};
  }
  if(a.k==='planning'){
    // Find the first join and compute its start from the displayed dependency table.
    const end=new Map(),finish=[];
    let join,starts;
    for(const [task,need,duration] of q.rows){
      const deps=need==='无'?[]:need.split('、');
      const start=Math.max(0,...deps.map(k=>end.get(k)));
      if(!join&&deps.length>1){join=task;starts=deps.map(k=>[k,end.get(k)]);}
      const time=start+parseInt(duration,10);
      end.set(task,time);finish.push(time);
    }
    const times=starts.map(x=>x[1]),start=Math.max(...times);
    const others=[Math.min(...times),times.reduce((s,x)=>s+x,0),end.get(join),...finish,start+1];
    return single('按原安排，从第 0 分钟算起，“'+join+'”最早能在第几分钟开始？',
      start+' 分钟',others.map(t=>t+' 分钟'),
      starts.map(([name,t])=>name+'在第 '+t+' 分钟完成').join('，')+'。要等所有前置工作结束，所以第 '+start+' 分钟才能开始。',
      '核对汇合时间','标出每项前置工作的完成时刻，等最后一个完成再开始下一步。');
  }
  if(a.k==='evidence'&&a.v%2===0){
    // The question names the source of weights first and the source of durations second.
    const [old,fresh]=Array.from(q.ask.matchAll(/“([^”]+)”/g),m=>m[1]);
    const kinds=[...new Set(q.rows.map(row=>row[1]))].sort();
    const kind=kinds[Math.floor(r()*kinds.length)];
    const [, ,count,oldTime]=q.rows.find(row=>row[0]===old&&row[1]===kind);
    const [, ,newCount,time]=q.rows.find(row=>row[0]===fresh&&row[1]===kind);
    const total=count*time;
    const others=[newCount*time,count*oldTime,newCount*oldTime,total+Number(time),total-Number(time)];
    return single('按题目指定的比例和用时估算，这 100 个任务中，“'+kind+'”这一类合计占多少分钟？',
      total+' 分钟',others.map(t=>t+' 分钟'),
      '取'+old+'的 '+count+' 个和'+fresh+'每个 '+time+' 分钟，相乘得到 '+total+' 分钟。',
      '为同类任务匹配数量与用时','先标记哪批提供数量、哪批提供每项用时，再按类别逐行相乘。');
  }
  if(a.k==='evidence'){
    const target=q.ask.match(/“([^”]+)”/)[1];
    const options=shuffle(q.cols.slice(1),r);
    const correct=options.map((_,i)=>i).filter(i=>options[i]!==target&&options[i]!=='秒');
    const labels=correct.map(i=>options[i]).join('、');
    return {ask:'想单独比较“'+target+'”对耗时的影响，两轮中哪些列必须相同？请选全。',options,correct,
      explain:'应固定'+labels+'。“'+target+'”需要变化，“秒”是观察结果，可以相同也可以不同。',
      skill:'识别需要固定的条件',tip:'把目标设置和观察结果分别圈出，再逐项核对其余设置。',multi:true};
  }
  throw Error('此题缺少中间判断');
}
