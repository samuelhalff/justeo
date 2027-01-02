---
slug: "guides/taux-dette-fiscale-nette-2027-branches"
lang: fr
page_type: guide
title: "Taux de la dette fiscale nette 2027 par branche (TDFN)"
description: "Les 440 branches et activités de la liste officielle de l'AFC et leur taux de la dette fiscale nette 2027, de 0,1 % à 6,8 %, avec recherche et CSV."
h1: "Taux de la dette fiscale nette (TDFN) 2027 par branche et activité"
intent: "informationnelle : trouver le taux de la dette fiscale nette applicable à une branche ou à une activité en 2027"
primary_query: "taux de la dette fiscale nette 2027"
secondary_queries:
  - "tdfn 2027 par branche"
  - "taux tdfn liste afc"
  - "tdfn restaurant taux"
  - "tdfn fiduciaire taux"
  - "saldosteuersatz 2027"
internal_links:
  - { href: "/fr/services/tva/", anchor: "décomptes TVA" }
  - { href: "/fr/guides/tva-immatriculation/", anchor: "s'immatriculer à la TVA" }
  - { href: "/fr/guides/calendrier-fiscal-social-2027-geneve-vaud/", anchor: "échéances TVA 2027" }
  - { href: "/fr/guides/montants-sociaux-2027-independants-pme/", anchor: "chiffres clés PME 2027" }
  - { href: "/fr/contact/", anchor: "décrire votre situation" }
faq:
  - q: "Les taux de la dette fiscale nette ont-ils changé au 1er janvier 2027 ?"
    a: "Non. L'ordonnance de l'Administration fédérale des contributions du 5 septembre 2024 (RS 641.202.62), dans son état au 1er janvier 2025, est la version en vigueur sur Fedlex le 2 janvier 2027."
  - q: "Comment se calcule la TVA due avec un taux de la dette fiscale nette ?"
    a: "L'assujetti multiplie la somme des contre-prestations imposables, impôt inclus, de la période de décompte par le taux autorisé par l'Administration fédérale des contributions (art. 37 al. 2 LTVA). Il ne déduit pas d'impôt préalable : le taux en tient compte."
  - q: "Une entreprise peut-elle appliquer plusieurs taux ?"
    a: "Oui. Le taux correspondant est autorisé pour chaque activité dont la part au chiffre d'affaires total provenant de prestations imposables dépasse 10 % (art. 86 al. 1 OTVA)."
date_published: "2027-01-02"
date_modified: "2027-01-02"
date_verification: "2027-01-02"
sources:
  - { titre: "Ordonnance de l'AFC sur la valeur des taux de la dette fiscale nette par branche et activité (RS 641.202.62), état au 1er janvier 2025", url: "https://www.fedlex.admin.ch/eli/cc/2024/500/fr", consulte_le: "2027-01-02" }
  - { titre: "Verordnung der ESTV über die Höhe der Saldosteuersätze nach Branchen und Tätigkeiten (SR 641.202.62), Stand am 1. Januar 2025", url: "https://www.fedlex.admin.ch/eli/cc/2024/500/de", consulte_le: "2027-01-02" }
  - { titre: "Loi sur la TVA (LTVA, RS 641.20), art. 35 et 37", url: "https://www.fedlex.admin.ch/eli/cc/2009/615/fr#art_37", consulte_le: "2027-01-02" }
  - { titre: "Ordonnance sur la TVA (OTVA, RS 641.201), art. 79, 81 et 86, état au 1er janvier 2027", url: "https://www.fedlex.admin.ch/eli/cc/2009/828/fr#art_86", consulte_le: "2027-01-02" }
---

La liste officielle de l'Administration fédérale des contributions attribue un taux de la dette fiscale nette à 440 branches et activités. Dix taux sont utilisés en 2027 : 0,1 %, 0,6 %, 1,3 %, 2,1 %, 3,0 %, 3,7 %, 4,5 %, 5,3 %, 6,2 % et 6,8 %. Ils figurent dans l'annexe de l'ordonnance RS 641.202.62, dont la version du 1er janvier 2025 est toujours en vigueur le 2 janvier 2027.

