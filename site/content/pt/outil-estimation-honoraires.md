---
indexable: false
slug: "outils/estimativa-honorarios"
lang: pt
page_type: outil
title: "Estimativa dos honorários fiduciários de uma PME"
description: "Estime o orçamento mensal e anual para os serviços escolhidos. Se ultrapassar o volume incluído, indicamos o preço na proposta escrita."
h1: "Estimar o meu orçamento"
intent: "comercial: obter uma ordem de grandeza do preço antes de pedir uma proposta"
primary_query: "quanto custa um contabilista na suíça"
secondary_queries:
  - "preço contabilista genebra"
  - "honorários contabilista suíça"
  - "preço contabilidade mensal empresa"
internal_links:
  - { href: "/pt/precos/", anchor: "tabela de preços" }
  - { href: "/pt/servicos/contabilidade/", anchor: "contabilidade" }
  - { href: "/pt/servicos/criacao-empresa/", anchor: "criação de empresa" }
  - { href: "/pt/servicos/salarios/", anchor: "salários" }
  - { href: "/pt/como-funciona/", anchor: "proposta escrita" }
  - { href: "/pt/contacto/", anchor: "pedir uma proposta" }
faq: []
date_published: "2026-12-21"
date_modified: "2026-12-25"
date_verification: "2026-12-21"
parametres:
  - "tarif:comptabilite.suivi_simple, tva.decomptes, fiscalite.declaration_societe (montant, affichage)"
  - "tarif:salaires.par_collaborateur, salaires.impot_source (montant, affichage)"
  - "tarif:creation.sarl, creation.sa, domiciliation.siege, ouverture.dossier (montant, affichage)"
  - "tarifs.json#tva (taux normal, fait tva.taux_normal)"
  - "tarifs.json#sur_devis (service, prestation, facteurs)"
sources:
  - { titre: "Loi fédérale régissant la taxe sur la valeur ajoutée (LTVA), art. 25", url: "https://www.fedlex.admin.ch/eli/cc/2009/615/fr#art_25", consulte_le: "2026-12-21" }
---

A estimativa baseia-se nos nossos [preços](/pt/precos/) de {{fact:page.date_verification}}. Na proposta escrita indicamos o preço dos serviços sem valor e do trabalho adicional.

## Montantes não estimados

- Entradas e saídas de trabalhadores, faturadas à parte ([preços dos salários](/pt/precos/#g-salaires)).
- Retoma de um histórico contabilístico, liquidação, trabalhos fora das avenças.
- Impostos dos particulares e secretariado de sociedades, mediante orçamento.
- Encargos bancários e eventuais suplementos do notário ou do registo. O preço em Genebra já inclui a escritura e a inscrição. Consulte a [calculadora do custo de constituição](/pt/outils/custo-constituicao-empresa/).

Os cálculos ficam no seu navegador. O resumo só nos chega se o anexar a um pedido de proposta ([política de privacidade](/pt/privacidade/)).

## Serviços e custo de contratação

- [Contabilidade e contas anuais](/pt/servicos/contabilidade/)
- [Constituição de uma Sàrl ou SA](/pt/servicos/criacao-empresa/)
- [Salários e seguros sociais](/pt/servicos/salarios/)
- [Calcular os encargos sociais](/pt/outils/encargos-sociais/)
- [Voltar ao resultado para pedir uma proposta escrita](#resultat)
