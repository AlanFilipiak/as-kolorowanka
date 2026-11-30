'use strict';
/* Widok Sala: oś czasu + plan stołów */
const CZAS_ZIELONY = 30, CZAS_ZOLTY = 45, KROK = 5;
const R = { on:false, day:0, time:720, sel:null, picks:new Set(), ev:[], seats:[], from:360, to:1320, moved:false, mouse:null };
function setPick(id){ R.sel=id; R.picks=new Set(id?[id]:[]); }
const hhmm = m => String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');

const KSZTALT=[[0,0],[980,0],[980,850],[1920,850],[1920,2000],[0,2000]];
const ZNACZNIKI=[[370,0,570,0],[980,180,980,440],[1920,1070,1920,1310],[410,2000,740,2000]];
function inPoly(x,y,o){ let c=false; for(let i=0,j=o.length-1;i<o.length;j=i++){ const [xi,yi]=o[i],[xj,yj]=o[j]; if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi) c=!c; } return c; }
function polys(h){ const r=h||room(); return [{o:r.outline,m:(r.marks=r.marks||[]),e:null},...(r.extras||[]).map(e=>({o:e.outline,m:(e.marks=e.marks||[]),e}))]; }
function zones(h){ const r=h||room(); r.zones=r.zones||[]; return r.zones; }
function segDist(x,y,a,b){ const dx=b[0]-a[0], dy=b[1]-a[1], L=dx*dx+dy*dy, t=L?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/L)):0; return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy); }
function inZone(x,y,h){ return zones(h).some(z=>z.type==='path'||z.type==='wall'?z.outline.some((p,i)=>i&&segDist(x,y,z.outline[i-1],p)<=z.w/2):inPoly(x,y,z.outline)); }
function inArea(x,y,h){ return polys(h).some(p=>inPoly(x,y,p.o))&&!inZone(x,y,h); }
function bounds(h){ const o=polys(h).flatMap(p=>p.o), xs=o.map(p=>p[0]), ys=o.map(p=>p[1]); return {x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}; }
function freeSpot(skip,hall){ const r=hall||room(),b=bounds(r);
  for(let y=b.y0+170;y<b.y1;y+=320) for(let x=b.x0+190;x<b.x1;x+=380){ if(![[-175,-135],[175,-135],[-175,135],[175,135]].every(d=>inArea(x+d[0],y+d[1],r))) continue; if(r.tables.some(t=>t!==skip&&Math.abs(t.x-x)<300&&Math.abs(t.y-y)<260)) continue; return [x,y]; }
  return [b.x0+190,b.y0+170]; }
const KSZTALTY={ prostokat:[[0,0],[2000,0],[2000,1200],[0,1200]], L:KSZTALT, T:[[0,0],[2000,0],[2000,600],[1300,600],[1300,1500],[700,1500],[700,600],[0,600]], U:[[0,0],[600,0],[600,900],[1400,900],[1400,0],[2000,0],[2000,1500],[0,1500]], Z:[[0,0],[1200,0],[1200,500],[2000,500],[2000,1200],[800,1200],[800,700],[0,700]] };
function halls(){
  if(!cfg.room) cfg.room={halls:[]};
  if(cfg.room.outline||(cfg.room.tables&&!cfg.room.halls)){ const o=cfg.room; cfg.room={halls:[{...o,id:'h1',name:'Restauracja'}],active:'h1'}; }
  const H=cfg.room; if(!H.halls) H.halls=[];
  if(!H.halls.length) H.halls.push({id:'h1',name:'Restauracja',outline:KSZTALT.map(p=>[...p]),marks:ZNACZNIKI.map(m=>[...m]),tables:[],nextNo:1,ksztalt:2,v3:1});
  return H;
}
function room(){
  const H=halls(); let r=H.halls.find(x=>x.id===H.active)||H.halls[0]; H.active=r.id;
  if(!r.ksztalt){ r.outline=KSZTALT.map(p=>[...p]); r.marks=ZNACZNIKI.map(m=>[...m]); r.ksztalt=2;
    r.tables.forEach(t=>{ if(!inPoly(t.x,t.y,r.outline)){ const p=freeSpot(t,r); t.x=p[0]; t.y=p[1]; } }); }
  if(!r.v3){ r.v3=1; r.tables.forEach(t=>{ if(t.type==='o'&&!t.d) t.d=Math.round(Math.max(55,t.seats*62/(2*Math.PI))*2/10)*10; if(t.type==='p'&&!t.w){ t.w=Math.max(120,Math.ceil(t.seats/2)*66); t.h=84; } }); }
  return r;
}
const CHAIR=48, OFF=27;
function geom(t){
  if(t.type==='c') return {ch:[{x:0,y:0,a:0}]};
  if(t.type==='x') return {w:t.w,h:t.h,ch:[]};
  const s=Math.max(0,t.seats), ch=[];
  if(t.type==='o'){ const r=t.d/2, over=s*CHAIR>2*Math.PI*(r+OFF); for(let i=0;i<s;i++){const a=i/s*2*Math.PI-Math.PI/2; ch.push({x:Math.cos(a)*(r+OFF),y:Math.sin(a)*(r+OFF),a:a*180/Math.PI+90});} return {r,ch,over}; }
  const capL=Math.max(1,Math.floor(t.w/CHAIR)), capS=Math.floor(t.h/CHAIR), bl=JOIN.get(t)||{}, cap={t:capL,b:capL,r:bl.r?0:capS,l:bl.l?0:capS}, total=cap.t+cap.b+cap.r+cap.l, joined=bl.r||bl.l;
  const seats=joined?Math.min(s,total):s, n={t:0,b:0,r:0,l:0}, pick=g=>{ const o=g.filter(x=>n[x]<cap[x]); return o.length?o.reduce((a,b)=>n[b]<n[a]?b:a):null; };
  const ends=t.szczyt==='l'?['l','r']:['r','l']; for(let i=0;i<seats;i++){ const k=pick(['t','b'])||pick(ends)||(n.t<=n.b?'t':'b'); n[k]++; }
  const over=!joined&&s>total, x=(c,L,fn)=>{for(let i=0;i<c;i++)ch.push(fn(-L/2+(i+.5)*L/c));};
  x(n.t,t.w,v=>({x:v,y:-t.h/2-OFF,a:0})); x(n.r,t.h,v=>({x:t.w/2+OFF,y:v,a:90})); x(n.b,t.w,v=>({x:v,y:t.h/2+OFF,a:180})); x(n.l,t.h,v=>({x:-t.w/2-OFF,y:v,a:270}));
  return {w:t.w,h:t.h,ch,over,lost:s-seats};
}
/* Łączenie stołów krótszymi bokami */
let JOIN=new WeakMap(), SEAMS=[];
const SKLEJ=45, STYK=6;
function endsOf(t){ const a=(t.rot||0)*Math.PI/180, c=Math.cos(a), s=Math.sin(a); return [{side:'r',x:t.x+c*t.w/2,y:t.y+s*t.w/2},{side:'l',x:t.x-c*t.w/2,y:t.y-s*t.w/2}]; }
const parallel=(a,b)=>((((a.rot||0)-(b.rot||0))%180)+180)%180===0;
function computeJoins(){ JOIN=new WeakMap(); SEAMS=[]; const p=room().tables.filter(t=>t.type==='p');
  for(let i=0;i<p.length;i++) for(let j=i+1;j<p.length;j++){ const a=p[i], b=p[j]; if(!parallel(a,b)) continue;
    endsOf(a).forEach(e=>endsOf(b).forEach(f=>{ if(Math.hypot(e.x-f.x,e.y-f.y)>STYK) return; const ma=JOIN.get(a)||{}, mb=JOIN.get(b)||{}; ma[e.side]=1; mb[f.side]=1; JOIN.set(a,ma); JOIN.set(b,mb);
      const ang=(a.rot||0)*Math.PI/180, h=Math.min(a.h,b.h)/2; SEAMS.push([e.x-Math.sin(ang)*h,e.y+Math.cos(ang)*h,e.x+Math.sin(ang)*h,e.y-Math.cos(ang)*h]); })); }
}
const jk=t=>t.type==='p'?'p':t.type==='x'&&!t.round&&!(Array.isArray(t.poly)&&t.poly.length>2)&&(isSzwed(t)||t.rola)?'s':null;
function findSnap(items,dx,dy){ let best=null; const moved=new Set(items.map(i=>i.t)), others=room().tables.filter(t=>jk(t)&&!moved.has(t));
  items.forEach(i=>{ const k=jk(i.t); if(!k) return; const g={...i.t,x:i.ox+dx,y:i.oy+dy}; others.forEach(u=>{ if(jk(u)!==k||!parallel(g,u)) return; endsOf(g).forEach(e=>endsOf(u).forEach(f=>{ const d=Math.hypot(e.x-f.x,e.y-f.y); if(d<=SKLEJ&&(!best||d<best.d)) best={d,sx:f.x-e.x,sy:f.y-e.y,a:i.t.id,b:u.id}; })); }); });
  return best; }
const m2 = cm => (cm/100).toFixed(2).replace('.',',');
function walls(){ const out=[]; polys().forEach(P=>P.o.forEach((p,k)=>{ const q=P.o[(k+1)%P.o.length]; out.push({i:out.length,a:p,b:q,len:Math.hypot(q[0]-p[0],q[1]-p[1]),h:p[1]===q[1],poly:P,k}); })); return out; }
function setWall(i,cm){ const r=room(), w=walls()[i], ax=w.h?0:1, hi=Math.max(w.a[ax],w.b[ax]), lo=Math.min(w.a[ax],w.b[ax]), key=ax?'y':'x', P=w.poly;
  const others=P.o.map(p=>p[ax]), target=Math.max(50,cm), d=Math.round(target-w.len);
  if(P.e&&P.e.ax===ax&&P.e.sign<0){ const above=Math.min(hi,...others.filter(v=>v>lo)), mv=d<0?Math.max(d,lo+50-above):d;
    P.o.forEach(p=>{if(p[ax]<=lo)p[ax]-=mv;}); P.m.forEach(m=>{[0,2].forEach(k=>{if(m[k+ax]<=lo)m[k+ax]-=mv;});}); }
  else { const below=Math.max(lo,...others.filter(v=>v<hi)), mv=d<0?Math.max(d,below+50-hi):d;
    if(P.e){ P.o.forEach(p=>{if(p[ax]>=hi)p[ax]+=mv;}); P.m.forEach(m=>{[0,2].forEach(k=>{if(m[k+ax]>=hi)m[k+ax]+=mv;});}); }
    else { polys().forEach(Q=>{ Q.o.forEach(p=>{if(p[ax]>=hi)p[ax]+=mv;}); Q.m.forEach(m=>{[0,2].forEach(k=>{if(m[k+ax]>=hi)m[k+ax]+=mv;});}); }); zones().forEach(z=>z.outline.forEach(p=>{if(p[ax]>=hi)p[ax]+=mv;})); r.tables.forEach(t=>{if(t[key]>=hi)t[key]+=mv;}); } }
  r.tables.forEach(t=>{ if(!inArea(t.x,t.y)){ const s=freeSpot(t); t.x=s[0]; t.y=s[1]; } }); changed(); }
function dayEvents(){
  if(!S) return [];
  const out=[];
  S.printed.forEach(r=>{ if(blockOf(r)!==R.day||kind(r)!=='ent') return; const w=S.wiersze[r], m=cell(w,2).match(/^(\d{1,2}):(\d{2})/); if(!m) return;
    const n=(cell(w,4).match(/\d+/g)||[]).reduce((a,x)=>a+ +x,0); if(!n) return;
    const g=S.groups.get(norm(w.v[1]));
    const parts=(cell(w,4).match(/\d+/g)||[]).map(Number);
    out.push({r,name:cell(w,1),t:+m[1]*60+ +m[2],n,kids:parts[0]||0,adults:parts.slice(1).reduce((a,x)=>a+x,0),kidsOnK:0,adultsOff:0,adultsMissing:0,meal:mealOf(r),place:cell(w,3),inRoom:norm(cell(w,3))===norm(room().name),color:g?g.color:'#e8edf2',seats:[],missing:0,overlap:0});
  });
  return out.sort((a,b)=>a.t-b.t||a.r-b.r);
}
function simulate(){
  computeJoins();
  const tabs=[...room().tables].sort((a,b)=>a.no-b.no);
  R.seats=[]; tabs.forEach(t=>geom(t).ch.forEach((c,i)=>R.seats.push({t,i,occ:[],k:!!t.k,moved:new Set()})));
  R.ev=dayEvents();
  R.ev.filter(e=>e.inRoom).forEach(e=>{
    const clean=s=>s.occ.every(o=>o.t+CZAS_ZOLTY<=e.t), soft=s=>s.occ.every(o=>o.t+CZAS_ZIELONY<=e.t)&&!clean(s);
    const key=norm(e.name), mine=s=>s.t.only&&s.t.only.includes(key), allowed=s=>!s.t.only||!s.t.only.length||s.t.only.includes(key);
    const pick=(list,want)=>{ if(want<=0) return []; const pref=list.filter(clean), byT=new Map(); pref.forEach(s=>{const a=byT.get(s.t)||[];a.push(s);byT.set(s.t,a);});
      const fit=[...byT.values()].filter(a=>a.length>=want).sort((a,b)=>a.length-b.length)[0];
      let got=fit?fit.slice(0,want):pref.slice(0,want);
      if(got.length<want){ const ex=list.filter(s=>soft(s)&&!got.includes(s)).slice(0,want-got.length); e.overlap+=ex.length; got=got.concat(ex); } return got; };
    const take=(want,okSeat,moved)=>{ if(want<=0) return []; const list=R.seats.filter(s=>okSeat(s)&&allowed(s));
      let got=pick(list.filter(mine),want); if(got.length<want) got=got.concat(pick(list.filter(s=>!mine(s)),want-got.length));
      got.forEach(s=>{ s.occ.push(e); if(moved) s.moved.add(e); }); e.seats=e.seats.concat(got); return got; };
    const c1=take(e.kids,s=>!s.k&&(clean(s)||soft(s)),false);
    const c2=take(e.kids-c1.length,s=>s.k&&(clean(s)||soft(s)),true);
    e.kidsOnK=c2.length; e.missing=e.kids-c1.length-c2.length;
    const a1=take(e.adults,s=>s.k&&(clean(s)||soft(s)),false);
    const a2=take(e.adults-a1.length,s=>!s.k&&(clean(s)||soft(s)),true);
    e.adultsOff=a2.length; e.adultsMissing=e.adults-a1.length-a2.length;
  });
}
function seatState(s,t){
  const now=s.occ.find(o=>t>=o.t&&t<o.t+CZAS_ZIELONY), old=s.occ.find(o=>t>=o.t+CZAS_ZIELONY&&t<o.t+CZAS_ZOLTY);
  if(now&&old) return {c:'y',e:now,old,mv:s.moved.has(now)};
  if(now) return {c:'g',e:now,mv:s.moved.has(now)};
  return {c:'f'};
}
function stats(t){ let g=0,y=0,fr=0; R.seats.forEach(s=>{const c=seatState(s,t).c; if(s.k) return; if(c==='g')g++; else if(c==='y')y++; else fr++;});
  const miss=R.ev.filter(e=>e.inRoom&&t>=e.t&&t<e.t+CZAS_ZIELONY).reduce((a,e)=>a+e.missing,0);
  return {g,y,miss,free:fr}; }

function roomRange(){ const ev=R.ev.filter(e=>e.inRoom);
  if(ev.length){ R.from=Math.floor((ev[0].t-15)/KROK)*KROK; R.to=Math.ceil((ev[ev.length-1].t+CZAS_ZOLTY+15)/KROK)*KROK; } else { R.from=360; R.to=1320; }
  const sl=$('rTime'); sl.min=R.from; sl.max=R.to; sl.step=1; R.time=Math.min(R.to,Math.max(R.from,R.time)); sl.value=R.time; }

