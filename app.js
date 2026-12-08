const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const list=x=>Array.isArray(x)?x.filter(Boolean):Object.values(x||{});
const CATS={mr:'Mr. Career Guidance',ms:'Ms. Career Guidance'};
let S={cfg:null,scores:{},sub:{},show:true,ready:false},D={},tab='mr',msg='',JS={sel:null,fin:null},FL=new Set(),LAST=null;
let activeBoardCat='mr',boardSwapDirection='right',rankHistory={mr:{},ms:{}};

const FIREBASE_CONFIG_OK=!!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && !/PASTE|YOUR_/.test(window.FIREBASE_CONFIG.apiKey) && window.FIREBASE_CONFIG.authDomain && window.FIREBASE_CONFIG.databaseURL && window.FIREBASE_CONFIG.projectId && window.FIREBASE_CONFIG.appId && !/PASTE|YOUR_/.test(window.FIREBASE_CONFIG.appId));
let db=null,auth=null,storage=null,AUTH_USER=null,USER_ROLE=null,USER_JUDGE_INDEX=null;
const MAX_UPLOAD=10*1024*1024, IMAGE_TYPES=['image/png','image/jpeg','image/webp','image/gif'], DOC_TYPES=['application/pdf','image/png','image/jpeg','image/webp','image/gif','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
if(FIREBASE_CONFIG_OK){
  try{
    firebase.initializeApp(window.FIREBASE_CONFIG);
    db=firebase.database();
    auth=firebase.auth();
    storage=firebase.storage();
    auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(e=>console.warn('Could not set persistent sign-in:',e));
    db.ref('.info/connected').on('value',s=>{const o=!!s.val();$('#conn').textContent=o?'Live':'Offline, reconnecting';$('#conn').className=o?'on':''});
    const loaded={cfg:false,scores:false,sub:false,show:false};
    const updatePart=(key,val)=>{const was=S.ready,old=S.sub;S[key]=val;loaded[key]=true;S.ready=Object.values(loaded).every(Boolean);if(S.ready){if(was&&S.cfg)flashNew(old);render();}};
    ['cfg','scores','sub','show'].forEach(key=>db.ref(key).on('value',s=>updatePart(key,key==='show'?s.val()!==false:(s.val()|| (key==='cfg'?null:{}))),e=>{$('#app').innerHTML='<div class="wrap"><h1 class="gold">Database connection error</h1><p class="err">Cannot read '+esc(key)+': '+esc(e.message)+'. Check the published Realtime Database rules.</p></div>'}));
    auth.onAuthStateChanged(async user=>{
      AUTH_USER=user;USER_ROLE=null;USER_JUDGE_INDEX=null;
      if(user){
        try{
          const snap=await db.ref('roles/'+user.uid).once('value');
          const role=snap.val();
          if(role){USER_ROLE=role.role||null;USER_JUDGE_INDEX=role.role==='judge'?Number(role.judgeIndex):null;}
        }catch(e){msg='Could not load account permissions: '+e.message;}
      }
      JS={sel:null,fin:null};if(!msg)msg='';render(true);
    });
  }catch(e){
    console.error('Firebase initialization failed:',e);
    $('#conn').textContent='Connection error';
    $('#app').innerHTML='<div class="wrap"><h1 class="gold">Firebase connection error</h1><p class="err">Firebase could not start. Check firebase-config.js and make sure the Firebase Authentication, Realtime Database, and SDK settings are correct.</p></div>';
  }
}else{
  $('#conn').textContent='Setup required';
  $('#app').innerHTML='<div class="wrap"><h1 class="gold">Firebase setup required</h1><p class="err">This is the live version; demo data is disabled. Complete firebase-config.js with your Firebase Web App configuration, then reload this page.</p></div>';
}
/* Public leaderboard data is read-only for visitors. Judges write only their own assigned score slot. */
addEventListener('hashchange',()=>{msg='';render(true)});
setInterval(()=>{
  activeBoardCat=activeBoardCat==='mr'?'ms':'mr';
  boardSwapDirection=boardSwapDirection==='right'?'left':'right';
  const route=(location.hash||'#/').replace('#/','')||'';
  if(route==='' && S.ready)render(true);
},30000);

const crit=()=>list(S.cfg.criteria), judges=()=>list(S.cfg.judges);
const judgeCrit=j=>crit().map((x,i)=>({...x,_i:i})).filter(x=>Number(x.judgeIndex)===Number(j));
const maxFor=x=>Math.max(0,Number(x.max)||0);
const scorePct=(c,id,j)=>{const s=S.scores[c]?.[id]?.[j]||{},cc=judgeCrit(j),max=cc.reduce((a,x)=>a+maxFor(x),0);return max?cc.reduce((a,x)=>a+(Number(s[x._i])||0),0)/max*100:0};
const byNo=c=>list(S.cfg[c]).filter(p=>!p.disqualified).sort((a,b)=>a.no-b.no);
const allByNo=c=>list(S.cfg[c]).sort((a,b)=>a.no-b.no);
const isSub=(c,id,j)=>!!(S.sub[c]&&S.sub[c][id]&&S.sub[c][id][j]);
function jt(c,id,j){return scorePct(c,id,j)}
function rows(c){return byNo(c).map(p=>{let earned=0,possible=0,n=0;judges().forEach((_,j)=>{if(isSub(c,p.id,j)){n++;const s=S.scores[c]?.[p.id]?.[j]||{};judgeCrit(j).forEach(x=>{earned+=Number(s[x._i])||0;possible+=maxFor(x)})}});return{...p,n,avg:possible?earned/possible*100:0}})}
function ranked(c){const r=rows(c),s=r.filter(x=>x.n).sort((a,b)=>b.avg-a.avg||a.no-b.no);s.forEach((x,i)=>{x.rank=i&&x.avg.toFixed(2)===s[i-1].avg.toFixed(2)?s[i-1].rank:i+1});return s.concat(r.filter(x=>!x.n).sort((a,b)=>a.no-b.no))}
const av=(p,cl='')=>`<span class="av ${cl}">${esc(p.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase())}${p.photo?`<img src="${esc(p.photo)}" alt="" onerror="this.remove()">`:''}</span>`;
function flashNew(old){
  ['mr','ms'].forEach(c=>list(S.cfg[c]).forEach(p=>judges().forEach((jj,j)=>{
    if(isSub(c,p.id,j)&&!(old[c]&&old[c][p.id]&&old[c][p.id][j])){FL.add(c+'|'+p.id);LAST=`${jj.name} just scored No. ${p.no} ${p.name}`}})));
  if(LAST)setTimeout(()=>{FL.clear();LAST=null;const t=$('#toast');if(t)t.remove()},6000);
}

function render(force){
  const routeNow=(location.hash||'#/').replace('#/','')||'';document.body.classList.toggle('leaderboard-page',routeNow==='');
  if(routeNow==='')ensureBackgroundEffects();else removeBackgroundEffects();
  const a=document.activeElement,r=(location.hash||'#/').replace('#/','')||'';
  if(!force&&a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return; // don't wipe what someone is typing
  if(!force&&r==='judge'&&JS.sel&&!JS.fin)return; // never redraw a judge's open score sheet
  ['n0','n1','n2'].forEach((id,i)=>$('#'+id).className=((r===''&&i===0)||(r==='judge'&&i===1)||(r==='admin'&&i===2))?'on':'');
  if(!S.ready)return;
  $('#app').innerHTML=r==='judge'?judgeV():r==='admin'?adminV():boardV();
}

let bgBuilt=false,lastLeaderByCat={mr:null,ms:null};
function ensureBackgroundEffects(){if(bgBuilt)return;bgBuilt=true;const root=document.createElement('div');root.id='leaderboard-effects';root.className='bg-anim';root.setAttribute('aria-hidden','true');root.innerHTML='<div class="spotlight teal"></div><div class="spotlight orange"></div><div class="spotlight red"></div><div class="streaks"></div><div class="embers"></div>';document.body.prepend(root);const streaks=root.querySelector('.streaks');for(let i=0;i<7;i++){const x=document.createElement('i');x.className='streak';x.style.setProperty('--delay',`${-i*1.17}s`);x.style.setProperty('--duration',`${6+(i%5)}s`);x.style.setProperty('--left',`${(i*17)%100}%`);streaks.append(x)}const n=matchMedia('(max-width: 599px)').matches?12:24,embers=root.querySelector('.embers');for(let i=0;i<n;i++){const x=document.createElement('i');x.className='ember';x.style.setProperty('--size',`${2+(i%3)}px`);x.style.setProperty('--left',`${(i*37.7)%100}%`);x.style.setProperty('--duration',`${10+(i%11)}s`);x.style.setProperty('--delay',`${-(i%17)}s`);x.style.setProperty('--drift',`${(i%2?1:-1)*(12+(i%30))}px`);x.classList.add(i%3?'gold':'red');embers.append(x)}if(!window.__leaderVisibility){document.addEventListener('visibilitychange',()=>document.body.classList.toggle('tab-hidden',document.hidden));window.__leaderVisibility=true}}
function removeBackgroundEffects(){document.getElementById('leaderboard-effects')?.remove();bgBuilt=false}
function confettiBurst(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const host=document.querySelector('.lead');if(!host)return;for(let i=0;i<16;i++){const x=document.createElement('i');x.className='winner-confetti';const a=(i/16)*Math.PI*2,d=55+(i%4)*18;x.style.setProperty('--dx',`${Math.cos(a)*d}px`);x.style.setProperty('--dy',`${Math.sin(a)*d+90}px`);x.style.setProperty('--delay',`${(i%4)*.025}s`);host.append(x);setTimeout(()=>x.remove(),1800)}}
/* ---------- Public leaderboard ---------- */
function boardV(){
  if(!S.cfg)return '<h1 class="gold">Leaderboard</h1><p class="muted">Setup is not finished. Open the Admin page to set it up.</p>';
  const J=judges().length;let got=0,tot=0;
  ['mr','ms'].forEach(c=>byNo(c).forEach(p=>judges().forEach((_,j)=>{tot++;if(isSub(c,p.id,j))got++})));
  const scoreBar=x=>S.show&&x.n?`<span class="score-meter" role="img" aria-label="Score ${x.avg.toFixed(2)} percent"><span class="score-fill" style="width:${Math.max(0,Math.min(100,x.avg))}%"></span></span>`:'';
  const row=(x,c,oldRanks)=>{
    const old=oldRanks[x.id],movement=S.show&&old&&x.rank&&old!==x.rank?(x.rank<old?' rank-up':' rank-down'):'';
    return `<li class="row${FL.has(c+'|'+x.id)?' flash':''}${movement}"><span class="rk">${S.show?(x.n?x.rank:'-'):x.no}</span>${av(x)}<span class="nm">${esc(x.name)}<small>No. ${x.no}, ${x.n} of ${J} judges scored</small>${scoreBar(x)}<span class="chips">${judges().map((jj,j)=>isSub(c,x.id,j)?`<span class="jc on" title="${esc(jj.name)}">J${j+1}${S.show?' '+jt(c,x.id,j).toFixed(1):''}</span>`:`<span class="jc" title="${esc(jj.name)}">J${j+1}</span>`).join('')}</span></span><span class="sc">${S.show?(x.n?x.avg.toFixed(2):'-'):(x.n===J?'Done':'')}</span></li>`;
  };
  const cols=['mr','ms'].map(c=>{
    const r=S.show?ranked(c):rows(c).sort((a,b)=>a.no-b.no),lead=S.show&&r[0]&&r[0].n?r[0]:null;
    const oldRanks=rankHistory[c];if(c===activeBoardCat&&lead){const key=lead.id;if(lastLeaderByCat[c]&&lastLeaderByCat[c]!==key)confettiBurst();lastLeaderByCat[c]=key;}
    const leadOld=lead&&oldRanks[lead.id];
    const leadMovement=lead&&leadOld&&lead.rank!==leadOld?(lead.rank<leadOld?' rank-up':' rank-down'):'';
    const html=`<section class="cat ${c}${activeBoardCat===c?' active':''} swap-${boardSwapDirection}"><h2 class="sash">${CATS[c]}</h2>
      ${lead?`<div class="lead${FL.has(c+'|'+lead.id)?' flash':''}${leadMovement}"><svg class="crown" viewBox="0 0 32 32" fill="#e6c36a" aria-hidden="true"><path d="M3 24 1.5 9l7 6L16 5l7.5 10 7-6L29 24z"/></svg>${av(lead)}<div><div class="ln">${esc(lead.name)}</div><div class="lm">No. ${lead.no}, ${lead.n} of ${J} judges scored</div>${scoreBar(lead)}</div><div class="big">${lead.avg.toFixed(2)}<small>%</small></div></div>`:''}
      <div class="board-head"><span>RANK</span><span></span><span>CONTESTANT</span><span>SCORE</span></div><ol class="tbl">${r.slice(lead?1:0).map(x=>row(x,c,oldRanks)).join('')||'<li class="muted">No active contestants yet.</li>'}</ol>${allByNo(c).some(p=>p.disqualified)?`<div style="margin-top:18px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)"><div class="muted" style="font-size:12px;letter-spacing:.08em">DISQUALIFIED</div>${allByNo(c).filter(p=>p.disqualified).map(p=>`<div class="row disqualified" style="grid-template-columns:32px 42px minmax(0,1fr)">${av(p)}<span class="nm">${esc(p.name)}<small>No. ${p.no}</small><span class="dq-label">DISQUALIFIED</span></span></div>`).join('')}</div>`:''}</section>`;
    rankHistory[c]=Object.fromEntries(r.filter(x=>x.n&&x.rank).map(x=>[x.id,x.rank]));
    return html;
  }).join('');
  const liveState=!S.show?'SCORES HIDDEN':got===tot?'FINAL RESULTS':'LIVE · PROVISIONAL RANKINGS';
  const liveNote=!S.show?'The administrator has hidden live scores and rankings.':got===tot?'All judges have submitted. These are the completed rankings.':'Rankings update automatically after every judge submission. Only submitted scores are included; contestants with no submitted scores remain unranked until their first score arrives.';
  return `<div class="hero"><svg viewBox="0 0 32 32" fill="#e6c36a" aria-hidden="true"><path d="M3 24 1.5 9l7 6L16 5l7.5 10 7-6L29 24z"/><rect x="3" y="26" width="26" height="3" rx="1"/></svg><h1 class="gold">Mr. and Ms. Career Guidance Search</h1><p>Live standings. A contestant's scores appear here the moment a judge submits them.</p>
    <div class="stat"><b>${got} of ${tot}</b> judge scores in${S.show?'':' (scores hidden for now)'}</div><div class="live-ranking-state ${S.show?'visible':''}"><span class="live-dot"></span>${liveState}</div><p class="live-ranking-note">${liveNote}</p></div>
    <div class="cols rotating-board">${cols}</div>${LAST?`<div class="toast" id="toast" role="status">${esc(LAST)}</div>`:''}`;
}

/* ---------- Judge ---------- */
function judgeV(){
  if(!AUTH_USER)return `<div class="wrap"><h1 class="gold">Judge sign in</h1><div class="card"><label for="login-email">Email address</label><input id="login-email" type="email" autocomplete="username"><label for="login-password">Password</label><input id="login-password" type="password" autocomplete="current-password"><button onclick="signIn('judge')">Sign in</button><div class="err">${esc(msg)}</div></div></div>`;
  if(USER_ROLE!=='judge'||!Number.isInteger(USER_JUDGE_INDEX)||!judges()[USER_JUDGE_INDEX])return `<div class="wrap"><h1 class="gold">Judge access</h1><p class="err">This account is not assigned to a judge. Contact the administrator.</p><button class="ghost" onclick="signOut()">Sign out</button></div>`;
  if(!S.cfg)return '<h1 class="gold">Judge</h1><p class="muted">The administrator has not finished setup.</p>';
  const j=USER_JUDGE_INDEX,head=`<div class="jh"><div><div class="muted">Signed in as</div><h1 class="gold">${esc(judges()[j].name)}</h1></div><button class="ghost" onclick="jOut()" style="margin:0">Sign out</button></div>`;
  return head+(JS.fin?finV(j):JS.sel?scoreV(j):listV(j));
}
function listV(j){
  const ps=byNo(tab);
  return `<div class="tabs">${['mr','ms'].map(c=>`<button class="${tab===c?'on':''} ${c}" style="--a:var(--${c})" onclick="tab='${c}';render(true)">${CATS[c]} (${byNo(c).filter(p=>isSub(c,p.id,j)).length}/${byNo(c).length} scored)</button>`).join('')}</div>
  <p class="muted">Select a contestant to score. Your assigned criteria: ${judgeCrit(j).map(x=>esc(x.name)).join(', ')||'None configured'}.</p>
  <div class="pgrid ${tab}">${ps.map(p=>{const sub=isSub(tab,p.id,j);return `<button class="pc${sub?' sub':''}" onclick="pick('${tab}','${p.id}')">${av(p)}<b>No. ${p.no}</b><span class="pn">${esc(p.name)}</span><span class="pill">${sub?'Scored '+jt(tab,p.id,j).toFixed(2):'Tap to score'}</span></button>`}).join('')||'<p class="muted">No contestants in this category yet.</p>'}</div>`;
}
function scoreV(j){
  const{c,id}=JS.sel,p=list(S.cfg[c]).find(x=>x.id===id);if(!p){JS.sel=null;return listV(j)}
  const sub=isSub(c,id,j),sv=(S.scores[c]&&S.scores[c][id]&&S.scores[c][id][j])||{},cc=judgeCrit(j);
  const cur=x=>D[`${c}|${id}|${x._i}`]??sv[x._i]??'';
  const max=cc.reduce((a,x)=>a+maxFor(x),0),earned=cc.reduce((a,x)=>a+(Number(cur(x))||0),0);
  return `<div class="sheet ${c}"><button class="ghost" onclick="back()" style="margin:0">Back to contestants</button>
  <div class="who">${av(p,'lg')}<div><div class="muted">${CATS[c]}</div><h2>No. ${p.no} ${esc(p.name)}</h2>${sub?'<span class="done">Submitted and locked</span>':''}</div></div>
  <div class="card">${cc.map(x=>{const k=`${c}|${id}|${x._i}`;return `<div class="crit"><label for="i-${k}" style="margin:0;color:var(--ink)">${esc(x.name)} <span class="muted">(maximum: ${maxFor(x)})</span></label><input id="i-${k}" type="number" min="0" max="${maxFor(x)}" step="0.01" inputmode="decimal" value="${esc(cur(x))}" ${sub?'disabled':''} oninput="D['${k}']=this.value;pv('${c}','${id}',${j})"></div>`}).join('')}
  <div class="tot">Your total <span id="t-${c}-${id}">${earned.toFixed(2)}</span> <small>out of ${max}</small></div><div class="muted">${max?((earned/max)*100).toFixed(2):'0.00'}%</div></div>
  ${sub?`<button onclick="nextC('${c}','${id}')">Next candidate</button>`:`<button id="sb" onclick="jSubmit('${c}','${id}')">Submit score</button>`}<div class="err" id="e-${c}-${id}"></div>
  <p class="muted">Enter a score from 0 up to each criterion's configured maximum. After submission, your score is locked.</p></div>`;
}
function finV(j){
  const{c,id,t}=JS.fin,p=list(S.cfg[c]).find(x=>x.id===id)||{name:''},n=nextOf(c,id,j);
  return `<div class="sheet fin ${c}"><div class="seal" aria-hidden="true">&#10003;</div><h2 class="gold">Score submitted</h2>
  <p>You gave ${esc(p.name)} <b>${t.toFixed(2)}</b>. It is now on the leaderboard.</p>
  ${n?`<button onclick="nextC('${c}','${id}')">Next candidate</button>`:`<p class="muted">You have scored every ${CATS[c]} contestant.</p>`}<button class="ghost" onclick="back()">All contestants</button></div>`;
}
function nextOf(c,id,j){const ps=byNo(c),i=ps.findIndex(x=>x.id===id);return ps.slice(i+1).concat(ps.slice(0,i)).find(x=>!isSub(c,x.id,j))}
function pick(c,id){tab=c;JS={sel:{c,id},fin:null};render(true);scrollTo(0,0)}
function back(){JS={sel:null,fin:null};render(true);scrollTo(0,0)}
function nextC(c,id){const n=nextOf(c,id,USER_JUDGE_INDEX);JS={sel:n?{c,id:n.id}:null,fin:null};render(true);scrollTo(0,0)}
function vals(c,id,j){return judgeCrit(j).map(x=>{const e=document.getElementById(`i-${c}|${id}|${x._i}`);return e?e.value:''})}
function pv(c,id,j){const v=vals(c,id,j);$(`#t-${c}-${id}`).textContent=v.reduce((a,x)=>a+(Number(x)||0),0).toFixed(2)}
async function signIn(expectedRole){if(!auth){msg='Firebase is not configured. Complete firebase-config.js first.';render(true);return;}const email=$('#login-email')?.value.trim(),password=$('#login-password')?.value;if(!email||!password){msg='Enter your email and password.';render(true);return;}try{await auth.signInWithEmailAndPassword(email,password);const u=auth.currentUser;const snap=await db.ref('roles/'+u.uid).once('value');const role=snap.val();if(!role||role.role!==expectedRole){await auth.signOut();msg='This account does not have '+expectedRole+' access. Ask the administrator to check its role assignment.';render(true);return;}USER_ROLE=role.role;USER_JUDGE_INDEX=role.role==='judge'?Number(role.judgeIndex):null;msg='';JS={sel:null,fin:null};render(true);}catch(e){msg=e.code==='auth/invalid-credential'?'Email or password is incorrect.':e.message;render(true);}}
async function signOut(){if(auth)await auth.signOut();AUTH_USER=null;USER_ROLE=null;USER_JUDGE_INDEX=null;JS={sel:null,fin:null};render(true);}
function jLogin(){signIn('judge')}
function jOut(){signOut()}
function jSubmit(c,id){
  if(!AUTH_USER||USER_ROLE!=='judge'||!Number.isInteger(USER_JUDGE_INDEX)){msg='Please sign in with an assigned judge account.';render(true);return;}
  const j=USER_JUDGE_INDEX,cc=judgeCrit(j),v=vals(c,id,j),e=$(`#e-${c}-${id}`),b=$('#sb');
  if(!cc.length){e.textContent='No criteria are assigned to this judge. Ask the administrator to configure criteria.';return}
  if(v.some((x,i)=>x===''||isNaN(+x)||+x<0||+x>maxFor(cc[i]))){e.textContent='Enter a valid score from 0 up to the maximum shown for every criterion.';return}
  if(!confirm('Submit this score? It will be locked.'))return;
  const o={};v.forEach((x,i)=>o[cc[i]._i]=+x);const mx=cc.reduce((a,x)=>a+maxFor(x),0),t=mx?v.reduce((a,x)=>a+(+x),0)/mx*100:0;
  e.textContent='';b.disabled=true;b.textContent='Submitting';
  db.ref().update({[`scores/${c}/${id}/${j}`]:o,[`sub/${c}/${id}/${j}`]:true}).then(()=>{v.forEach((_,i)=>delete D[`${c}|${id}|${cc[i]._i}`]);JS={sel:{c,id},fin:{c,id,t}};render(true);scrollTo(0,0)}).catch(er=>{b.disabled=false;b.textContent='Submit score';e.textContent='Not saved: '+er.message});
}

/* ---------- Admin ---------- */
function adminV(){
  if(!AUTH_USER)return `<div class="wrap"><h1 class="gold">Administrator sign in</h1><div class="card"><label for="login-email">Email address</label><input id="login-email" type="email" autocomplete="username"><label for="login-password">Password</label><input id="login-password" type="password" autocomplete="current-password"><button onclick="adminLogin()">Sign in</button><div class="err">${esc(msg)}</div></div></div>`;
  if(USER_ROLE!=='admin')return `<div class="wrap"><h1 class="gold">Administrator access</h1><p class="err">This account is not assigned administrator permissions.</p><button class="ghost" onclick="signOut()">Sign out</button></div>`;
  if(!S.cfg)return `<div class="wrap"><h1 class="gold">First-time setup</h1><div class="card"><p class="muted">Create the initial leaderboard settings.</p><button onclick="firstSetup()">Create default setup</button><div class="err">${esc(msg)}</div></div></div>`;
  const cl=c=>allByNo(c).map(p=>`${p.no} | ${p.name}`).join('\n');
  const cr=crit().map((x,i)=>`${Number.isInteger(Number(x.judgeIndex))?Number(x.judgeIndex)+1:(i<2?1:i+1)} | ${x.name} | ${maxFor(x)||100}`).join('\n');
  return `<h1 class="gold">Admin</h1>
  <div class="card live-control-card"><div class="live-control-heading"><div><h3>Live scores and provisional rankings</h3><p class="muted">Choose whether the public leaderboard can display scores and rankings immediately after each judge submits. It does not wait for all four judges. Contestants with partial submissions are ranked using the scores received so far; their positions may change as more judges submit.</p></div><span class="live-control-pill ${S.show?'enabled':'disabled'}">${S.show?'LIVE DISPLAY ON':'DISPLAY HIDDEN'}</span></div><div class="live-control-actions"><button onclick="db.ref('show').set(${!S.show})">${S.show?'Hide live scores and rankings':'Show live scores and provisional rankings'}</button><span class="muted">Current setting: ${S.show?'Public can see live scores and provisional rankings.':'Public cannot see score totals or rankings.'}</span></div></div>
  <div class="grid"><div class="card"><h3>Mr. contestants</h3><label for="a-mr">One per line: number | name</label><textarea id="a-mr">${esc(cl('mr'))}</textarea></div>
  <div class="card"><h3>Ms. contestants</h3><label for="a-ms">One per line: number | name</label><textarea id="a-ms">${esc(cl('ms'))}</textarea></div>
  <div class="card"><h3>Scoring criteria and maximum points</h3><p class="muted">One per line: judge number | criterion name | maximum points. Judge 1 must have two criteria; Judges 2, 3, and 4 must each have one. Each criterion can have its own maximum.</p><textarea id="a-cr">${esc(cr)}</textarea></div>
  <div class="card"><h3>Judges</h3><label for="a-jd">Judge display names, one per line (match Firebase account order)</label><textarea id="a-jd">${esc(judges().map(x=>x.name).join('\n'))}</textarea></div></div>
  <div class="card" style="margin-top:18px"><h3>Quick add contestant</h3><div class="grid"><div><label for="new-cat">Category</label><select id="new-cat"><option value="mr">Mr. Career Guidance</option><option value="ms">Ms. Career Guidance</option></select></div><div><label for="new-no">Contestant number</label><input id="new-no" type="number" min="1"></div><div><label for="new-name">Full name</label><input id="new-name" placeholder="Contestant name"></div><div><label for="new-photo">Profile photo (PNG/JPG/WEBP/GIF, max 5 MB)</label><input id="new-photo" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></div><div><label for="new-doc">Document attachment (PDF, image, DOC/DOCX/TXT, max 10 MB; optional)</label><input id="new-doc" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.txt"></div></div><button onclick="addContestant()">Add contestant</button><span class="err" id="add-err"></span></div>
  <div class="card"><h3>Contestant management</h3><p class="muted">Disqualify temporarily or permanently remove a contestant and their scores. Permanent removal cannot be undone.</p>
    ${['mr','ms'].map(c=>`<h3 style="margin-top:18px">${CATS[c]}</h3>${allByNo(c).map(p=>`<div class="admin-person ${p.disqualified?'disqualified':''}">${av(p)}<div class="person-info"><b>No. ${p.no} · ${esc(p.name)}</b><div class="${p.disqualified?'status-dq':'status-active'}">${p.disqualified?'DISQUALIFIED':'ACTIVE'}</div>${p.photo?'<small>Profile photo uploaded</small>':''}${p.attachmentName?`<small>Attachment: ${esc(p.attachmentName)}</small>`:''}<div class="person-actions"><label class="muted">Replace photo <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onchange="replaceContestantPhoto('${c}','${p.id}',this.files[0])"></label><label class="muted">Upload document <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.txt" onchange="uploadContestantDocument('${c}','${p.id}',this.files[0])"></label>${p.attachmentUrl?`<a href="${esc(p.attachmentUrl)}" target="_blank" rel="noopener">View attachment</a>`:''}</div></div><div class="person-actions">${p.disqualified?`<button class="ghost" onclick="reinstateContestant('${c}','${p.id}')">Reinstate</button>`:`<button class="ghost danger" onclick="disqualifyContestant('${c}','${p.id}')">Disqualify</button>`}<button class="ghost danger" onclick="deleteContestant('${c}','${p.id}')">Remove permanently</button></div></div>`).join('')||'<p class="muted">No contestants added.</p>'}`).join('')}</div>
  <button onclick="saveSetup()">Save setup</button><span class="err" id="a-err"></span>
  <div class="card" style="margin-top:20px"><h3>Submission status and unlock</h3>${['mr','ms'].map(c=>`<table><tr><th>${CATS[c]}</th>${judges().map(j=>`<th>${esc(j.name)}</th>`).join('')}</tr>${byNo(c).map(p=>`<tr><td>${p.no} ${esc(p.name)}</td>${judges().map((_,j)=>`<td>${isSub(c,p.id,j)?`<button class="ghost" style="margin:0;padding:4px 12px" onclick="unlock('${c}','${p.id}',${j})">Unlock</button>`:'Waiting'}</td>`).join('')}</tr>`).join('')}</table>`).join('<br>')}</div>
  <button class="ghost" onclick="resetScores()">Delete all scores</button><button class="ghost" onclick="signOut()">Sign out</button>`;
}
function firstSetup(){if(!AUTH_USER||USER_ROLE!=='admin')return;db.ref('cfg').set({criteria:[{name:'Career Attire',max:50,judgeIndex:0},{name:'Talent',max:50,judgeIndex:0},{name:'Poise and Projection',max:100,judgeIndex:1},{name:'Career Awareness',max:100,judgeIndex:2},{name:'Question and Answer',max:100,judgeIndex:3}],judges:[1,2,3,4].map(n=>({name:'Judge '+n})),mr:[],ms:[]}).then(()=>{msg='Default setup created. Add contestants and update judge display names.';render(true)}).catch(e=>{msg=e.message;render(true)});}
function adminLogin(){signIn('admin')}
const lines=t=>t.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>l.split('|').map(x=>x.trim()));
function saveSetup(){
  if(!AUTH_USER||USER_ROLE!=='admin')return;
  const e=$('#a-err');
  try{
    const cont=c=>lines($('#a-'+c).value).map(([n,name])=>{if(!/^\d+$/.test(n)||!name)throw Error('Contestants need a number and name, like: 1 | Juan Dela Cruz');const id='c'+n,old=list(S.cfg[c]).find(p=>p.id===id),o={...(old||{}),id,no:+n,name};return o});
    const cr=lines($('#a-cr').value).map(([jn,name,mx])=>{const judgeIndex=Number(jn)-1,max=Number(mx);if(!Number.isInteger(judgeIndex)||judgeIndex<0||judgeIndex>3||!name||!Number.isFinite(max)||max<=0)throw Error('Criteria format: judge number | criterion name | maximum points. Maximum must be greater than zero.');return{name,max,judgeIndex}});
    const counts=[0,0,0,0];cr.forEach(x=>counts[x.judgeIndex]++);if(counts[0]!==2||counts.slice(1).some(x=>x!==1))throw Error('Assign exactly two criteria to Judge 1 and exactly one criterion each to Judges 2, 3, and 4.');
    const jd=$('#a-jd').value.split('\n').map(x=>x.trim()).filter(Boolean).map(name=>({name}));if(jd.length!==4)throw Error('Enter exactly four judge display names in Firebase account order.');
    const mr=cont('mr'),ms=cont('ms');if(new Set(mr.map(x=>x.id)).size!==mr.length||new Set(ms.map(x=>x.id)).size!==ms.length)throw Error('Contestant numbers must be unique within each category.');
    db.ref('cfg').update({mr:mr.length?mr:null,ms:ms.length?ms:null,criteria:cr,judges:jd}).then(()=>{e.className='done';e.textContent='Saved.'}).catch(x=>{e.className='err';e.textContent=x.message});
  }catch(x){e.className='err';e.textContent=x.message}
}
async function addContestant(){
  if(!AUTH_USER||USER_ROLE!=='admin')return;
  const c=$('#new-cat').value,n=Number($('#new-no').value),name=$('#new-name').value.trim(),photoFile=$('#new-photo').files[0],docFile=$('#new-doc').files[0],e=$('#add-err');e.className='err';e.textContent='';
  if(!Number.isInteger(n)||n<1||!name){e.textContent='Enter a valid contestant number and full name.';return}if(allByNo(c).some(p=>+p.no===n)){e.textContent='That contestant number is already in use.';return}
  const id='c'+n,p={id,no:n,name};try{if(photoFile){const up=await uploadFile(photoFile,`contestant-photos/${AUTH_USER.uid}/${c}/${id}`,'image');p.photo=up.url;p.photoPath=up.path}if(docFile){const up=await uploadFile(docFile,`contestant-documents/${AUTH_USER.uid}/${c}/${id}`,'document');p.attachmentUrl=up.url;p.attachmentPath=up.path;p.attachmentName=docFile.name}await db.ref(`cfg/${c}/${Object.keys(S.cfg[c]||{}).length}`).set(p);$('#new-no').value='';$('#new-name').value='';$('#new-photo').value='';$('#new-doc').value='';e.className='done';e.textContent='Contestant added.'}catch(er){e.textContent='Could not add contestant: '+er.message}
}
async function uploadFile(file,folder,kind){if(!storage)throw Error('Firebase Storage is not initialized.');if(!file)throw Error('Choose a file first.');const allowed=kind==='image'?IMAGE_TYPES:DOC_TYPES,limit=kind==='image'?5*1024*1024:MAX_UPLOAD;if(!allowed.includes(file.type))throw Error(kind==='image'?'Use PNG, JPG, WEBP, or GIF for profile photos.':'Unsupported document type. Use PDF, image, DOC, DOCX, or TXT.');if(file.size>limit)throw Error(`File is too large. Maximum size is ${Math.round(limit/1024/1024)} MB.`);const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_'),path=`${folder}/${Date.now()}_${safe}`,ref=storage.ref(path);await ref.put(file,{contentType:file.type});return{url:await ref.getDownloadURL(),path};}
async function replaceContestantPhoto(c,id,file){if(!AUTH_USER||USER_ROLE!=='admin'||!file)return;try{const p=list(S.cfg[c]).find(x=>x.id===id);if(!p)return;const up=await uploadFile(file,`contestant-photos/${AUTH_USER.uid}/${c}/${id}`,'image');const key=Object.keys(S.cfg[c]||{}).find(k=>S.cfg[c][k]?.id===id);await db.ref(`cfg/${c}/${key}`).update({photo:up.url,photoPath:up.path});if(p.photoPath)await storage.ref(p.photoPath).delete().catch(()=>{});msg='Profile photo updated.';render(true)}catch(e){alert('Photo upload failed: '+e.message)}}
async function uploadContestantDocument(c,id,file){if(!AUTH_USER||USER_ROLE!=='admin'||!file)return;try{const p=list(S.cfg[c]).find(x=>x.id===id);if(!p)return;const up=await uploadFile(file,`contestant-documents/${AUTH_USER.uid}/${c}/${id}`,'document');const key=Object.keys(S.cfg[c]||{}).find(k=>S.cfg[c][k]?.id===id);await db.ref(`cfg/${c}/${key}`).update({attachmentUrl:up.url,attachmentPath:up.path,attachmentName:file.name});if(p.attachmentPath)await storage.ref(p.attachmentPath).delete().catch(()=>{});alert('Document uploaded.')}catch(e){alert('Document upload failed: '+e.message)}}
async function deleteContestant(c,id){if(!AUTH_USER||USER_ROLE!=='admin')return;const p=list(S.cfg[c]).find(x=>x.id===id);if(!p)return;if(!confirm(`Permanently remove ${p.name}, including all of their scores and submissions?`))return;if(!confirm('This cannot be undone. Continue?'))return;try{const key=Object.keys(S.cfg[c]||{}).find(k=>S.cfg[c][k]?.id===id);const updates={};updates[`cfg/${c}/${key}`]=null;updates[`scores/${c}/${id}`]=null;updates[`sub/${c}/${id}`]=null;await db.ref().update(updates);for(const path of [p.photoPath,p.attachmentPath])if(path)await storage.ref(path).delete().catch(()=>{});msg=`${p.name} was permanently removed.`;render(true)}catch(e){alert('Could not remove contestant: '+e.message)}}
function disqualifyContestant(c,id){
  if(!AUTH_USER||USER_ROLE!=='admin')return;
  const p=list(S.cfg[c]).find(x=>x.id===id);if(!p||!confirm(`Disqualify ${p.name}? They will be removed from judging and active rankings, but their scores will be preserved.`))return;
  const key=Object.keys(S.cfg[c]||{}).find(k=>S.cfg[c][k]&&S.cfg[c][k].id===id);if(key!==undefined)db.ref(`cfg/${c}/${key}/disqualified`).set(true);
}
function reinstateContestant(c,id){
  if(!AUTH_USER||USER_ROLE!=='admin')return;
  const key=Object.keys(S.cfg[c]||{}).find(k=>S.cfg[c][k]&&S.cfg[c][k].id===id);if(key!==undefined)db.ref(`cfg/${c}/${key}/disqualified`).remove();
}
function unlock(c,id,j){if(!AUTH_USER||USER_ROLE!=='admin')return;db.ref(`sub/${c}/${id}/${j}`).remove()}
function resetScores(){if(!AUTH_USER||USER_ROLE!=='admin')return;if(confirm('Delete ALL scores? This cannot be undone.')&&confirm('Really delete every score?'))db.ref().update({scores:null,sub:null})}
