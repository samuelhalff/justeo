---
indexable: false
slug: "contacto"
lang: es
page_type: contact
title: "Pedir presupuesto a una fiduciaria en Ginebra"
description: "Describa su actividad y el trabajo que quiere encargarnos. Le enviamos por correo electrónico una oferta sin compromiso con los honorarios y los plazos."
h1: "Pedir un presupuesto"
intent: "transaccional: enviar una solicitud"
primary_query: "contactar gestoría ginebra"
secondary_queries:
  - "pedir presupuesto fiduciaria suiza"
  - "presupuesto contable ginebra"
internal_links:
  - { href: "/es/como-funciona/", anchor: "lo que sigue a su solicitud" }
  - { href: "/es/privacidad/", anchor: "política de privacidad" }
  - { href: "/es/tarifas/", anchor: "tarifas" }
faq: []
form:
  note: "Campos alineados con el formulario en línea (site/src/components/site/contact-form.tsx) y con la política de privacidad."
  fields:
    - { name: "need", label: "Servicio deseado", type: "select", required: true }
    - { name: "name", label: "Nombre y apellidos", type: "text", required: true }
    - { name: "email", label: "Correo electrónico", type: "email", required: true }
    - { name: "phone", label: "Teléfono", type: "tel", required: false }
    - { name: "company", label: "Sociedad", type: "text", required: false }
    - { name: "message", label: "Trabajo que desea encargarnos", type: "textarea", required: true, help: "Por ejemplo, una Sàrl de Carouge necesita cerrar las cuentas antes de la junta general. Indique la fecha. No envíe documentos, números AVS ni datos bancarios." }
    - { name: "consent", label: "Tratamiento de mi solicitud", type: "checkbox", required: true }
  consent_note: "Acepto que Justeo trate los datos de mi solicitud para responderla, según la política de privacidad."
  submit: "Enviar la solicitud"
  success: "Primera respuesta en 48 horas hábiles. La leemos y le enviamos nuestra oferta escrita por correo electrónico a la dirección indicada. Para completarla: info@justeo.ch."
  error: "El envío no se ha completado. Sus respuestas se conservan en esta página: vuelva a intentarlo o escriba a info@justeo.ch."
date_published: "2026-12-21"
date_modified: "2026-12-24"
---

<!-- formulaire -->

## Tras su consulta

Primera respuesta en {{fact:politique.delai_reponse}}. Leemos su consulta y le enviamos una oferta escrita por correo electrónico. Si tiene un plazo, indíquelo en su mensaje.

En la oferta indicamos qué trabajos se facturan aparte. Si firma, le explicamos cómo enviarnos los documentos.

También puede escribirnos a [info@justeo.ch](mailto:info@justeo.ch).
