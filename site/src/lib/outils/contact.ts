/* Passage d'un outil au formulaire de contact. L'URL reste propre : seul l'identifiant de l'outil (non personnel)
   y figure, ?outil=<id>. Le résumé chiffré de l'estimation passe par sessionStorage
   (clé « justeo-transfert ») : il n'apparaît ni dans l'URL ni donc dans page_location de GA4. Le formulaire
   (components/site/contact-form.tsx) le lit si l'outil correspond et l'efface à l'envoi réussi ou sur « Retirer ». Le résumé est borné en longueur.
   Revue Codex M4 : le résumé ne contient jamais de salaire ni de montant calculé à partir d'un salaire (calculateur de
   charges : canton et tranche d'âge seulement) ; il expire après TRANSFERT_MS et toute page efface un résumé expiré
   (purgerTransfert, appelée par components/site/posthog-loader.tsx sur chaque page). */
import { SERVICE_IDS } from "../routes.ts";

export const OUTILS = ["estimation-honoraires", "charges-sociales", "cout-creation-societe"] as const;
export type OutilId = (typeof OUTILS)[number];

export const RESUME_MAX = 1200; // champ Estimation distinct du message ; le pire cas de toutes les combinaisons tient (test unitaire, revue du 23.12)
export const CLE_TRANSFERT = "justeo-transfert";

/* URL propre du lien vers le formulaire (rendu pur, sans effet de bord). prestation : celle de la page d'où le visiteur
   est venu à l'outil (paramètre « prestation » explicite de son lien), identifiant de la liste fermée du formulaire ;
   jamais déduite des saisies de l'outil (passe 11). t : identifiant aléatoire du transfert (refus d'une estimation plus
   ancienne du même outil). */
export const ID_TRANSFERT_RE = /^[a-z0-9]{8,32}$/;
/* Identifiant d'attente du lien rendu avant l'hydratation (revue rev26, I2) : un clic à ce moment n'a rien enregistré ;
   le formulaire, voyant un « t » sans transfert correspondant, dit que l'estimation n'a pas suivi. Jamais tiré au sort
   (nouvelIdTransfert produit 24 caractères). */
export const ID_ATTENTE = "attente0";
export function lienContact(base: string, outil: OutilId, prestation?: string | null, extra: { t?: string } = {}): string {
  return `${base}?${new URLSearchParams({ outil, ...(prestation && BESOINS.includes(prestation) ? { prestation } : {}),
    ...(extra.t && ID_TRANSFERT_RE.test(extra.t) ? { t: extra.t } : {}) }).toString()}`;
}
/* Identifiant de transfert : aléatoire, sans lien avec la saisie. */
export const nouvelIdTransfert = (): string =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "") : Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 24);

/* Appelée au clic sur le lien seulement (jamais au rendu) : enregistre le résumé pour le formulaire, qui ne le
   transmettra que si le visiteur coche « joindre mon estimation ». */
export const TRANSFERT_MS = 15 * 60 * 1000;

/* Prestations du formulaire (liste fermée). */
export const BESOINS = [...SERVICE_IDS.map((id) => id.replace(/^service-/, "")), "autre"];

/* Transfert : le résumé de l'outil seul, jamais une prestation « choisie » (passe 11 : aucun outil n'affirme le choix
   du visiteur). Renvoie false si le stockage a échoué : l'ancien transfert éventuel est alors effacé (jamais relu à la
   place du nouveau) et l'appelant propose la copie du résumé (passe 10, défaut B). */
export function transmettre(outil: OutilId, resume: string, maintenant = Date.now(), id = nouvelIdTransfert()): boolean {
  const r = resume.replace(/\s+/g, " ").trim().slice(0, RESUME_MAX);
  try {
    sessionStorage.setItem(CLE_TRANSFERT, JSON.stringify({ outil, id, estimation: r, exp: maintenant + TRANSFERT_MS }));
    return true;
  } catch {
    try { sessionStorage.removeItem(CLE_TRANSFERT); } catch { /* stockage indisponible */ }
    return false;
  }
}

/* Lecture par le formulaire (décision du 23.12 : un rechargement ne perd plus l'estimation). Conservé jusqu'à l'envoi
   réussi, au clic « Retirer » ou à l'expiration fixe (jamais prolongée). Première lecture : l'outil nommé dans l'URL
   doit correspondre, l'enregistrement est marqué « lu ». Lecture sans outil dans l'URL (rechargement, l'URL ayant été
   nettoyée) : acceptée seulement après une première lecture et pour un outil de la liste fermée. Tout autre cas efface. */
/* `reprise` : échéance du transfert inscrite dans l'entrée d'historique (history.state) à la première lecture. Sans
   outil dans l'URL, le résumé n'est repris que si elle correspond (rechargement ou retour sur la même demande) : une
   arrivée nouvelle, ou le retour sur une demande antérieure à un autre calcul, ne l'affiche pas et l'efface (revue du
   23.12). `surExpire` reçoit l'outil d'un transfert qui aurait été repris mais a expiré, pour l'annoncer. */
/* `id` : identifiant `t` de l'URL. Un transfert enregistré avec un identifiant n'est accepté à l'arrivée que si l'URL
   porte le même : une estimation plus ancienne du même outil, restée en stockage, est refusée et effacée (passe 10). */
