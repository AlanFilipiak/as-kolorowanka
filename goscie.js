'use strict';
/* Sala → tryb „Impreza z winietkami”: lista gości (Excel / wklejenie), przypinanie miejsc, rozsadzanie, winietki, plik w Arkuszach */
(()=>{
const G={pick:null,q:'',open:true};
const hall=()=>room();
const tryb=()=>{ const h=hall(); return h.tryb||(h.tryb={grupy:true,goscie:false}); };
const guests=()=>{ const h=hall(); return h.goscie||(h.goscie=[]); };
const seatsMap=()=>{ const h=hall(); return h.miejsca||(h.miejsca={}); };
function chairs(){ computeJoins(); const out=[]; hall().tables.filter(t=>t.type==='p'||t.type==='o').sort((a,b)=>a.no-b.no).forEach(t=>{ const r=(t.rot||0)*Math.PI/180, c=Math.cos(r), s=Math.sin(r);
  geom(t).ch.forEach((p,i)=>out.push({key:t.id+':'+i,t,i,x:t.x+p.x*c-p.y*s,y:t.y+p.x*s+p.y*c,a:(p.a||0)+(t.rot||0)})); }); return out; }
const seatOf=g=>seatsMap()[g.id];
const label=key=>{ const [tid,i]=key.split(':'), t=hall().tables.find(x=>x.id===tid); return t?`st. ${t.k?'K':''}${t.no} / ${+i+1}`:'—'; };
const short=n=>{ const p=String(n).trim().split(/\s+/); return p.length>1?p[0][0]+'. '+p.slice(1).join(' '):p[0]; };
function change(){ if(typeof changed==='function') changed(); }

/* ---- nakładka na planie ---- */
const _de=window.dayEvents; window.dayEventsAll=_de; window.dayEvents=dayEvents=function(){ const r=room(); return r&&r.tryb&&r.tryb.grupy===false?[]:_de.apply(this,arguments); };
const _dp=window.drawPlan; window.drawPlan=drawPlan=function(){ _dp.apply(this,arguments); overlay(); panel(); };
function overlay(){ const svg=$('rPlan'); if(!svg) return; const old=svg.querySelector('#gstg'); if(old) old.remove(); if(!tryb().goscie) return;
  const M=seatsMap(), byKey={}; guests().forEach(g=>{ if(M[g.id]) byKey[M[g.id]]=g; });
  let h='<g id="gstg">'; chairs().forEach(c=>{ const g=byKey[c.key], sel=G.pick&&g&&g.id===G.pick;
    h+=`<circle class="gseat${g?' on':''}${sel?' sel':''}${g&&g.pin?' pin':''}" data-k="${c.key}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="21"><title>${esc(g?g.n+(g.pin?' (przypięty)':''):'wolne miejsce')}</title></circle>`;
    if(g){ const r=c.a*Math.PI/180, ox=Math.sin(r)*-34, oy=Math.cos(r)*34; h+=`<text class="gname${sel?' sel':''}" x="${(c.x+ox).toFixed(1)}" y="${(c.y+oy+4).toFixed(1)}">${esc(short(g.n).slice(0,18))}</text>`; } });
  svg.insertAdjacentHTML('beforeend',h+'</g>'); }
$('rPlan').addEventListener('pointerdown',e=>{ const s=e.target.closest&&e.target.closest('.gseat'); if(!s||!tryb().goscie) return; e.stopPropagation(); e.preventDefault(); seatClick(s.dataset.k); },true);
function seatClick(k){ const M=seatsMap(), here=guests().find(g=>M[g.id]===k);
  if(!G.pick){ if(here){ G.pick=here.id; drawPlan(); status(`Wybrano: ${here.n}. Kliknij inne miejsce, aby przesadzić (zamiana, jeśli zajęte).`); } return; }
  const g=guests().find(x=>x.id===G.pick); if(!g) return; const from=M[g.id];
  if(here&&here!==g){ if(from) M[here.id]=from; else delete M[here.id]; }
  M[g.id]=k; g.pin=true; G.pick=null; change(); status(`${g.n} → ${label(k)} (przypięty).`); }

/* ---- panel ---- */
function panel(){ let p=$('gPanel'); const on=tryb().goscie; if(!p){ p=document.createElement('div'); p.id='gPanel'; p.className='gpan'; $('rPlan').parentElement.appendChild(p); }
  p.hidden=!on; if(!on) return; const L=guests(), M=seatsMap(), q=norm(G.q), sat=L.filter(g=>M[g.id]).length, cap=chairs().length;
  const list=L.filter(g=>!q||norm(g.n).includes(q));
  p.innerHTML=`<div class="gph"><b>👥 Goście</b><small>${sat}/${L.length} posadzonych · ${cap} miejsc</small><span class="grow"></span><button class="ic" id="gMin" aria-label="Zwiń">${G.open?'–':'+'}</button></div>${G.open?`
   <div class="gpb"><label class="btn gfile">📄 Excel / CSV<input type="file" id="gFile" accept=".xlsx,.csv,.txt" hidden></label><button class="btn" id="gPaste">📋 Wklej</button><button class="btn" id="gAdd">+ Gość</button></div>
   <div class="gpb"><button class="primary" id="gAuto">🪄 Rozsadź</button><button class="btn" id="gClr">Wyczyść</button><button class="btn" id="gWin">🏷 Winietki</button></div>
   <div class="gpb"><button class="btn" id="gPdf">🖨 Lista</button><button class="btn" id="gSheet">📑 Plik w Arkuszach</button><button class="btn danger" id="gDelAll" title="Usuń listę gości">🗑</button></div>
   <input id="gQ" placeholder="Szukaj gościa" value="${esc(G.q)}"><ol class="gl">${list.map(g=>`<li class="${G.pick===g.id?'sel':''}${M[g.id]?'':' free'}" data-id="${g.id}"><span class="glp">${esc(g.lp||'')}</span><span class="gn">${esc(g.n)}</span><small>${M[g.id]?label(M[g.id]):(g.stol?'chce st. '+esc(g.stol):'bez miejsca')}</small><button class="ic gpin${g.pin?' on':''}" data-pin="${g.id}" title="${g.pin?'Przypięty – rozsadzanie go nie ruszy':'Przypnij miejsce'}" aria-label="Przypnij">📌</button></li>`).join('')||'<li class="muted">Wczytaj listę z Excela (kolumny: Lp, Imię i nazwisko, opcjonalnie Stół) albo wklej.</li>'}</ol>
   <p class="note">Kliknij gościa, potem krzesło na planie. Przesadzony gość jest przypinany (📌) – np. para młoda i świadkowie.</p>`:''}`;
  const on2=(id,fn)=>{ const e=$(id); if(e) e.onclick=fn; };
  on2('gMin',()=>{ G.open=!G.open; panel(); });
  if(!G.open) return;
  $('gFile').onchange=e=>{ const f=e.target.files[0]; if(f) importFile(f); e.target.value=''; };
  on2('gPaste',()=>{ $('gpText').value=''; $('gpDlg').showModal(); $('gpText').focus(); });
  on2('gAdd',()=>{ const n=prompt('Imię i nazwisko gościa:'); if(!n||!n.trim()) return; const L=guests(); L.push({id:'g'+Date.now(),lp:String(L.length+1),n:n.trim()}); change(); });
  on2('gAuto',autoSeat); on2('gClr',()=>{ if(!confirm('Usunąć rozsadzenie gości, którzy nie są przypięci?')) return; const M=seatsMap(); guests().forEach(g=>{ if(!g.pin) delete M[g.id]; }); change(); });
  on2('gWin',()=>{ const M=seatsMap(), L=guests().filter(g=>g.n); if(!L.length) return; const recs=L.map(g=>{ const k=M[g.id]; let stol='',m=''; if(k){ const [tid,i]=k.split(':'), t=hall().tables.find(x=>x.id===tid); stol=t?(t.k?'K':'')+t.no:''; m=String(+i+1); } return {n:g.n,stol,m,lp:g.lp}; });
    WINIETKI.printGuests(recs,{tytul:hall().name}); });
  on2('gPdf',listPdf); on2('gSheet',toSheet);
  on2('gDelAll',()=>{ if(!confirm('Usunąć całą listę gości z tej sali?')) return; hall().goscie=[]; hall().miejsca={}; change(); });
  $('gQ').oninput=e=>{ G.q=e.target.value; const pos=e.target.selectionStart; panel(); $('gQ').focus(); $('gQ').setSelectionRange(pos,pos); };
  p.querySelectorAll('.gl li[data-id]').forEach(li=>li.onclick=e=>{ if(e.target.closest('[data-pin]')) return; G.pick=G.pick===li.dataset.id?null:li.dataset.id; drawPlan(); if(G.pick) status('Kliknij krzesło na planie.'); });
  p.querySelectorAll('[data-pin]').forEach(b=>b.onclick=()=>{ const g=guests().find(x=>x.id===b.dataset.pin); g.pin=!g.pin; change(); }); }
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&G.pick){ G.pick=null; drawPlan(); } });

