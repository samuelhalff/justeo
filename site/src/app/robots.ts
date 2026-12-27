import type { MetadataRoute } from "next";
import { loadAll } from "@/lib/content";
import { INDEXABLE, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/* Moteurs et robots d'IA accueillis un par un (GEO), comme sur les sites voisins. /_next/ n'est jamais bloqué.
   INDEXABLE à false (src/lib/site.ts) : exploration bloquée. */
const IA = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "MistralAI-User", "CCBot"];

/* Pages légales (noindex) : leur charge RSC (index.txt, texte brut sans balise robots) n'est pas explorée, pour que
   la raison sociale de l'éditrice n'apparaisse que dans le HTML noindex (docs/DECISIONS.md, 22.12.2026). */
const PAGES_LEGALES = ["mentions-legales", "confidentialite", "cookies"];
const rscLegaux = () => loadAll().filter((i) => PAGES_LEGALES.includes(i.id)).map((i) => `${i.path}index.txt`).sort();

export default function robots(): MetadataRoute.Robots {
  const disallow = rscLegaux();
  return {
    rules: INDEXABLE ? [{ userAgent: "*", allow: "/", disallow }, { userAgent: IA, allow: "/", disallow }] : [{ userAgent: "*", disallow: "/" }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
