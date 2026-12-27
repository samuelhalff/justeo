---
slug: "guides/vat-registration"
lang: "en"
page_type: "guide"
title: "Swiss VAT threshold and registration (MWSTG/LTVA art. 10)"
description: "The VAT registration threshold is {{fact:tva.seuil}} of annual turnover. Supplies excluded from the scope of the tax do not count towards it."
h1: "VAT threshold and registration"
intent: "informational: know whether and when a business must register for VAT in Switzerland"
primary_query: "swiss vat threshold"
secondary_queries:
  - "when to register for vat switzerland"
  - "swiss vat turnover limit"
  - "self employed vat registration switzerland"
  - "net tax rate method switzerland"
  - "swiss vat return deadline"
internal_links:
  - href: "/en/services/vat/"
    anchor: "VAT service"
  - href: "/en/services/self-employed/"
    anchor: "self-employed"
  - href: "/en/services/accounting/"
    anchor: "accounting"
  - href: "/en/guides/sme-accounting-obligations/"
    anchor: "accounting obligations of SMEs"
  - href: "/en/contact/"
    anchor: "describe your situation"
faq:
  - q: "Do VAT rates change after the vote on financing the 13th AVS pension payment?"
    a: "The rates remain those of the VAT Act, because the VAT increase intended to finance the 13th AVS pension payment was rejected by the people and the cantons on {{fact:tva.vote_2026_date}} ({{fact:tva.vote_13e_rente_2026|ref}}). The standard rate remains {{fact:tva.taux_normal}}, the reduced rate {{fact:tva.taux_reduit}} and the special accommodation rate {{fact:tva.taux_hebergement}}."
  - q: "What does a business risk by registering late with the FTA?"
    a: "The FTA can claim the VAT due from the date on which the conditions for liability were met, whatever the date of registration. That VAT is borne by the business if it did not charge it to its customers for the period concerned."
  - q: "Does a business whose turnover falls back below the threshold remain liable for VAT?"
    a: "It remains liable until it notifies the FTA that its turnover has fallen below the threshold and is expected to stay below it in the following period. The notification takes effect at the earliest at the end of the tax period concerned; without notification, the business is deemed to have waived the exemption ({{fact:tva.sortie_sous_seuil|ref}})."
date_published: "2026-12-21"
date_modified: "2026-12-22"
date_verification: "2026-12-21"
sources:
  - titre: "VAT Act (LTVA, SR 641.20), Art. 10: exemption from liability"
    url: "https://www.fedlex.admin.ch/eli/cc/2009/615/fr#art_10"
    consulte_le: "2026-12-21"
  - titre: "VAT Act, Art. 14: start and end of liability"
    url: "https://www.fedlex.admin.ch/eli/cc/2009/615/fr#art_14"
    consulte_le: "2026-12-21"
  - titre: "VAT Act, Art. 25: rates"
    url: "https://www.fedlex.admin.ch/eli/cc/2009/615/fr#art_25"
    consulte_le: "2026-12-21"
  - titre: "VAT Act, Art. 35 and 37: reporting period and net tax rates"
    url: "https://www.fedlex.admin.ch/eli/cc/2009/615/fr#art_37"
    consulte_le: "2026-12-21"
  - titre: "VAT Ordinance (OTVA), Art. 9 and 76a to 76c"
    url: "https://www.fedlex.admin.ch/eli/cc/2009/828/fr"
    consulte_le: "2026-12-21"
  - titre: "FTA, net tax rate and flat tax rate methods"
    url: "https://www.estv.admin.ch/fr/tva-taux-de-la-dette-fiscale-nette-et-taux-forfaitaires"
    consulte_le: "2026-12-21"
  - titre: "Federal Department of Home Affairs, rejection of additional AVS financing through VAT"
    url: "https://www.edi.admin.ch/fr/le-peuple-et-les-cantons-rejettent-le-financement-additionnel-de-lavs"
    consulte_le: "2026-12-21"
---

Add up your turnover in Switzerland and abroad, excluding VAT ({{fact:tva.seuil|ref}}). Once your VAT liability begins, you have {{fact:tva.annonce_delai}} to register with the Federal Tax Administration (FTA).

## Turnover relevant to the threshold

The law takes into account turnover generated "in Switzerland and abroad". A Swiss-based business that invoices mainly foreign clients therefore adds those sales to its Swiss turnover to determine whether it crosses the threshold.

