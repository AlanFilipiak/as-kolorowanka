'use strict';
/* Food cost: produkty (cena opakowania → cena jednostkowa, historia cen), receptury (składniki, media, robocizna,
   koszt porcji, marża, alergeny z produktów, zdjęcie, opis), produkcja i lista zakupów z menu i liczby osób. */
(()=>{
const FC={v:'prod',q:'',kat:'',rec:null,od:null,do:null,dla:'oba',target:30};
const M=()=>window.MENU, R=t=>M().rows(t), set=(t,r)=>M().setRow(t,t==='Ceny'?`${r[0]}|${r[1]}`:r[0],r);
const AL=['Gluten','Skorupiaki','Jaja','Ryby','Orzeszki ziemne','Soja','Mleko','Orzechy','Seler','Gorczyca','Sezam','Siarczyny','Łubin','Mięczaki'];
const JM={kg:['g','kg'],l:['ml','l'],szt:['szt']}, F={g:.001,kg:1,ml:.001,l:1,szt:1};
const e=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const n=v=>{ const x=parseFloat(String(v==null?'':v).replace(',','.').replace(/\s/g,'')); return isFinite(x)?x:0; };
const zl=v=>(Math.round(v*100)/100).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł';
const num=(v,d=3)=>(Math.round(v*10**d)/10**d).toLocaleString('pl-PL',{maximumFractionDigits:d});
const dzis=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const later=f=>{ clearTimeout(later.t); later.t=setTimeout(f,0); };
const alOf=s=>String(s||'').split(/[,; ]+/).map(Number).filter(x=>x>=1&&x<=14);

/* ---------- produkty ---------- */
const P=r=>({id:r[0],nazwa:r[1]||'',kat:r[2]||'Inne',jm:JM[r[3]]?r[3]:'kg',op:n(r[4])||1,cena:n(r[5]),odpad:n(r[6]),dost:r[7]||'',al:alOf(r[8]),data:r[9]||'',uw:r[10]||'',r});
const prods=()=>R('Produkty').map(P), prodBy=id=>prods().find(p=>p.id===id);
const unitPrice=p=>p.op?p.cena/p.op:0, effPrice=p=>unitPrice(p)/Math.max(.01,1-p.odpad/100);
function prodSet(p,ch){ const r=p.r.slice(); while(r.length<11) r.push(''); const oldC=String(r[5]), oldO=String(r[4]);
  Object.entries(ch).forEach(([c,v])=>r[+c]=v);
  if(String(r[5])!==oldC||String(r[4])!==oldO){ r[9]=dzis(); if(n(r[5])) set('Ceny',[r[0],dzis(),String(r[5]),String(r[4]),r[7]||'']); }
  set('Produkty',r); }
function drawProd(box){ const ps=prods(), kats=[...new Set(ps.map(p=>p.kat))].sort((a,b)=>a.localeCompare(b,'pl'));
  const q=norm(FC.q), vis=ps.filter(p=>(!FC.kat||p.kat===FC.kat)&&(!q||norm(p.nazwa+' '+p.dost).includes(q)));
  box.innerHTML=`<div class="fctool"><input id="fcQ" placeholder="Szukaj produktu lub dostawcy" value="${e(FC.q)}"><select id="fcKat"><option value="">Wszystkie kategorie</option>${kats.map(k=>`<option${k===FC.kat?' selected':''}>${e(k)}</option>`).join('')}</select>
  <button type="button" class="primary" id="fcAddP">+ Produkt</button><button type="button" class="btn" id="fcPaste">📋 Wklej z Excela</button><span class="grow"></span><span class="note">${ps.length} produktów · cena za jednostkę liczy się z ceny opakowania</span></div>
  ${vis.length?`<div class="fctw"><table class="fct"><thead><tr><th>Nazwa</th><th>Kategoria</th><th>Jedn.</th><th>Opakowanie</th><th>Cena opak.</th><th>Cena / jedn.</th><th>Odpad %</th><th>Po odpadzie</th><th>Dostawca</th><th>Alergeny</th><th>Cena z dnia</th><th></th></tr></thead><tbody>
  ${vis.map(p=>`<tr data-id="${e(p.id)}"><td><input data-c="1" value="${e(p.nazwa)}" class="w2"></td><td><input data-c="2" value="${e(p.kat)}" list="fcKats"></td>
   <td><select data-c="3">${Object.keys(JM).map(j=>`<option${j===p.jm?' selected':''}>${j}</option>`).join('')}</select></td>
   <td><input data-c="4" value="${e(p.r[4]||'')}" class="w0" inputmode="decimal"> ${p.jm}</td><td><input data-c="5" value="${e(p.r[5]||'')}" class="w0" inputmode="decimal"> zł</td>
   <td class="r">${zl(unitPrice(p))}/${p.jm}</td><td><input data-c="6" value="${e(p.r[6]||'')}" class="w0" inputmode="decimal"></td><td class="r"><b>${zl(effPrice(p))}</b>/${p.jm}</td>
   <td><input data-c="7" value="${e(p.dost)}" list="fcDost"></td><td><button type="button" class="btn sm" data-al>${p.al.length?p.al.map(a=>`<span class="alb" title="${AL[a-1]}">${a}</span>`).join(''):'—'}</button></td>
   <td><button type="button" class="btn sm" data-hist title="Historia cen">${e(p.data||'—')} 📈</button></td><td><button type="button" class="btn sm" data-del>✕</button></td></tr>`).join('')}</tbody></table></div>`
  :`<p class="note fcempty">${ps.length?'Nic nie pasuje do filtra.':'Brak produktów. Dodaj pierwszy albo wklej listę z Excela (Nazwa, Kategoria, Jednostka, Opakowanie, Cena, Dostawca).'}</p>`}
  <datalist id="fcKats">${kats.map(k=>`<option value="${e(k)}">`).join('')}</datalist><datalist id="fcDost">${[...new Set(ps.map(p=>p.dost).filter(Boolean))].map(k=>`<option value="${e(k)}">`).join('')}</datalist>`;
  $('fcQ').oninput=ev=>{ FC.q=ev.target.value; const pos=ev.target.selectionStart; drawProd(box); const i=$('fcQ'); i.focus(); i.setSelectionRange(pos,pos); };
  $('fcKat').onchange=ev=>{ FC.kat=ev.target.value; drawProd(box); };
  $('fcAddP').onclick=()=>{ const id=nid('P'); set('Produkty',[id,'Nowy produkt',FC.kat||'Inne','kg','1','','0','','','','']); FC.q=''; drawProd(box); const i=box.querySelector(`tr[data-id="${id}"] input`); if(i){ i.focus(); i.select(); } };
  $('fcPaste').onclick=()=>pasteDlg(box);
  box.querySelectorAll('tr[data-id]').forEach(tr=>{ const p=()=>prodBy(tr.dataset.id);
    tr.querySelectorAll('[data-c]').forEach(el=>el.onchange=()=>{ prodSet(p(),{[el.dataset.c]:el.value}); later(()=>drawProd(box)); });
    tr.querySelector('[data-al]').onclick=()=>alDlg(p().al,a=>{ prodSet(p(),{8:a.join(',')}); drawProd(box); });
    tr.querySelector('[data-hist]').onclick=()=>histDlg(p());
    tr.querySelector('[data-del]').onclick=()=>{ const x=p(); const uz=recs().filter(r=>r.sk.some(s=>s.p===x.id)); if(!confirm(`Usunąć „${x.nazwa}”?`+(uz.length?`\nUżywany w recepturach: ${uz.map(r=>r.nazwa).join(', ')}`:''))) return; M().setRow('Produkty',x.id,null); drawProd(box); }; }); }

function alDlg(cur,done){ const d=$('fcDlg'); $('fcDT').textContent='Alergeny (14 głównych)';
  $('fcDB').innerHTML=`<div class="fcal">${AL.map((a,i)=>`<label class="chip"><input type="checkbox" value="${i+1}"${cur.includes(i+1)?' checked':''}><span>${i+1}. ${a}</span></label>`).join('')}</div>`;
  $('fcDOk').hidden=false; $('fcDOk').textContent='Zapisz'; $('fcDOk').onclick=()=>{ done([...d.querySelectorAll('.fcal input:checked')].map(x=>+x.value)); d.close(); }; d.showModal(); }
function histDlg(p){ const h=R('Ceny').filter(r=>r[0]===p.id).sort((a,b)=>String(b[1]).localeCompare(String(a[1]))); const d=$('fcDlg');
  $('fcDT').textContent='Historia cen: '+p.nazwa; $('fcDOk').hidden=true;
  $('fcDB').innerHTML=h.length?`<table class="fct"><thead><tr><th>Data</th><th>Cena opak.</th><th>Opakowanie</th><th>Cena / ${p.jm}</th><th>Zmiana</th><th>Dostawca</th></tr></thead><tbody>${h.map((r,i)=>{ const u=n(r[2])/(n(r[3])||1), prev=h[i+1]?n(h[i+1][2])/(n(h[i+1][3])||1):0, ch=prev?(u-prev)/prev*100:0;
    return `<tr><td>${e(r[1])}</td><td class="r">${zl(n(r[2]))}</td><td class="r">${e(r[3])} ${p.jm}</td><td class="r">${zl(u)}</td><td class="r ${ch>0?'up':ch<0?'dn':''}">${prev?(ch>0?'▲ ':'▼ ')+num(Math.abs(ch),1)+'%':''}</td><td>${e(r[4]||'')}</td></tr>`; }).join('')}</tbody></table>`:'<p class="note">Brak zapisanych zmian ceny. Historia powstaje przy każdej zmianie ceny lub opakowania.</p>';
  d.showModal(); }
function pasteDlg(box){ const d=$('fcDlg'); $('fcDT').textContent='Wklej produkty z Excela';
  $('fcDB').innerHTML='<p class="note">Kolumny: Nazwa, Kategoria, Jednostka (kg/l/szt), Opakowanie, Cena opakowania, Dostawca. Produkty o tej samej nazwie zostaną zaktualizowane.</p><textarea id="fcTa" rows="12" class="fcta"></textarea>';
  $('fcDOk').hidden=false; $('fcDOk').textContent='Zapisz'; $('fcDOk').onclick=()=>{ const ps=prods(); let a=0,u=0;
    $('fcTa').value.split(/\r?\n/).map(l=>l.split('\t')).filter(c=>c[0]&&c[0].trim()&&!/^nazwa$/i.test(c[0].trim())).forEach(c=>{ const jm=String(c[2]||'kg').trim().toLowerCase(), J=JM[jm]?jm:jm==='g'?'kg':jm==='ml'?'l':'szt';
      const ex=ps.find(p=>norm(p.nazwa)===norm(c[0]));
      if(ex){ prodSet(ex,{2:(c[1]||ex.kat).trim(),3:J,4:(c[3]||'').trim()||ex.r[4],5:(c[4]||'').trim()||ex.r[5],7:(c[5]||ex.dost).trim()}); u++; }
      else { const id=nid('P'), r=[id,c[0].trim(),(c[1]||'Inne').trim(),J,(c[3]||'1').trim(),(c[4]||'').trim(),'0',(c[5]||'').trim(),'',dzis(),'']; set('Produkty',r); if(n(r[5])) set('Ceny',[id,dzis(),r[5],r[4],r[7]]); a++; } });
    d.close(); status(`Dodano ${a}, zaktualizowano ${u} produktów.`); drawProd(box); }; d.showModal(); $('fcTa').focus(); }

/* ---------- receptury ---------- */
const recP=r=>{ let sk=[]; try{ sk=JSON.parse(r[4]||'[]'); }catch(x){} return {id:r[0],nazwa:r[1]||'',kat:r[2]||'Inne',porcje:n(r[3])||1,sk:Array.isArray(sk)?sk:[],media:n(r[5]),rob:n(r[6]),cena:n(r[7]),vat:r[8]===''||r[8]==null?8:n(r[8]),opis:r[9]||'',foto:r[10]||'',danie:r[11]||'',gram:r[12]||'',r}; };
const recs=()=>R('Receptury').map(recP), recBy=id=>recs().find(r=>r.id===id);
function cost(rc){ let sur=0; const al=new Set(), brak=[]; rc.sk.forEach(s=>{ const p=prodBy(s.p); if(!p){ brak.push(s); return; } sur+=n(s.q)*(F[s.u]||1)*effPrice(p); p.al.forEach(a=>al.add(a)); if(!p.cena) brak.push(s); });
  const tot=sur+rc.media+rc.rob, por=tot/rc.porcje, netto=rc.cena/(1+rc.vat/100);
  return {sur,tot,por,netto,marza:netto-por,marzaP:netto?(netto-por)/netto*100:0,fc:netto?por/netto*100:0,al:[...al].sort((a,b)=>a-b),brak,sug:por/(FC.target/100)*(1+rc.vat/100)}; }
function recSet(rc,ch){ const r=rc.r.slice(); while(r.length<13) r.push(''); Object.entries(ch).forEach(([c,v])=>r[+c]=v); set('Receptury',r); }
function drawRec(box){ const rs=recs(), q=norm(FC.q), vis=rs.filter(r=>!q||norm(r.nazwa+' '+r.kat).includes(q)); if(FC.rec&&!recBy(FC.rec)) FC.rec=null;
  box.innerHTML=`<div class="fcrec"><div class="fcrl"><div class="fctool"><input id="fcQ" placeholder="Szukaj receptury" value="${e(FC.q)}"><button type="button" class="primary" id="fcAddR">+ Receptura</button></div>
   <div class="fclist">${vis.map(r=>{ const c=cost(r); return `<button type="button" data-id="${e(r.id)}" class="${r.id===FC.rec?'on':''}">${r.foto?`<img src="${e(r.foto)}" alt="">`:'<i>🍲</i>'}<span><b>${e(r.nazwa)}</b><small>${e(r.kat)} · porcja ${zl(c.por)}${r.cena?` · FC ${num(c.fc,0)}%`:''}</small></span>${c.brak.length?'<em title="Brak ceny części produktów">!</em>':''}</button>`; }).join('')||'<p class="note">Brak receptur.</p>'}</div></div>
   <div class="fcre" id="fcRe">${FC.rec?'':'<div class="fcempty"><p class="note">Wybierz recepturę z listy albo dodaj nową. Koszt porcji liczy się z cen produktów (po odpadzie), mediów i robocizny.</p></div>'}</div></div>`;
  $('fcQ').oninput=ev=>{ FC.q=ev.target.value; const pos=ev.target.selectionStart; drawRec(box); const i=$('fcQ'); i.focus(); i.setSelectionRange(pos,pos); };
  $('fcAddR').onclick=()=>{ const id=nid('R'); set('Receptury',[id,'Nowa receptura','Inne','10','[]','0','0','','8','','','','']); FC.rec=id; drawRec(box); const i=$('fcRe').querySelector('[data-c="1"]'); if(i){ i.focus(); i.select(); } };
  box.querySelectorAll('.fclist button').forEach(b=>b.onclick=()=>{ FC.rec=b.dataset.id; drawRec(box); });
  if(FC.rec) drawEd($('fcRe'),box); }
function drawEd(el,box){ const rc=recBy(FC.rec), c=cost(rc), ps=prods(), dish=(M().dishes()||[]);
  const line=(s,i)=>{ const p=prodBy(s.p), u=p?JM[p.jm]:['kg'], k=p?n(s.q)*(F[s.u]||1)*effPrice(p):0;
    return `<tr data-i="${i}"><td><input data-k="p" list="fcProds" value="${e(p?p.nazwa:'(usunięty produkt)')}" class="w2"></td><td><input data-k="q" value="${e(s.q)}" class="w0" inputmode="decimal"></td>
    <td><select data-k="u">${u.map(x=>`<option${x===s.u?' selected':''}>${x}</option>`).join('')}</select></td><td class="r">${p?zl(effPrice(p))+'/'+p.jm:'—'}</td><td class="r"><b>${p&&p.cena?zl(k):'<span class="err">brak ceny</span>'}</b></td>
    <td>${p&&p.al.length?p.al.map(a=>`<span class="alb" title="${AL[a-1]}">${a}</span>`).join(''):''}</td><td><button type="button" class="btn sm" data-x>✕</button></td></tr>`; };
  el.innerHTML=`<div class="fcrh"><label class="fcfoto" title="Zdjęcie dania">${rc.foto?`<img src="${e(rc.foto)}" alt="">`:'<span>📷<small>Dodaj zdjęcie</small></span>'}<input type="file" accept="image/*" id="fcFoto" hidden></label>
   <div class="fcrf"><input data-c="1" value="${e(rc.nazwa)}" class="fcname" aria-label="Nazwa receptury">
   <div class="fcgrid"><label>Kategoria<input data-c="2" value="${e(rc.kat)}" list="fcRK"></label><label>Porcji z receptury<input data-c="3" value="${e(rc.r[3])}" inputmode="decimal"></label><label>Gramatura porcji<input data-c="12" value="${e(rc.gram)}" placeholder="np. 350 g"></label>
   <label>Danie w menu<select data-c="11"><option value="">— nie powiązano —</option>${dish.map(d=>`<option value="${e(d.id)}"${d.id===rc.danie?' selected':''}>${e(d.nazwa)}</option>`).join('')}</select></label>
   <label>Media (zł / recepturę)<input data-c="5" value="${e(rc.r[5])}" inputmode="decimal"></label><label>Robocizna (zł / recepturę)<input data-c="6" value="${e(rc.r[6])}" inputmode="decimal"></label>
   <label>Cena sprzedaży brutto<input data-c="7" value="${e(rc.r[7])}" inputmode="decimal"></label><label>VAT %<input data-c="8" value="${e(rc.r[8]===''?'8':rc.r[8])}" inputmode="decimal"></label></div></div></div>
   <h4>Składniki</h4><table class="fct"><thead><tr><th>Produkt</th><th>Ilość</th><th>Jedn.</th><th>Cena</th><th>Koszt</th><th>Alerg.</th><th></th></tr></thead><tbody>${rc.sk.map(line).join('')}
   <tr><td colspan="7"><input id="fcNewIng" list="fcProds" placeholder="+ dodaj składnik – zacznij pisać nazwę produktu" class="w3"></td></tr></tbody></table>
   <datalist id="fcProds">${ps.map(p=>`<option value="${e(p.nazwa)}">`).join('')}</datalist><datalist id="fcRK">${[...new Set(recs().map(r=>r.kat))].map(k=>`<option value="${e(k)}">`).join('')}</datalist>
   <div class="fcsum"><div><small>Surowiec</small><b>${zl(c.sur)}</b></div><div><small>Razem z mediami i robocizną</small><b>${zl(c.tot)}</b></div><div class="hl"><small>Koszt porcji</small><b>${zl(c.por)}</b></div>
   <div><small>Cena netto</small><b>${rc.cena?zl(c.netto):'—'}</b></div><div class="${c.marza<0?'bad':''}"><small>Marża / porcję</small><b>${rc.cena?zl(c.marza)+' ('+num(c.marzaP,1)+'%)':'—'}</b></div>
   <div class="${c.fc>FC.target+5?'bad':''}"><small>Food cost</small><b>${rc.cena?num(c.fc,1)+'%':'—'}</b></div><div><small>Cena brutto przy FC <input id="fcTarget" value="${FC.target}" class="w0">%</small><b>${zl(c.sug)}</b></div></div>
   ${c.brak.length?`<p class="note err">⚠ ${c.brak.length} składn. bez ceny albo bez produktu – koszt jest zaniżony.</p>`:''}
   <h4>Alergeny (z produktów)</h4><div class="fcalr">${c.al.length?c.al.map(a=>`<span class="chip"><span>${a}. ${AL[a-1]}</span></span>`).join(''):'<span class="note">brak</span>'}${rc.danie?`<button type="button" class="btn sm" id="fcAlD">Przepisz do dania w menu</button>`:''}</div>
   <h4>Opis technologiczny</h4><textarea data-c="9" rows="6" class="fcta" placeholder="Sposób przygotowania, temperatury, czas, wydawanie…">${e(rc.opis)}</textarea>
   <div class="fcbar"><button type="button" class="btn" id="fcKarta">🖨 Karta technologiczna PDF</button><button type="button" class="btn" id="fcDup">⧉ Duplikuj</button><span class="grow"></span><button type="button" class="btn danger" id="fcDelR">Usuń recepturę</button></div>`;
  const re=()=>later(()=>drawRec(box));
  el.querySelectorAll('[data-c]').forEach(x=>x.onchange=()=>{ recSet(recBy(FC.rec),{[x.dataset.c]:x.value}); re(); });
  const setSk=f=>{ const r=recBy(FC.rec), sk=r.sk.map(s=>Object.assign({},s)); f(sk); recSet(r,{4:JSON.stringify(sk)}); re(); };
  el.querySelectorAll('tr[data-i]').forEach(tr=>{ const i=+tr.dataset.i;
    tr.querySelector('[data-k="p"]').onchange=ev=>{ const p=prods().find(x=>norm(x.nazwa)===norm(ev.target.value)); if(!p){ status('Nie ma takiego produktu – dodaj go w zakładce Produkty.',true); return re(); } setSk(sk=>{ sk[i].p=p.id; sk[i].u=JM[p.jm][0]; }); };
    tr.querySelector('[data-k="q"]').onchange=ev=>setSk(sk=>sk[i].q=String(ev.target.value).replace(',','.'));
    tr.querySelector('[data-k="u"]').onchange=ev=>setSk(sk=>sk[i].u=ev.target.value);
    tr.querySelector('[data-x]').onclick=()=>setSk(sk=>sk.splice(i,1)); });
  $('fcNewIng').onchange=ev=>{ const v=ev.target.value; ev.target.value=''; if(!v.trim()) return; const p=prods().find(x=>norm(x.nazwa)===norm(v)); if(!p){ status('Nie ma takiego produktu – dodaj go w zakładce Produkty.',true); return; } setSk(sk=>sk.push({p:p.id,q:'',u:JM[p.jm][0]})); const q=$('fcRe').querySelector(`tr[data-i="${recBy(FC.rec).sk.length-1}"] [data-k="q"]`); if(q) q.focus(); };
  $('fcTarget').onchange=ev=>{ FC.target=Math.min(90,Math.max(5,n(ev.target.value)||30)); re(); };
  $('fcFoto').onchange=ev=>{ const f=ev.target.files[0]; if(f) foto(f).then(u=>{ recSet(recBy(FC.rec),{10:u}); re(); }).catch(()=>status('Nie udało się wczytać zdjęcia.',true)); };
  const ad=$('fcAlD'); if(ad) ad.onclick=()=>{ const d=(M().dishes()||[]).find(x=>x.id===rc.danie); if(!d) return; const r=d.r.slice(); r[5]=c.al.join(','); M().setRow('Dania',r[0],r); status('Alergeny przepisane do dania „'+d.nazwa+'”.'); };
  $('fcDup').onclick=()=>{ const r=rc.r.slice(); r[0]=nid('R'); r[1]=rc.nazwa+' (kopia)'; set('Receptury',r); FC.rec=r[0]; re(); };
  $('fcDelR').onclick=()=>{ if(!confirm('Usunąć recepturę „'+rc.nazwa+'”?')) return; M().setRow('Receptury',rc.id,null); FC.rec=null; re(); };
  $('fcKarta').onclick=()=>pdf('Karta '+rc.nazwa,kartaHtml(rc)); }
function foto(f){ return new Promise((ok,no)=>{ const img=new Image(), u=URL.createObjectURL(f); img.onload=()=>{ let s=360, q=.72, out='';
  for(let i=0;i<6;i++){ const k=Math.min(1,s/Math.max(img.width,img.height)), c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height); out=c.toDataURL('image/jpeg',q); if(out.length<40000) break; s*=.8; q-=.06; }
  URL.revokeObjectURL(u); out.length<45000?ok(out):no(); }; img.onerror=no; img.src=u; }); }
const PCSS='body{font-family:"Libre Franklin",Arial,sans-serif;color:#10223a;font-size:11pt;margin:0}h1{font-size:20pt;margin:0 0 4pt}h2{font-size:13pt;margin:14pt 0 5pt;border-bottom:2px solid #28bd7d;padding-bottom:2pt}table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #d5dde6;padding:4pt 6pt;text-align:left;vertical-align:top}th{background:#eef3f8;font-size:9.5pt}td.r,th.r{text-align:right}.meta{color:#5b6b82}.box{display:flex;gap:14pt;align-items:flex-start}.box img{width:150pt;border-radius:8pt}.sum{display:flex;flex-wrap:wrap;gap:8pt;margin-top:8pt}.sum div{border:1px solid #d5dde6;border-radius:6pt;padding:4pt 8pt}.sum small{display:block;color:#5b6b82;font-size:8.5pt}.al{display:inline-block;border:1px solid #c62828;color:#c62828;border-radius:9pt;padding:0 6pt;margin:0 3pt 3pt 0;font-size:9.5pt}.op{white-space:pre-wrap}section{break-after:page}section:last-child{break-after:auto}tr{break-inside:avoid}';
function pdf(name,body){ const html=`<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/@page{size:A4;margin:12mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}${PCSS}</style></head><body><section>${body}</section></body></html>`;
  status('Tworzę PDF…'); api('/api/pdf',{html,name:name.replace(/[<>:"\/\\|?*]/g,'_')}).then(d=>{ if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka); }).catch(x=>status(x.message,true)); }
function kartaHtml(rc){ const c=cost(rc);
  return `<div class="box">${rc.foto?`<img src="${rc.foto}">`:''}<div><h1>${e(rc.nazwa)}</h1><div class="meta">${e(rc.kat)} · receptura na ${num(rc.porcje,2)} porcji${rc.gram?' · porcja '+e(rc.gram):''}</div>
  <div class="sum"><div><small>Koszt porcji</small><b>${zl(c.por)}</b></div>${rc.cena?`<div><small>Cena brutto</small><b>${zl(rc.cena)}</b></div><div><small>Food cost</small><b>${num(c.fc,1)}%</b></div><div><small>Marża / porcję</small><b>${zl(c.marza)}</b></div>`:''}</div>
  <p>${c.al.length?c.al.map(a=>`<span class="al">${a}. ${AL[a-1]}</span>`).join(''):'<span class="meta">Bez alergenów z listy 14</span>'}</p></div></div>
  <h2>Składniki</h2><table><thead><tr><th>Produkt</th><th class="r">Ilość</th><th class="r">Na 1 porcję</th><th class="r">Koszt</th></tr></thead><tbody>${rc.sk.map(s=>{ const p=prodBy(s.p); return `<tr><td>${e(p?p.nazwa:'?')}</td><td class="r">${e(s.q)} ${s.u}</td><td class="r">${num(n(s.q)/rc.porcje,2)} ${s.u}</td><td class="r">${p?zl(n(s.q)*(F[s.u]||1)*effPrice(p)):''}</td></tr>`; }).join('')}
  <tr><td colspan="3">Media / robocizna</td><td class="r">${zl(rc.media+rc.rob)}</td></tr><tr><th colspan="3">Razem</th><th class="r">${zl(c.tot)}</th></tr></tbody></table>
  ${rc.opis?`<h2>Opis technologiczny</h2><div class="op">${e(rc.opis)}</div>`:''}`; }

/* ---------- produkcja i zakupy (z menu × liczba osób) ---------- */
function plan(){ const od=FC.od, dd=FC.do, out=[], miss=new Set(); if(!od||!dd||dd<od) return {out,miss};
  const dishes=M().dishes()||[], byDish=new Map(); recs().forEach(r=>{ if(r.danie) byDish.set(r.danie,r); });
  const rByName=nm=>{ const d=dishes.find(x=>norm(x.nazwa)===norm(nm)); return d&&byDish.get(d.id)||recs().find(r=>norm(r.nazwa)===norm(nm)); };
  for(let d=od;d<=dd;d=addDays(d,1)){ const st=M().mealStats(d);
    M().POSILKI.concat(['Prowiant','Podwieczorek','Obiadokolacja','Ognisko']).forEach(m=>['dzieci','dorośli'].forEach(dla=>{ if(FC.dla!=='oba'&&FC.dla!==dla) return;
      const en=M().entry(d,m,dla); if(!en||!en.dania.length) return; const s=st[m], os=s?(dla==='dzieci'?s.kids:s.adults):0; if(!os) return;
      en.dania.forEach(nm=>{ const rc=rByName(nm); if(!rc) miss.add(nm); out.push({d,m,dla,nm,os,rc}); }); })); }
  return {out,miss}; }
function zakupy(pl){ const agg=new Map(); pl.forEach(x=>{ if(!x.rc) return; const k=x.os/x.rc.porcje; x.rc.sk.forEach(s=>{ const p=prodBy(s.p); if(!p) return; const q=n(s.q)*(F[s.u]||1)*k, g=agg.get(p.id)||{p,q:0}; g.q+=q; agg.set(p.id,g); }); });
  return [...agg.values()].map(g=>{ const brutto=g.q/Math.max(.01,1-g.p.odpad/100), opak=Math.ceil(brutto/g.p.op-1e-9); return Object.assign(g,{brutto,opak,koszt:opak*g.p.cena}); })
    .sort((a,b)=>(a.p.dost||'~').localeCompare(b.p.dost||'~','pl')||a.p.kat.localeCompare(b.p.kat,'pl')||a.p.nazwa.localeCompare(b.p.nazwa,'pl')); }
const plD=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'numeric'});
function drawProd2(box){ if(!FC.od){ FC.od=dzis(); FC.do=addDays(FC.od,6); } const {out,miss}=plan(), zk=zakupy(out);
  const dni=[...new Set(out.map(x=>x.d))];
  box.innerHTML=`<div class="fctool"><label>Od <input type="date" id="fcOd" value="${FC.od}"></label><label>Do <input type="date" id="fcDo" value="${FC.do}"></label>
   <span class="seg" id="fcDla">${[['oba','Wszyscy'],['dzieci','Dzieci'],['dorośli','Dorośli']].map(([v,t])=>`<button type="button" data-v="${v}" class="${FC.dla===v?'on':''}">${t}</button>`).join('')}</span><span class="grow"></span>
   <button type="button" class="btn" id="fcPP"${out.length?'':' disabled'}>🖨 Raport produkcji PDF</button><button type="button" class="primary" id="fcPZ"${zk.length?'':' disabled'}>🛒 Lista zakupów PDF</button></div>
   <p class="note">Liczy z menu (Gastro → Posiłki grup) i liczby osób z kolorowanki oraz AS Hub. Danie musi mieć recepturę (powiązaną w recepturze albo o tej samej nazwie).</p>
   ${miss.size?`<p class="note err">⚠ Dania bez receptury (pominięte w zakupach): ${[...miss].map(e).join(', ')}</p>`:''}
   <div class="fc2"><section class="fcsec"><h4>🍳 Produkcja</h4>${dni.length?dni.map(d=>`<div class="fcday"><b>${plD(d)}</b>${out.filter(x=>x.d===d).map(x=>`<div class="fcpl"><span>${e(x.m)} · ${x.dla}</span><b>${e(x.nm)}</b><em>${x.os} porcji${x.rc?' · '+num(x.os/x.rc.porcje,2)+'× receptura':''}</em></div>`).join('')}</div>`).join(''):'<p class="note">Brak menu z liczbą osób w tym okresie.</p>'}</section>
   <section class="fcsec"><h4>🛒 Zakupy</h4>${zk.length?`<table class="fct"><thead><tr><th>Produkt</th><th class="r">Potrzeba</th><th class="r">Opakowań</th><th class="r">Koszt</th><th>Dostawca</th></tr></thead><tbody>${zk.map(g=>`<tr><td>${e(g.p.nazwa)}</td><td class="r">${num(g.brutto,2)} ${g.p.jm}</td><td class="r">${g.opak} × ${num(g.p.op,2)} ${g.p.jm}</td><td class="r">${g.p.cena?zl(g.koszt):'—'}</td><td>${e(g.p.dost)}</td></tr>`).join('')}<tr><th colspan="3">Razem</th><th class="r">${zl(zk.reduce((a,g)=>a+g.koszt,0))}</th><th></th></tr></tbody></table>`:'<p class="note">Nic do kupienia.</p>'}</section></div>`;
  $('fcOd').onchange=ev=>{ FC.od=ev.target.value; if(FC.do<FC.od) FC.do=FC.od; later(()=>drawProd2(box)); }; $('fcDo').onchange=ev=>{ FC.do=ev.target.value; later(()=>drawProd2(box)); };
  box.querySelectorAll('#fcDla button').forEach(b=>b.onclick=()=>{ FC.dla=b.dataset.v; drawProd2(box); });
  $('fcPP').onclick=()=>pdf(`Produkcja ${pl(FC.od)}-${pl(FC.do)}`,`<h1>Raport produkcji</h1><div class="meta">${pl(FC.od)} – ${pl(FC.do)}</div>`+dni.map(d=>`<h2>${plD(d)}</h2><table><thead><tr><th>Posiłek</th><th>Danie</th><th class="r">Porcji</th><th>Składniki (razem)</th></tr></thead><tbody>${out.filter(x=>x.d===d).map(x=>`<tr><td>${e(x.m)}<br><span class="meta">${x.dla}</span></td><td><b>${e(x.nm)}</b>${x.rc&&x.rc.gram?'<br><span class="meta">porcja '+e(x.rc.gram)+'</span>':''}</td><td class="r">${x.os}</td><td>${x.rc?x.rc.sk.map(s=>{ const p=prodBy(s.p); return p?`${e(p.nazwa)}: ${num(n(s.q)*x.os/x.rc.porcje,2)} ${s.u}`:''; }).filter(Boolean).join('<br>'):'<span class="meta">brak receptury</span>'}</td></tr>`).join('')}</tbody></table>`).join(''));
  $('fcPZ').onclick=()=>{ const g=new Map(); zk.forEach(z=>{ const k=z.p.dost||'Bez dostawcy'; (g.get(k)||g.set(k,[]).get(k)).push(z); });
    pdf(`Zakupy ${pl(FC.od)}-${pl(FC.do)}`,`<h1>Lista zakupów</h1><div class="meta">${pl(FC.od)} – ${pl(FC.do)} · ${FC.dla==='oba'?'wszyscy':FC.dla}</div>`+[...g].map(([k,a])=>`<h2>${e(k)}</h2><table><thead><tr><th style="width:18pt"></th><th>Produkt</th><th class="r">Potrzeba</th><th class="r">Zamówić</th><th class="r">Koszt</th></tr></thead><tbody>${a.map(z=>`<tr><td>☐</td><td>${e(z.p.nazwa)}</td><td class="r">${num(z.brutto,2)} ${z.p.jm}</td><td class="r">${z.opak} × ${num(z.p.op,2)} ${z.p.jm}</td><td class="r">${z.p.cena?zl(z.koszt):''}</td></tr>`).join('')}<tr><th></th><th colspan="3">Razem</th><th class="r">${zl(a.reduce((s,z)=>s+z.koszt,0))}</th></tr></tbody></table>`).join('')); }; }

/* ---------- widok ---------- */
let loading=false;
async function draw(){ const b=$('mnBody'); if(!b) return;
  if(!M().T.Produkty||!M().T.Receptury||!M().T.Ceny){ b.innerHTML='<p class="note">Wczytuję produkty i receptury…</p>'; if(!loading){ loading=true; await Promise.all(['Produkty','Ceny','Receptury'].map(t=>M().loadTab(t))); loading=false; } if(document.querySelector('#mnTabs button.on')?.dataset.v!=='fc') return; }
  b.innerHTML=`<div class="fchead"><span class="seg" id="fcV">${[['prod','🥕 Produkty'],['rec','📒 Receptury'],['plan','🛒 Produkcja i zakupy']].map(([v,t])=>`<button type="button" data-v="${v}" class="${FC.v===v?'on':''}">${t}</button>`).join('')}</span></div><div id="fcBox"></div>`;
  b.querySelectorAll('#fcV button').forEach(x=>x.onclick=()=>{ FC.v=x.dataset.v; FC.q=''; draw(); });
  const box=$('fcBox'); if(FC.v==='prod') drawProd(box); else if(FC.v==='rec') drawRec(box); else drawProd2(box); }
window.FOODCOST={draw,cost:id=>{ const r=recBy(id); return r?cost(r):null; }};
})();
