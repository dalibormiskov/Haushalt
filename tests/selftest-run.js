// Runs the in-app self-test in a real browser (desktop + iPhone) and prints the result.
// usage: APP=http://127.0.0.1:8766/ node selftest-run.js [desktop|iphone|all]
const {chromium,devices,webkit}=require('playwright');
const APP=process.env.APP||'http://127.0.0.1:8766/';const which=process.argv[2]||'all';
(async()=>{let bad=0;
 const confs=[['desktop',{viewport:{width:1440,height:950}}],['iphone',devices['iPhone 13']]].filter(([n])=>which==='all'||which===n);
 for(const [name,opt] of confs){const b=await chromium.launch();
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
  if(!tucked||r.fail||before!==after||!okBack||errs.length||!locked)bad++;
  await b.close()}
 process.exit(bad?1:0)})().catch(e=>{console.log('CRASH',e.message.split('\n').slice(0,4).join(' '));process.exit(2)});
