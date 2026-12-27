"use client";
/* Estimateur d'honoraires (client) : uniquement les prix publiés (src/data/tarifs.json), HT, le reste « sur devis ».
   Pour un particulier, les montants TTC sont affichés à côté (OIP, art. 13 al. 1). */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { champsParDefaut, supplementsDansTotal, ECRITURES_REFERENCE_AN, estimerHonoraires, origineEstimation, FREQUENCES_TVA, frequenceForfait, resumeHonoraires, sommeTtc, SERVICES_PAR_ENTITE, type Entite, type FrequenceTva, type MethodeTva, type Periode, type Poste, type Service, type Somme, type ValeursDefaut } from "@/lib/outils/honoraires";
import { TVA, ttc } from "@/lib/tarifs";
import { PRIX_COMPTE_N, PRIX_TRANCHE_N, TRANCHE_ECRITURES } from "@/lib/tarifs-limites";
import { EXEMPLE_ACCUEIL } from "@/lib/prix";
import { FONDATEURS_MAX } from "@/lib/tarifs";
import { lienContact, effacerTransfert, RESUME_MAX } from "@/lib/outils/contact";
import { formatChf, formatChfExact, lireEntier, lireNombre } from "@/lib/outils/format";
import { mesurer } from "@/lib/outils/mesure";
import { remplir, type OutilsMessages } from "@/lib/outils/messages";
import type { Locale } from "@/lib/site";
import { Copier, LienOffre, MarqueDefaut, Mini, useCarte, useOrigine, usePret } from "./resume";
import { formaterSaisie } from "./saisie";

/* tarifs : URL de la page tarifs (lien « Consulter les tarifs et conditions », revue Codex n° 16). */
/* restrictions : conditions des forfaits tirées de lib/jsonld-pages.ts, mêmes textes que la grille, l'Offer JSON-LD et llms.txt. */
/* reviewLabel : ancien titre de l'aperçu, remplacé par commun.apercuResume ; gardé pour la page. */
type Props = { reviewLabel?: string; locale: Locale; m: Pick<OutilsMessages, "commun" | "honoraires">; contact: string | null; tarifs: string; restrictions?: readonly string[] };

const ENTITES: Entite[] = ["sarl", "sa", "ri", "particulier"];
const TVAS: MethodeTva[] = ["aPreciser", "non", "inconnue", "effective", "tdfn"];

