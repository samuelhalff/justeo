---
slug: "guides/employer-contributions-by-canton-2027"
lang: en
page_type: guide
title: "Employer contributions 2027 by canton in Switzerland"
description: "Employer rates of the 26 cantonal family allowance funds in 2027, child and education allowances, other cantonal contributions, CSV file."
h1: "Employer contributions 2027 by canton"
intent: "informational: compare by canton the employer's contribution rate to the cantonal family allowance fund and the cantonal contributions on salaries in 2027"
primary_query: "employer contributions by canton 2027"
secondary_queries:
  - "family allowance rates by canton 2027"
  - "family allowance fund employer contribution 2027"
  - "family allowances 2027 amounts by canton"
  - "employer social charges switzerland 2027"
internal_links:
  - { href: "/en/services/payroll/", anchor: "payroll" }
  - { href: "/en/outils/social-security-contributions/?prestation=salaires", anchor: "calculate social charges" }
  - { href: "/en/guides/first-employee/", anchor: "hiring a first employee" }
  - { href: "/en/guides/social-insurance-amounts-2027-self-employed-smes/", anchor: "key SME figures for 2027" }
  - { href: "/en/contact/", anchor: "describe your situation" }
faq:
  - q: "Which canton has the highest family allowance contribution rate in 2027?"
    a: "Among the cantonal funds, the Jura fund applies the highest employer rate, 2.75 % of the salary subject to AVS, and the Zurich fund the lowest, 1.025 %, according to the table of the Federal Social Insurance Office (FSIO) as at 10 December 2026."
  - q: "Does the employee contribute to family allowances?"
    a: "In the table of the Federal Social Insurance Office (FSIO), Valais is the only canton where the employee contributes: 0.1 % in 2027, in addition to the 2.521 % paid by the employer."
  - q: "Do these rates apply to all employers in a canton?"
    a: "No. They are the rates of the cantonal family allowance fund. The occupational and inter-occupational funds active in the same canton set their own rate."
date_published: "2027-01-02"
date_modified: "2027-01-02"
date_verification: "2027-01-02"
sources:
  - { titre: "Federal Social Insurance Office (FSIO), types and amounts of family allowances 2027, as at 10 December 2026", url: "https://www.bsv.admin.ch/dam/de/sd-web/eTEJAvQCrcOa/Ans%C3%A4tze%20FamZ-Montants%20AFam-2027.pdf", consulte_le: "2027-01-02" }
  - { titre: "Geneva Cantonal Social Insurance Office, contributions applied in 2027", url: "https://www.ocas.ch/avs/cotisations", consulte_le: "2027-01-02" }
  - { titre: "Vaud cantonal AVS compensation office, notice on joint contributions and family allowances from 1 January 2027", url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/ba1ec405627ad2c8442cac1a83b77cff4ae1252bcbd47b9026c5258b83ad0f3a.pdf/Portrait/Communiques/Notice-Informations-cotisations-paritaires-allocations-familiales-2027.pdf", consulte_le: "2027-01-02" }
  - { titre: "Neuchâtel cantonal compensation office, key figures 2027 of 4 November 2026", url: "https://www.caisseavsne.ch/Htdocs/Files/v/1ebcf7aa24344a634334a07a5d382a238607f5341833a2a0c55d61290b8be35c.pdf/2026.11.04_chiffres_cles_2027_fr.pdf?download=1", consulte_le: "2027-01-02" }
  - { titre: "Canton of Valais, family fund and family allowances, press release of 15 October 2026", url: "https://www.vs.ch/web/communication/w/fonds-pour-la-famille-et-allocations-familiales", consulte_le: "2027-01-02" }
  - { titre: "Canton of Ticino, cantonal vocational training fund, rate 2027, Foglio ufficiale of 23 October 2026", url: "https://www4.ti.ch/fileadmin/DECS/DFP/FCFP/Media/FU261023_Aliquota2027_FCFP.pdf", consulte_le: "2027-01-02" }
  - { titre: "AVS/AI Information Centre, leaflet 2.01 Salary contributions, as at 1 January 2027", url: "https://www.ahv-iv.ch/p/2.01.f", consulte_le: "2027-01-02" }
---

In 2027, an employer affiliated to a cantonal family allowance fund pays between 1.025 % of the salary in Zurich and 2.75 % in Jura. Federal contributions are the same everywhere: {{fact:avs.taux_part_salarie_2027}} for AVS, AI and APG and {{fact:ac.taux_part_2027}} for unemployment insurance (AC), paid by the employer. The family allowance contributions and the cantonal contributions in the table change from one canton to the next.

## Rates 2027 of the cantonal family allowance funds

The rates are those of the cantonal family allowance fund of each canton, as a percentage of the salary subject to AVS, according to the table of the Federal Social Insurance Office (FSIO) as at 10 December 2026. In most cantons, an occupational or inter-occupational fund applies its own rate.

{{tableau:charges-cantons-2027}}

The file [employer contributions by canton 2027 (CSV)](/donnees/charges-patronales-cantons-2027.csv) contains these rows in French, English and German, with the address of the source.

## How to read the table

The last column shows the contributions that the Federal Social Insurance Office (FSIO) lists among the tasks entrusted to the family allowance funds, and three contributions read at the cantonal source: Geneva maternity insurance, Geneva vocational training and the Ticino vocational training fund. A canton marked 'None' may have other levies that this federal table does not list.

Three points prevent a calculation error:

- Vaud: the rate of 2.37 % in the federal table includes the family allowance contribution of 2.29 % and a share of administration costs of 0.08 %, according to the 2027 notice of the Vaud cantonal office. Justeo added the two figures.
- Solothurn: the contribution of 0.09 % for supplementary benefits for families is owed by legal entities subject to tax. It is not owed by all employers.
- Geneva: the vocational training contribution falls in steps as the payroll rises, from 0.082 % to 0.0396 %.

Before adding rates, check their base: some contributions are charged on the salary subject to AVS, others on the payroll. Each contribution also has its own conditions and exemptions, set by cantonal law. The allowance amounts are those of the general case: the notes to the federal table provide other amounts for certain children in education or unable to engage in gainful employment, in particular in the cantons of Vaud, Valais and Geneva.

## Contributions that are identical in all cantons

| Contribution in 2027 | Employer's share | Legal basis |
|---|---|---|
| AVS, AI and APG | {{fact:avs.taux_part_salarie_2027}} | {{fact:avs.taux_total_salaire_2027|ref}} |
| Unemployment insurance (AC), up to {{fact:ac.plafond_2027}} of annual salary | {{fact:ac.taux_part_2027}} | {{fact:ac.taux_part_2027|ref}}; {{fact:ac.plafond_2027|ref}} |

Federal law also sets the minimum allowances: {{fact:ch.af_min_enfant}} for the child allowance and {{fact:ch.af_min_formation}} for the education allowance ({{fact:ch.af_min_enfant|ref}}).

To these are added the administration costs of the compensation office, occupational pensions and accident insurance, whose cost depends on the office, the pension plan and the insurer.

## Payroll and statements handled by Justeo

For a given salary in Geneva or the canton of Vaud, the [social charges calculator](/en/outils/social-security-contributions/?prestation=salaires) sets out the employer's share and the employee's share. We handle [payroll and social insurance statements](/en/services/payroll/) for businesses in these two cantons.
