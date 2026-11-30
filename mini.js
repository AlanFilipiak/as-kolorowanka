'use strict';
/* AS Kolorowanka mini: tylko wybór arkusza i dni + podgląd kolorowanki, ekran zawsze włączony.
   Ten plik dokłada się tylko w mini-apce (APK mini i wersja webowa na GitHub Pages). */
window.MINI=true; window.MINI_BUILD=window.MINI_BUILD||0;
if(!window.AndroidApp&&!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.WEBAPP=true;
document.documentElement.classList.add('mini');
document.head.insertAdjacentHTML('beforeend',`<style>
html.mini .nav,html.mini #make,html.mini .tools,html.mini #upd,html.mini #pview,html.mini #fitPage,html.mini .fitlab,html.mini #mnKitchen,html.mini #hubOpen,html.mini #kuOpen{display:none!important}
html.mini.mini-menu .topbar .nav{display:flex!important}html.mini-menu #navD,html.mini-menu #navS,html.mini-menu #navM,html.mini-menu .ngrp+.ngrp,html.mini-menu .ncap{display:none!important}html.mini-menu .topbar .nav button i{display:none}
html.mini .brand b::after{content:' mini';font-weight:500;opacity:.6}
#awake{font-size:17px}#awake.on{background:#f5c84222;border-color:#f5c842}
.mdlg{max-width:420px}.mdlg label{display:flex;flex-direction:column;gap:4px;margin:8px 0;font-size:13px}.mdlg input{width:100%}.mdlg .row{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.mdlg .note{font-size:12px;opacity:.75}
</style>`);
document.addEventListener('DOMContentLoaded',()=>{
  const get=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, put=(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} };
  /* Ekran zawsze włączony */
  const b=document.createElement('button'); b.id='awake'; b.className='tbtn'; b.title='Ekran zawsze włączony'; b.setAttribute('aria-label','Ekran zawsze włączony');
  const st=document.getElementById('settings'); st.parentNode.insertBefore(b,st);
  let wl=null; const want=()=>get('mini.awake')!=='0';
  async function apply(){ const on=want(); b.classList.toggle('on',on); b.textContent=on?'☀':'☾'; b.title=on?'Ekran zawsze włączony (kliknij, aby wyłączyć)':'Ekran może gasnąć (kliknij, aby trzymać włączony)';
    if(window.AndroidApp&&AndroidApp.keepOn){ AndroidApp.keepOn(on); return; }
    try{ if(on&&'wakeLock' in navigator){ if(!wl&&document.visibilityState==='visible'){ wl=await navigator.wakeLock.request('screen'); wl.addEventListener('release',()=>{ wl=null; }); } } else if(wl){ await wl.release(); wl=null; } }catch(e){} }
  b.onclick=()=>{ put('mini.awake',want()?'0':'1'); apply(); };
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') apply(); });
  document.addEventListener('pointerdown',()=>{ if(want()&&!wl&&!window.AndroidApp) apply(); },{passive:true});
  apply();
  /* Ustawienia mini: tylko połączenie z mostem */
  const d=document.createElement('dialog'); d.className='mdlg'; d.innerHTML=`<form method="dialog"><h3>Połączenie z arkuszem</h3>
    <label>Adres mostu (URL wdrożenia Apps Script)<input id="mUrl" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec"></label>
    <label>Klucz mostu<input id="mKey" type="password" autocomplete="off"></label>
    <p class="note" id="mMenuSt"></p>
    <p class="note">Klucz zostaje tylko na tym telefonie. Najprościej: zeskanuj kod z programu na komputerze (⚙ → kod QR).</p>
    <div class="row"><button type="button" class="btn" id="mScan">📷 Skanuj kod</button><span style="flex:1"></span><button value="x" class="btn">Anuluj</button><button type="button" class="primary" id="mOk">Zapisz</button></div></form>`;
  document.body.appendChild(d);
  const open=()=>{ document.getElementById('mUrl').value=cfg.bridgeUrl||''; document.getElementById('mKey').value=cfg.key||''; const ms=document.getElementById('mMenuSt'); ms.innerHTML=cfg.menuEd?'✅ Edycja menu włączona (kod dla kuchni). <button type="button" class="btn sm" id="mMenuOff">Wyłącz</button>':'Edycja menu: wyłączona – zeskanuj „kod dla kuchni” z programu.'; const mo=document.getElementById('mMenuOff'); if(mo) mo.onclick=async()=>{ cfg.menuEd=false; await api('/api/config',cfg); location.reload(); }; d.showModal(); };
  document.getElementById('mOk').onclick=async()=>{ cfg.bridgeUrl=document.getElementById('mUrl').value.trim(); cfg.key=document.getElementById('mKey').value.trim(); await api('/api/config',cfg); d.close(); location.reload(); };
  document.getElementById('mScan').onclick=()=>{ d.close(); if(typeof openScan==='function') openScan(); };
  st.onclick=open; window.openSettings=open;
});