export function EstimationHonoraires({ locale, m, contact, tarifs, restrictions = [] }: Props) {
  const h = m.honoraires, k = m.commun;
  const id = useId();
  const pret = usePret();
  const [entite, setEntite] = useState<Entite>("sarl");
  const [pieces, setPieces] = useState(String(EXEMPLE_ACCUEIL.pieces));
  const [salaries, setSalaries] = useState(String(EXEMPLE_ACCUEIL.salaries));
  const [source, setSource] = useState("0");
  const [comptes, setComptes] = useState("1");
  const [cartes, setCartes] = useState("0");
  const [horsCadre, setHorsCadre] = useState(false);
  const [cantons, setCantons] = useState(false);
  const [sourceCantons, setSourceCantons] = useState(false);
  const [devise, setDevise] = useState(false);

  /* Méthode TVA « Je ne sais pas » par défaut : jamais présentée comme la réponse du visiteur (revue du 23.12). */
  const [tva, setTva] = useState<MethodeTva>("aPreciser");
  const [services, setServices] = useState<Service[]>(["comptabilite"]);
  /* Fréquence des décomptes TVA (passe 10, défaut A) : « Je ne sais pas » par défaut, jamais chiffrée. */
  const [freq, setFreq] = useState<FrequenceTva>("inconnue");
  /* Prestation de la page d'origine (paramètre « prestation » du lien), reprise telle quelle au formulaire (passe 11). */
  const pageOrigine = useOrigine();
  /* Valeurs par défaut selon la page d'origine : une saisie égale à sa valeur par défaut porte la mention « valeur par
     défaut », fonction de la seule valeur actuelle (règle 10 ter, 24.12). */
  const defauts: ValeursDefaut = useMemo(() => ({
    entite: pageOrigine === "independants" ? "ri" : pageOrigine === "impots-particuliers" ? "particulier" : "sarl",
    pieces: EXEMPLE_ACCUEIL.pieces, salaries: EXEMPLE_ACCUEIL.salaries, salariesSource: 0, comptes: 1, cartes: 0,
    tva: pageOrigine === "exemple" ? EXEMPLE_ACCUEIL.tva : "aPreciser",
    frequenceTva: pageOrigine === "exemple" ? EXEMPLE_ACCUEIL.frequenceTva ?? "inconnue" : "inconnue",
  }), [pageOrigine]);

  /* Prestation d'origine (page Odoo, Gestion…) gardée jusqu'au formulaire quand elle n'a pas de case propre (revue du 23.12). */
  const [origine, setOrigine] = useState<string | undefined>();
  useEffect(() => {
    const p = new URLSearchParams(location.search).get("prestation");
    if (p === "odoo") setOrigine("odoo");
    switch (p) {
      case "salaires": setServices(["salaires"]); break;
      case "tva": setServices(["comptabilite", "tva"]); break;
      /* Domiciliation : comptabilité ou salaires au choix, aucune des deux imposée (passe 10, défaut L). */
      case "domiciliation": setServices(["domiciliation"]); break;
      case "fiscalite-entreprises": setServices(["fiscalite"]); break;
      case "independants": setEntite("ri"); break;
      case "gestion-societe": setServices(["gestion"]); break;
      case "impots-particuliers": setEntite("particulier"); setServices(["impotsParticuliers"]); break;
      case "exemple": setOrigine("exemple"); setServices([...EXEMPLE_ACCUEIL.services]); setTva(EXEMPLE_ACCUEIL.tva); setFreq(EXEMPLE_ACCUEIL.frequenceTva ?? "inconnue"); break;
    }
  }, []);

  const permis = SERVICES_PAR_ENTITE[entite];
  const choisis = useMemo(() => services.filter((s) => SERVICES_PAR_ENTITE[entite].includes(s)), [services, entite]);
  /* Page d'origine transmise au formulaire seulement si l'estimation la contient encore (origineEstimation, testée). */
  const origineContact = useMemo(() => origineEstimation(pageOrigine, entite, choisis), [pageOrigine, entite, choisis]);
  /* Comptabilité cochée d'office depuis la page TVA : dite « suggérée » tant que la TVA reste demandée (sans bouton). */
  const suggerees: Service[] = pageOrigine === "tva" && choisis.includes("tva") && choisis.includes("comptabilite") ? ["comptabilite"] : [];
  const compta = choisis.includes("comptabilite"), paie = choisis.includes("salaires");
  const nPieces = compta ? lireEntier(pieces, 1_000_000) : 0;
  const nSalaries = paie ? lireEntier(salaries, 10_000) : 0;
  /* Champ vide = non renseigné, jamais un 0 confirmé (revue du 23.12, constat 3) : signalé, sans montant. */
  /* Vide ou sans chiffre (séparateur seul, « ’ ») : lireNombre ne lit rien (revue Codex du 23.12). */
  const vides = new Set([paie && lireNombre(source) === null && "source", compta && entite !== "particulier" && lireNombre(cartes) === null && "cartes"].filter((x): x is string => !!x));
  const nSource = paie ? lireEntier(source, 10_000) : 0;
  const nComptes = compta ? lireEntier(comptes, 1_000) : 1;
  const nCartes = compta ? lireEntier(cartes, 1_000) : 0;
  const entreprise = entite !== "particulier";
  /* Salariés à la source plus nombreux que les salariés : incohérence signalée, jamais corrigée en silence (revue Codex n° 20). */
  const sourceIncoherente = !Number.isNaN(nSource) && !Number.isNaN(nSalaries) && nSource > nSalaries;
  /* Salaires cochés sans salarié : demandé explicitement plutôt qu'un résultat « sur devis » (revue du 23.12). */
  const sansSalarie = paie && nSalaries === 0;
  /* Comptabilité cochée sans volume : demandé explicitement, jamais estimé pour zéro écriture (revue du 23.12). */
  const sansPieces = compta && entite !== "particulier" && nPieces === 0;
  const sansCompte = compta && entite !== "particulier" && nComptes === 0;
  const invalides = new Set((entreprise ? [(Number.isNaN(nPieces) || sansPieces) && "pieces", (Number.isNaN(nComptes) || sansCompte) && "comptes", Number.isNaN(nCartes) && "cartes", (Number.isNaN(nSalaries) || sansSalarie) && "salaries", (Number.isNaN(nSource) || sourceIncoherente) && "source", ...vides] : []).filter((x): x is string => !!x));
  /* Fréquence TVA : demandée seulement pour un assujetti à méthode connue ; masquée (« Non », « Je ne sais pas »), elle
     ne passe ni au résumé ni aux hypothèses à confirmer (revue Codex de la passe 10, n° 2). */
  const freqVisible = tva !== "non" && tva !== "aPreciser";
  const suggereeCompta = suggerees.length > 0;
  const saisie = useMemo(() => {
    const base = { entite, pieces: nPieces, salaries: nSalaries, salariesSource: nSource, tva, frequenceTva: freqVisible ? freq : undefined, suggerees: suggereeCompta ? ["comptabilite" as const] : [], services: choisis, comptes: nComptes, cartes: nCartes, creationHorsCadre: horsCadre, plusieursCantons: cantons,
      sourceCantons: sourceCantons && nSource > 0, devise: compta && devise, odoo: origine === "odoo" };
    return { ...base, parDefaut: champsParDefaut(base, defauts) };
  }, [entite, nPieces, nSalaries, nSource, tva, freq, suggereeCompta, choisis, nComptes, nCartes, horsCadre, cantons, sourceCantons, devise, compta, freqVisible, origine, defauts]);
  /* Source unique des mentions « valeur par défaut », de « Exemple de calcul » et du total compact mobile (C5). */
  const def = new Set<string>(saisie.parDefaut);

  const r = useMemo(() => estimerHonoraires(saisie), [saisie]);
  const touche = useRef(false), envoye = useRef(false);
  useEffect(() => {
    if (!touche.current || envoye.current) return;
    const t0 = setTimeout(() => { envoye.current = true; mesurer("estimation-honoraires", "calcul"); }, 1500);
    return () => clearTimeout(t0);
  }, [r]);
  const maj = <T,>(set: (v: T) => void) => (v: T) => { touche.current = true; set(v); };
  /* « Exemple de calcul » tant qu'un champ utilisé par le calcul est à sa valeur par défaut, forme juridique comprise. */
  const exemple = def.size > 0;

  const chf = (n: number) => formatChf(locale, n);
  /* Suppléments publiés comptés dans le total, dits comme sur la grille : montants lus dans tarifs.json, jamais dans les textes. */
  const noteVolume = remplir(h.noteVolume, { ecritures: String(ECRITURES_REFERENCE_AN), prixTranche: chf(PRIX_TRANCHE_N), tranche: TRANCHE_ECRITURES, prixCompte: chf(PRIX_COMPTE_N) });
  /* Comptes et cartes en plus : dits comptés dans le total seulement quand la comptabilité est chiffrée (rev30). */
  const suppCompte = supplementsDansTotal(r) ? h.supplementDansTotal : h.supplementHorsTotal;
  const montant = (min: number, max: number | null, f: (n: number) => string = chf) =>
    max === null ? remplir(k.des, { montant: f(min) }) : min === max ? f(min) : remplir(k.fourchette, { min: f(min), max: f(max) });
  const exact = (n: number) => formatChfExact(locale, n);
  const nomPoste = (p: Poste) => (p === "ouverture" || p === "impotSource" || p === "supplementEcritures" || p === "supplementComptes" ? h.postes[p] : p === "fiscalite" && entite === "ri" ? h.fiscaliteRi : h.servicesListe[p]);
  /* Résultat : « Non » + décomptes TVA = immatriculation à examiner, nommée comme telle (revue du 23.12). */
  const nomRes = (p: Poste) => (p === "tva" && tva === "non" ? h.tvaImmatriculation : nomPoste(p));
  /* Budgets (revues Codex it. 1 n° 13, it. 2 n° 4) : première année = 12 forfaits mensuels + forfaits annuels + honoraires
     uniques ; années suivantes = la même chose sans les honoraires uniques. Une somme ouverte (« dès ») rend le total ouvert. */
  const additionner = (xs: (Somme | null)[]): Somme | null => {
    const p = xs.filter((x): x is Somme => !!x);
    return p.length ? { min: p.reduce((a, x) => a + x.min, 0), max: p.some((x) => x.max === null) ? null : p.reduce((a, x) => a + (x.max ?? 0), 0) } : null;
  };
  const recurrent = additionner([r.mensuel && { min: r.mensuel.min * 12, max: r.mensuel.max === null ? null : r.mensuel.max * 12 }, r.annuel]);
  const total = additionner([recurrent, r.unique]);
  const ttcSi = (s: Somme) => (r.ttc ? ` (${montant(sommeTtc(s).min, sommeTtc(s).max, exact)} ${h.colTtc})` : "");
  const scope = [h.entites[entite], ...r.lignes.filter((l) => l.service !== "ouverture").map((l) =>
    l.service === "salaires" ? nomPoste(l.service) + " × " + nSalaries :
    l.service === "impotSource" ? nomPoste(l.service) + " × " + nSource : nomPoste(l.service)
  )].join(" · ");
  const lignesUniques = r.lignes.filter((l) => l.periodicite === "unique");
  const libelleTotal = recurrent && r.unique ? h.premiereAnnee : recurrent ? h.budgetAnnuel : h.budgetUnique;
  const periode = (p: Periode) => (p === "mensuelle" ? h.periodeMensuelle : p === "annuelle" ? h.periodeAnnuelle : h.periodeUnique);
  const deuxPoints = locale === "fr" ? "\u00a0: " : ": ";
  const okResultat = invalides.size === 0 && choisis.length > 0;
  const tvaHypothese = def.has("tva") || def.has("frequence");
  const afficherTotal = r.lignes.some((l) => l.service !== "ouverture");
  const unite = <p className="outil-unite">{r.ttc ? h.montantsHtTtc : h.montantsHt}</p>;
  /* Prestations exclues d'une estimation partielle, nommées dans le résultat et dans la barre mobile (revue du 23.12). */
  const exclus = [...[...r.surDevis, ...r.horaire, ...r.nonProposees].map(nomRes), ...(r.sourceCantons ? [h.sourceCantonsDevis] : [])].join(", ");
  const complet = !r.surDevis.length && !r.horaire.length && !r.nonProposees.length && !r.sourceCantons;
  const sousTotal = okResultat && afficherTotal && total && !complet ? total : null;
  const totalMobile = okResultat && complet ? total : null;
  /* Saisie incomplète : une prestation cochée attend encore son chiffre, rien n'est « non proposé » (passe 10, n° 3). */
  const nonProposees = invalides.size ? [] : r.nonProposees;
  /* Domiciliation seule (non proposée) : pas de demande ordinaire, l'ajout de la comptabilité est proposé (constat 5). */
  const seulNonPropose = r.nonProposees.length > 0 && choisis.every((c) => r.nonProposees.includes(c));
  const resume = okResultat ? (exemple ? `${h.exempleCalcul} · ` : "") + resumeHonoraires(saisie, r, h, montant, RESUME_MAX - h.exempleCalcul.length - 3) : "";
  /* Libellés du montant, ensemble quand ils s'appliquent tous : exemple, estimation indicative, puis partielle (rev29). */
  const qualifs = `${exemple ? h.exempleCalcul + " · " : ""}${r.indicatif ? h.volumeDepasse + " · " : ""}`;
  const sansTotal = invalides.size ? k.champInvalide : !choisis.length ? h.aucunService
    : r.nonProposees.length ? h.nonProposeesTitre : !r.surDevis.length && r.horaire.length ? h.horaireTitre : k.surDevis;
  /* Bureau : carte entière collante quand elle tient dans la fenêtre ; sinon seul le bloc montant colle et le cadre
     visible s'arrête avec le contenu (useCarte). */
  const [carte, tient] = useCarte();
  const champ = (nom: "pieces" | "salaries" | "source" | "comptes" | "cartes", label: string, valeur: string, set: (v: string) => void, aide?: string) => (
    <div className="outil-champ">
      <label htmlFor={`${id}-${nom}`}>{label}<MarqueDefaut k={k} actif={def.has(nom)} /></label>
      <input id={`${id}-${nom}`} type="text" inputMode="numeric" autoComplete="off" value={valeur} onChange={(e) => maj(set)(e.target.value)}
        onBlur={(e) => set(formaterSaisie(e.target.value))}
        aria-invalid={invalides.has(nom) || undefined} aria-describedby={[invalides.has(nom) && `${id}-${nom}-err`, aide && `${id}-${nom}-aide`].filter(Boolean).join(" ") || undefined} />
      {invalides.has(nom) && <p className="outil-erreur" id={`${id}-${nom}-err`}>{vides.has(nom) ? h.nombreRequis : nom === "salaries" && sansSalarie ? h.salariesMin : nom === "pieces" && sansPieces ? h.piecesMin : nom === "comptes" && sansCompte ? h.comptesMin : nom === "source" && sourceIncoherente ? remplir(h.sourceMax, { n: String(nSalaries) }) : k.champInvalide}</p>}
      {aide && <p className="outil-aide" id={`${id}-${nom}-aide`}>{aide}</p>}
    </div>
  );
  const basculer = (s: Service) => {
    maj(setServices)(services.includes(s) ? services.filter((x) => x !== s) : [...services, s]);
  };

  return (
    <div className="outil outil--deux outil--collant">
      <form className="outil-form" onSubmit={(e) => e.preventDefault()} aria-labelledby={`${id}-titre`}>
        <fieldset className="outil-fs" disabled={!pret}>
        {/* Mobile et tablette : total compact collé sous l'en-tête tant que le formulaire est à l'écran (revue Codex it. 2
            n° 14). Lien ordinaire vers le résultat, nom accessible explicite (revue du diff it. 2, n° 5). L'action flottante
            du site (chrome.tsx) est masquée quand un formulaire est à l'écran : pas de double barre. */}
        {/* Estimation partielle : sous-total chiffré, affiché et annoncé avec la mention de l'exclusion (constat 8). */}
        <Mini cible={`${id}-res`} titre={totalMobile ? `${qualifs}${libelleTotal} ${k.ht}` : sousTotal ? `${qualifs}${h.partielTitre} · ${remplir(h.partielSans, { liste: exclus })} · ${libelleTotal} ${k.ht}` : sansTotal}
          montant={totalMobile ? montant(totalMobile.min, totalMobile.max) : sousTotal ? montant(sousTotal.min, sousTotal.max) : undefined} voir={k.resultat} />
        <h2 id={`${id}-titre`}>{h.titreForm}</h2>
        <fieldset className="outil-choix">
          <legend>{k.status}</legend>
          {ENTITES.map((x) => (
            <label key={x}><input type="radio" name={`${id}-entite`} value={x} checked={entite === x} onChange={() => { maj(setEntite)(x); if (x === "particulier" && !services.includes("impotsParticuliers")) setServices([...services, "impotsParticuliers"]); }} /> <span>{h.entites[x]}<MarqueDefaut k={k} actif={entite === x && def.has("entite")} /></span></label>
          ))}
        </fieldset>
        {/* Toutes les prestations d'abord, puis les précisions de chaque prestation cochée, dans le même ordre (passe 10,
            défaut G : sur mobile, les autres prestations n'arrivent plus après les champs de la comptabilité). */}
        <fieldset className="outil-choix">
          <legend>{h.services}</legend>
          {permis.map((s) => (
            <div key={s} className="outil-prestation">
              <label><input type="checkbox" name={`${id}-services`} value={s} checked={choisis.includes(s)} onChange={() => basculer(s)} /> <span>{nomPoste(s)}{suggerees.includes(s) ? h.resumeSuggeree : ""}</span></label>
              {suggerees.includes(s) && <p className="outil-aide">{h.suggereeNote}</p>}
            </div>
          ))}
        </fieldset>
        {compta && <fieldset className="outil-precisions">
          <legend>{nomPoste("comptabilite")}</legend>
          {champ("pieces", h.pieces, pieces, setPieces, remplir(h.piecesAide, { an: String(ECRITURES_REFERENCE_AN), mois: String(ECRITURES_REFERENCE_AN / 12) }))}
          {entite !== "particulier" && champ("comptes", h.comptes, comptes, setComptes, `${remplir(h.comptesAide, { prix: chf(PRIX_COMPTE_N) })} ${suppCompte}`)}
          {entite !== "particulier" && champ("cartes", h.cartes, cartes, setCartes, `${remplir(h.cartesAide, { prix: chf(PRIX_COMPTE_N) })} ${suppCompte}`)}
          {entite !== "particulier" && <label className="outil-champ outil-case"><input type="checkbox" checked={devise} onChange={(e) => maj(setDevise)(e.target.checked)} /> <span>{h.devise}</span></label>}
          {origine === "odoo" && <p className="outil-aide">{h.odooVersion}</p>}
        </fieldset>}
        {paie && <fieldset className="outil-precisions">
          <legend>{nomPoste("salaires")}</legend>
          {champ("salaries", h.salaries, salaries, setSalaries, h.salairesAide)}
          {champ("source", k.withholding, source, setSource)}
          {nSource > 0 && <div className="outil-champ">
            <label className="outil-case"><input type="checkbox" checked={sourceCantons} onChange={(e) => maj(setSourceCantons)(e.target.checked)} /> <span>{h.sourceCantons}</span></label>
            <p className="outil-aide">{h.sourceCantonsAide}</p>
          </div>}
        </fieldset>}
        {choisis.includes("tva") && (
          <fieldset className="outil-precisions">
            <legend>{nomPoste("tva")}</legend>
            <fieldset className="outil-choix">
              <legend>{h.tva}</legend>
              {TVAS.map((x) => (
                <label key={x}><input type="radio" name={`${id}-tva`} value={x} checked={tva === x} onChange={() => maj(setTva)(x)} /> <span>{h.tvas[x]}<MarqueDefaut k={k} actif={tva === x && def.has("tva")} /></span></label>
              ))}
              {/* « Non » avec décomptes TVA : besoin réel = immatriculation au tarif horaire, ou retrait (revue du 24.12). */}
              {tva === "non" && <p className="outil-aide">{h.tvaNonNote} <button type="button" className="outil-lien-bouton" onClick={() => basculer("tva")}>{h.retirerTva}</button></p>}
            </fieldset>
            {tva !== "non" && tva !== "aPreciser" && <fieldset className="outil-choix">
              <legend>{h.frequenceTva}</legend>
              {FREQUENCES_TVA.map((x) => (
                <label key={x}><input type="radio" name={`${id}-freq`} value={x} checked={freq === x} onChange={() => maj(setFreq)(x)} /> <span>{h.frequences[x]}<MarqueDefaut k={k} actif={freq === x && def.has("frequence")} /></span></label>
              ))}
              <p className="outil-aide">{freq !== "inconnue" && freq !== "mensuelle" && !frequenceForfait(tva, freq) ? h.frequenceIncompatible : h.frequenceAide}</p>
            </fieldset>}
          </fieldset>
        )}
        {choisis.includes("creation") && entite !== "ri" && <fieldset className="outil-precisions">
          <legend>{nomPoste("creation")}</legend>
          <p className="outil-aide">{remplir(h.creationCadre, { f: String(FONDATEURS_MAX), capital: entite === "sa" ? h.capitalSa : h.capitalSarl })}</p>
          <label className="outil-case"><input type="checkbox" checked={horsCadre} onChange={(e) => maj(setHorsCadre)(e.target.checked)} /> <span>{h.creationHors}<MarqueDefaut k={k} actif={def.has("cadre")} /></span></label>
        </fieldset>}
        {choisis.includes("fiscalite") && entite !== "ri" && <fieldset className="outil-precisions">
          <legend>{nomPoste("fiscalite")}</legend>
          <label className="outil-case"><input type="checkbox" checked={cantons} onChange={(e) => maj(setCantons)(e.target.checked)} /> <span>{h.plusieursCantons}<MarqueDefaut k={k} actif={def.has("cantons")} /></span></label>
          <p className="outil-aide">{h.cantonsAide}</p>
        </fieldset>}
        {choisis.includes("domiciliation") && entreprise && <fieldset className="outil-precisions">
          <legend>{nomPoste("domiciliation")}</legend>
          <p className="outil-aide">{h.domiciliationActivite}</p>
        </fieldset>}
        </fieldset>
      </form>

      {/* Bureau : seul le bloc montant et action reste collant pendant la saisie ; aperçu, ventilation et détails suivent
          le défilement de la page, sans zone de défilement interne (revue du 23.12, constat 8). */}
      <div className="outil-col">
        <section className={tient ? "outil-resultat outil-resultat--tient" : "outil-resultat"} id={`${id}-res`} aria-labelledby={`${id}-res-titre`} ref={carte}>
          <span id="resultat" className="ancre-resultat" aria-hidden="true" />
          <h2 id={`${id}-res-titre`}>{k.resultat}</h2>
          <div id={`${id}-resume`} className="outil-resume">
            {invalides.size > 0 ? (
              <p className="outil-vide">{k.champsInvalides}</p>
            ) : choisis.length === 0 ? (
              <p className="outil-vide">{h.aucunService}</p>
            ) : (
              <>
                <div className="outil-cle">
                {total && afficherTotal && (
                  <div className="outil-total">
                    {/* Estimation partielle : dite avant le montant, avec les prestations exclues (revue du 23.12). */}
                    {(r.surDevis.length > 0 || r.horaire.length > 0 || r.nonProposees.length > 0 || r.sourceCantons) && <p className="outil-partiel"><strong>{h.partielTitre}</strong> · {remplir(h.partielSans, { liste: exclus })}</p>}
                    {exemple && <p className="outil-exemple">{h.exempleCalcul}</p>}
                    <p className="outil-total-lib">{libelleTotal}{r.indicatif && <strong> · {h.volumeDepasse}</strong>}</p>
                    <p className="outil-total-val">{montant(total.min, total.max)}{recurrent && !r.unique ? ` ${k.parAn}` : ""}</p>
                    {r.ttc && <p className="outil-aide">{ttcSi(total).trim()}</p>}
                    {unite}
                    <p className="outil-aide">{scope}</p>
                    {/* Seule la réponse encore reprise de l'exemple est dite hypothèse : méthode, fréquence, ou les deux (revue Codex rev23, n° 6). */}
                    {tvaHypothese && <p className="outil-aide">{remplir(h.resumeTva, { methode: h.resumeTvas[tva] })}{def.has("tva") ? h.resumeDefaut : ""}{freqVisible ? `, ${h.resumeFrequences[freq]}${def.has("frequence") ? h.resumeDefaut : ""}` : ""}</p>}
                    {r.indicatif && <p className="outil-aide">{noteVolume}</p>}
                    {r.compteDevise && <p className="outil-aide"><strong>{h.comptesDepasse}</strong> · {h.comptesDepasseAide}</p>}
                  </div>
                )}
                {!afficherTotal && r.compteDevise && <p className="outil-aide"><strong>{h.comptesDepasse}</strong> · {h.comptesDepasseAide}</p>}
                {/* Prestation non proposée seule : la restriction avant l'action, avec le moyen de la lever (revue du 23.12). */}
                {!afficherTotal && nonProposees.length > 0 && <div className="outil-partiel">
                  <p style={{ margin: 0 }}><strong>{h.nonProposeesTitre}</strong>{deuxPoints}{r.nonProposees.map(nomRes).join(", ")}</p>
                  {!choisis.includes("comptabilite") && <button type="button" className="btn btn--sm btn--paper" onClick={() => basculer("comptabilite")}>{h.ajouterCompta}</button>}
                  {!choisis.includes("salaires") && permis.includes("salaires") && <button type="button" className="btn btn--sm btn--paper" onClick={() => basculer("salaires")}>{h.ajouterSalaires}</button>}
                </div>}
                {/* Synthèse courte juste avant l'action, dite au visiteur « votre estimation, hypothèses à confirmer » (règle 10 ter),
                    une seule fois ; page intacte : « Exemple de calcul » seul, sans ce libellé par-dessus (Fable score7). */}
                {contact && okResultat && !seulNonPropose && !exemple && (
                  <p className="outil-aide outil-recap">{remplir(h.synthese, { liste: choisis.map(nomRes).join(", ") })}</p>
                )}
                {/* Action de demande juste sous le montant, même bloc pour un résultat chiffré ou sur devis (revue du 23.12). */}
                {contact && okResultat && !seulNonPropose && (
                  <LienOffre k={k} contact={contact} outil="estimation-honoraires" origine={origineContact} resume={resume} note={k.ctaNote} />
                )}
                </div>
                {/* Aperçu du résumé transmis, dans le flux sous l'action (constat 8). */}
                {contact && okResultat && !seulNonPropose && (
                  <details className="outil-details outil-apercu">
                    <summary>{k.apercuResume}</summary>
                    <p>{resume}</p>
                  </details>
                )}
                {/* Seule l'ouverture serait chiffrée (comptabilité hors volume, prestations sur devis) : pas de synthèse
                    réduite à l'ouverture, le motif du devis est dit (revue du 23.12). */}
                {total && afficherTotal && (
                  <dl className="outil-synthese">
                    {recurrent && r.unique && <div><dt>{k.next}</dt><dd>{montant(recurrent.min, recurrent.max)}{ttcSi(recurrent)} {k.parAn}</dd></div>}
                    {r.mensuel && <div><dt>{h.mensuel}</dt><dd>{montant(r.mensuel.min, r.mensuel.max)}{ttcSi(r.mensuel)} {k.parMois}</dd></div>}
                    {r.annuel && <div><dt>{h.annuel}</dt><dd>{montant(r.annuel.min, r.annuel.max)}{ttcSi(r.annuel)} {k.parAn}</dd></div>}
                    {lignesUniques.map((l) => <div key={l.service}><dt>{l.service === "ouverture" ? h.ouvertureUneFois : nomPoste(l.service)}</dt><dd>{montant(l.min, l.max)}{ttcSi(l)}</dd></div>)}
                  </dl>
                )}
                {/* Domiciliation facturée par année civile entamée (tarifs.json, conditions) : hypothèse dite, sans champ de plus. */}
                {r.lignes.some((l) => l.service === "domiciliation") && <p className="outil-aide">{h.noteDomiciliation}</p>}
                {afficherTotal && r.nonProposees.length > 0 && <p className="outil-aide"><strong>{h.nonProposeesTitre}</strong>{deuxPoints}{r.nonProposees.map(nomRes).join(", ")}</p>}
                {r.surDevis.length > 0 && <p className="outil-aide"><strong>{h.surDevisTitre}</strong>{deuxPoints}{r.surDevis.map(nomRes).join(", ")}</p>}
                {r.horaire.length > 0 && <p className="outil-aide"><strong>{h.horaireTitre}</strong>{deuxPoints}{r.horaire.map(nomRes).join(", ")}</p>}
                {/* Mensuel : même règle que la grille des tarifs, au tarif horaire après préavis (revue codex du 24.12). */}
                {r.surDevis.includes("tva") && tva !== "non" && tva !== "aPreciser" && freq === "mensuelle" && <p className="outil-aide outil-tva-mensuelle">{h.tvaMensuelle}</p>}
              </>
            )}
          </div>
          {okResultat && <Copier k={k} cible={`${id}-resume`} texte={(exemple ? `${h.exempleCalcul} · ` : "") + resumeHonoraires(saisie, r, h, montant)} />}
          {/* Saisie incomplète : l'action d'en-tête mène ici, la demande reste possible sans estimation (revue du 23.12). */}
          {/* … avec la sélection, sans montant (passe 10, défaut B). */}
          {contact && !okResultat && <div className="outil-cta"><a className="btn" href={lienContact(contact, "estimation-honoraires", origineContact)} onClick={() => effacerTransfert()}>{k.cta}</a></div>}
          <details className="outil-details">
            <summary>{h.detail}</summary>
            {invalides.size === 0 && r.lignes.length > 0 && (
              <div className="outil-table" role="region" tabIndex={0} aria-label={h.detail}>
                <table className={r.ttc ? "outil-tbl-pile" : undefined} aria-label={h.detail}>
                  <thead><tr><th scope="col">{h.colPrestation}</th><th scope="col">{h.colMontant}</th>{r.ttc && <th scope="col">{h.colTtc}</th>}</tr></thead>
                  <tbody>
                    {r.lignes.map((l) => (
                      <tr key={l.service}>
                        <th scope="row">{nomPoste(l.service)}</th>
                        <td data-label={h.colMontant}><span className="num">{montant(l.min, l.max)}</span><small>{periode(l.periodicite)}</small></td>
                        {r.ttc && <td data-label={h.colTtc}><span className="num">{montant(ttc(l.min), l.max === null ? null : ttc(l.max), exact)}</span></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {invalides.size === 0 && r.ttc && r.lignes.length > 0 && <p className="outil-aide">{remplir(h.noteTtc, { ttc: h.colTtc, arrondi: String(TVA.arrondi_centimes), taux: String(TVA.taux_normal).replace(".", locale === "en" ? "." : ",") })}</p>}
            <h3>{k.hypotheses}</h3>
            <ul>
              <li>{h.hypothesesListe.budget}</li>
              <li>{h.hypothesesListe.base}</li>
              <li>{remplir(h.hypothesesListe.comptabilite, { ecritures: String(ECRITURES_REFERENCE_AN) })}</li>
              <li>{h.hypothesesListe.salaires}</li>
              <li>{h.hypothesesListe.creation}</li>
              <li>{h.hypothesesListe.annuels}</li>
              <li>{h.hypothesesListe.ouverture}</li>
              {restrictions.map((x) => <li key={x}>{x}</li>)}
            </ul>
            <h3>{k.limites}</h3>
            <ul>
              <li>{h.limitesListe.indicatif}</li>
              <li>{h.limitesListe.volume}</li>
              <li>{h.limitesListe.tva}</li>
            </ul>
          </details>
          <p className="outil-aide outil-tarifs">{h.tarifsNote} <a className="outil-lien" href={tarifs}>{h.tarifsLien}</a></p>
        </section>
      </div>
    </div>
  );
}
