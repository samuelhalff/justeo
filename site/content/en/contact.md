---
slug: "contact"
lang: "en"
page_type: "contact"
title: "Request a quote from a fiduciary in Geneva"
description: "Tell us about your business and the work you need. We’ll email you a written quote with our fees and delivery dates. There’s no obligation to sign."
h1: "Request a quote"
intent: "Transactional: send an enquiry"
primary_query: "contact fiduciary firm"
secondary_queries:
  - "fiduciary services enquiry"
  - "accountant quote geneva"
internal_links:
  - href: "/en/how-it-works/"
    anchor: "what happens after your enquiry"
  - href: "/en/privacy/"
    anchor: "privacy policy"
  - href: "/en/pricing/"
    anchor: "prices"
faq: []
form:
  note: "Fields match the online form (site/src/components/site/contact-form.tsx) and the privacy policy."
  fields:
    - name: "need"
      label: "Service required"
      type: "select"
      required: true
    - name: "name"
      label: "First name and surname"
      type: "text"
      required: true
    - name: "email"
      label: "Email address"
      type: "email"
      required: true
    - name: "phone"
      label: "Telephone"
      type: "tel"
      required: false
    - name: "company"
      label: "Company"
      type: "text"
      required: false
    - name: "message"
      label: "Work you need us to do"
      type: "textarea"
      required: true
      help: "For example, “Our Sàrl in Carouge needs annual accounts before the general meeting.” Include the date. Don’t send documents, AVS numbers or bank details."
    - name: "consent"
      label: "Processing of my request"
      type: "checkbox"
      required: true
  consent_note: "I agree that Justeo processes the data in my request in order to answer it, as described in the privacy policy."
  submit: "Send the enquiry"
  success: "First reply within 48 business hours. We read it, then send our written offer by e-mail to the address you gave. To add anything: info@justeo.ch."
  error: "Your enquiry could not be sent. Your answers are kept on this page: try again, or write to info@justeo.ch."
date_published: "2026-12-21"
date_modified: "2026-12-24"
---

<!-- formulaire -->

## After your enquiry

First reply within {{fact:politique.delai_reponse}}. We read your enquiry, then email you a written offer. If you have a deadline, mention it in your message.

We list any extra charges separately in the quote. If you sign, we explain how to send us your records.

You can also email us at [info@justeo.ch](mailto:info@justeo.ch).
