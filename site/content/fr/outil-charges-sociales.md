---
slug: "outils/charges-sociales"
lang: fr
page_type: outil
title: "Calculateur de charges sociales à Genève et Vaud"
description: "Le calculateur répartit entre employeur et salarié les cotisations AVS, chômage, LPP et LAA d'un salaire brut versé à Genève ou dans le canton de Vaud."
h1: "Calculer les charges sociales d'un salaire"
intent: "informationnelle / outil : connaître le coût d'un salaire pour l'employeur et le salaire net avant impôt"
primary_query: "calcul charges sociales employeur"
secondary_queries:
  - "charges sociales genève 2026"
  - "cotisations salariales suisse"
  - "coût employeur salaire vaud"
  - "calcul salaire net suisse"
internal_links:
  - { href: "/fr/services/salaires/", anchor: "gestion des salaires" }
  - { href: "/fr/guides/premier-employe/", anchor: "engager votre premier salarié" }
  - { href: "/fr/outils/estimation-honoraires/", anchor: "estimation d'honoraires" }
  - { href: "/fr/contact/", anchor: "décrire votre besoin" }
faq: []
date_published: "2026-12-21"
date_modified: "2026-12-24"
date_verification: "2026-12-21"
parametres:
  - "fact:annee.reference"
  - "fact:avs.taux_total_salaire"
  - "fact:avs.taux_part_salarie"
  - "fact:avs.taux_avs"
  - "fact:ai.taux"
  - "fact:apg.taux"
  - "fact:ac.taux_total"
  - "fact:ac.taux_part"
  - "fact:ac.plafond"
  - "fact:ac.solidarite"
  - "fact:laa.obligation"
  - "fact:laa.gain_max"
  - "fact:laa.anp_seuil"
  - "fact:lpp.seuil_entree"
  - "fact:lpp.deduction_coordination"
  - "fact:lpp.salaire_max"
  - "fact:lpp.salaire_coordonne_min"
  - "fact:lpp.age_risque"
  - "fact:lpp.age_epargne"
  - "fact:lpp.bonif_25_34"
  - "fact:lpp.bonif_35_44"
  - "fact:lpp.bonif_45_54"
  - "fact:lpp.bonif_55_65"
  - "fact:lpp.seuil_entree_2027"
  - "fact:lpp.deduction_coordination_2027"
  - "fact:lpp.salaire_max_2027"
  - "fact:lpp.salaire_coordonne_min_2027"
  - "fact:avs.changements_2027"
  - "fact:ge.af_taux"
  - "fact:ge.amat_taux_total"
  - "fact:ge.amat_taux_part"
  - "fact:vd.af_taux_ccvd"
  - "fact:vd.pcfam_part"
  - "fact:vd.fonpro"
  - "fact:avs.franchise_salaire_minime"
  - "fact:avs.franchise_retraite"
  - "fact:is.champ"
  - "fact:lpp.repartition_cotisations"
  - "fact:laa.primes_repartition"
  - "fact:vd.accueil_jour_ccvd"
  - "fact:vd.frais_af_ccvd"
  - "fact:vd.total_employeur_ccvd"
  - "fact:lpp.annualisation"
  - "fact:avs.franchise_retraite_debut"
