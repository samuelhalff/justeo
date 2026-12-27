---
indexable: false
slug: "outils/encargos-sociais"
lang: pt
page_type: outil
title: "Calculadora de encargos sociais, Genebra e Vaud"
description: "Parte do empregador e parte do trabalhador dos encargos sociais sobre um salário bruto em Genebra ou em Vaud: AVS, desemprego, LPP, LAA e abonos."
h1: "Calcular os encargos sociais de um salário"
intent: "informativa / ferramenta: conhecer o custo de um salário para o empregador e o salário líquido antes de impostos"
primary_query: "calcular salário líquido suíça"
secondary_queries:
  - "descontos salário suíça"
  - "encargos sociais genebra 2026"
  - "custo de um trabalhador para a empresa suíça"
  - "simulador salário líquido genebra"
internal_links:
  - { href: "/pt/servicos/salarios/", anchor: "processamento de salários" }
  - { href: "/fr/guides/premier-employe/", anchor: "contratar o primeiro trabalhador" }
  - { href: "/pt/outils/estimativa-honorarios/", anchor: "estimativa de honorários" }
  - { href: "/pt/contacto/", anchor: "descrever a sua necessidade" }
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
  - { titre: "Mémento 2.01 Cotisations salariales à l'AVS, à l'AI et aux APG", url: "https://www.ahv-iv.ch/p/2.01.f", consulte_le: "2026-12-21" }
  - { titre: "Mémento 2.08 Cotisations à l'assurance-chômage", url: "https://www.ahv-iv.ch/p/2.08.f", consulte_le: "2026-12-21" }
  - { titre: "Mémento 1.2027 Modifications au 1er janvier 2027", url: "https://www.ahv-iv.ch/p/1.2027.f", consulte_le: "2026-12-21" }
  - { titre: "Loi sur l'assurance-chômage (LACI), art. 3", url: "https://www.fedlex.admin.ch/eli/cc/1982/2184_2184_2184/fr#art_3", consulte_le: "2026-12-21" }
  - { titre: "Loi sur l'assurance-accidents (LAA), art. 1a", url: "https://www.fedlex.admin.ch/eli/cc/1982/1676_1676_1676/fr#art_1a", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance sur l'assurance-accidents (OLAA), art. 13", url: "https://www.fedlex.admin.ch/eli/cc/1983/38_38_38/fr#art_13", consulte_le: "2026-12-21" }
  - { titre: "Loi sur la prévoyance professionnelle (LPP), art. 16", url: "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/fr#art_16", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance OPP 2, art. 5", url: "https://www.fedlex.admin.ch/eli/cc/1984/543_543_543/fr#art_5", consulte_le: "2026-12-21" }
  - { titre: "Genève, communiqué du Conseil d'État du 15 octobre 2025 (allocations familiales, assurance maternité)", url: "https://www.ge.ch/document/communique-hebdomadaire-du-conseil-etat-du-15-octobre-2025", consulte_le: "2026-12-21" }
  - { titre: "Caisse cantonale vaudoise de compensation, notice cotisations 2026", url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/661c9d16899610f959c82cad63b6bd7d08478217dda7b668c8bc9ef690d9cf85.pdf/Portrait/Communiques/Notice-Cotisations-paritaires--allocations-familiales-2026.pdf", consulte_le: "2026-12-21" }
  - { titre: "Vaud, décision du Conseil d'État (PC Familles et rente-pont)", url: "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/decision/id/a5125c7a-977d-41f4-b8ef-5998507b5b06", consulte_le: "2026-12-21" }
  - { titre: "Vaud, décision du Conseil d'État (FONPRO)", url: "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/seance/1029311", consulte_le: "2026-12-21" }
---

Esta calculadora determina, para um salário bruto mensal ou anual, as contribuições sociais descontadas do salário e as pagas adicionalmente pelo empregador, em Genebra ou no cantão de Vaud, com as taxas de {{fact:annee.reference}}. Apresenta o salário líquido antes de impostos e um custo estimado para o empregador, limitado às rubricas incluídas no cálculo. O que depende dos seus contratos de seguro tem de ser introduzido.

## Salário, cantão, idade e taxas de seguro introduzidos

- Salário bruto por mês (12 ou 13 pagamentos) ou por ano.
- Cantão, Genebra ou Vaud, e em Genebra a categoria de massa salarial.
- Escalão etário e parte LPP suportada pelo empregador.
- Taxas da sua seguradora de acidentes e despesas da sua caixa AVS, se as conhecer.
- Número de filhos, para apresentar os abonos de família.

Um trabalhador ocupado menos de {{fact:laa.anp_seuil}} não está seguro contra acidentes não profissionais ({{fact:laa.anp_seuil|ref}}): deixe essa taxa em branco.

## Contribuições AVS/AI/APG, AC, LAA, LPP e abonos de família

**AVS, AI e APG.** A taxa total é de {{fact:avs.taux_total_salaire}} do salário ({{fact:avs.taux_avs}} para a AVS (seguro de velhice e sobrevivência), {{fact:ai.taux}} para a AI (seguro de invalidez), {{fact:apg.taux}} para a APG (subsídio por perda de ganho)), repartida em partes iguais: {{fact:avs.taux_part_salarie}} para o trabalhador e o mesmo para o empregador. Aplica-se sobre todo o salário, sem limite máximo.

**Seguro de desemprego.** A taxa é de {{fact:ac.taux_total}}, ou seja {{fact:ac.taux_part}} para cada parte, até um salário anual de {{fact:ac.plafond}} por relação de trabalho. Acima disso, não é devida qualquer contribuição de desemprego ({{fact:ac.solidarite|ref}}).

**Seguro de acidentes.** Em princípio, os trabalhadores por conta de outrem que exercem atividade na Suíça estão obrigatoriamente seguros ao abrigo da LAA (seguro obrigatório de acidentes) ({{fact:laa.obligation|ref}}). A cobertura dos acidentes não profissionais pressupõe um tempo de trabalho de pelo menos {{fact:laa.anp_seuil}} junto do empregador ({{fact:laa.anp_seuil|ref}}). As taxas de prémio variam consoante a seguradora e a atividade: introduz as da sua apólice. A calculadora imputa o prémio dos acidentes profissionais ao empregador e o dos acidentes não profissionais ao trabalhador, repartição prevista na lei ({{fact:laa.primes_repartition|ref}}); um acordo mais favorável ao trabalhador não é tido em conta. Sem taxa introduzida, nenhum prémio é contabilizado. O salário segurado está limitado a {{fact:laa.gain_max}} por ano.

**Previdência profissional (LPP).** A calculadora estima apenas as bonificações de velhice mínimas legais:

- obrigação quando o salário anual ultrapassa {{fact:lpp.seuil_entree}};
- salário coordenado: salário anual, limitado a {{fact:lpp.salaire_max}}, menos a dedução de coordenação de {{fact:lpp.deduction_coordination}}, com um mínimo de {{fact:lpp.salaire_coordonne_min}};
- bonificações de velhice em percentagem do salário coordenado: {{fact:lpp.bonif_25_34}}, {{fact:lpp.bonif_35_44}}, {{fact:lpp.bonif_45_54}} e {{fact:lpp.bonif_55_65}} consoante o escalão etário ({{fact:lpp.bonifications_vieillesse|ref}});
- a poupança começa {{fact:lpp.age_epargne}}; antes disso, só estão seguros os riscos de morte e invalidez, {{fact:lpp.age_risque}}.

O prémio de risco de morte e invalidez, as despesas de gestão e as prestações mais amplas previstas no regulamento da sua caixa de pensões não são calculados: a contribuição real é, por isso, mais elevada. Indica a parte da bonificação paga pelo empregador, pelo menos metade ({{fact:lpp.repartition_cotisations|ref}}); por predefinição, a calculadora considera metade.

**Abonos de família e contribuições cantonais.**

- Genebra: taxa única de {{fact:ge.af_taux}} a cargo exclusivo do empregador, seja qual for a caixa. Seguro cantonal de maternidade e adoção: {{fact:ge.amat_taux_total}}, ou seja {{fact:ge.amat_taux_part}} para o empregador e o mesmo para o trabalhador. A calculadora acrescenta a contribuição para o acolhimento da primeira infância e a contribuição para a formação profissional, esta última segundo a categoria de massa salarial, às taxas publicadas para o ano pelo Office cantonal des assurances sociales (serviço cantonal dos seguros sociais).
- Vaud: a taxa dos abonos de família depende da caixa a que o empregador está filiado. A calculadora aplica as taxas da Caisse cantonale vaudoise de compensation (caixa de compensação cantonal de Vaud): {{fact:vd.af_taux_ccvd}} para os abonos de família, {{fact:vd.accueil_jour_ccvd}} para o acolhimento diurno das crianças e {{fact:vd.frais_af_ccvd}} de despesas de administração ({{fact:vd.total_employeur_ccvd|ref}}). Estas taxas não podem ser alteradas na calculadora; outra caixa pode aplicar outras taxas. Contribuição PC Familles e rente-pont (prestações complementares para famílias e renda-ponte): {{fact:vd.pcfam_part}} para o empregador e o mesmo para o trabalhador. Fundo cantonal para a formação profissional (FONPRO): {{fact:vd.fonpro}} a cargo do empregador.

## Limites do cálculo

- Um único empregador e um salário pago durante todo o ano, sem cálculo proporcional dos limites.
- Sem imposto na fonte ({{fact:is.champ|ref}}).
- Sem franquia AVS: {{fact:avs.franchise_salaire_minime}} por ano para um salário reduzido ({{fact:avs.franchise_salaire_minime|ref}}), {{fact:avs.franchise_retraite}} após a idade de referência ({{fact:avs.franchise_retraite|ref}}).
- Sem seguro de perda de ganho por doença nem previdência acima do mínimo LPP.
- Despesas da caixa AVS contabilizadas só se introduzir a respetiva taxa.

## Montantes LPP a 1 de janeiro de 2027

As taxas das contribuições sobre os salários não mudam a 1 de janeiro de 2027 ({{fact:avs.changements_2027|ref}}). Os montantes LPP são ajustados: limiar de entrada {{fact:lpp.seuil_entree_2027}}, dedução de coordenação {{fact:lpp.deduction_coordination_2027}}, salário máximo considerado {{fact:lpp.salaire_max_2027}}, salário coordenado mínimo {{fact:lpp.salaire_coordonne_min_2027}}.

Por omissão, a calculadora aplica os valores de {{fact:annee.reference}}; é possível escolher outro ano quando os respetivos montantes oficiais estão publicados.

## Cálculo local no navegador

O cálculo é feito no seu navegador. O botão «Pedir uma proposta» sob o [resultado](#resultat) passa o cantão e a faixa etária, sem salário nem montantes, através da memória de sessão do navegador. Só o recebemos se enviar o formulário.

## Primeira contratação e salários

- [Contratar o primeiro trabalhador](/fr/guides/premier-employe/)
- [Salários e seguros sociais](/pt/servicos/salarios/)
- [Voltar ao resultado para pedir uma proposta escrita](#resultat)

O resultado depende das taxas da sua caixa de pensões e do seu seguro de acidentes. Confirme os montantes junto das suas seguradoras.
