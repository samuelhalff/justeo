#!/bin/bash
# Installe (ou réinstalle) la chaîne de déploiement de justeo.ch sur le serveur. Idempotent.
# Depuis un poste d'administration (ADMIN = compte@hôte, KEY = clé SSH) :
#   S="ssh -i $KEY $ADMIN"
#   scp -i $KEY infra/server/{justeo-deploy-entry,justeo-release,justeo-manifest,justeo-nginx-install,justeo-deploy.sudoers,install-deploy.sh} $ADMIN:/tmp/justeo-install/
#   $S 'sudo bash /tmp/justeo-install/install-deploy.sh /tmp/justeo-install'
# Ce que fait le script (rien hors de justeo) :
#   1. sauvegarde datée des programmes en place (/usr/local/sbin/justeo-*.bak-<date>) ;
#   2. compte système justeo-publish (sans shell), traversée ACL --x sur /etc/episto (comme justeo-deploy) ;
#   3. programmes root:root 755, sudoers contrôlé par visudo -c avant installation (440) ;
#   4. arborescence : www/justeo, releases/, manifests/, état → justeo-publish ; incoming/ → justeo-deploy ;
#      empreinte enregistrée pour chaque release déjà présente ;
#   5. autocontrôle : « status » par la commande forcée, release en ligne inchangée. En cas d'échec, programmes et
#      sudoers précédents remis, propriétaires d'origine rétablis.
set -euo pipefail
SRC="${1:?répertoire des fichiers}"
B=/etc/episto/proxy-extra/www/justeo
STAMP=$(date -u +%Y%m%dT%H%M%S)
BIN=(justeo-deploy-entry justeo-release justeo-manifest justeo-nginx-install)
for f in "${BIN[@]}" justeo-deploy.sudoers; do [[ -s "$SRC/$f" ]] || { echo "$SRC/$f absent" >&2; exit 1; }; done
bash -n "$SRC/justeo-deploy-entry"; bash -n "$SRC/justeo-release"; bash -n "$SRC/justeo-nginx-install"; python3 -m py_compile "$SRC/justeo-manifest"
visudo -cf "$SRC/justeo-deploy.sudoers"

exec 8>/run/lock/justeo-install.lock; flock -w 60 8
# Pas d'installation pendant un déploiement : on prend le verrou des déploiements.
exec 9>>"$B/.lock"; flock -w 120 9 || { echo "déploiement en cours" >&2; exit 1; }

CUR_BEFORE=$(readlink "$B/current")
OWN_BEFORE=$(stat -c %U "$B")
for f in "${BIN[@]}"; do [[ -e /usr/local/sbin/$f ]] && cp -p "/usr/local/sbin/$f" "/usr/local/sbin/$f.bak-$STAMP"; done
[[ -e /etc/sudoers.d/justeo-deploy ]] && cp -p /etc/sudoers.d/justeo-deploy "/root/justeo-deploy.sudoers.bak-$STAMP"

restore() {
  echo "ÉCHEC : retour à l'état précédent" >&2
  for f in "${BIN[@]}"; do
    if [[ -e "/usr/local/sbin/$f.bak-$STAMP" ]]; then cp -p "/usr/local/sbin/$f.bak-$STAMP" "/usr/local/sbin/$f"; else rm -f "/usr/local/sbin/$f"; fi
  done
  if [[ -e "/root/justeo-deploy.sudoers.bak-$STAMP" ]]; then cp -p "/root/justeo-deploy.sudoers.bak-$STAMP" /etc/sudoers.d/justeo-deploy; else rm -f /etc/sudoers.d/justeo-deploy; fi
  [[ "$OWN_BEFORE" == justeo-deploy ]] && chown -R justeo-deploy:justeo-deploy "$B"
}
trap restore ERR

id justeo-publish >/dev/null 2>&1 || useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin justeo-publish
setfacl -m u:justeo-publish:--x /etc/episto

for f in "${BIN[@]}"; do install -m 755 -o root -g root "$SRC/$f" "/usr/local/sbin/$f.new"; mv -f "/usr/local/sbin/$f.new" "/usr/local/sbin/$f"; done
install -m 440 -o root -g root "$SRC/justeo-deploy.sudoers" /etc/sudoers.d/justeo-deploy.new
mv -f /etc/sudoers.d/justeo-deploy.new /etc/sudoers.d/justeo-deploy
visudo -c >/dev/null

# Propriétaires : tout à justeo-publish, sauf incoming/ (seul endroit où la clé écrit).
mkdir -p "$B/releases" "$B/manifests" "$B/incoming"
chown -R justeo-publish:justeo-publish "$B"
chown -h justeo-publish:justeo-publish "$B/current"
chown -R justeo-deploy:justeo-deploy "$B/incoming"
chmod 755 "$B" "$B/releases" "$B/manifests" "$B/incoming"
chmod -R go-w "$B/releases"
for d in "$B"/releases/*/; do
  [[ -d "$d" ]] || continue
  id=$(basename "$d")
  [[ -s "$B/manifests/$id" ]] && continue
  m=$(sudo -u justeo-publish /usr/local/sbin/justeo-manifest "$d" | sed -n 's/^manifest=\([0-9a-f]*\) .*/\1/p')
  [[ -n "$m" ]]
  printf '%s\n' "$m" > "$B/manifests/$id"; chown justeo-publish:justeo-publish "$B/manifests/$id"
done
flock -u 9

# Autocontrôle par le chemin réel de la clé (commande forcée → sudo → justeo-release).
OUT=$(sudo -u justeo-deploy env SSH_ORIGINAL_COMMAND=status /usr/local/sbin/justeo-deploy-entry)
echo "$OUT"
grep -qx "current=${CUR_BEFORE#releases/}" <<<"$OUT"
[[ "$(readlink "$B/current")" == "$CUR_BEFORE" ]]
# La clé ne peut plus écrire dans les releases.
if sudo -u justeo-deploy test -w "$B/releases" || sudo -u justeo-deploy test -w "$B"; then false; fi
trap - ERR
echo "installé (sauvegardes .bak-$STAMP)"
