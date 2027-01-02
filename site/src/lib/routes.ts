/* Carte de routage : SEULE source des slugs localisés. Chaque contenu content/<langue>/<id>.md porte un « slug »
   d'en-tête qui doit être identique à celui déclaré ici (contrôlé par tests/unit/routes.test.mts et au build par
   app/[locale]/[...slug]/page.tsx). Slugs ASCII minuscules, segments séparés par « / ».
   - type : gabarit de rendu (app/[locale]/[...slug]/page.tsx) ;
   - slugs : une entrée par langue publiée. Une langue absente = page non publiée dans cette langue ; les liens
     internes retombent alors sur la version française (hrefFor).
   Couverture (docs/PLAN-LANCEMENT.md) : fr/en/de partout ; es/pt pour accueil, services, tarifs, contact, légal.
   Les pages « outil » sont rendues par app/[locale]/outils/[slug]/page.tsx (calculateurs) ; le hub par app/[locale]/outils/page.tsx. */
import type { Locale } from "./site.ts";
import { DEFAULT_LOCALE } from "./site.ts";
import { pathFor } from "./paths.ts";

export type PageType =
  | "accueil" | "hub-services" | "service" | "tarifs" | "hub-guides" | "guide" | "hub-outils" | "outil"
  | "hub-modeles" | "modele" | "information" | "espace-client" | "contact" | "legal";

type Route = { type: PageType; slugs: Partial<Record<Locale, string>> };

const all = (fr: string, en: string, de: string, es: string, pt: string) => ({ fr, en, de, es, pt });
const fed = (fr: string, en: string, de: string) => ({ fr, en, de });

