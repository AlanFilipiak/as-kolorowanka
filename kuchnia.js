'use strict';
/* Ekran kuchni: duży, czytelny widok dnia dla kuchni (tablet / drugi monitor).
   Godziny wydawania, grupy, liczby, diety, dania z menu i goście z AS Hub. Odświeża się sam. */
(()=>{
const K={d:null,t:null}, P=['Śniadanie','Obiad','Kolacja'], IK={Śniadanie:'☕',Obiad:'🍲',Kolacja:'🌙',Prowiant:'🎒',Podwieczorek:'🍪',Obiadokolacja:'🍽️',Ognisko:'🔥'};
const e=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dzis=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const hm=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const get=k=>{try{return localStorage.getItem(k);}catch(x){return null;}}, put=(k,v)=>{try{localStorage.setItem(k,v);}catch(x){}};
const mk=m=>{ const x=norm(m); return /sniad|śniad/.test(x)?'Śniadanie':/obiadokol/.test(x)?'Obiadokolacja':/obiad/.test(x)?'Obiad':/kolac/.test(x)?'Kolacja':/prowiant/.test(x)?'Prowiant':/podwiecz/.test(x)?'Podwieczorek':/ognisk/.test(x)?'Ognisko':''; };
function events(d){ if(typeof S==='undefined'||!S||!S.tiles||typeof R==='undefined') return null; const [,mo,da]=d.split('-').map(Number), i=S.tiles.findIndex(t=>t.day===da&&t.month===mo); if(i<0) return null;
  const d0=R.day; let ev=[]; try{ R.day=i; ev=(window.dayEventsAll||dayEvents)(); }catch(x){} finally{ R.day=d0; }
  return ev.map(x=>Object.assign({},x,{k:mk(x.meal),diet:String((S.wiersze[x.r]||{v:[]}).v[11]||'').trim()})); }
/* Widok klasyczny: zwykła kolorowanka wybranego dnia, bez narzędzi do PDF */
let SAV=null, LASTD=null, RT=0; const isC=()=>$('kitchen').classList.contains('classic');
function showDay(force){ if(typeof S==='undefined'||!S||!S.tiles) return; const d=K.d||dzis(); if(!force&&d===LASTD) return; LASTD=d; const [,mo,da]=d.split('-').map(Number), i=S.tiles.findIndex(t=>t.day===da&&t.month===mo);
  try{ focus=null; }catch(e){} sel.days=new Set(i>=0?[i]:[]); sel.info=false; sel.ogn=false; sel.extra=false; sel.diety=true; render(); const dk=$("desk"); if(dk) dk.scrollTop=0; if(i<0) status('Tego dnia nie ma we wczytanej kolorowance.',true); }
function classicOn(){ const k=$('kitchen'); k.classList.add('classic'); document.body.classList.add('ku-classic'); if(!SAV&&typeof sel!=='undefined') SAV={days:new Set(sel.days),info:sel.info,ogn:sel.ogn,extra:sel.extra,diety:sel.diety,hub:sel.hub}; LASTD=null; showDay(true); $('kuMode').textContent='🍳 Karty';
  clearInterval(RT); RT=setInterval(()=>{ const n=$('sheet')&&$('sheet').value; if(n&&typeof refreshSheet==='function') refreshSheet(n,true).then(()=>showDay(true)).catch(()=>{}); },120000); }
function classicOff(){ const k=$('kitchen'); k.classList.remove('classic'); document.body.classList.remove('ku-classic'); clearInterval(RT); if(SAV){ Object.assign(sel,SAV); SAV=null; try{ render(); }catch(e){} } $('kuMode').textContent='📋 Klasyczny'; }
function draw(){ const box=$('kuBody'); if(!box||$('kitchen').hidden) return; if(isC()){ $('kuClock').textContent=new Date().toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'}); $('kuDate').textContent=new Date((K.d||dzis())+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'long',day:'numeric',month:'long'}); showDay(); return; } const d=K.d||dzis(), now=new Date(), nowT=now.getHours()*60+now.getMinutes(), isToday=d===dzis();
  $('kuClock').textContent=now.toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'});
  $('kuDate').textContent=new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'long',day:'numeric',month:'long'});
  const ev=events(d)||[], hub=window.HUB?HUB.rows().filter(r=>P.some(m=>HUB.eats(r,d,m))):[];
  const meals=[...new Set(P.concat(ev.map(x=>x.k).filter(Boolean)))].filter(m=>P.includes(m)||ev.some(x=>x.k===m));
  const order=['Śniadanie','Prowiant','Obiad','Podwieczorek','Obiadokolacja','Kolacja','Ognisko']; meals.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  let next=null; if(isToday) ev.forEach(x=>{ if(x.t+30>=nowT&&(!next||x.t<next.t)) next=x; });
  box.innerHTML=(ev.length||hub.length?'':`<div class="kuempty">${events(d)===null?'Ten dzień nie jest w wczytanej kolorowance.':'Brak posiłków w kolorowance tego dnia.'}</div>`)+meals.map(m=>{ const es=ev.filter(x=>x.k===m), hs=window.HUB?hub.filter(r=>HUB.eats(r,d,m)):[];
    if(!es.length&&!hs.length) return '';
    const kids=es.reduce((a,x)=>a+x.kids,0)+hs.reduce((a,r)=>a+(parseInt(r[7],10)||0),0), ad=es.reduce((a,x)=>a+x.adults,0)+hs.reduce((a,r)=>a+(parseInt(r[8],10)||0),0);
    const dania=['dzieci','dorośli'].map(dla=>{ const en=window.MENU&&MENU.entry?MENU.entry(d,m,dla):null; return en&&en.dania.length?`<div class="kudish${en.zmiana?' zm':''}"><small>${dla}${en.forma==='szwedzki'?' · szwedzki':''}${en.zmiana?` <i class="kuzm">⟳ ZMIANA ${e(en.zmiana.t)}</i>`:''}</small>${en.dania.map(e).join(' · ')}${en.zmiana&&en.zmiana.prev.length?`<s class="kuprev">było: ${en.zmiana.prev.map(e).join(' · ')}</s>`:''}</div>`:''; }).join('');
    const diets=es.filter(x=>x.diet).map(x=>`<li><b>${e(x.name)}</b> ${e(x.diet)}</li>`).concat(hs.filter(r=>r[9]).map(r=>`<li><b>${e(r[2])}</b> ${e(r[9])}</li>`));
    const done=isToday&&es.length&&es.every(x=>x.t+45<nowT);
    return `<section class="kumeal${done?' done':''}"><header><span>${IK[m]||'🍽'}</span><h2>${m}</h2><b class="kucnt">${kids+ad}</b><small>${kids} dz + ${ad} dor</small></header>${dania||'<div class="kudish none">menu nieustalone</div>'}
     <ol class="kuslots">${es.map(x=>`<li class="${next===x?'next':''}${isToday&&x.t+45<nowT?' past':''}" style="--c:${e(x.color)}"><time>${hm(x.t)}</time><span>${e(x.name)}</span><b>${x.kids}${x.adults?'+'+x.adults:''}</b>${x.place?`<em>${e(x.place)}</em>`:''}</li>`).join('')}
     ${hs.map(r=>`<li class="hub"><time>Hub</time><span>${e(r[2])}</span><b>${(parseInt(r[7],10)||0)}${parseInt(r[8],10)?'+'+parseInt(r[8],10):''}</b><em>${e(r[1])}</em></li>`).join('')}</ol>
     ${diets.length?`<div class="kudiet"><b>⚠ Diety</b><ul>${diets.join('')}</ul></div>`:''}</section>`; }).join(''); }
function open(){ if(!K.d) K.d=dzis(); if(window.MENU&&MENU.load&&!MENU.T.Menu) MENU.load().then(draw).catch(()=>{}); $('kitchen').hidden=false; document.body.classList.add('ku-on'); if(get('as.kuMode')==='c') classicOn(); draw(); clearInterval(K.t); K.t=setInterval(draw,30000); }
function close(){ if(isC()) classicOff(); $('kitchen').hidden=true; document.body.classList.remove('ku-on'); clearInterval(K.t); if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); }
$('kuClose').onclick=close; $('kuMode').onclick=()=>{ if(isC()){ classicOff(); put('as.kuMode','k'); } else { classicOn(); put('as.kuMode','c'); } draw(); }; $('kuFull').onclick=()=>{ const el=$('kitchen'); if(document.fullscreenElement) document.exitFullscreen(); else if(el.requestFullscreen) el.requestFullscreen().catch(()=>{}); };
$('kuPrev').onclick=()=>{ K.d=addDays(K.d||dzis(),-1); draw(); }; $('kuNext').onclick=()=>{ K.d=addDays(K.d||dzis(),1); draw(); }; $('kuToday').onclick=()=>{ K.d=dzis(); draw(); };
const st=$('kuStart'); st.checked=get('as.kuchnia')==='1'; st.onchange=()=>put('as.kuchnia',st.checked?'1':'0');
document.addEventListener('keydown',ev=>{ if(!$('kitchen').hidden&&ev.key==='Escape'&&!document.fullscreenElement) close(); });
['kuOpen','mnKitchen'].forEach(id=>{ const b=$(id); if(b) b.onclick=()=>{ if($('dlg').open) $('dlg').close(); open(); }; });
if(get('as.kuchnia')==='1'){ let n=0; const w=setInterval(()=>{ n++; if((typeof S!=='undefined'&&S&&S.tiles)||n>40){ clearInterval(w); open(); } },500); }
window.KUCHNIA={open,close,draw};
})();
