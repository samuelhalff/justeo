---
indexable: false
slug: "servicos/salarios"
lang: pt
page_type: service
title: "Processamento salarial para empregadores em Genebra"
description: "Todos os meses calculamos os salários dos seus trabalhadores, emitimos os recibos de vencimento e preparamos as declarações dos seguros sociais."
h1: "Salários e seguros sociais"
intent: "comercial: externalizar o processamento salarial"
primary_query: "processamento salarial genebra"
secondary_queries:
  - "contribuições sociais suíça empregador"
  - "recibo de vencimento suíça"
  - "certificado de salário suíça"
  - "contabilista salários vaud"
internal_links:
  - { href: "/pt/outils/encargos-sociais/?prestation=salaires", anchor: "calcular os encargos sociais" }
  - { href: "/fr/guides/premier-employe/", anchor: "contratar o primeiro empregado" }
  - { href: "/pt/servicos/contabilidade/", anchor: "contabilidade" }
  - { href: "/pt/servicos/impostos-particulares/", anchor: "imposto na fonte" }
  - { href: "/pt/precos/", anchor: "preços" }
  - { href: "/pt/contacto/", anchor: "descrever a sua necessidade" }
faq:
  - q: "Quanto custa o processamento salarial de um trabalhador tributado na fonte?"
    a: "Conte com {{tarif:salaires.par_collaborateur.prix}} pelo salário, mais {{tarif:salaires.impot_source.prix}} pelo imposto na fonte: retenção, declarações ao cantão e resumo anual. Preços sem IVA."
  - q: "Que muda no processamento salarial a 1 de janeiro de 2027?"
    a: "As taxas de contribuição mantêm-se ({{fact:avs.changements_2027|ref}}). O limiar de entrada LPP passa a {{fact:lpp.seuil_entree_2027}}, a dedução de coordenação a {{fact:lpp.deduction_coordination_2027}} e o salário máximo LPP a {{fact:lpp.salaire_max_2027}}. O salário mínimo de Genebra passa a {{fact:ge.salaire_minimum_2027}} ({{fact:ge.salaire_minimum_2027|ref}})."
  - q: "Um empregado a tempo parcial está segurado contra acidentes não profissionais?"
    a: "Sim, se trabalhar pelo menos {{fact:laa.anp_seuil}} na sua empresa ({{fact:laa.anp_seuil|ref}}). Abaixo disso, está coberto contra acidentes profissionais, e os acidentes de trajeto contam como tais ({{fact:laa.trajet_temps_partiel|ref}})."
  - q: "Um transfronteiriço domiciliado em França é tributado na fonte?"
    a: "Sim, em Genebra ({{fact:ge.frontaliers_regime|ref}}). No cantão de Vaud, o empregador só retém o imposto se o transfronteiriço não cumprir as condições do acordo franco-suíço: regresso diário, certificado de residência fiscal, teletrabalho limitado ({{fact:vd.frontaliers_france|ref}})."
sources:
  - { titre: "Centro de informação AVS/AI, alterações a 1 de janeiro de 2027", url: "https://www.ahv-iv.ch/p/1.2027.f", consulte_le: "2026-12-21" }
  - { titre: "OFAS, montantes em vigor a partir de 1 de janeiro de 2027", url: "https://www.bsv.admin.ch/dam/fr/sd-web/7b0mzel2zpRw/f_Montants-valables_2027_bf.pdf", consulte_le: "2026-12-21" }
  - { titre: "Conselho de Estado de Genebra, comunicado semanal de 7 de outubro de 2026", url: "https://www.ge.ch/document/communique-hebdomadaire-du-conseil-etat-du-7-octobre-2026", consulte_le: "2026-12-21" }
  - { titre: "Ordenança sobre o seguro de acidentes (OLAA), art. 13", url: "https://www.fedlex.admin.ch/eli/cc/1983/38_38_38/fr#art_13", consulte_le: "2026-12-21" }
  - { titre: "AFC-GE, diretrizes sobre a retenção na fonte", url: "https://www.ge.ch/document/42009/annexe/file/580297", consulte_le: "2026-12-21" }
  - { titre: "Cantão de Vaud, pessoas sujeitas a retenção na fonte", url: "https://www.vd.ch/etat-droit-finances/impots/pour-les-employeurs/impot-a-la-source/personnes-imposees-a-la-source-/-sourciers/", consulte_le: "2026-12-21" }
date_published: "2026-12-21"
date_modified: "2026-12-25"
date_verification: "2026-12-21"
---

## Incluído na avença

- Um processamento por mês e um recibo de vencimento por trabalhador
- Até 5 elementos variáveis por recibo: horas, prémios, subsídios
- Declarações AVS, abonos de família, LPP, LAA e subsídio diário de doença, com uma seguradora por ramo
- Certificados de salário no fim do ano
- Ficheiro de pagamento dos salários, que valida
- Diário contabilístico dos salários

{{tarif:salaires.par_collaborateur.delai}}

## Opcional, sem IVA

- Trabalhador tributado na fonte: {{tarif:salaires.impot_source.prix}}
- Entrada de um trabalhador: {{tarif:salaires.entree.prix}}
- Saída de um trabalhador: {{tarif:salaires.sortie.prix}}
- Processamento fora do ciclo ou mais de 5 elementos variáveis por recibo: tarifa horária

## Preparar o primeiro processamento salarial

1. Indica-nos o número de trabalhadores, o cantão e as suas caixas AVS, LPP e LAA.
2. Verificamos as inscrições e indicamos as que faltam. Se o pretender, preparamos os pedidos para assinar, fora da avença, à tarifa horária de apoio administrativo com aviso prévio.
3. Registamos os dados dos trabalhadores.
4. Todos os meses, envia-nos os elementos variáveis até ao dia 20, e calculamos os salários.

Os trabalhadores já contratados no início do mandato não dão lugar a qualquer avença de entrada.

## Ver também

- [Contratar o primeiro empregado](/en/guides/first-employee/): inscrições e contribuições do empregador (guia em inglês)
- [Calcular os encargos sociais](/pt/outils/encargos-sociais/?prestation=salaires)
- [Contabilidade e contas anuais](/pt/servicos/contabilidade/)