export const ROUTES = {
  accueil: { type: "accueil", slugs: all("", "", "", "", "") },
  services: { type: "hub-services", slugs: all("services", "services", "dienstleistungen", "servicios", "servicos") },
  "service-comptabilite": { type: "service", slugs: all("services/comptabilite", "services/accounting", "dienstleistungen/buchhaltung", "servicios/contabilidad", "servicos/contabilidade") },
  "service-fiscalite-entreprises": { type: "service", slugs: all("services/fiscalite-entreprises", "services/corporate-tax", "dienstleistungen/unternehmenssteuern", "servicios/impuestos-empresas", "servicos/impostos-empresas") },
  "service-impots-particuliers": { type: "service", slugs: all("services/impots-particuliers", "services/personal-tax", "dienstleistungen/privatsteuern", "servicios/impuestos-particulares", "servicos/impostos-particulares") },
  "service-tva": { type: "service", slugs: all("services/tva", "services/vat", "dienstleistungen/mehrwertsteuer", "servicios/iva", "servicos/iva") },
  "service-salaires": { type: "service", slugs: all("services/salaires", "services/payroll", "dienstleistungen/lohnbuchhaltung", "servicios/nominas", "servicos/salarios") },
  "service-creation-entreprise": { type: "service", slugs: all("services/creation-entreprise", "services/company-formation", "dienstleistungen/firmengruendung", "servicios/creacion-empresa", "servicos/criacao-empresa") },
  "service-domiciliation": { type: "service", slugs: all("services/domiciliation", "services/registered-address", "dienstleistungen/domizil", "servicios/domiciliacion", "servicos/domiciliacao") },
  "service-gestion-societe": { type: "service", slugs: all("services/gestion-societe", "services/corporate-administration", "dienstleistungen/gesellschaftsverwaltung", "servicios/gestion-sociedades", "servicos/gestao-sociedades") },
  "service-independants": { type: "service", slugs: all("services/independants", "services/self-employed", "dienstleistungen/selbststaendige", "servicios/autonomos", "servicos/independentes") },
  "service-startups": { type: "service", slugs: all("services/startups", "services/startups", "dienstleistungen/startups", "servicios/startups", "servicos/startups") },
  /* Comptabilité et salaires tenus sur Odoo (es/pt non indexables, liés depuis les sommaires). */
  "service-odoo": { type: "service", slugs: all("services/odoo", "services/odoo", "dienstleistungen/odoo", "servicios/odoo", "servicos/odoo") },
  tarifs: { type: "tarifs", slugs: all("tarifs", "pricing", "preise", "tarifas", "precos") },
  guides: { type: "hub-guides", slugs: fed("guides", "guides", "ratgeber") },
  "guide-declaration-impot-geneve": { type: "guide", slugs: fed("guides/declaration-impot-geneve", "guides/geneva-tax-return", "ratgeber/steuererklaerung-genf") },
  "guide-tva-immatriculation": { type: "guide", slugs: fed("guides/tva-immatriculation", "guides/vat-registration", "ratgeber/mwst-registrierung") },
  "guide-creer-sarl-geneve": { type: "guide", slugs: fed("guides/creer-sarl-geneve", "guides/set-up-sarl-geneva", "ratgeber/gmbh-gruenden-genf") },
  "guide-frontaliers-quasi-residents-geneve": { type: "guide", slugs: fed("guides/frontaliers-quasi-residents-geneve", "guides/cross-border-commuters-geneva", "ratgeber/grenzgaenger-genf") },
  "guide-obligations-comptables-pme": { type: "guide", slugs: fed("guides/obligations-comptables-pme", "guides/sme-accounting-obligations", "ratgeber/buchfuehrungspflicht-kmu") },
  "guide-premier-employe": { type: "guide", slugs: fed("guides/premier-employe", "guides/first-employee", "ratgeber/erster-mitarbeiter") },
  /* Étude chiffrée (OFS) : jeu de données src/data/etude-fiduciaire.json, graphiques et JSON-LD Dataset. */
  "guide-secteur-fiduciaire-chiffres": { type: "guide", slugs: fed("guides/secteur-fiduciaire-suisse-chiffres", "guides/swiss-fiduciary-sector-statistics", "ratgeber/treuhandbranche-schweiz-zahlen") },
  /* Indice trimestriel des formes juridiques des nouvelles entreprises suisses (FOSC, HR01) : jeu de données
     src/data/formes-juridiques.json (scripts/indice-formes-juridiques.mjs), CSV et graphique SVG à intégrer. */
  "guide-formes-juridiques": { type: "guide", slugs: fed("guides/formes-juridiques-nouvelles-entreprises", "guides/legal-forms-new-businesses-switzerland", "ratgeber/rechtsformen-neue-unternehmen-schweiz") },
  /* Montants sociaux 2027 (AVS, 3a, LPP) par profil : faits du registre, communiqués du Conseil fédéral. */
  "guide-montants-2027": { type: "guide", slugs: fed("guides/montants-sociaux-2027-independants-pme", "guides/social-insurance-amounts-2027-self-employed-smes", "ratgeber/sozialversicherungen-betraege-2027-selbststaendige-kmu") },
  /* Tableaux de données citables (src/lib/tableaux.ts) : jeu de données, tableau de la page et fichier à télécharger. */
  "guide-honoraires-fiduciaire-geneve": { type: "guide", slugs: fed("guides/honoraires-fiduciaire-geneve", "guides/fiduciary-fees-geneva", "ratgeber/treuhand-honorar-genf") },
  "guide-calendrier-fiscal-social-2027": { type: "guide", slugs: fed("guides/calendrier-fiscal-social-2027-geneve-vaud", "guides/tax-social-insurance-calendar-2027-geneva-vaud", "ratgeber/steuerkalender-sozialversicherungen-2027-genf-waadt") },
  "guide-tdfn-2027": { type: "guide", slugs: fed("guides/taux-dette-fiscale-nette-2027-branches", "guides/net-tax-rates-2027-by-sector", "ratgeber/saldosteuersaetze-2027-branchen") },
  "guide-charges-patronales-cantons-2027": { type: "guide", slugs: fed("guides/charges-patronales-cantons-2027", "guides/employer-contributions-by-canton-2027", "ratgeber/arbeitgeberbeitraege-kantone-2027") },
  "guide-glossaire": { type: "guide", slugs: fed("guides/glossaire-comptable-fiscal-suisse", "guides/swiss-accounting-tax-glossary", "ratgeber/glossar-buchhaltung-steuern-schweiz") },
  /* Modèles gratuits (lettres et requêtes à adapter, téléchargement .docx dans public/modeles/<langue>/). */
  modeles: { type: "hub-modeles", slugs: fed("modeles", "templates", "vorlagen") },
  "modele-rappel-mise-en-demeure": { type: "modele", slugs: fed("modeles/rappel-mise-en-demeure", "templates/payment-reminder-formal-notice", "vorlagen/zahlungserinnerung-mahnung") },
  "modele-requisition-poursuite": { type: "modele", slugs: fed("modeles/requisition-de-poursuite", "templates/debt-collection-request", "vorlagen/betreibungsbegehren") },
  "modele-continuer-poursuite": { type: "modele", slugs: fed("modeles/requisition-continuer-poursuite", "templates/continuation-request", "vorlagen/fortsetzungsbegehren") },
  "modele-resiliation-contrat-travail": { type: "modele", slugs: fed("modeles/resiliation-contrat-travail-employeur", "templates/employer-termination-letter", "vorlagen/kuendigung-arbeitsvertrag-arbeitgeber") },
  "modele-procuration-fiscale": { type: "modele", slugs: fed("modeles/procuration-administration-fiscale", "templates/tax-power-of-attorney", "vorlagen/steuervollmacht") },
  /* Outils : préfixe « outils/ » dans toutes les langues (route app/[locale]/outils/[slug], agent des outils). */
  outils: { type: "hub-outils", slugs: all("outils", "outils", "outils", "outils", "outils") },
  "outil-estimation-honoraires": { type: "outil", slugs: all("outils/estimation-honoraires", "outils/fee-estimate", "outils/honorar-schaetzung", "outils/estimacion-honorarios", "outils/estimativa-honorarios") },
  "outil-charges-sociales": { type: "outil", slugs: all("outils/charges-sociales", "outils/social-security-contributions", "outils/sozialabgaben-rechner", "outils/cargas-sociales", "outils/encargos-sociais") },
  /* Coût d'un premier salarié en 2027 (fr/en/de) : calcul des charges sociales, taux 2027, lien partageable. */
  "outil-cout-employeur": { type: "outil", slugs: fed("outils/cout-premier-employe", "outils/first-employee-cost", "outils/kosten-erster-mitarbeiter") },
  "outil-cout-creation-societe": { type: "outil", slugs: all("outils/cout-creation-societe", "outils/company-formation-cost", "outils/gruendungskosten", "outils/coste-creacion-sociedad", "outils/custo-constituicao-empresa") },
  "comment-ca-marche": { type: "information", slugs: all("comment-ca-marche", "how-it-works", "so-funktioniert-es", "como-funciona", "como-funciona") },
  "methode-sources": { type: "information", slugs: fed("methode-et-sources", "method-and-sources", "methode-und-quellen") },
  /* Profil factuel destiné aux moteurs et assistants IA (leçon GEO-09) : qui publie, quoi, où, ce que le site ne fait pas. */
  "ai-profile": { type: "information", slugs: fed("ai-profile", "ai-profile", "ai-profile") },
  "espace-client": { type: "espace-client", slugs: all("espace-client", "client-portal", "kundenportal", "area-clientes", "area-do-cliente") },
  contact: { type: "contact", slugs: all("contact", "contact", "kontakt", "contacto", "contacto") },
  "mentions-legales": { type: "legal", slugs: all("mentions-legales", "legal-notice", "impressum", "aviso-legal", "aviso-legal") },
  confidentialite: { type: "legal", slugs: all("confidentialite", "privacy", "datenschutz", "privacidad", "privacidade") },
  cookies: { type: "legal", slugs: all("cookies", "cookies", "cookies", "cookies", "cookies") },
} as const satisfies Record<string, Route>;

