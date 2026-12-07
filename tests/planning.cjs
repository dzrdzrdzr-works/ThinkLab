const assert = require('node:assert/strict');
module.exports = pack => {
  const keys = new Set();
  for (let seed=1;seed<=96;seed++) for (let level=1;level<=3;level++) for(let variant=0;variant<8;variant++) {
    const q = pack.make(seed,level,variant);
    assert.equal(JSON.stringify(q),JSON.stringify(pack.make(seed,level,variant)));
    assert.equal(q.rows.length,[4,6,7][level-1]);
    assert.equal(q.options.length,4);
    assert.equal(new Set(q.options.map(o=>o.label)).size,4);
    keys.add(q.correct);
    // 仅使用用户可见的表格逐行模拟结束时刻，独立于出题时的路径枚举。
    function finish(task='',cut=0) {
      const done = new Map();
      for(const [name,before,t] of q.rows) {
        const wait = before==='无' ? 0 : Math.max(...before.split('、').map(n=>done.get(n)));
        const duration = parseInt(t,10)-(name===task?cut:0);
        assert.ok(Number.isFinite(wait) && duration>0);
        done.set(name,wait+duration);
      }
      return Math.max(...done.values());
    }
    const baseline = finish();
    const scores = q.options.map(o=>{
      assert.ok(o.why);
      if (variant%2===0) return Math.abs(parseInt(o.label,10)-baseline);
      const [,name,n] = o.label.match(/^(.+)缩短 (\d+) 分钟$/);
      assert.ok(q.rows.some(row=>row[0]===name));
      const end = finish(name,+n);
      assert.ok(o.why.includes('调整后需要 '+end+' 分钟'));
      return end;
    });
    const best = Math.min(...scores);
    if (variant%2===0) assert.equal(best,0);
    else assert.ok(best < baseline);
    assert.equal(scores.filter(x=>x===best).length,1);
    assert.equal(scores[q.correct],best);
    assert.ok(q.explain.includes(baseline+' 分钟'));
  }
  assert.equal(keys.size,4);
};
