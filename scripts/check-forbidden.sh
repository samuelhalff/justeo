#!/usr/bin/env bash
# Mentions interdites dans le dépôt et le site généré (repris de guide-assurance.ch) : noms qui ne doivent jamais
# figurer sur le site ni dans son code (docs/DECISIONS.md). Les motifs ne sont jamais écrits en clair ici.
#   scripts/check-forbidden.sh [chemin…]      (défaut : tout le dépôt SAUF docs/, qui les cite légitimement)
#   scripts/check-forbidden.sh site/out       (site généré)
# Motifs : FORBIDDEN_PATTERNS, une expression régulière étendue (grep -E, insensible à la casse) par ligne.
# En CI, FORBIDDEN_PATTERNS (secret GitHub Actions) est obligatoire. En local, à défaut, lecture de .env.forbidden
# à la racine (non versionné, même contenu que le secret).
# Contrôle le contenu des fichiers texte ET les noms de fichiers et dossiers. Seul .env.forbidden (les motifs) est exclu.
# Motif préfixé « legal: » (raison sociale de la société éditrice, docs/DECISIONS.md, identité révisée du 22.12.2026) :
# interdit partout SAUF dans le texte des pages légales — site/content/<langue>/{mentions-legales,confidentialite,cookies}.md
# hors front matter et cibles de liens, et site/out/<langue>/<slug de ces pages>/index.html hors <head>, JSON-LD et
# balises (index.txt, charge RSC de la même page, admis ; robots.txt en interdit l'exploration). Chemins exacts sous la racine. Jamais dans un nom de fichier, le plan du site, llms.txt, une autre page, le JSON-LD ou les métadonnées.
# Affiche les fichiers fautifs (jamais le contenu) ; code 1 s'il y en a, 2 si le contrôle est impossible.
set -uo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
if [[ -z "${FORBIDDEN_PATTERNS:-}" ]]; then
  if [[ -n "${GITHUB_ACTIONS:-}" ]]; then echo "FORBIDDEN_PATTERNS absent (secret GitHub Actions)" >&2; exit 2; fi
  [[ -f "$ROOT/.env.forbidden" ]] && FORBIDDEN_PATTERNS=$(cat "$ROOT/.env.forbidden")