## Liste des taux 2027 par branche et activité

Les libellés sont ceux de l'annexe de l'ordonnance, dans l'ordre du texte officiel. Saisissez un mot dans le champ pour réduire la liste.

{{graphique:filtre-tableau}}

{{tableau:tdfn-2027}}

Source : annexe de l'ordonnance de l'AFC sur la valeur des taux de la dette fiscale nette par branche et activité (RS 641.202.62), texte publié sur Fedlex et lu le 2 janvier 2027. Le fichier [taux de la dette fiscale nette 2027 (CSV)](/donnees/taux-dette-fiscale-nette-2027.csv) contient la liste en français et en allemand, les deux langues dans lesquelles ce tableau a été repris.

## Calcul de l'impôt avec un taux de la dette fiscale nette

L'assujetti multiplie le chiffre d'affaires imposable de la période, TVA comprise, par le taux de sa branche (art. 37 al. 2 LTVA). Avec un taux de 6,2 %, un chiffre d'affaires de 100 000 francs TVA comprise donne 6 200 francs d'impôt à verser. Le taux tient compte de l'impôt préalable usuel dans la branche (art. 37 al. 3 LTVA) : l'entreprise ne le déduit donc pas elle-même. Le décompte est {{fact:tva.periode_tdfn}} ({{fact:tva.periode_tdfn|ref}}). L'assujetti peut demander le décompte annuel ({{fact:tva.decompte_annuel_plafond|ref}}).

## Conditions d'accès à la méthode

| Condition | Valeur | Base légale |
|---|---|---|
| Chiffre d'affaires annuel provenant de prestations imposables | au plus {{fact:tva.tdfn_plafond_ca}} | {{fact:tva.tdfn_plafond_ca|ref}} |
| Impôt dû, calculé au taux de la dette fiscale nette | au plus {{fact:tva.tdfn_plafond_impot}} | {{fact:tva.tdfn_plafond_impot|ref}} |
| Durée minimale d'application | {{fact:tva.tdfn_duree_min}}, sauf si l'AFC modifie le taux autorisé | {{fact:tva.tdfn_duree_min|ref}} ; art. 81 al. 2 OTVA |
| Attente avant de revenir de la méthode effective à cette méthode | {{fact:tva.effective_vers_tdfn}} | {{fact:tva.effective_vers_tdfn|ref}} |
| Assujettis exclus de la méthode | notamment les groupes d'imposition, les assujettis qui ont leur siège à l'étranger et ceux qui peuvent décompter aux taux forfaitaires | art. 77 al. 2 OTVA |
| Annonce d'un changement de méthode | au plus tard 60 jours après le début de la période fiscale | art. 79 al. 1 et art. 81 al. 1 OTVA |

## Règles d'emploi de la liste

Les taux des branches de production ne s'appliquent que si le prix demandé comprend aussi le matériel ; les tâcherons, le travail à façon, les travaux de montage et l'ouvrage pur ont leurs propres taux (art. 1 al. 2 de l'ordonnance). Les taux des branches de commerce ne valent que pour des biens neufs (art. 1 al. 3).

Une entreprise qui exerce plusieurs activités reçoit un taux pour chaque activité dont la part au chiffre d'affaires imposable dépasse 10 % (art. 86 al. 1 OTVA). Les chiffres d'affaires des activités soumises au même taux s'additionnent pour ce calcul (art. 86 al. 3 OTVA).

## Décomptes TVA tenus par Justeo

Nous établissons les [décomptes TVA](/fr/services/tva/) à la méthode effective ou aux taux de la dette fiscale nette. Les dates de remise figurent dans le [calendrier fiscal et social 2027](/fr/guides/calendrier-fiscal-social-2027-geneve-vaud/).
