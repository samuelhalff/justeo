"use client";
import { effacerTransfert, ID_ATTENTE, lireTransfert, memeTransfert, OUTILS } from "@/lib/outils/contact";
import { useEffect, useRef, useState } from "react";
import { hrefFor, type RouteId } from "@/lib/routes";
import type { Locale } from "@/lib/site";
import { track, trackLeadOnce } from "@/lib/analytics";
import { chargeUtile, EMAIL_PATTERN, emailValide, NOMS, OBJET, type Donnees } from "@/lib/contact-champs";
import { remplir } from "@/lib/outils/messages";

/* Formulaire de demande d'offre, envoyé du navigateur à Formspark (https://submit-form.com/<id>, JSON).
   - Identifiant : NEXT_PUBLIC_FORMSPARK_FORM_ID (variable du dépôt, injectée au build) ; formulaire propre à Justeo.
     Sans identifiant, l'envoi échoue proprement avec le renvoi vers info@justeo.ch.
   - Anti-spam sans friction : pot de miel « _honeypot » et délai minimal de 3 s entre l'affichage et l'envoi ; un
     envoi suspect n'est pas transmis et reçoit le message d'erreur avec l'adresse e-mail, jamais la confirmation
     (passe 11 : la confirmation suit seulement une réponse 2xx du point d'envoi). CSP : connect-src https://submit-form.com.
   - Préremplissage : prestation=<service> (page d'origine seulement, jamais déduite d'un outil) et outil=<id> dans
     l'URL ; résumé de l'outil par sessionStorage (lib/outils/contact),
     affiché à part et transmis seulement si le visiteur coche « joindre mon estimation » (non coché par défaut : le
     résumé est un chiffrage, sans salaire : voir lib/outils/contact.ts). Il n'est jamais inséré dans le message.
   - Succès : message de confirmation, événement GA4 generate_lead une seule fois (sessionStorage), sans PII.
   - Noms envoyés = libellés de la notification Formspark (en français quelle que soit la langue, « clé: valeur » dans
     l'ordre d'envoi), identiques avec et sans JavaScript et dans cet ordre (ordre du formulaire = ordre d'envoi) :
     Nom, Société, Tél, Email, Prestation, Message, puis Estimation et Outil seulement s'ils sont remplis, Langue, Page,
     Consentement, Version consentement (preuve du texte accepté : date de la politique de confidentialité + empreinte
     des textes de consentement, revue Codex M5). « Email » sert d'adresse de réponse (Formspark : mail/email, casse
     indifférente). Objet : _email.subject (champ de contrôle, jamais affiché ni stocké, comme _honeypot et _joindre).
   - Envoi : champs validés puis figés (désactivés) pendant l'attente anti-robot ; juste avant l'envoi, le formulaire est
     relu et l'envoi est annulé si le consentement a été retiré ou si un champ a changé (revue Codex B4). */
const FORM_ID = process.env.NEXT_PUBLIC_FORMSPARK_FORM_ID ?? "";
const MIN_MS = 3000;

export type FormLabels = Record<
  "need" | "needOther" | "name" | "email" | "phone" | "company" | "message" | "messageHint" | "messageSafe" | "optional" | "consent" | "consentLink" | "notice" | "submit" | "sending"
  | "errName" | "errEmail" | "errNeed" | "errMessage" | "errConsent" | "errSend" | "errSummary" | "okTitle" | "okText" | "prefill" | "attach" | "remove" | "expired" | "lost" | "recalc" | "optional1" | "optionalFilled" | "optionalN" | "optionalAlso" | "estimGone" | "honeypot" | "choose" | "more", string>;

type Field = "need" | "name" | "email" | "message" | "consent";