export function lireTransfert(outil: string | null | undefined, maintenant = Date.now(), reprise?: unknown, surExpire?: (o: OutilId) => void, id?: string | null, luIci = false): { outil: OutilId; id?: string; estimation: string; exp: number } | undefined {
  /* Paramètre absent (null/undefined) ≠ paramètre présent mais vide ou inconnu : ce dernier efface (revue du 23.12). */
  try {
    const brut = sessionStorage.getItem(CLE_TRANSFERT);
    if (!brut) return undefined;
    const t = JSON.parse(brut) as { outil?: unknown; id?: unknown; estimation?: unknown; exp?: unknown; lu?: unknown };
    const valide = typeof t.estimation === "string" && t.estimation && typeof t.exp === "number" && t.exp > maintenant
      && typeof t.outil === "string" && (OUTILS as readonly string[]).includes(t.outil);
    const present = outil != null;
    /* Identifiant obligatoire des deux côtés et identique (revue Codex rev21, n° 3) : un transfert de l'ancien format
       (sans identifiant) ou un lien sans « t » ne reprend jamais un transfert enregistré ; le transfert est effacé. */
    const memeId = typeof t.id === "string" && ID_TRANSFERT_RE.test(t.id) && typeof id === "string" && t.id === id;
    /* Rechargement : transfert marqué « lu », ou lu sur cette entrée d'historique (luIci) quand la marque n'a pas pu
       être écrite (quota, revue Codex rev21, n° 2). */
    /* Reprise au rechargement : même identifiant que celui du lien d'arrivée, gardé dans l'entrée d'historique (« id »),
       même si le transfert est marqué « lu » (revue Codex rev22, n° 3). */
    const sienne = present ? t.outil === outil && memeId : (t.lu === true || luIci) && typeof t.exp === "number" && reprise === t.exp && memeId;
    const accepte = valide && sienne;
    if (!accepte && sienne && typeof t.exp === "number" && t.exp <= maintenant && typeof t.outil === "string"
      && (OUTILS as readonly string[]).includes(t.outil)) surExpire?.(t.outil as OutilId);
    /* Entrée d'historique d'une autre demande : refus sans effacer le transfert valide de la demande suivante. */
    const autreEntree = !present && typeof reprise === "number" && reprise !== t.exp && valide;
    if (!accepte) { if (!autreEntree && (present || !valide || t.lu === true)) sessionStorage.removeItem(CLE_TRANSFERT); return undefined; }
    /* Marque « lu » non enregistrable (quota) : la copie lue sert pour cette page, jamais perdue en silence. */
    if (t.lu !== true) try { sessionStorage.setItem(CLE_TRANSFERT, JSON.stringify({ ...t, lu: true })); } catch { /* quota : copie lue conservée */ }
    return { outil: t.outil as OutilId, ...(typeof t.id === "string" && ID_TRANSFERT_RE.test(t.id) ? { id: t.id } : {}), estimation: (t.estimation as string).slice(0, RESUME_MAX), exp: t.exp as number };
  } catch { /* stockage indisponible ou contenu illisible */ }
  return undefined;
}

/* Envoi réussi, « Retirer l'estimation » ou expiration : le résumé n'est plus conservé. Avec `si`, n'efface que ce
   transfert-là (un formulaire ancien ne supprime pas un transfert plus récent, revue du 23.12). */
export function effacerTransfert(si?: { estimation: string; exp: number }): void {
  try {
    if (si && !memeTransfert(si)) return;
    sessionStorage.removeItem(CLE_TRANSFERT);
  } catch { /* stockage indisponible */ }
}

/* Le stockage contient-il encore ce transfert (même résumé, même échéance) ? Lecture sans effet. */
export function memeTransfert(t: { estimation: string; exp: number }): boolean {
  try {
    const brut = sessionStorage.getItem(CLE_TRANSFERT);
    const x = brut ? (JSON.parse(brut) as { estimation?: unknown; exp?: unknown }) : null;
    return !!x && typeof x.estimation === "string" && x.estimation.slice(0, RESUME_MAX) === t.estimation && x.exp === t.exp;
  } catch { return false; }
}

/* Identifiant du transfert encore valable dans le stockage, sans effet. Renvoie null s'il est absent, expiré ou
   illisible, ou si le stockage est indisponible ; "" pour un transfert valable sans identifiant. */
export function transfertEnPlace(maintenant = Date.now()): string | null {
  try {
    const brut = sessionStorage.getItem(CLE_TRANSFERT);
    const x = brut ? (JSON.parse(brut) as { id?: unknown; estimation?: unknown; exp?: unknown }) : null;
    if (!x || typeof x.estimation !== "string" || !(Number(x.exp) > maintenant)) return null;
    return typeof x.id === "string" ? x.id : "";
  } catch { return null; }
}

/* Efface un résumé expiré ou illisible (appelée sur chaque page). */
export function purgerTransfert(maintenant = Date.now()): void {
  try {
    /* Ancien état de changement de langue (saisies de l'estimateur, abandonné en passe 10) : effacé s'il reste. */
    sessionStorage.removeItem("justeo-etat-langue");
    const brut = sessionStorage.getItem(CLE_TRANSFERT);
    if (!brut) return;
    let exp = 0;
    try { exp = Number((JSON.parse(brut) as { exp?: unknown }).exp) || 0; } catch { /* illisible */ }
    if (exp <= maintenant) sessionStorage.removeItem(CLE_TRANSFERT);
  } catch { /* stockage indisponible */ }
}
