import { svgFormes } from "@/lib/formes-svg";

/* /donnees/formes-juridiques-de.svg, écrit au build (export statique) : graphique à intégrer avec <img>. */
export const dynamic = "force-static";

export function GET() {
  return new Response(svgFormes("de"), { headers: { "content-type": "image/svg+xml; charset=utf-8" } });
}
