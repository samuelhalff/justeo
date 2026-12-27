#!/usr/bin/env python3
"""Conservation des demandes sans suite (fait politique.conservation_demandes : douze mois après le dernier échange,
boîte info@justeo.ch comprise ; revue Codex M6).

Repère, dans tous les dossiers de info@justeo.ch (brouillons exclus), les conversations qui contiennent une
notification de notifications@formspark.io (adresse exacte) ; si le dernier message de la conversation date de plus de
onze mois (lancée chaque mois, la purge tient les douze mois), toute la conversation est supprimée, puis la corbeille
est vidée selon la même règle. Conservées dans le doute : date illisible, ou message marqué d'une étoile (demande
devenue mandat : conservée selon les règles du mandat). Par défaut : simulation, rien n'est supprimé.
Sauvegardes : les copies de sauvegarde d'Infomaniak expirent selon leur propre cycle (docs/deploy.md).

Usage :  python3 scripts/purge-demandes.py            # simulation : nombre de conversations concernées
         python3 scripts/purge-demandes.py --apply    # suppression effective
Sortie : uniquement des nombres et des dates, jamais un nom, une adresse ni un sujet.
Les demandes conservées dans Formspark sont purgées à part, dans le tableau de bord Formspark (rappel mensuel :
.github/workflows/rappel-purge.yml).
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import infomaniak_mail as mail  # noqa: E402

EXCLUS = {"DRAFT", "DRAFTS"}
# Expéditeur exact des notifications Formspark (relevé sur une notification réelle le 22.12.2026) : jamais une sous-chaîne.
EXPEDITEURS = {"notifications@formspark.io"}


def date(m: dict) -> dt.datetime | None:
    try:
        d = dt.datetime.fromisoformat(str(m.get("date", "")).replace("Z", "+00:00"))
        return d if d.tzinfo else None
    except ValueError:
        return None


def adresses(v: object) -> set[str]:
    """Adresses e-mail d'un champ expéditeur (liste de {email, name} ou chaîne)."""
    if isinstance(v, list):
        return {str(x.get("email", "")).strip().lower() for x in v if isinstance(x, dict)}
    if isinstance(v, dict):
        return {str(v.get("email", "")).strip().lower()}
    return {str(v or "").strip().lower()}


def formspark(m: dict) -> bool:
    return bool(adresses(m.get("from")) & EXPEDITEURS)


def decision(fil: list[dict], limite: dt.datetime) -> str:
    """« hors » (pas une demande), « garder » ou « supprimer », pour une conversation ENTIÈRE.
    Doute → garder : date illisible, message marqué (étoile = demande devenue mandat, à conserver selon les règles du
    mandat et non de cette purge), dernier échange dans le délai."""
    if not any(formspark(m) for m in fil):
        return "hors"
    dates = [date(m) for m in fil]
    if not dates or any(d is None for d in dates):
        return "garder"
    if any(m.get("flagged") for m in fil):
        return "garder"
    return "supprimer" if max(d for d in dates if d) < limite else "garder"


def composantes(fils: list[list[dict]]) -> list[list[dict]]:
    """Fils qui partagent un message (même uid, vus depuis plusieurs dossiers) réunis en une seule conversation : la
    décision porte sur l'ensemble (contre-revue Codex M6 : un fil recouvrant ne doit jamais être ignoré)."""
    parent = list(range(len(fils)))

    def racine(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    vu: dict[str, int] = {}
    for i, f in enumerate(fils):
        for m in f:
            u = str(m.get("uid") or "")
            if not u:
                continue
            if u in vu:
                parent[racine(i)] = racine(vu[u])
            else:
                vu[u] = i
    groupes: dict[int, dict[str, dict]] = {}
    sans_uid: dict[int, list[dict]] = {}
    for i, f in enumerate(fils):
        g = groupes.setdefault(racine(i), {})
        for m in f:
            u = str(m.get("uid") or "")
            if u:
                # Même message vu plusieurs fois : une étoile ou une date illisible vue une fois compte (doute = garder).
                prec = g.get(u)
                # Deux dates lisibles différentes : la plus récente (conserve plus longtemps), quel que soit l'ordre.
                if prec is None:
                    d_garde = m.get("date")
                elif date(prec) is None or date(m) is None:
                    d_garde = prec.get("date") if date(prec) is None else m.get("date")
                else:
                    d_garde = max((prec, m), key=lambda x: date(x)).get("date")
                g[u] = {**m, "flagged": bool(m.get("flagged") or (prec or {}).get("flagged")), "date": d_garde}
            else:
                sans_uid.setdefault(racine(i), []).append(m)
    return [list(g.values()) + sans_uid.get(r, []) for r, g in groupes.items()]


def selectionner(fils: list[list[dict]], limite: dt.datetime) -> tuple[list[str], int, int]:
    uids_sup: list[str] = []
    conversations = gardees = 0
    for conv in composantes(fils):
        r = decision(conv, limite)
        if r == "hors":
            continue
        conversations += 1
        if r == "supprimer" and all(m.get("uid") for m in conv):
            uids_sup.extend(str(m["uid"]) for m in conv)
        else:
            gardees += 1
    return uids_sup, conversations, gardees


def selection(boite: str, dossiers: set[str], limite: dt.datetime) -> tuple[list[str], int, int]:
    return selectionner([f for d in sorted(dossiers) for f in mail.fils(boite, d, regroupe=True)], limite)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--apply", action="store_true", help="supprimer effectivement (sinon simulation)")
    # 11 mois par défaut : lancée chaque mois (rappel), la purge garantit qu'aucune demande ne dépasse douze mois.
    ap.add_argument("--mois", type=int, default=11, help="délai après le dernier échange (mois, défaut 11)")
    a = ap.parse_args()
    if not 1 <= a.mois <= 12:
        print("--mois doit être entre 1 et 12.", file=sys.stderr)
        return 1
    limite = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=round(a.mois * 365.25 / 12))
    boite = mail.boite()
    dossiers = mail.dossiers(boite)
    brouillons = {v for k, v in dossiers.items() if k in EXCLUS}
    # Corbeille comprise dès la simulation : une conversation se juge en entier, où que soient ses messages.
    ids = {v for v in dossiers.values() if v not in brouillons}
    a_supprimer, conversations, gardees = selection(boite, ids, limite)
    print(f"Demandes (conversations avec notification Formspark) : {conversations} ; conservées : {gardees} ; "
          f"à supprimer (dernier échange avant le {limite.date().isoformat()}) : {conversations - gardees} ({len(a_supprimer)} messages)")
    if not a.apply:
        print("Simulation : rien n'a été supprimé (--apply pour supprimer).")
        return 0
    for i in range(0, len(a_supprimer), 100):
        mail.supprimer(boite, a_supprimer[i:i + 100])
    # Pas de seconde passe : les copies que la suppression aurait placées en corbeille sont jugées au passage suivant, avec
    # la même règle et la corbeille comprise (contre-revue Codex n° 5 : aucune sélection recalculée hors simulation).
    print(f"Supprimé : {len(a_supprimer)} messages.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
