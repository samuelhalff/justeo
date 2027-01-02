/* Graphiques et encadrés des études chiffrées (guide « secteur fiduciaire suisse en chiffres »).
   Le Markdown place {{graphique:<id>}} et {{encadre:debut}} … {{encadre:fin}} (src/lib/jetons.ts → marqueurs) ; ce
   composant remplace les marqueurs au rendu. Graphiques en HTML/CSS, construits au build depuis le jeu de données
   (src/data/etude-fiduciaire.json, généré par scripts/etude-fiduciaire.mjs), sans bibliothèque ni JavaScript :
   - une barre horizontale par année, origine à zéro, une seule teinte (une seule série par graphique) ;
   - le graphique EST un tableau (<table>, en-têtes de ligne et de colonne) : valeurs lisibles sans couleur, au lecteur
     d'écran, à l'impression et sans CSS ; aucune largeur fixe (DES-60), texte ≥ 14 px ;
   - légende : titre, période et source (tableau OFS, état de la base) tirés du jeu de données.
   Identifiant de graphique ou marqueur d'encadré inconnu, encadré non fermé : le build échoue. */
import { Fragment } from "react";
import jeu from "@/data/etude-fiduciaire.json";
import { getT } from "@/lib/i18n";
import { MARQUE_BLOC } from "@/lib/jetons";
import type { Locale } from "@/lib/site";
import { typo } from "@/lib/typo";
import { formatDate } from "../blocks";
import "./etude.css";
import { FiltreTableau } from "./filtre-tableau";
import { FORMES_BLOCS, FormesBlocRendu, type FormesBloc } from "./formes";

type Serie = { zone: string; unite: string; source: keyof typeof jeu.sources; points: [number, number][] };
const SERIES = jeu.series as unknown as Record<string, Serie>;

/* Graphiques publiés : identifiant du Markdown → série et libellés (espace de noms i18n « etude »). */
type T = (k: string) => string;
const GRAPHIQUES = {
  "emplois-ch": { serie: "statent.fiduciaire.emplois.ch", titre: (t: T) => t("etude:graphiques.emplois_ch"), colonne: (t: T) => t("etude:colonnes.emplois") },
  "faillites-ch": { serie: "faillites.entreprises.ch", titre: (t: T) => t("etude:graphiques.faillites_ch"), colonne: (t: T) => t("etude:colonnes.faillites") },
} as const;
type GraphiqueId = keyof typeof GRAPHIQUES;

const milliers = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "’");

export function Graphique({ id, locale }: { id: GraphiqueId; locale: Locale }) {
  const t = getT(locale);
  const g = GRAPHIQUES[id];
  const s = SERIES[g.serie];
  if (!s || !s.points.length) throw new Error(`graphique ${id} : série ${g.serie} absente du jeu de données`);
  const src = jeu.sources[s.source];
  const max = Math.max(...s.points.map((p) => p[1]));
  const debut = s.points[0]![0], fin = s.points.at(-1)![0];
  return (
    <figure className="etude-graph" aria-labelledby={`g-${id}`}>
      <figcaption id={`g-${id}`}>
        <span className="etude-graph-t">{typo(locale, `${g.titre(t)}, `)}<span className="nw">{`${debut}–${fin}`}</span></span>
        <span className="etude-graph-s">{typo(locale, `${t("etude:source")} ${src.tableau}, ${t("etude:etat")} ${formatDate(locale, src.etat)}`)}</span>
      </figcaption>
      <table className="etude-barres" aria-labelledby={`g-${id}`}>
        <thead><tr><th scope="col">{t("etude:colonnes.annee")}</th><th scope="col">{g.colonne(t)}</th></tr></thead>
        <tbody>
          {s.points.map(([annee, v]) => (
            <tr key={annee}>
              <th scope="row">{annee}</th>
              <td>
                <span className="etude-ligne"><span className="etude-piste" aria-hidden="true"><span className="etude-barre" style={{ width: `${((v / max) * 100).toFixed(2)}%` }} /></span>
                <span className="etude-val">{milliers(v)}</span></span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/* HTML déjà mis en forme par `rendre` (une seule passe sur tout le corps : appels de notes numérotés d'un bout à l'autre). */
const Prose = ({ html }: { html: string }) =>
  html.trim() ? <div className="prose" dangerouslySetInnerHTML={{ __html: html }} /> : null;

/* Corps d'article : sans marqueur, rendu identique à la prose habituelle. offre : bloc d'offre placé par {{offre:<id>}}
   (guides ; null pour un identifiant inconnu, qui fait échouer le build). */
export function ProseGraphiques({ locale, html: brut, rendre, offre }: { locale: Locale; html: string; rendre: (html: string) => string; offre?: (id: string) => React.ReactNode }) {
  const html = rendre(brut);
  if (!html.includes(MARQUE_BLOC)) return <Prose html={html} />;
  const bloc = new RegExp(`<p>${MARQUE_BLOC}(GRAPHIQUE|ENCADRE)7([a-z0-9-]+)7</p>`, "g");
  /* Encadrés : remplacés dans le HTML (ouvert puis fermé, sans imbrication). */
  let ouvert = false;
  const avecEncadres = html.replace(bloc, (m, k: string, id: string) => {
    if (k !== "ENCADRE") return m;
    if (id === "debut" && !ouvert) { ouvert = true; return '<aside class="etude-encadre">'; }
    if (id === "fin" && ouvert) { ouvert = false; return "</aside>"; }
    throw new Error(`encadré : marqueur « ${id} » inattendu`);
  });
  if (ouvert) throw new Error("encadré non fermé ({{encadre:fin}} manquant)");
  /* Morceaux : prose, puis par emplacement son genre et son identifiant. */
  const morceaux = avecEncadres.split(new RegExp(`<p>${MARQUE_BLOC}(GRAPHIQUE|OFFRE)7([a-z0-9-]+)7</p>`));
  for (const [i, m] of morceaux.entries()) {
    if (i % 3) continue;
    if (m.includes(MARQUE_BLOC)) throw new Error("marqueur de bloc hors paragraphe (une ligne seule attendue)");
    if ((m.match(/<aside /g) ?? []).length !== (m.match(/<\/aside>/g) ?? []).length) throw new Error("graphique placé dans un encadré");
  }
  return (
    <div className="etude-corps">
      {morceaux.map((m, i) => {
        if (i % 3 === 0) return <Prose key={i} html={m} />;
        if (i % 3 === 1) return null;
        if (morceaux[i - 1] === "OFFRE") {
          const bloc = offre?.(m);
          if (!bloc) throw new Error(`offre inconnue : ${m}`);
          return <Fragment key={i}>{bloc}</Fragment>;
        }
        if (m === "filtre-tableau") { const t = getT(locale); return <FiltreTableau key={i} label={t("etude:filtre.label")} compte={t("etude:filtre.compte")} />; }
        if ((FORMES_BLOCS as readonly string[]).includes(m)) return <FormesBlocRendu key={i} id={m as FormesBloc} locale={locale} />;
        if (!Object.hasOwn(GRAPHIQUES, m)) throw new Error(`graphique inconnu : ${m}`);
        return <Graphique key={i} id={m as GraphiqueId} locale={locale} />;
      })}
    </div>
  );
}
