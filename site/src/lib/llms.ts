import { familyCaption, tarifLabel, tarifTexte } from "@/components/site/labels";
import { loadAll, type ContentItem } from "./content.ts";
import { getT } from "./i18n.ts";
import { resoudre } from "./jetons.ts";
import { TARIFS } from "./tarifs.ts";
import { typo } from "./typo.ts";
import { ROUTES, isRouteId, type PageType } from "./routes.ts";
import { abs, LOCALES, SITE_NAME, type Locale } from "./site.ts";

/* /llms.txt (format llmstxt.org) : résumé du site, contact, pages clés par langue. Court (leçon : utile et peu
   coûteux, pas de copies Markdown par page). Liens absolus seulement ; pages indexables seulement ; aucune
   affirmation qui ne figure pas déjà sur le site ; aucun nom d'entité juridique. */
const LANGUE: Record<Locale, string> = { fr: "Français (version de référence)", en: "English", de: "Deutsch", es: "Español", pt: "Português" };
const ORDRE: PageType[] = ["accueil", "tarifs", "hub-services", "service", "hub-outils", "outil", "hub-guides", "guide", "hub-modeles", "modele", "information", "espace-client", "contact", "legal"];
/* Grille publiée par langue (revues du 24.12) : chaque ligne porte son prix HT, ce qui est compris et les restrictions
   du forfait, mêmes textes que la grille des tarifs (labels.ts). */
function grille(l: Locale): string[] {
  const t = getT(l);
  /* Ouverture de dossier hors de llms.txt : règle du propriétaire du 23.12 dans DECISIONS, grille des tarifs et
     détail du calculateur seulement. */
  return TARIFS.filter((x) => x.id !== "ouverture.dossier").map((x) => {
    const errors: string[] = [];
    const prix = resoudre(`{{tarif:${x.id}.affichage}}`, l, errors).replaceAll("\u00a0", " ");
    if (errors.length) throw new Error(errors.join(", "));
    return `- ${familyCaption(l, x.service)}, ${tarifLabel(l, x.id).label}${l === "fr" ? " : " : ": "}${prix}. ${typo(l, tarifTexte(l, x.id))}`;
  }).concat("", t("ui:tarifs.note"));
}

const rang = (i: ContentItem) => (isRouteId(i.id) ? ORDRE.indexOf(ROUTES[i.id].type) : ORDRE.length);

export function llmsTxt(): string {
  const tout = loadAll().filter((i) => i.indexable);
  const lignes = [
    `# ${SITE_NAME}`,
    "",
    "> Justeo, fiduciaire à Genève, tient la comptabilité, les salaires, la TVA et les impôts des entreprises et des particuliers à Genève et dans le canton de Vaud, crée des sociétés et les domicilie à Genève, et publie ses prix et ses règles. Prix en CHF hors TVA, calculateurs et guides avec sources officielles.",
    "",
    "- L'offre écrite reprend la grille publiée.",
    "- Contact : info@justeo.ch.",
    "- English: Justeo, a fiduciary in Geneva, provides accounting, payroll, VAT and tax services in the cantons of Geneva and Vaud, sets up companies and offers a registered address in Geneva, and publishes its prices and terms.",
    "",
  ];
  for (const l of LOCALES) {
    const pages = tout.filter((i) => i.locale === l).sort((a, b) => rang(a) - rang(b) || a.path.localeCompare(b.path));
    if (!pages.length) continue;
    lignes.push(`## ${LANGUE[l]}`, "", ...pages.map((p) => `- [${p.title}](${abs(p.path)}): ${p.description}`), "");
    const t = getT(l);
    lignes.push(`### ${t("ui:tarifs.gridName")}`, "", ...grille(l), "");
  }
  return lignes.join("\n");
}
