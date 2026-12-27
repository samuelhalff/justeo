#!/usr/bin/env node
/* Indice des formes juridiques des nouvelles inscriptions au registre du commerce, toute la Suisse, par trimestre.
   Source : Feuille officielle suisse du commerce (FOSC), API publique d'amtsblattportal.ch, rubrique HR01
   (« Nouvelles inscriptions »). Pour chaque trimestre : liste des publications HR01 par mois (date de publication FOSC),
   puis lecture de chaque publication (XML) pour sa forme juridique (code à 4 chiffres, nomenclature de l'OFS) et son
   canton. Aucun chiffre n'est saisi à la main.
   Garde-fous : le script échoue si le nombre de publications listées d'un mois diffère du total annoncé par l'API, si
   une publication n'a pas de forme juridique lisible, ou si un code n'est pas dans la table ci-dessous.
   Charge : au plus PARALLELE requêtes simultanées et REQ_PAR_S départs par seconde, User-Agent générique ; chaque publication lue
   est mise en cache (hors dépôt) et n'est plus jamais redemandée.
   Usage :
     node scripts/indice-formes-juridiques.mjs --jusqua 2026-T3 [--depuis 2025-T1]   (collecte + fichiers publiés)
     node scripts/indice-formes-juridiques.mjs --check   (échoue si les fichiers publiés diffèrent de ceux recalculés
                                                          depuis le cache ; sans cache, ne fait rien)
   Cache : $JUSTEO_HR01_CACHE ou ~/.cache/justeo-hr01 (un fichier JSONL par mois). */
import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SORTIE_JSON = join(REPO, "site/src/data/formes-juridiques.json");
export const SORTIE_CSV = join(REPO, "site/public/donnees/formes-juridiques-nouvelles-entreprises.csv");
const CACHE = process.env.JUSTEO_HR01_CACHE || join(homedir(), ".cache/justeo-hr01");
const API = "https://amtsblattportal.ch/api/v1/publications";
const UA = "Mozilla/5.0 (compatible; open-data-client)";
const REQ_PAR_S = 8;
const PARALLELE = 3;
const DELAI_MS = 20000;
const TAILLE_PAGE = 500;

/* Codes de forme juridique (nomenclature OFS des formes juridiques, schéma HR01 de la FOSC) → catégorie publiée.
   Les catégories « autres » regroupent les formes rares. Correspondance contrôlée le 25.12.2026 sur des publications
   de juillet 2026 (texte « Nouvelle société anonyme » pour 0106, « Nouvelle entreprise individuelle » pour 0101,
   « Nouvelle succursale de … Sàrl » pour 0151, etc.). */
export const CODES = {
  "0101": "ei", // entreprise individuelle
  "0103": "snc", // société en nom collectif
  "0104": "scm", // société en commandite
  "0105": "autre", // société en commandite par actions
  "0106": "sa", // société anonyme
  "0107": "sarl", // société à responsabilité limitée
  "0108": "coop", // société coopérative
  "0109": "assoc", // association
  "0110": "fond", // fondation
  "0111": "succ_etr", // succursale d'une société étrangère
  "0113": "autre", // forme juridique particulière
  "0114": "autre", // société en commandite de placements collectifs
  "0115": "autre", // SICAV
  "0116": "autre", // SICAF
  "0117": "autre", // institut de droit public
  "0118": "autre", // procuration non commerciale
  "0119": "autre", // indivision
  "0151": "succ_ch", // succursale suisse
};
export const CATEGORIES = ["ei", "sarl", "sa", "snc", "scm", "coop", "assoc", "fond", "succ_ch", "succ_etr", "autre"];
export const CANTONS = ["AG", "AI", "AR", "BE", "BL", "BS", "FR", "GE", "GL", "GR", "JU", "LU", "NE", "NW", "OW", "SG", "SH", "SO", "SZ", "TG", "TI", "UR", "VD", "VS", "ZG", "ZH"];

/* Créneaux réservés de façon synchrone : au plus REQ_PAR_S départs par seconde, quel que soit le nombre de lectures en
   cours (au plus PARALLELE). Une requête sans réponse après DELAI_MS est abandonnée puis retentée. */
