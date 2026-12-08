import assert from 'node:assert/strict';
import { labs, experiment, pureNash } from '../src/game-theory.mjs';

assert.equal(labs.length,9);
assert.equal(new Set(labs.map(x=>x.id)).size,labs.length);
assert.deepEqual(pureNash([[[1,-1],[-1,1]],[[-1,1],[1,-1]]]),[],'matching pennies has no pure equilibrium');
let count=0,ties=0;
for (const [index,lab] of labs.entries()){
 let outcomes=new Set();
 for(let seed=0;seed<1024;seed++){
  const base=experiment(index,seed),copy=experiment(index,seed);
  assert.deepEqual(copy.options,base.options);
  assert.equal(copy.observe(0),base.observe(0));
  assert.ok(!/(NaN|Infinity)/.test(base.proof.join(' ')));
  assert.ok(base.value>=lab.min && base.value<=lab.max);
  assert.ok(base.winners.length && base.winners.every(i=>Number.isInteger(i)&&i>=0&&i<base.options.length));
  assert.ok(base.strategy&&base.proof.length>=3);
  for(let i=0;i<base.options.length;i++)assert.match(base.observe(i),/\d/);
  if(lab.id==='dilemma'){
   const a=experiment(index,seed,0),tie=experiment(index,seed,2),b=experiment(index,seed,6);
   const reward=a.matrix[0][0][0];
   assert.deepEqual(a.matrix,[[[reward,reward],[0,reward+2]],[[reward+2,0],[1,1]]]);
   assert.deepEqual(b.matrix,[[[reward,reward],[0,reward-4]],[[reward-4,0],[1,1]]]);
   assert.deepEqual([a.winners,tie.winners,b.winners],[[0],[2],[2]]);
  }
  if(lab.id==='nash'){
   const win=base.matrix[0][1][0],at=win-1;
   const games=[at-1,at,at+1].map(p=>experiment(index,seed,p));
   assert.deepEqual(games.map(q=>q.winners),[[0],[2],[1]]);
   const [before,tie,after]=games.map(q=>q.matrix);
   assert.deepEqual([before[0][0],tie[0][0],after[0][0]],[[2,2],[1,1],[0,0]]);
   assert.deepEqual(before[1],after[1]);
   assert.deepEqual(before[0][1],after[0][1]);
  }
  if(lab.id==='align'){
   const gain=Number(base.setting.match(/可获 (\d+) 分/)[1]),safe=Number(base.setting.match(/稳定得 (\d+) 分/)[1]);
   const exact=safe*100/gain;
   if(Number.isInteger(exact)){
    const tie=experiment(index,seed,exact);
    assert.deepEqual(tie.winners,[0,1]);
    assert.match(tie.strategy,/收益相同/);
    ties++;
   }
  }
  if(lab.id==='contest'){
   const [, [,lossA,gainB],[,gainA,lossB]]=base.table; const costA=-lossA,costB=-lossB;
   const p=(gainA+costB)/(costA+gainA+gainB+costB);
   const a=gainA-(costA+gainA)*p,b=(gainB+costB)*p-costB;
   assert.ok(Math.abs(a-b)<1e-10);
   assert.ok(Math.min(a,b)>Math.min(-costA,gainB)&&Math.min(a,b)>Math.min(gainA,-costB));
  }
  for(const value of [lab.min,lab.max]){
   const changed=experiment(index,seed,value);
   assert.equal(changed.scene,base.scene);
   assert.ok(changed.winners.length);
   outcomes.add(changed.winners.join('/'));
  }
  count++;
 }
 if(!['contest','auction'].includes(lab.id))assert.ok(outcomes.size>1,lab.id);
}
assert.ok(ties>0);
console.log('PASS 9 strategy experiments: '+count+' seeded rounds, pure Nash transitions, exact indifference and deterministic variants');