function drawChart(){
  const n=(R.to-R.from)/KROK, cap=R.seats.filter(s=>!s.k).length, st=[]; let max=Math.max(cap,1);
  for(let i=0;i<=n;i++){ const s=stats(R.from+i*KROK); st.push(s); max=Math.max(max,s.g+s.y+s.miss); }
  const W=1000,H=70,bw=W/(n+1),yy=v=>H-v/max*(H-4); let h='';
  st.forEach((s,i)=>{ let y=H; [['g','#28bd7d'],['y','#f2b84b'],['miss','#ef5a5a']].forEach(([k,c])=>{ if(!s[k])return; const h2=s[k]/max*(H-4); y-=h2; h+=`<rect x="${(i*bw).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw*.86).toFixed(1)}" height="${h2.toFixed(1)}" fill="${c}"/>`; }); });
  if(cap) h+=`<line x1="0" x2="${W}" y1="${yy(cap)}" y2="${yy(cap)}" stroke="#e8eef8" stroke-dasharray="6 5" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
  for(let m=Math.ceil(R.from/15)*15;m<=R.to;m+=15){ const x=(m-R.from)/KROK*bw+bw*.43; h+=`<line x1="${x}" x2="${x}" y1="${m%60?H-6:0}" y2="${H}" stroke="${m%60?'#5d6f8f':'#3a4b6e'}" stroke-width="1" vector-effect="non-scaling-stroke"/>`; }
  const x=(R.time-R.from)/KROK*bw+bw*.43;
  h+=`<line x1="${x}" x2="${x}" y1="0" y2="${H}" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`;
  let t=''; const sp=(R.to-R.from)>480?120:60; for(let m=Math.ceil(R.from/sp)*sp;m<=R.to;m+=sp){ const p=((m-R.from)/KROK*bw+bw*.43)/W*100; t+=`<span style="left:${p}%">${hhmm(m)}</span>`; }
  for(let m=Math.ceil(R.from/30)*30;m<=R.to;m+=30){ if(m%sp===0) continue; const p=((m-R.from)/KROK*bw+bw*.43)/W*100; t+=`<i style="left:${p}%">${hhmm(m)}</i>`; }
  $('rTicks').innerHTML=t;
  $('rChart').setAttribute('viewBox',`0 0 ${W} ${H}`); $('rChart').innerHTML=h;
}
function fitView(){ const b=bounds(), pad=170; return {x:b.x0-pad,y:b.y0-pad,w:b.x1-b.x0+2*pad,h:b.y1-b.y0+2*pad}; }
function drawZoom(){ const F=fitView(), V=R.view||F; $('rZoomV').textContent=Math.round(F.w/V.w*100)+'%'; }
function zoomBy(f,cx,cy){ if(R.draw&&R.draw.mode!=='zone') return; const F=fitView(), V=R.view||F, w=Math.max(F.w/10,Math.min(F.w*4,V.w/f)), k=w/V.w, h=V.h*k, px=cx===undefined?V.x+V.w/2:cx, py=cy===undefined?V.y+V.h/2:cy; R.view=(Math.abs(w-F.w)<.5)?null:{x:px-(px-V.x)*k,y:py-(py-V.y)*k,w,h}; const v=R.view||F; $('rPlan').setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`); drawZoom(); }
function panBy(dx,dy){ const F=fitView(), V=R.view||F; R.view={x:V.x+dx,y:V.y+dy,w:V.w,h:V.h}; $('rPlan').setAttribute('viewBox',`${R.view.x} ${R.view.y} ${R.view.w} ${R.view.h}`); }
function drawPlan(){
  if(R.draw&&R.draw.mode!=='zone'){ drawSketch(); return; }
  const P0=polys(), F=fitView(), svg=$('rPlan'), V=R.view||F; svg.setAttribute('viewBox',`${V.x} ${V.y} ${V.w} ${V.h}`); drawZoom();
  let h='<defs><pattern id="kratka" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="40" height="40" fill="#f6e7c9"/><line x1="0" y1="0" x2="0" y2="40" stroke="#d9a54b" stroke-width="12"/></pattern><pattern id="siatka" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#dfe5ea" stroke-width="1.5"/></pattern></defs>';
  P0.forEach(Q=>{ const pts=Q.o.map(p=>p.join(',')).join(' '); h+=`<polygon class="floor" points="${pts}"/><polygon points="${pts}" fill="url(#siatka)"/>`; if(Q.e){ const xs=Q.o.map(p=>p[0]), ys=Q.o.map(p=>p[1]); h+=`<text class="rn" x="${(Math.min(...xs)+Math.max(...xs))/2}" y="${(Math.min(...ys)+Math.max(...ys))/2}">${esc(Q.e.name||'')}</text>`; } });
  zones().forEach(z=>{ if(z.type==='wall'){ const pts=z.outline.map(p=>p.join(',')).join(' '); let dh='';
      (z.doors||[]).forEach(d=>{ const a=z.outline[d.s], b=z.outline[d.s+1]; if(!a||!b) return; const L=Math.hypot(b[0]-a[0],b[1]-a[1]); if(!L) return; const ux=(b[0]-a[0])/L, uy=(b[1]-a[1])/L, c=d.t*L, w=Math.min(d.w,L), p0=[a[0]+ux*(c-w/2),a[1]+uy*(c-w/2)], p1=[a[0]+ux*(c+w/2),a[1]+uy*(c+w/2)], nx=-uy*(d.f?-1:1), ny=ux*(d.f?-1:1), q=[p0[0]+nx*w,p0[1]+ny*w];
        dh+=`<line class="wgap" x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}"/>`; const k=d.k||'L';
        if(k==='przejscie'){ const t1=8; dh+=`<line class="wleaf" x1="${p0[0]-nx*t1*2}" y1="${p0[1]-ny*t1*2}" x2="${p0[0]+nx*t1*2}" y2="${p0[1]+ny*t1*2}"/><line class="wleaf" x1="${p1[0]-nx*t1*2}" y1="${p1[1]-ny*t1*2}" x2="${p1[0]+nx*t1*2}" y2="${p1[1]+ny*t1*2}"/>`; return; }
        const leaf=(h0,h1,len,sw)=>{ const q2=[h0[0]+nx*len,h0[1]+ny*len], e=[h0[0]+(h1[0]-h0[0])*len/w,h0[1]+(h1[1]-h0[1])*len/w]; return `<line class="wleaf" x1="${h0[0]}" y1="${h0[1]}" x2="${q2[0]}" y2="${q2[1]}"/><path class="warc" d="M${q2[0]},${q2[1]} A${len},${len} 0 0 ${sw} ${e[0]},${e[1]}"/>`; };
        if(k==='dwu') dh+=leaf(p0,p1,w/2,d.f?0:1)+leaf(p1,p0,w/2,d.f?1:0); else if(k==='P') dh+=leaf(p1,p0,w,d.f?1:0); else dh+=leaf(p0,p1,w,d.f?0:1); });
      const m=z.outline[Math.floor((z.outline.length-1)/2)], n=z.outline[Math.floor((z.outline.length-1)/2)+1]||m;
      h+=`<g class="zone wallz${R.zoneSel===z.id?' sel':''}" data-z="${z.id}"><polyline class="wh" points="${pts}"/><polyline class="wl" points="${pts}"/>${dh}<text x="${(m[0]+n[0])/2}" y="${(m[1]+n[1])/2-18}">${esc(z.name)}</text></g>`; return; }
    if(z.type==='path'){ const pts=z.outline.map(p=>p.join(',')).join(' '), k=Math.floor((z.outline.length-1)/2), m=z.outline[k], n=z.outline[k+1]||m;
    h+=`<g class="zone path${R.zoneSel===z.id?' sel':''}" data-z="${z.id}"><polyline class="pw" points="${pts}" stroke-width="${z.w}"/><polyline class="pc" points="${pts}"/><text x="${(m[0]+n[0])/2}" y="${(m[1]+n[1])/2+14}">${esc(z.name)} ${m2(z.w)} m</text></g>`; return; }
    const pts=z.outline.map(p=>p.join(',')).join(' '), xs=z.outline.map(p=>p[0]), ys=z.outline.map(p=>p[1]); let A=0; z.outline.forEach((p,i)=>{const q=z.outline[(i+1)%z.outline.length]; A+=p[0]*q[1]-q[0]*p[1];});
    h+=`<g class="zone${R.zoneSel===z.id?' sel':''}" data-z="${z.id}"><polygon points="${pts}"/><text x="${(Math.min(...xs)+Math.max(...xs))/2}" y="${(Math.min(...ys)+Math.max(...ys))/2+14}">${esc(z.name)} ${(Math.abs(A)/2/1e4).toFixed(1).replace('.',',')} m²</text></g>`; });
  const seatsOf=new Map(); R.seats.forEach(s=>{const a=seatsOf.get(s.t)||[];a.push(s);seatsOf.set(s.t,a);});
  const HIT=hitInfo();
  room().tables.forEach(t=>{ const g=geom(t), ss=seatsOf.get(t)||[], states=ss.map(s=>seatState(s,R.time)), first=states.find(s=>s.e);
    const names=[...new Set(states.filter(s=>s.e).map(s=>s.e.name))], fill=first?first.e.color:'#fff';
    h+=`<g class="tb${R.picks.has(t.id)?' sel':''}${HIT.ids.has(t.id)?' hit':''}${t.k?' isk':''}${t.koktajl?' kt':''}" data-id="${t.id}" transform="translate(${t.x} ${t.y}) rotate(${t.rot||0})">`; { const bx=itemBox(t), bw=bx.x1-bx.x0, bh=bx.y1-bx.y0, mn=(R.view||fitView()).w/28; if(bw<mn||bh<mn){ const W2=Math.max(bw,mn)/2, H2=Math.max(bh,mn)/2; h+=`<rect class="hitpad" x="${-W2}" y="${-H2}" width="${W2*2}" height="${H2*2}" rx="${Math.min(W2,H2)/3}"/>`; } }
    g.ch.forEach((c,i)=>{ const st=states[i]||{c:'f'}, tip=st.e?`${st.e.name}, ${hhmm(st.e.t)}${st.old?', nachodzi na: '+st.old.name:''}`:'Wolne krzesło';
      h+=`<rect class="ch ${st.c}${st.mv?' mv':''}" x="-20" y="-20" width="40" height="40" rx="11" transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.a.toFixed(0)})"><title>${esc(tip)}</title></rect>`; });
    if(t.type==='o') h+=`<circle class="top" r="${g.r}" fill="${fill}"/>`;
    else if(t.type==='p') h+=`<rect class="top" x="${-g.w/2}" y="${-g.h/2}" width="${g.w}" height="${g.h}" rx="10" fill="${fill}"/>`;
    else if(t.type==='x') h+=(t.opis?`<title>${esc((t.label||'')+': '+t.opis)}</title>`:'')+(Array.isArray(t.poly)&&t.poly.length>2?`<polygon class="top obj" points="${t.poly.map(p=>p.join(',')).join(' ')}"/>`:(t.round?`<ellipse class="top obj${t.rola?' rola':''}" rx="${g.w/2}" ry="${g.h/2}"/>`:`<rect class="top obj${t.rola?' rola':''}" x="${-g.w/2}" y="${-g.h/2}" width="${g.w}" height="${g.h}" rx="8"/>`));
    if(t.type==='x') h+=`<g transform="rotate(${-(t.rot||0)})"><text class="gn" y="6">${esc(t.label||'')}</text></g>`;
    else if(t.type!=='c'&&(t.rola||t.opis||!(!names.length&&!t.k&&groupOf2(t).every(x=>!geom(x).ch.length)))) h+=`<g transform="rotate(${-(t.rot||0)})">${!names.length&&!t.k&&groupOf2(t).every(x=>!geom(x).ch.length)?'':`<text class="no" y="${names.length?-4:11}">${t.k?'K':''}${t.no}</text>`}${t.rola&&!names.length?`<text class="gn rl" y="${t.rola==='pusty'?8:28}">${esc(t.rola==='kadra'?'Kadra':t.rola==='pusty'?'Rezerwa':((ROLES().find(x=>x[0]===t.rola)||[])[2]||''))}</text>`:''}${t.opis?'<text class="gn" y="-26">📝</text>':''}${names.length?`<text class="gn" y="24">${esc(names.length>1?names.length+' grupy':names[0].slice(0,Math.max(8,Math.floor((g.w||g.r*2)/15))))}</text>`:''}</g>`;
    if(t.only&&t.only.length){ const gs=t.only.map(k=>S&&S.groups.get(k)).filter(Boolean), bw=(g.w||g.r*2)/2, bh=(g.h||g.r*2)/2;
      h+=`<g class="asg" transform="rotate(${-(t.rot||0)})"><title>${esc('Tylko dla: '+gs.map(x=>x.name).join(', '))}</title>${gs.slice(0,4).map((x,i)=>`<circle cx="${-Math.min(bw,bh*1.6)+16+i*26}" cy="${-Math.min(bh,bw)+16}" r="11" fill="${x.color}"/>`).join('')}${gs.length?'':`<circle cx="${-bw+16}" cy="${-bh+16}" r="11" fill="#fff"/>`}</g>`; }
    h+='</g>'; });
  h+=`<g id="hitg">${HIT.walls.map(e=>`<line class="hitw" x1="${e[0][0]}" y1="${e[0][1]}" x2="${e[1][0]}" y2="${e[1][1]}"/>`).join('')}</g>`;
  walls().forEach(w=>{ const ax=w.h?0:1, lo=Math.min(w.a[ax],w.b[ax]); doorsOn(w).forEach(m=>{ const a=Math.min(m[ax],m[2+ax]), W=Math.abs(m[2+ax]-m[ax]), cx=(m[0]+m[2])/2, cy=(m[1]+m[3])/2, nx=w.h?0:1, ny=w.h?1:0, s=inPoly(cx+nx*20,cy+ny*20,w.poly.o)?1:-1;
    const k=m[4]||0; if(k){ const P0=w.h?[Math.min(m[0],m[2]),m[1]]:[m[0],Math.min(m[1],m[3])], P1=w.h?[Math.max(m[0],m[2]),m[1]]:[m[0],Math.max(m[1],m[3])], N=[nx*s*(m[5]?-1:1),ny*s*(m[5]?-1:1)]; h+=doorSym(P0,P1,N,k,w.i); }
    h+=`<line class="mark${k?' mk'+k:''}" data-w="${w.i}" x1="${m[0]}" y1="${m[1]}" x2="${m[2]}" y2="${m[3]}"/><text class="dl" x="${cx+nx*s*(w.h?0:150)}" y="${cy+ny*s*48+(w.h?10:10)}">${m2(a-lo)} + ${m2(W)}</text>`; }); });
  walls().forEach(w=>{ if(w.poly.e&&w.k===0) return; const nx=w.h?0:1, ny=w.h?1:0, D=75, f=[.5,.2,.8,.35,.65].map(t=>{ const mx=w.a[0]+(w.b[0]-w.a[0])*t, my=w.a[1]+(w.b[1]-w.a[1])*t, sg=inPoly(mx+nx*20,my+ny*20,w.poly.o)?-1:1; return [mx+nx*D*sg,my+ny*D*sg]; }), [lx,ly]=f.find(q=>!inArea(q[0],q[1]))||f[0];
    h+=`<g class="wl" data-w="${w.i}"><rect x="${lx-85}" y="${ly-30}" width="170" height="60" rx="16"/><text x="${lx}" y="${ly+13}">${m2(w.len)} m</text></g>`; });
  if(R.draw) h+='<g id="skg"></g>';
  h+='<g id="dimg"></g>';
  SEAMS.forEach(m=>{ h+=`<line class="seam" x1="${m[0]}" y1="${m[1]}" x2="${m[2]}" y2="${m[3]}"/>`; });
  svg.innerHTML=h; drawDims();
}
function drawSide(){
  const s=stats(R.time), t=R.time, cap=R.seats.filter(x=>!x.k).length, capK=R.seats.length-cap;
  const rr=room(), pl=+rr.plan||0, brak=pl-cap;
  $('rCap').innerHTML=`<div><b>${cap}</b><span>miejsc w sali</span></div><div class="k"><b>${capK}</b><span>stoły K (kadra)</span></div><div class="pl"><input id="rPlanN" type="number" min="0" max="5000" value="${pl||''}" placeholder="—" aria-label="Planowana liczba osób"><span>planowane osoby</span></div>${pl?`<div class="${brak>0?'r':'f'}"><b>${brak>0?'+'+brak:brak<0?Math.abs(brak):'✓'}</b><span>${brak>0?'krzeseł do dostawienia':brak<0?'krzeseł zapasu':'dokładnie tyle'}</span></div>`:''}`;
  $('rPlanN').onchange=e=>{ const v=Math.max(0,Math.min(5000,Math.round(+e.target.value)||0)); if(v) rr.plan=v; else delete rr.plan; changed(); };
  $('rNow').textContent=hhmm(t);
  $('rStats').innerHTML=`<div><b>${s.g}</b><span>zajęte</span></div><div class="y"><b>${s.y}</b><span>nachodzi</span></div><div class="f"><b>${s.free}</b><span>wolne z ${cap}</span></div><div class="r"><b>${s.miss}</b><span>bez miejsca</span></div>`;
  const ev=R.ev.filter(e=>e.inRoom), cur=ev.filter(e=>t>=e.t&&t<e.t+CZAS_ZOLTY);
  const row=(e,tail,cls='')=>`<button class="rrow ${cls}" data-t="${e.t}"><i style="background:${e.color}"></i><span>${esc(e.name)}</span><em>${tail}</em></button>`;
  let h=`<h3>Teraz na sali</h3>`+(cur.length?cur.map(e=>row(e,t<e.t+CZAS_ZIELONY?`${e.n} os., do ${hhmm(e.t+CZAS_ZIELONY)}`:'kończy, do '+hhmm(e.t+CZAS_ZOLTY))).join(''):'<p>Nikogo o tej godzinie.</p>');
  const pr=ev.filter(e=>e.missing||e.overlap||e.kidsOnK||e.adultsOff||e.adultsMissing);
  const opis=e=>[e.missing&&`brak ${e.missing} miejsc`,e.kidsOnK&&`${e.kidsOnK} dzieci na K`,e.adultsOff&&`${e.adultsOff} kadry przy zwykłym`,e.adultsMissing&&`${e.adultsMissing} kadry bez miejsca`,e.overlap&&`nachodzi ${e.overlap}`].filter(Boolean).join(', ');
  h+=`<h3>Problemy tego dnia</h3>`+(pr.length?pr.map(e=>row(e,`${hhmm(e.t)}, ${opis(e)}`,e.missing?'bad':'warn')).join(''):(ev.length&&cap?'<p>Wszyscy się mieszczą.</p>':'<p>Dodaj stoły, aby policzyć miejsca.</p>'));
  const out=R.ev.filter(e=>!e.inRoom); if(out.length) h+=`<h3>Poza salą</h3>`+out.map(e=>row(e,`${hhmm(e.t)}, ${esc(e.place)}`)).join('');
  $('rSide').innerHTML=h;
  $('rSide').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{R.time=+b.dataset.t;$('rTime').value=R.time;drawAll();});
  drawProps();
  status(`${S?S.nazwa+', ':''}${R.ev.filter(e=>e.inRoom).length} wejść tego dnia, krzeseł: ${cap}`);
}
const OPIS={p:'Stół prostokątny',o:'Stół okrągły',c:'Krzesło',x:'Przedmiot'};
function drawProps(){ if(R.zoneSel&&!R.sel&&!R.picks.size){ drawZoneProps(); return; } const t=room().tables.find(x=>x.id===R.sel), box=$('rProps'); if(!t){ if(R.picks.size>1){ box.hidden=false; box.innerHTML=`<b>Zaznaczono: ${R.picks.size}</b><button id="mCopy" class="btn">Kopiuj</button><button id="mDel" class="btn">Usuń</button>`; $('mCopy').onclick=copySel; $('mDel').onclick=delSel; } else box.hidden=true; return; } box.hidden=false;
  const f=(id,lbl,v,attr='type="number" min="1"')=>`<label>${lbl}<input id="${id}" ${attr} value="${esc(v)}"></label>`, g=geom(t); let h=`<b>${t.type==='x'?esc(t.label||OPIS.x):t.koktajl?'Stół koktajlowy':OPIS[t.type]}</b>`;
  if(t.type==='p'||t.type==='o') h+=f('pNo','Numer',t.no);
  if(t.type==='o') h+=f('pD','Średnica cm',t.d); if(t.type==='p'||t.type==='x') h+=f('pW','Szer. cm',t.w)+f('pH','Głęb. cm',t.h);
  if(t.type==='p'||t.type==='o') h+=f('pSeats','Krzesła',t.seats,'type="number" min="0" max="60"')+(t.type==='p'?`<label>Krzesło na szczycie<select id="pSz"><option value="r"${(t.szczyt||'r')==='r'?' selected':''}>z prawej ▶</option><option value="l"${t.szczyt==='l'?' selected':''}>◀ z lewej</option></select></label>`:'')+(t.koktajl?'':`<label class="pk"><input id="pK" type="checkbox"${t.k?' checked':''}>Stół K</label>`);
  if(t.type==='p'||t.type==='o') h+=`<label>Rodzaj stołu<select id="pRola"><option value="">Stół dla gości</option>${ROLES().map(r=>`<option value="${r[0]}"${t.rola===r[0]?' selected':''}>${r[1]} ${r[2]}</option>`).join('')}<option value="__new">✏️ Własne przeznaczenie…</option></select></label><label class="popis">Opis / uwagi<textarea id="pOpis" rows="2" maxlength="300" placeholder="np. przy oknie, dla seniorów…">${esc(t.opis||'')}</textarea></label>`;
  if(t.type==='x'&&t.was) h+=`<button id="pBack" class="btn">↩ Przywróć jako stół dla gości</button>`;
  if(t.type==='x'&&isSzwed(t)) h+=`<button id="pSzwed" class="primary">🍽 Ustaw szweda</button>`;
  if(t.type==='x') h+=f('pLab','Nazwa',t.label||'','type="text" maxlength="24"')+`<label class="popis">Opis<textarea id="pOpis" rows="2" maxlength="300">${esc(t.opis||'')}</textarea></label>`;
  h+=`<button id="pRot" class="btn">Obróć</button><button id="pCopy" class="btn">Powiel</button><button id="pDel" class="btn">Usuń</button>`; if(t.grp&&groupOf2(t).length>1){ const gg=groupOf2(t); h+=f('pGS',`Krzesła przy całym stole (${gg.length} stoły)`,gg.reduce((x,y)=>x+(+y.seats||0),0),'type="number" min="0" max="200"')+`<button id="pUng" class="btn">Rozgrupuj (${gg.length})</button>`; } if(t.type==='p'||t.type==='o') h+=`<button id="pGrp" class="btn">Grupy${t.only&&t.only.length?' ('+t.only.length+')':': każda'}</button>`;
  if(g.over) h+=`<span class="pwarn">Za dużo krzeseł na ten rozmiar</span>`; if(g.lost>0) h+=`<span class="pwarn">Stół połączony: ${g.lost} krz. mniej</span>`;
  box.innerHTML=h;
  const bind=(id,fn)=>{const e=$(id); if(e) e.onchange=()=>{fn(e.value); changed();};};
  const n=(v,lo,hi)=>Math.min(hi,Math.max(lo,Math.round(+v)||lo));
  bind('pNo',v=>{t.no=n(v,1,999);}); bind('pD',v=>{t.d=n(v,30,600);}); bind('pW',v=>{ const w=n(v,20,1500); if(t.poly) t.poly=t.poly.map(p=>[Math.round(p[0]*w/t.w),p[1]]); t.w=w; }); bind('pH',v=>{ const hh=n(v,20,1500); if(t.poly) t.poly=t.poly.map(p=>[p[0],Math.round(p[1]*hh/t.h)]); t.h=hh; }); if($('pOpis')) $('pOpis').onchange=()=>{ const o=$('pOpis').value.trim().slice(0,300); if(o) t.opis=o; else delete t.opis; changed(); }; bind('pSeats',v=>{t.seats=Math.min(60,Math.max(0,Math.round(+v)||0));}); bind('pLab',v=>{t.label=v.slice(0,24);}); if($('pK')) $('pK').onchange=e=>{t.k=e.target.checked;changed();}; if($('pSz')) $('pSz').onchange=e=>{ const v=e.target.value; room().tables.filter(x=>x.type==='p'&&(R.picks.has(x.id)||x===t)).forEach(x=>{ if(v==='r') delete x.szczyt; else x.szczyt=v; }); changed(); };
  if($('pRola')) $('pRola').onchange=e=>{ const sel=room().tables.filter(x=>R.picks.has(x.id)&&(x.type==='p'||x.type==='o')), all=sel.length?sel:[t];
    if(e.target.value==='__new'){ e.target.value=t.rola||''; roleDlg(r=>{ all.forEach(x=>setRola(x,r)); changed(); status(`${all.length>1?all.length+' stołów: ':''}${r[2]}.`); }); return; }
    if(!e.target.value){ all.forEach(x=>{ if(x.rola==='pusty'&&x.was) x.seats=x.was.seats; delete x.rola; delete x.was; }); changed(); status('Zwykły stół dla gości.'); return; }
    const r0=ROLES().find(x=>x[0]===e.target.value); if(r0&&r0[3]){ all.forEach(x=>setRola(x,r0)); changed(); status(`${all.length>1?all.length+' stołów: ':''}${r0[2]}.`); return; }
    const r=r0; if(!r) return; const many=room().tables.filter(x=>R.picks.has(x.id)&&(x.type==='p'||x.type==='o')); if(many.length>1){ many.forEach(x=>setRola(x,r)); changed(); status(`${many.length} stołów oznaczono jako: ${r[2]}.`); return; } t.was={type:t.type,no:t.no,seats:t.seats,d:t.d,w:t.w,h:t.h,k:t.k,koktajl:t.koktajl};
    if(t.type==='o'){ t.w=t.h=t.d; t.round=1; } t.type='x'; t.rola=r[0]; t.label=r[2]; if(r[0]==='bufet') t.szwed=true; ['grp','only','k','koktajl','seats','d'].forEach(k=>delete t[k]); t.no=9000+room().tables.length; changed(); status(`Stół oznaczony jako: ${r[2]}. Nie liczy się do miejsc dla gości.`); };
  if($('pBack')) $('pBack').onclick=()=>{ const w=t.was; ['label','szwed','round','rola','was','bufet','bufetDir','opis'].forEach(k=>delete t[k]); Object.assign(t,w); Object.keys(t).forEach(k=>t[k]===undefined&&delete t[k]); changed(); status('Przywrócono stół dla gości.'); };
  $('pRot').onclick=()=>{t.rot=((t.rot||0)+45)%360;changed();};
  $('pCopy').onclick=()=>{const r=room(),c={...t,id:Date.now()+'c'+Math.floor(Math.random()*999),x:t.x+60,y:t.y+60}; delete c.grp; if(t.type==='p'||t.type==='o')c.no=freeNo(r); r.tables.push(c);setPick(c.id);changed();};
  $('pDel').onclick=()=>{ R.picks=new Set([t.id]); delSel(); };
  if($('pUng')) $('pUng').onclick=()=>ungroup(t);
  if($('pSzwed')) $('pSzwed').onclick=()=>window.BUFFET&&BUFFET.open(t.id);
  if($('pGS')) $('pGS').onchange=()=>seatGroup(t,Math.max(0,Math.min(200,Math.round(+$('pGS').value)||0)));
  if($('pGrp')) $('pGrp').onclick=()=>openAssign(t);
}
function drawAll(){ room(); histBase(); drawChart(); drawPlan(); drawSide(); }
function refreshRoom(){ if(!R.on) return; simulate(); roomRange(); drawTiles2(); drawHalls(); drawAll(); }
function drawTiles2(){
  const box=$('rDays'); box.innerHTML='';
  if(!S||!S.tiles.length){ box.innerHTML='<p class="note">Ten arkusz nie ma dni.</p>'; return; }
  if(R.day>=S.tiles.length) R.day=0;
  S.tiles.forEach((t,i)=>{ const b=document.createElement('button'); b.className='tile'+(i===R.day?' on':''); b.innerHTML=`<small>${esc(t.wd.slice(0,3))}</small><b>${t.day}</b><small>${String(t.month).padStart(2,'0')}</small>`;
    b.onclick=()=>{R.day=i;R.moved=false;simulate();roomRange();firstTime();drawTiles2();drawAll();}; box.appendChild(b); });
}
function firstTime(){ const e=R.ev.find(x=>x.inRoom); if(e){R.time=e.t;$('rTime').value=e.t;} }
function setView(on){ R.on=on; if(on&&typeof daneOff==='function') daneOff(); document.body.classList.toggle('sala',on); $('navK').classList.toggle('on',!on); $('navS').classList.toggle('on',on);
  if(on){ if(!R.moved){simulate();roomRange();firstTime();R.moved=true;} drawTiles2(); simulate(); drawHalls(); drawAll(); } else if(S){ render(); } }
