'use strict';
const packs={}, keys=['choice','planning','evidence','logic','risk','search'];
const titles={choice:'多条件决策',planning:'任务规划',evidence:'证据判断',logic:'逻辑推理',risk:'概率判断',search:'组合优化'};
const levels=['','基础','进阶','挑战'];
const modes={survey:'综合测评',quick:'快速测评',path:'专项学习',practice:'自由训练',daily:'每日挑战',retest:'独立复测',retry:'错题变式'};
const phases={base:'独立初测',train:'方法练习',post:'换题复测',free:'自由训练',daily:'每日挑战',retry:'错题变式'};
function rng(seed){
  return ()=>{let t=seed=(seed+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
}
function shuffle(a,r){const b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function day(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function dailySpec(d=new Date()){
  const n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
  return {k:keys[n%keys.length],seed:n+1,v:Math.floor(n/keys.length)%8,l:2,p:'daily',ver:2};
}
function sequence(mode,k,l,seed,variant=0){
  const one=(key,v,p)=>({k:key,l,seed:(seed+v*1999+keys.indexOf(key)*37)>>>0||1,v,p,ver:2});
  const pair=(key,v,p)=>[one(key,v,p),one(key,v+1,p)];
  if(mode==='daily')return [dailySpec()];
  if(mode==='survey')return keys.flatMap(key=>pair(key,0,'base'));
  if(mode==='quick')return keys.map((key,i)=>one(key,(seed+i)%2,'base'));
  if(mode==='retest')return pair(k,4,'post');
  if(mode==='practice')return [one(k,variant,'free')];
  if(mode==='retry')return [one(k,variant,'retry')];
  if(mode!=='path')throw Error('未知练习模式');
  return [...pair(k,0,'base'),...pair(k,2,'train'),...pair(k,4,'post')];
}
// Keep each topic, but use the least recently encountered setting. The three
// stages of a learning path also use different settings within the same run.
function rotateScenes(items,rows){
  const last=new Map();
  rows.forEach((a,i)=>last.set(a.k+a.v,i+1));
  items.forEach((a,i)=>{
    const variants=[0,2,4,6].map(n=>(a.v+n)%8);
    const age=v=>last.get(a.k+v)||0;
    a.v=variants.sort((x,y)=>age(x)-age(y))[0];
    last.set(a.k+a.v,rows.length+i+1);
  });
}
function question(a){
  const q=packs[a.k].make(a.seed,a.l,a.v);
  if(a.ver===2 && !q.check)q.check=checkpoint(a,q);
  return q;
}
// Reordering the same material or its answer list does not make a fresh question.
// Ignore the checkpoint so that a previously seen legacy question is recognised.
function fingerprint(a){
  const q=question(a);
  return JSON.stringify([a.k,q.name,q.brief,q.cols,q.rows.map(row=>JSON.stringify(row)).sort(),q.ask,q.options.map(o=>o.label).sort()]);
}
const same=(a,b)=>a.length===b.length && b.every(i=>a.includes(i));
function grade(a){
  const q=question(a),choiceOK=q.correct===a.pick;
  const expected=a.ver===2?q.check.correct:q.feasible;
  const filterOK=!expected||same(a.set,expected);
  return {q,choiceOK,filterOK,ok:choiceOK&&filterOK};
}
function checked(a){
  if(!a||![undefined,1,2].includes(a.ver)||!keys.includes(a.k)||![1,2,3].includes(a.l)||!Number.isInteger(a.seed)||a.seed<1||a.seed>4294967295||
     !Number.isInteger(a.v)||a.v<0||a.v>7||typeof a.p!=='string'||!Object.hasOwn(phases,a.p)||typeof a.mode!=='string'||!Object.hasOwn(modes,a.mode)||
     !Number.isSafeInteger(a.at)||a.at<1||a.at>8640000000000000||!Number.isSafeInteger(a.sec)||a.sec<0||
     typeof a.help!=='boolean'||typeof a.sure!=='boolean'||typeof a.group!=='string'||!/^[0-9-]{5,42}$/.test(a.group))throw Error('记录的格式或版本不匹配');
  if(a.ver!==2 && (keys.indexOf(a.k)>=3||a.mode==='quick'||a.mode==='retry'))throw Error('旧版记录不支持此题型或模式');
  const allowed={survey:['base'],quick:['base'],path:['base','train','post'],practice:['free'],daily:['daily'],retest:['post'],retry:['retry']};
  if(!allowed[a.mode].includes(a.p))throw Error('练习阶段与模式不匹配');
  if(a.note!==undefined && (typeof a.note!=='string'||a.note.length>500||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(a.note)))throw Error('笔记必须为 500 字以内的纯文本');
  const q=question(a),valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
  const n=a.ver===2?q.check.options.length:q.feasible?q.options.length:0;
  if(!valid(a.pick,q.options.length)||!Array.isArray(a.set)||a.set.length>n||[...a.set].some(i=>!valid(i,n))||
     new Set(a.set).size!==a.set.length||(n>0&&!a.set.length)||(a.ver===2&&!q.check.multi&&a.set.length!==1))throw Error('记录的选项无效');
  const {k,l,seed,v,p,pick,set,sec,at,help,sure,mode,group}=a;
  const clean={k,l,seed,v,p,pick,set:[...set],sec,at,help,sure,mode,group};
  if(a.ver!==undefined)clean.ver=a.ver;
  if(a.note!==undefined)clean.note=a.note;
  return clean;
}
function mergeRecords(old,doc){
  if(!['thinklab-1','thinklab-2'].includes(doc?.format)||!Array.isArray(doc.records)||doc.records.length>15000)throw Error('请选择 ThinkLab 的 JSON 备份（最多 15000 条）');
  const unique=new Map();
  for(const raw of [...old,...doc.records]){
    const a=checked(raw),id=[a.group,a.at,a.k,a.l,a.v,a.seed,a.ver||1].join('/');
    const prev=unique.get(id);
    if(a.note===undefined && prev?.note!==undefined)a.note=prev.note;
    unique.set(id,a);
  }
  if(unique.size>15000)throw Error('合并后超出 15000 条，请先分批备份');
  return [...unique.values()].sort((a,b)=>a.at-b.at);
}
