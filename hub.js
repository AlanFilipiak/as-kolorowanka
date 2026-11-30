'use strict';
/* AS Hub – wspólny plik wymiany między aplikacjami (AS GAST, AS Hotel, grafik…).
   Zakładka Goscie: ID, Kategoria, Nazwa, Od, Pierwszy posiłek, Do, Ostatni posiłek, Dzieci, Dorośli, Diety, Uwagi, Źródło, Zmieniono */
(()=>{
const KAT=[['Grupa dzieci','🧒','Grupy dzieci','np. z grafiku albo dodane ręcznie'],['Grupa dorosłych','🧑‍🤝‍🧑','Grupy dorosłych','grupy dodatkowe, firmy, pielgrzymki'],['Indywidualni','🛎️','Indywidualni','goście hotelowi, pojedyncze osoby']];
const POS=['Śniadanie','Obiad','Kolacja'], N=13, MOJE=['AS GAST','ręcznie',''];
const H={info:null,rows:[],hash:undefined,dirty:false,busy:false,all:false,days:14};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso=d=>d.toISOString().slice(0,10), dzis=()=>iso(new Date());
const plus=(d,n)=>{ const x=new Date(d+'T12:00:00Z'); x.setUTCDate(x.getUTCDate()+n); return iso(x); };
const isoOf=v=>{ v=String(v||'').trim(); let m=v.match(/^(\d{4})-(\d\d)-(\d\d)/); if(m) return m[0]; m=v.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/); return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''; };
const mine=r=>MOJE.includes(String(r[11]||'').trim());
const num=v=>Math.max(0,parseInt(v,10)||0);

/* kto je dany posiłek danego dnia */
function eats(r,d,m){ const od=isoOf(r[3]), dd=isoOf(r[5])||od; if(!od||d<od||d>dd) return false;
  const i=POS.indexOf(m), f=Math.max(0,POS.indexOf(r[4]||'Kolacja')), l=POS.indexOf(r[6]||'Śniadanie');
  if(d===od&&i<f) return false; if(d===dd&&i>(l<0?2:l)) return false; return true; }
function stats(d){ const o={}; H.rows.forEach(r=>POS.forEach(m=>{ if(!eats(r,d,m)) return; const x=o[m]||(o[m]={kids:0,adults:0,groups:0,kat:{}}); x.kids+=num(r[7]); x.adults+=num(r[8]); x.groups++; x.kat[r[1]]=(x.kat[r[1]]||0)+num(r[7])+num(r[8]); })); return o; }

async function load(){ const c=await cacheGet('hub'); if(c){ H.info=c.info; H.rows=c.rows||[]; H.hash=c.hash; H.dirty=!!c.dirty; } }
const save=()=>cacheSet('hub',{info:H.info,rows:H.rows,hash:H.hash,dirty:H.dirty});
async function pull(force){ if(H.dirty&&!force) return; const i=await call({akcja:'hub_info'}); if(!i.ok) return msg(i.offline?'Offline – pokazuję zapisane dane.':i.blad,!i.offline);
  if(i.brak){ H.info=null; H.rows=[]; H.hash=undefined; save(); return draw(i.blad); }
  const d=await call({akcja:'hub_get'}); if(!d.ok) return msg(d.blad,true);
  H.info={id:i.id,url:d.url,nazwa:d.nazwa}; H.rows=d.wiersze; H.hash=d.hash; H.dirty=false; save(); draw(); refreshOthers(); }
async function push(){ if(H.busy) return; H.busy=true; msg('Zapisuję w AS Hub…');
  const d=await call({akcja:'hub_set',dane:{wiersze:H.rows,hash:H.hash}}); H.busy=false;
  if(!d.ok) return msg(d.offline?'Offline – zmiany czekają, wyślij później.':d.blad,true);
  if(d.konflikt){ const moje=H.rows.filter(mine);
    // łączymy: wiersze innych aplikacji z pliku + nasze z programu
    H.rows=d.wiersze.filter(r=>!mine(r)).concat(moje); H.hash=d.hash; save();
    msg('Ktoś zmienił plik w międzyczasie – połączyłem z wierszami innych aplikacji, zapisuję ponownie…'); return push(); }
  H.hash=d.hash; H.dirty=false; save(); draw(); msg('Zapisano w AS Hub ('+d.zapisano+' wierszy).'); refreshOthers(); }
function refreshOthers(){ try{ if(window.MENU&&MENU.redraw) MENU.redraw(); }catch(e){} try{ if(typeof S!=='undefined'&&S&&typeof render==='function') render(); }catch(e){} }
function msg(t,err){ const m=$('hubMsg'); if(m){ m.textContent=t||''; m.className='note'+(err?' err':''); } }
function mark(){ H.dirty=true; save(); $('hubSave').disabled=false; $('hubState').textContent='● niezapisane zmiany'; }

function row(r,i){ const ro=!mine(r), dis=ro?' disabled':'';
  const sel=(v,c)=>`<select data-c="${c}"${dis}>${POS.map(p=>`<option${p===v?' selected':''}>${p}</option>`).join('')}</select>`;
  return `<tr data-i="${i}"${ro?' class="ro" title="Wiersz z aplikacji '+esc(r[11])+' – zmienia go tylko ta aplikacja"':''}>
  <td><input data-c="2" value="${esc(r[2])}" placeholder="Nazwa"${dis}></td>
  <td><input type="date" data-c="3" value="${esc(isoOf(r[3]))}"${dis}></td><td>${sel(r[4]||'Kolacja',4)}</td>
  <td><input type="date" data-c="5" value="${esc(isoOf(r[5]))}"${dis}></td><td>${sel(r[6]||'Śniadanie',6)}</td>
  <td><input type="number" min="0" data-c="7" value="${esc(r[7])}"${dis}></td><td><input type="number" min="0" data-c="8" value="${esc(r[8])}"${dis}></td>
  <td><input data-c="9" value="${esc(r[9])}" placeholder="np. 1 bezglut."${dis}></td><td><input data-c="10" value="${esc(r[10])}"${dis}></td>
  <td class="src">${esc(r[11]||'ręcznie')}</td><td>${ro?'':'<button type="button" class="btn sm" data-del title="Usuń">✕</button>'}</td></tr>`; }

function draw(err){ const b=$('hubBody'); if(!b) return;
  $('hubFile').innerHTML=H.info?`📄 <b>${esc(H.info.nazwa)}</b> <button type="button" class="btn sm" id="hubOpenF">Otwórz w Arkuszach</button>`:'';
  $('hubSave').disabled=!H.dirty; $('hubState').textContent=H.dirty?'● niezapisane zmiany':(H.info?'zapisane':'');
  if(!H.info){ b.innerHTML=`<div class="hubempty"><div class="hubart">${ART}</div><h4>AS Hub nie jest jeszcze podłączony</h4>
    <p class="note">AS Hub to jeden wspólny plik w Arkuszach, przez który aplikacje (AS GAST, AS Hotel, grafik) wymieniają się gośćmi i posiłkami. ${err?'<br><b class="err">'+esc(err)+'</b>':''}</p>
    <div class="hubact"><button type="button" class="primary" id="hubNew">Utwórz nowy plik AS Hub</button><span class="note">albo</span><input id="hubAddr" placeholder="wklej link do istniejącego pliku AS Hub"><button type="button" class="btn" id="hubLink">Podłącz</button></div></div>`;
    $('hubNew').onclick=async()=>{ msg('Tworzę plik w folderze AS GAST…'); const d=await call({akcja:'hub_utworz',dane:{nazwa:'AS Hub'}}); if(!d.ok) return msg(d.blad,true); await pull(true); msg(d.istnial?'Plik już istniał – podłączony.':'Utworzono AS Hub w folderze AS GAST.'); };
    $('hubLink').onclick=async()=>{ const a=$('hubAddr').value.trim(); if(!a) return $('hubAddr').focus(); msg('Podłączam…'); const d=await call({akcja:'hub_podlacz',dane:{adres:a}}); if(!d.ok) return msg(d.blad,true); await pull(true); msg('Podłączono plik '+d.nazwa+'.'); };
    return; }
  const d0=dzis(), vis=r=>H.all||!isoOf(r[5]||r[3])||isoOf(r[5]||r[3])>=d0;
  b.innerHTML=KAT.map(([k,ic,t,sub])=>{ const rs=H.rows.map((r,i)=>[r,i]).filter(([r])=>(r[1]||'Indywidualni')===k);
    const sum=rs.reduce((a,[r])=>a+num(r[7])+num(r[8]),0), vs=rs.filter(([r])=>vis(r));
    return `<section class="hubsec"><div class="hubsh"><span class="hubic">${ic}</span><div><b>${t}</b><small>${sub}</small></div><span class="grow"></span><span class="pill">${rs.length} poz. · ${sum} os.</span><button type="button" class="btn sm" data-add="${esc(k)}">+ Dodaj</button></div>
    ${vs.length?`<div class="hubtw"><table class="hubt"><thead><tr><th>Nazwa</th><th>Od</th><th>Pierwszy posiłek</th><th>Do</th><th>Ostatni posiłek</th><th>Dzieci</th><th>Dorośli</th><th>Diety</th><th>Uwagi</th><th>Źródło</th><th></th></tr></thead><tbody>${vs.map(([r,i])=>row(r,i)).join('')}</tbody></table></div>`:`<p class="note hubnone">${rs.length?'Brak bieżących – zaznacz „Pokaż minione”.':'Brak wpisów.'}</p>`}</section>`; }).join('')+sumTable();
  b.querySelectorAll('[data-add]').forEach(x=>x.onclick=()=>{ const k=x.dataset.add, r=Array(N).fill(''); r[0]='GAST-'+Date.now().toString(36); r[1]=k; r[3]=d0; r[4]='Kolacja'; r[5]=plus(d0,1); r[6]='Śniadanie'; r[k==='Grupa dzieci'?7:8]='1'; r[11]='AS GAST'; H.rows.push(r); mark(); draw(); const t=b.querySelector(`tr[data-i="${H.rows.length-1}"] input`); if(t) t.focus(); });
  b.querySelectorAll('tr[data-i]').forEach(tr=>{ const i=+tr.dataset.i;
    tr.querySelectorAll('[data-c]').forEach(el=>el.onchange=()=>{ const r=H.rows[i]; r[+el.dataset.c]=el.value; r[12]=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16).replace('T',' '); if(!r[11]) r[11]='AS GAST'; mark(); $('hubSum').outerHTML=sumTable(); });
    const del=tr.querySelector('[data-del]'); if(del) del.onclick=()=>{ if(!confirm('Usunąć „'+(H.rows[i][2]||'wiersz')+'”?')) return; H.rows.splice(i,1); mark(); draw(); }; });
  const o=$('hubOpenF'); if(o) o.onclick=()=>{ if(window.AndroidApp&&AndroidApp.openUrl) AndroidApp.openUrl(H.info.url); else window.open(H.info.url,'_blank'); }; }

