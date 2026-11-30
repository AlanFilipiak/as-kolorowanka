'use strict';
/* Menu (jadłospis): kalendarz śniadań, obiadów i kolacji + druk menu A4/A3 w stylu winietek.
   Dane te same co w Gastro → Posiłki (zakładka „Menu” w arkuszu). */
(()=>{
const J={on:false,mon:null,day:null,dla:'dzieci'}, MEALS=['Śniadanie','Obiad','Kolacja'], IK={Śniadanie:'☕',Obiad:'🍲',Kolacja:'🌙'};
const MIES=['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];
const DNI=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'];
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const ent=(d,m)=>window.MENU&&MENU.entry?MENU.entry(d,m,J.dla):null;
const monday=d=>{ const x=new Date(d+'T12:00:00Z'); return addDays(d,-((x.getUTCDay()+6)%7)); };
const canEd=()=>!window.MINI||!!(typeof cfg!=='undefined'&&cfg.menuEd);
function put(d,m,dania,uw){ const e=ent(d,m), k=`${pl(d)}|${m}|${J.dla}`; if(!dania.length&&!(uw||'').trim()&&!(e&&e.zmiana)){ if(e) MENU.setRow('Menu',k,null); return; }
  let u=uw!=null?uw:(e?e.uwagi:''); J.fresh=J.fresh||new Set(); if(!e||!e.dania.length) J.fresh.add(k); const changed=e&&e.dania.length&&!J.fresh.has(k)&&e.dania.join('|')!==dania.join('|');
  if(window.MINI&&changed){ const n=new Date(), p2=x=>String(x).padStart(2,'0'), prev=e.zmiana?e.zmiana.prev:e.dania; u=(u+` ⟦ZMIANA ${p2(n.getDate())}.${p2(n.getMonth()+1)} ${p2(n.getHours())}:${p2(n.getMinutes())}${prev.length?' · było: '+prev.join(' | '):''}⟧`).trim(); }
  MENU.setRow('Menu',k,[pl(d),m,J.dla,e?e.forma:(m==='Obiad'?'serwowany':'szwedzki'),dania.join(' | '),u]); }
function clearZ(d,m){ const e=ent(d,m); if(!e) return; MENU.setRow('Menu',`${pl(d)}|${m}|${J.dla}`,[pl(d),m,J.dla,e.forma,e.dania.join(' | '),e.uwagi],{clearZ:true}); }
const zmB=e=>e&&e.zmiana?`<div class="jzm"><b>⟳ ZMIANA ${esc(e.zmiana.t)}</b>${e.zmiana.prev.length?`<span>było: <s>${esc(e.zmiana.prev.join(', '))}</s></span>`:''}${window.MINI?'':`<button type="button" class="lnk" data-zx="1" title="Usuń znacznik zmiany">✕</button>`}</div>`:'';
function dom(){ if($('jadView')) return; const s=document.createElement('section'); s.className='jadv'; s.id='jadView'; document.querySelector('main').appendChild(s); }
async function open(){ if(typeof R!=='undefined'&&R.on) setView(false); if(typeof daneOff==='function') daneOff(); document.body.classList.remove('menu-on');
  ['navK','navD','navS','navM'].forEach(i=>{ const b=$(i); if(b) b.classList.remove('on'); }); $('navJ').classList.add('on');
  dom(); J.on=true; document.body.classList.add('dane-on','jad-on'); if(!J.day){ J.day=today(); J.mon=J.day.slice(0,7); }
  draw(); if(window.MENU&&(!MENU.T.Menu||!MENU.T.Dania)){ $('jadView').innerHTML='<p class="note" style="padding:20px">Wczytuję menu i dania…</p>'; try{ await MENU.load(); }catch(e){} draw(); } }
function off(){ if(!J.on) return; J.on=false; document.body.classList.remove('jad-on'); $('navJ').classList.remove('on'); }
function draw(){ if(!J.on) return; const v=$('jadView'), [y,mo]=J.mon.split('-').map(Number), first=`${J.mon}-01`, start=monday(first), t0=today();
  const last=new Date(Date.UTC(y,mo,0)).toISOString().slice(0,10), end=addDays(monday(last),6), cells=[]; for(let d=start;d<=end;d=addDays(d,1)) cells.push(d);
  const cell=d=>{ const out=d.slice(0,7)!==J.mon, x=new Date(d+'T12:00:00Z'), we=[0,6].includes(x.getUTCDay());
    return `<button type="button" class="jc${out?' out':''}${d===J.day?' on':''}${d===t0?' today':''}${we?' we':''}" data-d="${d}"><span class="jn">${+d.slice(8)}</span>${MEALS.map(m=>{ const e=ent(d,m); return e&&e.dania.length?`<span class="jm${e.zmiana?' z':''}"><i>${e.zmiana?'⟳':IK[m]}</i>${esc(e.dania.join(' · '))}</span>`:''; }).join('')}</button>`; };
  const D=J.day, dx=new Date(D+'T12:00:00Z');
  const ED=canEd();
  const meal=m=>{ const e=ent(D,m), L=e?e.dania:[]; if(!ED) return `<div class="jmeal ro${e&&e.zmiana?' zm':''}" data-m="${m}"><h4><i>${IK[m]}</i>${m}</h4>${zmB(e)}<ul>${L.map(x=>`<li><span>${esc(x)}</span></li>`).join('')||'<li class="em">brak menu</li>'}</ul>${e&&e.uwagi?`<p class="juwr">${esc(e.uwagi)}</p>`:''}</div>`;
    return `<div class="jmeal${e&&e.zmiana?' zm':''}" data-m="${m}"><h4><i>${IK[m]}</i>${m}<span class="grow"></span><button type="button" class="btn sm" data-list="${m}" title="Wybierz z listy dań">📖 z listy</button></h4>${zmB(e)}
    <ul>${L.map((x,i)=>`<li><span>${esc(x)}</span><button type="button" class="ic" data-up="${i}" title="W górę"${i?'':' disabled'}>↑</button><button type="button" class="ic" data-rm="${i}" title="Usuń">✕</button></li>`).join('')||'<li class="em">nic jeszcze</li>'}</ul>
    <input list="jadDl" data-add="${m}" placeholder="+ wpisz danie i Enter"><input class="juw" data-uw="${m}" value="${esc(e?e.uwagi:'')}" placeholder="uwagi (np. godz., bez glutenu)"></div>`; };
  const wk=monday(D), week=Array.from({length:7},(_,i)=>addDays(wk,i)), strip=`<div class="jweek"><button type="button" class="btn" id="jwP" aria-label="Poprzedni tydzień">‹</button>${week.map(d=>{ const x=new Date(d+'T12:00:00Z'), has=MEALS.some(m=>{ const e=ent(d,m); return e&&e.dania.length; }), z=MEALS.some(m=>{ const e=ent(d,m); return e&&e.zmiana; }); return `<button type="button" class="jwd${d===D?' on':''}${d===t0?' today':''}" data-d="${d}"><small>${['nd','pn','wt','śr','cz','pt','sb'][x.getUTCDay()]}</small><b>${+d.slice(8)}</b><i>${z?'⟳':has?'•':''}</i></button>`; }).join('')}<button type="button" class="btn" id="jwN" aria-label="Następny tydzień">›</button></div>`;
  if(window.MINI){ v.classList.add('jmini'); v.innerHTML=`<div class="jbar"><span class="jmon">${MIES[+D.slice(5,7)-1]} ${D.slice(0,4)}</span><button type="button" class="btn" id="jToday">Dziś</button><span class="seg" id="jDla"><button data-v="dzieci"${J.dla==='dzieci'?' class="on"':''}>Dzieci</button><button data-v="dorośli"${J.dla==='dorośli'?' class="on"':''}>Dorośli</button></span>${ED?'':'<span class="jro">tylko podgląd</span>'}</div>${strip}<div class="jday"><h3>${DNI[dx.getUTCDay()]} <small>${pl(D)}</small></h3>${MEALS.map(meal).join('')}</div><datalist id="jadDl">${(window.MENU?MENU.dishes():[]).map(d=>`<option value="${esc(d.nazwa)}">`).join('')}</datalist>`; bindDay(v,D,y,mo); return; }
  v.innerHTML=`<div class="jbar"><button type="button" class="btn" id="jPrev" aria-label="Poprzedni miesiąc">‹</button><b class="jmon">${MIES[mo-1]} ${y}</b><button type="button" class="btn" id="jNext" aria-label="Następny miesiąc">›</button><button type="button" class="btn" id="jToday">Dziś</button>
    <span class="seg" id="jDla"><button data-v="dzieci"${J.dla==='dzieci'?' class="on"':''}>Dzieci</button><button data-v="dorośli"${J.dla==='dorośli'?' class="on"':''}>Dorośli</button></span><span class="grow"></span>
    <button type="button" class="btn" id="jCopy" title="Skopiuj menu tego dnia na następny dzień">⧉ Na jutro</button>${window.WEBAPP?"":`<button type="button" class="primary" id="jPrint">🖨 Drukuj menu</button>`}</div>
   <div class="jbody"><div class="jcal"><div class="jhd">${['pn','wt','śr','cz','pt','sb','nd'].map(x=>`<span>${x}</span>`).join('')}</div><div class="jgrid">${cells.map(cell).join('')}</div></div>
   <div class="jday"><h3>${DNI[dx.getUTCDay()]} <small>${pl(D)}</small></h3>${MEALS.map(meal).join('')}</div></div>
   <datalist id="jadDl">${(window.MENU?MENU.dishes():[]).map(d=>`<option value="${esc(d.nazwa)}">`).join('')}</datalist>`;
  bindDay(v,D,y,mo); }
function bindDay(v,D,y,mo){ const on=(id,f)=>{ const e=$(id); if(e) e.onclick=f; };
  on('jwP',()=>{ J.day=addDays(D,-7); J.mon=J.day.slice(0,7); draw(); }); on('jwN',()=>{ J.day=addDays(D,7); J.mon=J.day.slice(0,7); draw(); });
  v.querySelectorAll('.jwd').forEach(b=>b.onclick=()=>{ J.day=b.dataset.d; J.mon=J.day.slice(0,7); draw(); });
  v.querySelectorAll('[data-zx]').forEach(b=>b.onclick=()=>{ clearZ(D,b.closest('.jmeal').dataset.m); draw(); });
  if(!$('jPrev')){ on('jToday',()=>{ J.day=today(); J.mon=J.day.slice(0,7); draw(); }); v.querySelectorAll('#jDla button').forEach(b=>b.onclick=()=>{ J.dla=b.dataset.v; draw(); }); if(!canEd()) return; }
  else {
  $('jPrev').onclick=()=>{ const d=new Date(Date.UTC(y,mo-2,1)); J.mon=d.toISOString().slice(0,7); draw(); };
  $('jNext').onclick=()=>{ const d=new Date(Date.UTC(y,mo,1)); J.mon=d.toISOString().slice(0,7); draw(); };
  $('jToday').onclick=()=>{ J.day=today(); J.mon=J.day.slice(0,7); draw(); };
  v.querySelectorAll('#jDla button').forEach(b=>b.onclick=()=>{ J.dla=b.dataset.v; draw(); });
  v.querySelectorAll('.jc').forEach(b=>b.onclick=()=>{ J.day=b.dataset.d; if(J.day.slice(0,7)!==J.mon) J.mon=J.day.slice(0,7); draw(); });
  }
  if($('jCopy')) $('jCopy').onclick=()=>{ const n=addDays(D,1); MEALS.forEach(m=>{ const e=ent(D,m); if(e) put(n,m,e.dania.slice(),e.uwagi); }); J.day=n; J.mon=n.slice(0,7); draw(); status('Skopiowano menu na '+pl(n)+'.'); };
  if($('jPrint')) $('jPrint').onclick=printDlg;
  v.querySelectorAll('.jmeal:not(.ro)').forEach(c=>{ const m=c.dataset.m, L=()=>{ const e=ent(D,m); return e?e.dania.slice():[]; };
    c.querySelector('[data-add]').onkeydown=e=>{ if(e.key!=='Enter') return; e.preventDefault(); const x=e.target.value.trim(); if(!x) return; const l=L(); l.push(x); put(D,m,l); draw(); const n=$('jadView').querySelector(`[data-add="${m}"]`); if(n) n.focus(); };
    c.querySelector('[data-add]').onchange=e=>{ const x=e.target.value.trim(); if(x&&(window.MENU?MENU.dishes():[]).some(d=>d.nazwa===x)){ const l=L(); l.push(x); put(D,m,l); draw(); const n=$('jadView').querySelector(`[data-add="${m}"]`); if(n) n.focus(); } };
    c.querySelector('[data-uw]').onchange=e=>{ put(D,m,L(),e.target.value.trim()); draw(); };
    c.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ const l=L(); l.splice(+b.dataset.rm,1); put(D,m,l); draw(); });
    c.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{ const l=L(), i=+b.dataset.up; [l[i-1],l[i]]=[l[i],l[i-1]]; put(D,m,l); draw(); });
    c.querySelector('[data-list]').onclick=()=>{ if(!window.MENU||!MENU.pick) return; MENU.pick(D,m,J.dla); const dl=$('pickDlg'); dl.addEventListener('close',()=>setTimeout(draw,50),{once:true}); }; }); }
