'use strict';
/* Gastro → Imprezy: lista z zakładki „imprezy” + teczka imprezy (ustalenia, plan, menu, sala, kontakty, przypomnienia, notatki) */
(()=>{
const TYPY=['Wesele','Komunia','Chrzciny','Urodziny','Osiemnastka','Jubileusz','Impreza firmowa','Konferencja','Stypa','Catering','Inna'];
const IKONA={Wesele:'💍',Komunia:'🕊️',Chrzciny:'👶',Urodziny:'🎂',Osiemnastka:'🥂',Jubileusz:'🎉','Impreza firmowa':'💼',Konferencja:'🎤',Stypa:'🕯️',Catering:'🚚',Inna:'⭐'};
const STATUSY=[['zapytanie','Zapytanie'],['wstepna','Wstępna'],['potwierdzona','Potwierdzona'],['zaliczka','Zaliczka wpłacona'],['zrealizowana','Zrealizowana'],['anulowana','Anulowana']];
const OPCJE={
  Wesele:[['poprawiny','Poprawiny','tak'],['popr_data','Poprawiny – data i godzina','txt'],['zaslubiny','Zaślubiny / ślub na miejscu','tak'],['ozdoby','Ozdoby od nas','multi',['obrusy','pokrowce na krzesła','bieżniki','kwiaty na stoły','świece','ścianka / tło','napis LOVE','balony','dekoracja stołu pary']],['tort','Tort','wyb',['nasz','klienta']],['alkohol','Alkohol','wyb',['nasz','klienta']],['muzyka','Muzyka','wyb',['DJ','zespół','brak']],['noclegi','Noclegi dla gości','tak'],['kacik','Kącik dla dzieci / animator','tak']],
  Komunia:[['tort','Tort','wyb',['nasz','klienta']],['ozdoby','Dekoracje od nas','multi',['obrusy','kwiaty','balony','dekoracja stołu dziecka']],['kacik','Kącik dla dzieci / animator','tak'],['alkohol','Alkohol','wyb',['nasz','klienta','bez']]],
  Chrzciny:[['tort','Tort','wyb',['nasz','klienta']],['ozdoby','Dekoracje od nas','multi',['obrusy','kwiaty','balony']],['kacik','Kącik dla dzieci','tak']],
  Catering:[['naczynia','Naczynia','wyb',['jednorazowe','nasze (zwrot)','klienta']],['obsluga','Obsługa kelnerska','tak'],['podgrzew','Podgrzewacze','tak']],
  '*':[['tort','Tort','wyb',['nasz','klienta','bez']],['ozdoby','Dekoracje od nas','multi',['obrusy','kwiaty','balony','świece']],['alkohol','Alkohol','wyb',['nasz','klienta','bez']],['sprzet','Sprzęt (rzutnik, nagłośnienie)','tak']]};
const MENU_WZOR={Wesele:['Przystawki na stołach','Zupa','Danie główne','Deser','Tort','Zimna płyta','Gorące danie I','Gorące danie II','Gorące danie III','Napoje'],Komunia:['Przystawki','Zupa','Danie główne','Deser','Tort','Zimna płyta','Napoje'],'*':['Przystawki','Zupa','Danie główne','Deser','Napoje']};
const P={list:null,sel:null,filtr:'nadch',q:'',T:null,edits:new Map(),timer:null,busy:false,rowTimer:{},rowEdits:{}};
const key=v=>`${v[1]}|${String(v[2]).trim()}`;
const today=()=>new Date().toISOString().slice(0,10);
const statusOf=t=>(t&&t.status)||'zapytanie';
const tecz=k=>{ const r=(P.T?P.T.wiersze:[]).find(x=>x[0]===k); if(!r) return {}; try{ return JSON.parse(r[1]||'{}'); }catch(e){ return {}; } };

/* ---- dane ---- */
async function load(){ const c=await cacheGet('imprezy'); if(c) P.list=c;
  const t=await cacheGet('tab_Imprezy_teczki'); if(t&&t.wiersze) P.T=t;
  const e=await cacheGet('tab_edits_Imprezy_teczki'); if(Array.isArray(e)) P.edits=new Map(e);
  const [d,tt]=await Promise.all([call({akcja:'imprezy_get'}),call({akcja:'tab_get',dane:{nazwa:'Imprezy_teczki'}})]);
  if(d.ok){ P.list=d.wiersze; cacheSet('imprezy',P.list); } else if(!P.list){ P.list=[]; if(!d.offline) status(d.blad,true); }
  if(tt.ok){ P.T={wiersze:tt.wiersze,hash:tt.hash}; applyT(); cacheSet('tab_Imprezy_teczki',P.T); if(P.edits.size) saveT(); } else if(!P.T) P.T={wiersze:[],hash:undefined}; }
function applyT(){ const m=new Map(P.T.wiersze.map(r=>[r[0],r])); P.edits.forEach((r,k)=>{ if(r) m.set(k,r); else m.delete(k); }); P.T.wiersze=[...m.values()]; }
function setTecz(k,obj){ P.edits.set(k,[k,JSON.stringify(obj)]); applyT(); cacheSet('tab_Imprezy_teczki',P.T); cacheSet('tab_edits_Imprezy_teczki',[...P.edits]); clearTimeout(P.timer); P.timer=setTimeout(saveT,1200); sync(); }
async function saveT(again){ if(P.busy){ clearTimeout(P.timer); P.timer=setTimeout(saveT,1500); return; } if(!P.edits.size) return; P.busy=true; sync(); const sent=new Map(P.edits);
  try{ const d=await call({akcja:'tab_set',dane:{nazwa:'Imprezy_teczki',hash:P.T.hash,wiersze:P.T.wiersze}});
    if(d.offline){ P.timer=setTimeout(saveT,60000); return; } if(!d.ok){ status(d.blad,true); return; }
    if(d.konflikt){ P.T={wiersze:d.wiersze,hash:d.hash}; applyT(); if(!again){ P.busy=false; return saveT(true); } P.timer=setTimeout(saveT,60000); return; }
    P.T.hash=d.hash; sent.forEach((r,k)=>{ if(P.edits.get(k)===r) P.edits.delete(k); }); cacheSet('tab_Imprezy_teczki',P.T); cacheSet('tab_edits_Imprezy_teczki',[...P.edits]);
  } finally{ P.busy=false; sync(); } }
function sync(){ const b=$('mnSync'); if(!b||!document.body.classList.contains('menu-on')) return; const n=P.edits.size+Object.keys(P.rowEdits).length; if(n){ b.textContent=P.busy?'Zapisuję w arkuszu…':(NET.online===false?`Czeka na internet (${n})`:'Zapisuję…'); b.className='mnsync wait'; } else { b.textContent='Zapisane w arkuszu'; b.className='mnsync'; } }
/* zapis pól z zakładki „imprezy” (kolumna → wartość), z kontrolą konfliktów */
function setCell(ev,c,v){ const s=ev.v[c-1]; if(String(s).trim()===String(v).trim()) return; const e=P.rowEdits[ev.n]||(P.rowEdits[ev.n]={nazwa:String(ev.v[2]).trim(),z:{}});
  if(!e.z[c]) e.z[c]={c,s}; e.z[c].v=v; ev.v[c-1]=v; clearTimeout(P.rowTimer[ev.n]); P.rowTimer[ev.n]=setTimeout(()=>saveRow(ev),900); sync(); }
async function saveRow(ev){ const e=P.rowEdits[ev.n]; if(!e) return; delete P.rowEdits[ev.n];
  const d=await call({akcja:'imprezy_zapisz',dane:{wiersz:ev.n>0?ev.n:undefined,nowy:ev.n<0,nazwa:ev.n>0?e.nazwa:undefined,zmiany:Object.values(e.z)}});
  if(d.offline){ P.rowEdits[ev.n]=e; P.rowTimer[ev.n]=setTimeout(()=>saveRow(ev),60000); status('Brak internetu, zapiszę zmiany imprezy później.',true); return; }
  if(!d.ok){ status(d.blad,true); return; }
  ev.n=d.wiersz; ev.v=d.v; cacheSet('imprezy',P.list);
  if(d.konflikty&&d.konflikty.length) status(`Ktoś zmienił w arkuszu: ${d.konflikty.map(k=>`kol. ${k.c} = „${k.arkusz}”`).join(', ')}. Zostawiłem wartości z arkusza.`,true);
  sync(); const b=$('mnSync'); if(b&&!P.edits.size&&!Object.keys(P.rowEdits).length){ b.textContent='Zapisane w arkuszu'; b.className='mnsync'; } }

/* ---- lista ---- */
function evDate(ev){ return iso(ev.v[1])||''; }
function reminders(t){ const r=(t.przyp||[]).filter(x=>!x.done); return {open:r.length,late:r.filter(x=>x.termin&&x.termin<today()).length}; }
function drawList(){ const t0=today(), q=norm(P.q);
  let L=P.list.map(ev=>({ev,t:tecz(key(ev.v)),d:evDate(ev)}));
  if(q) L=L.filter(x=>norm(x.ev.v.join(' ')).includes(q));
  if(P.filtr==='nadch') L=L.filter(x=>!x.d||x.d>=t0); else if(P.filtr==='arch') L=L.filter(x=>x.d&&x.d<t0);
  L.sort((a,b)=>P.filtr==='arch'?b.d.localeCompare(a.d):(a.d||'9').localeCompare(b.d||'9'));
  let h=`<div class="mnbar"><span class="seg" id="ipF"><button data-v="nadch"${P.filtr==='nadch'?' class="on"':''}>Nadchodzące</button><button data-v="wsz"${P.filtr==='wsz'?' class="on"':''}>Wszystkie</button><button data-v="arch"${P.filtr==='arch'?' class="on"':''}>Minione</button></span><input id="ipQ" placeholder="Szukaj imprezy" value="${esc(P.q)}" aria-label="Szukaj imprezy"><button id="ipNew" class="primary">+ Nowa impreza</button><button id="ipZb" class="btn" title="Wszystkie imprezy z okresu – dla kuchni (PDF)">👨‍🍳 Zbiorcze dla kuchni</button></div>`;
  if(!L.length) h+=`<p class="note">${P.list.length?'Brak imprez w tym widoku.':'Nie ma jeszcze imprez. Dodaj pierwszą – trafi do zakładki „imprezy” w arkuszu.'}</p>`;
  h+='<div class="ipl">'; let mies='';
  L.forEach(({ev,t,d})=>{ const v=ev.v, st=statusOf(t), rm=reminders(t), m=d?new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{month:'long',year:'numeric'}):'bez daty';
    if(m!==mies){ mies=m; h+=`<h4 class="iph">${esc(m)}</h4>`; }
    const dz=d?new Date(d+'T12:00:00Z'):null, ile=(+v[6]||0)+(+v[7]||0);
    h+=`<button class="ipc st-${st}" data-n="${ev.n}"><span class="ipd">${dz?`<b>${dz.getUTCDate()}</b><small>${WD[dz.getUTCDay()].slice(0,3)}</small>`:'<b>?</b>'}</span><span class="ipi">${IKONA[v[3]]||'⭐'}</span><span class="ipm"><b>${esc(v[2])}</b><small>${esc([v[3],v[4],ile?ile+' os.':'',v[15]?'odp. '+v[15]:''].filter(Boolean).join(' · '))}</small></span>${rm.open?`<span class="iprm${rm.late?' late':''}" title="Otwarte przypomnienia">⏰ ${rm.open}</span>`:''}<span class="ipst">${STATUSY.find(s=>s[0]===st)[1]}</span></button>`; });
  h+='</div>'; $('mnBody').innerHTML=h;
  document.querySelectorAll('#ipF button').forEach(b=>b.onclick=()=>{ P.filtr=b.dataset.v; drawList(); });
  $('ipQ').oninput=e=>{ P.q=e.target.value; const p=e.target.selectionStart; drawList(); $('ipQ').focus(); $('ipQ').setSelectionRange(p,p); };
  $('ipNew').onclick=newEvent; $('ipZb').onclick=zbiorcze;
  $('mnBody').querySelectorAll('.ipc').forEach(b=>b.onclick=()=>{ P.sel=+b.dataset.n; draw(); }); }
function newEvent(){ const n=-Date.now(), v=Array(16).fill(''); v[1]=pl(today()); v[2]='Nowa impreza'; v[3]='Wesele'; v[13]='Obiad';
  const ev={n,v}; P.list.push(ev); P.sel=n; const e=P.rowEdits[n]={nazwa:'',z:{}}; [[2,v[1]],[3,v[2]],[4,v[3]],[14,v[13]]].forEach(([c,x])=>e.z[c]={c,v:x}); saveRow(ev).then(()=>{ P.sel=ev.n; const k=key(ev.v); setTecz(k,{status:'zapytanie',menu:menuTpl('Wesele')}); draw(); }); draw(); }
const menuTpl=t=>(MENU_WZOR[t]||MENU_WZOR['*']).map(n=>({n,d:[]}));

/* ---- teczka ---- */
function draw(){ if(!P.list){ $('mnBody').innerHTML='<p class="note">Wczytuję imprezy…</p>'; load().then(draw); return; }
  const ev=P.list.find(x=>x.n===P.sel); if(!ev){ P.sel=null; drawList(); return; } drawTeczka(ev); }
const MEALS=['Śniadanie','Obiad','Kolacja'], TCOL={Śniadanie:11,Obiad:12,Kolacja:13};
function drawTeczka(ev){ const v=ev.v, k=key(v), t=tecz(k), typ=v[3]||'Inna', opc=OPCJE[typ]||OPCJE['*'], o=t.opcje||{}, st=statusOf(t);
  const meal=MEALS.includes(v[13])?v[13]:'Obiad', godz=v[TCOL[meal]-1]?String(v[TCOL[meal]-1]).slice(0,5):'';
  const halls=(window.hallList?hallList():[]);
  const f=(id,lab,val,attr='')=>`<label class="if"><span>${lab}</span><input id="${id}" value="${esc(val||'')}" ${attr}></label>`;
  let h=`<div class="ipt"><button id="ipBack" class="btn">‹ Imprezy</button><span class="ipti">${IKONA[typ]||'⭐'}</span><div class="iptn"><b>${esc(v[2])}</b><small>${esc(v[1])} · ${esc(typ)}${v[4]?' · '+esc(v[4]):''}</small></div><span class="grow"></span>
    <select id="ipSt" class="st-${st}" aria-label="Status">${STATUSY.map(s=>`<option value="${s[0]}"${s[0]===st?' selected':''}>${s[1]}</option>`).join('')}</select><button id="ipKuch" class="btn" title="Podsumowanie dla kuchni (PDF)">👨‍🍳 Dla kuchni</button><button id="ipForm" class="btn" title="Formularz zamówienia dla klienta (PDF)">📝 Formularz</button><button id="ipFile" class="btn">📑 Plik imprezy</button><button id="ipMail" class="primary">✉ Wyślij podsumowanie</button></div><div class="ipg">`;
  // Ustalenia
  h+=`<section class="ipb"><h4>📋 Ustalenia</h4><div class="ifg">${f('iC','Nazwa / klient',v[2],'maxlength="120"')}${f('iB','Data',v[1],'placeholder="dd.mm.rrrr"')}
    <label class="if"><span>Rodzaj</span><select id="iD">${TYPY.concat(TYPY.includes(typ)?[]:[typ]).map(x=>`<option${x===typ?' selected':''}>${esc(x)}</option>`).join('')}</select></label>
    <label class="if"><span>Sala</span><input id="iE" list="ipHalls" value="${esc(v[4])}"><datalist id="ipHalls">${halls.map(x=>`<option value="${esc(x.name)}">`).join('')}</datalist></label>
    <label class="if"><span>Pierwszy posiłek</span><select id="iN">${MEALS.map(m=>`<option${m===meal?' selected':''}>${m}</option>`).join('')}</select></label>${f('iT','Godzina',godz,'placeholder="gg:mm"')}
    ${f('iG','Dorośli',v[6],'inputmode="numeric"')}${f('iH','Dzieci',v[7],'inputmode="numeric"')}${f('iF','Czas (h)',v[5],'inputmode="decimal"')}${f('iP','Odpowiedzialny',v[15])}${f('iI','Diety',v[8])}${f('iJ','Uwagi (do kolorowanki)',v[9])}</div>
    <div class="iopt">${opc.map(([id,lab,typ2,lst])=>{ const val=o[id];
      if(typ2==='tak') return `<label class="itg"><input type="checkbox" data-o="${id}"${val?' checked':''}><span>${lab}</span></label>`;
      if(typ2==='txt') return o.poprawiny||id!=='popr_data'?`<label class="if wide"><span>${lab}</span><input data-o="${id}" value="${esc(val||'')}"></label>`:'';
      if(typ2==='wyb') return `<div class="iw"><span>${lab}</span><span class="seg">${lst.map(x=>`<button type="button" data-o="${id}" data-v="${x}"${val===x?' class="on"':''}>${x}</button>`).join('')}</span></div>`;
      return `<div class="iw wide"><span>${lab}</span><div class="mnchips">${lst.map(x=>`<label class="chip"><input type="checkbox" data-om="${id}" value="${esc(x)}"${(val||[]).includes(x)?' checked':''}><span>${esc(x)}</span></label>`).join('')}</div></div>`; }).join('')}</div></section>`;
  h+=extraHtml(v,t,typ);
  // Plan
  const plan=(t.plan||[]).slice().sort((a,b)=>String(a.g).localeCompare(String(b.g)));
  h+=`<section class="ipb"><h4>🕒 Plan imprezy</h4><ul class="ipln">${plan.map((p,i)=>`<li><input class="pg" data-i="${i}" value="${esc(p.g)}" placeholder="gg:mm" aria-label="Godzina"><input class="pc" data-i="${i}" value="${esc(p.c)}" placeholder="co się dzieje" aria-label="Punkt planu"><button class="ic" data-rmp="${i}" aria-label="Usuń">✕</button></li>`).join('')}</ul>
    <div class="ipadd"><input id="ipPg" placeholder="gg:mm" aria-label="Godzina"><input id="ipPc" placeholder="np. powitanie chlebem i solą" aria-label="Punkt planu"><button id="ipPadd" class="btn">Dodaj</button></div></section>`;
  // Menu
  const menu=t.menu||menuTpl(typ), names=(window.MENU?MENU.dishes():[]).filter(x=>x.dla!=='dzieci').map(x=>x.nazwa);
  h+=`<section class="ipb"><h4>🍽 Menu imprezy</h4><datalist id="ipDish">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>${menu.map((s,i)=>`<div class="ims"><div class="imh"><input class="imn" data-i="${i}" value="${esc(s.n)}" aria-label="Nazwa części menu"><button class="ic" data-rms="${i}" aria-label="Usuń część">✕</button></div><div class="imd">${s.d.map((x,j)=>`<span class="pill2">${esc(x)}<button class="ic" data-rmd="${i}:${j}" aria-label="Usuń danie">✕</button></span>`).join('')}<input class="imi" data-i="${i}" list="ipDish" placeholder="+ danie (Enter)" aria-label="Dodaj danie"></div></div>`).join('')}<div class="mnbar"><button id="ipSadd" class="btn">+ Część menu</button><button id="ipMwin" class="btn">🏷 Winietki dań</button></div></section>`;
  // Sala
  const hall=halls.find(x=>x.id===t.sala)||halls.find(x=>norm(x.name)===norm(v[4]));
  h+=`<section class="ipb"><h4>🪑 Sala i stoły</h4><div class="mnbar"><select id="ipHall"><option value="">— wybierz plan sali —</option>${halls.map(x=>`<option value="${esc(x.id)}"${hall&&hall.id===x.id?' selected':''}>${esc(x.name)}</option>`).join('')}</select>${hall?'<button id="ipHallOpen" class="btn">Otwórz plan sali</button>':''}</div><div id="ipThumb" class="ipth"></div></section>`;
  // Kontakty
  h+=`<section class="ipb"><h4>👥 Kontakty</h4><ul class="ipk">${(t.kont||[]).map((c,i)=>`<li><b>${esc(c.i)}</b>${c.r?` <span class="zn">${esc(c.r)}</span>`:''}<span class="grow"></span>${c.t?`<a href="tel:${esc(c.t.replace(/\s/g,''))}">📞 ${esc(c.t)}</a>`:''}${c.m?`<a href="mailto:${esc(c.m)}">✉ ${esc(c.m)}</a>`:''}<button class="ic" data-rmk="${i}" aria-label="Usuń kontakt">✕</button></li>`).join('')}</ul>
    <div class="ipadd k"><input id="ikI" placeholder="Imię i nazwisko"><input id="ikR" placeholder="Rola (np. panna młoda, DJ)"><input id="ikT" placeholder="Telefon" inputmode="tel"><input id="ikM" placeholder="E-mail" inputmode="email"><button id="ikAdd" class="btn">Dodaj</button></div></section>`;
  // Przypomnienia
  const pr=(t.przyp||[]).slice().sort((a,b)=>(a.done-b.done)||String(a.termin||'9').localeCompare(String(b.termin||'9')));
  h+=`<section class="ipb"><h4>⏰ Przypomnienia</h4><ul class="ipr">${pr.map(p=>{ const i=(t.przyp||[]).indexOf(p), late=!p.done&&p.termin&&p.termin<today(); return `<li class="${p.done?'done':''}${late?' late':''}"><label class="itg"><input type="checkbox" data-pd="${i}"${p.done?' checked':''}><span>${esc(p.x)}</span></label><span class="grow"></span>${p.termin?`<small>${pl(p.termin)}</small>`:''}<button class="ic" data-rmr="${i}" aria-label="Usuń">✕</button></li>`; }).join('')}</ul>
    <div class="ipadd"><input id="irX" placeholder="np. potwierdzić liczbę gości"><input id="irD" type="date" aria-label="Termin"><button id="irAdd" class="btn">Dodaj</button></div></section>`;
  // Notatki
  h+=`<section class="ipb"><h4>📝 Notatki</h4><textarea id="ipNote" rows="5" placeholder="Wszystko, co trzeba pamiętać…">${esc(t.notatki||'')}</textarea></section></div>`;
  $('mnBody').innerHTML=h; bindTeczka(ev,k); thumb(hall); }
function thumb(hall){ const b=$('ipThumb'); if(!b) return; if(!hall||!window.hallSnapshot){ b.innerHTML='<p class="note">Wybierz plan sali, aby dołączyć go do teczki i maila.</p>'; return; }
  try{ const s=hallSnapshot(hall.id); b.innerHTML=`<img alt="Plan sali ${esc(s.name)}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.svg)}"><small>${esc(s.name)} · ${s.tables} stołów · ${s.seats} miejsc</small>`; }catch(e){ b.innerHTML='<p class="note">Nie udało się narysować planu.</p>'; } }
function bindTeczka(ev,k){ const t=()=>tecz(k), put=fn=>{ const o=t(); fn(o); setTecz(k,o); };
  $('ipBack').onclick=()=>{ P.sel=null; drawList(); };
  $('ipSt').onchange=e=>{ put(o=>o.status=e.target.value); e.target.className='st-'+e.target.value; };
  const map={iC:3,iB:2,iD:4,iE:5,iG:7,iH:8,iF:6,iP:16,iI:9,iJ:10};
  Object.entries(map).forEach(([id,c])=>{ $(id).onchange=e=>{ let v=e.target.value.trim();
    if(id==='iB'&&v&&!/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(v)){ status('Data w formacie dd.mm.rrrr',true); return; }
    if(c===3||c===2){ const old=key(ev.v), o=tecz(old); setCell(ev,c,v); const nk=key(ev.v); if(nk!==old){ P.edits.set(old,null); setTecz(nk,o); } }
    else setCell(ev,c,v); if(id==='iD'||id==='iC'||id==='iB') drawTeczka(ev); }; });
  const mealSel=$('iN'), tm=$('iT');
  mealSel.onchange=()=>{ const old=MEALS.find(m=>ev.v[TCOL[m]-1]); if(old&&old!==mealSel.value){ const g=ev.v[TCOL[old]-1]; setCell(ev,TCOL[old],''); setCell(ev,TCOL[mealSel.value],String(g).slice(0,5)); } setCell(ev,14,mealSel.value); };
  tm.onchange=()=>{ const v=tm.value.trim(); if(v&&!/^\d{1,2}:\d{2}$/.test(v)){ status('Godzina w formacie gg:mm',true); return; } setCell(ev,TCOL[mealSel.value],v); };
  $('mnBody').querySelectorAll('[data-o]').forEach(el=>{ if(el.tagName==='BUTTON') el.onclick=()=>{ put(o=>{ o.opcje=o.opcje||{}; o.opcje[el.dataset.o]=o.opcje[el.dataset.o]===el.dataset.v?'':el.dataset.v; }); drawTeczka(ev); };
    else el.onchange=()=>{ put(o=>{ o.opcje=o.opcje||{}; o.opcje[el.dataset.o]=el.type==='checkbox'?el.checked:el.value; }); if(el.dataset.o==='poprawiny') drawTeczka(ev); }; });
  $('mnBody').querySelectorAll('[data-om]').forEach(el=>el.onchange=()=>put(o=>{ o.opcje=o.opcje||{}; const id=el.dataset.om; o.opcje[id]=[...$('mnBody').querySelectorAll(`[data-om="${id}"]:checked`)].map(x=>x.value); }));
  // plan
  const addPlan=()=>{ const g=$('ipPg').value.trim(), c=$('ipPc').value.trim(); if(!c) return; put(o=>{ o.plan=o.plan||[]; o.plan.push({g,c}); }); drawTeczka(ev); $('ipPg').focus(); };
  $('ipPadd').onclick=addPlan; $('ipPc').onkeydown=e=>{ if(e.key==='Enter') addPlan(); };
  $('mnBody').querySelectorAll('.ipln input').forEach(el=>el.onchange=()=>put(o=>{ const s=(o.plan||[]).slice().sort((a,b)=>String(a.g).localeCompare(String(b.g))), p=s[+el.dataset.i]; if(p){ if(el.classList.contains('pg')) p.g=el.value.trim(); else p.c=el.value.trim(); } o.plan=s; }));
  $('mnBody').querySelectorAll('[data-rmp]').forEach(b=>b.onclick=()=>{ put(o=>{ const s=(o.plan||[]).slice().sort((a,b)=>String(a.g).localeCompare(String(b.g))); s.splice(+b.dataset.rmp,1); o.plan=s; }); drawTeczka(ev); });
  // menu
  const menuOf=o=>o.menu||(o.menu=menuTpl(ev.v[3]));
  $('mnBody').querySelectorAll('.imi').forEach(el=>el.onkeydown=e=>{ if(e.key!=='Enter'||!el.value.trim()) return; const i=+el.dataset.i, x=el.value.trim(); put(o=>menuOf(o)[i].d.push(x)); drawTeczka(ev); const n=$('mnBody').querySelector(`.imi[data-i="${i}"]`); if(n) n.focus(); });
  $('mnBody').querySelectorAll('.imn').forEach(el=>el.onchange=()=>put(o=>menuOf(o)[+el.dataset.i].n=el.value.trim()));
  $('mnBody').querySelectorAll('[data-rmd]').forEach(b=>b.onclick=()=>{ const [i,j]=b.dataset.rmd.split(':').map(Number); put(o=>menuOf(o)[i].d.splice(j,1)); drawTeczka(ev); });
  $('mnBody').querySelectorAll('[data-rms]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.rms, s=menuOf(t())[i]; if(s&&s.d.length&&!confirm(`Usunąć część „${s.n}” razem z daniami?`)) return; put(o=>menuOf(o).splice(i,1)); drawTeczka(ev); });
  $('ipMwin').onclick=()=>{ const d=[].concat(...(t().menu||[]).map(x=>x.d)); if(!d.length){ status('Menu imprezy jest puste.',true); return; } WINIETKI.printDishes(d,{tytul:ev.v[2]}); };
  $('ipSadd').onclick=()=>{ put(o=>menuOf(o).push({n:'Nowa część',d:[]})); drawTeczka(ev); };
  // sala
  $('ipHall').onchange=e=>{ put(o=>o.sala=e.target.value); drawTeczka(ev); }; if($('ipHallOpen')) $('ipHallOpen').onclick=()=>{ const o=t(), h=(hallList().find(x=>x.id===o.sala)||hallList().find(x=>norm(x.name)===norm(ev.v[4]))); if(h) hallOpen(h.id); };
  // kontakty
  $('ikAdd').onclick=()=>{ const c={i:$('ikI').value.trim(),r:$('ikR').value.trim(),t:$('ikT').value.trim(),m:$('ikM').value.trim()}; if(!c.i&&!c.t&&!c.m){ status('Wpisz przynajmniej imię albo telefon.',true); return; } put(o=>{ o.kont=o.kont||[]; o.kont.push(c); }); drawTeczka(ev); };
  $('mnBody').querySelectorAll('[data-rmk]').forEach(b=>b.onclick=()=>{ put(o=>o.kont.splice(+b.dataset.rmk,1)); drawTeczka(ev); });
  // przypomnienia
  const addR=()=>{ const x=$('irX').value.trim(); if(!x) return; put(o=>{ o.przyp=o.przyp||[]; o.przyp.push({x,termin:$('irD').value||'',done:false}); }); drawTeczka(ev); $('irX').focus(); };
  $('irAdd').onclick=addR; $('irX').onkeydown=e=>{ if(e.key==='Enter') addR(); };
  $('mnBody').querySelectorAll('[data-pd]').forEach(el=>el.onchange=()=>{ put(o=>o.przyp[+el.dataset.pd].done=el.checked); drawTeczka(ev); });
  $('mnBody').querySelectorAll('[data-rmr]').forEach(b=>b.onclick=()=>{ put(o=>o.przyp.splice(+b.dataset.rmr,1)); drawTeczka(ev); });
  $('ipNote').onchange=e=>put(o=>o.notatki=e.target.value);
  $('ipMail').onclick=()=>mailOpen(ev,k);
  $('ipFile').onclick=()=>eventFile(ev,k); bindExtra(ev,k,put,t); }

/* ---- mail z podsumowaniem ---- */
function summaryHtml(ev,t,withImg){ const v=ev.v, o=t.opcje||{}, typ=v[3], opc=OPCJE[typ]||OPCJE['*'], st=STATUSY.find(s=>s[0]===statusOf(t))[1];
  const meal=MEALS.includes(v[13])?v[13]:'Obiad', g=v[TCOL[meal]-1]?String(v[TCOL[meal]-1]).slice(0,5):'';
  const row=(a,b)=>b?`<tr><td style="padding:4px 12px 4px 0;color:#5a6b80">${esc(a)}</td><td style="padding:4px 0"><b>${esc(b)}</b></td></tr>`:'';
  const opts=opc.map(([id,lab,tp])=>{ const x=o[id]; if(!x||(Array.isArray(x)&&!x.length)) return ''; return row(lab,tp==='tak'?'tak':Array.isArray(x)?x.join(', '):x); }).join('');
  const plan=(t.plan||[]).slice().sort((a,b)=>String(a.g).localeCompare(String(b.g)));
  const menu=(t.menu||[]).filter(s=>s.d.length);
  return `<div style="font-family:Arial,sans-serif;color:#10223a;max-width:720px"><h2 style="margin:0 0 4px">${esc(v[2])}</h2><p style="margin:0 0 14px;color:#5a6b80">${esc(v[1])} · ${esc(typ)} · status: ${esc(st)}</p>
  <h3 style="border-bottom:2px solid #2ecc8a;padding-bottom:4px">Ustalenia</h3><table style="border-collapse:collapse;font-size:14px">${row('Sala',v[4])}${row('Start',g?`${meal}, ${g}`:meal)}${row('Dorośli',v[6])}${row('Dzieci',v[7])}${row('Diety',v[8])}${row('Uwagi',v[9])}${opts}${rozlRows(v,t,row)}</table>
  ${plan.length?`<h3 style="border-bottom:2px solid #2ecc8a;padding-bottom:4px">Plan</h3><table style="border-collapse:collapse;font-size:14px">${plan.map(p=>row(p.g,p.c)).join('')}</table>`:''}
  ${menu.length?`<h3 style="border-bottom:2px solid #2ecc8a;padding-bottom:4px">Menu</h3>${menu.map(s=>`<p style="margin:6px 0"><b>${esc(s.n)}:</b> ${s.d.map(esc).join(', ')}</p>`).join('')}`:''}
  ${withImg?`<h3 style="border-bottom:2px solid #2ecc8a;padding-bottom:4px">Plan sali</h3><img src="cid:plan" style="max-width:100%;border:1px solid #dde3ea">`:''}
  <p style="margin-top:18px;color:#5a6b80;font-size:12px">W razie zmian prosimy o kontakt.</p></div>`; }
function svgToPng(svg,w){ return new Promise((res,rej)=>{ const img=new Image(); img.onload=()=>{ const r=img.height/img.width||0.7, c=document.createElement('canvas'); c.width=w; c.height=Math.round(w*r); const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); res(c.toDataURL('image/png').split(',')[1]); }; img.onerror=rej; img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); }); }
function mailOpen(ev,k){ const t=tecz(k), kont=(t.kont||[]).filter(c=>c.m);
  $('imTo').value=kont.length?kont[0].m:''; $('imSubj').value=`Podsumowanie ustaleń – ${ev.v[2]} (${ev.v[1]})`;
  $('imKont').innerHTML=kont.map(c=>`<button type="button" class="btn" data-m="${esc(c.m)}">${esc(c.i||c.m)}</button>`).join('');
  const hall=(window.hallList?hallList():[]).find(x=>x.id===t.sala); $('imPlan').checked=!!hall; $('imPlan').disabled=!hall;
  $('imPrev').innerHTML=summaryHtml(ev,t,false); P.mail={ev,k,hall}; $('mailDlg').showModal(); }
