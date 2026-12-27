---
slug: "services/salaires"
lang: fr
page_type: service
title: "Gestion des salaires pour employeurs à Genève"
description: "Chaque mois, nous calculons la paie de vos salariés, établissons leurs fiches de salaire et préparons les décomptes des assurances sociales."
h1: "Salaires et assurances sociales"
intent: "commerciale : externaliser la gestion des salaires"
primary_query: "fiduciaire salaires genève"
secondary_queries:
  - "externaliser paie pme"
  - "gestion des salaires vaud"
  - "charges sociales employeur"
  - "certificat de salaire fiduciaire"
internal_links:
  - { href: "/fr/outils/charges-sociales/?prestation=salaires", anchor: "calculer les charges sociales" }
  - { href: "/fr/guides/premier-employe/", anchor: "engager votre premier salarié" }
  - { href: "/fr/services/comptabilite/", anchor: "comptabilité" }
  - { href: "/fr/services/impots-particuliers/", anchor: "impôt à la source" }
  - { href: "/fr/tarifs/", anchor: "tarifs" }
  - { href: "/fr/contact/", anchor: "décrire votre besoin" }
faq:
  - q: "Combien coûte la paie d'un salarié imposé à la source ?"
    a: "Comptez {{tarif:salaires.par_collaborateur.prix}} pour la paie, plus {{tarif:salaires.impot_source.prix}} pour l'impôt à la source : retenue, décomptes au canton et récapitulation annuelle. Prix hors TVA."
  - q: "Qu'est-ce qui change pour la paie au 1er janvier 2027 ?"
    a: "Les taux de cotisation ne changent pas, selon {{fact:avs.changements_2027|ref}}. Le seuil d'entrée LPP passe à {{fact:lpp.seuil_entree_2027}}, la déduction de coordination à {{fact:lpp.deduction_coordination_2027}} et le salaire maximal LPP à {{fact:lpp.salaire_max_2027}}. Le salaire minimum genevois passe à {{fact:ge.salaire_minimum_2027}} ({{fact:ge.salaire_minimum_2027|ref}})."
  - q: "Un employé à temps partiel est-il assuré contre les accidents non professionnels ?"
    a: "Oui, s'il travaille au moins {{fact:laa.anp_seuil}} chez vous ({{fact:laa.anp_seuil|ref}}). En dessous, il est couvert pour les accidents professionnels, et ses accidents de trajet comptent comme tels ({{fact:laa.trajet_temps_partiel|ref}})."
  - q: "Un frontalier domicilié en France est-il imposé à la source ?"
    a: "Oui à Genève ({{fact:ge.frontaliers_regime|ref}}). Dans le canton de Vaud, l'employeur retient l'impôt seulement si le frontalier ne remplit pas les conditions de l'accord franco-suisse : retour quotidien, attestation de résidence fiscale, télétravail limité ({{fact:vd.frontaliers_france|ref}})."
sources:
  - { titre: "Centre d'information AVS/AI, changements au 1er janvier 2027", url: "https://www.ahv-iv.ch/p/1.2027.f", consulte_le: "2026-12-21" }
  - { titre: "OFAS, montants valables dès le 1er janvier 2027", url: "https://www.bsv.admin.ch/dam/fr/sd-web/7b0mzel2zpRw/f_Montants-valables_2027_bf.pdf", consulte_le: "2026-12-21" }
  - { titre: "Conseil d'État genevois, communiqué hebdomadaire du 7 octobre 2026", url: "https://www.ge.ch/document/communique-hebdomadaire-du-conseil-etat-du-7-octobre-2026", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance sur l'assurance-accidents (OLAA), art. 13", url: "https://www.fedlex.admin.ch/eli/cc/1983/38_38_38/fr#art_13", consulte_le: "2026-12-21" }
  - { titre: "AFC-GE, Directives concernant l'impôt à la source", url: "https://www.ge.ch/document/42009/annexe/file/580297", consulte_le: "2026-12-21" }
  - { titre: "État de Vaud, personnes imposées à la source", url: "https://www.vd.ch/etat-droit-finances/impots/pour-les-employeurs/impot-a-la-source/personnes-imposees-a-la-source-/-sourciers/", consulte_le: "2026-12-21" }
date_published: "2026-12-21"
date_modified: "2026-12-25"
date_verification: "2026-12-21"
---

## Compris dans le forfait

- Une paie par mois et une fiche de salaire par salarié
- Jusqu'à 5 éléments variables par fiche : heures, primes, indemnités
- Décomptes AVS, allocations familiales, LPP, LAA et indemnités journalières maladie, avec un assureur par branche
- Certificats de salaire en fin d'année
- Fichier de paiement des salaires, que vous validez
- Journal comptable de la paie

{{tarif:salaires.par_collaborateur.delai}}

## En option, hors TVA

- Salarié imposé à la source : {{tarif:salaires.impot_source.prix}}
- Entrée d'un salarié : {{tarif:salaires.entree.prix}} ; aucun supplément pour les salariés présents au début du mandat
- Sortie d'un salarié : {{tarif:salaires.sortie.prix}}
- Paie hors cycle ou plus de 5 éléments variables par fiche : tarif horaire

## Préparer la première paie

1. Vous nous indiquez votre effectif, votre canton et vos caisses AVS, LPP et LAA.
2. Nous contrôlons les affiliations et vous signalons celles qui manquent. Sur demande, nous préparons les demandes, que vous signez, hors forfait au tarif horaire du support administratif après préavis.
3. Nous saisissons les données des salariés.
4. Chaque mois, vous nous transmettez les éléments variables au plus tard le 20, et nous calculons la paie.

## À voir aussi

- [Engager votre premier salarié](/fr/guides/premier-employe/) : affiliations et cotisations de l'employeur
- [Calculer les charges sociales](/fr/outils/charges-sociales/?prestation=salaires)
- [Comptabilité et comptes annuels](/fr/services/comptabilite/)
