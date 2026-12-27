---
slug: "outils/social-security-contributions"
lang: "en"
page_type: "outil"
title: "Social contributions calculator for Geneva and Vaud"
description: "The calculator splits the AVS, unemployment, LPP and LAA contributions on a gross salary paid in Geneva or in Vaud between employer and employee."
h1: "Calculate the social charges on a salary"
intent: "Estimate employer costs and net pay before tax"
primary_query: "swiss employer contributions calculator"
secondary_queries:
  - "geneva social security rates 2026"
  - "swiss payroll deductions"
  - "cost of hiring in vaud"
  - "swiss net salary calculator"
internal_links:
  - href: "/en/services/payroll/"
    anchor: "Payroll services"
  - href: "/en/guides/first-employee/"
    anchor: "Hiring your first employee"
  - href: "/en/outils/fee-estimate/"
    anchor: "Fee estimate"
  - href: "/en/contact/"
    anchor: "contact"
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
  - titre: "Factsheet 2.01 on AVS/AI/APG payroll contributions"
    url: "https://www.ahv-iv.ch/p/2.01.f"
    consulte_le: "2026-12-21"
  - titre: "Factsheet 2.08 on unemployment insurance contributions"
    url: "https://www.ahv-iv.ch/p/2.08.f"
    consulte_le: "2026-12-21"
  - titre: "Factsheet 1.2027 on changes from 1 January 2027"
    url: "https://www.ahv-iv.ch/p/1.2027.f"
    consulte_le: "2026-12-21"
  - titre: "Unemployment Insurance Act, Art. 3"
    url: "https://www.fedlex.admin.ch/eli/cc/1982/2184_2184_2184/fr#art_3"
    consulte_le: "2026-12-21"
  - titre: "Accident Insurance Act, Art. 1a"
    url: "https://www.fedlex.admin.ch/eli/cc/1982/1676_1676_1676/fr#art_1a"
    consulte_le: "2026-12-21"
  - titre: "Accident Insurance Ordinance, Art. 13"
    url: "https://www.fedlex.admin.ch/eli/cc/1983/38_38_38/fr#art_13"
    consulte_le: "2026-12-21"
  - titre: "Occupational Pensions Act, Art. 16"
    url: "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/fr#art_16"
    consulte_le: "2026-12-21"
  - titre: "Occupational Pensions Ordinance (OPP 2), Art. 5"
    url: "https://www.fedlex.admin.ch/eli/cc/1984/543_543_543/fr#art_5"
    consulte_le: "2026-12-21"
  - titre: "Geneva Council of State, statement of 15 October 2025 on family allowances and maternity insurance"
    url: "https://www.ge.ch/document/communique-hebdomadaire-du-conseil-etat-du-15-octobre-2025"
    consulte_le: "2026-12-21"
  - titre: "Caisse cantonale vaudoise de compensation, 2026 contributions"
    url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/661c9d16899610f959c82cad63b6bd7d08478217dda7b668c8bc9ef690d9cf85.pdf/Portrait/Communiques/Notice-Cotisations-paritaires--allocations-familiales-2026.pdf"
    consulte_le: "2026-12-21"
  - titre: "Vaud Council of State, decision on PC Familles and bridging pensions"
    url: "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/decision/id/a5125c7a-977d-41f4-b8ef-5998507b5b06"
    consulte_le: "2026-12-21"
  - titre: "Vaud Council of State, decision on FONPRO"
    url: "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/seance/1029311"
    consulte_le: "2026-12-21"
---

The calculator gives net salary before tax and the cost for the employer, with the {{fact:annee.reference}} rates.

## Inputs for the social charges calculation

- Gross salary per month (12 or 13 payments) or per year.
- Canton, Geneva or Vaud, and in Geneva the payroll category.
- Age band and the share of LPP paid by the employer.
- Your accident insurer's rates and your AVS fund's costs, if known.
- Number of children, to show the family allowances.

An employee working less than {{fact:laa.anp_seuil}} is not insured against non-occupational accidents ({{fact:laa.anp_seuil|ref}}): leave that rate empty.

## Statutory rates used by the calculator

### First pillar (AVS, AI, APG)

The total rate is {{fact:avs.taux_total_salaire}} of the salary ({{fact:avs.taux_avs}} for AVS, {{fact:ai.taux}} for AI, {{fact:apg.taux}} for APG), shared equally: {{fact:avs.taux_part_salarie}} for the employee and the same for the employer. It applies to the whole salary, without a ceiling.

### Unemployment insurance

