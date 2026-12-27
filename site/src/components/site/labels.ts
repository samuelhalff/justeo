/* Libellés d’interface indexés par identifiant : chaque traduction est appelée avec une clé littérale (exigence de scripts/check-i18n.mts). */
import { anneeSocialePour } from "@/data/facts/social";
import { ECRITURES_REFERENCE_AN, ENVOIS_MOIS, FONDATEURS_MAX } from "@/lib/tarifs";
import { remplir } from "@/lib/outils/messages";
import { resoudre } from "@/lib/jetons";
import { getT } from "@/lib/i18n";
import { restrictionsTarif } from "@/lib/jsonld-pages";
import { dateDeReference } from "@/lib/periodes";
import type { RouteId } from "@/lib/routes";
import type { Locale } from "@/lib/site";

export function serviceName(locale: Locale, id: RouteId): string {
  const t = getT(locale);
  switch (id) {
    case "service-comptabilite": return t("ui:svc.service-comptabilite");
    case "service-tva": return t("ui:svc.service-tva");
    case "service-salaires": return t("ui:svc.service-salaires");
    case "service-odoo": return t("ui:svc.service-odoo");
    case "service-fiscalite-entreprises": return t("ui:svc.service-fiscalite-entreprises");
    case "service-impots-particuliers": return t("ui:svc.service-impots-particuliers");
    case "service-creation-entreprise": return t("ui:svc.service-creation-entreprise");
    case "service-domiciliation": return t("ui:svc.service-domiciliation");
    case "service-gestion-societe": return t("ui:svc.service-gestion-societe");
    case "service-independants": return t("ui:svc.service-independants");
    case "service-startups": return t("ui:svc.service-startups");
    default: throw new Error(`serviceName : ${id} n'est pas une prestation`);
  }
}

export function serviceDesc(locale: Locale, id: RouteId): string {
  const t = getT(locale);
  switch (id) {
    case "service-comptabilite": return t("ui:svcd.service-comptabilite");
    case "service-tva": return t("ui:svcd.service-tva");
    case "service-salaires": return t("ui:svcd.service-salaires");
    case "service-odoo": return t("ui:svcd.service-odoo");
    case "service-fiscalite-entreprises": return t("ui:svcd.service-fiscalite-entreprises");
    case "service-impots-particuliers": return t("ui:svcd.service-impots-particuliers");
    case "service-creation-entreprise": return t("ui:svcd.service-creation-entreprise");
    case "service-domiciliation": return t("ui:svcd.service-domiciliation");
    case "service-gestion-societe": return t("ui:svcd.service-gestion-societe");
    case "service-independants": return t("ui:svcd.service-independants");
    case "service-startups": return t("ui:svcd.service-startups");
    default: throw new Error(`serviceDesc : ${id} n'est pas une prestation`);
  }
}

export function toolName(locale: Locale, id: RouteId): { name: string; desc: string } {
  const t = getT(locale);
  switch (id) {
    case "outil-estimation-honoraires": return { name: t("ui:tools.outil-estimation-honoraires"), desc: t("ui:tools.outil-estimation-honoraires-d") };
    case "outil-charges-sociales": return { name: t("ui:tools.outil-charges-sociales").replace("{annee}", String(anneeSocialePour(dateDeReference()))), desc: t("ui:tools.outil-charges-sociales-d") };
    case "outil-cout-employeur": return { name: t("ui:tools.outil-cout-employeur"), desc: t("ui:tools.outil-cout-employeur-d") };
    case "outil-cout-creation-societe": return { name: t("ui:tools.outil-cout-creation-societe"), desc: t("ui:tools.outil-cout-creation-societe-d") };
    default: throw new Error(`toolName : ${id} n'est pas un outil`);
  }
}

export function capitalCreation(locale: Locale, forme: "sarl" | "sa"): string {
  const t = getT(locale);
  const errors: string[] = [];
  const texte = resoudre(forme === "sa" ? t("ui:tarifs.capitalSa") : t("ui:tarifs.capitalSarl"), locale, errors);
  if (errors.length) throw new Error(errors.join(", "));
  return texte;
}