$('imKont').onclick=e=>{ const b=e.target.closest('[data-m]'); if(!b) return; const l=$('imTo').value.split(/[,; ]+/).filter(Boolean); if(!l.includes(b.dataset.m)) l.push(b.dataset.m); $('imTo').value=l.join(', '); };
$('mailForm').addEventListener('submit',async e=>{ if(!e.submitter||e.submitter.value!=='ok') return; e.preventDefault(); const M=P.mail, t=tecz(M.k);
  const to=$('imTo').value.trim(); if(!to){ status('Wpisz adres e-mail.',true); return; }
  let obraz=''; if($('imPlan').checked&&M.hall){ try{ obraz=await svgToPng(hallSnapshot(M.hall.id).svg,1400); }catch(x){ status('Nie udało się dołączyć planu sali – wysyłam bez niego.',true); } }
  $('imSend').disabled=true; status('Wysyłam e-mail…');
  const d=await call({akcja:'mail_wyslij',dane:{do:to,temat:$('imSubj').value.trim(),html:summaryHtml(M.ev,t,!!obraz),obraz,kopia:$('imCc').checked}});
  $('imSend').disabled=false;
  if(!d.ok){ status(d.offline?'Brak internetu – e-mail nie został wysłany.':d.blad,true); return; }
  $('mailDlg').close(); status(`Wysłano podsumowanie (${d.wyslano} adres.). Dzienny limit maili: zostało ${d.zostalo}.`);
  const o=tecz(M.k); o.wyslane=(o.wyslane||[]).concat([{d:new Date().toISOString().slice(0,16).replace('T',' '),do:to}]).slice(-20); setTecz(M.k,o); });

