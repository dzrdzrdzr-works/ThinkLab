const assert = require('node:assert/strict');

module.exports = pack => {
  assert.equal(pack.rule.options[pack.rule.correct], '40 分钟');
  const positions = new Set(), kinds = new Set();
  for (let seed = 1; seed <= 100; seed++) {
    for (let level = 1; level <= 3; level++) {
      for (let variant = 0; variant < 8; variant++) {
        const q = pack.make(seed, level, variant);
        assert.equal(JSON.stringify(q), JSON.stringify(pack.make(seed, level, variant)));
        assert.ok(q.name && q.brief && q.hint && q.tip && q.explain && q.focus);
        assert.ok(q.rows.every(row => row.length === q.cols.length));
        assert.equal(q.options.length, 4);
        assert.ok(q.options.every(o => o.label && o.why));
        assert.equal(new Set(q.options.map(o => o.label)).size, 4);
        positions.add(q.correct);
        const label = q.options[q.correct].label;
        if (variant % 2 === 0) {
          const [old, fresh] = Array.from(q.ask.matchAll(/“([^”]+)”/g), m => m[1]);
          const original = q.rows.filter(row => row[0] === old);
          const updated = q.rows.filter(row => row[0] === fresh);
          assert.equal(original.length, level === 3 ? 3 : 2);
          for (const group of [original, updated]) {
            assert.equal(group.reduce((s,row) => s + Number(row[2]), 0), 100);
            const observed = group.reduce((s,row) => s + row[2]*row[3], 0)/100;
            assert.ok(q.brief.includes(' '+observed+' 分钟'));
          }
          const minutes = original.reduce((s, [,name,count]) =>
            s + count * updated.find(row => row[1] === name)[3], 0);
          assert.equal(label, (minutes/100)+' 分钟');
        } else {
          const target = q.cols.indexOf(q.ask.split('“')[1].split('”')[0]);
          assert.ok(target > 0 && target < q.cols.length-1);
          assert.equal(q.cols.length, level+3);
          const matches = [];
          for (const a of q.rows) for (const b of q.rows) {
            if (q.rows.indexOf(a) >= q.rows.indexOf(b)) continue;
            const ok = q.cols.every((_,j) => !j || j === q.cols.length-1 ||
              (j===target ? a[j] !== b[j] : a[j] === b[j]));
            if (ok) matches.push(a[0]+' 和 '+b[0]);
          }
          assert.ok(matches.length <= 1);
          kinds.add(matches.length);
          assert.equal(label, matches[0] || '没有符合条件的两轮');
        }
      }
    }
  }
  assert.equal(positions.size, 4);
  assert.equal(kinds.size, 2);
};
