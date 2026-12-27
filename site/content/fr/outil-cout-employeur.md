---
slug: "outils/cout-premier-employe"
lang: fr
page_type: outil
title: "Coût d'un premier employé en 2027 à Genève et Vaud"
description: "Combien coûte un premier salarié en 2027 ? Le calculateur ajoute au salaire brut les cotisations de l'employeur à Genève ou Vaud, avec les taux 2027."
h1: "Coût de mon premier employé en 2027"
intent: "informationnelle / outil : connaître le coût total d'un premier salarié pour l'employeur en 2027, à Genève ou dans le canton de Vaud"
primary_query: "coût premier employé suisse"
secondary_queries:
  - "coût employeur salaire 2027"
  - "charges patronales genève 2027"
  - "combien coûte un employé vaud"
  - "déduction de coordination 2027"
internal_links:
  - { href: "/fr/guides/premier-employe/", anchor: "engager votre premier salarié" }
  - { href: "/fr/guides/montants-sociaux-2027-independants-pme/", anchor: "montants sociaux 2027" }
  - { href: "/fr/outils/charges-sociales/", anchor: "calculateur de charges sociales" }
  - { href: "/fr/services/salaires/", anchor: "gestion des salaires" }
faq: []
date_published: "2026-12-25"
date_modified: "2026-12-25"
date_verification: "2026-12-25"
parametres:
  - "fact:annee.reference_2027"
  - "fact:avs.taux_total_salaire_2027"
  - "fact:avs.taux_part_salarie_2027"
  - "fact:ac.taux_part_2027"
  - "fact:ac.plafond_2027"
  - "fact:laa.gain_max_2027"
  - "fact:laa.anp_seuil"
  - "fact:lpp.seuil_entree_2027"
  - "fact:lpp.deduction_coordination_2027"
  - "fact:lpp.salaire_max_2027"
  - "fact:lpp.salaire_coordonne_min_2027"
  - "fact:lpp.repartition_cotisations"
  - "fact:ge.af_taux_2027"
  - "fact:ge.amat_taux_part_2027"
  - "fact:vd.af_taux_ccvd_2027"
  - "fact:vd.pcfam_part_2027"
  - "fact:vd.fonpro_2027"
sources:
  - { titre: "OCAS, nouveautés et chiffres clés des assurances sociales 2027", url: "https://www.ocas.ch/actualites/nouveautes-et-chiffres-cles-des-assurances-sociales-2027", consulte_le: "2026-12-22" }
  - { titre: "OFAS, montants valables à partir du 1er janvier 2027", url: "https://www.bsv.admin.ch/dam/fr/sd-web/7b0mzel2zpRw/f_Montants-valables_2027_bf.pdf", consulte_le: "2026-12-21" }
  - { titre: "Mémento 1.2027 Modifications au 1er janvier 2027", url: "https://www.ahv-iv.ch/p/1.2027.f", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance OPP 2, montants limites dès 2027 (RO 2026 547)", url: "https://www.fedlex.admin.ch/eli/oc/2026/547/fr", consulte_le: "2026-12-22" }
  - { titre: "Caisse cantonale vaudoise de compensation, notice cotisations 2027", url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/ba1ec405627ad2c8442cac1a83b77cff4ae1252bcbd47b9026c5258b83ad0f3a.pdf/Portrait/Communiques/Notice-Informations-cotisations-paritaires-allocations-familiales-2027.pdf", consulte_le: "2026-12-22" }
  - { titre: "Loi sur la prévoyance professionnelle (LPP), art. 66", url: "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/fr#art_66", consulte_le: "2026-12-21" }
---

Vous engagez une première personne en {{fact:annee.reference_2027}} ? Saisissez le salaire brut prévu : le calculateur ajoute les cotisations sociales de l'employeur et donne le coût total par an et par mois. Le lien de la page reprend vos saisies, pour partager le calcul.

## Cotisations de l'employeur en plus du salaire

- AVS, AI et APG : {{fact:avs.taux_part_salarie_2027}} du salaire pour l'employeur, autant pour le salarié ({{fact:avs.taux_total_salaire_2027}} au total).
- Assurance-chômage : {{fact:ac.taux_part_2027}} pour chaque partie, jusqu'à {{fact:ac.plafond_2027}} de salaire annuel.
- Prévoyance professionnelle : dès {{fact:lpp.seuil_entree_2027}} de salaire annuel, bonification de vieillesse minimale sur le salaire coordonné, dont l'employeur paie au moins la moitié ({{fact:lpp.repartition_cotisations|ref}}).
- À Genève : allocations familiales à {{fact:ge.af_taux_2027}} et assurance maternité cantonale à {{fact:ge.amat_taux_part_2027}} pour l'employeur, plus les contributions à la petite enfance et à la formation professionnelle.
- Dans le canton de Vaud : allocations familiales à {{fact:vd.af_taux_ccvd_2027}} à la caisse cantonale, PC Familles à {{fact:vd.pcfam_part_2027}} et FONPRO à {{fact:vd.fonpro_2027}}, plus l'accueil de jour et les frais de la caisse.

## Montants LPP de 2027

En {{fact:annee.reference_2027}}, l'affiliation à une caisse de pension devient obligatoire au-delà de {{fact:lpp.seuil_entree_2027}} de salaire annuel. Le salaire coordonné est le salaire, limité à {{fact:lpp.salaire_max_2027}}, moins la déduction de coordination de {{fact:lpp.deduction_coordination_2027}}, avec un minimum de {{fact:lpp.salaire_coordonne_min_2027}}. Le calculateur applique ces montants et la bonification de la tranche d'âge choisie.

## Taux fixés par votre assureur

La prime d'assurance-accidents dépend de votre assureur et du risque de votre activité ; elle porte sur un salaire limité à {{fact:laa.gain_max_2027}} par an. Un salarié occupé moins de {{fact:laa.anp_seuil}} n'est pas assuré contre les accidents non professionnels. Les frais d'administration de votre caisse AVS et le règlement de votre caisse de pension varient aussi. Ces taux ne sont pas officiels : saisissez ceux de vos contrats, sinon le calcul ne les compte pas.

## Exemples sans JavaScript

Le tableau sous le calculateur donne le coût de trois salaires annuels à Genève et dans le canton de Vaud. Il est calculé avec les mêmes taux, sans prime d'assurance-accidents ni frais de caisse.

## Pour aller plus loin

- [Engager votre premier salarié](/fr/guides/premier-employe/) : les démarches avant la première paie.
- [Montants sociaux 2027](/fr/guides/montants-sociaux-2027-independants-pme/) : ce qui change au 1er janvier.
- [Calculateur de charges sociales](/fr/outils/charges-sociales/) : allocations familiales, masse salariale genevoise et année de taux au choix.
- [Gestion des salaires](/fr/services/salaires/) : nous établissons les fiches de salaire et les décomptes.