async function eventFile(ev,k){ const v=ev.v, t=tecz(k), o=t.opcje||{}, opc=OPCJE[v[3]]||OPCJE['*'], meal=MEALS.includes(v[13])?v[13]:'Obiad';
  const ust=[['Pole','Wartość'],['Nazwa',v[2]],['Data',v[1]],['Rodzaj',v[3]],['Status',STATUSY.find(s=>s[0]===statusOf(t))[1]],['Sala',v[4]],['Start',`${meal} ${v[TCOL[meal]-1]?String(v[TCOL[meal]-1]).slice(0,5):''}`],['Dorośli',v[6]],['Dzieci',v[7]],['Diety',v[8]],['Uwagi',v[9]],['Odpowiedzialny',v[15]]]
    .concat(opc.map(([id,lab,tp])=>{ const x=o[id]; return [lab,x===true?'tak':Array.isArray(x)?x.join(', '):(x||'')]; }).filter(r=>r[1])).concat(t.notatki?[['Notatki',t.notatki]]:[]);
  const ark=[{nazwa:'Ustalenia',wiersze:ust},{nazwa:'Plan',wiersze:[['Godzina','Punkt']].concat((t.plan||[]).slice().sort((a,b)=>String(a.g).localeCompare(String(b.g))).map(p=>[p.g,p.c]))},
    {nazwa:'Menu',wiersze:[['Część','Dania']].concat((t.menu||[]).filter(s=>s.d.length).map(s=>[s.n,s.d.join('\n')]))},
    {nazwa:'Kontakty',wiersze:[['Imię i nazwisko','Rola','Telefon','E-mail']].concat((t.kont||[]).map(c=>[c.i,c.r,c.t,c.m]))},
    {nazwa:'Przypomnienia',wiersze:[['Zadanie','Termin','Zrobione']].concat((t.przyp||[]).map(p=>[p.x,p.termin?pl(p.termin):'',p.done?'tak':'']))}];
  const h=(window.hallList?hallList():[]).find(x=>x.id===t.sala); if(h&&window.GOSCIE){ const H=halls(), a=H.active; H.active=h.id; const g=GOSCIE.rows(); H.active=a; if(g.length) ark.push({nazwa:'Goście',wiersze:[['Lp','Imię i nazwisko','Stół','Miejsce']].concat(g)}); }
  status('Tworzę plik imprezy w Arkuszach…'); const d=await call({akcja:'plik_utworz',dane:{nazwa:`${v[2]} – ${v[1]}`,arkusze:ark}});
  if(!d.ok){ status(d.offline?'Brak internetu.':d.blad,true); return; }
  const x=tecz(k); x.plik=d.url; setTecz(k,x); status('Utworzono plik imprezy w folderze '+d.folder+'.'); if(window.AndroidApp&&AndroidApp.openUrl) AndroidApp.openUrl(d.url); else window.open(d.url,'_blank'); }
