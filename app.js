/* Mr. & Ms. Career Guidance 2026 — six-judge Spark-plan edition.
   Criteria and judge assignments are entered by the administrator. */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const asList = x => Array.isArray(x) ? x.filter(Boolean) : Object.values(x || {}).filter(Boolean);
const CATS = {mr:'Mr. Career Guidance', ms:'Ms. Career Guidance'};
const AWARDS = {production:'Best in Production Number', professional:'Best in Professional Wear'};
const EMPTY_CRITERIA = {
 production:Array.from({length:5},(_,i)=>({name:'',max:'',judgeIndex:i<2?0:i<4?1:2,description:''})),
 professional:Array.from({length:5},(_,i)=>({name:'',max:'',judgeIndex:i<2?0:i<4?1:2,description:''}))
};
let db=null,auth=null,storage=null,AUTH_USER=null,ROLE=null,DIVISION=null,DIVISION_JUDGE_INDEX=null;
let S={cfg:null,publicResults:{mr:{},ms:{}},submissions:{mr:{},ms:{}},mySubmission:null,show:true,ready:false},message='',boardAward='production';
let privateWatchers=[],publicResultsRef=null,publicResultsCallback=null,bgBuilt=false;
const configOK=!!(window.FIREBASE_CONFIG&&window.FIREBASE_CONFIG.apiKey&&window.FIREBASE_CONFIG.authDomain&&window.FIREBASE_CONFIG.databaseURL&&window.FIREBASE_CONFIG.projectId&&window.FIREBASE_CONFIG.appId);
if(configOK){
 try{
  firebase.initializeApp(window.FIREBASE_CONFIG);db=firebase.database();auth=firebase.auth();storage=firebase.storage();
  auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(console.warn);
  db.ref('.info/connected').on('value',s=>{const el=$('#conn');if(el){el.textContent=s.val()?'Live':'Offline, reconnecting';el.className=s.val()?'on':'';}});
  const loaded={cfg:false,publicResults:false,show:false};
  const setPart=(k,v)=>{S[k]=v;loaded[k]=true;S.ready=Object.values(loaded).every(Boolean);if(S.ready)render();};
  db.ref('cfg').on('value',s=>{setPart('cfg',s.val());if(isAdmin())publishPublicResults().catch(e=>console.error('Leaderboard rebuild failed:',e));});
  attachPublicResultsListener(setPart);
  db.ref('show').on('value',s=>{const next=s.val()!==false,changed=next!==S.show;setPart('show',next);if(changed)attachPublicResultsListener(setPart);if(isAdmin())publishPublicResults().catch(e=>console.error('Leaderboard visibility refresh failed:',e));});
  auth.onAuthStateChanged(async u=>{
   stopPrivateWatchers();AUTH_USER=u;ROLE=null;DIVISION=null;DIVISION_JUDGE_INDEX=null;S.mySubmission=null;S.submissions={mr:{},ms:{}};
   if(u){try{const r=(await db.ref('roles/'+u.uid).once('value')).val();ROLE=r?.role||null;DIVISION=r?.division||null;DIVISION_JUDGE_INDEX=r?.divisionJudgeIndex===undefined?null:Number(r.divisionJudgeIndex);startPrivateWatchers();attachPublicResultsListener(setPart);}catch(e){message='Unable to read account role: '+e.message;}}
   render(true);
  });
 }catch(e){$('#conn').textContent='Connection error';$('#app').innerHTML='<div class="wrap"><h1 class="gold">Firebase connection error</h1><p class="err">'+esc(e.message)+'</p></div>';}
}else{$('#conn').textContent='Setup required';$('#app').innerHTML='<div class="wrap"><h1 class="gold">Firebase setup required</h1><p class="err">Add your Firebase Web App configuration to firebase-config.js, then reload.</p></div>';}
addEventListener('hashchange',()=>render(true));
const candidates=c=>asList(S.cfg?.[c]).filter(p=>!p.disqualified).sort((a,b)=>(+a.no)-(+b.no));
const allCandidates=c=>asList(S.cfg?.[c]).sort((a,b)=>(+a.no)-(+b.no));
const judges=c=>asList(S.cfg?.judges).filter(j=>!c||j.division===c);
const judgeName=uid=>judges().find(j=>j.uid===uid)?.name||'Unassigned judge';
const criteriaFor=a=>asList(S.cfg?.criteria?.[a]).length?asList(S.cfg.criteria[a]):EMPTY_CRITERIA[a];
const isAdmin=()=>!!AUTH_USER&&ROLE==='admin';
const isJudge=()=>!!AUTH_USER&&ROLE==='judge'&&['mr','ms'].includes(DIVISION)&&Number.isInteger(DIVISION_JUDGE_INDEX)&&DIVISION_JUDGE_INDEX>=0&&DIVISION_JUDGE_INDEX<3;
const subFor=(c)=>S.submissions?.[c]||{};
function signedInShell(title,body){const accountLabel=ROLE==='judge'?(judges().find(j=>j.uid===AUTH_USER?.uid)?.name||AUTH_USER?.email):AUTH_USER?.email;return `<div class="jh"><div><div class="muted">${title}</div><h1 class="gold">${esc(accountLabel||'Account')}</h1></div><button class="ghost" onclick="signOut()" style="margin:0">Sign out</button></div>${body}`;}
function ensureBackgroundEffects(){if(bgBuilt)return;bgBuilt=true;const root=document.createElement('div');root.id='leaderboard-effects';root.className='bg-anim';root.setAttribute('aria-hidden','true');root.innerHTML='<div class="spotlight teal"></div><div class="spotlight orange"></div><div class="spotlight red"></div><div class="streaks"></div><div class="embers"></div>';document.body.prepend(root);const streaks=root.querySelector('.streaks');for(let i=0;i<7;i++){const x=document.createElement('i');x.className='streak';x.style.setProperty('--delay',`${-i*1.17}s`);x.style.setProperty('--duration',`${6+(i%5)}s`);x.style.setProperty('--left',`${(i*17)%100}%`);streaks.append(x)}const n=matchMedia('(max-width: 599px)').matches?12:24,embers=root.querySelector('.embers');for(let i=0;i<n;i++){const x=document.createElement('i');x.className='ember';x.style.setProperty('--size',`${2+(i%3)}px`);x.style.setProperty('--left',`${(i*37.7)%100}%`);x.style.setProperty('--duration',`${10+(i%11)}s`);x.style.setProperty('--delay',`${-(i%17)}s`);x.style.setProperty('--drift',`${(i%2?1:-1)*(12+(i%30))}px`);x.classList.add(i%3?'gold':'red');embers.append(x)}if(!window.__leaderVisibility){document.addEventListener('visibilitychange',()=>document.body.classList.toggle('tab-hidden',document.hidden));window.__leaderVisibility=true}}
function removeBackgroundEffects(){document.getElementById('leaderboard-effects')?.remove();bgBuilt=false}
function render(force=false){
 const active=document.activeElement;if(!force&&active&&/INPUT|TEXTAREA|SELECT|BUTTON/.test(active.tagName))return;
 const route=(location.hash||'#/').replace('#/','')||'';
 document.body.classList.toggle('leaderboard-page',route==='');
 if(route==='')ensureBackgroundEffects();else removeBackgroundEffects();
 ['n0','n1','n2'].forEach((id,i)=>{const el=$('#'+id);if(el)el.className=((route===''&&i===0)||(route==='judge'&&i===1)||(route==='admin'&&i===2))?'on':'';});
 if(!S.ready)return;
 $('#app').innerHTML=route==='judge'?judgeView():route==='admin'?adminView():leaderboardView();
}
function attachPublicResultsListener(setPart){
 if(!db)return;
 if(publicResultsRef&&publicResultsCallback)publicResultsRef.off('value',publicResultsCallback);
 publicResultsRef=db.ref('publicResults');
 publicResultsCallback=s=>setPart('publicResults',s.val()||{mr:{},ms:{}});
 publicResultsRef.on('value',publicResultsCallback,()=>setPart('publicResults',{mr:{},ms:{}}));
}
function stopPrivateWatchers(){privateWatchers.forEach(x=>x.ref.off('value',x.cb));privateWatchers=[];}
function startPrivateWatchers(){
 stopPrivateWatchers();
 if(!AUTH_USER||!db)return;
 if(ROLE==='admin'){
  const ref=db.ref('privateSubmissions'),cb=s=>{S.submissions=s.val()||{mr:{},ms:{}};render();publishPublicResults().catch(e=>{console.error('Leaderboard rebuild failed:',e);message='Scores were saved, but leaderboard publishing failed: '+e.message;render(true);});};
  ref.on('value',cb);privateWatchers.push({ref,cb});
 }else if(ROLE==='judge'&&['mr','ms'].includes(DIVISION)){
  const ref=db.ref(`privateSubmissions/${DIVISION}/${AUTH_USER.uid}`),cb=s=>{S.mySubmission=s.val();render();};
  ref.on('value',cb);privateWatchers.push({ref,cb});
 }
}
function signIn(role){
 if(!auth||!db){message='Firebase is not initialized. Check the Firebase SDK connection and firebase-config.js.';render(true);return;}
 const email=$('#login-email')?.value.trim(),password=$('#login-password')?.value;
 if(!email||!password){message='Enter your email and password.';render(true);return;}
 auth.signInWithEmailAndPassword(email,password).then(async cred=>{
  AUTH_USER=cred.user;const r=(await db.ref('roles/'+cred.user.uid).once('value')).val();
  if(!r||r.role!==role||(role==='judge'&&!['mr','ms'].includes(r.division))){await auth.signOut();message='This account does not have the required access. Ask the administrator to verify its role and division.';render(true);return;}
  ROLE=r.role;DIVISION=r.division||null;DIVISION_JUDGE_INDEX=r.divisionJudgeIndex===undefined?null:Number(r.divisionJudgeIndex);message='';render(true);
 }).catch(e=>{message=e.code==='auth/invalid-credential'?'Email or password is incorrect.':e.message;render(true);});
}
function signOut(){auth?.signOut();AUTH_USER=null;ROLE=null;DIVISION=null;DIVISION_JUDGE_INDEX=null;render(true);}
function loginView(role){return `<div class="wrap"><h1 class="gold">${role==='admin'?'Administrator':'Judge'} sign in</h1><div class="card"><label for="login-email">Email address</label><input id="login-email" type="email" autocomplete="username"><label for="login-password">Password</label><input id="login-password" type="password" autocomplete="current-password"><button onclick="signIn('${role}')">Sign in</button><div class="err">${esc(message)}</div></div></div>`;}
function criterionTotal(values,award){return criteriaFor(award).reduce((sum,_,i)=>sum+(Number(values?.[i])||0),0);}
function draftKey(){return 'cg2026-draft-'+AUTH_USER.uid;}
function getDraft(){try{return JSON.parse(localStorage.getItem(draftKey())||'{}')}catch{return {};}}
function setDraft(d){try{localStorage.setItem(draftKey(),JSON.stringify(d));}catch{}}
function sanitizeDraft(d,ps){const out={};ps.forEach(p=>{out[p.id]={};Object.keys(AWARDS).forEach(a=>{out[p.id][a]={};criteriaFor(a).forEach((cr,i)=>{const raw=d?.[p.id]?.[a]?.[i];if(Number(cr.judgeIndex)!==DIVISION_JUDGE_INDEX||raw===undefined||raw===null||raw==='')return;const value=Number(raw);if(Number.isFinite(value)&&value>=0&&value<=Number(cr.max))out[p.id][a][i]=value;});});});return out;}
function sheetComplete(d,ps){
 return ps.length>0&&ps.every(p=>Object.keys(AWARDS).every(a=>criteriaFor(a).every((cr,i)=>{
  if(Number(cr.judgeIndex)!==DIVISION_JUDGE_INDEX)return true;
  const v=d?.[p.id]?.[a]?.[i];return v!==''&&v!==undefined&&v!==null&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=cr.max;
 })));
}
function judgeView(){
 if(!AUTH_USER)return loginView('judge');
 if(!isJudge()||!judges(DIVISION).some(j=>j.uid===AUTH_USER.uid))return `<div class="wrap"><h1 class="gold">Judge access</h1><p class="err">This account is not assigned to one of the six active judge positions. Contact the administrator.</p><button class="ghost" onclick="signOut()">Sign out</button></div>`;
 if(!S.cfg)return '<h1 class="gold">Judge scoring</h1><p class="muted">The administrator has not completed setup.</p>';
 const existing=S.mySubmission;
 const ps=candidates(DIVISION);
 if(existing)return signedInShell('JUDGE SUBMISSION · '+CATS[DIVISION],`<div class="card"><span class="done">Complete scoring sheet submitted and locked</span><p>Your complete sheet was submitted. Contact the administrator if an authorized reopening is required.</p><p class="muted">${new Date(existing.submittedAt||Date.now()).toLocaleString()}</p></div>`);
 let draft=sanitizeDraft(getDraft(),ps),complete=sheetComplete(draft,ps);setDraft(draft);
 const rows=ps.map(p=>`<section class="card score-candidate ${DIVISION}"><div class="who"><span class="av">${esc(p.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())}${p.photo?`<img src="${esc(p.photo)}" alt="" onerror="this.remove()">`:''}</span><div><div class="muted">${CATS[DIVISION]}</div><h2>No. ${p.no} · ${esc(p.name)}</h2><div class="muted">${esc(p.section||'')}</div></div></div>${Object.entries(AWARDS).map(([a,label])=>`<div class="award-sheet"><h3>${label}</h3><div class="criteria-grid">${criteriaFor(a).map((cr,i)=>({cr,i})).filter(({cr})=>Number(cr.judgeIndex)===DIVISION_JUDGE_INDEX).map(({cr,i})=>{const v=draft?.[p.id]?.[a]?.[i]??'';return `<div class="crit"><label for="sc-${p.id}-${a}-${i}">${esc(cr.name)} <span class="muted">(max ${cr.max})</span><small class="muted" style="display:block">${esc(cr.description)}</small></label><input id="sc-${p.id}-${a}-${i}" type="number" min="0" max="${cr.max}" step="0.01" inputmode="decimal" value="${esc(v)}" oninput="editScore('${p.id}','${a}',${i},this.value)"></div>`}).join('')}<div class="tot">Your subtotal <span id="total-${p.id}-${a}">${criterionTotal(draft?.[p.id]?.[a],a).toFixed(2)}</span> <small>/ ${criteriaFor(a).filter(cr=>Number(cr.judgeIndex)===DIVISION_JUDGE_INDEX).reduce((n,cr)=>n+Number(cr.max),0)}</small></div></div></div>`).join('')}</section>`).join('')||'<p class="muted">No active candidates in your division yet.</p>';
 return signedInShell('JUDGE SCORING · '+CATS[DIVISION],`<p class="muted">Score every active candidate in both award categories below. Only the criteria assigned to your judge position are displayed. Your entries are saved as a local draft on this device until you submit the complete sheet.</p><div class="card sheet-status"><b id="sheet-progress">${countFilled(draft,ps)} / ${ps.length*Object.keys(AWARDS).reduce((n,a)=>n+criteriaFor(a).filter(cr=>Number(cr.judgeIndex)===DIVISION_JUDGE_INDEX).length,0)} criteria completed</b><span id="sheet-valid" class="${complete?'done':'muted'}">${complete?'Ready to submit':'Incomplete scoring sheet'}</span></div><div class="scoring-candidates-grid">${rows}</div><div class="submit-dock"><button id="submit-all" onclick="submitAll()" ${complete?'':'disabled'}>SUBMIT ALL SCORES</button><p class="muted">This submits both awards for every active candidate at once. Submitted sheets are locked until the administrator reopens them.</p><div class="err" id="sheet-error"></div></div>`);
}
function countFilled(d,ps){let n=0;ps.forEach(p=>Object.keys(AWARDS).forEach(a=>criteriaFor(a).forEach((cr,i)=>{const v=d?.[p.id]?.[a]?.[i];if(Number(cr.judgeIndex)===DIVISION_JUDGE_INDEX&&v!==''&&v!==undefined&&v!==null&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=cr.max)n++;})));return n;}
function editScore(id,a,i,v){
 const d=getDraft();d[id]??={};d[id][a]??={};d[id][a][i]=v;setDraft(d);
 const p=allCandidates(DIVISION).find(x=>x.id===id);if(p){const el=$('#total-'+id+'-'+a);if(el)el.textContent=criterionTotal(d[id][a],a).toFixed(2);}
 const ps=candidates(DIVISION),complete=sheetComplete(d,ps),filled=countFilled(d,ps);
 const pr=$('#sheet-progress'),valid=$('#sheet-valid'),btn=$('#submit-all');
 if(pr)pr.textContent=`${filled} / ${ps.length*Object.keys(AWARDS).reduce((n,a)=>n+criteriaFor(a).filter(cr=>Number(cr.judgeIndex)===DIVISION_JUDGE_INDEX).length,0)} criteria completed`;
 if(valid){valid.textContent=complete?'Ready to submit':'Incomplete scoring sheet';valid.className=complete?'done':'muted';}
 if(btn)btn.disabled=!complete;
}
async function submitAll(){
 const ps=candidates(DIVISION),d=sanitizeDraft(getDraft(),candidates(DIVISION)),err=$('#sheet-error'),btn=$('#submit-all');
 if(!isJudge()||S.mySubmission)return;
 if(!ps.length){if(err)err.textContent='There are no active candidates to submit scores for.';return;}
 if(!sheetComplete(d,ps)){if(err)err.textContent='Submission blocked: enter a valid score for every criterion assigned to you for every active candidate.';return;}
 if(!confirm('Submit your COMPLETE scoring sheet for all candidates and both awards? This cannot be undone by you.'))return;
 if(btn){btn.disabled=true;btn.textContent='Submitting…';}
 if(err)err.textContent='Sending your scores securely to the database…';
 const payload={scores:d,submittedAt:firebase.database.ServerValue.TIMESTAMP};
 try{
  await db.ref(`privateSubmissions/${DIVISION}/${AUTH_USER.uid}`).set(payload);
  localStorage.removeItem(draftKey());
  S.mySubmission={scores:d,submittedAt:Date.now()};
  message='Your scoring sheet was submitted successfully.';
  render(true);
  launchCrownCelebration();
 }catch(e){
  const detail=e?.message||String(e);
  if(btn){btn.disabled=false;btn.textContent='SUBMIT ALL SCORES';}
  if(err)err.textContent=`Submission failed (${e?.code||'unknown error'}): ${detail}. Check Firebase Database Rules and confirm your judge role/UID assignment.`;
  console.error('Judge score submission failed:',e);
 }
}
// Celebratory confirmation after a successful, database-acknowledged judge submission.
// The animation is decorative; the score write completes before it is launched.
function launchCrownCelebration(){
 const old=document.getElementById('submission-crown-celebration');if(old)old.remove();
 const overlay=document.createElement('div');overlay.id='submission-crown-celebration';overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
 overlay.innerHTML=`<div class="crown-stage"><div class="crown-orbit"></div><div class="crown-3d" aria-hidden="true">♛</div><div class="crown-burst"></div><div class="crown-message"><strong>SUBMISSION COMPLETE</strong><span>Your scores have been securely submitted.</span></div></div>`;
 document.body.appendChild(overlay);
 window.setTimeout(()=>{overlay.classList.add('crown-explode');},1450);
 window.setTimeout(()=>{overlay.classList.add('crown-fade');},2650);
 window.setTimeout(()=>{overlay.remove();location.hash='/';},3250);
}

