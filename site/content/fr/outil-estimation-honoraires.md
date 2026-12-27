---
slug: "outils/estimation-honoraires"
lang: fr
page_type: outil
title: "Estimation des honoraires fiduciaires d'une PME"
description: "Calculez votre budget mensuel et annuel selon les prestations choisies. Si le volume dépasse le forfait, nous précisons le prix dans l’offre écrite."
h1: "Estimer mon budget"
intent: "commerciale : obtenir un ordre de grandeur de prix avant de demander une offre"
primary_query: "estimation honoraires fiduciaire"
secondary_queries:
  - "calcul prix fiduciaire"
  - "combien coûte une fiduciaire pme"
  - "prix comptabilité mensuelle"
internal_links:
  - { href: "/fr/tarifs/", anchor: "grille des tarifs" }
  - { href: "/fr/services/comptabilite/", anchor: "comptabilité" }
  - { href: "/fr/services/creation-entreprise/", anchor: "création d'entreprise" }
  - { href: "/fr/services/salaires/", anchor: "salaires" }
  - { href: "/fr/comment-ca-marche/", anchor: "offre écrite" }
  - { href: "/fr/contact/", anchor: "demander une offre" }
faq: []
date_published: "2026-12-21"
date_modified: "2026-12-25"
date_verification: "2026-12-21"
parametres:
  - "tarif:comptabilite.suivi_simple, tva.decomptes, fiscalite.declaration_societe (montant, affichage)"
  - "tarif:salaires.par_collaborateur, salaires.impot_source (montant, affichage)"
  - "tarif:creation.sarl, creation.sa, domiciliation.siege, ouverture.dossier (montant, affichage)"
  - "tarifs.json#tva (taux normal, fait tva.taux_normal)"
  - "tarifs.json#sur_devis (service, prestation, facteurs)"
sources:
  - { titre: "Loi fédérale régissant la taxe sur la valeur ajoutée (LTVA), art. 25", url: "https://www.fedlex.admin.ch/eli/cc/2009/615/fr#art_25", consulte_le: "2026-12-21" }
---

Cette estimation repose sur nos [tarifs](/fr/tarifs/) du {{fact:page.date_verification}}. Nous chiffrons les prestations sans montant et les dépassements dans l’offre écrite.

## Changement de fiduciaire

Pour estimer le suivi courant, relevez le nombre d’écritures du dernier exercice et le nombre de salariés. Notez à part le dernier mois clôturé et les périodes à reprendre. Vous pourrez ainsi distinguer le budget régulier du coût ponctuel de la reprise, à chiffrer sur devis.

## Montants non estimés

- Entrées et sorties de salariés, facturées séparément ([tarifs des salaires](/fr/tarifs/#g-salaires)).
- Reprise d'un historique comptable, liquidation, travaux hors forfait.
- Impôts des particuliers et secrétariat de société, sur offre.
- Frais bancaires et éventuels suppléments du notaire ou du registre. Le forfait genevois comprend déjà l’acte notarié et l’inscription. Pour le détail, utilisez le [calculateur du coût de création](/fr/outils/cout-creation-societe/).

Les calculs restent dans votre navigateur. Le résumé ne nous parvient que si vous le joignez à une demande d'offre ([politique de confidentialité](/fr/confidentialite/)).

## Prestations et coût d’une embauche

- [Comptabilité et comptes annuels](/fr/services/comptabilite/)
- [Création d’une Sàrl ou d’une SA](/fr/services/creation-entreprise/)
- [Salaires et assurances sociales](/fr/services/salaires/)
- [Calculer les charges sociales](/fr/outils/charges-sociales/)
- [Revenir au résultat pour demander une offre écrite](#resultat)