function sumTable(){ const d0=dzis(), ds=Array.from({length:H.days},(_,i)=>plus(d0,i)), fmt=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'numeric'});
  const st=ds.map(stats); if(!st.some(o=>Object.keys(o).length)) return '<div id="hubSum"></div>';
  return `<section class="hubsec" id="hubSum"><div class="hubsh"><span class="hubic">📊</span><div><b>Posiłki z AS Hub – najbliższe ${H.days} dni</b><small>dzieci + dorośli; liczby trafiają też do Gastro → Posiłki grup</small></div></div>
  <div class="hubtw"><table class="hubt hubs"><thead><tr><th></th>${ds.map(d=>`<th>${fmt(d)}</th>`).join('')}</tr></thead><tbody>${POS.map(m=>`<tr><th>${m}</th>${st.map(o=>{ const x=o[m]; return `<td>${x?`<b>${x.kids+x.adults}</b><small>${x.kids}+${x.adults}</small>`:'·'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></section>`; }

const ART='<svg viewBox="0 0 160 90" width="200"><g fill="none" stroke="#28bd7d" stroke-width="3" stroke-linecap="round"><path d="M80 45L30 20M80 45L130 20M80 45L30 72M80 45L130 72"/></g><circle cx="80" cy="45" r="16" fill="#28bd7d"/><text x="80" y="50" font-size="13" font-weight="800" text-anchor="middle" fill="#06281a">HUB</text><g font-size="18" text-anchor="middle"><circle cx="30" cy="20" r="13" fill="#fbd46d"/><text x="30" y="26">🍽</text><circle cx="130" cy="20" r="13" fill="#8ab4f8"/><text x="130" y="26">🛎</text><circle cx="30" cy="72" r="13" fill="#f28b82"/><text x="30" y="78">📅</text><circle cx="130" cy="72" r="13" fill="#cfd7df"/><text x="130" y="78">📊</text></g></svg>';

async function open(){ if(!cfg.bridgeUrl){ status('Najpierw połącz program z arkuszem.',true); return; } if($('dlg').open) $('dlg').close();
  await load(); draw(); msg(''); $('hubDlg').showModal(); pull(); }
$('hubAll').onchange=e=>{ H.all=e.target.checked; draw(); };
$('hubSave').onclick=push; $('hubRe').onclick=()=>{ if(H.dirty&&!confirm('Odrzucić niezapisane zmiany i pobrać plik od nowa?')) return; H.dirty=false; pull(true); };
$('hubDlg').addEventListener('cancel',e=>{ if(H.dirty&&!confirm('Masz niezapisane zmiany w AS Hub. Zamknąć? (zostaną w programie do następnego zapisu)')) e.preventDefault(); });
['hubOpen','dgHub'].forEach(id=>{ const b=$(id); if(b) b.onclick=open; });
load().then(()=>{ if(cfg.bridgeUrl) setTimeout(()=>pull(),4000); });
window.HUB={open,stats,eats,rows:()=>H.rows};
})();
