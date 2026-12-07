const assert=require('node:assert/strict');

// 只读取用户看到的额度、依赖和表格，以位掩码独立核算所有组合。
module.exports=pack=>{
  const names=new Set(), childSelected=new Set(), winners=new Set(), topics=new Set();
  assert.ok(pack.reference && pack.example && pack.study);
  for(let v=0;v<8;v++) for(let level=1;level<=3;level++){
    const scores=new Set();
    for(let seed=1;seed<=100;seed++){
      const q=pack.make(seed,level,v);
      assert.equal(JSON.stringify(q),JSON.stringify(pack.make(seed,level,v)));
      assert.equal(q.rows.length,3+level);
      assert.equal(q.check.multi,true);
      assert.ok(!q.feasible && q.check.tip && q.check.skill && q.check.explain);
      const labels=Array.from(q.rows,row=>row[0]);
      assert.deepEqual(Array.from(q.check.options),labels);
      assert.equal(new Set(labels).size,labels.length);
      const limit=Number(q.brief.match(/你有 (\d+) /)[1]);
      const rule=q.brief.match(/选“([^”]+)”时必须同时选“([^”]+)”/);
      assert.equal(Boolean(rule),v%2===1);
      const [child,parent]=rule?[labels.indexOf(rule[1]),labels.indexOf(rule[2])]:[-1,-1];
      if(rule)assert.ok(child>=0 && parent>=0 && child!==parent);
      const legal=[],forbidden=[];
      for(let mask=0;mask<(1<<labels.length);mask++){
        const ids=[];
        let cost=0,value=0;
        for(let i=0;i<labels.length;i++)if(mask&(1<<i)){
          ids.push(i);
          cost+=Number(q.rows[i][1]);
          value+=Number(q.rows[i][2]);
        }
        if(cost>limit)continue;
        if(ids.includes(child) && !ids.includes(parent))forbidden.push(value);
        else legal.push({ids,value});
      }
      legal.sort((a,b)=>b.value-a.value);
      assert.ok(legal[0].value>legal[1].value);
      assert.ok(legal[0].ids.length>=2);
      if(rule){
        assert.ok(Math.max(...forbidden)>legal[0].value);
        assert.ok(legal.some(s=>s.ids.includes(child)));
        childSelected.add(legal[0].ids.includes(child));
      }
      assert.deepEqual(Array.from(q.check.correct),legal[0].ids);
      const options=Array.from(q.options,o=>o.label);
      assert.equal(new Set(options).size,4);
      assert.equal(options[q.correct],legal[0].value+' 分');
      assert.ok(q.options.every(o=>o.why.length>0));
      assert.ok(q.explain.includes(legal[0].value+' 分'));
      names.add(q.name);topics.add(q.focus);scores.add(legal[0].value);winners.add(q.correct);
    }
    assert.ok(scores.size>=5);
  }
  assert.equal(names.size,8);
  assert.equal(topics.size,2);
  assert.equal(childSelected.size,2);
  assert.equal(winners.size,4);
};
