// Maakt van Juna een losse app, buiten claude.ai om. Zelfde stekkers als in claude.ai, maar dan
// met opslag op dit apparaat, je eigen Claude-sleutel, je eigen Google-koppeling en de stem van je browser.
(()=>{
"use strict";
if(window.claude) return;

const lees=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const zet=(k,w)=>{try{w==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(w));return true}catch{return false}};
const HIER=new URL("./",location.href).href;

/* ---------- Opslag op dit apparaat (IndexedDB) ---------- */
let bank=null;
const wacht=r=>new Promise((ok,nee)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>nee(r.error)});
const open=()=>bank||=new Promise((ok,nee)=>{
  const r=indexedDB.open("juna",1);
  r.onupgradeneeded=()=>r.result.createObjectStore("docs");
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();bank=null};ok(r.result)};
  r.onerror=()=>{bank=null;nee(r.error)};
});
const dbFout=e=>({code:e?.name==="QuotaExceededError"?"quota_exceeded":"opslag",message:e?.message||"Opslaan is niet gelukt."});
async function kast(schrijf,f){
  try{
    const t=(await open()).transaction("docs",schrijf?"readwrite":"readonly"),klaar=new Promise((ok,nee)=>{t.oncomplete=ok;t.onabort=()=>nee(t.error);t.onerror=()=>nee(t.error)});
    klaar.catch(()=>{});
    const r=await f(t.objectStore("docs"));if(schrijf) await klaar;return r;
  }catch(e){throw dbFout(e)}
}
const meng=(o,n)=>{const r={...o};for(const k in n) r[k]=n[k]&&typeof n[k]==="object"&&!Array.isArray(n[k])?meng(r[k]&&typeof r[k]==="object"?r[k]:{},n[k]):n[k];return r};
const omroep=window.BroadcastChannel?new BroadcastChannel("juna"):null;
let gevraagd=false;
function verzameling(naam){
  const sl=id=>naam+"|"+id,bereik=IDBKeyRange.bound(naam+"|",naam+"|\uffff"),foto=(id,d)=>({id,exists:d!==undefined,data:()=>d});
  const luisteraars=[];let stand=null,klok=0;
  const meld=()=>{if(luisteraars.length&&!klok) klok=setTimeout(()=>{klok=0;const docs=[...stand.values()];for(const f of luisteraars) f({metadata:{fromCache:false},docs})},20)};
  const bij=(id,d)=>{if(!stand) return;d===undefined?stand.delete(id):stand.set(id,foto(id,d));meld()};
  const alles=()=>kast(false,async s=>{const [k,w]=await Promise.all([wacht(s.getAllKeys(bereik)),wacht(s.getAll(bereik))]);return k.map((x,i)=>foto(x.slice(naam.length+1),w[i]))});
  const na=(id,d)=>{
    bij(id,d);omroep?.postMessage({naam,id});
    // Vraag de browser één keer om de gegevens niet zelf op te ruimen.
    if(!gevraagd){gevraagd=true;navigator.storage?.persist?.().catch(()=>{})}
  };
  omroep?.addEventListener("message",async({data:m})=>{if(m.naam===naam&&stand) try{bij(m.id,await kast(false,s=>wacht(s.get(sl(m.id)))))}catch{}});
  const vraag=(orde,richting,max=1e9)=>({limit:n=>vraag(orde,richting,n),get:async()=>{
    const l=await alles();if(orde) l.sort((a,b)=>{const x=a.data()[orde],y=b.data()[orde];return (x<y?-1:x>y?1:0)*(richting==="desc"?-1:1)});
    return {docs:l.slice(0,max)};
  }});
  return {
    doc:id=>({
      get:async()=>foto(id,await kast(false,s=>wacht(s.get(sl(id))))),
      set:async d=>{const k=structuredClone(d);await kast(true,s=>wacht(s.put(k,sl(id))));na(id,k)},
      update:async deel=>{const n=await kast(true,async s=>{const d=await wacht(s.get(sl(id)));if(d===undefined) return;const n=meng(d,deel);await wacht(s.put(n,sl(id)));return n});if(n===undefined) throw {code:"invalid_argument"};na(id,n)},
      delete:async()=>{await kast(true,s=>wacht(s.delete(sl(id))));na(id,undefined)}
    }),
    orderBy:(k,r)=>vraag(k,r),limit:n=>vraag(null,null,n),
    onSnapshot:(f,mis)=>{alles().then(l=>{stand=new Map(l.map(d=>[d.id,d]));luisteraars.push(f);meld()},mis)}
  };
}
const db={collection:naam=>verzameling(naam)};

