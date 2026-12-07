const assert = require('node:assert/strict');

// 从题面和展示的表格重算，避免直接复用生成器的内部数据或判分规则。
module.exports = pack => {
  const scenarios = new Set();
  for (let variant=0;variant<8;variant++) {
    for (let level=1;level<=3;level++) {
      const winners = new Set(), prices = new Set();
      for (let seed=1;seed<=100;seed++) {
        const q = pack.make(seed,level,variant);
        assert.equal(JSON.stringify(q),JSON.stringify(pack.make(seed,level,variant)));
        scenarios.add(q.name);
        const n = Number(q.brief.match(/需要 (\d+)/)[1]);
        const days = Number(q.brief.match(/最多 (\d+) 天/)[1]);
        const budget = level===3 ? Number(q.brief.match(/不超过 (\d+) 元/)[1]) : Infinity;
        const feeIdx = level>=2 ? 4 : 3;
        const valid = [];
        assert.equal(q.options.length,q.rows.length);
        assert.equal(new Set(q.options.map(o=>o.label)).size,q.rows.length);
        if(level>=2) assert.ok(q.brief.includes(q.cols[3]));
        for(const [i,row] of q.rows.entries()){
          assert.equal(row.length,q.cols.length);
          assert.equal(q.options[i].label,row[0]);
          assert.ok(q.options[i].why.length>0);
          assert.ok(row.slice(feeIdx).every(x=>Number(x)>=0));
          const cost = variant%2 ? n*Number(row[feeIdx])+Number(row[feeIdx+1]) : Number(row[feeIdx]);
          if(Number(row[1])>=n && Number(row[2])<=days && (level===1 || row[3]==='是') && cost<=budget)
            valid.push({i,cost});
        }
        assert.ok(valid.length>=2 && valid.length<q.rows.length);
        assert.deepEqual(Array.from(q.feasible),valid.map(x=>x.i));
        valid.sort((a,b)=>a.cost-b.cost);
        assert.ok(valid[0].cost<valid[1].cost);
        assert.equal(q.correct,valid[0].i);
        assert.ok(q.explain.includes(q.options[q.correct].label));
        winners.add(q.correct);
        prices.add(valid[0].cost);
      }
      assert.ok(winners.size>=2 && prices.size>=2);
    }
  }
  assert.equal(scenarios.size,8);
};
