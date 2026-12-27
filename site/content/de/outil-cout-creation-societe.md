---
slug: "outils/gruendungskosten"
lang: "de"
page_type: "outil"
title: "Gründungskosten einer GmbH oder AG"
description: "Berechnen Sie die Gründungskosten einer GmbH oder AG. Die Genfer Pauschale umfasst Beurkundung und Handelsregistereintrag. Bankgebühren kommen hinzu."
h1: "Gründungskosten einer GmbH oder AG"
intent: "informativ / Rechner: die Gründung einer GmbH oder AG budgetieren"
primary_query: "gmbh gründen kosten"
secondary_queries:
  - "ag gründen kosten schweiz"
  - "handelsregistergebühren gmbh"
  - "mindestkapital gmbh ag"
  - "gründungskosten genf"
internal_links:
  - href: "/de/dienstleistungen/firmengruendung/"
    anchor: "Firmengründung"
  - href: "/de/ratgeber/gmbh-gruenden-genf/"
    anchor: "GmbH in Genf gründen"
  - href: "/de/preise/"
    anchor: "Preise"
  - href: "/de/kontakt/"
    anchor: "Vorhaben beschreiben"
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
  - titre: "Obligationenrecht (OR), Art. 621, 629, 632, 773, 777, 777c"
    url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr"
    consulte_le: "2026-12-21"
  - titre: "Verordnung über die Gebühren für das Handelsregister (GebV-HReg), Anhang"
    url: "https://www.fedlex.admin.ch/eli/cc/2020/180/fr#annex_1"
    consulte_le: "2026-12-21"
  - titre: "Bundesgesetz über die Stempelabgaben (StG), Art. 6 und 8"
    url: "https://www.fedlex.admin.ch/eli/cc/1974/11_11_11/fr#art_8"
    consulte_le: "2026-12-21"
---

Der Rechner trennt die Gründungskosten vom Kapital, das Sie in die Gesellschaft einzahlen.

## Bei der Gründung einbezahltes Kapital

Das Kapital ist keine Ausgabe: Es wird an die Gesellschaft geleistet und erscheint in ihrer Bilanz. Eine GmbH hat ein Mindeststammkapital von {{fact:co.sarl_capital_min}} ({{fact:co.sarl_capital_min|ref}}), das bei der Gründung vollständig einbezahlt wird ({{fact:co.sarl_liberation|ref}}). Eine AG hat ein Mindestaktienkapital von {{fact:co.sa_capital_min}} ({{fact:co.sa_capital_min|ref}}); jede Aktie wird zu mindestens {{fact:co.sa_liberation_pct}} liberiert, und der liberierte Gesamtbetrag erreicht mindestens {{fact:co.sa_liberation_montant}} ({{fact:co.sa_liberation_min|ref}}).

Der Rechner weist auf ein Kapital oder einen liberierten Betrag unter diesen Mindestwerten hin.

## Gebühren des Bundes für das Handelsregister

Der Gebührentarif des Bundes legt die Grundgebühr für eine Neueintragung fest ({{fact:oemol.inscription_sa|ref}}).

| Eintragung | Gebühr |
|---|---|
| GmbH | {{fact:oemol.inscription_sarl}} |
| AG | {{fact:oemol.inscription_sa}} |
| Einzelunternehmen | {{fact:oemol.inscription_ri}} |
| Zweigniederlassung eines Schweizer Unternehmens | {{fact:oemol.inscription_succursale_ch}} |
| Zweigniederlassung eines ausländischen Unternehmens | {{fact:oemol.inscription_succursale_etranger}} |

Den definitiven Betrag nennt die Rechnung des Handelsregisteramts.

## Emissionsabgabe auf Einlagen

Die Emissionsabgabe beträgt {{fact:lt.droit_emission}} und wird auf {{fact:lt.base_calcul}} berechnet ({{fact:lt.base_calcul|ref}}). Leistungen bis insgesamt {{fact:lt.franchise}} sind davon befreit ({{fact:lt.franchise|ref}}). Ein Agio kann die Abgabe auch dann auslösen, wenn das Nennkapital unter der Freigrenze bleibt. Der angezeigte Betrag ist ein Höchstwert.

## Notariatskosten in Genf

Die Gründung einer GmbH oder AG erfolgt durch öffentliche Urkunde ({{fact:co.acte_authentique|ref}}). In Genf setzt sich die Notariatsgebühr aus einem festen und einem kapitalabhängigen Teil zusammen ({{fact:ge.notaire_emolument_fixe|ref}}). Ohne unsere Pauschale geben Sie den Kostenvoranschlag des Notariats ein. Fehlt dieser Betrag, ist die Summe unvollständig.

## Unsere Gründungspauschale

Die Genfer Pauschale deckt die öffentliche Beurkundung und den Handelsregistereintrag. {{tarif:creation.sarl.fondateurs}}. Bei der GmbH werden {{fact:co.sarl_capital_min}} vollständig in bar einbezahlt. Bei der AG beträgt das gezeichnete Kapital {{fact:co.sa_capital_min}}. Davon werden mindestens {{fact:co.sa_liberation_montant}} in bar einbezahlt.

Geben Sie die Bankgebühren separat ein. Der Rechner addiert eine allfällige Emissionsabgabe. Bei Sitz in der Waadt erstellen wir eine separate Offerte. [Preise und Bedingungen](/de/preise/#g-creation-entreprise).

## Nicht geschätzte Beträge

- Sacheinlage, mit einem von einem zugelassenen Revisor geprüften Gründungsbericht.
- Zuschlag von Notariat und Handelsregister für ein Kapital über dem Minimum.
- Beglaubigung ausländischer Dokumente.
- Kosten nach der Eintragung: Buchhaltung, Löhne, Domizil.

Die erfassten Beträge bleiben in Ihrem Browser, ausser Sie legen die Zusammenfassung einer Offertanfrage bei ([Datenschutzerklärung](/de/datenschutz/)).

## Gründung Ihrer Gesellschaft

- [Firmengründung](/de/dienstleistungen/firmengruendung/)
- [Schritte zur GmbH-Gründung in Genf](/de/ratgeber/gmbh-gruenden-genf/)
- [Preise](/de/preise/)
- [Zurück zum Ergebnis, um eine schriftliche Offerte anzufragen](#resultat)
