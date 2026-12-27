"""Accès minimal à la boîte info@justeo.ch par l'API Mail d'Infomaniak (lecture, suppression).

Jeton : variable INFOMANIAK_API_TOKEN, sinon ligne INFOMANIAK_API_TOKEN=… de ~/.env. Le jeton n'est jamais affiché.
Utilisé par scripts/test-formspark-reception.py (réception d'une demande de test) et scripts/purge-demandes.py
(conservation de douze mois). Aucune donnée de message n'est écrite sur disque.
"""
from __future__ import annotations

import json
import os
import pathlib
import urllib.error
import urllib.request

API = "https://mail.infomaniak.com/api"
BOITE = "info@justeo.ch"


def jeton() -> str:
    t = os.environ.get("INFOMANIAK_API_TOKEN", "").strip()
    if not t:
        env = pathlib.Path.home() / ".env"
        if env.is_file():
            for ligne in env.read_text(encoding="utf-8").splitlines():
                if ligne.startswith("INFOMANIAK_API_TOKEN="):
                    t = ligne.split("=", 1)[1].strip().strip('"').strip("'")
    if not t:
        raise SystemExit("INFOMANIAK_API_TOKEN absent (variable d'environnement ou ~/.env)")
    return t


def appel(methode: str, chemin: str, corps: dict | None = None) -> dict:
    req = urllib.request.Request(
        API + chemin,
        method=methode,
        data=None if corps is None else json.dumps(corps).encode(),
        headers={"Authorization": f"Bearer {jeton()}", "Content-Type": "application/json", "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raise SystemExit(f"API Mail Infomaniak : HTTP {e.code} sur {methode} {chemin.split('?')[0]}") from None


def boite() -> str:
    """uuid de la boîte info@justeo.ch parmi les boîtes liées au compte."""
    for b in appel("GET", "/mailbox").get("data", []):
        if str(b.get("email", "")).lower() == BOITE or f"{b.get('mailbox', '')}@{b.get('mail_hosting', {}).get('name', '') if isinstance(b.get('mail_hosting'), dict) else ''}".lower() == BOITE:
            return str(b["uuid"])
    # Correspondance exacte seulement (contre-revue Codex M6) : jamais une sous-chaîne du contenu de la boîte.
    raise SystemExit(f"boîte {BOITE} introuvable avec ce jeton")


def dossiers(uuid: str) -> dict[str, str]:
    """Rôle ou nom (INBOX, SPAM, TRASH, ARCHIVES…) → identifiant du dossier."""
    r: dict[str, str] = {}

    def parcourir(liste: list) -> None:
        for d in liste:
            for cle in (d.get("role"), d.get("path"), d.get("name")):
                if cle:
                    r.setdefault(str(cle).upper(), str(d["id"]))
            parcourir(d.get("children") or [])

    parcourir(appel("GET", f"/mail/{uuid}/folder").get("data", []))
    return r


def fils(uuid: str, dossier: str, max_pages: int = 50, regroupe: bool = False) -> list[list[dict]]:
    """Fils d'un dossier (regroupe=True : conversations, messages d'autres dossiers compris)."""
    out: list[list[dict]] = []
    for page in range(max_pages):
        d = appel("GET", f"/mail/{uuid}/folder/{dossier}/message?offset={page * 50}&thread={'on' if regroupe else 'off'}").get("data", {})
        lot = d.get("threads") or []
        out.extend([f.get("messages") or [f] for f in lot])
        if len(lot) < 50:
            break
    return out


def messages(uuid: str, dossier: str, max_pages: int = 50) -> list[dict]:
    """Messages d'un dossier (fils dépliés) : uid, sujet, date, aperçu, expéditeur."""
    return [m for f in fils(uuid, dossier, max_pages) for m in f]


def supprimer(uuid: str, uids: list[str]) -> None:
    if uids:
        appel("POST", f"/mail/{uuid}/message/delete", {"uids": uids})
