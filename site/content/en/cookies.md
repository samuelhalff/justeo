---
slug: "cookies"
lang: "en"
page_type: "legal"
indexable: false
title: "Cookies and website analytics"
description: "Cookies on justeo.ch (visitor choice, Google Analytics 4, PostHog), their lifetime, analytics on by default and how to refuse it at any time."
h1: "Cookies and website analytics"
intent: "Legal"
primary_query: "justeo cookies"
secondary_queries: []
internal_links:
  - href: "/en/privacy/"
    anchor: "privacy policy"
  - href: "/en/legal-notice/"
    anchor: "legal notice"
faq: []
date_published: "2026-12-21"
date_modified: "2026-12-25"
date_verification: "2026-12-22"
---

A cookie is a small file stored by your browser. Justeo uses one cookie to remember your choice and, for website analytics, the cookies of Google Analytics 4 and PostHog. The controller for this processing is Ark Fiduciaire SA, which operates the Justeo brand ([privacy policy](/en/privacy/)).

## Cookie storing your choice

The `justeo_consent` cookie records your choice for each of the two analytics tools (Google Analytics 4 and PostHog), so that you are not asked again on every page. It contains no data that identifies you, is not passed to third parties and expires after {{fact:politique.cookie_choix_duree}}. The banner then asks for your choice again.

The website works fully if you refuse website analytics, including the contact form and the calculators.

## Analytics cookies

Google Analytics 4 counts visits, the pages viewed, the use of the calculators and contact form submissions, with no advertising function. PostHog measures navigation and the use of pages and calculators, without recording visits; its data is hosted on {{fact:posthog.localisation}}. Unless you refuse (see the rules below), Google Analytics and PostHog are loaded at your first interaction with the page or shortly after it is displayed.

| Cookie | Provider | Purpose | Lifetime |
|---|---|---|---|
| `_ga` | Google | Distinguish visitors pseudonymously | {{fact:ga4.cookie_ga_duree}} (Google default setting) |
| `_ga_<identifier>` | Google | Keep the session state | {{fact:ga4.cookie_ga_duree}} (Google default setting) |
| `ph_<identifier>_posthog` | PostHog | Distinguish visitors pseudonymously and group the pages of a visit | {{fact:posthog.cookie_duree}} (PostHog default setting) |

The actual lifetime may be shorter if you delete cookies or if your browser limits them.

## Analytics on by default

Whatever your country, Google Analytics and PostHog are active by default until you refuse them. The banner shown on your first visit lets you accept or refuse each tool ({{fact:ltc.cookies_refus|ref}}). After "Refuse", or for a tool whose box is unticked in "Settings", the tool is no longer loaded on the following pages and nothing is sent to Google or PostHog; if it was already loaded on the open page, it stops sending data.

The content of the contact form, the amounts entered in the calculators and your email address are passed neither to Google nor to PostHog.

## Refusing or withdrawing website analytics

The "Cookie settings" link at the bottom of every page reopens the choice. A refusal deletes the website's analytics cookies and stops them being set on the following pages. You can also delete cookies in your browser settings.

## Privacy policy

The processing of the data collected, its recipients and your rights are described in the [privacy policy](/en/privacy/).

Last updated: {{page:date_modified}}.

This text is a translation; in case of discrepancy, the French version prevails.
