'use strict';
/* Telefon: sprawdzanie aktualizacji w folderze na Dysku (przez most) */
async function updFolder(){ const v=await cacheGet('upd_folder'); return typeof v==='string'?v:''; }
window.addEventListener('load',async()=>{ const f=$('updFolder'); if(!f) return; f.value=await updFolder(); f.addEventListener('change',()=>{ const v=f.value.trim(); if(v&&!/[-\w]{25,}/.test(v)){ status('Wklej link do folderu na Dysku Google.',true); return; } cacheSet('upd_folder',v); status(v?'Zapisano folder aktualizacji.':'Folder aktualizacji: domyślny.'); }); });
(()=>{ const A=window.AndroidApp; if(!A||!A.installApk||window.MINI) return;
  const btn=$('updCheck'); if(btn) btn.hidden=false;
  async function check(reczne){
    if(!cfg.bridgeUrl){ if(reczne) status('Najpierw połącz aplikację z arkuszem.',true); return; }
    if(reczne) status('Sprawdzam aktualizacje…');
    const folder=await updFolder(); const d=await call({akcja:'aktualizacja',dane:{folder}});
    if(!d.ok){ if(reczne) status(d.offline?'Brak internetu.':'Nie mogę sprawdzić aktualizacji: '+d.blad,true); return; }
    try{ localStorage.setItem('upd.at',String(Date.now())); }catch(e){}
    const mam=A.build();
    if(!(d.build>mam)){ if(reczne) status(`Masz najnowszą wersję (build ${mam}).`); return; }
    if(!confirm(`Jest nowa wersja AS GAST: build ${d.build} (masz ${mam}).\nPobrać i zainstalować teraz?`)) return;
    status(`Pobieram build ${d.build}…`);
    const p=await call({akcja:'aktualizacja_pobierz',dane:{build:d.build,folder}});
    if(!p.ok||!p.b64){ status('Nie udało się pobrać aktualizacji: '+(p.blad||'brak pliku'),true); return; }
    const r=A.installApk(p.b64);
    if(r==='zgoda') status('Zezwól tej aplikacji na instalowanie, wróć i kliknij „Sprawdź aktualizacje” w Ustawieniach.',true);
    else if(r==='ok') status('Otwieram instalator. Potwierdź „Aktualizuj”.');
    else status('Nie udało się zapisać aktualizacji.',true);
  }
  if(btn) btn.onclick=()=>{ if($('dlg').open) $('dlg').close(); check(true); };
  window.addEventListener('load',()=>setTimeout(()=>{ let at=0; try{ at=+localStorage.getItem('upd.at')||0; }catch(e){} if(Date.now()-at>6*3600e3) check(false); },8000));
})();