const WZOR={p:{w:180,h:80,seats:6},o:{d:150,seats:8},koktajl:{d:80,seats:0},c:{},bufet:{w:300,h:80,label:'Szwedzki stół',szwed:true},slup:{w:50,h:50,label:'Słup'},inny:{w:100,h:100,label:'Inny'},karm:{w:58,h:62,label:'Krzesełko do karmienia'},ksztalt:{label:'Przedmiot'}};
function insertItem(kind,v,count){ const r=room(); let last=null;
  for(let i=0;i<count;i++){ const p=(i===0&&R.insAt&&inArea(R.insAt.x,R.insAt.y,r))?[Math.round(R.insAt.x/10)*10,Math.round(R.insAt.y/10)*10]:freeSpot(); const type=kind==='bufet'||kind==='slup'||kind==='inny'||kind==='karm'?'x':kind==='koktajl'?'o':kind;
    const t={id:Date.now()+''+i+Math.floor(Math.random()*999),type,x:p[0],y:p[1],rot:0,...v};
    t.no=(type==='p'||type==='o')?freeNo(r):9000+r.tables.length; r.tables.push(t); last=t; }
  R.insAt=null; if(last) setPick(last.id); changed(); }
const ROLE=[['kadra','👔','Stół kadry',1],['pusty','⬜','Pusty / rezerwa',1],['bufet','🍽️','Bufet szwedzki'],['wydawka','🧑‍🍳','Wydawka'],['bar','🍹','Bar'],['kawa','☕','Kawa i ciasto'],['tort','🎂','Stół z tortem'],['prezenty','🎁','Stół na prezenty'],['dj','🎵','DJ / muzyka'],['recepcja','📋','Recepcja / powitanie']];
const ROLES=()=>{ halls(); return ROLE.concat((cfg.room.role||[]).map(x=>[x.id,'🏷️',x.n,x.mark?1:0])); };
function roleDlg(done){ const d=$('fcDlg'); $('fcDT').textContent='✏️ Własne przeznaczenie stołu'; halls(); const L=cfg.room.role=cfg.room.role||[];
  $('fcDB').innerHTML=`<div class="prg"><label class="if"><span>Nazwa (pojawi się na planie)</span><input id="roN" maxlength="24" placeholder="np. Stół dla fotografa"></label>
    <label class="itg"><input type="radio" name="roM" value="1" checked><span>Zostaje stołem z krzesłami – tylko podpis (jak „Kadra”)</span></label>
    <label class="itg"><input type="radio" name="roM" value="0"><span>Stół specjalny bez krzeseł (jak „Bar”, „Tort”)</span></label>
    ${L.length?`<p class="note">Twoje: ${L.map(x=>`<span class="chip"><span>${esc(x.n)} <button type="button" class="ix" data-rx="${x.id}" title="Usuń z listy">×</button></span></span>`).join(' ')}</p>`:''}</div>`;
  $('fcDB').querySelectorAll('[data-rx]').forEach(b=>b.onclick=()=>{ cfg.room.role=L.filter(x=>x.id!==b.dataset.rx); saveCfgSoon(); roleDlg(done); });
  $('fcDOk').hidden=false; $('fcDOk').textContent='Dodaj i ustaw'; $('fcDOk').onclick=()=>{ const n=$('roN').value.trim().slice(0,24); if(!n) return $('roN').focus(); const mark=document.querySelector('input[name=roM]:checked').value==='1';
    let x=L.find(q=>q.n.toLowerCase()===n.toLowerCase()); if(!x){ x={id:'w'+Date.now().toString(36),n,mark}; L.push(x); saveCfgSoon(); } d.close(); $('fcDOk').textContent='Zapisz'; done([x.id,'🏷️',x.n,x.mark?1:0]); };
  if(!d.open) d.showModal(); $('roN').focus(); }
function setRola(t,r){ if(r[3]){ if(t.rola==='pusty'&&t.was) { t.seats=t.was.seats; delete t.was; } t.rola=r[0]; if(r[0]==='pusty'){ t.was={seats:t.seats}; t.seats=0; } return; } t.was={type:t.type,no:t.no,seats:t.seats,d:t.d,w:t.w,h:t.h,k:t.k,koktajl:t.koktajl}; if(t.type==='o'){ t.w=t.h=t.d; t.round=1; } t.type='x'; t.rola=r[0]; t.label=r[2]; if(r[0]==='bufet') t.szwed=true; ['grp','only','k','koktajl','seats','d'].forEach(k=>delete t[k]); t.no=9000+room().tables.length; }
/* Numery stołów liczone tylko na bieżącej sali: pierwszy wolny numer, bez dziur po usuniętych */
function freeNo(r,extra){ const used=new Set(r.tables.filter(t=>(t.type==='p'||t.type==='o')&&!t.k).map(t=>t.no)); (extra||[]).forEach(n=>used.add(n)); let n=1; while(used.has(n)) n++; return n; }
function renumber(onlyPicked){ const r=room(), pool=r.tables.filter(t=>(t.type==='p'||t.type==='o')&&(!onlyPicked||R.picks.has(t.id))); if(!pool.length){ status('Brak stołów do numerowania.',true); return; }
  const row=120, ord=a=>a.slice().sort((p,q)=>Math.round(p.y/row)-Math.round(q.y/row)||p.x-q.x);
  [pool.filter(t=>!t.k),pool.filter(t=>t.k)].forEach(L=>{ if(!L.length) return; let nums;
    if(onlyPicked){ nums=L.map(t=>t.no).sort((a,b)=>a-b); } else nums=L.map((_,i)=>i+1);
    ord(L).forEach((t,i)=>t.no=nums[i]); });
  r.nextNo=freeNo(r); changed(); status(onlyPicked?`Ponumerowano ${pool.length} zaznaczonych stołów po kolei (te same numery, nowa kolejność).`:`Ponumerowano stoły od 1 do ${pool.filter(t=>!t.k).length} – rzędami, od lewej do prawej.`); }
let insKind='p';
/* Własne typy stołów (wspólne dla wszystkich sal) */
const TYPY=()=>{ halls(); cfg.room.typy=cfg.room.typy||[]; return cfg.room.typy; };
const typOpis=p=>p.d&&(p.kind==='o'||p.kind==='koktajl')?`Ø${p.d} cm`:`${p.w}×${p.h} cm`;
const TYP_IC={p:'▭',o:'◯',koktajl:'🍸',bufet:'🍽️',slup:'▪',karm:'👶',inny:'⬚'};
function drawTypy(){ const b=$('insPre'), L=TYPY(), chip=p=>`<span class="ichip"><button type="button" data-typ="${p.id}" title="${esc(typOpis(p))}${p.seats!=null&&['p','o','koktajl'].includes(p.kind)?', '+p.seats+' krz.':''}">${TYP_IC[p.kind]||'⬚'} ${esc(p.n)} <small>${esc(typOpis(p))}</small></button><button type="button" class="ix" data-typx="${p.id}" title="Usuń typ">×</button></span>`;
  const T=L.filter(p=>['p','o','koktajl'].includes(p.kind)), B=L.filter(p=>!['p','o','koktajl'].includes(p.kind));
  b.innerHTML=L.length?(T.length?`<span class="note">Stoły:</span>${T.map(chip).join('')}`:'')+(B.length?`<span class="ibr"></span><span class="note">Bufety i przedmioty:</span>${B.map(chip).join('')}`:''):'<span class="note">Zapisz często używane stoły i bufety jako typy – pojawią się tutaj.</span>';
  b.querySelectorAll('[data-typ]').forEach(x=>x.onclick=e=>{ e.preventDefault(); const p=TYPY().find(q=>q.id===x.dataset.typ); if(!p) return; insKind=p.kind; drawIns(); if(p.d) $('iD').value=p.d; if(p.w) $('iW').value=p.w; if(p.h) $('iH').value=p.h; if(p.seats!=null) $('iS').value=p.seats; if(p.label!=null) $('iL').value=p.label; if(p.opis!=null) $('iO').value=p.opis; $('iTypN').value=p.n; b.querySelectorAll('[data-typ]').forEach(y=>y.classList.toggle('on',y===x)); });
  b.querySelectorAll('[data-typx]').forEach(x=>x.onclick=e=>{ e.preventDefault(); const p=TYPY().find(q=>q.id===x.dataset.typx); if(p&&confirm(`Usunąć typ „${p.n}”?`)){ cfg.room.typy=TYPY().filter(q=>q!==p); saveCfgSoon(); drawTypy(); } }); }
$('iTypSave').onclick=()=>{ if(['c','ksztalt'].includes(insKind)) return; const n=(id,lo,hi)=>Math.min(hi,Math.max(lo,Math.round(+$(id).value)||lo));
  const p={id:'t'+Date.now().toString(36),kind:insKind,seats:Math.min(60,Math.max(0,Math.round(+$('iS').value)||0))}; if(insKind==='o'||insKind==='koktajl') p.d=n('iD',30,600); else { p.w=n('iW',20,1500); p.h=n('iH',20,1500); } if(!['p','o','koktajl'].includes(insKind)){ delete p.seats; p.label=$('iL').value.trim().slice(0,24)||WZOR[insKind].label; const op=$('iO').value.trim().slice(0,300); if(op) p.opis=op; }
  p.n=$('iTypN').value.trim().slice(0,30)||(insKind==='p'?`Prostokąt ${p.w}×${p.h}`:insKind==='koktajl'?`Koktajlowy Ø${p.d}`:insKind==='o'?`Okrągły Ø${p.d}`:`${p.label} ${p.w}×${p.h}`);
  const L=TYPY(), ex=L.find(q=>q.n===p.n); if(ex) Object.assign(ex,p,{id:ex.id}); else L.push(p); saveCfgSoon(); drawTypy(); status(`Zapisano typ stołu „${p.n}”.`); };
function drawIns(){ document.querySelectorAll('#insTypes button').forEach(b=>b.classList.toggle('on',b.dataset.k===insKind));
  const w=WZOR[insKind], rnd=insKind==='o'||insKind==='koktajl', tbl=insKind==='p'||rnd, box=[['iD','Średnica (cm)',rnd],['iW','Szerokość (cm)',!rnd&&insKind!=='c'&&insKind!=='ksztalt'],['iH','Głębokość (cm)',!rnd&&insKind!=='c'&&insKind!=='ksztalt'],['iS','Krzesła',tbl],['iL','Nazwa',insKind==='bufet'||insKind==='inny'||insKind==='slup'||insKind==='karm'||insKind==='ksztalt'],['iO','',insKind==='bufet'||insKind==='inny'||insKind==='slup'||insKind==='karm'||insKind==='ksztalt'],['iK','',insKind==='p'||insKind==='o']];
  box.forEach(([id,,on])=>{ (id==='iK'?$('iKbox'):$(id).parentElement).hidden=!on; }); $('iK').checked=false; $('iSaveBox').hidden=insKind==='c'||insKind==='ksztalt'; $('iTypSave').textContent=tbl?'💾 Zapisz jako typ stołu':'💾 Zapisz jako typ'; drawTypy();
  $('iD').value=w.d||150; $('iW').value=w.w||180; $('iH').value=w.h||80; $('iS').value=w.seats??6; $('iS').previousElementSibling.textContent=insKind==='koktajl'?'Krzesła (zwykle 0, stoi się)':'Krzesła'; $('iL').value=w.label||''; $('iO').value=''; $('iKsz').hidden=insKind!=='ksztalt'; $('iN').parentElement.hidden=insKind==='ksztalt'; const ok=document.querySelector('#insForm button[value="ok"]'); if(ok) ok.textContent=insKind==='ksztalt'?'Rysuj':'Wstaw'; }
document.querySelectorAll('#insTypes button').forEach(b=>b.onclick=e=>{e.preventDefault();insKind=b.dataset.k;drawIns();});
$('rIns').onclick=()=>{R.insAt=null;drawIns();$('iN').value=1;$('insDlg').showModal();};
$('insForm').addEventListener('submit',e=>{ if(e.submitter&&e.submitter.value==='cancel') return;
  const n=(id,lo,hi)=>Math.min(hi,Math.max(lo,Math.round(+$(id).value)||lo)), v={};
  if(insKind==='koktajl'){v.d=n('iD',30,600);v.seats=Math.min(60,Math.max(0,Math.round(+$('iS').value)||0));v.koktajl=true;}
  else if(insKind==='o'){v.d=n('iD',30,600);v.seats=n('iS',0,60);v.k=$('iK').checked;}
  else if(insKind==='p'){v.w=n('iW',20,1500);v.h=n('iH',20,1500);v.seats=n('iS',0,60);v.k=$('iK').checked;}
  else if(insKind==='ksztalt'){ startItemDraw({label:$('iL').value.trim().slice(0,24)||'Przedmiot',opis:$('iO').value.trim().slice(0,300)}); return; }
  else if(insKind!=='c'){v.w=n('iW',20,1500);v.h=n('iH',20,1500);v.label=$('iL').value.trim().slice(0,24)||WZOR[insKind].label; if(insKind==='bufet') v.szwed=true; const o=$('iO').value.trim().slice(0,300); if(o) v.opis=o;}
  insertItem(insKind,v,n('iN',1,50)); });
/* Historia zmian sali: Ctrl+Z / ↶ Cofnij (do 60 kroków na salę) */
const HIST={stack:[],fwd:[],last:null,hall:null,busy:false};
const snapAll=r=>JSON.stringify({o:r.outline,m:r.marks||[],e:r.extras||[],z:r.zones||[],t:r.tables,n:r.nextNo,g:r.miejsca||{},p:r.plan});
function histBase(){ const r=room(); if(HIST.hall!==r.id){ HIST.hall=r.id; HIST.stack=[]; HIST.fwd=[]; HIST.last=snapAll(r); histBtn(); } }
function histPush(){ const r=room(); if(HIST.busy) return; if(HIST.hall!==r.id){ histBase(); return; } const now=snapAll(r); if(now===HIST.last) return; HIST.stack.push(HIST.last); if(HIST.stack.length>60) HIST.stack.shift(); HIST.fwd=[]; HIST.last=now; histBtn(); }
function histApply(js){ const r=room(), o=JSON.parse(js); r.outline=o.o; r.marks=o.m; r.extras=o.e; r.zones=o.z; r.tables=o.t; r.nextNo=o.n; r.miejsca=o.g; if(o.p) r.plan=o.p; else delete r.plan; HIST.last=js; HIST.busy=true; try{ setPick(null); R.zoneSel=null; saveCfgSoon(); simulate(); drawAll(); }finally{ HIST.busy=false; } histBtn(); }
function histUndo(){ histBase(); if(!HIST.stack.length){ status('Nie ma czego cofać.'); return; } HIST.fwd.push(HIST.last); histApply(HIST.stack.pop()); status('Cofnięto ostatnią zmianę sali.'); }
function histRedo(){ if(!HIST.fwd.length) return; HIST.stack.push(HIST.last); histApply(HIST.fwd.pop()); status('Przywrócono zmianę.'); }
function histBtn(){ const b=$('rUndo'), f=$('rRedo'); if(b){ b.disabled=!HIST.stack.length; b.title=`Cofnij (Ctrl+Z) – ${HIST.stack.length} kroków`; } if(f) f.disabled=!HIST.fwd.length; }
function changed(){ histPush(); saveCfgSoon(); simulate(); drawAll(); }
function svgPt(e){ const svg=$('rPlan'), p=svg.createSVGPoint(); p.x=e.clientX;p.y=e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
$('rPlan').addEventListener('pointermove',e=>{ R.mouse=svgPt(e); if(M.on){ M.cur=measureEnd(R.mouse); drawDims(); } if(R.draw){ R.draw.cur=snapDraw(R.mouse); if(R.draw.mode==='zone') drawZoneSketch(); else drawSketch(); } });
$('rPlan').addEventListener('pointerleave',()=>{ R.mouse=null; });
$('rPlan').addEventListener('dragstart',e=>e.preventDefault());
$('rPlan').addEventListener('pointerdown',e=>{
  if(e.button===0&&!e.target.closest('input,textarea,select')){ e.preventDefault(); const sl=window.getSelection&&window.getSelection(); if(sl&&sl.rangeCount) sl.removeAllRanges(); }
  const dl=e.target.closest('.dlab'); if(dl&&!R.draw&&!M.on){ e.preventDefault(); editDim(dl); return; }
  if(R.draw){ drawClick(svgPt(e)); return; }
  if(M.on){ measureClick(svgPt(e)); return; }
  if(e.button===2) return;
  if(R.build){ buildAt(svgPt(e)); return; }
  const dm=e.target.closest('.mark'); if(dm){ dragDoor(e,dm); return; }
  const wl=e.target.closest('.wl'); if(wl){ openWall(+wl.dataset.w,wl); return; }
  const zg=e.target.closest('.zone'); if(zg&&!e.target.closest('.tb')){ closeWall(); setPick(null); R.zoneSel=zg.dataset.z; drawPlan(); drawZoneProps(); return; }
  if(R.zoneSel){ R.zoneSel=null; }
  closeWall();
  const g=e.target.closest('.tb'), svg=$('rPlan'), start=svgPt(e), o=room().outline, b=bounds();
  if(!g&&!(e.shiftKey||e.ctrlKey)){ svg.setPointerCapture(e.pointerId); let last={x:e.clientX,y:e.clientY}, dist=0;
    const mv=ev=>{ if(R.pinching) return; const k=(R.view||fitView()).w/svg.getBoundingClientRect().width, dx=last.x-ev.clientX, dy=last.y-ev.clientY; dist+=Math.abs(dx)+Math.abs(dy); if(dist>4){ svg.classList.add('panning'); panBy(dx*k,dy*k); } last={x:ev.clientX,y:ev.clientY}; };
    const up=()=>{ svg.removeEventListener('pointermove',mv);svg.removeEventListener('pointerup',up);svg.removeEventListener('pointercancel',up); svg.classList.remove('panning'); if(dist<=4){ setPick(null); drawPlan(); drawSide(); } };
    svg.addEventListener('pointermove',mv);svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up); return; }
  if(!g){ const box=document.createElementNS('http://www.w3.org/2000/svg','rect'); box.setAttribute('class','marq'); let cur=null;
    svg.appendChild(box); svg.setPointerCapture(e.pointerId);
    const mv=ev=>{ const p=svgPt(ev), x=Math.min(p.x,start.x), y=Math.min(p.y,start.y), w=Math.abs(p.x-start.x), h=Math.abs(p.y-start.y); cur={x,y,w,h}; box.setAttribute('x',x);box.setAttribute('y',y);box.setAttribute('width',w);box.setAttribute('height',h); };
    const up=()=>{ svg.removeEventListener('pointermove',mv);svg.removeEventListener('pointerup',up);svg.removeEventListener('pointercancel',up); box.remove();
      if(cur&&(cur.w>20||cur.h>20)){ const hit=room().tables.filter(t=>t.x>=cur.x&&t.x<=cur.x+cur.w&&t.y>=cur.y&&t.y<=cur.y+cur.h).map(t=>t.id); R.picks=new Set(hit); R.sel=hit.length===1?hit[0]:null; } else setPick(null);
      drawPlan(); drawSide(); };
    svg.addEventListener('pointermove',mv);svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up); return; }
  const id=g.dataset.id;
  if(e.shiftKey||e.ctrlKey){ if(R.picks.has(id)) R.picks.delete(id); else R.picks.add(id); R.sel=R.picks.size===1?[...R.picks][0]:null; drawPlan(); drawSide(); return; }
  if(!R.picks.has(id)) setPick(id); else if(R.picks.size===1) R.sel=id;
  if(expandGroups()) R.sel=id;
  drawPlan(); drawSide();
  const items=room().tables.filter(t=>R.picks.has(t.id)).map(t=>({t,ox:t.x,oy:t.y}));
  svg.setPointerCapture(e.pointerId);
  let moved=false;
  const mv=ev=>{ if(R.pinching) return; const p=svgPt(ev); let dx=Math.round((p.x-start.x)/10)*10, dy=Math.round((p.y-start.y)/10)*10;
    const sn=findSnap(items,dx,dy); svg.querySelectorAll('.joint').forEach(n=>n.classList.remove('joint'));
    if(sn){ dx+=sn.sx; dy+=sn.sy; [sn.a,sn.b].forEach(id=>{ const n=svg.querySelector(`.tb[data-id="${id}"]`); if(n) n.classList.add('joint'); }); }
    if(!items.every(i=>inArea(i.ox+dx,i.oy+dy))){ if(items.every(i=>inArea(i.ox+dx,i.oy+(items[0].t.y-items[0].oy)))) dy=items[0].t.y-items[0].oy; else if(items.every(i=>inArea(i.ox+(items[0].t.x-items[0].ox),i.oy+dy))) dx=items[0].t.x-items[0].ox; else return; } moved=true;
    R.dragDims=items.length===1?items[0].t:null; queueMicrotask(drawDims);
    items.forEach(i=>{ i.t.x=i.ox+dx; i.t.y=i.oy+dy; const n=svg.querySelector(`.tb[data-id="${i.t.id}"]`); if(n) n.setAttribute('transform',`translate(${i.t.x} ${i.t.y}) rotate(${i.t.rot||0})`); }); liveHits(); };
  const up=()=>{ svg.removeEventListener('pointermove',mv);svg.removeEventListener('pointerup',up);svg.removeEventListener('pointercancel',up); R.dragDims=null; if(moved){ const j=autoGroup(items.map(i=>i.t)); changed(); if(j) status('Stoły scalone. Przeciągają się razem. Rozgrupuj w panelu stołu lub prawym przyciskiem.'); } else drawDims(); };
  svg.addEventListener('pointermove',mv);svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
});
/* Schowek */
function copySel(){ const it=room().tables.filter(t=>R.picks.has(t.id)); if(!it.length){status('Najpierw zaznacz stół lub przedmiot.',true);return;}
  const cx=it.reduce((a,t)=>a+t.x,0)/it.length, cy=it.reduce((a,t)=>a+t.y,0)/it.length;
  halls().clip=it.map(t=>({...t,x:t.x-cx,y:t.y-cy})); saveCfgSoon(); status(`Skopiowano: ${it.length}. Wklej Ctrl+V, także w innej sali.`); $('rPaste').disabled=false; }
