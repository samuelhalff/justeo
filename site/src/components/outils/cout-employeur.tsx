"use client";
/* « Combien coûte mon premier employé en 2027 » (client). Calcul en direct (calculerCharges, taux 2027), sans envoi au
   serveur. Les saisies sont reprises dans l'adresse de la page (lien partageable) et peuvent être intégrées sur un autre
   site sous forme de tableau HTML sans script (le site refuse l'affichage en iframe). Le premier rendu (export statique)
   affiche l'exemple par défaut ; les paramètres d'URL sont lus après l'hydratation. */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { social } from "@/data/facts/social";
import { bornesAge, FRAIS_ADMIN_MAX, LPP_PART_MIN, seuilsMasseGe, type Canton, type Periode, type TrancheAge } from "@/lib/outils/charges-sociales";
import { ANNEE_COUT, calculerCout, ecrireParams, fragmentIntegration, lireParams, PARAMS_DEFAUT, SALAIRE_MAX, TAUX_LAA_MAX, type CoutParams } from "@/lib/outils/cout-employeur";
import { formatChf, lireNombre } from "@/lib/outils/format";
import { mesurer } from "@/lib/outils/mesure";
import { remplir, type OutilsMessages } from "@/lib/outils/messages";
import type { Locale } from "@/lib/site";
import { usePret } from "./resume";
import { formaterSaisie, pct } from "./saisie";

type Props = { locale: Locale; m: Pick<OutilsMessages, "commun" | "charges" | "cout">; canonique: string };

const PERIODES: Periode[] = ["mois12", "mois13", "an"];
const AGES: TrancheAge[] = ["moins25", "25-34", "35-44", "45-54", "55-65"];
const CANTONS: Canton[] = ["GE", "VD"];
const texteNombre = (n: number | null) => (n === null ? "" : formaterSaisie(String(n)));

