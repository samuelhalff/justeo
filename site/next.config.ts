import type { NextConfig } from "next";

/* Export statique (site/out) servi par le nginx partagé du VPS episto, comme guide-assurance.ch.
   Les en-têtes de sécurité et la CSP seront posés par nginx (docs/TODO.md, phase 4), pas par Next.
   - trailingSlash : une seule forme d'URL, /fr/…/ (nginx : try_files $uri $uri/ $uri.html =404).
   - images.unoptimized : pas de serveur d'optimisation en export statique ; un chargeur de variantes
     pré-construites (modèle guide-assurance, src/lib/chargeur-images.ts) viendra avec les premières images.
   - globalNotFound : page 404 unique (src/app/global-not-found.tsx → out/404.html), le site ayant plusieurs
     mises en page racines ([locale] et la redirection de /). */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  images: { unoptimized: true },
  experimental: { globalNotFound: true },
};

export default nextConfig;
