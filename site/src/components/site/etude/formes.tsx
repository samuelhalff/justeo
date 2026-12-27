/* Blocs de l'indice des formes juridiques des nouvelles entreprises suisses, placés dans le guide par
   {{graphique:formes-citation}}, {{graphique:formes-trimestres}} et {{graphique:formes-cantons}}. Tout est calculé au
   build depuis src/data/formes-juridiques.json (scripts/indice-formes-juridiques.mjs) : aucun chiffre saisi à la main,
   lisible sans JavaScript (tableaux HTML ; barres empilées en CSS, valeurs écrites). */
import { pct } from "@/components/outils/saisie";
import { anneePrecedente, cantons, dernier, entreprises, FORMES_CSV, formesSvg, GROUPES, HORS_ENTREPRISES, libelleTrimestre, parts, TRIMESTRES } from "@/lib/formes-juridiques";
import { COULEURS, libellesGroupes } from "@/lib/formes-svg";
import { getT } from "@/lib/i18n";
import { remplir } from "@/lib/outils/messages";
import { hrefFor } from "@/lib/routes";
import { abs, type Locale } from "@/lib/site";
import { typo } from "@/lib/typo";

export const FORMES_BLOCS = ["formes-citation", "formes-trimestres", "formes-cantons"] as const;
export type FormesBloc = (typeof FORMES_BLOCS)[number];

const milliers = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "’");

function Barre({ p, libs }: { p: Record<(typeof GROUPES)[number], number>; libs: Record<(typeof GROUPES)[number], string> }) {
  return (
    <span className="formes-pile" aria-hidden="true">
      {GROUPES.map((g) => p[g] > 0 && <span key={g} title={libs[g]} style={{ width: `${p[g]}%`, background: COULEURS[g] }} />)}
    </span>
  );
}

export function FormesBlocRendu({ id, locale }: { id: FormesBloc; locale: Locale }) {
  const t = getT(locale);
  const libs = libellesGroupes(t);
  const d = dernier();
  const source = <span className="etude-graph-s">{typo(locale, t("etude:formes.source"))}</span>;

  if (id === "formes-citation") {
    const p = parts(d.parForme), prec = anneePrecedente(d);
    const pp = prec && parts(prec.parForme);
    const page = abs(hrefFor("guide-formes-juridiques", locale));
    const code = `<figure><img src="${abs(formesSvg(locale))}" alt="${t("etude:formes.alt")}" width="720" loading="lazy"><figcaption><a href="${page}">${t("etude:formes.credit")}</a></figcaption></figure>`;
    return (
      <aside className="etude-encadre formes-citation">
        <p className="formes-phrase"><strong>{typo(locale, remplir(t("etude:formes.citation"), { trimestre: libelleTrimestre(locale, d), total: milliers(entreprises(d.parForme)), ei: pct(locale, p.ei), sarl: pct(locale, p.sarl), sa: pct(locale, p.sa) }))}</strong>
          {pp && prec && <> {typo(locale, remplir(t("etude:formes.comparaison"), { trimestre: libelleTrimestre(locale, prec), ei: pct(locale, pp.ei), sarl: pct(locale, pp.sarl), sa: pct(locale, pp.sa) }))}</>}</p>
        <p><a href={FORMES_CSV} download>{typo(locale, t("etude:formes.csv"))}</a></p>
        <details>
          <summary>{typo(locale, t("etude:formes.integrer"))}</summary>
          <p className="outil-aide" id="formes-code-aide">{typo(locale, t("etude:formes.integrerAide"))}</p>
          <textarea className="formes-code" readOnly rows={4} aria-describedby="formes-code-aide" aria-label={t("etude:formes.integrer")} defaultValue={code} />
        </details>
      </aside>
    );
  }

  if (id === "formes-trimestres") {
    return (
      <figure className="etude-graph formes-graph" aria-labelledby="g-formes-trimestres">
        <figcaption id="g-formes-trimestres">
          <span className="etude-graph-t">{typo(locale, t("etude:formes.titreSerie"))}</span>
          {source}
        </figcaption>
        <ul className="formes-legende" aria-hidden="true">{GROUPES.map((g) => <li key={g}><span style={{ background: COULEURS[g] }} />{libs[g]}</li>)}</ul>
        <div className="formes-defile" role="region" tabIndex={0} aria-labelledby="g-formes-trimestres">
          <table className="etude-barres formes-table" aria-labelledby={`g-${id}`}>
            <thead>
              <tr>
                <th scope="col">{t("etude:formes.colTrimestre")}</th>
                <th scope="col">{t("etude:formes.colTotal")}</th>
                {GROUPES.map((g) => <th scope="col" key={g}>{libs[g]}</th>)}
                <th scope="col">{t("etude:formes.colHors")}</th>
                <th scope="col">{t("etude:formes.colInscriptions")}</th>
              </tr>
            </thead>
            <tbody>
              {TRIMESTRES.map((q) => {
                const p = parts(q.parForme);
                return (
                  <tr key={q.trimestre}>
                    <th scope="row">{libelleTrimestre(locale, q, true)}</th>
                    <td><span className="formes-total">{milliers(entreprises(q.parForme))}</span><Barre p={p} libs={libs} /></td>
                    {GROUPES.map((g) => <td key={g}>{pct(locale, p[g])}</td>)}
                    <td>{milliers(HORS_ENTREPRISES.reduce((s, c) => s + q.parForme[c], 0))}</td>
                    <td>{milliers(q.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </figure>
    );
  }

  const lignes = cantons(d);
  return (
    <figure className="etude-graph formes-graph" aria-labelledby="g-formes-cantons">
      <figcaption id="g-formes-cantons">
        <span className="etude-graph-t">{typo(locale, remplir(t("etude:formes.titreCantons"), { trimestre: libelleTrimestre(locale, d) }))}</span>
        {source}
      </figcaption>
      <div className="formes-defile" role="region" tabIndex={0} aria-labelledby="g-formes-cantons">
        <table className="etude-barres formes-table" aria-labelledby={`g-${id}`}>
          <thead>
            <tr>
              <th scope="col">{t("etude:formes.colCanton")}</th>
              <th scope="col">{t("etude:formes.colTotal")}</th>
              {GROUPES.map((g) => <th scope="col" key={g}>{libs[g]}</th>)}
            </tr>
          </thead>
          <tbody>
            {lignes.map((c) => (
              <tr key={c.canton}>
                <th scope="row">{c.canton}</th>
                <td>{milliers(c.total)}</td>
                {GROUPES.map((g) => <td key={g}>{pct(locale, c.parts[g])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
