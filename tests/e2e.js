// Loopt alle schermen na op telefoonformaat, in delen A tot en met G: node e2e.js A
const {chromium,mock,APP,UIT}=require('./mock.js');
const deel=process.argv[2];
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Europe/Brussels',hasTouch:true});const p=await c.newPage();const err=globalThis.fouten=[];
 p.on('pageerror',e=>err.push(e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>m.type()==='error'&&!/ERR_FAILED/.test(m.text())&&err.push('C '+m.text()));
 await p.clock.install({time:new Date('2026-12-23T10:07:00+01:00')});
 const seed=[['taak',{titel:'Rapport afmaken',datum:'2026-12-23',duur:45,label:'Werk',belangrijk:true}],['taak',{titel:'Belasting',datum:'2026-12-02',label:'Werk'}],['taak',{titel:'Bellen met oma',datum:'2026-12-24',tijd:'10:00'}],['afspraak',{titel:'Etentje met Sam',datum:'2026-12-23',tijd:'23:10'}],['uitgave',{titel:'Netflix',datum:'2026-10-23',bedrag:9.99,herhaal:'maand',categorie:'Vast'}],['lijstitem',{titel:'Melk',lijst:'Boodschappen'}],['lijstitem',{titel:'Brood',lijst:'Boodschappen'}],['notitie',{titel:'Cadeautip voor Sam',tekst:''}],['weetje',{titel:'Dat ik geen koffie drink'}],['gewoonte',{titel:'Lezen',dagen:{'2026-12-22':true,'2026-12-21':true}}],['taak',{titel:'Weggegooid',datum:'',weg:Date.parse('2026-12-20')}],['notitie',{titel:'Ook weg',tekst:'',weg:Date.parse('2026-12-21')}],['taak',{titel:'Oud weg',datum:'',weg:Date.parse('2026-10-20')}],['uitgave',{titel:'Koffie',datum:'2026-12-20',bedrag:3.2,categorie:'Eten'}],['dagboek',{titel:'Zondag 20 december 2026',datum:'2026-12-20',stemming:'3',tekst:'Rustig.'}]];
 await p.addInitScript(l=>{if(sessionStorage.s||window.name[0]==='{') return;const o={};l.forEach(([soort,d],i)=>o[soort==='dagboek'?'dagboek-'+d.datum:soort+'-z'+i]={soort,gemaakt:1797900000000+i,...d});o['log-2026-12']={soort:'log',klaar:{'2026-12-21':3,'2026-12-22':1,'2026-12-15':2},focus:{'2026-12-22':50}};sessionStorage.s=JSON.stringify({'data/users/u1':o})},deel==='A'?[]:seed);
await p.addInitScript(mock);await p.route('https://fonts.*/**',r=>r.abort());p.setDefaultTimeout(4000);
 const W=ms=>p.waitForTimeout(ms),T=s=>p.innerText(s),L=(n,v)=>console.log('## '+n+'\n'+v),sh=n=>p.screenshot({path:UIT+'/s-'+n+'.png'}),toast=()=>T('#toast');
 const ga=async n=>{await p.evaluate(n=>{location.hash='/'+n},n);await W(80)};
 const data=()=>p.evaluate(()=>JSON.parse(sessionStorage.s||'{}')['data/users/u1']||{});
 await p.goto(APP);await W(400);await sh(deel+'1start');
 // Bij een los bestand raakt Chromium sessionStorage soms kwijt bij herladen; window.name blijft wel staan.
 const herlaad=async()=>{await p.evaluate(()=>{window.name=sessionStorage.s});await p.reload()};
 const snel=async(t,k)=>{await p.fill('#snel1',t);await W(30);const pr=await T('#vandaag .proef');const s=await p.inputValue('#snelsoort');if(k) await p.selectOption('#snelsoort',k);await p.press('#snel1','Enter');await W(80);return s+' | '+pr.split('\n').pop()+' | '+await toast()};
 if(!'ACDEFG'.includes(deel)){}
 const D={
A:async()=>{
 for(const t of ['Rapport afmaken vandaag 45 min #werk !','bellen met oma morgen 10:00','koop melk, eieren en brood','etentje met Sam vandaag 23:10','lunch 12,50','elke maand 9,99 euro netflix','onthoud dat ik geen koffie drink','notitie: cadeautip voor Sam','belasting 2 dec #werk','band plakken 1 dec']) L(t,await snel(t));
 // taak naar verleden zetten
 await p.evaluate(()=>{const s=JSON.parse(sessionStorage.s);for(const d of Object.values(s['data/users/u1'])) if(/Belasting|Band/.test(d.titel)) d.datum='2026-12-02';sessionStorage.s=JSON.stringify(s)});
 console.log('KEYS',Object.keys(await data()),await p.evaluate(()=>Object.keys(localStorage)));await herlaad();await W(400);await sh('2vol');L('vandaag',await T('#vandaag'));
 await p.click('text=Alles naar vandaag');await W(80);L('naar vandaag',await toast());await p.click('#toast >> text=Ongedaan maken');await W(80);L('terug',Object.values(await data()).filter(d=>d.datum==='2026-12-02').length);
 await p.click('#plan');await W(80);await sh('3plan');L('plan',await T('#venster'));await p.click('#venster >> text=Zet in mijn dag').catch(()=>{});await W(80);if(await p.isVisible('#venster')) await p.click('#venster >> text=Annuleer');
 await ga('taken');await sh('4taken');L('taken',await T('#taken'));await p.click('#labels >> text=Werk');await W(50);L('label',await T('#takenlijst'));await sh('5label');
 await p.click('#takenlijst [aria-label^="Verplaats: Rapport"]');await W(50);await sh('6verplaats');L('verplaats',await T('#venster'));await p.click('#venster >> text=Overmorgen');await W(80);L('t',await toast());
 // bewerken met stappen
 await p.evaluate(()=>{M.json=['Cijfers verzamelen','Tekst schrijven',7,'Nalezen']});
 await p.click('#takenlijst .t >> text=Rapport');await W(50);if(!await p.isVisible('#venster .stappen')) await p.click('#venster summary');await p.click('text=Splits op met Claude');await W(80);await sh('7bewerk');L('bewerk',await T('#venster'));await p.click('#venster >> text=Bewaar');await W(80);
 L('stappen',JSON.stringify(Object.values(await data()).find(d=>/Rapport/.test(d.titel))));
 // per ongeluk sluiten
 await p.click('#takenlijst .t >> text=Rapport');await p.fill('#f-titel','Iets anders');await p.keyboard.press('Escape');await W(80);L('dirty',await toast());await p.click('text=Terughalen');await W(60);L('terug',await p.inputValue('#f-titel'));await p.click('#venster >> text=Annuleer');
 await p.click('#takenlijst [aria-label*="Klaar:"][aria-label*="Rapport"]');await W(80);L('klaar',await T('#takenlijst')+await toast());
},
B:async()=>{
 // agenda, toegang
 await ga('toegang');await p.click('#allestoegang');await W(400);await sh('8toegang');L('toegang',await T('#bronnen'));
 await ga('agenda');await sh('9agenda');L('agenda',await T('#daglijst'));await p.click('#weergave >> text=Week');await W(80);await sh('10week');L('week',await T('#daglijst'));await p.click('#weergave >> text=Maand');
 L('list_events args',await p.evaluate(()=>JSON.stringify(M.calls.find(c=>c[1]==='list_events')[2])));
 // herhalende afspraak, overslaan, naar google
 await p.click('main [data-nieuw=afspraak]');await p.fill('#f-titel','Yoga');await p.fill('#f-tijd','20:00');await p.fill('#f-eind','21:00');await p.click('#venster summary');await p.selectOption('#f-herhaal','week');await p.fill('#f-tot','2027-03-01');await p.click('#venster >> text=Bewaar');await W(80);
 await p.click('#daglijst .t >> text=Yoga');await W(50);await sh('11afspraak');L('yoga',await T('#venster'));await p.click('#venster >> text=/Sla .* over/');await W(80);L('over',await toast()+' | '+await T('#daglijst'));await p.click('#toast >> text=Ongedaan maken');await W(80);
 await p.click('#daglijst .t >> text=Yoga');await p.evaluate(()=>M.maak='fout');await p.click('text=Zet in Google Agenda');await W(120);L('google fout',await T('#venster [role=alert]')+' calls '+await p.evaluate(()=>M.calls.filter(c=>c[1]==='create_event').length));
 await p.evaluate(()=>M.maak='');await p.click('text=Zet in Google Agenda');await W(200);L('google ok',await toast()+await p.evaluate(()=>JSON.stringify(M.calls.filter(c=>c[1]==='create_event').at(-1)[2])));
 await p.click('#daglijst .t >> text=Tandarts');await W(50);L('google venster',await T('#venster'));await p.click('#venster >> text=Sluit');
 // mail
 await ga('mail');await sh('12mail');L('mail',await T('#mail'));await p.fill('#mailzoek','kpn');await p.press('#mailzoek','Enter');await W(100);L('mail zoek',await T('#maillijst'));
},
C:async()=>{
 // gewoonte
 await ga('gewoontes');await p.click('main [data-nieuw=gewoonte]');await p.fill('#f-titel','Wandelen');await p.fill('#f-doel','3');await p.fill('#f-tijd','18:00');await p.click('#venster >> text=Bewaar');await W(60);await p.click('#gewoontelijst .t');await W(50);const v=await p.$$('.rooster button:not([disabled])');for(const x of v.slice(-3)) await x.click();await W(60);await sh('13gewoonte');await p.click('#venster >> text=Annuleer');await W(50);L('gewoonte',await T('#gewoontelijst')+JSON.stringify(Object.values(await data()).find(d=>d.soort==='gewoonte')));
 // geld
 await ga('uitgaven');await p.click('main [data-nieuw=uitgave]');await p.fill('#f-titel','Salaris');await p.fill('#f-bedrag','2.100,50');await p.check('#f-inkomst');await p.click('#venster >> text=Bewaar');await W(60);await p.click('main [data-nieuw=uitgave]');await p.fill('#f-titel','Weekboodschappen');await p.fill('#f-bedrag','64,20');await p.fill('#f-categorie','Eten');await p.click('#venster >> text=Bewaar');await W(60);await sh('14geld');L('geld',await T('#uitgaven'));
 await p.evaluate(()=>document.querySelector('#toast').hidden=true);await p.click('text=Opslaan voor Excel');await W(50);L('csv',await p.evaluate(()=>M.save.at(-1).data));
 // mensen
 await ga('mensen');await p.click('main [data-nieuw=mens]');await p.fill('#f-titel','Oma');const over5=new Date(Date.parse('2026-12-28T12:00:00Z'));await p.fill('#f-verjaardag','1945-'+String(over5.getMonth()+1).padStart(2,'0')+'-'+String(over5.getDate()).padStart(2,'0'));await p.selectOption('#f-contact','week');await p.fill('#f-laatst','2026-12-01');await p.click('#venster >> text=Bewaar');await W(60);await sh('15mensen');L('mensen',await T('#mensenlijst'));
 // dagboek
 await ga('dagboek');await p.click('main [data-nieuw=dagboek]');await p.selectOption('#f-stemming','4');await p.fill('#f-tekst','Fijne dag gehad.');await p.click('#venster >> text=Bewaar');await W(60);await sh('16dagboek');L('dagboek',await T('#dagboek'));await p.click('main [data-nieuw=dagboek]');L('zelfde dag',await p.inputValue('#f-tekst'));await p.click('#venster >> text=Annuleer');
},
D:async()=>{
 // lijst
 await ga('lijsten');await p.fill('#lijstinvoer','kaas, melk');await p.press('#lijstinvoer','Enter');await W(80);await p.click('#lijstitems [aria-label="Klaar: Melk"] >> nth=0');await W(60);await sh('17lijst');L('lijst',await T('#lijsten'));await p.click('text=Verwijder afgevinkte');await W(60);L('t',await toast());
 // notitie AI
 await ga('notities');await p.click('#notitielijst .t');await p.fill('#f-tekst','Morgen Jan bellen. Nieuwe lamp kopen.');await p.evaluate(()=>M.json={tekst:'Samenvatting'});await p.click('text=Vat samen');await W(80);L('samenvat',await p.inputValue('#f-tekst'));await p.click('text=Zet mijn tekst terug');L('terug',await p.inputValue('#f-tekst'));
 await p.evaluate(()=>M.json=[{titel:'Jan bellen',datum:'2026-12-24'},{titel:'Lamp kopen',datum:'ooit'}]);await sh('18notitie');await p.click('text=Haal er taken uit');await W(100);L('taken uit',await T('#venster'));await p.click('text=Voeg toe');await W(80);L('t',await toast());
 // foto
 await ga('vandaag');await p.evaluate(()=>M.json={soort:'uitgave',titel:'Albert Heijn',bedrag:23.4,datum:'2026-12-22',categorie:'Eten'});await p.setInputFiles('#leesbestand',{name:'b.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')});await W(150);L('foto',await T('#toast')+await p.inputValue('#f-bedrag')+await p.inputValue('#f-datum'));await p.click('#venster >> text=Bewaar');await W(60);
 await sh('19vandaag');await p.evaluate(()=>document.querySelector('main').scrollTop=600);await sh('20vandaag');L('vandaag',await T('#vandaag'));
},
E:async()=>{
 // focus
 await ga('focus');await p.click('#focusstart');await W(60);await p.evaluate(()=>{const f=JSON.parse(localStorage['juna-focus']);f.eind=Date.now()+500;localStorage['juna-focus']=JSON.stringify(f)});await herlaad();await W(2600);L('focus',await toast()+await T('#focusdag'));await p.click('text=5 min pauze');await W(60);await sh('21focus');L('pauze',await T('#focus'));await p.click('#focusstop');
 // terugblik
 await ga('terugblik');await sh('22terugblik');L('terugblik',await T('#terugblik'));
 // dag sluiten
 await p.evaluate(()=>{location.hash='vandaag'});await W(80);await p.evaluate(()=>document.querySelector('#dagdicht').click());await W(60);await sh('23dagdicht');L('dagdicht',await T('#venster'));await p.click('#venster >> text=Heel goed');await p.click('text=Sluit de dag af');await W(80);L('t',await toast()+JSON.stringify(Object.values(await data()).filter(d=>d.soort==='dagboek')));
 // prullenbak
 await ga('prullenbak');await sh('24prul');L('prul',await T('#prullenbak'));await p.click('text=Zet terug >> nth=0');await W(60);L('t',await toast());await p.click('#leegprul');await p.click('text=Verwijder voorgoed');await W(80);L('leeg',await T('#prullijst'));
},
F:async()=>{
 await ga('toegang');await p.click('#allestoegang');await W(300);
 // chat
 await ga('chat');await sh('25chat');await p.evaluate(()=>M.chatfout=1);await p.click('#denk');await p.fill('#invoer','Hoi');await p.click('#stuur');await W(200);L('fout',await T('#chat'));await p.click('text=Probeer opnieuw');await W(200);L('chat',await T('#chat')+await p.evaluate(()=>M.opt.modelTier));
 await p.setInputFiles('#fotobestand',{name:'rooster.csv',mimeType:'text/csv',buffer:Buffer.from('ma;di\n1;2')});await W(60);await sh('26chat');await p.click('#stuur');await W(200);L('bestand',await p.evaluate(()=>M.inp.at(-1).content+' || '+M.opt.modelTier)+await T('#chat'));
 L('prompt',await p.evaluate(()=>M.inp[0].content));
 const tool=(n,i)=>p.evaluate(([n,i])=>{const s={signal:new AbortController().signal};return M.tools.find(t=>t.name===n).execute(i,s).then(r=>typeof r==='string'?r:JSON.stringify(r))},[n,i]);
 const mJa=async(n,i)=>{const q=tool(n,i);await W(80);const t=await T('#bevestig');await p.click('#bevestig >> text=Ja, doen');return t+' => '+await q};
 L('toolmaten',await p.evaluate(()=>M.tools.map(t=>t.name+' '+new Blob([t.description]).size+'/'+new Blob([JSON.stringify(t.inputSchema)]).size).join(', ')));
 for(const [n,i] of [['voeg_toe',{soort:'afspraak',titel:'Kerstborrel',datum:'2026-12-24',tijd:'16:00'}],['voeg_toe',{soort:'dagboek',tekst:'Nog iets.'}],['voeg_toe',{soort:'mens',titel:'Sam',verjaardag:'1990-05-04'}],['google_toevoegen',{titel:'Vakantie',datum:'2027-02-01'}],['voeg_toe',{soort:'taak',titel:'Koffers',stappen:['a','b'],duur:20}]]) L(n+JSON.stringify(i),await mJa(n,i));
 const id=Object.entries(await data()).find(([,d])=>d.titel==='Koffers')[0];L('wijzig',await mJa('wijzig',{id,stappen:['a','c'],datum:'2026-12-30'}));L('weg',await mJa('verwijder',{id}));L('weg2',await tool('verwijder',{id}).catch(e=>e.message.split('\n')[0]));
 L('dagboek zoeken',await mJa('zoek',{soort:'dagboek'}));await p.click('#eerder').catch(e=>console.log('GEEN KNOP'));await W(80);L('g',await p.isVisible('#venster')?await T('#venster'):'-');await p.keyboard.press('Escape');
},
G:async()=>{
 // instellingen
 await ga('instellingen');await sh('27inst');await p.fill('#s-ik','Zoë');await p.press('#s-ik','Tab');await W(60);await p.click('#kleuren >> text=Roze');await W(60);await sh('28inst');L('inst',await T('#instellingen'));await p.click('#backup');await W(80);const bk=await p.evaluate(()=>M.save.at(-1).data);L('backup',bk.length+await T('#backuptekst'));
 await p.click('#wisalles');await p.click('#venster >> text=Wis alles');await W(300);L('gewist',JSON.stringify(await data())+await p.evaluate(()=>sessionStorage.s));
 await p.setInputFiles('#backupbestand',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(bk)});await W(80);await p.click('#venster >> text=Zet terug');await W(300);L('terug',Object.keys(await data()).length+' van '+Object.keys(JSON.parse(bk).items).length);
 // opslagfout
 await ga('vandaag');await p.evaluate(()=>M.stuk='quota_exceeded');L('vol',await snel('test'));await p.evaluate(()=>M.stuk='');
 // terugknop, breedte
 await ga('meer');await sh('29meer');await p.click('#tegels [data-ga=dagboek]');await W(50);await p.goBack();await W(80);L('terugknop',await p.isVisible('#meer'));
 let br=[];for(const n of ['vandaag','chat','taken','agenda','meer','notities','lijsten','gewoontes','uitgaven','mensen','dagboek','mail','terugblik','focus','zoeken','toegang','instellingen','prullenbak']){await ga(n);const [a,x]=await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('main').scrollWidth-document.querySelector('main').clientWidth]);if(a>390||x>0) br.push(n+a+'/'+x)}L('te breed',br);

}
 };await D[deel]();
 console.log('ERR',err);await b.close();
})().catch(e=>{console.error('ERR',globalThis.fouten);console.error('GESTOPT',e.message.slice(0,900));process.exit(1)});
