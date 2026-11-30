'use strict';
/* Zakładka Dane: formularz na arkuszu Dane wej */
const DW={on:false,data:null,row:null,form:null,q:'',gq:'',picks:new Set(),cols:[],link:new Set(),open:new Set()};
/* Zmiany czekające na wysłanie: { n: {nazwa, z:{c:{c,t,v,s}}} } */
const PEND={rows:{}};
const B0=13,BL=29,DNI=15,KT=448;
const iso=s=>{const m=String(s||'').match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:'';};
const pl=s=>{const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}.${m[2]}.${m[1]}`:'';};
const hm=s=>{const m=String(s||'').match(/^(\d{1,2}):(\d{2})/);return m?m[1].padStart(2,'0')+':'+m[2]:'';};
const addDays=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const WD=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'];
const dlabel=d=>{const x=new Date(d+'T12:00:00Z');return WD[x.getUTCDay()]+' '+pl(d);};
function daneOff(){ DW.on=false; document.body.classList.remove('dane-on','dane-form'); $('navD').classList.remove('on'); }
async function daneOpen(){ if(R.on){ R.on=false; document.body.classList.remove('sala'); $('navS').classList.remove('on'); }
  DW.on=true; document.body.classList.add('dane-on'); document.body.classList.remove('drawer'); $('navK').classList.remove('on'); $('navD').classList.add('on'); if(!DW.data) await daneLoad(); else { daneList(); gridDraw(); } }
function replayQueue(d){ NET.queue.forEach(it=>{ const z=it.req.dane; if(it.req.akcja==='archiwizuj'){ d.wiersze=d.wiersze.filter(w=>w.n!==z.wiersz); return; } if(it.req.akcja!=='zapisz_wej') return; let row=d.wiersze.find(w=>w.n===(z.nowy?it.tmp:z.wiersz)); if(!row){ row={n:z.nowy?it.tmp:z.wiersz,v:[]}; d.wiersze.push(row); } applyZ(row,z.zmiany); if(z.usun) d.wiersze=d.wiersze.filter(w=>w!==row); }); }
function applyZ(row,zm){ zm.forEach(z=>{ while(row.v.length<=z.c) row.v.push(''); row.v[z.c]=z.v==null?'':String(z.v); }); }
async function daneLoad(){ const c=await cacheGet('dane_wej'); if(c){ DW.data=c.data; replayQueue(DW.data); replayPend(DW.data); NET.at=c.at; daneList(); gridDraw(); status(`Dane wej: ${DW.data.wiersze.length} grup`); } await daneRefresh(); if(!DW.data){ $('dgTable').innerHTML='<div class="empty2">Brak internetu i brak zapisanych danych.</div>'; } }
async function daneRefresh(){ const d=await call({akcja:'dane_wej'}); if(!d.ok){ if(!d.offline) status(d.blad,true); return; }
  await cacheSet('dane_wej',{at:Date.now(),data:d}); NET.at=Date.now(); drawNet(); replayQueue(d); replayPend(d); DW.data=d;
  if(DW.row){ const r=d.wiersze.find(x=>x.n===DW.row.n); if(r) DW.row=r; }
  if(DW.on){ daneList(); if(!$('cellEd')) gridDraw(); status(`Dane wej: ${d.wiersze.length} grup`); } }
function daneTable(){ document.body.classList.remove('dane-form'); DW.row=null; DW.form=null; gridDraw(); }
function daneBlank(){ DW.row=null; DW.form=null; $('dForm').innerHTML='<div class="empty2">Wybierz grupę z listy albo dodaj nową.</div>'; daneList(); }
function sortKey(r){ const v=c=>(r.v[c]||'').trim(); let od=iso(v(9)), first='';
  for(let k=0;k<DNI;k++){ const b=B0+k*BL, d=iso(v(b)); if(!d) continue; let t=''; for(let i=0;i<7;i++){ const h=hm(v(b+1+4*i)); if(h&&(!t||h<t)) t=h; } if(!t) continue; if(!first||d<first.slice(0,10)||(d===first.slice(0,10)&&t<first.slice(11))) first=d+' '+t; }
  return (od||first.slice(0,10)||'9999-99-99')+' '+(first.slice(0,10)===od?first.slice(11):(first?first.slice(11):'99:99')); }
function sortedRows(q){ const nq=norm(q||''); return DW.data.wiersze.filter(r=>(r.v[1]||'').trim()&&(!nq||norm(r.v[1]).includes(nq))).map(r=>({r,k:sortKey(r)})).sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:norm(a.r.v[1]).localeCompare(norm(b.r.v[1]),'pl')).map(x=>x.r); }
function daneList(){ const box=$('dRows'); if(!DW.data) return; box.innerHTML='';
  sortedRows(DW.q).forEach(r=>{ const b=document.createElement('button'); b.type='button'; b.className='dr'+(DW.row&&DW.row.n===r.n?' on':'');
    b.innerHTML=`<b>${esc(r.v[1])}</b><small>${esc(r.v[9]||'bez daty')}${r.v[11]&&r.v[11]!==r.v[9]?' – '+esc(r.v[11]):''}, ${esc(r.v[4]||'')}</small>`; b.onclick=()=>daneEdit(r); box.appendChild(b); }); }
function emptyMeals(){ return DW.data.posilki.map(()=>({t:'',s:'',l:'',u:''})); }
function daneEdit(r){ document.body.classList.add('dane-form'); DW.row=r; const v=i=>(r.v[i]||'').trim(), f={name:v(1),uw:v(2),os:v(3),rodz:v(4),dz:v(5),do:v(6),diety:v(8),od:iso(v(9)),zac:v(10),dod:iso(v(11)),kon:v(12),days:{}};
  for(let k=0;k<DNI;k++){ const b=B0+k*BL, d=iso(v(b)); if(!d) continue; f.days[d]=DW.data.posilki.map((_,i)=>{const c=b+1+4*i;return {t:hm(v(c)),s:v(c+1),l:v(c+2),u:v(c+3)};}); }
  DW.form=f; daneForm(); daneList(); }
function daneNew(){ document.body.classList.add('dane-form'); DW.row=null; const t=new Date().toISOString().slice(0,10); DW.form={name:'',uw:'',os:'',rodz:'',dz:'',do:'',diety:'',od:t,zac:'',dod:t,kon:'',days:{}}; daneForm(); daneList(); $('fName').focus(); }
const opts=(list,cur,blank=true)=>{const a=[...list]; if(cur&&!a.includes(cur)) a.unshift(cur); return (blank?'<option value=""></option>':'')+a.map(x=>`<option${x===cur?' selected':''}>${esc(x)}</option>`).join('');};
const razem=()=>{const f=DW.form; return (f.dz!==''||f.do!=='')?`${f.dz||0}+${f.do||0}`:'';};
function rangeDays(){ const f=DW.form; if(!f.od||!f.dod||f.dod<f.od) return []; const a=[]; for(let d=f.od;d<=f.dod&&a.length<60;d=addDays(d,1)) a.push(d); return a; }
function daneForm(){ const f=DW.form, L=DW.data.listy, F=$('dForm'), g=(id,lbl,cls,html)=>`<div class="field ${cls}"><label for="${id}">${lbl}</label>${html}</div>`;
  F.innerHTML=`<div class="bar"><h2>${esc(f.name||'Nowa grupa')}</h2>${DW.row?'<button type="button" id="fArch" class="btn">Do archiwum</button><button type="button" id="fDel" class="btn">Usuń grupę</button>':''}<button type="button" id="fCan" class="btn">Tabela</button><button type="submit" class="primary">Zapisz w arkuszu</button></div>
  <div class="fgrid">
  ${g('fName','Co (nazwa grupy)','s6',`<input id="fName" value="${esc(f.name)}" required>`)}
  ${g('fRodz','Rodzaj','s3',`<select id="fRodz">${opts(L.rodzaj,f.rodz)}</select>`)}
  ${g('fOs','Osoba odpowiedzialna','s3',`<select id="fOs">${opts(L.osoby,f.os)}</select>`)}
  ${g('fDz','Dzieci','s2',`<input id="fDz" type="number" min="0" value="${esc(f.dz)}">`)}
  ${g('fDo','Dorośli','s2',`<input id="fDo" type="number" min="0" value="${esc(f.do)}">`)}
  ${g('fDiety','Diety','s4',`<input id="fDiety" value="${esc(f.diety)}">`)}
  ${g('fUw','Uwagi','s4',`<input id="fUw" value="${esc(f.uw)}">`)}
  ${g('fOd','Od','s3',`<input id="fOd" type="date" value="${f.od}" required>`)}
  ${g('fZac','Zaczynamy','s3',`<select id="fZac">${opts(L.pora,f.zac)}</select>`)}
  ${g('fDoD','Do','s3',`<input id="fDoD" type="date" value="${f.dod}" required>`)}
  ${g('fKon','Kończymy','s3',`<select id="fKon">${opts(L.pora,f.kon)}</select>`)}
  </div><div id="fDays"></div>`;
  const bind=(id,k,re)=>{$(id).onchange=e=>{const old=razem(); f[k]=e.target.value.trim(); if(k==='dz'||k==='do') syncL(old); if(re) daneDays(); if(k==='name') F.querySelector('.bar h2').textContent=f.name||'Nowa grupa';};};
  [['fName','name'],['fRodz','rodz'],['fOs','os'],['fDz','dz'],['fDo','do'],['fDiety','diety'],['fUw','uw'],['fZac','zac'],['fKon','kon'],['fOd','od',1],['fDoD','dod',1]].forEach(a=>bind(...a));
  $('fCan').onclick=daneTable; if(DW.row){ $('fDel').onclick=daneDelete; $('fArch').onclick=()=>archiveRows([DW.row]); }
  daneDays();
}
function syncL(old){ const f=DW.form, nw=razem(); Object.values(f.days).forEach(ms=>ms.forEach(m=>{ if(m.l===old&&m.t) m.l=nw; })); daneDays(); }
function daneDays(){ const f=DW.form, L=DW.data.listy, box=$('fDays'), days=rangeDays();
  if(!days.length){ box.innerHTML='<div class="empty2">Ustaw daty Od i Do.</div>'; return; }
  box.innerHTML=days.map((d,di)=>{ const ms=f.days[d]||(f.days[d]=emptyMeals());
    return `<div class="dday"><div class="ddh"><b>${dlabel(d)}</b>${di<days.length-1?`<button type="button" class="btn" data-copy="${d}">Kopiuj na kolejne dni</button>`:''}</div><div class="mrow mhead"><span></span><span>Godz.</span><span>Sala / gdzie</span><span>Liczba</span><span>Uwagi</span></div>
    ${DW.data.posilki.map((n,i)=>{const m=ms[i];return `<div class="mrow${m.t?'':' off'}"><span>${esc(n)}</span><input type="time" step="300" data-d="${d}" data-i="${i}" data-f="t" value="${m.t}" aria-label="${esc(n)} godzina"><select data-d="${d}" data-i="${i}" data-f="s" aria-label="${esc(n)} sala">${opts(L.sala,m.s)}</select><input data-d="${d}" data-i="${i}" data-f="l" value="${esc(m.l)}" aria-label="${esc(n)} liczba"><input data-d="${d}" data-i="${i}" data-f="u" value="${esc(m.u)}" aria-label="${esc(n)} uwagi" ${i===DW.data.posilki.length-1?'list="dUwagi"':''}></div>`;}).join('')}</div>`; }).join('')+`<datalist id="dUwagi">${L.uwagi.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
  box.querySelectorAll('[data-d]').forEach(e=>e.onchange=()=>{ const m=f.days[e.dataset.d][+e.dataset.i]; m[e.dataset.f]=e.value.trim(); if(e.dataset.f==='t'){ if(m.t&&!m.l) m.l=razem(); if(m.t&&!m.s&&+e.dataset.i<DW.data.posilki.length-1) m.s='Restauracja'; daneDays(); } });
  box.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>{ const d=b.dataset.copy, src=f.days[d]; rangeDays().filter(x=>x>d).forEach(x=>{f.days[x]=src.map(m=>({...m}));}); daneDays(); status('Skopiowano na kolejne dni.'); });
}
function buildChanges(){ const f=DW.form, r=DW.row, old=c=>(r&&r.v[c]||'').trim(), out=[];
  const put=(c,t,v)=>{ const now=old(c), n=t==='czas'?hm(now):now; if(String(n)!==String(v)) out.push({c,t,v,s:now}); };
  put(1,'tekst',f.name); put(2,'tekst',f.uw); put(3,'tekst',f.os); put(4,'tekst',f.rodz); put(5,'licz',f.dz); put(6,'licz',f.do); put(7,'tekst',razem()); put(8,'tekst',f.diety); put(9,'data',pl(f.od)); put(10,'tekst',f.zac); put(11,'data',pl(f.dod)); put(12,'tekst',f.kon);
  const days=rangeDays(); if(days.length>DNI) throw new Error(`Arkusz mieści najwyżej ${DNI} dni.`);
  put(KT,'licz',days.length);
  const used={}; for(let k=0;k<DNI;k++){ const d=iso(old(B0+k*BL)); if(d) used[d]=k; }
  const taken=new Set(days.map(d=>used[d]).filter(x=>x!==undefined)); let lost=0;
  const free=[]; for(let k=0;k<DNI;k++) if(!taken.has(k)) free.push(k);
  Object.keys(used).filter(d=>!days.includes(d)).forEach(d=>{ const k=used[d]; lost++; for(let c=B0+k*BL;c<B0+(k+1)*BL;c++) if(old(c)) out.push({c,t:'tekst',v:'',s:old(c)}); });
  const fresh=free.filter(k=>!Object.values(used).includes(k));
  days.forEach(d=>{ let k=used[d]; if(k===undefined) k=fresh.shift(); if(k===undefined) throw new Error('Za dużo dni w tym wierszu.'); const b=B0+k*BL; put(b,'data',pl(d));
    (f.days[d]||emptyMeals()).forEach((m,i)=>{ const c=b+1+4*i; put(c,'czas',m.t); put(c+1,'tekst',m.s); put(c+2,'tekst',m.l); put(c+3,'tekst',m.u); }); });
  return {out,lost};
}
let TMP=-1;
const UNDO=[]; let UNDOING=false;
function undoDraw(){ const b=$('dgUndo'); if(!b) return; const u=UNDO[UNDO.length-1]; b.disabled=!u; b.textContent=u?`↶ Wstecz (${UNDO.length})`:'↶ Wstecz'; b.title=u?`Cofnij: ${u.nazwa} – ${u.zm.length} ${u.zm.length===1?'komórka':'komórek'} (Ctrl+Z)`:'Brak zmian do cofnięcia'; }
function undoLast(){ const u=UNDO.pop(); if(!u){ status('Nie ma czego cofać.'); return; } const r=DW.data&&rowByN(u.n); if(!r){ undoDraw(); return; }
  UNDOING=true; try{ saveRow(r,u.zm.map(z=>({c:z.c,t:z.t,v:z.v,s:(r.v[z.c]||'').trim()})),u.nazwa); }finally{ UNDOING=false; } undoDraw(); gridDraw(); if(typeof daneList==='function') daneList(); status('Cofnięto zmianę: '+u.nazwa+'.'); }
