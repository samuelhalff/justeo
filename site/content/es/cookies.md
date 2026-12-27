---
indexable: false
slug: "cookies"
lang: es
page_type: legal
title: "Cookies y medición de audiencia"
description: "Cookies de justeo.ch (elección del visitante, Google Analytics 4, PostHog), su duración, la medición activa por defecto y cómo rechazarla."
h1: "Cookies y medición de audiencia"
intent: "legal"
primary_query: "justeo cookies"
secondary_queries: []
internal_links:
  - { href: "/es/privacidad/", anchor: "política de privacidad" }
  - { href: "/es/aviso-legal/", anchor: "aviso legal" }
faq: []
date_published: "2026-12-21"
date_modified: "2026-12-25"
date_verification: "2026-12-22"
---

Una cookie es un pequeño archivo que guarda su navegador. Justeo utiliza una cookie para recordar su elección y, para la medición de audiencia, las cookies de Google Analytics 4 y de PostHog. El responsable de estos tratamientos es Ark Fiduciaire SA, que explota la marca Justeo ([política de privacidad](/es/privacidad/)).

## Cookie que guarda su elección

La cookie `justeo_consent` registra su elección para cada una de las dos herramientas de medición (Google Analytics 4 y PostHog), para no volver a preguntárselo en cada página. No contiene ningún dato que le identifique, no se transmite a terceros y caduca al cabo de {{fact:politique.cookie_choix_duree}}. El banner le vuelve a pedir entonces su elección.

El sitio funciona por completo si rechaza la medición de audiencia, incluidos el formulario de contacto y las herramientas de cálculo.

## Cookies de medición de audiencia

Google Analytics 4 cuenta las visitas, las páginas consultadas, el uso de las herramientas y el envío del formulario de contacto, sin función publicitaria. PostHog mide la navegación y el uso de las páginas y de las herramientas, sin grabar las visitas; sus datos están alojados en los {{fact:posthog.localisation}}. Salvo rechazo (véanse las reglas más abajo), Google Analytics y PostHog se cargan en la primera interacción con la página o poco después de que se muestre.

| Cookie | Proveedor | Finalidad | Duración |
|---|---|---|---|
| `_ga` | Google | Distinguir a los visitantes de forma seudónima | {{fact:ga4.cookie_ga_duree}} (ajuste por defecto de Google) |
| `_ga_<identificador>` | Google | Conservar el estado de la sesión | {{fact:ga4.cookie_ga_duree}} (ajuste por defecto de Google) |
| `ph_<identificador>_posthog` | PostHog | Distinguir a los visitantes de forma seudónima y agrupar las páginas de una visita | {{fact:posthog.cookie_duree}} (ajuste por defecto de PostHog) |

La duración efectiva puede ser más corta si usted borra las cookies o si su navegador las limita.

## Medición activa por defecto

Google Analytics y PostHog están activos por defecto, sea cual sea su país, mientras usted no los rechace. El banner que aparece en la primera visita le permite aceptar o rechazar cada herramienta ({{fact:ltc.cookies_refus|ref}}). Tras «Rechazar», o para la herramienta cuya casilla está desmarcada en «Configuración», la herramienta deja de cargarse en las páginas siguientes y no se envía nada a Google ni a PostHog; si ya estaba cargada en la página abierta, deja de enviar datos.

El contenido del formulario de contacto, los importes introducidos en las herramientas de cálculo y su dirección de correo electrónico no se transmiten ni a Google ni a PostHog.

## Rechazo o retirada de la medición de audiencia

El enlace «Configuración de cookies», al pie de cada página, vuelve a abrir la elección. Un rechazo suprime las cookies de medición del sitio e impide que se instalen en las páginas siguientes. También puede borrar las cookies en los ajustes de su navegador.

## Política de privacidad

El tratamiento de los datos recogidos, los destinatarios y sus derechos se describen en la [política de privacidad](/es/privacidad/).

Última actualización: {{page:date_modified}}.

Este texto es una traducción; en caso de divergencia, prevalece la versión francesa.
