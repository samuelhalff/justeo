#!/usr/bin/env bash
# Déploie un export statique (défaut site/out, déjà construit) sur le VPS episto, en release atomique :
#   0. refus local : .noindex, page d'attente (placeholder), robots.txt qui interdit le site, fichiers essentiels absents
#   1. prepare  : incoming/<buildId>/ = copie de la release en ligne (rsync n'envoie que les différences)
#   2. rsync    : --delete --checksum vers incoming/<buildId>/ (seul répertoire où la clé écrit)
#   3. activate : le serveur copie l'envoi dans releases/ (hors de portée de la clé), vérifie SUR CETTE COPIE l'empreinte
#                 calculée ici (infra/server/justeo-manifest), l'identité, l'absence de noindex, puis journalise et
#                 bascule current, sous verrou. Résultat ambigu (connexion coupée) : l'état est relu avant de conclure.
#   4. contrôle : /health.json annonce le NOUVEAU buildId, pas de page d'attente ni de noindex (en-tête, balise, robots.txt)
#                 sur l'accueil, une prestation et le formulaire (avec paramètres), / -> /fr/, page absente 404.
#                 Échec : retour à la release précédente SEULEMENT si la release en ligne est toujours la nouvelle
#                 (vérifié côté serveur sous verrou), suppression de la release ratée, sortie en erreur.
#   5. commit   : la release devient « confirmée » (référence de la surveillance, .github/workflows/uptime.yml)
#   6. prune, 7. IndexNow (adresses nouvelles, retirées ou au lastmod changé)
#
# Environnement (en plus de scripts/deploy-common.sh) :
#   OUT           dossier de l'export (défaut site/out)
#   BUILD_ID      identifiant de release ; défaut : buildId de $OUT/health.json (obligatoire, doit concorder)
#   INDEXNOW_KEY  clé IndexNow ; le fichier <clé>.txt est ajouté à la racine de l'export s'il manque
#   DRY_RUN=1     rsync --dry-run vers un envoi jetable, rien n'est basculé ni signalé
#   NO_INDEXNOW=1 ne rien signaler
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
# shellcheck source=deploy-common.sh
source "$ROOT/scripts/deploy-common.sh"
OUT="${OUT:-$ROOT/site/out}"
OUT="${OUT%/}"

test -d "$OUT" || { echo "export absent : $OUT (construire le site d'abord)" >&2; exit 1; }
for f in 404.html health.json fr/index.html en/index.html de/index.html robots.txt sitemap.xml; do
  test -f "$OUT/$f" || { echo "$OUT/$f absent" >&2; exit 1; }
done
# Jamais de page d'attente ni de noindex en production (la page d'attente ne se remet que par rollback.sh).
test ! -e "$OUT/.noindex" || { echo "$OUT/.noindex présent : refusé" >&2; exit 1; }
python3 -c 'import json,sys; sys.exit("health.json : placeholder" if json.load(open(sys.argv[1])).get("placeholder") else 0)' "$OUT/health.json"
! grep -qiE '^[[:space:]]*Disallow:[[:space:]]*/[[:space:]]*$' "$OUT/robots.txt" || { echo "robots.txt interdit le site : refusé" >&2; exit 1; }
FILE_ID=$(health_build_id < "$OUT/health.json")
ID="${BUILD_ID:-$FILE_ID}"
[[ -n "$ID" ]] || { echo "buildId vide (health.json sans buildId et BUILD_ID absent)" >&2; exit 1; }
[[ "$ID" == "$FILE_ID" ]] || { echo "BUILD_ID=$ID mais health.json annonce '$FILE_ID'" >&2; exit 1; }
[[ "$ID" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$ ]] || { echo "buildId invalide pour un nom de release : $ID" >&2; exit 1; }

if [[ -n "${INDEXNOW_KEY:-}" && ! -f "$OUT/$INDEXNOW_KEY.txt" ]]; then
  printf '%s' "$INDEXNOW_KEY" > "$OUT/$INDEXNOW_KEY.txt"
fi
MANIFEST=$(local_manifest "$OUT"); [[ -n "$MANIFEST" ]] || { echo "empreinte de l'export impossible" >&2; exit 1; }

echo "== état avant"
remote status
PREV=$(remote_state current)
CONF=$(remote_state confirmed)
if [[ "$PREV" == "$ID" ]]; then
  echo "release $ID déjà en ligne : contrôle seulement"
  check_live "$ID"
  # DRY_RUN : ni bascule ni confirmation ; seuls un envoi temporaire dans incoming/ (prepare, puis discard) et la
  # reprise d'un journal interrompu par status peuvent toucher le serveur (contre-revue Codex).
  if [[ -n "${DRY_RUN:-}" ]]; then echo "DRY_RUN : confirmation non enregistrée"; exit 0; fi
  [[ "$CONF" == "$ID" ]] || remote commit "$ID"
  exit 0
fi

