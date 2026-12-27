import type { Metadata } from "next";
import { abs, DEFAULT_LOCALE, SITE_NAME } from "@/lib/site";

/* / → /fr/ en export statique : redirection immédiate par <meta http-equiv="refresh"> (traitée comme une
   redirection permanente par Google) et canonical vers /fr/. Hors plan du site. En production, nginx
   répondra un 301 / → /fr/ avant même de servir ce fichier (docs/TODO.md, phase 4). */
const TARGET = `/${DEFAULT_LOCALE}/`;

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  alternates: { canonical: abs(TARGET) },
};

export default function RootRedirect() {
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${TARGET}`} />
      <main id="contenu">
        <h1>{SITE_NAME}</h1>
        <p>
          <a href={TARGET}>Accéder au site</a>
        </p>
      </main>
    </>
  );
}
