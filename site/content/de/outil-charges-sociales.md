---
slug: "outils/sozialabgaben-rechner"
lang: "de"
page_type: "outil"
title: "Rechner für Sozialabgaben in Genf und der Waadt"
description: "Der Rechner verteilt AHV-, ALV-, BVG- und UVG-Beiträge eines in Genf oder im Kanton Waadt ausbezahlten Bruttolohns auf Arbeitgeber und Arbeitnehmende."
h1: "Sozialabgaben eines Lohns berechnen"
intent: "informativ / Rechner: Lohnkosten für den Arbeitgeber und Nettolohn vor Steuern ermitteln"
primary_query: "sozialabgaben arbeitgeber rechner"
secondary_queries:
  - "sozialabgaben genf 2026"
  - "lohnbeiträge schweiz"
  - "lohnkosten arbeitgeber waadt"
  - "nettolohn berechnen schweiz"
internal_links:
  - href: "/de/dienstleistungen/lohnbuchhaltung/"
    anchor: "Lohnbuchhaltung"
  - href: "/de/ratgeber/erster-mitarbeiter/"
    anchor: "die erste Person anstellen"
  - href: "/de/outils/honorar-schaetzung/"
    anchor: "Honorarschätzung"
  - href: "/de/kontakt/"
    anchor: "Anliegen beschreiben"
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
  - titre: "Merkblatt 2.01 Lohnbeiträge an die AHV, die IV und die EO"
    url: "https://www.ahv-iv.ch/p/2.01.f"
    consulte_le: "2026-12-21"
  - titre: "Merkblatt 2.08 Beiträge an die Arbeitslosenversicherung"
    url: "https://www.ahv-iv.ch/p/2.08.f"
    consulte_le: "2026-12-21"
  - titre: "Merkblatt 1.2027 Änderungen auf 1. Januar 2027"
    url: "https://www.ahv-iv.ch/p/1.2027.f"
    consulte_le: "2026-12-21"
  - titre: "Arbeitslosenversicherungsgesetz (AVIG), Art. 3"
    url: "https://www.fedlex.admin.ch/eli/cc/1982/2184_2184_2184/fr#art_3"
    consulte_le: "2026-12-21"
  - titre: "Unfallversicherungsgesetz (UVG), Art. 1a"
    url: "https://www.fedlex.admin.ch/eli/cc/1982/1676_1676_1676/fr#art_1a"
    consulte_le: "2026-12-21"
  - titre: "Verordnung über die Unfallversicherung (UVV), Art. 13"
    url: "https://www.fedlex.admin.ch/eli/cc/1983/38_38_38/fr#art_13"
    consulte_le: "2026-12-21"
  - titre: "Bundesgesetz über die berufliche Vorsorge (BVG), Art. 16"
    url: "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/fr#art_16"
    consulte_le: "2026-12-21"
  - titre: "Verordnung BVV 2, Art. 5"
    url: "https://www.fedlex.admin.ch/eli/cc/1984/543_543_543/fr#art_5"
    consulte_le: "2026-12-21"
  - titre: "Genf, Mitteilung des Staatsrats vom 15. Oktober 2025 (Familienzulagen, Mutterschaftsversicherung)"
    url: "https://www.ge.ch/document/communique-hebdomadaire-du-conseil-etat-du-15-octobre-2025"
    consulte_le: "2026-12-21"
  - titre: "Kantonale Ausgleichskasse Waadt, Merkblatt Beiträge 2026"
    url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/661c9d16899610f959c82cad63b6bd7d08478217dda7b668c8bc9ef690d9cf85.pdf/Portrait/Communiques/Notice-Cotisations-paritaires--allocations-familiales-2026.pdf"
    consulte_le: "2026-12-21"
  - titre: "Waadt, Beschluss des Staatsrats (PC Familles und Überbrückungsrente)"
    url: "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/decision/id/a5125c7a-977d-41f4-b8ef-5998507b5b06"
    consulte_le: "2026-12-21"
  - titre: "Waadt, Beschluss des Staatsrats (FONPRO)"
    url: "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/seance/1029311"
    consulte_le: "2026-12-21"