function saveRow(row,zm,opis,extra){ if(row&&!extra&&row.n>0){ if(!UNDOING){ UNDO.push({n:row.n,nazwa:(row.v[1]||'').trim()||'grupa',zm:zm.map(z=>({c:z.c,t:z.t,v:(row.v[z.c]||'').trim()}))}); if(UNDO.length>100) UNDO.shift(); setTimeout(undoDraw,0); } applyZ(row,zm); pendAdd(row,zm); cacheSet('dane_wej',{at:NET.at,data:DW.data}); return row; }
  const nowy=!row, tmp=nowy?(TMP--):undefined; if(tmp!==undefined){ row={n:tmp+Math.round(-Date.now()/1000)*1000,v:[]}; }
  applyZ(row,zm); if(nowy) DW.data.wiersze.push(row);
  enqueue({opis,tmp:nowy?row.n:undefined,req:{akcja:'zapisz_wej',dane:{wiersz:row.n,nowy,zmiany:zm,...(extra||{})}}});
  cacheSet('dane_wej',{at:NET.at,data:DW.data}); return row; }
async function daneSave(){ const f=DW.form; if(!f) return; if(!f.name){status('Wpisz nazwę grupy.',true);return;} if(!f.od||!f.dod||f.dod<f.od){status('Sprawdź daty Od i Do.',true);return;}
  let ch; try{ ch=buildChanges(); }catch(e){status(e.message,true);return;}
  if(!ch.out.length){status('Nie ma zmian do zapisania.');return;}
  if(ch.lost&&!confirm(`Skrócenie terminu usunie posiłki z ${ch.lost} dni. Zapisać?`)) return;
  const was=DW.row, row=saveRow(DW.row,ch.out,f.name||'Grupa'); DW.row=row; daneEdit(row); status(was?`Zapisane w programie: ${f.name}. Wyślij do arkusza, gdy skończysz.`:(NET.online?`Zapisuję nową grupę w arkuszu: ${f.name}`:`Zapisane w programie, wyślę po powrocie internetu: ${f.name}`)); }