Only supplies that are not excluded from the scope of the tax count. Certain healthcare, education, insurance and lending services are excluded and fall outside the calculation. Supplies exempt with the right to deduct input tax, such as exports, are included. A business carrying on both an excluded activity and a taxable activity counts only the latter for the threshold; the former also restricts the recovery of input tax.

The calculation is based on the agreed consideration, excluding VAT. The threshold is read strictly: turnover below {{fact:tva.seuil}} is exempt, turnover that reaches that amount is no longer exempt.

Non-profit sports or cultural associations run by volunteers and charitable institutions benefit from a higher threshold, set at {{fact:tva.seuil_associations}} ({{fact:tva.seuil_associations|ref}}).

## Start of liability and registration with the FTA

For a business with its registered office in Switzerland, liability begins at the start of the business activity once the conditions are met ({{fact:tva.seuil_debut_activite|ref}}). The ordinance distinguishes three situations ({{fact:tva.reevaluation_delai|ref}}).

### Start or expansion of activity with a possible estimate

When the business starts its activity, takes over a business or opens a new line of business, it is enough that the threshold can be expected to be exceeded within the following {{fact:tva.seuil_debut_mois}}: the exemption ends from that moment. The budget, signed contracts and current orders serve as indications, and the FTA may ask for this information during an inspection.

### Start of activity without a possible estimate

If turnover cannot yet be estimated, a new assessment takes place after {{fact:tva.reevaluation_delai}} at the latest. Where it suggests that the threshold will be exceeded, liability begins, at the business's choice, at the start of the activity or at the time of the new assessment, but no later than {{fact:tva.reevaluation_fin_max}}.

### Existing activity previously exempt

An established business that reaches the threshold during the year becomes liable {{fact:tva.fin_liberation_existante}} ({{fact:tva.fin_liberation_existante|ref}}). If the activity has not lasted a full year, turnover is extrapolated to a full year.

In every situation, registration with the FTA takes place within {{fact:tva.annonce_delai}} of the start of liability ({{fact:tva.annonce_delai|ref}}). On cessation of the activity or liquidation, liability ends and is notified {{fact:tva.fin_annonce}} ({{fact:tva.fin_annonce|ref}}).

## Waiver of the exemption (voluntary registration)

An exempt business can waive the exemption ({{fact:tva.assujettissement_volontaire|ref}}). The waiver applies for at least one tax period and can be declared at the earliest from the start of the current tax period.

A business that waives the exemption deducts the VAT paid on its purchases and investments (input tax), to the extent that these expenses serve its business activity and transactions giving the right to deduct. Expenses linked to supplies excluded from the scope of the tax, for which it has not opted, give no right to deduction ({{fact:tva.deduction_limites|ref}}). Making excluded supplies taxable is a separate option, which voluntary registration does not entail.

The waiver is of interest mainly to a business starting with substantial expenses and still low sales, or one whose customers are VAT-registered businesses that deduct the VAT invoiced. In return, the business charges VAT, prepares returns and meets the FTA deadlines. Private customers, who do not recover VAT, bear the resulting price increase.

## VAT rates in force

The law sets three rates ({{fact:tva.taux_normal|ref}}):

| Rate | Value | Examples |
|---|---|---|
| Standard | {{fact:tva.taux_normal}} | Most services and sales of goods |
| Reduced | {{fact:tva.taux_reduit}} | Certain basic necessities, for example food, books, medicines |
| Special | {{fact:tva.taux_hebergement}} | Accommodation services |

The law limits the application of the special accommodation rate in time ({{fact:tva.taux_hebergement|ref}}).

## Effective method or net tax rate method

Once liable, the business chooses its reporting method.

Under the effective method, it calculates VAT on its sales and deducts the VAT actually paid on its purchases, which requires input tax to be recorded invoice by invoice. Returns are {{fact:tva.periode_effective}} ({{fact:tva.periode_effective|ref}}).

The net tax rate method applies to turnover, including VAT, a flat rate set by the FTA for each sector; a business active in several sectors may have several rates. This rate already takes input tax into account, so purchases do not have to be recorded individually for VAT. Returns are {{fact:tva.periode_tdfn}} ({{fact:tva.periode_tdfn|ref}}).

The net tax rate method is available only if two conditions are met at the same time ({{fact:tva.tdfn_plafonds|ref}}):

- annual turnover from taxable supplies does not exceed {{fact:tva.tdfn_plafond_ca}}, an amount the FTA reads as including VAT;
- the tax due, calculated at the net tax rate, does not exceed {{fact:tva.tdfn_plafond_impot}}.

