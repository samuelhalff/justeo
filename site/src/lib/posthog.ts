/* PostHog (projet 411866, cloud UE), derrière la même porte de consentement que GA4 (docs/mesure.md §5).
   - Actif seulement si NEXT_PUBLIC_POSTHOG_TOKEN et NEXT_PUBLIC_POSTHOG_HOST (= https://eu.i.posthog.com, seul hôte
     autorisé par la CSP) sont posés au build ; jamais sur un appareil interne (?interne=1) ni sur localhost.
   - Actif par défaut, aucune mesure après « Refuser » (décision Sam 25.12.2026) : sans choix enregistré, PostHog est
     chargé après le délai ci-dessous ; un choix qui l'exclut (cookie justeo_consent = none | ga | accepted | denied,
     lib/consent.ts) : rien n'est chargé, aucun événement n'est mis en file. Refus alors que PostHog est déjà chargé :
     opt_out_capturing, arrêt de l'enregistrement, reset et effacement des clés ph_* ; le choix est relu au retour sur
     l'onglet (autres onglets).
   - Chargement tardif : bibliothèque officielle (array.js, eu-assets.i.posthog.com, autorisée par la CSP) injectée au
     premier geste ou après 3 s, en requestIdleCallback. Avant, les appels vont dans une file (100 max), rejouée au
     chargement (protocole du « snippet » officiel).
   - Données : toute URL passe par la règle commune de lib/mesure-url.ts avant envoi (before_send) : chemins du site
     seulement, campagnes en liste fermée, référent externe réduit à son origine ;
     aucun enregistrement de session (désactivé, décision Sam 2026-12-22), .ph-no-capture exclu de l'autocapture
     (formulaire, outils) ; jamais d'identify() ni de donnée personnelle dans les événements. */
import { sansSaisies } from "./analytics-cles";
import { EVENEMENT, lireChoix, phAutorise } from "./consent";
import { CAMPAGNES, chaineMesure, chemin, HOTES_MESURE, hrefMesure, SOURCES, SUPPORTS, urlMesure } from "./mesure-url";

const TOKEN = process.env.NEXT_PUBLIC_POSTHOG_TOKEN ?? "";
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "";
export const POSTHOG_HOTE = "https://eu.i.posthog.com";
export const POSTHOG_ACTIF = /^phc_[A-Za-z0-9]{10,80}$/.test(TOKEN) && HOST === POSTHOG_HOTE;

type Appel = [string, ...unknown[]];
type Instance = Record<string, (...x: unknown[]) => unknown>;

const file: Appel[] = [];
let instance: Instance | null = null;
let charge = false;

function interne(): boolean {
  const w = window as unknown as { __mesureInterne?: boolean; __justeoMesureTest?: boolean };
  return Boolean(w.__mesureInterne) || (!(HOTES_MESURE as readonly string[]).includes(location.hostname) && !w.__justeoMesureTest);
}
const accepte = () => phAutorise(lireChoix());

function appeler(...a: Appel): void {
  if (!POSTHOG_ACTIF || typeof window === "undefined" || interne() || !accepte()) return;
  if (instance) { try { instance[a[0]]?.(...a.slice(1)); } catch { /* jamais bloquant */ } return; }
  if (file.length < 100) file.push(a);
}

export function phCapture(nom: string, props: Record<string, string | number | boolean> = {}): void { appeler("capture", nom, sansSaisies(props)); }

/* Propriétés de campagne posées par PostHog (utm_*, identifiants de clic, et leurs variantes $initial_*). */
const CAMPAGNE = /^(\$initial_|\$session_entry_)?(utm_[a-z_]+|[a-z_]*clid|[a-z]*braid|gad_source|mc_cid|mc_eid|igshid|_kx|li_fat_id|rdt_cid|epik|sccid|_gl)$/;
const LISTES: Record<string, readonly string[]> = { utm_source: SOURCES, utm_medium: SUPPORTS, utm_campaign: CAMPAGNES };

export function urlPropre(v: string): string { return urlMesure(v, location.origin); }
/* Nettoyage récursif (propriétés, $set, $set_once, données d'enregistrement $snapshot_data) : toute URL réduite par
   urlPropre ($pathname par chemin) ; propriétés de campagne gardées seulement pour utm_source/medium/campaign en liste fermée. */
