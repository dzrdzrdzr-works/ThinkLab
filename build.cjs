// Node 18+. All page dependencies are inlined so the same file runs under file://.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const dir = path.join(__dirname, 'docs');
const read = name => fs.readFileSync(path.join(__dirname, 'src', name));
const text = name => read(name).toString('utf8').replace(/\r\n/g, '\n');
const pwa = `<meta name="theme-color" content="#174f44">
<script>
if (/^https?:$/.test(location.protocol)) {
  for (const [rel, href] of [['manifest','./manifest.webmanifest'], ['icon','./icon-192.png'], ['apple-touch-icon','./icon-192.png']]) {
    const link = document.createElement('link');
    link.rel = rel;
    link.href = href;
    document.head.append(link);
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'})
      .catch(error => console.warn('无法启用离线缓存，仍可下载单文件版。', error));
  }
}
</script>`;
const sources = ['core','choice','planning','evidence','logic','risk','search','checkpoints','lessons','journal','ui','learn','reports','share','app'];
const scripts = sources.map(name => text(name + '.js')).join('\n;\n');
if (/<\/script\b/i.test(scripts)) throw Error('Escape inline closing script tags before bundling');
const slots = new Map([['<!--PWA-->',pwa], ['/*STYLE*/',text('style.css')+'\n'+text('experience.css')], ['/*SCRIPTS*/',scripts]]);
const html = text('shell.html').replace(/<!--PWA-->|\/\*(?:STYLE|SCRIPTS)\*\//g, key => {
  if (!slots.has(key)) throw Error('Duplicate template slot ' + key);
  const value = slots.get(key);
  slots.delete(key);
  return value;
});
if (slots.size) throw Error('Missing template slots ' + [...slots.keys()]);
const installLab = `<script>
if (/^https?:$/.test(location.protocol)) {
  const manifest = document.createElement('link');
  manifest.rel = 'manifest';
  manifest.href = './manifest.webmanifest';
  document.head.append(manifest);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(()=>{});
}
</script>`;
const labScripts = text('game-theory.mjs').replace(/^export /gm, '') + '\n;\n' + text('game-theory-ui.js');
if (/<\/script\b/i.test(labScripts)) throw Error('Escape inline closing script tags before bundling');
const lab = text('game-theory.html').replace('<!--INSTALL-->',()=>installLab).replace('/*EXPERIMENTS*/',()=>labScripts);
const assets = {
  'game-theory/index.html':lab,
  'game-theory/manifest.webmanifest':JSON.stringify({
    id:'./index.html',name:'ThinkLab · 策略实验室',short_name:'策略实验室',start_url:'./index.html',scope:'./',
    display:'standalone',background_color:'#f6f4e9',theme_color:'#13362d',
    icons:[{src:'../icon-192.png',sizes:'192x192',type:'image/png'},{src:'../icon-512.png',sizes:'512x512',type:'image/png'}]
  },null,2)+'\n',
  'index.html':html,
  'manifest.webmanifest':text('manifest.webmanifest'),
  'icon-192.png':read('icon-192.png'),
  'icon-512.png':read('icon-512.png')
};
const template = text('sw.template.js');
const hash = createHash('sha256').update(template);
for (const [name,data] of Object.entries(assets)) hash.update(name).update(data);
const version = hash.digest('hex').slice(0,16);
const sw = template.replace('__VERSION__',version)
  .replace('/*ASSETS*/[]',() => JSON.stringify(Object.keys(assets)));
fs.mkdirSync(dir,{recursive:true});
for (const [name,data] of Object.entries({...assets, 'sw.js':sw, '.nojekyll':''})) {
  fs.mkdirSync(path.dirname(path.join(dir,name)),{recursive:true});
  fs.writeFileSync(path.join(dir,name), data);
}
console.log('Built docs/index.html and offline cache ' + version);
