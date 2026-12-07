const assert = require('node:assert/strict');

module.exports = lessons => {
  const answers = {
    choice: ['只有甲', '乙便宜 ' + (6*18 + 24 - 6*21) + ' 元'],
    planning: [Math.max(9+6,18)+5+' 分钟', '合并省 5 分钟'],
    evidence: [((6*5+4*15)/10)+' 分钟', '薄纸快速'],
    logic: ['小叶没选摄影课', '乙可报也可不报'],
    risk: [(100*10/(80-30))+'%', '甲，平均 '+((3*8+20)/4)+' 分钟'],
    search: [Math.max(10,8+7)+' 分', '选甲和丙']
  };
  const unique = new Set();
  const text = s => {
    assert.equal(typeof s, 'string');
    assert.ok(s.trim() && !/<[^>]*>|https?:\/\//i.test(s));
  };
  assert.deepEqual(Object.keys(lessons).sort(), Object.keys(answers).sort());
  for (const [key,pair] of Object.entries(lessons)) {
    assert.equal(pair.length, 2);
    for (const [i, lesson] of pair.entries()) {
      for (const field of ['title','subject','when','example','mistake','field']) text(lesson[field]);
      assert.ok(!unique.has(lesson.title));
      unique.add(lesson.title);
      assert.equal(lesson.steps.length, 3);
      assert.equal(new Set(lesson.steps).size, 3);
      lesson.steps.forEach(text);
      const {ask,options,correct,explain} = lesson.quiz;
      text(ask);
      text(explain);
      assert.ok(options.length >= 3);
      options.forEach(text);
      assert.equal(new Set(options).size, options.length);
      assert.ok(Number.isInteger(correct) && correct >= 0 && correct < options.length);
      assert.equal(options[correct], answers[key][i], lesson.title);
    }
  }
  assert.equal(unique.size, 12);
};
