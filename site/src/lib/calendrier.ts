/* Calendrier des échéances 2027 au format iCalendar (RFC 5545), une version par langue, construit depuis le jeu de
   données du tableau {{tableau:calendrier-2027}} (src/data/tableaux/calendrier-2027.json) : une échéance par ligne,
   événement d'une journée entière. Fichier écrit par scripts/donnees-citables.mts dans public/donnees/. Le contenu ne
   dépend que du jeu de données (DTSTAMP = date de vérification de la ligne) : deux générations donnent le même fichier. */
import { texte, type Langue, type Ligne } from "./tableaux.ts";

export const ICS_LANGUES: readonly Langue[] = ["fr", "en", "de"];
export const icsChemin = (langue: Langue) => `/donnees/calendrier-fiscal-social-2027-geneve-vaud-${langue}.ics`;
const NOM: Record<Langue, string> = {
  fr: "Calendrier fiscal et social 2027, Genève et Vaud (Justeo)",
  en: "Tax and social insurance calendar 2027, Geneva and Vaud (Justeo)",
  de: "Steuer- und Sozialversicherungskalender 2027, Genf und Waadt (Justeo)",
};
const LIBELLES: Record<Langue, { qui: string; base: string; source: string }> = {
  fr: { qui: "Concernés", base: "Base légale", source: "Source officielle" },
  en: { qui: "Who", base: "Legal basis", source: "Official source" },
  de: { qui: "Betroffene", base: "Rechtsgrundlage", source: "Amtliche Quelle" },
};

const SEP: Record<Langue, string> = { fr: " : ", en: ": ", de: ": " };
const echapper = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/* Lignes de 75 octets au plus (RFC 5545 § 3.1), coupées entre deux caractères, suite précédée d'une espace. */
function plier(ligne: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let courant = "";
  for (const c of ligne) {
    if (enc.encode(courant + c).length > (out.length ? 74 : 75)) { out.push(courant); courant = c; } else courant += c;
  }
  out.push(courant);
  return out.join("\r\n ");
}
const jour = (iso: string) => iso.replace(/-/g, "");
const lendemain = (iso: string) => new Date(Date.parse(iso) + 86_400_000).toISOString().slice(0, 10);
/* Texte d'une cellule sans Markdown ni jeton : le calendrier ne contient que du texte. */
const clair = (s: string) => s.replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/\s+/g, " ").trim();

export function versIcs(lignes: Ligne[], langue: Langue): string {
  const L = LIBELLES[langue];
  const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Justeo//Calendrier fiscal et social 2027//FR", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${echapper(NOM[langue])}`];
  for (const l of lignes) {
    const date = l.date, id = l.id, verifie = l.date_checked;
    const champ = (cle: string) => {
      const v = texte(l[cle], langue);
      if (!v) throw new Error(`calendrier : ${String(id)} sans « ${cle} » (${langue})`);
      if (/\{\{/.test(v)) throw new Error(`calendrier : ${String(id)}.${cle} contient un jeton (texte seul attendu)`);
      return clair(v);
    };
    if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date) || typeof id !== "string" || typeof verifie !== "string" || !l.source_url) throw new Error(`calendrier : ligne invalide ${JSON.stringify(id)}`);
    out.push(
      "BEGIN:VEVENT",
      `UID:${id}-${jour(date)}@justeo.ch`,
      `DTSTAMP:${jour(verifie)}T000000Z`,
      `DTSTART;VALUE=DATE:${jour(date)}`,
      `DTEND;VALUE=DATE:${jour(lendemain(date))}`,
      `SUMMARY:${echapper(champ("echeance"))}`,
      `DESCRIPTION:${echapper(`${L.qui}${SEP[langue]}${champ("qui")}\n${L.base}${SEP[langue]}${champ("base")}\n${L.source}${SEP[langue]}${l.source_url}`)}`,
      `URL:${l.source_url}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  out.push("END:VCALENDAR");
  return out.map(plier).join("\r\n") + "\r\n";
}