export function CoutEmployeur({ locale, m, canonique }: Props) {
  const c = m.charges, k = m.commun, o = m.cout;
  const id = useId();
  const pret = usePret();
  const S = social(ANNEE_COUT);
  const [salaire, setSalaire] = useState(texteNombre(PARAMS_DEFAUT.salaire));
  const [periode, setPeriode] = useState<Periode>(PARAMS_DEFAUT.periode);
  const [canton, setCanton] = useState<Canton>(PARAMS_DEFAUT.canton);
  const [age, setAge] = useState<TrancheAge>(PARAMS_DEFAUT.age);
  const [lpp, setLpp] = useState(String(PARAMS_DEFAUT.lpp));
  const [laa, setLaa] = useState("");
  const [anp, setAnp] = useState("");
  const [frais, setFrais] = useState("");
  const [copie, setCopie] = useState<"" | "lien" | "code">("");
  const lu = useRef(false);

  /* Paramètres d'URL lus une fois, après l'hydratation (le rendu statique ne les connaît pas). */
  useEffect(() => {
    const p = lireParams(new URLSearchParams(window.location.search));
    setSalaire(texteNombre(p.salaire)); setPeriode(p.periode); setCanton(p.canton); setAge(p.age);
    setLpp(String(p.lpp)); setLaa(texteNombre(p.laa)); setAnp(texteNombre(p.anp)); setFrais(texteNombre(p.frais));
    lu.current = true;
  }, []);

  const v = useMemo(() => {
    const sal = lireNombre(salaire), part = lireNombre(lpp), ap = lireNombre(laa), np = lireNombre(anp), fr = lireNombre(frais);
    const hors = (x: number | null, min: number, max: number) => x !== null && !(Number.isFinite(x) && x >= min && x <= max);
    const invalides = new Set<string>();
    if (sal === null || !(Number.isFinite(sal) && sal > 0 && sal <= SALAIRE_MAX)) invalides.add("salaire");
    if (part === null || hors(part, LPP_PART_MIN, 100)) invalides.add("lpp");
    if (hors(ap, 0, TAUX_LAA_MAX)) invalides.add("laa");
    if (hors(np, 0, TAUX_LAA_MAX)) invalides.add("anp");
    if (hors(fr, 0, FRAIS_ADMIN_MAX)) invalides.add("frais");
    const p: CoutParams = { salaire: sal ?? 0, periode, canton, age, lpp: part ?? LPP_PART_MIN, laa: ap, anp: np, frais: fr };
    return { invalides, p };
  }, [salaire, periode, canton, age, lpp, laa, anp, frais]);
  const r = useMemo(() => (v.invalides.size ? null : calculerCout(v.p)), [v]);
  const requete = r ? ecrireParams(v.p) : null;
  const lien = requete ? `${canonique}?${requete}` : canonique;

  /* Adresse de la page tenue à jour (lien partageable), sans nouvelle entrée d'historique. */
  useEffect(() => {
    if (!lu.current || !requete) return;
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${requete}${window.location.hash}`);
    setCopie("");
  }, [requete]);

  /* Mesure : un événement « calcul » après la première modification (temporisé), jamais au chargement. */
  const touche = useRef(false), envoye = useRef(false);
  useEffect(() => {
    if (!touche.current || envoye.current || !r) return;
    const h = setTimeout(() => { envoye.current = true; mesurer("cout-employeur", "calcul"); }, 1500);
    return () => clearTimeout(h);
  }, [r]);
  const maj = <T,>(set: (x: T) => void) => (x: T) => { touche.current = true; set(x); };

  const chf = (n: number) => formatChf(locale, n, 2);
  const ageLib = (a: TrancheAge) => { const b = bornesAge(a, ANNEE_COUT); return remplir(c.ages[a], { min: String(b.min), max: b.max === null ? "" : String(b.max) }); };
  const fragment = r
    ? fragmentIntegration({
        titre: remplir(o.fragmentTitre, { salaire: formatChf(locale, r.salaireAnnuel), annee: String(ANNEE_COUT), canton: c.cantons[canton] }),
        lignes: [[o.chargesEmployeur, chf(r.totalEmployeur)], [o.coutTotal, chf(r.coutEmployeur)], [o.retenues, chf(r.totalSalarie)], [c.net, chf(r.netAvantImpot)]],
        credit: remplir(o.fragmentCredit, { annee: String(ANNEE_COUT) }),
        lien,
        lienTexte: o.fragmentLien,
      })
    : "";
  const copier = async (x: string, quoi: "lien" | "code") => {
    try { await navigator.clipboard.writeText(x); setCopie(quoi); } catch { setCopie(""); }
  };

  const champ = (nom: string, label: string, valeur: string, set: (x: string) => void, aide?: string) => (
    <div className="outil-champ">
      <label htmlFor={`${id}-${nom}`}>{label}</label>
      <input id={`${id}-${nom}`} name={nom} type="text" inputMode="decimal" autoComplete="off" value={valeur}
        onChange={(e) => maj(set)(e.target.value)} onBlur={(e) => set(formaterSaisie(e.target.value))} aria-invalid={v.invalides.has(nom) || undefined}
        aria-describedby={[aide && `${id}-${nom}-aide`, v.invalides.has(nom) && `${id}-${nom}-err`].filter(Boolean).join(" ") || undefined} />
      {v.invalides.has(nom) && <p className="outil-erreur" id={`${id}-${nom}-err`}>{k.champInvalide}</p>}
      {aide && <p className="outil-aide" id={`${id}-${nom}-aide`}>{aide}</p>}
    </div>
  );

  return (
    <div className="outil outil--deux">
      <form className="outil-form" onSubmit={(e) => e.preventDefault()} aria-labelledby={`${id}-titre`}>
        <fieldset className="outil-fs" disabled={!pret}>
          <h2 id={`${id}-titre`}>{o.titreForm}</h2>
          {champ("salaire", c.salaire, salaire, setSalaire)}
          <fieldset className="outil-choix">
            <legend>{c.periode}</legend>
            {PERIODES.map((x) => (
              <label key={x}><input type="radio" name={`${id}-periode`} value={x} checked={periode === x} onChange={() => maj(setPeriode)(x)} /> <span>{c.periodes[x]}</span></label>
            ))}
          </fieldset>
          <fieldset className="outil-choix">
            <legend>{c.canton}</legend>
            {CANTONS.map((x) => (
              <label key={x}><input type="radio" name={`${id}-canton`} value={x} checked={canton === x} onChange={() => maj(setCanton)(x)} /> <span>{c.cantons[x]}</span></label>
            ))}
          </fieldset>
          <fieldset className="outil-choix">
            <legend>{remplir(c.age, { annee: String(ANNEE_COUT) })}</legend>
            {AGES.map((x) => (
              <label key={x}><input type="radio" name={`${id}-age`} value={x} checked={age === x} onChange={() => maj(setAge)(x)} /> <span>{ageLib(x)}</span></label>
            ))}
          </fieldset>
          <details className="outil-details" open={["lpp", "laa", "anp", "frais"].some((x) => v.invalides.has(x)) || undefined}>
            <summary>{o.assureur}</summary>
            <p className="outil-aide">{o.assureurAide}</p>
            {champ("lpp", c.lppPart, lpp, setLpp, remplir(c.lppPartAide, { min: String(LPP_PART_MIN) }))}
            {champ("laa", `${c.laaAp} (${k.facultatif})`, laa, setLaa)}
            {champ("anp", `${c.laaAnp} (${k.facultatif})`, anp, setAnp)}
            {champ("frais", `${remplir(c.fraisAdmin, { max: String(FRAIS_ADMIN_MAX) })} (${k.facultatif})`, frais, setFrais, c.fraisAdminAide)}
          </details>
        </fieldset>
      </form>

      <div className="outil-col">
        <section className="outil-resultat" id={`${id}-resultat`} aria-labelledby={`${id}-res`}>
          <span id="resultat" className="ancre-resultat" aria-hidden="true" />
          <h2 id={`${id}-res`}>{k.resultat}</h2>
          <div className="outil-resume" aria-live="polite">
            {!r ? (
              <p className="outil-vide">{v.invalides.size ? k.champsInvalides : k.saisieInvalide}</p>
            ) : (
              <>
                <div className="outil-cle">
                  <dl className="outil-synthese">
                    <div><dt>{o.coutTotal} ({k.parAn})</dt><dd>{chf(r.coutEmployeur)}</dd></div>
                    <div><dt>{o.chargesEmployeur}</dt><dd>{chf(r.totalEmployeur)}</dd></div>
                    <div><dt>{c.net}</dt><dd>{chf(r.netAvantImpot)}</dd></div>
                  </dl>
                  <p className="outil-aide">{remplir(o.parMoisSur12, { montant: chf(r.coutEmployeur / 12) })}</p>
                  <p className="outil-aide outil-cout-note">{c.coutNote}</p>
                </div>
                <div className="outil-table" role="region" tabIndex={0} aria-labelledby={`${id}-cap`}>
                  <table className="cotisations">
                    <caption id={`${id}-cap`}>{remplir(c.caption, { annee: String(ANNEE_COUT), canton: c.cantons[canton] })} ({k.parAn})</caption>
                    <thead>
                      <tr><th scope="col">{c.colCotisation}</th><th scope="col">{c.colSalarie}</th><th scope="col">{c.colEmployeur}</th></tr>
                    </thead>
                    <tbody>
                      {r.lignes.map((l) => (
                        <tr key={l.id}>
                          <th scope="row">{c.lignes[l.id]}</th>
                          <td>{l.salarie ? chf(l.salarie) : "–"}{l.tauxSalarie > 0 && <span className="taux"><span className="vh">{c.colTauxSalarie} </span>{pct(locale, l.tauxSalarie)}</span>}</td>
                          <td>{l.employeur ? chf(l.employeur) : "–"}{l.tauxEmployeur > 0 && <span className="taux"><span className="vh">{c.colTauxEmployeur} </span>{pct(locale, l.tauxEmployeur)}</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr><th scope="row">{c.total}</th><td data-label={c.colSalarie}>{chf(r.totalSalarie)}</td><td data-label={c.colEmployeur}>{chf(r.totalEmployeur)}</td></tr>
                    </tfoot>
                  </table>
                </div>
                <ul className="outil-notes">
                  {!r.lppSoumis && <li>{remplir(c.notes.lppNon, { seuil: formatChf(locale, S.lpp.seuilEntree.value) })}</li>}
                  {r.lppSoumis && age === "moins25" && <li>{remplir(c.notes.lppJeune, { age: String(S.lpp.agesBonification["25-34"].value) })}</li>}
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
              <li>{remplir(c.hypothesesListe.lpp, { max: formatChf(locale, S.lpp.salaireMax.value), coord: formatChf(locale, S.lpp.deductionCoordination.value), min: formatChf(locale, S.lpp.coordonneMin.value) })}</li>
              <li>{remplir(c.hypothesesListe.laa, { gainMax: formatChf(locale, S.laaGainMax.value), heures: String(S.laaAnpHeures.value) })}</li>
              <li>{canton === "GE" ? c.hypothesesListe.ge : c.hypothesesListe.vd}</li>
              {canton === "GE" && <li>{remplir(o.masse, { seuil: formatChf(locale, seuilsMasseGe(ANNEE_COUT).s1) })}</li>}
              <li>{o.allocations}</li>
            </ul>
            <h3>{k.limites}</h3>
            <ul>
              <li>{c.limitesListe.impot}</li>
              <li>{c.limitesListe.prorata}</li>
              <li>{c.limitesListe.age}</li>
              <li>{c.limitesListe.plan}</li>
            </ul>
          </details>
          {r && pret && (
            <div className="outil-partage">
              <button className="outil-copie" type="button" aria-live="polite" onClick={() => copier(lien, "lien")}>{copie === "lien" ? o.partage : o.partager}</button>
              <details className="outil-details">
                <summary>{o.integrer}</summary>
                <p className="outil-aide" id={`${id}-code-aide`}>{o.integrerAide}</p>
                <textarea className="outil-copie-txt" readOnly value={fragment} rows={5} aria-describedby={`${id}-code-aide`} aria-label={o.integrer} onFocus={(e) => e.currentTarget.select()} />
                <button className="outil-copie" type="button" aria-live="polite" onClick={() => copier(fragment, "code")}>{copie === "code" ? o.codeCopie : o.copierCode}</button>
              </details>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
