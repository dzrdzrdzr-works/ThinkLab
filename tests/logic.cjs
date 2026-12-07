const assert = require('node:assert/strict');
module.exports = pack => {
  // 只读题面，把每个条目当作一个布尔位，穷举所有名单并逐行检查。
  const positions = new Set(), states = new Set();
  for (let seed=1;seed<=128;seed++) for(let level=1;level<=3;level++) for(let v=0;v<8;v++) {
    const q=pack.make(seed,level,v), bits=new Map();
    assert.equal(JSON.stringify(q),JSON.stringify(pack.make(seed,level,v)));
    assert.equal(new Set(q.options.map(o=>o.label)).size,4);
    assert.equal(q.check.multi,false);
    assert.equal(q.check.correct.length,1);
    function parse(text) {
      const [,verb,name]=text.match(/^(选|不选)「([^」]+)」$/);
      if (!bits.has(name)) bits.set(name,1<<bits.size);
      const bit=bits.get(name);
      return mask=>Boolean(mask&bit)===(verb==='选');
    }
    const initial=parse(q.brief.match(/已确定([^。]+)。/)[1]);
    const rules=q.rows.map(([when,then])=>[parse(when),parse(then)]);
    const valid=[];
    for(let mask=0;mask<2**bits.size;mask++) {
      if(initial(mask)&&rules.every(([left,right])=>!left(mask)||right(mask))) valid.push(mask);
    }
    assert.ok(valid.length>=2);
    const probe=bits.get(q.check.ask.match(/「([^」]+)」/)[1]);
    assert.ok(probe);
    const count=valid.filter(m=>m&probe).length;
    const status=count===0?'必须不选':count===valid.length?'必须选':'选和不选都可以';
    assert.equal(q.check.options[q.check.correct[0]],status);
    states.add(status);
    const answers=q.options.map(({label})=>{
      if(q.ask.includes('仍然可以选入')) {
        assert.ok(bits.has(label));
        return valid.some(mask=>mask&bits.get(label));
      }
      const n=bits.size, test=parse(label);
      assert.equal(bits.size,n);
      return valid.every(test);
    });
    assert.equal(answers.filter(Boolean).length,1);
    assert.equal(answers.indexOf(true),q.correct);
    positions.add(q.correct);
    // 逐一核对解释中明列的完整名单。反例还须确实否定对应选项。
    for(const [i,o] of q.options.entries()) for(const m of o.why.matchAll(/只选(.*?)，其余都不选/g)) {
      let mask=0;
      for(const [,name] of m[1].matchAll(/「([^」]+)」/g)) {
        assert.ok(bits.has(name));
        mask|=bits.get(name);
      }
      assert.ok(valid.includes(mask));
      if(v%2===0) assert.equal(parse(o.label)(mask),false);
      else assert.ok(i===q.correct && (mask&bits.get(o.label)));
    }
  }
  assert.equal(positions.size,4);
  assert.equal(states.size,3);
};
