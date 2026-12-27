---
slug: "guides/legal-forms-new-businesses-switzerland"
lang: en
page_type: guide
title: "Sole proprietorship, GmbH or AG: Swiss founders' choices"
description: "Each quarter, the share of sole proprietorships, GmbH/Sàrl and AG/SA among new businesses in the Swiss commercial register, by canton, with a CSV file."
h1: "Sole proprietorship, GmbH or AG: the choice of new Swiss entrepreneurs"
intent: "informational: find out which legal form new Swiss businesses choose, quarter by quarter and by canton"
primary_query: "new businesses switzerland legal form"
secondary_queries:
  - "sole proprietorship vs gmbh switzerland statistics"
  - "number of new companies switzerland"
  - "new gmbh ag registrations switzerland quarter"
  - "swiss commercial register new entries"
internal_links:
  - { href: "/en/guides/set-up-sarl-geneva/", anchor: "setting up a Sàrl in Geneva" }
  - { href: "/en/outils/company-formation-cost/", anchor: "cost of forming a GmbH or AG" }
  - { href: "/en/services/company-formation/", anchor: "company formation" }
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
  - { titre: "Swiss Official Gazette of Commerce (SOGC), amtsblattportal.ch, section HR01 “New entries”", url: "https://amtsblattportal.ch", consulte_le: "2026-12-25" }
  - { titre: "Code of Obligations, art. 931 (registration of sole proprietorships)", url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/en#art_931", consulte_le: "2026-12-25" }
---

Each quarter, we count the new entries published in the Swiss Official Gazette of Commerce (SOGC) for the whole of Switzerland, with the legal form of each one. The figures below, the chart and the CSV file are calculated by a script, with nothing typed by hand.

## Latest quarter in figures

{{graphique:formes-citation}}

## Legal forms of new businesses by quarter

{{graphique:formes-trimestres}}

A sole proprietorship needs no minimum capital. Registration in the commercial register becomes compulsory from a turnover of {{fact:co.ri_seuil}} ({{fact:co.ri_seuil|ref}}), and {{fact:co.ri_volontaire}} below that. A GmbH (Sàrl) needs at least {{fact:co.sarl_capital_min}} of capital, an AG (SA) at least {{fact:co.sa_capital_min}}. To compare start-up costs, the [company formation cost calculator](/en/outils/company-formation-cost/) adds up the fees and the capital to be paid in.

## Breakdown by canton

{{graphique:formes-cantons}}

The canton is that of the commercial register publishing the entry, which is the canton of the registered office.

## Method and limits

- Source: SOGC publications in section HR01 “New entries”, read through the public interface of the amtsblattportal.ch portal. Each publication counts in the quarter of its publication date.
- Legal form: the code given in each publication, following the legal form classification of the Federal Statistical Office.
- New businesses: sole proprietorships, GmbH/Sàrl, AG/SA, partnerships and other forms. Branches, associations and foundations are counted separately.
- Duplicates: a business published twice in the same quarter with the same UID number is counted once.
- Check: for each month, the number of publications read must equal the total announced by the portal; otherwise no figure is published.
- Limits: an entry says nothing about the business's actual activity. Sole proprietorships below the compulsory registration threshold only appear if they register voluntarily, so they are under-represented.

The series grows after the end of each quarter. The [legal forms data file (CSV)](/donnees/formes-juridiques-nouvelles-entreprises.csv) gives, for each quarter, the number of entries of each form for Switzerland and for each canton. You may reuse the figures and the chart if you cite the source with a link to this page.

## Setting up your business

- [Setting up a Sàrl in Geneva](/en/guides/set-up-sarl-geneva/): steps, capital and timing.
- [Company formation](/en/services/company-formation/): we prepare the articles of association and the application to the commercial register.
