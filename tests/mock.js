// Een nagemaakte Claude-omgeving: opslag, agenda, mail en antwoorden. Er gaat niets naar echte diensten.
const {chromium}=require('playwright');
const mock=()=>{
 const store=JSON.parse(sessionStorage.s||(window.name[0]==='{'&&window.name)||'{}'),subs=[];const save=()=>sessionStorage.s=JSON.stringify(store);
 const snap=(c)=>({metadata:{fromCache:false},docs:Object.entries(store[c]||{}).map(([id,d])=>({id,exists:true,data:()=>structuredClone(d)}))});
 const emit=c=>subs.filter(x=>x[0]===c).forEach(x=>setTimeout(()=>x[1](snap(c)),0));
 const coll=c=>({doc:id=>({set:async d=>{if(M.stuk){throw {code:M.stuk}};(store[c]??={})[id]=structuredClone(d);save();emit(c)},delete:async()=>{delete store[c]?.[id];save();emit(c)},update:async d=>{const mg=(o,n)=>{for(const k in n) o[k]=n[k]&&typeof n[k]==='object'&&!Array.isArray(n[k])?mg(o[k]&&typeof o[k]==='object'?o[k]:{},n[k]):n[k];return o};if(!store[c]?.[id]) throw {code:'invalid_argument'};mg(store[c][id],d);save();emit(c)},get:async()=>({exists:!!store[c]?.[id],data:()=>store[c][id]})}),onSnapshot:f=>{subs.push([c,f]);setTimeout(()=>f(snap(c)),5)},limit:()=>({get:async()=>snap(c)}),orderBy:()=>({limit:()=>({get:async()=>snap(c)})})});
 window.M={mode:'verbonden',calls:[],perm:[]};
 const d=(n,h,m)=>{const x=new Date();x.setDate(x.getDate()+n);x.setHours(h,m,0,0);return x};const ds=n=>{const x=d(n,12,0);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 const ok=o=>({content:[{type:'text',text:JSON.stringify(o)}],payload:o});
 const mcp={describeTool:async(s,t)=>({inputSchema:{properties:{create_event:{summary:{},startTime:{},endTime:{},allDay:{},location:{},description:{},recurrenceData:{},timeZone:{}},list_events:{eventType:{},startTime:{},endTime:{},timeZone:{},pageSize:{maximum:100},pageToken:{}},search_threads:{query:{},pageSize:{maximum:50}},get_thread:{threadId:{},messageFormat:{enum:['MINIMAL','FULL_CONTENT']}}}[t]}}),
  listTools:async()=>({servers:M.mode==='verbonden'?['Google Calendar','Gmail'].map(server=>({server,authStatus:'connected',tools:[{name:'x'}]})):[]}),
  callTool:async(s,t,i)=>{M.calls.push([s,t,i]);if(M.mode==='los') throw {code:'server_not_connected',message:'x'};if(M.mode==='nee') throw {code:'not_in_manifest'};if(M.mode==='hapert'){M.mode='verbonden';throw {code:'server_unavailable',retryable:true,retryAfterMs:10}}
   if(t==='create_event'){if(M.maak==='fout') throw {code:'upstream_error'};return ok({id:'nieuw'})}
   if(t==='list_events') return ok(i.pageToken?{events:[{id:'c',summary:'Kerstvakantie',start:{date:ds(0)},end:{date:ds(3)}}]}:{events:[{id:'a',summary:'Tandarts <b>x</b>',location:'Utrecht',htmlLink:'https://calendar.google.com/x',start:{dateTime:d(0,23,0).toISOString()},end:{dateTime:d(0,23,30).toISOString()}},{id:'n',summary:'Afgezegd',status:'cancelled',start:{date:ds(0)},end:{date:ds(1)}}],nextPageToken:'p'});
   if(t==='search_threads') return ok({threads:[{id:'t1',messages:[{id:'m',subject:'Factuur december',sender:'"KPN" <x@example.com>',snippet:'Je factuur'}]},{id:'t2',messages:[{id:'m2',subject:'Je verificatiecode is 1234',sender:'bank'}]}]});
   return ok({id:i.threadId,messages:[{subject:'Factuur',body:'Betaal 20 euro'},{subject:'x',body:'Your password is abc'}]})}};
 const sample=async(inp,o)=>{M.inp=inp;M.opt=o;M.tools=o.tools;if(M.chatfout){M.chatfout=0;throw {code:'rate_limited'}}o.onText?.({text:'Antwoord',delta:'Antwoord'});return{text:'Antwoord',truncated:false}};sample.limits=async()=>({tools:{maxCount:20},images:{maxCount:4,maxBytes:5e6}});sample.json=async(v,o)=>{M.jsonvraag=v;M.jsonopt=o;return M.json};
 const caps={db:{collection:coll},user:{id:async()=>'u1'},mcp:sessionStorage.geenmcp?null:mcp,sample,permissions:{request:async x=>{M.perm.push(x)}}};
 caps.downloads={save:async x=>{(M.save??=[]).push(x)}};caps.desktop={install:{state:async()=>'available',request:async()=>'installed',open:async()=>{}}};window.claude={use:async n=>caps[n]??null};
};
const path=require('path'),UIT=path.join(__dirname,'uit');require('fs').mkdirSync(UIT,{recursive:true});
module.exports={chromium,mock,UIT,APP:require('url').pathToFileURL(path.join(__dirname,'..','index.html')).href,HIER:__dirname};