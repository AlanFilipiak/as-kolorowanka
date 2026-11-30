'use strict';
/* Wygląd: motyw jasny/ciemny/systemowy, zwijany spis po lewej */
(()=>{
const get=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, put=(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} };
const ICON={auto:'🌗',light:'☀️',dark:'🌙'}, NAZWA={auto:'jak w systemie',light:'jasny',dark:'ciemny'};
function apply(m){ const r=document.documentElement; if(m==='auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme',m); const b=$('themeBtn'); if(b){ b.textContent=ICON[m]; b.title='Motyw: '+NAZWA[m]+' (kliknij, aby zmienić)'; } }
let mode=get('as.theme')||'auto'; apply(mode);
$('themeBtn').onclick=()=>{ mode=mode==='auto'?'light':mode==='light'?'dark':'auto'; put('as.theme',mode); apply(mode); status('Motyw: '+NAZWA[mode]+'.'); };
const side=on=>{ document.body.classList.toggle('asideOff',!on); put('as.aside',on?'1':'0'); };
side(get('as.aside')!=='0');
$('asideX').onclick=()=>side(false); $('asideOpen').onclick=()=>side(true);
})();
/* Pamięć ostatniego działu (Kolorowanka / Dane / Sala / Gastro) */
(()=>{ const T=['navK','navD','navS','navM','navJ'], get=()=>{try{return localStorage.getItem('as.tab');}catch(e){return null;}};
  T.forEach(id=>{ const b=document.getElementById(id); if(b) b.addEventListener('click',()=>{ try{localStorage.setItem('as.tab',id);}catch(e){} }); });
  const t=get(); if(t&&t!=='navK'){ let n=0; const w=setInterval(()=>{ n++; const b=document.getElementById(t); if((typeof S!=='undefined'&&S)||n>30){ clearInterval(w); if(b&&!b.hidden&&getComputedStyle(b).display!=='none') b.click(); } },300); } })();
