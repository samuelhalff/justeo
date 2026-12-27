---
slug: "guides/montants-sociaux-2027-independants-pme"
lang: fr
page_type: guide
title: "Indépendants et PME : les montants sociaux 2027"
description: "Cotisation minimale AVS, pilier 3a, seuil LPP, taux minimal : les montants qui changent au 1er janvier 2027, profil par profil, avec leurs sources."
h1: "Indépendants et employeurs face aux montants 2027"
intent: "informationnelle : savoir quels montants AVS, LPP et 3a changent au 1er janvier 2027 pour un indépendant, un dirigeant salarié ou un employeur"
primary_query: "montants avs lpp 2027"
secondary_queries:
  - "cotisation minimale avs indépendant 2027"
  - "pilier 3a 2027 montant maximum"
  - "seuil lpp 2027"
  - "taux minimal lpp 2027"
internal_links:
  - { href: "/fr/services/independants/", anchor: "comptabilité des indépendants" }
  - { href: "/fr/services/salaires/", anchor: "gestion des salaires" }
  - { href: "/fr/guides/premier-employe/", anchor: "engager un premier salarié" }
  - { href: "/fr/outils/charges-sociales/?prestation=salaires", anchor: "calculer les charges sociales" }
  - { href: "/fr/contact/", anchor: "décrire votre situation" }
faq:
  - q: "Combien un indépendant peut-il verser au pilier 3a en 2027 ?"
    a: "Sans 2e pilier, la déduction est limitée à {{fact:p3a.max_sans_lpp_taux_2027}} du revenu de l'activité lucrative, au plus {{fact:p3a.max_sans_lpp_montant_2027}} en {{fact:annee.reference@2027}} ({{fact:p3a.max_sans_lpp_montant_2027|ref}}). Avec un 2e pilier, le plafond est de {{fact:p3a.max_avec_lpp_2027}}."
  - q: "Quelle est la cotisation AVS minimale d'un indépendant en 2027 ?"
    a: "{{fact:avs.ind_cotisation_min_2027}} par an pour l'AVS, l'AI et les APG, contre {{fact:avs.ind_cotisation_min@2026}} en {{fact:annee.reference@2026}} ({{fact:avs.ind_cotisation_min_2027|ref}})."
  - q: "Le taux d'intérêt minimal LPP change-t-il les cotisations sur les salaires ?"
    a: "Non. Il fixe l'intérêt minimal que la caisse de pension crédite sur l'avoir de vieillesse obligatoire : {{fact:lpp.taux_interet_minimal_2027}} en {{fact:annee.reference@2027}}, contre {{fact:lpp.taux_interet_minimal@2026}} en {{fact:annee.reference@2026}}. Les bonifications prélevées sur les salaires dépendent de l'âge et du salaire coordonné."
date_published: "2026-12-25"
date_modified: "2026-12-25"
date_verification: "2026-12-25"
sources:
  - { titre: "Conseil fédéral, la rente minimale AVS/AI augmentera de 20 francs, communiqué du 2 octobre 2026", url: "https://www.admin.ch/fr/newnsb/BqB41FVYi5FB", consulte_le: "2026-12-25" }
  - { titre: "OFAS, montants valables à partir du 1er janvier 2027", url: "https://www.bsv.admin.ch/dam/fr/sd-web/7b0mzel2zpRw/f_Montants-valables_2027_bf.pdf", consulte_le: "2026-12-25" }
  - { titre: "Conseil fédéral, le taux d'intérêt minimal LPP relevé à 2 %, communiqué du 4 novembre 2026", url: "https://www.admin.ch/fr/newnsb/8DF8zxcfvu7l", consulte_le: "2026-12-25" }
  - { titre: "Commission LPP, recommandation d'un taux minimal de 1,75 %, communiqué du 31 août 2026", url: "https://www.admin.ch/fr/newnsb/0OLsO33MmzIC", consulte_le: "2026-12-25" }
  - { titre: "Ordonnance sur la prévoyance individuelle liée (OPP 3), RS 831.461.3", url: "https://www.fedlex.admin.ch/eli/cc/1985/1778_1778_1778/fr#art_7", consulte_le: "2026-12-25" }
  - { titre: "Centre d'information AVS/AI, mémento 2.02 Cotisations des indépendants", url: "https://www.ahv-iv.ch/p/2.02.f", consulte_le: "2026-12-25" }
---

Le Conseil fédéral relève les rentes AVS et AI de {{fact:avs.adaptation_rentes_2027}} au 1er janvier 2027 ({{fact:avs.adaptation_rentes_2027|ref}}). Cette décision du 2 octobre 2026 entraîne d'autres montants : cotisation minimale des indépendants, plafonds du pilier 3a et limites de la prévoyance professionnelle. Le taux d'intérêt minimal LPP, fixé séparément le 4 novembre 2026, remonte lui aussi.

Vous trouverez d'abord le tableau des chiffres, puis leur effet selon votre situation.

## Les chiffres 2026 et 2027 côte à côte

