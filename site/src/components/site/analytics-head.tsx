/* Amorçage GA4 : voir lib/ga4-bootstrap.ts (règles de consentement, appareil interne, adresses). */
import { bootstrapScript, GA4_ID } from "@/lib/ga4-bootstrap";

export { GA4_ID };

export function AnalyticsHead() {
  if (!GA4_ID) return null;
  if (!/^G-[A-Z0-9]+$/.test(GA4_ID)) throw new Error(`NEXT_PUBLIC_GA4_ID invalide : ${GA4_ID}`);
  return <script id="ga4-bootstrap" dangerouslySetInnerHTML={{ __html: bootstrapScript(GA4_ID) }} />;
}