function daneDelete(){ const r=DW.row; if(!r||!confirm(`Usunąć grupę „${r.v[1]}” z arkusza Dane wej? Stare wartości trafią do logu.`)) return;
  const zm=[]; for(let c=1;c<=KT;c++){ const s=(r.v[c]||'').trim(); if(s) zm.push({c,t:'tekst',v:'',s}); }
  enqueue({opis:r.v[1],req:{akcja:'zapisz_wej',dane:{wiersz:r.n,usun:true,zmiany:zm}}});
  delete PEND.rows[r.n]; savePend(); DW.data.wiersze=DW.data.wiersze.filter(x=>x!==r); daneTable(); daneList(); status('Grupa usunięta.'); }
function archiveRows(rows){ const np=rows.filter(r=>PEND.rows[r.n]).length; if(!rows.length||!confirm((rows.length===1?`Wysłać „${rows[0].v[1]}” do Archiwum?`:`Wysłać ${rows.length} grup do Archiwum?`)+(np?`\nNiewysłane zmiany tych grup (${np}) zostaną porzucone.`:''))) return;
  rows.forEach(r=>{ enqueue({opis:'Archiwum: '+r.v[1],req:{akcja:'archiwizuj',dane:{wiersz:r.n,nazwa:(r.v[1]||'').trim()}}}); });
  rows.forEach(r=>delete PEND.rows[r.n]); savePend();
  const set=new Set(rows); DW.data.wiersze=DW.data.wiersze.filter(x=>!set.has(x)); DW.picks=new Set(); daneTable(); daneList(); status(NET.online?'Wysyłam do Archiwum.':'Wyślę do Archiwum po powrocie internetu.'); }
/* Tabela jak Dane wej */
function gridCols(){ const L=DW.data.listy, base=[{c:4,h:'Rodzaj',t:'tekst',list:L.rodzaj},{c:3,h:'Osoba',t:'tekst',list:L.osoby},{c:5,h:'Dzieci',t:'licz'},{c:6,h:'Dorośli',t:'licz'},{c:8,h:'Diety',t:'tekst'},{c:2,h:'Uwagi',t:'tekst'},{c:9,h:'Od',t:'data'},{c:10,h:'Zaczynamy',t:'tekst',list:L.pora},{c:11,h:'Do',t:'data'},{c:12,h:'Kończymy',t:'tekst',list:L.pora}];
  let used=0; DW.data.wiersze.forEach(r=>{ for(let k=DNI-1;k>=0;k--){ if((r.v[B0+k*BL]||'').trim()){ used=Math.max(used,k+1); break; } } });
  const n=Math.min(DNI,used+1), days=[];
  const rare=name=>!/śniad|^obiad$|^kolacja$/i.test(String(name).trim()), has=(k,i)=>{ const c=B0+k*BL+1+4*i; return DW.data.wiersze.some(r=>[0,1,2,3].some(j=>(r.v[c+j]||'').trim())); };
  for(let k=0;k<n;k++){ const b=B0+k*BL, cols=[{c:b,h:'Data',t:'data',k}]; const groups=[]; DW.data.posilki.forEach((name,i)=>{ const c=b+1+4*i;
      if(rare(name)&&!has(k,i)&&!DW.open.has(k+':'+i)){ groups.push({name,n:1,zw:true}); cols.push({c,h:'+',t:'zw',k,meal:i}); return; }
      groups.push({name,n:4}); cols.push({c,h:'Godz',t:'czas',k,meal:i},{c:c+1,h:'Sala',t:'tekst',list:L.sala,k,meal:i},{c:c+2,h:'Liczba',t:'tekst',k,meal:i},{c:c+3,h:'Uwagi',t:'tekst',k,meal:i}); }); days.push({k,cols,groups}); }
  return {base,days}; }
