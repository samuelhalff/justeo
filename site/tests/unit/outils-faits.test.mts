// Faits des outils (src/data/facts/*.ts) : source officielle https, date de vérification, et concordance avec le
// registre de faits PUBLIÉ (src/data/facts.json), rattachement obligatoire, échéances.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ANNEES_SOCIAL, anneeSocialePour, faitsSociaux, social } from "../../src/data/facts/social.ts";
import { creationFacts } from "../../src/data/facts/creation-2026.ts";
import { CLE_TRANSFERT, effacerTransfert, ID_TRANSFERT_RE, lienContact, lireTransfert, memeTransfert, nouvelIdTransfert, transfertEnPlace, purgerTransfert, RESUME_MAX, transmettre, TRANSFERT_MS } from "../../src/lib/outils/contact.ts";

const OFFICIELS = /^https:\/\/(?:www\.)?(?:fedlex\.admin\.ch|ahv-iv\.ch|ge\.ch|silgeneve\.ch|ocas\.ch|vd\.ch|caisseavsvaud\.ch|bsv\.admin\.ch|estv\.admin\.ch|kmu\.admin\.ch)\//;
/* Toutes les tables annuelles du calculateur (contre-revue Codex M14 : jamais la seule table 2026). */
const faitsAnnee = (a: number) => faitsSociaux(social(a));
const faits = [...ANNEES_SOCIAL.flatMap(faitsAnnee), ...creationFacts()];

test("chaque fait a une source officielle https, une base légale et une date de vérification", () => {
  assert.ok(faits.length >= 30);
  for (const f of faits) {
    assert.match(f.source, OFFICIELS, f.ref);
    assert.ok(f.ref.trim().length > 3, f.source);
    assert.match(f.checked, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Number.isFinite(f.value) && f.value > 0, f.ref);
  }
});

/* Registre PUBLIÉ (site/src/data/facts.json, celui que les pages citent), toujours présent : aucun saut possible
   (revue Codex M14). Chaque valeur rattachée doit y exister, vérifiée, égale et non échue. */
