#!/usr/bin/env bash
# Tests de infra/server/justeo-release et justeo-manifest dans une arborescence jetable (aucun accès au serveur).
# Lancé en CI (job site) et avant toute installation sur le VPS : bash scripts/test-deploy-server.sh
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
export JUSTEO_RELEASE_TEST_BASE="$T/base" JUSTEO_MANIFEST_BIN="$ROOT/infra/server/justeo-manifest"
mkdir -p "$T/base/releases" "$T/base/incoming" "$T/base/manifests"
R() { bash "$ROOT/infra/server/justeo-release" "$@"; }
M() { python3 "$JUSTEO_MANIFEST_BIN" "$1" | sed -n 's/^manifest=\([0-9a-f]*\) .*/\1/p'; }
ok=0; ko() { echo "ÉCHEC : $*" >&2; ok=1; }
expect_fail() { local d="$1"; shift; if "$@" >/dev/null 2>&1; then ko "$d (accepté à tort)"; fi; }
cur() { readlink "$T/base/current" | sed 's#releases/##'; }

site() { # site <dir> <id> : export minimal valide
  mkdir -p "$1/fr" "$1/en" "$1/de"
  for f in fr/index.html en/index.html de/index.html 404.html; do printf '<html><head><title>%s</title></head><body>%s</body></html>\n' "$2 $f" "$(printf 'contenu %.0s' {1..40})" > "$1/$f"; done
  printf 'User-Agent: *\nAllow: /\n' > "$1/robots.txt"; echo '<urlset/>' > "$1/sitemap.xml"
  printf '{"site":"justeo.ch","buildId":"%s"}\n' "$2" > "$1/health.json"
}

# Page d'attente en ligne (comme sur le VPS), empreinte enregistrée comme par install-deploy.sh.
mkdir -p "$T/base/releases/ph/fr"; echo x > "$T/base/releases/ph/fr/index.html"; echo x > "$T/base/releases/ph/404.html"
touch "$T/base/releases/ph/.noindex"; echo '{"buildId":"ph","site":"justeo.ch","placeholder":true}' > "$T/base/releases/ph/health.json"
M "$T/base/releases/ph" > "$T/base/manifests/ph"; ln -s releases/ph "$T/base/current"

# 1. Activation normale.
site "$T/base/incoming/a1" a1; R activate a1 "$(M "$T/base/incoming/a1")" >/dev/null || ko "activation a1"
[[ "$(cur)" == a1 ]] || ko "current != a1"; [[ "$(cat "$T/base/previous")" == ph ]] || ko "previous != ph"
grep -q '^switched ph a1 ' "$T/base/txn" || ko "journal après bascule"

# 2. Refus : empreinte fausse, .noindex, placeholder, robots Disallow, lien symbolique, meta noindex, fichier manquant.
site "$T/base/incoming/b1" b1; expect_fail "empreinte fausse" R activate b1 "$(printf '0%.0s' {1..64})"
site "$T/base/incoming/b2" b2; touch "$T/base/incoming/b2/.noindex"; expect_fail ".noindex" R activate b2 "$(M "$T/base/incoming/b2")"
site "$T/base/incoming/b3" b3; echo '{"site":"justeo.ch","buildId":"b3","placeholder":true}' > "$T/base/incoming/b3/health.json"; expect_fail "placeholder" R activate b3 "$(M "$T/base/incoming/b3")"
site "$T/base/incoming/b4" b4; printf 'User-agent: *\nDisallow: /\n' > "$T/base/incoming/b4/robots.txt"; expect_fail "robots Disallow" R activate b4 "$(M "$T/base/incoming/b4")"
site "$T/base/incoming/b5" b5; ln -s /etc/passwd "$T/base/incoming/b5/x"; expect_fail "lien symbolique" R activate b5 "$(printf '1%.0s' {1..64})"
site "$T/base/incoming/b6" b6; echo '<meta name="robots" content="noindex">' > "$T/base/incoming/b6/fr/index.html"; expect_fail "meta noindex" R activate b6 "$(M "$T/base/incoming/b6")"
site "$T/base/incoming/b7" b7; rm "$T/base/incoming/b7/sitemap.xml"; expect_fail "sitemap manquant" R activate b7 "$(M "$T/base/incoming/b7")"
# buildId différent : l'envoi existe bien sous le nom demandé (b9), seul health.json annonce autre chose.
site "$T/base/incoming/b9" b8; expect_fail "buildId différent" R activate b9 "$(M "$T/base/incoming/b9")"
# Variantes noindex et robots (contre-revue Codex M11) : ordre des attributs, guillemets simples, googlebot, commentaire.
site "$T/base/incoming/c1" c1; sed -i 's#<head>#<head><meta content="noindex" name="robots">#' "$T/base/incoming/c1/en/index.html"; expect_fail "meta noindex (ordre inversé)" R activate c1 "$(M "$T/base/incoming/c1")"
site "$T/base/incoming/c2" c2; sed -i "s#<head>#<head><meta name='googlebot' content='none'>#" "$T/base/incoming/c2/de/index.html"; expect_fail "meta googlebot none" R activate c2 "$(M "$T/base/incoming/c2")"
site "$T/base/incoming/c3" c3; printf 'User-agent: *\nDisallow: / # stop\n' > "$T/base/incoming/c3/robots.txt"; expect_fail "Disallow: / commenté" R activate c3 "$(M "$T/base/incoming/c3")"
site "$T/base/incoming/c5" c5; printf 'User-agent: *\nDisallow: /*\n' > "$T/base/incoming/c5/robots.txt"; expect_fail "Disallow: /*" R activate c5 "$(M "$T/base/incoming/c5")"
site "$T/base/incoming/c6" c6; printf 'Disallow:\n' > "$T/base/incoming/c6/robots.txt"; expect_fail "robots sans User-agent" R activate c6 "$(M "$T/base/incoming/c6")"
site "$T/base/incoming/c7" c7; sed -i 's#</html>##' "$T/base/incoming/c7/fr/index.html"; expect_fail "accueil tronqué" R activate c7 "$(M "$T/base/incoming/c7")"
site "$T/base/incoming/c4" c4; : > "$T/base/incoming/c4/fr/index.html"; expect_fail "accueil vide" R activate c4 "$(M "$T/base/incoming/c4")"
[[ "$(cur)" == a1 ]] || ko "un refus a changé current"
ls "$T/base/releases" | grep -q '^\.tmp' && ko "copie temporaire laissée"