/* Kontrola spójności dat: czerwone komórki + możliwość zignorowania ostrzeżenia */
const CHK={ign:new Set(),loaded:false};
const maxDni=()=>Math.max(1,+cfg.maxDni||12);
const ignKey=(r,t)=>`${(r.v[1]||'').trim()}|${(r.v[9]||'').trim()}|${t}`;
function rowIssues(r){ const o=new Map(), add=(c,msg,t)=>{ if(t&&CHK.ign.has(ignKey(r,t))) return; const x=o.get(c)||[]; x.push({msg,t}); o.set(c,x); };
  const v=c=>(r.v[c]||'').trim(), od=iso(v(9)), dd=iso(v(11)); if(!v(1)) return o;
  if(!v(9)) add(9,'Brak daty przyjazdu'); else if(!od) add(9,'Nieprawidłowa data: '+v(9));
  if(v(11)&&!dd) add(11,'Nieprawidłowa data: '+v(11));
  if(od&&dd&&dd<od){ add(9,'Wyjazd jest wcześniej niż przyjazd'); add(11,'Wyjazd jest wcześniej niż przyjazd'); }
  if(od&&dd&&dd>=od){ const n=Math.round((new Date(dd)-new Date(od))/864e5)+1; if(n>maxDni()) add(11,`Pobyt ${n} dni – dłużej niż ${maxDni()} dni`,'dlugi'); }
  if(od&&dd&&od===dd&&v(10)&&v(12)){ const P=['śniad','obiad','kolac'], a=P.findIndex(p=>norm(v(10)).includes(norm(p))), b=P.findIndex(p=>norm(v(12)).includes(norm(p))); if(a>=0&&b>=0&&b<a){ add(10,'Kończą przed rozpoczęciem tego samego dnia'); add(12,'Kończą przed rozpoczęciem tego samego dnia'); } }
  if(!(parseInt(v(5),10)>0)&&!(parseInt(v(6),10)>0)) add(5,'Brak liczby osób','osoby');
  const seen=new Map(); for(let k=0;k<DNI;k++){ const c=B0+k*BL, d=v(c); if(!d) continue; const di=iso(d); if(!di){ add(c,'Nieprawidłowa data: '+d); continue; }
    if(od&&di<od||dd&&di>dd) add(c,`Dzień poza pobytem (${v(9)||'?'} – ${v(11)||'?'})`); if(seen.has(di)) add(c,'Ta sama data w dwóch dniach'); seen.set(di,c); }
  return o; }
async function chkLoad(){ if(CHK.loaded) return; CHK.loaded=true; const c=await cacheGet('dane_ignoruj'); if(Array.isArray(c)) c.forEach(x=>CHK.ign.add(x)); }
function chkIgnore(r,t,on){ const k=ignKey(r,t); if(on) CHK.ign.add(k); else CHK.ign.delete(k); cacheSet('dane_ignoruj',[...CHK.ign]); gridDraw(); }
function issuesDlg(r){ const is=rowIssues(r), all=[...is.values()].flat().filter((x,i,a)=>a.findIndex(y=>y.msg===x.msg)===i), ignored=['dlugi','osoby'].filter(t=>CHK.ign.has(ignKey(r,t)));
  $('fcDT').textContent='⚠ '+(r.v[1]||'Grupa'); $('fcDOk').hidden=true;
  $('fcDB').innerHTML=(all.length?`<ul class="isl">${all.map(x=>`<li><span>${esc(x.msg)}</span>${x.t?`<button type="button" class="btn sm" data-ign="${x.t}">Ignoruj</button>`:''}</li>`).join('')}</ul>`:'<p class="note">Brak błędów.</p>')+(ignored.length?`<p class="note">Zignorowane: ${ignored.map(t=>`${t==='dlugi'?'długi pobyt':'brak liczby osób'} <button type="button" class="btn sm" data-uign="${t}">Przywróć</button>`).join(' ')}</p>`:'')
    +`<p class="note">Błędów dat nie da się zignorować – popraw je w komórkach zaznaczonych na czerwono.</p>`;
  $('fcDB').querySelectorAll('[data-ign]').forEach(b=>b.onclick=()=>{ chkIgnore(r,b.dataset.ign,true); issuesDlg(r); });
  $('fcDB').querySelectorAll('[data-uign]').forEach(b=>b.onclick=()=>{ chkIgnore(r,b.dataset.uign,false); issuesDlg(r); });
  if(!$('fcDlg').open) $('fcDlg').showModal(); }
/* Szerokości kolumn (suwaki w nagłówku) i filtry widoku – nie zmieniają arkusza */
const GV={w:null,flt:new Map(),open:null};
const DEFW={tekst:120,licz:74,data:100,czas:64};
const wKey=c=>c.k===undefined?'b'+c.c:'d'+((c.c-B0)%BL);
const wOf=c=>{ const k=wKey(c); return GV.w&&GV.w[k]||(c.c===8?200:c.c===2?150:DEFW[c.t]||110); };
async function gvLoad(){ if(GV.w) return; const c=await cacheGet('dane_kol'); GV.w=c&&typeof c==='object'?c:{}; }
function widthCss(){ if(!DW.cols) return ''; const s1=GV.w&&GV.w.s1||230; let css=`.dg .s1{min-width:${s1}px!important;max-width:${s1}px!important;width:${s1}px}`;
  DW.cols.forEach((c,i)=>{ if(c.t==='zw') return; const w=wOf(c); css+=`.dg tbody td:nth-child(${i+3}),.dg th[data-ci="${i}"]{width:${w}px;min-width:${w}px;max-width:${w}px;overflow:hidden;text-overflow:ellipsis}`; }); return css; }
function applyWidths(){ let st=$('dgW'); if(!st){ st=document.createElement('style'); st.id='dgW'; document.head.appendChild(st); } st.textContent=widthCss(); }
const FCOLS=()=>[{k:'pk',h:'Zaznaczone',get:r=>DW.picks.has(r.n)?'zaznaczone':'niezaznaczone'},{k:'co',h:'Co',get:r=>(r.v[1]||'').trim()},{k:'err',h:'Błędy',get:r=>rowIssues(r).size?'z błędami':'bez błędów'}].concat(gridCols().base.map(c=>({k:c.c,h:c.h,t:c.t,get:r=>(r.v[c.c]||'').trim()})));
const fcol=k=>FCOLS().find(x=>String(x.k)===String(k));
function passFlt(r){ for(const [k,f] of GV.flt){ const fc=fcol(k); if(!fc) continue; const v=fc.get(r);
    if(f.vals&&!f.vals.has(v)) return false; if(fc.t==='data'&&(f.od||f.do)){ const d=iso(v); if(!d||f.od&&d<f.od||f.do&&d>f.do) return false; } } return true; }