const REGISTRE = join(import.meta.dirname, "..", "..", "src", "data", "facts.json");
const reg = JSON.parse(readFileSync(REGISTRE, "utf8")) as { faits: { id: string; value: string; status: string; valid_from?: string; valid_until?: string }[] };
const aujourdhui = new Date().toISOString().slice(0, 10);
const nombre = (v: string) => Number(v.replace(/[\s \u202f']/g, "").replace(",", "."));

/* Chaque table est comparée au registre sur SA PROPRE période : le fait rattaché doit être en vigueur pendant l'année de
   la table (valid_from ≤ 31.12, valid_until ≥ 01.01), quelle que soit la date d'exécution du test (reprises CI de
   janvier comprises). */
/* Valeur du registre : nombre ; tranche « 25–34 » → borne inférieure (âge à partir duquel) ; texte non chiffré → la
   valeur du calculateur doit être justifiée par une « lecture » écrite à côté du fait. */
function concordance(liste: { registry?: string; value: number; lecture?: string }[], annee?: number) {
  for (const f of liste.filter((x) => x.registry)) {
    const r = reg.faits.find((x) => x.id === f.registry);
    assert.ok(r, `${f.registry} absent du registre publié`);
    assert.ok(["VERIFIED", "DISCREPANCY"].includes(r.status), `${f.registry} : statut ${r.status}`);
    const tranche = /^(\d+)\s*[–-]\s*\d+$/.exec(r.value.trim());
    if (tranche) assert.equal(Number(tranche[1]), f.value, `${f.registry} : tranche ${r.value}, borne ${f.value}`);
    else if (Number.isNaN(nombre(r.value))) assert.ok(f.lecture && f.lecture.length > 10, `${f.registry} : registre non chiffré, « lecture » requise`);
    else assert.equal(nombre(r.value), f.value, `${f.registry} : registre ${r.value} ≠ ${f.value}`);
    if (annee !== undefined) {
      assert.ok((r.valid_from ?? "0000-01-01") <= `${annee}-12-31`, `${f.registry} : pas encore en vigueur en ${annee}`);
      assert.ok((r.valid_until ?? "9999-12-31") >= `${annee}-01-01`, `${f.registry} : échu avant ${annee}`);
    } else if (r.valid_until) assert.ok(r.valid_until >= aujourdhui, `${f.registry} : échu le ${r.valid_until}`);
  }
}

test("concordance avec le registre publié (src/data/facts.json), table par table et période par période", () => {
  assert.ok(existsSync(REGISTRE));
  for (const a of ANNEES_SOCIAL) concordance(faitsAnnee(a), a);
  concordance(creationFacts());
});

/* Rattachement obligatoire : une valeur réglementaire nouvelle sans « registry » fait échouer le test. Les valeurs
   encore sans rattachement sont listées une à une (liste qui ne peut que diminuer : chaque entrée ajoutée au registre
   par le responsable des faits doit en être retirée, le test le vérifie). */
const SANS_REGISTRE = new Set<string>([]); // vide depuis le 22.12.2026 : toute valeur est rattachée
test("rattachement au registre obligatoire (liste d'exceptions décroissante)", () => {
  const sans = faits.filter((f) => !f.registry).map((f) => `${f.ref}|${f.value}`);
  for (const k of sans) assert.ok(SANS_REGISTRE.has(k), `valeur réglementaire sans rattachement au registre : ${k}`);
  for (const k of SANS_REGISTRE) assert.ok(sans.includes(k), `« ${k} » est désormais rattachée (ou a changé) : la retirer de SANS_REGISTRE`);
});

test("échéance des calculateurs : la table proposée par défaut est celle de l'année en cours", () => {
  const an = Number(aujourdhui.slice(0, 4));
  assert.equal(anneeSocialePour(aujourdhui), an, `aucun barème social ${an} : mettre à jour les faits du calculateur`);
  assert.equal(social(an).year, an);
});

test("lien de contact : prestation présélectionnée seulement si c'est un identifiant de la liste (revue du 23.12)", () => {
  assert.equal(lienContact("/fr/contact/", "estimation-honoraires", "tva"), "/fr/contact/?outil=estimation-honoraires&prestation=tva");
  assert.equal(lienContact("/fr/contact/", "estimation-honoraires"), "/fr/contact/?outil=estimation-honoraires");
  assert.equal(lienContact("/fr/contact/", "estimation-honoraires", "x&y=1"), "/fr/contact/?outil=estimation-honoraires");
  assert.equal(lienContact("/fr/contact/", "estimation-honoraires", "service-inexistant"), "/fr/contact/?outil=estimation-honoraires");
  assert.equal(lienContact("/fr/contact/", "estimation-honoraires", "autre"), "/fr/contact/?outil=estimation-honoraires&prestation=autre");
});

/* Transfert identifié (passe 10, défaut B) : identifiant fixe pour ces tests, porté par l'URL (`t`) à l'arrivée. */
const ID = "idtest0001";
const tx = (o: Parameters<typeof transmettre>[0], r: string, m: number) => transmettre(o, r, m, ID);
const lx = (o: string | null | undefined, m: number, rep?: unknown, se?: (x: string) => void) => lireTransfert(o, m, rep, se, o == null && rep === undefined ? undefined : ID); // rechargement : identifiant gardé dans l'historique

test("lien de contact : URL propre (outil seul), résumé hors URL, écrit au clic, expirant, conservé jusqu'à l'envoi", () => {
  const store = new Map<string, string>();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = { setItem: (k: string, v: string) => store.set(k, v), getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => store.delete(k) };
  const u = new URL(lienContact("/fr/contact/", "charges-sociales"), "https://justeo.ch");
  assert.equal(store.size, 0, "le rendu du lien n'écrit rien");
  tx("charges-sociales", "  Genève ·  25 à 34 ans ", 1000);
  assert.deepEqual(JSON.parse(store.get(CLE_TRANSFERT) ?? "{}"), { outil: "charges-sociales", id: ID, estimation: "Genève · 25 à 34 ans", exp: 1000 + TRANSFERT_MS });
  assert.equal(lx("estimation-honoraires", 2000), undefined, "autre outil");
  assert.equal(store.size, 0, "autre outil : effacé");
  tx("charges-sociales", "x", 1000);
  assert.equal(lx("charges-sociales", 1000 + TRANSFERT_MS + 1), undefined, "résumé expiré");
  tx("charges-sociales", "x", 1000);
  purgerTransfert(1001); assert.equal(store.size, 1, "non expiré : gardé");
  purgerTransfert(1000 + TRANSFERT_MS); assert.equal(store.size, 0, "expiré : effacé");
  tx("charges-sociales", "x", 1000);
  assert.deepEqual(lx("charges-sociales", 2000), { outil: "charges-sociales", estimation: "x", exp: 1000 + TRANSFERT_MS, id: ID });
  /* Décision du 23.12 : conservé au rechargement (URL nettoyée), même expiration, effacé à l'envoi ou sur « Retirer ». */
  assert.equal(JSON.parse(store.get(CLE_TRANSFERT)!).exp, 1000 + TRANSFERT_MS, "expiration jamais prolongée");
  assert.deepEqual(lx(undefined, 3000, 1000 + TRANSFERT_MS), { outil: "charges-sociales", estimation: "x", exp: 1000 + TRANSFERT_MS, id: ID }, "rechargement sans paramètre");
  let annonce: string | undefined;
  assert.equal(lx(undefined, 1000 + TRANSFERT_MS + 1, 1000 + TRANSFERT_MS, (o) => { annonce = o; }), undefined, "rechargement après expiration");
  assert.equal(annonce, "charges-sociales", "expiration au rechargement non annoncée");
  assert.equal(store.size, 0, "expiré : effacé");
  tx("charges-sociales", "x", 1000);
  assert.equal(lx(undefined, 2000, 1000 + TRANSFERT_MS), undefined, "jamais lu par l'outil nommé : pas d'affichage sans paramètre");
  assert.equal(store.size, 1, "mais pas effacé : l'outil peut encore être nommé");
  store.set(CLE_TRANSFERT, JSON.stringify({ outil: "inconnu", estimation: "x", exp: 9e15, lu: true }));
  assert.equal(lx(undefined, 2000, 9e15), undefined, "outil hors liste refusé");
  assert.equal(store.size, 0);
  tx("charges-sociales", "x", 1000); lx("charges-sociales", 2000);
  effacerTransfert(); assert.equal(store.size, 0, "Retirer / envoi réussi");
  /* Nouvelle demande (arrivée sans outil, hors rechargement) : estimation antérieure ni affichée ni conservée. */
  tx("charges-sociales", "x", 1000); lx("charges-sociales", 2000);
  assert.equal(lx(null, 2500, 1000 + TRANSFERT_MS - 1), undefined, "estimation d'une autre entrée d'historique reprise");
  tx("charges-sociales", "x", 1000); lx("charges-sociales", 2000);
  assert.equal(lx(null, 2500), undefined, "estimation antérieure affichée sur une nouvelle demande");
  assert.equal(store.size, 0, "estimation antérieure conservée après une nouvelle demande");
  /* Un formulaire ancien n'efface pas un transfert plus récent (revue du 23.12). */
  tx("charges-sociales", "récent", 5000);
  effacerTransfert({ estimation: "ancien", exp: 1000 + TRANSFERT_MS });
  assert.equal(store.size, 1, "transfert récent effacé par un ancien formulaire");
  assert.ok(memeTransfert({ estimation: "récent", exp: 5000 + TRANSFERT_MS }));
  effacerTransfert({ estimation: "récent", exp: 5000 + TRANSFERT_MS }); assert.equal(store.size, 0);
  for (const brut of ["", "inconnu"]) {
    tx("charges-sociales", "x", 1000); lx("charges-sociales", 2000);
    assert.equal(lx(brut, 2500), undefined, `paramètre « ${brut} » : refusé`);
    assert.equal(store.size, 0, `paramètre « ${brut} » : effacé`);
  }
  delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
  assert.equal(u.pathname, "/fr/contact/");
  assert.deepEqual([...u.searchParams.keys()], ["outil"]);
  assert.equal(u.search, "?outil=charges-sociales");
  assert.ok(RESUME_MAX > 0);
});

/* Audit n° 40 : aucun seuil, âge ou montant légal tapé à la main dans les textes traduits du calculateur de charges ;
   ils viennent des faits (src/data/facts/social-2026.ts) ou de constantes sourcées, injectés par gabarit. */
test("charges sociales : textes traduits sans chiffre légal, bornes tirées des faits", async () => {
  const { bornesAge, seuilsMasseGe, AGE_MIN_CALCUL } = await import("../../src/lib/outils/charges-sociales.ts");
  const { SOCIAL_2026 } = await import("../../src/data/facts/social-2026.ts");
  const { remplir } = await import("../../src/lib/outils/messages.ts");
  const ici = join(import.meta.dirname, "..", "..", "src", "i18n");
  const sansChiffre = (s: string) => s.replace(/\{\w+\}/g, "");
  for (const l of ["fr", "en", "de", "es", "pt"]) {
    const c = JSON.parse(readFileSync(join(ici, l, "outils.json"), "utf8")).charges;
    const textes: string[] = [...Object.values(c.ages), ...Object.values(c.massesGe), c.enfants, c.enfantsFormation, c.notes.allocations, c.notes.lppJeune, c.limitesListe.mineur] as string[];
    for (const t of textes) assert.doesNotMatch(sansChiffre(t), /\d/, `${l} : chiffre tapé à la main dans « ${t} »`);
    /* Chaque gabarit se résout avec les valeurs fournies par le composant. */
    for (const a of ["moins25", "25-34", "35-44", "45-54", "55-65"] as const) {
      const b = bornesAge(a);
      assert.doesNotThrow(() => remplir(c.ages[a], { min: String(b.min), max: b.max === null ? "" : String(b.max) }));
    }
    const s = Object.fromEntries(Object.entries(seuilsMasseGe()).map(([k, n]) => [k, String(n)]));
    for (const k of Object.keys(c.massesGe)) assert.doesNotThrow(() => remplir(c.massesGe[k], s));
  }
  assert.deepEqual(bornesAge("moins25"), { min: AGE_MIN_CALCUL, max: 24 });
  assert.deepEqual(bornesAge("35-44"), { min: 35, max: 44 });
  assert.deepEqual(bornesAge("55-65"), { min: 55, max: null });
  assert.deepEqual(seuilsMasseGe(), { s1: 2_500_000, s2: 10_000_000, s3: 50_000_000 });
  assert.equal(SOCIAL_2026.af.ageEnfantMax.value, 16);
  assert.equal(SOCIAL_2026.af.ageFormationMax.value, 25);
});

test("transfert : l'entrée d'historique d'une autre demande refuse sans effacer le transfert suivant (revue du 23.12)", () => {
  const store = new Map<string, string>();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  tx("charges-sociales", "x", 1000); lx("charges-sociales", 2000);
  assert.equal(lx(null, 2500, 1), undefined);
  assert.equal(store.size, 1, "transfert de la demande suivante effacé par le retour arrière");
});

test("transfert identifié : ancien transfert du même outil refusé, échec du stockage signalé (passe 10, défaut B)", () => {
  const store = new Map<string, string>();
  let bloque = false;
  (globalThis as { sessionStorage?: unknown }).sessionStorage = { setItem: (k: string, v: string) => { if (bloque) throw new Error("QuotaExceededError"); store.set(k, v); }, getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => store.delete(k) };
  assert.equal(transmettre("estimation-honoraires", "ancien", 1000, "ancien00001"), true);
  /* Nouveau clic, stockage bloqué : échec renvoyé, l'ancien transfert ne reste pas en place. */
  bloque = true;
  assert.equal(transmettre("estimation-honoraires", "nouveau", 2000, "nouveau0001"), false);
  assert.equal(store.size, 0, "ancien transfert laissé en stockage après un échec");
  bloque = false;
  /* Ancien transfert encore présent (écrit ailleurs) : refusé et effacé quand l'URL porte un autre identifiant. */
  transmettre("estimation-honoraires", "ancien", 1000, "ancien00001");
  assert.equal(lireTransfert("estimation-honoraires", 2000, undefined, undefined, "nouveau0001"), undefined);
  assert.equal(store.size, 0, "ancien transfert conservé");
  transmettre("estimation-honoraires", "x", 1000, "nouveau0001");
  assert.equal(lireTransfert("estimation-honoraires", 2000, undefined, undefined, null), undefined, "lien sans identifiant accepté");
  transmettre("estimation-honoraires", "x", 1000, "nouveau0001");
  const t = lireTransfert("estimation-honoraires", 2000, undefined, undefined, "nouveau0001")!;
  assert.deepEqual(t, { outil: "estimation-honoraires", id: "nouveau0001", estimation: "x", exp: 1000 + TRANSFERT_MS }, "résumé seul, aucune prestation « choisie » (passe 11)");
  delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
});

test("lien de contact : identifiant du transfert seul, jamais de liste de prestations (passe 11)", () => {
  const u = new URL(lienContact("/fr/contact/", "estimation-honoraires", "autre", { t: "abc12345" }), "https://justeo.ch");
  assert.deepEqual(Object.fromEntries(u.searchParams), { outil: "estimation-honoraires", prestation: "autre", t: "abc12345" });
  assert.equal(new URL(lienContact("/fr/contact/", "estimation-honoraires", undefined, { t: "court" }), "https://justeo.ch").searchParams.has("t"), false, "identifiant hors format refusé");
  assert.match(nouvelIdTransfert(), ID_TRANSFERT_RE);
});

test("transfert : un ancien enregistrement avec liste de prestations n'en rend aucune (passe 11)", () => {
  const store = new Map<string, string>();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = { setItem: (k: string, v: string) => void store.set(k, v), getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => void store.delete(k) };
  store.set(CLE_TRANSFERT, JSON.stringify({ outil: "estimation-honoraires", id: ID, estimation: "x", exp: 9e15, prestations: ["comptabilite"], suggerees: ["comptabilite"], besoins: ["comptabilite"], exemple: true }));
  assert.deepEqual(Object.keys(lireTransfert("estimation-honoraires", 1000, undefined, undefined, ID)!).sort(), ["estimation", "exp", "id", "outil"]);
  delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
});

test("transfert : marque « lu » refusée par le quota → copie lue gardée pour la page et au rechargement (revue Codex rev21, n° 2)", () => {
  const store = new Map<string, string>();
  let bloque = false;
  (globalThis as { sessionStorage?: unknown }).sessionStorage = { setItem: (k: string, v: string) => { if (bloque) throw new DOMException("plein", "QuotaExceededError"); store.set(k, v); }, getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => store.delete(k) };
  tx("estimation-honoraires", "Sàrl · CHF 1", 1000);
  bloque = true;
  const lu = lx("estimation-honoraires", 2000);
  assert.equal(lu?.estimation, "Sàrl · CHF 1", "résumé perdu quand la marque « lu » ne peut pas être écrite");
  assert.ok(store.has(CLE_TRANSFERT), "transfert effacé");
  /* Rechargement de la même entrée d'historique (luIci) : repris ; sans elle, refusé comme avant. */
  assert.equal(lireTransfert(undefined, 3000, 1000 + TRANSFERT_MS, undefined, ID, true)?.estimation, "Sàrl · CHF 1");
  assert.equal(lireTransfert(undefined, 3000, 1000 + TRANSFERT_MS, undefined, ID), undefined);
  delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
});

test("transfert : ancien format sans identifiant ou lien sans « t » → refusé et effacé (revue Codex rev21, n° 3)", () => {
  const store = new Map<string, string>();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = { setItem: (k: string, v: string) => void store.set(k, v), getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => void store.delete(k) };
  store.set(CLE_TRANSFERT, JSON.stringify({ outil: "estimation-honoraires", estimation: "ANCIEN", exp: 9e15, prestations: ["fiscalite"] }));
  assert.equal(lireTransfert("estimation-honoraires", 1000), undefined, "ancien format repris par un lien sans « t »");
  assert.equal(store.size, 0, "ancien format conservé");
  store.set(CLE_TRANSFERT, JSON.stringify({ outil: "estimation-honoraires", estimation: "ANCIEN", exp: 9e15 }));
  assert.equal(lireTransfert("estimation-honoraires", 1000, undefined, undefined, ID), undefined, "ancien format repris par un lien avec « t »");
  assert.equal(store.size, 0);
  tx("estimation-honoraires", "NOUVEAU", 1000);
  assert.equal(lireTransfert("estimation-honoraires", 2000), undefined, "transfert identifié repris par un lien sans « t »");
  assert.equal(store.size, 0);
  delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
});

test("transfert : rechargement d'un transfert « lu » sans identifiant ou d'un autre identifiant → refusé et effacé (revue Codex rev22, n° 3)", () => {
  const store = new Map<string, string>();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = { setItem: (k: string, v: string) => void store.set(k, v), getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => void store.delete(k) };
  const exp = 9e15;
  store.set(CLE_TRANSFERT, JSON.stringify({ outil: "estimation-honoraires", estimation: "ANCIEN", exp, lu: true }));
  assert.equal(lireTransfert(undefined, 1000, exp, undefined, ID), undefined, "ancien format repris au rechargement");
  assert.equal(store.size, 0, "ancien format conservé");
  store.set(CLE_TRANSFERT, JSON.stringify({ outil: "estimation-honoraires", id: "autreid0001", estimation: "AUTRE", exp, lu: true }));
  assert.equal(lireTransfert(undefined, 1000, exp, undefined, ID), undefined, "autre identifiant repris");
  assert.equal(store.size, 0);
  store.set(CLE_TRANSFERT, JSON.stringify({ outil: "estimation-honoraires", id: ID, estimation: "BON", exp, lu: true }));
  assert.equal(lireTransfert(undefined, 1000, exp, undefined, undefined), undefined, "rechargement sans identifiant gardé");
  store.set(CLE_TRANSFERT, JSON.stringify({ outil: "estimation-honoraires", id: ID, estimation: "BON", exp, lu: true }));
  assert.equal(lireTransfert(undefined, 1000, exp, undefined, ID)?.estimation, "BON");
  delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
});

/* Rev30 : le menu contextuel ne remplace pas un transfert en place ; transfertEnPlace le lit sans effet. */
test("transfertEnPlace : identifiant d'un transfert valable, sans effet ; null s'il est absent, expiré ou illisible", () => {
  const store = new Map<string, string>();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  try {
    assert.equal(transfertEnPlace(1000), null);
    assert.ok(transmettre("estimation-honoraires", "Résumé", 1000, "abcdefgh"));
    const avant = store.get(CLE_TRANSFERT);
    assert.equal(transfertEnPlace(1000), "abcdefgh");
    assert.equal(store.get(CLE_TRANSFERT), avant, "lecture avec effet");
    assert.equal(transfertEnPlace(1000 + TRANSFERT_MS), null, "expiré lu comme en place");
    store.set(CLE_TRANSFERT, "{illisible");
    assert.equal(transfertEnPlace(1000), null);
  } finally {
    delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
  }
});
