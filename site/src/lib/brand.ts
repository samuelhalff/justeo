/* Fichiers d'identité (favicons, icônes, manifeste) : seul endroit qui les référence. Changer de logo = remplacer les
   fichiers de public/ portant ces noms (et src/brand/logo.svg pour le logo en ligne), sans toucher au code.
   Correspondance avec design/logo/final/ : justeo-logo.svg → src/brand/logo.svg ; favicon.svg → public/favicon.svg ;
   favicon-16.png + favicon-32.png → public/favicon.ico (16+32+48) ; apple-touch-icon-180.png → public/apple-touch-icon.png ;
   icon-512.png → public/favicon-512.png et, réduit, public/favicon-96.png et public/icon-192.png (manifeste).
   Les images OG (public/og/) se régénèrent ensuite : node scripts/generate-og.mjs. */
export const BRAND_ICONS = {
  icon: [
    { url: "/favicon.ico", sizes: "48x48" },
    { url: "/favicon.svg", type: "image/svg+xml" },
    { url: "/favicon-96.png", sizes: "96x96", type: "image/png" },
  ],
  apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
};
export const BRAND_MANIFEST = "/manifest.webmanifest";
export const BRAND_THEME = "#6A1B2A";
