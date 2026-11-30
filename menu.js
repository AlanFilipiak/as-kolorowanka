'use strict';
/* Zakładka Menu: baza dań + harmonogram posiłków. Dane w arkuszu (zakładki „Dania” i „Menu”). */
(()=>{
const ALERGENY=['Gluten','Skorupiaki','Jaja','Ryby','Orzeszki ziemne','Soja','Mleko','Orzechy','Seler','Gorczyca','Sezam','Siarczyny','Łubin','Mięczaki'];
const ZNACZNIKI=['wege','wegańskie','bez glutenu','bez laktozy','ostre'];
const POSILKI=['Śniadanie','Obiad','Kolacja'], RZADKIE=['Prowiant','Podwieczorek','Obiadokolacja','Ognisko'];
const DLA={dzieci:'Dzieci',dorośli:'Dorośli',wszyscy:'Wszyscy'};
const KAT_IKO=[[/zup/i,'🥣'],[/główn|glown/i,'🍖'],[/dodat/i,'🥔'],[/surów|sałat|salat/i,'🥗'],[/przystaw/i,'🍢'],[/śniad|sniad/i,'🍳'],[/pieczyw/i,'🍞'],[/deser|ciast/i,'🍰'],[/napoj|napój/i,'🥤'],[/prowiant|ognisk/i,'🔥']];
const catIcon=k=>{ const f=KAT_IKO.find(([r])=>r.test(k||'')); return f?f[1]:'🍽'; };
const MEAL_IKO={Śniadanie:'☕',Obiad:'🍲',Kolacja:'🌙',Prowiant:'🎒',Podwieczorek:'🍪',Obiadokolacja:'🍽️',Ognisko:'🔥'};
const mealKey=n=>{ const x=norm(n); if(/sniad|śniad/.test(x)) return 'Śniadanie'; if(/obiadokol/.test(x)) return 'Obiadokolacja'; if(/obiad/.test(x)) return 'Obiad'; if(/kolac/.test(x)) return 'Kolacja'; if(/prowiant/.test(x)) return 'Prowiant'; if(/podwiecz/.test(x)) return 'Podwieczorek'; if(/ognisk/.test(x)) return 'Ognisko'; return ''; };
/* godziny i liczby osób z kolorowanki (tylko grupy z wczytanego arkusza kolorowanki) */
function mealStats(dIso){ const out=mealStatsK(dIso); try{ if(window.HUB){ const h=HUB.stats(dIso); Object.keys(h).forEach(k=>{ const o=out[k]||(out[k]={kids:0,adults:0,groups:0,times:[]}); o.kids+=h[k].kids; o.adults+=h[k].adults; o.groups+=h[k].groups; o.hub=(o.hub||0)+h[k].kids+h[k].adults; }); } }catch(e){} return out; }
function mealStatsK(dIso){ const out={}; if(typeof S==='undefined'||!S||!S.tiles||typeof dayEvents!=='function') return out;
  const [,mo,da]=dIso.split('-').map(Number), i=S.tiles.findIndex(t=>t.day===da&&t.month===mo); if(i<0) return out;
  const d0=R.day; let ev=[]; try{ R.day=i; ev=(window.dayEventsAll||dayEvents)(); } catch(e){} finally{ R.day=d0; }
  ev.forEach(e=>{ const k=mealKey(e.meal); if(!k) return; const o=out[k]||(out[k]={kids:0,adults:0,groups:0,t:new Set()}); o.kids+=e.kids; o.adults+=e.adults; o.groups++; o.t.add(e.t); });
  Object.values(out).forEach(o=>o.times=[...o.t].sort((a,b)=>a-b).map(t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')));
  return out; }
const MN={view:'dzien',sub:'imp',T:{Dania:null,Menu:null,Produkty:null,Ceny:null,Receptury:null},edits:{Dania:new Map(),Menu:new Map(),Produkty:new Map(),Ceny:new Map(),Receptury:new Map()},timer:{},busy:{},week:null,dla:'dzieci',q:'',kat:'',dlaF:'',showRare:false,day:0,clip:null,pick:null,dish:null};
const COLS={Dania:7,Menu:6};
const mondayOf=d=>{ const x=new Date(d+'T12:00:00Z'), w=(x.getUTCDay()+6)%7; return addDays(d,-w); };
const today=()=>new Date().toISOString().slice(0,10);
const keyOf=(tab,r)=>tab==='Menu'?`${r[0]}|${r[1]}|${r[2]}`:tab==='Ceny'?`${r[0]}|${r[1]}`:r[0];
const rows=tab=>MN.T[tab]?MN.T[tab].wiersze:[];
const dishes=()=>rows('Dania').map(r=>({id:r[0],nazwa:r[1],kat:r[2]||'Inne',dla:r[3]||'wszyscy',opis:r[4]||'',al:String(r[5]||'').split(/[,; ]+/).map(Number).filter(n=>n>=1&&n<=14),zn:String(r[6]||'').split(',').map(s=>s.trim()).filter(Boolean),r}));
const dishByName=n=>dishes().find(d=>norm(d.nazwa)===norm(n));

/* ---------- dane: wczytanie, zapis z ochroną przed konfliktem ---------- */
async function loadTab(tab){ const c=await cacheGet('tab_'+tab); if(c&&c.wiersze) MN.T[tab]=c;
  const e=await cacheGet('tab_edits_'+tab); if(Array.isArray(e)) MN.edits[tab]=new Map(e);
  const d=await call({akcja:'tab_get',dane:{nazwa:tab}});
  if(d.ok){ MN.T[tab]={wiersze:d.wiersze,hash:d.hash}; applyEdits(tab); cacheSet('tab_'+tab,MN.T[tab]); if(MN.edits[tab].size) saveSoon(tab); }
  else if(!MN.T[tab]){ MN.T[tab]={wiersze:[],hash:undefined}; if(!d.offline) status(d.blad,true); }
  else applyEdits(tab); }
function applyEdits(tab){ const T=MN.T[tab], m=new Map(T.wiersze.map(r=>[keyOf(tab,r),r]));
  MN.edits[tab].forEach((r,k)=>{ if(r) m.set(k,r); else m.delete(k); }); T.wiersze=[...m.values()]; }
const ZM=/\s*⟦ZMIANA ([^⟧·]+?)(?: · było: ([^⟧]*))?⟧\s*$/;
function setRow(tab,key,row,opt){ if(tab==='Menu'&&row&&!(opt&&opt.clearZ)){ const old=rows('Menu').find(x=>keyOf('Menu',x)===key), om=old&&String(old[5]||'').match(ZM); if(om&&!ZM.test(String(row[5]||''))) row=row.slice(0,5).concat([(String(row[5]||'').trim()+' '+om[0].trim()).trim()]); } MN.edits[tab].set(key,row); applyEdits(tab); cacheSet('tab_'+tab,MN.T[tab]); cacheSet('tab_edits_'+tab,[...MN.edits[tab]]); saveSoon(tab); }
function saveSoon(tab){ clearTimeout(MN.timer[tab]); MN.timer[tab]=setTimeout(()=>save(tab),1200); drawSync(); }
async function save(tab,again){ if(MN.busy[tab]){ saveSoon(tab); return; } if(!MN.edits[tab].size) return; MN.busy[tab]=true; drawSync();
  const sent=new Map(MN.edits[tab]), T=MN.T[tab];
  try{ const d=await call({akcja:'tab_set',dane:{nazwa:tab,hash:T.hash,wiersze:sortRows(tab,T.wiersze)}});
    if(d.offline){ MN.timer[tab]=setTimeout(()=>save(tab),60000); return; }
    if(!d.ok){ status(d.blad,true); return; }
    if(d.konflikt){ T.wiersze=d.wiersze; T.hash=d.hash; applyEdits(tab); if(!again){ MN.busy[tab]=false; return save(tab,true); } status('Ktoś zmienia te dane w arkuszu w tej samej chwili. Spróbuję ponownie za minutę.',true); MN.timer[tab]=setTimeout(()=>save(tab),60000); return; }
    T.hash=d.hash; sent.forEach((r,k)=>{ if(MN.edits[tab].get(k)===r) MN.edits[tab].delete(k); });
    cacheSet('tab_'+tab,T); cacheSet('tab_edits_'+tab,[...MN.edits[tab]]);
  } finally{ MN.busy[tab]=false; drawSync(); } }
function sortRows(tab,w){ if(tab==='Ceny') return w.slice().sort((a,b)=>String(a[0]).localeCompare(String(b[0]))||String(a[1]).localeCompare(String(b[1]))); if(tab==='Menu') return w.slice().sort((a,b)=>iso(a[0]).localeCompare(iso(b[0]))||mealIdx(a[1])-mealIdx(b[1])||String(a[2]).localeCompare(String(b[2])));
  return w.slice().sort((a,b)=>String(a[2]).localeCompare(String(b[2]),'pl')||String(a[1]).localeCompare(String(b[1]),'pl')); }
const mealIdx=m=>{ const i=POSILKI.concat(RZADKIE).indexOf(m); return i<0?99:i; };
function drawSync(){ const n=Object.values(MN.edits).reduce((a,m)=>a+m.size,0), b=$('mnSync'); if(!b) return;
  b.textContent=n?(Object.values(MN.busy).some(Boolean)?'Zapisuję w arkuszu…':(NET.online===false?`Czeka na internet (${n})`:'Zapisuję…')):'Zapisane w arkuszu'; b.className='mnsync'+(n?' wait':''); }

/* ---------- widok ---------- */
function menuOff(){ document.body.classList.remove('menu-on'); $('navM').classList.remove('on'); }
async function menuOpen(){ if(R.on) setView(false); if(typeof daneOff==='function') daneOff();
  document.body.classList.add('dane-on','menu-on'); ['navK','navS','navD'].forEach(i=>$(i).classList.remove('on')); $('navM').classList.add('on');
  if(!MN.week) MN.week=mondayOf(today());
  draw(); if(!MN.T.Dania||!MN.T.Menu){ $('mnBody').innerHTML='<p class="note">Wczytuję dania i menu…</p>'; await Promise.all([loadTab('Dania'),loadTab('Menu')]); draw(); } }
$('navM').onclick=menuOpen;
['navK','navS','navD'].forEach(i=>$(i).addEventListener('click',menuOff));
document.querySelectorAll('#mnTabs button').forEach(b=>b.onclick=()=>{ if(MN.sub==='imp'&&b.dataset.v==='imp') window.IMPREZY.reset(); MN.sub=b.dataset.v; draw(); });
function draw(){ document.querySelectorAll('#mnTabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===MN.sub)); drawSync(); if(MN.sub==='imp'){ window.IMPREZY.draw(); return; } if(MN.sub==='win'){ window.WINIETKI.drawEditor(); return; } if(MN.sub==='fc'){ window.FOODCOST.draw(); return; } if(!MN.T.Dania) return; if(MN.sub==='dania') drawDania(); else drawHarm(); }

/* ---------- Dania ---------- */
function drawDania(){ const all=dishes(), q=norm(MN.q), list=all.filter(d=>(!q||norm(d.nazwa+' '+d.opis).includes(q))&&(!MN.dlaF||d.dla===MN.dlaF));
  const kats=[...new Set(all.map(d=>d.kat))].sort((a,b)=>a.localeCompare(b,'pl'));
  let h=`<div class="mnbar"><input id="mnQ" placeholder="Szukaj dania" value="${esc(MN.q)}" aria-label="Szukaj dania"><select id="mnDlaF" aria-label="Dla kogo"><option value="">Dzieci i dorośli</option>${Object.entries(DLA).map(([k,v])=>`<option value="${k}"${k===MN.dlaF?' selected':''}>${v}</option>`).join('')}</select>
    <button id="mnNew" class="primary">+ Nowe danie</button>${all.length?'':'<button id="mnSeed" class="btn">Wczytaj przykładową listę (200 dań)</button>'}<span class="muted">${list.length} z ${all.length}</span></div>`;
  if(!all.length) h+='<p class="note">Baza dań jest pusta. Dodaj pierwsze danie albo wczytaj przykładową listę i popraw ją pod siebie.</p>';
  h+='<div class="kgrid">'+kats.map(k=>{ const l=list.filter(d=>d.kat===k); if(!l.length&&q) return ''; return `<section class="kcard"><div class="kch"><span class="kico">${catIcon(k)}</span><b>${esc(k)}</b><small>${l.length}</small><span class="grow"></span><button class="ic" data-addk="${esc(k)}" title="Dodaj danie w tej kategorii" aria-label="Dodaj danie: ${esc(k)}">＋</button></div><div class="klist">${l.map(d=>`<button class="kd" data-id="${esc(d.id)}"><span>${esc(d.nazwa)}</span>${d.dla!=='wszyscy'?`<i class="dl ${d.dla==='dzieci'?'dz':'do'}">${d.dla==='dzieci'?'dz':'dor'}</i>`:''}${d.al.length?`<em>${d.al.join(',')}</em>`:''}</button>`).join('')}</div></section>`; }).join('')+'</div>';
  $('mnBody').innerHTML=h;
  $('mnQ').oninput=e=>{ MN.q=e.target.value; const p=e.target.selectionStart; drawDania(); const i=$('mnQ'); i.focus(); i.setSelectionRange(p,p); };
  $('mnDlaF').onchange=e=>{ MN.dlaF=e.target.value; drawDania(); };
  $('mnNew').onclick=()=>dishOpen(null); if($('mnSeed')) $('mnSeed').onclick=seed;
  $('mnBody').querySelectorAll('[data-addk]').forEach(b=>b.onclick=()=>{ MN.kat=b.dataset.addk; dishOpen(null); });
  $('mnBody').querySelectorAll('.kd').forEach(b=>b.onclick=()=>dishOpen(b.dataset.id)); }
const alBadges=al=>al.map(n=>`<span class="al" title="${esc(ALERGENY[n-1])}">${n}</span>`).join('');
function newId(){ const ids=dishes().map(d=>+String(d.id).replace(/\D/g,'')||0); return 'D'+String(Math.max(0,...ids)+1).padStart(4,'0'); }
function seed(){ if(!confirm(`Wczytać ${DANIA_WZOR.length} przykładowych dań? Alergeny trzeba będzie uzupełnić samemu.`)) return; let n=0;
  DANIA_WZOR.forEach(([nazwa,kat,dla])=>{ if(dishByName(nazwa)) return; const id='D'+String(++n).padStart(4,'0'); MN.edits.Dania.set(id,[id,nazwa,kat,dla,'','','']); });
  applyEdits('Dania'); cacheSet('tab_edits_Dania',[...MN.edits.Dania]); saveSoon('Dania'); drawDania(); status(`Dodano ${n} dań. Zapisuję w arkuszu w zakładce „Dania”.`); }
function dishOpen(id,preName,after){ const d=id?dishes().find(x=>x.id===id):null; MN.dish={id:d?d.id:null,after};
  const kats=[...new Set(dishes().map(x=>x.kat).concat(['Zupy','Dania główne','Dodatki','Surówki i sałatki','Przystawki','Śniadania','Pieczywo','Desery i ciasta','Napoje']))].sort((a,b)=>a.localeCompare(b,'pl'));
  $('dshTitle').textContent=d?'Edytuj danie':'Nowe danie'; $('dshName').value=d?d.nazwa:(preName||''); $('dshKat').value=d?d.kat:(MN.kat||'');
  $('dshKats').innerHTML=kats.map(k=>`<option value="${esc(k)}">`).join(''); $('dshOpis').value=d?d.opis:'';
  setSeg('dshDla',d?d.dla:(MN.dla==='dorośli'?'dorośli':'wszyscy'));
  $('dshAl').innerHTML=ALERGENY.map((a,i)=>`<label class="chip"><input type="checkbox" value="${i+1}"${d&&d.al.includes(i+1)?' checked':''}><span><b>${i+1}</b> ${a}</span></label>`).join('');
  $('dshZn').innerHTML=ZNACZNIKI.map(z=>`<label class="chip"><input type="checkbox" value="${z}"${d&&d.zn.includes(z)?' checked':''}><span>${z}</span></label>`).join('');
  $('dshDel').hidden=!d; $('dishDlg').showModal(); $('dshName').focus(); }
function setSeg(id,v){ document.querySelectorAll(`#${id} button`).forEach(b=>b.classList.toggle('on',b.dataset.v===v)); }
document.querySelectorAll('#dshDla button').forEach(b=>b.onclick=()=>setSeg('dshDla',b.dataset.v));
$('dishForm').addEventListener('submit',e=>{ const v=e.submitter&&e.submitter.value; if(v==='cancel') return;
  const st=MN.dish, id=st.id||newId();
  if(v==='del'){ const d=dishes().find(x=>x.id===id); if(!confirm(`Usunąć danie „${d.nazwa}” z bazy? W zapisanym menu zostanie jako tekst.`)){ e.preventDefault(); return; } setRow('Dania',id,null); draw(); return; }
  const nazwa=$('dshName').value.trim(); if(!nazwa){ e.preventDefault(); status('Wpisz nazwę dania.',true); return; }
  const dup=dishByName(nazwa); if(dup&&dup.id!==id){ e.preventDefault(); status(`Danie „${dup.nazwa}” już jest w bazie.`,true); return; }
  const dla=(document.querySelector('#dshDla button.on')||{}).dataset; const al=[...$('dshAl').querySelectorAll('input:checked')].map(i=>i.value).join(','), zn=[...$('dshZn').querySelectorAll('input:checked')].map(i=>i.value).join(', ');
  const old=st.id?dishes().find(x=>x.id===st.id):null;
  setRow('Dania',id,[id,nazwa,$('dshKat').value.trim()||'Inne',dla?dla.v:'wszyscy',$('dshOpis').value.trim(),al,zn]);
  if(old&&old.nazwa!==nazwa) renameInMenu(old.nazwa,nazwa);
  if(st.after) st.after(nazwa); draw(); });
function renameInMenu(a,b){ rows('Menu').forEach(r=>{ const l=splitD(r[4]); if(l.some(x=>norm(x)===norm(a))) setRow('Menu',keyOf('Menu',r),[r[0],r[1],r[2],r[3],l.map(x=>norm(x)===norm(a)?b:x).join(' | '),r[5]]); }); }
const splitD=s=>String(s||'').split('|').map(x=>x.trim()).filter(Boolean);

/* ---------- Harmonogram ---------- */
function entry(dIso,meal){ const k=`${pl(dIso)}|${meal}|${MN.dla}`; const r=rows('Menu').find(x=>keyOf('Menu',x)===k); if(!r) return null; const raw=String(r[5]||''), m=raw.match(ZM); return {forma:r[3]||'serwowany',dania:splitD(r[4]),uwagi:raw.replace(ZM,'').trim(),zmiana:m?{t:m[1].trim(),prev:splitD(m[2])}:null,r}; }
function drawHarm(){ if(MN.view==='dzien') return drawDay(); return drawWeek(); }
function viewSeg(){ return `<span class="seg" id="mnView"><button data-v="dzien"${MN.view==='dzien'?' class="on"':''}>Dzień</button><button data-v="tydz"${MN.view==='tydz'?' class="on"':''}>Tydzień</button></span>`; }
function bindViewSeg(){ document.querySelectorAll('#mnView button').forEach(b=>b.onclick=()=>{ MN.view=b.dataset.v; drawHarm(); }); }
function drawWeek(){ const days=Array.from({length:7},(_,i)=>addDays(MN.week,i)), narrow=window.innerWidth<760;
  const used=RZADKIE.filter(m=>days.some(d=>entry(d,m))), meals=POSILKI.concat(MN.showRare?RZADKIE:used);
  const t0=today(), sh=days.map(d=>d.slice(8)+'.'+d.slice(5,7));
  let h=`<div class="mnbar"><button id="mnPrev" class="btn" aria-label="Poprzedni tydzień">‹</button><b class="wk">${sh[0]} – ${sh[6]}.${days[6].slice(0,4)}</b><button id="mnNext" class="btn" aria-label="Następny tydzień">›</button><button id="mnToday" class="btn">Dziś</button>
    <span class="seg" id="mnDla"><button data-v="dzieci"${MN.dla==='dzieci'?' class="on"':''}>Dzieci</button><button data-v="dorośli"${MN.dla==='dorośli'?' class="on"':''}>Dorośli</button></span>
    ${viewSeg()}<button id="mnCopyW" class="btn">Kopiuj tydzień na następny</button><label class="mnrare"><input type="checkbox" id="mnRare"${MN.showRare?' checked':''}> Pozostałe posiłki</label></div>`;
  if(!dishes().length) h+='<p class="note">Najpierw dodaj dania w podzakładce „Dania”.</p>';
  if(narrow){ h+=`<div class="mndays">${days.map((d,i)=>`<button data-i="${i}" class="${i===MN.day?'on':''}${d===t0?' today':''}">${WD[new Date(d+'T12:00:00Z').getUTCDay()].slice(0,3)}<br>${sh[i]}</button>`).join('')}</div>`; }
  const show=narrow?[days[MN.day]]:days;
  h+=`<div class="mnhw"><table class="mnh"><thead><tr><th></th>${show.map(d=>`<th class="${d===t0?'today':''}"><div class="mndh"><span>${WD[new Date(d+'T12:00:00Z').getUTCDay()]}<br><b>${pl(d).slice(0,5)}</b></span><span class="mndha"><button class="ic" data-copy="${d}" title="Kopiuj dzień" aria-label="Kopiuj dzień">⧉</button><button class="ic" data-paste="${d}" title="Wklej dzień" aria-label="Wklej dzień"${MN.clip?'':' disabled'}>⎘</button></span></div></th>`).join('')}</tr></thead><tbody>`;
  meals.forEach(m=>{ h+=`<tr><th class="ml">${m}</th>`+show.map(d=>{ const e=entry(d,m);
      if(!e) return `<td class="mc mne" data-d="${d}" data-m="${m}" tabindex="0"><span>+</span></td>`;
      const more=e.dania.length>7?`<i class="more">+${e.dania.length-6}</i>`:'';
      return `<td class="mc" data-d="${d}" data-m="${m}" tabindex="0"><span class="fm ${e.forma==='szwedzki'?'sz':''}">${e.forma==='szwedzki'?'Szwedzki':'Serwowany'}</span>${(e.dania.length>7?e.dania.slice(0,6):e.dania).map(x=>`<span class="pill${dishByName(x)?'':' unk'}">${esc(x)}</span>`).join('')}${more}${e.uwagi?`<em class="uw">${esc(e.uwagi)}</em>`:''}</td>`; }).join('')+'</tr>'; });
  h+='</tbody></table></div>'; $('mnBody').innerHTML=h;
  $('mnPrev').onclick=()=>{ MN.week=addDays(MN.week,-7); drawHarm(); }; $('mnNext').onclick=()=>{ MN.week=addDays(MN.week,7); drawHarm(); };
  $('mnToday').onclick=()=>{ MN.week=mondayOf(t0); MN.day=(new Date(t0+'T12:00:00Z').getUTCDay()+6)%7; drawHarm(); };
  document.querySelectorAll('#mnDla button').forEach(b=>b.onclick=()=>{ MN.dla=b.dataset.v; drawHarm(); });
  $('mnRare').onchange=e=>{ MN.showRare=e.target.checked; drawHarm(); };
  $('mnCopyW').onclick=copyWeek; bindViewSeg();
  document.querySelectorAll('.mndays button').forEach(b=>b.onclick=()=>{ MN.day=+b.dataset.i; drawHarm(); });
  $('mnBody').querySelectorAll('td.mc').forEach(td=>{ td.onclick=()=>pickOpen(td.dataset.d,td.dataset.m); td.onkeydown=e=>{ if(e.key==='Enter') pickOpen(td.dataset.d,td.dataset.m); }; });
  $('mnBody').querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>{ const d=b.dataset.copy; MN.clip=POSILKI.concat(RZADKIE).map(m=>[m,entry(d,m)]).filter(x=>x[1]); status(`Skopiowano ${dlabel(d)} (${MN.clip.length} posiłków). Kliknij ⎘ przy innym dniu.`); drawHarm(); });
  $('mnBody').querySelectorAll('[data-paste]').forEach(b=>b.onclick=()=>{ if(!MN.clip) return; const d=b.dataset.paste; MN.clip.forEach(([m,e])=>setRow('Menu',`${pl(d)}|${m}|${MN.dla}`,[pl(d),m,MN.dla,e.forma,e.dania.join(' | '),e.uwagi])); status(`Wklejono do: ${dlabel(d)}.`); drawHarm(); }); }
function copyWeek(){ const days=Array.from({length:7},(_,i)=>addDays(MN.week,i)); const src=[]; days.forEach(d=>POSILKI.concat(RZADKIE).forEach(m=>{ const e=entry(d,m); if(e) src.push([d,m,e]); }));
  if(!src.length){ status('W tym tygodniu nie ma jeszcze menu.',true); return; }
  const clash=src.filter(([d,m])=>entry(addDays(d,7),m)).length;
  if(!confirm(`Skopiować ${src.length} posiłków (${MN.dla}) na następny tydzień?`+(clash?`\n${clash} posiłków w następnym tygodniu zostanie nadpisanych.`:''))) return;
  src.forEach(([d,m,e])=>{ const n=addDays(d,7); setRow('Menu',`${pl(n)}|${m}|${MN.dla}`,[pl(n),m,MN.dla,e.forma,e.dania.join(' | '),e.uwagi]); });
  MN.week=addDays(MN.week,7); drawHarm(); status('Skopiowano menu na następny tydzień.'); }

/* Wybór dań na posiłek */
function pickOpen(d,m){ const e=entry(d,m); MN.pick={d,m,forma:e?e.forma:(m==='Śniadanie'||m==='Kolacja'?'szwedzki':'serwowany'),sel:e?e.dania.slice():[],uwagi:e?e.uwagi:'',q:'',kat:''};
  $('pkTitle').textContent=`${dlabel(d)} · ${m} · ${DLA[MN.dla]}`; $('pkUw').value=MN.pick.uwagi; $('pkQ').value=''; drawPick(); $('pickDlg').showModal(); $('pkQ').focus(); }
function drawPick(){ const P=MN.pick, all=dishes().filter(x=>x.dla==='wszyscy'||x.dla===MN.dla), kats=[...new Set(all.map(x=>x.kat))].sort((a,b)=>a.localeCompare(b,'pl')), q=norm(P.q);
  setSeg('pkForma',P.forma);
  $('pkKats').innerHTML=`<button type="button" data-k=""${P.kat?'':' class="on"'}>Wszystkie</button>`+kats.map(k=>`<button type="button" data-k="${esc(k)}"${k===P.kat?' class="on"':''}>${catIcon(k)} ${esc(k)}</button>`).join('');
  const list=all.filter(x=>(!P.kat||x.kat===P.kat)&&(!q||norm(x.nazwa).includes(q)));
  const exact=q&&dishes().some(x=>norm(x.nazwa)===q);
  const btn=x=>{ const on=P.sel.some(s=>norm(s)===norm(x.nazwa)); return `<button type="button" class="pki${on?' on':''}" data-n="${esc(x.nazwa)}"><span>${esc(x.nazwa)}</span>${x.al.length?`<small>${x.al.join(',')}</small>`:''}${on?'<b>✓</b>':''}</button>`; };
  $('pkList').innerHTML=(P.kat?list.map(btn).join(''):kats.map(k=>{ const l=list.filter(x=>x.kat===k); return l.length?`<div class="pkgr"><h5>${catIcon(k)} ${esc(k)}</h5><div class="pkgl">${l.map(btn).join('')}</div></div>`:''; }).join(''))+(q&&!exact?`<button type="button" class="pkadd" data-new="1">+ Dodaj „${esc(P.q.trim())}” do bazy dań</button>`:'')||'<p class="note">Brak dań. Wpisz nazwę, aby dodać nowe.</p>';
  $('pkSel').innerHTML=P.sel.length?P.sel.map((s,i)=>`<li><span class="${dishByName(s)?'':'unk'}">${i+1}. ${esc(s)}</span><button type="button" class="ic" data-up="${i}" aria-label="W górę"${i?'':' disabled'}>↑</button><button type="button" class="ic" data-dn="${i}" aria-label="W dół"${i<P.sel.length-1?'':' disabled'}>↓</button><button type="button" class="ic" data-rm="${i}" aria-label="Usuń">✕</button></li>`).join(''):'<li class="muted">Kliknij dania z listy po lewej.</li>';
  $('pkCount').textContent=P.sel.length; }
document.querySelectorAll('#pkForma button').forEach(b=>b.onclick=()=>{ MN.pick.forma=b.dataset.v; drawPick(); });
$('pkQ').addEventListener('input',e=>{ MN.pick.q=e.target.value; drawPick(); });
$('pkQ').addEventListener('keydown',e=>{ if(e.key!=='Enter') return; e.preventDefault(); const q=norm(MN.pick.q), bs=[...$('pkList').querySelectorAll('.pki:not(.on)')], sc=b=>{ const n=norm(b.dataset.n); return n===q?0:n.startsWith(q)?1:n.split(/\s+/).some(w=>w.startsWith(q))?2:3; }; bs.sort((a,b)=>sc(a)-sc(b)); const f=bs[0]||$('pkList').querySelector('.pkadd'); if(f) f.click(); if(MN.pick.q){ MN.pick.q=''; $('pkQ').value=''; drawPick(); } });
$('pkKats').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; MN.pick.kat=b.dataset.k; drawPick(); });
$('pkList').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const P=MN.pick;
  if(b.dataset.new){ const n=P.q.trim(); dishOpen(null,n,nazwa=>{ P.sel.push(nazwa); P.q=''; $('pkQ').value=''; if(!$('pickDlg').open) $('pickDlg').showModal(); drawPick(); }); return; }
  const n=b.dataset.n, i=P.sel.findIndex(s=>norm(s)===norm(n)); if(i>=0) P.sel.splice(i,1); else P.sel.push(n); drawPick(); });
$('pkSel').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const S2=MN.pick.sel, d=b.dataset;
  if(d.rm!==undefined) S2.splice(+d.rm,1); else if(d.up!==undefined){ const i=+d.up; [S2[i-1],S2[i]]=[S2[i],S2[i-1]]; } else if(d.dn!==undefined){ const i=+d.dn; [S2[i+1],S2[i]]=[S2[i],S2[i+1]]; } drawPick(); });