function pasteClip(){ const clip=halls().clip; if(!clip||!clip.length){status('Schowek jest pusty.',true);return;}
  const r=room(), b=bounds(); let c=R.mouse&&inArea(R.mouse.x,R.mouse.y,r)?{x:R.mouse.x,y:R.mouse.y}:null;
  if(!c){ const p=freeSpot(); c={x:p[0],y:p[1]}; }
  const added=clip.map((t,i)=>{ let x=Math.round((c.x+t.x)/10)*10, y=Math.round((c.y+t.y)/10)*10; if(!inArea(x,y,r)){ x=Math.max(b.x0+60,Math.min(b.x1-60,x)); y=Math.max(b.y0+60,Math.min(b.y1-60,y)); if(!inArea(x,y,r)){const p=freeSpot();x=p[0];y=p[1];} }
    const n={...t,id:Date.now()+'v'+i+Math.floor(Math.random()*999),x,y}; if(t.type==='p'||t.type==='o') { const tk=(R._pn=R._pn||[]); n.no=freeNo(r,tk); tk.push(n.no); setTimeout(()=>{R._pn=[];},0); } else n.no=9000+r.tables.length+i; return n; });
  const gm={}; added.forEach(a=>{ if(a.grp) a.grp=gm[a.grp]||(gm[a.grp]='g'+Date.now()+Math.floor(Math.random()*1e6)); });
  r.tables.push(...added); R.picks=new Set(added.map(a=>a.id)); R.sel=added.length===1?added[0].id:null; changed(); status(`Wklejono: ${added.length}.`); }
$('rCopy').onclick=copySel; $('rPaste').onclick=pasteClip;
document.addEventListener('keydown',e=>{ if(!R.on||e.target.matches('input,select,textarea')) return; if(e.ctrlKey&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();histUndo();} else if(e.ctrlKey&&(e.key.toLowerCase()==='y'||e.shiftKey&&e.key.toLowerCase()==='z')){e.preventDefault();histRedo();} else if(e.ctrlKey&&e.key.toLowerCase()==='c'){e.preventDefault();copySel();} else if(e.ctrlKey&&e.key.toLowerCase()==='v'){e.preventDefault();pasteClip();} });
/* Sale */
function drawHalls(){ const H=halls(), box=$('rHalls'); box.innerHTML='';
  H.halls.forEach(h=>{ const b=document.createElement('button'); b.className='hall'+(h.id===H.active?' on':''); b.textContent=h.name; b.onclick=()=>{H.active=h.id;R.view=null;closeWall();setPick(null);saveCfgSoon();refreshRoom();}; box.appendChild(b); });
  const add=document.createElement('button'); add.className='hall add'; add.textContent='+ Nowa sala'; add.onclick=openHall; box.appendChild(add);
  const ren=document.createElement('button'); ren.className='hall ghost'; ren.textContent='Zmień nazwę'; ren.onclick=()=>{const n=prompt('Nazwa sali, taka jak w kolumnie D:',room().name); if(n&&n.trim()){room().name=n.trim();saveCfgSoon();refreshRoom();}}; box.appendChild(ren);
  if(H.halls.length>1){ const del=document.createElement('button'); del.className='hall ghost'; del.textContent='Usuń salę'; del.onclick=()=>{ if(!confirm('Usunąć salę „'+room().name+'” razem ze stołami?')) return; H.halls=H.halls.filter(x=>x.id!==H.active); H.active=H.halls[0].id; setPick(null); saveCfgSoon(); refreshRoom(); }; box.appendChild(del); }
  $('rPaste').disabled=!(H.clip&&H.clip.length);
}
let hallShape='prostokat';
function shapeSvg(k){ const o=KSZTALTY[k], xs=o.map(p=>p[0]), ys=o.map(p=>p[1]); return `<svg viewBox="-40 -40 ${Math.max(...xs)+80} ${Math.max(...ys)+80}"><polygon points="${o.map(p=>p.join(',')).join(' ')}"/></svg>`; }
function openHall(){ const nam={prostokat:'Prostokąt',L:'L',T:'T',U:'U',Z:'Z'}, box=$('hShapes'); box.innerHTML=Object.keys(KSZTALTY).map(k=>`<button data-k="${k}" class="${k===hallShape?'on':''}">${shapeSvg(k)}<span>${nam[k]}</span></button>`).join('')+`<button data-k="rysuj" class="${hallShape==='rysuj'?'on':''}"><svg viewBox="0 0 100 60"><path d="M15 50V12H62V30H86V50Z" fill="none" stroke="#3b8de0" stroke-width="5" stroke-dasharray="9 6"/></svg><span>Rysuj</span></button>`;
  box.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.preventDefault();hallShape=b.dataset.k;box.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));});
  const pl=[...new Set(R.ev.map(e=>e.place).filter(Boolean))]; $('hList').innerHTML=pl.map(x=>`<option value="${esc(x)}">`).join(''); $('hName').value=''; $('hallDlg').showModal(); }
$('hallForm').addEventListener('submit',e=>{ if(e.submitter&&e.submitter.value==='cancel') return; const H=halls(), name=$('hName').value.trim()||'Sala '+(H.halls.length+1);
  const id='h'+Date.now(); H.halls.push({id,name,outline:(KSZTALTY[hallShape]||KSZTALTY.prostokat).map(p=>[...p]),marks:[],tables:[],nextNo:1,ksztalt:2,v3:1}); H.active=id; setPick(null); saveCfgSoon(); refreshRoom(); if(hallShape==='rysuj') startDraw(); });
const parseM=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:NaN;};
/* Symbol drzwi w ścianie: 1 lewe, 2 prawe, 3 dwuskrzydłowe, 4 przejście */
function doorSym(p0,p1,N,k,wi){ const W=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]); if(!W) return '';
  const leaf=(h0,h1,len)=>{ const q=[h0[0]+N[0]*len,h0[1]+N[1]*len], d=[(h1[0]-h0[0])/W,(h1[1]-h0[1])/W], e=[h0[0]+d[0]*len,h0[1]+d[1]*len], cr=(q[0]-h0[0])*(e[1]-h0[1])-(q[1]-h0[1])*(e[0]-h0[0]);
    return `<line class="dleaf" x1="${h0[0]}" y1="${h0[1]}" x2="${q[0]}" y2="${q[1]}"/><path class="darc" d="M${q[0]},${q[1]} A${len},${len} 0 0 ${cr>0?1:0} ${e[0]},${e[1]}"/>`; };
  if(k===4){ const t=22; return `<g class="dsym"><line class="dleaf" x1="${p0[0]-N[0]*t}" y1="${p0[1]-N[1]*t}" x2="${p0[0]+N[0]*t}" y2="${p0[1]+N[1]*t}"/><line class="dleaf" x1="${p1[0]-N[0]*t}" y1="${p1[1]-N[1]*t}" x2="${p1[0]+N[0]*t}" y2="${p1[1]+N[1]*t}"/></g>`; }
  const mid=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2];
  return `<g class="dsym">${k===3?leaf(p0,p1,W/2)+leaf(p1,p0,W/2):k===2?leaf(p1,p0,W):leaf(p0,p1,W)}</g>`; }
function doorsOn(w){ const ax=w.h?0:1, line=w.a[1-ax], lo=Math.min(w.a[ax],w.b[ax]), hi=Math.max(w.a[ax],w.b[ax]);
  return w.poly.m.filter(m=>m[1-ax]===line&&m[3-ax]===line&&Math.min(m[ax],m[2+ax])>=lo&&Math.max(m[ax],m[2+ax])<=hi); }
function placeDoor(m,w,dist,width){ const ax=w.h?0:1, line=w.a[1-ax], lo=Math.min(w.a[ax],w.b[ax]); m[ax]=lo+dist; m[2+ax]=lo+dist+width; m[1-ax]=line; m[3-ax]=line; }
let wallI=null, wallAt=null;
function dragDoor(e,el){ const w=walls()[+el.dataset.w]; if(!w) return; const ax=w.h?0:1, lo=Math.min(w.a[ax],w.b[ax]), m=doorsOn(w).find(x=>x[0]===+el.getAttribute('x1')&&x[1]===+el.getAttribute('y1')&&x[2]===+el.getAttribute('x2')&&x[3]===+el.getAttribute('y2')); if(!m) return;
  const svg=$('rPlan'), s0=svgPt(e), a0=Math.min(m[ax],m[2+ax]), W=Math.abs(m[2+ax]-m[ax]); let moved=false; svg.setPointerCapture(e.pointerId); closeWall();
  const mv=ev=>{ const p=svgPt(ev), d=(ax?p.y-s0.y:p.x-s0.x); if(Math.abs(d)>8) moved=true; if(!moved) return; const dist=Math.max(0,Math.min(w.len-W,Math.round((a0-lo+d)/5)*5)); placeDoor(m,w,dist,W);
    el.setAttribute('x1',m[0]);el.setAttribute('y1',m[1]);el.setAttribute('x2',m[2]);el.setAttribute('y2',m[3]); el.classList.add('drag'); status(`Drzwi: ${m2(dist)} m od narożnika, szerokość ${m2(W)} m`); };
  const up=()=>{ svg.removeEventListener('pointermove',mv);svg.removeEventListener('pointerup',up);svg.removeEventListener('pointercancel',up); if(moved){ saveCfgSoon(); drawPlan(); } else openWall(+el.dataset.w,el); };
  svg.addEventListener('pointermove',mv);svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up); }
function drawZoneProps(){ const z=zones().find(x=>x.id===R.zoneSel), box=$('rProps'); if(!z){ box.hidden=true; return; } box.hidden=false;
  if(z.type==='wall'){ z.doors=z.doors||[]; const segs=z.outline.slice(1).map((p,i)=>Math.hypot(p[0]-z.outline[i][0],p[1]-z.outline[i][1]));
    box.innerHTML=`<b>Przepierzenie</b><label>Nazwa<input id="zName" type="text" maxlength="30" value="${esc(z.name)}"></label><span class="note">Długość ${m2(segs.reduce((a,b)=>a+b,0))} m</span>
    ${z.doors.map((d,i)=>`<div class="zdoor"><b>${d.k==='przejscie'?'Przejście':'Drzwi'} ${i+1}</b><label>Rodzaj<select data-dk="${i}">${[['L','🚪 Drzwi lewe'],['P','🚪 Drzwi prawe'],['dwu','🚪🚪 Dwuskrzydłowe'],['przejscie','▯ Przejście (bez drzwi)']].map(([v,t2])=>`<option value="${v}"${(d.k||'L')===v?' selected':''}>${t2}</option>`).join('')}</select></label>${segs.length>1?`<label>Odcinek<select data-ds="${i}">${segs.map((L,k)=>`<option value="${k}"${k===d.s?' selected':''}>${k+1} (${m2(L)} m)</option>`).join('')}</select></label>`:''}<label>Szerokość (m)<input data-dw="${i}" inputmode="decimal" value="${m2(d.w)}"></label><label>Położenie<input type="range" data-dt="${i}" min="0" max="100" value="${Math.round(d.t*100)}"></label>${d.k==='przejscie'?'':`<button type="button" class="btn" data-df="${i}">⇄ Otwieraj na drugą stronę</button>`}<button type="button" class="btn" data-dx="${i}">Usuń drzwi</button></div>`).join('')}
    <button id="zDoor" class="btn">🚪 Dodaj drzwi</button><button id="zPass" class="btn">▯ Dodaj przejście</button><button id="zDel" class="btn">Usuń przepierzenie</button>`;
    $('zName').onchange=e=>{ z.name=e.target.value.trim().slice(0,30)||'Przepierzenie'; changed(); drawZoneProps(); };
    const addD=kind=>{ const k=segs.indexOf(Math.max(...segs)); z.doors.push({s:k,t:.5,w:Math.min(kind==='przejscie'?150:90,Math.round(segs[k]*.8)),f:false,k:kind}); changed(); drawZoneProps(); };
    $('zDoor').onclick=()=>addD('L'); $('zPass').onclick=()=>addD('przejscie');
    box.querySelectorAll('[data-dk]').forEach(el=>el.onchange=()=>{ const d=z.doors[+el.dataset.dk]; d.k=el.value; if(d.k==='dwu'&&d.w<140) d.w=160; changed(); drawZoneProps(); });
    box.querySelectorAll('[data-dw]').forEach(el=>el.onchange=()=>{ const v=parseFloat(el.value.replace(',','.')); if(v>0) z.doors[+el.dataset.dw].w=Math.max(50,Math.min(400,Math.round(v*100))); changed(); drawZoneProps(); });
    box.querySelectorAll('[data-dt]').forEach(el=>el.oninput=()=>{ z.doors[+el.dataset.dt].t=(+el.value)/100; drawPlan(); }); box.querySelectorAll('[data-dt]').forEach(el=>el.onchange=()=>changed());
    box.querySelectorAll('[data-ds]').forEach(el=>el.onchange=()=>{ z.doors[+el.dataset.ds].s=+el.value; changed(); drawZoneProps(); });
    box.querySelectorAll('[data-df]').forEach(el=>el.onclick=()=>{ const d=z.doors[+el.dataset.df]; d.f=!d.f; changed(); });
    box.querySelectorAll('[data-dx]').forEach(el=>el.onclick=()=>{ z.doors.splice(+el.dataset.dx,1); changed(); drawZoneProps(); });
    $('zDel').onclick=()=>{ room().zones=zones().filter(x=>x!==z); R.zoneSel=null; changed(); box.hidden=true; }; return; }
  box.innerHTML=`<b>${z.type==='path'?'Ścieżka bez stołów':'Strefa bez stołów'}</b><label>Nazwa<input id="zName" type="text" maxlength="30" value="${esc(z.name)}"></label>${z.type==='path'?`<label>Szerokość (m)<input id="zW" inputmode="decimal" value="${m2(z.w)}"></label>`:''}<button id="zDel" class="btn">Usuń</button>`;
  if($('zW')) $('zW').onchange=e=>{ const v=parseFloat(e.target.value.replace(',','.')); if(v>0){ z.w=Math.min(500,Math.max(40,Math.round(v*100))); const r=room(); r.tables.forEach(t=>{ if(!inArea(t.x,t.y,r)){ const s=freeSpot(t); t.x=s[0]; t.y=s[1]; } }); changed(); } drawZoneProps(); };
  $('zName').onchange=e=>{ z.name=e.target.value.trim().slice(0,30)||(z.type==='path'?'Ścieżka':'Parkiet'); changed(); drawZoneProps(); };
  $('zDel').onclick=()=>{ room().zones=zones().filter(x=>x!==z); R.zoneSel=null; changed(); box.hidden=true; }; }
function addExtra(w,m){ const r=room(), ax=w.h?0:1, cc=(m[ax]+m[2+ax])/2, line=w.a[1-ax], L=400, D=400, t1=inPoly(w.h?cc:line+20,w.h?line+20:cc,w.poly.o), sign=t1?-1:1;
  const pts=[[cc-L/2,line],[cc+L/2,line],[cc+L/2,line+sign*D],[cc-L/2,line+sign*D]].map(p=>w.h?p:[p[1],p[0]]).map(p=>[Math.round(p[0]),Math.round(p[1])]);
  const cx=(pts[0][0]+pts[2][0])/2, cy=(pts[0][1]+pts[2][1])/2; if(inArea(cx,cy,r)){ status('Za tymi drzwiami jest już pomieszczenie.',true); return false; }
  r.extras=r.extras||[]; r.extras.push({id:'e'+Date.now(),name:'Pomieszczenie '+(r.extras.length+1),outline:pts,marks:[],ax:1-ax,sign}); R.view=null; closeWall(); changed(); status('Dobudowano pomieszczenie 4 × 4 m. Kliknij wymiar jego ściany, aby go ustawić.'); return true; }
function openWall(i,el){ wallI=i; const b=el.getBoundingClientRect(), p=$('rPlan').parentElement.getBoundingClientRect(); wallAt={x:b.left-p.left+b.width/2,y:b.top-p.top+b.height/2,w:p.width,h:p.height}; drawWallPop(); }
function closeWall(){ wallI=null; $('wallPop').hidden=true; }
function drawWallPop(){ if(wallI===null) return; const w=walls()[wallI]; if(!w){closeWall();return;} const P=$('wallPop'), ax=w.h?0:1, lo=Math.min(w.a[ax],w.b[ax]), ds=doorsOn(w).sort((a,b)=>Math.min(a[ax],a[2+ax])-Math.min(b[ax],b[2+ax])), start=w.h?'lewego':'górnego';
  P.hidden=false;
  P.innerHTML=`<div class="wph"><b>Ściana</b><button type="button" id="wClose" class="btn" aria-label="Zamknij">×</button></div>
  <label class="wl1">Wymiar całej ściany (m)<input id="wLen" value="${m2(w.len)}" inputmode="decimal"></label>
  ${ds.map((m,i)=>{const a=Math.min(m[ax],m[2+ax]);return `<div class="wd"><label>Od ${w.h?'lewej':'góry'} (m)<input data-dd="${i}" value="${m2(a-lo)}" inputmode="decimal"></label><label>Od ${w.h?'prawej':'dołu'} (m)<input data-de="${i}" value="${m2(w.len-(a-lo)-Math.abs(m[2+ax]-m[ax]))}" inputmode="decimal"></label><label>Szerokość drzwi (m)<input data-dw="${i}" value="${m2(Math.abs(m[2+ax]-m[ax]))}" inputmode="decimal"></label><label>Rodzaj<select data-dk="${i}">${[[0,'Oznaczenie (pomarańczowe)'],[1,'🚪 Drzwi lewe'],[2,'🚪 Drzwi prawe'],[3,'🚪🚪 Dwuskrzydłowe'],[4,'▯ Przejście']].map(([v,t2])=>`<option value="${v}"${(m[4]||0)===v?' selected':''}>${t2}</option>`).join('')}</select></label>${m[4]&&m[4]<4?`<label class="itg"><input type="checkbox" data-dout="${i}"${m[5]?' checked':''}><span>na zewnątrz</span></label>`:''}<button type="button" data-rm="${i}" class="btn" aria-label="Usuń drzwi">×</button><button type="button" data-room="${i}" class="btn wrb">Dodaj pomieszczenie za tymi drzwiami</button></div>`;}).join('')}
  <button type="button" id="wAdd" class="btn wide">Dodaj drzwi</button><button type="button" id="wBuild" class="btn wide">Dobuduj pomieszczenie przy tej ścianie</button>${w.poly.e?`<label class="wl1 wn">Nazwa pomieszczenia<input id="wName" value="${esc(w.poly.e.name||'')}"></label><button type="button" id="wDelR" class="btn wide">Usuń pomieszczenie</button>`:''}<small>Odległość drzwi wpisz od dowolnego narożnika – druga policzy się sama.</small>`;
  const r=P.getBoundingClientRect(); P.style.left=Math.max(8,Math.min(wallAt.w-r.width-8,wallAt.x-r.width/2))+'px'; P.style.top=Math.max(8,Math.min(wallAt.h-r.height-8,wallAt.y+24))+'px';
  $('wClose').onclick=closeWall; $('wBuild').onclick=()=>buildOnWall(w,(w.a[w.h?0:1]+w.b[w.h?0:1])/2);
  P.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>addExtra(w,ds[+b.dataset.room]));
  if($('wName')) $('wName').onchange=e=>{ w.poly.e.name=e.target.value.trim().slice(0,30); saveCfgSoon(); drawPlan(); };
  if($('wDelR')) $('wDelR').onclick=()=>{ if(!confirm('Usunąć to pomieszczenie? Stoły z niego wrócą do sali.')) return; const r0=room(); r0.extras=r0.extras.filter(x=>x!==w.poly.e); closeWall(); r0.tables.forEach(t=>{ if(!inArea(t.x,t.y)){ const s=freeSpot(t); t.x=s[0]; t.y=s[1]; } }); changed(); };
  $('wLen').onchange=e=>{ const v=parseM(e.target.value); if(v>0){ setWall(wallI,v*100); drawWallPop(); } else status('Wpisz wymiar w metrach, np. 12,5.',true); };
  const upd=(i,dist,width)=>{ const m=ds[i], len=walls()[wallI].len; if(!(width>0)||!(dist>=0)){status('Wpisz wymiary drzwi w metrach.',true);drawWallPop();return;} if(dist*100+width*100>len+.5){status('Drzwi nie mieszczą się na tej ścianie.',true);drawWallPop();return;} placeDoor(m,w,Math.round(dist*100),Math.round(width*100)); histPush(); saveCfgSoon(); drawPlan(); drawWallPop(); };
  P.querySelectorAll('[data-de]').forEach(e=>e.onchange=()=>{const i=+e.dataset.de, wd=Math.abs(ds[i][2+ax]-ds[i][ax])/100, v=parseM(e.value); upd(i,(walls()[wallI].len/100)-v-wd,wd);});
  P.querySelectorAll('[data-dd]').forEach(e=>e.onchange=()=>{const i=+e.dataset.dd; upd(i,parseM(e.value),Math.abs(ds[i][2+ax]-ds[i][ax])/100);});
  P.querySelectorAll('[data-dw]').forEach(e=>e.onchange=()=>{const i=+e.dataset.dw; upd(i,(Math.min(ds[i][ax],ds[i][2+ax])-lo)/100,parseM(e.value));});
  P.querySelectorAll('[data-dk]').forEach(e=>e.onchange=()=>{ const m=ds[+e.dataset.dk], v=+e.value; if(!v) m.length=4; else { m[4]=v; if(v===4) m.length=5; } histPush(); saveCfgSoon(); drawPlan(); drawWallPop(); });
  P.querySelectorAll('[data-dout]').forEach(e=>e.onchange=()=>{ const m=ds[+e.dataset.dout]; if(m.length<5) m[4]=1; m[5]=e.target.checked?1:0; if(!m[5]) m.length=5; histPush(); saveCfgSoon(); drawPlan(); });
  P.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const r0=room(); w.poly.m.splice(w.poly.m.indexOf(ds[+b.dataset.rm]),1); histPush(); saveCfgSoon(); drawPlan(); drawWallPop();});
  $('wAdd').onclick=()=>{ const m=[0,0,0,0], W=Math.min(100,w.len); placeDoor(m,w,Math.max(0,Math.round((w.len-W)/2)),W); w.poly.m.push(m); histPush(); saveCfgSoon(); drawPlan(); drawWallPop(); };
}
let rafT=0; function setTime(m){ R.time=Math.max(R.from,Math.min(R.to,Math.round(m))); $('rTime').value=R.time; $('rNow').textContent=hhmm(R.time); if(!rafT) rafT=requestAnimationFrame(()=>{ rafT=0; drawAll(); }); }
$('rTime').oninput=e=>setTime(+e.target.value);
{ const c=$('rChart'); const at=ev=>{ const b=c.getBoundingClientRect(), n=(R.to-R.from)/KROK, bw=b.width/(n+1); return R.from+((ev.clientX-b.left)-bw*.43)/bw*KROK; };
  c.addEventListener('pointerdown',ev=>{ c.setPointerCapture(ev.pointerId); setTime(at(ev)); const mv=e2=>setTime(at(e2)), up=()=>{c.removeEventListener('pointermove',mv);c.removeEventListener('pointerup',up);}; c.addEventListener('pointermove',mv); c.addEventListener('pointerup',up); }); }