The rate is {{fact:ac.taux_total}}, that is {{fact:ac.taux_part}} for each party, up to an annual salary of {{fact:ac.plafond}} per employment relationship. Above that, no unemployment contribution is due ({{fact:ac.solidarite|ref}}).

### Accident insurance

Employees working in Switzerland are in principle compulsorily insured ({{fact:laa.obligation|ref}}), on a salary capped at {{fact:laa.gain_max}} a year. Premium rates vary with the insurer and the activity, hence they are entered from your policy; with no rate entered, no premium is counted. The calculator allocates the occupational accident premium to the employer and the non-occupational accident premium to the employee, as the law provides ({{fact:laa.primes_repartition|ref}}), without taking account of an arrangement more favourable to the employee.

### Minimum occupational pension cover

Affiliation becomes compulsory when the annual salary exceeds {{fact:lpp.seuil_entree}}. The coordinated salary is the annual salary, capped at {{fact:lpp.salaire_max}}, less the coordination deduction of {{fact:lpp.deduction_coordination}}, with a minimum of {{fact:lpp.salaire_coordonne_min}}. Retirement credits amount to {{fact:lpp.bonif_25_34}}, {{fact:lpp.bonif_35_44}}, {{fact:lpp.bonif_45_54}} or {{fact:lpp.bonif_55_65}} of it depending on the age band ({{fact:lpp.bonifications_vieillesse|ref}}). Saving starts {{fact:lpp.age_epargne}}; before that, only the death and disability risks are insured, {{fact:lpp.age_risque}}.

Only these minimum credits are estimated. The risk premium, administrative costs and the wider benefits of your pension fund's regulations are not included in the calculation, so the actual contribution is higher. The employer pays at least half of the contributions ({{fact:lpp.repartition_cotisations|ref}}), and this half is what the calculator uses by default.

### Geneva family allowances and contributions

All Geneva funds apply a single rate of {{fact:ge.af_taux}}, borne by the employer alone. Cantonal maternity and adoption insurance adds {{fact:ge.amat_taux_total}}, that is {{fact:ge.amat_taux_part}} for the employer and the same for the employee. The calculator adds the contribution to early childhood care and the contribution to vocational training, the latter according to the payroll category, at the rates published for the year by the cantonal social insurance office.

### Vaud family allowances and contributions

In the canton of Vaud, the family allowance rate depends on the fund to which the employer is affiliated. The calculator applies those of the Vaud cantonal compensation fund, which cannot be changed: {{fact:vd.af_taux_ccvd}} for family allowances, {{fact:vd.accueil_jour_ccvd}} for daytime childcare and {{fact:vd.frais_af_ccvd}} in administrative costs ({{fact:vd.total_employeur_ccvd|ref}}). The contribution for supplementary family benefits and the bridging pension amounts to {{fact:vd.pcfam_part}} for the employer and the same for the employee, and the cantonal vocational training fund (FONPRO) to {{fact:vd.fonpro}}, borne by the employer.

## LPP amounts on 1 January 2027

Contribution rates on salaries remain unchanged on 1 January 2027 ({{fact:avs.changements_2027|ref}}), but the LPP amounts are adjusted: entry threshold of {{fact:lpp.seuil_entree_2027}}, coordination deduction of {{fact:lpp.deduction_coordination_2027}}, maximum salary taken into account of {{fact:lpp.salaire_max_2027}} and minimum coordinated salary of {{fact:lpp.salaire_coordonne_min_2027}}.

By default the calculator applies the {{fact:annee.reference}} values; another year can be selected when its official amounts are published.

## Limits of the calculation

- One employer and a salary paid for the whole year, with no pro rata ceilings.
- No tax at source ({{fact:is.champ|ref}}).
- No AVS exemption: {{fact:avs.franchise_salaire_minime}} a year for a small salary ({{fact:avs.franchise_salaire_minime|ref}}), {{fact:avs.franchise_retraite}} after reference age ({{fact:avs.franchise_retraite|ref}}).
- No sickness daily allowance insurance and no pension cover beyond the LPP minimum.
- AVS fund costs counted only if you enter their rate.

The “Request a quote” button below the [result](#resultat) carries over the canton and age band, without salary or amounts, through the browser's session storage. We only receive it if you send the form.

## Hiring and payroll

- [Hiring your first employee](/en/guides/first-employee/)
- [Payroll and social insurance](/en/services/payroll/)

The result depends on the rates of your pension fund and your accident insurer. Check the amounts with your insurers.