// Spark-plan result publishing: the authenticated administrator browser aggregates
// private judge sheets and writes only the public, derived leaderboard totals.
let publishingResults=false,publishRequested=false;
async function publishPublicResults(){
 if(!isAdmin()||!db)return;
 publishRequested=true;
 if(publishingResults)return;
 publishingResults=true;
 try{
  // Never drop a refresh request that arrives while a previous write is in flight.
  while(publishRequested&&isAdmin()){
   publishRequested=false;
   const cfg=S.cfg||{},showSnap=await db.ref('show').once('value');
   if(showSnap.val()===false){await db.ref('publicResults').remove();continue;}
   const submissions=S.submissions||{};
   const output={};
   for(const c of ['mr','ms']){
    const people=asList(cfg[c]).filter(p=>!p.disqualified).sort((a,b)=>(Number(a.no)||0)-(Number(b.no)||0));
    const divisionJudges=asList(cfg.judges).filter(j=>j.division===c&&j.uid);
    const criteria=cfg.criteria||EMPTY_CRITERIA;
    const awards={};
    const normalizedAwardScore=(person,award)=>{
     let earned=0,possible=0,judgesScored=0;
     for(const judge of divisionJudges){
      const scoreMap=submissions[c]?.[judge.uid]?.scores?.[person.id]?.[award];
      let judgeHasScore=false;
      asList(criteria[award]).forEach((criterion,index)=>{
       if(Number(criterion.judgeIndex)!==Number(judge.divisionJudgeIndex))return;
       const value=scoreMap?.[index];
       if(value===undefined||value===null||value==='')return;
       const numeric=Number(value),maximum=Number(criterion.max);
       if(Number.isFinite(numeric)&&Number.isFinite(maximum)&&numeric>=0&&numeric<=maximum){earned+=numeric;possible+=maximum;judgeHasScore=true;}
      });
      if(judgeHasScore)judgesScored++;
     }
     return {score:possible>0?(earned/possible)*100:0,possible,judgesScored};
    };
    for(const a of Object.keys(AWARDS)){
     const rows=[];
     for(const person of people){
      const result=normalizedAwardScore(person,a);
      if(result.possible>0)rows.push({id:person.id,no:Number(person.no),name:person.name,photo:person.photo||null,score:result.score,avg:result.score,n:result.judgesScored,judgeCount:result.judgesScored});
     }
     rows.sort((a,b)=>b.avg-a.avg||a.no-b.no);
     let last=null,rank=0;rows.forEach((r,i)=>{const v=Number(r.avg).toFixed(2);if(i===0||v!==last)rank=i+1;r.rank=rank;last=v;});
     awards[a]={rows};
    }
    const combined=[];
    for(const person of people){
     const production=normalizedAwardScore(person,'production');
     const professional=normalizedAwardScore(person,'professional');
     const available=[production,professional].filter(x=>x.possible>0);
     if(available.length){
      const score=available.reduce((sum,x)=>sum+x.score,0)/available.length;
      combined.push({id:person.id,no:Number(person.no),name:person.name,photo:person.photo||null,score,avg:score,submitted:production.judgesScored+professional.judgesScored});
     }
    }
    combined.sort((a,b)=>b.score-a.score||a.no-b.no);
    let last=null,rank=0;combined.forEach((r,i)=>{const v=Number(r.score).toFixed(2);if(i===0||v!==last)rank=i+1;r.rank=rank;last=v;});
    const cutoff=combined.slice(0,5).at(-1)?.rank;
    output[c]={awards,top5:cutoff===undefined?[]:combined.filter(x=>x.rank<=cutoff),submittedCount:divisionJudges.filter(j=>!!submissions[c]?.[j.uid]).length,final:divisionJudges.length===3&&divisionJudges.every(j=>!!submissions[c]?.[j.uid]),updatedAt:Date.now()};
   }
   await db.ref('publicResults').set(output);
  }
 }finally{
  publishingResults=false;
  // Cover a request that arrived at the end of the previous publishing cycle.
  if(publishRequested&&isAdmin())publishPublicResults().catch(e=>console.error('Leaderboard rebuild failed:',e));
 }
}
function competitionRanks(items){
 let rank=0,previous=null;
 items.forEach((item,index)=>{const score=Number(item.avg).toFixed(2);if(index===0||score!==previous)rank=index+1;item.rank=rank;previous=score;});
 return items;
}
function aggregate(c,a){return S.publicResults?.[c]?.awards?.[a]?.rows||[];}
function divisionTop5(c){return S.publicResults?.[c]?.top5||[];}

