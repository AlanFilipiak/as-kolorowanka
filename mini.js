'use strict';
/* AS Kolorowanka mini: tylko wybór arkusza i dni + podgląd kolorowanki, ekran zawsze włączony.
   Ten plik dokłada się tylko w mini-apce (APK mini i wersja webowa na GitHub Pages). */
window.MINI=true; window.MINI_BUILD=window.MINI_BUILD||0;
if(!window.AndroidApp&&!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.WEBAPP=true;
document.documentElement.classList.add('mini');
document.head.insertAdjacentHTML('beforeend',`<style>
html.mini .nav,html.mini #make,html.mini .tools,html.mini #upd,html.mini #pview,html.mini #fitPage,html.mini .fitlab,html.mini #mnKitchen,html.mini #hubOpen,html.mini #kuOpen{display:none!important}
html.mini #overlay,html.mini .belka,html.mini footer .hint,html.mini #zAll,html.mini #zMinus,html.mini #zPlus,html.mini #zoom,html.mini .presets,html.mini #kuMode,html.mini #kuClose,html.mini #kuFull,html.mini .kulogo,html.mini #jPrint{display:none!important}
html.mini .paper{height:auto!important;box-shadow:none;margin:0 auto 10px}html.mini #grid .pscale{display:none}
html.mini .topbar{flex-wrap:wrap!important;row-gap:6px}html.mini .mtabs{order:10;flex:1 1 100%!important}html.mini #themeBtn{display:none}html.mini footer #status{font-size:12px}
.mtabs{display:flex;gap:4px;padding:4px;background:var(--panel2);border-radius:14px;border:1px solid var(--line);flex:1;min-width:0}
.mtabs button{flex:1;border:0;border-radius:10px;background:transparent;font-weight:700;font-size:15px;padding:9px 6px;color:var(--muted);white-space:nowrap}.mtabs button.on{background:var(--accent);color:#06281a}
.mfs{display:flex;gap:4px}.mfs button{min-width:40px;font-weight:800}
html.mini #kitchen{top:var(--mtop,58px)}html.mini #kitchen .kutop{padding:6px 10px}html.mini #kuBody{zoom:var(--mz,1)}html.mini .jadv{zoom:var(--mz,1)}
html.mini.mt-dni main{visibility:hidden}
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
  /* Zakładki: Klasyczny / Po dniach / Menu + wielkość tekstu */
  const tabs=document.createElement('div'); tabs.className='mtabs'; tabs.innerHTML='<button data-t="klas">Klasyczny</button><button data-t="dni">Po dniach</button><button data-t="menu">Menu</button>';
  const fs=document.createElement('div'); fs.className='mfs'; fs.innerHTML='<button class="tbtn" data-f="-1" aria-label="Mniejszy tekst">A−</button><button class="tbtn" data-f="1" aria-label="Większy tekst">A+</button>';
  const tb=document.querySelector('.topbar'); tb.insertBefore(tabs,document.querySelector('.topbar .grow')); st.parentNode.insertBefore(fs,b);
  const zk=()=>{ const v=parseFloat(get('mini.z')||'1'); return isFinite(v)?v:1; };
  const setZ=()=>{ document.documentElement.style.setProperty('--mz',zk()); if(typeof cfg!=='undefined'&&cfg&&typeof S!=='undefined'&&S){ const f=Math.round(14*zk()); if(cfg.fontSize!==f){ cfg.fontSize=f; try{ $('fontSize').value=f; render(); }catch(e){} } } };
  fs.querySelectorAll('button').forEach(x=>x.onclick=()=>{ const v=Math.max(.7,Math.min(2.2,Math.round((zk()+(+x.dataset.f)*.1)*10)/10)); put('mini.z',String(v)); setZ(); });
  const mtop=()=>document.documentElement.style.setProperty('--mtop',(tb.getBoundingClientRect().height)+'px');
  window.MINI_TAB=t=>{ put('mini.tab',t); tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.t===t)); document.documentElement.classList.toggle('mt-dni',t==='dni'); mtop();
    if(t!=='dni'&&window.KUCHNIA&&!$('kitchen').hidden) KUCHNIA.close();
    if(t==='menu'){ const n=$('navJ'); if(n) n.click(); }
    else { const k=$('navK'); if(k&&document.body.classList.contains('jad-on')) k.click(); }
    if(t==='dni'&&window.KUCHNIA){ put('as.kuMode','k'); KUCHNIA.open(); }
    if(t==='klas'&&typeof S!=='undefined'&&S){ try{ cfg.pview=false; cfg.fitPage=false; autoFit=true; fitZoom(); render(); }catch(e){} } };
  tabs.querySelectorAll('button').forEach(x=>x.onclick=()=>MINI_TAB(x.dataset.t));
  addEventListener('resize',()=>{ mtop(); });
  let tries=0; const boot=setInterval(()=>{ tries++; if((typeof S!=='undefined'&&S)||tries>60){ clearInterval(boot); try{ cfg.pview=false; cfg.fitPage=false; cfg.paper='A4-pion'; }catch(e){} setZ(); MINI_TAB(get('mini.tab')||'klas'); } },500);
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