function visRows(){ return sortedRows(DW.gq).filter(passFlt); }
function fltBar(n,tot){ const b=$('dgFlts'); if(!b) return; const a=[...GV.flt.keys()].map(k=>(fcol(k)||{}).h).filter(Boolean);
  b.hidden=!a.length; b.innerHTML=a.length?`<b>Filtr:</b> ${a.map(esc).join(', ')} · <b>${n}</b> z ${tot} <button type="button" class="btn sm" id="dgFltX">✕ Wyczyść filtry</button>`:''; const x=$('dgFltX'); if(x) x.onclick=()=>{ GV.flt.clear(); gridDraw(); }; }
function fltOpen(k,btn){ const fc=fcol(k); if(!fc) return; closeFlt(); const all=sortedRows(DW.gq), cnt=new Map(); all.forEach(r=>{ const v=fc.get(r); cnt.set(v,(cnt.get(v)||0)+1); });
  const vals=[...cnt.keys()].sort((a,b)=>fc.t==='data'?String(iso(a)).localeCompare(String(iso(b))):fc.t==='licz'?(+a||0)-(+b||0):String(a).localeCompare(String(b),'pl')), cur=GV.flt.get(k)||{};
  const p=document.createElement('div'); p.id='dgFlt'; p.className='dgflt';
  p.innerHTML=`<b>${esc(fc.h)}</b>${fc.t==='data'?`<div class="dfr"><label>od<input type="date" id="dfOd" value="${cur.od||''}"></label><label>do<input type="date" id="dfDo" value="${cur.do||''}"></label></div>`:''}
    ${vals.length>8?'<input id="dfQ" placeholder="Szukaj wartości">':''}<div class="dfa"><button type="button" class="btn sm" id="dfAll">Wszystko</button><button type="button" class="btn sm" id="dfNone">Nic</button></div>
    <div class="dfl">${vals.map(v=>`<label data-v="${esc(norm(v))}"><input type="checkbox" value="${esc(v)}"${!cur.vals||cur.vals.has(v)?' checked':''}><span>${v===''?'<i>(puste)</i>':esc(v)}</span><em>${cnt.get(v)}</em></label>`).join('')}</div>
    <div class="dfb"><button type="button" class="btn" id="dfClr">Wyczyść</button><button type="button" class="primary" id="dfOk">Filtruj</button></div>`;
  document.body.appendChild(p); const r=btn.getBoundingClientRect(); p.style.left=Math.max(8,Math.min(innerWidth-p.offsetWidth-8,r.left))+'px'; p.style.top=Math.min(innerHeight-p.offsetHeight-8,r.bottom+4)+'px';
  const boxes=()=>[...p.querySelectorAll('.dfl input')];
  if($('dfQ')) $('dfQ').oninput=e=>{ const q=norm(e.target.value); p.querySelectorAll('.dfl label').forEach(l=>l.hidden=q&&!l.dataset.v.includes(q)); };
  $('dfAll').onclick=()=>boxes().forEach(b=>{ if(!b.closest('label').hidden) b.checked=true; }); $('dfNone').onclick=()=>boxes().forEach(b=>{ if(!b.closest('label').hidden) b.checked=false; });
  $('dfClr').onclick=()=>{ GV.flt.delete(k); closeFlt(); gridDraw(); };
  $('dfOk').onclick=()=>{ const on=boxes().filter(b=>b.checked).map(b=>b.value), f={}; if(on.length<vals.length) f.vals=new Set(on); if($('dfOd')){ f.od=$('dfOd').value; f.do=$('dfDo').value; }
    if(f.vals||f.od||f.do) GV.flt.set(k,f); else GV.flt.delete(k); closeFlt(); gridDraw(); };
  GV.open=p; setTimeout(()=>document.addEventListener('pointerdown',outFlt),0); }
function outFlt(e){ if(GV.open&&!GV.open.contains(e.target)&&!e.target.closest('.fb')) closeFlt(); }
function closeFlt(){ if(GV.open){ GV.open.remove(); GV.open=null; } document.removeEventListener('pointerdown',outFlt); }
const fbtn=k=>`<button type="button" class="fb${GV.flt.has(k)?' on':''}" data-fk="${k}" title="Filtruj">▾</button>`;
function gridDraw(){ if(!GV.w){ gvLoad().then(gridDraw); return; } if(!CHK.loaded){ chkLoad().then(gridDraw); return; } let nErr=0; if(!DW.data) return; const {base,days}=gridCols(), rows=visRows(), all=[...base,...days.flatMap(d=>d.cols)]; DW.cols=all; DW.picks=DW.picks||new Set();
  let h='<table class="dg"><thead><tr><th class="stk s0" rowspan="3">'+fbtn('pk')+'</th><th class="stk s1" rowspan="3">Co '+fbtn('co')+fbtn('err').replace('▾','⚠')+'<i class="crs" data-wk="s1"></i></th><th class="g" colspan="'+base.length+'" rowspan="2">Grupa</th>';
  days.forEach(d=>h+=`<th class="g gd" colspan="${d.cols.length}">Dzień ${d.k+1}</th>`); h+='</tr><tr>';
  days.forEach(d=>{ h+=`<th class="m" rowspan="2" data-ci="${all.indexOf(d.cols[0])}">Data<i class="crs" data-ci="${all.indexOf(d.cols[0])}"></i></th>`; d.groups.forEach(g=>h+=g.zw?`<th class="m zwh" title="${esc(g.name)}: brak wpisów, kliknij kolumnę, aby rozwinąć">${esc(g.name.slice(0,4))}.</th>`:`<th class="m" colspan="4">${esc(g.name)}</th>`); }); h+='</tr><tr>';
  base.forEach(c=>{ const i=all.indexOf(c); h+=`<th data-ci="${i}">${c.h}${fbtn(c.c)}<i class="crs" data-ci="${i}"></i></th>`; }); days.forEach(d=>d.cols.slice(1).forEach((c,j)=>{ const i=all.indexOf(c); h+=c.t==='zw'?`<th class="zw" data-zw="${c.k}:${c.meal}" title="Rozwiń">+</th>`:`<th data-ci="${i}">${c.h}<i class="crs" data-ci="${i}"></i></th>`; })); h+='</tr></thead><tbody>';
  rows.forEach(r=>{ const p=DW.picks.has(r.n), pr=PEND.rows[r.n], lk=DW.link.has(r.n), IS=rowIssues(r); if(IS.size) nErr++; h+=`<tr data-n="${r.n}"><td class="stk s0"><input type="checkbox" class="pk" ${p?'checked':''} aria-label="Zaznacz ${esc(r.v[1])} do archiwum"></td><td class="stk s1"><button type="button" class="lk${lk?' on':''}" title="${lk?'Liczba osób zmienia się w całym wierszu':'Kliknij: zmiana dzieci/dorosłych zmieni cały wiersz'}" aria-pressed="${lk}">🔗</button><button type="button" class="nm">${esc(r.v[1])}</button>${IS.size?`<button type="button" class="isb" title="${esc([...new Set([...IS.values()].flat().map(x=>x.msg))].join('\n'))}">⚠</button>`:''}</td>`;
    all.forEach((c,i)=>{ if(c.t==='zw'){ h+=`<td data-i="${i}" class="zw"></td>`; return; } const raw=(r.v[c.c]||'').trim(), v=c.t==='czas'?hm(raw):raw, iz=IS.get(c.c), pz=pr&&pr.z[c.c], was=pz?(c.t==='czas'?hm(pz.s||''):(pz.s||'')):''; h+=`<td data-i="${i}" class="${c.t==='czas'?'tc':''}${c.meal!==undefined&&c.meal%2?' alt':''}${pz?' pend':''}${iz?' bad':''}"${pz||iz?` title="${iz?esc(iz.map(x=>'⚠ '+x.msg).join('\n'))+(pz?'\n':''):''}${pz?`Zmienione, niewysłane. Było: ${esc(was||'(puste)')}`:''}"`:''}>${pz?`<s class="was">${esc(was||'∅')}</s>`:''}${esc(v)}</td>`; }); h+='</tr>'; });
  $('dgTable').innerHTML=h+'</tbody></table>'; gridPick(); applyWidths(); fltBar(rows.length,sortedRows(DW.gq).length);
  if(document.activeElement!==$('dgMax')) $('dgMax').value=maxDni(); const eb=$('dgErr'); if(eb){ eb.hidden=!nErr; eb.textContent=`⚠ ${nErr} ${nErr===1?'grupa z błędem':'grup z błędami'}`; } }
