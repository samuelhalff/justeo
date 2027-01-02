---
slug: "guides/charges-patronales-cantons-2027"
lang: fr
page_type: guide
title: "Charges patronales 2027 par canton en Suisse"
description: "Taux employeur 2027 des 26 caisses cantonales d'allocations familiales, allocations pour enfant et de formation, autres cotisations cantonales, CSV."
h1: "Charges patronales 2027 par canton"
intent: "informationnelle : comparer par canton le taux de cotisation de l'employeur à la caisse cantonale d'allocations familiales et les contributions cantonales sur les salaires en 2027"
primary_query: "charges patronales par canton 2027"
secondary_queries:
  - "taux allocations familiales par canton 2027"
  - "cotisation caf employeur 2027"
  - "allocations familiales 2027 montants par canton"
  - "charges sociales employeur suisse 2027"
internal_links:
  - { href: "/fr/services/salaires/", anchor: "gestion des salaires" }
  - { href: "/fr/outils/charges-sociales/?prestation=salaires", anchor: "calculer les charges sociales" }
  - { href: "/fr/guides/premier-employe/", anchor: "engager un premier salarié" }
  - { href: "/fr/guides/montants-sociaux-2027-independants-pme/", anchor: "chiffres clés PME 2027" }
  - { href: "/fr/contact/", anchor: "décrire votre situation" }
faq:
  - q: "Quel canton a le taux de cotisation aux allocations familiales le plus élevé en 2027 ?"
    a: "Parmi les caisses cantonales, celle du Jura applique le taux employeur le plus élevé, 2,75 % du salaire soumis à l'AVS, et celle de Zurich le plus bas, 1,025 %, selon le tableau de l'Office fédéral des assurances sociales dans son état au 10 décembre 2026."
  - q: "Le salarié cotise-t-il aux allocations familiales ?"
    a: "Dans le tableau de l'Office fédéral des assurances sociales, le Valais est le seul canton où le salarié cotise : 0,1 % en 2027, en plus des 2,521 % à la charge de l'employeur."
  - q: "Ces taux valent-ils pour tous les employeurs d'un canton ?"
    a: "Non. Ils sont ceux de la caisse cantonale de compensation pour allocations familiales. Les caisses professionnelles et interprofessionnelles actives dans le même canton fixent leur propre taux."
