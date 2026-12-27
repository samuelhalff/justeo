#!/usr/bin/env python3
"""Contrôle d'indexabilité d'une réponse lue sur stdin (contre-revue Codex M11), partagé par scripts/deploy-common.sh
(contrôle en ligne) et .github/workflows/uptime.yml. Même règle que infra/server/justeo-release (contrôle serveur).
  indexable.py page    : page HTML complète (non vide, </html>), sans balise meta robots/googlebot noindex ou none,
                         quels que soient l'ordre des attributs et les guillemets
  indexable.py robots  : robots.txt avec un User-agent, sans « Disallow: / » ni « Disallow: /* » (commentaire et casse indifférents)
Code 0 = indexable ; 1 = refus (raison sur stderr)."""
import re
import sys


def page(h: str) -> str | None:
    if len(h.strip()) < 200 or "</html>" not in h.lower():
        return "page vide ou tronquée"
    for m in re.finditer(r"<meta\b[^>]*>", h, re.I):
        t = m.group(0)
        if re.search(r"\bname\s*=\s*[\"']?(robots|googlebot)\b", t, re.I) and re.search(r"noindex|\bnone\b", t, re.I):
            return "balise meta noindex"
    return None


def robots(t: str) -> str | None:
    lignes = t.splitlines()
    if not any(re.match(r"\s*user-agent\s*:", l, re.I) for l in lignes):
        return "robots.txt sans User-agent"
    if any(re.fullmatch(r"\s*disallow\s*:\s*/\**\$?\s*(#.*)?", l, re.I) for l in lignes):
        return "robots.txt : Disallow: / (ou /*)"
    return None


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode not in ("page", "robots"):
        sys.exit("usage : indexable.py page|robots < réponse")
    r = (page if mode == "page" else robots)(sys.stdin.read())
    if r:
        print(r, file=sys.stderr)
        sys.exit(1)