$('pickForm').addEventListener('submit',e=>{ setTimeout(()=>{ if(MN.sub==='harm') drawHarm(); },0); const v=e.submitter&&e.submitter.value; if(v==='cancel') return; const P=MN.pick, k=`${pl(P.d)}|${P.m}|${MN.dla}`;
  if(v==='clear'||!P.sel.length){ if(entry(P.d,P.m)) setRow('Menu',k,null); }
  else setRow('Menu',k,[pl(P.d),P.m,MN.dla,P.forma,P.sel.join(' | '),$('pkUw').value.trim()]);
  drawHarm(); });
window.addEventListener('resize',()=>{ if(document.body.classList.contains('menu-on')&&MN.sub==='harm'&&MN.view==='tydz') drawHarm(); });
/* ---------- Posiłki grup: widok dnia z kartami posiłków ---------- */
function drawDay(){ if(MN.dayIso==null) MN.dayIso=today(); const t0=today(), wk=mondayOf(MN.dayIso), days=Array.from({length:7},(_,i)=>addDays(wk,i));
  const st=mealStats(MN.dayIso), used=RZADKIE.filter(m=>entry(MN.dayIso,m)||st[m]), meals=POSILKI.concat(MN.showRare?RZADKIE:used);
  const cnt=d=>POSILKI.concat(RZADKIE).filter(m=>{ const e=entry(d,m); return e&&e.dania.length; }).length;
  let h=`<div class="mnbar"><button id="dPrev" class="btn" aria-label="Poprzedni tydzień">‹</button><div class="dstrip">${days.map(d=>{ const x=new Date(d+'T12:00:00Z'), n=cnt(d); return `<button data-d="${d}" class="${d===MN.dayIso?'on':''}${d===t0?' today':''}"><small>${WD[x.getUTCDay()].slice(0,3)}</small><b>${x.getUTCDate()}.${String(x.getUTCMonth()+1).padStart(2,'0')}</b><i>${n?'●'.repeat(Math.min(n,4)):'·'}</i></button>`; }).join('')}</div><button id="dNext" class="btn" aria-label="Następny tydzień">›</button><button id="dToday" class="btn">Dziś</button>
    <span class="seg" id="mnDla"><button data-v="dzieci"${MN.dla==='dzieci'?' class="on"':''}>Dzieci</button><button data-v="dorośli"${MN.dla==='dorośli'?' class="on"':''}>Dorośli</button></span>${viewSeg()}
    <span class="grow"></span><button id="dCopy" class="btn" title="Kopiuj menu tego dnia">⧉ Kopiuj dzień</button><button id="dPaste" class="btn"${MN.clip?'':' disabled'}>⎘ Wklej</button><label class="mnrare"><input type="checkbox" id="mnRare"${MN.showRare?' checked':''}> Pozostałe posiłki</label></div>`;
  h+=`<h3 class="dtitle">${esc(dlabel(MN.dayIso))}</h3>`;
  if(!dishes().length) h+='<p class="note">Najpierw dodaj dania w dziale „📖 Dania” (możesz wczytać przykładową listę).</p>';
  h+='<div class="mcards">'+meals.map(m=>{ const e=entry(MN.dayIso,m), s2=st[m], forma=e?e.forma:(m==='Śniadanie'||m==='Kolacja'?'szwedzki':'serwowany');
    const info=s2?`${s2.times.length?'🕒 '+s2.times.join(', ')+' · ':''}👥 ${s2.kids} dz + ${s2.adults} dor · ${s2.groups} ${s2.groups===1?'grupa':'grup'}${s2.hub?' (w tym AS Hub: '+s2.hub+')':''}`:'brak grup w kolorowance';
    return `<section class="mcard${e&&e.dania.length?'':' none'}" data-m="${m}"><div class="mch"><span class="mico">${MEAL_IKO[m]||'🍽'}</span><div class="mct"><b>${m}</b><small>${esc(info)}</small></div><span class="grow"></span>
      <span class="seg sm"><button data-f="szwedzki"${forma==='szwedzki'?' class="on"':''}>Szwedzki</button><button data-f="serwowany"${forma==='serwowany'?' class="on"':''}>Serwowany</button></span></div>
      <div class="mtiles" tabindex="0" role="button" aria-label="Wybierz dania: ${m}">${e&&e.dania.length?e.dania.map(x=>{ const d=dishByName(x); return `<span class="dtile${d?'':' unk'}"><i>${catIcon(d&&d.kat)}</i>${esc(x)}${d&&d.al.length?`<em>${d.al.join(',')}</em>`:''}</span>`; }).join(''):'<span class="mempty">+ Dodaj dania</span>'}</div>
      ${e&&e.uwagi?`<p class="muw">${esc(e.uwagi)}</p>`:''}${e&&e.zmiana?`<p class="zmb"><b>⟳ ZMIANA ${esc(e.zmiana.t)}</b>${e.zmiana.prev.length?` · było: <s>${esc(e.zmiana.prev.join(', '))}</s>`:''}</p>`:''}
      <div class="mcf">${e&&e.dania.length?`<button class="btn" data-win="${m}">🏷 Winietki</button>`:''}<button class="btn" data-edit="${m}">✎ Dania</button>${forma==='szwedzki'?`<button class="primary" data-szwed="${m}">🍽 Ustaw szweda</button>`:''}</div></section>`; }).join('')+'</div>';
  $('mnBody').innerHTML=h;
  $('dPrev').onclick=()=>{ MN.dayIso=addDays(MN.dayIso,-7); drawDay(); }; $('dNext').onclick=()=>{ MN.dayIso=addDays(MN.dayIso,7); drawDay(); }; $('dToday').onclick=()=>{ MN.dayIso=today(); drawDay(); };
  document.querySelectorAll('.dstrip button').forEach(b=>b.onclick=()=>{ MN.dayIso=b.dataset.d; MN.week=mondayOf(MN.dayIso); drawDay(); });
  document.querySelectorAll('#mnDla button').forEach(b=>b.onclick=()=>{ MN.dla=b.dataset.v; drawDay(); }); bindViewSeg();
  $('mnRare').onchange=e=>{ MN.showRare=e.target.checked; drawDay(); };
  $('dCopy').onclick=()=>{ const d=MN.dayIso; MN.clip=POSILKI.concat(RZADKIE).map(m=>[m,entry(d,m)]).filter(x=>x[1]); status(`Skopiowano ${dlabel(d)}. Wybierz inny dzień i kliknij „Wklej”.`); drawDay(); };
  $('dPaste').onclick=()=>{ if(!MN.clip) return; const d=MN.dayIso; MN.clip.forEach(([m,e])=>setRow('Menu',`${pl(d)}|${m}|${MN.dla}`,[pl(d),m,MN.dla,e.forma,e.dania.join(' | '),e.uwagi])); status(`Wklejono do: ${dlabel(d)}.`); drawDay(); };
  $('mnBody').querySelectorAll('.mcard').forEach(c=>{ const m=c.dataset.m, open=()=>pickOpen(MN.dayIso,m);
    c.querySelector('.mtiles').onclick=open; c.querySelector('.mtiles').onkeydown=e=>{ if(e.key==='Enter') open(); }; c.querySelector('[data-edit]').onclick=open;
    c.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ const e=entry(MN.dayIso,m); setRow('Menu',`${pl(MN.dayIso)}|${m}|${MN.dla}`,[pl(MN.dayIso),m,MN.dla,b.dataset.f,e?e.dania.join(' | '):'',e?e.uwagi:'']); drawDay(); });
    const wn=c.querySelector('[data-win]'); if(wn) wn.onclick=()=>{ const e=entry(MN.dayIso,m); if(e&&window.WINIETKI) WINIETKI.printDishes(e.dania,{tytul:`${m} ${pl(MN.dayIso)}`,meal:m,date:MN.dayIso}); };
    const sz=c.querySelector('[data-szwed]'); if(sz) sz.onclick=()=>{ if(window.BUFFET) BUFFET.openFor(MN.dayIso,m); }; }); }
window.MENU={ZM,pick:(d,m,dla)=>{ if(dla) MN.dla=dla; pickOpen(d,m); },loadTab,setRow,rows,mealStats,POSILKI,T:MN.T,redraw:()=>{ try{ draw(); }catch(e){} },dishes,entry:(d,m,dla)=>{ const o=MN.dla; MN.dla=dla||o; const e=entry(d,m); MN.dla=o; return e; },ALERGENY,load:()=>Promise.all([loadTab('Dania'),loadTab('Menu')])};
})();
