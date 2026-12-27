"use client";
/* Calculateur de charges sociales 2026 (client). Calcul en direct à chaque saisie, sans envoi au serveur.
   Le premier rendu (export statique) affiche déjà le résultat de l'exemple par défaut : pas de décalage de mise en page. */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ANNEES_SOCIAL, anneeSocialePour, social } from "@/data/facts/social";
import { AGE_MIN_CALCUL, bornesAge, calculerCharges, ENFANTS_MAX, seuilsMasseGe, FRAIS_ADMIN_MAX, LPP_PART_MIN, type Canton, type MasseGe, type Periode, type TrancheAge } from "@/lib/outils/charges-sociales";
import { lienContact, effacerTransfert } from "@/lib/outils/contact";
import { formatChf, lireEntier, lireNombre } from "@/lib/outils/format";
import { mesurer } from "@/lib/outils/mesure";
import { remplir, type OutilsMessages } from "@/lib/outils/messages";
import type { Locale } from "@/lib/site";
import { Copier, LienOffre, MarqueDefaut, Mini, useCarte, useOrigine, usePret } from "./resume";
import { formaterSaisie, pct } from "./saisie";

/* anneeInitiale : année des taux au moment du build (rendu statique) ; au chargement, l'année civile en cours la remplace
   si ses taux sont publiés (src/data/facts/social.ts). */
type Props = { locale: Locale; m: Pick<OutilsMessages, "commun" | "charges">; contact: string | null; anneeInitiale: number };

const PERIODES: Periode[] = ["mois12", "mois13", "an"];
const AGES: TrancheAge[] = ["moins25", "25-34", "35-44", "45-54", "55-65"];
const CANTONS: Canton[] = ["GE", "VD"];
const MASSES: MasseGe[] = ["jusqua2_5m", "jusqua10m", "jusqua50m", "plus50m"];

