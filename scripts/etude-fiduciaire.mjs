#!/usr/bin/env node
/* Étude « secteur fiduciaire suisse en chiffres » : transforme les extraits bruts de l'OFS (data/ofs/,
   extraits officiels publics) en un jeu de données unique, lu au build (site/src/data/etude-fiduciaire.json) et publié en CSV
   (site/public/donnees/secteur-fiduciaire-suisse.csv). Aucun chiffre n'est saisi à la main : toute valeur vient d'une
   ligne d'extrait. Une cellule masquée (« X ») ou absente (« ... ») fait échouer le script plutôt que d'être comptée 0.
   Usage : node scripts/etude-fiduciaire.mjs [--check] (--check : échoue si les fichiers publiés diffèrent). */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DATA = join(REPO, "data/ofs");
export const SORTIE_JSON = join(REPO, "site/src/data/etude-fiduciaire.json");
export const SORTIE_CSV = join(REPO, "site/public/donnees/secteur-fiduciaire-suisse.csv");

/* CSV entre guillemets de PXWeb et de l'extrait des faillites : champs texte entre "…", nombres nus. */
function lireCsv(fichier, dossier) {
  const lignes = readFileSync(join(dossier, fichier), "utf8").trim().split(/\r?\n/);
  return lignes.map((l) => [...l.matchAll(/"((?:[^"]|"")*)"|([^,]+)/g)].map((m) => (m[1] !== undefined ? m[1].replace(/""/g, "\"") : m[2].trim())));
}
function entier(v, ou) {
  if (!/^\d+$/.test(String(v))) throw new Error(`${ou} : valeur non numérique « ${v} » (cellule masquée ou absente)`);
  return Number(v);
}

export const SOURCES = {
  statent: {
    tableau: "px-x-0602010000_105",
    titre: "OFS, STATENT : unités institutionnelles et emplois selon l'année, le canton et le genre économique (NOGA 2008)",
    url: "https://www.pxweb.bfs.admin.ch/pxweb/fr/px-x-0602010000_105/-/px-x-0602010000_105.px/",
    etat: "2026-08-20",
    consulte_le: "2026-12-22",
  },
  udemo: {
    tableau: "px-x-0602030000_202",
    titre: "OFS, démographie des entreprises (UDEMO) : créations, cessations et population des entreprises actives selon la division économique",
    url: "https://www.pxweb.bfs.admin.ch/pxweb/fr/px-x-0602030000_202/-/px-x-0602030000_202.px/",
    etat: "2026-11-30",
    consulte_le: "2026-12-22",
  },
  faillites: {
    tableau: "T 06.02.03.12",
    titre: "OFS, statistique des poursuites et des faillites : procédures de faillite 2010-2025 (T 06.02.03.12)",
    url: "https://www.bfs.admin.ch/asset/fr/36588847",
    etat: "2026-05-21",
    consulte_le: "2026-12-22",
  },
};

