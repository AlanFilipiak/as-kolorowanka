'use strict';
/* Winietki: szablony (edytor), korespondencja seryjna (dania / goście), druk A6 (4 na A4, 8 na A3) i mini */
(()=>{
const ROZM={a5p:{n:'A5 pion',w:148,h:210},a6p:{n:'A6 pion',w:105,h:148},a6l:{n:'A6 poziom',w:148,h:105},tent:{n:'Mini namiocik 9×5 cm',w:90,h:50,tent:true},mini:{n:'Mini płaska 8,5×5,5 cm',w:85,h:55}};
const FONTY=[["'Libre Franklin',Arial,sans-serif",'Bezszeryfowa'],["Georgia,'Times New Roman',serif",'Szeryfowa (Georgia)'],["'Segoe Script','Brush Script MT','Lucida Handwriting',cursive",'Odręczna'],["'Trebuchet MS',Verdana,sans-serif",'Zaokrąglona']];
const POLA_D=[['danie','Nazwa dania'],['opis','Opis dania'],['kategoria','Kategoria'],['ikona','Ikona kategorii'],['alergeny','Alergeny (numery)'],['alergeny_nazwy','Alergeny (nazwy)'],['posilek','Posiłek'],['data','Data']];
const POLA_K=[['naglowek','Nagłówek (np. nazwa wydarzenia)'],['nazwa','Nazwa grupy'],['posilki','Posiłki – nazwy (kolumna)'],['godz_lista','Posiłki – „godz. 09:00” (kolumna)'],['stol','Numer stołu'],['godziny','Godziny posiłków (Ś/O/K)'],['sniadanie','Śniadanie – godz.'],['obiad','Obiad – godz.'],['kolacja','Kolacja – godz.'],['odstepstwa','Odstępstwa (data + zmiana)'],['termin','Termin pobytu'],['rodzaj','Rodzaj'],['osoby','Liczba osób']];
const POLA_G=[['imie','Imię i nazwisko'],['stol','Numer stołu'],['miejsce','Miejsce'],['lp','Lp.']];
const fid=()=>'f'+Date.now().toString(36)+Math.floor(Math.random()*1e4);
const WZORY=[
 {id:'w_eleg',name:'Elegancki',size:'a6l',bg:'#fbf7ef',ramka:'podwojna',rc:'#b8975a',fields:[
  {id:'a',x:12,y:22,w:124,h:34,t:'{danie}',f:FONTY[1][0],s:26,b:1,al:'center',va:'middle',c:'#3b2f1e',fit:1},
  {id:'b',x:30,y:58,w:88,h:1,t:'',bg:'#b8975a'},
  {id:'c',x:14,y:62,w:120,h:18,t:'{opis}',f:FONTY[1][0],s:12,i:1,al:'center',va:'top',c:'#5b4a33',fit:1},
  {id:'d',x:14,y:86,w:120,h:9,t:'Alergeny: {alergeny_nazwy}',f:FONTY[0][0],s:8,al:'center',va:'middle',c:'#7a6a55',fit:1,alg:1}]},
 {id:'w_nowo',name:'Nowoczesny',size:'a6l',bg:'#ffffff',ramka:'brak',fields:[
  {id:'a',x:0,y:0,w:12,h:105,t:'',bg:'#2ecc8a'},
  {id:'b',x:20,y:12,w:30,h:26,t:'{ikona}',s:40,al:'left',va:'middle'},
  {id:'c',x:20,y:40,w:118,h:30,t:'{danie}',f:FONTY[0][0],s:24,b:1,al:'left',va:'top',c:'#10223a',fit:1},
  {id:'d',x:20,y:72,w:118,h:14,t:'{opis}',f:FONTY[0][0],s:11,al:'left',va:'top',c:'#4a5a70',fit:1},
  {id:'e',x:20,y:90,w:118,h:8,t:'{kategoria} · alergeny: {alergeny}',f:FONTY[0][0],s:8,al:'left',va:'middle',c:'#2a8a5f',fit:1,alg:1}]},
 {id:'w_kolo',name:'Kolonijny',size:'a6p',bg:'#fff6d6',ramka:'zaokr',rc:'#f5a623',fields:[
  {id:'a',x:10,y:14,w:85,h:34,t:'{ikona}',s:56,al:'center',va:'middle'},
  {id:'b',x:8,y:54,w:89,h:40,t:'{danie}',f:FONTY[3][0],s:26,b:1,al:'center',va:'middle',c:'#10314b',fit:1},
  {id:'c',x:10,y:98,w:85,h:26,t:'{opis}',f:FONTY[3][0],s:13,al:'center',va:'top',c:'#5a4a20',fit:1},
  {id:'d',x:10,y:130,w:85,h:9,t:'Alergeny: {alergeny}',f:FONTY[0][0],s:9,al:'center',va:'middle',c:'#8a6a20',fit:1,alg:1}]},
 {id:'w_wesele',name:'Weselny (goście)',size:'tent',bg:'#ffffff',ramka:'cienka',rc:'#c9a96e',fields:[
  {id:'a',x:5,y:8,w:80,h:26,t:'{imie}',f:FONTY[2][0],s:20,al:'center',va:'middle',c:'#3b2f1e',fit:1},
  {id:'b',x:5,y:36,w:80,h:8,t:'stół {stol}',f:FONTY[1][0],s:9,al:'center',va:'middle',c:'#8a7350'}]}];
const WZORY_K=[
 {id:'wk_eleg',name:'Grupa – elegancka (A5)',size:'a5p',bg:'#fbf7ef',ramka:'podwojna',rc:'#b8975a',orn:'narozniki',oc:'#b8975a',fields:[
  {id:'a',x:14,y:30,w:120,h:58,t:'{nazwa}',f:FONTY[1][0],s:34,b:1,al:'center',va:'middle',c:'#3b2f1e',fit:1},
  {id:'b',x:44,y:94,w:60,h:.6,t:'',bg:'#b8975a'},
  {id:'c',x:14,y:99,w:120,h:14,t:'stół {stol}',f:FONTY[1][0],s:20,i:1,al:'center',va:'middle',c:'#8a7350',fit:1},
  {id:'d',x:24,y:118,w:100,h:40,t:'{godziny}',f:FONTY[1][0],s:16,al:'center',va:'middle',c:'#3b2f1e',fit:1},
  {id:'e',x:14,y:164,w:120,h:34,t:'Zmiany:\n{odstepstwa}',f:FONTY[0][0],s:10,al:'center',va:'bottom',c:'#7a6a55',fit:1}]},
 {id:'wk_nowo',name:'Grupa – nowoczesna (A5)',size:'a5p',bg:'#ffffff',ramka:'brak',orn:'brak',fields:[
  {id:'a',x:0,y:0,w:148,h:14,t:'',bg:'#2ecc8a'},
  {id:'b',x:12,y:28,w:124,h:62,t:'{nazwa}',f:FONTY[0][0],s:34,b:1,al:'left',va:'middle',c:'#10223a',fit:1},
  {id:'c',x:12,y:94,w:124,h:14,t:'Stół {stol}',f:FONTY[0][0],s:20,b:1,al:'left',va:'middle',c:'#2a8a5f',fit:1},
  {id:'d',x:12,y:114,w:124,h:44,t:'{godziny}',f:FONTY[0][0],s:17,al:'left',va:'top',c:'#10223a',fit:1},
  {id:'e',x:12,y:164,w:124,h:36,t:'{odstepstwa}',f:FONTY[0][0],s:10,al:'left',va:'bottom',c:'#4a5a70',fit:1}]},
 {id:'wk_kolo',name:'Grupa – kolonijna (A5)',size:'a5p',bg:'#fff6d6',ramka:'zaokr',rc:'#f5a623',orn:'gwiazdki',oc:'#f5a623',fields:[
  {id:'a',x:12,y:26,w:124,h:64,t:'{nazwa}',f:FONTY[3][0],s:34,b:1,al:'center',va:'middle',c:'#10314b',fit:1},
  {id:'c',x:34,y:96,w:80,h:16,t:'stół {stol}',f:FONTY[3][0],s:20,b:1,al:'center',va:'middle',c:'#ffffff',bg:'#f5a623',fit:1},
  {id:'d',x:18,y:118,w:112,h:42,t:'{godziny}',f:FONTY[3][0],s:17,al:'center',va:'middle',c:'#10314b',fit:1},
  {id:'e',x:14,y:166,w:120,h:32,t:'{odstepstwa}',f:FONTY[0][0],s:10,al:'center',va:'bottom',c:'#8a6a20',fit:1}]}];
const svgUrl=x=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(x).replace(/\(/g,'%28').replace(/\)/g,'%29').replace(/'/g,'%27');
const BG_MIK=svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 148 210" preserveAspectRatio="xMidYMid slice"><defs><pattern id="p" width="36" height="36" patternUnits="userSpaceOnUse"><g fill="none" stroke="#ea6a6e" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round" opacity=".75"><rect x="3" y="7" width="9" height="8"/><path d="M7.5 7v8M3 10h9M7.5 7c-2-3-4-1-2 0M7.5 7c2-3 4-1 2 0"/><path d="M24 4l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z"/><path d="M27 22v8M23 26h8M24.2 23.2l5.6 5.6M29.8 23.2l-5.6 5.6"/><circle cx="9" cy="28" r="4"/><path d="M9 24v-2M7.6 22h2.8M6 27.5c1.5 1 4.5 1 6 0"/><path d="M17 17c1.5-1 3 1 4.5 0s3 1 4.5 0"/><circle cx="33" cy="12" r=".7"/><circle cx="17" cy="32" r=".7"/></g></pattern></defs><rect width="148" height="210" fill="#c8161d"/><rect width="148" height="210" fill="url(#p)"/></svg>`);
const BG_JES=svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 148 210" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9d15a"/><stop offset="1" stop-color="#f5a33a"/></linearGradient><pattern id="p" width="44" height="44" patternUnits="userSpaceOnUse"><g fill="none" stroke="#fff" stroke-width=".6" stroke-linejoin="round" opacity=".5"><path d="M8 20c0-8 6-12 12-13-1 7-4 13-12 13zM8 20l9-10M11 16l-2-3M14 13l-1-3M13 16l3 0"/><path transform="translate(26 22) rotate(35)" d="M0 0c3-2 3-6 0-9-3 3-3 7 0 9zM0 0v-11M0-3l-2-2M0-3l2-2M0-6l-1.6-1.6M0-6l1.6-1.6"/><path transform="translate(30 4) rotate(-20)" d="M0 8C-4 6-4 1 0-3 4 1 4 6 0 8zM0 8v4"/></g></pattern></defs><rect width="148" height="210" fill="url(#g)"/><rect width="148" height="210" fill="url(#p)"/></svg>`);
const FR_MIK=svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 148 210"><rect width="148" height="210" fill="#fff"/><g fill="none" stroke="#c0323a" stroke-linecap="round">
<rect x="8" y="8" width="132" height="194" rx="2" stroke-width=".55"/><rect x="10.5" y="10.5" width="127" height="189" rx="1.5" stroke-width=".3"/>
<g id="c" stroke-width=".55"><path d="M8 22c5 0 8-3 8-7 0-3-2-4-4-4s-3 2-2 3.4c.8 1 2.3.6 2.3-.6"/><path d="M22 8c0 5-3 8-7 8"/><circle cx="8" cy="30" r="1.1" fill="#fff"/><circle cx="30" cy="8" r="1.1" fill="#fff"/></g>
<use href="#c" transform="matrix(-1 0 0 1 148 0)"/><use href="#c" transform="matrix(1 0 0 -1 0 210)"/><use href="#c" transform="matrix(-1 0 0 -1 148 210)"/>
<g stroke-width=".6"><rect x="66" y="196.5" width="16" height="11" fill="#fff"/><rect x="64.5" y="193" width="19" height="4"/><path d="M74 193v14.5M74 193c-4-6-9-2-4 0M74 193c4-6 9-2 4 0"/><path d="M56 202c0-3 2.4-4.5 4.4-4.5s3 1.6 2 2.6-2.2 0-1.4-.8M92 202c0-3-2.4-4.5-4.4-4.5s-3 1.6-2 2.6 2.2 0 1.4-.8"/></g></g></svg>`);
const WKI=window.WK_IMG||{};
WZORY_K.push(
 {id:'wk_mik2',name:'Przystań – czerwona (A5)',size:'a5p',bg:'#c8161d',img:BG_MIK,ramka:'brak',orn:'brak',defNagl:'',fields:[
  {id:'k',x:9,y:10,w:130,h:190,t:'',bg:'#ffffff',r:9},
  ...(WKI.mik?[{id:'l',type:'img',src:WKI.mik,x:19,y:17,w:110,h:54,fit:'contain'}]:[]),
  {id:'h',x:16,y:74,w:116,h:11,t:'{naglowek}',f:FONTY[0][0],s:13,b:1,up:1,al:'center',va:'middle',c:'#c8161d',fit:1},
  {id:'a',x:14,y:86,w:120,h:52,t:'{nazwa}',f:FONTY[0][0],s:46,b:1,up:1,al:'center',va:'middle',c:'#111111',fit:1},
  {id:'s',x:14,y:139,w:120,h:11,t:'stół {stol}',f:FONTY[0][0],s:16,b:1,al:'center',va:'middle',c:'#c8161d',fit:1},
  {id:'p',x:34,y:151,w:40,h:24,t:'{posilki}',f:FONTY[0][0],s:12,lh:1.5,al:'left',va:'top',c:'#222222',fit:1},
  {id:'g',x:74,y:151,w:40,h:24,fit:1,t:'{godz_lista}',f:FONTY[0][0],s:12,lh:1.5,al:'right',va:'top',c:'#222222'},
  {id:'o',x:16,y:176,w:94,h:21,t:'{odstepstwa}',f:FONTY[0][0],s:8,al:'left',va:'bottom',c:'#555555',fit:1},
  {id:'q',type:'qr',x:116,y:177,w:17,h:17,c:'#111111'}],ver:3},
 {id:'wk_jes',name:'Jesienne integracje (A5)',size:'a5p',bg:'#f7b844',img:BG_JES,ramka:'brak',orn:'brak',defNagl:'JESIENNE INTEGRACJE 2026',fields:[
  {id:'k',x:9,y:10,w:130,h:190,t:'',bg:'#ffffff',r:9},
  {id:'h',x:14,y:19,w:120,h:22,t:'{naglowek}',f:FONTY[0][0],s:18,b:1,up:1,al:'center',va:'middle',c:'#f3a955',fit:1},
  {id:'a',x:14,y:43,w:120,h:54,t:'{nazwa}',f:FONTY[0][0],s:50,b:1,up:1,al:'center',va:'middle',c:'#111111',fit:1},
  {id:'s',x:14,y:98,w:120,h:11,t:'stół {stol}',f:FONTY[0][0],s:15,b:1,al:'center',va:'middle',c:'#e0952e',fit:1},
  {id:'p',x:32,y:112,w:42,h:34,t:'{posilki}',f:FONTY[0][0],s:14,lh:1.6,al:'left',va:'top',c:'#222222',fit:1},
  {id:'g',x:74,y:112,w:42,h:34,fit:1,t:'{godz_lista}',f:FONTY[0][0],s:14,lh:1.6,al:'right',va:'top',c:'#222222'},
  {id:'o',x:16,y:147,w:116,h:20,t:'{odstepstwa}',f:FONTY[0][0],s:8.5,al:'center',va:'top',c:'#666666',fit:1},
  ...(WKI.gw?[{id:'l1',type:'img',src:WKI.gw,x:24,y:170,w:34,h:22,fit:'contain'}]:[]),
  ...(WKI.gwt?[{id:'l2',type:'img',src:WKI.gwt,x:90,y:168,w:34,h:26,fit:'contain'}]:[]),
  {id:'q',type:'qr',x:65,y:171,w:18,h:18,c:'#333333'}],ver:3});
WZORY_K.push({id:'wk_mik',name:'Przystań Św. Mikołaja (A5)',size:'a5p',bg:'#ffffff',img:FR_MIK,ramka:'brak',orn:'brak',defNagl:'',fields:[
  ...(WKI.mik?[{id:'l',type:'img',src:WKI.mik,x:22,y:17,w:104,h:51,fit:'contain'}]:[]),
  {id:'h',x:16,y:72,w:116,h:10,t:'{naglowek}',f:FONTY[0][0],s:13,b:1,up:1,al:'center',va:'middle',c:'#c0323a',fit:1},
  {id:'a',x:16,y:83,w:116,h:46,t:'{nazwa}',f:FONTY[0][0],s:46,b:1,up:1,al:'center',va:'middle',c:'#3f474c',fit:1},
  {id:'s',x:16,y:131,w:116,h:10,t:'stół {stol}',f:FONTY[0][0],s:15,b:1,al:'center',va:'middle',c:'#c0323a',fit:1},
  {id:'d',x:49,y:144,w:50,h:.5,t:'',bg:'#c0323a'},
  {id:'p',x:38,y:148,w:36,h:27,t:'{posilki}',f:FONTY[0][0],s:13,lh:1.5,al:'left',va:'top',c:'#3f474c',fit:1},
  {id:'g',x:74,y:148,w:36,h:27,t:'{godz_lista}',f:FONTY[0][0],s:13,lh:1.5,al:'right',va:'top',c:'#3f474c',fit:1},
  {id:'o',x:18,y:177,w:94,h:15,t:'{odstepstwa}',f:FONTY[0][0],s:8,al:'left',va:'bottom',c:'#6b7378',fit:1},
  {id:'q',type:'qr',x:117,y:177,w:15,h:15,c:'#3f474c'}],ver:3});
const kindOf=t=>{ const j=(t.fields||[]).map(f=>f.t||'').join(' '); return /\{(nazwa|godziny|odstepstwa|termin|sniadanie|obiad|kolacja|posilki|godz_lista|naglowek)\}/.test(j)?'k':/\{(imie|stol)\}/.test(j)?'g':'d'; };
const SAMPLE_K={naglowek:'JESIENNE INTEGRACJE 2026',posilki:'Śniadanie\nObiad\nKolacja',godz_lista:'godz. 08:00\ngodz. 13:00\ngodz. 18:00',qr:'https://gwarek-travel.pl/',nazwa:'Szkoła Podstawowa nr 3 w Barczewie',stol:'4, 5',godziny:'Śniadanie 8:00\nObiad 13:00\nKolacja 18:00',sniadanie:'8:00',obiad:'13:00',kolacja:'18:00',odstepstwa:'02.12 (śr): Obiad 13:40 · Ognisko 19:20 (Przed C)',termin:'30.11–02.12.2026',rodzaj:'Grupa',osoby:'29+4'};
const W={list:null,sel:null,fsel:null,sample:'d',ev:'',pick:null,guests:[],paper:'A4',al:true};
const FX={list:[],ok:false};
function regFont(x){ try{ const ff=new FontFace(x.fam,`url(${x.d})`); ff.load().then(f=>{ document.fonts.add(f); if($('weCanvas')) fitAll($('weCanvas')); }).catch(()=>{}); }catch(e){} }
const allFonts=()=>FONTY.concat(FX.list.map(x=>[`'${x.fam}',sans-serif`,x.n+' (własna)']));
const fontCss=T=>{ const j=JSON.stringify(T); return FX.list.filter(x=>j.includes(x.fam)).map(x=>`@font-face{font-family:'${x.fam}';src:url(${x.d})}`).join(''); };
async function load(){ if(!FX.ok){ FX.ok=true; const f=await cacheGet('winietki_fonty'); FX.list=Array.isArray(f)?f:[]; FX.list.forEach(regFont); }
  if(W.list) return; const c=await cacheGet('winietki_szablony'); W.list=Array.isArray(c)&&c.length?c:JSON.parse(JSON.stringify(WZORY)); let k=await cacheGet('winietki_k_dodane'); k=Array.isArray(k)?k:k?['wk_eleg','wk_nowo','wk_kolo']:[]; WZORY_K.forEach(t=>{ const i=W.list.findIndex(x=>x.id===t.id); if(i>=0&&(W.list[i].ver||1)<(t.ver||1)){ W.list[i]=JSON.parse(JSON.stringify(t)); persist(); } }); const nw=WZORY_K.filter(t=>!k.includes(t.id)); if(nw.length){ nw.forEach(t=>{ if(!W.list.some(x=>x.id===t.id)) W.list.push(JSON.parse(JSON.stringify(t))); }); cacheSet('winietki_k_dodane',k.concat(nw.map(t=>t.id))); persist(); } }
function persist(){ cacheSet('winietki_szablony',W.list); }
const tpl=()=>W.list.find(x=>x.id===W.sel)||W.list[0];
const SAMPLE_D={danie:'Kotlet schabowy z ziemniakami',opis:'Klasyczny, panierowany, z koperkiem',kategoria:'Dania główne',ikona:'🍖',alergeny:'1, 3, 7',alergeny_nazwy:'Gluten, Jaja, Mleko',posilek:'Obiad',data:'19.11.2026'};
const SAMPLE_G={imie:'Anna Kowalska',stol:'3',miejsce:'5',lp:'12'};

/* ---- render jednej winietki (mm) ---- */
function fill(t,rec){ return String(t||'').replace(/\{(\w+)\}/g,(_,k)=>rec[k]!=null?rec[k]:''); }
/* Ozdobne ramki (SVG w mm, kolor = kolor ramki) */
const ORN={
  brak:['Bez ozdoby',()=>''],
  narozniki:['Ornamenty w narożnikach',(w,h,c)=>{ const k=Math.min(w,h)*.16, cr=(x,y,sx,sy)=>`<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="M4 ${k}C4 ${k*.45} ${k*.45} 4 ${k} 4M7 ${k*.75}C7 ${k*.4} ${k*.4} 7 ${k*.75} 7" fill="none" stroke="${c}" stroke-width=".9"/><circle cx="${k*.42}" cy="${k*.42}" r="1.5" fill="${c}"/><path d="M${k} 4q3 -1.6 5 0q-2.6 1.4 -5 0zM4 ${k}q-1.6 3 0 5q1.4 -2.6 0 -5z" fill="${c}"/></g>`; return cr(0,0,1,1)+cr(w,0,-1,1)+cr(0,h,1,-1)+cr(w,h,-1,-1); }],
  artdeco:['Art déco',(w,h,c)=>`<rect x="3" y="3" width="${w-6}" height="${h-6}" fill="none" stroke="${c}" stroke-width=".5"/><path d="M6 12V6H12M${w-12} 6H${w-6}V12M${w-6} ${h-12}V${h-6}H${w-12}M12 ${h-6}H6V${h-12}" fill="none" stroke="${c}" stroke-width="1.1"/><path d="M${w/2-14} 6.5H${w/2-3}l3 -2 3 2H${w/2+14}M${w/2-14} ${h-6.5}H${w/2-3}l3 2 3 -2H${w/2+14}" fill="none" stroke="${c}" stroke-width=".5"/>`],
  linie:['Linie z rombem',(w,h,c)=>{ const y1=h*.1, y2=h*.9; return `<path d="M${w*.15} ${y1}H${w/2-4}M${w/2+4} ${y1}H${w*.85}M${w*.15} ${y2}H${w/2-4}M${w/2+4} ${y2}H${w*.85}" stroke="${c}" stroke-width=".5"/><path d="M${w/2} ${y1-2.2}l2.2 2.2 -2.2 2.2 -2.2 -2.2zM${w/2} ${y2-2.2}l2.2 2.2 -2.2 2.2 -2.2 -2.2z" fill="${c}"/>`; }],
  laur:['Gałązki laurowe',(w,h,c)=>{ const br=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s} 1)"><path d="M0 0C6 -1 12 -1 18 1" fill="none" stroke="${c}" stroke-width=".45"/>${[3,7,11,15].map((t,i)=>`<path d="M${t} ${-.4+i*.15}q1.5 -3 4 -2.6q-1.3 2.6 -4 2.6zM${t} ${.2+i*.15}q1.6 2.8 4 2.2q-1.5 -2.4 -4 -2.2z" fill="${c}"/>`).join('')}</g>`; return br(w/2-2,h-8,-1)+br(w/2+2,h-8,1)+`<circle cx="${w/2}" cy="${h-8}" r="1" fill="${c}"/>`; }],
  kropki:['Kropkowana',(w,h,c)=>`<rect x="4" y="4" width="${w-8}" height="${h-8}" rx="3" fill="none" stroke="${c}" stroke-width="1" stroke-dasharray=".1 2.4" stroke-linecap="round"/>`],
  serca:['Serduszka',(w,h,c)=>{ const hs=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 1.5C-1.8 -.4 -4 .8 -3 2.8L0 5.5 3 2.8C4 .8 1.8 -.4 0 1.5z" fill="${c}"/>`; return hs(8,6,1)+hs(w-8,6,1)+hs(8,h-12,1)+hs(w-8,h-12,1)+hs(w/2,h-9,.7)+`<rect x="3" y="3" width="${w-6}" height="${h-6}" rx="4" fill="none" stroke="${c}" stroke-width=".35"/>`; }],
  gwiazdki:['Gwiazdki (dla dzieci)',(w,h,c)=>{ const st=(x,y,r)=>{ let p=''; for(let i=0;i<10;i++){ const a=Math.PI/5*i-Math.PI/2, rr=i%2?r*.45:r; p+=(i?'L':'M')+(x+rr*Math.cos(a)).toFixed(2)+' '+(y+rr*Math.sin(a)).toFixed(2); } return `<path d="${p}Z" fill="${c}"/>`; }; return st(9,9,4)+st(w-10,8,2.6)+st(w-9,h-9,4)+st(10,h-10,2.6)+st(w*.3,5,1.6)+st(w*.72,h-5,1.6); }],
  wstega:['Wstęga u góry',(w,h,c)=>`<path d="M${w*.18} 5H${w*.82}l-3 4 3 4H${w*.18}l3 -4z" fill="${c}" opacity=".9"/><path d="M${w*.18} 5l-4 1.5 3 2.5 -3 2.5 4 1.5z M${w*.82} 5l4 1.5 -3 2.5 3 2.5 -4 1.5z" fill="${c}" opacity=".55"/>`]};
const ornSvg=(T,R)=>{ const o=ORN[T.orn]; return o&&T.orn!=='brak'?`<svg class="worn" viewBox="0 0 ${R.w} ${R.h}" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible">${o[1](R.w,R.h,T.oc||T.rc||'#10314b')}</svg>`:''; };
function face(T,rec,opt={}){ const R=ROZM[T.size]||ROZM.a6p, b=T.ramka||'brak', rc=T.rc||'#10314b';
  const brd=b==='cienka'?`border:.4mm solid ${rc};`:b==='podwojna'?`border:1.2mm double ${rc};`:b==='zaokr'?`border:.8mm solid ${rc};border-radius:5mm;`:'';
  let h=`<div class="wf" style="width:${R.w}mm;height:${R.h}mm;background:${T.bg||'#fff'}${T.img?` url(${T.img}) center/cover no-repeat`:''};${brd}">`+ornSvg(T,R);
  T.fields.forEach(f=>{ if(f.type==='qr'){ const u=String(f.u!=null?f.u:rec.qr||'').trim(); if(!u) return; let svg=''; try{ const q=qrcode(0,'M'); q.addData(u,'Byte'); q.make(); svg=q.createSvgTag({cellSize:4,margin:0,scalable:true}).replace(/fill="black"/g,`fill="${f.c||'#111'}"`); }catch(e){ return; }
      h+=`<div class="wfl wqr${opt.ed&&W.fsel===f.id?' sel':''}" data-f="${f.id}" style="left:${f.x}mm;top:${f.y}mm;width:${f.w}mm;height:${f.h}mm">${svg}${opt.ed?'<i class="wrs"></i>':''}</div>`; return; }
    if(f.type==='img'){ h+=`<div class="wfl wim${opt.ed&&W.fsel===f.id?' sel':''}" data-f="${f.id}" style="left:${f.x}mm;top:${f.y}mm;width:${f.w}mm;height:${f.h}mm;opacity:${f.op==null?1:f.op}"><img src="${f.src}" alt="" style="width:100%;height:100%;object-fit:${f.fit||'fill'};display:block">${opt.ed?'<i class="wrs"></i>':''}</div>`; return; }
    if(f.alg&&opt.al===false) return; let txt=fill(f.t,rec); if(f.alg&&!rec.alergeny) return; if(f.t&&!txt.trim()) return; { const ks=(String(f.t||'').match(/\{(\w+)\}/g)||[]); if(ks.length&&ks.every(k=>!String(rec[k.slice(1,-1)]||'').trim())) return; }
    const st=`left:${f.x}mm;top:${f.y}mm;width:${f.w}mm;height:${f.h}mm;font-family:${f.f||FONTY[0][0]};font-size:${f.s||12}pt;font-weight:${f.b?700:400};font-style:${f.i?'italic':'normal'};text-align:${f.al||'left'};color:${f.c||'#10223a'};justify-content:${f.va==='top'?'flex-start':f.va==='bottom'?'flex-end':'center'};${f.bg?`background:${f.bg};`:''}${f.flip?'transform:rotate(180deg);':''}${f.r?`border-radius:${f.r}mm;`:''}${f.up?'text-transform:uppercase;':''}${f.lh?`line-height:${f.lh};`:''}`;
    h+=`<div class="wfl${f.fit?' fit':''}${opt.ed&&W.fsel===f.id?' sel':''}" data-f="${f.id}" style="${st}"><span>${esc(txt)}</span>${opt.ed?'<i class="wrs"></i>':''}</div>`; });
  return h+(opt.ed?'<div class="wcrop"></div>':'')+'</div>'; }
const CARD_CSS=`.wf{position:relative;overflow:hidden;box-sizing:border-box}.wfl{position:absolute;display:flex;flex-direction:column;box-sizing:border-box;overflow:hidden;line-height:1.15;white-space:pre-wrap;overflow-wrap:anywhere}.wfl span{display:block}.wqr svg{width:100%;height:100%;display:block}`;
const FIT_JS=`<script>(function(){function fit(){document.querySelectorAll('.wfl.fit').forEach(function(e){var s=e.firstChild;if(!s)return;if(e.dataset.fs==null)e.dataset.fs=e.style.fontSize;e.style.fontSize=e.dataset.fs;var hi=parseFloat(getComputedStyle(e).fontSize),lo=4;function ok(){return s.scrollHeight<=e.clientHeight+1&&s.scrollWidth<=e.clientWidth+1;}if(ok())return;for(var i=0;i<10;i++){var m=(lo+hi)/2;e.style.fontSize=m+'px';if(ok())lo=m;else hi=m;}e.style.fontSize=lo+'px';});}fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);})();<\/script>`;

/* ---- arkusz do druku ---- */
function sheet(T,recs,paper,opt){ const R=ROZM[T.size]||ROZM.a6p, tent=!!R.tent, cw=R.w, ch=tent?R.h*2:R.h;
  const P=paper==='A3'?[297,420]:paper==='A6'||paper==='A5'?[cw,ch]:[210,297];
  let best=null; [[P[0],P[1]],[P[1],P[0]]].forEach(([pw,ph])=>{ const cols=Math.floor((pw+.01)/cw), rows=Math.floor((ph+.01)/ch), n=cols*rows; if(n>0&&(!best||n>best.n)) best={pw,ph,cols,rows,n}; });
  if(paper==='A6'||paper==='A5') best={pw:cw,ph:ch,cols:1,rows:1,n:1};
  const per=best.n, pages=[]; for(let i=0;i<recs.length;i+=per) pages.push(recs.slice(i,i+per));
  const mx=(best.pw-best.cols*cw)/2, my=(best.ph-best.rows*ch)/2;
  const one=r=>tent?`<div class="tent" style="width:${cw}mm;height:${ch}mm"><div class="tt">${face(T,r,opt)}</div><div class="tb">${face(T,r,opt)}</div></div>`:face(T,r,opt);
  const body=pages.map(pg=>`<section class="pg" style="width:${best.pw}mm;height:${best.ph}mm"><div class="gr" style="grid-template-columns:repeat(${best.cols},${cw}mm);grid-auto-rows:${ch}mm">${pg.map(r=>`<div class="cell">${one(r)}</div>`).join('')}</div></section>`).join('');
  return {html:`<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/${fontCss(T)}@page{size:${best.pw}mm ${best.ph}mm;margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}html,body{margin:0}.pg{page-break-after:always;overflow:hidden;display:flex;align-items:center;justify-content:center}.gr{display:grid}.cell{outline:.1mm dashed #bbb;position:relative}.tent .tt{transform:rotate(180deg)}.tent{border-bottom:0}.tent .tt{border-bottom:.1mm dashed #bbb}${CARD_CSS}</style></head><body>${body}${FIT_JS}</body></html>`,per,pages:pages.length}; }

/* ---- rekordy ---- */
function dishRecs(names,ctx){ const D=window.MENU?MENU.dishes():[], A=window.MENU?MENU.ALERGENY:[];
  return names.map(n=>{ const d=D.find(x=>norm(x.nazwa)===norm(n))||{nazwa:n,opis:'',kat:'',al:[]}; return {danie:d.nazwa,opis:d.opis||'',kategoria:d.kat||'',ikona:catIco(d.kat),alergeny:d.al.join(', '),alergeny_nazwy:d.al.map(i=>A[i-1]).join(', '),posilek:ctx.meal||'',data:ctx.date?pl(ctx.date):''}; }); }
const catIco=k=>{ const m=[[/zup/i,'🥣'],[/główn|glown/i,'🍖'],[/dodat/i,'🥔'],[/surów|sałat/i,'🥗'],[/przystaw/i,'🍢'],[/śniad/i,'🍳'],[/pieczyw/i,'🍞'],[/deser|ciast/i,'🍰'],[/napoj|napój/i,'🥤'],[/prowiant|ognisk/i,'🔥']].find(([r])=>r.test(k||'')); return m?m[1]:'🍽'; };

/* ---- okno druku ---- */
let PR=null;
async function printOpen(recs,ctx,kind){ await load(); PR={recs,ctx,kind};
  const fits=W.list.filter(t=>kindOf(t)===kind);
  $('wpTpl').innerHTML=(fits.length?fits:W.list).map(t=>`<option value="${t.id}">${esc(t.name)} – ${ROZM[t.size].n}</option>`).join('');
  $('wpTitle').textContent=`🏷 Winietki: ${ctx.tytul||''} (${recs.length})`; $('wpAl').parentElement.hidden=kind==='g'; prev(); $('wpDlg').showModal(); }
function prev(){ const T=W.list.find(t=>t.id===$('wpTpl').value)||W.list[0], s=sheet(T,PR.recs,$('wpPaper').value,{al:$('wpAl').checked});
  $('wpInfo').textContent=`${PR.recs.length} winietek · ${s.per} na stronę · ${s.pages} ${s.pages===1?'strona':'stron'}`;
  $('wpPrev').innerHTML=`<style>${CARD_CSS}</style><div class="wpp">${PR.recs.slice(0,6).map(r=>face(T,r,{al:$('wpAl').checked})).join('')}</div>`; fitAll($('wpPrev')); }
['wpTpl','wpPaper','wpAl'].forEach(id=>$(id).addEventListener('change',prev));
$('wpGo').onclick=async()=>{ const T=W.list.find(t=>t.id===$('wpTpl').value), s=sheet(T,PR.recs,$('wpPaper').value,{al:$('wpAl').checked});
  try{ const d=await api('/api/pdf',{html:s.html,name:'Winietki '+(PR.ctx.tytul||'').replace(/[<>:"\/\\|?*]/g,'_')}); if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka); $('wpDlg').close(); }catch(e){ status(e.message,true); } };
function fitAll(root){ root.querySelectorAll('.wfl.fit').forEach(e=>{ const sp=e.firstChild; if(!sp) return; if(e.dataset.fs==null) e.dataset.fs=e.style.fontSize; e.style.fontSize=e.dataset.fs; let hi=parseFloat(getComputedStyle(e).fontSize), lo=4; const ok=()=>sp.scrollHeight<=e.clientHeight+1&&sp.scrollWidth<=e.clientWidth+1; if(ok()) return; for(let i=0;i<10;i++){ const m=(lo+hi)/2; e.style.fontSize=m+'px'; if(ok()) lo=m; else hi=m; } e.style.fontSize=lo+'px'; }); }

/* ---- edytor szablonów (Gastro → Winietki) ---- */
async function drawEditor(){ await load(); if(window.IMPREZY&&IMPREZY.ensure&&!W.evLoaded){ W.evLoaded=true; await IMPREZY.ensure(); } if(!W.sel) W.sel=W.list[0].id; const T=tpl(), R=ROZM[T.size], f=T.fields.find(x=>x.id===W.fsel);
  const pola=(W.sample==='g'?POLA_G:W.sample==='k'?POLA_K:POLA_D);
  let h=srcHtml()+`<div class="mnbar"><select id="weTpl" aria-label="Szablon">${W.list.map(t=>`<option value="${t.id}"${t.id===T.id?' selected':''}>${esc(t.name)}</option>`).join('')}</select><input id="weName" value="${esc(T.name)}" aria-label="Nazwa szablonu" maxlength="40">
    <button id="weDup" class="btn">⧉ Duplikuj</button><button id="weNew" class="btn">+ Nowy</button><button id="weDel" class="btn danger">Usuń</button><span class="grow"></span>
    <button id="weExp" class="btn" title="Zapisz szablon do pliku (z własnymi czcionkami)">⬇ Eksportuj szablon</button><label class="btn" title="Wczytaj szablon z pliku .winietka">⬆ Wczytaj szablon<input type="file" id="weImp" accept=".winietka,.json" hidden></label><label class="btn" title="Wczytaj własną czcionkę (.ttf, .otf, .woff)">🔤 Wczytaj czcionkę<input type="file" id="weFont" accept=".ttf,.otf,.woff,.woff2" hidden></label></div>
  ${galHtml(T)}<div class="weg"><div class="wel"><label class="if"><span>Rozmiar</span><select id="weSize">${Object.entries(ROZM).map(([k,v])=>`<option value="${k}"${k===T.size?' selected':''}>${v.n}</option>`).join('')}</select></label>
    <label class="if"><span>Tło</span><input type="color" id="weBg" value="${T.bg||'#ffffff'}"></label>
    <span class="if"><span>Ozdoba</span></span><div class="worns">${Object.entries(ORN).map(([k,v])=>`<button type="button" data-orn="${k}" class="${(T.orn||'brak')===k?'on':''}" title="${v[0]}">${k==='brak'?'<i>∅</i>':`<svg viewBox="0 0 74 52">${v[1](74,52,T.oc||T.rc||'#10314b')}</svg>`}</button>`).join('')}</div>
    <label class="if"><span>Kolor ozdoby</span><input type="color" id="weOc" value="${T.oc||T.rc||'#10314b'}"></label>
    <label class="if"><span>Ramka</span><select id="weRam">${[['brak','brak'],['cienka','cienka'],['podwojna','podwójna'],['zaokr','zaokrąglona']].map(([k,v])=>`<option value="${k}"${k===(T.ramka||'brak')?' selected':''}>${v}</option>`).join('')}</select></label>
    <label class="if"><span>Kolor ramki</span><input type="color" id="weRc" value="${T.rc||'#10314b'}"></label>
    <label class="btn wide">🖼 Wstaw grafikę<input type="file" id="weImg" accept="image/*" hidden></label><p class="note">Grafikę przeciągasz i rozciągasz. Przerywana linia to krawędź winietki – co wyjdzie poza nią, zostanie przycięte.</p>${T.img?'<button id="weImgX" class="btn">Usuń stare tło</button>':''}
    <hr><button id="weAddT" class="btn">+ Pole tekstowe</button><label class="if"><span>+ Pole seryjne</span><select id="weAddP"><option value="">wybierz…</option>${POLA_D.concat(POLA_G).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><button id="weAddB" class="btn">+ Pasek / kolor</button></div>
  <div class="wec"><style>${CARD_CSS}</style><div class="wecv" id="weCanvas" style="width:${R.w*3}px;height:${R.h*3}px"><div class="wesc" style="transform:scale(${3/(96/25.4)});transform-origin:0 0">${face(T,curRecs()[0]||(W.sample==='g'?SAMPLE_G:SAMPLE_D),{ed:true})}</div></div><p class="note">Przeciągnij pole, róg w prawym dolnym rogu zmienia rozmiar. Pola w {nawiasach} wypełniają się danymi.</p></div>
  <div class="wer">${f&&f.type==='img'?`<b>Grafika</b>
    <label class="if"><span>Dopasowanie</span><select id="wiFit">${[['fill','Rozciągnij do ramki'],['cover','Wypełnij (przytnij)'],['contain','Zmieść całą']].map(([k,v])=>`<option value="${k}"${(f.fit||'fill')===k?' selected':''}>${v}</option>`).join('')}</select></label>
    <label class="if"><span>Krycie ${Math.round((f.op==null?1:f.op)*100)}%</span><input type="range" id="wiOp" min="10" max="100" value="${Math.round((f.op==null?1:f.op)*100)}"></label>
    <div class="wrow"><button id="wiFull" class="btn">⛶ Na całą winietkę</button><button id="wiRatio" class="btn">↔ Oryginalne proporcje</button></div>
    <div class="wrow"><button id="wiUp" class="btn">⬆ Na wierzch</button><button id="wiDn" class="btn">⬇ Pod spód</button></div>
    <p class="note">Róg w prawym dolnym rogu: rozciąganie. Z Shift – z zachowaniem proporcji.</p><button id="wfDel" class="btn danger">Usuń grafikę</button>`:f?`<b>Pole</b><label class="if"><span>Tekst (pola: ${pola.map(p=>'{'+p[0]+'}').join(' ')})</span><textarea id="wfT" rows="3">${esc(f.t)}</textarea></label>
    <label class="if"><span>Czcionka</span><select id="wfF">${allFonts().map(([k,v])=>`<option value="${esc(k)}"${k===f.f?' selected':''}>${esc(v)}</option>`).join('')}</select></label>
    <div class="wrow"><label class="if"><span>Rozmiar pt</span><input id="wfS" type="number" min="5" max="120" value="${f.s||12}"></label><label class="if"><span>Kolor</span><input id="wfC" type="color" value="${f.c||'#10223a'}"></label><label class="if"><span>Tło pola</span><input id="wfBg" type="color" value="${f.bg||'#ffffff'}"></label></div>
    <div class="seg" id="wfAl">${['left','center','right'].map(a=>`<button data-v="${a}"${(f.al||'left')===a?' class="on"':''}>${a==='left'?'⇤':a==='center'?'↔':'⇥'}</button>`).join('')}</div>
    <div class="seg" id="wfVa">${['top','middle','bottom'].map(a=>`<button data-v="${a}"${(f.va||'middle')===a?' class="on"':''}>${a==='top'?'góra':a==='middle'?'środek':'dół'}</button>`).join('')}</div>
    <label class="itg"><input type="checkbox" id="wfB"${f.b?' checked':''}><span>Pogrubienie</span></label><label class="itg"><input type="checkbox" id="wfI"${f.i?' checked':''}><span>Kursywa</span></label>
    <label class="itg"><input type="checkbox" id="wfFlip"${f.flip?' checked':''}><span>Odwrócony 180° (druga strona)</span></label><button type="button" id="wfMir" class="btn">⇅ Dodaj kopię odwróconą</button>
    <label class="itg"><input type="checkbox" id="wfFit"${f.fit?' checked':''}><span>Zmniejsz, jeśli się nie mieści</span></label><label class="itg"><input type="checkbox" id="wfAlg"${f.alg?' checked':''}><span>Pole alergenów (ukryj, gdy wyłączone)</span></label>
    <label class="itg"><input type="checkbox" id="wfNoBg"${f.bg?'':' checked'}><span>Bez tła pola</span></label>
    <button id="wfDel" class="btn danger">Usuń pole</button>`:'<p class="note">Kliknij pole na winietce, aby je edytować.</p>'}</div></div>`;
  $('mnBody').innerHTML=h; fitAll($('weCanvas')); bindEditor(T,f); }
function upd(){ persist(); drawEditor(); }
function bindEditor(T,f){ const on=(id,ev,fn)=>{ const e=$(id); if(e) e[ev]=fn; };
  on('weTpl','onchange',e=>{ W.sel=e.target.value; W.fsel=null; drawEditor(); }); on('weName','onchange',e=>{ T.name=e.target.value.trim()||T.name; upd(); });
  on('weDup','onclick',()=>{ const c=JSON.parse(JSON.stringify(T)); c.id='w'+Date.now(); c.name=T.name+' (kopia)'; W.list.push(c); W.sel=c.id; upd(); });
  on('weNew','onclick',()=>{ const c={id:'w'+Date.now(),name:'Nowy szablon',size:'a6l',bg:'#ffffff',ramka:'cienka',rc:'#10314b',fields:[{id:fid(),x:10,y:30,w:128,h:40,t:'{danie}',f:FONTY[0][0],s:24,b:1,al:'center',va:'middle',fit:1}]}; W.list.push(c); W.sel=c.id; W.fsel=null; upd(); });
  on('weDel','onclick',()=>{ if(W.list.length<2){ status('Musi zostać przynajmniej jeden szablon.',true); return; } if(!confirm(`Usunąć szablon „${T.name}”?`)) return; W.list=W.list.filter(x=>x!==T); W.sel=W.list[0].id; upd(); });
  on('weSize','onchange',e=>{ const a=ROZM[T.size], b=ROZM[e.target.value], kx=b.w/a.w, ky=b.h/a.h; T.fields.forEach(x=>{ x.x=+(x.x*kx).toFixed(1); x.w=+(x.w*kx).toFixed(1); x.y=+(x.y*ky).toFixed(1); x.h=+(x.h*ky).toFixed(1); }); T.size=e.target.value; upd(); });
  on('weBg','onchange',e=>{ T.bg=e.target.value; upd(); }); on('weRam','onchange',e=>{ T.ramka=e.target.value; upd(); }); on('weRc','onchange',e=>{ T.rc=e.target.value; upd(); });
  on('weImg','onchange',e=>{ const fl=e.target.files[0]; if(!fl) return; imgLoad(fl).then(({src,w,h})=>{ const R=ROZM[T.size], k=Math.min(R.w/w,R.h/h), n={id:fid(),type:'img',src,fit:'fill',nw:w,nh:h,w:+(w*k).toFixed(1),h:+(h*k).toFixed(1)}; n.x=+((R.w-n.w)/2).toFixed(1); n.y=+((R.h-n.h)/2).toFixed(1); T.fields.unshift(n); W.fsel=n.id; upd(); }).catch(()=>status('Nie udało się wczytać grafiki.',true)); });
  bindSrc(T);
  document.querySelectorAll('[data-orn]').forEach(b=>b.onclick=()=>{ T.orn=b.dataset.orn; upd(); });
  on('weOc','onchange',e=>{ T.oc=e.target.value; upd(); });
  document.querySelectorAll('[data-gal]').forEach(b=>b.onclick=()=>{ W.sel=b.dataset.gal; W.fsel=null; drawEditor(); });
  on('weExp','onclick',async()=>{ const j=JSON.stringify(T), out={format:'as-winietka',v:1,tpl:T,fonts:FX.list.filter(x=>j.includes(x.fam))}; try{ const d=await api('/api/file',{name:T.name.replace(/[<>:"\/\\|?*]/g,'_')+'.winietka',text:JSON.stringify(out)}); if(!d.ok) throw new Error(d.blad); status('Zapisano szablon: '+d.sciezka); }catch(er){ status(er.message,true); } });
  on('weImp','onchange',async e=>{ const fl=e.target.files[0]; if(!fl) return; try{ const o=JSON.parse(await fl.text()), t=o.tpl||o; if(!t||!Array.isArray(t.fields)||!ROZM[t.size]) throw 0;
      (o.fonts||[]).forEach(x=>{ if(x&&x.fam&&x.d&&!FX.list.some(y=>y.fam===x.fam)){ FX.list.push(x); regFont(x); } }); cacheSet('winietki_fonty',FX.list);
      t.id='w'+Date.now(); if(W.list.some(x=>x.name===t.name)) t.name+=' (wczytany)'; W.list.push(t); W.sel=t.id; W.fsel=null; upd(); status('Wczytano szablon „'+t.name+'”.'); }catch(er){ status('To nie jest plik szablonu winietki.',true); } });
  on('weFont','onchange',e=>{ const fl=e.target.files[0]; if(!fl) return; if(fl.size>4e6){ status('Czcionka jest za duża (maks. 4 MB).',true); return; } const r=new FileReader();
    r.onload=()=>{ const n=fl.name.replace(/\.(ttf|otf|woff2?)$/i,''), x={n,fam:'ASF '+n.replace(/[^\w ]/g,'').slice(0,30)+' '+Date.now().toString(36),d:r.result}; FX.list.push(x); regFont(x); cacheSet('winietki_fonty',FX.list); if(f&&f.type!=='img'){ f.f=`'${x.fam}',sans-serif`; } upd(); status('Dodano czcionkę „'+n+'”'+(f&&f.type!=='img'?' i ustawiono w zaznaczonym polu.':'. Wybierz ją w polu tekstowym.')); }; r.readAsDataURL(fl); });
  on('weImgX','onclick',()=>{ delete T.img; upd(); });
  const R=ROZM[T.size];
  on('weAddT','onclick',()=>{ const n={id:fid(),x:10,y:R.h/2-6,w:R.w-20,h:12,t:'Tekst',f:FONTY[0][0],s:12,al:'center',va:'middle'}; T.fields.push(n); W.fsel=n.id; upd(); });
  on('weAddP','onchange',e=>{ const k=e.target.value; if(!k) return; const n={id:fid(),x:10,y:R.h/2-8,w:R.w-20,h:16,t:'{'+k+'}',f:FONTY[0][0],s:k==='ikona'?32:14,al:'center',va:'middle',fit:1,alg:/alergen/.test(k)?1:0}; T.fields.push(n); W.fsel=n.id; upd(); });
  on('weAddB','onclick',()=>{ const n={id:fid(),x:0,y:0,w:R.w,h:8,t:'',bg:'#2ecc8a'}; T.fields.push(n); W.fsel=n.id; upd(); });
  if(f&&f.type==='img'){ on('wiFit','onchange',e=>{ f.fit=e.target.value; upd(); }); on('wiOp','onchange',e=>{ f.op=(+e.target.value)/100; upd(); });
    on('wiFull','onclick',()=>{ f.x=0; f.y=0; f.w=R.w; f.h=R.h; upd(); }); on('wiRatio','onclick',()=>{ if(f.nw&&f.nh){ f.h=+(f.w*f.nh/f.nw).toFixed(1); upd(); } });
    on('wiUp','onclick',()=>{ T.fields=T.fields.filter(x=>x!==f).concat([f]); upd(); }); on('wiDn','onclick',()=>{ T.fields=[f].concat(T.fields.filter(x=>x!==f)); upd(); });
    on('wfDel','onclick',()=>{ T.fields=T.fields.filter(x=>x!==f); W.fsel=null; upd(); });

  }
  else if(f){ on('wfT','onchange',e=>{ f.t=e.target.value; upd(); }); on('wfF','onchange',e=>{ f.f=e.target.value; upd(); }); on('wfS','onchange',e=>{ f.s=Math.max(5,Math.min(120,+e.target.value||12)); upd(); });
    on('wfC','onchange',e=>{ f.c=e.target.value; upd(); }); on('wfBg','onchange',e=>{ f.bg=e.target.value; upd(); }); on('wfNoBg','onchange',e=>{ if(e.target.checked) delete f.bg; else f.bg='#ffffff'; upd(); });
    ['wfB','wfI','wfFit','wfAlg'].forEach(id=>on(id,'onchange',e=>{ f[{wfB:'b',wfI:'i',wfFit:'fit',wfAlg:'alg'}[id]]=e.target.checked?1:0; upd(); }));
    document.querySelectorAll('#wfAl button').forEach(b=>b.onclick=()=>{ f.al=b.dataset.v; upd(); }); document.querySelectorAll('#wfVa button').forEach(b=>b.onclick=()=>{ f.va=b.dataset.v; upd(); });
    on('wfDel','onclick',()=>{ T.fields=T.fields.filter(x=>x!==f); W.fsel=null; upd(); });
    on('wfFlip','onchange',e=>{ f.flip=e.target.checked?1:0; upd(); });
    on('wfMir','onclick',()=>{ const n=JSON.parse(JSON.stringify(f)); n.id=fid(); n.flip=f.flip?0:1; n.x=+(R.w-f.x-f.w).toFixed(1); n.y=+(R.h-f.y-f.h).toFixed(1); T.fields.push(n); W.fsel=n.id; upd(); status('Dodano odwróconą kopię pola (na drugą stronę).'); }); }
  // przeciąganie i zmiana rozmiaru (1 mm = 3 px na płótnie)
  $('weCanvas').onpointerdown=e=>{ const el=e.target.closest('.wfl'); if(!el){ W.fsel=null; drawEditor(); return; } const fl=T.fields.find(x=>x.id===el.dataset.f); if(!fl) return;
    const rs=e.target.classList.contains('wrs'), sx=e.clientX, sy=e.clientY, o={x:fl.x,y:fl.y,w:fl.w,h:fl.h}; W.fsel=fl.id; el.classList.add('sel'); el.setPointerCapture(e.pointerId); let mv=false;
    const move=ev=>{ const dx=(ev.clientX-sx)/3, dy=(ev.clientY-sy)/3; mv=true; if(rs){ fl.w=Math.max(4,+(o.w+dx).toFixed(1)); fl.h=Math.max(1,+(o.h+dy).toFixed(1)); if(fl.type==='img'&&ev.shiftKey){ fl.h=+(fl.w*o.h/o.w).toFixed(1); } el.style.width=fl.w+'mm'; el.style.height=fl.h+'mm'; }
      else { const im=fl.type==='img'; fl.x=Math.max(im?-R.w:-2,Math.min(im?R.w*1.5:R.w-2,+(o.x+dx).toFixed(1))); fl.y=Math.max(im?-R.h:-2,Math.min(im?R.h*1.5:R.h-1,+(o.y+dy).toFixed(1))); el.style.left=fl.x+'mm'; el.style.top=fl.y+'mm'; } };
    const up=()=>{ el.removeEventListener('pointermove',move); el.removeEventListener('pointerup',up); if(mv) persist(); drawEditor(); };
    el.addEventListener('pointermove',move); el.addEventListener('pointerup',up); }; }

/* ---- źródło danych w edytorze: impreza z menu albo plik gości ---- */
function imgLoad(fl){ return new Promise((ok,no)=>{ const u=URL.createObjectURL(fl), im=new Image(); im.onload=()=>{ const png=/png|gif|webp|svg/i.test(fl.type), k=Math.min(1,1800/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(u); ok({src:c.toDataURL(png?'image/png':'image/jpeg',.88),w:c.width,h:c.height}); }; im.onerror=no; im.src=u; }); }
function curRecs(){ if(W.sample==='k') return W.kRecs&&W.kRecs.length?W.kRecs:[SAMPLE_K]; if(W.sample==='g') return W.guests.map(g=>({imie:g.n,stol:g.stol||'',miejsce:g.m||'',lp:g.lp||''}));
  const ev=W.ev&&window.IMPREZY&&IMPREZY.withMenu().find(x=>x.key===W.ev); if(!ev) return [];
  const names=[...new Set(ev.menu.map(m=>m.d))].filter(n=>!W.pick||W.pick.has(n)); return dishRecs(names,{date:iso(ev.data),meal:''}); }
function srcHtml(){ const evs=window.IMPREZY?IMPREZY.withMenu():[], ev=evs.find(x=>x.key===W.ev), recs=curRecs();
  let h=`<div class="wsrc"><span class="seg" id="weSam"><button data-v="d"${W.sample==='d'?' class="on"':''}>🍽 Winietki dań</button><button data-v="g"${W.sample==='g'?' class="on"':''}>👥 Winietki gości</button><button data-v="k"${W.sample==='k'?' class="on"':''}>🏷 Winietki grup</button></span>`;
  if(W.sample==='k'){ return h+`<span class="note">Pola grupy: {nazwa}, {stol}, {godziny}, {odstepstwa}, {termin}. Druk grup robisz w Danych → 🏷 Winietki grup.</span>${W.kRecs&&W.kRecs.length?`<span class="note">Podgląd: ${W.kRecs.length} grup z kreatora.</span>`:''}<button id="weKOpen" class="primary">🏷 Otwórz kreator</button></div>`; }
  if(W.sample==='d'){ h+=`<select id="weEv" aria-label="Impreza"><option value="">— wybierz imprezę z ustalonym menu —</option>${evs.map(x=>`<option value="${esc(x.key)}"${x.key===W.ev?' selected':''}>${esc(x.data)} · ${esc(x.nazwa)} (${new Set(x.menu.map(m=>m.d)).size} dań)</option>`).join('')}</select>
      ${ev?`<button id="weKuch" class="btn">👨‍🍳 Lista dla kuchni</button>`:''}${!evs.length?'<span class="note">Brak imprez z menu – ustal menu w teczce imprezy (Gastro → Imprezy).</span>':''}`;
    if(ev){ const all=[...new Set(ev.menu.map(m=>m.d))]; h+=`<div class="wdish">${all.map(n=>`<label class="chip"><input type="checkbox" data-dn="${esc(n)}"${!W.pick||W.pick.has(n)?' checked':''}><span>${esc(n)}</span></label>`).join('')}</div>`; } }
  else h+=`<label class="btn">📂 Wczytaj plik (Excel / CSV)<input type="file" id="weGF" accept=".xlsx,.csv,.txt" hidden></label><button id="weGP" class="btn">📋 Wklej listę</button>${window.GOSCIE&&GOSCIE.rows?'<button id="weGS" class="btn">🪑 Z sali (rozsadzenie)</button>':''}
    <span class="note">${W.guests.length?`${W.guests.length} gości: ${esc(W.guests.slice(0,4).map(g=>(g.lp?g.lp+'. ':'')+g.n).join(', '))}${W.guests.length>4?'…':''}`:'Plik: kolumny Lp i Imię i nazwisko (opcjonalnie Stół).'}</span>${W.guests.length?'<button id="weGX" class="btn">✕ Wyczyść listę</button>':''}`;
  return h+`<div class="wprint"><b>${recs.length} ${recs.length===1?'winietka':recs.length%10>=2&&recs.length%10<=4&&(recs.length%100<12||recs.length%100>14)?'winietki':'winietek'}</b><select id="wePaper" aria-label="Papier">${[['A4','A4'],['A3','A3'],['A6','pojedynczo (A6 / mini)']].map(([k,v])=>`<option value="${k}"${W.paper===k?' selected':''}>${v}</option>`).join('')}</select>${W.sample==='d'?`<label class="itg"><input type="checkbox" id="weAl"${W.al?' checked':''}><span>alergeny</span></label>`:''}<button id="wePrint" class="primary"${recs.length?'':' disabled'}>🖨 Drukuj / eksportuj PDF</button></div></div>`; }
function bindSrc(T){ const on=(id,ev,fn)=>{ const e=$(id); if(e) e[ev]=fn; };
  document.querySelectorAll('#weSam button').forEach(b=>b.onclick=()=>{ W.sample=b.dataset.v; const fit=W.list.find(t=>kindOf(t)===W.sample); if(fit&&kindOf(tpl())!==W.sample){ W.sel=fit.id; W.fsel=null; } drawEditor(); });
  on('weKOpen','onclick',()=>{ if(window.DANE_WIN) DANE_WIN(); });
  on('weEv','onchange',e=>{ W.ev=e.target.value; W.pick=null; drawEditor(); });
  document.querySelectorAll('[data-dn]').forEach(c=>c.onchange=()=>{ const ev=IMPREZY.withMenu().find(x=>x.key===W.ev); if(!W.pick) W.pick=new Set(ev.menu.map(m=>m.d)); if(c.checked) W.pick.add(c.dataset.dn); else W.pick.delete(c.dataset.dn); drawEditor(); });
  on('weKuch','onclick',()=>IMPREZY.kuchnia(W.ev));
  on('weGF','onchange',async e=>{ const fl=e.target.files[0]; if(!fl) return; try{ const rows=/\.xlsx$/i.test(fl.name)?await GOSCIE.readXlsx(await fl.arrayBuffer()):GOSCIE.parseText(await fl.text()); W.guests=GOSCIE.parse(rows); status(`Wczytano ${W.guests.length} gości.`); }catch(er){ status('Nie udało się odczytać pliku.',true); } drawEditor(); });
  on('weGP','onclick',()=>{ const d=$('fcDlg'); $('fcDT').textContent='Wklej listę gości'; $('fcDB').innerHTML='<p class="note">Wklej z Excela: Lp, Imię i nazwisko (opcjonalnie Stół) – albo same nazwiska, jedno w wierszu.</p><textarea id="weTa" rows="12" class="fcta"></textarea>';
    $('fcDOk').hidden=false; $('fcDOk').textContent='Wczytaj'; $('fcDOk').onclick=()=>{ W.guests=GOSCIE.parse(GOSCIE.parseText($('weTa').value)); d.close(); $('fcDOk').textContent='Zapisz'; drawEditor(); status(`Wczytano ${W.guests.length} gości.`); }; d.showModal(); $('weTa').focus(); });
  on('weGS','onclick',()=>{ try{ const r=GOSCIE.rows(); W.guests=(r||[]).map((g,i)=>({lp:String(g[0]||i+1),n:String(g[1]||''),stol:String(g[2]||''),m:String(g[3]||'')})).filter(g=>g.n); status(`Pobrano ${W.guests.length} gości z sali.`); }catch(er){ status('Na sali nie ma listy gości.',true); } drawEditor(); });
  on('weGX','onclick',()=>{ W.guests=[]; drawEditor(); });
  on('wePaper','onchange',e=>{ W.paper=e.target.value; }); on('weAl','onchange',e=>{ W.al=e.target.checked; });
  on('wePrint','onclick',async()=>{ const recs=curRecs(); if(!recs.length) return; const s=sheet(T,recs,W.paper,{al:W.al}), ev=W.sample==='d'&&IMPREZY.withMenu().find(x=>x.key===W.ev);
    status(`Tworzę PDF: ${recs.length} winietek, ${s.pages} ${s.pages===1?'strona':'stron'}…`);
    try{ const d=await api('/api/pdf',{html:s.html,name:('Winietki '+(ev?ev.nazwa:W.sample==='g'?'gości':'')+' '+T.name).replace(/[<>:"\/\\|?*]/g,'_')}); if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka); }catch(er){ status(er.message,true); } }); }
function galHtml(T){ const cur=curRecs()[0], recOf=t=>{ const k=kindOf(t); return cur&&W.sample===k?cur:k==='g'?SAMPLE_G:k==='k'?SAMPLE_K:SAMPLE_D; };
  return `<div class="wgal" aria-label="Szablony">${W.list.map(t=>{ const R=ROZM[t.size]||ROZM.a6p, k=(R.h>R.w?78:110)/(R.w*96/25.4); return `<button type="button" data-gal="${esc(t.id)}" class="${t.id===T.id?'on':''}" title="${esc(t.name)}"><span class="wgt" style="width:${R.w*96/25.4*k}px;height:${R.h*96/25.4*k}px"><span style="transform:scale(${k});transform-origin:0 0;display:block">${face(t,recOf(t),{})}</span></span><small>${esc(t.name)}</small></button>`; }).join('')}</div>`; }
/* ---- Kreator: winietki grup z Danych (A5 pion, korespondencja) ---- */
const G={on:false,rows:[],sel:new Set(),cur:null,q:'',opt:null,ed:{},tab:null};
const GOPT={tpl:'wk_jes',font:'',stol:false,godz:true,odst:true,termin:false,paper:'A5',qr:true,qrUrl:'https://gwarek-travel.pl/',qrs:null,pos:{},godzW:{},sz:{},nagl:{},view:'all'};
const SZ=[['naglowek','Nagłówek',/\{naglowek\}/],['nazwa','Nazwa grupy',/\{nazwa\}/],['stol','Stół',/\{stol\}/],['godz','Godziny',/\{(godziny|posilki|godz_lista|sniadanie|obiad|kolacja)\}/],['odst','Odstępstwa',/\{odstepstwa\}/],['termin','Termin',/\{termin\}/]];
const gKey=r=>norm(r.v[1]||'');
const mainIx=()=>{ const P=DW.data.posilki; return [/^śniad|^sniad/i,/^obiad$/i,/^kolacja$/i].map(rx=>P.findIndex(n=>rx.test(String(n).trim()))); };
const WD=['nd','pn','wt','śr','cz','pt','sb'];
const dm=d=>{ const m=String(d).match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); if(!m) return String(d); const t=new Date(+m[3],+m[2]-1,+m[1]); return `${m[1].padStart(2,'0')}.${m[2].padStart(2,'0')} (${WD[t.getDay()]})`; };
const mode=a=>{ const c=new Map(); a.filter(Boolean).forEach(x=>c.set(x,(c.get(x)||0)+1)); let b='',n=0; c.forEach((v,k)=>{ if(v>n){ n=v; b=k; } }); return b; };
const hh=t=>String(t||'').replace(/^0(\d):/,'$1:');
function gDays(r){ const v=r.v, P=DW.data.posilki, out=[]; for(let k=0;k<DNI;k++){ const b=B0+k*BL, d=(v[b]||'').trim(); if(!d) continue; const m={};
    P.forEach((nm,i)=>{ const c=b+1+4*i, g=(v[c]||'').trim(), sala=(v[c+1]||'').trim(), n=(v[c+2]||'').trim(), u=(v[c+3]||'').trim(); if(g||n) m[i]={nm,g,sala,u}; }); out.push({d,m}); } return out; }
function gAuto(r){ const P=DW.data.posilki, days=gDays(r), MI=mainIx().filter(i=>i>=0), st={};
  const baza=((G.ed||{})[gKey(r)]||{}).baza, mid=days.slice(1,-1), ord=days.slice(1).concat(days.slice(0,1)), bd=baza&&days.find(x=>x.d===baza);
  MI.forEach(i=>{ const all=days.map(x=>x.m[i]).filter(Boolean); if(!all.length){ st[i]={g:'',sala:'',u:'',n:0}; return; }
    const src=bd&&bd.m[i]?[bd.m[i]]:mid.some(x=>x.m[i])?mid.map(x=>x.m[i]).filter(Boolean):ord.map(x=>x.m[i]).filter(Boolean);
    st[i]={g:mode(src.map(x=>x.g)),sala:mode(src.map(x=>x.sala)),u:mode(src.map(x=>x.u)),n:all.length}; });
  const sala0=mode(MI.map(i=>st[i].sala));
  const GM=MI.filter(i=>st[i].n&&st[i].g), godz=GM.map(i=>`${P[i]} ${hh(st[i].g)}`), pad=t=>String(t).replace(/^(\d):/,'0$1:');
  const odst=[]; days.forEach((x,di)=>{ const it=[];
    MI.forEach(i=>{ const e=x.m[i], s=st[i]; if(!s.n) return;
      if(!e){ if(di>0&&di<days.length-1) it.push('bez: '+P[i].toLowerCase()); return; }
      const a=[]; if(e.g&&e.g!==s.g) a.push(hh(e.g)); if(e.sala&&e.sala!==s.sala) a.push(`(${e.sala})`); if(e.u&&e.u!==s.u) a.push('– '+e.u);
      if(a.length) it.push(`${P[i]} ${a.join(' ')}`); });
    Object.keys(x.m).map(Number).filter(i=>!MI.includes(i)).forEach(i=>{ const e=x.m[i]; it.push(`${e.nm}${e.g?' '+hh(e.g):''}${e.sala&&e.sala!==sala0?` (${e.sala})`:''}${e.u?' – '+e.u:''}`); });
    if(it.length) odst.push(`${dm(x.d)}: ${it.join(' · ')}`); });
  const o={}; MI.forEach(i=>{ o[['sniadanie','obiad','kolacja'][mainIx().indexOf(i)]]=st[i].n?hh(st[i].g):''; });
  const v=r.v; return Object.assign({nazwa:String(v[1]||'').trim(),godziny:godz.join('\n'),posilki:GM.map(i=>P[i]).join('\n'),godz_lista:GM.map(i=>'godz. '+pad(st[i].g)).join('\n'),odstepstwa:odst.join('\n'),termin:v[9]&&v[11]&&v[9]!==v[11]?`${v[9]} – ${v[11]}`:(v[9]||''),rodzaj:String(v[4]||'').trim(),osoby:String(v[7]||'').trim()},o); }
function gTablesFn(){ const M=new Map(), S2=new Map();
  try{ (halls().halls||[]).forEach(h=>(h.tables||[]).forEach(t=>(t.only||[]).forEach(k=>{ const a=M.get(k)||new Set(); a.add(t.no); M.set(k,a); }))); }catch(e){}
  if(typeof S!=='undefined'&&S&&S.tiles&&typeof simulate==='function'){ const d0=R.day; try{ S.tiles.forEach((_,i)=>{ R.day=i; simulate(); (R.ev||[]).forEach(e=>{ if(!e.seats||!e.seats.length) return; const k=norm(e.name), nos=[...new Set(e.seats.map(s=>s.t.no))].sort((a,b)=>a-b).join(', '); const m=S2.get(k)||new Map(); m.set(nos,(m.get(nos)||0)+1); S2.set(k,m); }); }); }catch(e){} finally{ R.day=d0; try{ simulate(); }catch(e){} } }
  return k=>{ if(M.has(k)) return [...M.get(k)].sort((a,b)=>a-b).join(', '); const m=S2.get(k); return m?[...m.entries()].sort((a,b)=>b[1]-a[1])[0][0]:''; }; }
function gRec(r,forPrint){ const k=gKey(r), a=gAuto(r), e=G.ed[k]||{}, o=G.opt; a.stol=e.stol!=null?e.stol:(G.tab?G.tab(k):''); if(e.odst!=null) a.odstepstwa=e.odst; if(e.nazwa!=null&&e.nazwa.trim()) a.nazwa=e.nazwa; const T0=gTplRaw(); a.naglowek=G.opt.nagl[T0.id]!=null?G.opt.nagl[T0.id]:(T0.defNagl||''); a.qr=((o.qrs||[])[0]||{}).url||'';
  if(e.godz!=null){ const L=e.godz.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{ const m=x.match(/^(.*?)[\s–-]*(\d{1,2})[:.](\d{2})\s*$/); return m?[m[1].trim(),m[2].padStart(2,'0')+':'+m[3]]:[x,'']; }); a.posilki=L.map(x=>x[0]).join('\n'); a.godz_lista=L.map(x=>x[1]?'godz. '+x[1]:'').join('\n'); a.godziny=L.map(x=>x.join(' ').trim()).join('\n'); }
  if(forPrint!==false){ if(!o.stol) a.stol=''; if(!o.godz){ a.godziny=a.posilki=a.godz_lista=''; a.sniadanie=a.obiad=a.kolacja=''; } if(!o.odst) a.odstepstwa=''; if(!o.termin) a.termin=''; } return a; }
function gTplRaw(){ const ks=W.list.filter(t=>kindOf(t)==='k'); let T=ks.find(t=>t.id===G.opt.tpl)||ks[0]; if(!T){ T=JSON.parse(JSON.stringify(WZORY_K[0])); W.list.push(T); persist(); } return T; }
function gTpl(){ const T=gTplRaw(), c=JSON.parse(JSON.stringify(T)), sz=G.opt.sz||{}, R0=ROZM[c.size]||ROZM.a5p;
  c.fields.forEach(f=>{ if(f.type==='img'||f.type==='qr'||!f.t) return; if(G.opt.font) f.f=G.opt.font; const m=SZ.find(([k,,rx])=>rx.test(f.t)); if(m&&sz[m[0]]&&sz[m[0]]!==100) f.s=(f.s||12)*sz[m[0]]/100; });
  const Q=G.opt.qrs||[]; if(!Q.length) c.fields=c.fields.filter(f=>f.type!=='qr'); else if(!c.fields.some(f=>f.type==='qr')) c.fields.push({id:'qrAuto',type:'qr',x:R0.w-30,y:R0.h-30,w:20,h:20,c:'#111111'});
  const P=((G.opt.pos||{})[c.id])||{}, ap=()=>c.fields.forEach(f=>{ if(P[f.id]) Object.assign(f,P[f.id]); }); ap();
  const q0=c.fields.find(f=>f.type==='qr')||{x:R0.w-30,y:R0.h-30,w:20,h:20,c:'#111111'};
  Q.slice(1).forEach((q,i)=>c.fields.push({id:'qr_'+q.id,type:'qr',u:q.url||'',x:Math.max(2,q0.x-(i+1)*(q0.w+4)),y:q0.y,w:q0.w,h:q0.h,c:q0.c||'#111111'}));
  const gw=(G.opt.godzW||{})[c.id], fp=c.fields.find(f=>/\{posilki\}/.test(f.t||'')), fg=c.fields.find(f=>/\{godz_lista\}/.test(f.t||''));
  if(gw&&fp&&fg){ const cx=(fp.x+fg.x+fg.w)/2; fp.w=fg.w=gw*.56; fp.x=cx-gw/2; fg.x=cx+gw/2-fg.w; }
  ap();
  return c; }
const gSave=()=>{ cacheSet('winietki_k_opt',G.opt); cacheSet('winietki_k_edit',G.ed); };
function gDom(){ if($('wgDlg')) return; const d=document.createElement('dialog'); d.id='wgDlg'; d.className='wgdlg';
  d.innerHTML=`<div class="wg"><header class="wgh"><span class="wgi">🏷</span><div><b>Winietki grup</b><small>korespondencja seryjna · A5 pionowo</small></div><span class="grow"></span><button type="button" class="tbtn" id="wgX" aria-label="Zamknij">✕</button></header>
  <div class="wgb"><section class="wgl"><input id="wgQ" placeholder="Szukaj grupy…" aria-label="Szukaj grupy"><div class="wgchips" id="wgChips"></div><div class="wglist" id="wgList"></div></section>
  <section class="wgc"><div class="wgnav"><span class="seg" id="wgView"><button type="button" data-v="all">▦ Wszystkie</button><button type="button" data-v="one">▢ Jedna</button></span><span class="wgone"><button type="button" class="btn" id="wgPrev" aria-label="Poprzednia">‹</button><span id="wgPos"></span><button type="button" class="btn" id="wgNext" aria-label="Następna">›</button></span></div><div class="wgstage" id="wgStage"></div></section>
  <section class="wgr" id="wgR"></section></div>
  <footer class="wgf"><span id="wgInfo"></span><span class="grow"></span><label class="if"><span>Papier</span><select id="wgPaper"><option value="A5">A5 – 1 winietka na kartce</option><option value="A4">A4 – 2 różne winietki (do przecięcia)</option><option value="A4S">A4 symetrycznie – ta sama 2× (zgiąć na pół)</option></select></label><button type="button" class="btn" id="wgCalB" title="Margines i przesunięcie drukarki">📐 Kalibracja</button><button type="button" class="primary" id="wgGo">🖨 Drukuj / PDF</button></footer>
  <div class="wgcal" id="wgCal" hidden><b>Kalibracja druku</b><label>Margines od krawędzi kartki<input type="number" id="cS" step="0.5" min="0" max="20"> mm</label><label>X lewej połowy<input type="number" id="cX" step="0.5" min="-20" max="20"> mm</label><label>X prawej połowy<input type="number" id="cX2" step="0.5" min="-20" max="20"> mm</label><label>Y obie (− w górę)<input type="number" id="cY" step="0.5" min="-20" max="20"> mm</label><button type="button" class="btn" id="cTest">🖨 Wydruk testowy</button><span class="note">Drukuj zawsze w skali 100%. Winietka sama się lekko pomniejszy, żeby zmieścić margines.</span></div></div>`;
  document.body.appendChild(d); d.addEventListener('close',()=>{ G.on=false; });
  $('wgX').onclick=()=>d.close(); $('wgQ').oninput=e=>{ G.q=e.target.value; gList(); };
  $('wgPrev').onclick=()=>gStep(-1); $('wgNext').onclick=()=>gStep(1);
  $('wgPaper').onchange=e=>{ G.opt.paper=e.target.value; gSave(); gInfo(); };
  $('wgGo').onclick=gPrint;
  $('wgCalB').onclick=()=>{ const c=$('wgCal'); c.hidden=!c.hidden; $('cS').value=G.cal.safe; $('cX').value=G.cal.dxL; $('cX2').value=G.cal.dxR; $('cY').value=G.cal.dy; };
  [['cS','safe'],['cX','dxL'],['cX2','dxR'],['cY','dy']].forEach(([id,k])=>$(id).oninput=e=>{ const v=parseFloat(String(e.target.value).replace(',','.')); if(!isNaN(v)){ G.cal[k]=v; cacheSet('winietki_cal',G.cal); } });
  $('cTest').onclick=async()=>{ status('Tworzę wydruk testowy…'); try{ const d=await api('/api/pdf',{html:calTest(G.cal),name:'Kalibracja drukarki'}); if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka); }catch(er){ status(er.message,true); } };
  $('wgView').querySelectorAll('button').forEach(b=>b.onclick=()=>{ G.opt.view=b.dataset.v; gSave(); gPrev(); });
  d.addEventListener('keydown',e=>{ if(e.target.closest('input,textarea,select')) return; if(e.key==='ArrowRight'){ gStep(1); e.preventDefault(); } if(e.key==='ArrowLeft'){ gStep(-1); e.preventDefault(); } });
  new ResizeObserver(()=>{ if(G.on) gPrev(); }).observe($('wgStage')); }
const selRows=()=>G.rows.filter(r=>G.sel.has(r.n));
function gStep(d){ const L=selRows().length?selRows():G.rows; if(!L.length) return; let i=L.findIndex(r=>r.n===G.cur); i=(i+d+L.length)%L.length; G.cur=L[i].n; gList(); gPrev(); gSide(); }
function gChips(){ const all=G.rows, vis=visRows(), pk=[...DW.picks], by=new Map(); all.forEach(r=>{ const k=String(r.v[4]||'').trim()||'bez rodzaju', K=k.toUpperCase(); const o=by.get(K)||{n:k,rows:[]}; o.rows.push(r); by.set(K,o); });
  const chip=(id,t,n)=>`<button type="button" class="wgchip" data-c="${id}">${t} <i>${n}</i></button>`;
  $('wgChips').innerHTML=(pk.length?chip('pk','☑ Zaznaczone w tabeli',pk.length):'')+chip('vis','⏷ Widoczne (filtr)',vis.length)+[...by.values()].map((o,i)=>chip('r'+i,esc(o.n),o.rows.length)).join('')+chip('all','Wszystkie',all.length)+chip('none','Żadne','✕');
  const R2=[...by.values()];
  $('wgChips').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ const c=b.dataset.c; let L=c==='pk'?all.filter(r=>DW.picks.has(r.n)):c==='vis'?vis:c==='all'?all:c==='none'?[]:R2[+c.slice(1)].rows;
    if(c[0]==='r'&&G.sel.size&&b.classList.contains('on')){ L.forEach(r=>G.sel.delete(r.n)); } else if(c[0]==='r'&&G.lastChip&&G.lastChip[0]==='r'){ L.forEach(r=>G.sel.add(r.n)); } else G.sel=new Set(L.map(r=>r.n));
    G.lastChip=c; if(!G.sel.has(G.cur)&&G.sel.size) G.cur=[...G.sel][0]; gAll(); }); }
function gList(){ const nq=norm(G.q||''), L=G.rows.filter(r=>!nq||norm(r.v[1]).includes(nq));
  $('wgList').innerHTML=L.map(r=>`<label class="wgrow${r.n===G.cur?' cur':''}${G.sel.has(r.n)?' on':''}" data-n="${r.n}"><input type="checkbox" ${G.sel.has(r.n)?'checked':''}><span><b>${esc(r.v[1])}</b><small>${esc(r.v[4]||'')} · ${esc(r.v[9]||'')}${r.v[11]&&r.v[11]!==r.v[9]?'–'+esc(String(r.v[11]).slice(0,5)):''}</small></span></label>`).join('')||'<p class="note">Brak grup.</p>';
  $('wgList').querySelectorAll('.wgrow').forEach(el=>{ const n=+el.dataset.n, cb=el.querySelector('input');
    cb.onclick=e=>{ e.stopPropagation(); if(cb.checked) G.sel.add(n); else G.sel.delete(n); el.classList.toggle('on',cb.checked); gInfo(); };
    el.onclick=e=>{ if(e.target===cb) return; e.preventDefault(); G.cur=n; gList(); gPrev(); gSide(); }; });
  const c=$('wgList').querySelector('.cur'); if(c&&c.scrollIntoViewIfNeeded) c.scrollIntoViewIfNeeded(false);
  const L2=selRows(), i=L2.findIndex(r=>r.n===G.cur); $('wgPos').textContent=L2.length?`${i>=0?i+1:'–'} / ${L2.length}`:'0 / 0'; }
function gPrev(){ const st=$('wgStage'); $('wgView').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===G.opt.view)); document.querySelector('.wgone').style.visibility=G.opt.view==='all'?'hidden':'';
  if(G.opt.view==='all'){ gGrid(); return; } st.classList.remove('all'); const r=G.rows.find(x=>x.n===G.cur)||selRows()[0]||G.rows[0]; if(!r){ st.innerHTML='<p class="note">Brak grup w Danych.</p>'; return; }
  const T=gTpl(), Rz=ROZM[T.size]||ROZM.a5p, pw=Rz.w*96/25.4, ph=Rz.h*96/25.4, k=Math.max(.2,Math.min((st.clientWidth-24)/pw,(st.clientHeight-24)/ph));
  st.innerHTML=`<style>${fontCss(T)}${CARD_CSS}</style><div class="wgcard" style="width:${pw*k}px;height:${ph*k}px"><div style="transform:scale(${k});transform-origin:0 0">${face(T,gRec(r))}</div></div><p class="wghint"><button type="button" class="btn sm" id="wgAddT">＋ Tekst</button><label class="btn sm">＋ Obraz / logo<input type="file" id="wgAddI" accept="image/*" hidden></label><span>Kliknij pole = edycja · przeciągnij = przesuń · róg = rozmiar</span><button type="button" class="lnk" id="wgPosR">↺ układ z szablonu</button></p>`; fitAll(st); gDrag(st,k,T); }
function gDrag(st,k,T){ const mm=96/25.4*k, tid=gTplRaw().id; gHintBind(); const pr=$('wgPosR'); if(pr) pr.onclick=()=>{ if(G.opt.pos) delete G.opt.pos[tid]; if(G.opt.godzW) delete G.opt.godzW[tid]; gSave(); gPrev(); gSide(); };
  st.querySelectorAll('.wfl[data-f]').forEach(el=>{ const fid=el.dataset.f; if(fid==='k') return; el.classList.add('wgdr'); if(fid===G.fsel) el.classList.add('sel'); const h=document.createElement('i'); h.className='wgrs'; el.appendChild(h);
    el.onpointerdown=e=>{ const f=T.fields.find(x=>x.id===fid); if(!f) return; e.preventDefault(); const rs=e.target===h, x0=e.clientX, y0=e.clientY, s0={x:f.x,y:f.y,w:f.w,h:f.h}; el.setPointerCapture(e.pointerId); el.classList.add('on');
      el.onpointermove=ev=>{ const dx=(ev.clientX-x0)/mm, dy=(ev.clientY-y0)/mm, q=v=>Math.round(v*2)/2; if(rs){ f.w=Math.max(4,q(s0.w+dx)); f.h=Math.max(2,q(s0.h+dy)); el.style.width=f.w+'mm'; el.style.height=f.h+'mm'; } else { f.x=q(s0.x+dx); f.y=q(s0.y+dy); el.style.left=f.x+'mm'; el.style.top=f.y+'mm'; } };
      el.onpointerup=()=>{ el.onpointermove=el.onpointerup=null; el.classList.remove('on'); if(f.x===s0.x&&f.y===s0.y&&f.w===s0.w&&f.h===s0.h){ G.fsel=fid; st.querySelectorAll('.wgdr').forEach(x=>x.classList.toggle('sel',x.dataset.f===fid)); gSide(); return; } const P=(G.opt.pos=G.opt.pos||{}), t=(P[tid]=P[tid]||{}); t[fid]={x:f.x,y:f.y,w:f.w,h:f.h}; gSave(); gPrev(); }; }; }); }
const gGz=(a,e)=>e.godz!=null?e.godz:(a.posilki?a.posilki.split('\n').map((n,i)=>(n+' '+String((a.godz_lista||'').split('\n')[i]||'').replace('godz. ','')).trim()).join('\n'):'');
function gGrid(){ const st=$('wgStage'), L=selRows(); st.classList.add('all'); if(!L.length){ st.innerHTML='<p class="note">Zaznacz grupy po lewej – tu zobaczysz wszystkie winietki i poprawisz nazwy.</p>'; return; }
  const T=gTpl(), Rz=ROZM[T.size]||ROZM.a5p, pw=Rz.w*96/25.4, ph=Rz.h*96/25.4, cw=Math.max(150,Math.min(230,(st.clientWidth-40)/3-16)), k=cw/pw, top=st.scrollTop;
  st.innerHTML=`<style>${fontCss(T)}${CARD_CSS}</style><div class="wggrid">${L.map(r=>{ const a=gRec(r), e=G.ed[gKey(r)]||{}; return `<div class="wgit${r.n===G.cur?' cur':''}" data-n="${r.n}"><div class="wgcard" style="width:${pw*k}px;height:${ph*k}px"><div class="wgsc" style="transform:scale(${k});transform-origin:0 0">${face(T,a)}</div></div><textarea rows="2" data-nm="${r.n}" title="Nazwa na winietce (Enter = nowa linia)"${e.nazwa?' class="ed"':''}>${esc(a.nazwa)}</textarea><textarea rows="3" data-gz="${r.n}" class="wggz${e.godz!=null?' ed':''}" title="Godziny główne: jedna linia = posiłek i godzina" placeholder="Śniadanie 08:30">${esc(gGz(gRec(r,false),e))}</textarea></div>`; }).join('')}</div>`;
  fitAll(st); st.scrollTop=top;
  st.querySelectorAll('.wgit').forEach(it=>{ const n=+it.dataset.n, r=G.rows.find(x=>x.n===n), ta=it.querySelector('textarea');
    it.querySelector('.wgcard').onclick=()=>{ G.cur=n; st.querySelectorAll('.wgit').forEach(x=>x.classList.toggle('cur',x===it)); gList(); gSide(); };
    ta.onfocus=()=>{ if(G.cur!==n){ G.cur=n; st.querySelectorAll('.wgit').forEach(x=>x.classList.toggle('cur',x===it)); gList(); gSide(); } };
    const gz=it.querySelector('[data-gz]'); gz.onfocus=ta.onfocus; gz.oninput=()=>{ const k2=gKey(r); (G.ed[k2]=G.ed[k2]||{}).godz=gz.value; gz.classList.add('ed'); gSave(); const sc=it.querySelector('.wgsc'); sc.innerHTML=face(gTpl(),gRec(r)); fitAll(sc); const gi=$('wgGodz'); if(gi&&G.cur===n) gi.value=gz.value; };
    ta.oninput=()=>{ const k2=gKey(r); (G.ed[k2]=G.ed[k2]||{}).nazwa=ta.value; ta.classList.add('ed'); gSave(); const sc=it.querySelector('.wgsc'); sc.innerHTML=face(gTpl(),gRec(r)); fitAll(sc); const ni=$('wgNm'); if(ni&&G.cur===n) ni.value=ta.value; }; }); }
const rdImg=(f,cb)=>{ if(!f) return; const r=new FileReader(); r.onload=()=>cb(r.result); r.readAsDataURL(f); };
let gPT=0; const gPersist=()=>{ clearTimeout(gPT); gPT=setTimeout(persist,400); };
function gHintBind(){ const a=$('wgAddT'), b=$('wgAddI');
  if(a) a.onclick=()=>{ const T=gTplRaw(), R0=ROZM[T.size]||ROZM.a5p, id=fid(); T.fields.push({id,x:16,y:R0.h/2-8,w:R0.w-32,h:16,t:'Nowy tekst',f:FONTY[0][0],s:18,al:'center',va:'middle',c:'#333333',fit:1}); persist(); G.fsel=id; gPrev(); gSide(); const t=$('eT'); if(t){ t.focus(); t.select(); } };
  if(b) b.onchange=e=>rdImg(e.target.files[0],src=>{ const T=gTplRaw(), id=fid(); T.fields.push({id,type:'img',src,x:44,y:20,w:60,h:40,fit:'contain'}); persist(); G.fsel=id; gPrev(); gSide(); }); }
function gSel(){ const T=gTpl(); return G.fsel?T.fields.find(f=>f.id===G.fsel):null; }
function gEdHtml(){ const f=gSel(); if(!f) return ''; const fonts=allFonts(), hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:'#333333';
  let h=`<div class="wgstep wged"><h4><i>✎</i>Zaznaczone pole<span class="grow"></span><button type="button" class="lnk" id="eX">✕ odznacz</button></h4>`;
  if(f.type==='img') h+=`<div class="wgrowb"><label class="btn sm">🖼 Zmień obraz<input type="file" id="eImg" accept="image/*" hidden></label><select id="eFit"><option value="contain"${f.fit==='contain'?' selected':''}>zmieść</option><option value="cover"${f.fit==='cover'?' selected':''}>wypełnij (przytnij)</option><option value="fill"${!f.fit||f.fit==='fill'?' selected':''}>rozciągnij</option></select></div><label class="wgsz"><span>Krycie</span><input type="range" id="eOp" min="10" max="100" value="${Math.round((f.op==null?1:f.op)*100)}"><b>${Math.round((f.op==null?1:f.op)*100)}%</b></label>`;
  else if(f.type==='qr') h+=`<div class="wgrowb"><span class="wgl2">Kolor kodu</span><input type="color" id="eC" value="${hex(f.c)}"></div><p class="note">Link zmieniasz w sekcji „Kody QR”.</p>`;
  else h+=`<label class="if col"><span>Treść</span><textarea id="eT" rows="2">${esc(f.t||'')}</textarea></label><div class="wgchips">${POLA_K.map(([k,n])=>`<button type="button" class="wgchip" data-ins="{${k}}" title="${esc(n)}">{${k}}</button>`).join('')}</div>
   <div class="wged2"><label title="Rozmiar (pt)">pt<input type="number" id="eS" min="4" max="200" step="1" value="${Math.round(f.s||12)}"></label><label title="Kolor tekstu">A<input type="color" id="eC" value="${hex(f.c)}"></label><label title="Tło pola"><input type="checkbox" id="eBon"${f.bg?' checked':''}>tło<input type="color" id="eB" value="${hex(f.bg||'#ffffff')}"></label></div>
   <div class="wged2 seg">${[['left','⇤'],['center','↔'],['right','⇥']].map(([v,t])=>`<button type="button" data-al="${v}"${(f.al||'left')===v?' class="on"':''}>${t}</button>`).join('')}<button type="button" id="eBold"${f.b?' class="on"':''}><b>B</b></button><button type="button" id="eIt"${f.i?' class="on"':''}><i>I</i></button><button type="button" id="eUp"${f.up?' class="on"':''}>AA</button></div>
   <select id="eF"><option value="">czcionka globalna</option>${fonts.map(([v,n])=>`<option value="${esc(v)}"${v===f.f?' selected':''}>${esc(n)}</option>`).join('')}</select>`;
  return h+`<button type="button" class="btn sm danger" id="eDel">🗑 Usuń pole</button></div>`; }
function gEdBind(){ const T=gTplRaw(), on=(id,ev,fn)=>{ const e=$(id); if(e) e[ev]=fn; }, re=()=>{ gPersist(); gPrev(); };
  on('wgDup','onclick',()=>{ const c=JSON.parse(JSON.stringify(T)); c.id='wk_'+fid(); c.name=T.name.replace(/ \(A5\)$/,'')+' – kopia'; delete c.ver; W.list.push(c); const P=G.opt.pos||{}; if(P[T.id]) P[c.id]=JSON.parse(JSON.stringify(P[T.id])); G.opt.tpl=c.id; persist(); gSave(); gSide(); gPrev(); });
  on('wgOrig','onclick',()=>{ const o=WZORY_K.find(t=>t.id===T.id); if(!o) return; const i=W.list.findIndex(t=>t.id===T.id); W.list[i]=JSON.parse(JSON.stringify(o)); if(G.opt.pos) delete G.opt.pos[T.id]; if(G.opt.godzW) delete G.opt.godzW[T.id]; G.fsel=null; persist(); gSave(); gSide(); gPrev(); });
  on('wgTDel','onclick',()=>{ if(W.list.filter(t=>kindOf(t)==='k').length<2) return; W.list=W.list.filter(t=>t.id!==T.id); G.opt.tpl=''; G.fsel=null; persist(); gSave(); gSide(); gPrev(); });
  on('wgBg','oninput',e=>{ T.bg=e.target.value; re(); });
  on('wgBgI','onchange',e=>rdImg(e.target.files[0],src=>{ T.img=src; persist(); gSide(); gPrev(); }));
  on('wgBgX','onclick',()=>{ delete T.img; persist(); gSide(); gPrev(); });
  const f0=gSel(); if(!f0) return; const id=f0.id, f=T.fields.find(x=>x.id===id);
  on('eX','onclick',()=>{ G.fsel=null; gSide(); gPrev(); });
  on('eDel','onclick',()=>{ if(id==='qrAuto'||(f&&f.type==='qr')) G.opt.qrs.splice(0,1); else if(id.startsWith('qr_')) G.opt.qrs=G.opt.qrs.filter(q=>'qr_'+q.id!==id); else T.fields=T.fields.filter(x=>x.id!==id); G.fsel=null; persist(); gSave(); gSide(); gPrev(); });
  if(!f){ return; }
  on('eT','oninput',e=>{ f.t=e.target.value; re(); });
  document.querySelectorAll('#wgR [data-ins]').forEach(b=>b.onclick=()=>{ const t=$('eT'); const a=t.selectionStart||t.value.length; t.value=t.value.slice(0,a)+b.dataset.ins+t.value.slice(t.selectionEnd||a); f.t=t.value; re(); t.focus(); });
  on('eS','oninput',e=>{ const v=+e.target.value; if(v>=4){ f.s=v; re(); } });
  on('eC','oninput',e=>{ f.c=e.target.value; re(); });
  on('eB','oninput',e=>{ f.bg=e.target.value; $('eBon').checked=true; re(); });
  on('eBon','onchange',e=>{ if(e.target.checked) f.bg=$('eB').value; else delete f.bg; re(); });
  document.querySelectorAll('#wgR [data-al]').forEach(b=>b.onclick=()=>{ f.al=b.dataset.al; re(); gSide(); });
  on('eBold','onclick',()=>{ f.b=f.b?0:1; re(); gSide(); }); on('eIt','onclick',()=>{ f.i=f.i?0:1; re(); gSide(); }); on('eUp','onclick',()=>{ f.up=f.up?0:1; re(); gSide(); });
  on('eF','onchange',e=>{ if(e.target.value) f.f=e.target.value; re(); });
  on('eImg','onchange',e=>rdImg(e.target.files[0],src=>{ f.src=src; persist(); gPrev(); }));
  on('eFit','onchange',e=>{ f.fit=e.target.value; re(); });
  on('eOp','oninput',e=>{ f.op=+e.target.value/100; e.target.nextElementSibling.textContent=e.target.value+'%'; re(); }); }
function gSide(){ const T=gTpl(), o=G.opt, r=G.rows.find(x=>x.n===G.cur), ks=W.list.filter(t=>kindOf(t)==='k'), fonts=allFonts();
  const tg=(id,t,sub,on,lock)=>`<label class="wgtg${on?' on':''}"><input type="checkbox" data-o="${id}"${on?' checked':''}${lock?' disabled':''}><span><b>${t}</b><small>${sub}</small></span><i></i></label>`;
  const thumb=t=>{ const Rz=ROZM[t.size]||ROZM.a5p, k=64/(Rz.w*96/25.4); return `<button type="button" class="wgth${t.id===(G.opt.tpl)?' on':''}" data-t="${esc(t.id)}" title="${esc(t.name)}"><span style="width:${Rz.w*96/25.4*k}px;height:${Rz.h*96/25.4*k}px"><span style="transform:scale(${k});transform-origin:0 0;display:block">${face(t,SAMPLE_K)}</span></span><small>${esc(t.name.replace(/^Grupa – /,'').replace(/ \(A5\)$/,''))}</small></button>`; };
  const a=r?gRec(r,false):null, e=r?(G.ed[gKey(r)]||{}):{};
  $('wgR').innerHTML=`<div class="wgstep"><h4><i>1</i>Szablon</h4><div class="wgths">${ks.map(thumb).join('')}</div><div class="wgrowb wgtb"><button type="button" class="btn sm" id="wgDup" title="Zrób kopię szablonu do własnych zmian">⧉ Kopia</button>${WZORY_K.some(t=>t.id===gTplRaw().id)?'<button type="button" class="btn sm" id="wgOrig" title="Przywróć szablon do wersji fabrycznej">↺ Oryginał</button>':'<button type="button" class="btn sm" id="wgTDel">🗑 Usuń</button>'}</div>
   <div class="wgrowb wgtb"><span class="wgl2">Tło</span><input type="color" id="wgBg" value="${esc(/^#[0-9a-f]{6}$/i.test(gTplRaw().bg||'')?gTplRaw().bg:'#ffffff')}" title="Kolor tła"><label class="btn sm">🖼 obraz<input type="file" id="wgBgI" accept="image/*" hidden></label>${gTplRaw().img?'<button type="button" class="btn sm" id="wgBgX" title="Usuń obraz tła">✕</button>':''}</div></div>${gEdHtml()}
   <div class="wgstep"><h4><i>2</i>Czcionka</h4><div class="wgrowb"><select id="wgFont"><option value="">jak w szablonie</option>${fonts.map(([v,n])=>`<option value="${esc(v)}"${v===o.font?' selected':''} style="font-family:${esc(v)}">${esc(n)}</option>`).join('')}</select><label class="btn sm" title="Wczytaj własną czcionkę (TTF/OTF/WOFF)">＋<input type="file" id="wgFF" accept=".ttf,.otf,.woff,.woff2" hidden></label></div></div>
   <div class="wgstep"><h4><i>3</i>Nagłówek</h4><input id="wgNagl" value="${esc(G.opt.nagl[gTplRaw().id]!=null?G.opt.nagl[gTplRaw().id]:(gTplRaw().defNagl||''))}" placeholder="np. JESIENNE INTEGRACJE 2026 (puste = brak)"></div>
   <div class="wgstep"><h4><i>4</i>Pola korespondencji</h4>${tg('nazwa','Nazwa grupy','zawsze',true,true)}${tg('stol','Numer stołu','z sali, można wpisać',o.stol)}${tg('godz','Godziny posiłków','śniadanie · obiad · kolacja',o.godz)}${tg('odst','Odstępstwa','na dole: data + zmiana',o.odst)}${tg('termin','Termin pobytu','od – do',o.termin)}</div>
   <div class="wgstep"><h4><i>✦</i>Kody QR</h4>${(o.qrs||[]).map((q,i)=>`<div class="wgqr"><span>${i+1}</span><input data-qr="${i}" value="${esc(q.url)}" placeholder="https://…"><button type="button" class="tbtn sm" data-qrx="${i}" title="Usuń kod QR" aria-label="Usuń kod QR">✕</button></div>`).join('')}<button type="button" class="btn sm" id="wgQrAdd">＋ Dodaj kod QR</button></div>
   <div class="wgstep"><h4><i>5</i>Wielkość czcionek</h4>${SZ.map(([k,n])=>{ const v=(o.sz||{})[k]||100; return `<label class="wgsz"><span>${n}</span><input type="range" min="50" max="200" step="5" value="${v}" data-sz="${k}"><b>${v}%</b></label>`; }).join('')}${(()=>{ const T0=gTpl(), fp=T0.fields.find(f=>/\{posilki\}/.test(f.t||'')), fg=T0.fields.find(f=>/\{godz_lista\}/.test(f.t||'')); if(!fp||!fg) return ''; const v=Math.round((o.godzW||{})[gTplRaw().id]||(fg.x+fg.w-fp.x)); return `<label class="wgsz"><span>Odstęp godzin</span><input type="range" min="40" max="130" step="2" value="${v}" id="wgGW"><b>${v} mm</b></label>`; })()}<button type="button" class="lnk" id="wgSzR">↺ wszystkie 100%</button></div>
   ${r?`<div class="wgstep cur"><h4><i>6</i>Ta grupa</h4><label class="if"><span>Nazwa na winietce ${e.nazwa?'<button type="button" class="lnk" id="wgNmA">↺ z Danych</button>':''}</span><textarea id="wgNm" rows="2">${esc(e.nazwa||a.nazwa)}</textarea></label>
   <label class="if"><span>Nr stołu</span><input id="wgStol" value="${esc(a.stol)}" placeholder="np. 4, 5"></label>
   ${(()=>{ const ds=gDays(r).map(x=>x.d); return ds.length>1?`<div class="wgbaza"><span>Godziny główne z dnia</span><div class="wgchips"><button type="button" class="wgchip${!e.baza?' on':''}" data-baza="">auto</button>${ds.map(d=>`<button type="button" class="wgchip${e.baza===d?' on':''}" data-baza="${esc(d)}">${esc(dm(d))}</button>`).join('')}</div></div>`:''; })()}
   <label class="if col"><span>Godziny ${e.godz!=null?'<button type="button" class="lnk" id="wgGodzA">↺ z Danych</button>':'<em>auto</em>'}</span><textarea id="wgGodz" rows="3" placeholder="Śniadanie 09:00">${esc(gGz(a,e))}</textarea></label>
   <label class="if col"><span>Odstępstwa ${e.odst!=null?'<button type="button" class="lnk" id="wgAuto">↺ przywróć auto</button>':'<em>auto</em>'}</span><textarea id="wgOdst" rows="4" placeholder="np. 02.12 (śr): Obiad 13:40">${esc(a.odstepstwa)}</textarea></label></div>`:''}`;
  $('wgR').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ G.opt.tpl=b.dataset.t; gSave(); gSide(); gPrev(); });
  $('wgR').querySelectorAll('[data-o]').forEach(c=>c.onchange=()=>{ G.opt[c.dataset.o]=c.checked; c.closest('.wgtg').classList.toggle('on',c.checked); if(c.dataset.o==='qr') $('wgQr').hidden=!c.checked; gSave(); gPrev(); });
  $('wgNagl').oninput=ev=>{ G.opt.nagl[gTplRaw().id]=ev.target.value; gSave(); gPrev(); };
  $('wgR').querySelectorAll('[data-qr]').forEach(x=>x.oninput=()=>{ G.opt.qrs[+x.dataset.qr].url=x.value; gSave(); gPrev(); });
  $('wgR').querySelectorAll('[data-qrx]').forEach(x=>x.onclick=()=>{ G.opt.qrs.splice(+x.dataset.qrx,1); gSave(); gSide(); gPrev(); });
  $('wgQrAdd').onclick=()=>{ G.opt.qrs.push({id:Date.now().toString(36),url:G.opt.qrs.length?'':'https://gwarek-travel.pl/'}); gSave(); gSide(); gPrev(); const L=$('wgR').querySelectorAll('[data-qr]'); if(L.length) L[L.length-1].focus(); };
  const gwI=$('wgGW'); if(gwI) gwI.oninput=()=>{ (G.opt.godzW=G.opt.godzW||{})[gTplRaw().id]=+gwI.value; gwI.nextElementSibling.textContent=gwI.value+' mm'; gSave(); gPrev(); };
  $('wgR').querySelectorAll('[data-sz]').forEach(x=>x.oninput=()=>{ (G.opt.sz=G.opt.sz||{})[x.dataset.sz]=+x.value; x.nextElementSibling.textContent=x.value+'%'; gSave(); gPrev(); });
  $('wgSzR').onclick=()=>{ G.opt.sz={}; gSave(); gSide(); gPrev(); };
  $('wgFont').onchange=e=>{ G.opt.font=e.target.value; gSave(); gPrev(); };
  $('wgFF').onchange=e=>{ const f=e.target.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>{ const x={fam:'F'+Date.now().toString(36),n:f.name.replace(/\.[^.]+$/,''),d:rd.result}; FX.list.push(x); cacheSet('winietki_fonty',FX.list); regFont(x); G.opt.font=`'${x.fam}',sans-serif`; gSave(); setTimeout(()=>{ gSide(); gPrev(); },300); }; rd.readAsDataURL(f); };
  gEdBind(); fitAll($('wgR'));
  if(r){ const k=gKey(r), upd=()=>{ gSave(); gPrev(); };
    $('wgStol').oninput=ev=>{ (G.ed[k]=G.ed[k]||{}).stol=ev.target.value; if(ev.target.value&&!G.opt.stol){ G.opt.stol=true; const c=$('wgR').querySelector('[data-o=stol]'); c.checked=true; c.closest('.wgtg').classList.add('on'); } upd(); };
    $('wgNm').oninput=ev=>{ (G.ed[k]=G.ed[k]||{}).nazwa=ev.target.value; gSave(); gPrev(); };
    const na=$('wgNmA'); if(na) na.onclick=()=>{ delete G.ed[k].nazwa; gSave(); gPrev(); gSide(); };
    document.querySelectorAll('#wgR [data-baza]').forEach(b=>b.onclick=()=>{ const e2=(G.ed[k]=G.ed[k]||{}); if(b.dataset.baza) e2.baza=b.dataset.baza; else delete e2.baza; delete e2.odst; delete e2.godz; gSave(); gPrev(); gSide(); });
    $('wgGodz').oninput=ev=>{ (G.ed[k]=G.ed[k]||{}).godz=ev.target.value; gSave(); gPrev(); };
    const ga=$('wgGodzA'); if(ga) ga.onclick=()=>{ delete G.ed[k].godz; gSave(); gPrev(); gSide(); };
    $('wgOdst').oninput=ev=>{ (G.ed[k]=G.ed[k]||{}).odst=ev.target.value; upd(); };
    const au=$('wgAuto'); if(au) au.onclick=()=>{ if(G.ed[k]) delete G.ed[k].odst; upd(); gSide(); }; } }
function gInfo(){ const n=selRows().length; $('wgInfo').innerHTML=n?`<b>${n}</b> ${n===1?'winietka':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'winietki':'winietek'} · ${G.opt.paper==='A4'?Math.ceil(n/2)+' kart A4':G.opt.paper==='A4S'?n+' kart A4 (2× ta sama)':n+' kart A5'}`:'Zaznacz grupy po lewej'; $('wgGo').disabled=!n; }
function gAll(){ gChips(); gList(); gPrev(); gSide(); gInfo(); $('wgPaper').value=G.opt.paper; }
/* Druk z marginesem bezpieczeństwa i korektą przesunięcia drukarki */
const CAL0={safe:6,dxL:0,dxR:0,dy:0}; const calN=c=>{ c=Object.assign({},CAL0,c||{}); if(c.dx!=null&&c.dxL===0&&c.dxR===0){ c.dxL=c.dxR=+c.dx||0; } delete c.dx; return c; };
const pageHtml=(T,pw,ph,body)=>`<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/${T?fontCss(T):''}@page{size:${pw}mm ${ph}mm;margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}html,body{margin:0}section.pg{position:relative;width:${pw}mm;height:${ph}mm;overflow:hidden;page-break-after:always}.ci{position:absolute}.mk{position:absolute;background:#999}${CARD_CSS}</style></head><body>${body}${FIT_JS}</body></html>`;
function gSheet(T,recs,mode,cal){ const Rz=ROZM[T.size]||ROZM.a5p, c=calN(cal), one=mode==='A5', pw=one?148:297, ph=210, per=one?1:2, half=pw/per, sm=Math.max(0,+c.safe||0);
  const k=Math.min(1,(half-2*sm)/Rz.w,(ph-2*sm)/Rz.h), cw=Rz.w*k, ch=Rz.h*k, dxs=[+c.dxL||0,+c.dxR||0], dm=(dxs[0]+dxs[1])/2, dy=+c.dy||0, pages=[];
  for(let i=0;i<recs.length;i+=per) pages.push(recs.slice(i,i+per));
  const marks=per===2?`<i class="mk" style="left:${half+dm-.1}mm;top:0;width:.2mm;height:${Math.max(3,sm-1)}mm"></i><i class="mk" style="left:${half+dm-.1}mm;bottom:0;width:.2mm;height:${Math.max(3,sm-1)}mm"></i>`:'';
  const body=pages.map(pg=>`<section class="pg">${pg.map((r,i)=>`<div class="ci" style="left:${(i*half+(half-cw)/2+dxs[i])/k}mm;top:${((ph-ch)/2+dy)/k}mm;width:${Rz.w}mm;height:${Rz.h}mm;zoom:${k}">${face(T,r)}</div>`).join('')}${marks}</section>`).join('');
  return {html:pageHtml(T,pw,ph,body),pages:pages.length,k}; }
function calTest(cal){ const c=calN(cal), L=+c.dxL||0, Rr=+c.dxR||0, dy=+c.dy||0, W=297, H=210, h2=W/2, sm=+c.safe||0;
  const mk=(x,y,w,h,col)=>`<i class="mk" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm${col?';background:'+col:''}"></i>`;
  let r=''; for(let i=0;i<=30;i++){ const l=i%10===0?6:i%5===0?4:2.5; r+=mk(i+L,H/2+dy,.15,l)+mk(W-i+Rr,H/2+dy,.15,l)+mk(h2/2+L,i+dy,l,.15)+mk(h2/2+L,H-i+dy,l,.15)+mk(h2+h2/2+Rr,i+dy,l,.15)+mk(h2+h2/2+Rr,H-i+dy,l,.15); }
  const half=(x0,dx,n)=>`<div style="position:absolute;left:${x0+10+dx}mm;top:${10+dy}mm;width:${h2-20}mm;height:${H-20}mm;border:.3mm dashed #c0323a"></div><div style="position:absolute;left:${x0+14+dx}mm;top:${16+dy}mm;width:${h2-28}mm;font:10pt 'Libre Franklin',Arial,sans-serif;color:#222;line-height:1.4"><b style="font-size:13pt">${n}</b><br>Ramka powinna być <b>10 mm</b> od krawędzi kartki.<br>Za blisko prawej krawędzi o 6 mm → X = −6.<br>Za blisko lewej o 6 mm → X = +6.<br><br>Teraz: X ${dx} mm · Y ${dy} mm</div>`;
  const body=`<section class="pg">${half(0,L,'LEWA połowa')}${half(h2,Rr,'PRAWA połowa')}${mk(h2+(L+Rr)/2-.1,0,.2,H,'#c0323a')}${r}<div style="position:absolute;left:${h2+14+Rr}mm;bottom:${16-dy}mm;width:${h2-28}mm;font:9pt 'Libre Franklin',Arial,sans-serif;color:#555">Drukuj w skali 100% / Rzeczywisty rozmiar. Góra/dół (Y) wspólne dla obu połówek. Czerwona linia = zgięcie. Margines winietek: ${sm} mm.</div></section>`;
  return pageHtml(null,W,H,body); }
async function gPrint(){ const L=selRows(); if(!L.length) return; const T=gTpl(), sym=G.opt.paper==='A4S', recs=sym?[].concat(...L.map(r=>{ const x=gRec(r); return [x,x]; })):L.map(r=>gRec(r)), s=gSheet(T,recs,G.opt.paper,G.cal);
  status(`Tworzę PDF: ${recs.length} winietek grup…`); $('wgGo').disabled=true;
  try{ const d=await api('/api/pdf',{html:s.html,name:('Winietki grup '+new Date().toLocaleDateString('pl-PL')).replace(/[<>:"\/\\|?*]/g,'_')}); if(!d.ok) throw new Error(d.blad); status('Zapisano: '+d.sciezka); }catch(er){ status(er.message,true); } finally{ gInfo(); } }
async function grupyOpen(){ if(!DW.data){ if(typeof daneOpen==='function') await daneOpen(); if(!DW.data){ status('Najpierw wczytaj Dane.',true); return; } }
  await load(); gDom(); G.cal=calN(await cacheGet('winietki_cal')); G.opt=Object.assign({},GOPT,(await cacheGet('winietki_k_opt'))||{}); G.opt.sz=G.opt.sz||{}; G.opt.nagl=G.opt.nagl||{}; G.opt.pos=G.opt.pos||{}; G.opt.godzW=G.opt.godzW||{}; if(!Array.isArray(G.opt.qrs)) G.opt.qrs=G.opt.qr===false?[]:[{id:'q',url:G.opt.qrUrl||'https://gwarek-travel.pl/'}]; G.ed=(await cacheGet('winietki_k_edit'))||{};
  G.rows=sortedRows(''); G.tab=null; const pk=G.rows.filter(r=>DW.picks.has(r.n)), vis=visRows();
  G.sel=new Set((pk.length?pk:vis.length<G.rows.length?vis:[]).map(r=>r.n)); G.cur=(selRows()[0]||G.rows[0]||{}).n; G.q=''; $('wgQ').value=''; G.lastChip=null;
  G.on=true; $('wgDlg').showModal(); gAll(); setTimeout(()=>{ if(!G.on) return; G.tab=gTablesFn(); gPrev(); gSide(); },60); }
window.DANE_WIN=grupyOpen;

/* ---- Menu (jadłospis) do druku w stylu szablonów winietek grup ---- */
function kList(){ return (W.list||[]).filter(t=>kindOf(t)==='k').map(t=>({id:t.id,name:t.name.replace(/ \(A5\)$/,''),thumb:(()=>{ const Rz=ROZM[t.size]||ROZM.a5p, k=60/(Rz.w*96/25.4); return `<span style="width:${Rz.w*96/25.4*k}px;height:${Rz.h*96/25.4*k}px;display:block;overflow:hidden;background:#fff"><span style="transform:scale(${k});transform-origin:0 0;display:block">${face(t,SAMPLE_K)}</span></span>`; })()})); }
function menuHtml(o){ const T=(W.list||[]).find(t=>t.id===o.tpl)||W.list.find(t=>kindOf(t)==='k')||WZORY_K[0], Rz=ROZM[T.size]||ROZM.a5p;
  const [pw,ph]=({'A4-pion':[210,297],'A4-poziom':[297,210],'A3-pion':[297,420],'A3-poziom':[420,297]})[o.paper]||[210,297], sx=pw/Rz.w, sy=ph/Rz.h, sc=Math.min(sx,sy);
  const F=T.fields, by=rx=>F.find(f=>rx.test(f.t||'')), fn=by(/\{nazwa\}/)||{}, fa=by(/\{naglowek\}/)||by(/\{stol\}/)||fn, card=F.find(f=>f.id==='k'&&f.bg);
  const font=o.font||fn.f||FONTY[0][0], tc=fn.c||'#222', ac=fa.c||'#c0323a';
  const ins=card?{l:card.x*sx,t:card.y*sy,r:(Rz.w-card.x-card.w)*sx,b:(Rz.h-card.y-card.h)*sy}:{l:pw*.1,t:ph*.08,r:pw*.1,b:ph*.08};
  const imgs=F.filter(f=>f.type==='img'), top=imgs.filter(f=>f.y<Rz.h*.45), bot=imgs.filter(f=>f.y>=Rz.h*.45);
  const lg=(L,h)=>L.length?`<div class="lg">${L.map(f=>`<img src="${f.src}" style="height:${Math.min(h,f.h*sc)}mm;opacity:${f.op==null?1:f.op}" alt="">`).join('')}</div>`:'';
  let qr=''; if(o.qr){ try{ const q=qrcode(0,'M'); q.addData(o.qr,'Byte'); q.make(); qr=`<div class="qr">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div>`; }catch(e){} }
  const land=pw>ph, nd=o.days.length, cols=nd<=1?1:land?Math.min(nd,nd<=4?nd:4):(nd<=2?1:2);
  const day=d=>`<div class="day"><h3>${esc(d.label)}</h3>${d.meals.map(m=>`<div class="ml"><h4>${esc(m.m)}${m.uw?` <small>${esc(m.uw)}</small>`:''}</h4><ul>${m.dania.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')||'<p class="em">—</p>'}</div>`;
  const css=`@page{size:${pw}mm ${ph}mm;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0}
  section.pg{position:relative;width:${pw}mm;height:${ph}mm;overflow:hidden;background:${T.bg||'#fff'}${T.img?` url("${T.img}") center/100% 100% no-repeat`:''}}
  .cd{position:absolute;left:${ins.l}mm;top:${ins.t}mm;right:${ins.r}mm;bottom:${ins.b}mm;${card?`background:${card.bg};border-radius:${(card.r||0)*sc}mm;`:''}padding:${Math.max(6,6*sc)}mm ${Math.max(7,7*sc)}mm;display:flex;flex-direction:column;font-family:${font};color:${tc}}
  .hd{text-align:center;flex:none}.lg{display:flex;justify-content:center;align-items:center;gap:10mm}.lg img{object-fit:contain;max-width:45%}
  .hd h1{margin:2mm 0 0;font-size:${(land?18:20)*Math.min(1.6,sc/1.42)}pt;letter-spacing:.06em;text-transform:uppercase;color:${tc}}.hd p{margin:1mm 0 0;color:${ac};font-weight:700;font-size:${11*Math.min(1.5,sc/1.42)}pt;text-transform:uppercase;letter-spacing:.04em}
  .sep{width:30%;height:.4mm;background:${ac};margin:3mm auto 4mm}
  .mc{flex:1;min-height:0;overflow:hidden}.gr{display:grid;grid-template-columns:repeat(${cols},1fr);gap:4mm 7mm;font-size:var(--fs,12pt)}
  .day{break-inside:avoid}.day h3{margin:0 0 1.2mm;font-size:1.15em;color:${ac};border-bottom:.3mm solid ${ac}55;padding-bottom:.8mm;text-transform:capitalize}
  .ml{margin:0 0 1.6mm}.ml h4{margin:0;font-size:.78em;text-transform:uppercase;letter-spacing:.08em;color:${tc};opacity:.7}.ml h4 small{text-transform:none;letter-spacing:0;font-weight:400}.ml ul{margin:.3mm 0 0;padding:0;list-style:none}.ml li{line-height:1.3}.em{opacity:.5}
  .ft{flex:none;display:flex;align-items:flex-end;justify-content:center;gap:8mm;margin-top:3mm}.qr{width:${Math.min(22,16*sc/1.42)}mm;height:${Math.min(22,16*sc/1.42)}mm}.qr svg{width:100%;height:100%;display:block}`;
  const fit=`<script>(function(){function f(){var c=document.querySelector('.mc'),g=document.querySelector('.gr');if(!c||!g)return;var lo=5,hi=${land?24:26};function ok(){return g.scrollHeight<=c.clientHeight+1&&g.scrollWidth<=c.clientWidth+1;}g.style.setProperty('--fs',hi+'pt');if(ok())return;for(var i=0;i<12;i++){var m=(lo+hi)/2;g.style.setProperty('--fs',m+'pt');if(ok())lo=m;else hi=m;}g.style.setProperty('--fs',lo+'pt');}f();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(f);})();<\/script>`;
  const body=`<section class="pg"><div class="cd"><div class="hd">${lg(top,land?28:42)}<h1>${esc(o.title||'Menu')}</h1>${o.sub?`<p>${esc(o.sub)}</p>`:''}<div class="sep"></div></div><div class="mc"><div class="gr">${o.days.map(day).join('')}</div></div>${bot.length||qr?`<div class="ft">${lg(bot,land?14:18)}${qr}</div>`:''}</div></section>`;
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>/*FONTS*/${fontCss(T)}${css}</style></head><body>${body}${fit}</body></html>`; }
async function menuQr(){ const o=(await cacheGet('winietki_k_opt'))||{}; return Array.isArray(o.qrs)?((o.qrs[0]||{}).url||''):'https://gwarek-travel.pl/'; }
window.WINIETKI={drawEditor,
  printDishes:(names,ctx)=>printOpen(dishRecs(names,ctx||{}),ctx||{},'d'),
  grupy:grupyOpen,
  load,kList,menuHtml,menuQr,css:CARD_CSS,
  printGuests:(guests,ctx)=>printOpen(guests.map(g=>({imie:g.n,stol:g.stol||'',miejsce:g.m||'',lp:g.lp||''})),ctx||{},'g')};
})();