/* ---------- Claude, met je eigen sleutel ---------- */
const FAMILIES=[["opus","Slimst"],["sonnet","Sneller en goedkoper"],["haiku","Goedkoopst"]];
let sdkBelofte=null;
const sdk=()=>sdkBelofte||=import(HIER+"claude.js").catch(e=>{sdkBelofte=null;throw {code:"geen_net"}});
const klant=async sleutel=>{const s=await sdk();return new s.Anthropic({apiKey:sleutel,dangerouslyAllowBrowser:true})};
async function claudeFout(e,tekst){
  if(e?.code) return {...e,text:e.text||tekst};
  const {Anthropic:A}=await sdk().catch(()=>({Anthropic:null}));if(!A) return {code:"geen_net",text:tekst};
  const code=e instanceof A.APIUserAbortError?"cancelled":
    e instanceof A.AuthenticationError||e instanceof A.PermissionDeniedError?"sleutel":
    e instanceof A.PaymentRequiredError||e instanceof A.APIError&&e.type==="billing_error"?"tegoed":
    e instanceof A.RateLimitError||e instanceof A.OverloadedError?"rate_limited":
    e instanceof A.ContentTooLargeError?"prompt_too_large":
    e instanceof A.APIConnectionError?"geen_net":"anders";
  return {code,text:tekst,message:e?.message};
}
/** Van elke soort Claude de nieuwste die deze sleutel mag gebruiken. Zo hoeft de app nooit bijgewerkt te worden voor een nieuw model. */
async function haalModellen(sleutel){
  const c=await klant(sleutel),l=[];
  for await(const m of c.models.list({limit:100})) l.push(m);
  l.sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
  const uit=[];
  for(const [familie,uitleg] of FAMILIES){
    const m=l.find(x=>x.id.split("-").includes(familie));if(!m) continue;
    const e=m.capabilities?.effort;
    uit.push({familie,uitleg,id:m.id,naam:m.display_name||m.id,max:m.max_tokens||16000,inzet:e?.supported?["low","medium","high"].filter(x=>e[x]?.supported):[],beeld:m.capabilities?.image_input?.supported!==false,zoeken:m.capabilities?.server_tools?.supported!==false});
  }
  if(!uit.length) throw {code:"anders",message:"Geen model gevonden."};
  zet("juna-modellen",{t:Date.now(),l:uit});return uit;
}
async function modellen(){
  const m=lees("juna-modellen"),sl=lees("juna-sleutel");
  if(m?.l?.length&&(Date.now()-m.t<864e5||!navigator.onLine)) return m.l;
  try{return await haalModellen(sl)}catch(e){if(m?.l?.length) return m.l;throw e}
}
const kies=l=>l.find(m=>m.familie===lees("juna-model"))||l[0];
const sleutel={
  is:()=>!!lees("juna-sleutel"),
  async zet(t){
    t=t.trim();
    if(!/^sk-ant-[\w-]{20,}$/.test(t)||/^sk-ant-admin/.test(t)) throw {code:"vorm"};
    try{await haalModellen(t)}catch(e){throw await claudeFout(e)}
    if(!zet("juna-sleutel",t)) throw {code:"opslag"};
  },
  weg(){for(const k of ["juna-sleutel","juna-modellen","juna-model"]) zet(k,null)},
  modellen,gekozen:async()=>kies(await modellen()).familie,kies:f=>zet("juna-model",f)
};
/** Maakt een foto klein genoeg om mee te sturen. */
async function beeld(f){
  try{
    const b=await createImageBitmap(f),s=Math.min(1,1568/Math.max(b.width,b.height)),c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(b.width*s));c.height=Math.max(1,Math.round(b.height*s));
    const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);b.close();
    return {type:"image",source:{type:"base64",media_type:"image/jpeg",data:c.toDataURL("image/jpeg",.85).split(",")[1]}};
  }catch{throw {code:"image_rejected"}}
}
async function sample(inp,o={}){
  let voor="",nu="";
  const tot=()=>voor+nu;
  try{
    const sl=lees("juna-sleutel");if(!sl) throw {code:"sleutel"};
    const c=await klant(sl),m=kies(await modellen()),{betaTool}=await sdk();
    let berichten=typeof inp==="string"?[{role:"user",content:inp}]:inp.filter(b=>b.content),system;
    // De app begint een gesprek met de opdracht en "Begrepen."; hier is daar een eigen plek voor.
    if(berichten.length>2&&berichten[1].role==="assistant"&&berichten[1].content==="Begrepen."){system=berichten[0].content;berichten=berichten.slice(2)}
    while(berichten[0]?.role==="assistant") berichten=berichten.slice(1);
    if(o.images?.length){const l=berichten.at(-1);berichten=[...berichten.slice(0,-1),{role:"user",content:[...await Promise.all([...o.images].map(beeld)),{type:"text",text:l.content}]}]}
    const tools=[...(o.webSearch?[{type:"web_search_20260318",name:"web_search",max_uses:4,allowed_callers:["direct"]}]:[]),
      ...(o.tools||[]).map(t=>betaTool({name:t.name,description:t.description,inputSchema:t.inputSchema,run:async i=>{const r=await t.execute(i,{signal:o.signal||new AbortController().signal});return typeof r==="string"?r:JSON.stringify(r)}}))];
    const inzet=o.modelTier==="complex"?"high":o.licht?"low":"medium";
    const vraag={model:m.id,max_tokens:Math.min(m.max,32000),...(system?{system}:{}),messages:berichten,cache_control:{type:"ephemeral"},
      ...(m.inzet.includes(inzet)?{output_config:{effort:inzet}}:{}),
      // Weigert het model om veiligheidsredenen, dan mag een ander model van Anthropic het proberen.
      betas:["server-side-fallback-2026-07-01"],fallbacks:"default"};
    const bij={signal:o.signal};
    const stromen=tools.length?c.beta.messages.toolRunner({...vraag,tools,stream:true,thread:false,max_iterations:12},bij):[c.beta.messages.stream(vraag,bij)];
    let laatste;const bronnen=new Map(),gevonden=new Map();
    for await(const s of stromen){
      s.on("text",d=>{nu+=d;o.onText?.({text:tot(),delta:d})});
      laatste=await s.finalMessage();
      if(laatste.stop_reason==="refusal") throw {code:"refused"};
      for(const b of laatste.content){
        for(const x of b.citations||[]) if(x.url) bronnen.set(x.url,x.title);
        if(b.type==="web_search_tool_result"&&Array.isArray(b.content)) for(const x of b.content) if(x.url) gevonden.set(x.url,x.title);
      }
      if(nu.trim()&&laatste.stop_reason==="tool_use"){voor+=nu.trimEnd()+"\n\n";nu=""}
    }
    if(o.signal?.aborted) throw {code:"cancelled"};
    return {text:tot().trim(),truncated:laatste?.stop_reason==="max_tokens",sources:[...(bronnen.size?bronnen:gevonden)].map(([url,title])=>({url,title}))};
  }catch(e){throw await claudeFout(o.signal?.aborted?{code:"cancelled"}:e,tot().trim())}
}
sample.limits=async()=>{const m=kies(await modellen().catch(()=>[{beeld:true,zoeken:true}]));return {tools:{maxCount:99},...(m.beeld?{images:{maxCount:4}}:{}),webSearch:m.zoeken}};
sample.json=async(v,o)=>{
  const {text}=await sample(v,{...o,licht:true}),i=text.search(/[[{]/),j=Math.max(text.lastIndexOf("]"),text.lastIndexOf("}"));
  try{return JSON.parse(text.slice(i,j+1))}catch{throw {code:"anders"}}
};

/* ---------- Google Agenda en Gmail, met je eigen Google-koppeling ---------- */
const RECHT={"Google Calendar":"https://www.googleapis.com/auth/calendar.events.owned",Gmail:"https://www.googleapis.com/auth/gmail.readonly"};
// Google stuurt je na het inloggen terug met een tijdelijk pasje achter het hekje in het adres. Dat halen we er meteen af.
(()=>{
  const h=new URLSearchParams(location.hash.slice(1));if(!h.has("state")||!h.has("access_token")&&!h.has("error")) return;
  const s=lees("juna-google-vraag");zet("juna-google-vraag",null);
  if(s&&s.state===h.get("state")&&Date.now()-s.t<9e5&&h.has("access_token")) zet("juna-google",{pas:h.get("access_token"),tot:Date.now()+(Number(h.get("expires_in"))||3600)*1000-6e4,recht:(h.get("scope")||"").split(" ")});
  history.replaceState(null,"",location.pathname+"#/toegang");
})();
const pasje=server=>{const g=lees("juna-google");return g&&g.tot>Date.now()&&g.recht.includes(RECHT[server])?g.pas:null};
const google={
  id:()=>lees("juna-google-id")||"",adres:HIER,
  zet(t){t=t.trim();if(!/^[\w-]+\.apps\.googleusercontent\.com$/.test(t)) return false;return zet("juna-google-id",t)},
  weg(){for(const k of ["juna-google-id","juna-google","juna-google-vraag"]) zet(k,null)}
};
async function google_(server,url,opties={}){
  const p=pasje(server);if(!p) throw {code:lees("juna-google")?"needs_reauth":"server_not_connected"};
  let r;try{r=await fetch(url,{...opties,headers:{Authorization:"Bearer "+p,...(opties.body?{"Content-Type":"application/json"}:{})}})}
  catch(e){if(opties.signal?.aborted) throw {code:"cancelled"};throw {code:"server_unavailable",retryable:!opties.body,retryAfterMs:1500}}
  if(r.ok) return r.json();
  const f=await r.json().catch(()=>null),reden=JSON.stringify(f?.error||"");
  if(r.status===401){zet("juna-google",{...lees("juna-google"),tot:0});throw {code:"needs_reauth"}}
  if(/SERVICE_DISABLED|accessNotConfigured/.test(reden)) throw {code:"schema",message:"Deze dienst staat nog uit in je Google-project. Zet "+(server==="Gmail"?"Gmail API":"Google Calendar API")+" daar aan."};
  if(r.status===429||/rateLimitExceeded/i.test(reden)) throw {code:"rate_limited",retryable:!opties.body,retryAfterMs:2000};
  if(r.status===403) throw {code:"consent_required"};
  if(r.status>=500) throw {code:"server_unavailable",retryable:!opties.body,retryAfterMs:1500};
  throw {code:"tool_error",message:f?.error?.message||"Google gaf een fout."};
}
const AGENDA="https://www.googleapis.com/calendar/v3/calendars/primary/events",MAIL="https://gmail.googleapis.com/gmail/v1/users/me/threads";
const ontcijfer=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)));
/** De leesbare tekst van een mail: gewone tekst als die er is, anders de opgemaakte versie zonder opmaak. */
function mailTekst(p){
  const l=[];(function loop(d){if(!d) return;if(d.body?.data&&/^text\//.test(d.mimeType)&&!d.filename) l.push([d.mimeType,d.body.data]);(d.parts||[]).forEach(loop)})(p);
  const t=l.find(x=>x[0]==="text/plain")||l.find(x=>x[0]==="text/html");if(!t) return "";
  const s=ontcijfer(t[1]);if(t[0]==="text/plain") return s;
  const d=new DOMParser().parseFromString(s,"text/html");for(const e of d.querySelectorAll("style,script,head")) e.remove();
  return (d.body?.textContent||"").replace(/\s{3,}/g,"\n\n").trim();
}
const mailKop=(m,n)=>m.payload?.headers?.find(h=>h.name.toLowerCase()===n)?.value||"";
const VELDEN={list_events:["timeMin","timeMax","timeZone","pageToken","maxResults"],create_event:["summary","startTime","endTime","timeZone","allDay","location","description","recurrenceData"],search_threads:["q","maxResults"],get_thread:["id"]};
const WERK={
  async list_events(i,signal){
    const u=new URL(AGENDA);
    for(const [k,w] of Object.entries({...i,timeMin:new Date(i.timeMin).toISOString(),timeMax:new Date(i.timeMax).toISOString(),singleEvents:true,orderBy:"startTime"})) if(w!=null) u.searchParams.set(k,w);
    return google_("Google Calendar",u,{signal});
  },
  create_event(i){
    const t=k=>i.allDay?{date:i[k].slice(0,10)}:{dateTime:i[k],timeZone:i.timeZone};
    return google_("Google Calendar",AGENDA,{method:"POST",body:JSON.stringify({summary:i.summary,start:t("startTime"),end:t("endTime"),location:i.location,description:i.description,recurrence:i.recurrenceData})});
  },
  async search_threads(i,signal){
    const u=new URL(MAIL);u.searchParams.set("q",i.q);u.searchParams.set("maxResults",i.maxResults||10);
    const l=(await google_("Gmail",u,{signal})).threads||[];
    return {threads:await Promise.all(l.map(async({id})=>{
      const d=await google_("Gmail",MAIL+"/"+encodeURIComponent(id)+"?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date",{signal});
      return {id,messages:(d.messages||[]).map(m=>({id:m.id,subject:mailKop(m,"subject"),sender:mailKop(m,"from"),date:mailKop(m,"date"),snippet:m.snippet}))};
    }))};
  },
  async get_thread(i,signal){
    const d=await google_("Gmail",MAIL+"/"+encodeURIComponent(i.id)+"?format=full",{signal});
    return {id:d.id,messages:(d.messages||[]).map(m=>({subject:mailKop(m,"subject"),sender:mailKop(m,"from"),date:mailKop(m,"date"),body:mailTekst(m.payload)}))};
  }
};
const mcp={
  describeTool:async(_,tool)=>({inputSchema:{properties:Object.fromEntries((VELDEN[tool]||[]).map(k=>[k,k==="maxResults"?{maximum:tool==="search_threads"?25:250}:{}]))}}),
  listTools:async()=>({servers:Object.keys(RECHT).map(server=>({server,authStatus:pasje(server)?"connected":"needs_reauth",tools:pasje(server)?[{name:"x"}]:[]}))}),
  callTool:async(server,tool,i,o={})=>({structuredContent:await WERK[tool](i,o.signal)})
};
/** Gaat naar de inlogpagina van Google als dat nodig is. De app opent daarna vanzelf weer. */
const permissions={async request(l){
  const s=l.includes("mcp")?Object.keys(RECHT):l.filter(x=>x.startsWith("mcp:")).map(x=>x.slice(4));
  if(s.every(pasje)||!google.id()) return;
  const state=[...crypto.getRandomValues(new Uint8Array(18))].map(b=>b.toString(16).padStart(2,"0")).join("");
  zet("juna-google-vraag",{state,t:Date.now()});
  const u=new URL("https://accounts.google.com/o/oauth2/v2/auth");
  for(const [k,w] of Object.entries({client_id:google.id(),redirect_uri:HIER,response_type:"token",scope:s.map(x=>RECHT[x]).join(" "),include_granted_scopes:"true",state})) u.searchParams.set(k,w);
  location.assign(u);
  await new Promise(ok=>setTimeout(ok,30000));
}};
addEventListener("pageshow",e=>{if(e.persisted) location.reload()});

/* ---------- Stem van je browser ---------- */
const praat=window.speechSynthesis;
// Op een iPhone mag een pagina pas praten nadat je iets hebt aangeraakt.
if(praat) addEventListener("click",()=>{if(!praat.speaking) praat.speak(new SpeechSynthesisUtterance(""))},{once:true});
const tts=praat&&{
  speak:(l,{language="nl",rate=1}={})=>new Promise(ok=>{
    praat.cancel();const stem=praat.getVoices().find(v=>v.lang.toLowerCase().startsWith(language));
    l.forEach(({text},i)=>{const u=new SpeechSynthesisUtterance(text);u.lang=stem?.lang||"nl-NL";if(stem) u.voice=stem;u.rate=rate;if(i===l.length-1) u.onend=u.onerror=ok;praat.speak(u)});
  }),
  stop:()=>praat.cancel()
};
const Hoor=window.SpeechRecognition||window.webkitSpeechRecognition;
function maakDictaat(){
  if(!Hoor) return null;
  const op={partial:()=>{},final:()=>{},state:()=>{}},h=new Hoor();h.lang="nl-NL";h.interimResults=true;
  h.onresult=e=>{let half="";for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i],t=r[0].transcript;if(r.isFinal) op.final({text:t+" "});else half+=t}if(half) op.partial({text:half})};
  h.onstart=()=>op.state({state:"listening"});h.onend=()=>op.state({state:"idle"});
  let mis=null;h.onerror=e=>{if(/not-allowed|service-not-allowed/.test(e.error)) mis?.({code:"not_granted"})};
  return {onPartial:f=>{op.partial=f},onFinal:f=>{op.final=f},onState:f=>{op.state=f},stop:()=>h.stop(),
    start:()=>new Promise((ok,nee)=>{mis=nee;const eerst=op.state;op.state=s=>{op.state=eerst;eerst(s);if(s.state==="listening") ok()};try{h.start()}catch(e){op.state=eerst;nee(e)}})};
}

/* ---------- Als app op je telefoon of computer ---------- */
let vraagInstal=null,wijziging=()=>{};
addEventListener("beforeinstallprompt",e=>{e.preventDefault();vraagInstal=e;wijziging()});
addEventListener("appinstalled",()=>{vraagInstal=null;wijziging()});
const app={
  staat:()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone?"app":vraagInstal?"kan":/iphone|ipad/i.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1?"ios":"zelf",
  async installeer(){const v=vraagInstal;vraagInstal=null;await v?.prompt();wijziging()},
  meldingen:()=>window.Notification&&navigator.serviceWorker?Notification.permission:"nee",
  vraagMeldingen:()=>Notification.requestPermission(),
  opWijziging:f=>{wijziging=f},
  melder:{notification:{show:async({body})=>{if(app.meldingen()==="granted") (await navigator.serviceWorker.ready).showNotification("Juna",{body,icon:"icoon-192.png",badge:"icoon-192.png",lang:"nl"})}}}
};
let nieuw=()=>{};
if("serviceWorker" in navigator&&location.protocol!=="file:"){
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").then(r=>{
    r.addEventListener("updatefound",()=>{const w=r.installing;w?.addEventListener("statechange",()=>{if(w.state==="activated"&&had) nieuw()})});
    let t=Date.now();document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-t>36e5){t=Date.now();r.update().catch(()=>{})}});
  }).catch(()=>{});
}

const delen={db,user:{id:async()=>"ik"},mcp,permissions,tts:tts||null};
window.JUNA_LOS={
  use:async n=>n==="sample"?(sleutel.is()?sample:null):n==="dictation"?maakDictaat():delen[n]??null,
  sleutel,google,app,opNieuw:f=>{nieuw=f},
  wis(){sleutel.weg();google.weg()}
};
})();