function gridPick(){ const b=$('dgArch'); const n=(DW.picks||new Set()).size; b.disabled=!n; b.textContent=n?`Do archiwum (${n})`:'Do archiwum'; }
function rowByN(n){ return DW.data.wiersze.find(x=>x.n===n); }
function closeCell(){ const e=$('cellEd'); if(e) e.remove(); }
function openCell(td){ closeCell(); const tr=td.parentElement, r=rowByN(+tr.dataset.n), c=DW.cols[+td.dataset.i], box=$('dgBox'), bR=box.getBoundingClientRect(), tR=td.getBoundingClientRect(); if(!r||!c) return;
  const raw=(r.v[c.c]||'').trim(); let el;
  if(c.list){ el=document.createElement('select'); el.innerHTML=opts(c.list,raw); el.value=raw; }
  else { el=document.createElement('input'); if(c.t==='data'){el.type='date';el.value=iso(raw);} else if(c.t==='czas'){el.type='time';el.step=300;el.value=hm(raw);} else if(c.t==='licz'){el.type='number';el.value=raw;} else el.value=raw; }
  el.id='cellEd'; Object.assign(el.style,{left:(tR.left-bR.left+box.scrollLeft)+'px',top:(tR.top-bR.top+box.scrollTop)+'px',minWidth:Math.max(tR.width,c.t==='data'?130:c.t==='czas'?96:tR.width)+'px',height:tR.height+'px'});
  box.appendChild(el); el.focus(); if(el.select&&el.type!=='date'&&el.type!=='time'&&el.tagName==='INPUT') el.select();
  let done=false; const finish=move=>{ if(done) return; done=true; const v=el.value.trim(); el.remove(); commitCell(r,c,td,v); if(move){ const nx=tr.children[Array.prototype.indexOf.call(tr.children,td)+move]; if(nx&&nx.dataset.i) openCell(nx); } };
  el.onblur=()=>finish(0); el.onkeydown=e=>{ if(e.key==='Enter'){e.preventDefault();finish(1);} else if(e.key==='Tab'){e.preventDefault();finish(e.shiftKey?-1:1);} else if(e.key==='Escape'){done=true;el.remove();} };
  if(el.tagName==='SELECT') el.onchange=()=>finish(0);
}
function commitCell(r,c,td,val){ const old=(r.v[c.c]||'').trim(); let v=val; if(c.t==='data') v=pl(val); else if(c.t==='czas') v=hm(val); const cur=c.t==='czas'?hm(old):old; if(String(v)===String(cur)) return;
  const zm=[{c:c.c,t:c.t,v,s:old}], o=x=>(r.v[x]||'').trim(), add=(x,t,y)=>{ if(zm.some(q=>q.c===x)) return; const s=o(x); if(String(s)!==String(y)) zm.push({c:x,t,v:y,s}); };
  let lkInfo='';
  if(c.c===5||c.c===6){ const dz=c.c===5?v:o(5), dor=c.c===6?v:o(6), oldT=o(7), nt=(dz!==''||dor!=='')?`${dz||0}+${dor||0}`:''; add(7,'tekst',nt);
    if(DW.link.has(r.n)&&oldT&&nt&&oldT!==nt){ let ch=0, other=0; for(let k=0;k<DNI;k++) DW.data.posilki.forEach((_,i)=>{ const cc=B0+k*BL+1+4*i+2, cv=o(cc); if(!cv) return; if(cv===oldT){ add(cc,'tekst',nt); ch++; } else other++; });
      lkInfo=` Zmieniono ${ch} ${ch===1?'posiłek':'posiłków'} z ${oldT} na ${nt}.`+(other?` ${other} z inną liczbą zostało bez zmian.`:''); } }
  if(c.c===9||c.c===11){ const a=iso(c.c===9?v:o(9)), b=iso(c.c===11?v:o(11)); if(a&&b&&b>=a) add(KT,'licz',Math.round((Date.parse(b)-Date.parse(a))/864e5)+1); }
  if(c.t==='czas'&&v){ const bb=B0+c.k*BL, base=bb+1+4*c.meal; if(!o(bb)&&iso(o(9))) add(bb,'data',pl(addDays(iso(o(9)),c.k))); if(!o(base+2)&&o(7)) add(base+2,'tekst',o(7)); if(!o(base+1)&&c.meal<DW.data.posilki.length-1) add(base+1,'tekst','Restauracja'); }
  saveRow(r,zm,(r.v[1]||'').trim()); gridDraw(); status('Zmiana zapisana w programie. Wyślij do arkusza, gdy skończysz.'+lkInfo); }
