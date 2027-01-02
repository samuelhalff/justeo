---
slug: "guides/net-tax-rates-2027-by-sector"
lang: en
page_type: guide
title: "Swiss net tax rates 2027 by sector and activity (TDFN)"
description: "The 440 sectors and activities on the official FTA list and their net tax rate in 2027, from 0.1 % to 6.8 %, with search and a CSV file."
h1: "Net tax rates (TDFN) 2027 by sector and activity"
intent: "informational: find the net tax rate that applies to a sector or an activity in 2027"
primary_query: "net tax rate switzerland 2027"
secondary_queries:
  - "net tax rates 2027 by sector"
  - "swiss vat flat rate by sector"
  - "net tax rate restaurant switzerland"
  - "net tax rate fiduciary switzerland"
  - "saldosteuersatz 2027"
internal_links:
  - { href: "/en/services/vat/", anchor: "VAT returns" }
  - { href: "/en/guides/vat-registration/", anchor: "registering for VAT" }
  - { href: "/en/guides/tax-social-insurance-calendar-2027-geneva-vaud/", anchor: "VAT deadlines 2027" }
  - { href: "/en/guides/social-insurance-amounts-2027-self-employed-smes/", anchor: "key SME figures for 2027" }
  - { href: "/en/contact/", anchor: "describe your situation" }
faq:
  - q: "Did the net tax rates change on 1 January 2027?"
    a: "No. The Ordinance of the Federal Tax Administration (FTA) of 5 September 2024 (RS 641.202.62), as at 1 January 2025, is the version in force on Fedlex on 2 January 2027."
  - q: "How is the VAT due calculated with a net tax rate?"
    a: "The taxable person multiplies the total taxable consideration, tax included, for the reporting period by the rate authorised by the Federal Tax Administration (FTA) (Art. 37 para. 2 LTVA). The taxable person does not deduct input tax: the rate takes it into account."
  - q: "Can a business apply several rates?"
    a: "Yes. The corresponding rate is authorised for each activity whose share of the total turnover from taxable supplies exceeds 10 % (Art. 86 para. 1 OTVA)."
date_published: "2027-01-02"
date_modified: "2027-01-02"
date_verification: "2027-01-02"
sources:
  - { titre: "FTA Ordinance on the level of net tax rates by sector and activity (RS 641.202.62), as at 1 January 2025", url: "https://www.fedlex.admin.ch/eli/cc/2024/500/fr", consulte_le: "2027-01-02" }
  - { titre: "Verordnung der ESTV über die Höhe der Saldosteuersätze nach Branchen und Tätigkeiten (SR 641.202.62), Stand am 1. Januar 2025", url: "https://www.fedlex.admin.ch/eli/cc/2024/500/de", consulte_le: "2027-01-02" }
  - { titre: "VAT Act (LTVA, RS 641.20), Art. 35 and 37", url: "https://www.fedlex.admin.ch/eli/cc/2009/615/fr#art_37", consulte_le: "2027-01-02" }
  - { titre: "VAT Ordinance (OTVA, RS 641.201), Art. 79, 81 and 86, as at 1 January 2027", url: "https://www.fedlex.admin.ch/eli/cc/2009/828/fr#art_86", consulte_le: "2027-01-02" }
---

The official list of the Federal Tax Administration (FTA) assigns a net tax rate to 440 sectors and activities. Ten rates are used in 2027: 0.1 %, 0.6 %, 1.3 %, 2.1 %, 3.0 %, 3.7 %, 4.5 %, 5.3 %, 6.2 % and 6.8 %. They appear in the annex to Ordinance RS 641.202.62, whose version of 1 January 2025 is still in force on 2 January 2027.

## List of rates 2027 by sector and activity

The labels are those of the annex to the Ordinance, in the order of the official text. No official English version of the list exists, so the table shows the official French wording of each sector. Type a word in the field to shorten the list.

{{graphique:filtre-tableau}}

{{tableau:tdfn-2027}}

Source: annex to the FTA Ordinance on the level of net tax rates by sector and activity (RS 641.202.62), text published on Fedlex and read on 2 January 2027. The file [net tax rates 2027 (CSV)](/donnees/taux-dette-fiscale-nette-2027.csv) contains the list in French and German, the two languages in which this table was reproduced.

## Calculating the tax with a net tax rate

The taxable person multiplies the taxable turnover for the period, VAT included, by the rate of its sector (Art. 37 para. 2 LTVA). With a rate of 6.2 %, a turnover of 100,000 francs including VAT gives 6,200 francs of tax to pay. The rate takes into account the input tax that is usual in the sector (Art. 37 para. 3 LTVA): the business therefore does not deduct it itself. The return is {{fact:tva.periode_tdfn}} ({{fact:tva.periode_tdfn|ref}}). The taxable person may apply for the annual return ({{fact:tva.decompte_annuel_plafond|ref}}).

## Conditions for using the method

| Condition | Value | Legal basis |
|---|---|---|
| Annual turnover from taxable supplies | at most {{fact:tva.tdfn_plafond_ca}} | {{fact:tva.tdfn_plafond_ca|ref}} |
| Tax due, calculated at the net tax rate | at most {{fact:tva.tdfn_plafond_impot}} | {{fact:tva.tdfn_plafond_impot|ref}} |
| Minimum period of application | {{fact:tva.tdfn_duree_min}}, unless the FTA changes the authorised rate | {{fact:tva.tdfn_duree_min|ref}}; Art. 81 para. 2 OTVA |
| Waiting period before returning from the effective method to this method | {{fact:tva.effective_vers_tdfn}} | {{fact:tva.effective_vers_tdfn|ref}} |
| Taxable persons excluded from the method | in particular tax groups, taxable persons with their registered office abroad and those who may report at the flat tax rates | Art. 77 para. 2 OTVA |
| Notification of a change of method | at the latest 60 days after the start of the tax period | Art. 79 para. 1 and Art. 81 para. 1 OTVA |

## Rules for using the list

The rates for manufacturing sectors apply only if the price charged also includes the materials; contract processing, assembly and labour-only work have their own rates (Art. 1 para. 2 of the Ordinance). The rates for trade sectors apply only to new goods (Art. 1 para. 3).

A business that carries out several activities receives a rate for each activity whose share of taxable turnover exceeds 10 % (Art. 86 para. 1 OTVA). The turnovers of activities subject to the same rate are added together for this calculation (Art. 86 para. 3 OTVA).

## VAT returns handled by Justeo

We prepare [VAT returns](/en/services/vat/) under the effective method or with net tax rates. The filing dates are in the [tax and social insurance calendar 2027](/en/guides/tax-social-insurance-calendar-2027-geneva-vaud/).