| Montant | {{fact:annee.reference@2026}} | {{fact:annee.reference@2027}} |
|---|---|---|
| Cotisation minimale AVS/AI/APG des indépendants, par an | {{fact:avs.ind_cotisation_min@2026}} | {{fact:avs.ind_cotisation_min_2027}} |
| Pilier 3a sans 2e pilier, plafond en francs | {{fact:p3a.max_sans_lpp_montant@2026}} | {{fact:p3a.max_sans_lpp_montant_2027}} |
| Pilier 3a avec 2e pilier | {{fact:p3a.max_avec_lpp@2026}} | {{fact:p3a.max_avec_lpp_2027}} |
| Seuil d'entrée LPP, salaire annuel | {{fact:lpp.seuil_entree@2026}} | {{fact:lpp.seuil_entree_2027}} |
| Déduction de coordination LPP | {{fact:lpp.deduction_coordination@2026}} | {{fact:lpp.deduction_coordination_2027}} |
| Taux d'intérêt minimal LPP | {{fact:lpp.taux_interet_minimal@2026}} | {{fact:lpp.taux_interet_minimal_2027}} |

Sources : communiqués du Conseil fédéral du 2 octobre et du 4 novembre 2026, fiche de l'OFAS sur les montants valables dès le 1er janvier 2027, consultés le 25 décembre 2026.

## Vous travaillez en indépendant

La cotisation minimale AVS/AI/APG passe de {{fact:avs.ind_cotisation_min@2026}} à {{fact:avs.ind_cotisation_min_2027}} par an. Elle concerne les indépendants dont le revenu est faible : la caisse de compensation la facture même si le calcul au taux du barème donnerait moins.

Sans 2e pilier, vous pouvez déduire jusqu'à {{fact:p3a.max_sans_lpp_taux_2027}} de votre revenu d'activité lucrative au pilier 3a, avec un plafond de {{fact:p3a.max_sans_lpp_montant_2027}} en {{fact:annee.reference@2027}}, contre {{fact:p3a.max_sans_lpp_montant@2026}} en {{fact:annee.reference@2026}}.

Vos acomptes de cotisations sont calculés sur le revenu que la caisse connaît. Si votre revenu change nettement, demandez-lui de les adapter plutôt que d'attendre la taxation définitive.

## Vous dirigez votre Sàrl ou votre SA et touchez un salaire

Comme salarié de votre société, vous êtes en principe affilié à une caisse de pension dès que votre salaire annuel dépasse le seuil d'entrée. Votre plafond 3a est alors celui des personnes avec 2e pilier : {{fact:p3a.max_avec_lpp_2027}} en {{fact:annee.reference@2027}}, contre {{fact:p3a.max_avec_lpp@2026}} en {{fact:annee.reference@2026}}.

Le taux d'intérêt minimal LPP vous concerne aussi comme assuré : il passe de {{fact:lpp.taux_interet_minimal@2026}} à {{fact:lpp.taux_interet_minimal_2027}} sur la part obligatoire de votre avoir de vieillesse. La Commission LPP proposait {{fact:lpp.commission_taux_recommande_2027}} ; le Conseil fédéral a retenu davantage.

## Vous employez du personnel

Le seuil d'entrée LPP passe de {{fact:lpp.seuil_entree@2026}} à {{fact:lpp.seuil_entree_2027}} de salaire annuel ({{fact:lpp.seuil_entree_2027|ref}}). Prenons une employée à temps partiel payée 22 800 francs par an, sans augmentation : elle dépasse le seuil en 2026, plus en 2027. Le règlement de votre caisse peut toutefois assurer des salaires plus bas que le minimum légal ; c'est lui qui tranche.

La déduction de coordination passe de {{fact:lpp.deduction_coordination@2026}} à {{fact:lpp.deduction_coordination_2027}}. Pour un salaire annuel de 60 000 francs, le salaire coordonné minimal légal baisse de 33 540 à 33 120 francs. Les bonifications de vieillesse minimales, calculées sur ce montant, diminuent un peu si le salaire ne change pas.

Ces deux limites changent dans le logiciel de paie au 1er janvier. Vérifiez-les avant le premier salaire de janvier et avant les annonces de début d'année à la caisse de pension.

## Avant le premier salaire de janvier

- Contrôlez dans la paie le seuil d'entrée et la déduction de coordination de {{fact:annee.reference@2027}} : {{fact:lpp.seuil_entree_2027}} et {{fact:lpp.deduction_coordination_2027}}.
- Repérez les salaires annuels proches du seuil, temps partiels compris.
- Indépendant, prévoyez {{fact:avs.ind_cotisation_min_2027}} de cotisation minimale et votre versement 3a.
- Dirigeant salarié, retenez le plafond 3a de {{fact:p3a.max_avec_lpp_2027}}.

Pour estimer le coût d'un salaire, utilisez le [calculateur de charges sociales](/fr/outils/charges-sociales/?prestation=salaires). Si vous engagez quelqu'un pour la première fois, lisez aussi le guide pour [engager un premier salarié](/fr/guides/premier-employe/). Le calculateur [combien coûte mon premier employé en 2027](/fr/outils/cout-premier-employe/) applique directement les montants LPP de 2027.

## Paie et prévoyance tenues par Justeo

Si vous nous confiez la [gestion des salaires](/fr/services/salaires/), nous reprenons ces montants dans vos fiches de paie dès janvier. Si vous êtes indépendant, voyez aussi notre offre de [comptabilité des indépendants](/fr/services/independants/). Pour une question précise, [décrivez votre situation](/fr/contact/).
