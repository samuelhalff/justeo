---
indexable: false
slug: "cookies"
lang: pt
page_type: legal
title: "Cookies e medição de audiência"
description: "Cookies de justeo.ch (escolha do visitante, Google Analytics 4, PostHog), a sua duração, a medição ativa por defeito e a forma de a recusar."
h1: "Cookies e medição de audiência"
intent: "legal"
primary_query: "justeo cookies"
secondary_queries: []
internal_links:
  - { href: "/pt/privacidade/", anchor: "política de privacidade" }
  - { href: "/pt/aviso-legal/", anchor: "aviso legal" }
faq: []
date_published: "2026-12-21"
date_modified: "2026-12-25"
date_verification: "2026-12-22"
---

Um cookie é um pequeno ficheiro guardado pelo seu navegador. A Justeo utiliza um cookie para memorizar a sua escolha e, para a medição de audiência, os cookies do Google Analytics 4 e do PostHog. A responsável por estes tratamentos é a Ark Fiduciaire SA, que explora a marca Justeo ([política de privacidade](/pt/privacidade/)).

## Cookie que memoriza a sua escolha

O cookie `justeo_consent` regista a sua escolha para cada uma das duas ferramentas de medição (Google Analytics 4 e PostHog), para não lhe voltar a fazer a pergunta em cada página. Não contém nenhum dado que o identifique, não é transmitido a terceiros e expira ao fim de {{fact:politique.cookie_choix_duree}}. O banner volta então a pedir a sua escolha.

O site funciona integralmente se recusar a medição de audiência, incluindo o formulário de contacto e as ferramentas de cálculo.

## Cookies de medição de audiência

O Google Analytics 4 conta as visitas, as páginas consultadas, a utilização das ferramentas e o envio do formulário de contacto, sem função publicitária. O PostHog mede a navegação e a utilização das páginas e das ferramentas, sem gravar as visitas; os seus dados estão alojados nos {{fact:posthog.localisation}}. Salvo recusa (ver as regras abaixo), o Google Analytics e o PostHog são carregados na primeira interação com a página ou pouco depois de esta ser apresentada.

| Cookie | Fornecedor | Finalidade | Duração |
|---|---|---|---|
| `_ga` | Google | Distinguir os visitantes de forma pseudónima | {{fact:ga4.cookie_ga_duree}} (definição padrão da Google) |
| `_ga_<identificador>` | Google | Conservar o estado da sessão | {{fact:ga4.cookie_ga_duree}} (definição padrão da Google) |
| `ph_<identificador>_posthog` | PostHog | Distinguir os visitantes de forma pseudónima e agrupar as páginas de uma visita | {{fact:posthog.cookie_duree}} (definição padrão do PostHog) |

A duração efetiva pode ser mais curta se eliminar os cookies ou se o seu navegador os limitar.

## Medição ativa por defeito

O Google Analytics e o PostHog estão ativos por defeito, seja qual for o seu país, enquanto não os recusar. O banner apresentado na primeira visita permite-lhe aceitar ou recusar cada ferramenta ({{fact:ltc.cookies_refus|ref}}). Depois de «Recusar», ou para a ferramenta cuja caixa não está assinalada em «Definições», a ferramenta deixa de ser carregada nas páginas seguintes e nada é enviado à Google nem ao PostHog; se já estava carregada na página aberta, deixa de enviar dados.

O conteúdo do formulário de contacto, os montantes introduzidos nas ferramentas de cálculo e o seu endereço de e-mail não são transmitidos nem à Google nem ao PostHog.

## Recusa ou retirada da medição de audiência

A ligação «Definições de cookies» no fundo de cada página volta a abrir a escolha. Uma recusa elimina os cookies de medição do site e bloqueia a sua colocação nas páginas seguintes. Pode também eliminar os cookies nas definições do seu navegador.

## Política de privacidade

O tratamento dos dados recolhidos, os destinatários e os seus direitos estão descritos na [política de privacidade](/pt/privacidade/).

Última atualização: {{page:date_modified}}.

Este texto é uma tradução; em caso de divergência, prevalece a versão francesa.
