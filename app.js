'use strict';
const T = new URLSearchParams(location.search).get('t');
const $ = id => document.getElementById(id);
const PAPER = { 'A3-poziom':[420,297,'A3 poziom'], 'A3-pion':[297,420,'A3 pion'], 'A4-poziom':[297,210,'A4 poziom'], 'A4-pion':[210,297,'A4 pion'] };
const DAY = /^dzie[nń]\s*\d+/i, MEAL = /^(śniadanie|prowiant|obiad|podwieczorek|kolacja|obiadokolacja|ognisko)/i, ERR = /^#(N\/A|REF!|VALUE!|DIV\/0!|NAME\?|ERROR!|NUM!)$/;
const GRUPY_OD = 4, GRUPY_DO = 41; // wiersze 5-42
const INFO_DO = 42, DODATKOWE_OD = 3377; // numery wierszy stref (Ogniska: od 43 do pierwszego dnia)
const WER = 'v3';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').replace(/\s+/g,' ').trim().toLowerCase();

let SPLITS = new Map(), SCALES = [], cfg = {}, S = null, breaks = new Set(), hist = [], tops = new Map(), zoom = .5, autoFit = true, saveTimer = 0;
const extraOn=()=>{ try{ return localStorage.getItem('kol.extra')==='1'; }catch(e){ return false; } };
let sel = { days:new Set(), info:true, ogn:true, extra:false, diety:false, hub:true }, focus = null, STAMP = '';
const TRI = '<svg class="tri" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 23.5 22H.5z" fill="#d3162a"/><rect x="10.7" y="8.5" width="2.6" height="7.5" rx="1" fill="#fff"/><circle cx="12" cy="18.6" r="1.6" fill="#fff"/></svg>';
const isDiet = v => /diety!/i.test(String(v||''));
function setStamp(){ const d=new Date(), p=x=>String(x).padStart(2,'0'); STAMP=`Wydruk: ${p(d.getDate())}.${p(d.getMonth()+1)}.${d.getFullYear()}, godz. ${p(d.getHours())}:${p(d.getMinutes())}`; }
const stampLine = () => `<div class="stampline" style="font:700 ${cfg.fontSize}px 'Libre Franklin',Arial,sans-serif;text-align:right;color:#10314b;margin-bottom:.4em">${STAMP}</div>`;

