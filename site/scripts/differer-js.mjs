#!/usr/bin/env node
/* Après next build, passe 11 pour le LCP mobile : les scripts de Next (chunks async du <head>, runtime webpack et son
   préchargement) ne partent qu'après le chargement de la page, au lieu de concurrencer la CSS et les polices
   du premier écran. Même liste, mêmes attributs, chargement async comme avant : l'hydratation est seulement décalée
   après le chargement de la page. Les données RSC en ligne
   (self.__next_f) restent à leur place. Contrôle bloquant : une page HTML sans ces scripts arrête le build (format de
   sortie de Next changé). CSP : script en ligne admis par script-src 'unsafe-inline' dans infra/nginx/justeo.ch.conf. */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const SCRIPT_RE = /<script src="(\/_next\/static\/chunks\/(?!polyfills-)[^"]+\.js)"( id="[^"]+")? async=""><\/script>/g;
const PRECHARGE_RE = /<link rel="preload" as="script" fetchPriority="low" href="\/_next\/static\/chunks\/[^"]+\.js"\/>/g;
export const MARQUE = "justeo-differer-js";
/* Chargeur en ligne, sans rejeu (playbook, règle 10 bis) : les scripts partent deux images après l'événement load et
   le premier plus grand rendu signalé. Démarrés au premier rendu de contenu ou au seul load, ils concurrençaient
   encore le plus grand rendu une fois sur trois (guide Sàrl, page des prestations : 2,55 à 2,85 s, mesure v5).
   Navigateur sans cette mesure : load seul ; rendu non signalé, onglet caché par exemple : 1,5 s après load,
   simple départ des scripts, sans marque d'hydratation. Aucune capture d'interaction ;
   jusqu'à l'hydratation, les liens marchent nativement et les boutons d'envoi sont désactivés par les composants.
   La marque data-hydrate n'est posée qu'une fois React attaché au body, jamais sur une échéance. */
const CHARGEUR = `(function(){var s=__S__,f=0,d=document;
function go(){if(f)return;f=1;s.forEach(function(x){var e=d.createElement("script");e.src=x.src;if(x.id)e.id=x.id;e.async=true;d.head.appendChild(e)});
var i=setInterval(function(){for(var k in d.body)if(k.indexOf("__reactProps$")===0){clearInterval(i);d.documentElement.dataset.hydrate="1";return}},50)}
function apres(){requestAnimationFrame(function(){requestAnimationFrame(go)})}
var l=0,c=0;function pret(){if(l&&c)apres()}
try{if(PerformanceObserver.supportedEntryTypes.indexOf("largest-contentful-paint")<0)throw 0;new PerformanceObserver(function(){c=1;pret()}).observe({type:"largest-contentful-paint",buffered:true})}catch(e){c=1}
function charge(){l=1;pret();setTimeout(function(){c=1;pret()},1500)}
if(d.readyState==="complete")charge();else addEventListener("load",charge)})()`;

const pages = [];
const parcourir = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) parcourir(p); else if (n.endsWith(".html")) pages.push(p); } };
parcourir(OUT);
let n = 0;
for (const p of pages) {
  const html = readFileSync(p, "utf8");
  if (html.includes(MARQUE)) continue;
  const scripts = [];
  const sans = html.replace(SCRIPT_RE, (_, src, id) => { scripts.push({ src, ...(id ? { id: id.slice(5, -1) } : {}) }); return ""; }).replace(PRECHARGE_RE, "");
  if (!scripts.length || !sans.includes("</body>")) throw new Error(`${p} : scripts de Next introuvables (format de sortie changé ?)`);
  const charge = `<script id="${MARQUE}">${CHARGEUR.replace("__S__", JSON.stringify(scripts))}</script>`;
  writeFileSync(p, sans.replace("</body>", charge + "</body>"));
  n++;
}
console.log(`differer-js : ${n} pages`);
