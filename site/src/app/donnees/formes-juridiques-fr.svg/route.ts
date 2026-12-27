import { svgFormes } from "@/lib/formes-svg";

/* /donnees/formes-juridiques-fr.svg, écrit au build (export statique) : graphique à intégrer avec <img>. */
export const dynamic = "force-static";

export function GET() {
  return new Response(svgFormes("fr"), { headers: { "content-type": "image/svg+xml; charset=utf-8" } });
}
