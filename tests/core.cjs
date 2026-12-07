const assert=require('node:assert/strict');
module.exports=({packs,keys,sequence,grade,question,checked,mergeRecords,dailySpec,fingerprint})=>{
  const fields={mode:'path',group:'12345-5',at:123,sec:10,sure:false,help:false,p:'base'};
  assert.equal(keys.join(','),'choice,planning,evidence,logic,risk,search');
  const survey=sequence('survey','all',1,2),quick=sequence('quick','all',2,3);
  assert.equal(survey.length,12);
  assert.equal(quick.length,6);
  assert.equal(quick.map(a=>a.k).join(','),keys.join(','));
  assert.ok([...survey,...quick].every(a=>a.ver===2&&a.p==='base'));
  assert.equal(sequence('path','choice',1,2).map(a=>a.p).join(','),'base,base,train,train,post,post');
  const retry=sequence('retry','logic',3,42,5);
  assert.equal(retry.length,1);
  assert.ok(retry[0].p==='retry'&&retry[0].v===5&&retry[0].ver===2);
  assert.equal(dailySpec(new Date(2026,8,2,3)).seed,dailySpec(new Date(2026,8,2,23)).seed);
  assert.equal(new Set(Array.from({length:6},(_,i)=>dailySpec(new Date(2026,8,2+i)).k)).size,6);
  for(const k of keys)for(let l=1;l<=3;l++)for(let v=0;v<8;v++)for(const seed of [1,777,4294967295]){
    const item={k,l,v,seed,ver:2},q=question(item),c=q.check;
    for(const f of ['name','brief','ask','explain','hint','focus','tip'])assert.ok(q[f],k+': '+f);
    assert.ok(q.rows.every(row=>row.length===q.cols.length));
    assert.ok(q.options.every(o=>o.label&&o.why));
    assert.ok(c.ask&&c.explain&&c.skill&&c.tip);
    assert.equal(typeof c.multi,'boolean');
    assert.ok(c.options.length>=2&&c.options.every(x=>typeof x==='string'&&x.length));
    assert.equal(new Set(c.options).size,c.options.length);
    assert.ok(c.correct.length>0&&c.correct.every(i=>Number.isInteger(i)&&i>=0&&i<c.options.length));
    if(!c.multi)assert.equal(c.correct.length,1);
    const a=checked({...item,...fields,pick:q.correct,set:[...c.correct].reverse()});
    assert.ok(grade(a).ok);
    const finalWrong=grade({...a,pick:(a.pick+1)%q.options.length});
    assert.ok(finalWrong.filterOK&&!finalWrong.choiceOK&&!finalWrong.ok);
    const middleWrong=grade({...a,set:[(c.correct[0]+1)%c.options.length]});
    assert.ok(!middleWrong.filterOK&&middleWrong.choiceOK&&!middleWrong.ok);
    assert.equal(fingerprint(a),fingerprint({...item,note:'different',pick:23}));
    assert.throws(()=>checked({...a,set:[]}));
    if(!c.multi)assert.throws(()=>checked({...a,set:[0,1]}));
    if(k==='choice')assert.equal(c.correct.join(','),q.feasible.join(','));
    if(k==='planning'){
      const end={};
      for(const [task,needs,duration] of q.rows){
        const deps=needs==='无'?[]:needs.split('、');
        const start=Math.max(0,...deps.map(name=>end[name]));
        if(deps.length>1){
          assert.ok(c.ask.includes(task));
          assert.equal(parseInt(c.options[c.correct[0]],10),start);
          break;
        }
        end[task]=start+parseInt(duration,10);
      }
    }
    if(k==='evidence'&&v%2===0){
      const matches=[...q.ask.matchAll(/“([^”]+)”/g)].map(m=>m[1]);
      const kind=c.ask.match(/“([^”]+)”/)[1];
      const get=name=>q.rows.find(row=>row[0]===name&&row[1]===kind);
      assert.equal(parseInt(c.options[c.correct[0]],10),get(matches[0])[2]*get(matches[1])[3]);
    }
    if(k==='evidence'&&v%2===1){
      const target=q.ask.match(/“([^”]+)”/)[1];
      const expected=q.cols.slice(1,-1).filter(name=>name!==target).sort();
      assert.equal(c.correct.map(i=>c.options[i]).sort().join(','),expected.join(','));
    }
  }
  // Replay the historical one-step records and the original two-step choice records unchanged.
  const legacy=keys.slice(0,3).map((k,i)=>{
    const item={k,l:2,v:0,seed:222},q=question(item);
    assert.equal(q.check,undefined);
    const a=checked({...item,...fields,at:123+i,pick:q.correct,set:q.feasible||[]});
    assert.equal(a.ver,undefined);
    assert.ok(grade(a).ok);
    assert.equal(fingerprint(a),fingerprint({...a,ver:2}));
    if(k==='choice')assert.ok(!grade({...a,set:a.set.slice(1)}).ok);
    else assert.throws(()=>checked({...a,set:[0]}));
    return a;
  });
  const old=mergeRecords([],{format:'thinklab-1',records:legacy});
  const spec=sequence('path','planning',2,100)[0],q=question(spec);
  const a=checked({...spec,...fields,pick:q.correct,set:q.check.correct,note:'a < b\n复核顺序',html:'ignored'});
  assert.equal(a.html,undefined);
  const doc={format:'thinklab-2',records:[a,...legacy]};
  const mixed=mergeRecords(old,doc);
  assert.equal(mixed.length,4);
  assert.ok(mixed.every(r=>grade(r).ok));
  assert.equal(mixed.find(r=>r.ver===2).note,a.note);
  assert.equal(mergeRecords(mixed,doc).length,4);
  assert.equal(checked({...a,note:'字'.repeat(500)}).note.length,500);
  for(const bad of [{group:'<img>'},{k:'constructor'},{p:['base']},{mode:'__proto__'},{mode:'retry'},
    {v:8},{l:5},{pick:-1},{set:[100]},{set:[0,0]},{set:[null]},{set:['0']},{help:'true'},{at:NaN},
    {ver:3},{ver:null},{ver:undefined},{seed:0},{note:5},{note:'\0'},{note:'x'.repeat(501)}]){
    assert.throws(()=>mergeRecords([],{...doc,records:[{...a,...bad}]}));
  }
  assert.throws(()=>mergeRecords([],{format:'other',records:[]}));
  assert.throws(()=>mergeRecords([],{...doc,records:Array(15001).fill(a)}));
  // Identical content with another seed and shuffled rows/options must be detected.
  const original=packs.planning.make;
  try{
    const before=fingerprint(a);
    packs.planning.make=()=>({...q,rows:q.rows.slice(),options:[...q.options].reverse()});
    assert.equal(fingerprint({...a,seed:900}),before);
    packs.planning.make=()=>({...q,brief:q.brief+' 新条件'});
    assert.notEqual(fingerprint(a),before);
  }finally{packs.planning.make=original;}
};
