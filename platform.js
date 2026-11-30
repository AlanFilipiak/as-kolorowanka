'use strict';
/* Na telefonie zamiast serwera programu działa most do Javy. */
var __pend={}; var __id=0;
window.__done=id=>{ const f=__pend[id]; delete __pend[id]; if(f) f(AndroidApp.take(String(id))); };
function androidApi(path,body){
  const q=path.split('?');
  if(q[0]==='/api/config'){ let c={}; try{c=JSON.parse(localStorage.getItem('kol.cfg')||'{}');}catch(e){}
    if(body){ localStorage.setItem('kol.cfg',JSON.stringify(body)); return Promise.resolve({ok:true,config:body}); }
    c.paper=c.paper||'A3-poziom'; c.margin=c.margin||7; c.fontSize=c.fontSize||14; c.look=c.look||'karty'; c.layouts=c.layouts||{}; c.folder=c.folder||'-';
    return Promise.resolve({ok:true,config:c,build:AndroidApp.build()}); }
  if(q[0]==='/api/cache'){ const k=decodeURIComponent((q[1]||'').slice(2)); if(body){ AndroidApp.cacheSet(k,body.v); return Promise.resolve({ok:true}); } return Promise.resolve({ok:true,v:AndroidApp.cacheGet(k)}); }
  if(q[0]==='/api/file') return new Promise(res=>{ const id=++__id; __pend[id]=t=>{ try{res(JSON.parse(t));}catch(e){res({ok:false,blad:'Nie udało się zapisać pliku.'});} }; if(body.b64&&AndroidApp.saveB64) AndroidApp.saveB64(body.name,body.b64,String(id)); else AndroidApp.saveText(body.name,body.text||'',String(id)); });
  if(q[0]==='/api/update') return Promise.resolve({ok:true,build:AndroidApp.build(),nowy:0});
  if(q[0]==='/api/pdf') return new Promise(res=>{ const id=++__id; __pend[id]=t=>{ try{res(JSON.parse(t));}catch(e){res({ok:false,blad:'Nie udało się utworzyć PDF.'});} }; AndroidApp.printHtml(body.html,body.name,cfg.paper,String(id)); });
  if(q[0]==='/api/bridge'){ const url=(cfg.bridgeUrl||'').trim(), key=(cfg.key||'').trim(); if(!url||!key) return Promise.resolve({ok:false,blad:'Wpisz adres mostu i klucz w ustawieniach.'});
    return new Promise(res=>{ const id=++__id; __pend[id]=t=>{ if(t==null||t===''){res({ok:false,offline:true,blad:'Brak połączenia z arkuszem.'});return;} try{res(JSON.parse(t));}catch(e){res({ok:false,blad:'Most nie zwrócił danych. Sprawdź adres mostu.'});} }; AndroidApp.post(url,JSON.stringify({klucz:key,akcja:body.akcja,nazwa:body.nazwa,dane:body.dane}),String(id)); }); }
  return Promise.resolve({ok:false,blad:'Nieznane polecenie.'});
}
window.appBack=()=>{ const d=document.querySelector('dialog[open]'); if(d){d.close();return true;} if(document.body.classList.contains('drawer')){document.body.classList.remove('drawer');return true;} if(document.body.classList.contains('dane-form')&&typeof daneTable==='function'){daneTable();return true;} return false; };
/* Wersja webowa (mini-apka na GitHub Pages / iPhone): bez serwera programu, prosto do mostu w arkuszu. */
const __mem={};
const __ls=(k,v)=>{ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ if(v===undefined) return __mem[k]==null?null:__mem[k]; __mem[k]=v; } return null; };
function webApi(path,body){ const q=path.split('?');
  if(q[0]==='/api/config'){ let c={}; try{ c=JSON.parse(__ls('kol.cfg')||'{}'); }catch(e){}
    if(body){ __ls('kol.cfg',JSON.stringify(body)); return Promise.resolve({ok:true,config:body}); }
    c.paper=c.paper||'A4-pion'; c.margin=c.margin||7; c.fontSize=c.fontSize||14; c.look=c.look||'karty'; c.layouts=c.layouts||{}; c.folder=c.folder||'-';
    return Promise.resolve({ok:true,config:c,build:window.MINI_BUILD||0}); }
  if(q[0]==='/api/cache'){ const k='c:'+decodeURIComponent((q[1]||'').slice(2)); if(body){ __ls(k,JSON.stringify(body.v)); return Promise.resolve({ok:true}); } let v=null; try{ v=JSON.parse(__ls(k)||'null'); }catch(e){} return Promise.resolve({ok:true,v}); }
  if(q[0]==='/api/update') return Promise.resolve({ok:true,build:window.MINI_BUILD||0,nowy:0});
  if(q[0]==='/api/file'){ try{ const blob=body.b64?new Blob([Uint8Array.from(atob(body.b64),c=>c.charCodeAt(0))]):new Blob([body.text||''],{type:'text/plain;charset=utf-8'}), a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=body.name||'plik'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); return Promise.resolve({ok:true,sciezka:body.name}); }catch(e){ return Promise.resolve({ok:false,blad:'Nie udało się zapisać pliku.'}); } }
  if(q[0]==='/api/bridge'){ const url=(cfg.bridgeUrl||'').trim(), key=(cfg.key||'').trim(); if(!url||!key) return Promise.resolve({ok:false,blad:'Wpisz adres mostu i klucz w ustawieniach.'});
    return fetch(url,{method:'POST',body:JSON.stringify({klucz:key,akcja:body.akcja,nazwa:body.nazwa,dane:body.dane}),redirect:'follow'}).then(r=>r.json()).catch(()=>({ok:false,offline:true,blad:'Brak połączenia z arkuszem.'})); }
  return Promise.resolve({ok:false,blad:'Ta funkcja jest dostępna w pełnym programie.'}); }