export function tarifLabel(locale: Locale, id: string): { label: string; incl: string } {
  const t = getT(locale);
  switch (id) {
    case "comptabilite.suivi_simple": return { label: t("ui:tarifs.t_compta"), incl: remplir(t("ui:tarifs.t_compta_i"), { ecritures: String(ECRITURES_REFERENCE_AN) }) };
    case "tva.decomptes": return { label: t("ui:tarifs.t_tva"), incl: t("ui:tarifs.t_tva_i") };
    case "fiscalite.declaration_societe": return { label: t("ui:tarifs.t_fisc"), incl: t("ui:tarifs.t_fisc_i") };
    case "salaires.par_collaborateur": return { label: t("ui:tarifs.t_sal"), incl: t("ui:tarifs.t_sal_i") };
    case "salaires.impot_source": return { label: t("ui:tarifs.t_is"), incl: t("ui:tarifs.t_is_i") };
    case "salaires.entree": return { label: t("ui:tarifs.t_entree"), incl: t("ui:tarifs.t_entree_i") };
    case "salaires.sortie": return { label: t("ui:tarifs.t_sortie"), incl: t("ui:tarifs.t_sortie_i") };
    case "creation.sarl": return { label: t("ui:tarifs.t_creation_sarl"), incl: remplir(t("ui:tarifs.t_creation_i"), { capital: capitalCreation(locale, "sarl"), fondateurs: String(FONDATEURS_MAX) }) };
    case "creation.sa": return { label: t("ui:tarifs.t_creation_sa"), incl: remplir(t("ui:tarifs.t_creation_i"), { capital: capitalCreation(locale, "sa"), fondateurs: String(FONDATEURS_MAX) }) };
    case "domiciliation.siege": return { label: t("ui:tarifs.t_domi"), incl: remplir(t("ui:tarifs.t_domi_i"), { envois: String(ENVOIS_MOIS) }) };
    case "ouverture.dossier": return { label: t("ui:tarifs.t_kyc"), incl: t("ui:tarifs.t_kyc_i") };
    case "taux.associe": return { label: t("ui:tarifs.t_h_associe"), incl: t("ui:tarifs.t_h_associe_i") };
    case "taux.comptable_senior": return { label: t("ui:tarifs.t_h_senior"), incl: t("ui:tarifs.t_h_senior_i") };
    case "taux.comptable": return { label: t("ui:tarifs.t_h_comptable"), incl: t("ui:tarifs.t_h_comptable_i") };
    case "taux.support_admin": return { label: t("ui:tarifs.t_h_admin"), incl: t("ui:tarifs.t_h_admin_i") };
    default: throw new Error(`tarifLabel : libellé absent pour le tarif ${id} (ajouter la clé ui:tarifs.${id} dans les 5 langues)`);
  }
}

/* Texte « Compris » d'une ligne de la grille, suivi des restrictions du forfait quand le libellé ne les porte pas
   déjà (domiciliation : envois et activités dans t_domi_i). Même texte dans /llms.txt. */
/* grille : cellule de la grille des tarifs, sans les conditions de dépassement, publiées juste dessous (repliées). */
export function tarifTexte(locale: Locale, id: string, grille = false): string {
  const incl = tarifLabel(locale, id).incl.trim();
  const r = id === "domiciliation.siege" ? undefined : restrictionsTarif(locale, id, !grille);
  return r ? `${incl}${/[.!?]$/.test(incl) ? "" : "."} ${r}` : incl;
}

export function familyCaption(locale: Locale, service: string): string {
  const t = getT(locale);
  switch (service) {
    case "comptabilite": return t("ui:tarifs.caption-comptabilite");
    case "creation-entreprise": return t("ui:tarifs.caption-creation-entreprise");
    case "salaires": return t("ui:tarifs.caption-salaires");
    case "tva": return t("ui:tarifs.caption-tva");
    case "fiscalite-entreprises": return t("ui:tarifs.caption-fiscalite-entreprises");
    case "domiciliation": return t("ui:tarifs.caption-domiciliation");
    case "ouverture-dossier": return t("ui:tarifs.caption-ouverture-dossier");
    case "taux-horaires": return t("ui:tarifs.caption-taux-horaires");
    default: throw new Error(`familyCaption : famille ${service} sans libellé`);
  }
}

export function uniteLabel(locale: Locale, unite: string): string {
  const t = getT(locale);
  switch (unite) {
    case "mois": return t("ui:price.perMonth");
    case "dossier": return t("ui:price.perCase");
    case "collaborateur et mois": return t("ui:price.perEmployeeMonth");
    case "an": return t("ui:price.perYear");
    case "collaborateur": return t("ui:price.perEmployee");
    case "société": return t("ui:price.perCompany");
    case "heure": return t("ui:price.perHour");
    default: throw new Error(`uniteLabel : unité inconnue « ${unite} »`);
  }
}
