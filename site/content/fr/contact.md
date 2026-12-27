---
slug: "contact"
lang: fr
page_type: contact
title: "Demander une offre à une fiduciaire à Genève"
description: "Décrivez votre activité et le travail à nous confier. Nous vous envoyons par e-mail une offre écrite avec nos honoraires et les délais de remise."
h1: "Demander une offre"
intent: "transactionnelle : envoyer une demande"
primary_query: "contacter fiduciaire"
secondary_queries:
  - "demande d'offre fiduciaire"
  - "devis fiduciaire genève"
internal_links:
  - { href: "/fr/comment-ca-marche/", anchor: "la suite de votre demande" }
  - { href: "/fr/confidentialite/", anchor: "politique de confidentialité" }
  - { href: "/fr/tarifs/", anchor: "tarifs" }
faq: []
form:
  note: "Champs alignés sur le formulaire en ligne (site/src/components/site/contact-form.tsx) et sur la politique de confidentialité."
  fields:
    - { name: "need", label: "Prestation souhaitée", type: "select", required: true }
    - { name: "name", label: "Prénom et nom", type: "text", required: true }
    - { name: "email", label: "Adresse e-mail", type: "email", required: true }
    - { name: "phone", label: "Téléphone", type: "tel", required: false }
    - { name: "company", label: "Société", type: "text", required: false }
    - { name: "message", label: "Travail à nous confier", type: "textarea", required: true, help: "« Notre Sàrl à Carouge a besoin des comptes annuels avant l’assemblée. » Précisez la date. N’envoyez ni document, ni numéro AVS, ni donnée bancaire." }
    - { name: "consent", label: "Traitement de ma demande", type: "checkbox", required: true }
  consent_note: "J'accepte que Justeo traite les données de ma demande pour y répondre, selon la politique de confidentialité."
  submit: "Envoyer la demande"
  success: "Première réponse sous 48 h ouvrables. Nous la lisons, puis nous vous envoyons notre offre écrite par e-mail, à l’adresse indiquée. Pour compléter votre demande : info@justeo.ch."
  error: "L'envoi n'a pas abouti. Vos réponses sont conservées sur cette page : réessayez, ou écrivez à info@justeo.ch."
date_published: "2026-12-21"
date_modified: "2026-12-24"
---

<!-- formulaire -->

## Après votre demande

Première réponse sous {{fact:politique.delai_reponse}}. Nous lisons votre demande, puis nous vous envoyons une offre écrite par e-mail. Si vous avez une échéance, indiquez-la dans votre message.

Nous distinguons dans l’offre les travaux compris dans le forfait de ceux que nous facturons à part. Si vous signez, nous vous indiquons comment nous transmettre vos pièces.

Vous pouvez aussi nous écrire à [info@justeo.ch](mailto:info@justeo.ch).