document.addEventListener('keydown',e=>{ if(!R.on||e.target.matches('input,select,textarea')) return; if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ e.preventDefault(); setTime(R.time+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?15:5)); } });
void (e=>{const b=e.currentTarget.getBoundingClientRect(); const m=R.from+Math.round((e.clientX-b.left)/b.width*(R.to-R.from)/KROK)*KROK; R.time=Math.max(R.from,Math.min(R.to,m)); $('rTime').value=R.time; drawAll();});
$('navK').onclick=()=>setView(false); $('navS').onclick=()=>setView(true);
$('rTurn').onclick=()=>{ const r=room(), b=bounds(), h=b.y1-b.y0, rot=(x,y)=>[h-(y-b.y0),x-b.x0];
  polys().forEach(Q=>{ Q.o.splice(0,Q.o.length,...Q.o.map(p=>rot(p[0],p[1]))); Q.m.splice(0,Q.m.length,...Q.m.map(m=>[...rot(m[0],m[1]),...rot(m[2],m[3]),...m.slice(4)])); if(Q.e){ if(Q.e.ax===1){Q.e.ax=0;Q.e.sign=-Q.e.sign;} else Q.e.ax=1; } });
  zones().forEach(z=>{ z.outline=z.outline.map(p=>rot(p[0],p[1])); });
  r.tables.forEach(t=>{ const q=rot(t.x,t.y); t.x=q[0]; t.y=q[1]; t.rot=((t.rot||0)+90)%360; }); R.view=null; changed(); };
function delSel(){ const r=room(); if(!R.picks.size) return; r.tables=r.tables.filter(x=>!R.picks.has(x.id)); setPick(null); changed(); }
document.addEventListener('keydown',e=>{ if(R.on&&e.key==='Delete'&&!e.target.matches('input,select')) delSel(); });

/* Rysowanie kształtu sali */
const DW_W=3000, DW_H=2200, DW_K=50;
function sketchLines(P,c){ const line=P.concat(c&&P.length?[c]:[]); let h=''; if(line.length>1) h+=`<polyline class="dline" points="${line.map(p=>p.join(',')).join(' ')}"/>`; line.forEach((p,i)=>{ if(i){ const a=line[i-1], L=Math.hypot(p[0]-a[0],p[1]-a[1]); if(L) h+=`<text class="dlen" x="${(a[0]+p[0])/2}" y="${(a[1]+p[1])/2-14}">${m2(L)} m</text>`; } }); P.forEach((p,i)=>{ h+=`<circle class="dpt${i===0?' first':''}" cx="${p[0]}" cy="${p[1]}" r="${i===0?22:15}"/>`; }); return h; }
function drawZoneSketch(){ const g=$('skg'); if(!g){ drawPlan(); return; } const d=R.draw; const line=d.pts.concat(d.cur&&d.pts.length?[d.cur]:[]); g.innerHTML=(d.wall&&line.length>1?`<polyline class="wl" points="${line.map(p=>p.join(',')).join(' ')}"/>`:'')+(d.path&&!d.wall&&line.length>1?`<polyline class="pwd" points="${line.map(p=>p.join(',')).join(' ')}" stroke-width="${Math.round(+$('rPathW').value*100)||120}"/>`:'')+sketchLines(d.pts,d.cur); if(d.path){ $('rDrawT').textContent=d.wall?(d.pts.length<2?'Klikaj punkty przepierzenia (linie proste; Alt – dowolny kąt).':'Kliknij ostatni punkt jeszcze raz albo „Zakończ przepierzenie”.'):d.pts.length<2?'Klikaj punkty ścieżki.':'Kliknij ostatni punkt jeszcze raz albo „Zakończ ścieżkę”.'; return; } $('rDrawT').textContent=d.pts.length?(d.pts.length<3?'Klikaj kolejne punkty parkietu.':'Kliknij pierwszy punkt albo „Zamknij”.'):'Kliknij pierwszy punkt parkietu.'; }
function snapDraw(p){ if(R.draw&&R.draw.mode==='zone'){ const k=10; let x=Math.round(p.x/k)*k, y=Math.round(p.y/k)*k; const L=R.draw.wall&&R.draw.pts[R.draw.pts.length-1]; if(L&&!(window.event&&window.event.altKey)){ if(Math.abs(x-L[0])>=Math.abs(y-L[1])) y=L[1]; else x=L[0]; } return [x,y]; } let x=Math.round(p.x/DW_K)*DW_K, y=Math.round(p.y/DW_K)*DW_K; const d=R.draw, L=d.pts[d.pts.length-1]; if(L){ if(Math.abs(x-L[0])>=Math.abs(y-L[1])) y=L[1]; else x=L[0]; } return [Math.max(0,Math.min(DW_W,x)),Math.max(0,Math.min(DW_H,y))]; }
function startDraw(){ closeWall(); setPick(null); R.draw={pts:[],cur:null}; $('rPathWl').hidden=true; $('rDrawOk').textContent='Zamknij salę'; $('rDrawBar').hidden=false; drawSketch(); }
function endDraw(){ R.draw=null; $('rDrawBar').hidden=true; simulate(); drawAll(); }
function drawClick(p){ const d=R.draw, q=snapDraw(p), F=d.pts[0], L=d.pts[d.pts.length-1];
  if(d.path&&L&&d.pts.length>=2&&Math.hypot(q[0]-L[0],q[1]-L[1])<=(R.view||fitView()).w/80){ closeSketch(); return; }
  if(F&&!d.path&&d.pts.length>=3&&Math.hypot(q[0]-F[0],q[1]-F[1])<=(d.mode==='zone'?(R.view||fitView()).w/60:DW_K*1.5)){ closeSketch(); return; }
  if(L&&L[0]===q[0]&&L[1]===q[1]) return; d.pts.push(q); d.cur=q; if(d.mode==='zone') drawZoneSketch(); else drawSketch(); }
function tidy(pts){ let a=pts.filter((p,i)=>{const n=pts[(i+1)%pts.length];return p[0]!==n[0]||p[1]!==n[1];}), ch=true; while(ch&&a.length>3){ ch=false; for(let i=0;i<a.length;i++){ const p=a[(i+a.length-1)%a.length], c=a[i], n=a[(i+1)%a.length]; if((p[0]===c[0]&&c[0]===n[0])||(p[1]===c[1]&&c[1]===n[1])){ a.splice(i,1); ch=true; break; } } } return a; }
function closePath(){ const d=R.draw, a=d.pts; if(d.wall){ if(a.length<2){ status('Zaznacz co najmniej 2 punkty przepierzenia.',true); return; }
    const z={id:'z'+Date.now(),type:'wall',name:'Przepierzenie',w:14,doors:[],outline:a.map(p=>[...p])}; zones().push(z); R.draw=null; $('rDrawBar').hidden=true; R.zoneSel=z.id; const r=room(); r.tables.forEach(t=>{ if(!inArea(t.x,t.y,r)){ const s2=freeSpot(t); t.x=s2[0]; t.y=s2[1]; } }); changed(); status('Przepierzenie zapisane. W panelu możesz dodać drzwi.'); return; }
  if(a.length<2){ status('Zaznacz co najmniej 2 punkty ścieżki.',true); return; } const w=Math.min(500,Math.max(40,Math.round(+$('rPathW').value*100)||120));
  const z={id:'z'+Date.now(),type:'path',name:'Ścieżka',w,outline:a.map(p=>[...p])}; zones().push(z); R.draw=null; $('rDrawBar').hidden=true; R.zoneSel=z.id; const r=room(); r.tables.forEach(t=>{ if(!inArea(t.x,t.y,r)){ const s=freeSpot(t); t.x=s[0]; t.y=s[1]; } }); changed(); status('Ścieżka zapisana. Stoły nie mogą na niej stać.'); }
function closeZone(){ if(R.draw.path){ closePath(); return; } if(R.draw.item){ closeItemDraw(); return; } const d=R.draw, a=d.pts; let A=0; a.forEach((p,i)=>{const q=a[(i+1)%a.length]; A+=p[0]*q[1]-q[0]*p[1];}); if(a.length<3||Math.abs(A)<2000){ status('Zaznacz co najmniej 3 punkty parkietu.',true); return; }
  const z={id:'z'+Date.now(),name:d.zname||'Parkiet',outline:a.map(p=>[...p])}; zones().push(z); R.draw=null; $('rDrawBar').hidden=true; R.zoneSel=z.id; const r=room(); r.tables.forEach(t=>{ if(!inArea(t.x,t.y,r)){ const s=freeSpot(t); t.x=s[0]; t.y=s[1]; } }); changed(); status('Parkiet zapisany. Stoły nie mogą na nim stać.'); }
function closeSketch(){ if(R.draw&&R.draw.mode==='zone'){ closeZone(); return; } const d=R.draw, pts=d.pts.map(p=>[...p]), F=pts[0], L=pts[pts.length-1]; if(pts.length<3){ status('Zaznacz co najmniej 3 narożniki.',true); return; }
  if(L[0]!==F[0]&&L[1]!==F[1]) pts.push([F[0],L[1]]);
  const a=tidy(pts); let area=0; a.forEach((p,i)=>{const n=a[(i+1)%a.length]; area+=p[0]*n[1]-n[0]*p[1];}); if(a.length<4||Math.abs(area)<20000){ status('Ten kształt nie tworzy sali. Dodaj narożniki.',true); return; }
  const mx=Math.min(...a.map(p=>p[0])), my=Math.min(...a.map(p=>p[1])), r=room(); r.outline=a.map(p=>[p[0]-mx,p[1]-my]); r.marks=[]; r.extras=[]; r.zones=[]; R.view=null; r.tables.forEach(t=>{ if(!inArea(t.x,t.y,r)){ const s=freeSpot(t); t.x=s[0]; t.y=s[1]; } }); R.draw=null; $('rDrawBar').hidden=true; changed(); status('Sala narysowana. Kliknij wymiary ścian, aby wpisać prawdziwe długości.'); }
function drawSketch(){ const d=R.draw, svg=$('rPlan'), P=d.pts, c=d.cur; svg.setAttribute('viewBox',`-60 -60 ${DW_W+120} ${DW_H+120}`);
  const line=P.concat(c&&P.length?[c]:[]), lab=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]); return L?`<text class="dlen" x="${(a[0]+b[0])/2}" y="${(a[1]+b[1])/2-14}">${m2(L)} m</text>`:'';};
  let h=`<defs><pattern id="sk" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#2a3b62" stroke-width="2"/></pattern></defs><rect x="0" y="0" width="${DW_W}" height="${DW_H}" fill="url(#sk)"/>`;
  if(line.length>1) h+=`<polyline class="dline" points="${line.map(p=>p.join(',')).join(' ')}"/>`;
  line.forEach((p,i)=>{ if(i) h+=lab(line[i-1],p); });
  P.forEach((p,i)=>{ h+=`<circle class="dpt${i===0?' first':''}" cx="${p[0]}" cy="${p[1]}" r="${i===0?22:15}"/>`; });
  svg.innerHTML=h; $('rDrawT').textContent=P.length?(P.length<3?'Klikaj kolejne narożniki.':'Kliknij pierwszy punkt albo „Zamknij salę”.'):'Kliknij pierwszy narożnik sali.'; }
$('rDrawB').onclick=()=>{ if(room().tables.length&&!confirm('Narysować nowy kształt tej sali? Stoły zostaną, a drzwi trzeba będzie dodać od nowa.')) return; startDraw(); };
$('rDrawUndo').onclick=()=>{ R.draw.pts.pop(); if(R.draw.mode==='zone') drawZoneSketch(); else drawSketch(); };
function startZone(path,wall,zname){ closeWall(); setPick(null); R.zoneSel=null; R.draw={pts:[],cur:null,mode:'zone',path:path||wall,wall:!!wall,zname}; $('rDrawBar').hidden=false; $('rPathWl').hidden=!path||!!wall; $('rDrawOk').textContent=wall?'Zakończ przepierzenie':path?'Zakończ ścieżkę':'Zamknij parkiet'; drawPlan(); drawZoneSketch(); }
$('rZoneB').onclick=()=>startZone(false); $('rWallB').onclick=()=>startZone(true,true); $('rPathB').onclick=()=>startZone(true); $('rPathW').oninput=()=>{ if(R.draw&&R.draw.path) drawZoneSketch(); };
$('rDrawOk').onclick=closeSketch; $('rDrawNo').onclick=endDraw;
/* Presety */
const FORMAT='kolorowanki-sala';
function presets(){ const H=halls(); H.presets=H.presets||[]; return H.presets; }
function clean(o){ return JSON.parse(JSON.stringify(o)); }
function validPreset(p){ const n=v=>typeof v==='number'&&isFinite(v); if(!p||p.format!==FORMAT||!Array.isArray(p.outline)||p.outline.length<3||!Array.isArray(p.tables)) return null;
  if(!p.outline.every(q=>Array.isArray(q)&&n(q[0])&&n(q[1]))) return null;
  const tables=p.tables.filter(t=>t&&['p','o','c','x'].includes(t.type)&&n(t.x)&&n(t.y)).map(t=>({type:t.type,x:t.x,y:t.y,rot:n(t.rot)?t.rot:0,no:n(t.no)?t.no:1,w:n(t.w)?t.w:undefined,h:n(t.h)?t.h:undefined,d:n(t.d)?t.d:undefined,seats:n(t.seats)?Math.min(60,Math.max(0,t.seats)):undefined,k:!!t.k,koktajl:!!t.koktajl,label:typeof t.label==='string'?t.label.slice(0,24):undefined,grp:typeof t.grp==='string'?t.grp.slice(0,40):undefined,only:Array.isArray(t.only)?t.only.filter(x=>typeof x==='string').slice(0,20):undefined,opis:typeof t.opis==='string'?t.opis.slice(0,300):undefined,poly:Array.isArray(t.poly)&&t.poly.length>2&&t.poly.length<=80&&t.poly.every(p=>Array.isArray(p)&&n(p[0])&&n(p[1]))?t.poly.map(p=>[+p[0],+p[1]]):undefined,szwed:t.szwed?true:undefined,round:t.round?1:undefined,rola:typeof t.rola==='string'?t.rola.slice(0,20):undefined,was:t.was&&typeof t.was==='object'?JSON.parse(JSON.stringify(t.was)):undefined,bufet:t.bufet&&typeof t.bufet==='object'?JSON.parse(JSON.stringify(t.bufet)):undefined,bufetDir:typeof t.bufetDir==='string'?t.bufetDir:undefined}));
  return {format:FORMAT,v:1,name:String(p.name||'Układ').slice(0,60),outline:p.outline.map(q=>[q[0],q[1]]),marks:(p.marks||[]).filter(m=>Array.isArray(m)&&m.length>=4&&m.length<=6&&m.every(n)),extras:(Array.isArray(p.extras)?p.extras:[]).filter(e=>e&&Array.isArray(e.outline)&&e.outline.length>=3&&e.outline.every(q=>Array.isArray(q)&&n(q[0])&&n(q[1]))).map((e,i)=>({id:'e'+i,name:String(e.name||'').slice(0,30),outline:e.outline.map(q=>[q[0],q[1]]),marks:(e.marks||[]).filter(m=>Array.isArray(m)&&m.length>=4&&m.length<=6&&m.every(n)),ax:e.ax===1?1:0,sign:e.sign<0?-1:1})),zones:(Array.isArray(p.zones)?p.zones:[]).filter(z=>z&&Array.isArray(z.outline)&&z.outline.length>=(z.type==='path'||z.type==='wall'?2:3)&&z.outline.every(q=>Array.isArray(q)&&n(q[0])&&n(q[1]))).map((z,i)=>({id:'z'+i,name:String(z.name||'Parkiet').slice(0,30),outline:z.outline.map(q=>[q[0],q[1]]),...(z.type==='path'?{type:'path',w:Math.min(500,Math.max(40,+z.w||120))}:z.type==='wall'?{type:'wall',w:14,doors:(Array.isArray(z.doors)?z.doors:[]).filter(d=>d&&n(d.s)&&n(d.t)&&n(d.w)).map(d=>({s:d.s,t:Math.min(1,Math.max(0,d.t)),w:Math.min(400,Math.max(50,d.w)),f:!!d.f,k:['L','P','dwu','przejscie'].includes(d.k)?d.k:'L'}))}:{})})),tables,ts:n(p.ts)?p.ts:Date.now()}; }
function presetSeats(p){ let a=0,k=0; const old=JOIN; JOIN=new WeakMap(); p.tables.forEach(t=>{ const c=geom({...t,seats:t.seats||0}).ch.length; if(t.k) k+=c; else a+=c; }); JOIN=old; return {a,k}; }
function drawPresets(){ const box=$('prList'), L=presets(); box.innerHTML=L.length?'':'<p class="qrp">Nie masz jeszcze zapisanych układów.</p>';
  L.forEach((p,i)=>{ const s=presetSeats(p), d=document.createElement('div'); d.className='pitem'; d.innerHTML=`<div><b>${esc(p.name)}</b><small>${s.a} miejsc, K: ${s.k}, stołów i przedmiotów: ${p.tables.length}</small></div><button type="button" class="primary" data-a="load">Wczytaj</button><button type="button" class="btn" data-a="exp" title="Zapisz do pliku z ustawieniem stołów">⬇ Plik</button><button type="button" class="btn" data-a="expe" title="Zapisz do pliku samą salę bez stołów">⬇ Pusta</button><button type="button" class="btn" data-a="del">Usuń</button>`;
    d.querySelector('[data-a=load]').onclick=()=>{ $('presetDlg').close(); applyPreset(p); }; d.querySelector('[data-a=exp]').onclick=()=>exportPreset(p); d.querySelector('[data-a=expe]').onclick=()=>exportPreset(Object.assign({},p,{name:p.name+' (pusta)',tables:[]}));
    d.querySelector('[data-a=del]').onclick=()=>{ if(!confirm('Usunąć układ „'+p.name+'”?')) return; L.splice(i,1); saveCfgSoon(); drawPresets(); }; box.appendChild(d); }); }
