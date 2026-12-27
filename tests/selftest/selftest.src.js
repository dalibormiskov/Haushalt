/* Nestfolio – Selbsttest. Loaded only in self-test mode (./?selftest=1 on a device where the app is unlocked).
   Runs the real app on built-in test data in a separate storage slot and compares what the app calculates and draws
   with values that were computed independently beforehand (exact decimal maths, see tests/selftest/gen.py).
   Your own data is never changed: the app runs with its own storage slot, a fixed date (15.11.2026) and no network.
   Only the last section reads (never writes) your own loans to recalculate them and compare loans entered by hand with imported bank plans. */
(()=>{'use strict';
const H=window.__hbst;if(!H)return;
const DATA=/*DATA*/null;
const FX=DATA.fixture,XA=DATA.expected;let X=XA.de,LG='de',TH='dark',PASS='';const T=(de,en)=>LG==='en'?en:de;
const R=[];let G='',SIG0=null;const T0=performance.now(),errs=[];
addEventListener('error',e=>errs.push(String(e.message||e)));addEventListener('unhandledrejection',e=>errs.push(String(e.reason&&e.reason.message||e.reason)));
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const norm=s=>String(s==null?'':s).replace(/[  \s]+/g,' ').replace(/−/g,'-').trim();
const ok=(c,name,detail)=>{R.push({g:G,p:PASS,name,ok:!!c,detail:c?'':(detail||'')})};
const eq=(act,exp,name)=>{const a=norm(act),e=norm(exp);ok(a===e,name,`erwartet „${e}“ – angezeigt „${a}“`)};
const has=(act,exp,name)=>{const a=norm(act),e=norm(exp);ok(a.includes(e),name,`erwartet, dass „${e}“ vorkommt – angezeigt „${a.slice(0,160)}“`)};
const near=(a,e,tol,name)=>ok(Math.abs(a-e)<=tol,name,`erwartet ${fmt(e)} – gefunden ${fmt(a)} (Toleranz ${fmt(tol)})`);
const fmt=v=>typeof v==='number'?(Math.round(v*100)/100).toLocaleString('de-DE'):String(v);
const txt=el=>el?norm(el.textContent):'';
async function click(el){if(typeof el==='string'){const s=el;el=$(s);if(!el)throw new Error('Element nicht gefunden: '+s)}el.click();await sleep(25)}
const nav=v=>click(`.nav[data-view="${v}"]`);
const toNumbers=async()=>{await nav('dashboard');await click('.home-more [data-view=numbers]')};
const preset=p=>click(`[data-act=preset][data-p="${p}"]`);
function setVal(el,v){if(typeof el==='string')el=$(el);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}
async function waitFor(sel,ms=4000){const t=Date.now();while(Date.now()-t<ms){const e=typeof sel==='function'?sel():$(sel);if(e)return e;await sleep(40)}throw new Error('Zeitüberschreitung beim Warten auf '+(typeof sel==='string'?sel:'Anzeige'))}
async function section(name,fn){G=PASS?name+' · '+PASS:name;prog(G);try{await fn()}catch(e){ok(false,'Abschnitt vollständig durchgelaufen',String(e&&e.message||e))}$$('.ov').forEach(o=>o.remove());await sleep(20)}
const kpis=()=>$$('.kpi').map(k=>({label:txt($('.lbl',k)),val:txt($('.val',k)),delta:txt($('.delta',k)),kf:txt($('.kf',k))}));
const lastToast=()=>{const t=$$('#toasts .toast');return t.length?txt(t[t.length-1]):''};

/* ---------- reading charts: y-axis scale from the gridlines, values back from pixel positions ---------- */
function parseShort(t){t=norm(t);const m=t.match(/^(-?[\d,]+) ?(k|M)? ?€$/);if(!m)return NaN;return parseFloat(m[1].replace(',','.'))*(m[2]==='k'?1e3:m[2]==='M'?1e6:1)}
const labelTol=v=>Math.abs(v)>=1e6?5e4:Math.abs(v)>=1e3?50:0.5;
function axis(svg,name){
 const lines=$$('line.gl',svg),texts=$$('text[text-anchor="end"]',svg);
 const t=lines.map(l=>{const y=+l.getAttribute('y1'),tx=texts.find(x=>Math.abs(+x.getAttribute('y')-4-y)<0.01);return{y,v:tx?parseShort(tx.textContent):NaN,lbl:tx?txt(tx):'',z:l.classList.contains('z')}});
 const z=t.find(x=>x.z);if(!z||t.length<2){ok(false,name+': Achse lesbar','keine Nulllinie gefunden');return null}
 const px=Math.abs(t[1].y-t[0].y),raw=Math.abs(t[t.length-1].v-t[0].v)/(t.length-1);
 let step=raw,best=1e9;for(let e=-2;e<9;e++)for(const c of [1,2,5]){const s=c*Math.pow(10,e),d=Math.abs(Math.log(s/raw));if(d<best){best=d;step=s}}
 const k=px/step,A={k,zeroY:z.y,val:y=>(z.y-y)/k,Y:v=>z.y-v*k};
 const even=t.every((x,i)=>!i||Math.abs(Math.abs(x.y-t[i-1].y)-px)<0.01);
 const bad=t.filter(x=>!(Math.abs(x.v-A.val(x.y))<=labelTol(x.v)+1e-6));
 ok(even&&!bad.length,name+': Achsenbeschriftung passt zum Maßstab',bad.map(x=>`Linie „${x.lbl}“ liegt bei ${fmt(A.val(x.y))} €`).join('; ')||'ungleichmäßige Gitterlinien');
 return A}
const slots=svg=>$$('rect.hz',svg).map(r=>({x:+r.getAttribute('x'),w:+r.getAttribute('width'),el:r}));
const slotOf=(S,cx)=>S.findIndex(s=>cx>=s.x-0.01&&cx<s.x+s.w-0.01);
function bars(svg,A,color){const S=slots(svg),out=new Array(S.length).fill(0);
 $$('rect.bar',svg).filter(b=>b.getAttribute('fill')===color).forEach(b=>{const x=+b.getAttribute('x'),w=+b.getAttribute('width'),y=+b.getAttribute('y'),h=+b.getAttribute('height'),i=slotOf(S,x+w/2);
  if(i<0)return;out[i]+=Math.abs(y+h-A.zeroY)<0.6?h/A.k:-h/A.k});return out}
function dots(svg,A,color){return $$('circle',svg).filter(c=>c.getAttribute('stroke')===color).map(c=>({x:+c.getAttribute('cx'),v:A.val(+c.getAttribute('cy'))})).sort((a,b)=>a.x-b.x).map(p=>p.v)}
function pathPts(p){const n=(p.getAttribute('d')||'').match(/-?\d+(\.\d+)?/g)||[];const pts=[];for(let i=0;i+1<n.length;i+=2)pts.push([+n[i],+n[i+1]]);return pts}
function cmpSeries(act,exp,A,name){const tol=Math.max(0.75/A.k,0.01);const bad=[];exp.forEach((e,i)=>{if(!(Math.abs((act[i]||0)-e)<=tol))bad.push(`Punkt ${i+1}: ${fmt(act[i]||0)} statt ${fmt(e)}`)});
 ok(act.length>=exp.length&&!bad.length,name,bad.slice(0,4).join('; ')+(bad.length>4?` … (${bad.length} Abweichungen)`:'')||`nur ${act.length} von ${exp.length} Werten gezeichnet`)}
// the tooltip is read in the same instant it is drawn: a real mouse pointer resting on the chart can't swap it in between
async function tip(svg,i){const S=slots(svg),s=S[i];if(!s)return null;const r=s.el.getBoundingClientRect(),o={bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2};
 const tp=$('#tip'),read=()=>{const rows={};$$('.tr',tp).forEach(r=>{const n=txt($('span',r));if(n)rows[n]=txt($('b',r))});return{label:txt($('.th',tp)),rows}};
 for(let k=0;k<3;k++){tp.style.opacity=0;tp.innerHTML='';s.el.dispatchEvent(new MouseEvent('mousemove',o));if(tp.style.opacity==='1')return read();
  if(document.documentElement.classList.contains('touch')){s.el.dispatchEvent(new MouseEvent('click',o));if(tp.style.opacity==='1')return read()}await sleep(20)}
 return null}


/* ---------- language × theme passes ---------- */
async function setPass(lg,th){LG=lg;TH=th;X=XA[lg];PASS=(lg==='en'?'Englisch':'Deutsch')+' · '+(th==='dark'?'dunkel':'hell');G='Umschalten · '+PASS;prog(G);
 try{H.load(FX);$('#toasts').innerHTML='';await nav('data');await click(`[data-act=settheme][data-t="${th}"]`);await click(`[data-act=setlang][data-l="${lg}"]`);await sleep(260);
  ok(document.documentElement.dataset.theme===th,`Darstellung „${th==='dark'?'Dunkel':'Hell'}“ eingeschaltet`,document.documentElement.dataset.theme);
  eq(txt($('#title')),T('Einstellungen','Settings'),`Sprache „${lg==='en'?'Englisch':'Deutsch'}“ eingeschaltet`);
  const bg=getComputedStyle(document.body).backgroundColor;ok(th==='dark'?lumOf(bg)<0.1:lumOf(bg)>0.8,`Hintergrund passt zur Darstellung`,bg)}catch(e){ok(false,'Umschalten',String(e&&e.message||e))}}
const rgbOf=c=>{const m=String(c).match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return[a[0],a[1],a[2],a.length>3?a[3]:1]};
const lumOf=c=>{const x=typeof c==='string'?rgbOf(c):c;if(!x)return 0;const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(x[0])+0.7152*f(x[1])+0.0722*f(x[2])};
// every visible text against the colour actually behind it (WCAG: 4,5 : 1 for normal text, 3 : 1 for large text)
function lowContrast(root){const mix=(t,b)=>[t[0]*t[3]+b[0]*(1-t[3]),t[1]*t[3]+b[1]*(1-t[3]),t[2]*t[3]+b[2]*(1-t[3]),1],out=[];
 const bgOf=el=>{const st=[];let e=el;while(e&&e.nodeType===1){const cs=getComputedStyle(e);if(cs.backgroundImage&&cs.backgroundImage!=='none'&&!/url\(/.test(cs.backgroundImage))return null;const c=rgbOf(cs.backgroundColor);if(c&&c[3]>0){st.push(c);if(c[3]>=1)break}e=e.parentElement}
  let b=rgbOf(getComputedStyle(document.body).backgroundColor)||[255,255,255,1];for(let i=st.length-1;i>=0;i--)b=mix(st[i],b);return b};
 $$('*',root).forEach(el=>{if(el.closest('svg,#tip,#st-pill,#toasts'))return;if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
  const cs=getComputedStyle(el);if(cs.visibility==='hidden')return;for(let o=el;o;o=o.parentElement)if(+getComputedStyle(o).opacity===0)return;if(el.disabled||el.closest('[disabled],option'))return;
  const fg=rgbOf(cs.color),bg=bgOf(el);if(!fg||!bg)return;const f=mix(fg,bg),L1=lumOf(f),L2=lumOf(bg),cr=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05),px=parseFloat(cs.fontSize),need=px>=24||(px>=18.66&&+cs.fontWeight>=700)?3:4.5;
  if(cr<need)out.push({t:norm(el.textContent).slice(0,30),cr:Math.round(cr*100)/100,need})});return out}
// words of the other language in headings, labels, buttons and messages (the test data itself has German names on purpose)
const WRONG={en:['Einnahmen','Ausgaben','Übersicht','Einstellungen','Zeitraum','Summe','Durchschnitt','läuft noch','Vorperiode','Restschuld','Monate','Einträge','Eintrag','Kategorie','Kategorien','Zinsen','Tilgung','Trendlinie','pro Monat','Vermögen','Schulden','Buchungen','Konten','Gruppe','Betrag','Datum','Notiz','Speichern','Abbrechen','Löschen','Bearbeiten','Hinzufügen','Importieren','Sicherung','Schließen','Jahresvergleich','Anteil','Verlauf','Zuletzt','Höchster','Niedrigster','Sparquote','Übrig','Neuer','Filter zurücksetzen','Unregelmäßig','Steigend','Fallend','Stabil','Steuern','Bestätigt','Beleg','Belege','Arbeitskosten','Zahlungen','Handwerkerleistungen','Arbeitsweg','Steuerpaket','Wertpapiere','Startseite','Entscheidung','Beobachtungen','Beispielhaushalt','Vermutung','Steuerhilfe','Haushalt einrichten','Überspringen','Bereiche','Gespart','Ausgeblendete','Eigenen Konten','Rein und raus','Zahlen & Diagramme','Für Fachleute','Schulden-Anteil'],
 de:['Income','Expenses','Overview','Settings','Average','Remaining','per month','in progress','Previous period','Highest','Lowest','Entries','Wealth','Category','Amount','Save','Cancel','Delete','Edit','Backup','months','Savings rate','Left over','Net worth','Debts','Close','Irregular','Rising','Falling','Stable','Taxes','Receipt','confirmed','Tradespeople','Donations','Commute','Tax package','Securities','Your month','Customise','Hidden observations','Own accounts','Money in and out','Figures & charts','For experts','Share of debt','Wealth today','Saved since','Example household','Guess','Tax helper','Probably regular','Set up your household','Skip','Areas']};
function wrongWords(root){const t=root?root.innerText:[$('main'),...$$('.nav'),$('#tabbar')].filter(Boolean).map(e=>e.innerText).join('\n'),L='A-Za-zÄÖÜäöüß';
 return WRONG[LG].filter(w=>new RegExp(`(^|[^${L}])${w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}($|[^${L}])`).test(t))}
async function readability(){
 H.S.entries.push({id:'strd',date:'2026-11-04',catId:'_unk_o',amount:42,note:'Unbekannt GmbH',q:'u',qk:'unbekannt gmbh',qp:'Unbekannt GmbH'});
 for(const [v,nm] of [['dashboard','Startseite'],['numbers','Zahlen & Diagramme'],['analytics','Analyse'],['entries','Einträge'],['wealth','Vermögen'],['categories','Kategorien'],['tax','Steuern'],['data','Einstellungen']]){
  if(v==='numbers')await toNumbers();else await nav(v);await sleep(60);const bad=lowContrast(document.body);
  ok(!bad.length,`Seite „${nm}“: alle Texte gut lesbar (Kontrast)`,bad.slice(0,3).map(b=>`„${b.t}“ ${String(b.cr).replace('.',',')} : 1 (nötig ${String(b.need).replace('.',',')} : 1)`).join('; ')+(bad.length>3?` … (${bad.length} Stellen)`:''));
  const w=wrongWords();ok(!w.length,`Seite „${nm}“: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))}
 H.S.entries=H.S.entries.filter(e=>e.id!=='strd');
 await nav('wealth');await click('tr.clk[data-wact="loan-open"]');const lo=await waitFor('.ov #ld-stats .st');await sleep(60);let ov=$('.ov');
 let bad=lowContrast(ov);ok(!bad.length,'Kreditdetails: alle Texte gut lesbar (Kontrast)',bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));
 let w=wrongWords(ov);ok(!w.length,`Kreditdetails: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '));$$('.ov').forEach(o=>o.remove());
 await nav('entries');await click($('[data-act=edit]'));await waitFor('.ov #m-amt');ov=$('.ov');
 bad=lowContrast(ov);ok(!bad.length,'Eintrag bearbeiten: alle Texte gut lesbar (Kontrast)',bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));
 w=wrongWords(ov);ok(!w.length,`Eintrag bearbeiten: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '));$$('.ov').forEach(o=>o.remove())}

/* ---------- the tests ---------- */
const realSnap=()=>{const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k.startsWith('hausbudget.selftest'))o[k]=localStorage.getItem(k)}}catch(e){}return JSON.stringify(o,Object.keys(o).sort())};
const REAL0=realSnap();

/* ---------- your own loans – read only ----------
   Reads the loans saved on this device (never writes), recalculates every schedule with a second, independent
   implementation (whole cents as BigInt) and puts loans entered by hand next to imported bank plans. */
const eu=v=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(v);
const pc=v=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:3}).format(v)+' %';
const mo=k=>k?k.slice(5,7)+'/'+k.slice(0,4):'–';
const dt=d=>d?d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(0,4):'–';
const info=(name,detail,warn)=>R.push({g:G,p:'',name,ok:true,info:true,warn:!!warn,detail:detail||''});
const addMo=(k,n)=>{let y=+k.slice(0,4),m=+k.slice(5,7)-1+n;y+=Math.floor(m/12);m=((m%12)+12)%12;return `${y}-${String(m+1).padStart(2,'0')}`};
const eom=k=>{const y=+k.slice(0,4),m=+k.slice(5,7),d=[31,(y%4===0&&y%100!==0)||y%400===0?29:28,31,30,31,30,31,31,30,31,30,31][m-1];return `${k}-${d}`};
const c2=x=>Math.round(x*100);
// interest of one month in cents, rounded half up: balance × rate ÷ 1200 (rate in % per year, up to 3 decimals)
const intC=(balC,rate)=>{const B=BigInt,n=B(balC)*B(Math.round(rate*1000)),d=1200000n;return (2n*n+d)/(2n*d)};
function indepSchedule(l){const B=BigInt,fr=l.followRate!=null?l.followRate:l.rate;
 const pay=l.payment>0?B(c2(l.payment)):intC(c2(l.principal),(l.rate||0)+(l.repay||0));
 const sp={};(l.specials||[]).forEach(x=>{sp[x.d]=(sp[x.d]||0n)+B(c2(x.a))});
 const rows=[];let bal=B(c2(l.principal)),k=l.start,dev=null,stuck=false;const P=l.plan&&l.plan.rows&&l.plan.rows.length?l.plan.rows:null;
 if(P){const p0=P[0][0];let d='9999-99';(l.specials||[]).forEach(x=>{if(x.d>=p0&&x.d<d)d=x.d});
  while(rows.length<720&&k<p0&&bal>0n){const r=(l.fixedUntil&&k>l.fixedUntil)?fr:l.rate,int=intC(bal,r);let pr=pay-int;if(pr<0n)pr=0n;if(pr>bal)pr=bal;bal-=pr;let s=sp[k]||0n;if(s>bal)s=bal;bal-=s;rows.push({m:k,d:'',int,pr,sp:s,bal,pre:true});k=addMo(k,1)}
  for(const r of P){if(r[0]>=d){dev=r[0];break}rows.push({m:r[0],d:r[6]||'',int:B(c2(r[1])),pr:B(c2(r[2])),sp:B(c2(r[3])),bal:B(c2(r[5])),bank:true});bal=B(c2(r[5]));k=addMo(r[0],1)}}
 while(rows.length<720&&bal>0n){const r=(l.fixedUntil&&k>l.fixedUntil)?fr:l.rate,int=intC(bal,r);if(pay<=int&&!sp[k]){stuck=true;break}
  let pr=pay-int;if(pr<0n)pr=0n;if(pr>bal)pr=bal;bal-=pr;let s=sp[k]||0n;if(s>bal)s=bal;bal-=s;rows.push({m:k,d:'',int,pr,sp:s,bal});k=addMo(k,1)}
 return{rows,pay,stuck,dev}}
const N=x=>Number(x)/100;
function firstDiff(app,ind){const n=Math.max(app.rows.length,ind.rows.length);
 for(let i=0;i<n;i++){const a=app.rows[i],b=ind.rows[i];if(!a||!b)return `Anzahl der Monate: App ${app.rows.length}, nachgerechnet ${ind.rows.length}`;
  if(a.m!==b.m||c2(a.int)!==Number(b.int)||c2(a.pr)!==Number(b.pr)||c2(a.sp)!==Number(b.sp)||c2(a.bal)!==Number(b.bal))
   return `${mo(a.m)}: App Zinsen ${eu(a.int)} · Tilgung ${eu(a.pr)} · Sondertilgung ${eu(a.sp)} · Restschuld ${eu(a.bal)} – nachgerechnet ${eu(N(b.int))} · ${eu(N(b.pr))} · ${eu(N(b.sp))} · ${eu(N(b.bal))}`}
 return ''}
// remaining debt on a day, after every payment due by then (bank due date, otherwise end of month)
function balOn(l,rows,day){if(day<l.start+'-01')return 0;let b=c2(l.principal);for(const r of rows){if((r.d||eom(r.m))>day)break;b=Number(r.bal)}return b}
// after the payment of a month
const balAfter=(l,rows,m)=>{if(m<l.start)return null;let b=l.principal;for(const r of rows){if(r.m>m)break;b=r.bal}return b};
const balBefore=(l,rows,m)=>m<=l.start?l.principal:balAfter(l,rows,addMo(m,-1));
const payOf=l=>l.payment>0?l.payment:H.fn.loanInt(l.principal,(l.rate||0)+(l.repay||0));
const diffTxt=(x,y)=>{const d=Math.round((x-y)*100)/100;return d?` (Unterschied ${eu(Math.abs(d))})`:''};

async function ownLoans(){
 let doc=null;try{const raw=localStorage.getItem('hausbudget.app.v1');doc=raw?H.fn.sanitizeDoc(JSON.parse(raw)):null}catch(e){doc=null}
 const loans=doc?doc.loans:[],today=H.ST.realToday;
 if(!loans.length){info('Auf diesem Gerät sind keine eigenen Kredite gespeichert – hier gibt es nichts zu vergleichen.');return}
 info(`${loans.length} Kredit${loans.length>1?'e':''} gelesen · Stichtag heute ${dt(today)}`,'Nur gelesen: an Ihren Krediten wird nichts verändert. Der Bericht enthält jetzt Ihre Kreditzahlen – teilen Sie ihn nur bewusst.');
 const SC={};
 // 1) the maths of every loan
 for(const l of loans){const app=H.fn.loanSchedule(l),ind=indepSchedule(l),nm=`„${l.name}“${l.plan?' (Bankplan)':''}`;SC[l.id]=app;
  const d=firstDiff(app,ind);ok(!d,`${nm}: alle ${app.rows.length} Monate unabhängig nachgerechnet – Zinsen, Tilgung und Restschuld auf den Cent`,d);
  const sI=ind.rows.reduce((a,r)=>a+r.int,0n);ok(c2(app.totI)===Number(sI),`${nm}: Summe der Zinsen ${eu(app.totI)}`,`nachgerechnet ${eu(N(sI))}`);
  const bA=c2(H.fn.loanBalanceAt(l,app,today)),bI=balOn(l,ind.rows,today);ok(bA===bI,`${nm}: Restschuld heute ${eu(bA/100)}`,`nachgerechnet ${eu(bI/100)}`);
  ok(app.stuck===ind.stuck&&app.dev===ind.dev,`${nm}: Laufzeitende ${mo(app.end)}${app.stuck?' (Rate deckt die Zinsen nicht)':''}`,`App ${app.stuck}/${app.dev} – nachgerechnet ${ind.stuck}/${ind.dev}`);
  if(app.stuck)info(`${nm}: Die Monatsrate deckt die Zinsen nicht – so würde der Kredit nie getilgt.`,'Bitte Rate und Sollzins prüfen.',true);
  if(l.plan){const P=l.plan.rows,used=app.rows.filter(r=>r.bank);
   const pre=app.rows.filter(r=>r.pre),p0=P[0][0],sb=H.fn.planStartBal(l);
   if(pre.length){const e=pre[pre.length-1].bal,d=Math.round((e-sb)*100)/100;info(`${nm}: Zeit vor dem Bankplan ${mo(l.start)} – ${mo(pre[pre.length-1].m)} selbst gerechnet (${pre.length} Raten ab ${eu(l.principal)})`+(d?` – Restschuld vor ${mo(p0)} ${eu(e)}, laut Bank ${eu(sb)} (Unterschied ${eu(Math.abs(d))})`:` – ergibt vor ${mo(p0)} genau den Startbetrag der Bank (${eu(sb)})`),d?`Ab ${mo(p0)} gelten die Zahlen der Bank.`:'',!!d)}
   else{const g=H.fn.loanHistGuess(l);if(g&&!l.histNo)info(`${nm}: lief offenbar schon vor dem Bankplan – ab ${mo(g.start)} mit ${eu(g.amount)} ergibt sich genau der Startbetrag der Bank (${eu(sb)})`,`Diese ${g.n} Monate fehlen im Vermögensverlauf. Vermögen → Kredite → „Ergänzen“.`,true)}
   ok(used.every((r,i)=>r.m===P[i][0]&&c2(r.int)===c2(P[i][1])&&c2(r.pr)===c2(P[i][2])&&c2(r.sp)===c2(P[i][3])&&c2(r.bal)===c2(P[i][5])),`${nm}: ${used.length} von ${P.length} Raten unverändert aus dem Bankplan übernommen${app.dev?` (ab ${mo(app.dev)} rechnet die App selbst wegen Ihrer Sondertilgung)`:''}`);
   // the bank's own figures: consistent, and computed with the same formula?
   let inc=[];for(let i=1;i<P.length;i++){if(c2(P[i-1][5])-c2(P[i][2])-c2(P[i][3])!==c2(P[i][5]))inc.push(mo(P[i][0]))}
   info(inc.length?`${nm}: In ${inc.length} Monaten passt die Restschuld der Bank nicht zu Restschuld vorher − Tilgung − Sondertilgung`:`${nm}: Die Zahlen der Bank sind in sich stimmig – jede Restschuld = Restschuld vorher − Tilgung − Sondertilgung`,inc.length?`z. B. ${inc.slice(0,4).join(', ')} – meist eine Auszahlung oder Gebühr im Plan.`:'',!!inc.length);
   const pay=c2(l.payment);let i0=P.findIndex(r=>r[1]>0&&r[2]>0&&c2(r[1])+c2(r[2])===pay);
   if(i0>=0){let bal=i0?c2(P[i0-1][5]):c2(P[i0][5])+c2(P[i0][2])+c2(P[i0][3]),same=0,bad=null;
    for(let i=i0;i<P.length;i++){const int=Number(intC(bal,l.rate)),tot=c2(P[i][1])+c2(P[i][2]),pr=Math.min(tot-int,bal);bal=bal-pr-c2(P[i][3]);if(int===c2(P[i][1])&&bal===c2(P[i][5]))same++;else if(!bad)bad=`${mo(P[i][0])}: Formel Zinsen ${eu(int/100)}, Restschuld ${eu(bal/100)} – Bank ${eu(P[i][1])}, ${eu(P[i][5])}`}
    const n=P.length-i0;info(same===n?`${nm}: Formel = Bank – ${n} Raten ab ${mo(P[i0][0])} mit Restschuld × ${pc(l.rate)} ÷ 12 fortgerechnet ergibt jeden Monat genau die Zahlen der Bank (Planende ${eu(bal/100)})`
     :`${nm}: Formel und Bank weichen in ${n-same} von ${n} Raten ab`,same===n?'':`Erster Unterschied ${bad}. Die Bank rechnet dann z. B. tagesgenau; die App verwendet für die Laufzeit des Plans trotzdem die Zahlen der Bank.`,same!==n)}}
 }
 // 2) entered by hand ↔ imported plan
 const man=loans.filter(l=>!l.plan),pl=loans.filter(l=>l.plan);
 if(!man.length||!pl.length){info(pl.length?'Alle Kredite stammen aus Bankplänen – kein von Hand eingegebener Kredit zum Vergleichen.':'Kein Tilgungsplan der Bank importiert – kein Vergleich möglich.','Vergleich „eingegeben ↔ Bankplan“ wird gemacht, sobald es beides gibt.');return}
 const cand=[];man.forEach(a=>pl.forEach(b=>{const s=H.fn.loanTwinScore(a,b);if(s>=4)cand.push({a,b,s})}));cand.sort((x,y)=>y.s-x.s);
 const used=new Set(),pairs=[];cand.forEach(x=>{if(used.has(x.a.id)||used.has(x.b.id))return;used.add(x.a.id);used.add(x.b.id);pairs.push(x)});
 for(const {a,b} of pairs)comparePair(a,b,SC[a.id],SC[b.id],today);
 // a loan entered by hand as the total of several bank loans?
 const freeM=man.filter(l=>!used.has(l.id)),freeP=pl.filter(l=>!used.has(l.id));
 for(const a of freeM){const best=bestCombo(a,freeP);
  if(best){compareCombo(a,best,SC,today);best.forEach(b=>used.add(b.id));used.add(a.id)}
  else{const near=pl.filter(b=>!used.has(b.id)).map(b=>({b,s:H.fn.loanTwinScore(a,b)})).sort((x,y)=>y.s-x.s)[0];
   if(near&&near.s>=2)info(`„${a.name}“ (eingegeben): kein Bankplan passt eindeutig – nur nachgerechnet`,`Am ehesten „${near.b.name}“ (${pc(near.b.rate)}, Rate ${eu(near.b.payment)}, ${eu(near.b.principal)} ab ${mo(near.b.start)}) – eingegeben ${pc(a.rate)}, Rate ${eu(payOf(a))}, ${eu(a.principal)} ab ${mo(a.start)}. Gehören beide zusammen, unterscheiden sie sich in mehreren Werten.`,true);
   else info(`„${a.name}“ (eingegeben): kein Bankplan dazu – nur nachgerechnet`)}}
}
function bestCombo(a,P){const pa=payOf(a);let best=null;const n=Math.min(P.length,6);
 for(let mask=3;mask<(1<<n);mask++){const set=P.slice(0,n).filter((x,i)=>mask&(1<<i));if(set.length<2)continue;
  const sp=set.reduce((s,b)=>s+b.payment,0),so=set.reduce((s,b)=>s+(b.orig||b.principal),0),sb=set.reduce((s,b)=>s+b.principal,0);
  const hit=Math.abs(sp-pa)<=Math.max(2,pa*0.01)||Math.abs(so-a.principal)<=a.principal*0.005||Math.abs(sb-a.principal)<=a.principal*0.005;
  if(hit&&(!best||set.length>best.length))best=set}
 return best}

function specialsOf(l){const o={};(l.specials||[]).forEach(x=>{o[x.d]=(o[x.d]||0)+x.a});if(l.plan)l.plan.rows.forEach(r=>{if(r[3]>0)o[r[0]]=(o[r[0]]||0)+r[3]});return o}
function comparePair(a,b,SA,SB,today){
 const p0=b.start,cs=a.start>p0?a.start:p0,pa=SA.pay,pb=SB.pay,why=[];
 if(Math.abs(a.rate-b.rate)<=0.051)why.push('Sollzins');if(Math.abs(pa-pb)<=Math.max(30,pb*0.05))why.push('Monatsrate');
 if([b.principal,b.orig].some(x=>x&&Math.abs(a.principal-x)<=x*0.02))why.push('Betrag');if((String(a.name).match(/\d+/g)||[]).some(x=>(String(b.name).match(/\d+/g)||[]).includes(x)))why.push('Nummer im Namen');
 info(`„${a.name}“ (eingegeben) ↔ „${b.name}“ (Bankplan) – gehören zusammen`,`Erkannt an: ${why.join(', ')}. Verglichen wird ab ${mo(cs)}.`);
 const W=`„${a.name}“ ↔ „${b.name}“`,line=(lbl,x,y,f,hint)=>{const same=f(x)===f(y);info(`${W}: ${lbl} ${same?'gleich: '+f(x):`eingegeben ${f(x)} · Bankplan ${f(y)}`}`,same?'':hint||'',!same)};
 line('Sollzins',a.rate,b.rate,pc,a.rate>b.rate?`Die Bank rechnet mit ${pc(b.rate)}. Steht im Vertrag ein höherer zweiter Zins, ist das der Effektivzins – Raten und Zinsen werden mit dem Sollzins berechnet.`:`Die Bank rechnet mit ${pc(b.rate)}.`);
 line('Monatsrate',pa,pb,eu,a.payment>0?'':`Die Rate des eingegebenen Kredits ergibt sich aus der Anfangstilgung ${pc(a.repay||0)}.`);
 line('Erste Rate',a.start,p0,mo,a.start<p0?`Der Bankplan beginnt erst ${mo(p0)} – die Monate davor sind nur beim eingegebenen Kredit; verglichen wird ab ${mo(cs)}.`:`Der Bankplan beginnt schon ${mo(p0)}.`);
 if(b.orig&&a.start<p0)line('Darlehensbetrag',a.principal,b.orig,eu,'Laut Bankplan (Dateiname bzw. Ihre Angabe beim Import).');
 const sA=balBefore(a,SA.rows,cs),sB=balBefore(b,SB.rows,cs);
 line(`Restschuld vor der Rate ${mo(cs)}`,sA,sB,eu,a.start<p0?`Aus Ihren Eingaben (${eu(a.principal)}, erste Rate ${mo(a.start)}) ergibt sich vor ${mo(cs)} ${eu(sA)}; laut Bank ${eu(sB)}. Typische Gründe: Auszahlung in Teilbeträgen, Monate nur mit Zinsen, ein anderer Beginn oder eine frühere Sondertilgung.`:`Der Bankplan startet mit ${eu(sB)}. Typische Gründe für einen anderen Betrag: Auszahlung in Teilbeträgen oder schon geleistete Raten vor Beginn des Plans.`);
 line('Zinsbindung bis',a.fixedUntil||'',b.fixedUntil||'',x=>x?mo(x):'–','');
 if(a.followRate!=null||b.followRate!=null)line('Zins nach der Zinsbindung (Annahme)',a.followRate!=null?a.followRate:a.rate,b.followRate!=null?b.followRate:b.rate,pc,'Das ist Ihre Annahme für die Zeit danach – sie wirkt erst nach der Zinsbindung.');
 const xa=specialsOf(a),xb=specialsOf(b),ks=[...new Set([...Object.keys(xa),...Object.keys(xb)])].filter(k=>k>=cs).sort(),dif=ks.filter(k=>Math.abs((xa[k]||0)-(xb[k]||0))>0.004);
 info(dif.length?`${W}: Sondertilgungen unterschiedlich`:`${W}: Sondertilgungen gleich${ks.length?' ('+ks.map(k=>eu(xa[k])+' '+mo(k)).join(', ')+')':' (keine)'}`,
  dif.map(k=>`${mo(k)}: eingegeben ${eu(xa[k]||0)} · Bankplan ${eu(xb[k]||0)}`).join(' · ')+(dif.length?'. Wurde eine Sondertilgung nach Erstellung des Bankplans gezahlt, fehlt sie im Plan – tragen Sie sie dann beim importierten Kredit ein.':''),!!dif.length);
 // month by month
 const RA={},RB={};SA.rows.forEach(r=>RA[r.m]=r);SB.rows.forEach(r=>RB[r.m]=r);let same=0,n=0,first=null;
 for(let m=cs;RA[m]||RB[m];m=addMo(m,1)){const x=RA[m],y=RB[m];if(!x||!y){if(!first)first={m,x,y};break}n++;
  if(c2(x.int)===c2(y.int)&&c2(x.pr)===c2(y.pr)&&c2(x.sp)===c2(y.sp)&&c2(x.bal)===c2(y.bal)&&!(y.oth>0))same++;else if(!first)first={m,x,y}}
 if(!first)info(`${W}: alle ${n} gemeinsamen Monate identisch – Zinsen, Tilgung und Restschuld auf den Cent`);
 else{const {m,x,y}=first,pb2=balBefore(b,SB.rows,m),pa2=balBefore(a,SA.rows,m);let r;
  if(!x||!y)r=!x?`Der eingegebene Kredit ist ${mo(m)} schon abbezahlt, laut Bankplan noch nicht.`:`Der Bankplan ist ${mo(m)} schon zu Ende (bzw. abbezahlt), der eingegebene Kredit noch nicht.`;
  else if(y.pr===0&&y.int>0)r=`Im Bankplan ist ${mo(m)} eine Rate nur mit Zinsen${y.oth>0?` und ${eu(y.oth)} Sonstige Beträge (z. B. Bereitstellungszinsen)`:''} – die Tilgung beginnt dort erst ${mo(addMo(m,1))}. Beim eingegebenen Kredit wird schon ${mo(m)} getilgt.`;
  else if(y.oth>0)r=`Im Bankplan stehen ${mo(m)} zusätzlich ${eu(y.oth)} Sonstige Beträge (z. B. Bereitstellungszinsen).`;
  else if(pa2!=null&&pb2!=null&&c2(pa2)!==c2(pb2))r=`Die Restschuld vor ${mo(m)} ist schon verschieden: eingegeben ${eu(pa2)} · Bankplan ${eu(pb2)}.`;
  else if(c2(x.sp)!==c2(y.sp))r=`Sondertilgung nur in einem der beiden: eingegeben ${eu(x.sp)} · Bankplan ${eu(y.sp)}.`;
  else if(c2(x.int)!==c2(y.int))r=`Gleiche Restschuld, aber andere Zinsen – ${Math.abs(a.rate-b.rate)>0.0005?`der Sollzins ist verschieden (${pc(a.rate)} · ${pc(b.rate)}).`:'die Bank rechnet diesen Monat anders (z. B. tagesgenau).'}`;
  else r=`Gleiche Zinsen, aber andere Tilgung – die Monatsrate ist verschieden (${eu(x.int+x.pr)} · ${eu(y.int+y.pr)}).`;
  info(`${W}: ${same} von ${n} gemeinsamen Monaten identisch – erster Unterschied ${mo(m)}`,(x&&y?`Eingegeben: Zinsen ${eu(x.int)}, Tilgung ${eu(x.pr)}, Restschuld ${eu(x.bal)} · Bankplan: Zinsen ${eu(y.int)}${y.oth>0?` + ${eu(y.oth)} Sonstige`:''}, Tilgung ${eu(y.pr)}, Restschuld ${eu(y.bal)}. `:'')+'Grund: '+r,true)}
 // what it means
 const tA=H.fn.loanBalanceAt(a,SA,today),tB=H.fn.loanBalanceAt(b,SB,today);info(`${W}: Restschuld heute ${Math.abs(tA-tB)<0.005?'gleich: '+eu(tA):`eingegeben ${eu(tA)} · Bankplan ${eu(tB)}${diffTxt(tA,tB)}`}`,'',Math.abs(tA-tB)>=0.005);
 const fx=b.fixedUntil||a.fixedUntil||SB.planEnd;if(fx&&fx>=cs){const fa=balAfter(a,SA.rows,fx),fb=balAfter(b,SB.rows,fx),ia=SA.rows.filter(r=>r.m>=cs&&r.m<=fx).reduce((s,r)=>s+r.int,0),ib=SB.rows.filter(r=>r.m>=cs&&r.m<=fx).reduce((s,r)=>s+r.int+(r.oth||0),0);
  info(`${W}: Restschuld nach ${mo(fx)} ${Math.abs(fa-fb)<0.005?'gleich: '+eu(fa):`eingegeben ${eu(fa)} · Bankplan ${eu(fb)}${diffTxt(fa,fb)}`}`,'',Math.abs(fa-fb)>=0.005);
  info(`${W}: Zinsen ${mo(cs)} – ${mo(fx)} ${Math.abs(ia-ib)<0.005?'gleich: '+eu(ia):`eingegeben ${eu(ia)} · Bankplan ${eu(ib)}${diffTxt(ia,ib)}`}`,ib!==ia&&SB.rows.some(r=>r.oth>0&&r.m>=cs)?'Beim Bankplan inklusive Sonstiger Beträge (z. B. Bereitstellungszinsen).':'',Math.abs(ia-ib)>=0.005)}
 info(`${W}: beide gespeichert – die Schuld wird im Vermögen doppelt gezählt (zusammen ${eu(tA+tB)} statt ${eu(tB)})`,'Unter Vermögen → Kredite können Sie beide zusammenführen: der Bankplan bleibt, Ihre Sondertilgungen werden übernommen.',true)}

function compareCombo(a,set,SC,today){const SA=SC[a.id],names=set.map(b=>`„${b.name}“`).join(' + '),W=`„${a.name}“ ↔ ${names}`;
 const pb=set.reduce((s,b)=>s+SC[b.id].pay,0),tA=H.fn.loanBalanceAt(a,SA,today),tB=set.reduce((s,b)=>s+H.fn.loanBalanceAt(b,SC[b.id],today),0);
 info(`„${a.name}“ (eingegeben) entspricht zusammen ${set.length} Bankplänen: ${names}`,'Ein Kredit mit einem Durchschnittszins kann mehrere Darlehen nur ungefähr abbilden – Unterschiede im Cent- bis Euro-Bereich pro Monat sind dann normal.');
 info(`${W}: Monatsrate ${Math.abs(SA.pay-pb)<0.005?'gleich: '+eu(pb):`eingegeben ${eu(SA.pay)} · Bankpläne zusammen ${eu(pb)}`}`,'',Math.abs(SA.pay-pb)>=0.005);
 const so=set.reduce((s,b)=>s+(b.orig||b.principal),0);info(`${W}: Betrag eingegeben ${eu(a.principal)} · Bankpläne zusammen ${eu(so)}`,'',Math.abs(a.principal-so)>=0.005);
 const bal0=set.map(b=>b.principal),w=set.reduce((s,b,i)=>s+b.rate*bal0[i],0)/bal0.reduce((s,x)=>s+x,0);info(`${W}: Sollzins eingegeben ${pc(a.rate)} · Bankpläne gewichtet ${pc(Math.round(w*1000)/1000)}`,'',Math.abs(a.rate-w)>0.0005);
 info(`${W}: Restschuld heute ${Math.abs(tA-tB)<0.005?'gleich: '+eu(tA):`eingegeben ${eu(tA)} · Bankpläne zusammen ${eu(tB)}${diffTxt(tA,tB)}`}`,'',Math.abs(tA-tB)>=0.005);
 const fx=set.map(b=>b.fixedUntil).filter(Boolean).sort()[0];if(fx){const fa=balAfter(a,SA.rows,fx),fb=set.reduce((s,b)=>s+(balAfter(b,SC[b.id].rows,fx)||0),0);info(`${W}: Restschuld nach ${mo(fx)} eingegeben ${eu(fa)} · Bankpläne zusammen ${eu(fb)}${diffTxt(fa,fb)}`,'',Math.abs(fa-fb)>=0.005)}
 info(`${W}: alle gespeichert – die Schuld wird im Vermögen doppelt gezählt (zusammen ${eu(tA+tB)} statt ${eu(tB)})`,'Löschen Sie den eingegebenen Gesamtkredit, wenn die Bankpläne ihn ersetzen (Sondertilgungen vorher beim passenden Darlehen eintragen).',true)}

/* ---------- reading a ZIP file independently (own CRC-32, bit by bit) ---------- */
function crcBit(u){let c=0xFFFFFFFF;for(const b of u){c^=b;for(let k=0;k<8;k++)c=(c&1)?((c>>>1)^0xEDB88320)>>>0:c>>>1}return(c^0xFFFFFFFF)>>>0}
function unzip(u){const dv=new DataView(u.buffer,u.byteOffset,u.byteLength),out=[],td=new TextDecoder();let p=0;
 while(p+30<=u.length&&dv.getUint32(p,true)===0x04034b50){const meth=dv.getUint16(p+8,true),crc=dv.getUint32(p+14,true),cs=dv.getUint32(p+18,true),us=dv.getUint32(p+22,true),nl=dv.getUint16(p+26,true),xl=dv.getUint16(p+28,true);
  const name=td.decode(u.subarray(p+30,p+30+nl)),data=u.subarray(p+30+nl+xl,p+30+nl+xl+cs);out.push({name,data,meth,crcOk:crcBit(data)===crc,sizeOk:cs===us&&cs===data.length});p+=30+nl+xl+cs}
 const eo=u.length-22,ok2=eo>=0&&dv.getUint32(eo,true)===0x06054b50;return{files:out,count:ok2?dv.getUint16(eo+10,true):-1,cdOk:ok2&&dv.getUint32(eo+16,true)===p&&dv.getUint32(p,true)===0x02014b50}}
/* ---------- a made-up Google Drive for the family-sharing checks (nothing leaves the device) ---------- */
function fakeDrive(){const ID={ich:'1',partner:'2',neu:'3',frueher:'7',berater:'9'},P=(n,role)=>({id:ID[n],emailAddress:n+'@example.com',role,type:'user'});
 const D={log:[],fail:'',n:0,files:{
  HH1:{perms:[P('ich','owner'),P('partner','writer')]},
  F25:{app:{nestfolio:'belege-2025'},perms:[P('ich','owner'),P('partner','reader')]},                       // shared before the app marked its shares
  F26:{app:{nestfolio:'belege-2026',hh:'HH1',sh_2:'1'},perms:[P('ich','owner'),P('partner','reader'),P('berater','reader')]}, // adviser: shared by hand
  F24:{app:{nestfolio:'belege-2024',hh:'HH0'},perms:[P('ich','owner'),P('partner','reader'),P('frueher','reader')]}}};      // another household
 const res=(j,status=200)=>new Response(status===204?null:JSON.stringify(j),{status});
 D.fetch=async(url,o={})=>{const u=new URL(url),m=o.method||'GET',a=u.pathname.replace('/drive/v3/','').split('/').map(decodeURIComponent),body=o.body?JSON.parse(o.body):null;
  D.log.push(`${m} ${a.join('/')}${u.search}`);
  if(a.length===1&&m==='GET')return res({files:Object.entries(D.files).filter(([,f])=>f.app).map(([id,f])=>({id,appProperties:{...f.app}}))});
  if(a.length===1&&m==='POST'){const id='NEU'+(++D.n);D.files[id]={app:{...body.appProperties},perms:[P('ich','owner')]};return res({id})}
  const f=D.files[a[1]];if(!f||D.fail==='all:'+a[1])return res({error:{message:'not found'}},404);
  if(a[2]==='permissions'){if(m==='GET')return res({permissions:f.perms.map(p=>({...p}))});
   if(m==='POST'){const n=body.emailAddress.split('@')[0],p={id:ID[n]||'8',emailAddress:body.emailAddress,role:body.role,type:'user'};f.perms.push(p);return res({id:p.id})}
   if(m==='DELETE'){if(D.fail==='delete'&&a[1]!=='HH1')return res({error:{message:'busy'}},500);f.perms=f.perms.filter(p=>p.id!==a[3]);return res(null,204)}}
  if(m==='PATCH'){Object.entries(body.appProperties||{}).forEach(([k,v])=>v===null?delete f.app[k]:f.app[k]=v);return res({id:a[1]})}
  return res({error:{message:'unknown'}},400)};
 D.who=id=>D.files[id].perms.map(p=>p.emailAddress.split('@')[0]).sort().join(',');
 D.writes=()=>D.log.filter(x=>!x.startsWith('GET ')).length;
 return D}
// run a check with the made-up Drive connected, then put everything back
async function withDrive(fn){const D=fakeDrive(),real=window.fetch;
 const connect=()=>{H.load(FX);Object.assign(H.S.sync,{on:true,mode:'own',fileId:'HH1',email:'ich@example.com'});$('#toasts').innerHTML=''};
 try{connect();H.fakeToken(true);window.fetch=D.fetch;await fn(D,connect)}finally{await sleep(80);window.fetch=real;H.fakeToken(false);H.load(FX)}}

async function run(){
 await section('Grundrechnungen',async()=>{const f=H.fn;
  [['1.234,56',1234.56],['1,234.56',1234.56],['-12,5',-12.5],['1.000',1000],['€ 3,99',3.99],['0,10',0.1]].forEach(([i,e])=>ok(f.parseAmt(i)===e,`Betrag „${i}“ wird als ${fmt(e)} gelesen`,'gelesen: '+f.parseAmt(i)));
  ok(isNaN(f.parseAmt('')),'Leerer Betrag wird nicht als 0 gelesen');
  ok(f.parseBankAmt('12,50-')===-12.5,'Bankbetrag mit nachgestelltem Minus („12,50-“)','gelesen: '+f.parseBankAmt('12,50-'));
  [['02.11.2026','2026-11-02'],['2.1.26','2026-01-02'],['31.13.2026',null]].forEach(([i,e])=>ok(f.parseDate(i)===e,`Datum „${i}“ → ${e||'ungültig'}`,'gelesen: '+f.parseDate(i)));
  [['Gehalt 10-2026','2026-11-02','2026-10'],['LOHN / GEHALT 04/26','2026-05-03','2026-04'],['Bezüge 10.2026','2026-10-30',''],['Miete 10-2026','2026-11-02',''],['Gehalt 01-2025','2026-11-02','']].forEach(([t,d,e])=>ok(f.periodHint(t,d)===e,`Gehaltsmonat aus „${t}“ (gebucht ${d.split('-').reverse().join('.')}) → ${e||'Buchungsmonat'}`,'erkannt: '+(f.periodHint(t,d)||'Buchungsmonat')));
  ok(Math.abs(f.fit([10,12,14,16]).slope-2)<1e-9,'Trendlinie: gleichmäßiger Anstieg ergibt genau +2 pro Monat');
  const t1=f.trend([100,100,100,100,900]);ok(t1&&t1.dir==='flat','Trend: ein einzelner Ausreißer (Bonus) kippt den Trend nicht','Ergebnis: '+(t1&&t1.dir));
  const t2=f.trend([100,110,120,130,140]);ok(t2&&t2.dir==='up','Trend: echter Anstieg wird als „Steigend“ erkannt');
  const t3=f.trend([0,0,0,0,0,40,0,0,0,0,0,0,40,100,0,0,13.3,40,0,0,0,0,0]);ok(t3&&t3.irr,'Trend: Beträge nur ab und zu (z. B. Erstattungen) → „Kommt nicht jeden Monat“ statt eines falschen Trends','Ergebnis: '+(t3&&t3.dir));
  const f3=f.fit([10,20,60]);ok(Math.abs(f3.at(1)-30)<1e-9,'Trendlinie verläuft durch den Durchschnitt (in der Mitte des Zeitraums)','Wert in der Mitte: '+f3.at(1));
  eq(f.money(1234.5),'1.235 €','Rundung auf ganze Euro');eq(f.money(-0.4),'0 €','Kein „-0 €“');eq(f.money2(-1234.5),'-1.234,50 €','Betrag mit Cent');eq(f.nf1(14.25),'14,3','Prozent mit einer Nachkommastelle');
  const sd=f.sanitizeDoc({categories:FX.categories,entries:[{id:'ok1',date:'2026-01-01',catId:'c_le',amount:5},{id:'b1',date:'2026-13-45x',catId:'c_le',amount:5},{id:'b2',date:'2026-01-01',catId:'c_le',amount:'abc'},{id:'b3',date:'2026-01-01',catId:'c_le',amount:5,pm:'2026-13'}]});
  ok(sd.entries.length===2&&!sd.entries[1].pm,'Ungültige Daten werden beim Laden aussortiert','übrig: '+sd.entries.length);
  const sc=f.loanSchedule(FX.loans[0]),xr=X.loan.rows;let bad=0,first='';
  xr.forEach((r,i)=>{const a=sc.rows[i];const row=a?[a.m,a.int.toFixed(2),a.pr.toFixed(2),a.sp.toFixed(2),a.bal.toFixed(2)]:[];if(row.join('|')!==[r[0],(+r[1]).toFixed(2),(+r[2]).toFixed(2),(+r[3]).toFixed(2),(+r[4]).toFixed(2)].join('|')){bad++;if(!first)first=`${r[0]}: App ${row.slice(1).join(' / ')} – erwartet ${r.slice(1).join(' / ')}`}});
  ok(!bad&&sc.rows.length===xr.length,`Tilgungsplan: alle ${xr.length} Monatsraten (Zins, Tilgung, Sondertilgung, Restschuld) auf den Cent genau`,first||`${sc.rows.length} statt ${xr.length} Raten`);
 });

 await section('Steuern – Rechnungen',async()=>{const f=H.fn,u=x=>new TextEncoder().encode(x);
  ok(f.tax35(695.2,1200)===139.04,'§ 35a: 20 % von 695,20 € = 139,04 €',String(f.tax35(695.2,1200)));
  ok(f.tax35(123.47,1200)===24.69,'§ 35a: auf den Cent gerundet (24,694 → 24,69 €)',String(f.tax35(123.47,1200)));
  ok(f.tax35(123.48,1200)===24.7,'§ 35a: auf den Cent gerundet (24,696 → 24,70 €)',String(f.tax35(123.48,1200)));
  ok(f.tax35(7000,1200)===1200,'§ 35a Handwerker: höchstens 1.200 € im Jahr',String(f.tax35(7000,1200)));
  ok(f.tax35(25000,4000)===4000,'§ 35a haushaltsnahe Dienstleistungen: höchstens 4.000 € im Jahr',String(f.tax35(25000,4000)));
  ok(f.taxKm({y:2026,km:23,d:210})===1835.4,'Entfernungspauschale 2026: 23 km × 210 Tage × 0,38 € = 1.835,40 €',String(f.taxKm({y:2026,km:23,d:210})));
  ok(f.taxKm({y:2025,km:30,d:200})===1960,'Entfernungspauschale 2025: (20 km × 0,30 € + 10 km × 0,38 €) × 200 Tage = 1.960,00 €',String(f.taxKm({y:2025,km:30,d:200})));
  ok(f.crc32(u('123456789'))===0xCBF43926,'ZIP-Prüfsumme (CRC-32) stimmt mit dem Standard-Prüfwert überein');
  {const Z=unzip(f.makeZip([{name:'a/b.txt',data:u('Hallo')},{name:'c.bin',data:new Uint8Array([0,1,2,255])}]));ok(Z.files.length===2&&Z.files.every(x=>x.crcOk&&x.sizeOk&&x.meth===0)&&Z.count===2&&Z.cdOk&&new TextDecoder().decode(Z.files[0].data)==='Hallo','ZIP-Datei wird korrekt aufgebaut und lässt sich wieder lesen')}
  eq(f.zipSafe('Übersicht: Größe/Maß € "x"'),'Uebersicht- Groesse-Mass EUR -x-','Dateinamen im ZIP: nur unproblematische Zeichen');
  const sd=f.sanitizeDoc({categories:[{id:'c1',name:'K',group:'G',person:'P',type:'expense',tax:'zz'},{id:'c2',name:'K2',group:'G',person:'P',type:'expense',tax:'kb'}],
   entries:[{id:'e1',date:'2026-01-01',catId:'c1',amount:5,tx:'hw',tl:3,rc:[{id:'ok_1',n:'a.pdf',by:'x@y.de'},{id:'<img>',n:'b'}]},{id:'e2',date:'2026-01-01',catId:'c1',amount:5,tx:'evil',tl:-4,tn:1}],
   taxd:[{id:'k1',y:2026,p:'Ich',km:23.7,d:210},{id:'k2',y:1890,km:5,d:5},{id:'k3',y:2026,km:99999,d:5}]});
  ok(sd.categories[0].tax===undefined&&sd.categories[1].tax==='kb','Steuerbereich einer Kategorie: nur bekannte Werte werden übernommen');
  ok(sd.entries[0].tx==='hw'&&sd.entries[0].tl===3&&sd.entries[0].rc.length===1&&sd.entries[0].rc[0].id==='ok_1','Steuerangaben am Eintrag bleiben beim Laden erhalten, ungültige Beleg-Kennungen werden verworfen',JSON.stringify(sd.entries[0]));
  ok(!sd.entries[1].tx&&sd.entries[1].tl===undefined&&sd.entries[1].tn===1,'Unbekannter Steuerbereich und negativer Arbeitsanteil werden verworfen',JSON.stringify(sd.entries[1]));
  ok(sd.taxd.length===2&&sd.taxd[0].km===23&&sd.taxd[1].km===0,'Arbeitsweg: ganze Kilometer, unsinnige Angaben werden verworfen',JSON.stringify(sd.taxd));
  const base={categories:[],rules:[],accounts:[],assets:[],loans:[],del:{}},mine={...base,entries:[{id:'m1',date:'2026-01-01',catId:'c1',amount:5,u:5,tx:'hw',tl:3}],taxd:[{id:'k1',y:2026,p:'Ich',km:23,d:210,u:5}]};
  const mg=f.mergeDocs(mine,{...base,entries:[{id:'m1',date:'2026-01-01',catId:'c1',amount:5,u:5}]});
  ok(mg.entries[0].tx==='hw'&&mg.entries[0].tl===3&&mg.taxd.length===1,'Sync mit einem Gerät, das noch die ältere App-Version hat: Steuerangaben gehen nicht verloren',JSON.stringify(mg.entries[0]));
  ok(!f.mergeDocs(mine,{...base,entries:[{id:'m1',date:'2026-01-01',catId:'c1',amount:5,u:6}]}).entries[0].tx,'Eine neuere Änderung (Zuordnung entfernt) setzt sich weiterhin durch');
 });

 await section('Beleg-Ordner – Regeln',async()=>{const f=H.fn,p=(id,n,role)=>({id,emailAddress:n+'@example.com',role,type:'user'});
  const mem=[p('1','ich','owner'),p('2','partner','writer')],perms=[p('1','ich','owner'),p('7','frueher','reader'),p('9','berater','reader')],P=f.rcPlan(mem,perms,{sh_7:'1',sh_5:'1'},'ich@example.com');
  eq(P.add.join(),'partner@example.com','Mitglied ohne Zugriff bekommt ihn');eq(P.del.join(),'7','Entzogen wird nur, was die App selbst geteilt hat – von Hand geteilte bleiben');eq(P.unmark.sort().join(),'5,7','Veraltete Merker werden aufgeräumt');
  const Q=f.rcPlan([],[p('1','ich','owner'),p('4','chef','owner')],{sh_1:'1',sh_4:'1'},'ich@example.com',{id:'1',emailAddress:'ich@example.com'});eq(Q.del.join(),'','Eigentümer und eigenes Konto werden nie entfernt');
  eq(f.rcPlan([p('2','Partner','writer')],[p('2','partner','reader')],{},'ich@example.com').add.join(),'','Groß-/Kleinschreibung der E-Mail spielt keine Rolle')});

 for(const [lg,th] of [['de','dark'],['de','light'],['en','dark'],['en','light']]){await setPass(lg,th);
 await section('Zahlen & Diagramme',async()=>{
  await toNumbers();await preset('12m');
  eq(txt($('.period')),X.p12.label,'Zeitraum „12M“');
  const K=kpis();Object.entries(X.p12.kpi).forEach(([l,[v,d]])=>{const k=K.find(x=>x.label===l);eq(k&&k.val,v,`Kachel „${l}“: Wert`);eq(k&&k.delta,d,`Kachel „${l}“: Vergleich mit Vorperiode`)});
  const cs=$('#c-cash svg'),A=axis(cs,'Cashflow-Diagramm');if(A){
   cmpSeries(bars(cs,A,'#34d399'),X.p12.series.income,A,'Cashflow-Diagramm: Einnahmen-Balken passen zu den Zahlen');
   cmpSeries(bars(cs,A,'#fb923c'),X.p12.series.expense,A,'Cashflow-Diagramm: Ausgaben-Balken passen zu den Zahlen');
   cmpSeries(bars(cs,A,'#a78bfa'),X.p12.series.savings,A,'Cashflow-Diagramm: Sparen-Balken passen zu den Zahlen');
   cmpSeries(dots(cs,A,'#60a5fa'),X.p12.series.cash,A,'Cashflow-Diagramm: Linie „Übrig“ passt zu den Zahlen')}
  for(const i of [7,9,11]){const t=await tip(cs,i),e=X.p12.tip[i];eq(t&&t.label,e.label,`Cashflow-Tooltip ${e.label}: Monat`);[T('Einnahmen','Income'),T('Ausgaben','Expenses'),T('Sparen','Savings'),T('Übrig','Left over')].forEach(n=>eq(t&&t.rows[n],e[n],`Cashflow-Tooltip ${e.label}: ${n}`))}
  const segs=$$('#c-donut circle.seg-c');const L=segs.length?2*Math.PI*+segs[0].getAttribute('r'):0;
  ok(segs.length===X.p12.donut.items.length,'Ringdiagramm: eine Farbe je Ausgabengruppe',segs.length+' Segmente');
  const badSeg=X.p12.donut.items.filter((it,k)=>{const s=segs[k];if(!s)return true;const len=it.share*L,gap=segs.length>1?Math.min(2.5,len*.3):0,dl=+s.getAttribute('stroke-dasharray').split(' ')[0];return Math.abs(dl-Math.max(0,len-gap))>0.02});
  ok(!badSeg.length,'Ringdiagramm: Anteile stimmen',badSeg.map(x=>x.name).join(', '));
  eq(txt($('#c-donut .dcv')),X.p12.donut.total,'Ringdiagramm: Summe in der Mitte');
  const ss=$('#c-stack svg'),B=axis(ss,'Gruppen-Diagramm');if(B){const S=slots(ss),tot=new Array(S.length).fill(0);$$('rect.bar',ss).forEach(b=>{const i=slotOf(S,+b.getAttribute('x')+ +b.getAttribute('width')/2);if(i>=0)tot[i]+=(+b.getAttribute('height')+1)/B.k});
   const bad=X.p12.stack.filter((e,i)=>Math.abs(tot[i]-e)>8/B.k);ok(!bad.length,'Gruppen-Diagramm: gestapelte Balken ergeben die Monatsausgaben',bad.length+' Monate weichen ab')}
  const tl=$$('.tl[data-key^="c:"]');X.p12.top.forEach((e,i)=>{const t=tl[i];eq(t&&txt($('.tl-t span',t)),e.name,`Top-Kategorie ${i+1}: Name`);eq(t&&txt($('.tl-t b',t)),e.total,`Top-Kategorie ${i+1} (${e.name}): Summe`);has(t&&txt($('.tl-s',t)),'Ø '+e.avg,`Top-Kategorie ${i+1} (${e.name}): Ø pro Monat ohne laufenden Monat`)});
  const gl=$$('.tl[data-key^="g:"]');Object.entries(X.p12.groupAvg).forEach(([g,a])=>{const t=gl.find(x=>txt($('.tl-t span',x))===g);has(t&&txt($('.tl-s',t)),'Ø '+a+T(' pro Monat',' per month'),`Ausgabengruppe „${g}“: Ø pro Monat ohne laufenden Monat`)});
  if(!X.p12.cmp){const vs=$('.kpi .vs');eq(vs&&vs.textContent,T('kein Vergleich¹','no comparison¹'),'12 Monate: Daten beginnen erst im Jan 2025 → kein irreführender Vergleich mit der Vorperiode');eq(txt($('.kpi-note')),'¹ '+X.p12.noCmp,'Hinweis erklärt, warum nicht verglichen wird')}
  await preset('6m');{const K6=kpis();Object.entries(X.p6.kpi).forEach(([l,[v,d]])=>{const k=K6.find(x=>x.label===l);eq(k&&k.val,v,`6 Monate, Kachel „${l}“: Wert`);eq(k&&k.delta,d,`6 Monate, Kachel „${l}“: Vergleich mit Vorperiode`)});
   const vs=$('.kpi .vs');has(vs&&vs.textContent,T('im Vergleich zu den 6 Monaten davor*','compared with the 6 months before*'),'Vergleich mit Vorperiode ist als „bis zum gleichen Tag“ markiert');has(vs&&vs.title,T(`bis zum gleichen Tag (${X.p6.cut})`,`up to the same day (${X.p6.cut})`),'Hinweis nennt den Stichtag der Vorperiode');ok(!$('.kpi-note'),'6 Monate: Vorperiode vollständig mit Daten → Vergleich wird gezeigt')}
  await preset('12m');
  const rows=$$('#trend tr.grp');X.p12.trends.forEach(e=>{const r=rows.find(r=>txt(r.cells[0]).replace(/^[▸▾] ?/,'')===e.name);if(!r)return ok(false,`Trendtabelle: Gruppe „${e.name}“`,'Zeile fehlt');
   eq(txt(r.cells[1]),e.total,`Trendtabelle „${e.name}“: Summe`);eq(txt(r.cells[2]),e.avg,`Trendtabelle „${e.name}“: Ø pro Monat`);eq(txt(r.cells[3]),e.last,`Trendtabelle „${e.name}“: letzter Monat`);
   const b=$('.badge',r.cells[5]);eq(txt(b),e.badge.text,`Trendtabelle „${e.name}“: Trend`);ok(b&&b.classList.contains(e.badge.cls),`Trendtabelle „${e.name}“: Farbe (${({good:'grün',bad:'rot',neu:'neutral'})[e.badge.cls]})`,b?b.className:'')});
 });


 await section('Detailseiten & Entscheidungen',async()=>{
  await toNumbers();await preset('12m');
  const nm=r=>{const s=r.querySelector('span'),cs=s.querySelector('.cs');return s.textContent.replace(cs?cs.textContent:'','').trim()},am=r=>r.querySelector('.num').childNodes[0].textContent.trim(),num=v=>+String(v).replace(/[^\d,-]/g,'').replace(',','.');
  for(const [kk,l] of [['income',T('Einnahmen','Income')],['expense',T('Ausgaben','Expenses')],['savings',T('Sparen','Savings')],['trading',T('Wertpapiere (netto)','Securities (net)')],['cash',T('Übrig','Left over')],['rate',T('Sparquote','Savings rate')]]){
   await click(`button.kpi[data-k="${kk}"]`);await waitFor('#kpi-val');await sleep(20);const v=X.p12.kpi[l][0];
   eq(txt($('#kpi-val')),v,`Kachel „${l}“ öffnet ihre Detailseite mit derselben Zahl`);eq(txt($('#title')),l,`Detailseite „${l}“: Überschrift`);
   if(!X.p12.cmp)has(txt($('#view')),T('Kein Vergleich','No comparison'),`Detailseite „${l}“: erklärt, warum nicht verglichen wird`);
   if(kk==='expense'){const rows=$$('.crow');X.p12.top.forEach((e,i)=>{const r=rows[i];eq(r&&nm(r),e.name,`Detail Ausgaben, Zeile ${i+1}: Kategorie`);eq(r&&am(r),e.total,`Detail Ausgaben, Zeile ${i+1} (${e.name}): Betrag`)});
    const tot=rows.reduce((a,r)=>a+num(am(r)),0);ok(Math.abs(tot-num(v))<=rows.length*0.5+0.5,'Detail Ausgaben: alle Kategorien zusammen ergeben die Summe',`${tot} statt ${num(v)}`);
    const bad=lowContrast(document.body);ok(!bad.length,'Detailseite: alle Texte gut lesbar (Kontrast)',bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));const w=wrongWords();ok(!w.length,`Detailseite: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))}
   if(kk==='cash'){const wf=$$('.wf tr').map(r=>txt(r));const K=X.p12.kpi;
    has(wf[0],K[T('Einnahmen','Income')][0],'Übrig: Zeile Einnahmen');has(wf[1],K[T('Ausgaben','Expenses')][0],'Übrig: Zeile Ausgaben');has(wf[2],K[T('Sparen','Savings')][0],'Übrig: Zeile Sparen');has(wf[3],v,'Übrig: Einnahmen − Ausgaben − Sparen = Übrig');ok(wf.length===4,'Übrig: keine Zeile für Wertpapiere in der Rechnung',wf.join(' | '))}
   if(kk==='savings'){const tr=$$('.wf tr.tot td');eq(tr.length?txt(tr[tr.length-1]):'',v,'Sparen: eingezahlt minus entnommen ergibt die Summe')}
   if(kk==='trading'){const tr=$$('.wf tr.tot td');eq(tr.length?txt(tr[1]):'',v,'Trading: Gewinne minus Verluste ergibt die Summe')}
   if(kk==='rate')has(txt($('#view .note-box.mt')),v,'Sparquote: Rechnung Sparen ÷ Einnahmen wird gezeigt');
   await click('#view .kh-top [data-view=numbers]');await waitFor('button.kpi')}
  // 6 months: the period before is covered → "what changed" lists the biggest changes
  await preset('6m');await click('button.kpi[data-k="expense"]');await waitFor('#kpi-val');await sleep(20);
  const dr=$$('.drv');X.p6.drv.slice(0,4).forEach((e,i)=>{const r=dr[i];const t=r?txt(r):'';has(t,e.name,`Was sich verändert hat, Zeile ${i+1}: ${e.name}`);has(t,`${e.from} → ${e.to}`,`Was sich verändert hat, ${e.name}: vorher → jetzt`);has(t,e.d,`Was sich verändert hat, ${e.name}: Veränderung`)});
  await click('#view .kh-top [data-view=numbers]');await waitFor('button.kpi');await preset('12m');
  // decisions needed: one suggestion, two unknown transactions from the same payee
  H.S.entries.push({id:'stq1',date:'2026-11-03',catId:'c_le',amount:23.45,note:'Testmarkt · Einkauf',q:'s',qs:'auto',qk:'testmarkt',qp:'Testmarkt'},{id:'stq2',date:'2026-11-04',catId:'_unk_o',amount:42,note:'Unbekannt GmbH · Rechnung 7',q:'u',qk:'unbekannt gmbh',qp:'Unbekannt GmbH'},{id:'stq3',date:'2026-11-05',catId:'_unk_o',amount:8,note:'Unbekannt GmbH · Rechnung 8',q:'u',qk:'unbekannt gmbh',qp:'Unbekannt GmbH'});H.render();await sleep(30);
  has(txt($('#qbar')),T('3 Buchungen brauchen Ihre Entscheidung','3 transactions need your decision'),'Hinweis oben: Entscheidungen nötig');
  for(const v of ['analytics','entries','wealth','data']){await nav(v);if(!/Entscheidung|decision/.test(txt($('#qbar'))))ok(false,'Hinweis oben fehlt auf Seite '+v)}ok(true,'Hinweis oben auf jeder Seite');
  await nav('dashboard');ok(!txt($('#qbar'))&&/3/.test(txt($('.hd'))),'Auf der Startseite zeigt der Block die offenen Entscheidungen');
  await toNumbers();has(txt($('#qbar')),T('3 Buchungen brauchen Ihre Entscheidung','3 transactions need your decision'),'Hinweis oben auch auf „Zahlen & Diagramme“');const K=kpis(),ex=K.find(x=>x.label===T('Ausgaben','Expenses'));eq(ex&&ex.val,H.fn.money(X.p12.series.expense.reduce((a,b)=>a+b,0)+73.45),'Offene Buchungen zählen vorläufig mit (Summe bleibt vollständig)');
  const gq=$$('.tl[data-key^="g:"]').find(x=>txt($('.tl-t span',x))===T('Zu prüfen','To review'));eq(gq&&txt($('.tl-t b',gq)),H.fn.money(50),'Unbekannte Ausgaben erscheinen als Gruppe „Zu prüfen“');
  await click('#qbar [data-view=decide]');await waitFor('.dec-row');eq($$('.dec-row').length,3,'Entscheidungsseite: 3 Buchungen');
  {const bad=lowContrast(document.body);ok(!bad.length,'Entscheidungsseite: alle Texte gut lesbar (Kontrast)',bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));const w=wrongWords();ok(!w.length,`Entscheidungsseite: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))}
  const r2=$('.dec-row[data-id="stq2"]');const a2=r2&&$('[data-dec=always]',r2);ok(a2&&a2.checked,'Gleicher Empfänger noch einmal offen → „Immer so“ ist vorausgewählt');
  if(r2){const sel=$('select',r2);sel.value='c_ur';await click($('[data-act=dec-ok]',r2));await sleep(40)}
  const s2=H.S.entries.find(e=>e.id==='stq2'),s3=H.S.entries.find(e=>e.id==='stq3');
  ok(s2&&s3&&s2.catId==='c_ur'&&s3.catId==='c_ur'&&!s2.q&&!s3.q&&s2.amount===42&&s3.amount===8,'„Immer so“: beide Buchungen dieses Empfängers zugeordnet, Beträge unverändert',JSON.stringify([s2,s3].map(e=>e&&[e.catId,e.amount,e.q])));
  ok(H.S.rules.some(r=>r.match==='unbekannt gmbh'&&r.cat==='c_ur'),'Die App merkt sich den Empfänger (Regel)');
  await click('[data-act=dec-all]');await waitFor('.ov .mf .btn.pri');await click('.ov .mf .btn.pri');await sleep(40);
  const s1=H.S.entries.find(e=>e.id==='stq1');ok(s1&&!s1.q&&s1.catId==='c_le','„Alle Vorschläge übernehmen“ bestätigt den Vorschlag');ok(!txt($('#qbar')),'Alles entschieden → kein Hinweis mehr');
  H.load(FX);await sleep(20)});

 await section('Was wir sehen',async()=>{
  H.load(FX);await toNumbers();await preset('12m');await sleep(20);
  const L=H.fn.insights(),by=Object.fromEntries(L.map(c=>[c.id,c]));
  for(const [id,ex] of Object.entries(X.ins)){const c=by[id];if(!c){ok(false,`Beobachtung „${ex[0]}“`,'fehlt');continue}
   eq(c.title,ex[0],`Beobachtung: ${ex[0].slice(0,60)}`);ex.slice(1).forEach(t=>has(c.text,t,`Beobachtung „${ex[0].slice(0,40)}…“: Details`))}
  {const w=L.filter(c=>c.kind==='warn').map(c=>c.id).sort().join(),ex=Object.keys(X.flags.base).filter(k=>X.flags.base[k].kind==='warn').sort().join();eq(w,ex,'Bei den Testdaten nur der Hinweis zu deutlich teureren Lebensmitteln')}
  const box=$$('.ins-list .ins');ok(box.length===4,'Übersicht zeigt die 4 wichtigsten Beobachtungen',box.length+' Karten');has(txt($('#view')),T('keine Finanz- oder Steuerberatung','not financial or tax advice'),'Hinweis „keine Finanzberatung“ unter den Beobachtungen');
  await click('[data-act=nav][data-view=insights]');await waitFor('.ins');eq($$('.ins').length,L.filter(c=>c.id!=='open').length+(L.some(c=>c.id==='open')?1:0),'Seite „Was wir sehen“ zeigt alle Beobachtungen');
  {const bad=lowContrast(document.body);ok(!bad.length,'Seite „Was wir sehen“: alle Texte gut lesbar (Kontrast)',bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));const w=wrongWords();ok(!w.length,`Seite „Was wir sehen“: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))}
  await click('.ins[data-ins="review"]');await waitFor('#kpi-val');eq(txt($('#title')),T('Ausgaben','Expenses'),'Beobachtung „Monatsrückblick“ öffnet die Detailseite Ausgaben');
  has(txt($('#view')),T('Was wir in dieser Zahl sehen','What we see in this figure'),'Detailseite zeigt die passenden Beobachtungen');
  // things the app should notice (made-up transactions added to the test data)
  const S_=H.S,ta=S_.entries.filter(e=>e.catId==='c_st'&&e.date<'2026-11-12'&&e.date>='2025-11-12').map(e=>+e.amount).sort((a,b)=>a-b),md=ta.length%2?ta[ta.length>>1]:(ta[ta.length/2-1]+ta[ta.length/2])/2;
  S_.entries.push({id:'si1',date:'2026-11-12',catId:'c_st',amount:450,note:'Stadtwerke Nachzahlung'},{id:'si2',date:'2026-11-11',catId:'c_le',amount:49.9,note:'Testladen'},{id:'si3',date:'2026-11-13',catId:'c_le',amount:49.9,note:'Testladen'},{id:'si4',date:'2026-11-03',catId:'c_le',amount:6.9,note:'Kontoführungsentgelt'},{id:'si5',date:'2025-12-18',catId:'c_ur',amount:820,note:'Weihnachtsreise'});
  S_.entries=S_.entries.filter(e=>!(e.note==='Familienkasse'&&e.date>='2026-10-01'));S_.accounts.push({id:'a_old',name:'Altkonto',kind:'checking',person:'',iban:''});S_.entries.push({id:'si6',date:'2026-09-01',catId:'c_le',amount:12,note:'Altkonto Einkauf',acct:'a_old'});
  ['01','02','03','04','05','06','07','08','09','10','11'].forEach((m,i)=>S_.entries.push({id:'sm'+m,date:`2026-${m}-12`,catId:'c_tv',amount:i<5?9.99:i<8?10.99:11.99,note:'Musikdienst'}));
  S_.ui.kids=['Kind 1'];S_.entries.filter(e=>e.date>='2026-11-01').forEach(e=>e.u=Date.now());H.fn.setSeen(Date.now()-3600e3);H.render();await sleep(20);
  const M=Object.fromEntries(H.fn.insights().map(c=>[c.id.replace(/:.*/,''),c]));
  eq(M.big&&M.big.title,T('Höher als sonst: Strom 450,00 € am 12.11.2026','Higher than usual: Strom 450,00 € on 12.11.2026'),'Erkennt eine ungewöhnlich hohe Zahlung');has(M.big&&M.big.text,T(`Sonst um ${H.fn.money(md)}`,`Usually around ${H.fn.money(md)}`),'… und nennt den üblichen Betrag (Median)');
  eq(M.dup&&M.dup.title,T('Zweimal abgebucht? Testladen 49,90 €','Charged twice? Testladen 49,90 €'),'Erkennt eine mögliche doppelte Abbuchung');
  eq(M.miss&&M.miss.title,T('Erwartet, aber nicht gebucht: Familienkasse (259,00 €)','Expected but not booked: Familienkasse (259,00 €)'),'Erkennt eine ausgebliebene regelmäßige Zahlung (Kindergeld)');
  eq(M.fees&&M.fees.title,T('Bankgebühren und Kontozinsen 2026: 6,90 €','Bank fees and account interest 2026: 6,90 €'),'Zählt Bankgebühren');
  has(M.season&&M.season.title,T('Vor einem Jahr, im Dez 2025: Urlaub 820 €','A year ago, in Dez 2025: Urlaub 820 €'.replace('Dez','Dec')),'Saisonaler Hinweis aus dem Vorjahr');
  eq(M.stale&&M.stale.title,T('Altkonto: seit 75 Tagen keine Buchung','Altkonto: no transaction for 75 days'),'Konto ohne neue Buchungen');
  has(M.kids&&M.kids.title,'Kind 1 '+X.insKids['Kind 1'],'Kosten je Kind seit Januar');
  has(M.seen&&M.seen.title,T('Seit Ihrem letzten Besuch','Since your last visit'),'„Seit Ihrem letzten Besuch“ zählt neue oder geänderte Einträge');
  {const c=H.fn.insights().find(c=>c.id.startsWith('chg:')&&/Musikdienst/.test(c.title));eq(c&&c.title,T('Musikdienst: Betrag geändert von 10,99 € auf 11,99 €','Musikdienst: amount changed from 10,99 € to 11,99 €'),'Preisänderung: die letzte Erhöhung wird genannt (nicht die erste)');has(c&&c.text,T('Seit 12.09.2026','Since 12.09.2026'),'… mit dem Datum, seit dem der neue Betrag gilt');ok(c&&c.kind==='warn','Neue Preiserhöhung (letzte 3 Monate) steht als Hinweis oben')}
  ok(['big','dup','miss'].every(k=>M[k]&&M[k].kind==='warn'),'Auffälligkeiten stehen als Hinweis oben');
  S_.ui.insOff=['yflag'];await nav('dashboard');await sleep(20);{const c=$$('.hm .ins');eq(c.map(e=>H.fn.insType(e.dataset.ins)).join(),'big,miss,dup','Startseite: Auffälligkeiten zuerst, nach Betrag geordnet');
   const red=getComputedStyle(c[2]||document.body).borderTopColor,amber=getComputedStyle(c[0]||document.body).borderTopColor;ok(c[2]&&c[2].classList.contains('alert')&&!c[0].classList.contains('alert')&&!c[1].classList.contains('alert')&&red!==amber,'Rot nur für die mögliche doppelte Abbuchung, sonst gelb',`${red} / ${amber}`)}
  H.fn.setSeen(0);H.load(FX);await sleep(20)});
 await section('Startseite',async()=>{const f=H.fn,E=X.home;
  const pieces=()=>$$('#view .home>[data-piece]').map(e=>e.dataset.piece).join(),cards=()=>$$('.hm .ins').map(e=>e.dataset.ins),types=()=>cards().map(f.insType).join();
  const clean=(root,name)=>{const bad=lowContrast(root);ok(!bad.length,`${name}: alle Texte gut lesbar (Kontrast)`,bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));const w=wrongWords(root===document.body?null:root);ok(!w.length,`${name}: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))};
  const month=(e,what)=>{eq(txt($('#hm-month')),e.title,`${what}: Monat`);
   [['income','Einnahmen'],['expense','Ausgaben'],['cash','Übrig']].forEach(([k,n])=>{const b=$(`.hm-f[data-k="${k}"]`);eq(b&&txt($('b',b)),e[k][0],`${what}: ${n}`);eq(b&&txt($('.delta',b)),e[k][1],`${what}: ${n} im Vergleich zum Monat davor`)});
   eq(txt($('.hm-s[data-k="savings"]')),T('Gespart: ','Saved: ')+e.savings,`${what}: Gespart`);
   const t=$('.hm-s[data-k="trading"]');if(e.trading)eq(t&&txt(t),T('Wertpapiere: ','Securities: ')+e.trading,`${what}: Wertpapiere`);else ok(!t,`${what}: ohne Wertpapiergeschäfte keine Zeile dafür`,txt(t));
   eq(txt($('#hm-cmp')),e.cmp,`${what}: nennt den Vergleichsmonat`)};
  H.load(FX);await nav('dashboard');await sleep(30);
  eq(pieces(),'month,wealth','Standard: „Ihr Monat“ und „Vermögen heute“ – ohne offene Entscheidungen kein Block dafür');
  eq(txt($('#title')),T('Übersicht','Overview'),'Startseite: Überschrift');ok(!$('#newBtn').offsetParent&&!$('#subtitle').offsetParent,'Startseite: ohne Untertitel und „Neuer Eintrag“ (spart Platz)');ok(!$('.kpi')&&!$('#c-cash')&&!txt($('#fbar')),'Startseite: ohne Kacheln, Diagramme und Filterleiste');
  month(E.now,'Laufender Monat');
  H.setF({preset:'years',years:[2025],groups:['Wohnen'],persons:['Ich'],gran:'year'});await sleep(20);month(E.now,'Mit gesetzten Filtern unverändert');
  for(const [last,e,what] of [['2026-10',E.oct,'Daten nur bis Oktober'],['2026-07',E.jul,'Daten nur bis Juli']]){H.load(FX);H.S.entries=H.S.entries.filter(x=>(x.pm||x.date.slice(0,7))<=last);H.render();await sleep(20);month(e,what)}
  // observations on the home screen
  H.load(FX);await nav('dashboard');await sleep(20);
  eq(types(),X.homeTop.join(),'Startseite: höchstens 3 Beobachtungen, die mit dem größten Betrag zuerst');
  ok($$('.hm .ins.mini').length===3&&!$('.hm .ins-b span')&&$$('.hm [data-act=ins-menu]').length===3,'Startseite: nur Titel, jede Karte mit „⋯“');
  has(txt($('.hm')),T('keine Finanz- oder Steuerberatung','not financial or tax advice'),'Startseite: Hinweis „keine Finanzberatung“');
  const L=f.insights(),sigs=Object.fromEntries(L.map(c=>[c.id,f.insSig(c)]));
  if(!SIG0)SIG0=sigs;else ok(JSON.stringify(sigs)===JSON.stringify(SIG0),'Sprache und Darstellung machen eine Karte nicht „neu“',Object.keys(sigs).filter(k=>sigs[k]!==SIG0[k]).join(', '));
  ok(cards().every(id=>{const s=H.S.ui.insSeen[id];return s&&s[0]===sigs[id]&&s[1]==='2026-11-15'}),'Die App merkt sich, seit wann eine Karte zu sehen ist',JSON.stringify(H.S.ui.insSeen));
  // ranking and the 14 days, on made-up cards
  const mk=(id,o)=>Object.assign({id,prio:5,kind:'info',sig:[id]},o),ids=(l,off,seen)=>f.homeCards(l,off||[],seen||{},'2026-11-15').map(c=>c.id).join();
  const R1=[mk('rec',{prio:6}),mk('review',{impact:50}),mk('fees',{impact:900}),mk('miss:a',{kind:'warn',impact:10}),mk('open',{kind:'warn',impact:9999}),mk('dup:b',{kind:'warn',impact:40})];
  eq(ids(R1),'dup:b,miss:a,fees','Reihenfolge: Warnungen zuerst, dann der größere Betrag; „offene Entscheidungen“ nie als Karte');
  eq(ids(R1,['dup','fees']),'miss:a,review,rec','Ausgeblendete Arten erscheinen nicht, die nächsten rücken nach');
  const R2=[mk('save'),mk('nw'),mk('split')],sn=(c,d)=>[f.insSig(c),d];
  eq(ids(R2,[],{save:sn(R2[0],'2026-11-05'),nw:sn(R2[1],'2026-11-10')}),'split,nw,save','Bei gleichem Betrag: die neuere Karte zuerst');
  eq(ids([mk('a',{prio:7}),mk('b',{prio:3})]),'b,a','Sonst gilt die gewohnte Rangfolge');
  const c1=mk('fees',{impact:5});
  eq(ids([c1],[],{fees:sn(c1,'2026-11-02')}),'fees','Eine Karte bleibt 13 Tage nach dem ersten Anzeigen sichtbar');
  eq(ids([c1],[],{fees:sn(c1,'2026-11-01')}),'','Nach 14 Tagen ohne Neues verschwindet sie von der Startseite');
  eq(ids([Object.assign({},c1,{sig:['neu']})],[],{fees:sn(c1,'2026-10-01')}),'fees','Neue Zahlen machen die Karte wieder neu');
  const without=X.homeNoChg.join(),seenChg=d=>{H.S.ui.insSeen={chg:[sigs.chg,d]};H.render()};
  seenChg('2026-11-01');await sleep(20);eq(types(),without,'Startseite: eine 14 Tage alte Karte macht der nächsten Platz');
  seenChg('2026-11-02');await sleep(20);eq(types(),X.homeTop.join(),'Startseite: nach 13 Tagen ist sie noch da');
  // don't show again
  await click('.hm [data-act=ins-menu][data-id="chg"]');let ov=await waitFor('.ov .mf .btn.pri').then(()=>$('.ov'));clean(ov,'Fenster „Nicht mehr zeigen“');
  await click('.ov .mf .btn.pri');await sleep(30);eq(types(),without,'„Nicht mehr zeigen“ nimmt diese Art von der Startseite');ok((H.S.ui.insOff||[]).join()==='chg','… und merkt sich das auf dem Gerät',JSON.stringify(H.S.ui.insOff));
  await click($$('#toasts .toast button').pop());await sleep(30);eq(types(),X.homeTop.join(),'„Rückgängig“ holt die Karte zurück');
  await click('.hm [data-act=ins-menu][data-id="chg"]');await click('.ov .mf .btn.pri');await sleep(30);
  await click('.hm [data-act=nav][data-view=insights]');await waitFor('.ins');ok(!!$('.ins[data-ins="chg"]'),'„Was wir sehen“ zeigt auch ausgeblendete Karten');
  await nav('data');has(txt($('#hidden-card')),T('Geänderte regelmäßige Beträge','Changed regular amounts'),'Einstellungen nennen die ausgeblendete Art');clean($('#view'),'Einstellungen mit ausgeblendeter Art');
  H.ST.dl.length=0;await click('[data-act=export]');{const b=H.ST.dl.pop();ok(b&&!/insOff|insSeen|"ui"/.test(b.text),'Startseite und ausgeblendete Karten bleiben auf dem Gerät (nicht in Sicherung oder Drive)')}
  await nav('data');await click('[data-act=ins-unhide][data-t="chg"]');await sleep(20);has(txt($('#hidden-card')),T('Nichts ausgeblendet.','Nothing is hidden.'),'„Wieder zeigen“ in den Einstellungen');
  await nav('dashboard');await sleep(20);eq(types(),X.homeTop.join(),'… danach ist die Karte wieder auf der Startseite');
  H.S.ui.home='kaputt';H.S.ui.insOff=['<img>',5,'chg'];H.S.ui.insSeen=[1];H.render();await sleep(20);
  ok(pieces()==='month,wealth'&&types()===without,'Unbrauchbare gespeicherte Einstellungen schaden nicht',pieces()+' / '+types());
  // the other two blocks
  H.load(FX);await nav('dashboard');
  const q=(id,a)=>({id,date:'2026-11-04',catId:'_unk_o',amount:a,note:'Unbekannt GmbH',q:'u',qk:'unbekannt gmbh',qp:'Unbekannt GmbH'});
  H.S.entries.push(q('sth1',42));H.render();await sleep(20);has(txt($('.hd')),T('1 Entscheidung offen','1 decision open'),'Block „Entscheidungen“: Einzahl');
  H.S.entries.push(q('sth2',8));H.render();await sleep(20);has(txt($('.hd')),T('2 Entscheidungen offen','2 decisions open'),'Block „Entscheidungen“: Anzahl');
  eq(pieces(),'month,decide,wealth','Die drei Blöcke in der Standard-Reihenfolge');ok(!txt($('#qbar'))&&!cards().includes('open'),'Startseite: kein zweiter Hinweis zu den Entscheidungen');
  // on a phone the three blocks must be visible without scrolling
  if(innerWidth>=375&&innerWidth<=480&&innerHeight>=660){scrollTo(0,0);await sleep(30);const b=$('.hw').getBoundingClientRect().bottom,tb=$('#tabbar'),lim=tb&&getComputedStyle(tb).display!=='none'?tb.getBoundingClientRect().top:innerHeight;ok(b<=lim-4,'iPhone: alle drei Blöcke sind ohne Scrollen sichtbar',`Unterkante bei ${Math.round(b)} von ${innerHeight} Punkten`);
  }
  if(innerWidth<=480)ok($$('.hm,.hm-f,.hd,.hw').every(e=>e.scrollWidth<=e.clientWidth+1),'Handy: nichts ragt seitlich aus den Blöcken',$$('.hm,.hm-f,.hd,.hw').filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className).join(', '));
  clean(document.body,'Startseite mit allen drei Blöcken');
  await click('.hd [data-view=decide]');await waitFor('.dec-row');ok($$('.dec-row').length===2,'Block „Entscheidungen“ führt zur Entscheidungsseite');
  await nav('dashboard');{const w=X.wealth.kpi[T('Nettovermögen','Net worth')];eq(txt($('#hw-net')),w[0],'„Vermögen heute“: Nettovermögen');has(txt($('.hw')),w[1],'„Vermögen heute“: Veränderung in 12 Monaten')}
  await click('.hw');eq(txt($('#title')),T('Vermögen','Wealth'),'„Vermögen heute“ führt zur Seite Vermögen');
  H.load(Object.assign({},FX,{accounts:[],assets:[],loans:[]}));await nav('dashboard');ok(!$('.hw'),'Ohne Konten, Werte und Kredite kein Vermögensblock');
  // a figure opens its detail page for that month
  H.load(FX);H.setF({groups:['Wohnen']});await nav('dashboard');await click('.hm-f[data-k="expense"]');await waitFor('#kpi-val');
  eq(txt($('#title')),T('Ausgaben','Expenses'),'Zahl antippen öffnet die Detailseite');eq(txt($('#kpi-val')),E.now.expense[0],'… mit derselben Zahl');ok(H.F.from==='2026-11'&&H.F.to==='2026-11'&&!H.F.groups.length,'… für genau diesen Monat, ohne Gruppenfilter',JSON.stringify(H.F));
  await click('#view .kh-top [data-view=dashboard]');ok(!!$('.hm'),'Zurück führt zur Startseite');
  // figures & charts, and the year in review
  H.load(FX);await nav('dashboard');await click('.home-more [data-view=numbers]');eq(txt($('#title')),T('Zahlen & Diagramme','Figures & charts'),'Ein Tipp zu „Zahlen & Diagramme“');
  ok($$('.kpi').length===6&&!!$('#c-cash svg')&&!!$('#c-donut svg')&&!!$('#c-stack svg')&&!!$('#trend table'),'… dort sind alle Kennzahlen und Diagramme');ok($('.nav[data-view=dashboard]').classList.contains('on'),'… unter „Übersicht“');
  ok($$('#view .delta, #view .badge').every(e=>e.classList.contains('neu')),'Vergleiche und Trends sind neutral – Pfeile zeigen die Richtung');
  has(txt($('[data-act=preset][data-p=ytd]')),T('Dieses Jahr','This year'),'Zeitraum „Dieses Jahr“ statt „YTD“');has(txt($('#c-cash').closest('.card')),T('Rein und raus','Money in and out'),'Überschrift „Rein und raus“');
  await click('#view .back [data-view=dashboard]');ok(!!$('.hm'),'Zurück zur Startseite');
  await click('.hm [data-act=nav][data-view=insights]');await click('.ins[data-ins="year"]');eq(txt($('#title')),T('Zahlen & Diagramme','Figures & charts'),'Jahresrückblick öffnet „Zahlen & Diagramme“');
  // customise the home screen
  H.load(FX);await nav('dashboard');await click('[data-act=home-edit]');ov=$('.ov');
  const row=id=>$(`.hrow[data-id="${id}"]`,ov),box=id=>$('[data-hon]',row(id)),order=()=>$$('.hrow',ov).map(r=>r.dataset.id).join();
  eq(order(),'month,decide,wealth,kpis,cash,donut,stack,top,trends','„Startseite anpassen“ bietet alle Teile an');ok($$('[data-hon]:checked',ov).map(x=>x.closest('.hrow').dataset.id).join()==='month,decide,wealth','Anfangs sind die drei Blöcke eingeschaltet');clean(ov,'Fenster „Startseite anpassen“');
  await click(box('cash'));await sleep(30);eq(pieces(),'month,wealth,cash','Ein Diagramm einschalten');ok(!!$('#c-cash svg')&&$('.home>.fbar')&&$('.home>.fbar').nextElementSibling.dataset.piece==='cash','… mit Zeitraum-Filter direkt darüber');
  for(let i=0;i<4;i++)await click($('[data-hmove="-1"]',row('cash')));await sleep(30);eq(pieces(),'cash,month,wealth','Mit ▲ nach oben schieben');ok($('[data-hmove="-1"]',row('cash')).disabled,'Ganz oben geht es nicht weiter hoch');
  await click($('[data-hmove="1"]',row('cash')));await sleep(30);eq(pieces(),'month,cash,wealth','Mit ▼ nach unten schieben');
  for(const id of ['month','decide','wealth','cash'])await click(box(id));await sleep(30);ok(!pieces()&&!!$('#view .home .empty')&&!!$('[data-act=home-edit]'),'Alles ausgeschaltet: Hinweis und Knopf zum Anpassen bleiben');
  H.S.entries.push(q('sth3',5));H.render();await sleep(20);ok(!!txt($('#qbar')),'Ist der Entscheidungsblock aus, erscheint der Hinweis oben auch auf der Startseite');H.S.entries.pop();
  for(const id of ['kpis','cash','donut','stack','top','trends'])await click(box(id));await sleep(60);
  ok(pieces()==='kpis,cash,donut,stack,top,trends'.split(',').sort((a,b)=>order().split(',').indexOf(a)-order().split(',').indexOf(b)).join()&&$$('.kpi').length===6&&!!$('#c-donut svg')&&!!$('#c-stack svg')&&!!$('#trend table')&&$$('.home>.fbar').length===1,'Alle Zahlen und Diagramme lassen sich auf die Startseite legen',pieces());
  await click($$('.mf .btn',ov)[1]);ok(!$('.ov'),'„Fertig“ schließt das Fenster');await nav('wealth');await nav('dashboard');ok(!!$('#trend table'),'Die eigene Startseite bleibt erhalten');clean(document.body,'Eigene Startseite mit Diagrammen');
  await click('[data-act=home-edit]');ov=$('.ov');await click($$('.mf .btn',ov)[0]);await sleep(30);eq(pieces(),'month,wealth','„Standard wiederherstellen“');ov.remove();
  // plain words and the "?" explanations
  const CM=f.catMap();eq(CM.get('_xfer').name,T('Zwischen eigenen Konten','Between own accounts'),'Alltagswort statt „Umbuchung“');eq(CM.get('_unk_o').name,T('Was ist das? · Ausgang','What is this? · money out'),'Alltagswort statt „Noch nicht zugeordnet“');
  [['month','Kommt nicht jeden Monat','Not every month'],['quarter','Kommt nicht jedes Quartal','Not every quarter'],['year','Kommt nicht jedes Jahr','Not every year']].forEach(([g,de,en])=>{const d=document.createElement('div');d.innerHTML=f.trendBadge({irr:true,nz:1,n:8},true,g);eq(txt($('.badge',d)),T(de,en),`Unregelmäßig (${g}): „${de}“`);ok(!!$('[data-help=irr]',d),`… mit „?“ (${g})`)});
  ok($$('.hm .help').map(e=>e.dataset.help).join()==='left,cmp','Startseite: „?“ bei „Übrig“ und beim Vergleich');
  await click('.hm .help[data-help=cmp]');ov=$('.ov');has(txt(ov),T('Vorperiode','previous period'),'„?“ öffnet die Erklärung mit dem Fachwort');clean(ov,'Erklärung zum Vergleich');await click('.ov .mf .btn');ok(!$('.ov'),'Erklärung lässt sich schließen');
  const TERM={xfer:['Umbuchung','transfer'],irr:['unregelmäßig','irregular'],unk:['nicht zugeordnet','not assigned'],cmp:['Vorperiode','previous period'],left:['Übrig =','Left over ='],flow:['Cashflow','cash flow'],sec:['Trading','trading'],debt:['Verschuldungsgrad','debt ratio']};
  eq(f.helpKeys().sort().join(),Object.keys(TERM).sort().join(),'Alle Erklärungen werden geprüft');
  for(const [k,t] of Object.entries(TERM)){f.helpModal(k);ov=$$('.ov').pop();has(txt(ov),T(t[0],t[1]),`Erklärung „${k}“ nennt das Fachwort`);clean(ov,`Erklärung „${k}“`);ov.remove()}
  await nav('wealth');ok(!!$('.help[data-help=debt]'),'Vermögen: „?“ beim Schulden-Anteil');
  await click('.nav[data-view=dashboard]');await click('.home-more [data-view=numbers]');ok(!!$('.help[data-help=flow]'),'„?“ bei „Rein und raus“');await click('button.kpi[data-k="trading"]');await waitFor('#kpi-val');ok(!!$('.help[data-help=sec]'),'Detailseite Wertpapiere: „?“');
  await nav('entries');await click($('[data-act=edit]'));await waitFor('.ov #m-amt');ok(!!$('.ov .help[data-help=xfer]'),'Eintrag bearbeiten: „?“ bei „Zwischen eigenen Konten“');await click('.ov .help[data-help=xfer]');ok($$('.ov').length===2,'Die Erklärung öffnet sich über dem Fenster');$$('.ov').forEach(o=>o.remove());
  // colours: red only where something needs attention
  const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim().toLowerCase();
  eq(css('--exp'),TH==='dark'?'#fb923c':'#c2410c','Ausgaben in ruhigem Orange');eq(css('--alert'),TH==='dark'?'#fb7185':'#be123c','Rot nur für Dinge, die Aufmerksamkeit brauchen');
  await nav('data');{const c=$('#checked-card');has(txt(c),T('Berechnungen geprüft (Version 1.5)','Calculations checked (version 1.5)'),'Einstellungen: „Berechnungen geprüft“ mit Version');const d=c&&$('details',c);ok(d&&!d.open&&txt($('summary',d))===T('Für Fachleute','For experts'),'Der Selbsttest liegt eingeklappt unter „Für Fachleute“')}
  H.load(FX);await sleep(20)});

 await section('Erste Schritte',async()=>{const f=H.fn,E=X.first;
  const clean=(root,name)=>{const bad=lowContrast(root);ok(!bad.length,`${name}: alle Texte gut lesbar (Kontrast)`,bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));const w=wrongWords(root===document.body?null:root);ok(!w.length,`${name}: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))};
  const cat=n=>H.S.categories.find(c=>c.name===n),fresh=()=>{H.load(Object.assign(f.freshState(),{accounts:[],assets:[],loans:[]}));return $$('.ov').forEach(o=>o.remove())};
  // setup: who lives here
  fresh();f.setupModal();let ov=$('.ov');has(txt(ov),T('Schritt 1 von 3','Step 1 of 3'),'Einrichtung: Schritt 1');clean(ov,'Einrichtung, Schritt 1');
  setVal($('#su-me',ov),'Sara');setVal($('#su-n',ov),'1');await sleep(20);setVal($('[data-kid-n="0"]',ov),'Mia');await click($('[data-su=people]',ov));
  ok(cat(T('Gehalt Sara','Salary Sara'))&&cat(T('Gehalt Sara','Salary Sara')).person==='Sara','Einrichtung: „Gehalt Ich“ heißt jetzt nach Ihnen');
  ok(!H.S.categories.some(c=>/Partner|partner/.test(c.name)||c.person==='Partner'),'Ohne Partner/in fallen deren Kategorien weg');
  ok(cat(T('Sport Mia','Sports Mia'))&&cat(T('Sport Mia','Sports Mia')).person==='Mia'&&!H.S.categories.some(c=>/Kind 2|child 2|Child 2/.test(c.name+c.person)),'Ein Kind: Kategorien mit seinem Namen, keine für ein zweites Kind');
  ok(!!cat(T('Kindergeld','Child benefit')),'Mit Kind bleibt das Kindergeld');eq(f.kidsList().join(),'Mia','Die App merkt sich, wer die Kinder sind');
  has(txt(ov),T('Schritt 2 von 3','Step 2 of 3'),'Einrichtung: Schritt 2');clean(ov,'Einrichtung, Schritt 2');await click($('[data-su=w0]',ov));
  ok(!f.modOn('wealth')&&$('.nav[data-view=wealth]').hidden,'„Nein“ zu Vermögen blendet den Bereich aus');
  has(txt(ov),T('Schritt 3 von 3','Step 3 of 3'),'Einrichtung: Schritt 3');await click($('[data-su=t1]',ov));ok(f.modOn('tax')&&!$('.nav[data-view=tax]').hidden,'„Ja“ zur Steuerhilfe lässt den Bereich an');
  clean(ov,'Einrichtung, fertig');await click($('[data-su=done]',ov));ok(!$('.ov'),'„Später“ schließt die Einrichtung');
  fresh();f.setupModal();ov=$('.ov');setVal($('#su-me',ov),'Sara');setVal($('#su-pa',ov),'Jonas');setVal($('#su-n',ov),'3');await sleep(20);setVal($('[data-kid-n="0"]',ov),'Mia');setVal($('[data-kid-n="2"]',ov),'Leo');await click($('[data-su=people]',ov));
  ok(cat(T('Gehalt Jonas','Salary Jonas'))&&cat(T('Sport Leo','Sports Leo'))&&cat(T('Freizeit Leo','Leisure Leo'))&&cat(T('Sport Kind 2','Sports Child 2')),'Drei Kinder: ein drittes bekommt eigene Kategorien, ein leerer Name bleibt „Kind 2“',H.S.categories.map(c=>c.name).join(', '));
  eq(f.kidsList().join(),['Mia',T('Kind 2','Child 2'),'Leo'].join(),'… und alle drei zählen als Kinder');$$('.ov').forEach(o=>o.remove());
  fresh();f.setupModal();ov=$('.ov');setVal($('#su-me',ov),'Sara');await click($('[data-su=people]',ov));ok(!cat(T('Kindergeld','Child benefit'))&&!H.S.categories.some(c=>c.group===T('Kinder','Children')),'Ohne Kinder: kein Kindergeld, keine Kinder-Kategorien');$$('.ov').forEach(o=>o.remove());
  fresh();const n0=H.S.categories.length;f.setupModal();ov=$('.ov');for(const s of ['next','next','next'])await click($(`[data-su=${s}]`,ov));ok(H.S.categories.length===n0&&f.modOn('wealth')&&f.modOn('tax'),'Alles überspringen: Kategorien und Bereiche bleiben');$$('.ov').forEach(o=>o.remove());
  H.load(FX);const names=H.S.categories.map(c=>c.name).join();f.setupModal();ov=$('.ov');has(txt(ov),T('bleiben Ihre Kategorien','your categories stay'),'Mit vorhandenen Einträgen: Hinweis, dass die Kategorien bleiben');setVal($('#su-me',ov),'Sara');await click($('[data-su=people]',ov));eq(H.S.categories.map(c=>c.name).join(),names,'… und sie bleiben wirklich unverändert');$$('.ov').forEach(o=>o.remove());
  // areas switched off: hidden, data kept
  H.load(FX);await nav('data');const L0=f.insights();ok(L0.some(c=>c.tags.includes('loan'))&&L0.some(c=>c.tags.includes('tax')),'Testdaten haben Beobachtungen zu Krediten und Steuern');clean($('#areas-card'),'Karte „Bereiche“');
  {const b=$('[data-ch=mod][data-k=wealth]');b.checked=false;b.dispatchEvent(new Event('change',{bubbles:true}))}{const b=$('[data-ch=mod][data-k=tax]');b.checked=false;b.dispatchEvent(new Event('change',{bubbles:true}))}await sleep(30);
  ok($('.nav[data-view=wealth]').hidden&&$('.nav[data-view=tax]').hidden&&!$('.nav[data-view=wealth]').offsetParent,'Ausgeschaltete Bereiche verschwinden aus dem Menü');
  const L1=f.insights();ok(!L1.some(c=>c.tags.some(t=>['loan','wealth','tax'].includes(t))||['buffer','next30'].includes(c.id)),'… und aus „Was wir sehen“',L1.map(c=>c.id).join(','));
  await nav('dashboard');ok(!$('.hw'),'… und von der Startseite');await click('[data-act=home-edit]');ok(!$('.hrow[data-id=wealth]'),'… und aus „Startseite anpassen“');$$('.ov').forEach(o=>o.remove());
  H.S.ui.view='wealth';H.render();eq(txt($('#title')),T('Übersicht','Overview'),'Seite eines ausgeschalteten Bereichs öffnet die Startseite');
  await nav('entries');await click($('[data-act=edit]'));await waitFor('.ov #m-amt');ok(!$('.ov #m-tax'),'Ohne Steuerhilfe kein Steuerfeld beim Bearbeiten');$$('.ov').forEach(o=>o.remove());
  ok(H.S.loans.length===1&&H.S.accounts.length===2,'Die Daten darin bleiben erhalten');
  {const d=f.mergeDocs({categories:[],entries:[],prefs:[{id:'hhprefs',wealth:false,u:5}]},{categories:[],entries:[]});ok(d.prefs.length===1&&d.prefs[0].wealth===false,'Bereiche gehen beim Abgleich mit einer älteren App-Version nicht verloren');
   const d2=f.mergeDocs({categories:[],entries:[],prefs:[{id:'hhprefs',wealth:false,u:5}]},{categories:[],entries:[],prefs:[{id:'hhprefs',u:9}]});ok(d2.prefs[0].wealth===undefined,'Die neuere Einstellung gewinnt (wie bei allen Daten)');
   const s=f.sanitizeDoc({categories:[],entries:[],prefs:[{id:'hhprefs',wealth:'nein',tax:false,kids:['<b>A</b>',5,'',...Array(20).fill('x')],evil:1},{id:'fremd',tax:false}]});ok(s.prefs.length===1&&s.prefs[0].wealth===undefined&&s.prefs[0].tax===false&&s.prefs[0].kids.length===3&&!('evil' in s.prefs[0]),'Unbrauchbare Einstellungen werden beim Laden bereinigt',JSON.stringify(s.prefs))}
  H.ST.dl.length=0;await nav('data');await click('[data-act=export]');{const b=H.ST.dl.pop();let j=null;try{j=JSON.parse(b.text)}catch(e){}ok(j&&j.prefs&&j.prefs[0].wealth===false&&j.prefs[0].tax===false,'Die Sicherung enthält die Bereiche')}
  {const b=$('[data-ch=mod][data-k=wealth]');b.checked=true;b.dispatchEvent(new Event('change',{bubbles:true}))}{const b=$('[data-ch=mod][data-k=tax]');b.checked=true;b.dispatchEvent(new Event('change',{bubbles:true}))}await sleep(20);ok(!$('.nav[data-view=wealth]').hidden&&f.insights().length===L0.length,'Wieder einschalten: alles ist wieder da');
  // the first import: what the app found
  fresh();H.S.ui.setupDone=true;H.fn.csvText(E.csv,'Umsaetze_Erster_Import.csv');const iov=await waitFor('.mdl.wide');await sleep(30);await click($('.mf .btn.pri',iov.closest('.ov')));await sleep(60);
  eq(txt($('#title')),T('Das haben wir gefunden','What we found'),'Nach dem ersten Import: „Das haben wir gefunden“');
  const rec=$$('.frec').map(txt);ok(rec.length===E.reg.length&&E.reg.every(n=>rec.some(r=>r.includes(n))),'Regelmäßige Zahlungen: genau die, die 3-mal gleich kamen',rec.join(' | '));
  ok($$('.frec').some(r=>txt(r).includes('Musikschule')&&$('.tag',r)),'… auch ein Empfänger, der noch „Was ist das?“ ist (markiert)');eq(txt($('#fnd-rec')),E.regY,'Regelmäßige Zahlungen: Summe pro Jahr');
  const lik=$$('.flik').map(txt);ok(lik.length===E.lik.length&&E.lik.every(([n,a,c])=>lik.some(r=>r.includes(n)&&r.includes(a)&&r.includes(c))),'Vermutung: Lastschrift zweimal im Monatsabstand',lik.join(' | '));
  ok(E.notLik.every(n=>!lik.some(r=>r.includes(n))),'Keine Vermutung bei einmaliger Zahlung in 3 Monaten, Kartenzahlung, wechselndem Betrag oder eigenem Konto');eq(txt($('#fnd-lik')),E.likY,'Vermutung: Summe pro Jahr, getrennt');
  eq(txt($('#fnd-m')),E.month,'Der neueste Monat mit Daten');[['inc','Einnahmen'],['exp','Ausgaben'],['sav','Gespart'],['cash','Übrig']].forEach(([k,n])=>eq(txt($('#fnd-'+k)),E[k],`Neuester Monat: ${n}`));
  {const n=H.S.entries.length;H.S.entries.push({id:'fsec',date:'2026-10-20',catId:H.S.categories.find(c=>c.type==='tradingGain').id,amount:300,note:'Verkauf Aktie'});H.render();await sleep(20);eq(txt($('#fnd-cash')),E.cash,'Neuester Monat: ein Wertpapier-Gewinn ändert „Übrig“ nicht');H.S.entries.length=n;H.render();await sleep(20)}
  ok(!txt($('#qbar'))&&/\d/.test(txt($('#view [data-view=decide]'))),'Offene Entscheidungen als Knopf auf der Seite, ohne zweiten Hinweis');clean(document.body,'Seite „Das haben wir gefunden“');
  eq((f.insights().find(c=>c.id==='rec')||{}).title,E.recIns,'Vermutungen und Unbekannte zählen nirgends sonst mit');
  H.S.ui.view='found';H.load(FX);await sleep(20);ok(txt($('#title'))!==T('Das haben wir gefunden','What we found'),'Die Seite gibt es nur direkt nach dem ersten Import');
  // the example household's dates move with today
  {const X0={cur:'2026-09',doc:{categories:[],entries:[{id:'a',date:'2026-07-31',catId:'c',amount:1,note:''}],accounts:[{bal:{d:'2026-01-15'}}],assets:[{vals:[{d:'2025-02-28'}]}],loans:[{start:'2024-03',fixedUntil:'2030-12',specials:[{d:'2025-05'}]}]}},d=f.demoShiftDoc(X0);
   ok(d.entries[0].date==='2026-09-30'&&d.accounts[0].bal.d==='2026-03-15'&&d.assets[0].vals[0].d==='2025-04-28'&&d.loans[0].start==='2024-05'&&d.loans[0].fixedUntil==='2031-02'&&d.loans[0].specials[0].d==='2025-07','Beispielhaushalt: alle Daten rücken mit dem heutigen Monat mit',JSON.stringify(d))}
  // "try it first" from Settings
  H.load(FX);await nav('data');await click('[data-act=try]');ov=$('.ov');ok($$('[data-try]',ov).length===2,'„Beispielhaushalt ansehen“: Beispielfamilie oder Neu anfangen');clean(ov,'Fenster „Erst ausprobieren“');$$('.ov').forEach(o=>o.remove());
  ok(!$('[data-act=demo]'),'Die alten Demodaten zum Mischen gibt es nicht mehr');
  H.load(FX);await sleep(20)});

 await section('Übrig ohne Wertpapiere',async()=>{const E=X.left,f=H.fn,LEFT=T('Übrig','Left over'),SEC=T('Wertpapiere (netto)','Securities (net)');
  const clean=name=>{const bad=lowContrast(document.body);ok(!bad.length,`${name}: alle Texte gut lesbar (Kontrast)`,bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));const w=wrongWords();ok(!w.length,`${name}: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))};
  const load=last=>H.load(Object.assign({},FX,{accounts:[],assets:[],loans:[],entries:E.entries.filter(e=>!last||e.date.slice(0,7)<=last)}));
  const page=async(e,what)=>{eq(txt($('#kpi-val')),e.cash,`${what}: Zahl auf der Seite „Übrig“`);
   const tb=$$('.wf tr').map(r=>txt(r.cells[1]));eq(tb.join(' | '),e.box.join(' | '),`${what}: Rechnung nur aus Einnahmen, Ausgaben, Sparen`);eq($$('.wf tr').slice(0,3).map(r=>txt(r.cells[0])).join(),[T('Einnahmen','Income'),T('Ausgaben','Expenses'),T('Sparen','Savings')].join(),`${what}: Zeilen der Rechnung`);
   const n=v=>+v.replace(/[^\d-]/g,'');ok(tb.slice(0,3).reduce((a,v)=>a+n(v),0)===n(tb[3]||'x')&&tb[3]===norm(e.cash),`${what}: die Rechnung ergibt die Zahl oben`,tb.join(' | '));
   has(txt($('.wf').closest('.card')),E.formula,`${what}: Formel`);
   const q=$('#left-sec');eq(txt(q),e.note,`${what}: ${e.note?'leise Zeile zu Wertpapieren':'keine Zeile zu Wertpapieren'}`);
   if(e.note)ok(q&&!q.closest('table')&&getComputedStyle(q).color===getComputedStyle($('.kh-top .mut')).color,`${what}: die Zeile ist neutral und steht unter der Rechnung`,q?getComputedStyle(q).color:'');
   eq($$('.crow').map(r=>{const s=$('span',r),cs=$('.cs',s);return s.textContent.replace(cs?cs.textContent:'','').trim()}).sort().join(),e.cats.slice().sort().join(),`${what}: Kategorien ohne Wertpapiere`);
   const big=$$('.trow').map(r=>txt($('b',r)));ok(big.length===Math.min(10,e.n)&&!big.some(b=>/Trading/.test(b)),`${what}: größte Buchungen ohne Wertpapiere`,big.join(', '));ok(!$$('.drv').some(d=>/Trading/.test(txt(d))),`${what}: „Was sich verändert hat“ ohne Wertpapiere`);
   ok($$('.wf~.kv').length===e.minus.length,`${what}: Monate im Minus`,$$('.wf~.kv').map(txt).join(' | '));e.minus.forEach(([l,v])=>{const k=$$('.wf~.kv').find(x=>txt(x).includes(norm(l)));eq(k&&txt($('b',k)),v,`${what}: ${l} im Minus`)})};
  // months A to D of the spec, and E (gain and loss cancel out)
  for(const [k,e] of Object.entries(E.month)){load(e.months[0]);await sleep(20);const b=$('.hm-f[data-k="cash"]');eq(b&&txt($('b',b)),e.cash,`Monat ${k}: „Übrig“ auf der Startseite`);
   eq(b&&txt($('.delta',b)),e.delta,`Monat ${k}: „Übrig“ im Vergleich zum Monat davor`);const s=$('.hm-s[data-k="trading"]');eq(txt(s),e.note?T('Wertpapiere: ','Securities: ')+e.trading:'',`Monat ${k}: Wertpapiere bleiben eine eigene Zahl`);
   await click(b);await waitFor('#kpi-val');await sleep(20);await page(e,`Monat ${k}`);if(k==='A'||k==='D')clean(`Seite „Übrig“, Monat ${k}`);
   if(k==='A'){await click('[data-act=kpi-entries]');await sleep(20);const l=$$('#etable tbody:first-of-type tr').map(txt);ok(l.length===e.n&&!l.some(t=>/Trading/.test(t)),'Monat A: „Alle anzeigen“ zeigt keine Wertpapiere',l.join(' | '));H.S.ui.view='dashboard'}}
  // the same period shows the same amount everywhere
  for(const [k,e] of Object.entries(E.period)){load();H.setF({preset:'custom',from:e.months[0],to:e.months[e.months.length-1]});await toNumbers();await sleep(30);const K=kpis(),v=l=>(K.find(x=>x.label===l)||{}).val;
   eq(v(LEFT),e.cash,`Zeitraum ${k}: Kachel „Übrig“`);eq(v(SEC),e.trading,`Zeitraum ${k}: Kachel „Wertpapiere“`);
   const cs=$('#c-cash svg'),A=axis(cs,`Zeitraum ${k}: Rein und raus`);if(A)cmpSeries(dots(cs,A,'#60a5fa'),e.series,A,`Zeitraum ${k}: Linie „Übrig“`);
   await click('button.kpi[data-k="cash"]');await waitFor('#kpi-val');await sleep(30);await page(e,`Zeitraum ${k}`);
   const ks=$('#c-kpi svg'),B=axis(ks,`Zeitraum ${k}: Monat für Monat`);if(B)cmpSeries(bars(ks,B,'#60a5fa'),e.series,B,`Zeitraum ${k}: Balken Monat für Monat`);const t=await tip(ks,0);eq(t&&t.rows[T('Durchschnitt','Average')],e.avg,`Zeitraum ${k}: Durchschnitt`);
   await nav('analytics');H.setDrill('t:cash');await sleep(30);eq(txt($('#dstats .st .v')),e.cash,`Zeitraum ${k}: Analyse „Übrig“`);
   if(k==='ABCDE'){const r=$('#ytable tbody tr');eq(r&&txt(r.cells[4]),e.trading,'Jahresvergleich: Wertpapiere');eq(r&&txt(r.cells[5]),e.cash,'Jahresvergleich: Übrig');
    setVal('[data-ch=yoy]','cash');await sleep(30);const ys=$('#c-yoy svg'),Y=axis(ys,'Jahresvergleich „Übrig“');if(Y)cmpSeries(dots(ys,Y,'#7c8cff'),e.series,Y,'Jahresvergleich: Linie „Übrig“')}}
  // the year in review and the year table use the same figure
  H.load(FX);await sleep(20);{const c=f.insights().find(c=>c.id==='year');has(c&&c.text,LEFT+' '+X.yoy[0].cells[4]+'.','Rückblick und Jahresvergleich nennen dasselbe „Übrig“')}
  await nav('dashboard');await click('.hm .help[data-help=left]');eq(txt($('.ov p')),E.help,'„?“ bei „Übrig“: Text');$$('.ov').forEach(o=>o.remove());
  H.load(FX);await sleep(20)});

 await section('Menü',async()=>{H.load(FX);await sleep(20);const bar=$('#tabbar'),phone=getComputedStyle(bar).display!=='none',labs=()=>$$('#tabbar .tab span').map(txt);
  const clean=(root,name)=>{const bad=lowContrast(root);ok(!bad.length,`${name}: alle Texte gut lesbar (Kontrast)`,bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));const w=wrongWords(root);ok(!w.length,`${name}: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))};
  const O=[T('Übersicht','Overview'),T('Einträge','Entries'),T('Analyse','Analytics'),T('Vermögen','Wealth'),T('Kategorien','Categories'),T('Steuern','Taxes'),T('Einstellungen','Settings')],more=T('Mehr','More');
  eq($$('.nav[data-view]').map(b=>txt($('span',b))).join(),O.join(),'Menü links: gleiche Seiten in gleicher Reihenfolge');
  eq(labs().join(),[...O.slice(0,4),more].join(),'Leiste unten: Übersicht, Einträge, Analyse, Vermögen, Mehr');
  ok($$('#tabbar [data-view]').every(t=>{const n=$(`.nav[data-view="${t.dataset.view}"] svg`);return n&&n.innerHTML===$('svg',t).innerHTML}),'Gleiche Symbole wie im Menü links');
  await click('#tabbar [data-act=more]');let ov=$('.ov');eq($$('.mrow',ov).slice(0,3).map(txt).join(),O.slice(4).join(),'„Mehr“: Kategorien, Steuern, Einstellungen');ok($$('.mrow',ov).length===4&&$('.mrow[data-act=theme]',ov),'… und Hell/Dunkel');clean(ov,'Fenster „Mehr“');
  await click($('.mrow[data-view=data]',ov));ok(!$('.ov')&&txt($('#title'))===O[6],'Aus „Mehr“ geöffnet: Einstellungen, Fenster zu');ok($('#tabbar [data-act=more]').classList.contains('on'),'„Mehr“ ist markiert, solange man auf einer Seite daraus ist');
  await click('#tabbar [data-view=entries]');ok(txt($('#title'))===O[1]&&$('#tabbar [data-view=entries]').classList.contains('on'),'Leiste unten führt zur Seite und markiert sie');
  H.S.prefs=[{id:'hhprefs',wealth:false}];H.render();await sleep(20);eq(labs().join(),[O[0],O[1],O[2],O[5],more].join(),'Vermögen aus: Steuern rückt in die Leiste');
  H.S.prefs=[{id:'hhprefs',wealth:false,tax:false}];H.render();await sleep(20);eq(labs().join(),[...O.slice(0,3),more].join(),'Vermögen und Steuern aus: vier Knöpfe');H.S.prefs=[];H.render();
  await toNumbers();await sleep(40);scrollTo(0,document.documentElement.scrollHeight);await sleep(80);
  if(phone){const r=bar.getBoundingClientRect(),last=$('#view').lastElementChild.getBoundingClientRect();ok(Math.abs(r.bottom-innerHeight)<1&&!$('.side').offsetParent,'Handy: Leiste unten bleibt beim Scrollen sichtbar',`${Math.round(r.bottom)} / ${innerHeight}`);
   ok(last.bottom<=r.top+1,'… und verdeckt keinen Inhalt',`Inhalt endet bei ${Math.round(last.bottom)}, Leiste beginnt bei ${Math.round(r.top)}`);clean(bar,'Leiste unten')}
  else{const r=$('.side').getBoundingClientRect();ok(scrollY>200&&Math.abs(r.top)<1&&r.bottom>=innerHeight-1,'Computer: Menü links bleibt beim Scrollen sichtbar',`scroll ${Math.round(scrollY)}, oben ${Math.round(r.top)}`)}
  scrollTo(0,0);H.load(FX);await sleep(20)});

 await section('Lebenshaltung & Auto',async()=>{const f=H.fn,FL=X.flags;
  const pick=L=>Object.fromEntries(L.filter(c=>/^(mflag|yflag):/.test(c.id)).map(c=>[c.id,c]));
  const cmp=(got,exp,what)=>{eq(Object.keys(got).sort().join(),Object.keys(exp).sort().join(),`${what}: welche Karten`);for(const [id,e] of Object.entries(exp)){const c=got[id];eq(c&&c.title,e.title,`${what}: ${id} Titel`);eq(c&&c.text,e.text,`${what}: ${id} Text`);eq(c&&c.kind,e.kind,`${what}: ${id} ${e.kind==='warn'?'als Hinweis':'ruhig, keine Warnung'}`)}};
  H.load(FX);cmp(pick(f.insights()),FL.base,'Testhaushalt (Lebensmittel werden deutlich teurer)');
  const W=(id,d)=>({id,date:d,catId:'c_ta',amount:650,note:'Werkstatt',acct:'a_giro'});
  H.S.entries.push(W('sw1','2026-10-15'));cmp(pick(f.insights()),FL.once,'Werkstatt im Oktober');
  H.S.entries.push(W('sw0','2025-10-15'));cmp(pick(f.insights()),FL.twice,'Werkstatt auch im Oktober des Vorjahres');
  H.load(FX);H.S.entries.push({id:'sw3',date:'2026-10-16',catId:'c_ta',amount:FL.midAmount,note:'Waschanlage',acct:'a_giro'});cmp(pick(f.insights()),FL.mid,'Auto-Monat zwischen 2- und 3-facher Schwankung: noch nicht markiert');
  H.load(FX);H.S.entries=H.S.entries.filter(e=>e.date<'2026-10-01');ok(!f.insights().some(c=>/^(mflag|yflag):/.test(c.id)),'Ist der letzte Monat noch nicht importiert, gibt es keine Monats- oder Jahreskarte');
  H.load(FX);H.S.entries=H.S.entries.filter(e=>e.date>='2025-11-01');H.S.entries.push(W('sw2','2026-10-15'));ok(!f.insights().some(c=>/^(mflag|yflag):/.test(c.id)),'Mit weniger als 12 Monaten Daten wird nichts markiert');
  H.load(FX);H.S.entries.push({id:'sb1',date:'2026-11-12',catId:'c_ta',amount:900,note:'Tankstelle Sonderfahrt'},{id:'sb2',date:'2026-11-12',catId:'c_le',amount:800,note:'Großeinkauf'});
  ok(!f.insights().some(c=>c.id.startsWith('big:')),'Keine Einzelzahlungs-Karte „Höher als sonst“ für Lebenshaltung und Auto');
  H.S.entries.push({id:'sb3',date:'2026-11-12',catId:'c_st',amount:450,note:'Stadtwerke Nachzahlung'});ok(f.insights().some(c=>c.id==='big:sb3'),'Andere Kategorien behalten „Höher als sonst“');
  H.S.entries.push({id:'sb4',date:'2026-11-13',catId:'c_ta',amount:59.9,note:'Tankstelle'},{id:'sb5',date:'2026-11-14',catId:'c_ta',amount:59.9,note:'Tankstelle'});ok(f.insights().some(c=>c.id==='dup:sb4'),'„Zweimal abgebucht?“ bleibt auch für Auto');
  H.S.entries.push({id:'sn1',date:'2026-11-10',catId:'c_le',amount:120,note:'Biomarkt Sonnenblume · Einkauf',imp:'aaaa1111'},{id:'sn2',date:'2026-11-10',catId:'c_st',amount:130,note:'Energiedienst Nord · Rechnung',imp:'aaaa2222'});
  {const L=f.insights();ok(!L.some(c=>c.id==='new:sn1')&&L.some(c=>c.id==='new:sn2'),'„Neuer Empfänger“: nicht für Lebenshaltung und Auto, sonst schon')}
  const CMx=f.catMap(),ar=id=>f.flagArea(CMx.get(id));ok(ar('c_le')==='food'&&ar('c_ta')==='car'&&!ar('c_ur')&&!ar('c_st')&&!ar('_xfer')&&!ar('_unk_o'),'Zuordnung: Lebensmittel → Lebenshaltung, Tanken → Auto, sonst nichts');
  ok(f.flagArea({type:'expense',name:'Parken',group:'Auto'})==='car'&&f.flagArea({type:'expense',name:'Kleidung',group:'Lebenshaltung'})==='food'&&!f.flagArea({type:'expense',name:'Drogerie',group:'Lebenshaltung'})&&!f.flagArea({type:'expense',name:'Restaurants',group:'Freizeit'})&&f.flagArea({type:'expense',name:'Groceries',group:'Living costs'})==='food',
   'Eigene Kategorien in den Gruppen zählen mit, Drogerie und Restaurants nicht');
  H.load(FX);H.S.entries.push(W('sw1','2026-10-15'));H.S.ui.view='insights';H.render();await sleep(30);{const c=$('.ins[data-ins="mflag:car"]');ok(!!c,'Karte erscheint unter „Was wir sehen“');const bad=lowContrast(document.body);ok(!bad.length,'Seite mit den neuen Karten: gut lesbar (Kontrast)',bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));const w=wrongWords();ok(!w.length,`Seite mit den neuen Karten: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))}
  H.load(FX);await sleep(20)});

 await section('Steuern',async()=>{
  const D=JSON.parse(JSON.stringify(FX)),E=(id,date,cat,amount,note)=>D.entries.push({id,date,catId:cat,amount,note});
  D.categories.push({id:'c_kb',name:'Kinderbetreuung',group:'Kinder',person:'Kind 1',type:'expense'},{id:'c_hs',name:'Haus & Garten',group:'Wohnen',person:'Familie',type:'expense'},{id:'c_pa',name:'Patenschaft',group:'Freizeit',person:'Familie',type:'expense'});
  E('t1','2026-03-14','c_hs',1190,'Elektro Meier GmbH · Rechnung 2026-031');E('t2','2026-06-02','c_hs',95.2,'Schornsteinfeger Huber');E('t3','2026-05-10','c_hs',480,'Gartenpflege Grünwerk');
  ['01','02','03','04'].forEach((m,i)=>E('t'+(4+i),`2026-${m}-05`,'c_kb',320,'Kita Sonnenschein'));
  E('t8','2026-10-05','c_le',150,'UNICEF Spende');E('t9','2026-09-01','c_le',38.5,'ver.di Mitgliedsbeitrag');E('t10','2025-11-20','c_hs',200,'Elektro Meier GmbH');
  E('t11','2026-04-01','c_hs',89,'Bauhaus Baumarkt Material');E('t12','2026-02-01','c_sk',120,'Tennisverein Jahresbeitrag');E('t13','2026-07-07','c_le',79.9,'Haftpflichtversicherung XY');
  E('t14','2026-03-20','c_kk',50,'Elektro Meier Erstattung');E('t15','2026-08-08','c_ta',310,'Kfz-Werkstatt Elektro Schmidt');E('t16','2026-05-02','c_pa',25,'Monatlicher Beitrag');
  H.load(D);await sleep(20);const f=H.fn,ids=s=>f.taxItems(2026).by[s].map(x=>x.e.id).join(','),T0=f.taxItems(2026);
  eq(ids('hw'),'t1,t2','Erkennt Handwerker (Elektriker, Schornsteinfeger)');eq(ids('hd'),'t3','Erkennt haushaltsnahe Dienstleistung (Gartenpflege)');eq(ids('kb'),'t4,t5,t6,t7','Erkennt Kinderbetreuung (Kita)');
  eq(ids('sp'),'t8','Erkennt eine Spende');eq(ids('ar'),'t9','Erkennt einen Gewerkschaftsbeitrag');eq(ids('vs'),'t13','Erkennt eine Haftpflichtversicherung');eq(ids('sg'),'','Kein Schulgeld in den Testdaten');
  ok(T0.n===10,'10 mögliche Zahlungen 2026 – nicht dabei: Baumarkt-Material, Tennisverein, Erstattung (Geld kam herein), Autowerkstatt, Vorjahr','gefunden: '+T0.n);
  eq(f.taxItems(2025).by.hw.map(x=>x.e.id).join(','),'t10','Steuerjahr nach Zahlungsdatum: Zahlung vom 20.11.2025 zählt für 2025');
  {const M=Object.fromEntries(f.insights().map(c=>[c.id,c]));
   eq(M.tax&&M.tax.title,T('Steuer 2026: 10 möglicherweise relevante Zahlungen gefunden','Tax 2026: 10 possibly relevant payments found'),'„Was wir sehen“: Hinweis auf das Steuerjahr');has(M.tax&&M.tax.text,T('0 bestätigt · 10 noch nicht geprüft','0 confirmed · 10 not checked yet'),'… mit dem Stand der Prüfung');
   eq(M.verlust&&M.verlust.title,T('Wertpapierverluste 2026: 410,00 €','Securities losses 2026: 410,00 €'),'Erinnerung Verlustbescheinigung (1. Oktober bis 15. Dezember)');has(M.verlust&&M.verlust.text,'15.12.2026','… mit der Frist 15.12.2026');has(M.verlust&&M.verlust.text,T('Gewinne im selben Jahr: 89,90 €','Gains in the same year: 89,90 €'),'… und den Gewinnen desselben Jahres')}
  await nav('tax');await waitFor('.tx-stats');eq(txt($('#title')),T('Steuern','Taxes'),'Seite „Steuern“ öffnet');
  const stats=()=>$$('.tx-st b').map(b=>txt(b)).join('|'),tsum=k=>txt($(`.tsec[data-sec="${k}"] .tsum`));
  eq(stats(),'10|0|10|0','Zähler: gefunden · bestätigt · offen · Beleg fehlt');
  has(txt($('#view')),T('Sie berät nicht','It does not give tax advice'),'Hinweis: keine Steuerberatung');has(txt($('.trem')),T('Wertpapierverluste 2026: 410,00 €','Securities losses 2026: 410,00 €'),'Erinnerung Verlustbescheinigung auf der Steuerseite');
  {const bad=lowContrast(document.body);ok(!bad.length,'Seite „Steuern“: alle Texte gut lesbar (Kontrast)',bad.slice(0,3).map(b=>`„${b.t}“ ${b.cr} : 1`).join('; '));const w=wrongWords();ok(!w.length,`Seite „Steuern“: ${LG==='en'?'keine deutschen':'keine englischen'} Texte`,w.slice(0,6).join(', '))}
  await click('.trw[data-id="t1"] [data-act=tax-ok]');setVal('.trw[data-id="t1"] input[data-ch=tl]','600');await sleep(30);
  has(tsum('hw'),T('Arbeitskosten 600,00 € → 20 %: 120,00 €','labour costs 600,00 € → 20 %: 120,00 €'),'Handwerker: 20 % der Arbeitskosten');
  await click('.trw[data-id="t2"] [data-act=tax-ok]');setVal('.trw[data-id="t2"] input[data-ch=tl]','95,20');await sleep(30);
  has(tsum('hw'),T('Bestätigt: 2 Zahlungen · 1.285,20 € · Arbeitskosten 695,20 € → 20 %: 139,04 €','Confirmed: 2 payments · 1.285,20 € · labour costs 695,20 € → 20 %: 139,04 €'),'Handwerker: Summe, Arbeitskosten und 20 % auf den Cent');
  setVal('.trw[data-id="t2"] input[data-ch=tl]','200');await sleep(30);ok(H.S.entries.find(e=>e.id==='t2').tl===95.2,'Arbeitskosten höher als die Rechnung werden abgelehnt','gespeichert: '+H.S.entries.find(e=>e.id==='t2').tl);
  ok(!$('.trw[data-id="t4"]')&&$('.tsec[data-sec="kb"] [data-act=tax-exp]'),'Viele gleiche Zahlungen (Kita) sind zusammengefasst');
  await click('.tsec[data-sec="kb"] [data-act=tax-okall]');has(tsum('kb'),T('Bestätigt: 4 Zahlungen · 1.280,00 €','Confirmed: 4 payments · 1.280,00 €'),'„Alle 4 bestätigen“ bestätigt die ganze Gruppe');
  await click('.trw[data-id="t13"] [data-act=tax-no]');ok(H.S.entries.find(e=>e.id==='t13').tn===1&&!$('.trw[data-id="t13"]'),'„Nicht relevant“ nimmt die Zahlung aus der Liste');
  has(txt($('.tsec[data-sec="vs"]')),T('1 als nicht relevant markiert','1 marked as not relevant'),'… sie bleibt aber auffindbar');
  await click('.tsec[data-sec="vs"] [data-act=tax-dis]');await click('.trw[data-id="t13"] [data-act=tax-undo]');ok(!H.S.entries.find(e=>e.id==='t13').tn&&$('.trw[data-id="t13"] [data-act=tax-ok]'),'„Wiederherstellen“ holt sie zurück');
  await click('.trw[data-id="t13"] [data-act=tax-no]');eq(stats(),'9|6|3|6','Zähler nach den Entscheidungen');
  await click('.trw[data-id="t1"] [data-act=tax-attach]');has(lastToast(),T('Bitte verbinden Sie zuerst Google Drive','Please connect Google Drive first'),'Beleg anhängen ohne Google Drive: klarer Hinweis');
  const RID='1AbCdEfGhIjKlMnOpQrStUvWxYz0123456';H.S.entries.find(e=>e.id==='t1').rc=[{id:RID,n:'2026-03-14 Elektro Meier 1190 EUR.pdf',by:'partner@gmail.com'}];H.render();await sleep(20);
  {const a=$('.trw[data-id="t1"] a.rcl');ok(a&&a.getAttribute('href')===`https://drive.google.com/file/d/${RID}/view`&&a.target==='_blank'&&/noopener/.test(a.rel),'Beleg ist als Link zu Google Drive angehängt (neuer Tab, sicher)',a?a.outerHTML.slice(0,160):'kein Link')}
  eq(stats(),'9|6|3|5','„Beleg fehlt“ zählt nur noch die übrigen');
  ok(!f.taxItems(2026).by.sp.some(x=>x.e.id==='t16'),'Patenschaft wird ohne Zuordnung nicht erkannt');
  setVal('.tsec[data-sec="sp"] select[data-ch=taxcat]','c_pa');await sleep(30);ok(f.taxItems(2026).by.sp.some(x=>x.e.id==='t16')&&H.S.categories.find(c=>c.id==='c_pa').tax==='sp','„Kategorie immer dazunehmen“: Zahlungen der Kategorie erscheinen');
  await click('.tsec[data-sec="hw"] [data-act=tax-add]');const qi=await waitFor('.ov #tp-q');setVal(qi,'Bauhaus');await sleep(20);await click(await waitFor('.ov [data-tpick="t11"]'));await sleep(20);
  ok(H.S.entries.find(e=>e.id==='t11').tx==='hw'&&$('.trw[data-id="t11"]'),'„Zahlung hinzufügen“: eine nicht erkannte Zahlung von Hand zuordnen');
  await nav('entries');
  for(const [v,chk,name] of [['hw',e=>e.tx==='hw','Eintrag bearbeiten: Zahlung einem Steuerbereich zuordnen'],['_no',e=>!e.tx&&e.tn===1,'Eintrag bearbeiten: als nicht steuerrelevant markieren']]){
   const b=document.createElement('button');b.dataset.act='edit';b.dataset.id='t15';$('#view').appendChild(b);await click(b);const s=await waitFor('.ov #m-tax');setVal(s,v);await click('.ov .mf .btn.pri');await sleep(20);ok(chk(H.S.entries.find(e=>e.id==='t15')),name)}
  await nav('tax');await waitFor('.tx-stats');
  await click('[data-act=tax-kmadd]');setVal('.kmr input[data-f=km]','23');await sleep(20);setVal('.kmr input[data-f=d]','210');await sleep(20);
  eq(txt($('.kmr .kmv')),'= 1.835,40 €','Arbeitsweg: 23 km × 210 Tage × 0,38 € = 1.835,40 €');eq(H.S.taxd[0]&&H.S.taxd[0].p,'Ich','Arbeitsweg: vorgeschlagen wird die Person mit Gehalt');
  H.ST.dl.length=0;await click('[data-act=tax-pack]');await sleep(80);const z=H.ST.dl.pop();
  eq(z&&z.name,T('nestfolio-steuer-2026.zip','nestfolio-tax-2026.zip'),'Steuerpaket wird als ZIP-Datei erzeugt');has(lastToast(),T('1 nur als Link','1 only as a link'),'Beleg, der nicht geladen werden kann, steht als Link im Paket');
  if(z){const Z=unzip(z.bytes),nm=Z.files.map(x=>x.name),R=T('Steuer 2026','Tax 2026'),td=new TextDecoder();
   ok(Z.files.length===2&&nm[0]===`${R}/${T('Uebersicht 2026','Overview 2026')}.html`&&nm[1]===`${R}/${T('Zahlungen 2026','Payments 2026')}.csv`,'ZIP enthält Übersicht und Tabelle',nm.join(' | '));
   ok(Z.files.every(x=>x.crcOk&&x.sizeOk&&x.meth===0)&&Z.count===2&&Z.cdOk,'ZIP-Datei ist gültig (Prüfsummen, Verzeichnis)');
   const html=Z.files[0]?td.decode(Z.files[0].data):'',lines=(Z.files[1]?td.decode(Z.files[1].data):'').replace(/^﻿/,'').split('\r\n');
   ok(lines.length===9,'Tabelle: Kopfzeile, 7 bestätigte Zahlungen und der Arbeitsweg',lines.length+' Zeilen');
   eq(lines.find(l=>l.includes('14.03.2026')),`${T('Handwerkerleistungen','Tradespeople')};Anlage Haushaltsnahe Aufwendungen;14.03.2026;Elektro Meier GmbH · Rechnung 2026-031;Haus & Garten;Familie;;1190,00;600,00;https://drive.google.com/file/d/${RID}/view`,'Tabelle: Zeile mit Betrag, Arbeitskosten und Beleg-Link');
   eq(lines[lines.length-1],`${T('Arbeitsweg','Commute')};Anlage N;;${T('23 km einfach × 210 Tage','23 km one way × 210 days')};;Ich;;1835,40;;`,'Tabelle: Arbeitsweg');
   has(html,T('Rechnerisch 20 % der Arbeitskosten: 139,04 €','20 % of the labour costs: 139,04 €'),'Übersicht: 20 % der Arbeitskosten');has(html,`href="https://drive.google.com/file/d/${RID}/view"`,'Übersicht: Beleg als Link');
   has(html,T('Nicht enthalten: 4 mögliche Zahlungen','Not included: 4 possible payments'),'Übersicht: nennt die noch nicht geprüften Zahlungen');has(html,T('Keine Steuerberatung','This is not tax advice'),'Übersicht: Hinweis keine Steuerberatung');
   has(html,'1.835,40 €','Übersicht: Arbeitsweg');ok(!/<script/i.test(html),'Übersicht enthält kein Programm (nur Text und Tabellen)')}
  const pr=H.ST.printed||0;await click('[data-act=tax-print]');ok((H.ST.printed||0)===pr+1&&txt($('#printarea h1'))===T('Steuerjahr 2026','Tax year 2026'),'„Übersicht drucken“ bereitet die Druckansicht vor');
  H.load(FX);await sleep(20)});
 await section('Familie & Beleg-Ordner',async()=>{
  const settled=async(c,what)=>{await waitFor(()=>c(),4000).catch(()=>{ok(false,what,'nicht rechtzeitig fertig')});await sleep(80)};
  await withDrive(async D=>{await nav('data');setVal(await waitFor('#fam-mail'),'Neu@Example.com');await click('[data-act=faminvite]');await settled(()=>D.files.F26.app.sh_3,'Einladen');
   eq(D.who('HH1'),'ich,neu,partner','Einladen: neue Person ist im Haushalt');
   eq(D.who('F25')+' | '+D.who('F26'),'ich,neu,partner | berater,ich,neu,partner','Einladen: neue Person bekommt sofort die eigenen Beleg-Ordner');
   ok(D.files.F25.perms.concat(D.files.F26.perms).filter(p=>p.emailAddress.startsWith('neu')).every(p=>p.role==='reader'),'… nur zum Lesen');
   const posts=D.log.filter(x=>/^POST F\d+\/permissions|^POST files\/F\d+\/permissions/.test(x));ok(posts.length===2&&posts.every(x=>x.includes('sendNotificationEmail=false')),'… ohne zusätzliche E-Mails',posts.join(' | '));
   eq(D.who('F24'),'frueher,ich,partner','Ordner eines anderen Haushalts bekommt keine neue Person');
   ok(D.files.F25.app.hh==='HH1'&&D.files.F25.app.sh_2==='1'&&!D.files.F26.app.sh_9,'Frühere Freigaben für Mitglieder werden gemerkt, von Hand geteilte nicht',JSON.stringify([D.files.F25.app,D.files.F26.app]));
   await click(await waitFor('[data-act=famremove][data-mail="partner@example.com"]'));const b=await waitFor('.ov .btn.danger'),ov=$('.ov');
   has(txt(ov),T('Auch der Zugriff auf Ihre Beleg-Ordner wird entfernt','Access to your receipt folders is removed too'),'Entfernen: Rückfrage nennt die Beleg-Ordner');
   const bad=lowContrast(ov),w=wrongWords(ov);ok(!bad.length&&!w.length,'Rückfrage: gut lesbar und in der richtigen Sprache',bad.map(x=>x.t).concat(w).slice(0,4).join(', '));
   await click(b);await settled(()=>!D.who('F24').includes('partner'),'Entfernen');
   eq(['HH1','F25','F26','F24'].map(D.who).join(' | '),'ich,neu | ich,neu | berater,ich,neu | frueher,ich','Entfernte Person verliert Haushalt und alle eigenen Beleg-Ordner – andere bleiben');
   ok(!D.files.F25.app.sh_2&&!D.files.F26.app.sh_2,'Merker der entfernten Person ist gelöscht');has(lastToast(),T('Zugriff entfernt','Access removed'),'Bestätigung nach dem Entfernen')});
  // another member's device: the removal happened elsewhere
  await withDrive(async D=>{D.files.F26.app.sh_2='1';D.files.HH1.perms=D.files.HH1.perms.filter(p=>p.id!=='2');await H.fn.rcAuto();
   eq(D.who('F26'),'berater,ich','Gerät eines anderen Mitglieds: nach dem Sync wird die entfernte Person auch dort ausgesperrt');eq(D.who('F24'),'frueher,ich,partner','… Ordner eines anderen Haushalts bleiben unverändert');
   const n=D.log.length;await H.fn.rcAuto();ok(D.log.length===n,'Direkt danach wird nicht noch einmal bei Google nachgefragt',(D.log.length-n)+' Anfragen')});
  for(const [name,spoil] of [['Mitgliederliste ohne Eigentümer',D=>{D.files.HH1.perms=D.files.HH1.perms.filter(p=>p.role!=='owner')}],['Mitgliederliste ohne das eigene Konto',D=>{D.files.HH1.perms=[{id:'4',emailAddress:'chef@example.com',role:'owner',type:'user'}]}],['Haushaltsdatei nicht erreichbar',D=>{D.fail='all:HH1'}]])
   await withDrive(async D=>{spoil(D);await H.fn.rcAuto();ok(D.writes()===0,`${name}: an den Beleg-Ordnern wird nichts geändert`,D.log.filter(x=>!x.startsWith('GET ')).join(' | '))});
  await withDrive(async D=>{await nav('data');D.fail='delete';await click(await waitFor('[data-act=famremove][data-mail="partner@example.com"]'));await click(await waitFor('.ov .btn.danger'));await settled(()=>/Google Drive/.test(lastToast()),'Fehlermeldung');
   has(lastToast(),T('noch nicht aus allen Ihren Beleg-Ordnern','not yet from all your receipt folders'),'Klappt das Entziehen nicht, sagt die App es');ok(D.files.F26.app.sh_2==='1','… und merkt es sich für den nächsten Versuch');
   D.fail='';await H.fn.rcAuto();eq(D.who('F26'),'berater,ich','Nächster Versuch entzieht den Zugriff');eq(D.who('F25'),'ich','… auch bei Freigaben von früher')});
  await withDrive(async D=>{const n=await H.fn.rcFolder('2023'),F=D.files[n];
   ok(F&&F.app.nestfolio==='belege-2023'&&F.app.hh==='HH1'&&F.app.sh_2==='1','Beleg anhängen: neuer Jahresordner gehört zum Haushalt und ist geteilt',JSON.stringify(F));eq(D.who(n),'ich,partner','… mit den Mitgliedern');
   eq(await H.fn.rcFolder('2026'),'F26','Vorhandener Jahresordner wird wiederverwendet');const o=await H.fn.rcFolder('2024');ok(o!=='F24'&&D.who('F24')==='frueher,ich,partner','Ordner eines anderen Haushalts wird nicht weiterbenutzt',o)});
 });

 await section('Analyse',async()=>{
  await nav('analytics');await preset('12m');H.setDrill('t:expense');await sleep(30);
  const noHelp=el=>{if(!el)return'';const c=el.cloneNode(true);$$('.help',c).forEach(h=>h.remove());return txt(c)};
  const st=()=>{const o={};$$('#dstats .st').forEach(s=>o[txt($('.k',s))]={v:noHelp($('.v',s)),s:txt($('.s',s))});return o};
  const chk=(E,lbl)=>{const s=st();Object.entries(E.stats).forEach(([k,e])=>{const a=s[k];if(Array.isArray(e)){eq(a&&a.v,e[0],`${lbl}: ${k}`);eq(a&&a.s,e[1],`${lbl}: ${k} (Monat/Vergleich)`)}else eq(a&&a.v,e,`${lbl}: ${k}`)})};
  const lines=(E,lbl)=>{const ds=$('#c-drill svg'),A=axis(ds,lbl+': Achse');if(!A)return;const bar=$('#c-drill rect.bar');cmpSeries(bars(ds,A,bar?bar.getAttribute('fill'):''),E.values,A,lbl+': Balken passen zu den Zahlen');
   const av=$$('path',ds).find(p=>p.getAttribute('stroke')==='#94a3b8'),tr=$$('path',ds).find(p=>p.getAttribute('stroke')==='#7c8cff'&&p.getAttribute('stroke-dasharray')==='2 4');
   const ap=av?pathPts(av):[],tp=tr?pathPts(tr):[],tol=0.75/A.k;
   ok(ap.length&&ap.every(p=>Math.abs(A.val(p[1])-E.avg)<=tol),lbl+': Durchschnittslinie = Ø der abgeschlossenen Monate',ap.length?`liegt bei ${fmt(A.val(ap[0][1]))}, erwartet ${fmt(E.avg)}`:'Linie fehlt');
   if(E.trendLine){ok(tp.length>1&&Math.abs(A.val(tp[0][1])-E.trendStart)<=tol&&Math.abs(A.val(tp[tp.length-1][1])-E.trendEnd)<=tol,lbl+': Trendlinie (Anfang und Ende) richtig',tp.length?`von ${fmt(A.val(tp[0][1]))} bis ${fmt(A.val(tp[tp.length-1][1]))}, erwartet ${fmt(E.trendStart)} bis ${fmt(E.trendEnd)}`:'Linie fehlt');
    if(tp.length>1){const n=E.values.length,x=(E.nd-1)/2,y=tp[0][1]+(tp[tp.length-1][1]-tp[0][1])*x/(n-1);ok(Math.abs(A.val(y)-E.avg)<=tol,lbl+': Trendlinie kreuzt die Durchschnittslinie in der Mitte der abgeschlossenen Monate',`dort ${fmt(A.val(y))} statt ${fmt(E.avg)}`)}}
   else{ok(!tp.length,lbl+': keine Trendlinie bei unregelmäßigen Beträgen','eine Trendlinie wird gezeichnet');const lg=$$('.lg[data-id=drill]')[2];ok(lg&&lg.style.display==='none','„Trendlinie“ in der Legende ausgeblendet')}};
  chk(X.drillExp12,'Ausgaben 12 Monate');lines(X.drillExp12,'Detail-Diagramm Ausgaben');
  await preset('6m');setVal('.drill','t:income');await sleep(40);
  eq(txt($('.period')),X.drillInc6.label,'Zeitraum „6M“');chk(X.drillInc6,'Einnahmen 6 Monate (Gehalt für Oktober am 02.11. gebucht)');
  has(txt($('#dstats')),T('ohne laufenden Monat','without the current month'),'Trend lässt den laufenden Monat weg');lines(X.drillInc6,'Detail-Diagramm Einnahmen 6M');
  await preset('24m');H.setDrill('c:c_kk');await sleep(30);eq(txt($('.period')),X.drillSparse.label,'Zeitraum „24M“');
  chk(X.drillSparse,'Erstattungen ab und zu (24 Monate)');lines(X.drillSparse,'Detail-Diagramm Erstattungen');has(txt($('#dstats')),T('zu unregelmäßig für einen Trend','too irregular for a trend'),'Erklärung, warum es keinen Trend gibt');
  H.setF({preset:'years',years:[2026]});H.setDrill('t:expense');await sleep(30);eq(txt($('.period')),X.drillYear.label,'Zeitraum „Jahr 2026“ (mit Monaten, die noch kommen)');
  chk(X.drillYear,'Ausgaben Jahr 2026 (Dezember liegt noch in der Zukunft)');lines(X.drillYear,'Detail-Diagramm Jahr 2026');H.setDrill('t:expense');
  await preset('12m');await sleep(20);
  const pl=$$('.toplist .tl');Object.entries(X.p12.persons).forEach(([p,[v,sh]])=>{const t=pl.find(x=>txt($('.tl-t span',x))===p);eq(t&&txt($('.tl-t b',t)),v,`Ausgaben je Person „${p}“: Summe`);has(t&&txt($('.tl-s',t)),sh,`Ausgaben je Person „${p}“: Anteil`)});
  const hc=$$('td.hc').find(td=>norm(td.title).startsWith(`${X.p12.heat.cat} · ${X.p12.heat.month}:`));eq(hc&&norm(hc.title).split(': ').pop(),X.p12.heat.value,`Heatmap: ${X.p12.heat.cat} im ${X.p12.heat.month}`);
  const yr=$$('#ytable tbody tr');X.yoy.forEach(e=>{const r=yr.find(r=>txt($('b',r.cells[0]))===e.y);if(!r)return ok(false,`Jahresvergleich ${e.y}`,'Zeile fehlt');
   ['Einnahmen','Ausgaben','Sparen','Trading','Übrig','Sparquote','Ø Ausgaben/Monat','vs. Vorjahr'].forEach((n,i)=>eq(txt(r.cells[i+1]),e.cells[i],`Jahresvergleich ${e.y}: ${n}`))});
 });

 await section('Einträge',async()=>{
  H.setF({preset:'custom',from:'2026-10',to:'2026-10',years:[],groups:[],persons:[]});await nav('entries');
  const rows=()=>$$('#etable tbody:first-of-type tr'),foot=()=>txt($('#etable tfoot'));
  ok(rows().length===X.octList.count,`Oktober 2026: ${X.octList.count} Einträge in der Liste`,rows().length+' angezeigt');
  has(foot(),T('Einnahmen ','Income ')+X.octList.income,'Oktober: Summe Einnahmen');has(foot(),T('Ausgaben ','Expenses ')+X.octList.expense,'Oktober: Summe Ausgaben');has(foot(),T('Sparen ','Savings ')+X.octList.savings,'Oktober: Summe Sparen');
  const sal=rows().find(r=>txt(r.cells[0])==='02.11.2026');ok(sal&&(LG==='en'?/for Oct/:/für Okt/).test(txt(sal.cells[1])),'Gehalt vom 02.11. steht im Oktober mit Hinweis „für Okt“');
  $('#qa-date').value='2026-10-20';setVal('#qa-cat','c_le');$('#qa-amt').value='12,34';$('#qa-note').value='Selbsttest';await click('[data-act=add]');
  const ne=H.S.entries.find(e=>e.note==='Selbsttest');ok(ne&&ne.amount===12.34&&ne.catId==='c_le'&&ne.date==='2026-10-20','Neuer Eintrag wird mit Datum, Kategorie und Betrag gespeichert');
  ok(rows().length===X.octList.count+1,'Neuer Eintrag erscheint in der Liste');has(foot(),T('Ausgaben ','Expenses ')+X.octList.expensePlus1234,'Summe Ausgaben enthält den neuen Eintrag');
  if(ne){await click(`[data-act=edit][data-id="${ne.id}"]`);$('#m-amt').value='20,00';await click('.ov .mf .btn.pri');has(foot(),T('Ausgaben ','Expenses ')+X.octList.expensePlus20,'Bearbeiteter Betrag (20,00 €) wird übernommen');
   await click(`[data-act=del][data-id="${ne.id}"]`);ok(rows().length===X.octList.count&&!H.S.entries.some(e=>e.id===ne.id),'Löschen entfernt den Eintrag');has(foot(),T('Ausgaben ','Expenses ')+X.octList.expense,'Summe nach dem Löschen wieder wie vorher');
   const ub=$$('#toasts .toast button').pop();if(ub){await click(ub);ok(H.S.entries.some(e=>e.id===ne.id),'„Rückgängig“ holt den gelöschten Eintrag zurück');await click(`[data-act=del][data-id="${ne.id}"]`)}else ok(false,'„Rückgängig“ wird angeboten')}
  await toNumbers();await preset('12m');H.setF({groups:['Wohnen']});await toNumbers();const k=kpis().find(x=>x.label===T('Ausgaben','Expenses'));eq(k&&k.val,X.wohnenExpense,'Filter „nur Gruppe Wohnen“: Ausgaben');H.setF({groups:[]});
 });

 await section('Vermögen & Kredit',async()=>{
  await nav('wealth');const K=kpis();
  eq((K.find(x=>x.label===T('Nettovermögen','Net worth'))||{}).val,X.wealth.kpi[T('Nettovermögen','Net worth')][0],'Nettovermögen heute');eq((K.find(x=>x.label===T('Nettovermögen','Net worth'))||{}).delta,X.wealth.kpi[T('Nettovermögen','Net worth')][1],'Nettovermögen: Veränderung in 12 Monaten');
  [T('Vermögen','Assets'),T('Schulden','Debts'),T('Schulden-Anteil','Share of debt')].forEach(l=>eq((K.find(x=>x.label===l)||{}).val,X.wealth.kpi[l],`Kachel „${l}“`));
  const tr=$$('table.wt tbody tr');const row=n=>tr.find(r=>txt($('b',r.cells[0]))===n);
  Object.entries(X.wealth.accounts).forEach(([n,v])=>{const r=row(n);eq(r&&txt($('b',r.cells[2])),v,`Kontostand heute „${n}“`);has(r&&txt(r.cells[0]),X.wealth.moves[n]+T(' Buchungen',' transactions'),`„${n}“: Anzahl Buchungen`)});
  Object.entries(X.wealth.assets).forEach(([n,v])=>{const r=row(n);eq(r&&txt($('b',r.cells[2])),v,`Wert „${n}“`)});
  const lr=$('tr.clk[data-wact="loan-open"]');eq(lr&&txt($('b',lr.cells[1])),X.loan.remaining,'Kredit: Restschuld heute');has(lr&&txt(lr.cells[3]),T('dann ','then ')+X.loan.fixedBal,'Kredit: Restschuld am Ende der Zinsbindung');eq(lr&&txt(lr.cells[4]),X.loan.end,'Kredit: abbezahlt im');
  const nw=$('#c-nw svg'),A=axis(nw,'Vermögens-Diagramm');if(A)cmpSeries(dots(nw,A,'#7c8cff'),X.wealth.nw,A,`Vermögens-Diagramm: alle ${X.wealth.nw.length} Monatswerte passen`);
  const t=await tip(nw,X.wealth.nwTip.i);eq(t&&t.label,X.wealth.nwTip.label,'Vermögens-Tooltip: Monat');eq(t&&t.rows[T('Nettovermögen','Net worth')],X.wealth.nwTip.net,`Vermögens-Tooltip: Nettovermögen ${X.wealth.nwTip.label}`);
  await click(lr);await waitFor('#ld-stats .st');
  const s={};$$('#ld-stats .st').forEach(x=>s[txt($('.k',x))]=txt($('.v',x)));
  Object.entries(X.loan.stats).forEach(([k,v])=>k===T('Ende Zinsbindung','End of fixed rate')?ok((s[k]||'').startsWith(v)&&(s[k]||'').includes(X.loan.fixedBal),`Kreditdetails: ${k}`,`angezeigt „${s[k]}“`):eq(s[k],v,`Kreditdetails: ${k}`));
  const y=$$('#ld-years tbody tr').find(r=>txt(r.cells[0])==='2025');['Zinsen','Tilgung','Sondertilgung','Restschuld'].forEach((n,i)=>eq(y&&txt(y.cells[i+1]),X.loan.y2025[i],`Jahresübersicht 2025: ${n}`));
  const cmp=txt($('#ld-cmp'));const sc=X.loan.scenario;has(cmp,sc.end,'Szenario 15.000 € Sondertilgung pro Jahr: abbezahlt');has(cmp,sc.earlier,'Szenario: so viel früher');has(cmp,T('Zinsen gesamt ','total interest ')+sc.totI,'Szenario: Zinsen gesamt');has(cmp,T('spart ','saves ')+sc.saves,'Szenario: gesparte Zinsen');has(cmp,sc.fixed,'Szenario: Restschuld bei Zinsbindungsende');
  await click('.ov [data-close]');
  await click('[data-wact="acc-check"][data-id="a_giro"]');const bv=await waitFor('#w-bv');setVal(bv,X.checkBalRaw);await sleep(20);
  has(txt($('#w-res')),T('Stimmt überein','Matches'),'Kontostand prüfen: richtiger Bankstand → „Stimmt überein“');has(txt($('#w-res')),X.checkBal,'Kontostand prüfen: App-Berechnung angezeigt');
  setVal(bv,X.checkBalPlus10);await sleep(20);has(txt($('#w-res')),T('Differenz 10,00 €','difference 10,00 €'),'Kontostand prüfen: 10 € Unterschied wird erkannt');
  await click('.ov .mf .btn:not(.pri)');
 });

 await section('Tilgungsplan-Import',async()=>{
  H.load(FX);await nav('wealth');const PA=X.planA,PB=X.planB,n0=H.S.loans.length;
  const file=(o)=>new File([o.csv],o.file,{type:'text/csv'}),stats=()=>{const o={};$$('#pl-stats .st').forEach(x=>o[txt($('.k',x))]=txt($('.v',x)));return o};
  H.fn.planFiles([file(PA),file(X.planYearly),file(PB)]);let ov=await waitFor('.ov #pl-check');await sleep(30);
  eq(txt($('#pl-sum')),PA.sum,'Plan A (Commerzbank-Format): als Tilgungsplan erkannt, Anzahl Raten und Zeitraum');
  const sa=stats();Object.entries(PA.stats).forEach(([k,v])=>eq(sa[k],v,`Plan A: ${k}`));
  has(txt($('#pl-check')),T(`Die App rechnet genauso wie die Bank. Alle ${PA.regular} regulären Raten nachgerechnet`,`The app calculates exactly like the bank. All ${PA.regular} regular payments checked`),'Plan A: App rechnet auf den Cent wie die Bank');
  has(txt($('#pl-check')),PA.odd,'Plan A: Teilauszahlung mit Bereitstellungszinsen wird genau übernommen');has(txt($('#pl-check')),PA.note,'Plan A: Hinweis der Bank (Restauszahlung) wird gezeigt');
  eq($('#pl-name').value,PA.name,'Plan A: Name aus dem Dateinamen');ok(H.fn.parseAmt($('#pl-o').value)===PA.orig,'Plan A: ursprünglicher Betrag aus dem Dateinamen',$('#pl-o').value);
  eq($('#pl-f').value,PA.end,'Plan A: Zinsbindung = Ende des Plans');eq($('#pl-cat').value,'c_hy','Plan A: Kategorie „Hypothek“ vorgeschlagen');
  $('#pl-lender').value='Testbank A';$('#pl-fr').value='4,1';await click($('.ov .mf .btn.pri'));
  has(lastToast(),T(`${PA.count} Raten aus dem Plan der Bank übernommen`,`${PA.count} payments taken over from the bank’s plan`),'Plan A: Darlehen angelegt');
  ov=await waitFor('.ov #pl-check');await sleep(30);
  ok($$('#toasts .toast').some(t=>(LG==='en'?/yearly overview/:/Jahresübersicht/).test(txt(t))),'Jahresübersicht wird erkannt und mit Hinweis übersprungen');
  eq(txt($('#pl-sum')),PB.sum,'Plan B (anderes Format, Beträge mit Tausenderpunkt): erkannt');eq(stats()[T('Sollzins (aus dem Plan)','Interest rate (from the plan)')],PB.rate,'Plan B: Zinssatz aus dem Plan ermittelt');
  has(txt($('#pl-check')),PB.check,'Plan B: Bank rundet anders – wird ehrlich gemeldet');has(txt($('#pl-check')),T('größte Abweichung ','largest difference ')+PB.maxD,'Plan B: größte Abweichung genannt');
  eq($('#pl-name').value,PB.name,'Plan B: Name aus dem Dateinamen');await click($('.ov .mf .btn.pri'));await sleep(40);
  ok(H.S.loans.length===n0+2,'Zwei Darlehen angelegt',`${H.S.loans.length-n0} neu`);
  const LA=H.S.loans.find(l=>l.name===PA.name),LB=H.S.loans.find(l=>l.name===PB.name);
  const same=(L,rows,lbl)=>{if(!L)return ok(false,lbl,'Darlehen fehlt');const sc=H.fn.loanSchedule(L);let bad=0,first='';rows.forEach((r,i)=>{const a=sc.rows[i],x=a?[a.m,a.int.toFixed(2),a.pr.toFixed(2),a.sp.toFixed(2),(a.oth||0).toFixed(2),a.bal.toFixed(2)].join('|'):'',e=[r[0],...r.slice(1).map(v=>(+v).toFixed(2))].join('|');if(x!==e){bad++;if(!first)first=`${r[0]}: App ${x} – Plan ${e}`}});ok(!bad,lbl,first)};
  same(LA,PA.rows,`Plan A: alle ${PA.rows.length} Raten in der App identisch mit dem Plan (auch die verschobenen Fälligkeiten)`);
  same(LB,PB.rows,`Plan B: alle ${PB.rows.length} Raten genau wie bei der Bank übernommen (trotz anderer Rundung)`);
  ok(LA&&LA.lender==='Testbank A'&&LA.followRate===4.1&&LA.orig===180000&&LA.catId==='c_hy','Plan A: Angaben aus dem Dialog gespeichert');
  await nav('wealth');const tr=$$('tr.clk[data-wact="loan-open"]').find(r=>txt($('b',r.cells[0]))===PA.name);
  ok(tr&&(LG==='en'?/bank plan/:/Bankplan/).test(txt(tr.cells[0])),'Kreditliste: Kennzeichnung „Bankplan“');eq(tr&&txt($('b',tr.cells[1])),PA.card[0],'Kreditliste: Restschuld heute');has(tr&&txt(tr.cells[3]),PA.card[1],'Kreditliste: Restschuld am Ende der Zinsbindung');
  await click(tr);await waitFor('#ld-stats .st');await sleep(30);
  has(txt($('#ld-plan')),T(`${PA.count} Raten bis Mär 2030 werden genau übernommen`,`${PA.count} payments until Mar 2030 are taken over exactly`),'Kreditdetails: Hinweis auf den Bankplan');
  const s={};$$('#ld-stats .st').forEach(x=>s[txt($('.k',x))]=txt($('.v',x)));Object.entries(PA.detail).forEach(([k,v])=>eq(s[k],v,`Kreditdetails Plan A: ${k}`));
  Object.entries(PA.years).forEach(([y,cells])=>{const r=$$('#ld-years tbody tr').find(r=>txt(r.cells[0])===y);['Zinsen','Tilgung','Sondertilgung','Sonstige','Restschuld'].forEach((n,i)=>eq(r&&txt(r.cells[i+1]),cells[i],`Jahresübersicht ${y} (nach Abbuchungsdatum wie bei der Bank): ${n}`))});
  has(txt($('#ld-years')),PA.moved,'Hinweis: Dezember-Rate wird erst im Januar abgebucht');
  $('#ld-sd').value='2026-12';$('#ld-sa').value='5.000';await click('#ld-add');await sleep(20);
  has(txt($('#ld-plan')),T('(Dez 2026)','(Dec 2026)'),'Eigene Sondertilgung: ab Dez 2026 rechnet die App selbst');
  const s2={};$$('#ld-stats .st').forEach(x=>s2[txt($('.k',x))]=txt($('.v',x)));has(s2[T('Ende Zinsbindung','End of fixed rate')],PA.fixedWithSpecial,'Mit 5.000 € Sondertilgung: Restschuld bei Zinsbindungsende richtig');
  await click($$('.ov .mf .btn').find(b=>/bearbeiten|Edit loan/.test(txt(b))));const lp=await waitFor('#l-p');await sleep(20);
  ok(lp.disabled&&$('#l-r').disabled&&$('#l-noplan'),'Kredit bearbeiten: Werte aus dem Bankplan sind gesperrt, Plan kann bewusst entfernt werden');await click($$('.ov .mf .btn').find(b=>txt(b)===T('Abbrechen','Cancel')));
  H.fn.planFiles([file(PA)]);await waitFor('.ov #pl-check');await sleep(20);has(txt($('.ov')),T('aktualisiert diesen Kredit','importing it updates that loan'),'Erneuter Import: vorhandenes Darlehen erkannt');
  has(txt($('.ov .mf .btn.pri')),T('Plan aktualisieren','Update plan'),'Erneuter Import: Knopf „Plan aktualisieren“');await click($('.ov .mf .btn.pri'));await sleep(40);
  ok(H.S.loans.length===n0+2&&H.S.loans.find(l=>l.name===PA.name).specials.length===1,'Erneuter Import: nichts doppelt, eigene Sondertilgung bleibt');
  H.fn.handleCsv(file(PB));await waitFor('.ov #pl-check');ok(true,'Tilgungsplan im normalen Bankimport wird erkannt und zum Darlehensimport geleitet');$$('.ov').forEach(o=>o.remove());
  H.load(FX);
 });
 await section('Bankimport',async()=>{
  const ib=FX.iban,hd='Buchungstag;Wertstellung;Umsatzart;Buchungstext;Betrag;Währung;IBAN Kontoinhaber;Kategorie';
  const csv='﻿'+[hd,`13.11.2026;13.11.2026;Lastschrift;REWE Markt GmbH Einkauf;-54,32;EUR;${ib};Lebenshaltung`,`13.11.2026;13.11.2026;Kartenzahlung;ARAL Tankstelle 123;-61,20;EUR;${ib};Mobilität`,
   `14.11.2026;14.11.2026;Umbuchung;Übertrag auf Tagesgeld;-300,00;EUR;${ib};Umbuchung`,`14.11.2026;14.11.2026;Lastschrift;Telekom Deutschland GmbH Rechnung;-39,95;EUR;${ib};Kommunikation`,`;;Kartenzahlung;vorgemerkt Bäckerei;-12,00;EUR;${ib};`].join('\r\n');
  const n0=H.S.entries.length;H.fn.handleCsv(new File([csv],'Umsaetze_Test.csv',{type:'text/csv'}));const ov=await waitFor('.mdl.wide');await sleep(30);
  has(txt($('.imp-head',ov)),T('4 Buchungen','4 transactions'),'Import: 4 gebuchte Umsätze erkannt');has(txt(ov),T('1 vorgemerkte Kartenzahlung','1 pending card payment'),'Import: vorgemerkte Kartenzahlung wird ausgelassen');
  ok($('#imp-acct',ov).value==='a_giro','Import: Girokonto an der IBAN erkannt',$('#imp-acct',ov).value);
  const fb=()=>txt($('#imp-f',ov));has(fb(),T('Ohne Kategorie · 1','Needs category · 1'),'Import: nur 1 Umsatz ohne Kategorie');has(fb(),T('Eigene Konten · 1','Own accounts · 1'),'Import: Umbuchung automatisch erkannt');
  const row=t=>$$('.imp-row',ov).find(r=>txt(r).includes(t));await click('[data-impf="all"]');
  ok(row('REWE')&&$('select',row('REWE')).value==='c_le','Import: REWE → Lebensmittel vorgeschlagen');ok(row('ARAL')&&$('select',row('ARAL')).value==='c_ta','Import: ARAL → Tanken vorgeschlagen');
  setVal($('select',row('Telekom')),'c_tv');await sleep(30);has(fb(),T('Ohne Kategorie · 0','Needs category · 0'),'Import: nach der Zuordnung hat jeder Umsatz eine Kategorie');
  has(txt($('.mf .btn.pri',ov)),T('3 Einträge importieren','Import 3 entries'),'Import-Knopf nennt die richtige Anzahl');
  await click($('.mf .btn.pri',ov));await sleep(60);
  ok(H.S.entries.length===n0+4,'Import: 3 Einträge + 1 Umbuchung gespeichert',`${H.S.entries.length-n0} neu`);has(lastToast(),T('3 Einträge importiert · 1 zwischen eigenen Konten','3 entries imported · 1 between own accounts'),'Import: Bestätigung');
  ok(H.S.rules.some(r=>r.match.includes('telekom')&&r.cat==='c_tv'),'Import: aus der Korrektur wurde eine Regel gelernt');
  await nav('wealth');const r=$$('table.wt tbody tr').find(r=>txt($('b',r.cells[0]))==='Girokonto');eq(r&&txt($('b',r.cells[2])),X.afterImport,'Kontostand Girokonto nach dem Import');
  H.fn.handleCsv(new File([csv],'Umsaetze_Test.csv',{type:'text/csv'}));const ov2=await waitFor('.mdl.wide');await sleep(30);
  ok($$('.imp-row.is-dup',ov2).length===4,'Erneuter Import derselben Datei: alle 4 als „bereits importiert“ erkannt',$$('.imp-row.is-dup',ov2).length+' erkannt');
  await click($('.mf .btn.pri',ov2));await sleep(40);ok(H.S.entries.length===n0+4,'Erneuter Import: nichts doppelt');
 });

 await section('Sicherung & Export',async()=>{
  await nav('data');H.ST.dl.length=0;await click('[data-act=csv]');const c=H.ST.dl.pop();ok(c,'CSV-Export erzeugt eine Datei');
  if(c){const L=c.text.replace(/^﻿/,'').split('\n');eq(L[0],T('Datum;Kategorie;Gruppe;Person;Typ;Betrag;Notiz;Konto;Zählt für Monat','Date;Category;Group;Person;Type;Amount;Note;Account;Counts for month'),'CSV-Export: Spaltenüberschriften');
   ok(L.length-1===H.S.entries.length,'CSV-Export: jede Buchung eine Zeile',`${L.length-1} Zeilen, ${H.S.entries.length} Buchungen`);
   const s1=Math.round(L.slice(1).reduce((a,l)=>a+parseFloat(l.split(';')[5].replace(',','.')),0)*100),s2=Math.round(H.S.entries.reduce((a,e)=>a+e.amount,0)*100);ok(s1===s2,'CSV-Export: Summe aller Beträge stimmt',`${s1/100} statt ${s2/100}`);
   ok(L.some(l=>l.startsWith('02.11.2026;Gehalt Ich;')&&l.endsWith(';2026-10')),'CSV-Export: Gehalt vom 02.11. zählt für 2026-10')}
  await click('[data-act=export]');const b=H.ST.dl.pop();let bk=null;try{bk=JSON.parse(b.text)}catch(e){}
  ok(bk&&bk.app==='hausbudget'&&bk.entries.length===H.S.entries.length&&bk.accounts.length===2&&bk.loans.length===1&&bk.assets.length===4,'Sicherung enthält alle Buchungen, Konten, Werte und Kredite');
  if(bk){const n=bk.entries.length;let dt=null;try{dt=new DataTransfer();dt.items.add(new File([b.text],'sicherung.json',{type:'application/json'}))}catch(e){dt=null}
   if(dt){H.load(Object.assign({},FX,{entries:[],accounts:[],assets:[],loans:[]}));await nav('data');const fi=$('#file');fi.files=dt.files;fi.dispatchEvent(new Event('change',{bubbles:true}));const cf=await waitFor('.ov .btn.danger');await click(cf);await sleep(60);
    ok(H.S.entries.length===n&&H.S.accounts.length===2&&H.S.loans.length===1,'Wiederherstellen aus der Sicherung bringt alles zurück',`${H.S.entries.length} Buchungen`);
    await toNumbers();const k=kpis().find(x=>x.label===T('Einnahmen','Income'));eq(k&&k.val,X.p12.kpi[T('Einnahmen','Income')][0],'Nach dem Wiederherstellen stimmen die Zahlen wieder')}
   else R.push({g:G,name:'Wiederherstellen (in diesem Browser nicht automatisch prüfbar)',ok:true,skip:true,detail:''})}
  H.load(FX);
 });

 await section('Lesbarkeit & Sprache',readability);
 }
 LG='de';TH='dark';X=XA.de;PASS='';H.load(FX);await nav('data');await click('[data-act=settheme][data-t="dark"]');await click('[data-act=setlang][data-l="de"]');
 await section('Ihre Kredite (nur gelesen)',ownLoans);
 await section('Sicherheit & Datenschutz',async()=>{
  delete window.__stx;
  H.load(Object.assign({},FX,{categories:FX.categories.concat([{id:'c_x',name:'<img src=x onerror="window.__stx=1">',group:'Test',person:'P',type:'expense'}]),
   entries:FX.entries.concat([{id:'ex1',date:'2026-10-05',catId:'c_x',amount:5,note:'<script>window.__stx=2<\/script><b>fett</b>'},{id:'bad!',date:'x',catId:'c_x',amount:'NaN'}])}));
  H.setF({preset:'custom',from:'2026-10',to:'2026-10'});await nav('entries');await sleep(80);
  ok(window.__stx===undefined,'Eingeschleuster Code in Namen und Notizen wird nicht ausgeführt');has(txt($('#etable')),'<img src=x','Code in Kategorienamen wird nur als Text angezeigt');ok(txt($('#etable')).includes('<b>fett</b>')&&!$('#etable td.note b,#etable td.note script'),'Code in Notizen wird nur als Text angezeigt');
  ok(H.S.entries.length===FX.entries.length+1,'Kaputte Einträge werden beim Laden verworfen');
  ok(H.ST.net===0,'Der Selbsttest hat keine Daten ins Internet geschickt',H.ST.net+' Versuche');
  ok(realSnap()===REAL0,'Ihre eigenen Daten auf diesem Gerät sind unverändert');
  ok(!errs.length,'Keine JavaScript-Fehler während des Tests',errs.slice(0,3).join(' | '));
 });
 H.load(FX);await nav('dashboard');
}

