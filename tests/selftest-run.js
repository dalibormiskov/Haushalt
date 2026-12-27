// Runs the in-app self-test in a real browser (desktop + iPhone) and prints the result.
// usage: APP=http://127.0.0.1:8766/ node selftest-run.js [desktop|iphone|all]   (ENGINE=webkit uses Safari's engine instead of Chromium)
const {chromium,devices,webkit}=require('playwright');
const APP=process.env.APP||'http://127.0.0.1:8766/';const which=process.argv[2]||'all';const engine=process.env.ENGINE==='webkit'?webkit:chromium;
// expected figures of the example household (tests/demo/make_demo.py)
const EXP=require('./demo/expected.json');
const own=u=>u.startsWith(new URL(APP).origin);
// "Erst ausprobieren" on a device with own data, then as a stranger: example only, own data untouched, nothing sent anywhere
async function example(b,opt,p,name){const fails=[],chk=(c,n)=>{if(!c)fails.push(n)},out=[];
 // own data and settings (the app notes the time of each visit in "ui" and "meta" – that is not data)
 const mine=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>!k.startsWith('hausbudget.demo')&&!k.startsWith('hausbudget.selftest')).sort().map(([k,v])=>{if(k!=='hausbudget.app.v1')return[k,v];const d=JSON.parse(v);delete d.ui;delete d.meta;return[k,JSON.stringify(d)]})));
 const t=s=>p.$eval(s,e=>e.textContent.replace(/\s+/g,' ').trim()).catch(()=>null),fig=async()=>[await t('.hm-f[data-k=income] b'),await t('.hm-f[data-k=expense] b'),await t('.hm-f[data-k=cash] b'),await t('.hm-s[data-k=savings] b')];
 const want=e=>[e.income[0],e.expense[0],e.cash[0],e.savings];
 const before=await mine();p.on('request',r=>{if(!own(r.url())&&/[?&]demo=/.test(p.url()))out.push(r.url())});
 await p.goto(APP+'?demo=1&start=1');await p.waitForSelector('.hm',{timeout:15000});
 chk(JSON.stringify(await fig())===JSON.stringify(want(EXP.base)),'example month '+JSON.stringify(await fig())+' expected '+JSON.stringify(want(EXP.base)));
 chk(/3/.test(await t('.hd h3')||''),'3 open decisions');chk(!!(await p.$('.exb [data-act=demo-end]')),'banner with leave button');
 await p.evaluate(()=>document.querySelector('.nav[data-view=data]').click());await p.waitForTimeout(100);chk(!(await p.$('.gd'))&&!(await p.$('.fam'))&&!(await p.$('[data-act=import]'))&&!(await p.$('[data-act=selftest]'))&&!!(await p.$('#ex-card')),'settings without Google, family, backup, self-test');
 await p.click('[data-act=bankimport]');await p.click('[data-dimp=last]');await p.waitForSelector('.mdl.wide');await p.click('.ov .mf .btn.pri');await p.waitForSelector('.frec');
 chk(await p.$$eval('.ov',a=>a.length)===0,'import finished');await p.click('#view [data-view=dashboard]');await p.waitForSelector('.hm');
 chk(JSON.stringify(await fig())===JSON.stringify(want(EXP.afterLast)),'after example import '+JSON.stringify(await fig())+' expected '+JSON.stringify(want(EXP.afterLast)));
 chk(await p.evaluate(()=>window.__app.demo.net)===0,'no network attempts');
 await Promise.all([p.waitForNavigation(),p.click('.exb [data-act=demo-end]')]);await p.waitForTimeout(400);
 chk(await p.evaluate(()=>!Object.keys(localStorage).some(k=>k.startsWith('hausbudget.demo'))&&location.search===''&&!document.body.classList.contains('locked')),'leaving deletes the example and returns to the own app');
 chk(before===await mine(),'own data unchanged');
 // a stranger: empty start with the setup and the 12-month example statement
 const c2=await b.newContext({...opt,locale:'de-DE',serviceWorkers:'block'});await c2.route('https://accounts.google.com/**',r=>r.abort());const q=await c2.newPage();const qe=[];q.on('pageerror',e=>qe.push(e.message));
 await q.goto(APP);await q.waitForSelector('#lock [data-act=try]');await q.click('#lock [data-act=try]');await q.click('[data-try=new]');await q.waitForSelector('#su');
 for(const s of ['next','next','next','imp'])await q.click(`[data-su=${s}]`);await q.click('[data-dimp=year]');await q.waitForSelector('.mdl.wide');await q.click('.ov .mf .btn.pri');await q.waitForSelector('.frec');
 const nrec=await q.$$eval('.frec',a=>a.length);chk(nrec>=10,'stranger: regular payments found after 12 months ('+nrec+')');chk(await q.evaluate(()=>window.__app.demo.net)===0,'stranger: no network attempts');
 await Promise.all([q.waitForNavigation(),q.click('.exb [data-act=demo-end]')]);await q.waitForTimeout(400);
 chk(await q.evaluate(()=>document.body.classList.contains('locked')&&!Object.keys(localStorage).some(k=>k.startsWith('hausbudget.demo'))),'stranger: back at the sign-in screen, example deleted');
 chk(!qe.length,'stranger: page errors '+qe.join(' | '));await c2.close();
 chk(!out.length,'requests outside the app while in the example: '+out.slice(0,3).join(' '));
 console.log(`[${name}] example household ("Erst ausprobieren"):`,fails.length?'FAILED – '+fails.join('; '):'ok');return !fails.length}
