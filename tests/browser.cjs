// Node 22+. Test the self-contained page in a dedicated Chromium profile.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {pathToFileURL}=require('node:url'),{setTimeout:sleep}=require('node:timers/promises');
const root=fs.realpathSync(require('node:os').tmpdir()),published=path.resolve(__dirname,'../docs');
const chrome=process.env.CHROME_BIN||({
  win32:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  darwin:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
})[process.platform]||'google-chrome';
const file=name=>pathToFileURL(path.join(published,name)).href;
const topics=['dilemma','nash','price','align','entry','contest','auction','repeat','public'];
async function until(label,fn){
  for(let i=0;i<100;i++){const result=await fn();if(result)return result;await sleep(100)}
  throw Error('Timeout: '+label);
}
async function smoke(){
  const dir=fs.mkdtempSync(path.join(root,'thinklab-smoke-'));
  const log=fs.openSync(path.join(dir,'browser.log'),'w');
  const flags=['--headless=new','--no-first-run','--no-default-browser-check','--disable-sync',
    '--disable-extensions','--disable-background-networking','--disable-gpu','--disable-component-update',
    '--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+dir];
  const child=spawn(chrome,[...flags,file('index.html')],{windowsHide:true,stdio:['ignore',log,log]});
  let startError;
  child.on('error',e=>{startError=e});
  try{
    const portFile=path.join(dir,'DevToolsActivePort');
    const port=await until('browser startup',()=>{
      if(startError)throw startError;
      if(child.exitCode!==null)throw Error('Browser exited '+child.exitCode+'\n'+fs.readFileSync(path.join(dir,'browser.log'),'utf8').slice(-1200));
      return fs.existsSync(portFile)&&parseInt(fs.readFileSync(portFile,'utf8'),10);
    });
    await runSmoke(port,dir);
  }finally{
    if(child.pid&&child.exitCode===null){
      await Promise.race([once(child,'exit'),sleep(1500)]);
      if(child.exitCode===null){child.kill();await once(child,'exit')}
    }
    fs.closeSync(log);
    const actual=fs.realpathSync(dir);
    if(path.dirname(actual)===root&&path.basename(actual).startsWith('thinklab-smoke-')){
      fs.rmSync(actual,{recursive:true,force:true,maxRetries:5,retryDelay:150});
    }
  }
}
async function offlineSmoke({visit,ready,js,click,dir}){
  const types={'.html':'text/html; charset=utf-8','.js':'application/javascript',
    '.webmanifest':'application/manifest+json','.png':'image/png'};
  const assets=new Map(['index.html','sw.js','manifest.webmanifest','icon-192.png','icon-512.png',
    'game-theory/index.html','game-theory/manifest.webmanifest'].map(name=>[name,fs.readFileSync(path.join(published,name))]));
  const base='/ThinkLab/';
  const server=http.createServer((req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    if(!pathname.startsWith(base)){res.writeHead(404).end();return;}
    const name=pathname.slice(base.length)+(pathname.endsWith('/')?'index.html':'');
    if(!assets.has(name)){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':types[path.extname(name)],'Cache-Control':'no-store'}).end(assets.get(name));
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port,home=origin+base;
  const close=()=>new Promise((resolve,reject)=>{
    server.close(error=>error?reject(error):resolve());
    server.closeAllConnections();
  });
  try{
    await visit(home,'web home');
    await ready('activated site worker','navigator.serviceWorker.controller?.scriptURL === '+JSON.stringify(home+'sw.js'));
    await click('#download');
    const downloaded=path.join(dir,'ThinkLab.html');
    await until('self-contained HTML download',()=>fs.existsSync(downloaded)&&fs.statSync(downloaded).size===assets.get('index.html').length);
    assert.deepEqual(fs.readFileSync(downloaded),assets.get('index.html'));
    await close();
    await visit(home+'?offline=1','cached home');
    assert.equal(await js('document.querySelectorAll("button.card").length'),topics.length);
    await visit(home+'game-theory/?offline=1','cached redirect', 'location.hash==="#strategy" && !!document.querySelector("#strategy-topic")');
    assert.equal(await js('document.querySelector("#strategy-topic").value'),'dilemma');
    await visit(pathToFileURL(downloaded).href,'downloaded file');
    assert.equal(await js('location.protocol'),'file:');
  }finally{
    if(server.listening)await close();
  }
}

async function runSmoke(port,dir){
  const target=await until('test tab',async()=>(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page'));
  const ws=new WebSocket(target.webSocketDebuggerUrl);
  const waiting=new Map(),errors=[];
  let serial=0;
  const call=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++serial,t=setTimeout(()=>reject(Error('No response: '+method)),10000);
    waiting.set(id,m=>{clearTimeout(t);waiting.delete(id);m.error?reject(Error(m.error.message)):resolve(m.result)});
    ws.send(JSON.stringify({id,method,params}));
  });
  ws.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    waiting.get(m.id)?.(m);
  };
  await once(ws,'open');
  try{
    await call('Runtime.enable');
    await call('Page.enable');
    await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
    const js=async expression=>{
      const res=await call('Runtime.evaluate',{expression,returnByValue:true,userGesture:true});
      if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text);
      return res.result.value;
    };
    const ready=(label,expression)=>until(label,async()=>{
      try{return await js(expression);}catch(error){
        if(/Cannot find (context|default execution context)|Execution context was destroyed/i.test(error.message))return false;
        throw error;
      }
    });
    const visit=async(url,label,condition='location.href==='+JSON.stringify(url)+' && !!document.querySelector(".hero")')=>{
      const result=await call('Page.navigate',{url});
      assert.equal(result.errorText,undefined,label+' navigation error');
      await ready(label,'!document.hidden && document.readyState!=="loading" && ('+condition+')');
    };
    const click=sel=>js('document.querySelector('+JSON.stringify(sel)+').click()');
    const go=cmd=>click('[data-go="'+cmd+'"]');
    const nav=cmd=>click('#nav [data-go="'+cmd+'"]');
    const choice=async i=>{await click('#strategy-answer input[value="'+i+'"]');await click('#strategy-answer button[type=submit]');};
    const walkGuide=async(fromDemo=false)=>{
      assert.equal(await js('document.querySelector("#strategy-answer").hidden'),true);
      if(!fromDemo){
        assert.match(await read('#guide-prompt'),/你会改成不合作/);
        await click('[data-guide-pick="1"]');
        assert.match(await read('#guide-feedback'),/你继续合作得 3 分，改成不合作得 5 分/);
        await click('#guide-next');
      }
      assert.match(await read('#guide-prompt'),/对方会改成不合作/);
      await click('[data-guide-pick="1"]');
      assert.match(await read('#guide-feedback'),/对方继续合作得 3 分，改成不合作得 5 分/);
      await click('#guide-next');
      assert.match(await read('#strategy-choices legend'),/两边都不能靠改选多拿分/);
      assert.equal(await js('document.querySelector("#strategy-answer").hidden'),false);
    };
    const read=selector=>js('document.querySelector('+JSON.stringify(selector)+').textContent');
    const value=selector=>js('document.querySelector('+JSON.stringify(selector)+').value');
    const adjust=n=>js('(()=>{const k=document.querySelector("#parameter");k.value='+n+';k.dispatchEvent(new Event("input"));})()');
    const stored=()=>js('JSON.parse(localStorage.getItem("thinklab.game-theory.v2"))');
    const table=selector=>js('[...document.querySelectorAll('+JSON.stringify(selector+' tr')+')].map(row=>[...row.cells].map(cell=>cell.textContent))');
    const width=(n,height=n>1000?900:844)=>call('Emulation.setDeviceMetricsOverride',{width:n,height,deviceScaleFactor:1,mobile:n<600});
    const columns=selector=>js('getComputedStyle(document.querySelector('+JSON.stringify(selector)+')).gridTemplateColumns.split(" ").length');
    const firstScreen=async selector=>{
      const bounds=await js('(()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:innerHeight};})()');
      assert.ok(bounds.top>=0&&bounds.bottom>bounds.top&&bounds.bottom<=bounds.height,selector+' fits in the first viewport: '+JSON.stringify(bounds));
    };
    const noOverflow=async n=>{
      const [viewport,content,visible]=await js('[innerWidth,document.documentElement.scrollWidth,document.documentElement.clientWidth]');
      assert.equal(viewport,n,'layout viewport width');
      assert.equal(content,visible,n+'px viewport has no horizontal page overflow');
    };
    async function screenshot(name,full=false){
      const out=process.env.THINKLAB_SCREENSHOTS;
      if(!out)return;
      const clip=full?(await call('Page.getLayoutMetrics')).cssContentSize:null;
      const {data}=await call('Page.captureScreenshot',clip?{format:'png',clip:{x:0,y:0,width:clip.width,height:clip.height,scale:1},captureBeyondViewport:true}:{format:'png'});
      fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
    }

    await width(1367);
    await ready('desktop home','document.querySelectorAll("button.card").length===9');
    await noOverflow(1367);
    assert.deepEqual(await js('[...document.querySelectorAll("#nav button")].map(b=>b.textContent)'),['首页','博弈实验','概念手册','实验记录']);
    assert.equal(await columns('.hero'),2);
    assert.equal(await columns('.grid'),3);
    await screenshot('desktop-home',true);
    await js('localStorage.setItem("thinklab:1","legacy-example");localStorage.setItem("thinklab.game-theory.v1",JSON.stringify({done:12,correct:9}));void 0');
    const intro=await table('.demo');
    await click('[data-warm="0"]');
    assert.match(await read('#warm'),/不合作得 5 分，合作得 3 分/);
    await click('[data-warm="1"]');
    assert.equal(await js('document.querySelector("[data-warm=\\\"1\\\"]").getAttribute("aria-pressed")'),'true');
    assert.equal(await stored(),null,'demo does not write records');
    await click('#warm [data-go=intro-from-demo]');
    assert.equal(await js('location.hash'),'#strategy/dilemma');
    assert.equal(await columns('.workspace'),2);
    assert.deepEqual(await table('#strategy-material'),intro);
    assert.equal(await js('document.querySelector("#result").hidden'),true);
    await walkGuide(true);
    assert.equal(await stored(),null,'guide judgements do not grade the experiment');
    await choice(0);
    assert.match(await read('#verdict'),/符合题设/);
    assert.match(await read('#strategy'),/最后落在双方不合作/);
    assert.equal(await js('document.querySelector("#theory").open'),false);
    await click('#theory summary');
    assert.equal(await js('document.querySelector("#steps").children.length'),3);
    await screenshot('desktop-experiment',true);
    const initial=await read('#seed');
    await click('#tune');
    assert.equal(await js('document.activeElement.id'),'parameter');
    await adjust(2);
    assert.equal(await read('#seed'),initial);
    assert.deepEqual(await table('#strategy-material'),[['你 ＼ 对方','合作','不合作'],['合作','（3，3）','（0，3）'],['不合作','（3，0）','（1，1）']]);
    assert.equal(await js('document.querySelector("#result").hidden'),true);
    assert.equal(await js('document.querySelectorAll("td[data-changed]").length'),2);
    assert.equal(await js('document.querySelectorAll("td[data-equilibrium]").length'),0);
    assert.deepEqual((await stored()).topics.dilemma,{done:1,correct:1});
    await choice(0);
    assert.match(await read('#verdict'),/再看看/);
    await click('#retry');
    assert.equal(await read('#seed'),initial);
    assert.equal(await value('#parameter'),'2');
    assert.equal(await js('document.querySelectorAll("#strategy-answer input:checked").length'),0);
    await choice(2);
    assert.match(await read('#verdict'),/符合题设/);
    assert.equal(await read('[data-equilibrium=new] .cell-tag'),'新增均衡');
    assert.equal(await read('[data-equilibrium=stable] .cell-tag'),'均衡');
    await click('#show-matrix');
    assert.equal(await js('document.activeElement.matches("#strategy-material .table")'),true);
    assert.deepEqual((await stored()).topics.dilemma,{done:3,correct:2});
    await click('#new');
    assert.notEqual(await read('#seed'),initial);
    await nav('history');
    assert.equal(await js('document.querySelectorAll(".lineitem").length'),3);
    assert.equal(await read('.metrics > div:first-child b'),'3');
    assert.match(await read('.lineitem'),/双方合作、双方不合作/);
    await go('replay/0');
    assert.equal(await read('#seed'),initial);
    assert.equal(await value('#parameter'),'2');
    assert.equal(await js('document.querySelector("#result").hidden'),true);
    await nav('concepts');
    assert.equal(await js('document.querySelectorAll("[id^=concept-]").length'),topics.length);
    await click('#concept-nash button');
    assert.match(await read('main h1'),/让一步/);
    await js('history.back();void 0');
    await ready('back to handbook','!!document.querySelector("#concept-nash")');
    await js('history.forward();void 0');
    await ready('forward to Nash lab','document.querySelector("#strategy-topic")?.value==="nash"');
    await nav('home');
    await go('daily');
    const daily=[await value('#strategy-topic'),await read('#seed'),await value('#parameter')];
    await nav('home');
    await go('daily');
    assert.deepEqual([await value('#strategy-topic'),await read('#seed'),await value('#parameter')],daily);
    await nav('history');
    await call('Page.reload');
    await ready('persisted record after reload','document.querySelectorAll(".lineitem").length===3');
    assert.equal(await js('localStorage.getItem("thinklab:1")'),'legacy-example');
    assert.equal(await js('JSON.parse(localStorage.getItem("thinklab.game-theory.v1")).done'),12);
    await go('about');
    assert.match(await read('main h1'),/博弈实验/);
    console.log('PASS desktop layout, homepage demo, parameter threshold, feedback, retry, history replay and navigation');

    await width(390);
    await visit(file('game-theory/index.html'),'mobile legacy strategy link','location.hash==="#strategy" && !!document.querySelector("#strategy-topic")');
    assert.equal(await columns('.workspace'),1);
    assert.deepEqual(await js('[...document.querySelectorAll("#strategy-topic option")].map(o=>o.value)'),topics);
    for(const id of topics){
      await js('(()=>{const select=document.querySelector("#strategy-topic");select.value='+JSON.stringify(id)+';select.dispatchEvent(new Event("change"));})()');
      assert.equal(await js('location.hash'),'#strategy/'+id);
      assert.ok(await read('#strategy-material'));
      await noOverflow(390);
      await choice(0);
      assert.ok(await read('#strategy'));
      assert.ok(await read('#outcome'));
      assert.equal(await js('document.querySelector("#theory").open'),false);
      await click('#theory summary');
      assert.ok(await js('document.querySelector("#steps").children.length>=3'));
      await noOverflow(390);
    }
    await nav('home');
    await firstScreen('[data-warm="0"]');
    await firstScreen('[data-warm="1"]');
    await screenshot('mobile-home');
    await go('intro');
    await firstScreen('[data-guide-pick="1"]');
    await screenshot('mobile-experiment');
    await walkGuide();
    await choice(0);
    await screenshot('mobile-feedback');
    await width(320,667);
    await noOverflow(320);
    await nav('concepts');
    await noOverflow(320);
    await nav('history');
    await noOverflow(320);
    await nav('home');
    await noOverflow(320);
    await firstScreen('[data-warm="0"]');
    await firstScreen('[data-warm="1"]');
    await screenshot('small-home');
    await go('intro');
    await firstScreen('[data-guide-pick="1"]');
    await firstScreen('[data-guide-pick="0"]');
    await screenshot('small-experiment');
    console.log('PASS mobile layout (390/320px), submission and explanations for all nine labs, legacy experiment link');

    await offlineSmoke({visit,ready,js,click,dir});
    assert.deepEqual(errors,[]);
    console.log('PASS HTTP subpath, HTML download, actual offline PWA root and legacy redirect');
  }finally{
    if(ws.readyState===1){ws.send(JSON.stringify({id:0,method:'Browser.close'}));ws.close()}
  }
}
module.exports=runSmoke;
if(require.main===module)smoke().catch(e=>{console.error(e);process.exitCode=1});
