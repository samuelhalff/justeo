---
slug: "outils/first-employee-cost"
lang: en
page_type: outil
title: "Cost of a first employee in 2027 in Geneva and Vaud"
description: "What does a first employee cost in 2027? The calculator adds the employer's social contributions in Geneva or Vaud to the gross salary, at 2027 rates."
h1: "The cost of my first employee in 2027"
intent: "informational / tool: know the total cost of a first employee for the employer in 2027, in Geneva or the canton of Vaud"
primary_query: "cost of hiring first employee switzerland"
secondary_queries:
  - "employer cost salary switzerland 2027"
  - "geneva employer contributions 2027"
  - "cost of an employee vaud"
  - "bvg coordination deduction 2027"
internal_links:
  - { href: "/en/guides/first-employee/", anchor: "hiring your first employee" }
  - { href: "/en/guides/social-insurance-amounts-2027-self-employed-smes/", anchor: "social insurance amounts 2027" }
  - { href: "/en/outils/social-security-contributions/", anchor: "social contributions calculator" }
  - { href: "/en/services/payroll/", anchor: "payroll services" }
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
  - { titre: "OCAS Geneva, new features and key figures of social insurance 2027 (in French)", url: "https://www.ocas.ch/actualites/nouveautes-et-chiffres-cles-des-assurances-sociales-2027", consulte_le: "2026-12-22" }
  - { titre: "FSIO, amounts valid from 1 January 2027 (in French)", url: "https://www.bsv.admin.ch/dam/fr/sd-web/7b0mzel2zpRw/f_Montants-valables_2027_bf.pdf", consulte_le: "2026-12-21" }
  - { titre: "Information sheet 1.2027 Changes on 1 January 2027", url: "https://www.ahv-iv.ch/p/1.2027.e", consulte_le: "2026-12-21" }
  - { titre: "BVV 2 ordinance, limits from 2027 (AS 2026 547, in French)", url: "https://www.fedlex.admin.ch/eli/oc/2026/547/fr", consulte_le: "2026-12-22" }
  - { titre: "Vaud cantonal compensation office, 2027 contributions notice (in French)", url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/ba1ec405627ad2c8442cac1a83b77cff4ae1252bcbd47b9026c5258b83ad0f3a.pdf/Portrait/Communiques/Notice-Informations-cotisations-paritaires-allocations-familiales-2027.pdf", consulte_le: "2026-12-22" }
  - { titre: "Occupational Pensions Act (BVG/LPP), art. 66", url: "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/en#art_66", consulte_le: "2026-12-21" }
---

Hiring your first employee in {{fact:annee.reference_2027}}? Enter the planned gross salary: the calculator adds the employer's social contributions and gives the total cost per year and per month. The page link keeps your inputs, so you can share the calculation.

## What the employer pays on top of the salary

- AHV/AVS, IV/AI and EO/APG: {{fact:avs.taux_part_salarie_2027}} of the salary for the employer, the same for the employee ({{fact:avs.taux_total_salaire_2027}} in total).
- Unemployment insurance: {{fact:ac.taux_part_2027}} for each party, up to an annual salary of {{fact:ac.plafond_2027}}.
- Occupational pension: from an annual salary of {{fact:lpp.seuil_entree_2027}}, minimum retirement credit on the coordinated salary, of which the employer pays at least half ({{fact:lpp.repartition_cotisations|ref}}).
- In Geneva: family allowances at {{fact:ge.af_taux_2027}} and cantonal maternity insurance at {{fact:ge.amat_taux_part_2027}} for the employer, plus the early childhood and vocational training contributions.
- In the canton of Vaud: family allowances at {{fact:vd.af_taux_ccvd_2027}} with the cantonal fund, PC Familles at {{fact:vd.pcfam_part_2027}} and FONPRO at {{fact:vd.fonpro_2027}}, plus day care and the fund's fees.

## BVG/LPP amounts for 2027

In {{fact:annee.reference_2027}}, joining a pension fund becomes compulsory above an annual salary of {{fact:lpp.seuil_entree_2027}}. The coordinated salary is the salary, capped at {{fact:lpp.salaire_max_2027}}, minus the coordination deduction of {{fact:lpp.deduction_coordination_2027}}, with a minimum of {{fact:lpp.salaire_coordonne_min_2027}}. The calculator applies these amounts and the credit for the age band you choose.

## Rates set by your insurer

The accident insurance premium depends on your insurer and on the risk of your business; it applies to a salary capped at {{fact:laa.gain_max_2027}} per year. An employee working less than {{fact:laa.anp_seuil}} is not insured against non-occupational accidents. Your AHV fund's administration fees and your pension fund's rules also vary. These rates are not official: enter the ones in your contracts, otherwise the calculation leaves them out.

## Examples without JavaScript

The table below the calculator gives the cost of three annual salaries in Geneva and in the canton of Vaud. It uses the same rates, without accident insurance premiums or fund fees.

## Further reading

- [Hiring your first employee](/en/guides/first-employee/): the steps before the first payroll.
- [Social insurance amounts 2027](/en/guides/social-insurance-amounts-2027-self-employed-smes/): what changes on 1 January.
- [Social contributions calculator](/en/outils/social-security-contributions/): family allowances, Geneva payroll size and choice of rate year.
- [Payroll services](/en/services/payroll/): we prepare payslips and contribution statements.
