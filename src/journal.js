// Only checked fields survive an import. Keep v1 answers reproducible and separate
// from v2 statistics, which include a scored intermediate decision on every task.
const bookIds=()=>keys.flatMap(k=>[k+'-0',k+'-1']);
const lessonId=a=>a.k+'-'+(a.v%2);
// The first decision can use a different method from the final question.
function studyId(a){
 if(['choice','planning'].includes(a.k)&&!grade(a).filterOK)return a.k+'-0';
 if(a.k==='choice'&&!grade(a).choiceOK)return 'choice-1';
 return lessonId(a);
}
const lessonFor=id=>lessons[id.split('-')[0]][Number(id.slice(-1))];
const independent=a=>!a.help&&['base','post'].includes(a.p);
const groupBy=(items,key)=>{
 const map=new Map();
 for(const a of items){const id=key(a);if(!map.has(id))map.set(id,[]);map.get(id).push(a)}
 return map;
};
const requireValid=ok=>{if(!ok)throw Error('备份内容与版本不匹配')};
const range=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const validTime=n=>range(n,1,8640000000000000);
function cleanBook(raw={}){
 requireValid(raw&&typeof raw==='object'&&!Array.isArray(raw));
 const out={};
 for(const [id,o] of Object.entries(raw)){
  requireValid(bookIds().includes(id)&&o&&validTime(o.at)&&typeof o.done==='boolean'&&
    typeof o.text==='string'&&o.text.length<=500&&typeof o.star==='boolean'&&
    (o.quiz===null||range(o.quiz,0,lessonFor(id).quiz.options.length-1)));
  out[id]={at:o.at,done:o.done,text:o.text,star:o.star,quiz:o.quiz};
 }
 return out;
}
function cleanReminders(raw={}){
 requireValid(raw&&typeof raw==='object'&&!Array.isArray(raw));
 const out={};
 for(const [key,obj] of Object.entries(raw)){
  const [k,l,...rest]=key.split('-');
  requireValid(keys.includes(k)&&['1','2','3'].includes(l)&&!rest.length&&obj&&validTime(obj.at)&&validTime(obj.due));
  out[key]={at:obj.at,due:obj.due};
 }
 return out;
}
function cleanSession(s,rows){
 if(s==null)return null;
 requireValid(typeof s.mode==='string'&&Object.hasOwn(modes,s.mode)&&typeof s.group==='string'&&/^[0-9-]{5,42}$/.test(s.group));
 requireValid(Array.isArray(s.items)&&s.items.length===({survey:12,quick:6,path:6,retest:2,practice:1,retry:1,daily:1})[s.mode]);
 const items=s.items.map(a=>{
  requireValid(a&&keys.includes(a.k)&&range(a.seed,1,4294967295)&&range(a.l,1,3)&&range(a.v,0,7)&&
   a.ver===2&&typeof a.p==='string'&&Object.hasOwn(phases,a.p));
  const {k,l,seed,v,p,ver}=a;
  return {k,l,seed,v,p,ver};
 });
 requireValid(range(s.i,0,items.length-1)&&Array.isArray(s.rules)&&s.rules.every(k=>keys.includes(k))&&
  typeof s.taught==='boolean'&&typeof s.feedback==='boolean'&&(!s.feedback||items[s.i].p==='train'));
 const answers=rows.filter(a=>a.group===s.group);
 requireValid(answers.length===s.i+Number(s.feedback)&&answers.every((a,i)=>a.mode===s.mode&&
  ['k','v','seed','l','p','ver'].every(f=>items[i][f]===a[f])));
 let draft=null;
 if(s.draft){
  const d=s.draft,q=question(items[s.i]);
  requireValid(Array.isArray(d.set)&&d.set.length<=q.check.options.length&&d.set.every(n=>range(n,0,q.check.options.length-1))&&
    (d.pick===null||range(d.pick,0,q.options.length-1))&&typeof d.note==='string'&&d.note.length<=500&&
    typeof d.sure==='boolean'&&typeof d.help==='boolean'&&range(d.elapsed,0,Number.MAX_SAFE_INTEGER));
  draft={pick:d.pick,set:d.set,note:d.note,sure:d.sure,help:d.help,elapsed:d.elapsed};
 }
 return {mode:s.mode,group:s.group,items,i:s.i,rules:s.rules,taught:s.taught,feedback:s.feedback,draft};
}
function readBackup(doc){
 const rows=mergeRecords([],doc);
 const modern=doc.format==='thinklab-2';
 return {format:'thinklab-2',records:rows,book:cleanBook(modern?doc.book:undefined),
  reminders:cleanReminders(modern?doc.reminders:undefined),pending:modern?cleanSession(doc.pending,rows):null};
}
function combineBackup(current,incoming,allowDraftReplacement=false){
 const other=readBackup(incoming);
 const conflict=code=>{throw Object.assign(new Error(code),{code})};
 // An exported round can continue on two devices. Only a common prefix
 // belongs to one history. Appending two answers for one slot breaks resume.
 const local=groupBy(current.records,a=>a.group);
 for(const [id,imported] of groupBy(other.records,a=>a.group)){
  const existing=local.get(id);
  if(!existing)continue;
  for(let i=0;i<Math.min(existing.length,imported.length);i++){
   if(JSON.stringify(checked(existing[i]))!==JSON.stringify(imported[i]))conflict('round-fork');
  }
 }
 const rows=mergeRecords(current.records,other);
 const newer=(a,b)=>{
  const out={...a};
  for(const [k,v] of Object.entries(b))if(!out[k]||out[k].at<v.at)out[k]=v;
  return out;
 };
 const p=current.pending||other.pending;
 let pending=null;
 if(p){
  const candidates=[current.pending,other.pending].filter(s=>s?.group===p.group)
    .sort((a,b)=>(b.i+Number(b.feedback))-(a.i+Number(a.feedback)));
  // A later snapshot may contain more committed answers than the saved
  // cursor, including a completed round. Never discard an edited local draft silently.
  const candidate=candidates[0],count=rows.filter(a=>a.group===p.group).length;
  if(count===candidate.i+Number(candidate.feedback))pending=cleanSession(candidate,rows);
  const d=current.pending?.draft;
  if(!allowDraftReplacement&&d&&(d.note||d.set.length||d.pick!==null||d.sure||d.help)&&
      (!pending||pending.i!==current.pending.i||pending.feedback!==current.pending.feedback)){
   conflict('replace-draft');
  }
 }
 return {format:'thinklab-2',records:rows,book:newer(current.book,other.book),reminders:newer(current.reminders,other.reminders),pending};
}
function openReviews(rows,reminders){
 if(!Object.keys(reminders).length)return [];
 const fresh=analyze(rows).fresh;
 return Object.entries(reminders).flatMap(([id,r])=>{
  const [k,n]=id.split('-'),l=Number(n);
  const completed=fresh.filter(a=>a.k===k&&a.l===l&&a.at>=r.due&&a.at>r.at&&a.p==='post');
  if([...groupBy(completed,a=>a.group).values()].some(g=>new Set(g.map(a=>a.v%2)).size===2))return [];
  return [{k,l,...r,id}];
 }).sort((a,b)=>a.due-b.due);
}
function analyze(rows){
 const seen=new Set(),duplicate=new Set(),fresh=[],mistakes=[],byTopic=new Map();
 for(const a of rows){
  const id=fingerprint(a);
  if(seen.has(id))duplicate.add(a);
  seen.add(id);
  if(!grade(a).ok)mistakes.push(a);
  if(a.ver!==2||!independent(a)||duplicate.has(a))continue;
  fresh.push(a);
  const key=lessonId(a)+'-'+a.l;
  if(!byTopic.has(key))byTopic.set(key,[]);
  byTopic.get(key).push(a);
 }
 return {duplicate,fresh,mistakes,byTopic};
}
function nextStudy(rows){
 // Compare observed mistakes only. Never extrapolate an IQ or a future score.
 const recent=rows.some(a=>a.p==='post')?rows.filter(a=>a.p==='post'):rows;
 return [...groupBy(recent.filter(a=>!grade(a).ok),studyId)].map(([id,errors])=>{
  const sure=errors.filter(a=>a.sure);
  return {id,errors,sure,source:sure.at(-1)||errors.at(-1)};
 }).sort((a,b)=>b.errors.length-a.errors.length||b.sure.length-a.sure.length);
}
function studyHistory(fresh,level){
 const candidates=[];
 for(const rows of groupBy(fresh.filter(a=>a.l===level),lessonId).values()){
  const recent=rows.slice(-5),source=recent.at(-1);
  if(grade(source).ok)continue;
  const id=studyId(source);
  const errors=recent.filter(a=>!grade(a).ok&&studyId(a)===id);
  const scenes=new Set(errors.map(a=>a.v)).size;
  candidates.push({id,source,scenes,errors:errors.length,total:recent.length});
 }
 candidates.sort((a,b)=>b.scenes-a.scenes||b.errors-a.errors||b.source.at-a.source.at);
 return candidates.filter((x,i)=>candidates.findIndex(y=>x.id===y.id)===i).slice(0,2);
}