/* ---------- progress & result screen ---------- */
const box=document.createElement('div');box.id='st-pill';box.style.cssText='position:fixed;top:calc(env(safe-area-inset-top) + 10px);left:50%;transform:translateX(-50%);z-index:200;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:8px 16px;box-shadow:var(--shadow);font-size:13px;white-space:nowrap';
document.body.appendChild(box);
function prog(n){box.textContent='🧪 Selbsttest läuft … '+n}
const CK=()=>R.filter(r=>!r.info),icon=r=>r.info?(r.warn?'⚠️':'ℹ️'):r.ok?(r.skip?'–':'✓'):'✗';
function report(){const C=CK(),pass=C.filter(r=>r.ok).length,fail=C.length-pass,warn=R.filter(r=>r.info&&r.warn).length,sec=((performance.now()-T0)/1000).toFixed(1).replace('.',',');
 const lines=[`Selbsttest Nestfolio · ${new Date().toLocaleString('de-DE')} (Testdatum 15.11.2026) · ${sec} s`,navigator.userAgent,(fail?`${fail} von ${C.length} Prüfungen fehlgeschlagen`:`Alle ${C.length} Prüfungen bestanden`)+(warn?` · ${warn} Hinweise zu Ihren Krediten`:''),''];
 let g='';R.forEach(r=>{if(r.g!==g){g=r.g;lines.push('','## '+g)}lines.push(`${icon(r)} ${r.name}${r.info?(r.detail?' – '+r.detail:''):r.ok?'':' → '+r.detail}`)});return{pass,fail,warn,total:C.length,sec,text:lines.join('\n')}}