/* ---- rozsadzanie automatyczne ---- */
function autoSeat(){ const L=guests(), M=seatsMap(), C=chairs(); if(!L.length){ status('Brak gości.',true); return; }
  L.forEach(g=>{ if(!g.pin) delete M[g.id]; }); const used=new Set(Object.values(M));
  const free=C.filter(c=>!used.has(c.key)); let miss=0;
  L.filter(g=>!M[g.id]&&g.stol).forEach(g=>{ const c=free.find(c=>!used.has(c.key)&&String((c.t.k?'K':'')+c.t.no)===String(g.stol).replace(/^st(ół|ol)?\.?\s*/i,'')); if(c){ M[g.id]=c.key; used.add(c.key); } });
  L.filter(g=>!M[g.id]).forEach(g=>{ const c=free.find(c=>!used.has(c.key)); if(c){ M[g.id]=c.key; used.add(c.key); } else miss++; });
  change(); status(miss?`Rozsadzono. Brakuje miejsc dla ${miss} gości – dostaw stoły albo krzesła.`:`Rozsadzono ${L.length} gości (przypięci zostali na swoich miejscach).`,!!miss); }

/* ---- import: xlsx (bez bibliotek), csv, wklejka ---- */
async function unzip(buf){ const d=new DataView(buf), u8=new Uint8Array(buf); let e=-1; for(let i=u8.length-22;i>=0&&i>u8.length-70000;i--) if(d.getUint32(i,true)===0x06054b50){ e=i; break; } if(e<0) throw new Error('To nie jest plik .xlsx');
  const n=d.getUint16(e+10,true); let p=d.getUint32(e+16,true); const files={};
  for(let k=0;k<n;k++){ const meth=d.getUint16(p+10,true), csz=d.getUint32(p+20,true), nl=d.getUint16(p+28,true), xl=d.getUint16(p+30,true), cl=d.getUint16(p+32,true), off=d.getUint32(p+42,true), name=new TextDecoder().decode(u8.slice(p+46,p+46+nl));
    files[name]={meth,csz,off}; p+=46+nl+xl+cl; }
  return async name=>{ const f=files[name]; if(!f) return null; const ln=d.getUint16(f.off+26,true), lx=d.getUint16(f.off+28,true), st=f.off+30+ln+lx, raw=u8.slice(st,st+f.csz);
    if(f.meth===0) return new TextDecoder().decode(raw); const ds=new DecompressionStream('deflate-raw'); return await new Response(new Blob([raw]).stream().pipeThrough(ds)).text(); }; }