date_published: "2027-01-02"
date_modified: "2027-01-02"
date_verification: "2027-01-02"
sources:
  - { titre: "Office fédéral des assurances sociales, genres et montants des allocations familiales 2027, état au 10 décembre 2026", url: "https://www.bsv.admin.ch/dam/de/sd-web/eTEJAvQCrcOa/Ans%C3%A4tze%20FamZ-Montants%20AFam-2027.pdf", consulte_le: "2027-01-02" }
  - { titre: "Office cantonal des assurances sociales de Genève, cotisations appliquées en 2027", url: "https://www.ocas.ch/avs/cotisations", consulte_le: "2027-01-02" }
  - { titre: "Caisse cantonale vaudoise de compensation AVS, notice sur les cotisations paritaires et les allocations familiales dès le 1er janvier 2027", url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/ba1ec405627ad2c8442cac1a83b77cff4ae1252bcbd47b9026c5258b83ad0f3a.pdf/Portrait/Communiques/Notice-Informations-cotisations-paritaires-allocations-familiales-2027.pdf", consulte_le: "2027-01-02" }
  - { titre: "Caisse cantonale neuchâteloise de compensation, chiffres clés 2027 du 4 novembre 2026", url: "https://www.caisseavsne.ch/Htdocs/Files/v/1ebcf7aa24344a634334a07a5d382a238607f5341833a2a0c55d61290b8be35c.pdf/2026.11.04_chiffres_cles_2027_fr.pdf?download=1", consulte_le: "2027-01-02" }
  - { titre: "Canton du Valais, fonds pour la famille et allocations familiales, communiqué du 15 octobre 2026", url: "https://www.vs.ch/web/communication/w/fonds-pour-la-famille-et-allocations-familiales", consulte_le: "2027-01-02" }
  - { titre: "Canton du Tessin, fonds cantonal pour la formation professionnelle, taux 2027, Foglio ufficiale du 23 octobre 2026", url: "https://www4.ti.ch/fileadmin/DECS/DFP/FCFP/Media/FU261023_Aliquota2027_FCFP.pdf", consulte_le: "2027-01-02" }
  - { titre: "Centre d'information AVS/AI, mémento 2.01 Cotisations salariales, état au 1er janvier 2027", url: "https://www.ahv-iv.ch/p/2.01.f", consulte_le: "2027-01-02" }
---

En 2027, l'employeur affilié à une caisse cantonale d'allocations familiales paie entre 1,025 % du salaire à Zurich et 2,75 % dans le Jura. Les cotisations fédérales, elles, sont les mêmes partout : {{fact:avs.taux_part_salarie_2027}} pour l'AVS, l'AI et les APG et {{fact:ac.taux_part_2027}} pour l'assurance-chômage, à la charge de l'employeur. Les cotisations d'allocations familiales et les contributions cantonales du tableau changent d'un canton à l'autre.

## Taux 2027 des caisses cantonales d'allocations familiales

Les taux sont ceux de la caisse cantonale de compensation pour allocations familiales de chaque canton, en pour-cent du salaire soumis à l'AVS, d'après le tableau de l'Office fédéral des assurances sociales dans son état au 10 décembre 2026. Dans la plupart des cantons, une caisse professionnelle ou interprofessionnelle applique son propre taux.

{{tableau:charges-cantons-2027}}

Le fichier [charges patronales par canton 2027 (CSV)](/donnees/charges-patronales-cantons-2027.csv) reprend ces lignes en français, en anglais et en allemand, avec l'adresse de la source.

## Lecture du tableau

La dernière colonne reprend les contributions que l'Office fédéral des assurances sociales recense parmi les tâches confiées aux caisses d'allocations familiales, et trois contributions lues à la source cantonale : l'assurance-maternité genevoise, la formation professionnelle genevoise et le fonds tessinois de formation professionnelle. Un canton marqué « Aucune » peut connaître d'autres prélèvements que ce tableau fédéral ne recense pas.

Trois précisions évitent une erreur de calcul :

- Vaud : le taux de 2,37 % du tableau fédéral comprend la cotisation d'allocations familiales de 2,29 % et une participation aux frais d'administration de 0,08 %, selon la notice 2027 de la caisse cantonale vaudoise. L'addition des deux chiffres est de Justeo.
- Soleure : la contribution de 0,09 % pour les prestations complémentaires des familles est due par les personnes morales soumises à l'impôt, pas par tous les employeurs.
- Genève : la contribution à la formation professionnelle baisse par paliers quand la masse salariale augmente, de 0,082 % à 0,0396 %.

Avant d'additionner des taux, vérifiez leur base : certaines contributions portent sur le salaire soumis à l'AVS, d'autres sur la masse salariale. Chaque contribution a aussi ses conditions et ses exemptions, fixées par le droit cantonal. Les montants d'allocations sont ceux du cas général : les notes du tableau fédéral prévoient d'autres montants pour certains enfants en formation ou incapables d'exercer une activité lucrative, notamment dans les cantons de Vaud, du Valais et de Genève.

## Cotisations identiques dans tous les cantons

| Cotisation en 2027 | Part de l'employeur | Base légale |
|---|---|---|
| AVS, AI et APG | {{fact:avs.taux_part_salarie_2027}} | {{fact:avs.taux_total_salaire_2027|ref}} |
| Assurance-chômage, jusqu'à {{fact:ac.plafond_2027}} de salaire annuel | {{fact:ac.taux_part_2027}} | {{fact:ac.taux_part_2027|ref}} ; {{fact:ac.plafond_2027|ref}} |

Le droit fédéral fixe aussi le minimum des allocations : {{fact:ch.af_min_enfant}} pour l'allocation pour enfant et {{fact:ch.af_min_formation}} pour l'allocation de formation ({{fact:ch.af_min_enfant|ref}}).

S'y ajoutent les frais d'administration de la caisse de compensation, la prévoyance professionnelle et l'assurance-accidents, dont le coût dépend de la caisse, du plan de prévoyance et de l'assureur.

## Salaires et décomptes tenus par Justeo

Pour un salaire donné à Genève ou dans le canton de Vaud, le [calculateur de charges sociales](/fr/outils/charges-sociales/?prestation=salaires) détaille la part de l'employeur et celle du salarié. Nous tenons les [salaires et les décomptes d'assurances sociales](/fr/services/salaires/) des entreprises de ces deux cantons.
