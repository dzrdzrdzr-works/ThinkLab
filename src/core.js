'use strict';
const packs={}, keys=['choice','planning','evidence'], titles={choice:'多条件决策',planning:'任务规划',evidence:'证据判断'};
const levels=['','基础','进阶','挑战'];
const modes={survey:'综合测评',path:'专项学习',practice:'自由训练',daily:'每日挑战',retest:'独立复测'};
const phases={base:'独立初测',train:'方法练习',post:'换题复测',free:'自由训练',daily:'每日挑战'};
function rng(seed){
  return ()=>{let t=seed=(seed+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
}
function shuffle(a,r){const b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function day(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function dailySpec(d=new Date()){
  const n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
  return {k:keys[n%3],seed:n+1,v:Math.floor(n/3)%8,l:2,p:'daily'};
}
function sequence(mode,k,l,seed,variant=0){
  const one=(key,v,p)=>({k:key,l,seed:(seed+v*1999+keys.indexOf(key)*37)>>>0||1,v,p});
  const pair=(key,v,p)=>[one(key,v,p),one(key,v+1,p)];
  if(mode==='daily')return [dailySpec()];
  if(mode==='survey')return keys.flatMap(key=>pair(key,0,'base'));
  if(mode==='retest')return pair(k,4,'post');
  if(mode==='practice')return [one(k,variant,'free')];
  return [...pair(k,0,'base'),...pair(k,2,'train'),...pair(k,4,'post')];
}
const question=a=>packs[a.k].make(a.seed,a.l,a.v);
const same=(a,b)=>a.length===b.length && b.every(i=>a.includes(i));
function grade(a){
  const q=question(a),choiceOK=q.correct===a.pick,filterOK=!q.feasible||same(a.set,q.feasible);
  return {q,choiceOK,filterOK,ok:choiceOK&&filterOK};
}
function checked(a){
  if(!a||!keys.includes(a.k)||![1,2,3].includes(a.l)||!Number.isInteger(a.seed)||a.seed<1||a.seed>4294967295||
     !Number.isInteger(a.v)||a.v<0||a.v>7||!Object.hasOwn(phases,a.p)||!Object.hasOwn(modes,a.mode)||
     !Number.isSafeInteger(a.at)||a.at<1||a.at>8640000000000000||!Number.isInteger(a.sec)||a.sec<0||
     typeof a.help!=='boolean'||typeof a.sure!=='boolean'||typeof a.group!=='string'||!/^[0-9-]{5,42}$/.test(a.group))throw Error('记录的格式或版本不匹配');
  const q=question(a),valid=i=>Number.isInteger(i)&&i>=0&&i<q.options.length;
  if(!valid(a.pick)||!Array.isArray(a.set)||a.set.length>q.options.length||!a.set.every(valid)||new Set(a.set).size!==a.set.length||
     (q.feasible?!a.set.length:a.set.length!==0))throw Error('记录的选项无效');
  const {k,l,seed,v,p,pick,set,sec,at,help,sure,mode,group}=a;
  return {k,l,seed,v,p,pick,set,sec,at,help,sure,mode,group};
}
function mergeRecords(old,doc){
  if(doc?.format!=='thinklab-1'||!Array.isArray(doc.records)||doc.records.length>15000)throw Error('请选择由此版本导出的 JSON 备份（最多 15000 条）');
  const unique=new Map();
  for(const a of [...old,...doc.records.map(checked)])unique.set([a.group,a.at,a.k,a.v,a.seed].join('/'),a);
  return [...unique.values()].sort((a,b)=>a.at-b.at);
}
