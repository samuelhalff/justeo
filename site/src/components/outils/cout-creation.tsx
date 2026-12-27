"use client";
/* Estimateur du coût de création d'une Sàrl ou d'une SA (client). Forfait publié HT, notaire et registre compris (siège genevois) ;
   sans forfait, notaire et banque sont des hypothèses saisies, sans valeur par défaut. */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { FONDATEURS_MAX } from "@/lib/tarifs";
import { CREATION_2026 } from "@/data/facts/creation-2026";
import { creationParDefaut, estimerCreation, resumeCreation, type Canton, type CreationInput, type Forme } from "@/lib/outils/creation";
import { lienContact, effacerTransfert } from "@/lib/outils/contact";
import { formatChfExact, lireNombre } from "@/lib/outils/format";
import { mesurer } from "@/lib/outils/mesure";
import { remplir, type OutilsMessages } from "@/lib/outils/messages";
import type { Locale } from "@/lib/site";
import { Copier, LienOffre, MarqueDefaut, Mini, useCarte, useOrigine, usePret } from "./resume";
import { formaterSaisie } from "./saisie";

/* tarifs : URL de la page tarifs (lien sous la note du forfait, revue Codex it. 2 n° 19). */
type Props = { locale: Locale; m: Pick<OutilsMessages, "commun" | "creation" | "honoraires">; contact: string | null; tarifs: string };

const FORMES: Forme[] = ["sarl", "sa"];
const CANTONS: Canton[] = ["GE", "VD"];