export function ChargesSociales({ locale, m, contact, anneeInitiale }: Props) {
  const c = m.charges, k = m.commun;
  /* Prestation de la page d'origine seulement, jamais déduite de l'outil (passe 11). */
  const origine = useOrigine();
  const id = useId();
  const pret = usePret();
  const [salaire, setSalaire] = useState(formaterSaisie("6000"));
  const [periode, setPeriode] = useState<Periode>("mois12");
  const [canton, setCanton] = useState<Canton>("GE");
  const [age, setAge] = useState<TrancheAge>("35-44");
  const [lppPart, setLppPart] = useState(String(LPP_PART_MIN));
  const [laaAp, setLaaAp] = useState("");
  const [laaAnp, setLaaAnp] = useState("");
  const [fraisAdmin, setFraisAdmin] = useState("");
  const [enfants, setEnfants] = useState("0");
  const [formation, setFormation] = useState("0");
  const [masseGe, setMasseGe] = useState<MasseGe>("jusqua2_5m");
  const [affichage, setAffichage] = useState<"mois" | "an">("mois");
  const [annee, setAnnee] = useState(anneeInitiale);
  /* Année civile en cours (heure suisse) : le site statique construit en décembre affiche les taux de janvier dès le 1er. */
  useEffect(() => {
    const auj = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" }).format(new Date());
    setAnnee((a) => (a === anneeInitiale ? anneeSocialePour(auj) : a));
  }, [anneeInitiale]);
  const S = social(annee);
  /* Canton et tranche d'âge transmis : mention « valeur par défaut » tant qu'ils valent leur valeur par défaut, fonction
     de la seule valeur actuelle (règle 10 ter, 24.12). */
  const defCanton = canton === "GE", defAge = age === "35-44";
  const [carte, tient] = useCarte();

  /* Saisies lues sans valeur de remplacement silencieuse : un champ invalide est signalé et le résultat masqué. */
  const v = useMemo(() => {
    const sal = lireNombre(salaire), part = lireNombre(lppPart), ap = lireNombre(laaAp), anp = lireNombre(laaAnp), fr = lireNombre(fraisAdmin);
    const ef = lireEntier(enfants, ENFANTS_MAX), fo = lireEntier(formation, ENFANTS_MAX);
    const hors = (x: number | null, min: number, max: number) => x !== null && !(Number.isFinite(x) && x >= min && x <= max);
    const invalides = new Set<string>();
    if (sal === null || !(Number.isFinite(sal) && sal > 0 && sal <= 1e8)) invalides.add("salaire");
    if (part === null || hors(part, LPP_PART_MIN, 100)) invalides.add("lpp");
    if (hors(ap, 0, 20)) invalides.add("laaap");
    if (hors(anp, 0, 20)) invalides.add("laaanp");
    if (hors(fr, 0, FRAIS_ADMIN_MAX)) invalides.add("frais");
    if (Number.isNaN(ef)) invalides.add("enfants");
    if (Number.isNaN(fo)) invalides.add("formation");
    return { invalides, sal: sal ?? 0, part: part ?? LPP_PART_MIN, ap, anp, fr, ef, fo };
  }, [salaire, lppPart, laaAp, laaAnp, fraisAdmin, enfants, formation]);
  const r = useMemo(
    () =>
      v.invalides.size
        ? null
        : calculerCharges({ salaire: v.sal, periode, canton, age, lppPartEmployeur: v.part, laaAp: v.ap, laaAnp: v.anp, fraisAdmin: v.fr, enfants: v.ef, enfantsFormation: v.fo, masseGe, annee }),
    [v, periode, canton, age, masseGe, annee],
  );

  /* Mesure : un événement « calcul » après la première modification (temporisé), jamais au chargement. */
  const touche = useRef(false), envoye = useRef(false);
  useEffect(() => {
    if (!touche.current || envoye.current || !r) return;
    const h = setTimeout(() => { envoye.current = true; mesurer("charges-sociales", "calcul"); }, 1500);
    return () => clearTimeout(h);
  }, [r]);
  const maj = <T,>(set: (v: T) => void) => (v: T) => { touche.current = true; set(v); };

  const div = affichage === "mois" ? 12 : 1;
  const chf = (n: number) => formatChf(locale, n / div, 2);
  const L = S.lpp, AF = S.af;
  /* Âges et seuils légaux injectés depuis les faits : aucun chiffre légal dans les textes traduits. */
  const ageLib = (a: TrancheAge) => { const b = bornesAge(a, annee); return remplir(c.ages[a], { min: String(b.min), max: b.max === null ? "" : String(b.max) }); };
  const seuils = Object.fromEntries(Object.entries(seuilsMasseGe(annee)).map(([k, n]) => [k, formatChf(locale, n)]));

  /* Résumé joint à la demande : sans salaire ni montant calculé (revue Codex M4), le visiteur les indique s'il le souhaite. */
  /* Valeurs par défaut marquées comme telles. */
  const marque = (x: boolean) => (x ? ` (${k.valeurDefaut})` : "");
  const resumeTransfert = r ? `${c.cantons[canton]}${marque(defCanton)} · ${ageLib(age)}${marque(defAge)}` : "";

  const champNombre = (nom: string, label: string, valeur: string, set: (v: string) => void, aide?: string, mode: "decimal" | "numeric" = "decimal") => (
    <div className="outil-champ">
      <label htmlFor={`${id}-${nom}`}>{label}</label>
      <input id={`${id}-${nom}`} name={nom} type="text" inputMode={mode} autoComplete="off" value={valeur}
        onChange={(e) => maj(set)(e.target.value)} onBlur={(e) => set(formaterSaisie(e.target.value))} aria-invalid={v.invalides.has(nom) || undefined}
        aria-describedby={[aide && `${id}-${nom}-aide`, v.invalides.has(nom) && `${id}-${nom}-err`].filter(Boolean).join(" ") || undefined} />
      {v.invalides.has(nom) && <p className="outil-erreur" id={`${id}-${nom}-err`}>{k.champInvalide}</p>}
      {aide && <p className="outil-aide" id={`${id}-${nom}-aide`}>{aide}</p>}
    </div>
  );

  return (
    <div className="outil outil--deux outil--collant">
      <form className="outil-form" onSubmit={(e) => e.preventDefault()} aria-labelledby={`${id}-titre`}>
        <fieldset className="outil-fs" disabled={!pret}>
        <Mini cible={`${id}-resultat`} titre={r ? c.net + " · " + (affichage === "mois" ? k.parMois : k.parAn) : v.invalides.size ? k.champsInvalides : k.saisieInvalide} montant={r ? chf(r.netAvantImpot) : undefined} />
        <h2 id={`${id}-titre`}>{c.titreForm}</h2>
        {ANNEES_SOCIAL.length > 1 && (
          <div className="outil-champ">
            <label htmlFor={`${id}-annee`}>{c.anneeTaux}</label>
            <select id={`${id}-annee`} value={annee} onChange={(e) => maj(setAnnee)(Number(e.target.value))}>
              {ANNEES_SOCIAL.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        )}
        {champNombre("salaire", c.salaire, salaire, setSalaire)}
        <fieldset className="outil-choix">
          <legend>{c.periode}</legend>
          {PERIODES.map((x) => (
            <label key={x}><input type="radio" name={`${id}-periode`} value={x} checked={periode === x} onChange={() => maj(setPeriode)(x)} /> <span>{c.periodes[x]}</span></label>
          ))}
        </fieldset>
        <fieldset className="outil-choix">
          <legend>{c.canton}</legend>
          {CANTONS.map((x) => (
            <label key={x}><input type="radio" name={`${id}-canton`} value={x} checked={canton === x} onChange={() => maj(setCanton)(x)} /> <span>{c.cantons[x]}<MarqueDefaut k={k} actif={canton === x && defCanton} /></span></label>
          ))}
        </fieldset>
        <fieldset className="outil-choix">
          <legend>{remplir(c.age, { annee: String(S.year) })}</legend>
          {AGES.map((x) => (
            <label key={x}><input type="radio" name={`${id}-age`} value={x} checked={age === x} onChange={() => maj(setAge)(x)} /> <span>{ageLib(x)}<MarqueDefaut k={k} actif={age === x && defAge} /></span></label>
          ))}
        </fieldset>
        {champNombre("formation", remplir(c.enfantsFormation, { min: String(AF.ageFormationMin.value), max: String(AF.ageFormationMax.value) }), formation, setFormation, undefined, "numeric")}
        {champNombre("enfants", remplir(c.enfants, { max: String(AF.ageEnfantMax.value) }), enfants, setEnfants, undefined, "numeric")}
        <p className="outil-aide">{remplir(c.notes.allocations, { min: String(AF.ageFormationMin.value) })}</p>
        <details className="outil-details" open={["lpp", "laaap", "laaanp", "frais"].some((x) => v.invalides.has(x)) || undefined}>
          <summary>{c.hypothesesEmployeur}</summary>
          {canton === "GE" && (
            <fieldset className="outil-choix" aria-describedby={`${id}-masse-aide`}>
              <legend>{c.masseGe}</legend>
              {MASSES.map((x) => (
                <label key={x}><input type="radio" name={`${id}-masse`} value={x} checked={masseGe === x} onChange={() => maj(setMasseGe)(x)} /> <span>{remplir(c.massesGe[x], seuils)}</span></label>
              ))}
              <p className="outil-aide" id={`${id}-masse-aide`}>{c.masseGeAide}</p>
            </fieldset>
          )}
          {champNombre("lpp", c.lppPart, lppPart, setLppPart, remplir(c.lppPartAide, { min: String(LPP_PART_MIN) }))}
          {champNombre("laaap", `${c.laaAp} (${k.facultatif})`, laaAp, setLaaAp, c.laaAide)}
          {champNombre("laaanp", `${c.laaAnp} (${k.facultatif})`, laaAnp, setLaaAnp, c.laaAide)}
          {champNombre("frais", `${remplir(c.fraisAdmin, { max: String(FRAIS_ADMIN_MAX) })} (${k.facultatif})`, fraisAdmin, setFraisAdmin, c.fraisAdminAide)}
        </details>
        </fieldset>
      </form>

      {/* Bureau : carte dans le flux, seul le bloc montants et action colle (revue du 23.12, constat 10). */}
      <div className="outil-col">
      <section className={tient ? "outil-resultat outil-resultat--tient" : "outil-resultat"} id={`${id}-resultat`} aria-labelledby={`${id}-res`} ref={carte}>
          <span id="resultat" className="ancre-resultat" aria-hidden="true" />
        <h2 id={`${id}-res`}>{k.resultat}</h2>
        <fieldset className="outil-choix">
          <legend>{c.affichage}</legend>
          {(["mois", "an"] as const).map((a) => (
            <label key={a}><input type="radio" name={`${id}-aff`} value={a} checked={affichage === a} disabled={!pret} onChange={() => setAffichage(a)} /> <span>{c.affichages[a]}</span></label>
          ))}
        </fieldset>
        <div id={`${id}-resume`} className="outil-resume">
          {!r ? (
            <p className="outil-vide">{v.invalides.size ? k.champsInvalides : k.saisieInvalide}</p>
          ) : (
            <>
              <div className="outil-cle">
              <dl className="outil-synthese">
                <div><dt>{c.net}</dt><dd>{chf(r.netAvantImpot)}</dd></div>
                {r.allocationsMensuelles > 0 && (
                  <div><dt>{c.allocations}</dt><dd>{remplir(c.allocationsMois, { montant: formatChf(locale, r.allocationsMensuelles) })}</dd></div>
                )}
                <div><dt>{c.cout}</dt><dd>{chf(r.coutEmployeur)}</dd></div>
              </dl>
              {/* Ce que le coût ne compte pas, juste sous le libellé (revue Codex n° 21). */}
              <p className="outil-aide outil-cout-note">{c.coutNote}</p>
              {contact && <p className="outil-aide outil-recap"><strong>{k.votreEstimation}</strong>{locale === "fr" ? "\u00a0: " : ": "}{resumeTransfert}</p>}
              {contact && (
                <LienOffre k={k} contact={contact} outil="charges-sociales" origine={origine} resume={resumeTransfert} note={k.ctaNoteCharges} />
              )}
              </div>
              <div className="outil-table" role="region" tabIndex={0} aria-labelledby={`${id}-cap`}>
                <table className="cotisations">
                  <caption id={`${id}-cap`}>{remplir(c.caption, { annee: String(S.year), canton: c.cantons[canton] })} ({affichage === "mois" ? k.parMois : k.parAn})</caption>
                  <thead>
                    <tr>
                      <th scope="col">{c.colCotisation}</th>
                      <th scope="col">{c.colSalarie}</th>
                      <th scope="col">{c.colEmployeur}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.lignes.map((l) => (
                      <tr key={l.id}>
                        <th scope="row">{c.lignes[l.id]}</th>
                        <td>{l.salarie ? chf(l.salarie) : "–"}
                          {l.tauxSalarie > 0 && <span className="taux"><span className="vh">{c.colTauxSalarie} </span>{pct(locale, l.tauxSalarie)}</span>}
                        </td>
                        <td>{l.employeur ? chf(l.employeur) : "–"}
                          {l.tauxEmployeur > 0 && <span className="taux"><span className="vh">{c.colTauxEmployeur} </span>{pct(locale, l.tauxEmployeur)}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row">{c.total}</th>
                      <td data-label={c.colSalarie}>{chf(r.totalSalarie)}</td>
                      <td data-label={c.colEmployeur}>{chf(r.totalEmployeur)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <ul className="outil-notes">
                {!r.lppSoumis && <li>{remplir(c.notes.lppNon, { seuil: formatChf(locale, L.seuilEntree.value) })}</li>}
                {r.lppSoumis && age === "moins25" && <li>{remplir(c.notes.lppJeune, { age: String(L.agesBonification["25-34"].value) })}</li>}
                {r.salaireMinime && <li>{remplir(c.notes.minime, { seuil: formatChf(locale, S.avsSalaireMinime.value) })}</li>}
                {r.acPlafonne && <li>{remplir(c.notes.acPlafond, { plafond: formatChf(locale, S.acPlafond.value) })}</li>}
              </ul>
            </>
          )}
        </div>
        <details className="outil-details">
          <summary>{k.hypotheses}</summary>
          <ul>
            <li>{c.hypothesesListe.annee}</li>
            <li>{remplir(c.hypothesesListe.lpp, { max: formatChf(locale, L.salaireMax.value), coord: formatChf(locale, L.deductionCoordination.value), min: formatChf(locale, L.coordonneMin.value) })}</li>
            <li>{remplir(c.hypothesesListe.laa, { gainMax: formatChf(locale, S.laaGainMax.value), heures: String(S.laaAnpHeures.value) })}</li>
            <li>{canton === "GE" ? c.hypothesesListe.ge : c.hypothesesListe.vd}</li>
          </ul>
          <h3>{k.limites}</h3>
          <ul>
            <li>{c.limitesListe.impot}</li>
            <li>{c.limitesListe.prorata}</li>
            <li>{c.limitesListe.age}</li>
            <li>{remplir(c.limitesListe.mineur, { min: String(AGE_MIN_CALCUL) })}</li>
            <li>{c.limitesListe.plan}</li>
          </ul>
        </details>
        {r && <Copier k={k} cible={`${id}-resume`} version={`${affichage}|${JSON.stringify(r)}`} />}
        {contact && !r && <div className="outil-cta"><a className="btn" href={lienContact(contact, "charges-sociales", origine)} onClick={() => effacerTransfert()}>{k.cta}</a></div>}
      </section>
      </div>
    </div>
  );
}
