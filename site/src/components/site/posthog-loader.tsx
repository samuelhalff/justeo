"use client";
import { useEffect } from "react";
import { demarrerPosthog } from "@/lib/posthog";
import { purgerTransfert } from "@/lib/outils/contact";

/* Rendu sur chaque page, ne rend rien : efface un résumé d'outil expiré (lib/outils/contact.ts) et démarre le
   chargement tardif de PostHog (lib/posthog.ts, sans effet si PostHog n'est pas configuré). */
export function PosthogLoader() {
  useEffect(() => { purgerTransfert(); return demarrerPosthog(); }, []);
  return null;
}