---

Der Rechner ermittelt den Nettolohn vor Steuern und die Kosten für den Arbeitgeber mit den Sätzen {{fact:annee.reference}}.

## Eingaben für die Berechnung der Sozialabgaben

- Bruttolohn pro Monat (12 oder 13 Auszahlungen) oder pro Jahr.
- Kanton, Genf oder Waadt, und in Genf die Kategorie der Lohnsumme.
- Altersstufe und BVG-Anteil, den der Arbeitgeber übernimmt.
- Sätze Ihres Unfallversicherers und Verwaltungskosten Ihrer AHV-Ausgleichskasse, sofern bekannt.
- Anzahl Kinder, damit die Familienzulagen angezeigt werden.

Wer weniger als {{fact:laa.anp_seuil}} arbeitet, ist nicht gegen Nichtberufsunfälle versichert ({{fact:laa.anp_seuil|ref}}): Lassen Sie diesen Satz leer.

## Gesetzliche Sätze im Rechner

### Erste Säule (AHV, IV, EO)

Der Gesamtsatz beträgt {{fact:avs.taux_total_salaire}} des Lohns ({{fact:avs.taux_avs}} für die AHV, {{fact:ai.taux}} für die IV, {{fact:apg.taux}} für die EO) und wird hälftig geteilt: {{fact:avs.taux_part_salarie}} tragen die Arbeitnehmenden, ebenso viel der Arbeitgeber. Er gilt für den gesamten Lohn, ohne Obergrenze.

### Arbeitslosenversicherung

Der Satz beträgt {{fact:ac.taux_total}}, also {{fact:ac.taux_part}} für jede Partei, bis zu einem Jahreslohn von {{fact:ac.plafond}} pro Arbeitsverhältnis. Darüber sind keine ALV-Beiträge geschuldet ({{fact:ac.solidarite|ref}}).

### Unfallversicherung

In der Schweiz beschäftigte Arbeitnehmende sind grundsätzlich obligatorisch versichert ({{fact:laa.obligation|ref}}), auf einem Lohn von höchstens {{fact:laa.gain_max}} pro Jahr. Die Prämiensätze hängen vom Versicherer und von der Tätigkeit ab und werden deshalb aus Ihrer Police übernommen; ohne erfassten Satz wird keine Prämie berechnet. Der Rechner weist die Prämie für Berufsunfälle dem Arbeitgeber und jene für Nichtberufsunfälle den Arbeitnehmenden zu, wie es das Gesetz vorsieht ({{fact:laa.primes_repartition|ref}}), ohne eine für die Arbeitnehmenden günstigere Vereinbarung zu berücksichtigen.

### Berufliche Vorsorge (BVG-Minimum)

Die Unterstellung wird obligatorisch, wenn der Jahreslohn {{fact:lpp.seuil_entree}} übersteigt. Der koordinierte Lohn entspricht dem Jahreslohn, begrenzt auf {{fact:lpp.salaire_max}}, abzüglich des Koordinationsabzugs von {{fact:lpp.deduction_coordination}}, mindestens aber {{fact:lpp.salaire_coordonne_min}}. Die Altersgutschriften betragen je nach Altersstufe {{fact:lpp.bonif_25_34}}, {{fact:lpp.bonif_35_44}}, {{fact:lpp.bonif_45_54}} oder {{fact:lpp.bonif_55_65}} davon ({{fact:lpp.bonifications_vieillesse|ref}}). Das Sparen beginnt {{fact:lpp.age_epargne}}; vorher sind nur die Risiken Tod und Invalidität versichert, {{fact:lpp.age_risque}}.

Geschätzt werden nur diese Mindestgutschriften. Risikoprämie, Verwaltungskosten und weitergehende Leistungen nach dem Reglement Ihrer Pensionskasse fliessen nicht in die Berechnung ein; der tatsächliche Beitrag ist daher höher. Der Arbeitgeber bezahlt mindestens die Hälfte der Beiträge ({{fact:lpp.repartition_cotisations|ref}}), und diese Hälfte setzt der Rechner standardmässig ein.