/* ---- rozliczenie, catering, kuchnia, formularz (wzór: Panel administratora Sezon) ---- */
const FORMY=['Gotówka','Przelew','Karta','Faktura'];
const nz=x=>{ const v=parseFloat(String(x==null?'':x).replace(',','.').replace(/\s/g,'')); return isFinite(v)?v:0; };
const zl2=v=>(Math.round(v*100)/100).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł';
function rozl(v,t){ const r=t.rozl||{}, ad=nz(v[6]), dz=nz(v[7]), war=ad*nz(r.cd)+dz*nz(r.cdz)+nz(r.dow)+nz(r.inne), wpl=(r.wpl||[]).reduce((a,x)=>a+nz(x.kw),0); return {r,ad,dz,war,wpl,poz:war-wpl}; }
function rozlRows(v,t,row){ const x=rozl(v,t), c=t.cat||{}; let h='';
  if(x.war) h+=row('Wartość',zl2(x.war))+(x.wpl?row('Wpłacono',zl2(x.wpl)):'')+row('Pozostało do zapłaty',zl2(x.poz));
  if(c.on||v[3]==='Catering') h+=row('Catering',(c.tryb||'odbiór')+(c.godz?' o '+c.godz:''))+row('Adres',c.adres||'');
  return h; }
