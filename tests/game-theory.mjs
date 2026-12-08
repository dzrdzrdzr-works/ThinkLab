import assert from 'node:assert/strict';
import fs from 'node:fs';
import { labs, experiment } from '../src/game-theory.mjs';

assert.equal(new Set(labs.map(x=>x.id)).size,7);
let count=0;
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
  if(index===3){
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
const page=fs.readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
assert.match(page,/<details[^>]+id="theory">/);
assert.match(page,/class="workspace"/);
assert.match(fs.readFileSync(new URL('../docs/game-theory/index.html',import.meta.url),'utf8'),/\.\.\/index\.html#strategy/);
assert.match(fs.readFileSync(new URL('../docs/sw.js',import.meta.url),'utf8'),/game-theory\/index\.html/);
console.log('PASS strategy experiments: '+count+' generated rounds, exact thresholds/variants and offline bundle');

