---
slug: "outils/cout-creation-societe"
lang: fr
page_type: outil
title: "Coût de création d'une Sàrl ou d'une SA"
description: "Estimez les frais de création d’une Sàrl ou d’une SA. Notre forfait genevois comprend l’acte notarié et l’inscription. Ajoutez les frais bancaires."
h1: "Coût de création d'une Sàrl ou d'une SA"
intent: "informationnelle / outil : budgéter la création d'une Sàrl ou d'une SA"
primary_query: "coût création sàrl"
secondary_queries:
  - "coût création sa suisse"
  - "frais registre du commerce sàrl"
  - "capital minimum sàrl sa"
  - "budget création société genève"
internal_links:
  - { href: "/fr/services/creation-entreprise/", anchor: "création d'entreprise" }
  - { href: "/fr/guides/creer-sarl-geneve/", anchor: "créer une Sàrl à Genève" }
  - { href: "/fr/tarifs/", anchor: "tarifs" }
  - { href: "/fr/contact/", anchor: "décrire votre projet" }
faq: []
date_published: "2026-12-21"
date_modified: "2026-12-24"
date_verification: "2026-12-21"
parametres:
  - "fact:co.sarl_capital_min"
  - "fact:co.sarl_liberation"
  - "fact:co.sa_capital_min"
  - "fact:co.sa_liberation_pct"
  - "fact:co.sa_liberation_montant"
  - "fact:co.sa_liberation_min"
  - "fact:co.acte_authentique"
  - "fact:oemol.inscription_sarl"
  - "fact:oemol.inscription_sa"
  - "fact:oemol.inscription_ri"
  - "fact:oemol.inscription_succursale_ch"
  - "fact:oemol.inscription_succursale_etranger"
  - "fact:lt.droit_emission"
  - "fact:lt.franchise"
  - "fact:lt.base_calcul"
  - "fact:ge.notaire_emolument_fixe"
  - "fact:ge.notaire_emolument_proportionnel"
  - "tarif:creation.sarl, creation.sa (montant, affichage, inclus, exclus)"
sources:
  - { titre: "Code des obligations (CO), art. 621, 629, 632, 773, 777, 777c", url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance sur les émoluments en matière de registre du commerce (OEmol-RC), annexe", url: "https://www.fedlex.admin.ch/eli/cc/2020/180/fr#annex_1", consulte_le: "2026-12-21" }
  - { titre: "Loi fédérale sur les droits de timbre (LT), art. 6 et 8", url: "https://www.fedlex.admin.ch/eli/cc/1974/11_11_11/fr#art_8", consulte_le: "2026-12-21" }
---

Le calcul distingue les frais de création du capital versé à la société.

## Capital libéré à la fondation

Le capital n'est pas une dépense : il est versé à la société et figure à son bilan. Une Sàrl a un capital minimal de {{fact:co.sarl_capital_min}} ({{fact:co.sarl_capital_min|ref}}), libéré intégralement à la fondation ({{fact:co.sarl_liberation|ref}}). Une SA a un capital minimal de {{fact:co.sa_capital_min}} ({{fact:co.sa_capital_min|ref}}) ; chaque action est libérée à {{fact:co.sa_liberation_pct}} au moins, et le total libéré atteint {{fact:co.sa_liberation_montant}} au moins ({{fact:co.sa_liberation_min|ref}}).

Le calculateur signale un capital ou un montant libéré inférieur à ces minimums.

## Émoluments fédéraux du registre du commerce

Le tarif fédéral fixe l'émolument de base d'une nouvelle inscription ({{fact:oemol.inscription_sa|ref}}).

| Inscription | Émolument |
|---|---|
| Sàrl | {{fact:oemol.inscription_sarl}} |
| SA | {{fact:oemol.inscription_sa}} |
| Raison individuelle | {{fact:oemol.inscription_ri}} |
| Succursale d'une entreprise suisse | {{fact:oemol.inscription_succursale_ch}} |
| Succursale d'une entreprise étrangère | {{fact:oemol.inscription_succursale_etranger}} |

La facture de l'office du registre du commerce donne le montant définitif.

## Droit de timbre d'émission sur les apports

Le droit de timbre d'émission est de {{fact:lt.droit_emission}} et se calcule sur {{fact:lt.base_calcul}} ({{fact:lt.base_calcul|ref}}). Les versements jusqu'à {{fact:lt.franchise}} au total en sont exonérés ({{fact:lt.franchise|ref}}). Une prime d'émission (agio) peut rendre le droit exigible même quand le capital nominal reste sous la franchise. Le montant affiché est un maximum.

## Honoraires du notaire à Genève

La fondation d'une Sàrl ou d'une SA se fait par acte authentique ({{fact:co.acte_authentique|ref}}). À Genève, le tarif du notaire comprend une part fixe et une part proportionnelle au capital ({{fact:ge.notaire_emolument_fixe|ref}}). Si vous ne choisissez pas le forfait, saisissez le devis du notaire pour obtenir le total.

## Notre forfait de création

Le forfait genevois comprend l’acte notarié et l’inscription au registre du commerce. {{tarif:creation.sarl.fondateurs}}. Pour une Sàrl, les {{fact:co.sarl_capital_min}} sont intégralement versés en espèces. Pour une SA, le capital souscrit est de {{fact:co.sa_capital_min}}, dont au moins {{fact:co.sa_liberation_montant}} versés en espèces.

Saisissez les frais bancaires à part. Le calcul ajoute le droit de timbre d’émission éventuel. Pour un siège vaudois, nous établissons une offre séparée. [Tarifs et conditions](/fr/tarifs/#g-creation-entreprise).

## Montants non estimés

- Apport en nature, avec rapport de fondation vérifié par un réviseur agréé.
- Supplément du notaire et du registre pour un capital au-dessus du minimum.
- Légalisation de documents étrangers.
- Coûts après l'inscription : comptabilité, salaires, domiciliation.

Les montants saisis restent dans votre navigateur, sauf si vous joignez le résumé à une demande d'offre ([politique de confidentialité](/fr/confidentialite/)).

## Constitution de votre société

- [Création d’entreprise](/fr/services/creation-entreprise/)
- [Étapes de création d’une Sàrl à Genève](/fr/guides/creer-sarl-geneve/)
- [Tarifs](/fr/tarifs/)
- [Revenir au résultat pour demander une offre écrite](#resultat)
