---
slug: "outils/kosten-erster-mitarbeiter"
lang: de
page_type: outil
title: "Kosten eines ersten Mitarbeiters 2027 in Genf und Waadt"
description: "Was kostet ein erster Mitarbeiter 2027? Der Rechner addiert zum Bruttolohn die Arbeitgeberbeiträge in Genf oder in der Waadt, mit den Sätzen 2027."
h1: "Kosten meines ersten Mitarbeiters 2027"
intent: "informativ / Tool: die Gesamtkosten eines ersten Mitarbeiters für den Arbeitgeber 2027 in Genf oder im Kanton Waadt kennen"
primary_query: "kosten erster mitarbeiter schweiz"
secondary_queries:
  - "arbeitgeberkosten lohn 2027"
  - "arbeitgeberbeiträge genf 2027"
  - "was kostet ein mitarbeiter waadt"
  - "koordinationsabzug 2027"
internal_links:
  - { href: "/de/ratgeber/erster-mitarbeiter/", anchor: "den ersten Mitarbeiter einstellen" }
  - { href: "/de/ratgeber/sozialversicherungen-betraege-2027-selbststaendige-kmu/", anchor: "Sozialversicherungsbeträge 2027" }
  - { href: "/de/outils/sozialabgaben-rechner/", anchor: "Sozialabgaben-Rechner" }
  - { href: "/de/dienstleistungen/lohnbuchhaltung/", anchor: "Lohnbuchhaltung" }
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
  - { titre: "OCAS Genf, Neuerungen und Kennzahlen der Sozialversicherungen 2027 (auf Französisch)", url: "https://www.ocas.ch/actualites/nouveautes-et-chiffres-cles-des-assurances-sociales-2027", consulte_le: "2026-12-22" }
  - { titre: "BSV, ab 1. Januar 2027 gültige Beträge (auf Französisch)", url: "https://www.bsv.admin.ch/dam/fr/sd-web/7b0mzel2zpRw/f_Montants-valables_2027_bf.pdf", consulte_le: "2026-12-21" }
  - { titre: "Merkblatt 1.2027 Änderungen auf 1. Januar 2027", url: "https://www.ahv-iv.ch/p/1.2027.d", consulte_le: "2026-12-21" }
  - { titre: "Verordnung BVV 2, Grenzbeträge ab 2027 (AS 2026 547)", url: "https://www.fedlex.admin.ch/eli/oc/2026/547/de", consulte_le: "2026-12-22" }
  - { titre: "Kantonale Ausgleichskasse Waadt, Merkblatt Beiträge 2027 (auf Französisch)", url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/ba1ec405627ad2c8442cac1a83b77cff4ae1252bcbd47b9026c5258b83ad0f3a.pdf/Portrait/Communiques/Notice-Informations-cotisations-paritaires-allocations-familiales-2027.pdf", consulte_le: "2026-12-22" }
  - { titre: "Bundesgesetz über die berufliche Vorsorge (BVG), Art. 66", url: "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/de#art_66", consulte_le: "2026-12-21" }
---

Sie stellen {{fact:annee.reference_2027}} zum ersten Mal jemanden ein? Geben Sie den geplanten Bruttolohn ein: Der Rechner addiert die Sozialbeiträge des Arbeitgebers und zeigt die Gesamtkosten pro Jahr und pro Monat. Der Link der Seite übernimmt Ihre Eingaben, damit Sie die Berechnung teilen können.

## Was der Arbeitgeber zusätzlich zum Lohn zahlt

- AHV, IV und EO: {{fact:avs.taux_part_salarie_2027}} des Lohns für den Arbeitgeber, gleich viel für den Mitarbeiter ({{fact:avs.taux_total_salaire_2027}} insgesamt).
- Arbeitslosenversicherung: {{fact:ac.taux_part_2027}} für jede Partei, bis zu einem Jahreslohn von {{fact:ac.plafond_2027}}.
- Berufliche Vorsorge: ab einem Jahreslohn von {{fact:lpp.seuil_entree_2027}} minimale Altersgutschrift auf dem koordinierten Lohn, wovon der Arbeitgeber mindestens die Hälfte zahlt ({{fact:lpp.repartition_cotisations|ref}}).
- In Genf: Familienzulagen zu {{fact:ge.af_taux_2027}} und kantonale Mutterschaftsversicherung zu {{fact:ge.amat_taux_part_2027}} für den Arbeitgeber, dazu die Beiträge an die familienergänzende Betreuung und an die Berufsbildung.
- Im Kanton Waadt: Familienzulagen zu {{fact:vd.af_taux_ccvd_2027}} bei der kantonalen Kasse, PC Familles zu {{fact:vd.pcfam_part_2027}} und FONPRO zu {{fact:vd.fonpro_2027}}, dazu Tagesbetreuung und Verwaltungskosten der Kasse.

## BVG-Beträge 2027

{{fact:annee.reference_2027}} wird der Anschluss an eine Pensionskasse ab einem Jahreslohn über {{fact:lpp.seuil_entree_2027}} obligatorisch. Der koordinierte Lohn ist der Lohn, begrenzt auf {{fact:lpp.salaire_max_2027}}, abzüglich des Koordinationsabzugs von {{fact:lpp.deduction_coordination_2027}}, mindestens {{fact:lpp.salaire_coordonne_min_2027}}. Der Rechner wendet diese Beträge und die Gutschrift der gewählten Altersstufe an.

## Was Ihr Versicherer festlegt

Die Unfallversicherungsprämie hängt von Ihrem Versicherer und vom Risiko Ihrer Tätigkeit ab; sie gilt für einen Lohn bis {{fact:laa.gain_max_2027}} pro Jahr. Wer weniger als {{fact:laa.anp_seuil}} arbeitet, ist nicht gegen Nichtberufsunfälle versichert. Auch die Verwaltungskosten Ihrer AHV-Kasse und das Reglement Ihrer Pensionskasse sind unterschiedlich. Diese Sätze sind nicht amtlich: Geben Sie die Sätze aus Ihren Verträgen ein, sonst lässt die Berechnung sie weg.

## Beispiele ohne JavaScript

Die Tabelle unter dem Rechner zeigt die Kosten von drei Jahreslöhnen in Genf und im Kanton Waadt. Sie verwendet dieselben Sätze, ohne Unfallversicherungsprämie und ohne Kassenkosten.

## Weiterlesen

- [Den ersten Mitarbeiter einstellen](/de/ratgeber/erster-mitarbeiter/): die Schritte vor der ersten Lohnzahlung.
- [Sozialversicherungsbeträge 2027](/de/ratgeber/sozialversicherungen-betraege-2027-selbststaendige-kmu/): was sich am 1. Januar ändert.
- [Sozialabgaben-Rechner](/de/outils/sozialabgaben-rechner/): Familienzulagen, Genfer Lohnsumme und Wahl des Jahres.
- [Lohnbuchhaltung](/de/dienstleistungen/lohnbuchhaltung/): Wir erstellen Lohnabrechnungen und Beitragsabrechnungen.