fi
TMPD=$(mktemp -d)
trap 'rm -rf "$TMPD"' EXIT
PATS=$TMPD/tous GEN=$TMPD/generaux LEG=$TMPD/legaux
printf '%s\n' "${FORBIDDEN_PATTERNS:-}" | sed -e 's/\r$//' -e '/^[[:space:]]*$/d' > "$TMPD/brut"
sed -e 's/^legal://' "$TMPD/brut" > "$PATS"
grep -v '^legal:' "$TMPD/brut" > "$GEN" || true
grep '^legal:' "$TMPD/brut" | sed 's/^legal://' > "$LEG" || true
[[ -s "$PATS" ]] || { echo "aucun motif interdit (FORBIDDEN_PATTERNS ou .env.forbidden) : contrôle impossible" >&2; exit 2; }
if [[ $# -eq 0 ]]; then
  # Racine du dépôt sans docs/ ni .git/ : exclusion par chemin, pas par nom (un dossier « docs » ailleurs reste contrôlé).
  mapfile -t args < <(find "$ROOT" -mindepth 1 -maxdepth 1 ! -name docs ! -name .git ! -name node_modules)
  set -- "${args[@]}"
fi
noms=$(find "$@" \( -name node_modules -o -name .git -o -name .next -o -name .lighthouseci \) -prune -o -print | sed 's|.*/||' | grep -iEf "$PATS")
if [[ -n "$noms" ]]; then echo "mentions interdites dans des noms de fichiers :" >&2; printf '%s\n' "$noms"; exit 1; fi
cherche() { # $1 = fichier de motifs ; sortie : fichiers touchés ; code de grep (0 trouvé, 1 rien, 2 erreur)
  grep -rIilE -f "$1" --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.next --exclude-dir=.lighthouseci \
    --exclude=.env.forbidden "${@:2}" 2>&1
}
if [[ -s "$GEN" ]]; then
  hits=$(cherche "$GEN" "$@"); rc=$?
  if [[ $rc -eq 0 ]]; then echo "mentions interdites dans :" >&2; printf '%s\n' "$hits"; exit 1; fi
  [[ $rc -ne 1 ]] && { echo "grep a échoué (code $rc) : $hits" >&2; exit 2; }
fi
if [[ -s "$LEG" ]]; then
  hits=$(cherche "$LEG" "$@"); rc=$?
  [[ $rc -gt 1 ]] && { echo "grep a échoué (code $rc) : $hits" >&2; exit 2; }
  if [[ $rc -eq 0 ]]; then
    # Liste blanche par chemin exact sous la racine (CHECK_FORBIDDEN_BASE pour les tests) : un fichier admis n'est
    # admis que pour son texte ; sa partie contrôlée (front matter et cibles de liens du Markdown ; <head>, JSON-LD et
    # balises avec leurs attributs du HTML) est extraite puis passée au même grep. Tout autre fichier touché échoue.
    mkdir -p "$TMPD/extraits"
    tri=$(printf '%s\n' "$hits" | python3 -I -c '
import os, re, sys
base, dest = os.path.realpath(sys.argv[1]), sys.argv[2]
ids = ("mentions-legales", "confidentialite", "cookies"); langues = ("fr", "en", "de", "es", "pt")
def fm(t):
    m = re.match(r"---\r?\n(.*?)\r?\n---\r?\n", t, re.S)
    return (m.group(1), t[m.end():]) if m else (t, "")
admis_src, admis_out = {}, set()
for l in langues:
    for i in ids:
        p = os.path.join(base, "site/content", l, i + ".md")
        admis_src[p] = True
        try:
            m = re.search(r"^slug:\s*\"?([a-z0-9-]+)\"?\s*$", fm(open(p, encoding="utf-8").read())[0], re.M)
        except OSError:
            m = None
        if m:
            admis_out.add(os.path.join(base, "site/out", l, m.group(1), "index.html"))
            admis_out.add(os.path.join(base, "site/out", l, m.group(1), "index.txt"))
n = 0
for f in (x for x in sys.stdin.read().splitlines() if x):
    p = os.path.realpath(f)
    t = open(f, encoding="utf-8", errors="replace").read()
    if p in admis_src:
        tete, corps = fm(t)
        reste = tete + "\n" + "\n".join(re.findall(r"\]\([^)]*\)|<[^>]*>", corps))
    elif p in admis_out and p.endswith(".txt"):
        continue
    elif p in admis_out:
        h = re.search(r"<head[\s>].*?</head>", t, re.S | re.I)
        reste = (h.group(0) if h else t) + "\n" + "\n".join(re.findall(r"<script\b[^>]*application/ld\+json[^>]*>.*?</script>", t, re.S | re.I)) \
            + "\n" + "\n".join(re.findall(r"<[^>]*>", t))
    else:
        print("BLOQUE\t" + f); continue
    n += 1
    open(os.path.join(dest, str(n)), "w", encoding="utf-8").write(reste)
    print("EXTRAIT\t%d\t%s" % (n, f))
' "${CHECK_FORBIDDEN_BASE:-$ROOT}" "$TMPD/extraits")
    rc=$?
    [[ $rc -ne 0 ]] && { echo "contrôle de la liste blanche impossible (code $rc)" >&2; exit 2; }
    fautifs=""
    while IFS=$'\t' read -r k n f; do
      # Une entrée BLOQUE contient deux colonnes. La traiter ici évite
      # qu’un awk absent laisse passer une publication interdite.
      if [[ $k == BLOQUE ]]; then
        fautifs+=$'\n'"$n"
        continue
      fi
      [[ -z "$k" ]] && continue
      [[ $k == EXTRAIT ]] || { echo "résultat de contrôle inattendu" >&2; exit 2; }
      grep -qiE -f "$LEG" "$TMPD/extraits/$n"; g=$?
      [[ $g -gt 1 ]] && { echo "grep a échoué (code $g)" >&2; exit 2; }
      [[ $g -eq 0 ]] && fautifs+=$'\n'"$f"
    done <<< "$tri"
    fautifs=${fautifs#$'\n'}
    if [[ -n "$fautifs" ]]; then echo "mentions interdites (hors texte des pages légales) dans :" >&2; printf '%s\n' "$fautifs"; exit 1; fi
  fi
fi
echo "aucune mention interdite ($(wc -l < "$PATS") motifs ; $*)"; exit 0
