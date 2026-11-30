'use strict';
/* Licencje i moduły. Token = base64url(JSON).base64url(podpis ECDSA P-256), wystawiany w aplikacji matce (AS Licencje).
   Plik bez zakładki licencji (plik właściciela) = pełny dostęp. Pliki nowych ośrodków wymagają licencji. */
(()=>{
const PUB={kty:'EC',crv:'P-256',x:'E6MphbKrVYeynoZoSkLqZFqyx93a4jjoouKf6o8ROIY',y:'9qSb0JTuK_cBDjUAEvHiqbd1mwd-uUIA8jSot6vcHjg',ext:true};
const MOD={dane:'Dane',sala:'Sala i goście',gastro:'Gastro: imprezy, posiłki, dania, winietki',foodcost:'Food cost, produkcja, zakupy',hub:'AS Hub',kuchnia:'Ekran kuchni'};
const L={raw:null,plik:'',info:null,mods:null,msg:''};
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const dzis=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
async function verify(tok,plik){ const [p,s]=String(tok||'').split('.'); if(!p||!s) throw new Error('Nieprawidłowy kod licencji.');
  const data=b64(p), info=JSON.parse(new TextDecoder().decode(data));
  if(window.crypto&&crypto.subtle){ const k=await crypto.subtle.importKey('jwk',PUB,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,b64(s),data)) throw new Error('Podpis licencji się nie zgadza.'); }
  if(info.s&&plik&&info.s!==plik) throw new Error('Licencja jest wystawiona dla innego pliku.');
  return info; }
async function evaluate(raw,plik){ L.raw=raw; L.plik=plik; L.info=null; L.msg='';
  if(!raw){ L.mods=null; L.msg='Plik właściciela – pełny dostęp.'; return apply(); }
  if(raw==='WYMAGANA'){ L.mods=[]; L.msg='Brak licencji – działa tylko Kolorowanka.'; return apply(); }
  try{ const i=await verify(raw,plik); L.info=i;
    if(i.d&&i.d<dzis()){ L.mods=[]; L.msg=`Licencja dla „${i.k}” wygasła ${i.d}. Działa tylko Kolorowanka.`; }
    else { L.mods=(i.m||[]).filter(m=>MOD[m]); L.msg=`Licencja: ${i.k}${i.d?' · ważna do '+i.d:' · bezterminowa'}`; } }
  catch(e){ L.mods=[]; L.msg=e.message+' Działa tylko Kolorowanka.'; }
  apply(); }
const has=m=>!L.mods||L.mods.includes(m);
function show(id,on){ const el=$(id); if(el) el.hidden=!on; }
function apply(){ show('navD',has('dane')); show('navS',has('sala')); show('navM',has('gastro')||has('foodcost')); show('navJ',has('gastro'));
  document.querySelectorAll('.ngrp').forEach(g=>g.hidden=![...g.querySelectorAll('.nbtns button')].some(b=>!b.hidden));
  document.querySelectorAll('#mnTabs button').forEach(b=>b.hidden=b.dataset.v==='fc'?!has('foodcost'):!has('gastro'));
  ['dgHub','hubOpen'].forEach(i=>show(i,has('hub'))); ['kuOpen','mnKitchen'].forEach(i=>show(i,has('kuchnia'))); const ks=$('kuStart'); if(ks) ks.closest('label').hidden=!has('kuchnia');
  const t=$('licInfo'); if(t){ t.textContent=L.msg; t.className='note'+(L.mods&&!L.mods.length?' err':''); }
  const ml=$('licMods'); if(ml) ml.innerHTML=Object.entries(MOD).map(([k,v])=>`<span class="chip"><span class="${has(k)?'lon':'loff'}">${has(k)?'✓':'🔒'} ${v}</span></span>`).join('');
  const on=document.querySelector('.topbar .nav button.on'); if(on&&on.hidden) $('navK').click(); }
async function load(){ const c=await cacheGet('licencja'); if(c) await evaluate(c.raw,c.plik); else apply();
  if(!cfg.bridgeUrl) return; const d=await call({akcja:'licencja_get'}); if(!d.ok) return;
  cacheSet('licencja',{raw:d.licencja,plik:d.plik}); await evaluate(d.licencja,d.plik); }
$('licSet').onclick=async()=>{ const t=$('licTok').value.trim(); if(!t) return $('licTok').focus();
  try{ await verify(t,L.plik); }catch(e){ status(e.message,true); return; }
  const d=await call({akcja:'licencja_set',dane:{token:t}}); if(!d.ok){ status(d.blad,true); return; }
  cacheSet('licencja',{raw:d.licencja,plik:d.plik}); await evaluate(d.licencja,d.plik); $('licTok').value=''; status('Licencja wprowadzona.'); };
window.LIC={has,load,verify,MOD};
setTimeout(load,800);
})();