async function api(path, body) {
  if (window.AndroidApp) return androidApi(path, body);
  if (window.WEBAPP) return webApi(path, body);
  const r = await fetch(path, { method: body ? 'POST':'GET', headers: { 'X-Token': T }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error('Program nie odpowiedział poprawnie (' + r.status + ').');
  return r.json();
}
function status(t, err) { const s=$('status'); s.textContent=t; s.className=err?'err':''; }
function showEmpty(t) { const e=$('empty'); e.textContent=t||''; e.hidden=!t; $('wrap').style.display=t?'none':''; }
function saveCfgSoon() { clearTimeout(saveTimer); saveTimer=setTimeout(()=>api('/api/config',cfg).catch(e=>status(e.message,true)),300); if(typeof markShared==='function') markShared(); }

/* Dane */
const short = v => v.replace(/jedniodni[oó]wka/ig,'1 DNIÓWKA');
const cell = (w,c) => { const v=(w.v[c]||'').trim(); return ERR.test(v)?'':short(v); };
function xOnly(w) { return !w.v.slice(1).some(x=>{const t=x.trim(); return t&&t.toLowerCase()!=='x';}); }
function groupColors(d) {
  const map=new Map(); let i=0;
  for (let r=GRUPY_OD;r<=Math.min(GRUPY_DO,d.wiersze.length-1);r++) {
    const name=(d.wiersze[r].v[1]||'').trim(), k=norm(name);
    if (!k||k==='x'||map.has(k)) continue;
    const L=[84,74,90][i%3], Sat=[82,70,90][i%3];
    map.set(k,{name,color:`hsl(${(i*137.508%360).toFixed(1)} ${Sat}% ${L}%)`,n:0}); i++;
  }
  return map;
}
function prepare(d) {
  S=d;
  d.mergeAt=new Map();
  d.scalenia.forEach(m=>{for(let r=m.r0;r<m.r1;r++)for(let c=m.c0;c<m.c1;c++)d.mergeAt.set(r+':'+c,m);});
  d.visCols=d.kolumny.map((k,i)=>k.u?-1:i).filter(i=>i>=0);
  d.width=d.visCols.reduce((a,c)=>a+d.kolumny[c].w,0);
  d.days=[]; d.wiersze.forEach((w,i)=>{ if(DAY.test((w.v[0]||'').trim())) d.days.push(i); });
  d.fingerprint=WER+'|'+d.days.filter(i=>d.wiersze[i].d).map(i=>(i+1)+':'+(d.wiersze[i].v[2]||'')).join('|');
  const dk=d.wiersze.findIndex(w=>/^dzika kuchnia$/i.test((w.v[1]||'').trim()));
  d.extraStart=dk>=0?dk:DODATKOWE_OD-1;
  d.groups=d.days.length?groupColors(d):new Map();
  d.tiles=[];
  d.days.forEach(i=>{ const w=d.wiersze[i], t=(w.v[2]||'').trim(), m=t.match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);
    if(w.d&&m){ const y=+m[3]<100?2000+ +m[3]:+m[3]; d.tiles.push({row:i,label:t,wd:t.split(/\s+/)[0],day:+m[1],month:+m[2],dow:new Date(y,+m[2]-1,+m[1]).getDay()}); } });
  d.tileOf=new Map(d.tiles.map((t,i)=>[t.row,i]));
  let p=d.wiersze.map((w,i)=>w.d&&!xOnly(w)?i:-1).filter(i=>i>=0);
  // Strefa ognisk bez żadnego wpisu nie idzie do druku.
  if(!p.some(r=>blockOf(r)==='ogn'&&kind(r)==='ent')) p=p.filter(r=>blockOf(r)!=='ogn');
  // Etykieta typu KADRA GWAREK bez pozycji pod spodem też odpada.
  p=p.filter((r,i)=>{ if(blockOf(r)==='info'||kind(r)!=='sub') return true; const n=p[i+1]; return n!==undefined&&blockOf(n)===blockOf(r)&&kind(n)!=='meal'&&kind(n)!=='day'; });
  // Posiłek bez żadnej pozycji nie dostaje belki.
  p=p.filter((r,i)=>{ if(kind(r)!=='meal') return true; const n=p[i+1]; return n!==undefined&&blockOf(n)===blockOf(r)&&kind(n)!=='meal'&&kind(n)!=='day'; });
  d.printed=p; d.printedSet=new Set(p);
  p.forEach(r=>{ if(r<GRUPY_OD||r>GRUPY_DO){ const g=d.groups.get(norm(d.wiersze[r].v[1])); if(g) g.n++; } });
  return d;
}
const groupOf = r => S.groups.get(norm(S.wiersze[r].v[1]));
function blockOf(r) {
  if (!S.days.length) return 'info';
  if (r>=S.extraStart) return 'extra';
  if (r<S.days[0]) return r<INFO_DO?'info':'ogn';
  let d=-1; for (const x of S.days) { if(x<=r) d=x; else break; }
  return S.tileOf.has(d)?S.tileOf.get(d):'extra';
}
function active() {
  return S.printed.filter(r=>{ const b=blockOf(r); if(b==='info') return sel.info; if(b==='ogn') return sel.ogn; if(b==='extra') return sel.extra; return sel.days.has(b); });
}
function nextPrinted(i){ return S.printed.find(p=>p>=i); }
function breaksByDays(){ const o=new Set(), f=S.printed[0]; S.days.forEach(d=>{const p=nextPrinted(d); if(p!==undefined&&p!==f) o.add(p);});
  ['ogn','extra'].forEach(z=>{ const p=S.printed.find(r=>blockOf(r)===z); if(p!==undefined&&p!==f) o.add(p); }); return o; }
function breaksByBoxes(){ const o=new Set(); S.wiersze.forEach((w,i)=>{ if((w.v[0]||'').trim().toUpperCase()==='TRUE'){const p=nextPrinted(i+1); if(p!==undefined&&p!==S.printed[0]) o.add(p);} }); return o; }
function focusRows() {
  const hit=S.printed.filter(r=>norm(S.wiersze[r].v[1])===focus), out=new Set();
  hit.forEach(r=>{ out.add(r); const z=blockOf(r);
    if(z==='info'){ if(S.printed.includes(2)) out.add(2); return; }
    let meal=false;
    for(let i=S.printed.indexOf(r)-1;i>=0;i--){ const p=S.printed[i], k=kind(p); if(blockOf(p)!==z) break;
      if(k==='day'){ out.add(p); break; }
      if(typeof z==='number'){ if(k==='meal'&&!meal){ out.add(p); meal=true; } }
      else if(k==='sub'||k==='meal'){ out.add(p); break; } }
  });
  return [...out].sort((a,b)=>a-b);
}
function sections() {
  if(focus){ const g=S.groups.get(focus); return [{rows:focusRows(),name:g.name}]; }
  const list=[]; let cur=null;
  active().forEach(r=>{ if(!cur||breaks.has(r)){cur={rows:[]};list.push(cur);} cur.rows.push(r); });
  list.forEach(s=>{ const r=s.rows[0], w=S.wiersze[r], a=(w.v[0]||'').trim(), z=blockOf(r);
    if(DAY.test(a)){ s.name=a[0].toUpperCase()+a.slice(1)+(cell(w,2)?', '+cell(w,2):''); }
    else if(z==='info'&&r===S.printed[0]) s.name=S.days.length?'Info ogólne':S.nazwa;
    else if(z==='ogn') s.name='Ogniska';
    else if(z==='extra') s.name='Dodatkowe';
    else { const t=w.v.slice(1).map(x=>x.trim()).find(x=>x&&x!=='x'&&!ERR.test(x)); s.name=(t||'Wiersz '+(r+1)).split('\n')[0].slice(0,44); }
  });
  if(sel.hub&&hubList().length) list.push({hub:true,rows:[],name:'AS Hub'});
  if(sel.diety&&dietList().length){ if(dietInline()&&list.length) list[list.length-1].dietTail=true; else list.push({diet:true,rows:[],name:'Diety'}); }
  return list;
}

/* Karty */
function kind(r) {
  const w=S.wiersze[r], a=(w.v[0]||'').trim(), b=cell(w,1), rest=w.v.slice(2).map((_,i)=>cell(w,i+2)).filter(Boolean);
  if (r<2) return 'hero';
  if (DAY.test(a)) return 'day';
  if (MEAL.test(b)) return 'meal';
  if (b==='Co') return 'labels';
  if (b.toLowerCase()==='x'&&rest.length) return 'sub';
  if (!/^\d+$/.test(a)&&b&&!rest.length) return 'sub';
  return 'ent';
}
function blockHtml(rows) {
  const ents=rows.filter(r=>kind(r)==='ent'), cols=[];
  for (let c=1;c<S.kolumny.length;c++) if(ents.some(r=>cell(S.wiersze[r],c))) cols.push(c);
  if(!ents.length) rows.forEach(r=>{for(let c=1;c<S.kolumny.length;c++) if(cell(S.wiersze[r],c)&&!cols.includes(c)) cols.push(c);});
  cols.sort((a,b)=>a-b);
  const tpl='2.4em '+cols.map(c=>`minmax(0,${S.kolumny[c].w}fr)`).join(' ');
  return rows.map(r=>{ const w=S.wiersze[r], k=kind(r), g=groupOf(r);
    const cells=cols.map((c,i)=>`<div class="${i===0?'nm':''} c${c}">${isDiet(cell(w,c))?`<span class="dmark">${TRI}${esc(cell(w,c))}</span>`:esc(cell(w,c))}</div>`).join('');
    if(k==='sub'){ return `<div class="sub" data-r="${r}">${esc(subText(w))}</div>`; }
    if(k==='labels') return `<div class="ent lab" data-r="${r}" style="grid-template-columns:${tpl}"><div></div>${cells}</div>`;
    return `<div class="ent" data-r="${r}" style="grid-template-columns:${tpl}${g?';background:'+g.color:''}"><div class="lp">${esc(cell(w,0))}</div>${cells}</div>`;
  }).join('');
}
function mealOf(r){ for(let i=S.printed.indexOf(r)-1;i>=0;i--){ const p=S.printed[i], k=kind(p); if(k==='meal') return cell(S.wiersze[p],1); if(k==='day') break; } return ''; }
function dietList(){
  const out=[], lastInfo=Math.min(GRUPY_DO,S.wiersze.length-1);
  S.groups.forEach((g,key)=>{ const notes=new Set(), info=[];
    for(let r=GRUPY_OD;r<=lastInfo;r++){ const w=S.wiersze[r]; if(norm(w.v[1])!==key) continue; info.push(w); const h=cell(w,7); if(h) notes.add(h); }
    const rows=S.printed.filter(r=>typeof blockOf(r)==='number'&&sel.days.has(blockOf(r))&&kind(r)==='ent'&&norm(S.wiersze[r].v[1])===key);
    const flagged=rows.filter(r=>isDiet(S.wiersze[r].v[11]));
    if((notes.size||flagged.length)&&rows.length) out.push({g,notes:[...notes],rows,flagged:new Set(flagged),w:info[0]});
  });
  return out;
}
function dietExists(){ const prev=sel.days; sel.days=new Set(S.tiles.map((_,i)=>i)); const n=dietList().length; sel.days=prev; return n>0; }
function dietHtml(){
  let h=`<div class="set"><div class="day"><b>Diety</b><em class="stamp">${STAMP}</em></div>`;
  dietList().forEach(d=>{ const w=d.w;
    const chips=d.rows.map(r=>{ const v=S.wiersze[r], t=S.tiles[blockOf(r)], date=String(t.day).padStart(2,'0')+'.'+String(t.month).padStart(2,'0'), f=d.flagged.has(r);
      return `<span class="mchip${f?' red':''}">${f?TRI:''}${esc(t.wd.slice(0,3))} ${date}, ${esc(mealOf(r))} ${esc(cell(v,2))}</span>`; }).join('');
    const note=d.notes.length?d.notes.map(esc).join('; '):'<span class="miss">brak opisu diety w kolumnie Uwagi</span>';
    h+=`<div class="mset dcard"><div class="dh" style="background:${d.g.color}"><b>${esc(d.g.name)}</b><span>${w?esc(cell(w,6)):''}</span></div><div class="dn">${TRI}<b>${note}</b></div><div class="mchips">${chips}</div></div>`;
  });
  return h+'</div>';
}
function subText(w){ return [1,2].map(c=>cell(w,c)).filter(x=>x&&x.toLowerCase()!=='x').join(' '); }
function cardsHtml(rows) {
  let h='', buf=[], l1=false, l2=false, zone=null, heroDone=false;
  const flush=()=>{ if(buf.length){h+=blockHtml(buf);buf=[];} };
  const c2=()=>{flush(); if(l2){h+='</div>';l2=false;}}, c1=()=>{c2(); if(l1){h+='</div>';l1=false;}};
  const o1=()=>{c1();h+='<div class="set">';l1=true;}, o2=()=>{c2();h+='<div class="mset">';l2=true;};
  rows.forEach(r=>{ const w=S.wiersze[r], k=kind(r), b=blockOf(r), zn=typeof b==='number'?'day':b;
    if(zn!==zone){ c1(); zone=zn; }
    if(!l1&&k!=='day') o1();
    if(k==='hero'){ if(heroDone) return; heroDone=true;
      const chips=[STAMP,...[0,1,2].map(i=>S.wiersze[i]&&cell(S.wiersze[i],12)).filter(Boolean)];
      h+=`<div class="hero" data-r="${r}"><div><div class="ttl">${esc(cell(S.wiersze[0],1))}</div><div class="sum">${esc(cell(S.wiersze[1],1))}</div></div><div class="chips">${chips.map(c=>`<span>${esc(c)}</span>`).join('')}</div></div>`;
      return; }
    if(k==='day'){ o1(); h+=`<div class="day" data-r="${r}"><span>${esc(cell(w,0))}</span><b>${esc(cell(w,2))}</b><em class="stamp">${STAMP}</em></div>`; return; }
    if(k==='meal'){ o2(); const ex=w.v.slice(2).map((_,i)=>cell(w,i+2)).filter(Boolean);
      h+=`<div class="meal" data-r="${r}"><b>${esc(cell(w,1))}</b><div>${ex.map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`; return; }
    if(k==='sub'&&(zn==='ogn'||zn==='extra')){ o2(); h+=`<div class="meal" data-r="${r}"><b>${esc(subText(w).replace(/[↓↑]/g,'').trim())}</b></div>`; return; }
    buf.push(r);
  });
  c1();
  return h;
}
const cardCss = () => `
.cards{font-family:'Libre Franklin',Arial,sans-serif;font-size:${cfg.fontSize}px;color:#10223a;line-height:1.25}
.set{border:2px solid #10314b;border-radius:1.15em;padding:.5em;margin-bottom:.9em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.set:last-child{margin-bottom:0}
.mset{border:1.5px solid #c3cfda;border-radius:.95em;padding:.4em .45em;margin-top:.5em;background:#f7f9fb;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.hero{display:flex;justify-content:space-between;gap:1.5em;padding:.8em 1.1em;margin-bottom:.5em;background:#e3ecf5;color:#10314b;border-radius:.8em;break-inside:avoid}
.hero .ttl{font-size:1.5em;font-weight:800}.hero .sum{white-space:pre-line;margin-top:.3em;color:#2f4559}
.chips{display:flex;flex-direction:column;align-items:flex-end;gap:.3em}.chips span{padding:.15em .8em;border-radius:99em;border:1.5px solid #10314b;color:#10314b;font-weight:700;white-space:nowrap}
.day{display:flex;align-items:center;gap:1em;padding:.45em 1.1em;background:#e3ecf5;color:#10314b;border-radius:.8em;break-inside:avoid;break-after:avoid}
.day span{padding:.15em .8em;border-radius:99em;border:1.5px solid #10314b;font-weight:700;white-space:nowrap}.stamp{font-style:normal;font-weight:700;font-size:1.05em;white-space:nowrap}.day b{flex:1;text-align:center;font-size:2.1em;font-weight:800}
.meal{display:flex;align-items:center;gap:1.2em;padding:.3em .9em;margin-bottom:.35em;border-radius:.65em;color:#fff;background:#4a5b6c;break-inside:avoid;break-after:avoid}
.meal:last-child{margin-bottom:0}
.meal b{font-size:1.35em;font-weight:800;white-space:nowrap}.meal div{display:flex;flex-wrap:wrap;gap:.3em 1.4em;flex:1;justify-content:flex-end}.meal span{white-space:pre-line;font-size:.88em}
.sub{margin:.3em 0 .25em .4em;font-weight:800;color:#4a5b6c;break-after:avoid}
.ent{display:grid;gap:.6em;align-items:center;padding:.32em .7em;margin-bottom:.2em;background:#e8edf2;border-radius:.6em;break-inside:avoid}
.ent:last-child{margin-bottom:0}
.ent>div{white-space:pre-line;overflow-wrap:anywhere;min-width:0}.ent .nm{font-weight:700;color:inherit}.ent .lp{color:#3f5468;font-weight:700;text-align:right}.ent .c3{white-space:nowrap;overflow-wrap:normal}
.tri{width:1.15em;height:1.15em;vertical-align:-.2em;margin-right:.3em;flex:none}
.dmark{color:#c01024;font-weight:800;white-space:nowrap}
.dcard{break-inside:avoid}.dh{display:flex;justify-content:space-between;gap:1em;padding:.3em .8em;border-radius:.6em;color:#10223a;font-size:1.1em}
.dn{display:flex;align-items:center;padding:.4em .4em .1em;font-size:1.1em;color:#a30e20}.dn .miss{color:#a30e20;font-style:italic}
.mchips{display:flex;flex-wrap:wrap;gap:.3em .4em;padding:.35em .3em .15em}.mchip{padding:.15em .6em;border:1px solid #b9c5d1;border-radius:99em;background:#fff;white-space:nowrap}.mchip.red{border-color:#c01024;font-weight:700}
.ent.lab{background:transparent;color:#5a6b7c;font-weight:700;padding-top:.1em;padding-bottom:.1em}`;

/* Układ jak w arkuszu */
const TBL_CSS=`.t{border-collapse:collapse;table-layout:fixed;background:#fff}.t td{padding:0 3px;overflow:visible;white-space:pre-wrap;overflow-wrap:anywhere;vertical-align:bottom;font-family:Arial,sans-serif;font-size:10pt;line-height:normal;color:#000}.t td.clip{overflow:hidden}.t td.nw{white-space:nowrap}.ov{white-space:pre;width:max-content;position:relative}.ovC{left:50%;transform:translateX(-50%)}.ovR{left:100%;transform:translateX(-100%)}.t .tri{width:1.15em;height:1.15em;vertical-align:-.2em;margin-right:.3em}tr.g td{background:var(--gc)!important}`;
function borderCss(b){ if(!b) return null; const [k,c]=b.split('|'); return ({SOLID:'1px solid',SOLID_MEDIUM:'2px solid',SOLID_THICK:'3px solid',DASHED:'1px dashed',DOTTED:'1px dotted',DOUBLE:'3px double'}[k]||'1px solid')+' '+c; }
const alignOf = s => ({LEFT:'left',CENTER:'center',RIGHT:'right'}[s.h])||'';
function sheetCss(){ return S.style.map((s,i)=>{ const p=[];
  if(s.bg)p.push('background:'+s.bg); if(s.c)p.push('color:'+s.c); if(s.f)p.push(`font-family:'${s.f.replace(/'/g,'')}',Arial,sans-serif`); if(s.z)p.push('font-size:'+s.z+'pt');
  if(s.b)p.push('font-weight:700'); if(s.i)p.push('font-style:italic'); const d=[s.u&&'underline',s.x&&'line-through'].filter(Boolean).join(' '); if(d)p.push('text-decoration:'+d);
  if(alignOf(s))p.push('text-align:'+alignOf(s)); if(s.a)p.push('vertical-align:'+({TOP:'top',MIDDLE:'middle',BOTTOM:'bottom'}[s.a]||'bottom'));
  [['bt','top'],['br','right'],['bb','bottom'],['bl','left']].forEach(([k,n])=>{const b=borderCss(s[k]); if(b)p.push('border-'+n+':'+b);});
  return `.t td.s${i}{${p.join(';')}}`; }).join('\n'); }
const NUMERIC=/^[-+]?[\d\s.,:]+%?$/;
function tableHtml(rows) {
  const inList=new Set(rows), cache=new Map();
  const mergeRows=m=>{let a=cache.get(m); if(!a){a=[];for(let r=m.r0;r<m.r1;r++)if(inList.has(r))a.push(r);cache.set(m,a);}return a;};
  const sid=(r,c)=>{const s=S.wiersze[r].s;return s?s[c]:-1;};
  const val=(r,c)=>{ if(c===0&&/^(TRUE|FALSE)$/i.test((S.wiersze[r].v[0]||'').trim())) return ''; return short(S.wiersze[r].v[c]||''); };
  const filled=(r,c)=>c>=0&&c<S.kolumny.length&&(S.mergeAt.has(r+':'+c)||val(r,c).trim()!=='');
  let h=`<table class="t" style="width:${S.width}px"><colgroup>`;
  S.visCols.forEach(c=>h+=`<col style="width:${S.kolumny[c].w}px">`);
  h+='</colgroup><tbody>';
  for(const r of rows){ const w=S.wiersze[r], g=groupOf(r);
    h+=`<tr data-r="${r}"${g?` class="g"`:''} style="height:${w.h}px${g?';--gc:'+g.color:''}">`;
    for(const c of S.visCols){ const m=S.mergeAt.get(r+':'+c); let span='',id=sid(r,c),text=val(r,c),ex='';
      if(m){ const inR=mergeRows(m), cols=S.visCols.filter(x=>x>=m.c0&&x<m.c1); if(r!==inR[0]||c!==cols[0]) continue;
        text=val(m.r0,m.c0); id=sid(S.wiersze[m.r0].s?m.r0:r,m.c0);
        if(inR.length>1)span+=` rowspan="${inR.length}"`; if(cols.length>1)span+=` colspan="${cols.length}"`;
        const st=(rr,cc)=>{const x=sid(rr,cc);return x>=0?S.style[x]:{};}, br=borderCss(st(r,cols[cols.length-1]).br), bb=borderCss(st(inR[inR.length-1],cols[0]).bb), e=[];
        if(br)e.push('border-right:'+br); if(bb)e.push('border-bottom:'+bb); if(e.length)ex=e.join(';'); }
      const st=id>=0?S.style[id]:{}; let body=(c===11&&isDiet(text)?TRI:'')+esc(text),cls=(id>=0?`s${id}`:'')+(c===3?' nw':''),al=alignOf(st);
      if(!al&&text.trim()&&NUMERIC.test(text.trim())){ ex='text-align:right;'+ex; al='right'; }
      if(!m&&text&&st.w!=='WRAP'){ if(st.w==='CLIP'){cls+=' clip';body=`<div class="ov">${body}</div>`;} else { const l=filled(r,c-1),rt=filled(r,c+1); if(al==='center'?(l||rt):al==='right'?l:rt)cls+=' clip'; body=`<div class="ov ${al==='center'?'ovC':al==='right'?'ovR':''}">${body}</div>`; } }
      h+=`<td${cls?` class="${cls}"`:''}${span}${ex?` style="${ex}"`:''}>${body}</td>`; }
    h+='</tr>'; }
  return h+'</tbody></table>';
}
function metrics(){ const [w,h]=PAPER[cfg.paper], m=+cfg.margin||0, px=96/25.4; return {w,h,m,pw:(w-2*m)*px*.998,ph:(h-2*m)*px,mp:m*px}; }
function sectionHtml(s){ const {pw}=metrics(), tail=s.dietTail?`<div class="cards dtail" style="width:${pw}px;margin-top:.9em">${dietHtml()}</div>`:'';
  if(s.diet) return `<div class="cards" style="width:${pw}px">${dietHtml()}</div>`;
  if(s.hub) return `<div class="cards" style="width:${pw}px">${hubHtml()}</div>`;
  if(cfg.look==='arkusz'||!S.days.length) return `${stampLine()}<div style="zoom:${pw/S.width}">${tableHtml(s.rows)}</div>${tail}`;
  const k=kind(s.rows[0]); let body=cardsHtml(s.rows);
  if(s.of>1){ const lab=`<em class="pof" style="font-style:normal;font-weight:700;margin:0 .7em 0 auto;padding:.05em .6em;border-radius:1em;border:1px solid currentColor;font-size:.85em;white-space:nowrap">strona ${s.part}/${s.of}</em>`; if(s.cont&&s.hr!==undefined) body=body.replace(`data-r="${s.hr}"`,'data-rr="1"');
    body=/<em class="stamp">/.test(body)?body.replace('<em class="stamp">',lab+'<em class="stamp">'):`<div class="pofl">${lab}</div>`+body; }
  return `<div class="cards" style="width:${pw}px">${k==='day'||k==='hero'||focus?'':stampLine()}${body}</div>${tail}`; }
function dietInline(){ try{ return localStorage.getItem('kol.dietInline')==='1'; }catch(e){ return false; } }

/* Podgląd */
const MIN_SCALE=.6;
const splitKey=s=>[cfg.paper,cfg.margin,cfg.fontSize,cfg.look,s.rows[0],s.rows[s.rows.length-1],s.rows.length].join('|');
function allSections(){ return applySplits(sections()); }
function applySplits(secs){ if(!fitOn()) return secs; const out=[];
  secs.forEach(s=>{ const sp=!s.diet&&!s.hub&&SPLITS.get(splitKey(s)); if(!sp||!sp.length){ out.push(s); return; }
    const parts=[]; let cur=[];
    s.rows.forEach(r=>{ if(sp.includes(r)&&cur.length){ parts.push(cur); cur=[]; } cur.push(r); }); if(cur.length) parts.push(cur);
    parts.forEach((rows,j)=>{ let hr; if(j){ const before=s.rows.slice(0,s.rows.indexOf(rows[0])).filter(r=>kind(r)==='day'); hr=before[before.length-1]; if(hr===undefined&&kind(s.rows[0])!=='hero') hr=s.rows[0]; }
      out.push(Object.assign({},s,{rows:j&&hr!==undefined&&kind(rows[0])!=='day'?[hr].concat(rows):rows,part:j+1,of:parts.length,cont:j>0,hr:j&&kind(rows[0])!=='day'?hr:undefined,name:`${s.name||''} (${j+1}/${parts.length})`})); }); });
  return out; }
function render(depth){
  if(!S) return;
  setStamp();
  $('sheetStyles').textContent=cardCss()+TBL_CSS+sheetCss();
  const {pw,mp}=metrics();
  const secs=allSections();
  const {ph}=metrics(), fit=fitOn(), pv=!!cfg.pview;
  $('grid').classList.toggle('pview',pv); $('grid').classList.toggle('fitp',fit||pv);
  $('grid').innerHTML=secs.map((s,i)=>`<div class="paper" data-i="${i}" style="width:${pw}px;padding:${mp}px;${fit||pv?`height:${ph}px;`:''}"><div class="pin">${sectionHtml(s)}</div><em class="pscale" hidden></em></div>`).join('');
  $('grid').style.zoom=zoom; $('zoom').value=Math.round(zoom*100); $('grid').style.width=pv?Math.max(pw+2*mp,($('desk').clientWidth-40)/zoom)+'px':'';
  SCALES=secs.map(()=>1);
  let again=false;
  if(fit) $('grid').querySelectorAll('.paper').forEach(p=>{ const pin=p.firstElementChild, pr=pin.getBoundingClientRect(), H=pr.height/zoom, sec=secs[+p.dataset.i];
    if(H>ph+1&&ph/H<MIN_SCALE&&!sec.of&&!sec.diet&&!sec.hub&&cfg.look!=='arkusz'&&!depth){
      const n=Math.ceil(H*MIN_SCALE/ph+.0001), cand=[...pin.querySelectorAll('[data-r]')].map(e=>({r:+e.dataset.r,y:(e.getBoundingClientRect().top-pr.top)/zoom,m:e.classList.contains('meal')||e.classList.contains('day')})).filter(c=>c.r!==sec.rows[0]&&c.y>40);
      const pick=[]; for(let j=1;j<n;j++){ const t=H*j/n, pool=cand.filter(c=>!pick.includes(c.r)&&(!pick.length||c.y>cand.find(x=>x.r===pick[pick.length-1]).y+40)), best=(a)=>a.sort((x,y)=>Math.abs(x.y-t)-Math.abs(y.y-t))[0];
        const m=best(pool.filter(c=>c.m&&Math.abs(c.y-t)<H/n*.35))||best(pool.slice()); if(m) pick.push(m.r); }
      if(pick.length){ SPLITS.set(splitKey(sec),pick); again=true; } }
    if(H>ph+1){ const k=Math.floor(ph/H*0.985*1000)/1000; pin.style.zoom=k; SCALES[+p.dataset.i]=k; const b=p.querySelector('.pscale'); b.hidden=false; b.textContent=Math.round(k*100)+'%'; b.className='pscale'+(k<.6?' low':''); b.title=k<.6?'Mocno pomniejszone – rozważ dodatkowy podział':'Strona pomniejszona razem z czcionką, aby zmieścić się na kartce'; } });
  if(again){ render(1); return; }
  measure(); draw(secs);
}
function fitZoom(){ if(!S) return; const {pw,mp}=metrics(); zoom=Math.min(1.2,Math.max(.2,($('desk').clientWidth-40)/(pw+2*mp))); }
function measure(){ tops=new Map(); const base=$('wrap').getBoundingClientRect().top; $('grid').querySelectorAll('[data-r]').forEach(e=>{const b=e.getBoundingClientRect(); tops.set(+e.dataset.r,{y:b.top-base,h:b.height});}); }
function fitOn(){ return cfg.fitPage!==false&&!focus; }
function autoBreaks(sec){ if(fitOn()) return []; const {ph}=metrics(), out=[]; let sum=0;
  sec.rows.forEach((r,i)=>{ const t=tops.get(r); if(!t) return; const nx=sec.rows.slice(i+1).map(x=>tops.get(x)).find(Boolean), h=(nx?nx.y-t.y:t.h)/zoom;
    if(i&&sum+h>ph){out.push(r);sum=0;} sum+=h; }); return out; }
function draw(secs){
  secs=secs||allSections();
  const ov=$('overlay'); ov.innerHTML=''; const nav=$('pages'); nav.innerHTML=''; let page=1;
  secs.forEach((s,i)=>{ const au=focus?[]:autoBreaks(s), n=au.length+1, first=s.cont?s.rows[1]:s.rows[0];
    const b=document.createElement('button'); b.className='pg';
    const sc=SCALES[i]||1; b.innerHTML=`<b>${esc(s.name)}</b><small class="${n>1||sc<.6?'over':''}">${n>1?`strony ${page}–${page+n-1}, nie mieści się na kartce`:`strona ${page}${sc<1?` · skala ${Math.round(sc*100)}%`:''}`}</small>`;
    b.onclick=()=>{ if(focus){setFocus(null);return;} const t=tops.get(first); if(t)$('desk').scrollTop=t.y-30; else $('grid').children[i]?.scrollIntoView(); }; nav.appendChild(b);
    if(i>0&&!focus&&!cfg.pview&&!s.cont) addBelka(first,page);
    au.forEach((r,j)=>{const d=document.createElement('div');d.className='auto';d.style.top=tops.get(r).y+'px';d.innerHTML=`<span>koniec kartki, strona ${page+j+1}</span>`;ov.appendChild(d);});
    page+=n; });
  const total=page-1;
  if(focus){ const g=S.groups.get(focus); status(`Widok grupy: ${g.name}, pozycji w planie: ${g.n}`); }
  else status(`${S.nazwa}: ${active().length} wierszy z danymi, stron w PDF: ${total}`);
  $('undo').disabled=!hist.length||!!focus;
  $('make').disabled=!!focus; $('make').title=focus?'Zamknij widok grupy, aby utworzyć PDF':'';
  drawTiles(); drawFocusBar(); drawLegend();
}
function addBelka(row,page){
  const t=tops.get(row); if(!t) return;
  const pos=t.y-13*zoom; // środek przerwy między kartkami
  const b=document.createElement('div'); b.className='belka'; b.style.top=(prevPaperGap(row)??pos)+'px'; b.tabIndex=0; b.setAttribute('role','separator'); b.setAttribute('aria-label','Podział strony nad wierszem '+(row+1));
  b.innerHTML=`<span class="tag">Strona ${page}</span><button class="x" title="Usuń podział" tabindex="-1">×</button>`;
  const x=b.querySelector('.x'); x.onpointerdown=e=>e.stopPropagation(); x.onclick=()=>commit(()=>breaks.delete(row));
  b.ondblclick=e=>{ if(!e.target.closest('.x')) commit(()=>breaks.delete(row)); };
  b.onkeydown=e=>{ const a=active(), i=a.indexOf(row);
    if(e.key==='Delete') commit(()=>breaks.delete(row));
    else if(e.key==='ArrowUp'&&i>1){e.preventDefault();moveBreak(row,a[i-1]);}
    else if(e.key==='ArrowDown'&&i<a.length-1){e.preventDefault();moveBreak(row,a[i+1]);} };
  b.onpointerdown=e=>startDrag(e,b,row);
  $('overlay').appendChild(b);
}
function prevPaperGap(row){ const el=$('grid').querySelector(`[data-r="${row}"]`); const p=el&&el.closest('.paper'); if(!p) return null; return p.getBoundingClientRect().top-$('wrap').getBoundingClientRect().top-13*zoom; }
function moveBreak(from,to){ commit(()=>{breaks.delete(from);breaks.add(to);}); }
function nearest(y){ const a=active(); let best=null,bd=1e12; for(let i=1;i<a.length;i++){const t=tops.get(a[i]); if(!t)continue; const d=Math.abs(t.y-y); if(d<bd){bd=d;best=a[i];}} return best; }
function startDrag(e,b,row){
  if(e.button!==0) return; e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('drag');
  const desk=$('desk'); let target=row,lastY=e.clientY,raf=0;
  const apply=()=>{const y=lastY-$('wrap').getBoundingClientRect().top; target=nearest(y); if(target!=null)b.style.top=tops.get(target).y-6*zoom+'px';};
  const tick=()=>{const r=desk.getBoundingClientRect(), v=lastY<r.top+40?-16:lastY>r.bottom-40?16:0; if(v){desk.scrollTop+=v;apply();} raf=requestAnimationFrame(tick);};
  raf=requestAnimationFrame(tick);
  b.onpointermove=ev=>{lastY=ev.clientY;apply();};
  const end=()=>{cancelAnimationFrame(raf);b.onpointermove=b.onpointerup=b.onpointercancel=null;b.classList.remove('drag'); if(target!=null&&target!==row) moveBreak(row,target); else draw();};
  b.onpointerup=end; b.onpointercancel=end;
}
function commit(fn){ hist.push([...breaks]); if(hist.length>100)hist.shift(); fn(); persist(); render(); }
function persist(){ cfg.layouts=cfg.layouts||{}; cfg.layouts[S.nazwa]={fp:S.fingerprint,breaks:[...breaks].sort((a,b)=>a-b)}; saveCfgSoon(); }
function undo(){ if(!hist.length||!S) return; breaks=new Set(hist.pop()); persist(); render(); }

/* Zakres dni */
function drawTiles(){
  const box=$('dayTiles'), mk=(cls,html,fn,lbl)=>{const b=document.createElement('button');b.className='tile '+cls;b.innerHTML=html;b.onclick=fn;if(lbl)b.setAttribute('aria-pressed',lbl);return b;};
  box.innerHTML='';
  const has=z=>S.days.length&&S.printed.some(r=>blockOf(r)===z), side=(z,key,t)=>{ if(has(z)) box.appendChild(mk('side'+(sel[key]?' on':''),t,()=>{sel[key]=!sel[key]; if(key==='extra') try{localStorage.setItem('kol.extra',sel.extra?'1':'0');}catch(e){} render();},String(sel[key]))); };
  side('info','info','Info ogólne'); side('ogn','ogn','Ogniska');
  S.tiles.forEach((t,i)=>{ const on=sel.days.has(i);
    const b=mk(on?'on':'',`<small>${esc(t.wd.slice(0,3))}</small><b>${t.day}</b><small>${String(t.month).padStart(2,'0')}</small>`,()=>toggleDay(i),String(on));
    b.dataset.i=i; b.title=t.label; box.appendChild(b); });
  side('extra','extra','Dodatkowe');
  if(S.days.length&&hubExists()) box.appendChild(mk('side'+(sel.hub?' on':''),'🔗 AS Hub',()=>{sel.hub=!sel.hub;render();},String(sel.hub)));
  if(S.days.length&&(S.groups.size&&dietExists())){ box.appendChild(mk('side diet'+(sel.diety?' on':''),TRI+'Diety',()=>{sel.diety=!sel.diety;render();},String(sel.diety)));
    if(sel.diety) box.appendChild(mk('side sub'+(dietInline()?' on':''),dietInline()?'Diety: na końcu wydruku':'Diety: osobna kartka',()=>{ try{ localStorage.setItem('kol.dietInline',dietInline()?'0':'1'); }catch(e){} render(); },String(dietInline()))); }
}
/* AS Hub na wydruku: goście z innych aplikacji w wybranych dniach */
function tileIso(t){ const n=new Date(), y=n.getFullYear(); let best=null; [y-1,y,y+1].forEach(Y=>{ const d=new Date(Date.UTC(Y,t.month-1,t.day,12)); if(!best||Math.abs(d-n)<Math.abs(best-n)) best=d; }); return best.toISOString().slice(0,10); }
function hubDays(all){ return S.tiles.map((t,i)=>({t,i,d:tileIso(t)})).filter(x=>all||sel.days.has(x.i)); }
function hubList(all){ if(!window.HUB||!S||!S.tiles.length) return []; const ds=hubDays(all); if(!ds.length) return [];
  return HUB.rows().filter(r=>ds.some(x=>['Śniadanie','Obiad','Kolacja'].some(m=>HUB.eats(r,x.d,m)))); }
function hubExists(){ return hubList(true).length>0; }
function hubHtml(){ const ds=hubDays(), P=['Śniadanie','Obiad','Kolacja'], n=v=>Math.max(0,parseInt(v,10)||0), list=hubList();
  const KC={'Grupa dzieci':'#fde7a8','Grupa dorosłych':'#cfe0fb','Indywidualni':'#d8f3e4'};
  let h=`<div class="set"><div class="day"><b>Goście z AS Hub</b><em class="stamp">${STAMP}</em></div>`;
  ['Grupa dzieci','Grupa dorosłych','Indywidualni'].forEach(k=>{ const rs=list.filter(r=>(r[1]||'Indywidualni')===k); if(!rs.length) return;
    h+=`<div class="mset dcard"><div class="dh" style="background:${KC[k]}"><b>${k==='Indywidualni'?'Indywidualni':k.replace('Grupa','Grupy')}</b><span>${rs.reduce((a,r)=>a+n(r[7])+n(r[8]),0)} os.</span></div>`;
    rs.forEach(r=>{ const f=d=>d?d.slice(8,10)+'.'+d.slice(5,7):''; const chips=ds.map(x=>{ const m=P.filter(p=>HUB.eats(r,x.d,p)); return m.length?`<span class="mchip">${esc(x.t.wd.slice(0,3))} ${f(x.d)}: ${m.map(p=>p[0]).join(' ')}</span>`:''; }).join('');
      h+=`<div style="padding:.3em .6em 0;color:#10223a"><b>${esc(r[2]||'(bez nazwy)')}</b> · ${n(r[7])}+${n(r[8])} · ${f(String(r[3]).slice(0,10))} ${esc(r[4]||'')} → ${f(String(r[5]).slice(0,10))} ${esc(r[6]||'')}${r[9]?` · <span class="dmark">${TRI}${esc(r[9])}</span>`:''}${r[10]?' · '+esc(r[10]):''}${r[11]&&r[11]!=='AS GAST'?' <i>('+esc(r[11])+')</i>':''}</div><div class="mchips">${chips}</div>`; });
    h+='</div>'; });
  const tot=ds.map(x=>{ const st=HUB.stats(x.d); return `<span class="mchip">${esc(x.t.wd.slice(0,3))} ${x.d.slice(8,10)}.${x.d.slice(5,7)}: ${P.map(p=>p[0]+' '+(st[p]?st[p].kids+st[p].adults:0)).join(' · ')}</span>`; }).join('');
  return h+`<div class="mset"><div class="dh" style="background:#e6ebf1"><b>Razem z AS Hub (Ś · O · K)</b></div><div class="mchips">${tot}</div></div></div>`; }
function toggleDay(i){ if(sel.days.has(i)) sel.days.delete(i); else sel.days.add(i); render(); }
function preset(p){ if(!S||!S.tiles.length) return;
  const idx=S.tiles.map((t,i)=>({i,d:t.dow})).filter(x=>p==='work'?x.d>=1&&x.d<=5:p==='wknd'?x.d===0||x.d===6:true);
  if(!idx.length){status('W tym arkuszu nie ma takich dni.',true);return;}
  sel.days=new Set(idx.map(x=>x.i)); render(); }

function drawLegend(){
  const items=[...S.groups.entries()]; $('legendTitle').style.display=items.length?'':'none';
  const box=$('legend'); box.innerHTML='';
  items.forEach(([k,g])=>{ const b=document.createElement('button'); b.className='lg'+(focus===k?' on':''); b.title='Pokaż tylko: '+g.name;
    b.innerHTML=`<i style="background:${g.color}"></i><span>${esc(g.name)}</span><em>${g.n}</em>`; b.onclick=()=>setFocus(focus===k?null:k); box.appendChild(b); });
}
function setFocus(k){ focus=k; document.body.classList.toggle('focus',!!k); $('desk').scrollTop=0; if(S){ if(autoFit)fitZoom(); render(); } }
function drawFocusBar(){ const f=$('focusBar'); if(!focus){f.hidden=true;return;} const g=S.groups.get(focus); f.hidden=false;
  f.querySelector('i').style.background=g.color; f.querySelector('b').textContent=g.name; f.querySelector('span').textContent='pozycji w planie: '+g.n; }
function applySheet(d){
  const keep=S&&S.nazwa===d.nazwa, old=keep?{sel,focus,tiles:S.tiles.map(t=>t.label).join('|')}:null;
  prepare(d);
  if(old&&old.tiles===S.tiles.map(t=>t.label).join('|')){ sel=old.sel; focus=old.focus&&S.groups.has(old.focus)?old.focus:null; }
  else { focus=null; hist=[]; sel={days:new Set(S.tiles.map((_,i)=>i)),info:true,ogn:true,extra:extraOn(),diety:false,hub:true}; }
  document.body.classList.toggle('focus',!!focus);
  if(!S.printed.length){showEmpty('W tym arkuszu nie ma wierszy z danymi.');status('');return;}
  const saved=(cfg.layouts||{})[d.nazwa];
  if(saved&&saved.fp===S.fingerprint) breaks=new Set(saved.breaks.filter(r=>S.printedSet.has(r)));
  else { breaks=breaksByDays(); if(saved) status('Dane się zmieniły, więc belki ustawiono od nowa według dni.'); }
  showEmpty(''); drawLegend(); if(autoFit)fitZoom(); render(); if(typeof refreshRoom==='function') refreshRoom();
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ if(S===d){measure();draw();} });
  $('make').disabled=false; try{localStorage.setItem('kol.sheet',d.nazwa);}catch(e){}
}
async function load(){
  const name=$('sheet').value; if(!name) return;
  const c=await cacheGet('arkusz:'+name);
  if(c){ NET.raw=JSON.stringify(c.data); applySheet(c.data); NET.at=c.at; drawNet(); status('Pokazuję zapisaną wersję, sprawdzam zmiany w tle…'); }
  else { $('make').disabled=true; showEmpty('Pobieram wszystkie dni z arkusza „'+name+'”…'); status('Pobieram dane…'); }
  NET.last=Date.now();
  const p=refreshSheet(name,!!c).then(()=>{ if(c&&$('sheet').value===name&&/sprawdzam zmiany/.test($('status').textContent)) status(''); });
  if(!c) await p;
}
async function refreshSheet(name,hasCache){
  if(REFR[name]) return REFR[name];
  return REFR[name]=(async()=>{ try{
    const d=await call({akcja:'arkusz',nazwa:name});
    if(!d.ok){ if(d.offline){ if(!hasCache){showEmpty('Brak internetu i brak zapisanych danych dla tego arkusza.');} return; }
      if(!hasCache){S=null;showEmpty(d.blad);} status(d.blad,true); return; }
    const raw=JSON.stringify(d); await cacheSet('arkusz:'+name,{at:Date.now(),data:d}); NET.at=Date.now(); drawNet();
    if($('sheet').value!==name||NET.raw===raw) { if($('sheet').value===name) NET.raw=raw; return; }
    NET.raw=raw;
    if(document.querySelector('.belka.drag')||$('dlg').open) return;
    applySheet(d); if(hasCache) status('Pobrano nowszą wersję arkusza.');
  } finally { delete REFR[name]; } })();
}
const REFR={};
function fillList(d){
  const cur=$('sheet').value; let last=null; try{last=localStorage.getItem('kol.sheet');}catch(e){}
  $('sheet').innerHTML=d.arkusze.map(n=>`<option>${esc(n)}</option>`).join('');
  const def=d.arkusze.find(n=>/kololowanka/i.test(n)), want=cur||last;
  if(want&&d.arkusze.includes(want))$('sheet').value=want; else if(def)$('sheet').value=def;
}
async function loadList(){
  const c=await cacheGet('lista');
  if(c&&c.data&&c.data.arkusze){
    fillList(c.data); await load();
    call({akcja:'lista'}).then(async d=>{ if(!d.ok) return; await cacheSet('lista',{at:Date.now(),data:d});
      if(JSON.stringify(d.arkusze)===JSON.stringify(c.data.arkusze)) return;
      const before=$('sheet').value; fillList(d); if($('sheet').value!==before) load(); });
    return;
  }
  let d=await call({akcja:'lista'});
  if(d.ok) await cacheSet('lista',{at:Date.now(),data:d});
  else if(d.offline) throw new Error('Brak internetu i brak zapisanych danych.');
  else throw new Error(d.blad);
  fillList(d); await load();
}