export function CoutCreation({ locale, m, contact, tarifs }: Props) {
  const c = m.creation, k = m.commun;
  /* Prestation de la page d'origine seulement, jamais déduite de l'outil (passe 11). */
  const origine = useOrigine();
  const id = useId();
  const pret = usePret();
  const [forme, setForme] = useState<Forme>("sarl");
  const [canton, setCanton] = useState<Canton>("GE");
  const [capital, setCapital] = useState(formaterSaisie(String(CREATION_2026.sarl.capitalMin.value)));
  const [libere, setLibere] = useState("");
  const [agio, setAgio] = useState("");
  const [notaire, setNotaire] = useState("");
  const [banque, setBanque] = useState("");
  const [accompagnement, setAccompagnement] = useState(true);
  const [horsCadre, setHorsCadre] = useState(false);

  /* Valeur par défaut (règle 10 ter, 24.12) : fonction de la seule valeur actuelle, sans état « confirmé ». Capital : le
     minimum légal de la forme choisie ; montant libéré d'une SA laissé vide : le minimum légal est retenu. */
  const saisie: CreationInput = useMemo(() => ({ forme, canton, capital: lireNombre(capital) ?? Number.NaN, libere: lireNombre(libere), agio: lireNombre(agio) ?? 0, notaire: lireNombre(notaire), banque: lireNombre(banque), accompagnement, horsCadre }),
    [forme, canton, capital, libere, agio, notaire, banque, accompagnement, horsCadre]);
  const def = new Set<string>(creationParDefaut(saisie));
  const [carte, tient] = useCarte();
  const r = useMemo(() => estimerCreation(saisie), [saisie]);

  const touche = useRef(false), envoye = useRef(false);
  useEffect(() => {
    if (!touche.current || envoye.current) return;
    const h = setTimeout(() => { envoye.current = true; mesurer("cout-creation-societe", "calcul"); }, 1500);
    return () => clearTimeout(h);
  }, [r]);
  const maj = <T,>(set: (v: T) => void) => (v: T) => { touche.current = true; set(v); };
  const changerForme = (f: Forme) => {
    maj(setForme)(f);
    const cap = lireNombre(capital);
    /* Capital relevé automatiquement au minimum de la forme : il porte alors la mention « valeur par défaut ». */
    if (cap === null || cap < CREATION_2026[f].capitalMin.value) setCapital(formaterSaisie(String(CREATION_2026[f].capitalMin.value)));
  };

  const chf = (n: number) => formatChfExact(locale, n);
  const deuxPoints = locale === "fr" ? "\u00a0: " : ": ";
  const ok = r.erreurs.length === 0;
  const totalLabel = r.forfait !== null ? remplir(r.supplementCapital ? c.totalForfaitIncomplet : c.totalForfait, { ht: k.ht }) : r.notaireManquant ? c.totalSansNotaire : c.total;
  const resume = resumeCreation(saisie, r, c, k.valeurDefaut, chf);
  const erreur = (e: (typeof r.erreurs)[number]) =>
    e === "saisie" ? c.erreurs.saisie : e === "capitalMin" ? remplir(c.erreurs.capitalMin, { min: chf(r.capitalMin) }) : e === "libereMin" ? remplir(c.erreurs.libereMin, { min: chf(r.liberationMin) }) : c.erreurs.libereMax;

  /* Erreurs rattachées à leur champ (aria-invalid, message lié), comme les autres calculateurs (revue du 23.12). */
  /* Même règle que le moteur : un montant fini et positif (NaN, « abc », « 1,000 » ambigu ou négatif sont signalés). */
  const invalide = (x: string) => { if (x.trim() === "") return false; const n = lireNombre(x); return n === null || !(Number.isFinite(n) && n >= 0); };
  const erreurChamp = (nom: string): string | undefined =>
    nom === "capital" ? (capital.trim() === "" || invalide(capital) ? c.erreurs.saisie : r.erreurs.includes("capitalMin") ? erreur("capitalMin") : undefined)
    : nom === "libere" ? (invalide(libere) ? c.erreurs.saisie : r.erreurs.includes("libereMin") ? erreur("libereMin") : r.erreurs.includes("libereMax") ? erreur("libereMax") : undefined)
    : nom === "agio" ? (invalide(agio) ? c.erreurs.saisie : undefined)
    : nom === "notaire" ? (invalide(notaire) ? c.erreurs.saisie : undefined)
    : nom === "banque" ? (invalide(banque) ? c.erreurs.saisie : undefined) : undefined;
  const champ = (nom: string, label: string, valeur: string, set: (v: string) => void, aide?: string) => {
    const err = erreurChamp(nom);
    const decrit = [aide && `${id}-${nom}-aide`, err && `${id}-${nom}-err`].filter(Boolean).join(" ");
    return (
      <div className="outil-champ">
        <label htmlFor={`${id}-${nom}`}>{label}<MarqueDefaut k={k} actif={def.has(nom)} /></label>
        <input id={`${id}-${nom}`} type="text" inputMode="decimal" autoComplete="off" value={valeur} onChange={(e) => maj(set)(e.target.value)} onBlur={(e) => set(formaterSaisie(e.target.value))}
          aria-invalid={err ? true : undefined} aria-describedby={decrit || undefined} />
        {err && <p className="outil-erreur" id={`${id}-${nom}-err`}>{err}</p>}
        {aide && <p className="outil-aide" id={`${id}-${nom}-aide`}>{aide}</p>}
      </div>
    );
  };

  return (
    <div className="outil outil--deux outil--collant">
      <form className="outil-form" onSubmit={(e) => e.preventDefault()} aria-labelledby={`${id}-titre`}>
        <fieldset className="outil-fs" disabled={!pret}>
        <Mini cible={`${id}-resultat`} titre={ok ? totalLabel : erreur(r.erreurs[0]!)} montant={ok ? chf(r.total) : undefined} />
        <h2 id={`${id}-titre`}>{c.titreForm}</h2>
        <fieldset className="outil-choix">
          <legend>{c.forme}</legend>
          {FORMES.map((x) => (
            <label key={x}><input type="radio" name={`${id}-forme`} value={x} checked={forme === x} onChange={() => changerForme(x)} /> <span>{c.formes[x]}<MarqueDefaut k={k} actif={forme === x && def.has("forme")} /></span></label>
          ))}
        </fieldset>
        <fieldset className="outil-choix">
          <legend>{c.canton}</legend>
          {CANTONS.map((x) => (
            <label key={x}><input type="radio" name={`${id}-canton`} value={x} checked={canton === x} onChange={() => maj(setCanton)(x)} /> <span>{c.cantons[x]}<MarqueDefaut k={k} actif={canton === x && def.has("canton")} /></span></label>
          ))}
        </fieldset>
        {champ("capital", c.capital, capital, setCapital, remplir(c.capitalAide, { min: chf(CREATION_2026[forme].capitalMin.value) }))}
        {forme === "sa" && champ("libere", `${c.libere} (${k.facultatif})`, libere, setLibere, remplir(c.libereAide, { min: chf(CREATION_2026.sa.liberationMin.value), pct: String(CREATION_2026.sa.liberationPct.value) }))}
        {champ("agio", `${c.agio} (${k.facultatif})`, agio, setAgio)}
        {r.forfait === null && champ("notaire", c.notaire, notaire, setNotaire, c.notaireAide)}
        {champ("banque", `${c.banque} (${k.facultatif})`, banque, setBanque, c.banqueAide)}
        <div className="outil-champ outil-case">
          <label><input type="checkbox" checked={accompagnement} onChange={(e) => maj(setAccompagnement)(e.target.checked)} /> <span>{c.accompagnement}<MarqueDefaut k={k} actif={def.has("forfait")} /></span></label>
        </div>
        {/* Conditions du forfait vérifiées, pas seulement dites (revue du 23.12). */}
        {accompagnement && <div className="outil-champ outil-case">
          <label><input type="checkbox" checked={horsCadre} onChange={(e) => maj(setHorsCadre)(e.target.checked)} /> <span>{remplir(c.horsCadre, { f: String(FONDATEURS_MAX) })}</span></label>
        </div>}
        </fieldset>
      </form>

      {/* Bureau : carte dans le flux, seul le bloc total et action colle (revue du 23.12, constat 10). */}
      <div className="outil-col">
      <section className={tient ? "outil-resultat outil-resultat--tient" : "outil-resultat"} id={`${id}-resultat`} aria-labelledby={`${id}-res`} ref={carte}>
          <span id="resultat" className="ancre-resultat" aria-hidden="true" />
        <h2 id={`${id}-res`}>{k.resultat}</h2>
        <div id={`${id}-resume`} className="outil-resume">
          {!ok ? (
            <ul className="outil-erreurs">{r.erreurs.map((e) => <li key={e}>{erreur(e)}</li>)}</ul>
          ) : (
            <>
              <div className="outil-cle">
                <div className="outil-total">
                  <p className="outil-total-lib">{totalLabel}</p>
                  <p className="outil-total-val">{chf(r.total)}</p>
                  {r.supplementCapital && <p className="outil-aide">{c.supplementCapital}</p>}
                </div>
                {contact && <p className="outil-aide outil-recap"><strong>{k.votreEstimation}</strong>{deuxPoints}{resume}</p>}
                {contact && (
                  <LienOffre k={k} contact={contact} outil="cout-creation-societe" origine={origine} resume={resume} note={k.ctaNote} />
                )}
              </div>
              <dl className="outil-synthese">
                <div><dt>{c.libereLigne}</dt><dd>{chf(r.libere)}</dd></div>
                {r.apports !== r.libere && <div><dt>{c.agioLigne}</dt><dd>{chf(r.apports - r.libere)}</dd></div>}
                <div><dt>{c.capitalTitre}</dt><dd>{chf(r.apports)}</dd></div>
              </dl>
              <p className="outil-aide">{c.capitalNote}</p>
              <div className="outil-table" role="region" tabIndex={0} aria-labelledby={`${id}-couts`}>
                <table>
                  <caption id={`${id}-couts`}>{r.forfait !== null ? c.coutsTitreForfait : c.coutsTitre}</caption>
                  <thead><tr><th scope="col">{c.colPoste}</th><th scope="col">{c.colMontant}</th></tr></thead>
                  <tbody>
                    {r.forfait !== null && <tr><th scope="row">{c.postes.forfait}</th><td>{chf(r.forfait)}</td></tr>}
                    <tr><th scope="row">{c.postes.rc}</th><td>{r.forfait !== null ? c.compris : chf(r.rc)}</td></tr>
                    <tr><th scope="row">{c.postes.droitEmission}</th><td>{chf(r.droitEmission)}</td></tr>
                    <tr><th scope="row">{c.postes.notaire}</th><td>{r.forfait !== null ? c.compris : r.notaire === null ? c.aSaisir : chf(r.notaire)}</td></tr>
                    {r.banque !== null && <tr><th scope="row">{c.postes.banque}</th><td>{chf(r.banque)}</td></tr>}
                  </tbody>
                  <tfoot><tr><th scope="row">{totalLabel}</th><td>{chf(r.total)}</td></tr></tfoot>
                </table>
              </div>
              {r.forfait !== null && <p className="outil-aide">{remplir(c.forfaitNote, { fondateurs: String(FONDATEURS_MAX) })} <a className="outil-lien" href={tarifs}>{m.honoraires.tarifsLien}</a></p>}
              {r.horsCadre ? <p className="outil-aide">{c.forfaitHorsCadre}</p> : r.forfaitSurDevis && <p className="outil-aide">{c.forfaitHorsGeneve}</p>}
            </>
          )}
        </div>
        {ok && <Copier k={k} cible={`${id}-resume`} version={JSON.stringify(r)} />}
        {contact && !ok && <div className="outil-cta"><a className="btn" href={lienContact(contact, "cout-creation-societe", origine)} onClick={() => effacerTransfert()}>{k.cta}</a></div>}
        <details className="outil-details">
          <summary>{m.honoraires.detail}</summary>
          <ul className="outil-notes">
            <li>{c.notes.rc}</li>
            <li>{remplir(c.notes.droitEmission, { franchise: chf(CREATION_2026.droitEmissionFranchise.value), taux: String(CREATION_2026.droitEmission.value) })}</li>
            <li>{c.notes.banque}</li>
            <li>{c.cantonNotes[canton]}</li>
          </ul>
          <h3>{k.hypotheses}</h3>
          <ul>
            <li>{c.hypothesesListe.especes}</li>
          </ul>
          <h3>{k.limites}</h3>
          <ul>
            <li>{c.limitesListe.tiers}</li>
            <li>{c.limitesListe.fosc}</li>
            <li>{c.limitesListe.indicatif}</li>
          </ul>
        </details>
      </section>
      </div>
    </div>
  );
}