### Familienzulagen und Genfer Beiträge

Alle Genfer Kassen wenden einen einheitlichen Satz von {{fact:ge.af_taux}} an, den allein der Arbeitgeber trägt. Die kantonale Mutterschafts- und Adoptionsversicherung kommt mit {{fact:ge.amat_taux_total}} hinzu, also {{fact:ge.amat_taux_part}} für den Arbeitgeber und ebenso viel für die Arbeitnehmenden. Der Rechner fügt den Beitrag an die familienergänzende Kinderbetreuung und den Beitrag an die Berufsbildung hinzu, letzteren nach Lohnsummenkategorie, zu den Sätzen, die das kantonale Amt für Sozialversicherungen (OCAS) für das Jahr veröffentlicht.

### Familienzulagen und Waadtländer Beiträge

Im Kanton Waadt hängt der Satz der Familienzulagen von der Kasse ab, der der Arbeitgeber angeschlossen ist. Der Rechner wendet die nicht änderbaren Sätze der kantonalen Ausgleichskasse Waadt an: {{fact:vd.af_taux_ccvd}} für die Familienzulagen, {{fact:vd.accueil_jour_ccvd}} für die Tagesbetreuung von Kindern und {{fact:vd.frais_af_ccvd}} Verwaltungskosten ({{fact:vd.total_employeur_ccvd|ref}}). Der Beitrag für PC Familles und Überbrückungsrente beträgt {{fact:vd.pcfam_part}} für den Arbeitgeber und ebenso viel für die Arbeitnehmenden, jener an den kantonalen Berufsbildungsfonds (FONPRO) {{fact:vd.fonpro}} zulasten des Arbeitgebers.

## BVG-Beträge per 1. Januar 2027

Die Beitragssätze auf den Löhnen bleiben per 1. Januar 2027 unverändert ({{fact:avs.changements_2027|ref}}), die BVG-Beträge werden jedoch angepasst: Eintrittsschwelle {{fact:lpp.seuil_entree_2027}}, Koordinationsabzug {{fact:lpp.deduction_coordination_2027}}, höchster berücksichtigter Lohn {{fact:lpp.salaire_max_2027}} und minimaler koordinierter Lohn {{fact:lpp.salaire_coordonne_min_2027}}.

Der Rechner wendet standardmässig die Werte {{fact:annee.reference}} an; ein anderes Jahr lässt sich wählen, sobald dessen offizielle Beträge veröffentlicht sind.

## Grenzen der Berechnung

- Ein einziger Arbeitgeber und ein ganzjährig ausbezahlter Lohn, ohne anteilige Kürzung der Obergrenzen.
- Keine Quellensteuer ({{fact:is.champ|ref}}).
- Keine AHV-Freibeträge: {{fact:avs.franchise_salaire_minime}} pro Jahr für einen geringfügigen Lohn ({{fact:avs.franchise_salaire_minime|ref}}), {{fact:avs.franchise_retraite}} ab dem Referenzalter ({{fact:avs.franchise_retraite|ref}}).
- Keine Krankentaggeldversicherung und keine Vorsorge über das BVG-Minimum hinaus.
- Verwaltungskosten der AHV-Ausgleichskasse nur, wenn ihr Satz erfasst ist.

Die Schaltfläche «Offerte anfragen» unter dem [Ergebnis](#resultat) übernimmt Kanton und Altersgruppe, ohne Lohn und Beträge, über den Sitzungsspeicher des Browsers. Wir erhalten sie nur, wenn Sie das Formular absenden.

## Erste Anstellung und Lohnbuchhaltung

- [Erste Anstellung](/de/ratgeber/erster-mitarbeiter/)
- [Lohnbuchhaltung und Sozialversicherungen](/de/dienstleistungen/lohnbuchhaltung/)

Das Ergebnis hängt von den Sätzen Ihrer Pensionskasse und Ihrer Unfallversicherung ab. Prüfen Sie die Beträge bei Ihren Versicherern.