function extraHtml(v,t,typ){ const x=rozl(v,t), r=x.r, c=t.cat||{}, cat=c.on||typ==='Catering';
  const f=(id,lab,val,attr='')=>`<label class="if"><span>${lab}</span><input data-x="${id}" value="${esc(val==null?'':val)}" ${attr}></label>`;
  return `<section class="ipb"><h4>💰 Rozliczenie</h4><div class="ifg">${f('rozl.cd','Cena / os. dorosła',r.cd,'inputmode="decimal"')}${f('rozl.cdz','Cena / dziecko',r.cdz,'inputmode="decimal"')}${f('rozl.zer','Zerówki (bez opłaty)',r.zer,'inputmode="numeric"')}${f('rozl.dow','Dowóz / dopłaty',r.dow,'inputmode="decimal"')}${f('rozl.inne','Inne (np. sala, tort)',r.inne,'inputmode="decimal"')}
    <label class="if"><span>Forma rozliczenia</span><select data-x="rozl.forma"><option value=""></option>${FORMY.map(m=>`<option${m===r.forma?' selected':''}>${m}</option>`).join('')}</select></label>${f('rozl.nip','NIP',r.nip)}${f('rozl.fv','Dane do faktury',r.fv)}</div>
    <div class="ipsum"><div><small>Wartość</small><b>${zl2(x.war)}</b><em>${x.ad} × ${zl2(nz(r.cd))} + ${x.dz} × ${zl2(nz(r.cdz))}</em></div><div><small>Wpłacono</small><b>${zl2(x.wpl)}</b></div><div class="${x.poz>0?'due':'paid'}"><small>Pozostało</small><b>${zl2(x.poz)}</b></div></div>
    <ul class="ipk">${(r.wpl||[]).map((w,i)=>`<li><b>${esc(pl(w.d)||w.d)}</b><span>${esc(w.op||'wpłata')}</span><span class="grow"></span><b>${zl2(nz(w.kw))}</b><button class="ic" data-rmw="${i}" aria-label="Usuń wpłatę">✕</button></li>`).join('')}</ul>
    <div class="ipadd"><input id="iwD" type="date" aria-label="Data wpłaty"><input id="iwK" placeholder="Kwota" inputmode="decimal"><input id="iwO" placeholder="np. zaliczka, przelew"><button id="iwAdd" class="btn">Dodaj wpłatę</button></div></section>
  <section class="ipb"><h4>🚚 Catering / wydanie na wynos</h4><label class="itg"><input type="checkbox" data-xc="cat.on"${cat?' checked':''}${typ==='Catering'?' disabled':''}><span>Zamówienie z wydaniem poza salą</span></label>
    ${cat?`<div class="ifg"><div class="iw"><span>Tryb</span><span class="seg">${['odbiór','dowóz'].map(m=>`<button type="button" data-xs="cat.tryb" data-v="${m}"${(c.tryb||'odbiór')===m?' class="on"':''}>${m}</button>`).join('')}</span></div>${f('cat.godz','Godzina wydania / dowozu',c.godz,'placeholder="gg:mm"')}${f('cat.adres','Adres dostawy',c.adres)}${f('cat.km','Odległość (km)',c.km,'inputmode="decimal"')}</div>`:''}</section>`; }