# Plan du site en ligne avant la mise à jour (IndexNow ne reçoit que les différences).
BEFORE=$(mktemp); trap 'rm -f "$BEFORE"' EXIT
curl -fsS --connect-timeout 10 --max-time 30 "$SITE_URL/sitemap.xml" -o "$BEFORE" 2>/dev/null || : > "$BEFORE"

TARGET="$ID"
[[ -n "${DRY_RUN:-}" ]] && TARGET="dryrun-$ID"
echo "== prepare $TARGET"
remote prepare "$TARGET"

DRY=(); [[ -n "${DRY_RUN:-}" ]] && DRY=(--dry-run)
echo "== rsync $OUT/ -> incoming/$TARGET/"
for attempt in 1 2 3; do
  if rsync -rptzc --delete --chmod=Da+rx,Fa+r --timeout=120 "${DRY[@]}" --stats \
       -e "$SSH" "$OUT/" "$USER_@$HOST:$TARGET/" | grep -E '^Number of (files|regular files transferred|deleted files)'; then
    break
  fi
  echo "rsync : essai $attempt échoué" >&2
  if [[ $attempt -lt 3 ]]; then sleep $((attempt * 15)); else remote discard "$TARGET" || true; exit 1; fi
done

if [[ -n "${DRY_RUN:-}" ]]; then
  remote discard "$TARGET"
  echo "DRY_RUN : rien n'a été basculé"; exit 0
fi

echo "== activate $ID (empreinte $MANIFEST)"
if ! remote_try activate "$ID" "$MANIFEST"; then
  NOW=$(remote_state current) || { echo "::error::activation incertaine et état illisible : intervention manuelle (scripts/rollback.sh --list)" >&2; exit 1; }
  if [[ "$NOW" == "$ID" ]]; then echo "activation faite malgré l'erreur de connexion : contrôle"
  else echo "::error::activation de $ID refusée ou non faite (en ligne : $NOW)" >&2; remote discard "$ID" || true; exit 1
  fi
fi

echo "== contrôle en ligne"
if ! check_live "$ID"; then
  echo "::error::contrôle en ligne échoué pour $ID" >&2
  if [[ -z "$PREV" ]]; then echo "aucune release précédente : rien à remettre" >&2; exit 1; fi
  echo "== retour automatique à $PREV (seulement si $ID est toujours en ligne)"
  # La release précédente peut être la page d'attente (premier lancement) : la remettre vaut mieux qu'un site cassé.
  remote_try rollback "$PREV" "$ID" --noindex-ok || true
  NOW=$(remote_state current) || NOW="?"
  if [[ "$NOW" == "$PREV" ]]; then
    remote discard "$ID" || true     # la release ratée ne doit pas devenir la release de secours
    MODE=site; [[ "$PREV" == placeholder-* ]] && MODE=placeholder
    check_live "$PREV" "$MODE" || echo "::error::la release précédente $PREV ne passe pas non plus le contrôle" >&2
  else
    echo "::error::retour arrière non fait (en ligne : $NOW) : intervention manuelle (scripts/rollback.sh)" >&2
  fi
  exit 1
fi

echo "== commit $ID"
if ! remote_try commit "$ID"; then
  [[ "$(remote_state confirmed)" == "$ID" ]] || { echo "::error::confirmation de $ID non enregistrée" >&2; exit 1; }
fi

echo "== prune"
remote prune || echo "::warning::prune en échec (sans effet sur la release en ligne)"

# IndexNow (Bing, et par lui Copilot, DuckDuckGo, Yahoo, Ecosia ; aussi Yandex, Seznam, Naver).
if [[ -n "${NO_INDEXNOW:-}" || -z "${INDEXNOW_KEY:-}" ]]; then
  echo "IndexNow : rien envoyé (clé absente ou NO_INDEXNOW)"; exit 0
fi
# Échec en douceur : le site est déjà publié, une panne réseau ou un plan illisible ne rend pas le job rouge.
KEYCODE=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$SITE_URL/$INDEXNOW_KEY.txt") || KEYCODE=000
[[ "$KEYCODE" == "200" ]] || { echo "::warning::fichier de clé IndexNow en ligne : $KEYCODE, rien envoyé"; exit 0; }
URLS=$(python3 "$ROOT/scripts/indexnow-urls.py" "$BEFORE" "$OUT/sitemap.xml") || { echo "::warning::liste IndexNow illisible, rien envoyé"; exit 0; }
if [[ "$URLS" == "[]" ]]; then
  echo "IndexNow : aucune adresse modifiée, rien à envoyer"
else
  HOSTNAME_=${SITE_URL#https://}
  CODE=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 -X POST https://api.indexnow.org/indexnow \
    -H 'Content-Type: application/json; charset=utf-8' \
    -d "{\"host\":\"$HOSTNAME_\",\"key\":\"$INDEXNOW_KEY\",\"keyLocation\":\"$SITE_URL/$INDEXNOW_KEY.txt\",\"urlList\":$URLS}" || true)
  echo "IndexNow $CODE"
  [[ "$CODE" == "200" || "$CODE" == "202" ]] || echo "::warning::IndexNow a répondu $CODE (adresses non signalées)"
fi