function adminConsolidated(c){
 const subs=subFor(c),divisionJudges=judges(c);
 const scoreAward=(person,award)=>{
  let earned=0,possible=0;
  divisionJudges.forEach(j=>{
   const scores=subs[j.uid]?.scores?.[person.id]?.[award];
   criteriaFor(award).forEach((criterion,index)=>{
    if(Number(criterion.judgeIndex)!==Number(j.divisionJudgeIndex))return;
    const value=scores?.[index],maximum=Number(criterion.max),numeric=Number(value);
    if(value!==undefined&&value!==null&&value!==''&&Number.isFinite(numeric)&&Number.isFinite(maximum)&&numeric>=0&&numeric<=maximum){earned+=numeric;possible+=maximum;}
   });
  });
  return possible?earned/possible*100:null;
 };
 const items=candidates(c).map(p=>{
  const production=scoreAward(p,'production'),professional=scoreAward(p,'professional');
  const available=[production,professional].filter(x=>x!==null);
  const score=available.length?available.reduce((sum,x)=>sum+x,0)/available.length:0;
  const judgeCount=divisionJudges.filter(j=>!!subs[j.uid]).length;
  return {...p,production:production??0,professional:professional??0,score,avg:score,judgeCount};
 }).filter(x=>x.judgeCount).sort((a,b)=>b.score-a.score||a.no-b.no);
 return competitionRanks(items);
}
function adminTopFive(c){
 const ranked=adminConsolidated(c),cutoff=ranked.slice(0,5).at(-1)?.rank;
 return cutoff===undefined?[]:ranked.filter(x=>x.rank<=cutoff);
}
function leaderboardView(){
 if(!S.cfg)return `<div class="hero"><h1 class="gold">Mr. and Ms. Career Guidance Search</h1><p>Leaderboard setup is not finished.</p></div>`;
 const topCards=['mr','ms'].map(c=>{
  const result=S.publicResults?.[c]||{},complete=!!result.final;
  return `<section class="overall-card"><div class="overall-head"><div><span class="overall-kicker">${c==='mr'?'MR.':'MS.'} DIVISION</span><h2>${CATS[c]} · TOP 5</h2><p>${!S.show?'Scores hidden by administrator':(complete?'Final Top 5':'Provisional Top 5')} · ${result.submittedCount||0}/3 judges submitted</p></div></div>${S.show?divisionTop5(c).map(x=>`<div class="row"><span class="rk">${x.rank}</span><span class="av">${esc(String(x.name||'').split(/\s+/).slice(0,2).map(v=>v[0]||'').join('').toUpperCase())}${x.photo?`<img src="${esc(x.photo)}" alt="" onerror="this.remove()">`:''}</span><span class="nm">${esc(x.name)}<small>Contestant No. ${x.no}</small></span><span class="sc">${Number(x.avg||x.score||0).toFixed(2)}<small>/ 100</small></span></div>`).join('')||'<p class="muted">Awaiting scores.</p>':'<p class="muted">Top 5 standings are currently hidden.</p>'}</section>`;
 }).join('');
 const cols=['mr','ms'].map(c=>{
  const r=aggregate(c,boardAward),result=S.publicResults?.[c]||{},complete=!!result.final;
  return `<section class="cat ${c}"><h2 class="sash">${CATS[c]}</h2><div class="muted">${!S.show?'SCORES HIDDEN BY ADMIN':(complete?'FINAL':'LIVE / PROVISIONAL')+(S.show?' · '+(result.submittedCount||0)+' of 3 judges submitted':'')}</div><ol class="tbl"><li class="board-head"><span>RANK</span><span></span><span>CONTESTANT</span><span>SCORE / 100</span></li>${r.map(x=>`<li class="row"><span class="rk">${S.show?x.rank:'—'}</span><span class="av">${esc(String(x.name||'').split(/\s+/).slice(0,2).map(v=>v[0]||'').join('').toUpperCase())}${x.photo?`<img src="${esc(x.photo)}" alt="" onerror="this.remove()">`:''}</span><span class="nm">${esc(x.name)}<small>Contestant No. ${x.no} · ${x.n}/3 judges scored</small></span><span class="sc">${S.show?Number(x.avg||0).toFixed(2):'Hidden'}</span></li>`).join('')||'<li class="muted">No scores submitted yet.</li>'}</ol></section>`;
 }).join('');
 return `<div class="hero"><h1 class="gold">Mr. and Ms. Career Guidance Search</h1><p>Official live standings</p><p class="muted">${S.show?'Scores update as judges submit. Rankings are provisional until all three judges in each division submit.':'The administrator has hidden score totals and rankings.'}</p></div><div class="top-five-grid">${topCards}</div><section class="award-selector-card"><label for="board-award">SELECT AWARD CATEGORY</label><select id="board-award" onchange="boardAward=this.value;render(true)">${Object.entries(AWARDS).map(([k,v])=>`<option value="${k}" ${boardAward===k?'selected':''}>${v}</option>`).join('')}</select></section><div class="cols">${cols}</div>`;
}
function adminView(){
 if(!AUTH_USER)return loginView('admin');
 if(!isAdmin())return `<div class="wrap"><h1 class="gold">Administrator access</h1><p class="err">This account is not an administrator.</p><button class="ghost" onclick="signOut()">Sign out</button></div>`;
 const judgeRows=Array.from({length:6},(_,i)=>{const j=asList(S.cfg?.judges)[i]||{},division=i<3?'mr':'ms';return `<div class="grid score-setting"><div><label>Judge ${i+1} · ${CATS[division]}</label><input id="judge-name-${i}" value="${esc(j.name||'Judge '+(i+1))}" placeholder="Display name"></div><div><label>Firebase Auth UID</label><input id="judge-uid-${i}" value="${esc(j.uid||'')}" placeholder="Paste the user's Firebase UID"></div></div>`}).join('');
 const cand=c=>allCandidates(c).map(p=>`${p.no} | ${p.name}${p.disqualified?' | DISQUALIFIED':''}`).join('\n');
 const criteriaConfig=Object.entries(AWARDS).map(([a,label])=>`<div class="card"><h3>${label}</h3>${criteriaFor(a).map((cr,i)=>`<div class="grid score-setting"><div><label>Criterion ${i+1} name</label><input id="criterion-name-${a}-${i}" value="${esc(cr.name||'')}" placeholder="Enter criterion name"><label>Maximum points</label><input id="criterion-max-${a}-${i}" type="number" min="1" max="100" step="1" value="${esc(cr.max??'')}" placeholder="Enter maximum points"><label>Description</label><input id="criterion-desc-${a}-${i}" value="${esc(cr.description||'')}" placeholder="Optional description"></div><div><label>Assigned judge</label><select id="criteria-${a}-${i}">${[0,1,2].map(j=>`<option value="${j}" ${Number(cr.judgeIndex)===j?'selected':''}>Judge ${j+1}</option>`).join('')}</select></div></div>`).join('')}</div>`).join('');
 const submissions=['mr','ms'].map(c=>`<h3>${CATS[c]}</h3><table><tr><th>Judge</th><th>Account UID</th><th>Status / submitted scores</th><th>Action</th></tr>${judges(c).map(j=>{const sub=subFor(c)[j.uid];const detail=sub?`<details><summary>View complete scoring sheet</summary><div class="table-scroll">${Object.entries(AWARDS).map(([a,label])=>`<h4>${label}</h4><table><tr><th>Candidate</th>${criteriaFor(a).map(x=>`<th>${esc(x.name)}</th>`).join('')}<th>Total</th></tr>${candidates(c).map(p=>{const sc=sub.scores?.[p.id]?.[a]||{};return `<tr><td>${p.no} · ${esc(p.name)}</td>${criteriaFor(a).map((x,i)=>`<td>${Number(x.judgeIndex)===Number(j.divisionJudgeIndex)?Number(sc[i]??0).toFixed(2):'—'}</td>`).join('')}<td><b>${criterionTotal(sc,a).toFixed(2)}</b></td></tr>`}).join('')}</table>`).join('')}</div></details>`:'';return `<tr><td>${esc(j.name)}</td><td><small>${esc(j.uid||'')}</small></td><td>${sub?'<span class="done">Submitted</span>': 'Waiting'}${detail}</td><td>${sub?`<button class="ghost" onclick="reopen('${c}','${j.uid}')">Reopen sheet</button>`:'—'}</td></tr>`}).join('')}</table>`).join('');
 const consolidated=['mr','ms'].map(c=>{const rows=adminConsolidated(c),final=judges(c).length===3&&judges(c).every(j=>!!subFor(c)[j.uid]);return `<h3>${CATS[c]} · ${final?'FINAL':'PROVISIONAL'}</h3><div class="table-scroll"><table><tr><th>Candidate</th><th>Production / 100</th><th>Professional / 100</th><th>Combined / 100</th><th>Rank</th><th>Judges submitted</th></tr>${rows.map(x=>`<tr><td>${x.no} · ${esc(x.name)}</td><td>${x.production.toFixed(2)}</td><td>${x.professional.toFixed(2)}</td><td><b>${x.score.toFixed(2)}</b></td><td>${x.rank}</td><td>${x.judgeCount}/3</td></tr>`).join('')||'<tr><td colspan="6">No scores submitted yet.</td></tr>'}</table></div><h4>${c==='mr'?'Mr.':'Ms.'} Top 5</h4>${adminTopFive(c).map(x=>`<div class="row"><span class="rk">${x.rank}</span><span class="nm">${esc(x.name)}</span><span class="sc">${x.score.toFixed(2)}</span></div>`).join('')||'<p class="muted">Awaiting scores.</p>'}`;}).join('');

 const management=['mr','ms'].map(c=>`<h3>${CATS[c]}</h3>${allCandidates(c).map(p=>`<div class="admin-person ${p.disqualified?'disqualified':''}"><div class="person-info">${p.photo?`<img class="candidate-thumb" src="${esc(p.photo)}" alt="${esc(p.name)} photo">`:``}<b>No. ${p.no} · ${esc(p.name)}</b><div class="muted">Section: ${esc(p.section||'Not provided')}</div><div class="${p.disqualified?'status-dq':'status-active'}">${p.disqualified?'DISQUALIFIED':'ACTIVE'}</div></div><div class="person-actions"><label class="muted">Photo <input type="file" accept="image/png,.png" onchange="replacePhoto('${c}','${p.id}',this.files[0])"></label><button class="ghost" onclick="toggleDQ('${c}','${p.id}',${!p.disqualified})">${p.disqualified?'Reinstate':'Disqualify'}</button><button class="ghost danger" onclick="removeCandidate('${c}','${p.id}')">Remove</button></div></div>`).join('')||'<p class="muted">No candidates.</p>'}`).join('');
 return signedInShell('ADMIN DASHBOARD',`<div class="card backup-card"><h3>Backup and data export</h3><p class="muted">Download a complete Excel workbook containing all saved scores, including each judge’s criterion-level entries, division summaries, submission statuses, and scoring criteria.</p><button onclick="downloadCompleteScores()">Download Complete Scores (.xlsx)</button><span id="backup-export-msg" class="muted" aria-live="polite"></span></div><div class="card"><h3>Public leaderboard visibility</h3><p class="muted">Scores are currently ${S.show?'visible':'hidden'}.</p><p class="muted">Spark-plan publishing is handled by this administrator dashboard. Keep this tab open and connected during judging so public standings refresh after each submission.</p><button onclick="setVisibility(${!S.show})">${S.show?'Hide scores':'Show scores'}</button></div><div class="card"><h3>Six judge accounts</h3><p class="muted">Create the six users in Firebase Authentication first. Paste each user's UID below. Saving assigns the role and division in Realtime Database.</p>${judgeRows}<button onclick="saveJudges()">Save judge assignments</button><span id="judge-save-msg" class="err"></span></div><div class="card candidate-entry"><h3>Add a contestant</h3><p class="muted">Add each contestant individually. The PNG photo is optional.</p><div class="grid score-setting"><div><label for="new-candidate-division">Division</label><select id="new-candidate-division"><option value="mr">Mr. Career Guidance</option><option value="ms">Ms. Career Guidance</option></select></div><div><label for="new-candidate-no">Contestant number</label><input id="new-candidate-no" type="number" min="1" step="1" placeholder="e.g. 01"></div><div><label for="new-candidate-name">Full name</label><input id="new-candidate-name" type="text" maxlength="100" placeholder="Enter contestant full name"></div><div><label for="new-candidate-section">Section</label><input id="new-candidate-section" type="text" maxlength="80" placeholder="e.g. STEM 11-A"></div><div><label for="new-candidate-photo">Contestant photo (PNG only)</label><input id="new-candidate-photo" type="file" accept="image/png,.png"><small class="muted">PNG format · maximum 5 MB</small></div></div><button id="add-candidate-btn" onclick="addCandidateFromForm()">Add contestant</button><span id="candidate-save-msg" class="err"></span></div><div class="card"><h3>Candidate status and removal</h3>${management}</div><div class="card"><h3>Consolidated division scores and Top 5</h3>${consolidated}</div><div class="card"><h3>Submission monitoring</h3><p class="muted">A judge submits one complete sheet covering all active candidates and both award categories.</p>${submissions}</div><div class="card"><h3>Criterion-to-judge assignments</h3><p class="muted">Each official criterion is assigned to one judge. The default allocation is 2 criteria to Judge 1, 2 to Judge 2, and 1 to Judge 3 in each award, preserving the original project's additive 100-point tally.</p>${criteriaConfig}<button onclick="saveCriteria()">Save criterion assignments</button><span id="criteria-save-msg" class="err"></span></div><div class="card"><h3>Scoring framework (preserved)</h3>${Object.entries(AWARDS).map(([a,n])=>`<h4>${n}</h4><ul>${criteriaFor(a).map(x=>`<li>${esc(x.name)} — ${x.max} points · Judge ${Number(x.judgeIndex)+1}</li>`).join('')}</ul>`).join('')}</div>`);
}
function downloadCompleteScores(){
 if(!isAdmin())return;
 const status=$('#backup-export-msg');
 if(!window.XLSX){if(status)status.textContent='Excel export library did not load. Check your internet connection and reload.';return;}
 try{
  const wb=XLSX.utils.book_new(),stamp=new Date().toLocaleString('en-PH');
  const summary=[['MR. AND MS. CAREER GUIDANCE SEARCH 2026 — COMPLETE SCORE BACKUP'],['Generated',stamp],[],['Division','Contestant No.','Candidate Name','Section','Production Number (/100)','Professional Wear (/100)','Combined Score (/100)','Overall Rank','Judges Submitted','Division Status']];
  const detail=[['Division','Contestant No.','Candidate Name','Section','Award Category','Criterion No.','Criterion','Maximum Points','Assigned Judge','Judge UID','Score Awarded','Judge Submission Status','Submission Date']];
  const submissions=[['Division','Judge Position','Judge Name','Firebase UID','Submission Status','Submitted At','Candidates Covered','Award Categories Covered']];
  const criteriaRows=[['Award Category','Criterion No.','Criterion Name','Description','Maximum Points','Assigned Judge Position','Assigned Judge Name']];
  for(const c of ['mr','ms']){
   const people=allCandidates(c).slice().sort((a,b)=>(Number(a.no)||0)-(Number(b.no)||0));
   const divisionJudges=judges(c);
   const ranked=adminConsolidated(c),rankById=Object.fromEntries(ranked.map(x=>[x.id,x.rank]));
   const final=divisionJudges.length===3&&divisionJudges.every(j=>!!subFor(c)[j.uid]);
   for(const person of people){
    const row=ranked.find(x=>x.id===person.id);
    const awardScores={};
    for(const a of Object.keys(AWARDS)){
     let earned=0,possible=0;
     for(const j of divisionJudges){
      const vals=subFor(c)[j.uid]?.scores?.[person.id]?.[a]||{};
      criteriaFor(a).forEach((cr,i)=>{if(Number(cr.judgeIndex)!==Number(j.divisionJudgeIndex))return;const v=vals[i],n=Number(v),m=Number(cr.max);if(v!==undefined&&v!==null&&v!==''&&Number.isFinite(n)&&Number.isFinite(m)&&n>=0&&n<=m){earned+=n;possible+=m;}});
     }
     awardScores[a]=possible?earned/possible*100:null;
    }
    summary.push([CATS[c],person.no,person.name,person.section||'',awardScores.production===null?'':Number(awardScores.production.toFixed(2)),awardScores.professional===null?'':Number(awardScores.professional.toFixed(2)),row?Number(row.score.toFixed(2)):'',rankById[person.id]||'',divisionJudges.filter(j=>!!subFor(c)[j.uid]).length+'/3',final?'FINAL':'PROVISIONAL']);
    for(const [a,label] of Object.entries(AWARDS)){
     criteriaFor(a).forEach((cr,i)=>{
      const judge=divisionJudges.find(j=>Number(j.divisionJudgeIndex)===Number(cr.judgeIndex));
      const sub=judge?subFor(c)[judge.uid]:null,raw=sub?.scores?.[person.id]?.[a]?.[i];
      detail.push([CATS[c],person.no,person.name,person.section||'',label,i+1,cr.name,Number(cr.max)||0,judge?.name||`Judge ${Number(cr.judgeIndex)+1}`,judge?.uid||'',raw===undefined||raw===null?'':Number(raw),sub?'SUBMITTED':'NOT SUBMITTED',sub?.submittedAt?new Date(sub.submittedAt).toLocaleString('en-PH'):'']);
     });
    }
   }
   divisionJudges.forEach(j=>{
    const sub=subFor(c)[j.uid];
    submissions.push([CATS[c],`Judge ${Number(j.divisionJudgeIndex)+1}`,j.name,j.uid,sub?'SUBMITTED':'NOT SUBMITTED',sub?.submittedAt?new Date(sub.submittedAt).toLocaleString('en-PH'):'',sub?people.filter(p=>sub.scores?.[p.id]).length:0,sub?'Best in Production Number; Best in Professional Wear':'']);
   });
  }
  for(const c of ['mr','ms'])for(const [a,label] of Object.entries(AWARDS))criteriaFor(a).forEach((cr,i)=>{
   const divisionJudge=judges(c).find(j=>Number(j.divisionJudgeIndex)===Number(cr.judgeIndex));
   criteriaRows.push([CATS[c],label,i+1,cr.name,cr.description||'',Number(cr.max)||0,`Judge ${Number(cr.judgeIndex)+1}`,divisionJudge?.name||'']);
  });
  const add=(name,rows,widths,filterStart=0)=>{const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=widths.map(w=>({wch:w}));const end=XLSX.utils.decode_range(ws['!ref']).e.r;ws['!autofilter']={ref:`A${filterStart+1}:${XLSX.utils.encode_col(widths.length-1)}${end+1}`};ws['!freeze']= {xSplit:0,ySplit:filterStart+1};XLSX.utils.book_append_sheet(wb,ws,name);};
  add('Division Summary',summary,[30,14,28,20,22,22,20,14,18,18],3);
  add('All Criterion Scores',detail,[24,14,28,20,30,14,28,16,20,38,16,22,24]);
  add('Judge Submissions',submissions,[24,16,24,38,20,24,20,42]);
  add('Criteria and Assignments',criteriaRows,[24,30,14,30,42,18,22,24]);
  XLSX.writeFile(wb,`Career-Guidance-2026-COMPLETE-SCORES-${new Date().toISOString().slice(0,10)}.xlsx`);
  if(status)status.textContent='Workbook generated. Keep this file as your offline backup.';
 }catch(e){console.error('Excel export failed:',e);if(status)status.textContent='Export failed: '+(e.message||e);}
}