(async()=>{let bad=0;
 const confs=[['desktop',{viewport:{width:1440,height:950}}],['iphone',devices['iPhone 13']]].filter(([n])=>which==='all'||which===n);
 for(const [name,opt] of confs){const b=await engine.launch();
  const ctx=await b.newContext({...opt,locale:'de-DE',timezoneId:'Europe/Berlin',serviceWorkers:'block'});
  await ctx.route('https://accounts.google.com/**',r=>r.abort());await ctx.route('https://apis.google.com/**',r=>r.abort());
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  // a device where the app is unlocked, with some "own" data that must stay untouched
  await p.goto(APP);await p.evaluate(()=>{localStorage.setItem('hausbudget.app.v1',JSON.stringify({v:2,categories:[{id:'own1',name:'Meine Kategorie',group:'Eigen',person:'Ich',type:'expense'}],entries:[{id:'ownE1',date:'2026-01-05',catId:'own1',amount:99.99,note:'meins'}],sync:{on:true,fileId:'f1'},ui:{view:'data'}}));localStorage.setItem('hausbudget.lang','en')});
  await p.reload();await p.waitForTimeout(400);
  const snap=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>!k.startsWith('hausbudget.selftest')).sort()));const before=await snap();
  const btn=await p.$('[data-act=selftest]'),tucked=!!btn&&!(await btn.isVisible());console.log(`[${name}] settings button present:`,!!btn,'| tucked away under "For experts":',tucked);
  await p.click('#checked-card summary');
  const t0=Date.now();await btn.click();
  await p.waitForFunction(()=>window.__selftest,null,{timeout:120000});
  const r=await p.evaluate(()=>window.__selftest);
  console.log(`[${name}] ${r.pass}/${r.total} passed, ${r.fail} failed in ${((Date.now()-t0)/1000).toFixed(1)} s`);
  r.results.filter(x=>!x.ok).forEach(x=>console.log(`   ✗ [${x.g}] ${x.name} → ${x.detail}`));
  if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}-${name}.png`,fullPage:false});
  if(process.env.REPORT)require('fs').writeFileSync(`${process.env.REPORT}-${name}.txt`,r.text);
  const after=await snap();
  await p.click('#st-back');await p.waitForTimeout(500);
  const leftover=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('hausbudget.selftest')).length);if(leftover)console.log(`[${name}] test data left behind:`,leftover);
  const okBack=await p.evaluate(()=>location.search===''&&!!document.querySelector('.nav'));
  console.log(`[${name}] own data unchanged after test & back:`,before===after,'| back in app:',okBack,'| page errors:',errs.length?errs:'none');
  // without an unlocked app, ?selftest=1 must not open anything
  const ctx2=await b.newContext({...opt,serviceWorkers:'block'});const p2=await ctx2.newPage();await ctx2.route('https://accounts.google.com/**',r=>r.abort());
  await p2.goto(APP+'?selftest=1');await p2.waitForTimeout(700);const locked=await p2.evaluate(()=>document.body.classList.contains('locked')&&!window.__hbst&&!window.__selftest);
  console.log(`[${name}] stranger opening ?selftest=1 stays locked:`,locked);
  const exOk=await example(b,opt,p,name).catch(e=>{console.log(`[${name}] example household: CRASH`,e.message.split('\n')[0]);return false});
  if(!exOk||!tucked||r.fail||before!==after||!okBack||errs.length||!locked)bad++;
  await b.close()}
 process.exit(bad?1:0)})().catch(e=>{console.log('CRASH',e.message.split('\n').slice(0,4).join(' '));process.exit(2)});