async function readXlsx(buf){ const get=await unzip(buf), P=new DOMParser(), ss=[]; const sst=await get('xl/sharedStrings.xml');
  if(sst){ const x=P.parseFromString(sst,'application/xml'); x.querySelectorAll('si').forEach(si=>ss.push([...si.querySelectorAll('t')].map(t=>t.textContent).join(''))); }
  const sh=await get('xl/worksheets/sheet1.xml'); if(!sh) throw new Error('Nie znaleziono pierwszego arkusza w pliku.');
  const x=P.parseFromString(sh,'application/xml'), rows=[]; x.querySelectorAll('sheetData row').forEach(r=>{ const row=[]; r.querySelectorAll('c').forEach(c=>{ const ref=c.getAttribute('r')||'', col=ref.replace(/\d+/g,'').split('').reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1, t=c.getAttribute('t'), v=c.querySelector('v');
    row[col]=t==='s'?ss[+(v&&v.textContent)]||'':t==='inlineStr'?[...c.querySelectorAll('t')].map(z=>z.textContent).join(''):(v?v.textContent:''); }); rows.push(Array.from(row,z=>z==null?'':String(z))); }); return rows; }
function parseText(t){ return t.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.includes('\t')?l.split('\t'):l.split(/;|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s=>s.replace(/^"|"$/g,''))); }
function toGuests(rows){ if(!rows.length) return []; let h=rows[0].map(x=>norm(x)), ci={lp:h.findIndex(x=>/^lp|^nr|^l\.p/.test(x)),n:h.findIndex(x=>/imi|nazw|gość|gosc/.test(x)),st:h.findIndex(x=>/st[oó]ł|stol/.test(x))}, body=rows.slice(1);
  if(ci.n<0){ body=rows; const numA=rows.every(r=>/^\d*$/.test(String(r[0]||'').trim())); ci={lp:numA?0:-1,n:numA?1:0,st:-1}; }
  return body.map((r,i)=>({id:'g'+Date.now().toString(36)+i,lp:ci.lp>=0?String(r[ci.lp]||'').trim():String(i+1),n:String(r[ci.n]||'').trim(),stol:ci.st>=0?String(r[ci.st]||'').trim():''})).filter(g=>g.n); }
