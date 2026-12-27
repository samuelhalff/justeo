/* Périodes de validité des faits datés (registre src/data/facts.json, content-staging/facts.json).
   Un fait annuel porte valid_until (inclus, heure suisse) et, quand la valeur de l'année suivante est connue, « suivant » :
   l'identifiant du fait qui prend le relais le lendemain (valid_from = valid_until + 1 jour). Le build choisit, pour chaque
   jeton, le fait en vigueur à la date de référence : celle du build (Europe/Zurich), ou JUSTEO_BUILD_DATE (AAAA-MM-JJ) pour
   simuler une autre date. Un fait expiré sans successeur fait échouer le build : jamais une valeur périmée en ligne.
   Un successeur au statut A_CONFIRMER (valeur officielle pas encore publiée) n'a pas de valeur : son « display » est une
   formulation neutre sans chiffre, contrôlée par test.
   Module sans dépendance, importé aussi par scripts/check-content.mjs (types effacés par Node). */

export type FaitDate = { id: string; valid_from?: string; valid_until?: string; suivant?: string; status?: string; display?: string; value?: unknown };

export const A_CONFIRMER = "A_CONFIRMER";

export function isoValide(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d\d-\d\d$/.test(s)) return false;
  const d = Date.parse(s);
  return Number.isFinite(d) && new Date(d).toISOString().slice(0, 10) === s;
}

/* Date de référence du build : JUSTEO_BUILD_DATE si fournie (refusée si invalide), sinon le jour courant à Zurich. */
export function dateDeReference(env: Record<string, string | undefined> = process.env, maintenant = new Date()): string {
  const forcee = env.JUSTEO_BUILD_DATE;
  if (forcee !== undefined && forcee !== "") {
    if (!isoValide(forcee)) throw new Error(`JUSTEO_BUILD_DATE invalide « ${forcee} » (AAAA-MM-JJ attendu)`);
    return forcee;
  }
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" }).format(maintenant);
}

export function lendemain(iso: string): string {
  const d = new Date(Date.parse(iso) + 86_400_000);
  return d.toISOString().slice(0, 10);
}

/* Jeton épinglé {{fact:<id>@AAAA}} : valeur de l'année AAAA (fait en vigueur le 31 décembre de cette année), pour un texte
   qui traite explicitement de cette année (par exemple la déclaration d'impôt d'une période fiscale donnée). */
export const dateEpinglee = (annee: string) => `${annee}-12-31`;

export type Resolution<F> = { fait?: F; chaine: string[]; erreur?: string };

/* Fait en vigueur à la date : on suit « suivant » tant que le fait courant est expiré. Pour un jeton épinglé (epingle),
   la date doit aussi être couverte par le début de la période : valid_from, ou 1er janvier de l'année de valid_until pour
   un fait annuel sans valid_from (un fait 2026 ne vaut pas pour 2025). Sans épinglage, un fait pas encore en vigueur
   reste citable (« dès le 1er janvier 2027 : … »). */
export function enVigueur<F extends FaitDate>(faits: Map<string, F>, id: string, date: string, epingle = false): Resolution<F> {
  let f = faits.get(id);
  if (!f) return { chaine: [], erreur: `fait inconnu : ${id}` };
  const chaine = [id];
  while (f.valid_until && f.valid_until < date) {
    if (!f.suivant) return { chaine, erreur: `fait ${id} expiré le ${f.valid_until} sans successeur au ${date} (${chaine.join(" → ")})` };
    const s: F | undefined = faits.get(f.suivant);
    if (!s) return { chaine, erreur: `fait ${f.id} : successeur inconnu « ${f.suivant} »` };
    if (chaine.includes(s.id)) return { chaine, erreur: `fait ${id} : cycle de successeurs (${chaine.join(" → ")} → ${s.id})` };
    chaine.push(s.id);
    f = s;
  }
  const debut = f.valid_from ?? (f.valid_until ? `${f.valid_until.slice(0, 4)}-01-01` : undefined);
  if (epingle && debut && debut > date) return { chaine, erreur: `fait ${id} : aucune période en vigueur le ${date} (début ${debut})` };
  return { fait: f, chaine };
}

/* Cohérence des chaînes : successeur existant, contigu (valid_from = lendemain de valid_until), sans cycle ;
   un fait A_CONFIRMER n'a ni valeur ni chiffre dans son affichage. */
export function controlerPeriodes(faits: FaitDate[]): string[] {
  const erreurs: string[] = [];
  const parId = new Map(faits.map((f) => [f.id, f]));
  for (const f of faits) {
    for (const k of ["valid_from", "valid_until"] as const)
      if (f[k] !== undefined && !isoValide(f[k])) erreurs.push(`${f.id} : ${k} invalide « ${f[k]} »`);
    if (f.valid_from && f.valid_until && f.valid_from > f.valid_until) erreurs.push(`${f.id} : valid_from postérieure à valid_until`);
    if (f.status === A_CONFIRMER) {
      if (f.value !== undefined && f.value !== "") erreurs.push(`${f.id} : un fait à confirmer n'a pas de valeur`);
      if (!f.display?.trim() || /\d/.test(f.display)) erreurs.push(`${f.id} : un fait à confirmer a un affichage neutre, sans chiffre`);
    }
    if (f.suivant === undefined) continue;
    const s = parId.get(f.suivant);
    if (!s) { erreurs.push(`${f.id} : successeur inconnu « ${f.suivant} »`); continue; }
    if (!f.valid_until) erreurs.push(`${f.id} : successeur sans valid_until`);
    else if (!isoValide(f.valid_until)) continue;
    else if (s.valid_from !== lendemain(f.valid_until)) erreurs.push(`${f.id} → ${s.id} : valid_from ${s.valid_from ?? "absente"} ≠ ${lendemain(f.valid_until)}`);
    const vus = new Set([f.id]);
    for (let x: FaitDate | undefined = s; x?.suivant; x = parId.get(x.suivant)) {
      if (vus.has(x.id)) { erreurs.push(`${f.id} : cycle de successeurs`); break; }
      vus.add(x.id);
    }
  }
  return erreurs;
}
