// Node 22+. Launch a dedicated headless Chromium and talk to its local DevTools socket.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {pathToFileURL}=require('node:url'),{setTimeout:sleep}=require('node:timers/promises');
const root=fs.realpathSync(require('node:os').tmpdir());
const chrome=process.env.CHROME_BIN||({
  win32:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  darwin:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
})[process.platform]||'google-chrome';
const url=pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;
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
  const child=spawn(chrome,[...flags,url],{windowsHide:true,stdio:['ignore',log,log]});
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
    const js=async expression=>{
      const res=await call('Runtime.evaluate',{expression,returnByValue:true,userGesture:true});
      if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text);
      return res.result.value;
    };
    const click=sel=>js('document.querySelector('+JSON.stringify(sel)+').click()');
    const go=cmd=>click('[data-go="'+cmd+'"]');
    await call('Runtime.enable');
    await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
    await until('quick assessment',()=>js('!!document.querySelector("[data-go=\\"quick:all\\"]")'));
    await go('quick:all');await go('begin:quick:all');
    // Use the generator as an answer key only. Deliberately miss one intermediate
    // step and one final answer to check that both affect the rendered report.
    async function fill(i){
      const q=await js('question(run.items[run.i])');
      const set=i===1?[(q.check.correct[0]+1)%q.check.options.length]:q.check.correct;
      for(const n of set)await click('input[name=set][value="'+n+'"]');
      await click('input[name=pick][value="'+(i===2?(q.correct+1)%q.options.length:q.correct)+'"]');
    }
    await fill(0);await click('#answer button.primary');
    await fill(1);
    await js('document.querySelector("#note").value="必需条件 <b>复核</b>"');
    await click('main [data-go=home]');
    assert.equal(await js('JSON.parse(localStorage.getItem("thinklab:1")).pending.draft.note'),'必需条件 <b>复核</b>');
    await go('resume');
    assert.equal(await js('document.querySelector("#note").value'),'必需条件 <b>复核</b>');
    await click('#answer button.primary');
    for(let i=2;i<6;i++){await fill(i);await click('#answer button.primary')}
    const verify=async()=>{
      const statuses=await js('[...document.querySelectorAll(".review > summary > span")].map(el=>el.textContent)');
      assert.deepEqual(statuses,['完整答对','中间有误','结论有误','完整答对','完整答对','完整答对']);
      assert.equal(await js('document.querySelector(".personal p").textContent'),'必需条件 <b>复核</b>');
    };
    await verify();await go('history');await go('export');
    const file=path.join(dir,await until('JSON download',()=>fs.readdirSync(dir).find(n=>/^ThinkLab-.*\.json$/.test(n))));
    assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).records.length,6);
    // This disposable profile contains only the six test answers.
    await js('window.confirm=()=>true;void 0');await go('clear');
    assert.equal(await js('document.querySelectorAll("#sessions button").length'),0);
    const {root:doc}=await call('DOM.getDocument');
    const {nodeId}=await call('DOM.querySelector',{nodeId:doc.nodeId,selector:'#upload'});
    await call('DOM.setFileInputFiles',{nodeId,files:[file]});
    await until('reimported report',()=>js('!!document.querySelector("#sessions button")'));
    await click('#sessions button');await verify();
    await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await call('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'../docs/game-theory/index.html')).href});
    await until('mobile strategy app inside original UI',()=>js('document.querySelectorAll("#strategy-topic option").length===7'));
    assert.equal(await js('location.hash'), '#strategy');
    assert.equal(await js('document.querySelector("#nav .active").textContent'), '博弈论实验');
    assert.equal(await js('document.querySelectorAll(".workspace .panel").length'),2);
    assert.equal(await js('document.documentElement.scrollWidth'),390);
    assert.equal(await js('document.querySelector("#result").hidden'),true);
    await click('#strategy-answer input');await click('#strategy-answer button[type=submit]');
    assert.equal(await js('document.querySelector("#theory").open'),false);
    assert.ok(await js('document.querySelector("#strategy").textContent.length>0'));
    await click('#theory summary');
    assert.equal(await js('document.querySelector("#steps").children.length'),3);
    const initial=await js('document.querySelector("#seed").textContent');
    await js('const k=document.querySelector("#parameter");k.value=4;k.dispatchEvent(new Event("input"));void 0');
    assert.equal(await js('document.querySelector("#seed").textContent'),initial);
    assert.equal(await js('document.querySelector("#result").hidden'),true);
    await click('#new');
    assert.notEqual(await js('document.querySelector("#seed").textContent'),initial);
    await click('#nav [data-go=home]');
    assert.equal(await js('location.hash'), '');
    await click('#nav [data-go=strategy]');
    assert.equal(await js('location.hash'), '#strategy');
    assert.equal(await js('JSON.parse(localStorage.getItem("thinklab.game-theory.v1")).done'),1);
    console.log('PASS original ThinkLab UI, mobile strategy, strategy-first reveal and parameter replay');
    assert.deepEqual(errors,[]);
    console.log('PASS quick assessment, pause/save/resume, two-step grading, report, JSON download and restore');
  }finally{
    if(ws.readyState===1){ws.send(JSON.stringify({id:0,method:'Browser.close'}));ws.close()}
  }
}
module.exports=runSmoke;
if(require.main===module)smoke().catch(e=>{console.error(e);process.exitCode=1});
