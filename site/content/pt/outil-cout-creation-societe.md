---
indexable: false
slug: "outils/custo-constituicao-empresa"
lang: pt
page_type: outil
title: "Custo de constituição de uma Sàrl ou de uma SA na Suíça"
description: "Estime o custo de constituir uma Sàrl ou SA. O nosso preço em Genebra inclui a escritura e o registo comercial. Acrescente os encargos bancários."
h1: "Custo de constituição de uma Sàrl ou de uma SA"
intent: "informativa / ferramenta: orçamentar a constituição de uma Sàrl ou de uma SA"
primary_query: "custo abrir empresa suíça"
secondary_queries:
  - "quanto custa abrir uma empresa na suíça"
  - "capital mínimo sàrl suíça"
  - "custo constituir sociedade genebra"
  - "registo comercial suíça custo"
internal_links:
  - { href: "/pt/servicos/criacao-empresa/", anchor: "criação de empresa" }
  - { href: "/fr/guides/creer-sarl-geneve/", anchor: "constituir uma Sàrl em Genebra" }
  - { href: "/pt/precos/", anchor: "preços" }
  - { href: "/pt/contacto/", anchor: "descrever o seu projeto" }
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
  - { titre: "Code des obligations (CO), art. 621, 629, 632, 773, 777, 777c", url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance sur les émoluments en matière de registre du commerce (OEmol-RC), annexe", url: "https://www.fedlex.admin.ch/eli/cc/2020/180/fr#annex_1", consulte_le: "2026-12-21" }
  - { titre: "Loi fédérale sur les droits de timbre (LT), art. 6 et 8", url: "https://www.fedlex.admin.ch/eli/cc/1974/11_11_11/fr#art_8", consulte_le: "2026-12-21" }
---

O cálculo distingue as despesas de constituição do capital entregue à sociedade.

## Capital mínimo, emolumentos do registo comercial e imposto do selo

**O capital.** Não se trata de um custo: é entregue à sociedade e figura no seu balanço.

- Sàrl: capital mínimo de {{fact:co.sarl_capital_min}} ({{fact:co.sarl_capital_min|ref}}), integralmente realizado na constituição ({{fact:co.sarl_liberation|ref}}).
- SA: capital mínimo de {{fact:co.sa_capital_min}} ({{fact:co.sa_capital_min|ref}}). Cada ação é realizada em pelo menos {{fact:co.sa_liberation_pct}}, e o total realizado atinge pelo menos {{fact:co.sa_liberation_montant}} ({{fact:co.sa_liberation_min|ref}}).

A calculadora assinala um capital ou um montante total realizado inferiores a estes mínimos.

**Os emolumentos de base do registo comercial (registre du commerce)** para uma nova inscrição, segundo a tabela federal ({{fact:oemol.inscription_sa|ref}}):

| Inscrição | Emolumento |
|---|---|
| Sàrl | {{fact:oemol.inscription_sarl}} |
| SA | {{fact:oemol.inscription_sa}} |
| Empresa em nome individual | {{fact:oemol.inscription_ri}} |
| Sucursal de uma empresa suíça | {{fact:oemol.inscription_succursale_ch}} |
| Sucursal de uma empresa estrangeira | {{fact:oemol.inscription_succursale_etranger}} |

A fatura do office du registre du commerce (serviço do registo comercial) indica o montante definitivo.

**O imposto do selo de emissão.** É de {{fact:lt.droit_emission}} e calcula-se sobre {{fact:lt.base_calcul}} ({{fact:lt.base_calcul|ref}}). As entradas até {{fact:lt.franchise}} no total estão isentas ({{fact:lt.franchise|ref}}). Um prémio de emissão (ágio) pode tornar o imposto exigível mesmo quando o capital nominal fica abaixo da franquia. O montante apresentado é um máximo.

**O notário.** A constituição de uma Sàrl ou de uma SA faz-se por ato autêntico ({{fact:co.acte_authentique|ref}}). Em Genebra, a tarifa do notário inclui uma parcela fixa e outra proporcional ao capital ({{fact:ge.notaire_emolument_fixe|ref}}). Se não optar pelo nosso pacote, introduza o orçamento do notário. Sem esse valor, o total fica incompleto.

## O nosso pacote de criação

O pacote de Genebra inclui a escritura e a inscrição. {{tarif:creation.sarl.fondateurs}}. Numa Sàrl, o capital de {{fact:co.sarl_capital_min}} é realizado integralmente em dinheiro. Numa SA, o capital subscrito é de {{fact:co.sa_capital_min}}, dos quais pelo menos {{fact:co.sa_liberation_montant}} são realizados em dinheiro.

Introduza as despesas bancárias à parte. O cálculo acrescenta o imposto do selo sobre a emissão, se aplicável. Para uma sede no cantão de Vaud fazemos uma proposta separada. [Preços e condições](/pt/precos/#g-creation-entreprise).

## Montantes não estimados

- Entrada em espécie, com relatório de constituição verificado por um revisor autorizado.
- Suplemento do notário e do registo para um capital acima do mínimo.
- Legalização de documentos estrangeiros.
- Custos após a inscrição: contabilidade, salários, domiciliação.

O guia [constituir uma Sàrl em Genebra](/fr/guides/creer-sarl-geneve/) detalha as etapas. Os montantes introduzidos ficam no seu navegador, salvo se anexar o resumo a um pedido de proposta ([política de privacidade](/pt/privacidade/)).

## Constituição da sua sociedade

- [Constituição de sociedades](/pt/servicos/criacao-empresa/)
- [Preços](/pt/precos/)
- [Voltar ao resultado para pedir uma proposta escrita](#resultat)