/* druk */
async function printDlg(){ if(!window.WINIETKI) return; await WINIETKI.load(); let d=$('jpDlg'); if(!d){ d=document.createElement('dialog'); d.id='jpDlg'; d.className='jpdlg'; document.body.appendChild(d); }
  const P=Object.assign({tpl:'wk_mik',paper:'A4-pion',title:'Menu',qr:true},(await cacheGet('jad_druk'))||{}), mon=monday(J.day), ks=WINIETKI.kList();
  d.innerHTML=`<style>${WINIETKI.css}</style><form method="dialog"><h3>🖨 Drukuj menu</h3>
   <div class="jpg"><label class="if"><span>Od</span><input type="date" id="jpOd" value="${mon}"></label><label class="if"><span>Do</span><input type="date" id="jpDo" value="${addDays(mon,6)}"></label>
   <span class="seg" id="jpQ"><button type="button" data-q="d">ten dzień</button><button type="button" data-q="w">tydzień</button><button type="button" data-q="m">miesiąc</button></span></div>
   <label class="if"><span>Tytuł</span><input id="jpT" value="${esc(P.title)}"></label>
   <div class="jpth">${ks.map(t=>`<button type="button" data-t="${esc(t.id)}"${t.id===P.tpl?' class="on"':''} title="${esc(t.name)}">${t.thumb}<small>${esc(t.name)}</small></button>`).join('')}</div>
   <div class="jpg"><label class="if"><span>Papier</span><select id="jpP">${[['A4-pion','A4 pionowo'],['A4-poziom','A4 poziomo'],['A3-pion','A3 pionowo'],['A3-poziom','A3 poziomo']].map(([v,n])=>`<option value="${v}"${v===P.paper?' selected':''}>${n}</option>`).join('')}</select></label>
   <label class="itg"><input type="checkbox" id="jpQr"${P.qr?' checked':''}><span>kod QR (jak na winietkach)</span></label></div>
   <p class="note" id="jpInfo"></p><div class="row"><button value="x" class="btn">Anuluj</button><button type="button" class="primary" id="jpGo">🖨 Utwórz PDF</button></div></form>`;
  const info=()=>{ const n=days().filter(x=>x.meals.length).length; $('jpInfo').textContent=n?`${n} ${n===1?'dzień':'dni'} z menu (${J.dla}).`:'W tym zakresie nie ma jeszcze menu.'; };
  const days=()=>{ const out=[]; let a=$('jpOd').value, b=$('jpDo').value; if(!a||!b||b<a) return out; for(let x=a;x<=b&&out.length<62;x=addDays(x,1)){ const dt=new Date(x+'T12:00:00Z'); out.push({d:x,label:`${DNI[dt.getUTCDay()]} ${pl(x).slice(0,5)}`,meals:MEALS.map(m=>{ const e=ent(x,m); return e&&e.dania.length?{m,dania:e.dania,uw:e.uwagi}:null; }).filter(Boolean)}); } return out; };
  d.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ P.tpl=b.dataset.t; d.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===b)); });
  d.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{ const q=b.dataset.q; if(q==='d'){ $('jpOd').value=J.day; $('jpDo').value=J.day; } else if(q==='w'){ $('jpOd').value=mon; $('jpDo').value=addDays(mon,6); } else { const f=J.mon+'-01', n=new Date(Date.UTC(+J.mon.slice(0,4),+J.mon.slice(5,7),0)).toISOString().slice(0,10); $('jpOd').value=f; $('jpDo').value=n; } info(); });
  ['jpOd','jpDo'].forEach(i=>$(i).onchange=info); info();
  $('jpGo').onclick=async()=>{ const ds=days().filter(x=>x.meals.length); if(!ds.length){ info(); return; } P.paper=$('jpP').value; P.title=$('jpT').value.trim()||'Menu'; P.qr=$('jpQr').checked; cacheSet('jad_druk',P);
    const a=ds[0].d, b=ds[ds.length-1].d, sub=a===b?`${DNI[new Date(a+'T12:00:00Z').getUTCDay()]} ${pl(a)}`:`${pl(a).slice(0,5)} – ${pl(b)}`;
    const html=WINIETKI.menuHtml({tpl:P.tpl,paper:P.paper,title:P.title,sub:sub+(J.dla==='dorośli'?' · dorośli':''),days:ds,qr:P.qr?await WINIETKI.menuQr():''});
    status('Tworzę PDF menu…'); d.close(); try{ const r=await api('/api/pdf',{html,name:('Menu '+sub).replace(/[<>:"\/\\|?*]/g,'_')}); if(!r.ok) throw new Error(r.blad); status('Zapisano: '+r.sciezka); }catch(e){ status(e.message,true); } };
  d.showModal(); }
['navK','navD','navS','navM'].forEach(id=>{ const b=$(id); if(b) b.addEventListener('click',()=>{ const was=J.on; off(); if(was&&id!=='navD'&&id!=='navM'&&typeof daneOff==='function') daneOff(); }); });
$('navJ').onclick=open;
window.JADLOSPIS={open,draw};
})();