async function saveCriteria(){
 const updated={};
 for(const [a] of Object.entries(AWARDS)){
  updated[a]=Array.from({length:5},(_,i)=>({
   name:$('#criterion-name-'+a+'-'+i).value.trim(),
   max:Number($('#criterion-max-'+a+'-'+i).value),
   description:$('#criterion-desc-'+a+'-'+i).value.trim(),
   judgeIndex:Number($('#criteria-'+a+'-'+i).value)
  }));
  if(updated[a].some(x=>!x.name||!Number.isFinite(x.max)||x.max<=0||!Number.isInteger(x.max)||x.judgeIndex<0||x.judgeIndex>2)){
   $('#criteria-save-msg').textContent='Enter a name and a positive whole-number maximum for all five criteria in both awards.';return;
  }
  if(updated[a].reduce((sum,x)=>sum+x.max,0)!==100){
   $('#criteria-save-msg').textContent='The five criterion maximums for each award must add up to exactly 100 points.';return;
  }
  const counts=[0,0,0];updated[a].forEach(x=>counts[x.judgeIndex]++);
  if(counts[0]!==2||counts[1]!==2||counts[2]!==1){
   $('#criteria-save-msg').textContent='Each award must assign exactly two criteria to Judge 1, two to Judge 2, and one to Judge 3.';return;
  }
 }
 if(!confirm('Saving criteria clears all existing judge submissions in both divisions. Continue?'))return;
 try{await db.ref().update({'cfg/criteria':updated,'privateSubmissions/mr':null,'privateSubmissions/ms':null});render(true);$('#criteria-save-msg').className='done';$('#criteria-save-msg').textContent='Your criteria have been saved. All judges must submit new sheets.';}
 catch(e){$('#criteria-save-msg').textContent='Could not save criteria: '+e.message;}
}

