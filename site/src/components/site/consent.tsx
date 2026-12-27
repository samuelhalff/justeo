"use client";
import { useEffect, useRef, useState } from "react";
import { choixDe, ecrireChoix, gaAccorde, gaAutorise, lireChoix, phAccorde, phAutorise, type Choix } from "@/lib/consent";

/* Bandeau cookies compact (Accepter / Refuser / Paramètres). N'apparaît que si une mesure est configurée (GA4 ou
   PostHog), si aucun choix n'est enregistré et sur un appareil non interne. Choix : cookie « justeo_consent » 12 mois
   (lib/consent.ts). Il met à jour Consent Mode v2 et PostHog (événement justeo-consent-changed) ; un refus efface
   les cookies _ga et PostHog. Statistiques actives par défaut, aucune mesure après « Refuser » (décision Sam 25.12.2026) :
   sans choix, GA4 et PostHog se chargent ; un refus coupe ce qui est chargé et les pages suivantes ne chargent rien
   (analytics-head.tsx, lib/posthog.ts).
   « Paramètres des cookies » (pied de page, page Cookies) rouvre le bandeau via l'événement open-cookie-settings. */
type W = { gtag?: (...a: unknown[]) => void; __mesureInterne?: boolean };

function apply(choice: Choix) {
  ecrireChoix(choice);
  const w = window as unknown as W;
  w.gtag?.("consent", "update", { analytics_storage: gaAccorde(choice) ? "granted" : "denied" });
  if (!gaAccorde(choice) || !phAccorde(choice)) {
    const host = location.hostname.replace(/^www\./, "");
    for (const c of document.cookie.split(";")) {
      const n = c.split("=")[0]?.trim();
      const motif = !gaAccorde(choice) && !phAccorde(choice) ? /^(_ga|_gid|_gat|_gcl|ph_)/ : !gaAccorde(choice) ? /^(_ga|_gid|_gat|_gcl)/ : /^ph_/;
      if (n && motif.test(n)) for (const dom of ["", `; domain=.${host}`]) document.cookie = `${n}=; Max-Age=0; path=/${dom}`;
    }
  }
}

export type ConsentLabels = { aria: string; text: string; more: string; moreHref: string; accept: string; refuse: string; settings: string; analytics: string; posthog: string; save: string };

export function ConsentBanner({ l, enabled }: { l: ConsentLabels; enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  /* Cases = état réel : cochées tant qu'aucun refus n'est enregistré (statistiques par défaut). */
  const [analytics, setAnalytics] = useState(true);
  const [ph, setPh] = useState(true);
  /* Ouverture explicite des réglages : focus sur le premier choix, puis rendu à l'élément d'origine à la fermeture
     (passe 10, défaut S). L'ouverture automatique du bandeau ne déplace pas le focus. */
  const retour = useRef<HTMLElement | null>(null);
  const focusReglages = useRef(false);
  const zone = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!settings || !focusReglages.current) return;
    focusReglages.current = false;
    zone.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, [settings, open]);
  useEffect(() => {
    if (!enabled) return;
    const w = window as unknown as W;
    if (!lireChoix() && !w.__mesureInterne) setOpen(true);
    const reopen = () => { const c = lireChoix(); retour.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; focusReglages.current = true; setAnalytics(gaAutorise(c)); setPh(phAutorise(c)); setSettings(true); setOpen(true); };
    addEventListener("open-cookie-settings", reopen);
    return () => removeEventListener("open-cookie-settings", reopen);
  }, [enabled]);
  /* Barre d'action mobile masquée tant que le bandeau est ouvert (il occupe le bas de l'écran). */
  useEffect(() => {
    document.body.dataset.consent = open ? "open" : "";
  }, [open]);
  if (!open) return null;
  const done = (choice: Choix) => {
    apply(choice); setOpen(false); setSettings(false);
    const r = retour.current; retour.current = null;
    if (r?.isConnected) requestAnimationFrame(() => r.focus());
  };
  return (
    <section className="consent" role="region" aria-label={l.aria} data-settings={settings ? "on" : undefined} ref={zone}>
      <p>{l.text} <a href={l.moreHref}>{l.more}</a></p>
      {settings ? (
        <form onSubmit={(e) => { e.preventDefault(); done(choixDe(analytics, ph)); }}>
          <fieldset><legend className="vh">{l.settings}</legend>
            <label><input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} /> {l.analytics}</label>
            {l.posthog && <label><input type="checkbox" checked={ph} onChange={(e) => setPh(e.target.checked)} /> {l.posthog}</label>}
          </fieldset>
          <div className="row"><button type="submit" className="pri">{l.save}</button></div>
        </form>
      ) : (
        <div className="row">
          <button type="button" onClick={() => done("none")}>{l.refuse}</button>
          <button type="button" onClick={() => done("all")}>{l.accept}</button>
          <button type="button" className="link" onClick={() => { focusReglages.current = true; setSettings(true); }}>{l.settings}</button>
        </div>
      )}
    </section>
  );
}

export function CookieSettingsButton({ label }: { label: string }) {
  return <button type="button" className="linkbtn" onClick={() => dispatchEvent(new Event("open-cookie-settings"))}>{label}</button>;
}