function savePreset(){ const r=room(), name=$('prName').value.trim()||r.name; if(!r.tables.length&&!confirm('Sala nie ma jeszcze stołów. Zapisać sam kształt?')) return; const p={format:FORMAT,v:1,name,hall:r.name,outline:clean(r.outline),marks:clean(r.marks||[]),extras:clean(r.extras||[]),zones:clean(r.zones||[]),tables:clean(r.tables).map(t=>{delete t.id;return t;}),ts:Date.now()}; presets().unshift(p); saveCfgSoon(); $('prName').value=''; drawPresets(); status('Zapisano układ: '+name); }
async function exportPreset(p){ const n=p.name.replace(/[<>:"\/\\|?*]/g,'_')+'.sala'; try{ const d=await api('/api/file',{name:n,text:JSON.stringify(p,null,1)}); if(!d.ok) throw new Error(d.blad); status('Zapisano plik: '+d.sciezka); }catch(e){ status(e.message,true); } }
function tableFor(n){ const out=[]; for(const s of [10,8,6,4]){ while(n>=s||(s===4&&n>0)){ out.push(s); n-=s; } } const c={}; out.forEach(x=>c[x]=(c[x]||0)+1); return Object.keys(c).sort((a,b)=>b-a).map(x=>`${c[x]} × ${x}-os`).join(' + '); }
function advice(){ const d0=R.day, out=[]; let minFree=null, used=false;
  if(S&&S.tiles.length) S.tiles.forEach((t,i)=>{ R.day=i; simulate(); const ev=R.ev.filter(e=>e.inRoom); if(!ev.length) return; used=true; let miss=0, ad=0, free=1e9;
    ev.forEach(e=>{ const at=R.ev.filter(x=>x.inRoom&&e.t>=x.t&&e.t<x.t+CZAS_ZIELONY); miss=Math.max(miss,at.reduce((a,x)=>a+x.missing,0)); ad=Math.max(ad,at.reduce((a,x)=>a+x.adultsMissing+x.adultsOff,0)); free=Math.min(free,stats(e.t).free); });
    if(miss) out.push({b:1,t:`${t.label}: brak miejsc dla dzieci: ${miss}. Dodaj stół: ${tableFor(miss)}`});
    if(ad) out.push({t:`${t.label}: kadra bez stołu K: ${ad}. Dodaj stół K: ${tableFor(ad)}`});
    if(minFree===null||free<minFree.n) minFree={n:free,d:t.label}; });
  R.day=d0; simulate();
  if(!used) return [{t:'W tym arkuszu nie ma posiłków przypisanych do tej sali.'}];
  if(!out.length) out.push({t:'Wszystkie dni się mieszczą.'});
  if(minFree) out.push({t:`Najmniej wolnych miejsc: ${minFree.n} (${minFree.d}).`});
  return out; }
function snapRoom(r){ return JSON.stringify({outline:r.outline,marks:r.marks,extras:r.extras||[],zones:r.zones||[],tables:r.tables,nextNo:r.nextNo}); }
function applyPreset(p){ const r=room(); R.undo={hall:r.id,snap:snapRoom(r)}; R.view=null; r.outline=clean(p.outline); r.marks=clean(p.marks||[]); r.extras=clean(p.extras||[]); r.zones=clean(p.zones||[]); r.tables=clean(p.tables).map((t,i)=>({...t,id:Date.now()+'p'+i})); r.nextNo=Math.max(0,...r.tables.filter(t=>t.type==='p'||t.type==='o').map(t=>t.no||0))+1; r.ksztalt=2; r.v3=1; setPick(null); changed();
  const a=advice(), box=$('rAdvice'); box.hidden=false; box.innerHTML=`<div class="adt"><b>Propozycja: ${esc(p.name)}</b><span class="grow"></span><button type="button" id="adKeep" class="primary">Zostaw</button><button type="button" id="adUndo" class="btn">Cofnij</button></div>${a.map(x=>`<div class="${x.b?'adb':''}">${esc(x.t)}</div>`).join('')}`;
  $('adKeep').onclick=()=>{box.hidden=true;R.undo=null;}; $('adUndo').onclick=()=>{ const h=halls().halls.find(x=>x.id===R.undo.hall); if(h) Object.assign(h,JSON.parse(R.undo.snap)); R.undo=null; box.hidden=true; setPick(null); changed(); }; drawAll(); }
const PLAN_CSS=`#rPlan .dleaf{stroke:#c47a12;stroke-width:6}#rPlan .darc{fill:none;stroke:#c47a12;stroke-width:4;stroke-dasharray:12 9}#rPlan .mark.mk4{stroke:#fff;stroke-width:14}#rPlan .gn.rl{font-weight:800;fill:#8a5a10}#rPlan .top.obj.rola{fill:#fff4d6;stroke:#c48a28;stroke-width:5;stroke-dasharray:none}#rPlan .hitpad{fill:none;stroke:none}#rPlan .wallz .wh{fill:none;stroke:none}#rPlan .wallz .wl{fill:none;stroke:#5a6577;stroke-width:12;stroke-dasharray:34 18}#rPlan .wallz .wgap{stroke:#fff;stroke-width:16}#rPlan .wallz .wleaf{stroke:#5a6577;stroke-width:8}#rPlan .wallz .warc{fill:none;stroke:#5a6577;stroke-width:5;stroke-dasharray:10 8}#rPlan .wallz text{font-size:34px;fill:#5a6577}#rPlan .floor{fill:#fff;stroke:#10314b;stroke-width:8;stroke-linejoin:round}#rPlan .top{stroke:#10314b;stroke-width:3;fill:#fff}#rPlan .top.obj{fill:#e8ecf0;stroke:#5c6a74;stroke-width:3;stroke-dasharray:10 6}#rPlan .isk .top{stroke:#7a44d8;stroke-width:6}#rPlan .kt .top{stroke-dasharray:8 7}#rPlan .ch{stroke:#10314b;stroke-width:2;fill:#dfe5ea}#rPlan .mark{stroke:#e9a23b;stroke-width:22}#rPlan .seam{stroke:#c01024;stroke-width:5}#rPlan text{text-anchor:middle;fill:#10223a;font-family:'Libre Franklin',Arial,sans-serif}#rPlan .no{font-size:34px;font-weight:800}#rPlan .gn{font-size:17px;font-weight:600}#rPlan .dl{font-size:34px;font-weight:700;fill:#8a5a10}#rPlan .rn{font-size:46px;font-weight:700;fill:#9aa6b1}#rPlan .wl rect{fill:#fff;stroke:#10314b;stroke-width:3}#rPlan .wl text{fill:#10314b;font-size:40px;font-weight:700}#rPlan .zone polygon{fill:#f6e7c9;stroke:#c48a28;stroke-width:5;stroke-dasharray:16 9}#rPlan .path .pw{fill:none;stroke:#e3ecf5;stroke-linecap:round;stroke-linejoin:round}#rPlan .path .pc{fill:none;stroke:#3b8de0;stroke-width:5;stroke-dasharray:20 14}#rPlan .zone text{font-size:36px;font-weight:700;fill:#5a6b7c}`;
const SALA_PAP={'A4-poziom':[297,210,'A4 poziomo'],'A4-pion':[210,297,'A4 pionowo'],'A3-poziom':[420,297,'A3 poziomo'],'A3-pion':[297,420,'A3 pionowo'],'A5-poziom':[210,148,'A5 poziomo'],'A5-pion':[148,210,'A5 pionowo'],'A2-poziom':[594,420,'A2 poziomo']};
function printDlg(){ const c=cfg.salaPdf||{paper:'A4-poziom',m:8,lista:true,czas:false}, d=$('fcDlg'); $('fcDT').textContent='🖨 Drukuj plan sali';
  $('fcDB').innerHTML=`<div class="prg"><label class="if"><span>Kartka</span><select id="spP">${Object.entries(SALA_PAP).map(([k,v])=>`<option value="${k}"${k===c.paper?' selected':''}>${v[2]} (${v[0]}×${v[1]} mm)</option>`).join('')}</select></label>
    <label class="if"><span>Margines (mm)</span><input id="spM" type="number" min="0" max="30" value="${c.m}"></label>
    <label class="itg"><input type="checkbox" id="spL"${c.lista?' checked':''}><span>Lista stołów pod planem</span></label>
    <label class="itg"><input type="checkbox" id="spC"${c.czas?' checked':''}><span>Pokaż zajętość z godziny na suwaku (inaczej pusta sala)</span></label></div>
    <div class="prev" id="spPrev"></div>`;
  const pv=()=>{ const p=SALA_PAP[$('spP').value]; $('spPrev').innerHTML=`<div style="aspect-ratio:${p[0]}/${p[1]};max-height:180px;max-width:100%;margin:6px auto;border:1px solid var(--line2);border-radius:4px;background:#fff;display:grid;place-items:center;color:#10314b;font-size:12px">${p[2]}</div>`; }; pv(); $('spP').onchange=pv;
  $('fcDOk').hidden=false; $('fcDOk').textContent='Utwórz PDF'; $('fcDOk').onclick=()=>{ const o={paper:$('spP').value,m:Math.max(0,Math.min(30,+$('spM').value||0)),lista:$('spL').checked,czas:$('spC').checked}; cfg.salaPdf=o; saveCfgSoon(); d.close(); $('fcDOk').textContent='Zapisz'; roomPdf(o); };
  d.showModal(); }
(()=>{ const P=$('rProps'), get=k=>{try{return localStorage.getItem(k);}catch(e){return null;}}, put=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
  const fit=()=>{ const t=P.getBoundingClientRect().top; if(innerWidth>700) P.style.maxHeight=Math.max(160,innerHeight-Math.max(t,4)-10)+'px'; else P.style.maxHeight=''; };
  const place=()=>{ const v=get('as.rprops'); if(!v) return; const [x,y]=v.split(',').map(Number); P.style.left=Math.max(4,Math.min(innerWidth-120,x))+'px'; P.style.top=Math.max(4,Math.min(innerHeight-60,y))+'px'; P.style.right='auto'; };
  const head=()=>{ if(P.firstElementChild&&P.firstElementChild.classList.contains('rph')) return; const h=document.createElement('div'); h.className='rph'; h.innerHTML='<span>⠿ przeciągnij</span><span class="grow"></span><button type="button" data-a="min" title="Zwiń / rozwiń">▁</button><button type="button" data-a="x" title="Zamknij (odznacz)">×</button>'; P.prepend(h);
    h.querySelector('[data-a=min]').onclick=()=>{ P.classList.toggle('mini'); put('as.rpmini',P.classList.contains('mini')?'1':''); };
    h.querySelector('[data-a=x]').onclick=()=>{ setPick(null); R.zoneSel=null; P.hidden=true; drawPlan(); };
    h.onpointerdown=e=>{ if(e.target.closest('button')) return; e.preventDefault(); const r=P.getBoundingClientRect(), dx=e.clientX-r.left, dy=e.clientY-r.top; h.setPointerCapture(e.pointerId);
      h.onpointermove=ev=>{ P.style.left=Math.max(4,Math.min(innerWidth-120,ev.clientX-dx))+'px'; P.style.top=Math.max(4,Math.min(innerHeight-60,ev.clientY-dy))+'px'; P.style.right='auto'; };
      h.onpointerup=()=>{ h.onpointermove=h.onpointerup=null; const r2=P.getBoundingClientRect(); put('as.rprops',Math.round(r2.left)+','+Math.round(r2.top)); fit(); }; };
    h.ondblclick=()=>{ put('as.rprops',''); P.style.left=''; P.style.top=''; P.style.right=''; }; };
  new MutationObserver(()=>{ head(); fit(); }).observe(P,{childList:true}); addEventListener('resize',fit); place(); if(get('as.rpmini')) P.classList.add('mini'); })();
$('rPrint').onclick=printDlg; $('rRenum').onclick=()=>{ if(confirm('Ponumerować wszystkie stoły na tej sali od 1, rzędami od lewej do prawej?')) renumber(false); }; $('rUndo').onclick=histUndo; $('rRedo').onclick=histRedo;
async function roomPdf(o){ o=o||{}; const r=room(), t0=R.time, sel=new Set(R.picks); const v0=R.view; R.view=null; R.time=o.czas?t0:-99; R.picks=new Set(); simulate(); drawPlan(); const svg=$('rPlan').outerHTML; R.view=v0; R.time=t0; R.picks=sel; simulate(); drawPlan(); setStamp();
  const P=SALA_PAP[o.paper]||null, {w,h,m}=P?{w:P[0],h:P[1],m:o.m==null?8:o.m}:metrics(), px=96/25.4, H=(h-2*m)*px-(o.lista===false?70:150), cap=R.seats.filter(s=>!s.k).length, capK=R.seats.length-cap, tabs=r.tables.filter(t=>t.type==='p'||t.type==='o');
  const rows=tabs.slice().sort((a,b)=>a.no-b.no).map(t=>`<span>${t.k?'K':''}${t.no}: ${t.type==='o'?'Ø'+t.d:t.w+'×'+t.h} cm, ${geom(t).ch.length} krz.${t.koktajl?', koktajlowy':''}</span>`).join('');
  const html=`<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/@page{size:${w}mm ${h}mm;margin:${m}mm}html,body{margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}body{font-family:'Libre Franklin',Arial,sans-serif;color:#10223a}.h{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #10314b;padding-bottom:6px;margin-bottom:8px}.h b{font-size:24px}.c{font-size:15px;font-weight:700}#rPlan{display:block;width:100%;height:${H}px}.l{display:flex;flex-wrap:wrap;gap:3px 16px;font-size:12px;margin-top:8px}${PLAN_CSS}</style></head><body><div class="h"><b>Sala ${esc(r.name)}</b><span class="c">Miejsca: ${cap}, stoły K: ${capK}. ${STAMP}</span></div><section>${svg}</section>${o.lista===false?'':`<div class="l">${rows}</div>`}</body></html>`;
  try{ const d=await api('/api/pdf',{html,name:'Sala '+r.name.replace(/[<>:"\/\\|?*]/g,'_')}); if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka); }catch(e){ status(e.message,true); } }
$('rPresets').onclick=()=>{ $('prName').value=''; drawPresets(); $('presetDlg').showModal(); };
$('rSaveP').onclick=()=>{ $('prName').value=room().name+' '+new Date().toLocaleDateString('pl-PL'); drawPresets(); $('presetDlg').showModal(); $('prName').focus(); $('prName').select(); };
$('prClose').onclick=()=>$('presetDlg').close(); $('prSave').onclick=savePreset; $('prPdf').onclick=()=>{ $('presetDlg').close(); printDlg(); };
$('prImp').onclick=()=>$('prFile').click();
$('prFile').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return; let L=[];
  try{ const o=JSON.parse(await f.text()); L=(o&&Array.isArray(o.uklady)?o.uklady:[o]).map(validPreset).filter(Boolean); }catch(x){}
  if(!L.length){ status('To nie jest poprawny plik układu sali.',true); return; } impDlg(L); };
/* Wybór, które układy wczytać – z ustawieniem stołów albo jako pustą salę (sam kształt, drzwi, parkiety) */
function impDlg(L){ const d=$('fcDlg'); $('fcDT').textContent=`⬆ Wczytaj układy sal (${L.length})`; $('presetDlg').close();
  $('fcDB').innerHTML=`<p class="note">Zaznacz układy do wczytania. „Pusta sala” zostawia sam kształt, drzwi, parkiety i przepierzenia – bez stołów.</p><div class="impl">${L.map((p,i)=>{ const s=presetSeats(p); return `<div class="impi"><label class="itg"><input type="checkbox" data-ii="${i}" checked><span><b>${esc(p.name)}</b><small>${p.hall?esc(p.hall)+' · ':''}${s.a} miejsc · ${p.tables.length} stołów i przedmiotów</small></span></label><select data-im="${i}"><option value="full">z ustawieniem</option><option value="empty">pusta sala</option></select></div>`; }).join('')}</div>
    <label class="itg"><input type="checkbox" id="impApply"><span>Od razu ustaw pierwszy zaznaczony na bieżącej sali</span></label>`;
  $('fcDOk').hidden=false; $('fcDOk').textContent='Wczytaj'; $('fcDOk').onclick=()=>{ const pick=L.map((p,i)=>[p,$('fcDB').querySelector(`[data-ii="${i}"]`).checked,$('fcDB').querySelector(`[data-im="${i}"]`).value]).filter(x=>x[1]);
    if(!pick.length){ d.close(); return; } const out=pick.map(([p,,m])=>m==='empty'?Object.assign({},p,{name:p.name+' (pusta)',tables:[]}):p);
    out.slice().reverse().forEach(p=>{ const ex=presets().findIndex(q=>q.name===p.name); if(ex>=0) presets().splice(ex,1); presets().unshift(p); }); saveCfgSoon();
    const ap=$('impApply').checked; d.close(); $('fcDOk').textContent='Zapisz'; if(ap) applyPreset(out[0]); status(`Wczytano ${out.length} ${out.length===1?'układ':'układy'}${ap?' i ustawiono „'+out[0].name+'”':''}.`); };
  d.showModal(); }
$('prExpAll').onclick=async()=>{ const L=presets(); if(!L.length){ status('Nie ma zapisanych układów.',true); return; }
  const o={format:FORMAT+'-pakiet',v:1,uklady:L,ts:Date.now()}, n='Układy sal '+new Date().toLocaleDateString('pl-PL').replace(/\./g,'-')+'.sala';
  try{ const d=await api('/api/file',{name:n,text:JSON.stringify(o)}); if(!d.ok) throw new Error(d.blad); status('Zapisano wszystkie układy ('+L.length+'): '+d.sciezka); }catch(e){ status(e.message,true); } };

/* Zoom planu */
$('rZoomIn').onclick=()=>zoomBy(1.3); $('rZoomOut').onclick=()=>zoomBy(1/1.3); $('rZoomFit').onclick=()=>{ R.view=null; drawPlan(); };
$('rPlan').addEventListener('wheel',e=>{ if(R.draw&&R.draw.mode!=='zone') return; e.preventDefault(); const p=svgPt(e); zoomBy(e.deltaY<0?1.15:1/1.15,p.x,p.y); },{passive:false});
{ const T=new Map(); let pin=null, panStart=null; const svg=$('rPlan');
  svg.addEventListener('pointerdown',e=>{ if(e.pointerType==='touch'){ T.set(e.pointerId,[e.clientX,e.clientY]); if(T.size===2&&!R.draw){ R.pinching=true; const [a,b]=[...T.values()]; pin={d:Math.hypot(a[0]-b[0],a[1]-b[1]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}; e.stopImmediatePropagation(); } } },true);
  svg.addEventListener('pointerdown',e=>{ if(e.button===1||(e.button===0&&e.altKey)){ e.preventDefault(); e.stopImmediatePropagation(); panStart={x:e.clientX,y:e.clientY}; svg.setPointerCapture(e.pointerId);} },true);
  svg.addEventListener('pointermove',e=>{ if(panStart){ const s=(R.view||fitView()).w/svg.getBoundingClientRect().width; panBy((panStart.x-e.clientX)*s,(panStart.y-e.clientY)*s); panStart={x:e.clientX,y:e.clientY}; return; }
    if(!T.has(e.pointerId)) return; T.set(e.pointerId,[e.clientX,e.clientY]); if(T.size===2&&pin){ const [a,b]=[...T.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), x=(a[0]+b[0])/2, y=(a[1]+b[1])/2, s=(R.view||fitView()).w/svg.getBoundingClientRect().width; panBy((pin.x-x)*s,(pin.y-y)*s); const c=svgPt({clientX:x,clientY:y}); zoomBy(d/pin.d,c.x,c.y); pin={d,x,y}; } },true);
  const end=e=>{ panStart=null; T.delete(e.pointerId); if(T.size<2) pin=null; if(!T.size) R.pinching=false; }; svg.addEventListener('pointerup',end,true); svg.addEventListener('pointercancel',end,true);
}

/* Optymalizacja: maksymalnie dużo stołów z przejściami */
let optKind='p';
let optSrc='cur';
const optGuests=()=>room().tables.filter(t=>(t.type==='p'||t.type==='o')&&!t.k&&!t.koktajl);
/* Rozstawia obecne stoły (te same typy, numery, krzesła, opisy) – każdy rodzaj po kolei, od największych */
function optimizeExisting(o){ const r=room(), G=optGuests(), groups=new Map();
  G.forEach(t=>{ const k=[t.type,t.w,t.h,t.d,t.seats].join('|'); if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(t); });
  const order=[...groups.values()].sort((a,b)=>{ const A=t=>t.type==='o'?t.d*t.d:t.w*t.h; return A(b[0])-A(a[0]); }); const placed=[]; let lost=0;
  order.forEach(gr=>{ const t0=gr[0], res=optimize({...o,kind:t0.type,w:t0.w,h:t0.h,d:t0.d,seats:t0.seats,limit:gr.length,extraKeep:placed.slice(),keep:true});
    gr.forEach((t,i)=>{ const q=res.list[i]; if(!q){ lost++; return; } placed.push(Object.assign({},t,{x:Math.round(q.x),y:Math.round(q.y),rot:q.rot})); }); });
  return {placed,lost,total:G.length}; }
function optFields(){ document.querySelectorAll('#oSrc button').forEach(b=>b.classList.toggle('on',b.dataset.s===optSrc)); const cur=optSrc==='cur', G=optGuests();
  $('oCurInfo').textContent=cur?(G.length?`Program przestawi ${G.length} stołów, które są teraz na sali (te same wymiary, numery i krzesła), tak żeby zmieściły się z przejściami.`:'Na sali nie ma stołów dla gości – wybierz „Nowe stoły”.'):'';
  $('oTypes').hidden=cur; $('oSb').hidden=cur; const zn=zones().filter(z=>!z.type).length; $('oZinfo').textContent=zn?`stref bez stołów: ${zn}`:''; document.querySelectorAll('#oTypes button').forEach(b=>b.classList.toggle('on',b.dataset.k===optKind)); const p=optKind==='p'; $('oWb').hidden=!p||cur; $('oHb').hidden=!p||cur; $('oDb').hidden=p||cur; $('oJb').hidden=!p; if(!p&&+$('oS').value===6) $('oS').value=8; if(p&&+$('oS').value===8) $('oS').value=6; }
document.querySelectorAll('#oTypes button').forEach(b=>b.onclick=()=>{ optKind=b.dataset.k; optFields(); });
$('rOpt').onclick=()=>{ optSrc=optGuests().length?'cur':'new'; optFields(); $('optDlg').showModal(); };
document.querySelectorAll('#oSrc button').forEach(b=>b.onclick=()=>{ optSrc=b.dataset.s; optFields(); });
$('oZone').onclick=()=>{ $('optDlg').close(); startZone(false,false,'Bez stołów'); status('Zaznacz narożniki strefy, w której nie mogą stać stoły. Potem znowu Układ ▾ → Optymalizuj.'); };
function footprint(t){ const g=geom(t); let x0=-(t.w||t.d)/2,x1=-x0,y0=-(t.h||t.d)/2,y1=-y0; g.ch.forEach(c=>{ x0=Math.min(x0,c.x-22); x1=Math.max(x1,c.x+22); y0=Math.min(y0,c.y-22); y1=Math.max(y1,c.y+22); }); return {x0,x1,y0,y1}; }
function rotFp(f,rot){ return rot%180?{x0:f.y0,x1:f.y1,y0:f.x0,y1:f.x1}:f; }
function segRect(a,b,x0,y0,x1,y1){ for(let k=0;k<=60;k++){ const x=a[0]+(b[0]-a[0])*k/60, y=a[1]+(b[1]-a[1])*k/60; if(x>=x0&&x<=x1&&y>=y0&&y<=y1) return true; } return false; }
function rectFree(x0,y0,x1,y1,ctx){ const r=ctx.r;
  for(let i=0;i<=6;i++) for(let j=0;j<=6;j++){ const x=x0+(x1-x0)*i/6, y=y0+(y1-y0)*j/6; if(!polys(r).some(p=>inPoly(x,y,p.o))||inZone(x,y,r)) return false; }
  if(zones(r).some(z=>z.type!=='wall'&&z.outline.some(p=>p[0]>x0&&p[0]<x1&&p[1]>y0&&p[1]<y1))) return false;
  if(zones(r).some(z=>(z.type==='path'||z.type==='wall')&&z.outline.some((p,i)=>i&&segRect(z.outline[i-1],p,x0-z.w/2,y0-z.w/2,x1+z.w/2,y1+z.w/2)))) return false;
  if(polys(r).some(P=>P.o.some(p=>p[0]>x0&&p[0]<x1&&p[1]>y0&&p[1]<y1))) return false;
  return !ctx.block.some(b=>x0<b.x1&&x1>b.x0&&y0<b.y1&&y1>b.y0); }
function optimize(o){ const r=room(), keep=(o.keep?r.tables.filter(t=>t.k||t.type==='x'||t.type==='c'||t.koktajl):[]).concat(o.extraKeep||[]);
  const block=[]; walls().forEach(w=>doorsOn(w).forEach(m=>{ const D=o.door; block.push({x0:Math.min(m[0],m[2])-(w.h?0:D),x1:Math.max(m[0],m[2])+(w.h?0:D),y0:Math.min(m[1],m[3])-(w.h?D:0),y1:Math.max(m[1],m[3])+(w.h?D:0)}); }));
  const half=o.aisle/2; keep.forEach(t=>{ const f=t.type==='x'?{x0:-t.w/2,x1:t.w/2,y0:-t.h/2,y1:t.h/2}:rotFp(footprint(t),t.rot||0); block.push({x0:t.x+f.x0-half,x1:t.x+f.x1+half,y0:t.y+f.y0-half,y1:t.y+f.y1+half}); });
  const b=bounds(r), base={type:o.kind,seats:o.seats,...(o.kind==='o'?{d:o.d}:{w:o.w,h:o.h})}, ctx={r,block}, best={n:-1,list:[]};
  const old=JOIN; JOIN=new WeakMap();
  for(const rot of (o.kind==='o'?[0]:[0,90])){
    const solo=rotFp(footprint(base),rot); let fp=solo;
    if(o.join&&o.kind==='p'){ const mid={...base}; const capS=Math.floor(o.h/CHAIR); JOIN.set(mid,{r:1,l:1}); fp=rotFp(footprint(mid),rot); JOIN=new WeakMap(); void capS; }
    const fw=fp.x1-fp.x0, fh=fp.y1-fp.y0, sx=o.join&&o.kind==='p'&&!(rot%180)?o.w:fw+o.aisle, sy=o.join&&o.kind==='p'&&rot%180?o.w:fh+o.aisle;
    const stepsX=o.join&&!(rot%180)?Math.max(1,Math.round(fw/20)):6, stepsY=o.join&&rot%180?Math.max(1,Math.round(fh/20)):6;
    for(let ox=0;ox<stepsX;ox++) for(let oy=0;oy<stepsY;oy++){ const list=[], used=[];
      const x0s=b.x0+o.gap-fp.x0+ox*sx/stepsX, y0s=b.y0+o.gap-fp.y0+oy*sy/stepsY;
      for(let y=y0s;y+fp.y1+o.gap<=b.y1+1;y+=sy){ let run=0;
        for(let x=x0s;x+fp.x1+o.gap<=b.x1+1;x+=sx){
          const okA=rectFree(x+fp.x0-o.gap,y+fp.y0-o.gap,x+fp.x1+o.gap,y+fp.y1+o.gap,{r,block:[]})&&rectFree(x+fp.x0,y+fp.y0,x+fp.x1,y+fp.y1,{r,block:block.concat(used)});
          if(o.join&&o.kind==='p'){ if(okA&&run<o.row){ list.push({x,y,rot}); run++; } else { if(run){ x+=o.aisle; } run=0; } }
          else if(okA) list.push({x,y,rot});
        }
        if(o.join) list.forEach(q=>{ if(q.y===y) used.push({x0:q.x+fp.x0-half,x1:q.x+fp.x1+half,y0:q.y+fp.y0-half,y1:q.y+fp.y1+half}); });
      }
      if(o.limit&&list.length>o.limit) list.length=o.limit; if(list.length>best.n) best.n=list.length, best.list=list; if(o.limit&&best.n>=o.limit) break;
    } }
  JOIN=old;
  return {keep,list:best.list,base}; }
$('optForm').addEventListener('submit',e=>{ if(e.submitter&&e.submitter.value==='cancel') return;
  const n=(id,lo,hi)=>Math.min(hi,Math.max(lo,Math.round(+$(id).value)||lo));
  const o={kind:optKind,w:n('oW',40,600),h:n('oH',40,300),d:n('oD',40,400),seats:Math.min(40,Math.max(0,Math.round(+$('oS').value)||0)),aisle:n('oA',40,300),gap:Math.min(300,Math.max(0,Math.round(+$('oG').value)||0)),door:Math.min(500,Math.max(0,Math.round(+$('oDr').value)||0)),join:$('oJ').checked&&optKind==='p',keep:$('oKeep').checked,row:5};
  status('Liczę najlepsze ustawienie…');
  if(optSrc==='cur'){ setTimeout(()=>{ const r=room(), G=optGuests(); if(!G.length){ status('Na sali nie ma stołów do przestawienia.',true); return; } const res=optimizeExisting(o);
      if(!res.placed.length){ status('Przy tych ustawieniach żaden stół się nie mieści. Zmniejsz przejście albo odstęp od ściany.',true); return; }
      const ids=new Set(G.map(t=>t.id)), byId=new Map(res.placed.map(t=>[t.id,t])); r.tables.forEach(t=>{ const q=byId.get(t.id); if(q){ t.x=q.x; t.y=q.y; t.rot=q.rot; delete t.grp; } });
      setPick(null); changed(); const box=$('rAdvice'); box.hidden=false;
      box.innerHTML=`<div class="adt"><b>Przestawiono ${res.placed.length} z ${res.total} stołów</b><button type="button" id="adKeep" class="primary">Zostaw</button><button type="button" id="adUndo" class="btn">Cofnij</button></div><div>${res.lost?`<b>${res.lost} stołów się nie zmieściło – zostały na starym miejscu (mogą nachodzić).</b> `:''}Przejście ${o.aisle} cm, od ściany ${o.gap} cm, przy drzwiach ${o.door} cm. Strefy bez stołów i parkiety zostały puste.</div>`;
      $('adKeep').onclick=()=>{box.hidden=true;}; $('adUndo').onclick=()=>{ box.hidden=true; histUndo(); }; void ids; },30); return; }
  setTimeout(()=>{ const r=room(), res=optimize(o); if(!res.list.length){ status('Przy tych ustawieniach żaden stół się nie mieści. Zmniejsz przejście albo odstęp od ściany.',true); return; }
    R.undo={hall:r.id,snap:snapRoom(r)}; R.zoneSel=null; r.tables=res.keep.slice(); let no=Math.max(0,...res.keep.filter(t=>t.type==='p'||t.type==='o').map(t=>t.no||0));
    const cntK=res.keep.length; res.list.forEach((q,i)=>r.tables.push({id:Date.now()+'o'+i,no:++no,...res.base,x:Math.round(q.x),y:Math.round(q.y),rot:q.rot})); r.nextNo=no+1; setPick(null); changed();
    const seats=R.seats.filter(s=>!s.k).length, box=$('rAdvice'); box.hidden=false;
    box.innerHTML=`<div class="adt"><b>Optymalizacja: ${res.list.length} stołów, ${seats} miejsc</b><span class="grow"></span><button type="button" id="adKeep" class="primary">Zostaw</button><button type="button" id="adUndo" class="btn">Cofnij</button></div><div>Przejście ${o.aisle} cm, od ściany ${o.gap} cm, przy drzwiach ${o.door} cm${cntK?`, zostawiono ${cntK} stołów K i przedmiotów`:''}${o.join?', rzędy po 5 stołów':''}. Możesz jeszcze przesunąć pojedyncze stoły.</div>`;
    $('adKeep').onclick=()=>{box.hidden=true;R.undo=null;}; $('adUndo').onclick=()=>{ const h=halls().halls.find(x=>x.id===R.undo.hall); if(h) Object.assign(h,JSON.parse(R.undo.snap)); R.undo=null; box.hidden=true; setPick(null); changed(); };
    status(`Rozstawiono ${res.list.length} stołów.`); },30); });

/* Wymiarowanie: odległości od ścian i miarka */
const M={on:false,a:null,cur:null,fixed:null};
function itemBox(t){ let w,h; if(t.type==='o') w=h=t.d; else if(t.type==='c') w=h=40; else { w=t.w; h=t.h; }
  const a=(t.rot||0)*Math.PI/180, c=Math.abs(Math.cos(a)), s=Math.abs(Math.sin(a)), W=w*c+h*s, H=w*s+h*c; return {x0:t.x-W/2,x1:t.x+W/2,y0:t.y-H/2,y1:t.y+H/2}; }
function edges(){ const out=[]; polys().forEach(P=>P.o.forEach((p,i)=>{ const q=P.o[(i+1)%P.o.length]; out.push([p,q]); })); return out; }
function ray(x,y,dx,dy){ let best=null; edges().forEach(([a,b])=>{ if(dx&&a[0]===b[0]){ const t=(a[0]-x)/dx; if(t>0.5&&y>=Math.min(a[1],b[1])-.5&&y<=Math.max(a[1],b[1])+.5&&(!best||t<best)) best=t; } if(dy&&a[1]===b[1]){ const t=(a[1]-y)/dy; if(t>0.5&&x>=Math.min(a[0],b[0])-.5&&x<=Math.max(a[0],b[0])+.5&&(!best||t<best)) best=t; } }); return best; }
function corner(x,y,dx,dy,k){ // znak kąta prostego przy ścianie
  const s=k, px=-dy, py=dx; return `<path class="ang" d="M${x-dx*s} ${y-dy*s} L${x-dx*s+px*s} ${y-dy*s+py*s} L${x+px*s} ${y+py*s}"/>`; }
function dimLine(x1,y1,x2,y2,k,ang,ed){ const L=Math.hypot(x2-x1,y2-y1); if(L<1) return ''; const dx=(x2-x1)/L, dy=(y2-y1)/L, mx=(x1+x2)/2, my=(y1+y2)/2, lab=(L/100).toFixed(2).replace('.',',')+' m';
  return `<line class="dim" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="dimt" x1="${x1-dy*k}" y1="${y1+dx*k}" x2="${x1+dy*k}" y2="${y1-dx*k}"/>${ang?corner(x2,y2,dx,dy,k*1.3):`<line class="dimt" x1="${x2-dy*k}" y1="${y2+dx*k}" x2="${x2+dy*k}" y2="${y2-dx*k}"/>`}<g transform="translate(${mx} ${my})"${ed?` class="dlab" data-ed="${ed}"`:''}><rect class="diml" x="${-lab.length*11-8}" y="-24" width="${lab.length*22+16}" height="40" rx="10"/><text class="dimx" y="8">${lab}</text></g>`; }
/* Klik w wymiar do ściany: wpisz dokładną odległość, przedmiot (z grupą) przesunie się */
function editDim(g){ const [dx,dy,d]=g.dataset.ed.split(',').map(Number), r=g.getBoundingClientRect(), old=document.getElementById('dimEd'); if(old) old.remove();
  const inp=document.createElement('input'); inp.id='dimEd'; inp.inputMode='decimal'; inp.value=(d/100).toFixed(2).replace('.',','); inp.title='Odległość do ściany w metrach – Enter zatwierdza, Esc anuluje';
  Object.assign(inp.style,{position:'fixed',left:(r.left+r.width/2-55)+'px',top:(r.top+r.height/2-18)+'px',width:'110px',height:'36px',zIndex:400,textAlign:'center',font:'800 17px "Libre Franklin",sans-serif',borderRadius:'10px',border:'3px solid #d3162a',background:'#fff',color:'#b0101f'});
  document.body.appendChild(inp); inp.focus(); inp.select(); let done=false;
  const fin=ok=>{ if(done) return; done=true; inp.remove(); if(!ok) return; const v=parseFloat(String(inp.value).replace(',','.')); if(!(v>=0)){ status('Wpisz odległość w metrach, np. 2,50.',true); return; }
    const shift=d-Math.round(v*100), items=room().tables.filter(t=>R.picks.has(t.id)); if(!items.length||!shift) return;
    const mx=dx*shift, my=dy*shift; if(!items.every(t=>inArea(t.x+mx,t.y+my))){ status('Tak daleko nie da się przesunąć – wyszłoby poza salę.',true); return; }
    items.forEach(t=>{ t.x+=mx; t.y+=my; }); changed(); status(`Ustawiono ${String(v.toFixed(2)).replace('.',',')} m od ściany.`); };
  inp.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); fin(true); } else if(e.key==='Escape'){ e.preventDefault(); fin(false); } }; inp.onblur=()=>fin(true); }
function wallDims(t){ const b=itemBox(t), cx=(b.x0+b.x1)/2, cy=(b.y0+b.y1)/2, k=14; let h='';
  [[b.x0,cy,-1,0],[b.x1,cy,1,0],[cx,b.y0,0,-1],[cx,b.y1,0,1]].forEach(([x,y,dx,dy])=>{ const d=ray(x,y,dx,dy); if(d&&d<4000) h+=dimLine(x,y,x+dx*d,y+dy*d,k,true,R.dragDims?null:`${dx},${dy},${d}`); }); return h; }
function snapPts(){ const pts=[]; room().tables.forEach(t=>{ const b=itemBox(t); [[b.x0,b.y0],[b.x1,b.y0],[b.x0,b.y1],[b.x1,b.y1],[(b.x0+b.x1)/2,b.y0],[(b.x0+b.x1)/2,b.y1],[b.x0,(b.y0+b.y1)/2],[b.x1,(b.y0+b.y1)/2],[t.x,t.y]].forEach(p=>pts.push(p)); }); polys().forEach(P=>P.o.forEach(p=>pts.push(p))); walls().forEach(w=>doorsOn(w).forEach(m=>{ pts.push([m[0],m[1]],[m[2],m[3]]); })); return pts; }
function snapTol(){ return (R.view||fitView()).w/70; }
function measureStart(p){ const tol=snapTol(); let best=null, bd=tol; snapPts().forEach(q=>{ const d=Math.hypot(q[0]-p.x,q[1]-p.y); if(d<bd){bd=d;best=q;} }); return best?{x:best[0],y:best[1],snap:true}:{x:Math.round(p.x),y:Math.round(p.y)}; }
function measureEnd(p){ if(!M.a) return measureStart(p); const tol=snapTol(), A=M.a;
  let best=null, bd=tol; snapPts().forEach(q=>{ const d=Math.hypot(q[0]-p.x,q[1]-p.y); if(d<bd){bd=d;best={x:q[0],y:q[1],snap:true};} }); if(best) return best;
  // blisko ściany: rzut prostopadły z punktu A
  for(const [a,b] of edges()){ if(a[0]===b[0]&&Math.abs(p.x-a[0])<tol&&A.y>=Math.min(a[1],b[1])&&A.y<=Math.max(a[1],b[1])) return {x:a[0],y:A.y,perp:true};
    if(a[1]===b[1]&&Math.abs(p.y-a[1])<tol&&A.x>=Math.min(a[0],b[0])&&A.x<=Math.max(a[0],b[0])) return {x:A.x,y:a[1],perp:true}; }
  return {x:Math.round(p.x),y:Math.round(p.y)}; }
function measureClick(p){ if(!M.a||M.fixed){ M.a=measureStart(p); M.fixed=null; M.cur=null; } else { M.fixed=measureEnd(p); const L=Math.hypot(M.fixed.x-M.a.x,M.fixed.y-M.a.y); status('Odległość: '+(L/100).toFixed(2).replace('.',',')+' m'+(M.fixed.perp?', prostopadle do ściany':'')+'. Kliknij, aby mierzyć od nowa.'); } drawDims(); }
function drawDims(){ const g=$('dimg'); if(!g) return; let h=''; const k=14;
  const t=R.dragDims||(R.sel&&!M.on?room().tables.find(x=>x.id===R.sel):null); if(t&&!R.draw) h+=wallDims(t);
  if(M.on){ const E=M.fixed||M.cur;
    if(M.a){ h+=`<circle class="mpt" cx="${M.a.x}" cy="${M.a.y}" r="12"/>`; if(E) h+=dimLine(M.a.x,M.a.y,E.x,E.y,k,!!E.perp); if(E&&!M.fixed){ const dx=Math.abs(E.x-M.a.x), dy=Math.abs(E.y-M.a.y); if(dx>1&&dy>1) h+=`<text class="mxy" x="${E.x+20}" y="${E.y-20}">↔ ${m2(dx)} ↕ ${m2(dy)}</text>`; } }
    else if(M.cur) h+=`<circle class="mpt hint" cx="${M.cur.x}" cy="${M.cur.y}" r="12"/>`; }
  g.innerHTML=h; }
function setMeasure(on){ M.on=on; M.a=M.cur=M.fixed=null; $('rMeasure').classList.toggle('on',on); $('rPlan').classList.toggle('measuring',on); if(on){ setPick(null); closeWall(); status('Miarka: kliknij punkt początkowy (krawędź stołu, kolumny, narożnik). Przy ścianie mierzy prostopadle.'); } drawPlan(); drawSide(); }
$('rMeasure').onclick=()=>setMeasure(!M.on);
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&M.on){ setMeasure(false); } });

/* Grupy scalonych stołów */
function groupOf2(t){ return t.grp?room().tables.filter(x=>x.grp===t.grp):[t]; }
function expandGroups(){ const r=room(), add=r.tables.filter(t=>t.grp&&!R.picks.has(t.id)&&r.tables.some(u=>R.picks.has(u.id)&&u.grp===t.grp)); add.forEach(t=>R.picks.add(t.id)); return add.length>0; }
function joinPairs(){ const p=room().tables.filter(t=>jk(t)), out=[];
  for(let i=0;i<p.length;i++) for(let j=i+1;j<p.length;j++){ const a=p[i], b=p[j]; if(jk(a)!==jk(b)||!parallel(a,b)) continue; if(endsOf(a).some(e=>endsOf(b).some(f=>Math.hypot(e.x-f.x,e.y-f.y)<=STYK))) out.push([a,b]); }
  return out; }
function autoGroup(moved){ const set=new Set(moved), r=room(); let any=false;
  joinPairs().forEach(([a,b])=>{ if(!set.has(a)&&!set.has(b)) return; if(a.grp&&a.grp===b.grp) return; const g=a.grp||b.grp||('g'+Date.now()+Math.floor(Math.random()*1e6)), olds=[a.grp,b.grp].filter(Boolean);
    r.tables.forEach(t=>{ if(t===a||t===b||(t.grp&&olds.includes(t.grp))) t.grp=g; }); any=true; });
  r.tables.forEach(t=>{ if(t.grp&&!r.tables.some(u=>u!==t&&u.grp===t.grp)) delete t.grp; });
  return any; }
function ungroup(t){ const g=groupOf2(t); g.forEach(x=>delete x.grp); setPick(t.id); changed(); status(`Rozgrupowano ${g.length} stoły. Każdy przeciągasz osobno.`); }
/* Dobudowa pomieszczenia */
function segNear(p,a,b){ const dx=b[0]-a[0], dy=b[1]-a[1], L=dx*dx+dy*dy||1, k=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.y-a[1])*dy)/L)); return {d:Math.hypot(p.x-a[0]-k*dx,p.y-a[1]-k*dy),x:a[0]+k*dx,y:a[1]+k*dy}; }
function nearWall(p){ let best=null; walls().forEach(w=>{ if(!(w.h||w.a[0]===w.b[0])) return; const s=segNear(p,w.a,w.b); if(!best||s.d<best.d) best={w,d:s.d,x:s.x,y:s.y}; }); return best&&best.d<=(R.view||fitView()).w/25?best:null; }
function buildOnWall(w,at){ const ax=w.h?0:1, lo=Math.min(w.a[ax],w.b[ax]), ds=doorsOn(w);
  let m=ds.length?ds.slice().sort((a,b)=>Math.abs((a[ax]+a[2+ax])/2-at)-Math.abs((b[ax]+b[2+ax])/2-at))[0]:null, made=false;
  if(!m){ const width=Math.min(100,Math.max(40,w.len-20)), dist=Math.max(0,Math.min(w.len-width,Math.round((at-lo-width/2)/5)*5)); m=[0,0,0,0]; placeDoor(m,w,dist,width); w.poly.m.push(m); made=true; }
  const ok=addExtra(w,m); if(!ok&&made){ w.poly.m.splice(w.poly.m.indexOf(m),1); drawPlan(); } return ok; }
