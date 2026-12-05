const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const list=x=>Array.isArray(x)?x.filter(Boolean):Object.values(x||{});
const CATS={mr:'Mr. Career Guidance',ms:'Ms. Career Guidance'};
let S={cfg:null,scores:{},sub:{},show:true,ready:false},D={},tab='mr',msg='',JS={sel:null,fin:null},FL=new Set(),LAST=null;
let activeBoardCat='mr',boardSwapDirection='right',rankHistory={mr:{},ms:{}};

const DEMO=!window.FIREBASE_CONFIG||/PASTE/.test(window.FIREBASE_CONFIG.apiKey);
function SAMPLE(){
  const r=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
  const nm={mr:['Aldrin Cabahug','Jericho Tumulak','Marco Paler','Dave Lumapas','Kian Dorado','Ramil Ongcoy'],ms:['Althea Montecillo','Janelle Bacalso','Mikaela Dagohoy','Trisha Lagunay','Corinne Abejuela','Nadine Sarsonas']};
  const T={show:true,scores:{},sub:{},cfg:{criteria:[{name:'Career Attire',w:20},{name:'Talent',w:20},{name:'Poise and Projection',w:20},{name:'Career Awareness',w:20},{name:'Question and Answer',w:20}],judges:[1,2,3,4].map(n=>({name:'Judge '+n})),mr:[],ms:[]}};
  ['mr','ms'].forEach((c,ci)=>nm[c].forEach((name,i)=>{
    const no=i+1,id='c'+no;T.cfg[c].push({id,no,name});
    for(let j=0;j<4;j++){
      if(!(i<2||(i===2&&j<2)))continue;
      const base=80+r(no*7+ci*50)*12,o={};
      for(let k=0;k<5;k++)o[k]=Math.round(Math.min(99,Math.max(70,base+(r(no*31+j*11+k+ci*90)-.5)*10))*10)/10;
      ((T.scores[c]=T.scores[c]||{})[id]=T.scores[c][id]||{})[j]=o;((T.sub[c]=T.sub[c]||{})[id]=T.sub[c][id]||{})[j]=true;
    }}));
  return T;
}
function demoDB(){
  const T=SAMPLE();let L=[];
  const put=(p,v)=>{const k=p.split('/').filter(Boolean);if(!k.length)return;let o=T;for(let i=0;i<k.length-1;i++){if(o[k[i]]==null||typeof o[k[i]]!=='object')o[k[i]]={};o=o[k[i]]}if(v==null)delete o[k[k.length-1]];else o[k[k.length-1]]=v};
  const fire=()=>setTimeout(()=>{const s={val:()=>JSON.parse(JSON.stringify(T))};L.forEach(f=>f(s))},0);
  return{ref:(p='')=>({
    on:(e,cb)=>{if(p==='.info/connected')cb({val:()=>true});else{L.push(cb);fire()}},
    set:v=>{put(p,v);fire();return Promise.resolve()},
    remove:()=>{put(p,null);fire();return Promise.resolve()},
    update:v=>{Object.keys(v).forEach(k=>put(p?p+'/'+k:k,v[k]));fire();return Promise.resolve()}
  })};
}
let db,auth=null,AUTH_USER=null,USER_ROLE=null,USER_JUDGE_INDEX=null;
if(DEMO){db=demoDB();}
else{
  firebase.initializeApp(window.FIREBASE_CONFIG);
  db=firebase.database();
  auth=firebase.auth();
}
if(!DEMO){
  db.ref('.info/connected').on('value',s=>{const o=!!s.val();$('#conn').textContent=o?'Live':'Offline, reconnecting';$('#conn').className=o?'on':''});
  const loaded={cfg:false,scores:false,sub:false,show:false};
  const updatePart=(key,val)=>{const was=S.ready,old=S.sub;S[key]=val;loaded[key]=true;S.ready=Object.values(loaded).every(Boolean);if(S.ready){if(was&&S.cfg)flashNew(old);render();}};
  ['cfg','scores','sub','show'].forEach(key=>db.ref(key).on('value',s=>updatePart(key,key==='show'?s.val()!==false:(s.val()|| (key==='cfg'?null:{}))),e=>{$('#app').innerHTML='<p class="err">Cannot read '+esc(key)+': '+esc(e.message)+'. Check your Firebase database rules.</p>'}));
  auth.onAuthStateChanged(async user=>{
    AUTH_USER=user;USER_ROLE=null;USER_JUDGE_INDEX=null;
    if(user){
      try{
        const snap=await db.ref('roles/'+user.uid).once('value');
        const role=snap.val();
        if(role){USER_ROLE=role.role||null;USER_JUDGE_INDEX=role.role==='judge'?Number(role.judgeIndex):null;}
      }catch(e){msg='Could not load account permissions: '+e.message;}
    }
    JS={sel:null,fin:null};msg='';render(true);
  });
}else{
  db.ref('.info/connected').on('value',s=>{const o=!!s.val();$('#conn').textContent=o?'Demo':'Offline';$('#conn').className=o?'on':''});
  db.ref('/').on('value',s=>{const v=s.val()||{},was=S.ready,old=S.sub;S.cfg=v.cfg||null;S.scores=v.scores||{};S.sub=v.sub||{};S.show=v.show!==false;S.ready=true;if(was&&S.cfg)flashNew(old);render()},e=>{$('#app').innerHTML='<p class="err">Demo database error: '+esc(e.message)+'</p>'});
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
const byNo=c=>list(S.cfg[c]).filter(p=>!p.disqualified).sort((a,b)=>a.no-b.no);
const allByNo=c=>list(S.cfg[c]).sort((a,b)=>a.no-b.no);
const isSub=(c,id,j)=>!!(S.sub[c]&&S.sub[c][id]&&S.sub[c][id][j]);
function jt(c,id,j){const s=S.scores[c]&&S.scores[c][id]&&S.scores[c][id][j];return s?crit().reduce((a,x,i)=>a+(+s[i]||0)*x.w/100,0):0}
function rows(c){return byNo(c).map(p=>{const t=judges().map((_,j)=>isSub(c,p.id,j)?jt(c,p.id,j):null).filter(v=>v!==null);return{...p,n:t.length,avg:t.length?t.reduce((a,b)=>a+b,0)/t.length:0}})}
function ranked(c){const r=rows(c),s=r.filter(x=>x.n).sort((a,b)=>b.avg-a.avg||a.no-b.no);s.forEach((x,i)=>{x.rank=i&&x.avg.toFixed(2)===s[i-1].avg.toFixed(2)?s[i-1].rank:i+1});return s.concat(r.filter(x=>!x.n).sort((a,b)=>a.no-b.no))}
const av=(p,cl='')=>`<span class="av ${cl}">${esc(p.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase())}${p.photo?`<img src="${esc(p.photo)}" alt="" onerror="this.remove()">`:''}</span>`;
function flashNew(old){
  ['mr','ms'].forEach(c=>list(S.cfg[c]).forEach(p=>judges().forEach((jj,j)=>{
    if(isSub(c,p.id,j)&&!(old[c]&&old[c][p.id]&&old[c][p.id][j])){FL.add(c+'|'+p.id);LAST=`${jj.name} just scored No. ${p.no} ${p.name}`}})));
  if(LAST)setTimeout(()=>{FL.clear();LAST=null;const t=$('#toast');if(t)t.remove()},6000);
}

function render(force){
  const a=document.activeElement,r=(location.hash||'#/').replace('#/','')||'';
  if(!force&&a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return; // don't wipe what someone is typing
  if(!force&&r==='judge'&&JS.sel&&!JS.fin)return; // never redraw a judge's open score sheet
  ['n0','n1','n2'].forEach((id,i)=>$('#'+id).className=((r===''&&i===0)||(r==='judge'&&i===1)||(r==='admin'&&i===2))?'on':'');
  if(!S.ready)return;
  $('#app').innerHTML=r==='judge'?judgeV():r==='admin'?adminV():boardV();
}

/* ---------- Public leaderboard ---------- */
function boardV(){
  if(!S.cfg)return '<h1 class="gold">Leaderboard</h1><p class="muted">Setup is not finished. Open the Admin page to set it up.</p>';
  const J=judges().length;let got=0,tot=0;
  ['mr','ms'].forEach(c=>byNo(c).forEach(p=>judges().forEach((_,j)=>{tot++;if(isSub(c,p.id,j))got++})));
  const demo=DEMO?`<div class="demo">Preview mode with sample data. Connect your Firebase configuration and assign account roles to enable judge/admin sign-in and permanent storage.<button class="ghost" onclick="location.reload()">Restart preview</button></div>`:'';
  const scoreBar=x=>S.show&&x.n?`<span class="score-meter" role="img" aria-label="Score ${x.avg.toFixed(2)} out of 100"><span class="score-fill" style="width:${Math.max(0,Math.min(100,x.avg))}%"></span></span>`:'';
  const row=(x,c,oldRanks)=>{
    const old=oldRanks[x.id],movement=S.show&&old&&x.rank&&old!==x.rank?(x.rank<old?' rank-up':' rank-down'):'';
    return `<li class="row${FL.has(c+'|'+x.id)?' flash':''}${movement}"><span class="rk">${S.show?(x.n?x.rank:'-'):x.no}</span>${av(x)}<span class="nm">${esc(x.name)}<small>No. ${x.no}, ${x.n} of ${J} judges scored</small>${scoreBar(x)}<span class="chips">${judges().map((jj,j)=>isSub(c,x.id,j)?`<span class="jc on" title="${esc(jj.name)}">J${j+1}${S.show?' '+jt(c,x.id,j).toFixed(1):''}</span>`:`<span class="jc" title="${esc(jj.name)}">J${j+1}</span>`).join('')}</span></span><span class="sc">${S.show?(x.n?x.avg.toFixed(2):'-'):(x.n===J?'Done':'')}</span></li>`;
  };
  const cols=['mr','ms'].map(c=>{
    const r=S.show?ranked(c):rows(c).sort((a,b)=>a.no-b.no),lead=S.show&&r[0]&&r[0].n?r[0]:null;
    const oldRanks=rankHistory[c];
    const leadOld=lead&&oldRanks[lead.id];
    const leadMovement=lead&&leadOld&&lead.rank!==leadOld?(lead.rank<leadOld?' rank-up':' rank-down'):'';
    const html=`<section class="cat ${c}${activeBoardCat===c?' active':''} swap-${boardSwapDirection}"><h2 class="sash">${CATS[c]}</h2>
      ${lead?`<div class="lead${FL.has(c+'|'+lead.id)?' flash':''}${leadMovement}"><svg class="crown" viewBox="0 0 32 32" fill="#e6c36a" aria-hidden="true"><path d="M3 24 1.5 9l7 6L16 5l7.5 10 7-6L29 24z"/></svg>${av(lead)}<div><div class="ln">${esc(lead.name)}</div><div class="lm">No. ${lead.no}, ${lead.n} of ${J} judges scored</div>${scoreBar(lead)}</div><div class="big">${lead.avg.toFixed(2)}<small>/100</small></div></div>`:''}
      <div class="board-head"><span>RANK</span><span></span><span>CONTESTANT</span><span>SCORE</span></div><ol class="tbl">${r.slice(lead?1:0).map(x=>row(x,c,oldRanks)).join('')||'<li class="muted">No active contestants yet.</li>'}</ol>${allByNo(c).some(p=>p.disqualified)?`<div style="margin-top:18px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)"><div class="muted" style="font-size:12px;letter-spacing:.08em">DISQUALIFIED</div>${allByNo(c).filter(p=>p.disqualified).map(p=>`<div class="row disqualified" style="grid-template-columns:32px 42px minmax(0,1fr)">${av(p)}<span class="nm">${esc(p.name)}<small>No. ${p.no}</small><span class="dq-label">DISQUALIFIED</span></span></div>`).join('')}</div>`:''}</section>`;
    rankHistory[c]=Object.fromEntries(r.filter(x=>x.n&&x.rank).map(x=>[x.id,x.rank]));
    return html;
  }).join('');
  return `${demo}<div class="hero"><svg viewBox="0 0 32 32" fill="#e6c36a" aria-hidden="true"><path d="M3 24 1.5 9l7 6L16 5l7.5 10 7-6L29 24z"/><rect x="3" y="26" width="26" height="3" rx="1"/></svg><h1 class="gold">Mr. and Ms. Career Guidance Search</h1><p>Live standings. A contestant's scores appear here the moment a judge submits them.</p>
    <div class="stat"><b>${got} of ${tot}</b> judge scores in${S.show?'':' (scores hidden for now)'}</div></div>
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
  <p class="muted">Select a contestant to start scoring.</p>
  <div class="pgrid ${tab}">${ps.map(p=>{const sub=isSub(tab,p.id,j);return `<button class="pc${sub?' sub':''}" onclick="pick('${tab}','${p.id}')">${av(p)}<b>No. ${p.no}</b><span class="pn">${esc(p.name)}</span><span class="pill">${sub?'Scored '+jt(tab,p.id,j).toFixed(2):'Tap to score'}</span></button>`}).join('')||'<p class="muted">No contestants in this category yet.</p>'}</div>`;
}
function scoreV(j){
  const{c,id}=JS.sel,p=list(S.cfg[c]).find(x=>x.id===id);if(!p){JS.sel=null;return listV(j)}
  const sub=isSub(c,id,j),sv=(S.scores[c]&&S.scores[c][id]&&S.scores[c][id][j])||{};
  const cur=i=>D[`${c}|${id}|${i}`]??sv[i]??'';
  return `<div class="sheet ${c}"><button class="ghost" onclick="back()" style="margin:0">Back to contestants</button>
  <div class="who">${av(p,'lg')}<div><div class="muted">${CATS[c]}</div><h2>No. ${p.no} ${esc(p.name)}</h2>${sub?'<span class="done">Submitted and locked</span>':''}</div></div>
  <div class="card">${crit().map((x,i)=>{const k=`${c}|${id}|${i}`;return `<div class="crit"><label for="i-${k}" style="margin:0;color:var(--ink)">${esc(x.name)} <span class="muted">(${x.w}%)</span></label><input id="i-${k}" type="number" min="0" max="100" step="0.01" inputmode="decimal" value="${esc(cur(i))}" ${sub?'disabled':''} oninput="D['${k}']=this.value;pv('${c}','${id}')"></div>`}).join('')}
  <div class="tot">Total <span id="t-${c}-${id}">${crit().reduce((a,x,i)=>a+(+cur(i)||0)*x.w/100,0).toFixed(2)}</span> <small>out of 100</small></div></div>
  ${sub?`<button onclick="nextC('${c}','${id}')">Next candidate</button>`:`<button id="sb" onclick="jSubmit('${c}','${id}')">Submit score</button>`}<div class="err" id="e-${c}-${id}"></div>
  <p class="muted">Scores are 0 to 100 per criterion. After you submit, the score is locked and shown on the leaderboard.</p></div>`;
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
function nextC(c,id){const n=nextOf(c,id,DEMO?Number(sessionStorage.getItem('ji')):USER_JUDGE_INDEX);JS={sel:n?{c,id:n.id}:null,fin:null};render(true);scrollTo(0,0)}
function vals(c,id){return crit().map((_,i)=>{const e=document.getElementById(`i-${c}|${id}|${i}`);return e?e.value:''})}
function pv(c,id){const v=vals(c,id);$(`#t-${c}-${id}`).textContent=crit().reduce((a,x,i)=>a+(+v[i]||0)*x.w/100,0).toFixed(2)}
async function signIn(expectedRole){if(DEMO){msg='Authentication is unavailable in demo mode.';render(true);return;}const email=$('#login-email')?.value.trim(),password=$('#login-password')?.value;if(!email||!password){msg='Enter your email and password.';render(true);return;}try{await auth.signInWithEmailAndPassword(email,password);const u=auth.currentUser;const snap=await db.ref('roles/'+u.uid).once('value');const role=snap.val();if(!role||role.role!==expectedRole){await auth.signOut();msg='This account does not have '+expectedRole+' access. Ask the administrator to check its role assignment.';render(true);return;}USER_ROLE=role.role;USER_JUDGE_INDEX=role.role==='judge'?Number(role.judgeIndex):null;msg='';JS={sel:null,fin:null};render(true);}catch(e){msg=e.code==='auth/invalid-credential'?'Email or password is incorrect.':e.message;render(true);}}
async function signOut(){if(auth)await auth.signOut();AUTH_USER=null;USER_ROLE=null;USER_JUDGE_INDEX=null;JS={sel:null,fin:null};render(true);}
function jLogin(){signIn('judge')}
function jOut(){signOut()}
function jSubmit(c,id){
  const v=vals(c,id),j=DEMO?Number(sessionStorage.getItem('ji')):USER_JUDGE_INDEX,e=$(`#e-${c}-${id}`),b=$('#sb');
  if(v.some(x=>x===''||isNaN(+x)||+x<0||+x>100)){e.textContent='Enter a score from 0 to 100 for every criterion.';return}
  if(!confirm('Submit this score? It will be locked.'))return;
  const o={};v.forEach((x,i)=>o[i]=+x);const t=v.reduce((a,x,i)=>a+(+x)*crit()[i].w/100,0);
  e.textContent='';b.disabled=true;b.textContent='Submitting';
  db.ref().update({[`scores/${c}/${id}/${j}`]:o,[`sub/${c}/${id}/${j}`]:true}).then(()=>{v.forEach((_,i)=>delete D[`${c}|${id}|${i}`]);JS={sel:{c,id},fin:{c,id,t}};render(true);scrollTo(0,0)}).catch(er=>{b.disabled=false;b.textContent='Submit score';e.textContent='Not saved: '+er.message});
}

/* ---------- Admin ---------- */
function adminV(){
  if(!AUTH_USER)return `<div class="wrap"><h1 class="gold">Administrator sign in</h1><div class="card"><label for="login-email">Email address</label><input id="login-email" type="email" autocomplete="username"><label for="login-password">Password</label><input id="login-password" type="password" autocomplete="current-password"><button onclick="adminLogin()">Sign in</button><div class="err">${esc(msg)}</div></div></div>`;
  if(USER_ROLE!=='admin')return `<div class="wrap"><h1 class="gold">Administrator access</h1><p class="err">This account is not assigned administrator permissions.</p><button class="ghost" onclick="signOut()">Sign out</button></div>`;
  if(!S.cfg)return `<div class="wrap"><h1 class="gold">First-time setup</h1><div class="card"><p class="muted">Create the initial leaderboard settings. Your Firebase administrator account protects this page.</p><button onclick="firstSetup()">Create default setup</button><div class="err">${esc(msg)}</div></div></div>`;
  const cl=c=>byNo(c).map(p=>`${p.no} | ${p.name}${p.photo?' | '+p.photo:''}`).join('\n');
  return `<h1 class="gold">Admin</h1>
  <div class="card"><h3>Public leaderboard</h3><p class="muted">Now: ${S.show?'scores show on the leaderboard as judges submit':'scores are hidden on the leaderboard'}.</p>
    <button onclick="db.ref('show').set(${!S.show})">${S.show?'Hide scores':'Show scores'}</button></div>
  <div class="grid"><div class="card"><h3>Mr. contestants</h3><label for="a-mr">One per line: number | name | photo link (optional)</label><textarea id="a-mr">${esc(cl('mr'))}</textarea></div>
  <div class="card"><h3>Ms. contestants</h3><label for="a-ms">One per line: number | name | photo link (optional)</label><textarea id="a-ms">${esc(cl('ms'))}</textarea></div>
  <div class="card"><h3>Criteria</h3><label for="a-cr">One per line: name | weight (must total 100)</label><textarea id="a-cr">${esc(crit().map(x=>`${x.name} | ${x.w}`).join('\n'))}</textarea></div>
  <div class="card"><h3>Judges</h3><label for="a-jd">Judge display names, one per line (match the assigned account order)</label><textarea id="a-jd">${esc(judges().map(x=>x.name).join('\n'))}</textarea></div></div>
  <div class="card" style="margin-top:18px"><h3>Quick add contestant</h3><p class="muted">Add a contestant without editing the full list above.</p>
    <div class="grid"><div><label for="new-cat">Category</label><select id="new-cat"><option value="mr">Mr. Career Guidance</option><option value="ms">Ms. Career Guidance</option></select></div><div><label for="new-no">Contestant number</label><input id="new-no" type="number" min="1" placeholder="e.g. 7"></div><div><label for="new-name">Full name</label><input id="new-name" placeholder="Contestant name"></div><div><label for="new-photo">Photo URL (optional)</label><input id="new-photo" placeholder="https://..."></div></div>
    <button onclick="addContestant()">Add contestant</button><span class="err" id="add-err"></span></div>
  <div class="card"><h3>Contestant management</h3><p class="muted">Disqualifying a contestant removes them from judging and active rankings while preserving their records. You can reinstate them anytime.</p>
    ${['mr','ms'].map(c=>`<h3 style="margin-top:18px">${CATS[c]}</h3>${allByNo(c).map(p=>`<div class="admin-person ${p.disqualified?'disqualified':''}">${av(p)}<div class="person-info"><b>No. ${p.no} · ${esc(p.name)}</b><div class="${p.disqualified?'status-dq':'status-active'}">${p.disqualified?'DISQUALIFIED':'ACTIVE'}</div></div><div class="person-actions">${p.disqualified?`<button class="ghost" onclick="reinstateContestant('${c}','${p.id}')">Reinstate</button>`:`<button class="ghost danger" onclick="disqualifyContestant('${c}','${p.id}')">Disqualify</button>`}</div></div>`).join('')||'<p class="muted">No contestants added.</p>'}`).join('')}</div>
  <button onclick="saveSetup()">Save setup</button><span class="err" id="a-err"></span>
  <div class="card" style="margin-top:20px"><h3>Submission status and unlock</h3>${['mr','ms'].map(c=>`<table><tr><th>${CATS[c]}</th>${judges().map(j=>`<th>${esc(j.name)}</th>`).join('')}</tr>
    ${byNo(c).map(p=>`<tr><td>${p.no} ${esc(p.name)}</td>${judges().map((_,j)=>`<td>${isSub(c,p.id,j)?`<button class="ghost" style="margin:0;padding:4px 12px" onclick="unlock('${c}','${p.id}',${j})">Unlock</button>`:'Waiting'}</td>`).join('')}</tr>`).join('')}</table>`).join('<br>')}</div>
  <button class="ghost" onclick="resetScores()">Delete all scores</button><button class="ghost" onclick="signOut()">Sign out</button>`;
}
function firstSetup(){if(USER_ROLE!=='admin')return;db.ref('cfg').set({criteria:[{name:'Career Attire',w:20},{name:'Talent',w:20},{name:'Poise and Projection',w:20},{name:'Career Awareness',w:20},{name:'Question and Answer',w:20}],judges:[1,2,3,4].map(n=>({name:'Judge '+n})),mr:[],ms:[]}).then(()=>{msg='Default setup created. Add contestants and update judge display names.';render(true)}).catch(e=>{msg=e.message;render(true)});}
function adminLogin(){signIn('admin')}
const lines=t=>t.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>l.split('|').map(x=>x.trim()));
function saveSetup(){
  const e=$('#a-err');
  try{
    const cont=c=>lines($('#a-'+c).value).map(([n,name,photo])=>{if(!/^\d+$/.test(n)||!name)throw Error('Contestants need a number and a name, like: 1 | Juan Dela Cruz');const id='c'+n,old=list(S.cfg[c]).find(p=>p.id===id),o={id,no:+n,name};if(photo)o.photo=photo;if(old&&old.disqualified)o.disqualified=true;return o});
    const cr=lines($('#a-cr').value).map(([name,w])=>{if(!name||isNaN(+w))throw Error('Criteria need a name and a weight, like: Talent | 20');return{name,w:+w}});
    if(Math.round(cr.reduce((a,x)=>a+x.w,0)*100)!==10000)throw Error('Criteria weights must total 100.');
    const jd=$('#a-jd').value.split('\n').map(x=>x.trim()).filter(Boolean).map(name=>({name}));if(jd.length!==4)throw Error('Enter exactly four judge display names, in the same order as the four judge accounts assigned in Firebase.');
    const mr=cont('mr'),ms=cont('ms');
    if(new Set(mr.map(x=>x.id)).size!==mr.length||new Set(ms.map(x=>x.id)).size!==ms.length)throw Error('Contestant numbers must be unique within Mr. and within Ms.');
    db.ref('cfg').update({mr:mr.length?mr:null,ms:ms.length?ms:null,criteria:cr,judges:jd}).then(()=>{e.className='done';e.textContent='Saved.'});
  }catch(x){e.className='err';e.textContent=x.message}
}
function addContestant(){
  const c=$('#new-cat').value,n=Number($('#new-no').value),name=$('#new-name').value.trim(),photo=$('#new-photo').value.trim(),e=$('#add-err');
  e.className='err';e.textContent='';
  if(!Number.isInteger(n)||n<1||!name){e.textContent='Enter a valid contestant number and full name.';return}
  if(allByNo(c).some(p=>+p.no===n)){e.textContent='That contestant number is already in use in this category.';return}
  const p={id:'c'+n,no:n,name};if(photo)p.photo=photo;
  db.ref(`cfg/${c}/${Object.keys(S.cfg[c]||{}).length}`).set(p).then(()=>{ $('#new-no').value='';$('#new-name').value='';$('#new-photo').value='';e.className='done';e.textContent='Contestant added.' }).catch(er=>{e.textContent='Could not add contestant: '+er.message});
}
function disqualifyContestant(c,id){
  const p=list(S.cfg[c]).find(x=>x.id===id);if(!p||!confirm(`Disqualify ${p.name}? They will be removed from judging and active rankings, but their scores will be preserved.`))return;
  const key=Object.keys(S.cfg[c]||{}).find(k=>S.cfg[c][k]&&S.cfg[c][k].id===id);if(key!==undefined)db.ref(`cfg/${c}/${key}/disqualified`).set(true);
}
function reinstateContestant(c,id){
  const key=Object.keys(S.cfg[c]||{}).find(k=>S.cfg[c][k]&&S.cfg[c][k].id===id);if(key!==undefined)db.ref(`cfg/${c}/${key}/disqualified`).remove();
}
function unlock(c,id,j){db.ref(`sub/${c}/${id}/${j}`).remove()}
function resetScores(){if(confirm('Delete ALL scores? This cannot be undone.')&&confirm('Really delete every score?'))db.ref().update({scores:null,sub:null})}