The net tax rate method applies for {{fact:tva.tdfn_duree_min}}. A business that has chosen the effective method can move to the net tax rate method only after {{fact:tva.effective_vers_tdfn}}, and any change takes effect at the start of a tax period ({{fact:tva.tdfn_duree_min|ref}}).

The outcome depends on the cost structure. A service business that buys little often pays less with the net tax rate method, while a business that invests or buys a lot of goods generally recovers more with the effective method.

## Annual return on request

Any VAT-registered business, whether it uses the effective method or the net tax rate method, can ask to file once a year if its annual turnover from taxable supplies does not exceed {{fact:tva.decompte_annuel_plafond}} ({{fact:tva.decompte_annuel_toutes_methodes|ref}}). This ceiling differs from the one for the net tax rate method. The FTA then collects instalments during the year ({{fact:tva.decompte_annuel|ref}}).

The request is submitted within {{fact:tva.decompte_annuel_demande_delai}} ({{fact:tva.decompte_annuel_demande_delai|ref}}). A newly registered business counts this period from notification of its VAT number, and the FTA relies on the expected turnover, including VAT, for the {{fact:tva.seuil_debut_mois}} following registration ({{fact:tva.decompte_annuel_nouveaux|ref}}). For a business already registered, the period runs from the start of the period concerned; the ceiling must not have been exceeded in the previous period, and all returns and payments must have been made on time during the {{fact:tva.decompte_annuel_regularite}} or since the start of liability ({{fact:tva.decompte_annuel_regularite|ref}}).

## VAT return due dates and limitation periods

The return is submitted within {{fact:tva.delai_decompte}} of the end of the reporting period ({{fact:tva.delai_decompte|ref}}), and the VAT due is paid within the same period of {{fact:tva.delai_paiement}} ({{fact:tva.delai_paiement|ref}}).

Errors found when closing the financial year are corrected no later than in the return for the period in which the {{fact:tva.correction_delai}} after the end of the financial year falls ({{fact:tva.correction_delai|ref}}).

The law requires records to be kept until the absolute limitation period expires, that is {{fact:tva.prescription_absolue}} from the end of the tax period ({{fact:tva.conservation|ref}}); certain property documents are kept longer. The FTA's right to assess the tax is in principle time-barred after {{fact:tva.prescription_relative}} from the end of the tax period, subject to the same absolute limit ({{fact:tva.prescription|ref}}). A notified inspection, a decision or a written correction interrupts this period ({{fact:tva.prescription_interruption|ref}}). The right to demand payment of the assessed tax follows a separate limitation period: {{fact:tva.prescription_recouvrement}} ({{fact:tva.prescription_recouvrement|ref}}).

## A graphic designer starting in Lausanne with clients in France

Take a self-employed graphic designer who sets up in Lausanne in January. She invoices agencies in Switzerland and one agency in France. Her budget, supported by two annual contracts already signed, shows that her total turnover, foreign sales included, will exceed {{fact:tva.seuil}} within the following {{fact:tva.seuil_debut_mois}}.

Her liability begins at the start of her activity, without waiting for the end of the year, and she has {{fact:tva.annonce_delai}} to register with the FTA. Her services to Swiss agencies are subject to Swiss VAT, which registered agencies can in principle deduct if they use the service for transactions giving the right to deduct.

Her service to the French agency is in principle located at the recipient's place of business, in France, and is invoiced without Swiss VAT ({{fact:tva.lieu_services|ref}}); it nevertheless counts towards the threshold. As she buys little, the net tax rate method may be favourable to her, depending on the rate the FTA sets for her sector.

With a budget well below the threshold, she could have remained exempt, or registered voluntarily to recover VAT on her equipment. The example leaves aside the specific rules for cross-border services.

## Sales through an online platform

A digital platform that connects sellers and buyers of goods in such a way that they can conclude contracts on it is deemed to be the supplier of those goods ({{fact:tva.plateformes_conditions|ref}}). An operator that takes no part in the ordering process, limits itself to processing payments, publishing listings or advertising, or redirects buyers to another platform does not have this status. For a seller using a marketplace, the question of who declares VAT on its sales therefore depends on the operator's exact role.

## VAT registration and returns service

We can check when your VAT liability starts and compare reporting methods using your figures. Registration costs extra. If we keep your books, our [VAT fee](/en/services/vat/) covers regular returns and annual reconciliation. This also applies to [sole traders](/en/services/self-employed/).
