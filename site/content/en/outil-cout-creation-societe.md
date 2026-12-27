---
slug: "outils/company-formation-cost"
lang: "en"
page_type: "outil"
title: "Cost of setting up a Sàrl or an SA"
description: "Estimate the cost of forming a Sàrl or SA. Our Geneva package includes the notarial deed and commercial register fee. Add bank charges separately."
h1: "Cost of setting up a Sàrl or an SA"
intent: "Budget for incorporation"
primary_query: "sàrl setup cost switzerland"
secondary_queries:
  - "swiss sa incorporation costs"
  - "commercial register fees switzerland"
  - "swiss company minimum share capital"
  - "company formation costs geneva"
internal_links:
  - href: "/en/services/company-formation/"
    anchor: "Company formation"
  - href: "/en/guides/set-up-sarl-geneva/"
    anchor: "setting up a Sàrl in Geneva"
  - href: "/en/pricing/"
    anchor: "Fees"
  - href: "/en/contact/"
    anchor: "Describe your plans"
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
  - titre: "Code of Obligations, Arts. 621, 629, 632, 773, 777 and 777c"
    url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr"
    consulte_le: "2026-12-21"
  - titre: "Commercial Register Fees Ordinance, annex"
    url: "https://www.fedlex.admin.ch/eli/cc/2020/180/fr#annex_1"
    consulte_le: "2026-12-21"
  - titre: "Federal Stamp Duties Act, Arts. 6 and 8"
    url: "https://www.fedlex.admin.ch/eli/cc/1974/11_11_11/fr#art_8"
    consulte_le: "2026-12-21"
---

The estimate separates formation costs from the capital paid into the company.

## Capital paid in on incorporation

The capital is not an expense: it is paid to the company and appears in its balance sheet. A Sàrl has a minimum capital of {{fact:co.sarl_capital_min}} ({{fact:co.sarl_capital_min|ref}}), paid in full on incorporation ({{fact:co.sarl_liberation|ref}}). An SA has a minimum capital of {{fact:co.sa_capital_min}} ({{fact:co.sa_capital_min|ref}}); each share is paid in to at least {{fact:co.sa_liberation_pct}}, and the total paid in reaches at least {{fact:co.sa_liberation_montant}} ({{fact:co.sa_liberation_min|ref}}).

The calculator flags capital or an amount paid in below these minimums.

## Federal commercial register fees

The federal fee schedule sets the basic fee for a new entry ({{fact:oemol.inscription_sa|ref}}).

| Entry | Fee |
|---|---|
| Sàrl | {{fact:oemol.inscription_sarl}} |
| SA | {{fact:oemol.inscription_sa}} |
| Sole proprietorship | {{fact:oemol.inscription_ri}} |
| Branch of a Swiss business | {{fact:oemol.inscription_succursale_ch}} |
| Branch of a foreign business | {{fact:oemol.inscription_succursale_etranger}} |

The commercial register office's invoice gives the final amount.

## Issuance stamp duty on contributions

Issuance stamp duty is {{fact:lt.droit_emission}} and is calculated on {{fact:lt.base_calcul}} ({{fact:lt.base_calcul|ref}}). Payments up to {{fact:lt.franchise}} in total are exempt ({{fact:lt.franchise|ref}}). A share premium (agio) can make the duty payable even when the nominal capital stays below the exemption. The amount shown is a maximum.

## Notary fees in Geneva

A Sàrl or an SA is incorporated by public deed ({{fact:co.acte_authentique|ref}}). In Geneva, the notary’s fee has a fixed component and a component based on capital ({{fact:ge.notaire_emolument_fixe|ref}}). If you are not using our package, enter your notary’s quote. The total is incomplete without it.

## Our formation package

Our Geneva fee includes the notarial deed and registration. {{tarif:creation.sarl.fondateurs}}. For a Sàrl, the full {{fact:co.sarl_capital_min}} is paid in cash. For an SA, the subscribed capital is {{fact:co.sa_capital_min}}, of which at least {{fact:co.sa_liberation_montant}} is paid in cash.

Enter bank fees separately. The calculation adds any issuance stamp duty due. We quote separately for a registered office in Vaud. [Prices and conditions](/en/pricing/#g-creation-entreprise).

## Amounts not estimated

- Contribution in kind, with a formation report checked by a licensed auditor.
- Notary and register surcharge for capital above the minimum.
- Legalisation of foreign documents.
- Costs after registration: bookkeeping, payroll, registered address.

The amounts you enter stay in your browser unless you attach the summary to a quote request ([privacy policy](/en/privacy/)).

## Setting up your company

- [Company formation services](/en/services/company-formation/)
- [Steps to set up a Sàrl in Geneva](/en/guides/set-up-sarl-geneva/)
- [Pricing](/en/pricing/)
- [Back to the result to request a written quote](#resultat)