function bindExtra(ev,k,put,t){ const v=ev.v, re=()=>setTimeout(()=>drawTeczka(ev),0), path=(o,p,val)=>{ const [a,b]=p.split('.'); o[a]=o[a]||{}; o[a][b]=val; };
  document.querySelectorAll('[data-x]').forEach(el=>el.onchange=()=>{ put(o=>path(o,el.dataset.x,el.value.trim())); re(); });
  document.querySelectorAll('[data-xc]').forEach(el=>el.onchange=()=>{ put(o=>path(o,el.dataset.xc,el.checked)); re(); });
  document.querySelectorAll('[data-xs]').forEach(el=>el.onclick=()=>{ put(o=>path(o,el.dataset.xs,el.dataset.v)); re(); });
  document.querySelectorAll('[data-rmw]').forEach(el=>el.onclick=()=>{ put(o=>o.rozl.wpl.splice(+el.dataset.rmw,1)); re(); });
  $('iwD').value=today(); $('iwAdd').onclick=()=>{ const kw=nz($('iwK').value); if(!kw){ $('iwK').focus(); return; }
    put(o=>{ o.rozl=o.rozl||{}; (o.rozl.wpl=o.rozl.wpl||[]).push({d:$('iwD').value||today(),kw:String(kw),op:$('iwO').value.trim()}); if(['zapytanie','wstepna','potwierdzona'].includes(statusOf(o))) o.status='zaliczka'; }); re(); };
  $('ipKuch').onclick=()=>pdfOut('Kuchnia '+v[2]+' '+v[1],kuchHtml([ev]));
  $('ipForm').onclick=async()=>{ if(window.MENU&&!MENU.T.Dania) await MENU.load(); pdfOut('Formularz '+v[2],formHtml(ev,tecz(k))); }; }