function show(){box.remove();const rp=report(),groups=[...new Set(R.map(r=>r.g))];
 const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;z-index:210;overflow:auto;background:var(--bg);padding:calc(env(safe-area-inset-top) + 20px) 16px 40px';
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 ov.innerHTML=`<div style="max-width:760px;margin:0 auto"><div class="card" style="text-align:center;padding:26px 20px"><div style="font-size:44px;line-height:1">${rp.fail?'⚠️':'✅'}</div>
  <h2 style="margin:10px 0 6px;font-size:22px">${rp.fail?`${rp.fail} von ${rp.total} Prüfungen fehlgeschlagen`:`Alle ${rp.total} Prüfungen bestanden`}</h2>
  <p class="mut" style="margin:0 0 12px">${rp.sec} Sekunden · Testdaten mit festem Datum 15.11.2026 · Ihre eigenen Daten wurden nicht verändert</p>
  ${rp.warn?`<p style="margin:0 0 12px;color:var(--trd);font-weight:600">⚠️ ${rp.warn} Hinweise zu Ihren Krediten – siehe „Ihre Kredite (nur gelesen)“ unten</p>`:''}
  <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:0 0 16px">${[...new Set(R.map(r=>r.p).filter(Boolean))].map(p=>{const rs=R.filter(r=>r.p===p),f=rs.filter(r=>!r.ok).length;return `<span class="badge ${f?'bad':'good'}" style="font-size:12.5px">${f?'✗':'✓'} ${esc(p)}: ${rs.length-f}/${rs.length}</span>`}).join('')}</div>
  <div class="brow" style="justify-content:center;flex-wrap:wrap"><a class="btn pri" href="./" id="st-back">Zurück zur App</a><button class="btn" id="st-copy">Bericht kopieren</button><button class="btn" id="st-save">Bericht speichern</button><button class="btn" id="st-again">Noch einmal</button></div></div>
  ${groups.map(g=>{const all=R.filter(r=>r.g===g),rs=all.filter(r=>!r.info),f=rs.filter(r=>!r.ok).length,w=all.filter(r=>r.info&&r.warn).length;return `<details class="card mt" ${f||w?'open':''} style="padding:14px 18px"><summary style="cursor:pointer;font-weight:600;font-size:15px;display:flex;justify-content:space-between;gap:10px"><span>${f?'❌':w?'⚠️':'✅'} ${esc(g)}</span><span class="mut" style="font-weight:500">${rs.length?`${rs.length-f}/${rs.length}`:''}${w?`${rs.length?' · ':''}${w} Hinweise`:''}</span></summary>
   <div style="margin-top:10px">${all.map(r=>`<div style="display:flex;gap:8px;padding:5px 0;border-top:1px solid var(--line);font-size:13px"><span style="flex:none;color:${r.info?'var(--trd)':r.ok?'var(--inc)':'var(--exp)'}">${icon(r)}</span><span>${esc(r.name)}${r.info?(r.detail?`<br><span class="${r.warn?'':'mut'}" style="${r.warn?'color:var(--trd)':''}">${esc(r.detail)}</span>`:''):r.ok?'':`<br><span style="color:var(--exp)">${esc(r.detail)}</span>`}</span></div>`).join('')}</div></details>`}).join('')}</div>`;
 document.body.appendChild(ov);
 const clean=()=>{try{Object.keys(localStorage).filter(k=>k.startsWith('hausbudget.selftest')).forEach(k=>localStorage.removeItem(k))}catch(e){}};
 $('#st-back',ov).addEventListener('click',clean);
 $('#st-again',ov).addEventListener('click',()=>{clean();location.reload()});
 $('#st-copy',ov).addEventListener('click',async e=>{try{await navigator.clipboard.writeText(rp.text);e.target.textContent='Kopiert ✓'}catch(x){e.target.textContent='Kopieren nicht möglich'}});
 $('#st-save',ov).addEventListener('click',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rp.text],{type:'text/plain'}));a.download='selbsttest-nestfolio.txt';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),2000)});
 window.__selftest={pass:rp.pass,fail:rp.fail,warn:rp.warn,total:rp.total,results:R,text:rp.text}}
setTimeout(()=>run().catch(e=>ok(false,'Selbsttest abgebrochen',String(e&&e.message||e))).then(show),300);
})();