sources:
  - { titre: "Mémento 2.01 Cotisations salariales à l'AVS, à l'AI et aux APG", url: "https://www.ahv-iv.ch/p/2.01.f", consulte_le: "2026-12-21" }
  - { titre: "Mémento 2.08 Cotisations à l'assurance-chômage", url: "https://www.ahv-iv.ch/p/2.08.f", consulte_le: "2026-12-21" }
  - { titre: "Mémento 1.2027 Modifications au 1er janvier 2027", url: "https://www.ahv-iv.ch/p/1.2027.f", consulte_le: "2026-12-21" }
  - { titre: "Loi sur l'assurance-chômage (LACI), art. 3", url: "https://www.fedlex.admin.ch/eli/cc/1982/2184_2184_2184/fr#art_3", consulte_le: "2026-12-21" }
  - { titre: "Loi sur l'assurance-accidents (LAA), art. 1a", url: "https://www.fedlex.admin.ch/eli/cc/1982/1676_1676_1676/fr#art_1a", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance sur l'assurance-accidents (OLAA), art. 13", url: "https://www.fedlex.admin.ch/eli/cc/1983/38_38_38/fr#art_13", consulte_le: "2026-12-21" }
  - { titre: "Loi sur la prévoyance professionnelle (LPP), art. 16", url: "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/fr#art_16", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance OPP 2, art. 5", url: "https://www.fedlex.admin.ch/eli/cc/1984/543_543_543/fr#art_5", consulte_le: "2026-12-21" }
  - { titre: "Genève, communiqué du Conseil d'État du 15 octobre 2025 (allocations familiales, assurance maternité)", url: "https://www.ge.ch/document/communique-hebdomadaire-du-conseil-etat-du-15-octobre-2025", consulte_le: "2026-12-21" }
  - { titre: "Caisse cantonale vaudoise de compensation, notice cotisations 2026", url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/661c9d16899610f959c82cad63b6bd7d08478217dda7b668c8bc9ef690d9cf85.pdf/Portrait/Communiques/Notice-Cotisations-paritaires--allocations-familiales-2026.pdf", consulte_le: "2026-12-21" }
  - { titre: "Vaud, décision du Conseil d'État (PC Familles et rente-pont)", url: "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/decision/id/a5125c7a-977d-41f4-b8ef-5998507b5b06", consulte_le: "2026-12-21" }
  - { titre: "Vaud, décision du Conseil d'État (FONPRO)", url: "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/seance/1029311", consulte_le: "2026-12-21" }
---

Le calculateur donne le salaire net avant impôt et le coût pour l'employeur, avec les taux {{fact:annee.reference}}.

## Salaire, âge et taux d'assurance à saisir

- Salaire brut par mois (12 ou 13 versements) ou par année.
- Canton, Genève ou Vaud, et à Genève la catégorie de masse salariale.
- Tranche d'âge et part LPP prise en charge par l'employeur.
- Taux de votre assureur accidents et frais de votre caisse AVS, s'ils sont connus.
- Nombre d'enfants, pour afficher les allocations familiales.

Un salarié occupé moins de {{fact:laa.anp_seuil}} n'est pas assuré contre les accidents non professionnels ({{fact:laa.anp_seuil|ref}}) : laissez ce taux vide.

## Taux légaux repris par le calculateur

### Premier pilier (AVS, AI, APG)

Le taux total est de {{fact:avs.taux_total_salaire}} du salaire ({{fact:avs.taux_avs}} pour l'AVS, {{fact:ai.taux}} pour l'AI, {{fact:apg.taux}} pour les APG), réparti à parts égales : {{fact:avs.taux_part_salarie}} pour le salarié et autant pour l'employeur. Il porte sur tout le salaire, sans plafond.

### Assurance-chômage

Le taux est de {{fact:ac.taux_total}}, soit {{fact:ac.taux_part}} pour chaque partie, jusqu'à un salaire annuel de {{fact:ac.plafond}} par rapport de travail. Au-delà, aucune cotisation de chômage n'est due ({{fact:ac.solidarite|ref}}).

### Assurance-accidents

Les salariés occupés en Suisse sont en principe assurés obligatoirement ({{fact:laa.obligation|ref}}), sur un salaire limité à {{fact:laa.gain_max}} par an. Les taux de prime varient selon l'assureur et l'activité, d'où leur saisie à partir de votre police ; sans taux saisi, aucune prime n'est comptée. Le calculateur impute la prime des accidents professionnels à l'employeur et celle des accidents non professionnels au salarié, comme le prévoit la loi ({{fact:laa.primes_repartition|ref}}), sans tenir compte d'un accord plus favorable au salarié.

### Prévoyance professionnelle minimale

L'affiliation devient obligatoire lorsque le salaire annuel dépasse {{fact:lpp.seuil_entree}}. Le salaire coordonné correspond au salaire annuel, limité à {{fact:lpp.salaire_max}}, moins la déduction de coordination de {{fact:lpp.deduction_coordination}}, avec un minimum de {{fact:lpp.salaire_coordonne_min}}. Les bonifications de vieillesse en représentent {{fact:lpp.bonif_25_34}}, {{fact:lpp.bonif_35_44}}, {{fact:lpp.bonif_45_54}} ou {{fact:lpp.bonif_55_65}} selon la tranche d'âge ({{fact:lpp.bonifications_vieillesse|ref}}). L'épargne commence {{fact:lpp.age_epargne}} ; avant, seuls les risques décès et invalidité sont assurés, {{fact:lpp.age_risque}}.

Seules ces bonifications minimales sont estimées. La prime de risque, les frais de gestion et les prestations plus étendues du règlement de votre caisse de pension n'entrent pas dans le calcul, si bien que la cotisation réelle est plus élevée. L'employeur paie au moins la moitié des cotisations ({{fact:lpp.repartition_cotisations|ref}}), et c'est cette moitié que le calculateur retient par défaut.

### Allocations familiales et contributions genevoises

Toutes les caisses genevoises appliquent un taux unique de {{fact:ge.af_taux}}, à la charge de l'employeur seul. L'assurance maternité et adoption cantonale ajoute {{fact:ge.amat_taux_total}}, soit {{fact:ge.amat_taux_part}} pour l'employeur et autant pour le salarié. Le calculateur ajoute la contribution à l'accueil de la petite enfance et la contribution à la formation professionnelle, cette dernière selon la catégorie de masse salariale, aux taux publiés pour l'année par l'Office cantonal des assurances sociales.

### Allocations familiales et contributions vaudoises

Dans le canton de Vaud, le taux des allocations familiales dépend de la caisse à laquelle l'employeur est affilié. Le calculateur applique ceux de la Caisse cantonale vaudoise de compensation, qui ne sont pas modifiables : {{fact:vd.af_taux_ccvd}} pour les allocations familiales, {{fact:vd.accueil_jour_ccvd}} pour l'accueil de jour des enfants et {{fact:vd.frais_af_ccvd}} de frais d'administration ({{fact:vd.total_employeur_ccvd|ref}}). La contribution PC Familles et rente-pont s'élève à {{fact:vd.pcfam_part}} pour l'employeur et autant pour le salarié, et le fonds cantonal pour la formation professionnelle (FONPRO) à {{fact:vd.fonpro}}, à la charge de l'employeur.

## Montants LPP au 1er janvier 2027

Les taux des cotisations sur les salaires restent inchangés au 1er janvier 2027 ({{fact:avs.changements_2027|ref}}), mais les montants LPP sont adaptés : seuil d'entrée de {{fact:lpp.seuil_entree_2027}}, déduction de coordination de {{fact:lpp.deduction_coordination_2027}}, salaire maximal pris en compte de {{fact:lpp.salaire_max_2027}} et salaire coordonné minimal de {{fact:lpp.salaire_coordonne_min_2027}}.

Le calculateur applique par défaut les valeurs de {{fact:annee.reference}} et permet de choisir une autre année dont les montants officiels sont publiés.

## Limites du calcul

- Un seul employeur et un salaire versé toute l'année, sans prorata des plafonds.
- Pas d'impôt à la source ({{fact:is.champ|ref}}).
- Pas de franchise AVS : {{fact:avs.franchise_salaire_minime}} par an pour un petit salaire ({{fact:avs.franchise_salaire_minime|ref}}), {{fact:avs.franchise_retraite}} après l'âge de référence ({{fact:avs.franchise_retraite|ref}}).
- Pas d'assurance perte de gain maladie ni de prévoyance au-delà du minimum LPP.
- Frais de la caisse AVS comptés seulement si leur taux est saisi.

Le bouton « Demander une offre » sous le [résultat](#resultat) reprend le canton et la tranche d'âge, sans salaire ni montant, par la mémoire de session du navigateur. Nous ne le recevons que si vous envoyez le formulaire.

## Première embauche et paie

- [Engager votre premier salarié](/fr/guides/premier-employe/)
- [Salaires et assurances sociales](/fr/services/salaires/)

Le résultat dépend des taux de votre caisse de pension et de votre assurance-accidents. Vérifiez les montants auprès de vos assureurs.
