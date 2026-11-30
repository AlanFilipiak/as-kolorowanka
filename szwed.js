'use strict';
/* Szwedzki stół: kompozycja naczyń na stanowisku (osobno dla śniadania, obiadu, kolacji) */
(()=>{
const NACZ={ // wymiary w cm, kształt: r = okrągłe, e = owal, k = prostokąt
  warnik:{n:'Podgrzewacz (chafing)',w:62,h:36,s:'k',i:'♨️'}, gn11:{n:'Bemar GN 1/1',w:53,h:33,s:'k',i:'🟫'}, gn12:{n:'Bemar GN 1/2',w:33,h:27,s:'k',i:'▫️'},
  kociol:{n:'Kociołek do zupy',w:40,h:40,s:'r',i:'🥣'}, polmisek:{n:'Półmisek',w:45,h:30,s:'e',i:'🍽'}, misa:{n:'Misa / salaterka',w:30,h:30,s:'r',i:'🥗'},
  patera:{n:'Patera',w:32,h:32,s:'r',i:'🍰'}, kosz:{n:'Kosz pieczywa',w:35,h:25,s:'k',i:'🍞'}, dystr:{n:'Dystrybutor napojów',w:26,h:26,s:'r',i:'🥤'},
  termos:{n:'Termos (kawa/herbata)',w:20,h:20,s:'r',i:'☕'}, talerze:{n:'Talerze',w:30,h:30,s:'r',i:'⚪'}, miseczki:{n:'Miseczki',w:25,h:25,s:'r',i:'🥛'},
  sztucce:{n:'Sztućce',w:30,h:20,s:'k',i:'🍴'}, serwetki:{n:'Serwetki',w:18,h:18,s:'k',i:'🧻'}, kwiaty:{n:'Kwiaty',w:25,h:25,s:'r',i:'💐'},
  dekor:{n:'Dekoracja',w:30,h:30,s:'r',i:'✨'}, tabl:{n:'Tabliczka / winietka',w:10,h:6,s:'k',i:'🏷'}, lod:{n:'Misa z lodem',w:35,h:35,s:'r',i:'🧊'}};
const DOD=['talerze','miseczki','sztucce','serwetki','kwiaty','dekor','tabl','lod','termos'];
const auto=kat=>{ const k=norm(kat||''); if(/zup/.test(k)) return 'kociol'; if(/glown|główn/.test(k)) return 'warnik'; if(/dodat/.test(k)) return 'gn11'; if(/surow|surów|salat|sałat/.test(k)) return 'misa'; if(/pieczyw/.test(k)) return 'kosz'; if(/napoj|napój/.test(k)) return 'dystr'; if(/deser|ciast/.test(k)) return 'patera'; return 'polmisek'; };
const POS=['Śniadanie','Obiad','Kolacja'];
const B={t:null,meal:'Śniadanie',date:null,sel:null,drag:null};
const st=()=>{ const H=halls(); for(const h of H.halls){ const t=h.tables.find(x=>x.id===B.tid); if(t) return {h,t}; } return null; };
const lay=t=>{ t.bufet=t.bufet||{}; return t.bufet[B.meal]||(t.bufet[B.meal]=[]); };
function menuDishes(){ if(!window.MENU) return []; const out=[]; ['dzieci','dorośli'].forEach(dla=>{ const e=MENU.entry(B.date,B.meal,dla); if(e) e.dania.forEach(x=>{ if(!out.includes(x)) out.push(x); }); }); return out; }
const dish=n=>window.MENU?MENU.dishes().find(d=>norm(d.nazwa)===norm(n)):null;

function open(tid,date,meal){ B.tid=tid; B.date=date||B.date||new Date().toISOString().slice(0,10); if(meal&&POS.includes(meal)) B.meal=meal; B.sel=null; const s=st(); if(!s) return;
  $('bzDate').value=B.date; $('bzW').value=s.t.w; $('bzH').value=s.t.h; $('bzTitle').textContent=`🍽 ${s.t.label||'Szwedzki stół'} · sala ${s.h.name}`; $('bzDlg').showModal(); draw(); }
function openFor(date,meal){ const L=[]; halls().halls.forEach(h=>h.tables.forEach(t=>{ if(window.isSzwed(t)) L.push({h,t}); }));
  if(!L.length){ status('Na żadnej sali nie ma stołu szwedzkiego. W zakładce Sala: Wstaw przedmiot → Szwedzki stół.',true); return; }
  if(L.length===1){ open(L[0].t.id,date,meal); return; }
  $('bzPickList').innerHTML=L.map(x=>`<button type="button" class="btn wide" data-t="${esc(x.t.id)}">${esc(x.t.label||'Szwedzki stół')} – sala ${esc(x.h.name)} (${x.t.w}×${x.t.h} cm)</button>`).join('');
  $('bzPickList').onclick=e=>{ const b=e.target.closest('[data-t]'); if(!b) return; $('bzPick').close(); open(b.dataset.t,date,meal); };
  $('bzPick').showModal(); }
function save(){ if(typeof changed==='function') changed(); }

function draw(){ const s=st(); if(!s) return; const t=s.t, L=lay(t), dir=t.bufetDir||'lr';
  document.querySelectorAll('#bzMeal button').forEach(b=>b.classList.toggle('on',b.dataset.v===B.meal));
  // lista dań z menu
  const md=menuDishes(), placed=new Set(L.filter(x=>x.d).map(x=>norm(x.d)));
  $('bzDishes').innerHTML=md.length?md.map(n=>{ const ok=placed.has(norm(n)), d=dish(n); return `<button type="button" class="bzd${ok?' ok':''}" data-n="${esc(n)}">${ok?'✓':'＋'} <span>${esc(n)}</span><small>${NACZ[auto(d&&d.kat)].i}</small></button>`; }).join(''):`<p class="note">Brak menu na ${esc(B.meal.toLowerCase())} ${esc(pl(B.date))}. Ustaw dania w Gastro → Posiłki grup albo dodaj naczynia ręcznie.</p>`;
  $('bzExtra').innerHTML=DOD.map(k=>`<button type="button" class="bzx" data-k="${k}" title="${NACZ[k].n}">${NACZ[k].i}<small>${NACZ[k].n}</small></button>`).join('');
  // plan stołu
  const M=30, W=t.w+2*M, H=t.h+2*M+30;
  const ord=L.filter(x=>x.d).slice().sort((a,b)=>dir==='lr'?a.x-b.x:b.x-a.x);
  let svg=`<svg id="bzSvg" viewBox="${-M} ${-M} ${W} ${H}" preserveAspectRatio="xMidYMid meet"><rect class="bzt" x="0" y="0" width="${t.w}" height="${t.h}" rx="4"/>`;
  svg+=`<g class="bzar"><line x1="${dir==='lr'?10:t.w-10}" y1="${t.h+18}" x2="${dir==='lr'?t.w-10:10}" y2="${t.h+18}"/><text x="${t.w/2}" y="${t.h+14}">kierunek gości</text></g>`;
  L.forEach(it=>{ const n=NACZ[it.k]||NACZ.polmisek, w=n.w, h=n.h, no=ord.indexOf(it)+1;
    const shp=n.s==='r'?`<circle r="${w/2}"/>`:n.s==='e'?`<ellipse rx="${w/2}" ry="${h/2}"/>`:`<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="3"/>`;
    svg+=`<g class="bzi${B.sel===it.id?' sel':''}${it.d?'':' dod'}" data-id="${it.id}" transform="translate(${it.x} ${it.y}) rotate(${it.r||0})">${shp}<text class="bzic" y="${it.d?-2:4}">${n.i}</text>${it.d?`<text class="bzn" y="${Math.min(h/2,16)+0}">${esc(it.d.length>16?it.d.slice(0,15)+'…':it.d)}</text>`:''}${no?`<g transform="translate(${-w/2+5} ${-h/2+5})"><circle class="bzno" r="6"/><text class="bznot" y="2.5">${no}</text></g>`:''}</g>`; });
  svg+='</svg>'; $('bzCanvas').innerHTML=svg;
  // panel zaznaczonego
  const it=L.find(x=>x.id===B.sel);
  $('bzProps').innerHTML=it?`<label class="if"><span>Naczynie</span><select id="bzK">${Object.entries(NACZ).map(([k,v])=>`<option value="${k}"${k===it.k?' selected':''}>${v.i} ${v.n} (${v.w}×${v.h})</option>`).join('')}</select></label>
    <label class="if"><span>Danie</span><input id="bzD" list="bzDl" value="${esc(it.d||'')}"><datalist id="bzDl">${md.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
    <div class="mnbar"><button type="button" id="bzRot" class="btn">⟳ Obróć</button><button type="button" id="bzDel" class="btn danger">Usuń</button></div>`:'<p class="note">Kliknij naczynie, aby zmienić typ lub danie. Przeciągnij, aby przesunąć. R obraca, Delete usuwa.</p>';
  if(it){ $('bzK').onchange=e=>{ it.k=e.target.value; clampIt(it,t); save(); draw(); }; $('bzD').onchange=e=>{ it.d=e.target.value.trim(); save(); draw(); }; $('bzRot').onclick=()=>{ rot(it,t); }; $('bzDel').onclick=()=>{ del(it); }; }
  $('bzInfo').textContent=`${L.filter(x=>x.d).length} dań · ${L.filter(x=>!x.d).length} dodatków · stół ${t.w}×${t.h} cm`;
  $('bzDir').textContent=dir==='lr'?'Kierunek: od lewej →':'Kierunek: ← od prawej'; }
function clampIt(it,t){ const n=NACZ[it.k]||NACZ.polmisek, rr=((it.r||0)%180)!==0, w=(rr?n.h:n.w)/2, h=(rr?n.w:n.h)/2; it.x=Math.max(w,Math.min(t.w-w,it.x)); it.y=Math.max(h,Math.min(t.h-h,it.y)); }
function freeX(t,k){ const L=lay(t), n=NACZ[k], dir=t.bufetDir||'lr'; const used=L.map(x=>{ const m=NACZ[x.k]||NACZ.polmisek; return [x.x-m.w/2,x.x+m.w/2,x.y-m.h/2,x.y+m.h/2]; });
  const y=k&&DOD.includes(k)?Math.min(t.h-n.h/2-2,t.h*0.78):t.h/2;
  for(let i=0;i<=t.w;i+=5){ const x=dir==='lr'?n.w/2+2+i:t.w-n.w/2-2-i; if(x<n.w/2||x>t.w-n.w/2) continue; const b=[x-n.w/2,x+n.w/2,y-n.h/2,y+n.h/2]; if(!used.some(u=>u[0]<b[1]+3&&u[1]>b[0]-3&&u[2]<b[3]&&u[3]>b[2])) return {x,y}; }
  return {x:t.w/2,y}; }
function add(k,d){ const s=st(); if(!s) return; const t=s.t, p=freeX(t,k), it={id:'n'+Date.now()+Math.floor(Math.random()*999),k,x:p.x,y:p.y,r:0}; if(d) it.d=d; clampIt(it,t); lay(t).push(it); B.sel=it.id; save(); draw(); }
function rot(it,t){ it.r=((it.r||0)+90)%360; clampIt(it,t); save(); draw(); }
function del(it){ const L=lay(st().t); L.splice(L.indexOf(it),1); B.sel=null; save(); draw(); }

$('bzDishes').addEventListener('click',e=>{ const b=e.target.closest('[data-n]'); if(!b) return; const n=b.dataset.n, L=lay(st().t), ex=L.find(x=>x.d&&norm(x.d)===norm(n)); if(ex){ B.sel=ex.id; draw(); return; } const d=dish(n); add(auto(d&&d.kat),n); });
$('bzExtra').addEventListener('click',e=>{ const b=e.target.closest('[data-k]'); if(b) add(b.dataset.k); });
document.querySelectorAll('#bzMeal button').forEach(b=>b.onclick=()=>{ B.meal=b.dataset.v; B.sel=null; draw(); });
$('bzDate').onchange=e=>{ if(e.target.value){ B.date=e.target.value; draw(); } };
const dims=()=>{ const s=st(); const w=Math.max(60,Math.min(2000,+$('bzW').value||s.t.w)), h=Math.max(40,Math.min(400,+$('bzH').value||s.t.h)); s.t.w=w; s.t.h=h; Object.values(s.t.bufet||{}).forEach(L=>L.forEach(it=>clampIt(it,s.t))); save(); draw(); };
$('bzW').onchange=dims; $('bzH').onchange=dims;
$('bzDir').onclick=()=>{ const t=st().t; t.bufetDir=(t.bufetDir||'lr')==='lr'?'rl':'lr'; save(); draw(); };
$('bzAuto').onclick=()=>{ const s=st(), t=s.t, md=menuDishes(); if(!md.length){ status('Brak dań w menu tego posiłku.',true); return; }
  if(lay(t).length&&!confirm('Ułożyć od nowa? Obecne ustawienie tego posiłku zostanie zastąpione.')) return; t.bufet[B.meal]=[];
  const order=['zup','główn','glown','dodat','surów','surow','sałat','salat','śniad','sniad','pieczyw','deser','ciast','napoj','napój'];
  const rank=n=>{ const d=dish(n), k=norm(d&&d.kat||''); const i=order.findIndex(o=>k.includes(o)); return i<0?50:i; };
  if(B.meal==='Śniadanie'||B.meal==='Kolacja') add('talerze'); md.slice().sort((a,b)=>rank(a)-rank(b)).forEach(n=>{ const d=dish(n); add(auto(d&&d.kat),n); }); add('sztucce'); add('serwetki'); B.sel=null; draw(); status('Ułożono dania według kategorii. Popraw ręcznie, jeśli trzeba.'); };
$('bzCopy').onclick=()=>{ const t=st().t, src=prompt('Skopiować ustawienie z którego posiłku? (Śniadanie / Obiad / Kolacja)','Śniadanie'); if(!src||!POS.includes(src)||src===B.meal) return; t.bufet=t.bufet||{}; t.bufet[B.meal]=JSON.parse(JSON.stringify(t.bufet[src]||[])); save(); draw(); };
$('bzCards').onclick=()=>{ const t=st().t, dir=t.bufetDir||'lr', L=lay(t).filter(x=>x.d).sort((a,b)=>dir==='lr'?a.x-b.x:b.x-a.x); if(!L.length){ status('Na stole nie ma jeszcze dań.',true); return; }
  if(window.WINIETKI) WINIETKI.printDishes(L.map(x=>x.d),{tytul:`${B.meal} ${pl(B.date)}`,meal:B.meal,date:B.date}); };
$('bzPdf').onclick=async()=>{ const s=st(), svg=$('bzSvg').outerHTML.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'), L=lay(s.t), dir=s.t.bufetDir||'lr', ord=L.filter(x=>x.d).sort((a,b)=>dir==='lr'?a.x-b.x:b.x-a.x);
  const html=`<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/@page{size:297mm 210mm;margin:10mm}body{font-family:'Libre Franklin',Arial,sans-serif;color:#10223a;margin:0}h1{font-size:20px;margin:0 0 6px}svg{width:100%;height:120mm}${BZ_CSS}ol{columns:2;font-size:13px}</style></head><body><h1>${esc(s.t.label||'Szwedzki stół')} – ${esc(B.meal)} ${esc(pl(B.date))} · sala ${esc(s.h.name)}</h1>${svg}<ol>${ord.map(x=>`<li>${esc(x.d)} <small>(${esc(NACZ[x.k].n)})</small></li>`).join('')}</ol></body></html>`;
  try{ const d=await api('/api/pdf',{html,name:`Szwed ${B.meal} ${pl(B.date)}`}); if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka); }catch(e){ status(e.message,true); } };
const BZ_CSS='.bzt{fill:#f4efe6;stroke:#10314b;stroke-width:1.2}.bzi circle,.bzi ellipse,.bzi rect{fill:#fff;stroke:#10314b;stroke-width:.8}.bzi.dod circle,.bzi.dod rect,.bzi.dod ellipse{fill:#e8f6ef}.bzic{font-size:10px;text-anchor:middle}.bzn{font-size:5px;text-anchor:middle;fill:#10223a;font-weight:700}.bzno{fill:#2ecc8a}.bznot{font-size:6px;text-anchor:middle;fill:#06231a;font-weight:700}.bzar line{stroke:#2ecc8a;stroke-width:1.2;marker-end:none}.bzar text{font-size:6px;text-anchor:middle;fill:#5a6b80}';
// przeciąganie w SVG (cm)
$('bzCanvas').addEventListener('pointerdown',e=>{ const g=e.target.closest('.bzi'); const svg=$('bzSvg'); if(!svg) return; if(!g){ B.sel=null; draw(); return; }
  const t=st().t, it=lay(t).find(x=>x.id===g.dataset.id); if(!it) return; B.sel=it.id;
  const pt=ev=>{ const p=svg.createSVGPoint(); p.x=ev.clientX; p.y=ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const p0=pt(e), o={x:it.x,y:it.y}; let moved=false; g.setPointerCapture(e.pointerId);
  const mv=ev=>{ const p=pt(ev); it.x=Math.round((o.x+p.x-p0.x)); it.y=Math.round((o.y+p.y-p0.y)); clampIt(it,t); moved=true; g.setAttribute('transform',`translate(${it.x} ${it.y}) rotate(${it.r||0})`); };
  const up=()=>{ g.removeEventListener('pointermove',mv); g.removeEventListener('pointerup',up); if(moved) save(); draw(); };
  g.addEventListener('pointermove',mv); g.addEventListener('pointerup',up); });
$('bzDlg').addEventListener('keydown',e=>{ if(!B.sel||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; const t=st().t, it=lay(t).find(x=>x.id===B.sel); if(!it) return;
  if(e.key==='r'||e.key==='R'){ rot(it,t); e.preventDefault(); } if(e.key==='Delete'||e.key==='Backspace'){ del(it); e.preventDefault(); } });
window.BUFFET={open,openFor,NACZ};
})();
