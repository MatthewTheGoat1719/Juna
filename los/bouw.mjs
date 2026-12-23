// Maakt van de bronbestanden de losse app in de map uit/. GitHub doet dit vanzelf bij elke wijziging.
import {build} from "esbuild";
import {createHash} from "node:crypto";
import {cp,mkdir,readFile,readdir,rm,writeFile} from "node:fs/promises";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";

const LOS=dirname(fileURLToPath(import.meta.url)),BASIS=join(LOS,".."),UIT=join(BASIS,"uit");
const lees=p=>readFile(p,"utf8");
await rm(UIT,{recursive:true,force:true});await mkdir(UIT);

// Lettertypen gaan mee met de app, zodat er niets bij Google wordt opgehaald en alles zonder internet werkt.
const LETTERS=[["Space Grotesk","space-grotesk","300 700"],["Orbitron","orbitron","400 900"]];
let letters="",licenties="";
for(const [naam,map,dikte] of LETTERS){
  const bestand=map+"-latin-wght-normal.woff2";
  await cp(join(BASIS,"node_modules/@fontsource-variable",map,"files",bestand),join(UIT,bestand));
  licenties+=naam+"\n\n"+await lees(join(BASIS,"node_modules/@fontsource-variable",map,"LICENSE"))+"\n\n";
  letters+=`@font-face{font-family:"${naam}";font-weight:${dikte};font-display:swap;src:url(${bestand}) format("woff2")}\n`;
}
await writeFile(join(UIT,"letters.css"),letters);await writeFile(join(UIT,"letters-licentie.txt"),licenties);
for(const b of await readdir(LOS)) if(/\.(png|webmanifest)$/.test(b)) await cp(join(LOS,b),join(UIT,b));
await build({entryPoints:[join(LOS,"claude.js")],outfile:join(UIT,"claude.js"),bundle:true,minify:true,format:"esm",platform:"browser",target:"es2022",legalComments:"linked",logLevel:"warning"});
await build({entryPoints:[join(LOS,"los.js")],outfile:join(UIT,"los.js"),minify:true,target:"es2022",logLevel:"warning"});

let html=await lees(join(BASIS,"index.html"));
const vervang=(oud,nieuw)=>{const n=html.replace(oud,()=>nieuw);if(n===html) throw new Error("Niet gevonden in index.html: "+oud);html=n};
// Wat alleen in claude.ai iets doet, gaat eruit.
vervang(/<meta name="claude:search"[^>]*>\n/,"");
vervang(/<claude-comment><\/claude-comment><claude-share><\/claude-share>/,"");
vervang(/<script type="application\/json" id="claude-artifacts-manifest">.*?<\/script>\n/,"");
vervang(/<script>\n"use strict";/,'<script src="los.js"></script>\n<script>\n"use strict";');
const hash=s=>"'sha256-"+createHash("sha256").update(s).digest("base64")+"'";
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>hash(m[1]));
// Alleen deze adressen zijn bereikbaar, zodat gegevens en sleutels nergens anders heen kunnen.
const regels=["default-src 'none'","script-src 'self' "+scripts.join(" "),"style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:","font-src 'self'","connect-src 'self' https://api.anthropic.com https://www.googleapis.com https://gmail.googleapis.com","manifest-src 'self'","worker-src 'self'","base-uri 'none'","form-action 'none'"].join("; ");
vervang(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/,`<meta http-equiv="Content-Security-Policy" content="${regels}">
<meta name="description" content="Juna, je persoonlijke assistent.">
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#03070f">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Juna">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="icoon-192.png">
<link rel="apple-touch-icon" href="icoon-180.png">
<link rel="stylesheet" href="letters.css">`);
await writeFile(join(UIT,"index.html"),html);

const bestanden=(await readdir(UIT)).filter(b=>b!=="index.html"&&!b.endsWith(".txt")).sort(),som=createHash("sha256");
for(const b of ["index.html",...bestanden]) som.update(await readFile(join(UIT,b)));
const sw=(await lees(join(LOS,"sw.js"))).replace("__VERSIE__","juna-"+som.digest("hex").slice(0,12)).replace("__BESTANDEN__",JSON.stringify(["./",...bestanden]));
await writeFile(join(UIT,"sw.js"),sw);
console.log("Klaar: "+(bestanden.length+2)+" bestanden in uit/");
