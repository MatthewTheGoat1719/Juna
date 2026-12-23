// De losse app: opslag, zonder internet, eigen Claude-sleutel en Google-login. Anthropic en Google zijn nagemaakt; er gaat niets naar buiten.
// Eerst `npm run bouw`.
const http=require('http'),fs=require('fs'),path=require('path'),{chromium,HIER}=require('./mock.js');
const UIT=path.join(HIER,'..','uit'),SOORT={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json',txt:'text/plain'};
const SL='sk-ant-api03-nep-voor-de-test-0123456789';
let mis=0;const ok=(naam,waar,extra)=>{if(!waar) mis++;console.log(waar?'goed':'ERR ',naam,waar?'':'| '+JSON.stringify(extra))};
const sse=(blokken,stop='end_turn')=>{const r=[['message_start',{message:{id:'msg_1',type:'message',role:'assistant',model:'nep',content:[],stop_reason:null,stop_sequence:null,usage:{input_tokens:10,output_tokens:1}}}]];
 blokken.forEach((b,index)=>{r.push(['content_block_start',{index,content_block:b.type==='tool_use'?{...b,input:{}}:b.type==='text'?{type:'text',text:''}:b}]);
  if(b.type==='text') for(const t of b.text.match(/.{1,8}/gs)) r.push(['content_block_delta',{index,delta:{type:'text_delta',text:t}}]);
  if(b.type==='tool_use') r.push(['content_block_delta',{index,delta:{type:'input_json_delta',partial_json:JSON.stringify(b.input)}}]);
  r.push(['content_block_stop',{index}])});
 r.push(['message_delta',{delta:{stop_reason:stop,stop_sequence:null},usage:{output_tokens:9}}],['message_stop',{}]);
 return r.map(([t,d])=>'event: '+t+'\ndata: '+JSON.stringify({type:t,...d})+'\n\n').join('')};
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
(async()=>{
 const srv=http.createServer((q,a)=>{const n=decodeURIComponent(q.url.split('?')[0]).replace(/^\/Juna\//,'')||'index.html',f=path.join(UIT,n);if(!q.url.startsWith('/Juna/')||!f.startsWith(UIT)||!fs.existsSync(f)){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':SOORT[n.split('.').pop()]});a.end(fs.readFileSync(f))});
 await new Promise(r=>srv.listen(0,r));const BASIS='http://localhost:'+srv.address().port+'/Juna/';
 const b=await chromium.launch();
 const nieuw=async(naam,f)=>{const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Europe/Amsterdam',locale:'nl-NL'}),fouten=[],vragen=[],antwoorden=[],google=[];
  const S={fouten,vragen,antwoorden,google,modelfout:0};
  await c.route('https://api.anthropic.com/**',async r=>{const q=r.request();if(q.method()==='OPTIONS') return r.fulfill({status:200,headers:cors});
   if(S.modelfout||q.headers().authorization!=='Bearer '+SL) return r.fulfill({status:S.modelfout||401,headers:cors,json:{type:'error',error:{type:S.modelfout===402?'billing_error':'authentication_error',message:'x'}}});
   if(q.url().includes('/v1/models')) return r.fulfill({headers:cors,json:{has_more:false,first_id:'a',last_id:'c',data:[['opus','Oud','2025-01-01'],['opus','Groot','2026-01-01'],['sonnet','Midden','2026-01-01'],['haiku','Klein','2026-01-01']].map(([x,n,t])=>({type:'model',id:'nep-'+x+'-'+n.toLowerCase(),display_name:n,created_at:t+'T00:00:00Z',max_tokens:64000,max_input_tokens:1e6,capabilities:{effort:{supported:true,low:{supported:true},medium:{supported:true},high:{supported:true}},image_input:{supported:true},server_tools:{supported:true}}}))}});
   vragen.push(q.postDataJSON());const a=antwoorden.shift()||sse([{type:'text',text:'Hallo, waarmee kan ik helpen?'}]);if(a==='wacht') return new Promise(()=>{});
   if(typeof a==='number') return r.fulfill({status:a,headers:{...cors,'x-should-retry':'false'},json:{type:'error',error:{type:a===402?'billing_error':'overloaded_error',message:'x'}}});
   return r.fulfill({headers:{...cors,'content-type':'text/event-stream'},body:a})});
  await c.route(/https:\/\/(www|gmail)\.googleapis\.com\//,async r=>{const q=r.request(),u=new URL(q.url());if(q.method()==='OPTIONS') return r.fulfill({status:200,headers:cors});google.push([q.method(),u.pathname+u.search,q.postData()]);
   if(q.headers().authorization!=='Bearer pasje') return r.fulfill({status:401,headers:cors,json:{error:{code:401}}});
   const d=new Date();d.setHours(23,30,0,0);const e=new Date(+d+18e5);
   if(q.method()==='POST') return r.fulfill({headers:cors,json:{id:'n'}});
   if(u.pathname.includes('/events')) return r.fulfill({headers:cors,json:{items:[{id:'a',status:'confirmed',summary:'Tandarts',start:{dateTime:d.toISOString()},end:{dateTime:e.toISOString()}}]}});
   if(/threads$/.test(u.pathname)) return r.fulfill({headers:cors,json:{threads:[{id:'t1',snippet:'x'},{id:'t2',snippet:'y'}]}});
   const kop=(s,v)=>({headers:[{name:'Subject',value:s},{name:'From',value:v}]});
   if(u.search.includes('metadata')) return r.fulfill({headers:cors,json:{id:u.pathname.split('/').pop(),messages:[{id:'m',snippet:'Je factuur',payload:u.pathname.endsWith('t1')?kop('Factuur december','"KPN" <x@example.com>'):kop('Je verificatiecode is 1234','bank')}]}});
   return r.fulfill({headers:cors,json:{id:'t1',messages:[{payload:{...kop('Factuur','KPN'),mimeType:'multipart/alternative',parts:[{mimeType:'text/plain',body:{data:Buffer.from('Betaal € 20 vóór vrijdag').toString('base64url')}},{mimeType:'text/html',body:{data:Buffer.from('<b>x</b>').toString('base64url')}}]}}]}})});
  await c.route('https://accounts.google.com/**',r=>{const u=new URL(r.request().url());google.push(['LOGIN',Object.fromEntries(u.searchParams)]);const s=u.searchParams.get('state');
   return r.fulfill({status:302,headers:{location:u.searchParams.get('redirect_uri')+(S.nee?'#error=access_denied&state='+s:'#access_token=pasje&token_type=Bearer&expires_in=3599&scope='+encodeURIComponent(u.searchParams.get('scope'))+'&state='+s)}})});
  const p=await c.newPage();p.on('pageerror',e=>fouten.push(e.message));p.on('console',m=>m.type()==='error'&&!/status of 40[12]|status of 529|ERR_INTERNET_DISCONNECTED/.test(m.text())&&fouten.push(m.text()));p.setDefaultTimeout(6000);
  await p.goto(BASIS);await p.waitForTimeout(500);
  const ga=async s=>{await p.evaluate(s=>{location.hash='/'+s},s);await p.waitForTimeout(120)},T=s=>p.innerText(s);
  try{await f(p,ga,T,S,c)}catch(e){ok(naam+' loopt door',false,e.message.slice(0,1500)+" "+e.stack.split("\n").find(r=>r.includes("los.js")))}ok(naam+': geen fouten in de pagina',!fouten.length,fouten);await c.close()};
 const snel=async(p,t)=>{await p.fill('#snel1',t);await p.press('#snel1','Enter');await p.waitForTimeout(150)};
 const metClaude=async(p,ga)=>{await ga('instellingen');await p.fill('#s-sleutel',SL);await p.click('#sleutelknop');await p.waitForSelector('#claudeaan:not([hidden])')};
 await Promise.all([
 nieuw('opslag',async(p,ga,T,S,c)=>{
  ok('status',await T('#status')==='Klaar voor je',await T('#status'));
  await snel(p,'melk halen morgen 9:00');await snel(p,'bellen vandaag 23:00');await p.reload();await p.waitForTimeout(500);
  ok('blijft na herladen',/bellen/i.test(await T('#vandaaglijst')),await T('#vandaaglijst'));
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(400);
  const p2=await c.newPage();await p2.goto(BASIS);await p2.waitForTimeout(400);await snel(p2,'uit tweede venster vandaag');await p.waitForTimeout(200);
  ok('tweede venster loopt mee',/tweede venster/i.test(await T('#vandaaglijst')));await p2.close();
  await c.setOffline(true);await p.reload();await p.waitForTimeout(500);ok('opent zonder internet',/bellen/i.test(await T('#vandaaglijst')));
  ok('lettertype werkt',await p.evaluate(()=>document.fonts.load('16px "Space Grotesk"').then(l=>l.length>0)));await c.setOffline(false);
  await ga('toegang');await p.setInputFiles('#wabestand',[HIER+'/whatsapp/WhatsApp Chat - Oma.zip',HIER+'/whatsapp/WhatsApp-chat met Jan.txt']);await p.waitForTimeout(500);
  ok('WhatsApp inlezen',/Oma/.test(await T('#walijst'))&&/Jan/.test(await T('#walijst')),await T('#walijst'));
  await ga('chat');ok('chat zonder sleutel legt uit',/eigen sleutel/.test(await T('#chat')),await T('#chat'));await p.click('#chat >> text=Zet Claude aan');await p.waitForTimeout(100);ok('knop gaat naar sleutel',await p.evaluate(()=>document.activeElement.id)==='s-sleutel');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#backup')]),bestand=await dl.path(),tekst=fs.readFileSync(bestand,'utf8');ok('back-up bevat taken',/bellen/i.test(tekst));
  await p.click('#wisalles');await p.click('#venster >> text=Wis alles >> nth=-1');await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(400);ok('alles wissen',!/bellen/i.test(await T('#vandaaglijst')));
  await ga('instellingen');await p.setInputFiles('#backupbestand',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(tekst)});await p.click('#venster >> text=Zet terug');await p.waitForTimeout(500);await ga('vandaag');ok('back-up terugzetten',/bellen/i.test(await T('#vandaaglijst')));
  for(const s of ['vandaag','instellingen','toegang','mail','chat']){await ga(s);ok('past op het scherm: '+s,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('main').scrollWidth<=document.getElementById('main').clientWidth))}
  const m=await p.evaluate(async()=>{const r=await fetch('manifest.webmanifest').then(r=>r.json());const l=await Promise.all(r.icons.map(i=>fetch(i.src).then(x=>x.ok)));return {naam:r.name,l}});ok('manifest en pictogrammen',m.naam==='Juna'&&m.l.every(Boolean),m)}),
 nieuw('claude',async(p,ga,T,S)=>{
  await ga('instellingen');await p.fill('#s-sleutel','hallo');await p.click('#sleutelknop');await p.waitForTimeout(100);ok('verkeerde vorm',/begint met sk-ant/.test(await T('#sleutelfout')));
  await p.fill('#s-sleutel',SL+'x');await p.click('#sleutelknop');await p.waitForTimeout(900);ok('verkeerde sleutel',/niet aan/.test(await T('#sleutelfout')),await T('#sleutelfout'));
  await metClaude(p,ga);await p.waitForTimeout(150);ok('nieuwste per soort',await p.$$eval('#s-model option',l=>l.map(o=>o.textContent).join())==='Slimst: Groot,Sneller en goedkoper: Midden,Goedkoopst: Klein',await T('#s-model'));
  await p.screenshot({path:HIER+'/uit/los-instellingen.png'});
  await ga('chat');S.antwoorden.push(sse([{type:'text',text:'Ik zet het erin.'},{type:'tool_use',id:'tu1',name:'voeg_toe',input:{soort:'taak',titel:'Planten water geven'}}],'tool_use'),sse([{type:'text',text:'Staat erin.'}]));
  await p.fill('#invoer','Zet planten water geven erin');await p.click('#stuur');await p.waitForSelector('#bevestig:not([hidden])');ok('vraagt eerst om een ja',/Planten water geven/.test(await T('#bevestig')));await p.click('#bevestig >> text=Ja, doen');await p.waitForTimeout(500);
  ok('antwoord na actie',/Ik zet het erin\.[\s\S]*Staat erin\./.test(await T('#chatlijst')),await T('#chatlijst'));
  const v=S.vragen;ok('vraag klopt',v[0].system.startsWith('Je bent Juna')&&v[0].messages.length===1&&v[0].messages[0].role==='user'&&v[0].stream===true&&v[0].model==='nep-opus-groot'&&v[0].output_config.effort==='medium'&&!v[0].thread&&v[0].fallbacks==='default',{...v[0],system:0,tools:0});
  ok('uitslag gaat terug',v[1].messages.at(-1).content[0].type==='tool_result'&&/Toegevoegd/.test(JSON.stringify(v[1].messages.at(-1))),v[1].messages.at(-1));
  ok('sleutel gaat niet mee in de vraag',!JSON.stringify(v).includes(SL));
  await p.fill('#invoer','En nu?');await p.click('#stuur');await p.waitForTimeout(400);ok('gesprek loopt door',v[2].messages.length===3,v[2].messages);
  await p.click('#web');S.antwoorden.push(sse([{type:'server_tool_use',id:'s1',name:'web_search',input:{}},{type:'web_search_tool_result',tool_use_id:'s1',content:[{type:'web_search_result',url:'https://example.com/weer',title:'Het weer',encrypted_content:'x'}]},{type:'text',text:'Morgen droog.'}]));await p.fill('#invoer','Weer?');await p.click('#stuur');await p.waitForTimeout(400);
  ok('internet met bron',/Morgen droog/.test(await T('#chatlijst'))&&/Het weer/.test(await T('#chatlijst')),await T('#chatlijst'));ok('internetvraag zonder eigen gegevens',v[3].tools.length===1&&v[3].tools[0].name==='web_search'&&!v[3].system);await p.click('#web');
  const foto=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=3000;c.height=2000;c.getContext('2d').fillRect(0,0,9,9);return c.toDataURL('image/png').split(',')[1]});
  await p.setInputFiles('#fotobestand',{name:'f.png',mimeType:'image/png',buffer:Buffer.from(foto,'base64')});await p.fill('#invoer','Wat is dit?');await p.click('#stuur');await p.waitForTimeout(800);const i=v[4]?.messages.at(-1).content[0];ok('foto verkleind mee',i?.type==='image'&&i.source.media_type==='image/jpeg'&&i.source.data.length<2e5,i&&i.type);
  S.antwoorden.push('wacht');await p.fill('#invoer','Lang');await p.click('#stuur');await p.waitForTimeout(200);await p.click('#stop');await p.waitForTimeout(200);ok('stoppen',/Gestopt/.test(await T('#chatlijst')));
  S.antwoorden.push(402);await p.fill('#invoer','Nog een');await p.click('#stuur');await p.waitForTimeout(400);ok('tegoed op',/tegoed bij Anthropic is op/.test(await T('#chatlijst')),(await T('#chatlijst')).slice(-200));
  S.antwoorden.push(sse([],'refusal'));await p.fill('#invoer','Nee');await p.click('#stuur');await p.waitForTimeout(400);ok('weigering',/Daar kan ik niet mee helpen/.test(await T('#chatlijst')),(await T('#chatlijst')).slice(-200));
  await p.reload();await p.waitForTimeout(500);await ga('chat');await p.click('text=Eerdere gesprekken');await p.waitForTimeout(150);ok('gesprekken bewaard',/planten water/i.test(await T('#venster')),await T('#venster'));await p.click('#venster >> text=Sluit');
  await ga('taken');S.antwoorden.push(sse([{type:'text',text:'```json\n["Gieter vullen","Water geven"]\n```'}]));await p.click('#taken >> text=Planten water geven');if(!await p.isVisible('#venster .stappen')) await p.click('#venster summary');await p.click('text=Splits op met Claude');await p.waitForTimeout(500);ok('stappen van Claude',await p.$$eval('.stap input:not([type=checkbox])',l=>l.map(x=>x.value).join())==='Gieter vullen,Water geven');await p.click('#venster >> text=Annuleer').catch(()=>{});
  await ga('instellingen');const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#backup')]);ok('sleutel niet in back-up',!fs.readFileSync(await dl.path(),'utf8').includes('sk-ant'));
  await p.click('#sleutelweg');await p.click('#venster >> text=Haal weg');await p.waitForTimeout(200);ok('sleutel weg',await p.evaluate(()=>localStorage.getItem('juna-sleutel'))===null&&await p.isVisible('#sleutelform'))}),
 nieuw('google',async(p,ga,T,S)=>{
  await ga('toegang');await p.click('#allestoegang');await p.waitForTimeout(100);ok('uitleg met adres',(await T('#venster')).includes(BASIS),await T('#venster'));await p.screenshot({path:HIER+'/uit/los-google.png'});
  await p.fill('#venster input','fout');await p.click('#venster >> text=Bewaar en log in');ok('controleert client-ID',/geen client-ID/.test(await T('#venster')));
  await p.fill('#venster input','123-abc.apps.googleusercontent.com');await p.click('#venster >> text=Bewaar en log in');await p.waitForTimeout(1200);
  const l=S.google.find(x=>x[0]==='LOGIN');ok('login klopt',l&&l[1].redirect_uri===BASIS&&l[1].response_type==='token'&&/events\.owned .*gmail\.readonly/.test(l[1].scope)&&l[1].state.length===36,l);
  ok('pasje niet in het adres',!p.url().includes('pasje')&&p.url().endsWith('#/toegang'),p.url());ok('bronnen aan',(await T('#bronnen')).match(/Staat aan/g)?.length===2,await T('#bronnen'));
  await ga('vandaag');const t=await T('#vandaaglijst');ok('afspraak en mail op vandaag',/Tandarts/.test(t)&&/Factuur december/.test(t)&&!/1234/.test(t),t);
  await metClaude(p,ga);await ga('chat');S.antwoorden.push(sse([{type:'tool_use',id:'a',name:'mail_lezen',input:{id:'t1'}},{type:'tool_use',id:'b',name:'google_toevoegen',input:{titel:'Kapper',datum:'2030-01-02',tijd:'10:00',herhaal:'week'}}],'tool_use'));await p.fill('#invoer','Lees en plan');await p.click('#stuur');await p.waitForSelector('#bevestig:not([hidden])');await p.click('#bevestig >> text=Ja, doen');await p.waitForTimeout(600);
  ok('mail gelezen',/Betaal € 20 vóór vrijdag/.test(JSON.stringify(S.vragen.at(-1))),S.vragen.at(-1)?.messages.at(-1));const m=S.google.find(x=>x[0]==='POST');ok('afspraak naar Google',m&&JSON.parse(m[2]).start.dateTime==='2030-01-02T10:00:00'&&JSON.parse(m[2]).recurrence[0].startsWith('RRULE:FREQ=WEEKLY'),m);
  await p.evaluate(()=>{const g=JSON.parse(localStorage['juna-google']);g.tot=1;localStorage['juna-google']=JSON.stringify(g)});await ga('vandaag');await p.reload();await p.waitForTimeout(600);ok('vraagt opnieuw in te loggen',/Log weer in bij Google/.test(await T('#vandaaglijst')),await T('#vandaaglijst'));
  await p.click('text=Log weer in bij Google');await p.waitForTimeout(1200);ok('één tik en weer aan',(await T('#bronnen')).match(/Staat aan/g)?.length===2,await T('#bronnen'));
  await p.evaluate(()=>{localStorage.removeItem('juna-google')});S.nee=1;await p.reload();await p.waitForTimeout(500);await ga('toegang');await p.click('#allestoegang');await p.waitForTimeout(1000);ok('nee zeggen kan',/Nog niet ingelogd/.test(await T('#bronnen')),await T('#bronnen'));
  await p.goto(BASIS+'#access_token=boef&state=verzonnen');await p.reload();await p.waitForTimeout(400);ok('vreemd pasje geweigerd',!await p.evaluate(()=>(localStorage['juna-google']||'').includes('boef'))&&!p.url().includes('boef'),p.url())})
 ]);
 await b.close();srv.close();console.log(mis?'ERR '+mis+' mis':'Alles goed');process.exitCode=mis?1:0;
})();
