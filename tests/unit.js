// Rekenwerk: zinnen begrijpen, herhalen, plannen, agendabestand en back-up.
const {chromium,UIT,HIER}=require('./mock.js');const fs=require('fs');
(async()=>{
 let h=fs.readFileSync(HIER+'/../index.html','utf8');const i=h.lastIndexOf('}',h.lastIndexOf('</script>'));
 h=h.slice(0,i)+';window.T={begrijp,raadSoort,bouw,proefTekst,valtOp,volgendeKeer,jarig,contactOp,rrule,maakIcs,maakCsv,uitBackup,controleer,maakAf,losjes,eindeVan,reeksTekst,datumTekst,vrij,bezet,overlap,maakPlan,items,nieuweStand,geldVan,omschrijf,gereed,TEKEN,ga,teken};'+h.slice(i);
 fs.writeFileSync(UIT+'/unit.html',h);
 const b=await chromium.launch();const c=await b.newContext({timezoneId:'Europe/Brussels'});const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message+e.stack));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
 await p.route('https://fonts.*/**',r=>r.abort());
 await p.clock.setFixedTime(new Date('2026-12-23T10:07:00+01:00'));
 await p.goto(require('url').pathToFileURL(UIT+'/unit.html').href);await p.waitForTimeout(400);
 const uit=await p.evaluate(()=>{const u=[];const T=window.T;
  for(const t of ['morgen 14:00 tandarts bellen','14u30 kapper','half 4 kinderen halen','kwart voor 9 bus','kwart over drie thee','van 2 tot 4 uur overleg met Jan','14:00-15:30 meeting','over 20 min oven uit','vanavond koken','morgenochtend sporten','maandagavond 7 uur film','dit weekend schuur opruimen','volgende week dinsdag rapport af','over twee weken auto keuren','elke 2 weken papier buiten','elke maandag vuilnis buiten 7:30','3 jan taart','31-2 onzin','op 5 maart 2027 feest','elke werkdag vitamine','bellen met oma 30 min #familie !','boek over de zee lezen','om 5 boodschappen','elke maand huur betalen','over 3 maanden tandarts','kwart voor een lunch','1 mei wandelen','nieuwe sokken','om 8 uur sporten','vandaag om 8 uur sporten','elke dag om 8 uur pil'])
   {try{const {titel,...r}=T.begrijp(t);u.push(t+' => '+titel+' '+JSON.stringify(r)+' | '+T.raadSoort(t))}catch(e){u.push(t+' FOUT '+e.message)}}
  for(const t of ['lunch 12,50','€ 1.250,50 laptop','huur 1.100 euro elke maand','eergisteren 3 euro koffie','versie 1.2 lezen','12,50 lunch','€ 45 tanken gisteren','lunch 12,50 euro','salaris 2500 euro','onthoud dat ik geen koffie drink','koop melk, eieren en brood','notitie: idee voor vakantie','tandarts morgen 14:00','elke maand 9,99 euro netflix','30 euro betalen aan Jan','etentje met Sam vrijdag 19:00 90 min'])
   {const s=T.raadSoort(t);try{const l=T.bouw(s,t);u.push(t+' => '+s+' '+JSON.stringify(l)+' || '+T.proefTekst(s,l))}catch(e){u.push(t+' => '+s+' FOUT '+e.message)}}
  const v=(x,s,v)=>{if(T.valtOp(x,s)!==v) u.push('VALTOP FOUT '+JSON.stringify(x)+s)};
  v({datum:'2026-01-31',herhaal:'maand'},'2026-02-28',true);v({datum:'2026-01-31',herhaal:'maand'},'2026-03-28',false);v({datum:'2026-01-31',herhaal:'kwartaal'},'2026-04-30',true);v({datum:'2026-01-31',herhaal:'kwartaal'},'2026-03-31',false);
  v({datum:'2026-10-19',herhaal:'2weken'},'2026-11-02',true);v({datum:'2026-10-19',herhaal:'2weken'},'2026-10-26',false);v({datum:'2024-02-29',herhaal:'jaar'},'2026-02-28',true);v({datum:'2026-12-01',herhaal:'dag',tot:'2026-12-10'},'2026-12-11',false);v({datum:'2026-12-01',herhaal:'dag',over:['2026-12-05']},'2026-12-05',false);
  u.push('volgende '+[T.volgendeKeer({datum:'2026-12-20',herhaal:'week'}),T.volgendeKeer({datum:'2026-12-31',herhaal:'maand'}),T.volgendeKeer({datum:'2026-12-20',herhaal:'dag',tot:'2026-12-23'}),T.volgendeKeer({datum:'2026-02-28',basis:'2026-01-31',herhaal:'maand'})]);
  u.push('jarig '+JSON.stringify([T.jarig({verjaardag:'1990-12-23'}),T.jarig({verjaardag:'1990-12-22'}),T.jarig({verjaardag:'2004-02-29'}),T.jarig({verjaardag:''})]));
  u.push('rrule '+['dag','werkdag','week','2weken','maand','kwartaal','jaar'].map(h=>T.rrule({datum:'2026-01-31',tijd:'10:00',tot:'2027-01-01',herhaal:h})).join(' '));u.push(T.rrule({datum:'2024-02-29',herhaal:'jaar'}));
  u.push(T.maakIcs([{id:'a',titel:'Kerst, diner; bij "oma" '+'é'.repeat(60),datum:'2026-12-31',tijd:'23:30',herhaal:'week',over:['2027-01-07'],notitie:'a\nb'},{id:'b',titel:'Dag',datum:'2026-12-31'}]));
  u.push(T.maakCsv([{op:'2026-12-01',titel:'=1+1 "x"',categorie:'Eten',bedrag:12.5}]));
  u.push('backup '+JSON.stringify([T.uitBackup('x',{soort:'taak',titel:'Hoi',datum:'2026-13-01'}),T.uitBackup('x',{soort:'taak',titel:'Hoi',datum:'2026-12-01',stappen:[{t:'a',k:true}],evil:1,klaar:5,duur:20}),T.uitBackup('x',{soort:'gewoonte',titel:'g',dagen:{'2026-12-01':true,x:1}}),T.uitBackup('log-2026-12',{klaar:{'2026-12-01':2}}),T.uitBackup('../x',{soort:'taak',titel:'a'}),T.uitBackup('x',{soort:'constructor',titel:'a'}),T.uitBackup('instellingen',{kleur:'zwart',ik:'Z',rommel:1}),T.uitBackup('x',{soort:'afspraak',titel:'zonder datum',wanneer:'ooit'})]));
  u.push('losjes '+JSON.stringify([T.losjes('uitgave',{titel:'AH',bedrag:'12.5',datum:'fout'}),T.losjes('taak',{titel:'x',datum:'2026-12-24',tijd:'9:00',herhaal:'soms'})]));
  // plannen
  const z=(id,d)=>T.items.set(id,{gemaakt:1,...d});
  z('t1',{soort:'taak',titel:'Laat',datum:'2026-12-20',duur:60});z('t2',{soort:'taak',titel:'Belangrijk',datum:'',belangrijk:true});z('t3',{soort:'taak',titel:'Nu',datum:'2026-12-23'});z('t4',{soort:'taak',titel:'Reus',datum:'2026-12-23',duur:900});z('a1',{soort:'afspraak',titel:'Overleg',datum:'2026-12-23',tijd:'11:00',eind:'12:00'});z('a2',{soort:'afspraak',titel:'Bots',datum:'2026-12-23',tijd:'11:30',eind:'12:30'});
  z('u1',{soort:'uitgave',titel:'Netflix',datum:'2026-10-31',herhaal:'maand',bedrag:9.99});z('u2',{soort:'uitgave',titel:'Loon',datum:'2026-12-01',inkomst:true,bedrag:100});z('u3',{soort:'uitgave',titel:'Koffie',datum:'2026-12-05',bedrag:3});T.nieuweStand();
  const pl=T.maakPlan();u.push('plan '+pl.uit.map(x=>x.tijd+' '+x.t.titel)+' over '+pl.over.map(x=>x.titel));u.push('overlap '+T.overlap('2026-12-23').map(x=>x.map(y=>y.titel)));u.push('vrij '+JSON.stringify(T.vrij('2026-12-23')));u.push('geld '+JSON.stringify([T.geldVan('2026-12').uit,T.geldVan('2026-12').erbij,T.geldVan('2026-11').uit]));
  return u});
 console.log(uit.join('\n'));console.log('ERR',err);await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