/* dossier : extraits bruts (paramètre pour les tests de données altérées). */
export function construire(dossier = DATA) {
  const series = {};
  const ajouter = (id, zone, unite, source, points) => { series[id] = { zone, unite, source, points }; };

  /* STATENT : colonnes Année, Canton, Genre économique, Unités institutionnelles, Emplois, Emplois femmes, EPT. */
  const statent = lireCsv("statent-unites-institutionnelles-692000.csv", dossier);
  const [tete, ...lignes] = statent;
  const col = (nom) => { const i = tete.indexOf(nom); if (i < 0) throw new Error(`STATENT : colonne « ${nom} » absente`); return i; };
  const ZONES = { Suisse: "CH", "Genève": "GE", Vaud: "VD" };
  const GENRES = { "692000 Activités comptables, fiduciaires": "fiduciaire", "Genre économique - total": "total" };
  const MESURES = { "Unités institutionnelles": "unites", Emplois: "emplois", "Emplois femmes": "emplois_femmes", "Equivalents plein temps": "ept" };
  const acc = {};
  for (const l of lignes) {
    const zone = ZONES[l[col("Canton")]], genre = GENRES[l[col("Genre économique")]];
    if (!zone || !genre) continue;
    const annee = entier(l[col("Année")], "STATENT année");
    for (const [nom, mesure] of Object.entries(MESURES)) {
      const id = `statent.${genre}.${mesure}.${zone.toLowerCase()}`;
      (acc[id] ??= { zone, unite: mesure === "unites" ? "unites" : mesure === "ept" ? "ept" : "emplois", points: [] }).points.push([annee, entier(l[col(nom)], `STATENT ${id} ${annee}`)]);
    }
  }
  /* Parcourir le produit attendu, même si un canton ou un genre manque entièrement. */
  for (const zone of Object.values(ZONES)) for (const genre of Object.values(GENRES)) for (const mesure of Object.values(MESURES)) {
    const id = `statent.${genre}.${mesure}.${zone.toLowerCase()}`;
    if (!acc[id]) throw new Error(`STATENT : série ${id} absente`);
    const points = acc[id].points.sort((a, b) => a[0] - b[0]);
    for (let annee = 2011; annee <= 2024; annee++) {
      const n = points.filter(([a]) => a === annee).length;
      if (n !== 1) throw new Error(`STATENT : ${id} en ${annee} : ${n} observations au lieu d'une`);
    }
    if (points.length !== 2024 - 2011 + 1) throw new Error(`STATENT : ${id} hors période 2011-2024`);
  }
  for (const [id, s] of Object.entries(acc)) ajouter(id, s.zone, s.unite, "statent", s.points);

  /* UDEMO, division 69 (activités juridiques et comptables), Suisse : somme des quatre classes de taille, refusée si
     une cellule est masquée ; cessations non retenues (dernières années non publiées). */
  const udemo = lireCsv("udemo-division-69.csv", dossier);
  const annees = udemo[0].slice(3).map((a) => entier(a, "UDEMO année"));
  /* Années uniques, consécutives et croissantes ; toute cellule est un entier, « X » (masquée) ou « ... » (non
     disponible) : autre chose signale un extrait corrompu. */
  annees.forEach((a, i) => { if (i > 0 && a !== annees[i - 1] + 1) throw new Error(`UDEMO : années non consécutives (${annees.join(", ")})`); });
  /* Bornes : la série UDEMO actuelle commence en 2013 (rupture de série de l'OFS) et doit couvrir l'année 2024 publiée. */
  if (annees[0] !== 2013 || annees.at(-1) < 2024) throw new Error(`UDEMO : années ${annees[0]}-${annees.at(-1)} au lieu de 2013-2024 ou plus`);
  for (const l of udemo.slice(1)) for (const c of l.slice(3)) if (!/^(\d+|X|\.\.\.)$/.test(c)) throw new Error(`UDEMO : cellule inattendue « ${c} » (${l[0]}, ${l[2]})`);
  const CLASSES = ["1 emploi", "2 à 4 emplois", "5 à 9 emplois", "10 emplois ou plus"];
  /* Exactement les quatre classes de taille, une ligne chacune, division 69, une colonne par année : sinon la somme
     serait fausse sans erreur visible. */
  const classes = (unite) => {
    const ls = udemo.slice(1).filter((l) => l[0] === unite);
    const noms = ls.map((l) => l[2]).sort();
    if (JSON.stringify(noms) !== JSON.stringify([...CLASSES].sort())) throw new Error(`UDEMO : ${unite} : classes de taille ${noms.join(" | ")} au lieu de ${CLASSES.join(" | ")}`);
    for (const l of ls) {
      if (!l[1].startsWith("69 ")) throw new Error(`UDEMO : ${unite} : division « ${l[1]} » au lieu de 69`);
      if (l.length !== 3 + annees.length) throw new Error(`UDEMO : ${unite} ${l[2]} : ${l.length - 3} colonnes pour ${annees.length} années`);
    }
    return ls;
  };
  const somme = (unite, debut = annees[0]) => {
    const ls = classes(unite);
    return annees.filter((a) => a >= debut).map((a) => {
      const i = annees.indexOf(a);
      return [a, ls.reduce((t, l) => t + entier(l[3 + i], `UDEMO ${unite} ${a} ${l[2]}`), 0)];
    });
  };
  ajouter("udemo.division69.entreprises_actives.ch", "CH", "entreprises", "udemo", somme("Population des entreprises actives"));
  /* Classe « 10 emplois ou plus » masquée avant 2022. Toute nouvelle suppression exige une révision explicite. */
  ajouter("udemo.division69.creations.ch", "CH", "entreprises", "udemo", somme("Créations d'entreprises", 2022));
  const un = classes("Population des entreprises actives").find((l) => l[2] === "1 emploi");
  ajouter("udemo.division69.entreprises_1_emploi.ch", "CH", "entreprises", "udemo", annees.map((a, i) => [a, entier(un[3 + i], "UDEMO 1 emploi")]));

  /* Faillites (T 06.02.03.12), Suisse, toutes branches : la statistique ne publie pas de ventilation par branche. */
  const f = lireCsv("ofs-t-06.02.03.12-procedures-faillite-2010-2025.csv", dossier);
  const af = f[0].slice(1).map((a) => entier(a, "faillites année"));
  af.forEach((a, i) => { if (i > 0 && a !== af[i - 1] + 1) throw new Error(`faillites : années non consécutives (${af.join(", ")})`); });
  if (af[0] !== 2010 || af.at(-1) < 2025) throw new Error(`faillites : années ${af[0]}-${af.at(-1)} au lieu de 2010-2025 ou plus`);
  const ligne = (debut) => { const l = f.find((x) => x[0].startsWith(debut)); if (!l) throw new Error(`faillites : ligne « ${debut} » absente`); return af.map((a, i) => [a, entier(l[1 + i], `faillites ${debut} ${a}`)]); };
  ajouter("faillites.entreprises.ch", "CH", "procedures", "faillites", ligne("dont faillites d'entreprises"));
  ajouter("faillites.declarations.ch", "CH", "procedures", "faillites", ligne("Nombre de déclarations de faillite"));

  return { genere_par: "scripts/etude-fiduciaire.mjs", sources: SOURCES, series };
}

export function versCsv(jeu) {
  const out = ["serie,zone,annee,valeur,unite,source_ofs,url_source"];
  for (const [id, s] of Object.entries(jeu.series))
    for (const [a, v] of s.points) out.push([id, s.zone, a, v, s.unite, jeu.sources[s.source].tableau, jeu.sources[s.source].url].join(","));
  return out.join("\n") + "\n";
}

export const versJson = (jeu) => JSON.stringify(jeu, null, 1) + "\n";

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const jeu = construire();
  const json = versJson(jeu), csv = versCsv(jeu);
  if (process.argv.includes("--check")) {
    const ok = readFileSync(SORTIE_JSON, "utf8") === json && readFileSync(SORTIE_CSV, "utf8") === csv;
    if (!ok) { console.error("etude-fiduciaire : fichiers publiés différents des extraits (relancer node scripts/etude-fiduciaire.mjs)"); process.exit(1); }
    console.log("etude-fiduciaire : jeu de données à jour");
  } else {
    mkdirSync(dirname(SORTIE_CSV), { recursive: true });
    writeFileSync(SORTIE_JSON, json);
    writeFileSync(SORTIE_CSV, csv);
    console.log(`etude-fiduciaire : ${Object.keys(jeu.series).length} séries écrites`);
  }
}
