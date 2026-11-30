'use strict';
(()=>{
/* Planer tur posiłków: wycieczki (do zaplanowania) + jednodniówki (stałe godziny) */
const PL={data:null,opt:{turns:2,step:60,halls:null,split:[],lock:{}},res:null};
const BASE=[8*60,13*60,18*60], MEAL=['Śniadanie','Obiad','Kolacja'], RZ=['I','II','III'];
const toMin=s=>{ const m=String(s||'').match(/^(\d{1,2}):(\d{2})/); return m?(+m[1])*60+(+m[2]):null; };
const fmtM=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const mealIx=s=>{ const n=norm(s); if(/kolac/.test(n)) return 2; if(/obiad/.test(n)) return 1; if(/śniad|sniad/.test(n)) return 0; return null; };
const int=s=>{ const n=parseInt(String(s||'').replace(/[^\d]/g,''),10); return isFinite(n)?n:0; };
const turnTimes=(t,step)=>BASE.map(b=>fmtM(b+t*step));

function hallSeats(h){ const H=halls(), prev=H.active; H.active=h.id; computeJoins(); let a=0,k=0; h.tables.filter(t=>t.type==='p'||t.type==='o').forEach(t=>{ const c=geom(t).ch.length; if(t.k) k+=c; else a+=c; }); H.active=prev; computeJoins(); return {a,k}; }
function hallByName(n){ return halls().halls.find(h=>norm(h.name)===norm(n)); }

/* Posiłki grupy od A/Y do B/Z */
function groupMeals(w){ const od=iso(w.od), dd=iso(w.do); if(!od||!dd||dd<od) return {meals:[],warn:'brak dat'};
  let s=mealIx(w.start), e=mealIx(w.koniec), warn=''; if(s===null){ s=1; warn='brak „start” – przyjęto obiad'; } if(e===null){ e=0; warn+=(warn?', ':'')+'brak „koniec” – przyjęto śniadanie'; }
  const out=[]; for(let d=od, i=0; d<=dd&&i<40; d=addDays(d,1), i++){ for(let m=0;m<3;m++){ if(d===od&&m<s) continue; if(d===dd&&m>e) continue; out.push({d,m}); } }
  return {meals:out,warn}; }

async function planLoad(){ const c=await cacheGet('wycieczki'); if(c) PL.data=c.data;
  const d=await call({akcja:'wycieczki'}); if(d.ok){ PL.data=d; cacheSet('wycieczki',{at:Date.now(),data:d}); return true; }
  if(!PL.data){ status(d.offline?'Brak internetu i brak zapisanych wycieczek.':d.blad,true); return false; }
  status('Pracuję na zapisanej kopii wycieczek (brak połączenia).'); return true; }

function planRun(){ const o=PL.opt, H=halls(), today=new Date().toISOString().slice(0,10);
  const use=H.halls.filter(h=>o.halls.includes(h.id)); if(!use.length) return {err:'Zaznacz przynajmniej jedną salę.'};
  const cap=new Map(use.map(h=>[h.id,hallSeats(h)])), def=use.find(h=>/restaur/i.test(h.name))||use[0];
  const load=new Map(), key=(h,d)=>h+'|'+d, arr=(h,d)=>{ let a=load.get(key(h,d)); if(!a){ a={k:new Int16Array(288),d:new Int16Array(288)}; load.set(key(h,d),a); } return a; };
  const dur=Math.max(30,o.step), win=t0=>{ const a=Math.floor(t0/5), b=Math.min(288,Math.ceil((t0+dur)/5)); return [a,b]; };
  const add=(h,d,t0,kids,ad,sg=1)=>{ const A=arr(h,d), [a,b]=win(t0); for(let i=a;i<b;i++){ A.k[i]+=sg*kids; A.d[i]+=sg*ad; } };
  const over=(h,d,t0,kids,ad)=>{ const A=arr(h,d), c=cap.get(h), [a,b]=win(t0); let worst=0; for(let i=a;i<b;i++){ const need=A.k[i]+kids+Math.max(0,A.d[i]+ad-c.k); worst=Math.max(worst,need-c.a); } return worst; };
  const rows=[], notes=[];
  // jednodniówki: żelazne godziny
  (PL.data.jednodniowki||[]).forEach(j=>{ const d=iso(j.data), t=toMin(j.godz); if(!d||t===null||d<today) return; const h=j.sala?hallByName(j.sala):def;
    if(!h||!cap.has(h.id)) { if(j.sala) notes.push(`Jednodniówka ${j.nazwa}: sala „${j.sala}” nie jest zaznaczona, pomijam.`); return; }
    add(h.id,d,t,int(j.dz),int(j.dor)); rows.push({kind:'j',nazwa:j.nazwa,d,h:h.id,osoby:int(j.dz)+'+'+int(j.dor),txt:`${pl(d)} ${fmtM(t)}`}); });
  // wycieczki
  const todo=[];
  (PL.data.wycieczki||[]).forEach(w=>{ const gm=groupMeals(w); if(!gm.meals.length||iso(w.do)<today) return;
    const g={w,nazwa:w.nazwa,n:w.n,dz:int(w.dz),ad:int(w.kad)+int(w.kier),meals:gm.meals,warn:gm.warn,od:iso(w.od),do:iso(w.do)};
    const hs=w.sala?hallByName(w.sala):null;
    if(w.sala&&!hs){ g.err=`sala „${w.sala}” nie istnieje w programie`; rows.push({kind:'x',...g}); return; }
    if(hs&&!cap.has(hs.id)){ g.err=`sala „${hs.name}” nie jest zaznaczona`; rows.push({kind:'x',...g}); return; }
    g.halls=hs?[hs.id]:use.map(h=>h.id);
    const fixed=w.g.map(toMin);
    if(fixed.some(x=>x!==null)){ const h=g.halls[0]; g.meals.forEach(x=>{ if(fixed[x.m]!==null) add(h,x.d,fixed[x.m],g.dz,g.ad); }); rows.push({kind:'f',...g,h,times:w.g.map(x=>x?String(x).slice(0,5):'—')}); return; }
    todo.push(g); });
  const tryPlace=(g,t,h,kids,ad)=>{ let worst=0; for(const x of g.meals){ worst=Math.max(worst,over(h,x.d,BASE[x.m]+t*o.step,kids,ad)); if(worst>0&&kids===g.dz) break; } return worst; };
  const where=(g,t,h)=>{ let w=0,at=null; g.meals.forEach(x=>{ const v=over(h,x.d,BASE[x.m]+t*o.step,g.dz,g.ad); if(v>w){ w=v; at=x; } }); return at?`${WD[new Date(at.d+'T12:00:00Z').getUTCDay()].slice(0,3)} ${pl(at.d).slice(0,5)} ${MEAL[at.m].toLowerCase()}`:''; };
  const put=(g,t,h,kids,ad)=>g.meals.forEach(x=>add(h,x.d,BASE[x.m]+t*o.step,kids,ad));
  const locked=todo.filter(g=>o.lock[g.nazwa]!==undefined&&o.lock[g.nazwa]<o.turns), free=todo.filter(g=>!locked.includes(g)).sort((a,b)=>(b.dz+b.ad)-(a.dz+a.ad));
  locked.forEach(g=>{ const t=o.lock[g.nazwa]; let best=null; g.halls.forEach(h=>{ const w=tryPlace(g,t,h,g.dz,g.ad); if(!best||w<best.w) best={h,w}; }); put(g,t,best.h,g.dz,g.ad); rows.push({kind:'p',...g,t,h:best.h,brak:Math.max(0,best.w),lock:true}); });
  free.forEach(g=>{ let pick=null;
    for(let t=0;t<o.turns&&!pick;t++){ let bh=null; g.halls.forEach(h=>{ if(tryPlace(g,t,h,g.dz,g.ad)<=0){ const sl=-Math.max(...g.meals.map(x=>over(h,x.d,BASE[x.m]+t*o.step,g.dz,g.ad))); if(!bh||sl>bh.sl) bh={h,sl}; } }); if(bh) pick={t,h:bh.h}; }
    if(pick){ put(g,pick.t,pick.h,g.dz,g.ad); rows.push({kind:'p',...g,t:pick.t,h:pick.h,brak:0}); return; }
    if(o.split.includes(g.nazwa)&&o.turns>1){ // część w jednej turze, reszta w następnej
      for(let t=0;t<o.turns-1;t++) for(const h of g.halls){ let lo=0, hi=g.dz; while(lo<hi){ const m=Math.ceil((lo+hi)/2); if(tryPlace(g,t,h,m,0)<=0) lo=m; else hi=m-1; }
        const rest=g.dz-lo; if(lo>0&&tryPlace(g,t+1,h,rest,g.ad)<=0){ put(g,t,h,lo,0); put(g,t+1,h,rest,g.ad); rows.push({kind:'s',...g,t,h,part:[lo,rest]}); return; } } }
    let best=null; for(let t=0;t<o.turns;t++) g.halls.forEach(h=>{ const w=tryPlace(g,t,h,g.dz,g.ad); if(!best||w<best.w) best={t,h,w}; });
    const gdzie=where(g,best.t,best.h); put(g,best.t,best.h,g.dz,g.ad); rows.push({kind:'p',...g,t:best.t,h:best.h,brak:best.w,gdzie}); });
  // podsumowanie obłożenia: dzień x posiłek x tura
  const days=new Set(); rows.forEach(r=>{ if(r.meals) r.meals.forEach(x=>days.add(x.d)); else if(r.d) days.add(r.d); });
  const grid=use.map(h=>({h:h.name,rows:[...days].sort().map(d=>({d,cells:[0,1,2].map(m=>Array.from({length:o.turns},(_,t)=>{ const A=arr(h.id,d), C=cap.get(h.id), [a,b]=win(BASE[m]+t*o.step); let mx=0; for(let i=a;i<b;i++) mx=Math.max(mx,A.k[i]+Math.max(0,A.d[i]-C.k)); return {used:mx,c:C.a}; }))})).filter(r=>r.cells.some(c=>c.some(x=>x.used)))})).filter(g=>g.rows.length);
  return {rows,notes,grid,use:use.map(h=>({id:h.id,name:h.name,...cap.get(h.id)})),brak:rows.reduce((a,r)=>a+(r.brak||0),0)}; }

function planDraw(){ const o=PL.opt, H=halls(), hn=id=>(H.halls.find(h=>h.id===id)||{}).name||'?';
  $('plHalls').innerHTML=H.halls.map(h=>{ const s=hallSeats(h); return `<label class="plh"><input type="checkbox" value="${esc(h.id)}"${o.halls.includes(h.id)?' checked':''}> ${esc(h.name)} <em>${s.a} miejsc${s.k?` + K ${s.k}`:''}</em></label>`; }).join('');
  document.querySelectorAll('#plTurns button').forEach(b=>b.classList.toggle('on',+b.dataset.v===o.turns));
  document.querySelectorAll('#plStep button').forEach(b=>b.classList.toggle('on',+b.dataset.v===o.step));
  $('plTimes').textContent=Array.from({length:o.turns},(_,t)=>`${RZ[t]} tura: ${turnTimes(t,o.step).join(' / ')}`).join('   ·   ');
  if(!PL.data){ $('plOut').innerHTML='<p class="note">Wczytuję wycieczki…</p>'; return; }
  const r=planRun(); PL.res=r; if(r.err){ $('plOut').innerHTML=`<p class="note err">${esc(r.err)}</p>`; $('plApply').disabled=true; return; }
  const ord={p:0,s:1,f:2,j:3,x:4}, rows=r.rows.slice().sort((a,b)=>ord[a.kind]-ord[b.kind]||String(a.od||a.d).localeCompare(String(b.od||b.d)));
  let h='<table class="plt"><thead><tr><th>Grupa</th><th>Termin</th><th>Osoby</th><th>Sala</th><th>Tura / godziny</th><th>Status</th><th title="Grupę można rozbić na dwie tury">Dzielić</th><th title="Zablokuj turę przy przeliczaniu">🔒</th></tr></thead><tbody>';
  rows.forEach(x=>{ const term=x.od?`${pl(x.od).slice(0,5)}–${pl(x.do).slice(0,5)}`:x.txt, os=x.osoby||`${x.dz}+${x.ad}`;
    let tura='', st='';
    if(x.kind==='p'){ tura=`<b>${RZ[x.t]}</b> ${turnTimes(x.t,o.step).join(' / ')}`; st=x.brak>0?`<span class="bad">brak miejsc: ${x.brak}</span>${x.gdzie?`<br><small>${esc(x.gdzie)}</small>`:''}`:'<span class="ok">mieści się</span>'; }
    else if(x.kind==='s'){ tura=`<b>${RZ[x.t]}</b> ${x.part[0]} dz. + <b>${RZ[x.t+1]}</b> ${x.part[1]} dz.`; st='<span class="warn">podzielona – wpisz ręcznie</span>'; }
    else if(x.kind==='f'){ tura=x.times.join(' / '); st='<span class="muted">godziny z arkusza</span>'; }
    else if(x.kind==='j'){ tura=x.txt.split(' ')[1]; st='<span class="muted">jednodniówka</span>'; }
    else { st=`<span class="bad">${esc(x.err)}</span>`; }
    if(x.warn) st+=`<br><small class="muted">${esc(x.warn)}</small>`;
    const can=x.kind==='p'||x.kind==='s';
    h+=`<tr class="k${x.kind}"><td>${esc(x.nazwa)}</td><td>${esc(term)}</td><td>${esc(os)}</td><td>${esc(x.h?hn(x.h):'')}</td><td>${tura}</td><td>${st}</td><td>${can?`<input type="checkbox" class="plsp" data-n="${esc(x.nazwa)}"${o.split.includes(x.nazwa)?' checked':''} aria-label="Można dzielić ${esc(x.nazwa)}">`:''}</td><td>${x.kind==='p'?`<button type="button" class="pllk${x.lock?' on':''}" data-n="${esc(x.nazwa)}" data-t="${x.t}" aria-pressed="${!!x.lock}">${x.lock?'🔒':'🔓'}</button>`:''}</td></tr>`; });
  h+='</tbody></table>';
  r.grid.forEach(G=>{ h+=`<h4>Obłożenie: ${esc(G.h)} (zajęte / miejsca dla dzieci)</h4><table class="plg"><thead><tr><th>Dzień</th>`+MEAL.map(m=>`<th colspan="${o.turns}">${m}</th>`).join('')+'</tr><tr><th></th>'+MEAL.map(()=>Array.from({length:o.turns},(_,t)=>`<th>${RZ[t]}</th>`).join('')).join('')+'</tr></thead><tbody>';
    G.rows.forEach(g=>{ h+=`<tr><td>${esc(dlabel(g.d))}</td>`+g.cells.map(c=>c.map(x=>`<td class="${x.used>x.c?'bad':x.used>x.c*.9?'warn':''}">${x.used}/${x.c}</td>`).join('')).join('')+'</tr>'; }); h+='</tbody></table>'; });
  if(r.notes.length) h+='<p class="note">'+r.notes.map(esc).join('<br>')+'</p>';
  $('plOut').innerHTML=h;
  const todo=r.rows.filter(x=>x.kind==='p'&&!x.brak).length;
  $('plApply').disabled=!todo; $('plApply').textContent=todo?`Wpisz godziny do arkusza (${todo})`:'Wpisz godziny do arkusza';
  const ask=$('plAsk'); if(r.brak>0){ ask.hidden=false; $('plAskT').textContent=`Brak miejsc: ${r.brak} ${r.brak===1?'osoba':'osób'} w sumie.`+(o.turns<3?' Zaproponować dodatkową turę?':' Wszystkie 3 tury są zajęte – zaznacz więcej sal albo podziel grupy.'); $('plMore').hidden=o.turns>=3; } else ask.hidden=true;
}
async function planSave(){ cacheSet('plan_opts',PL.opt); }
async function planOpen(){ const s=await cacheGet('plan_opts'); if(s) Object.assign(PL.opt,s);
  const H=halls(); if(!PL.opt.halls) PL.opt.halls=H.halls.filter(h=>/restaur/i.test(h.name)).map(h=>h.id); if(!PL.opt.halls.length) PL.opt.halls=[H.halls[0].id];
  PL.opt.halls=PL.opt.halls.filter(id=>H.halls.some(h=>h.id===id));
  $('planDlg').showModal(); planDraw(); if(await planLoad()) planDraw(); }
$('rPlanT').onclick=planOpen;
$('plHalls').addEventListener('change',()=>{ PL.opt.halls=[...$('plHalls').querySelectorAll('input:checked')].map(i=>i.value); planSave(); planDraw(); });
document.querySelectorAll('#plTurns button').forEach(b=>b.onclick=()=>{ PL.opt.turns=+b.dataset.v; planSave(); planDraw(); });
document.querySelectorAll('#plStep button').forEach(b=>b.onclick=()=>{ PL.opt.step=+b.dataset.v; planSave(); planDraw(); });
$('plMore').onclick=()=>{ PL.opt.turns=Math.min(3,PL.opt.turns+1); planSave(); planDraw(); };
$('plOut').addEventListener('click',e=>{ const sp=e.target.closest('.plsp'); if(sp){ const n=sp.dataset.n; PL.opt.split=sp.checked?[...new Set([...PL.opt.split,n])]:PL.opt.split.filter(x=>x!==n); planSave(); planDraw(); return; }
  const lk=e.target.closest('.pllk'); if(lk){ const n=lk.dataset.n; if(PL.opt.lock[n]!==undefined) delete PL.opt.lock[n]; else PL.opt.lock[n]=+lk.dataset.t; planSave(); planDraw(); } });
$('plReload').onclick=async()=>{ $('plOut').innerHTML='<p class="note">Wczytuję wycieczki…</p>'; await planLoad(); planDraw(); };
$('plApply').onclick=async()=>{ const r=PL.res; if(!r) return; const list=r.rows.filter(x=>x.kind==='p'&&!x.brak).map(x=>({n:x.n,nazwa:x.nazwa,g:turnTimes(x.t,PL.opt.step)}));
  if(!list.length||!confirm(`Wpisać godziny posiłków dla ${list.length} grup do arkusza „wycieczki” (kolumny V, W, X)?\nGrupy z wpisanymi już godzinami nie zostaną zmienione.`)) return;
  $('plApply').disabled=true; status('Wpisuję godziny do arkusza wycieczki…');
  const d=await call({akcja:'wycieczki_zapisz',dane:{wiersze:list}});
  if(!d.ok){ status(d.offline?'Brak internetu. Godziny nie zostały wpisane.':d.blad,true); $('plApply').disabled=false; return; }
  status(`Wpisano godziny dla ${d.wpisano} grup.`+(d.pominiete&&d.pominiete.length?` Pominięto ${d.pominiete.length}: `+d.pominiete.map(p=>`${p.nazwa} (${p.powod})`).join(', '):''));
  await planLoad(); planDraw(); };

})();