let prochain = 0;
async function get(url, type) {
  for (let essai = 1; ; essai++) {
    const creneau = Math.max(Date.now(), prochain);
    prochain = creneau + 1000 / REQ_PAR_S;
    if (creneau > Date.now()) await new Promise((r) => setTimeout(r, creneau - Date.now()));
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, Accept: type }, signal: AbortSignal.timeout(DELAI_MS) });
      if (r.ok) return type.includes("json") ? r.json() : r.text();
      if (r.status < 500 && r.status !== 429) throw new Error(`${r.status} ${url}`);
      if (essai >= 5) throw new Error(`${r.status} ${url} (5 essais)`);
    } catch (e) {
      if (essai >= 5 || /^\d{3} /.test(e.message)) throw e;
      console.error(`nouvel essai (${e.name}) : ${url}`);
    }
    await new Promise((r) => setTimeout(r, 2000 * essai));
  }
}

export const trimestreDe = (date) => `${date.slice(0, 4)}-T${Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1}`;
function trimestres(depuis, jusqua) {
  const out = [];
  let [a, t] = depuis.split("-T").map(Number);
  const [a2, t2] = jusqua.split("-T").map(Number);
  while (a < a2 || (a === a2 && t <= t2)) {
    out.push(`${a}-T${t}`);
    if (++t > 4) { t = 1; a++; }
  }
  return out;
}
const moisDe = (trim) => {
  const [a, t] = trim.split("-T").map(Number);
  return [0, 1, 2].map((i) => `${a}-${String((t - 1) * 3 + 1 + i).padStart(2, "0")}`);
};
const finDeMois = (m) => { const [a, mo] = m.split("-").map(Number); return `${m}-${String(new Date(Date.UTC(a, mo, 0)).getUTCDate()).padStart(2, "0")}`; };

function lireCache(mois) {
  const f = join(CACHE, `${mois}.jsonl`);
  const m = new Map();
  if (existsSync(f)) for (const l of readFileSync(f, "utf8").split("\n")) if (l) { const o = JSON.parse(l); m.set(o.id, o); }
  return m;
}
const listeFichier = (mois) => join(CACHE, `${mois}.liste.json`);

async function collecterMois(mois) {
  mkdirSync(CACHE, { recursive: true });
  const debut = `${mois}-01`, fin = finDeMois(mois);
  let liste = existsSync(listeFichier(mois)) ? JSON.parse(readFileSync(listeFichier(mois), "utf8")) : null;
  if (!liste || !liste.complet) {
    const ids = [];
    let total = null;
    for (let page = 0; total === null || page * TAILLE_PAGE < total; page++) {
      const q = `${API}?publicationStates=PUBLISHED&subRubrics=HR01&publicationDate.start=${debut}&publicationDate.end=${fin}&pageRequest.page=${page}&pageRequest.size=${TAILLE_PAGE}`;
      const d = await get(q, "application/json");
      total = d.total;
      for (const p of d.content) ids.push({ id: p.meta.id, date: p.meta.publicationDate.slice(0, 10), cantons: p.meta.cantons ?? [] });
    }
    const uniques = [...new Map(ids.map((x) => [x.id, x])).values()];
    if (uniques.length !== total) throw new Error(`${mois} : ${uniques.length} publications listées, l'API en annonce ${total}`);
    /* Un mois encore ouvert n'est pas figé : sa liste sera relue au prochain passage. */
    liste = { mois, total, complet: fin < new Date().toISOString().slice(0, 10), ids: uniques };
    writeFileSync(listeFichier(mois), JSON.stringify(liste));
  }
  const cache = lireCache(mois);
  const f = join(CACHE, `${mois}.jsonl`);
  let n = 0;
  const reste = liste.ids.filter((p) => !cache.has(p.id));
  const lire = async () => {
    for (let p = reste.shift(); p; p = reste.shift()) {
      const xml = await get(`${API}/${p.id}/xml`, "application/xml");
      const forme = xml.match(/<company>[\s\S]*?<legalForm>(\d{4})<\/legalForm>/)?.[1] ?? null;
      const uid = xml.match(/<company>[\s\S]*?<uid>(CHE-[\d.]+)<\/uid>/)?.[1] ?? null;
      appendFileSync(f, JSON.stringify({ id: p.id, date: p.date, cantons: p.cantons, forme, uid }) + "\n");
      if (++n % 1000 === 0) console.error(`${mois} : ${n} publications lues`);
    }
  };
  await Promise.all(Array.from({ length: PARALLELE }, lire));
  return liste;
}

/* Agrégation d'un trimestre depuis le cache. Dédoublonnage : une même IDE publiée deux fois en HR01 dans le trimestre
   (publication rectifiée) n'est comptée qu'une fois ; une publication sans IDE est comptée telle quelle. */