/* PDF */
function pdfHtml(){
  setStamp();
  const {w,h,m}=metrics(), fit=fitOn(); if(fit&&!SCALES.length) render(); const body=allSections().map((s,i)=>`<section>${fit&&SCALES[i]&&SCALES[i]<1?`<div style="zoom:${SCALES[i]}">${sectionHtml(s)}</div>`:sectionHtml(s)}</section>`).join('');
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/
@page{size:${w}mm ${h}mm;margin:${m}mm}html,body{margin:0;padding:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
section{break-after:page}section:last-child{break-after:auto}tr{break-inside:avoid}
${cardCss()}${TBL_CSS}${sheetCss()}</style></head><body>${body}</body></html>`;
}
function pdfName(){ const short=S.nazwa.replace(/^Wygenerowana Kololowanka\s*/,''), wyb=[...sel.days].sort((x,y)=>x-y), a=S.tiles[wyb[0]], z=S.tiles[wyb[wyb.length-1]];
  const d=x=>String(x.day).padStart(2,'0')+'.'+String(x.month).padStart(2,'0');
  return `${short}${a?' '+d(a)+(z&&z!==a?'-'+d(z):''):''} ${PAPER[cfg.paper][2]}`; }
async function makePdf(){ if(!S) return; if(!active().length){status('Wybierz co najmniej jeden dzień.',true);return;} const b=$('make'); b.disabled=true; b.textContent='Tworzę PDF…'; status('Tworzę PDF…');
  try{const d=await api('/api/pdf',{html:pdfHtml(),name:pdfName()}); if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka);}catch(e){status(e.message,true);}finally{b.disabled=false;b.textContent='Utwórz PDF';} }

/* Zdarzenia */
function openSettings(){ $('cfgUrl').value=cfg.bridgeUrl||''; $('cfgKey').value=cfg.key||''; $('cfgKey').type='password'; const A=window.AndroidApp;
  $('cfgFolder').value=A?(A.folderName()||'Nie wybrano, zapytam przy tworzeniu PDF'):(cfg.folder||''); $('cfgFolder').readOnly=!!A; $('cfgPick').hidden=!A; $('qrShow').hidden=!!A; $('qrScanBtn').hidden=!A; $('dlg').showModal(); }
/* Kod QR: komputer pokazuje, telefon czyta */
const QR_P='KOLPDF1:';
function showQr(){ const u=$('cfgUrl').value.trim(), k=$('cfgKey').value.trim(); if(!u||!k){status('Najpierw wpisz adres mostu i klucz.',true);return;}
  const q=qrcode(0,'M'); q.addData(QR_P+JSON.stringify($('qrMenu').checked?{u,k,m:1}:{u,k}),'Byte'); q.make(); $('qrBox').innerHTML=q.createSvgTag({cellSize:6,margin:24,scalable:true}); $('qrDlg').showModal(); }
const SCAN={stream:null,timer:0};
function stopScan(){ clearInterval(SCAN.timer); if(SCAN.stream) SCAN.stream.getTracks().forEach(t=>t.stop()); SCAN.stream=null; const d=$('scanDlg'); if(d.open) d.close(); }
function applyQr(text){ if(!text.startsWith(QR_P)) return false; let o; try{o=JSON.parse(text.slice(QR_P.length));}catch(e){return false;} if(!/^https:\/\/script\.google\.com\/macros\//.test(o.u||'')||!o.k) return false;
  cfg.bridgeUrl=o.u; cfg.key=o.k; cfg.menuEd=!!o.m; stopScan(); if(window.MINI){ api('/api/config',cfg).then(()=>location.reload()); status(o.m?'Połączono – z edycją menu.':'Połączono z arkuszem.'); return true; } if($('dlg').open) $('dlg').close(); api('/api/config',cfg).then(()=>loadList()).catch(e=>status(e.message,true)); status('Połączono z arkuszem.'); return true; }
function cameraPerm(){ if(!window.AndroidApp) return Promise.resolve(true); return new Promise(res=>{ window.__camOk=v=>res(v); AndroidApp.askCamera(); }); }
async function openScan(){ $('scanDlg').showModal(); $('scanMsg').textContent='Uruchamiam aparat…';
  try{ if(!await cameraPerm()) throw new Error('perm'); const v=$('scanV'), st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}}}); SCAN.stream=st; v.srcObject=st; await v.play(); $('scanMsg').textContent='Skieruj aparat na kod.';
    const c=document.createElement('canvas'), x=c.getContext('2d',{willReadFrequently:true});
    SCAN.timer=setInterval(()=>{ if(!v.videoWidth) return; c.width=v.videoWidth; c.height=v.videoHeight; x.drawImage(v,0,0); const im=x.getImageData(0,0,c.width,c.height), r=jsQR(im.data,c.width,c.height,{inversionAttempts:'attemptBoth'}); if(r&&r.data&&!applyQr(r.data)) $('scanMsg').textContent='To nie jest kod z programu AS GAST.'; },250);
  }catch(e){ $('scanMsg').textContent=e.message==='perm'?'Program nie ma dostępu do aparatu. Zezwól w ustawieniach telefonu albo wpisz dane ręcznie.':'Nie udało się uruchomić aparatu. Możesz wpisać dane ręcznie.'; } }
$('qrShow').onclick=showQr; $('qrMenu').onchange=showQr; $('qrClose').onclick=()=>$('qrDlg').close(); $('qrScanBtn').onclick=openScan; $('scanClose').onclick=stopScan; $('scanManual').onclick=()=>{stopScan();openSettings();};
$('cfgPick').onclick=()=>{ const id=String(++__id); __pend[id]=t=>{ if(t) $('cfgFolder').value=t; }; AndroidApp.pickFolder(id); };
$('dlgForm').addEventListener('submit',async e=>{ if(e.submitter&&e.submitter.value==='cancel') return;
  cfg.bridgeUrl=$('cfgUrl').value.trim(); cfg.key=$('cfgKey').value.trim(); cfg.folder=$('cfgFolder').value.trim();
  await api('/api/config',cfg); try{await loadList();}catch(er){showEmpty(er.message);status(er.message,true);} });
$('settings').onclick=openSettings; $('navMenu').onclick=()=>document.body.classList.toggle('drawer'); $('sheet').onchange=load; $('reload').onclick=load; $('make').onclick=makePdf;
const num=(id,key,lo,hi)=>{$(id).onchange=e=>{cfg[key]=Math.min(hi,Math.max(lo,+e.target.value||lo));e.target.value=cfg[key];saveCfgSoon();if(S){if(autoFit)fitZoom();render();}};};
num('margin','margin',0,30); num('fontSize','fontSize',9,32);
$('paper').onchange=e=>{cfg.paper=e.target.value;saveCfgSoon();if(S){if(autoFit)fitZoom();render();}};
$('look').onchange=e=>{cfg.look=e.target.value;saveCfgSoon();if(S)render();};
$('byDays').onclick=()=>S&&commit(()=>{breaks=breaksByDays();});
$('byBoxes').onclick=()=>S&&commit(()=>{breaks=breaksByBoxes();});
$('undo').onclick=undo;
document.querySelectorAll('.presets button').forEach(b=>b.onclick=()=>preset(b.dataset.p));
$('zoom').oninput=e=>{zoom=e.target.value/100;autoFit=false;if(S)render();};
$('fit').onclick=()=>{autoFit=true;fitZoom();render();};
function setZoom(z){ zoom=Math.min(3,Math.max(.1,Math.round(z*100)/100)); autoFit=false; if(S) render(); }
$('zMinus').onclick=()=>setZoom(zoom/1.15); $('zPlus').onclick=()=>setZoom(zoom*1.15);
function fitAllZoom(){ const {pw,ph,mp}=metrics(), n=$('grid').querySelectorAll('.paper').length||1, W=$('desk').clientWidth-30, H=$('desk').clientHeight-30, pW=pw+2*mp, pH=ph+2*mp, g=26;
  for(let z=1.5;z>.05;z-=.01){ const cols=Math.max(1,Math.floor((W+g*z)/((pW+g)*z))), rows=Math.ceil(n/cols); if(rows*(pH+g)*z<=H) return z; } return .05; }
$('zAll').onclick=()=>{ if(!S) return; if(!cfg.pview){ cfg.pview=true; saveCfgSoon(); drawPv(); render(); } setZoom(fitAllZoom()); $('desk').scrollTop=0; };
function drawPv(){ const b=$('pview'); b.classList.toggle('on',!!cfg.pview); b.setAttribute('aria-pressed',String(!!cfg.pview)); $('fitPage').checked=cfg.fitPage!==false; }
$('pview').onclick=()=>{ cfg.pview=!cfg.pview; saveCfgSoon(); drawPv(); if(S){ if(cfg.pview) zoom=fitAllZoom(); else { autoFit=true; fitZoom(); } render(); } };
$('fitPage').onchange=e=>{ cfg.fitPage=e.target.checked; saveCfgSoon(); if(S) render(); };
setTimeout(drawPv,0);
$('focusClose').onclick=()=>setFocus(null);
let rz=0; window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(S&&autoFit){fitZoom();render();}},150);});
document.addEventListener('keydown',e=>{ if(e.ctrlKey&&e.key.toLowerCase()==='z'&&!e.target.matches('input')){e.preventDefault();undo();} });
$('grid').addEventListener('dblclick',e=>{ const el=e.target.closest('[data-r]'); if(!el||!S||focus) return; const r=+el.dataset.r; if(active()[0]===r||breaks.has(r)) return; commit(()=>breaks.add(r)); });
async function checkUpdate(){ try{ const u=await api('/api/update'); const b=$('upd'); b.hidden=!u.nowy; if(u.nowy) b.querySelector('span').textContent='Nowa wersja: build '+u.nowy; }catch(e){} }
$('updGo').onclick=async()=>{ const b=$('updGo'); b.disabled=true; b.textContent='Instaluję…';
  try{ const d=await api('/api/update',{}); if(!d.ok) throw new Error(d.blad); status('Zainstalowano build '+d.build+'. Program uruchamia się ponownie.'); setTimeout(()=>window.close(),700); }
  catch(e){ status(e.message,true); b.disabled=false; b.textContent='Zainstaluj'; } };
window.addEventListener('load',async()=>{
  try{ if(!window.AndroidApp&&!window.WEBAPP) new EventSource('/api/live?t='+T);}catch(e){}
  await syncInit();
  const c=await api('/api/config'); cfg=c.config; cfg.layouts=cfg.layouts||{}; if(window.MINI&&cfg.menuEd) document.documentElement.classList.add('mini-menu');
  const nm=(window.MINI?'AS Kolorowanka':'AS GAST 2.0')+', build '+c.build; document.title=nm; $('brandSub').textContent=nm; checkUpdate(); setInterval(checkUpdate,30000);
  $('paper').value=cfg.paper; $('margin').value=cfg.margin; $('fontSize').value=cfg.fontSize; $('look').value=cfg.look;
  if(!cfg.bridgeUrl||!cfg.key){showEmpty(window.MINI?'Otwórz ⚙ i wpisz adres mostu i klucz (albo zeskanuj kod z programu).':window.AndroidApp?'Zeskanuj kod z komputera, aby połączyć aplikację z arkuszem.':'Wpisz adres mostu i klucz w ustawieniach, aby pobrać arkusze.'); if(window.AndroidApp) openScan(); else openSettings(); return;}
  try{await loadList();}catch(e){console.error(e);showEmpty(e.message);status(e.message,true);}
});

/* Szczypanie palcami: powiększanie kolorowanki (telefon, ekran dotykowy) */
(()=>{ const d=$('desk'), P=new Map(); let st=null;
  const dist=()=>{ const [a,b]=[...P.values()]; return Math.hypot(a.x-b.x,a.y-b.y); }, mid=()=>{ const [a,b]=[...P.values()]; return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}; };
  d.addEventListener('pointerdown',e=>{ if(e.pointerType!=='touch') return; P.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(P.size===2&&S){ const r=d.getBoundingClientRect(), m=mid(); st={z:zoom,d:dist(),cx:(d.scrollLeft+m.x-r.left)/zoom,cy:(d.scrollTop+m.y-r.top)/zoom}; } });
  d.addEventListener('pointermove',e=>{ if(!P.has(e.pointerId)) return; P.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(!st||P.size!==2) return;
    e.preventDefault(); zoom=Math.min(3,Math.max(.2,st.z*dist()/st.d)); autoFit=false; $('grid').style.zoom=zoom; $('zoom').value=Math.round(zoom*100);
    const r=d.getBoundingClientRect(), m=mid(); d.scrollLeft=st.cx*zoom-(m.x-r.left); d.scrollTop=st.cy*zoom-(m.y-r.top); },{passive:false});
  const end=e=>{ P.delete(e.pointerId); if(st&&P.size<2){ st=null; if(S) render(); } };
  d.addEventListener('pointerup',end); d.addEventListener('pointercancel',end);
})();

$('keyEye').onclick=()=>{ const k=$('cfgKey'); k.type=k.type==='password'?'text':'password'; };
$('keyCopy').onclick=async()=>{ const t=`Adres mostu: ${$('cfgUrl').value.trim()}\nKlucz mostu: ${$('cfgKey').value.trim()}`; try{ await navigator.clipboard.writeText(t); status('Skopiowano adres i klucz mostu. Nie wysyłaj ich obcym osobom.'); }catch(e){ const k=$('cfgKey'); k.type='text'; k.select(); status('Zaznaczyłem klucz – skopiuj Ctrl+C.'); } };
