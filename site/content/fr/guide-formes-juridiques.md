---
slug: "guides/formes-juridiques-nouvelles-entreprises"
lang: fr
page_type: guide
title: "Raison individuelle, Sàrl ou SA : le choix des créateurs"
description: "Chaque trimestre, la part des raisons individuelles, Sàrl et SA parmi les nouvelles entreprises du registre du commerce suisse, par canton, avec le CSV."
h1: "Raison individuelle, Sàrl ou SA, le choix des nouveaux entrepreneurs suisses"
intent: "informationnelle : savoir quelle forme juridique choisissent les nouvelles entreprises suisses, trimestre par trimestre et par canton"
primary_query: "nouvelles entreprises suisse forme juridique"
secondary_queries:
  - "raison individuelle ou sàrl statistique"
  - "nombre de créations d'entreprises suisse"
  - "créations sàrl sa suisse trimestre"
  - "nouvelles inscriptions registre du commerce"
internal_links:
  - { href: "/fr/guides/creer-sarl-geneve/", anchor: "créer une Sàrl à Genève" }
  - { href: "/fr/outils/cout-creation-societe/", anchor: "coût de création d'une Sàrl ou d'une SA" }
  - { href: "/fr/services/creation-entreprise/", anchor: "création d'entreprise" }
faq: []
date_published: "2026-12-25"
date_modified: "2026-12-25"
date_verification: "2026-12-25"
parametres:
  - "fact:co.ri_seuil"
  - "fact:co.ri_volontaire"
  - "fact:co.sarl_capital_min"
  - "fact:co.sa_capital_min"
sources:
  - { titre: "Feuille officielle suisse du commerce (FOSC), portail amtsblattportal.ch, rubrique HR01 « Nouvelles inscriptions »", url: "https://amtsblattportal.ch", consulte_le: "2026-12-25" }
  - { titre: "Code des obligations, art. 931 (inscription de l'entreprise individuelle)", url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr#art_931", consulte_le: "2026-12-25" }
---

Chaque trimestre, nous comptons les nouvelles inscriptions publiées dans la Feuille officielle suisse du commerce (FOSC) pour toute la Suisse, et la forme juridique de chacune. Les chiffres ci-dessous, le graphique et le fichier CSV sont calculés par un script, sans saisie à la main.

## Chiffres du dernier trimestre

{{graphique:formes-citation}}

## Formes juridiques des nouvelles entreprises par trimestre

{{graphique:formes-trimestres}}

La raison individuelle se crée sans capital minimal. Son inscription au registre du commerce devient obligatoire dès un chiffre d'affaires de {{fact:co.ri_seuil}} ({{fact:co.ri_seuil|ref}}) et {{fact:co.ri_volontaire}} en dessous. La Sàrl demande un capital d'au moins {{fact:co.sarl_capital_min}}, la SA d'au moins {{fact:co.sa_capital_min}}. Pour comparer les frais de départ, le calculateur du [coût de création d'une Sàrl ou d'une SA](/fr/outils/cout-creation-societe/) reprend les émoluments et le capital à libérer.

## Répartition par canton

{{graphique:formes-cantons}}

Le canton est celui du registre du commerce qui publie l'inscription, soit celui du siège de l'entreprise.

## Méthode et limites

- Source : publications de la FOSC sous la rubrique HR01 « Nouvelles inscriptions », lues par l'interface publique du portail amtsblattportal.ch. Chaque publication est rattachée au trimestre de sa date de publication.
- Forme juridique : code indiqué dans chaque publication, selon la nomenclature des formes juridiques de l'Office fédéral de la statistique.
- Nouvelles entreprises : raisons individuelles, Sàrl, SA, sociétés de personnes et autres formes. Les succursales, les associations et les fondations sont comptées à part.
- Doublons : une entreprise publiée deux fois dans le même trimestre, avec le même numéro IDE, n'est comptée qu'une fois.
- Contrôle : pour chaque mois, le nombre de publications lues doit égaler le total annoncé par le portail ; sinon, aucun chiffre n'est publié.
- Limites : une inscription ne dit rien de l'activité réelle de l'entreprise. Les raisons individuelles sous le seuil d'inscription obligatoire n'apparaissent que si elles s'inscrivent volontairement : elles sont donc sous-représentées.

La série s'allonge après la fin de chaque trimestre. Le fichier [données des formes juridiques (CSV)](/donnees/formes-juridiques-nouvelles-entreprises.csv) donne, par trimestre, le nombre d'inscriptions de chaque forme pour la Suisse et pour chaque canton. Vous pouvez reprendre les chiffres et le graphique en citant la source avec un lien vers cette page.

## Créer votre entreprise

- [Créer une Sàrl à Genève](/fr/guides/creer-sarl-geneve/) : étapes, capital et délais.
- [Création d'entreprise](/fr/services/creation-entreprise/) : nous préparons les statuts et la réquisition au registre du commerce.
