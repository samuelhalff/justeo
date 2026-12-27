---
slug: "cookies"
lang: fr
page_type: legal
indexable: false
title: "Cookies et mesure d'audience"
description: "Cookies de justeo.ch (choix du visiteur, Google Analytics 4, PostHog), leur durée, la mesure active par défaut et comment la refuser à tout moment."
h1: "Cookies et mesure d'audience"
intent: "légale"
primary_query: "justeo cookies"
secondary_queries: []
internal_links:
  - { href: "/fr/confidentialite/", anchor: "politique de confidentialité" }
  - { href: "/fr/mentions-legales/", anchor: "mentions légales" }
faq: []
date_published: "2026-12-21"
date_modified: "2026-12-25"
---

Un cookie est un petit fichier enregistré par votre navigateur. Justeo utilise un cookie pour mémoriser votre choix et, pour la mesure d'audience, les cookies de Google Analytics 4 et de PostHog. Le responsable de ces traitements est Ark Fiduciaire SA, qui exploite la marque Justeo ([politique de confidentialité](/fr/confidentialite/)).

## Cookie qui mémorise votre choix

Le cookie `justeo_consent` enregistre votre choix pour chacun des deux outils de mesure (Google Analytics 4 et PostHog), pour ne pas vous reposer la question à chaque page. Il ne contient aucune donnée qui vous identifie, n'est pas transmis à des tiers et expire après {{fact:politique.cookie_choix_duree}}. Le bandeau vous redemande alors votre choix.

Le site fonctionne entièrement si vous refusez la mesure d'audience, formulaire de contact et outils de calcul compris.

## Cookies de mesure d'audience

Google Analytics 4 compte les visites, les pages consultées, l'utilisation des outils et l'envoi du formulaire de contact, sans fonction publicitaire. PostHog mesure la navigation et l'utilisation des pages et des outils, sans enregistrement des visites ; ses données sont hébergées sur les {{fact:posthog.localisation}}. Sauf refus (voir les règles ci-dessous), Google Analytics et PostHog sont chargés à la première interaction avec la page ou peu après son affichage.

| Cookie | Fournisseur | Finalité | Durée |
|---|---|---|---|
| `_ga` | Google | Distinguer les visiteurs de façon pseudonyme | {{fact:ga4.cookie_ga_duree}} (réglage par défaut de Google) |
| `_ga_<identifiant>` | Google | Conserver l'état de la session | {{fact:ga4.cookie_ga_duree}} (réglage par défaut de Google) |
| `ph_<identifiant>_posthog` | PostHog | Distinguer les visiteurs de façon pseudonyme et regrouper les pages d'une visite | {{fact:posthog.cookie_duree}} (réglage par défaut de PostHog) |

La durée effective peut être plus courte si vous supprimez les cookies ou si votre navigateur les limite.

## Mesure active par défaut

Google Analytics et PostHog sont actifs par défaut, quel que soit votre pays, tant que vous ne les refusez pas. Le bandeau affiché à la première visite vous permet d'accepter ou de refuser chaque outil ({{fact:ltc.cookies_refus|ref}}). Après « Refuser », ou pour l'outil dont la case est décochée dans les paramètres, l'outil n'est plus chargé sur les pages suivantes et rien n'est envoyé à Google ni à PostHog ; s'il était déjà chargé sur la page ouverte, il cesse d'envoyer des données.

Le contenu du formulaire de contact, les montants saisis dans les outils de calcul et votre adresse e-mail ne sont transmis ni à Google ni à PostHog.

## Refus ou retrait de la mesure d'audience

Le lien « Paramètres des cookies » en bas de chaque page rouvre le choix. Un refus supprime les cookies de mesure du site et bloque leur dépôt sur les pages suivantes. Vous pouvez aussi supprimer les cookies dans les réglages de votre navigateur.

## Politique de confidentialité

Le traitement des données collectées, les destinataires et vos droits sont décrits dans la [politique de confidentialité](/fr/confidentialite/).

Dernière mise à jour : {{page:date_modified}}.
