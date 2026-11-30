'use strict';
/* Utwórz plik dla nowego ośrodka: kopia arkusza bez danych + własny klucz mostu */
(()=>{
let NF=null;
function nfShow(step){ $('nfStep1').hidden=step!==1; $('nfStep2').hidden=step!==2; }
$('nfOpen').onclick=()=>{ if(!cfg.bridgeUrl){ status('Najpierw połącz program z arkuszem.',true); return; } if($('dlg').open) $('dlg').close(); NF=null; $('nfName').value=$('nfName').value||'AS GAST – '; $('nfBusy').hidden=true; $('nfGo').disabled=false; nfShow(1); $('nfDlg').showModal(); $('nfName').focus(); };
$('nfGo').onclick=async()=>{ const nazwa=$('nfName').value.trim(); if(nazwa.length<3){ status('Wpisz nazwę pliku.',true); return; }
  $('nfGo').disabled=true; $('nfBusy').hidden=false;
  const d=await call({akcja:'utworz_plik',dane:{nazwa}});
  $('nfBusy').hidden=true; $('nfGo').disabled=false;
  if(!d.ok){ status(d.offline?'Brak internetu. Plik nie został utworzony.':d.blad,true); return; }
  NF=d; nfResult(); nfShow(2); };
function nfResult(){ const d=NF, li=a=>a.length?a.map(esc).join(', '):'—';
  $('nfInfo').innerHTML=`<p>Utworzono <b>${esc(d.nazwa)}</b> w folderze „${esc(d.folder)}” na Twoim Dysku Google.</p>
  <p class="nfl"><span>Adres pliku</span><input readonly value="${esc(d.url)}"><button type="button" class="btn" data-copy="${esc(d.url)}">Kopiuj</button></p>
  <p class="nfl"><span>Klucz mostu</span><input readonly value="${esc(d.klucz)}"><button type="button" class="btn" data-copy="${esc(d.klucz)}">Kopiuj</button></p>
  <details><summary>Co jest w pliku</summary><p><b>Zostawione:</b> ${li(d.zostawione)}</p><p><b>Wyczyszczone z danych:</b> ${li(d.wyczyszczone)}</p><p><b>Usunięte:</b> ${li(d.usuniete)}</p>${d.nieczyszczone.length?`<p class="warn">Zostały, bo korzystają z nich formuły, ale mogą mieć stare dane, sprawdź je: <b>${li(d.nieczyszczone)}</b></p>`:''}</details>
  <ol class="nfo"><li>Otwórz nowy plik, wybierz <b>Rozszerzenia → Apps Script</b>.${d.przypiety?' Kod mostu jest już w środku (skopiował się z plikiem).':' Usuń przykładowy kod i wklej kod mostu: <button type="button" class="btn" id="nfCode">Kopiuj kod mostu</button> Potem <b>Usługi (+) → Google Sheets API → Dodaj</b>.'}</li>
  <li><b>Wdróż → Nowe wdrożenie</b> → typ <b>Aplikacja internetowa</b>, Wykonaj jako: <b>Ja</b>, Kto ma dostęp: <b>Każdy</b> → Wdróż → zezwól na dostęp.</li>
  <li>Skopiuj <b>adres URL aplikacji internetowej</b> i wklej poniżej.</li></ol>`;
  $('nfUrl').value=''; }
$('nfDlg').addEventListener('click',async e=>{ const b=e.target.closest('[data-copy]'); if(b){ try{ await navigator.clipboard.writeText(b.dataset.copy); status('Skopiowano.'); }catch(x){ status('Nie udało się skopiować, zaznacz i skopiuj ręcznie.',true); } return; }
  if(e.target.id==='nfCode'){ try{ const t=await (await fetch('most.txt')).text(); await navigator.clipboard.writeText(t); status('Skopiowano kod mostu. Wklej go w edytorze Apps Script.'); }catch(x){ status('Nie udało się skopiować kodu mostu.',true); } } });
const nfUrlOk=()=>{ const u=$('nfUrl').value.trim(); if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)){ status('Wklej adres aplikacji internetowej (kończy się na /exec).',true); return null; } return u; };
$('nfQr').onclick=()=>{ const u=nfUrlOk(); if(!u||!NF) return; const q=qrcode(0,'M'); q.addData(QR_P+JSON.stringify({u,k:NF.klucz}),'Byte'); q.make(); $('qrBox').innerHTML=q.createSvgTag({cellSize:6,margin:24,scalable:true}); $('qrDlg').showModal(); };
$('nfSwitch').onclick=async()=>{ const u=nfUrlOk(); if(!u||!NF) return;
  if(!confirm(`Przełączyć ten program na plik „${NF.nazwa}”?\nObecne połączenie zostanie zastąpione. Wrócisz do niego, wpisując stary adres i klucz w Ustawieniach.`)) return;
  cfg.bridgeUrl=u; cfg.key=NF.klucz; await api('/api/config',cfg); $('nfDlg').close(); status('Przełączono na nowy plik. Wczytuję…'); try{ await loadList(); }catch(x){ status(x.message,true); } };
})();