function addGuests(L){ if(!L.length){ status('Nie znalazłem nazwisk w pliku. Kolumny: Lp, Imię i nazwisko.',true); return; }
  const cur=guests(); if(cur.length&&!confirm(`Na liście jest już ${cur.length} gości. Zastąpić ich nową listą (${L.length})?\nAnuluj = dopisz na końcu.`)) cur.push(...L); else { hall().goscie=L; hall().miejsca={}; }
  tryb().goscie=true; change(); status(`Wczytano ${L.length} gości. Kliknij „Rozsadź”, aby posadzić ich automatycznie.`); }
async function importFile(f){ try{ const rows=/\.xlsx$/i.test(f.name)?await readXlsx(await f.arrayBuffer()):parseText(await f.text()); addGuests(toGuests(rows)); }catch(e){ status('Nie udało się wczytać pliku: '+e.message,true); } }
$('gpForm').addEventListener('submit',e=>{ if(!e.submitter||e.submitter.value!=='ok') return; addGuests(toGuests(parseText($('gpText').value))); });

/* ---- wydruki i plik ---- */
function seatingRows(){ const M=seatsMap(); return guests().map(g=>{ const k=M[g.id]; let stol='',m=''; if(k){ const [tid,i]=k.split(':'), t=hall().tables.find(x=>x.id===tid); stol=t?(t.k?'K':'')+t.no:''; m=String(+i+1); } return [g.lp,g.n,stol,m]; }); }
async function listPdf(){ const R=seatingRows(), alpha=R.slice().sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'pl')), byT={}; R.forEach(r=>{ if(r[2]) (byT[r[2]]=byT[r[2]]||[]).push(r[1]); });
  const html=`<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/@page{size:210mm 297mm;margin:12mm}body{font-family:'Libre Franklin',Arial,sans-serif;color:#10223a;margin:0}h1{font-size:20px}h2{font-size:15px;border-bottom:2px solid #2ecc8a;padding-bottom:3px}.c{columns:3;font-size:11px;line-height:1.5}.c div{break-inside:avoid}.t{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:11px}.t div{border:1px solid #ccd;border-radius:6px;padding:6px;break-inside:avoid}.t b{display:block;font-size:13px}</style></head><body>
  <h1>Goście – ${esc(hall().name)}</h1><h2>Lista alfabetyczna</h2><div class="c">${alpha.map(r=>`<div>${esc(r[1])} – <b>${r[2]?'stół '+esc(r[2]):'—'}</b></div>`).join('')}</div>
  <h2>Stoły</h2><div class="t">${Object.keys(byT).sort((a,b)=>parseInt(a.replace(/\D/g,''))-parseInt(b.replace(/\D/g,''))).map(k=>`<div><b>Stół ${esc(k)}</b>${byT[k].map(esc).join('<br>')}</div>`).join('')}</div></body></html>`;
  try{ const d=await api('/api/pdf',{html,name:'Goście '+hall().name}); if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka); }catch(e){ status(e.message,true); } }
async function toSheet(){ const R=seatingRows(); if(!R.length){ status('Brak gości.',true); return; } const nazwa=prompt('Nazwa pliku w Arkuszach Google:',`Goście – ${hall().name} – ${pl(new Date().toISOString().slice(0,10))}`); if(!nazwa) return;
  status('Tworzę plik w Arkuszach…'); const d=await call({akcja:'plik_utworz',dane:{nazwa,arkusze:[{nazwa:'Goście',wiersze:[['Lp','Imię i nazwisko','Stół','Miejsce']].concat(R)}]}});
  if(!d.ok){ status(d.offline?'Brak internetu.':d.blad,true); return; } status('Utworzono plik: '+d.url); if(window.AndroidApp&&AndroidApp.openUrl) AndroidApp.openUrl(d.url); else window.open(d.url,'_blank'); }

/* ---- tryb sali (checkboxy) ---- */
$('rMode').onclick=()=>{ const t=tryb(); $('rmGrupy').checked=t.grupy!==false; $('rmGoscie').checked=!!t.goscie; $('rmTitle').textContent=`Tryb pracy: sala ${hall().name}`; $('rmDlg').showModal(); };
$('rmForm').addEventListener('submit',e=>{ if(!e.submitter||e.submitter.value!=='ok') return; const t=tryb(); t.grupy=$('rmGrupy').checked; t.goscie=$('rmGoscie').checked; G.pick=null; change(); });
window.GOSCIE={rows:seatingRows,parse:toGuests,readXlsx,parseText};
})();
