#!/usr/bin/env bash
# Remet en ligne une release précédente de justeo.ch (bascule atomique du lien current, sans rechargement nginx).
#   scripts/rollback.sh            -> release précédente (celle remplacée par le dernier déploiement)
#   scripts/rollback.sh <buildId>  -> release donnée (voir « scripts/rollback.sh --list »)
#   scripts/rollback.sh --list     -> releases présentes sur le serveur (5 dernières gardées), courante, confirmée
# Le serveur ne bascule que si la release en ligne est toujours celle lue ici (sous verrou) et revérifie l'empreinte de
# la release remise. Une release noindex (page d'attente) est refusée, sauf ROLLBACK_NOINDEX_OK=1.
# Contrôle ensuite /health.json et les pages clés, puis confirme la release (référence de la surveillance).
# Environnement : voir scripts/deploy-common.sh.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
# shellcheck source=deploy-common.sh
source "$ROOT/scripts/deploy-common.sh"

if [[ "${1:-}" == "--list" ]]; then remote status; exit 0; fi
CUR=$(remote_state current)
TARGET="${1:-}"
if [[ -z "$TARGET" ]]; then
  TARGET=$(remote_state previous)
  [[ -n "$TARGET" ]] || { echo "aucune release précédente connue" >&2; exit 1; }
fi
[[ "$TARGET" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$ ]] || { echo "identifiant invalide : $TARGET" >&2; exit 1; }
[[ -n "$CUR" ]] || { echo "aucune release en ligne" >&2; exit 1; }

OPT=(); MODE=site
if [[ "${ROLLBACK_NOINDEX_OK:-}" == 1 ]]; then OPT=(--noindex-ok); [[ "$TARGET" == placeholder-* ]] && MODE=placeholder; fi
if ! remote_try rollback "$TARGET" "$CUR" "${OPT[@]}"; then
  [[ "$(remote_state current)" == "$TARGET" ]] || { echo "retour arrière refusé ou non fait" >&2; exit 1; }
fi
check_live "$TARGET" "$MODE"
# Réponse perdue : l'état est relu (sous verrou, après reprise du journal) avant de conclure (contre-revue Codex M10).
if ! remote_try commit "$TARGET"; then
  [[ "$(remote_state confirmed)" == "$TARGET" ]] || { echo "confirmation de $TARGET non enregistrée" >&2; exit 1; }
fi
echo "confirmed=$TARGET"