export function nettoyer(o: unknown, profondeur = 0): void {
  if (!o || typeof o !== "object" || profondeur > 40) return;
  const r = o as Record<string, unknown>;
  for (const [k, v] of Object.entries(r)) {
    const m = CAMPAGNE.exec(k);
    if (m) {
      const liste = LISTES[m[2]!];
      if (typeof v === "string" && liste?.includes(v.toLowerCase())) r[k] = v.toLowerCase(); else delete r[k];
      continue;
    }
    if (typeof v === "string") {
      if (k === "$elements_chain") r[k] = chaineMesure(v, location.href, location.origin);
      else if (k === "href" || k === "attr__href") r[k] = hrefMesure(v, location.href, location.origin);
      else if (/^https?:\/\//i.test(v)) r[k] = urlPropre(v); else if (k === "$pathname") r[k] = chemin(v);
    }
    else if (v && typeof v === "object") nettoyer(v, profondeur + 1);
  }
}

function retirer(): void {
  file.length = 0;
  if (!instance) return;
  /* Ordre : reset avant opt_out (reset efface l'état de refus), et la clé de refus __ph_opt_in_out_* est conservée. */
  try { instance.stopSessionRecording?.(); instance.reset?.(); instance.opt_out_capturing?.(); } catch { /* */ }
  try { for (const k of Object.keys(localStorage)) if ((k.startsWith("ph_") || k.startsWith("__ph")) && !k.startsWith("__ph_opt_in_out")) localStorage.removeItem(k); } catch { /* */ }
}

function regler(): void {
  if (!POSTHOG_ACTIF || interne()) return;
  if (!accepte()) { retirer(); return; }
  if (!charge) { armer(); return; }
  try {
    instance?.opt_in_capturing?.();
    /* Aucun enregistrement de session, sur aucune page (décision Sam 2026-12-22) : arrêt défensif si le projet l'activait. */
    instance?.stopSessionRecording?.();
  } catch { /* */ }
}

function charger(): void {
  if (charge || !accepte()) return;
  charge = true;
  const options = {
    api_host: HOST, ui_host: "https://eu.posthog.com",
    persistence: "localStorage+cookie",
    capture_pageview: "history_change", capture_pageleave: true,
    autocapture: { capture_copied_text: false },
    /* Enregistrement de session désactivé (décision Sam 2026-12-22) : mesure d'événements seulement. */
    disable_session_recording: true, person_profiles: "identified_only",
    /* Porte finale : PostHog refusé au moment de l'envoi (retrait, autre onglet), l'événement est jeté. */
    before_send: (e: { properties?: Record<string, unknown> } | null) => { if (!e || !accepte()) return null; nettoyer(e.properties); return e; },
    loaded: (ph: Instance) => {
      instance = ph;
      for (const a of file.splice(0)) appeler(...a);
      regler();
    },
  };
  /* Snippet officiel réduit : posthog = file d'appels jusqu'au chargement d'array.js, qui l'initialise (_i). */
  (window as unknown as { posthog?: unknown }).posthog = Object.assign([] as unknown[], { _i: [[TOKEN, options, "posthog"]], __SV: 1 });
  const s = document.createElement("script");
  s.async = true; s.crossOrigin = "anonymous";
  s.src = HOST.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js";
  document.head.appendChild(s);
}

/* Déclencheur tardif (premier geste ou 3 s) ; réentrant : désarmé proprement par le nettoyage de l'effet React. */
let desarmer: (() => void) | null = null;
function armer(): void {
  if (charge || desarmer) return;
  const E = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
  const go = () => {
    desarmer?.();
    const ric = (window as unknown as { requestIdleCallback?: (f: () => void, o?: object) => void }).requestIdleCallback;
    if (ric) ric(charger, { timeout: 2000 }); else setTimeout(charger, 1);
  };
  E.forEach((e) => addEventListener(e, go, { capture: true, passive: true }));
  const t = setTimeout(go, 3000);
  desarmer = () => { clearTimeout(t); E.forEach((e) => removeEventListener(e, go, true)); desarmer = null; };
}

/* Appelée côté client par components/site/posthog-loader.tsx ; renvoie le nettoyage. */
export function demarrerPosthog(): () => void {
  if (!POSTHOG_ACTIF || interne()) return () => {};
  if (accepte()) armer();
  const vis = () => { if (document.visibilityState === "visible") regler(); };
  addEventListener(EVENEMENT, regler);
  document.addEventListener("visibilitychange", vis);
  return () => { desarmer?.(); removeEventListener(EVENEMENT, regler); document.removeEventListener("visibilitychange", vis); };
}