$('dgTable').addEventListener('click',e=>{ const fb=e.target.closest('.fb'); if(fb){ e.stopPropagation(); if(GV.open&&GV.open.dataset.k===fb.dataset.fk){ closeFlt(); return; } fltOpen(fb.dataset.fk,fb); if(GV.open) GV.open.dataset.k=fb.dataset.fk; return; } if(e.target.closest('.crs')) return; const zw=e.target.closest('[data-zw]')||(e.target.closest('td.zw')&&e.target.closest('td.zw')); if(zw){ const c=zw.dataset.zw?null:DW.cols[+zw.dataset.i]; DW.open.add(zw.dataset.zw||(c.k+':'+c.meal)); gridDraw(); return; }
  const lk=e.target.closest('.lk'); if(lk){ const n=+lk.closest('tr').dataset.n; if(DW.link.has(n)) DW.link.delete(n); else DW.link.add(n); cacheSet('dane_link',[...DW.link]); gridDraw(); return; }
  const ib=e.target.closest('.isb'); if(ib){ const r=rowByN(+ib.closest('tr').dataset.n); if(r) issuesDlg(r); return; }
  const nm=e.target.closest('.nm'); if(nm){ const r=rowByN(+nm.closest('tr').dataset.n); if(r) daneEdit(r); return; }
  const pk=e.target.closest('.pk'); if(pk){ const n=+pk.closest('tr').dataset.n; if(pk.checked) DW.picks.add(n); else DW.picks.delete(n); gridPick(); return; }
  const td=e.target.closest('td[data-i]'); if(td) openCell(td); });
$('dgUndo').onclick=undoLast;
$('dgTable').addEventListener('pointerdown',e=>{ const h=e.target.closest('.crs'); if(!h) return; e.preventDefault(); e.stopPropagation(); const th=h.parentElement, x0=e.clientX, w0=th.getBoundingClientRect().width;
  const key=h.dataset.wk||wKey(DW.cols[+h.dataset.ci]); h.setPointerCapture(e.pointerId); document.body.classList.add('colrs');
  h.onpointermove=ev=>{ GV.w[key]=Math.max(28,Math.min(600,Math.round(w0+ev.clientX-x0))); applyWidths(); };
  h.onpointerup=()=>{ h.onpointermove=h.onpointerup=null; document.body.classList.remove('colrs'); cacheSet('dane_kol',GV.w); };
  h.ondblclick=()=>{ delete GV.w[key]; applyWidths(); cacheSet('dane_kol',GV.w); }; });
/* Eksport widoku (po filtrach) do Excela lub PDF */
function exportData(mode){ const {base,days}=gridCols(), rows=visRows(), used=c=>rows.some(r=>(r.v[c.c]||'').trim());
  let cols=base.slice(); if(mode!=='grupa') days.forEach(d=>{ const dc=d.cols.filter(c=>c.t!=='zw'&&used(c)); if(dc.length>1||dc.length===1&&mode==='wszystko') cols=cols.concat(dc.map(c=>Object.assign({},c,{hh:`D${c.k+1} ${c.meal===undefined?'':DW.data.posilki[c.meal]+' '}${c.h}`.replace(/\s+/g,' ').trim()}))); });
  const head=['Lp','Grupa'].concat(cols.map(c=>c.hh||c.h)), val=(r,c)=>{ const v=(r.v[c.c]||'').trim(); return c.t==='czas'?hm(v):c.t==='licz'&&v!==''&&isFinite(+v)?+v:v; };
  return {head,rows:rows.map((r,i)=>[i+1,(r.v[1]||'').trim()].concat(cols.map(c=>val(r,c)))),cols}; }
function expDlg(){ const d=$('fcDlg'), n=visRows().length; $('fcDT').textContent='⬇ Eksport widoku ('+n+' '+(n===1?'grupa':'grup')+')';
  $('fcDB').innerHTML=`<p class="note">Eksportuje to, co widać po filtrach i wyszukiwaniu. Arkusz Google się nie zmienia.</p><div class="prg">
    <label class="if"><span>Format</span><select id="exF"><option value="xlsx">Excel (.xlsx)</option><option value="pdf">PDF</option></select></label>
    <label class="if"><span>Kolumny</span><select id="exC"><option value="grupa">Tylko dane grupy (bez dni)</option><option value="dni" selected>Grupa + dni z wpisami</option></select></label>
    <label class="if" id="exPw"><span>Kartka PDF</span><select id="exP"><option value="A4-poziom">A4 poziomo</option><option value="A3-poziom" selected>A3 poziomo</option><option value="A4-pion">A4 pionowo</option></select></label></div>`;
  const sh=()=>{ $('exPw').hidden=$('exF').value!=='pdf'; }; sh(); $('exF').onchange=sh;
  $('fcDOk').hidden=false; $('fcDOk').textContent='Eksportuj'; $('fcDOk').onclick=async()=>{ const f=$('exF').value, m=$('exC').value, P=$('exP').value; d.close(); $('fcDOk').textContent='Zapisz';
    const x=exportData(m), stamp=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16).replace('T',' ').replace(':','.'), name=`Dane wejściowe ${stamp}`;
    try{ if(f==='xlsx'){ const w=[5,34].concat(x.cols.map(c=>Math.round(wOf(c)/7))), b=XLSX.b64(XLSX.make([x.head].concat(x.rows),{sheet:'Dane wejściowe',widths:w}));
        const r=await api('/api/file',{name:name+'.xlsx',b64:b}); if(!r.ok) throw new Error(r.blad); status('Zapisano: '+r.sciezka); }
      else { const [pw,ph]=P==='A3-poziom'?[420,297]:P==='A4-pion'?[210,297]:[297,210], flt=[...GV.flt.keys()].map(k=>(fcol(k)||{}).h).filter(Boolean);
        const html=`<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/@page{size:${pw}mm ${ph}mm;margin:8mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:"Libre Franklin",Arial,sans-serif;color:#10223a;margin:0}h1{font-size:15pt;margin:0 0 2pt}.m{color:#5a6b80;font-size:9pt;margin-bottom:6pt}table{border-collapse:collapse;width:100%;font-size:${x.head.length>16?7:x.head.length>10?8:9}pt}th{background:#dce8f5;text-align:left;padding:2pt 3pt;border:1px solid #b9c7d6}td{padding:2pt 3pt;border:1px solid #d5dde6;vertical-align:top}tr:nth-child(even) td{background:#f5f8fb}thead{display:table-header-group}tr{break-inside:avoid}</style></head><body><section><h1>Dane wejściowe</h1><div class="m">${esc(stamp)} · ${x.rows.length} grup${flt.length?' · filtr: '+esc(flt.join(', ')):''}${DW.gq?' · szukaj: „'+esc(DW.gq)+'”':''}</div>
          <table><thead><tr>${x.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${x.rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></section></body></html>`;
        const r=await api('/api/pdf',{html,name}); if(!r.ok) throw new Error(r.blad); status('Zapisano: '+r.sciezka); } }
    catch(er){ status(er.message,true); } };
  d.showModal(); }
