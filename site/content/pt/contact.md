---
indexable: false
slug: "contacto"
lang: pt
page_type: contact
title: "Pedir uma proposta a uma fiduciária em Genebra"
description: "Descreva a sua atividade e o trabalho que pretende confiar-nos. Enviamos por e-mail uma proposta sem compromisso com os honorários e os prazos."
h1: "Pedir uma proposta"
intent: "transacional: enviar um pedido"
primary_query: "contactar contabilista genebra"
secondary_queries:
  - "pedido de orçamento contabilista suíça"
  - "orçamento fiduciária genebra"
internal_links:
  - { href: "/pt/como-funciona/", anchor: "o seguimento do seu pedido" }
  - { href: "/pt/privacidade/", anchor: "política de privacidade" }
  - { href: "/pt/precos/", anchor: "preços" }
faq: []
form:
  note: "Campos alinhados com o formulário online (site/src/components/site/contact-form.tsx) e com a política de privacidade."
  fields:
    - { name: "need", label: "Serviço pretendido", type: "select", required: true }
    - { name: "name", label: "Nome e apelido", type: "text", required: true }
    - { name: "email", label: "Endereço de e-mail", type: "email", required: true }
    - { name: "phone", label: "Telefone", type: "tel", required: false }
    - { name: "company", label: "Sociedade", type: "text", required: false }
    - { name: "message", label: "Trabalho a realizar", type: "textarea", required: true, help: "Por exemplo, uma Sàrl em Carouge precisa de fechar as contas antes da assembleia geral. Indique a data. Não envie documentos, números AVS ou dados bancários." }
    - { name: "consent", label: "Tratamento do meu pedido", type: "checkbox", required: true }
  consent_note: "Aceito que a Justeo trate os dados do meu pedido para lhe responder, nos termos da política de privacidade."
  submit: "Enviar o pedido"
  success: "Primeira resposta em 48 horas úteis. Lemo-lo e enviamos-lhe a nossa proposta escrita por e-mail, para o endereço indicado. Para o completar: info@justeo.ch."
  error: "O envio não foi concluído. As suas respostas ficam guardadas nesta página: tente novamente ou escreva para info@justeo.ch."
date_published: "2026-12-21"
date_modified: "2026-12-24"
---

<!-- formulaire -->

## Após o seu pedido

Primeira resposta em {{fact:politique.delai_reponse}}. Lemos o seu pedido e enviamos-lhe uma proposta escrita por e-mail. Se tiver um prazo, indique-o na sua mensagem.

Na proposta indicamos os trabalhos que faturamos à parte. Se assinar, explicamos como nos enviar os documentos.

Também pode escrever-nos para [info@justeo.ch](mailto:info@justeo.ch).
