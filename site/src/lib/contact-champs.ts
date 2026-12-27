/* Champs envoyés à Formspark par le formulaire de demande d'offre (components/site/contact-form.tsx), avec et sans
   JavaScript. Les noms sont les libellés de la notification e-mail (Formspark affiche « clé: valeur » dans l'ordre
   d'envoi), en français quelle que soit la langue du site.
   Formspark : « Email » (mail/email, casse indifférente) donne l'adresse de réponse ; _email.subject fixe l'objet ;
   les noms commençant par « _ » ne sont ni stockés ni affichés (documentation.formspark.io, lue le 22.12.2026). */
export type Donnees = Record<"prestation" | "nom" | "email" | "telephone" | "societe" | "message" | "consentement" | "consentement_version" | "langue" | "page", string>;

/* Adresse de réponse : partie locale (64 caractères au plus) sans espace ni point en tête, en fin ou doublé ; domaine
   converti en ASCII par l'analyseur d'URL (IDNA : « müller.ch », même décomposé, ou « exemple.भारत » ; punycode
   invalide refusé), puis étiquettes de 1 à 63 lettres, chiffres ou tirets (pas de tiret en bord), extension d'au moins
   deux lettres ou en « xn-- ». Refuse « a@exemple..ch » et « a@exemple.ch, » (revues du 23.12). */
const LOCALE_RE = /^[\p{L}\p{N}!#$%&'*+/=?^_`{|}~-]+(?:\.[\p{L}\p{N}!#$%&'*+/=?^_`{|}~-]+)*$/u;
const ETIQUETTE_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const domaineAscii = (d: string): string | null => {
  if (!d || /[\s/\\?#@:%[\]]/.test(d)) return null;
  try { return new URL(`http://${d.normalize("NFC")}/`).hostname; } catch { return null; }
};
export const emailValide = (s: string): boolean => {
  if (s.length > 254) return false;
  const i = s.lastIndexOf("@");
  if (i < 1) return false;
  const local = s.slice(0, i), d = domaineAscii(s.slice(i + 1));
  if (local.length > 64 || !LOCALE_RE.test(local) || !d || d.length > 253) return false;
  const e = d.split(".");
  return e.length >= 2 && e.every((x) => ETIQUETTE_RE.test(x)) && /^(?:[a-z]{2,}|xn--[a-z0-9-]*[a-z0-9])$/.test(e.at(-1)!);
};

/* Même règle en attribut pattern, pour l'envoi natif avant l'hydratation ou sans JavaScript (revue rev29) : compilée
   par le navigateur avec le drapeau u ou v ; caractères de classe échappés pour les deux. Étiquettes Unicode admises,
   la conversion IDNA restant au contrôle JavaScript. Longueur de 64 caractères au plus sur toute la partie locale,
   points compris, par une assertion avant (revue rev30). */
const CAR_LOCAL = "[\\p{L}\\p{N}!#$%&'*+\\/=?^_`\\{\\|\\}~\\-]";
const ETIQUETTE = "[\\p{L}\\p{N}](?:[\\p{L}\\p{M}\\p{N}\\-]{0,61}[\\p{L}\\p{M}\\p{N}])?";
export const EMAIL_PATTERN = `(?=[^@]{1,64}@)${CAR_LOCAL}+(?:\\.${CAR_LOCAL}+)*@(?:${ETIQUETTE}\\.)+(?:\\p{L}[\\p{L}\\p{M}]+|xn--[a-z0-9\\-]*[a-z0-9])`;

/* Noms envoyés à Formspark (libellés de la notification), dans l'ordre d'envoi. */
export const NOMS = {
  nom: "Nom", societe: "Société", telephone: "Tél", email: "Email", prestation: "Prestation", message: "Message",
  estimation: "Estimation", outil: "Outil", langue: "Langue", page: "Page", consentement: "Consentement", consentement_version: "Version consentement",
} as const;
export const OBJET = "Nouvelle demande - justeo.ch";

/* Résumé d'un outil : saisi par le visiteur, avec ses valeurs d'exemple marquées ; jamais présenté comme un choix
   confirmé (passe 11). Libellé fixe en tête du champ Estimation de la notification. */
export const ESTIMATION_FR = "Estimation du visiteur, hypothèses à confirmer : ";

/* Charge utile JSON : clés et ordre de NOMS ; Estimation et Outil omis s'ils sont vides. */
export function chargeUtile(d: Donnees, outil: string, estimation: string): Record<string, unknown> {
  const x: Record<string, string> = { ...d, outil, estimation: estimation ? ESTIMATION_FR + estimation : "" };
  const out: Record<string, unknown> = {};
  for (const [k, nom] of Object.entries(NOMS)) {
    if ((k === "outil" || k === "estimation") && !x[k]) continue;
    out[nom] = x[k] ?? "";
  }
  out._email = { subject: OBJET };
  return out;
}