function setBuild(on){ R.build=on; if(on&&M.on) setMeasure(false); $('rBuild').classList.toggle('on',on); $('rPlan').classList.toggle('measuring',on); status(on?'Kliknij ścianę, przy której dobudować pomieszczenie. Esc anuluje.':''); }
function buildAt(p){ const n=nearWall(p); if(!n){ status('Kliknij bliżej ściany, przy której ma być pomieszczenie.',true); return; } setBuild(false); buildOnWall(n.w,n.w.h?n.x:n.y); }
$('rBuild').onclick=()=>setBuild(!R.build);
document.addEventListener('keydown',e=>{ if(R.on&&e.key==='Escape'){ if(R.build) setBuild(false); hideCtx(); } });
/* Menu pod prawym przyciskiem */
/* Wyrównywanie i rozkładanie zaznaczonych (Ctrl/Shift + klik). Scalone grupy traktowane jak jeden stół. Bez obracania. */
function alignUnits(){ const sel=room().tables.filter(t=>R.picks.has(t.id)), m=new Map();
  sel.forEach(t=>{ const k=t.grp||t.id; if(!m.has(k)) m.set(k,[]); m.get(k).push(t); });
  return [...m.values()].map(ts=>{ const bs=ts.map(itemBox); return {ts,x0:Math.min(...bs.map(b=>b.x0)),x1:Math.max(...bs.map(b=>b.x1)),y0:Math.min(...bs.map(b=>b.y0)),y1:Math.max(...bs.map(b=>b.y1))}; }); }
const ODST=60; // minimalny odstęp między stołami po wyrównaniu (cm)
function spreadApart(U,mv,axis){ // axis: 'y' gdy wyrównano w poziomie (x), 'x' gdy w pionie – rozsuwa nachodzące
  const box=(u,d)=>({x0:u.x0+d[1],x1:u.x1+d[1],y0:u.y0+d[2],y1:u.y1+d[2]}), list=U.map(u=>{ const m=mv.find(x=>x[0]===u)||[u,0,0]; return {u,m}; });
  const A=axis==='y'?['y0','y1']:['x0','x1'], B=axis==='y'?['x0','x1']:['y0','y1'];
  list.sort((p,q)=>box(p.u,p.m)[A[0]]-box(q.u,q.m)[A[0]]);
  for(let i=1;i<list.length;i++){ const c=box(list[i].u,list[i].m);
    for(let j=0;j<i;j++){ const p=box(list[j].u,list[j].m); const overB=c[B[0]]<p[B[1]]+ODST&&c[B[1]]>p[B[0]]-ODST, overA=c[A[0]]<p[A[1]]+ODST;
      if(overB&&overA){ const need=p[A[1]]+ODST-c[A[0]]; list[i].m[axis==='y'?2:1]+=need; c[A[0]]+=need; c[A[1]]+=need; } } }
  return list.map(x=>x.m); }
