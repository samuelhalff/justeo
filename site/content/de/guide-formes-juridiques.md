---
slug: "ratgeber/rechtsformen-neue-unternehmen-schweiz"
lang: de
page_type: guide
title: "Einzelunternehmen, GmbH oder AG: die Wahl der Gründer"
description: "Jedes Quartal der Anteil von Einzelunternehmen, GmbH und AG an den neuen Unternehmen im Schweizer Handelsregister, nach Kanton, mit CSV-Datei."
h1: "Einzelunternehmen, GmbH oder AG, die Wahl der neuen Unternehmer in der Schweiz"
intent: "informativ: erfahren, welche Rechtsform neue Schweizer Unternehmen wählen, Quartal für Quartal und nach Kanton"
primary_query: "neugründungen schweiz rechtsform"
secondary_queries:
  - "einzelunternehmen oder gmbh statistik"
  - "anzahl firmengründungen schweiz"
  - "neue gmbh ag schweiz quartal"
  - "handelsregister neueintragungen"
internal_links:
  - { href: "/de/ratgeber/gmbh-gruenden-genf/", anchor: "eine GmbH in Genf gründen" }
  - { href: "/de/outils/gruendungskosten/", anchor: "Gründungskosten einer GmbH oder AG" }
  - { href: "/de/dienstleistungen/firmengruendung/", anchor: "Firmengründung" }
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
  - { titre: "Schweizerisches Handelsamtsblatt (SHAB), amtsblattportal.ch, Rubrik HR01 «Neueintragungen»", url: "https://amtsblattportal.ch", consulte_le: "2026-12-25" }
  - { titre: "Obligationenrecht, Art. 931 (Eintragung des Einzelunternehmens)", url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/de#art_931", consulte_le: "2026-12-25" }
---

Jedes Quartal zählen wir die im Schweizerischen Handelsamtsblatt (SHAB) veröffentlichten Neueintragungen für die ganze Schweiz, mit der Rechtsform jeder Eintragung. Die Zahlen unten, die Grafik und die CSV-Datei berechnet ein Skript, ohne Eingabe von Hand.

## Zahlen des letzten Quartals

{{graphique:formes-citation}}

## Rechtsformen der neuen Unternehmen nach Quartal

{{graphique:formes-trimestres}}

Ein Einzelunternehmen braucht kein Mindestkapital. Die Eintragung ins Handelsregister ist ab einem Umsatz von {{fact:co.ri_seuil}} Pflicht ({{fact:co.ri_seuil|ref}}), darunter {{fact:co.ri_volontaire}}. Eine GmbH braucht ein Kapital von mindestens {{fact:co.sarl_capital_min}}, eine AG von mindestens {{fact:co.sa_capital_min}}. Um die Startkosten zu vergleichen, rechnet der Rechner für die [Gründungskosten einer GmbH oder AG](/de/outils/gruendungskosten/) Gebühren und einzuzahlendes Kapital zusammen.

## Verteilung nach Kanton

{{graphique:formes-cantons}}

Der Kanton ist jener des Handelsregisters, das die Eintragung veröffentlicht, also der Kanton des Sitzes.

## Methode und Grenzen

- Quelle: Veröffentlichungen des SHAB in der Rubrik HR01 «Neueintragungen», gelesen über die öffentliche Schnittstelle des Portals amtsblattportal.ch. Jede Veröffentlichung zählt im Quartal ihres Publikationsdatums.
- Rechtsform: der Code in jeder Veröffentlichung, nach der Nomenklatur der Rechtsformen des Bundesamts für Statistik.
- Neue Unternehmen: Einzelunternehmen, GmbH, AG, Personengesellschaften und andere Rechtsformen. Zweigniederlassungen, Vereine und Stiftungen werden separat gezählt.
- Doppelte Einträge: Ein Unternehmen, das im selben Quartal mit derselben UID zweimal veröffentlicht wird, zählt einmal.
- Kontrolle: Für jeden Monat muss die Zahl der gelesenen Veröffentlichungen dem vom Portal angegebenen Total entsprechen; sonst wird keine Zahl veröffentlicht.
- Grenzen: Eine Eintragung sagt nichts über die tatsächliche Tätigkeit aus. Einzelunternehmen unter der Schwelle der Eintragungspflicht erscheinen nur bei freiwilliger Eintragung und sind daher untervertreten.

Die Reihe wird nach jedem Quartalsende verlängert. Die [Daten zu den Rechtsformen (CSV)](/donnees/formes-juridiques-nouvelles-entreprises.csv) enthalten pro Quartal die Zahl der Eintragungen jeder Rechtsform für die Schweiz und für jeden Kanton. Sie dürfen die Zahlen und die Grafik übernehmen, wenn Sie die Quelle mit einem Link auf diese Seite angeben.

## Ihr Unternehmen gründen

- [Eine GmbH in Genf gründen](/de/ratgeber/gmbh-gruenden-genf/): Schritte, Kapital und Fristen.
- [Firmengründung](/de/dienstleistungen/firmengruendung/): Wir bereiten die Statuten und die Anmeldung beim Handelsregister vor.
