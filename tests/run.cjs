const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const code=['core','choice','planning','evidence'].map(n=>read('src/'+n+'.js')).join('\n;\n');
const {packs,keys,sequence,grade,question,checked,mergeRecords,dailySpec}=vm.runInNewContext(code+'\n;({packs,keys,sequence,grade,question,checked,mergeRecords,dailySpec})');
for(const k of keys){
 require('./'+k+'.cjs')(packs[k]);
 for(let l=1;l<=3;l++)for(let v=0;v<8;v++){
  const item={k,l,v,seed:777,p:'base'},q=question(item);
  for(const f of ['name','brief','ask','explain','hint','focus','tip'])assert.ok(q[f],k+': '+f);
  assert.ok(q.rows.every(row=>row.length===q.cols.length));
  assert.ok(q.options.every(o=>o.label&&o.why));
  const a=checked({...item,mode:'path',group:'12345-5',at:123,sec:10,pick:q.correct,set:q.feasible||[],sure:false,help:false});
  assert.ok(grade(a).ok);
  assert.ok(!grade({...a,pick:(a.pick+1)%q.options.length}).ok);
  if(q.feasible)assert.ok(!grade({...a,set:a.set.slice(1)}).ok);
  const doc={format:'thinklab-1',records:[a]};
  assert.equal(mergeRecords([a],doc).length,1);
  for(const bad of [{group:'<img>'},{k:'constructor'},{v:8},{l:5},{pick:-1},{set:[100]},{help:'true'}])
    assert.throws(()=>mergeRecords([],{...doc,records:[{...a,...bad}]}));
 }
 console.log('PASS',k);
}
assert.equal(sequence('survey','all',1,2).length,6);
assert.equal(sequence('path','choice',1,2).map(a=>a.p).join(','),'base,base,train,train,post,post');
assert.equal(dailySpec(new Date(2026,8,2,3)).seed,dailySpec(new Date(2026,8,2,23)).seed);
const html=read('docs/index.html');
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
assert.ok(!html.match(/<script[^>]+src=|<link[^>]+https?:/i));
new vm.Script(read('docs/sw.js'));
const manifest=JSON.parse(read('docs/manifest.webmanifest'));
for(const icon of manifest.icons)assert.ok(fs.existsSync(path.join(__dirname,'..','docs',icon.src)));
console.log('PASS scoring, sessions, imports, single file and PWA assets');