/* Lecture du formulaire sous les noms envoyés (identiques au parcours sans JavaScript). */
function lire(f: HTMLFormElement): Donnees {
  const v = (n: string) => ((f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "").trim();
  return {
    prestation: v(NOMS.prestation), nom: v(NOMS.nom), email: v(NOMS.email), telephone: v(NOMS.telephone), societe: v(NOMS.societe), message: v(NOMS.message),
    consentement: (f.elements.namedItem(NOMS.consentement) as HTMLInputElement | null)?.checked ? "oui" : "",
    consentement_version: v(NOMS.consentement_version), langue: v(NOMS.langue), page: v(NOMS.page),
  };
}

export function ContactForm({ l, needs, locale, privacyHref, consentVersion, pagePath, tarifs }: { l: FormLabels; needs: { value: string; label: string; hint?: string; prix?: string }[]; locale: string; privacyHref: string; consentVersion: string; pagePath: string; tarifs: { href: string; label: string } }) {
  const t0 = useRef(Date.now());
  const sid = useRef("");
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [hydrate, setHydrate] = useState(false); // avant hydratation : validation native du navigateur (envoi sans JS)
  const [prefill, setPrefill] = useState<{ need?: string; outil?: string; id?: string; estimation?: string; exp?: number }>({});
  const [need, setNeed] = useState<string>();
  const [perdu, setPerdu] = useState<string | null>(null);
  /* Champs facultatifs remplis : annoncés dans le titre du volet, même replié (revue codex du 24.12 : envoi invisible). */
  const [societe, setSociete] = useState(""), [telephone, setTelephone] = useState("");
  const [plusOuvert, setPlusOuvert] = useState(false);
  const remplis = ([[l.company, societe], [l.phone, telephone]] as const).filter(([, v]) => v.trim() !== "");
  /* Estimation cochée puis expirée avant l'envoi (revue rev27, I1) : le prochain envoi est bloqué une fois, avec message. */
  const exigeRef = useRef(false);
  /* « Refaire le calcul » garde la prestation d'origine (revue rev28). */
  const recalcul = (o: string) => hrefFor(`outil-${o}` as RouteId, locale as Locale) + (prefill.need ? `?prestation=${encodeURIComponent(prefill.need)}` : "");
  const [estimPartie, setEstimPartie] = useState(false);
  /* Aide du message adaptée à la prestation choisie (revue du 23.12), toujours suivie de la consigne de prudence. */
  const consigne = needs.find((n) => n.value === (need ?? prefill.need))?.hint;
  const aide = consigne ? `${consigne} ${l.messageSafe}` : l.messageHint;
  /* Estimation jointe : elle porte ses propres montants ; le rappel se limite au lien vers la grille (revue rev30). */
  const prixChoisi = prefill.estimation ? undefined : needs.find((n) => n.value === (need ?? prefill.need))?.prix;
  const okRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  /* Attente d'un envoi natif (et non d'un envoi React) : seule elle est levée par la fin de la marque. */
  const natifRef = useRef(false);
  useEffect(() => {
    const f = formRef.current;
    if (!f) return;
    const libre = () => { if (natifRef.current) { natifRef.current = false; setState("idle"); } };
    const retour = (e: PageTransitionEvent) => { if (e.persisted) { delete f.dataset.envoye; libre(); } };
    f.addEventListener("justeo-envoi-libre", libre);
    window.addEventListener("pageshow", retour);
    return () => { f.removeEventListener("justeo-envoi-libre", libre); window.removeEventListener("pageshow", retour); };
  }, []);
  const erreurEnvoi = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state !== "error") return;
    if (document.activeElement === document.body || formRef.current?.contains(document.activeElement)) {
      erreurEnvoi.current?.focus();
    }
  }, [state]);
  const sumRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    sid.current = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const q = new URLSearchParams(location.search);
    const p: typeof prefill = {};
    const etat0 = (history.state ?? {}) as Record<string, unknown>;
    /* Prestation de la page d'origine : paramètre du lien, ou au rechargement celle gardée dans l'entrée d'historique
       (revue codex du 24.12 : perdue au rechargement). */
    const pr = q.get("prestation") ?? (location.search ? null : typeof etat0.justeoOrigine === "string" ? etat0.justeoOrigine : null);
    if (pr && needs.some((n) => n.value === pr)) p.need = pr;
    /* Lien d'outil suivi avant l'hydratation de l'outil (adresse statique, identifiant d'attente, sans prestation) :
       prestation reprise de l'adresse de l'outil, même site, liste fermée (revue rev27). Jamais pour un lien hydraté :
       l'outil y a déjà retiré une origine absente de l'estimation. */
    if (!p.need && q.get("t") === ID_ATTENTE && q.get("outil")) {
      try {
        const r = document.referrer ? new URL(document.referrer) : null;
        const rp = r && r.origin === location.origin ? r.searchParams.get("prestation") : null;
        if (rp && needs.some((n) => n.value === rp)) p.need = rp;
      } catch { /* adresse d'origine illisible */ }
    }
    const outil = q.get("outil");
    if (outil && (OUTILS as readonly string[]).includes(outil)) p.outil = outil; // liste fermée : rien d'arbitraire vers l'analytique
    // Résumé d'estimation : transmis par sessionStorage (jamais dans l'URL, donc jamais dans page_location de GA4),
    // accepté s'il vient de l'outil nommé dans l'URL, conservé au rechargement jusqu'à l'envoi ou « Retirer ».
    const etat = (history.state ?? {}) as Record<string, unknown>;
    /* Identifiant : celui du lien d'arrivée (« t ») ; au rechargement (adresse propre), celui gardé dans l'entrée
       d'historique. Un « t » dans l'adresse doit correspondre au transfert enregistré, sinon refus et effacement ;
       sans identifiant, aucun transfert n'est repris (revues Codex rev22 et rev23, n° 3 et 2). */
    const idT = q.get("t") ?? (q.get("outil") == null && typeof etat.justeoT === "string" ? etat.justeoT : null);
    const tr = lireTransfert(q.get("outil"), Date.now(), etat.justeoTransfert, (o) => setExpiree(o), idT, etat.justeoLu === true);
    /* Transfert déjà purgé (minuteur, autre page) : l'entrée d'historique garde l'outil et l'échéance, sans montant,
       pour annoncer l'expiration au rechargement (revue du 23.12). */
    if (!tr && typeof etat.justeoTransfert === "number" && etat.justeoTransfert <= Date.now()
      && typeof etat.justeoOutil === "string" && (OUTILS as readonly string[]).includes(etat.justeoOutil)) setExpiree(etat.justeoOutil);
    /* Résumé seul (passe 11) : aucune liste de prestations « choisies », ni dans l'URL ni dans le transfert. */
    if (tr) { p.estimation = tr.estimation; p.outil = tr.outil; p.id = tr.id; p.exp = tr.exp; }
    /* Lien d'un outil avec identifiant, mais transfert introuvable (nouvel onglet, stockage bloqué, lien suivi avant
       l'hydratation de l'outil) : jamais de disparition silencieuse ; message neutre sur la cause (revue rev27). */
    else if (q.get("t") && p.outil && !(typeof etat.justeoTransfert === "number")) setPerdu(p.outil);
    /* Paramètres de l'URL retirés après lecture ; l'échéance et l'identifiant du transfert lu sont inscrits dans cette
       entrée d'historique (rechargement). Anciennes clés de sélection effacées. */
    const { justeoBesoin: _b, justeoExemple: _e, justeoPrestations: _p, justeoSuggerees: _s, justeoLibresT: _l, justeoSansListe: _x, ...reste } = etat; void _b; void _e; void _p; void _s; void _l; void _x;
    const suivant = { ...reste, ...(p.need ? { justeoOrigine: p.need } : {}), ...(tr ? { justeoTransfert: tr.exp, justeoOutil: tr.outil, justeoLu: true, ...(tr.id ? { justeoT: tr.id } : {}) } : {}) };
    if (location.search || tr || Object.keys(reste).length !== Object.keys(etat).length) history.replaceState(suivant, "", location.pathname + location.hash);
    /* Choix déjà fait dans la liste avant l'hydratation : gardé, jamais remplacé par la page d'origine (revue rev26,
       B2 : l'ancienne liste remontée par sa clé reprenait la TVA). Sinon, la page d'origine est posée dans le DOM. */
    const liste = document.getElementById("f-need") as HTMLSelectElement | null;
    if (liste?.value) setNeed(liste.value);
    else if (p.need) { if (liste) liste.value = p.need; setNeed(p.need); }
    /* Champs facultatifs remplis avant l'hydratation : repris, pour être annoncés (revue rev27, I2). */
    const val = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value ?? "";
    setSociete(val("f-company")); setTelephone(val("f-phone"));
    setPlusOuvert(!!(document.querySelector(".form-plus") as HTMLDetailsElement | null)?.open);
    setPrefill(p);
    setHydrate(true);
  }, [needs]);

  useEffect(() => { if (state === "ok") okRef.current?.focus(); }, [state]);
  /* Expiration fixe aussi formulaire ouvert, et au retour depuis le cache de navigation (revue du 23.12). */
  const [reveil, setReveil] = useState(0);
  /* Expiration annoncée, avec un lien pour recalculer (revue du 23.12 : disparition silencieuse). */
  const [expiree, setExpiree] = useState<string | null>(null);
  /* Retrait volontaire ou envoi réussi : l'entrée d'historique ne garde plus trace du transfert. */
  const oublierHistorique = () => {
    try {
      const { justeoTransfert: _t, justeoOutil: _o, justeoLu: _l, justeoT: _i, ...reste } = (history.state ?? {}) as Record<string, unknown>; void _t; void _o; void _l; void _i;
      history.replaceState(reste, "", location.href);
    } catch { /* historique indisponible */ }
  };
  const oublier = () => setPrefill((x) => ({ ...x, estimation: undefined, exp: undefined }));
  useEffect(() => {
    if (!prefill.exp || !prefill.estimation) return;
    const t = { estimation: prefill.estimation, exp: prefill.exp }, outil = prefill.outil ?? null;
    const perime = () => {
      if ((document.getElementById("f-joindre") as HTMLInputElement | null)?.checked) exigeRef.current = true;
      setExpiree(outil); setPrefill((x) => ({ ...x, estimation: undefined, exp: undefined }));
    };
    const reste = t.exp - Date.now();
    if (reste <= 0) { effacerTransfert(t); perime(); return; }
    const id = window.setTimeout(() => { effacerTransfert(t); perime(); }, reste);
    /* Retour depuis le cache de navigation : le transfert doit être encore le même (pas retiré ni remplacé ailleurs),
       non expiré ; la case est décochée dans tous les cas. */
    const retour = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      const c = document.getElementById("f-joindre") as HTMLInputElement | null;
      /* État de la case lu avant de la décocher (revue rev28, I1) : cochée puis expirée ou disparue pendant l'absence,
         le premier envoi est bloqué avec le message, comme pour l'expiration formulaire ouvert. */
      const coche = !!c?.checked;
      if (c) c.checked = false;
      if (t.exp <= Date.now()) { if (coche) exigeRef.current = true; effacerTransfert(t); perime(); }
      else if (!memeTransfert(t)) { if (coche) exigeRef.current = true; setPrefill((x) => ({ ...x, estimation: undefined, exp: undefined })); }
      else setReveil((n) => n + 1); /* minuteurs suspendus dans le cache : réarmé sur le délai restant */
    };
    window.addEventListener("pageshow", retour);
    return () => { window.clearTimeout(id); window.removeEventListener("pageshow", retour); };
  }, [prefill.exp, prefill.estimation, prefill.outil, reveil]);

  function valider(d: Donnees): Partial<Record<Field, string>> {
    const err: Partial<Record<Field, string>> = {};
    if (!d.prestation) err.need = l.errNeed;
    if (d.nom.length < 2) err.name = l.errName;
    if (!emailValide(d.email)) err.email = l.errEmail;
    if (d.message.length < 5) err.message = l.errMessage;
    if (d.consentement !== "oui") err.consent = l.errConsent;
    return err;
  }

  /* Une erreur corrigée disparaît aussitôt : message, style et aria-invalid. Aucune nouvelle erreur n’apparaît avant
     l'envoi (revue du 23.12). */
  function revalider(ev: React.SyntheticEvent<HTMLFormElement>) {
    if (!Object.keys(errors).length) return;
    const encore = valider(lire(ev.currentTarget));
    const reste = Object.fromEntries(Object.entries(errors).filter(([k]) => k in encore).map(([k]) => [k, encore[k as Field]])) as Partial<Record<Field, string>>;
    if (Object.keys(reste).length !== Object.keys(errors).length || Object.entries(reste).some(([k, v]) => errors[k as Field] !== v)) setErrors(reste);
  }

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (state === "sending") return;
    /* Envoi natif déjà parti avant l'hydratation (marque posée par le script du formulaire) : jamais un second envoi
       pendant que la page attend la réponse (revue rev29). */
    if (ev.currentTarget.dataset.envoye) { natifRef.current = true; setState("sending"); return; }
    const f = ev.currentTarget;
    const v = (n: string) => ((f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "").trim();
    const donnees = lire(f);
    const err = valider(donnees);
    setErrors(err);
    if (Object.keys(err).length) {
      requestAnimationFrame(() => (f.querySelector("[aria-invalid='true']") as HTMLElement | null)?.focus());
      return;
    }
    /* Estimation jointe seulement si : transfert encore le même en stockage, non expiré, case présente et cochée.
       Vérifié au clic et de nouveau juste avant l'envoi (revues du 23.12). */
    const t = prefill.estimation && prefill.exp ? { estimation: prefill.estimation, exp: prefill.exp } : null;
    const joignable = () => !!t && t.exp > Date.now() && memeTransfert(t) && !!(f.elements.namedItem("_joindre") as HTMLInputElement | null)?.checked;
    if (t && t.exp <= Date.now()) { effacerTransfert(t); setExpiree(prefill.outil ?? null); setPrefill((x) => ({ ...x, estimation: undefined, exp: undefined })); }
    if (exigeRef.current) { exigeRef.current = false; setEstimPartie(true); return; }
    const joindre = joignable();
    /* Case cochée mais estimation devenue indisponible (stockage vidé, expirée) : rien n'est envoyé sans elle à l'insu du
       visiteur (revue codex du 24.12) ; message, et la case se décoche pour un envoi sans estimation en connaissance de cause. */
    const caseJoindre = f.elements.namedItem("_joindre") as HTMLInputElement | null;
    if (caseJoindre?.checked && !joindre) { caseJoindre.checked = false; setEstimPartie(true); setPrefill((x) => ({ ...x, estimation: undefined, exp: undefined })); return; }
    setEstimPartie(false);
    /* Pot de miel rempli (robot probable, ou remplissage automatique) : rien n'est transmis ni mesuré, et la
       confirmation n'est jamais affichée sans réponse 2xx du point d'envoi (passe 11) : message d'erreur avec
       l'adresse e-mail, saisies et estimation conservées. Le champ est vidé : un visiteur réel peut renvoyer.
       Envoi plus rapide que MIN_MS (saisie automatique) : l'envoi attend la fin du délai au lieu d'être écarté. */
    if (v("_honeypot")) { const hp = f.elements.namedItem("_honeypot") as HTMLInputElement | null; if (hp) hp.value = ""; setState("error"); return; }
    setState("sending");
    const reste = MIN_MS - (Date.now() - t0.current);
    if (reste > 0) await new Promise((r) => setTimeout(r, reste));
    /* Relecture juste avant l'envoi : consentement retiré ou champ modifié pendant l'attente → rien n'est envoyé. */
    const relu = lire(f);
    /* L'estimation n'entre pas dans la comparaison : expirée, retirée ou décochée pendant l'attente, la demande part sans elle. */
    if (joindre && !joignable()) { exigeRef.current = false; setEstimPartie(true); setPrefill((x) => ({ ...x, estimation: undefined, exp: undefined })); setState("idle"); return; }
    if (JSON.stringify(relu) !== JSON.stringify(donnees) || relu.consentement !== "oui") {
      setErrors(valider(relu));
      setState("idle");
      return;
    }
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    try {
      if (!FORM_ID) throw new Error("NEXT_PUBLIC_FORMSPARK_FORM_ID absent");
      const res = await fetch(`https://submit-form.com/${encodeURIComponent(FORM_ID)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        // Résumé de l'outil : transmis seulement si le visiteur a coché « joindre mon estimation ».
        /* Validité recalculée juste avant l'envoi : une estimation expirée pendant l'attente n'est jamais transmise. */
        body: JSON.stringify(chargeUtile(donnees, prefill.outil ?? "", joindre ? t!.estimation : "")),
        signal: ctl.signal,
        redirect: "error", // redirection refusée (revue rev26, I6)
      });
      /* Confirmation sur réponse 2xx seulement (res.ok) ; redirection opaque ou autre statut : erreur. */
      /* Succès seulement sur une réponse directe 2xx en JSON du point d'envoi : statut, redirection ou page HTML → erreur. */
      if (!res.ok || res.redirected || res.type === "opaqueredirect" || !(res.headers.get("content-type") ?? "").includes("json")) throw new Error(String(res.status));
      // Une page tronquée peut également porter l’en-tête JSON.
      const recu: unknown = await res.json();
      if (!recu || typeof recu !== "object" || Array.isArray(recu)) throw new Error("Réponse invalide");
      if (t) effacerTransfert(t);
      oublierHistorique();
      setState("ok");
    } catch {
      setState("error");
      track("form_submit_error", { form_id: "contact" });
      return;
    } finally {
      clearTimeout(timer);
    }
    // Une défaillance de la mesure ne remet pas en cause l’envoi confirmé.
    trackLeadOnce(sid.current, { form_id: "contact" });
  }

  if (state === "ok") {
    return (
      <div className="form-status" role="status" tabIndex={-1} ref={okRef}>
        <h2>{l.okTitle}</h2>
        <p style={{ margin: 0 }}>{l.okText}</p>
      </div>
    );
  }
  const a = (n: Field) => (errors[n] ? { "aria-invalid": true as const, "aria-describedby": `${n}-err` } : {});
  const errP = (n: Field) => (errors[n] ? <p className="err" id={`${n}-err`}>{errors[n]}</p> : null);
  const fld = (n: Field) => (errors[n] ? { "data-error": "" } : {});
  const fige = state === "sending"; // champs figés pendant l'attente et l'envoi
  return (
    <form ref={formRef} className="form form-sheet ph-no-capture" method="post" action={FORM_ID ? `https://submit-form.com/${encodeURIComponent(FORM_ID)}` : undefined} noValidate={hydrate} onSubmit={onSubmit} onChange={revalider} onBlur={revalider} aria-describedby="form-notice">
      {Object.keys(errors).length > 0 && <p className="form-error full" role="alert" ref={sumRef}>{l.errSummary}</p>}
      <div className="field" {...fld("name")}>
        <label htmlFor="f-name">{l.name}</label>
        <input id="f-name" name={NOMS.nom} readOnly={fige} autoComplete="name" required minLength={2} {...a("name")} />
        {errP("name")}
      </div>
      <div className="field" {...fld("email")}>
        <label htmlFor="f-email">{l.email}</label>
        <input id="f-email" name={NOMS.email} readOnly={fige} type="email" autoComplete="email" inputMode="email" pattern={EMAIL_PATTERN} required {...a("email")} />
        {errP("email")}
      </div>
      <div className="field full" {...fld("need")}>
        <label htmlFor="f-need">{l.need}</label>
        <select id="f-need" name={NOMS.prestation} disabled={fige} aria-describedby={errors.need ? "need-err" : undefined} defaultValue="" onChange={(e) => setNeed(e.target.value)} required {...a("need")}>
          <option value="" disabled>{l.choose}</option>
          {needs.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}
        </select>
        {errP("need")}
        {/* Rappel du prix publié de la prestation affichée, sinon lien vers la grille (score7, fable). */}
        <p className="hint small contact-prix" id="f-need-prix" aria-live="polite">{prixChoisi ? `${prixChoisi} ` : ""}<a href={tarifs.href}>{tarifs.label}</a></p>
      </div>
      <div className="field full" {...fld("message")}>
        <label htmlFor="f-message">{l.message}</label>
        <p className="hint small" id="f-message-hint" style={{ margin: "4px 0 8px", color: "var(--ink-2)" }} aria-live="polite">{aide}</p>
        <textarea id="f-message" name={NOMS.message} readOnly={fige} required minLength={5} maxLength={2000} aria-describedby={errors.message ? "message-err f-message-hint" : "f-message-hint"} {...(errors.message ? { "aria-invalid": true } : {})} />
        {errP("message")}
      </div>
      {/* Société et téléphone regroupés sous un volet fermé (passe 10, défaut O) : les champs restent dans le formulaire,
          envoyés vides s'ils ne sont pas remplis, dans le même ordre. */}
      {/* Ouvert dans le HTML : sans JavaScript, société et téléphone restent visibles (revue rev28). Avec JavaScript, le
          script qui suit le referme avant le premier affichage ; après l'hydratation, l'état suit le visiteur. */}
      <details className="field full form-plus" open={!hydrate || plusOuvert} onToggle={(e) => setPlusOuvert(e.currentTarget.open)}>
        <summary>{l.more}{!hydrate && <span className="form-plus-css"> ({l.optionalFilled})</span>}{remplis.length > 0 && <span className="form-plus-envoi"> ({remplir(remplis.length > 1 ? l.optionalN : l.optional1, { n: String(remplis.length) })})</span>}</summary>
        <div className="form-plus-champs">
          <div className="field">
            <label htmlFor="f-company">{l.company} <span className="hint">{l.optional}</span></label>
            <input id="f-company" placeholder=" " name={NOMS.societe} readOnly={fige} autoComplete="organization" onInput={(e) => setSociete(e.currentTarget.value)} />
          </div>
          <div className="field">
            <label htmlFor="f-phone">{l.phone} <span className="hint">{l.optional}</span></label>
            <input id="f-phone" placeholder=" " name={NOMS.telephone} readOnly={fige} type="tel" autoComplete="tel" onInput={(e) => setTelephone(e.currentTarget.value)} />
          </div>
        </div>
      </details>
      {!hydrate && <script dangerouslySetInnerHTML={{ __html: 'document.currentScript.previousElementSibling.open=false' }} />}
      {/* Sans JavaScript, volet refermé sur des champs remplis : annonce en CSS seul (revue rev29). */}
      {!hydrate && <style>{".form-plus-css{display:none}.form:not([novalidate]) .form-plus:not([open]):has(input:not(:placeholder-shown)) .form-plus-css{display:inline}"}</style>}
      {/* Région annoncée présente dès le montage, remplie à l'expiration (revue du 23.12). */}
      <div className="estim-statut" role="status">
        {estimPartie && !prefill.estimation && <p className="hint small estim-partie">{l.estimGone}</p>}
        {!prefill.estimation && !expiree && perdu && (OUTILS as readonly string[]).includes(perdu) && (
          <p className="hint small estim-perdue">{l.lost} <a href={recalcul(perdu)}>{l.recalc}</a></p>
        )}
        {!prefill.estimation && expiree && (OUTILS as readonly string[]).includes(expiree) && (
          <p className="hint small">{l.expired} <a href={recalcul(expiree)}>{l.recalc}</a></p>
        )}
      </div>
      {prefill.estimation && (
        <div className="field full">
          {/* Résumé de l'outil, tel que saisi, valeurs d'exemple marquées : jamais un choix de prestation (passe 11). */}
          <p className="hint small" id="f-estim" style={{ margin: "0 0 6px", color: "var(--ink-2)" }}>{l.prefill} {prefill.estimation}</p>
          <label className="check" htmlFor="f-joindre" style={{ fontWeight: 400 }}>
            <input id="f-joindre" name="_joindre" type="checkbox" disabled={fige} aria-describedby="f-estim" />
            <span>{l.attach}</span>
          </label>
          <button type="button" className="estim-retirer" disabled={fige} onClick={() => { if (prefill.estimation && prefill.exp) effacerTransfert({ estimation: prefill.estimation, exp: prefill.exp }); oublierHistorique(); oublier(); document.getElementById("f-message")?.focus(); }}>{l.remove}</button>
        </div>
      )}
      <div className="hp" aria-hidden="true">
        <label htmlFor="f-hp">{l.honeypot}</label>
        <input id="f-hp" name="_honeypot" tabIndex={-1} autoComplete="off" />
      </div>
      {/* Ordre d'envoi : Outil (si rempli), Langue, Page avant Consentement et Version consentement. */}
      {prefill.outil && <input type="hidden" name={NOMS.outil} value={prefill.outil} />}
      <input type="hidden" name={NOMS.langue} value={locale} />
      <input type="hidden" name={NOMS.page} value={pagePath} />
      <div className="field full" {...fld("consent")}>
        <label className="check" htmlFor="f-consent" style={{ fontWeight: 400 }}>
          <input id="f-consent" name={NOMS.consentement} value="oui" type="checkbox" disabled={fige} required {...a("consent")} />
          <span>{l.consent} <a href={privacyHref}>{l.consentLink}</a>.</span>
        </label>
        {errP("consent")}
      </div>
      <input type="hidden" name={NOMS.consentement_version} value={consentVersion} />
      <input type="hidden" name="_email.subject" value={OBJET} />
      <p className="legal full" id="form-notice">{l.notice}</p>
      {state === "error" && <p className="form-error full" role="alert" ref={erreurEnvoi} tabIndex={-1}>{l.errSend}</p>}
      {remplis.length > 0 && !plusOuvert && (
        <p className="hint small full form-plus-recap">{l.optionalAlso} {remplis.map(([k, v]) => `${k} : ${v.trim()}`).join(" ; ")}</p>
      )}
      {/* Un seul bouton, actif dès le HTML (score6, fable n° 1 ; revue rev28, I2) : avant l'hydratation ou si les scripts
          échouent, envoi natif vers le même point d'envoi, avec la validation du navigateur, sans perte ; ensuite
          React l'intercepte. Aucun rejeu, aucun état bloqué sur « chargement ». */}
      <button className="btn full" type="submit" disabled={state === "sending"}>{state === "sending" ? l.sending : l.submit}</button>
      {/* Avant l'hydratation : un envoi natif marque le formulaire et un second envoi est bloqué ; après l'hydratation
          (novalidate posé), React traite l'envoi et la marque n'est plus posée (revue rev29, double envoi). La marque
          tombe au retour depuis le cache de navigation ou 10 s après un envoi natif interrompu : le bouton revient
          (revue rev30, jamais bloqué sur « Envoi… »). */}
      {!hydrate && <script dangerouslySetInnerHTML={{ __html: '(function(f){function libre(){if(!f.dataset.envoye)return;delete f.dataset.envoye;f.dispatchEvent(new Event("justeo-envoi-libre"))}f.addEventListener("submit",function(e){if(f.noValidate)return;if(f.dataset.envoye){e.preventDefault();return}f.dataset.envoye="1";setTimeout(libre,10000)});addEventListener("pageshow",function(e){if(e.persisted)libre()})})(document.currentScript.closest("form"))' }} />}
    </form>
  );
}
