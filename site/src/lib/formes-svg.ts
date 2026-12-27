/* Graphique SVG autonome de l'indice des formes juridiques (/donnees/formes-juridiques-<langue>.svg), à intégrer sur un
   autre site avec <img> (le site refuse l'affichage en iframe). Barres empilées à 100 % par trimestre, valeurs écrites,
   titre, source et adresse de la page dans l'image. Construit au build depuis le jeu de données. */
import { GROUPES, libelleTrimestre, parts, TRIMESTRES, type Groupe } from "./formes-juridiques.ts";
import { getT } from "./i18n.ts";
import { abs, type Locale } from "./site.ts";
import { hrefFor } from "./routes.ts";

export const COULEURS: Record<Groupe, string> = { ei: "#6A1B2A", sarl: "#C98F99", sa: "#5A5153", personnes: "#A39A9C", autres: "#E8E2E2" };
const TEXTE_CLAIR: Record<Groupe, boolean> = { ei: true, sarl: false, sa: true, personnes: false, autres: false };

/* Libellés des groupes : clés i18n littérales (règle du dépôt). */
export const libellesGroupes = (t: (k: string) => string): Record<Groupe, string> => ({
  ei: t("etude:formes.groupes.ei"), sarl: t("etude:formes.groupes.sarl"), sa: t("etude:formes.groupes.sa"),
  personnes: t("etude:formes.groupes.personnes"), autres: t("etude:formes.groupes.autres"),
});

const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const nombre = (l: Locale, n: number) => new Intl.NumberFormat(`${l}-CH`, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(n);

export function svgFormes(l: Locale): string {
  const t = getT(l);
  const W = 720, gauche = 92, droite = 16, haut = 84, ligne = 34, barre = 22;
  const largeur = W - gauche - droite;
  const H = haut + TRIMESTRES.length * ligne + 44;
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d" font-family="Helvetica, Arial, sans-serif">`);
  out.push(`<title id="t">${echapper(t("etude:formes.titreSerie"))}</title><desc id="d">${echapper(t("etude:formes.alt"))}</desc>`);
  out.push(`<rect width="${W}" height="${H}" fill="#FFFFFF"/>`);
  out.push(`<text x="16" y="26" font-size="16" font-weight="600" fill="#1E1A1C">${echapper(t("etude:formes.titreSerie"))}</text>`);
  const libs = libellesGroupes(t);
  let x = 16;
  for (const g of GROUPES) {
    const lib = libs[g];
    out.push(`<rect x="${x}" y="44" width="12" height="12" fill="${COULEURS[g]}" stroke="#CFC6C7"/><text x="${x + 17}" y="54" font-size="12" fill="#1E1A1C">${echapper(lib)}</text>`);
    x += 17 + lib.length * 6.6 + 16;
  }
  TRIMESTRES.forEach((q, i) => {
    const y = haut + i * ligne;
    const p = parts(q.parForme);
    out.push(`<text x="${gauche - 10}" y="${y + barre / 2 + 4}" font-size="13" text-anchor="end" fill="#1E1A1C">${echapper(libelleTrimestre(l, q, true))}</text>`);
    let x0 = gauche;
    for (const g of GROUPES) {
      const w = (p[g] / 100) * largeur;
      if (w <= 0) continue;
      out.push(`<rect x="${x0.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${barre}" fill="${COULEURS[g]}"/>`);
      if (w > 40) out.push(`<text x="${(x0 + w / 2).toFixed(1)}" y="${y + barre / 2 + 4}" font-size="12" text-anchor="middle" fill="${TEXTE_CLAIR[g] ? "#FFFFFF" : "#1E1A1C"}">${nombre(l, p[g])} %</text>`);
      x0 += w;
    }
  });
  out.push(`<text x="16" y="${H - 22}" font-size="11" fill="#5A5153">${echapper(t("etude:formes.source"))}</text>`);
  out.push(`<text x="16" y="${H - 8}" font-size="11" fill="#5A5153">${echapper(abs(hrefFor("guide-formes-juridiques", l)))}</text>`);
  out.push("</svg>");
  return out.join("\n") + "\n";
}