export function agreger(trim) {
  const vus = new Set();
  let total = 0, doublons = 0, totalApi = 0;
  const parForme = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
  const parCanton = {};
  for (const mois of moisDe(trim)) {
    if (!existsSync(listeFichier(mois))) throw new Error(`${mois} : pas encore collecté`);
    const liste = JSON.parse(readFileSync(listeFichier(mois), "utf8"));
    if (!liste.complet) throw new Error(`${mois} : mois incomplet`);
    totalApi += liste.total;
    const cache = lireCache(mois);
    for (const p of liste.ids) {
      const o = cache.get(p.id);
      if (!o) throw new Error(`${mois} : publication ${p.id} non lue`);
      if (!o.forme) throw new Error(`${mois} : publication ${p.id} sans forme juridique`);
      const cat = CODES[o.forme];
      if (!cat) throw new Error(`${mois} : code de forme juridique inconnu ${o.forme} (${p.id})`);
      if (o.uid) { if (vus.has(o.uid)) { doublons++; continue; } vus.add(o.uid); }
      const canton = o.cantons[0];
      if (!CANTONS.includes(canton)) throw new Error(`${mois} : canton inattendu « ${canton} » (${p.id})`);
      total++;
      parForme[cat]++;
      parCanton[canton] ??= Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
      parCanton[canton][cat]++;
    }
  }
  const [a, t] = trim.split("-T").map(Number);
  const m = moisDe(trim);
  return { trimestre: trim, annee: a, numero: t, debut: `${m[0]}-01`, fin: finDeMois(m[2]), publications: totalApi, doublons, total, parForme, parCanton: Object.fromEntries(CANTONS.filter((c) => parCanton[c]).map((c) => [c, parCanton[c]])) };
}

export function fichiers(series) {
  const json = {
    source: {
      titre: "Feuille officielle suisse du commerce (FOSC), rubrique HR01 « Nouvelles inscriptions »",
      url: "https://amtsblattportal.ch",
      api: API,
    },
    categories: CATEGORIES,
    codes: CODES,
    trimestres: series,
  };
  const lignes = ["trimestre,canton,forme,nombre"];
  for (const s of series) {
    for (const c of CATEGORIES) lignes.push(`${s.trimestre},CH,${c},${s.parForme[c]}`);
    lignes.push(`${s.trimestre},CH,total,${s.total}`);
    for (const [k, v] of Object.entries(s.parCanton)) for (const c of CATEGORIES) lignes.push(`${s.trimestre},${k},${c},${v[c]}`);
  }
  return { json: JSON.stringify(json, null, 2) + "\n", csv: lignes.join("\n") + "\n" };
}

async function main() {
  const args = process.argv.slice(2);
  const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  if (args.includes("--check")) {
    if (!existsSync(SORTIE_JSON)) throw new Error(`${SORTIE_JSON} absent`);
    const publie = JSON.parse(readFileSync(SORTIE_JSON, "utf8"));
    if (!existsSync(CACHE)) { console.log("indice-formes-juridiques : pas de cache local, contrôle ignoré"); return; }
    const { json, csv } = fichiers(publie.trimestres.map((s) => agreger(s.trimestre)));
    if (json !== readFileSync(SORTIE_JSON, "utf8") || csv !== readFileSync(SORTIE_CSV, "utf8")) throw new Error("fichiers publiés différents du recalcul depuis le cache");
    console.log("indice-formes-juridiques : fichiers publiés conformes au cache");
    return;
  }
  const jusqua = val("--jusqua");
  if (!/^\d{4}-T[1-4]$/.test(jusqua ?? "")) throw new Error("--jusqua AAAA-Tn requis");
  const depuis = val("--depuis") ?? (existsSync(SORTIE_JSON) ? JSON.parse(readFileSync(SORTIE_JSON, "utf8")).trimestres[0].trimestre : jusqua);
  const liste = trimestres(depuis, jusqua);
  /* Collecte du plus récent au plus ancien : le dernier trimestre est disponible en premier. */
  for (const t of [...liste].reverse()) for (const m of moisDe(t)) { const l = await collecterMois(m); console.error(`${m} : ${l.total} publications HR01`); }
  const series = liste.map(agreger);
  const { json, csv } = fichiers(series);
  mkdirSync(dirname(SORTIE_CSV), { recursive: true });
  writeFileSync(SORTIE_JSON, json);
  writeFileSync(SORTIE_CSV, csv);
  for (const s of series) console.log(`${s.trimestre} : ${s.total} nouvelles inscriptions (${s.doublons} doublons écartés), EI ${s.parForme.ei}, Sàrl ${s.parForme.sarl}, SA ${s.parForme.sa}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(`indice-formes-juridiques : ${e.message}`); process.exit(1); });