$('dgExp').onclick=expDlg;
$('dgErr').onclick=()=>{ const b=[...document.querySelectorAll('#dgTable .isb')]; if(!b.length) return; CHK.cur=((CHK.cur??-1)+1)%b.length; const tr=b[CHK.cur].closest('tr'); tr.scrollIntoView({block:'center'}); tr.classList.add('flash'); setTimeout(()=>tr.classList.remove('flash'),1200); };
$('dgMax').value=maxDni(); $('dgMax').onchange=e=>{ cfg.maxDni=Math.max(1,+e.target.value||12); e.target.value=cfg.maxDni; saveCfgSoon(); gridDraw(); };
document.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&document.body.classList.contains('dane-on')&&!e.target.closest('input,textarea,select')&&!document.querySelector('dialog[open]')){ e.preventDefault(); undoLast(); } });
$('dgSearch').oninput=e=>{DW.gq=e.target.value;if(DW.data)gridDraw();};
$('dgNew').onclick=()=>{ if(DW.data) daneNew(); };
$('dgRe').onclick=()=>{ status('Odświeżam…'); daneRefresh(); };
$('dgSend').onclick=()=>pendSend();
$('dgArch').onclick=()=>archiveRows([...DW.picks].map(rowByN).filter(Boolean));
$('dBack').onclick=daneTable;
$('dForm').addEventListener('submit',e=>{e.preventDefault();daneSave();});
$('dSearch').oninput=e=>{DW.q=e.target.value;if(DW.data)daneList();};
$('dNew').onclick=()=>{ if(DW.data) daneNew(); };
$('navD').onclick=daneOpen;
$('navK').addEventListener('click',()=>{ daneOff(); $('navK').classList.add('on'); });
$('navS').addEventListener('click',daneOff);

/* Zmiany czekające: wysyłka tylko zmienionych komórek */
const pendCount=()=>Object.values(PEND.rows).reduce((a,r)=>a+Object.keys(r.z).length,0);
function savePend(){ cacheSet('dane_pend',PEND.rows); drawPend(); }
function drawPend(){ const n=pendCount(), b=$('dgSend'); if(b){ b.disabled=!n; b.textContent=n?`Wyślij do arkusza (${n})`:'Wyślij do arkusza'; b.classList.toggle('primary',!!n); b.classList.toggle('btn',!n); } }
function pendAdd(row,zm){ const e=PEND.rows[row.n]||(PEND.rows[row.n]={nazwa:(row.v[1]||'').trim(),z:{}});
  zm.forEach(z=>{ const o=e.z[z.c], s0=o?o.s:(z.s||''), same=z.t==='czas'?hm(s0)===hm(z.v):String(s0).trim()===String(z.v==null?'':z.v).trim();
    if(same) delete e.z[z.c]; else e.z[z.c]={c:z.c,t:z.t,v:z.v,s:s0}; });
  e.nazwa=(row.v[1]||'').trim()||e.nazwa; if(!Object.keys(e.z).length) delete PEND.rows[row.n]; savePend(); }
function replayPend(d){ Object.entries(PEND.rows).forEach(([n,e])=>{ const row=d.wiersze.find(w=>w.n===+n); if(!row) return; applyZ(row,Object.values(e.z)); }); }
async function pendInit(){ const p=await cacheGet('dane_pend'); if(p&&typeof p==='object') PEND.rows=p; const l=await cacheGet('dane_link'); if(Array.isArray(l)) DW.link=new Set(l); drawPend();
  if(pendCount()) setTimeout(()=>status(`Masz ${pendCount()} niewysłanych zmian w Dane wej. Kliknij „Wyślij do arkusza”.`,true),2500); }
function pendSend(){ const rows=Object.entries(PEND.rows); if(!rows.length){ status('Nie ma zmian do wysłania.'); return; }
  rows.forEach(([n,e])=>enqueue({opis:e.nazwa||('wiersz '+n),req:{akcja:'zapisz_wej',dane:{wiersz:+n,nazwa:e.nazwa,konflikty:true,zmiany:Object.values(e.z)}}}));
  const k=pendCount(); PEND.rows={}; savePend(); if(DW.data) gridDraw(); status(NET.online?`Wysyłam ${k} zmienionych komórek…`:`Brak internetu. ${k} zmian wyślę, gdy wróci połączenie.`); }
function colName(c){ const base={1:'Nazwa',2:'Uwagi',3:'Osoba',4:'Rodzaj',5:'Dzieci',6:'Dorośli',7:'Razem',8:'Diety',9:'Od',10:'Zaczynamy',11:'Do',12:'Kończymy'}; if(base[c]) return base[c]; if(c===KT) return 'Liczba dni';
  const k=Math.floor((c-B0)/BL), off=(c-B0)%BL; if(off===0) return `Dzień ${k+1}: data`; const m=Math.floor((off-1)/4), part=['godzina','sala','liczba','uwagi'][(off-1)%4]; return `Dzień ${k+1}: ${(DW.data&&DW.data.posilki[m])||'posiłek'}, ${part}`; }
/* Konflikty z arkuszem */
const KONF=[];
function addKonf(it,r){ (r.konflikty||[]).forEach(k=>KONF.push({n:r.wiersz||it.req.dane.wiersz,nazwa:it.req.dane.nazwa||it.opis,...k})); if(KONF.length) showKonf(); }
function showKonf(){ const d=$('konfDlg'); $('konfList').innerHTML=`<table class="kt"><thead><tr><th>Grupa</th><th>Pole</th><th>W arkuszu teraz</th><th>Twoja zmiana</th><th>Zostaw</th></tr></thead><tbody>${KONF.map((k,i)=>`<tr><td>${esc(k.nazwa)}</td><td>${esc(colName(k.c))}</td><td>${esc(k.arkusz||'(puste)')}</td><td>${esc(k.v===''||k.v==null?'(puste)':String(k.v))}</td><td><label><input type="radio" name="k${i}" value="a" checked> arkusz</label> <label><input type="radio" name="k${i}" value="m"> moje</label></td></tr>`).join('')}</tbody></table>`;
  $('konfInfo').textContent=`Ktoś zmienił te komórki w arkuszu, zanim wysłałeś swoje zmiany (${KONF.length}). Pozostałe zmiany zostały zapisane.`; if(!d.open) d.showModal(); }
$('konfForm').addEventListener('submit',e=>{ if(e.submitter&&e.submitter.value==='all') document.querySelectorAll('#konfList input[value="m"]').forEach(x=>x.checked=true);
  const by={}; KONF.forEach((k,i)=>{ const m=document.querySelector(`#konfList input[name="k${i}"][value="m"]`).checked; if(!m) return; (by[k.n]=by[k.n]||{nazwa:k.nazwa,z:[]}).z.push({c:k.c,t:k.t,v:k.v,s:k.arkusz}); });
  Object.entries(by).forEach(([n,e])=>enqueue({opis:e.nazwa,req:{akcja:'zapisz_wej',dane:{wiersz:+n,nazwa:e.nazwa,konflikty:true,zmiany:e.z}}}));
  const nm=Object.values(by).reduce((a,e)=>a+e.z.length,0); KONF.length=0; status(nm?`Nadpisuję ${nm} komórek Twoimi wartościami.`:'Zostawiono wartości z arkusza.'); if(DW.data) daneRefresh(); });
window.addEventListener('beforeunload',e=>{ if(pendCount()){ e.preventDefault(); e.returnValue=''; } });
window.addEventListener("load",pendInit);
$('dgWin').onclick=()=>{ if(window.DANE_WIN) DANE_WIN(); };