# 3. Rollback conditionnel : refusé si la release en ligne n'est pas celle attendue ; placeholder refusé sans option.
expect_fail "rollback mauvaise courante" R rollback ph zz --noindex-ok
expect_fail "rollback vers page d'attente sans option" R rollback ph a1
site "$T/base/incoming/a2" a2; R activate a2 "$(M "$T/base/incoming/a2")" >/dev/null || ko "activation a2"
R rollback a1 a2 >/dev/null || ko "rollback a2 -> a1"; [[ "$(cur)" == a1 ]] || ko "current != a1 après rollback"
R rollback ph a1 --noindex-ok >/dev/null || ko "rollback vers page d'attente avec option"
R rollback a1 ph >/dev/null || ko "retour a1"

# 4. Empreinte : une release scellée modifiée est refusée au rollback.
echo pirate >> "$T/base/releases/a2/fr/index.html"; expect_fail "release modifiée" R rollback a2 a1
# 5. Confirmation.
expect_fail "commit d'une release non en ligne" R commit a2
R commit a1 >/dev/null || ko "commit a1"; [[ "$(cat "$T/base/confirmed")" == a1 ]] || ko "confirmed"
expect_fail "discard de la confirmée" R discard a1
R status > "$T/st"; grep -qx "confirmations=1" "$T/st" || { cat "$T/st" >&2; ko "status : nombre de confirmations"; }
# Une release confirmée un jour n'est plus supprimable par discard, même remplacée (contre-revue Codex M1).
site "$T/base/incoming/a3" a3; R activate a3 "$(M "$T/base/incoming/a3")" >/dev/null || ko "activation a3"; R commit a3 >/dev/null || ko "commit a3"
R rollback a1 a3 >/dev/null || ko "rollback a3 -> a1"; R commit a1 >/dev/null || ko "recommit a1"
expect_fail "discard d'une release déjà confirmée" R discard a3
# Historique illisible : discard refusé ; commit d'une release JAMAIS confirmée refusé sans toucher à confirmed.
site "$T/base/incoming/a4" a4; R activate a4 "$(M "$T/base/incoming/a4")" >/dev/null || ko "activation a4"
chmod 000 "$T/base/committed"; if [[ $(id -u) != 0 ]]; then
  expect_fail "committed illisible" R discard a2
  expect_fail "commit avec historique illisible" R commit a4
  [[ "$(cat "$T/base/confirmed")" == a1 ]] || ko "confirmed modifié malgré l'échec"
fi; chmod 644 "$T/base/committed"
grep -qx a4 "$T/base/committed" && ko "a4 inscrite malgré l'échec"
R rollback a1 a4 >/dev/null || ko "rollback a4 -> a1"

# 6. Reprise après interruption entre la bascule et l'écriture de previous : « status » (lu par rollback.sh pour
#    choisir la cible) répare AVANT de répondre (contre-revue Codex M9), sans autre commande entre-temps.
ln -sfn releases/a2 "$T/base/current"; printf 'pending a1 a2 1\n' > "$T/base/txn"; echo ph > "$T/base/previous"
[[ "$(R status | sed -n 's/^previous=//p')" == a1 ]] || ko "reprise : status donne un previous périmé"
[[ "$(cat "$T/base/previous")" == a1 ]] || ko "reprise : previous non réparé"; grep -q '^switched a1 a2 ' "$T/base/txn" || ko "reprise : journal"
echo "pending a2 zz 1" > "$T/base/txn"; R prune >/dev/null || ko "prune (bascule non faite)"; grep -q '^aborted' "$T/base/txn" || ko "reprise : bascule non faite"
echo "nimporte" > "$T/base/txn"; expect_fail "journal illisible" R prune
echo "committed a1 a2 1" > "$T/base/txn"

# 7. État illisible : erreur, jamais « vide ».
chmod 000 "$T/base/previous"; if [[ $(id -u) != 0 ]]; then expect_fail "previous illisible" R discard a2x; fi; chmod 644 "$T/base/previous"

[[ $ok == 0 ]] && echo "OK justeo-release ($(R status | grep -c '^release=') releases)"
exit $ok
