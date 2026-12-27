# Fonctions communes à deploy-site.sh et rollback.sh (à sourcer, pas à lancer).
#
# Environnement :
#   DEPLOY_SSH_HOST   hôte du VPS episto (secret)                 DEPLOY_SSH_USER   défaut justeo-deploy
#   SSH_KEY_FILE      défaut ~/.ssh/justeo_deploy                 KNOWN_HOSTS_FILE  défaut ~/.ssh/known_hosts_deploy
#   SITE_URL          défaut https://justeo.ch
# La clé est restreinte côté serveur par /usr/local/sbin/justeo-deploy-entry (infra/server/) : rsync vers incoming/
# (incoming/ seulement) et quelques commandes (prepare, activate, rollback, commit, status, prune, discard). Rien d'autre.

HOST="${DEPLOY_SSH_HOST:?DEPLOY_SSH_HOST manquant}"
USER_="${DEPLOY_SSH_USER:-justeo-deploy}"
KEY="${SSH_KEY_FILE:-$HOME/.ssh/justeo_deploy}"
KH="${KNOWN_HOSTS_FILE:-$HOME/.ssh/known_hosts_deploy}"
SITE_URL="${SITE_URL:-https://justeo.ch}"
test -r "$KEY" || { echo "clé SSH introuvable : $KEY" >&2; exit 1; }
test -r "$KH" || { echo "known_hosts introuvable : $KH" >&2; exit 1; }
SSH="ssh -i $KEY -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$KH -o ConnectTimeout=20 -o ServerAliveInterval=10"

remote() { $SSH "$USER_@$HOST" "$*"; }

# Empreinte d'intégrité d'un export : même programme que sur le serveur (infra/server/justeo-manifest).
local_manifest() { python3 "$ROOT/infra/server/justeo-manifest" "$1" | sed -n 's/^manifest=\([0-9a-f]\{64\}\) .*/\1/p'; }

# Même contrôle d’identité pour l’export local et la réponse HTTP après bascule.
health_build_id() {
  python3 -c '
import json, re, sys
health = json.load(sys.stdin)
if health.get("site") != "justeo.ch":
    sys.exit("health.json : site absent ou différent de justeo.ch")
build = health.get("buildId")
if not isinstance(build, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,63}", build):
    sys.exit("health.json : buildId absent ou invalide")
print(build)'
}

# buildId servi en ligne (contournement de tout cache par paramètre ; health.json est no-store de toute façon).
live_health() { curl -fsS --max-time 15 -H 'Cache-Control: no-cache' "$SITE_URL/health.json?t=$(date +%s%N)" 2>/dev/null || true; }
live_build_id() { live_health | health_build_id 2>/dev/null || true; }

# Commande distante dont le résultat peut être ambigu (connexion coupée après exécution) : on ne conclut jamais sur
# le code de retour seul, l'appelant relit l'état par remote_state.
remote_try() { remote "$@" || { echo "commande distante '$1' : résultat incertain (code $?)" >&2; return 1; }; }
# remote_state <clé> : valeur de current/previous/confirmed dans « status », avec 3 essais ; vide + échec si injoignable.
remote_state() {
  local i out
  for i in 1 2 3; do
    if out=$(remote status 2>/dev/null); then sed -n "s/^$1=//p" <<<"$out"; return 0; fi
    sleep $((i * 5))
  done
  echo "état distant illisible" >&2; return 1
}

# Pages contrôlées après bascule : accueil, une prestation, le formulaire (avec et sans paramètres de requête).
CHECK_PATHS="${CHECK_PATHS:-/fr/ /fr/services/comptabilite/ /fr/contact/ /fr/contact/?prestation=comptabilite&utm_source=x /en/ /de/}"

# check_live <buildId> [placeholder] : attend jusqu'à ~60 s que /health.json annonce le buildId, puis contrôle les
# pages clés. Mode normal (vrai site) : refuse toute page d'attente (placeholder), tout X-Robots-Tag noindex, une page
# clé vide ou en noindex et un robots.txt absent ou qui interdit le site (scripts/indexable.py).
check_live() {
  local want="$1" mode="${2:-site}" got="" i code fail=0 u h body
  for i in $(seq 1 12); do
    got=$(live_build_id)
    [[ "$got" == "$want" ]] && break
    sleep 5
  done
  echo "health.json : buildId en ligne='$got' attendu='$want'"
  [[ "$got" == "$want" ]] || return 1
  code=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' --max-time 20 "$SITE_URL/")
  echo "$code $SITE_URL/"; [[ "$code" == "302 $SITE_URL/fr/" || "$code" == "301 $SITE_URL/fr/" ]] || fail=1
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$SITE_URL/page-qui-n-existe-pas-$RANDOM/")
  echo "$code $SITE_URL/page-qui-n-existe-pas/"; [[ "$code" == "404" ]] || fail=1
  if [[ "$mode" == placeholder ]]; then
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$SITE_URL/fr/"); echo "$code $SITE_URL/fr/"; [[ "$code" == 200 ]] || fail=1
    return $fail
  fi
  live_health | python3 -c 'import json,sys; sys.exit(1 if json.load(sys.stdin).get("placeholder") else 0)' \
    || { echo "health.json : page d'attente en ligne"; fail=1; }
  for u in $CHECK_PATHS; do
    h=$(mktemp); body=$(curl -s -D "$h" --max-time 20 "$SITE_URL$u") || true
    code=$(sed -n '1s/^HTTP[^ ]* \([0-9]*\).*/\1/p' "$h")
    echo "$code $SITE_URL$u"; [[ "$code" == 200 ]] || fail=1
    if grep -qi '^x-robots-tag:.*noindex' "$h"; then echo "  X-Robots-Tag noindex"; fail=1; fi
    python3 "$ROOT/scripts/indexable.py" page <<<"$body" || { echo "  page refusée (vide ou noindex)"; fail=1; }
    rm -f "$h"
  done
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$SITE_URL/robots.txt"); echo "$code $SITE_URL/robots.txt"
  [[ "$code" == 200 ]] || fail=1
  body=$(curl -s --max-time 20 "$SITE_URL/robots.txt") || body=""
  python3 "$ROOT/scripts/indexable.py" robots <<<"$body" || fail=1
  return $fail
}