async function saveJudges(){
 const arr=[],roles={};
 for(let i=0;i<6;i++){const division=i<3?'mr':'ms',name=$('#judge-name-'+i).value.trim(),uid=$('#judge-uid-'+i).value.trim();if(!name||!uid){$('#judge-save-msg').textContent='Enter a display name and Firebase UID for all six judges.';return;}if(arr.some(x=>x.uid===uid)){ $('#judge-save-msg').textContent='Each judge must have a unique Firebase UID.';return;}arr.push({name,uid,division,index:i});roles['roles/'+uid]={role:'judge',division,judgeIndex:i,divisionJudgeIndex:i%3};}
 asList(S.cfg?.judges).filter(old=>old.uid&&!arr.some(j=>j.uid===old.uid)).forEach(old=>roles['roles/'+old.uid]=null);
 try{await db.ref().update({...roles,'cfg/judges':arr.map((j,i)=>({...j,divisionJudgeIndex:i%3})),'cfg/criteria':S.cfg?.criteria||null});render(true);$('#judge-save-msg').className='done';$('#judge-save-msg').textContent='Six judge assignments saved. Each account is assigned to its division.';}
 catch(e){$('#judge-save-msg').textContent='Could not save judge assignments: '+e.message;}
}
async function addCandidateFromForm(){
 if(!isAdmin())return;
 const division=$('#new-candidate-division').value;
 const rawNo=$('#new-candidate-no').value.trim();
 const name=$('#new-candidate-name').value.trim();
 const section=$('#new-candidate-section').value.trim();
 const file=$('#new-candidate-photo').files?.[0]||null;
 const msg=$('#candidate-save-msg'),btn=$('#add-candidate-btn');
 if(!/^\d+$/.test(rawNo)||Number(rawNo)<1){msg.textContent='Enter a valid contestant number.';return;}
 if(!name||!section){msg.textContent='Enter the contestant name and section.';return;}
 if(allCandidates(division).some(p=>Number(p.no)===Number(rawNo))){msg.textContent='That contestant number is already used in this division.';return;}
 if(file&&(file.type!=='image/png'||!file.name.toLowerCase().endsWith('.png')||file.size>5*1024*1024)){msg.textContent='Please choose a PNG image no larger than 5 MB.';return;}
 btn.disabled=true;msg.className='muted';msg.textContent='Saving contestant…';
 const id='c'+Number(rawNo);let photoPath=null;
 try{
  const candidate={id,no:Number(rawNo),name,section,disqualified:false};
  if(file){photoPath=`contestant-photos/${AUTH_USER.uid}/${division}/${id}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;const ref=storage.ref(photoPath);await ref.put(file,{contentType:'image/png'});candidate.photo=await ref.getDownloadURL();candidate.photoPath=photoPath;}
  const updates={};updates[`cfg/${division}/${id}`]=candidate;updates[`cfg/activeCounts/${division}`]=allCandidates(division).filter(p=>!p.disqualified).length+1;updates[`privateSubmissions/${division}`]=null;
  await db.ref().update(updates);
  $('#new-candidate-no').value='';$('#new-candidate-name').value='';$('#new-candidate-section').value='';$('#new-candidate-photo').value='';
  msg.className='done';msg.textContent='Contestant added successfully. Judges in this division must submit updated scoring sheets.';render(true);
 }catch(e){if(photoPath)await storage.ref(photoPath).delete().catch(()=>{});msg.className='err';msg.textContent='Could not add contestant: '+e.message;}
 finally{const b=$('#add-candidate-btn');if(b)b.disabled=false;}
}

async function saveCandidates(){
 const updates={},removedPhotos=[];
 for(const c of ['mr','ms']){
  const lines=$('#admin-'+c).value.split('\n').map(x=>x.trim()).filter(Boolean),arr=[],seen=new Set();
  for(const line of lines){const [n,...nameParts]=line.split('|').map(x=>x.trim());const disqualified=nameParts[nameParts.length-1]==='DISQUALIFIED';if(disqualified)nameParts.pop();const name=nameParts.join(' | ');if(!/^\d+$/.test(n)||!name){$('#candidate-save-msg').textContent='Use number | full name for each candidate.';return;}if(seen.has(n)){ $('#candidate-save-msg').textContent='Candidate numbers must be unique in each division.';return;}seen.add(n);const id='c'+n,old=allCandidates(c).find(p=>p.id===id)||{};arr.push({...old,id,no:Number(n),name,disqualified});}
  allCandidates(c).filter(old=>!arr.some(x=>x.id===old.id)&&old.photoPath).forEach(old=>removedPhotos.push(old.photoPath));updates['cfg/'+c]=arr.length?Object.fromEntries(arr.map(x=>[x.id,x])):null;updates['cfg/activeCounts/'+c]=arr.filter(x=>!x.disqualified).length;
 }
 if(S.cfg?.criteria)updates['cfg/criteria']=S.cfg.criteria;
 const changed=['mr','ms'].filter(c=>JSON.stringify(allCandidates(c))!==JSON.stringify(asList(updates['cfg/'+c])));
 if(changed.length&&!confirm('Changing the candidate roster invalidates complete scoring sheets in: '+changed.map(c=>CATS[c]).join(', ')+'. Those judges will need to submit again. Continue?'))return;
 changed.forEach(c=>updates['privateSubmissions/'+c]=null);
 try{await db.ref().update(updates);await Promise.all(removedPhotos.map(path=>storage.ref(path).delete().catch(()=>{})));render(true);$('#candidate-save-msg').className='done';$('#candidate-save-msg').textContent='Candidate lists saved.';}
 catch(e){$('#candidate-save-msg').textContent='Save failed: '+e.message;}
}
async function replacePhoto(c,id,file){if(!isAdmin()||!file)return;const p=allCandidates(c).find(x=>x.id===id);if(!p)return;if(file.type!=='image/png'||!file.name.toLowerCase().endsWith('.png')||file.size>5*1024*1024){alert('Choose a PNG image up to 5 MB.');return;}try{const path=`contestant-photos/${AUTH_USER.uid}/${c}/${id}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`,ref=storage.ref(path);await ref.put(file,{contentType:file.type});const url=await ref.getDownloadURL();await db.ref(`cfg/${c}/${id}`).update({photo:url,photoPath:path});if(p.photoPath)await storage.ref(p.photoPath).delete().catch(()=>{});render(true);alert('Candidate photo updated.');}catch(e){alert('Photo upload failed: '+e.message);}}
async function reopen(c,uid){if(!isAdmin()||!confirm('Reopen this judge’s entire scoring sheet? They will be able to submit a replacement sheet.'))return;try{await db.ref(`privateSubmissions/${c}/${uid}`).remove();render(true);alert('Submission reopened.');}catch(e){alert('Could not reopen: '+e.message);}}
async function toggleDQ(c,id,value){if(!isAdmin())return;const p=allCandidates(c).find(x=>x.id===id);if(!p)return;if(!confirm(`${value?'Disqualify':'Reinstate'} ${p.name}? This will reopen the division scoring process by clearing all three judge submissions.`))return;try{const map=Object.fromEntries(allCandidates(c).map(x=>[x.id,{...x,disqualified:x.id===id?!!value:!!x.disqualified}]));await db.ref().update({['cfg/'+c]:map,['cfg/activeCounts/'+c]:Object.values(map).filter(x=>!x.disqualified).length,['privateSubmissions/'+c]:null});render(true);}catch(e){alert('Could not update candidate: '+e.message);}}
async function removeCandidate(c,id){if(!isAdmin())return;const p=allCandidates(c).find(x=>x.id===id);if(!p||!confirm(`Permanently remove ${p.name}? This will also clear all three judges’ complete submissions for ${CATS[c]}, which must be resubmitted.`))return;try{const updates={};const remaining=allCandidates(c).filter(x=>x.id!==id);updates[`cfg/${c}`]=Object.fromEntries(remaining.map(x=>[x.id,x]));updates[`cfg/activeCounts/${c}`]=remaining.filter(x=>!x.disqualified).length;updates[`privateSubmissions/${c}`]=null;/* Existing submissions are whole-division sheets; require reopening and resubmission after roster changes. */await db.ref().update(updates);if(p.photoPath)await storage.ref(p.photoPath).delete().catch(()=>{});render(true);alert('Candidate removed. All judges in this division must submit updated complete sheets.');}catch(e){alert('Could not remove candidate: '+e.message);}}
async function setVisibility(value){if(!isAdmin())return;try{await db.ref('show').set(!!value);render(true);}catch(e){alert('Could not update visibility: '+e.message);}}
function addCandidate(c,no,name){return {id:'c'+no,no:Number(no),name};}
