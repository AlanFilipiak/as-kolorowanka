'use strict';
/* Pamięć danych, kolejka zmian i odświeżanie w tle */
const NET={online:true,at:null,queue:[],bad:[],raw:null,busy:false};
async function cacheGet(k){ try{ const r=await api('/api/cache?k='+encodeURIComponent(k)); return r.ok&&r.v?JSON.parse(r.v):null; }catch(e){ return null; } }
async function cacheSet(k,o){ try{ await api('/api/cache?k='+encodeURIComponent(k),{v:JSON.stringify(o)}); }catch(e){} }
/* Wymagana wersja mostu (Most.gs). Podnosić tylko, gdy zmienia się Most.gs. */
const MOST_MIN=36;
function mostCheck(d){ if(!d||d.offline||d.ok===undefined) return d; const v=+d.most||0;
  if(v<MOST_MIN&&!(d.ok===false&&/klucz/i.test(d.blad||''))){ showMostWarn(v); if(d.ok===false&&/Nieznana akcja/i.test(d.blad||'')) d.blad='Most w arkuszu jest za stary na tę funkcję. Wdróż nową wersję Most.gs.'; }
  else if(v>=MOST_MIN){ const w=$('mostWarn'); if(w) w.hidden=true; }
  return d; }
function showMostWarn(v){ const w=$('mostWarn'); if(!w||w.dataset.off) return; $('mostWarnT').textContent=`Most w arkuszu jest nieaktualny (wersja ${v||'nieznana'}, potrzebna ${MOST_MIN}). Nie wdrożyłeś jeszcze nowego Most.gs – część funkcji nie zadziała.`; w.hidden=false; }
async function call(req){ try{ const d=mostCheck(await api('/api/bridge',req)); if(d.offline) setOnline(false); else if(d.ok!==undefined) setOnline(true); return d; }catch(e){ setOnline(false); return {ok:false,offline:true,blad:'Brak połączenia.'}; } }
function setOnline(v){ if(NET.online!==v){ NET.online=v; drawNet(); if(v) setTimeout(bgTick,300); else status('Brak internetu. Pracujesz na zapisanych danych, zmiany wyślę później.'); } }
function drawNet(){ const b=$('netB'), t=NET.at?new Date(NET.at).toTimeString().slice(0,5):'';
  const q=NET.queue.length, bad=NET.bad.length; b.className='net '+(bad?'bad':NET.online?(q?'wait':'on'):'off');
  b.textContent=bad?`Odrzucone: ${bad}`:(NET.online?(q?`Wysyłam: ${q}`:`Online${t?', dane z '+t:''}`):`Offline${t?', dane z '+t:''}${q?', czeka: '+q:''}`); }
$('netB').onclick=()=>{ if(NET.bad.length){ alert(NET.bad.map(b=>`${b.opis}: ${b.blad}`).join('\n')); NET.bad=[]; saveQueue(); drawNet(); if(DW.data) daneRefresh(); } else bgTick(); };
function saveQueue(){ cacheSet('kolejka',{queue:NET.queue,bad:NET.bad}); drawNet(); }
function enqueue(item){ NET.queue.push(item); saveQueue(); flushQueue(); }
async function flushQueue(){ if(NET.busy) return; NET.busy=true; let any=false;
  try{ while(NET.queue.length){ const it=NET.queue[0], r=await call(it.req);
      if(r.offline) break;
      NET.queue.shift();
      if(!r.ok){ NET.bad.push({opis:it.opis,blad:r.blad}); status(`${it.opis}: ${r.blad}`,true); }
      else { any=true; const tmp=it.req.dane&&it.req.dane.wiersz; void tmp; if(it.req.dane&&it.req.dane.nowy&&r.wiersz){ NET.queue.forEach(x=>{ if(x.req.dane&&x.req.dane.wiersz===it.tmp) { x.req.dane.wiersz=r.wiersz; } }); if(DW.data){ const row=DW.data.wiersze.find(w=>w.n===it.tmp); if(row) row.n=r.wiersz; } } if(r.konflikty&&r.konflikty.length&&typeof addKonf==='function') addKonf(it,r); if(r.bledy&&r.bledy.length) { NET.bad.push({opis:it.opis,blad:'nie przyjęto '+r.bledy.length+' pól: '+r.bledy[0].m}); } }
      saveQueue(); } }
  finally{ NET.busy=false; }
  if(any&&!NET.queue.length){ if(DW.data) await daneRefresh(); if(S) refreshSheet(S.nazwa,true); }
}
function markShared(){ cfg.wspolneTs=Date.now(); clearTimeout(markShared.t); markShared.t=setTimeout(pushShared,2500); }
async function pushShared(){ if(!cfg.bridgeUrl||!cfg.wspolneTs||cfg.wspolneTs<=(cfg.wspolneSent||0)) return; const ts=cfg.wspolneTs;
  const d=await call({akcja:'wspolne_set',dane:{ts,json:JSON.stringify({room:cfg.room,layouts:cfg.layouts})}}); if(d.ok){ cfg.wspolneSent=ts; api('/api/config',cfg).catch(()=>{}); } }
async function pullShared(){ const d=await call({akcja:'wspolne_get'}); if(!d.ok||!d.json) { pushShared(); return; }
  if(d.ts>(cfg.wspolneTs||0)){ try{ const o=JSON.parse(d.json); cfg.room=o.room; cfg.layouts=o.layouts||{}; cfg.wspolneTs=d.ts; cfg.wspolneSent=d.ts; await api('/api/config',cfg); if(typeof refreshRoom==='function'&&R.on) refreshRoom(); }catch(e){} }
  else pushShared(); }
async function bgTick(){ if(!cfg.bridgeUrl||Date.now()-(NET.last||0)<15000) return; NET.last=Date.now(); await flushQueue(); await pullShared(); if(S&&!NET.queue.length) await refreshSheet(S.nazwa,true); if(DW.data&&!NET.queue.length) await daneRefresh(); }
async function syncInit(){ const q=await cacheGet('kolejka'); if(q){ NET.queue=q.queue||[]; NET.bad=q.bad||[]; } drawNet(); setInterval(bgTick,120000); window.addEventListener('focus',()=>bgTick()); window.addEventListener('online',()=>bgTick()); setTimeout(bgTick,1500); }

$('mostWarnX').onclick=()=>{ const w=$('mostWarn'); w.hidden=true; w.dataset.off='1'; };
