const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..','docs'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html'),sw=read('sw.js'),redirect=read('game-theory/index.html');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,2);
for(const [,code] of scripts)new vm.Script(code);
assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+https?:/i);
assert.doesNotMatch(html,/思维实验室|快速测评|综合测评|多条件决策|任务规划|错题本|thinklab:1|thinklab\.game-theory\.v1/);
assert.match(html,/<title>ThinkLab · 博弈论策略实验室<\/title>/);
assert.match(html,/href="\.\/index\.html" download="ThinkLab\.html"/);
assert.match(redirect,/\.\.\/index\.html#strategy/);
assert.doesNotMatch(redirect,/原版|测评/);
new vm.Script(sw);
const assets=JSON.parse(sw.match(/^const names = (\[.*\]);$/m)[1]);
for(const file of assets)assert.ok(fs.existsSync(path.join(root,file)),file);
assert.ok(assets.includes('index.html')&&assets.includes('game-theory/index.html'));
for(const manifest of ['manifest.webmanifest','game-theory/manifest.webmanifest']){
 const data=JSON.parse(read(manifest)),dir=path.join(root,path.dirname(manifest));
 assert.equal(data.display,'standalone');
 for(const icon of data.icons)assert.ok(fs.existsSync(path.join(dir,icon.src)),icon.src);
}
console.log('PASS game-theory-only bundle, inline scripts, compatibility entry and PWA assets');
