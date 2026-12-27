import "../globals.css";
import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/lib/site";

/* Mise en page de la seule page hors langue : / (redirection vers /fr/). */
export const metadata: Metadata = { metadataBase: new URL(SITE_URL) };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootRedirectLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