const KCSS='body{font-family:"Libre Franklin",Arial,sans-serif;color:#10223a;font-size:11pt;margin:0}h1{font-size:18pt;margin:0 0 2pt}h2{font-size:14pt;margin:0 0 4pt}.m{color:#5a6b80}.ev{border:1.5px solid #c3cfda;border-radius:10pt;padding:10pt 12pt;margin:10pt 0;break-inside:avoid}.big{display:flex;gap:16pt;margin:6pt 0}.big div{border:1px solid #d5dde6;border-radius:7pt;padding:4pt 10pt}.big b{font-size:16pt;display:block}.big small{color:#5a6b80;font-size:8.5pt}table{border-collapse:collapse;width:100%}td{padding:3pt 6pt;border-bottom:1px solid #e3e8ef;vertical-align:top}td:first-child{width:28%;color:#5a6b80}.diet{color:#b3261e;font-weight:700}.box{display:inline-block;width:10pt;height:10pt;border:1.3px solid #10223a;border-radius:2pt;margin-right:5pt;vertical-align:-1pt}.ln{border-bottom:1px solid #8a98ac;height:18pt}.cols{columns:2;column-gap:18pt}.cols div{break-inside:avoid;margin-bottom:3pt}h3{font-size:12pt;margin:12pt 0 4pt;border-bottom:2px solid #28bd7d;padding-bottom:2pt}';
function pdfOut(name,body){ const html=`<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/@page{size:A4;margin:12mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}${KCSS}</style></head><body><section>${body}</section></body></html>`;
  status('Tworzę PDF…'); api('/api/pdf',{html,name:name.replace(/[<>:"\/\\|?*]/g,'_')}).then(d=>{ if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka); }).catch(e=>status(e.message,true)); }
function kuchHtml(evs){ return evs.map(ev=>{ const v=ev.v, t=tecz(key(v)), r=t.rozl||{}, c=t.cat||{}, meal=MEALS.includes(v[13])?v[13]:'Obiad', g=v[TCOL[meal]-1]?String(v[TCOL[meal]-1]).slice(0,5):'';
    const plan=(t.plan||[]).slice().sort((a,b)=>String(a.g).localeCompare(String(b.g))), menu=(t.menu||[]).filter(s=>s.d.length);
    return `<div class="ev"><h2>${IKONA[v[3]]||'⭐'} ${esc(v[2])}</h2><div class="m">${esc(v[1])} · ${esc(v[3])} · ${esc(v[4]||'sala nieustalona')} · start: ${esc(meal)}${g?' '+g:''}</div>
    <div class="big"><div><small>Dorośli</small><b>${nz(v[6])}</b></div><div><small>Dzieci</small><b>${nz(v[7])}</b></div>${nz(r.zer)?`<div><small>Zerówki</small><b>${nz(r.zer)}</b></div>`:''}${c.on||v[3]==='Catering'?`<div><small>${esc(c.tryb||'odbiór')}</small><b>${esc(c.godz||'?')}</b></div>`:''}</div>
    <table>${v[8]?`<tr><td>Diety</td><td class="diet">⚠ ${esc(v[8])}</td></tr>`:''}${menu.map(s=>`<tr><td>${esc(s.n)}</td><td><b>${s.d.map(esc).join(', ')}</b></td></tr>`).join('')}${plan.length?`<tr><td>Plan</td><td>${plan.map(p=>`${esc(p.g)} ${esc(p.c)}`).join('<br>')}</td></tr>`:''}${(c.on||v[3]==='Catering')&&c.adres?`<tr><td>Adres</td><td>${esc(c.adres)}${c.km?' ('+esc(c.km)+' km)':''}</td></tr>`:''}${v[9]?`<tr><td>Uwagi</td><td>${esc(v[9])}</td></tr>`:''}</table></div>`; }).join('')||'<p>Brak imprez w tym okresie.</p>'; }
function zbiorcze(){ const d=$('fcDlg'); $('fcDT').textContent='Zbiorcze dla kuchni';
  $('fcDB').innerHTML=`<div class="ifg"><label class="if"><span>Od</span><input type="date" id="zbOd" value="${today()}"></label><label class="if"><span>Do</span><input type="date" id="zbDo" value="${new Date(Date.now()+6*864e5).toISOString().slice(0,10)}"></label></div>`;
  $('fcDOk').hidden=false; $('fcDOk').textContent='Utwórz PDF'; $('fcDOk').onclick=()=>{ const a=$('zbOd').value, b=$('zbDo').value; if(!a||!b) return; d.close(); $('fcDOk').textContent='Zapisz';
    const evs=P.list.filter(ev=>{ const x=evDate(ev); return x&&x>=a&&x<=b&&statusOf(tecz(key(ev.v)))!=='anulowana'; }).sort((x,y)=>evDate(x).localeCompare(evDate(y)));
    const sum=evs.reduce((s,ev)=>[s[0]+nz(ev.v[6]),s[1]+nz(ev.v[7])],[0,0]);
    pdfOut(`Kuchnia ${pl(a)}-${pl(b)}`,`<h1>Imprezy – podsumowanie dla kuchni</h1><div class="m">${pl(a)} – ${pl(b)} · ${evs.length} imprez · ${sum[0]} dorosłych + ${sum[1]} dzieci</div>`+kuchHtml(evs)); };
  d.showModal(); }
function formHtml(ev,t){ const v=ev.v, ds=(window.MENU?MENU.dishes():[]), kat=[...new Set(ds.map(d=>d.kat))];
  const ln=(l,val)=>`<tr><td>${l}</td><td>${val?`<b>${esc(val)}</b>`:'<div class="ln"></div>'}</td></tr>`;
  return `<h1>Formularz zamówienia</h1><div class="m">Prosimy o uzupełnienie i odesłanie. Zaznacz wybrane pozycje menu.</div>
  <h3>Dane zamawiającego</h3><table>${ln('Imię i nazwisko',(t.kont||[])[0]?t.kont[0].i:'')}${ln('Telefon',(t.kont||[])[0]?t.kont[0].t:'')}${ln('E-mail',(t.kont||[])[0]?t.kont[0].m:'')}${ln('Godziny kontaktu','')}${ln('NIP / dane do faktury',(t.rozl||{}).nip||'')}</table>
  <h3>Impreza</h3><table>${ln('Okoliczność',v[3])}${ln('Data',v[1])}${ln('Godzina rozpoczęcia','')}${ln('Sala / catering',v[4])}${ln('Liczba dorosłych',v[6])}${ln('Liczba dzieci',v[7])}${ln('Zerówki (do lat 3)','')}${ln('Diety, alergie',v[8])}</table>
  <h3>Menu – do wyboru</h3>${kat.map(k=>`<p><b>${esc(k)}</b></p><div class="cols">${ds.filter(d=>d.kat===k).map(d=>`<div><span class="box"></span>${esc(d.nazwa)}${d.dla==='dzieci'?' <span class="m">(dzieci)</span>':''}</div>`).join('')}</div>`).join('')||'<div class="ln"></div><div class="ln"></div><div class="ln"></div>'}
  <h3>Uwagi</h3><div class="ln"></div><div class="ln"></div><div class="ln"></div>`; }
window.IMPREZY={draw,reset:()=>{ P.sel=null; },
  ensure:async()=>{ if(!P.list||!P.T) await load(); },
  withMenu:()=>(P.list||[]).map(ev=>{ const k=key(ev.v), t=tecz(k); return {key:k,nazwa:ev.v[2]||'',data:ev.v[1]||'',typ:ev.v[3]||'',status:statusOf(t),menu:(t.menu||[]).flatMap(s=>(s.d||[]).map(d=>({d,s:s.n})))}; }).filter(x=>x.menu.length&&x.status!=='anulowana').sort((a,b)=>String(iso(a.data)||'').localeCompare(String(iso(b.data)||''))),
  kuchnia:k=>{ const ev=(P.list||[]).find(e=>key(e.v)===k); if(ev) pdfOut('Kuchnia '+ev.v[2]+' '+ev.v[1],kuchHtml([ev])); }};
})();
