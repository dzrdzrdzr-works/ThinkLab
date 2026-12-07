const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const code=['core','choice','planning','evidence','logic','risk','search','checkpoints','lessons','journal']
  .map(n=>read('src/'+n+'.js')).join('\n;\n');
const api=vm.runInNewContext(code+'\n;({packs,keys,sequence,grade,question,checked,mergeRecords,dailySpec,fingerprint,lessons,readBackup,combineBackup,openReviews,analyze,nextStudy,studyHistory,rotateScenes})');
for(const k of api.keys){
  require('./'+k+'.cjs')(api.packs[k]);
  console.log('PASS',k);
}
require('./core.cjs')(api);
require('./lessons.cjs')(api.lessons);
require('./journal.cjs')(api);
console.log('PASS method lessons, drafts, private notes, reminders and learning evidence');
console.log('PASS checkpoints, compatibility, scoring, sessions, fingerprints and imports');
const html=read('docs/index.html');
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
assert.ok(!html.match(/<script[^>]+src=|<link[^>]+https?:/i));
new vm.Script(read('docs/sw.js'));
const manifest=JSON.parse(read('docs/manifest.webmanifest'));
for(const icon of manifest.icons)assert.ok(fs.existsSync(path.join(__dirname,'..','docs',icon.src)));
console.log('PASS single file and PWA assets');