export type RouteId = keyof typeof ROUTES;
export const isRouteId = (id: string): id is RouteId => Object.hasOwn(ROUTES, id);

/* Ordre éditorial des prestations (sommaire, pied de page, menu). */
export const SERVICE_IDS = [
  "service-comptabilite", "service-tva", "service-salaires", "service-odoo", "service-fiscalite-entreprises", "service-impots-particuliers",
  "service-creation-entreprise", "service-domiciliation", "service-gestion-societe", "service-independants", "service-startups",
] as const satisfies readonly RouteId[];
export const GUIDE_IDS = [
  "guide-declaration-impot-geneve", "guide-tva-immatriculation", "guide-creer-sarl-geneve",
  "guide-frontaliers-quasi-residents-geneve", "guide-obligations-comptables-pme", "guide-premier-employe", "guide-secteur-fiduciaire-chiffres", "guide-montants-2027", "guide-formes-juridiques",
  "guide-calendrier-fiscal-social-2027", "guide-charges-patronales-cantons-2027", "guide-tdfn-2027", "guide-honoraires-fiduciaire-geneve", "guide-glossaire",
] as const satisfies readonly RouteId[];
export const MODELE_IDS = [
  "modele-rappel-mise-en-demeure", "modele-requisition-poursuite", "modele-continuer-poursuite", "modele-resiliation-contrat-travail", "modele-procuration-fiscale",
] as const satisfies readonly RouteId[];
export const OUTIL_IDS = ["outil-estimation-honoraires", "outil-charges-sociales", "outil-cout-employeur", "outil-cout-creation-societe"] as const satisfies readonly RouteId[];

export const slugFor = (id: RouteId, locale: Locale): string | undefined => (ROUTES[id].slugs as Partial<Record<Locale, string>>)[locale];

/* Lien interne vers une page : version de la langue courante si elle existe, sinon la version française. */
export function hrefFor(id: RouteId, locale: Locale, hash = ""): string {
  const s = slugFor(id, locale);
  return (s !== undefined ? pathFor(locale, s) : pathFor(DEFAULT_LOCALE, slugFor(id, DEFAULT_LOCALE)!)) + hash;
}
/* La page existe-t-elle dans cette langue (selon la carte) ? */
export const hasLocale = (id: RouteId, locale: Locale) => slugFor(id, locale) !== undefined;
