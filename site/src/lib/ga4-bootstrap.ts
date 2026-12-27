/* Amorçage GA4 + Consent Mode v2, rendu seulement si NEXT_PUBLIC_GA4_ID est défini au build.
   - Statistiques actives par défaut, aucune mesure après « Refuser » (décision Sam 25.12.2026, docs/DECISIONS.md) :
     sans choix enregistré, gtag.js est chargé après le délai ci-dessous ; un choix qui exclut GA4 (cookie
     justeo_consent = none | ph | denied, ou la copie localStorage, lib/consent.ts) l'empêche. Le fuseau horaire ne
     change rien. Tout refus prime : cookie et copie différents, GA4 seulement si aucun des deux ne l'exclut.
   - Sans GA4 autorisé, aucune commande autre que « consent » n'est mise en file (window.gtag relit le choix à chaque
     appel, donc aussi après un refus dans un autre onglet) et ld() relit le choix au moment de charger.
   - Consent Mode : analytics_storage « granted » par défaut sauf refus enregistré, « denied » sinon ; signaux
     publicitaires toujours refusés. Refus alors que gtag.js est déjà chargé (bandeau, autre onglet relu au retour sur
     la page) : window['ga-disable-<ID>'] = true puis mise à jour « denied », plus aucun envoi. Les pages suivantes ne
     chargent rien.
   - Cookies bloqués : le choix est gardé dans localStorage (« justeo-consent » = choix:expiration, 12 mois,
     lib/consent.ts), relu ici.
   - Appareil interne : ?interne=1 marque l'appareil immédiatement en mémoire, puis dans localStorage (« mesure-interne »)
     ou à défaut dans un cookie ; ?interne=0 le démarque. Hors des hôtes de production (lib/mesure-url.ts, HOTES_MESURE),
     l'appareil est traité comme interne. Un appareil interne ne charge jamais gtag.js ni PostHog.
   - gtag.js n'est chargé qu'au premier geste (pointerdown, keydown, scroll, touchstart) ou après 3 s (LCP).
   - page_location et page_referrer passent par la règle commune de lib/mesure-url.ts (chemins du site seulement,
     campagnes en liste fermée, référent externe réduit à son origine). CSP : infra/nginx/justeo.ch.conf. */
import { HOTES_MESURE, URL_JS } from "./mesure-url.ts";

export const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID ?? "";

export function bootstrapScript(id: string): string {
  return `(function(){var w=window,d=document;w.dataLayer=w.dataLayer||[];
var iq=null;try{iq=new URLSearchParams(location.search).get('interne');}catch(e){}
if(iq==='1')w.__mesureInterne=true;
var mi=false;try{var ls=w.localStorage;if(iq==='1')ls.setItem('mesure-interne','1');else if(iq==='0')ls.removeItem('mesure-interne');mi=ls.getItem('mesure-interne')==='1';}catch(e){}
try{if(iq==='1')d.cookie='mesure_interne=1; Max-Age=31536000; Path=/; SameSite=Lax';else if(iq==='0')d.cookie='mesure_interne=; Max-Age=0; Path=/';else if(/(?:^|;\\s*)mesure_interne=1/.test(d.cookie))mi=true;}catch(e){}
if(mi&&iq!=='0')w.__mesureInterne=true;
if(${JSON.stringify(HOTES_MESURE)}.indexOf(location.hostname)<0&&!w.__justeoMesureTest)w.__mesureInterne=true;
if(w.__mesureInterne){w.gtag=function(){};return;}
function gtag(){w.dataLayer.push(arguments);}
function g(v){return v==='all'||v==='ga'||v==='accepted';}
function okc(){var c=(d.cookie.match(/(?:^|;\\s*)justeo_consent=(all|none|ga|ph|accepted|denied)(?:;|$)/)||[])[1]||null,l=null;try{var x=w.localStorage.getItem('justeo-consent')||'',m=/^(all|none|ga|ph):(\\d{10,16})$/.exec(x);l=m?(+m[2]>Date.now()?m[1]:null):(x==='accepted'||x==='denied'||x==='none'||x==='ph'?x:null);}catch(e){}
if(!c&&!l)return true;return(c===null||g(c))&&(l===null||g(l));}
var gk='ga-disable-'+${JSON.stringify(id)},gr=okc();if(!gr)w[gk]=true;
gtag('consent','default',{analytics_storage:gr?'granted':'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
gtag('set','ads_data_redaction',true);
w.gtag=function(){if(arguments[0]==='consent'||okc())w.dataLayer.push(arguments);};
${URL_JS}
var cf=false;function cfg(){if(cf)return;cf=true;gtag('js',new Date());var o=location.origin,r=d.referrer?U(d.referrer,o):'';gtag('config',${JSON.stringify(id)},{page_location:U(location.href,o),page_referrer:r});}
var gone=false,st=false,E=['pointerdown','keydown','scroll','touchstart'];
function ld(){if(!okc()){st=false;gone=false;return;}var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(${JSON.stringify(id)});d.head.appendChild(s);}
function go(){if(gone)return;gone=true;E.forEach(function(e){removeEventListener(e,go,true);});w.requestIdleCallback?requestIdleCallback(ld,{timeout:2000}):setTimeout(ld,1);}
function arm(){E.forEach(function(e){addEventListener(e,go,{capture:true,passive:true});});setTimeout(go,3000);}
function start(){if(st||!okc())return;st=true;cfg();d.readyState==='complete'?arm():addEventListener('load',arm,{once:true});}
start();var re=function(){var g=okc();if(g!==gr){gr=g;w[gk]=!g;gtag('consent','update',{analytics_storage:g?'granted':'denied'});}start();};addEventListener('justeo-consent-changed',re);d.addEventListener('visibilitychange',re);})();`;
}