function moveUnits(moves,msg){ const old=moves.map(([u])=>u.ts.map(t=>[t,t.x,t.y]));
  moves.forEach(([u,dx,dy])=>u.ts.forEach(t=>{ t.x=Math.round(t.x+dx); t.y=Math.round(t.y+dy); }));
  if(!moves.every(([u])=>u.ts.every(t=>inArea(t.x,t.y)))){ old.flat().forEach(([t,x,y])=>{ t.x=x; t.y=y; }); status('Nie da się – część stołów wyszłaby poza salę albo na parkiet.',true); drawPlan(); return; }
  changed(); status(msg); }
function alignDo(k){ const U=alignUnits(); if(U.length<2) return; const mv=[];
  if(k==='l'){ const v=Math.min(...U.map(u=>u.x0)); U.forEach(u=>mv.push([u,v-u.x0,0])); }
  if(k==='r'){ const v=Math.max(...U.map(u=>u.x1)); U.forEach(u=>mv.push([u,v-u.x1,0])); }
  if(k==='t'){ const v=Math.min(...U.map(u=>u.y0)); U.forEach(u=>mv.push([u,0,v-u.y0])); }
  if(k==='b'){ const v=Math.max(...U.map(u=>u.y1)); U.forEach(u=>mv.push([u,0,v-u.y1])); }
  if(k==='cy'){ const v=U.reduce((a,u)=>a+(u.y0+u.y1)/2,0)/U.length; U.forEach(u=>mv.push([u,0,v-(u.y0+u.y1)/2])); }
  if(k==='cx'){ const v=U.reduce((a,u)=>a+(u.x0+u.x1)/2,0)/U.length; U.forEach(u=>mv.push([u,v-(u.x0+u.x1)/2,0])); }
  if(k==='dx'||k==='dy'){ const a=k==='dx'?['x0','x1']:['y0','y1'], S=U.slice().sort((p,q)=>p[a[0]]-q[a[0]]), span=S[S.length-1][a[1]]-S[0][a[0]], tot=S.reduce((s,u)=>s+u[a[1]]-u[a[0]],0), gap=(span-tot)/(S.length-1);
    let pos=S[0][a[0]]; S.forEach(u=>{ const d=pos-u[a[0]]; mv.push([u,k==='dx'?d:0,k==='dy'?d:0]); pos+=u[a[1]]-u[a[0]]+gap; });
    return moveUnits(mv,`Rozłożono równo: odstęp ${m2(Math.max(0,gap))} m.`); }
  const axis=['l','r','cx'].includes(k)?'y':'x', fixed=spreadApart(U,mv,axis), moved=fixed.some((m,i)=>m!==mv[i]&&false);
  moveUnits(fixed,'Wyrównano '+U.length+' '+(U.length<5?'stoły':'stołów')+' (z odstępem min. '+m2(ODST)+' m). Ctrl+Z cofa.'); }
function gapDlg(){ const U=alignUnits(); if(U.length<2) return; const xs=U.map(u=>u.x0), ys=U.map(u=>u.y0), dir=Math.max(...xs)-Math.min(...xs)>=Math.max(...ys)-Math.min(...ys)?'dx':'dy', d=$('fcDlg');
  $('fcDT').textContent='📏 Odstęp między stołami'; $('fcDB').innerHTML=`<div class="prg"><label class="if"><span>Kierunek</span><select id="gpD"><option value="dx"${dir==='dx'?' selected':''}>w poziomie (od lewej)</option><option value="dy"${dir==='dy'?' selected':''}>w pionie (od góry)</option></select></label>
    <label class="if"><span>Odstęp między krawędziami (m)</span><input id="gpV" inputmode="decimal" value="1,50"></label><p class="note">Pierwszy stół zostaje na miejscu, kolejne ustawią się w równych odstępach. Stoły się nie obracają.</p></div>`;
  $('fcDOk').hidden=false; $('fcDOk').textContent='Ustaw'; $('fcDOk').onclick=()=>{ const v=Math.round(parseFloat(String($('gpV').value).replace(',','.'))*100); if(!(v>=0)) return $('gpV').focus(); const k=$('gpD').value; d.close(); $('fcDOk').textContent='Zapisz';
    const a=k==='dx'?['x0','x1']:['y0','y1'], S=alignUnits().sort((p,q)=>p[a[0]]-q[a[0]]); let pos=S[0][a[0]]; const mv=[]; S.forEach(u=>{ const dd=pos-u[a[0]]; mv.push([u,k==='dx'?dd:0,k==='dy'?dd:0]); pos+=u[a[1]]-u[a[0]]+v; });
    moveUnits(mv,`Ustawiono odstęp ${m2(v)} m między ${S.length} stołami.`); }; d.showModal(); $('gpV').focus(); $('gpV').select(); }
function hideCtx(){ const c=$('ctxMenu'); if(c) c.hidden=true; }
$('rPlan').addEventListener('contextmenu',e=>{ e.preventDefault(); if(R.draw) return; if(M.on) setMeasure(false); if(R.build) setBuild(false); closeWall();
  const p=svgPt(e), g=e.target.closest('.tb'), t=g?room().tables.find(x=>x.id===g.dataset.id):null, nw=nearWall(p), clip=halls().clip, it=[];
  if(t){ if(!R.picks.has(t.id)){ setPick(t.id); expandGroups(); R.sel=t.id; drawPlan(); drawSide(); }
    it.push(['Obróć',()=>{t.rot=((t.rot||0)+45)%360;changed();}],['Powiel',()=>{ const r=room(),c={...t,id:Date.now()+'c'+Math.floor(Math.random()*999),x:t.x+60,y:t.y+60}; delete c.grp; if(t.type==='p'||t.type==='o')c.no=freeNo(r); r.tables.push(c);setPick(c.id);changed(); }],['Kopiuj',copySel]);
    if(t.type==='p'||t.type==='o') it.push(['Przypisz grupy do stołu…',()=>openAssign(t)]);
    if(t.grp&&groupOf2(t).length>1) it.push([`Rozgrupuj (${groupOf2(t).length} stoły)`,()=>ungroup(t)]);
    if(alignUnits().length>1) it.push(['🔢 Ponumeruj zaznaczone po kolei',()=>renumber(true)]);
    if(alignUnits().length>1) it.push(null,['⇤ Wyrównaj do lewej',()=>alignDo('l')],['⇥ Wyrównaj do prawej',()=>alignDo('r')],['⤒ Wyrównaj do góry',()=>alignDo('t')],['⤓ Wyrównaj do dołu',()=>alignDo('b')],['↔ Środki w jednej linii poziomej',()=>alignDo('cy')],['↕ Środki w jednej linii pionowej',()=>alignDo('cx')],['⋯ Rozłóż równo w poziomie',()=>alignDo('dx')],['⋮ Rozłóż równo w pionie',()=>alignDo('dy')],['📏 Ustaw odstęp między nimi…',gapDlg],null);
    it.push(['Usuń ten',()=>{ R.picks=new Set([t.id]); delSel(); }],null); }
  it.push(['Wstaw przedmiot tutaj…',()=>{ drawIns(); $('iN').value=1; R.insAt={x:p.x,y:p.y}; $('insDlg').showModal(); }]);
  if(clip&&clip.length) it.push([`Wklej tutaj (${clip.length})`,()=>{ R.mouse={x:p.x,y:p.y}; pasteClip(); }]);
  if(nw) it.push(['Dobuduj pomieszczenie przy tej ścianie',()=>buildOnWall(nw.w,nw.w.h?nw.x:nw.y)]);
  it.push(['Miarka od tego punktu',()=>{ setMeasure(true); measureClick(p); }]);
  const c=$('ctxMenu'); c.innerHTML=it.map((x,i)=>x?`<button type="button" data-i="${i}">${esc(x[0])}</button>`:'<hr>').join('');
  c.querySelectorAll('button').forEach(b=>b.onclick=()=>{ hideCtx(); it[+b.dataset.i][1](); });
  const box=$('rPlan').parentElement.getBoundingClientRect(); c.hidden=false; const cr=c.getBoundingClientRect();
  c.style.left=Math.max(4,Math.min(box.width-cr.width-4,e.clientX-box.left))+'px'; c.style.top=Math.max(4,Math.min(box.height-cr.height-4,e.clientY-box.top))+'px'; });
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('#ctxMenu')) hideCtx(); },true);

/* Kolizje: słup, inne stoły, ściana */
function hitBox(t){ if(t.type==='p'||t.type==='o'){ if(((t.rot||0)%90)===0){ const f=rotFp(footprint(t),t.rot||0); return {x0:t.x+f.x0,x1:t.x+f.x1,y0:t.y+f.y0,y1:t.y+f.y1}; } const b=itemBox(t); return {x0:b.x0-44,x1:b.x1+44,y0:b.y0-44,y1:b.y1+44}; } return itemBox(t); }
const ovl=(a,b,m=1)=>a.x0<b.x1-m&&a.x1>b.x0+m&&a.y0<b.y1-m&&a.y1>b.y0+m;
function hitInfo(){ const r=room(), T=r.tables, ids=new Set(), wl=[], E=edges();
  const box=new Map(T.map(t=>[t,hitBox(t)])), top=new Map(T.map(t=>[t,itemBox(t)]));
  for(let i=0;i<T.length;i++){ const a=T[i];
    for(let j=i+1;j<T.length;j++){ const b=T[j]; if(a.grp&&a.grp===b.grp) continue; const ax=a.type==='x', bx=b.type==='x';
      const hit=ax&&bx?ovl(top.get(a),top.get(b)):ax?ovl(top.get(a),box.get(b)):bx?ovl(box.get(a),top.get(b)):ovl(top.get(a),top.get(b),2);
      if(hit){ ids.add(a.id); ids.add(b.id); } }
    const q=box.get(a); E.forEach(e=>{ if(segBox(e[0],e[1],q.x0+1,q.y0+1,q.x1-1,q.y1-1)){ ids.add(a.id); if(!wl.includes(e)) wl.push(e); } }); }
  return {ids,walls:wl}; }
function liveHits(){ const H=hitInfo(), svg=$('rPlan'); svg.querySelectorAll('.tb').forEach(n=>n.classList.toggle('hit',H.ids.has(n.dataset.id)));
  const g=svg.querySelector('#hitg'); if(g) g.innerHTML=H.walls.map(e=>`<line class="hitw" x1="${e[0][0]}" y1="${e[0][1]}" x2="${e[1][0]}" y2="${e[1][1]}"/>`).join(''); }
/* Przypisanie grup do stołu */
let asgT=null;
function openAssign(t){ if(!S){ status('Najpierw wczytaj kolorowankę.',true); return; } asgT=t; const today=new Set(R.ev.filter(e=>e.inRoom).map(e=>norm(e.name))), cur=new Set(t.only||[]);
  const all=[...S.groups.entries()].sort((a,b)=>(today.has(b[0])-today.has(a[0]))||a[1].name.localeCompare(b[1].name,'pl'));
  $('asgTitle').textContent=`Stół ${t.k?'K':''}${t.no}: które grupy mogą tu siedzieć`;
  $('asgList').innerHTML=all.map(([k,g])=>`<label class="asgi${today.has(k)?' td':''}"><input type="checkbox" value="${esc(k)}"${cur.has(k)?' checked':''}><i style="background:${g.color}"></i><span>${esc(g.name)}</span>${today.has(k)?'<em>w tej sali tego dnia</em>':''}</label>`).join('')||'<p class="note">Brak grup w tej kolorowance.</p>';
  $('asgDlg').showModal(); }
$('asgClear').onclick=()=>$('asgList').querySelectorAll('input').forEach(i=>i.checked=false);
$('asgForm').addEventListener('submit',e=>{ if(e.submitter&&e.submitter.value==='cancel') return; const t=asgT; if(!t) return;
  const v=[...$('asgList').querySelectorAll('input:checked')].map(i=>i.value); if(v.length) t.only=v; else delete t.only; changed();
  status(v.length?`Stół ${t.no}: tylko ${v.length===1?'1 grupa':v.length+' grupy'}. Inne grupy go omijają.`:`Stół ${t.no}: może siedzieć każda grupa.`); });
function segBox(a,b,x0,y0,x1,y1){ let t0=0,t1=1; const dx=b[0]-a[0], dy=b[1]-a[1];
  for(const [p,q] of [[-dx,a[0]-x0],[dx,x1-a[0]],[-dy,a[1]-y0],[dy,y1-a[1]]]){ if(p===0){ if(q<0) return false; } else { const r=q/p; if(p<0){ if(r>t1) return false; if(r>t0) t0=r; } else { if(r<t0) return false; if(r<t1) t1=r; } } }
  return true; }

/* Przedmiot o dowolnym kształcie: rysowanie punktami jak parkiet */
function startItemDraw(it){ closeWall(); setPick(null); R.zoneSel=null; R.draw={pts:[],cur:null,mode:'zone',item:it}; $('rDrawBar').hidden=false; $('rPathWl').hidden=true; $('rDrawOk').textContent='Gotowe'; drawPlan(); drawZoneSketch(); status(`Rysujesz: ${it.label}. Klikaj narożniki, zamknij pierwszym punktem albo „Gotowe”. Esc/Anuluj przerywa.`); }
function closeItemDraw(){ const d=R.draw, a=d.pts; let A=0; a.forEach((p,i)=>{const q=a[(i+1)%a.length]; A+=p[0]*q[1]-q[0]*p[1];});
  if(a.length<3||Math.abs(A)<200){ status('Zaznacz co najmniej 3 narożniki przedmiotu.',true); return; }
  const xs=a.map(p=>p[0]), ys=a.map(p=>p[1]), x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys), cx=Math.round((x0+x1)/2), cy=Math.round((y0+y1)/2), r=room();
  const t={id:Date.now()+'k'+Math.floor(Math.random()*999),type:'x',x:cx,y:cy,rot:0,w:Math.max(20,x1-x0),h:Math.max(20,y1-y0),poly:a.map(p=>[p[0]-cx,p[1]-cy]),label:d.item.label,no:9000+r.tables.length};
  if(d.item.opis) t.opis=d.item.opis; r.tables.push(t); R.draw=null; $('rDrawBar').hidden=true; setPick(t.id); changed(); status(`Dodano: ${t.label} (${m2(t.w)} × ${m2(t.h)} m).`); }
/* Sprzątanie sali: usuwa stoły i krzesła, zostawia słupy i przedmioty; można cofnąć */
const CLR=[
  ['stoly','🍽️','Stoły z krzesłami','prostokątne, okrągłe, koktajlowe',r=>r.tables.filter(t=>t.type!=='x'&&t.type!=='c').length,r=>{ r.tables=r.tables.filter(t=>t.type==='x'||t.type==='c'); },true],
  ['krzesla','🪑','Tylko krzesła','stoły zostają puste, znikają też pojedyncze krzesła',r=>r.tables.filter(t=>t.type==='c'||(t.type!=='x'&&t.seats>0)).length,r=>{ r.tables=r.tables.filter(t=>t.type!=='c'); r.tables.forEach(t=>{ if(t.type!=='x') t.seats=0; }); }],
  ['szwed','🥗','Szwedzkie stoły i bufety','',r=>r.tables.filter(t=>t.type==='x'&&isSzwed(t)).length,r=>{ r.tables=r.tables.filter(t=>!(t.type==='x'&&isSzwed(t))); }],
  ['slupy','🏛️','Słupy','',r=>r.tables.filter(t=>t.type==='x'&&!isSzwed(t)&&/^słup/i.test(t.label||'')).length,r=>{ r.tables=r.tables.filter(t=>!(t.type==='x'&&!isSzwed(t)&&/^słup/i.test(t.label||''))); }],
  ['przedm','🎤','Inne przedmioty','scena, DJ, tort, dekoracje…',r=>r.tables.filter(t=>t.type==='x'&&!isSzwed(t)&&!/^słup/i.test(t.label||'')).length,r=>{ r.tables=r.tables.filter(t=>!(t.type==='x'&&!isSzwed(t)&&!/^słup/i.test(t.label||''))); }],
  ['parkiet','🟫','Parkiety','',r=>zones(r).filter(z=>!z.type).length,r=>{ r.zones=zones(r).filter(z=>z.type); }],
  ['sciezki','〰️','Ścieżki','',r=>zones(r).filter(z=>z.type==='path').length,r=>{ r.zones=zones(r).filter(z=>z.type!=='path'); }],
  ['przep','🚪','Przepierzenia','razem z drzwiami',r=>zones(r).filter(z=>z.type==='wall').length,r=>{ r.zones=zones(r).filter(z=>z.type!=='wall'); }],
  ['przyp','👥','Przypisania grup i gości','stoły zostają, znika tylko rozsadzenie',r=>r.tables.filter(t=>t.grp||(t.only&&t.only.length)).length+Object.keys(r.miejsca||{}).length,r=>{ r.tables.forEach(t=>{ delete t.grp; delete t.only; }); r.miejsca={}; }],
  ['extras','➕','Dobudowane pomieszczenia','obrys głównej sali zostaje',r=>(r.extras||[]).length,r=>{ r.extras=[]; }]];
$('rClear').onclick=()=>{ const r=room(), av=CLR.filter(c=>c[4](r));
  if(!av.length){ status('Na tej sali nie ma nic do usunięcia.'); return; }
  $('clrList').innerHTML=av.map(c=>`<label class="clri"><input type="checkbox" value="${c[0]}"${c[6]?' checked':''}><span class="clic">${c[1]}</span><span><b>${c[2]}</b>${c[3]?`<small>${c[3]}</small>`:''}</span><em>${c[4](r)}</em></label>`).join('');
  $('clrDlg').showModal(); };
$('clrOk').onclick=()=>{ const r=room(), pick=[...document.querySelectorAll('#clrList input:checked')].map(x=>x.value); if(!pick.length){ $('clrDlg').close(); return; }
  R.undo={hall:r.id,snap:snapRoom(r)}; const und={tryb:r.tryb,miejsca:JSON.stringify(r.miejsca||{})}; const names=[];
  CLR.filter(c=>pick.includes(c[0])).forEach(c=>{ names.push(c[2].toLowerCase()+' ('+c[4](r)+')'); c[5](r); });
  if(pick.includes('stoly')&&!r.tables.some(t=>t.type!=='x')) r.nextNo=1;
  $('clrDlg').close(); setPick(null); R.zoneSel=null; changed();
  const box=$('rAdvice'); box.hidden=false; box.innerHTML=`<div class="adt"><b>Usunięto: ${esc(names.join(', '))}</b><button type="button" id="adKeep" class="primary">OK</button><button type="button" id="adUndo" class="btn">Cofnij</button></div>`;
  $('adKeep').onclick=()=>{box.hidden=true;R.undo=null;}; $('adUndo').onclick=()=>{ const h=halls().halls.find(x=>x.id===R.undo.hall); if(h){ Object.assign(h,JSON.parse(R.undo.snap)); h.miejsca=JSON.parse(und.miejsca); } R.undo=null; box.hidden=true; setPick(null); changed(); status('Przywrócono salę.'); }; };
document.querySelectorAll('.rmenu').forEach(d=>{ d.addEventListener('click',e=>{ if(e.target.closest('.rmpop button')) d.open=false; }); d.addEventListener('toggle',()=>{ if(d.open) document.querySelectorAll('.rmenu').forEach(o=>{ if(o!==d) o.open=false; }); }); });
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('.rmenu')) document.querySelectorAll('.rmenu[open]').forEach(d=>d.open=false); });

/* Krzesła dla scalonego stołu: rozkład wokół całości (najpierw długie boki, potem wolne końce) */
function seatGroup(t,N){ const g=groupOf2(t).filter(x=>x.type==='p'); if(!g.length) return; computeJoins();
  const cap=g.map(x=>{ const capL=Math.max(1,Math.floor(x.w/CHAIR)), capS=Math.floor(x.h/CHAIR), bl=JOIN.get(x)||{}; return {t:x,L:2*capL,E:(bl.r?0:capS)+(bl.l?0:capS),n:0}; });
  let left=N;
  while(left>0){ const c=cap.filter(c=>c.n<c.L); if(!c.length) break; c.sort((a,b)=>a.n/a.L-b.n/b.L)[0].n++; left--; }
  while(left>0){ const c=cap.filter(c=>c.n<c.L+c.E); if(!c.length) break; c.sort((a,b)=>(a.n-a.L)-(b.n-b.L))[0].n++; left--; }
  cap.forEach(c=>c.t.seats=c.n); changed();
  status(left>0?`Zmieściło się ${N-left} krzeseł, zabrakło miejsca na ${left}. Dosuń kolejny stół albo zmniejsz liczbę.`:`${N} krzeseł rozstawionych wokół scalonego stołu (${g.length} stoły).`, left>0); }

/* Podgląd planu sali dla innych działów (teczka imprezy, mail): SVG z wbudowanym stylem */
window.hallSnapshot=id=>{ const H=halls(), h=H.halls.find(x=>x.id===id); if(!h) return null;
  const a=H.active, v0=R.view, t0=R.time, p0=R.picks; H.active=id; R.view=null; R.time=-99; R.picks=new Set(); simulate(); drawPlan();
  let svg=$('rPlan').outerHTML; const seats=R.seats.filter(s=>!s.k).length;
  H.active=a; R.view=v0; R.time=t0; R.picks=p0; simulate(); drawPlan();
  svg=svg.replace(/^<svg/,'<svg xmlns="http://www.w3.org/2000/svg"').replace(/>/,`><style>${PLAN_CSS}</style>`);
  return {svg,name:h.name,seats,tables:h.tables.filter(t=>t.type==='p'||t.type==='o').length}; };
window.hallOpen=id=>{ const H=halls(); if(!H.halls.some(x=>x.id===id)) return; H.active=id; R.view=null; $('navS').click(); refreshRoom(); };
window.hallList=()=>halls().halls.map(h=>({id:h.id,name:h.name}));

function isSzwed(t){ return t&&t.type==='x'&&(t.szwed||/bufet|szwed/i.test(t.label||'')); }
window.isSzwed=isSzwed;
