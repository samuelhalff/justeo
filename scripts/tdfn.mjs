#!/usr/bin/env node
// Taux de la dette fiscale nette par branche et activité : jeu de données du tableau {{tableau:tdfn-2027}}, construit
// depuis le texte officiel de l'ordonnance de l'AFC (RS 641.202.62), en français et en allemand, tel que Fedlex le
// publie (fichiers HTML de data/fedlex/, téléchargés sans modification). Aucune valeur n'est saisie à la main.
//   node scripts/tdfn.mjs            écrit site/src/data/tableaux/tdfn-2027.json
// Après une nouvelle version de l'ordonnance : remplacer les deux fichiers de data/fedlex/, adapter SOURCE, relancer,
// puis les tests (tests/unit/tableaux.test.mts compare le fichier publié à la régénération).
// Il n'existe pas de version anglaise officielle : la page anglaise reprend les libellés français.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = resolve(import.meta.dirname, "..");
export const SORTIE = join(RACINE, "site/src/data/tableaux/tdfn-2027.json");
export const SOURCE = {
  rs: "641.202.62",
  etat: "2025-01-01",
  date_checked: "2027-01-02",
  fr: { fichier: "data/fedlex/rs641.202.62_20250101_fr.html", url: "https://www.fedlex.admin.ch/eli/cc/2024/500/fr", titre: "Ordonnance de l'AFC sur la valeur des taux de la dette fiscale nette par branche et activité (RS 641.202.62)" },
  de: { fichier: "data/fedlex/rs641.202.62_20250101_de.html", url: "https://www.fedlex.admin.ch/eli/cc/2024/500/de", titre: "Verordnung der ESTV über die Höhe der Saldosteuersätze nach Branchen und Tätigkeiten (SR 641.202.62)" },
};

const ENTITES = { "&nbsp;": " ", "&#160;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "’", "&apos;": "’" };
const texte = (html) => html.replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/gi, (e) => {
  if (e in ENTITES) return ENTITES[e];
  const n = /^&#(x[0-9a-f]+|\d+);$/i.exec(e)?.[1];
  if (n) return String.fromCodePoint(n[0].toLowerCase() === "x" ? parseInt(n.slice(1), 16) : Number(n));
  throw new Error(`entité HTML inconnue : ${e}`);
}).replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

/* Lignes de l'annexe : <tr><td>libellé</td><td>taux %</td></tr>. Toute ligne inattendue fait échouer la construction. */
export function lire(langue, html) {
  const annexe = html.slice(html.indexOf('id="annex"'));
  if (annexe.length === html.length + 1 || !annexe.includes("<table")) throw new Error(`${langue} : annexe introuvable`);
  const table = /<table[\s\S]*?<\/table>/.exec(annexe)?.[0] ?? "";
  const lignes = [];
  for (const [, tr] of table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    if (/<th[\s>]/.test(tr)) continue;
    const cellules = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => texte(m[1]));
    if (cellules.length !== 2) throw new Error(`${langue} : ligne à ${cellules.length} cellules`);
    const [libelle, taux] = cellules;
    const m = /^(\d),(\d) %$/.exec(taux);
    if (!libelle || !m) throw new Error(`${langue} : ligne illisible « ${libelle} | ${taux} »`);
    lignes.push({ libelle, taux: `${m[1]}.${m[2]}` });
  }
  return lignes;
}

export function construire() {
  const fr = lire("fr", readFileSync(join(RACINE, SOURCE.fr.fichier), "utf8"));
  const de = lire("de", readFileSync(join(RACINE, SOURCE.de.fichier), "utf8"));
  const parTaux = (l) => JSON.stringify(Object.entries(Object.groupBy(l, (x) => x.taux)).map(([t, x]) => [t, x.length]).sort());
  if (fr.length !== de.length || parTaux(fr) !== parTaux(de)) throw new Error("les versions française et allemande ne comptent pas les mêmes taux");
  const ligne = (langues, source) => ({ libelle, taux }) => ({
    activite: Object.fromEntries(langues.map((l) => [l, libelle])),
    taux: { fr: `${taux.replace(".", ",")} %`, en: `${taux} %`, de: `${taux} %` },
    taux_num: Number(taux),
    langues,
    source_url: source.url,
  });
  return {
    id: "tdfn-2027",
    fichier: "taux-dette-fiscale-nette-2027.csv",
    source: SOURCE,
    colonnes: [
      { cle: "activite", titre: { fr: "Branche ou activité", en: "Branch or activity (official French wording)", de: "Branche oder Tätigkeit" } },
      { cle: "taux", titre: { fr: "Taux de la dette fiscale nette", en: "Net tax rate", de: "Saldosteuersatz" } },
    ],
    lignes: [...fr.map(ligne(["fr", "en"], SOURCE.fr)), ...de.map(ligne(["de"], SOURCE.de))],
  };
}
export const versJson = (jeu) => JSON.stringify(jeu, null, 1) + "\n";

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const jeu = construire();
  writeFileSync(SORTIE, versJson(jeu));
  console.log(`${SORTIE} : ${jeu.lignes.length} lignes (${jeu.lignes.filter((l) => l.langues.includes("fr")).length} par langue)`);
}
