const assert = require('node:assert/strict');

module.exports = pack => {
  assert.ok(pack.reference);
  assert.equal(pack.rule.options[pack.rule.correct],'25%');
  const positions = [new Set(),new Set()];
  for(let seed=1;seed<=100;seed++) for(let level=1;level<=3;level++) for(let v=0;v<8;v++){
    const q=pack.make(seed,level,v), c=q.check;
    assert.equal(JSON.stringify(q),JSON.stringify(pack.make(seed,level,v)));
    assert.equal(c.multi,false);
    assert.equal(c.correct.length,1);
    assert.ok(c.skill && c.tip && c.ask && c.explain);
    assert.equal(q.feasible,undefined);
    assert.ok(q.rows.every(row=>row.length===q.cols.length));
    assert.ok(q.options.every(o=>o.label&&o.why));
    for(const opts of [c.options, q.options.map(o=>o.label)]){
      assert.equal(opts.length,4);
      assert.equal(new Set(opts).size,4);
    }
    positions[0].add(c.correct[0]);
    positions[1].add(q.correct);
    const answer=q.options[q.correct].label;
    if(v%2===0){
      const [,scope,flag] = q.ask.match(/只看“([^”]+)”中的“([^”]+)”/);
      assert.ok(c.ask.includes('“'+scope+'”')&&c.ask.includes('“'+flag+'”'));
      const allowed=scope.split('、');
      assert.equal(allowed.length,level===1?1:2);
      assert.equal(q.rows.length,[0,1,2,4][level]);
      let yes=0,n=0;
      for(const row of q.rows){
        if(!allowed.includes(row[0]))continue;
        for(let i=1;i<q.cols.length;i++){
          const [mark,actual]=q.cols[i].split('·');
          if(mark!==flag)continue;
          n+=Number(row[i]);
          if(actual==='是')yes+=Number(row[i]);
        }
      }
      assert.ok(n>yes&&yes>0);
      assert.equal(c.options[c.correct[0]],n+' 条');
      assert.equal(answer,(Math.round(yes*10000/n)/100)+'%');
    }else{
      const columns=q.cols.slice(1).map(x=>{
        const [,state,p]=x.match(/^(.+) (\d+)%$/);
        return {state,p:Number(p)};
      });
      assert.equal(columns.length,level+1);
      assert.equal(columns.reduce((s,x)=>s+x.p,0),100);
      const [,plan,state]=c.ask.match(/固定选“([^”]+)”，仅“([^”]+)”/);
      const j=columns.findIndex(x=>x.state===state);
      assert.ok(j>=0);
      const one=q.rows.find(row=>row[0]===plan);
      assert.equal(c.options[c.correct[0]],(columns[j].p*one[j+1])+' 分钟');
      const ranked=q.rows.map(row=>{
        let minutes=0;
        for(let i=0;i<columns.length;i++) minutes+=columns[i].p*Number(row[i+1]);
        return {name:row[0],minutes};
      }).sort((a,b)=>a.minutes-b.minutes);
      assert.ok(ranked[0].minutes<ranked[1].minutes);
      assert.equal(answer,ranked[0].name);
    }
  }
  assert.ok(positions.every(set=>set.size===4));
};
