#!/usr/bin/env python3
"""Test de bout en bout du formulaire de contact (revue Codex B1) : une demande de test clairement marquée est envoyée
au vrai formulaire Formspark avec Email = info@justeo.ch ; le script vérifie que Formspark l'accepte (HTTP 200) et que
la réponse automatique de Formspark (expéditeur autoresponder@formspark.io) arrive dans info@justeo.ch (rien n'est supprimé).
La notification de la demande, elle, part vers la boîte de notification choisie par Sam (hors de portée de ce jeton) :
son contenu se contrôle à la main (docs/deploy.md).

À lancer uniquement à la demande de Sam (chaque essai lui arrive) ; sans JUSTEO_RECEPTION_TEST_OK=1, le script refuse.

Usage (à la racine du dépôt) :
    JUSTEO_RECEPTION_TEST_OK=1 NEXT_PUBLIC_FORMSPARK_FORM_ID=<id> python3 scripts/test-formspark-reception.py
    python3 scripts/test-formspark-reception.py --id <id> [--delai 300]

Sortie 0 : envoi accepté et réponse automatique reçue en boîte de réception (jamais supprimée par le script).
Sortie 1 : envoi refusé, ou réponse automatique non reçue dans le délai.
Sortie 2 : réponse automatique classée en indésirables (à corriger : règle de filtrage).
Jeton Infomaniak : INFOMANIAK_API_TOKEN (environnement ou ~/.env), jamais affiché. Aucune donnée réelle n'est envoyée.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import uuid

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import infomaniak_mail as mail  # noqa: E402

AUTOREPONSE = "autoresponder@formspark.io"  # expéditeur relevé sur une réponse réelle (22.12.2026)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--id", default=os.environ.get("NEXT_PUBLIC_FORMSPARK_FORM_ID", ""), help="identifiant du formulaire Formspark")
    ap.add_argument("--delai", type=int, default=300, help="attente maximale de réception, en secondes")
    a = ap.parse_args()
    # Envoi RÉEL : Sam reçoit chaque demande. À lancer uniquement à sa demande (coordinateur, 22.12.2026).
    if os.environ.get("JUSTEO_RECEPTION_TEST_OK") != "1":
        print("Refusé : envoi réel au formulaire. À lancer uniquement à la demande de Sam, avec JUSTEO_RECEPTION_TEST_OK=1.", file=sys.stderr)
        return 1
    if not re.fullmatch(r"[A-Za-z0-9_-]{4,64}", a.id or "") or a.id == "test-local":
        print("Identifiant Formspark absent ou invalide (NEXT_PUBLIC_FORMSPARK_FORM_ID ou --id).", file=sys.stderr)
        return 1

    # Boîte vérifiée avant l'envoi : un jeton invalide ne doit pas laisser une demande de test orpheline.
    boite = mail.boite()
    dossiers = mail.dossiers(boite)
    inbox, spam = dossiers.get("INBOX"), dossiers.get("SPAM")
    if not inbox:
        print("Dossier de réception introuvable.", file=sys.stderr)
        return 1

    # Messages déjà présents relevés AVANT l'envoi : une notification arrivée aussitôt reste « nouvelle » et son corps
    # complet est lu (contre-revue Codex B1).
    deja: set[str] = {str(m["uid"]) for d in (inbox, spam) if d for m in mail.messages(boite, d, max_pages=2)}
    marque = f"justeo-e2e-{uuid.uuid4().hex[:12]}"
    # Mêmes noms et même ordre que le site (site/src/lib/contact-champs.ts).
    corps = {
        "Nom": f"TEST AUTOMATIQUE {marque}",
        "Société": "",
        "Tél": "",
        "Email": mail.BOITE,
        "Prestation": "comptabilite",
        "Message": f"TEST AUTOMATIQUE justeo — ne pas traiter — {marque}",
        "Langue": "fr",
        "Page": "/fr/contact/",
        "Consentement": "oui",
        "Version consentement": "test-automatique",
        "_email": {"subject": "Nouvelle demande - justeo.ch"},
    }
    req = urllib.request.Request(
        f"https://submit-form.com/{a.id}", method="POST", data=json.dumps(corps).encode(),
        headers={"Content-Type": "application/json", "Accept": "application/json", "Origin": "https://justeo.ch", "Referer": "https://justeo.ch/fr/contact/"},
    )
    try:
        envoye = time.time()
        with urllib.request.urlopen(req, timeout=30) as r:
            print(f"Envoi Formspark : HTTP {r.status} ({marque})")
            if r.status != 200:  # seul 200 vaut acceptation (contre-revue Codex B1)
                print("Envoi non accepté (code ≠ 200).", file=sys.stderr)
                return 1
    except urllib.error.HTTPError as e:
        print(f"Envoi Formspark refusé : HTTP {e.code}", file=sys.stderr)
        return 1

    fin = time.time() + a.delai
    t0 = time.time()

    def apres_envoi(m: dict) -> bool:
        # Date du message (à la seconde) au plus tôt à la seconde de l'envoi : aucune marge en arrière.
        try:
            return dt.datetime.fromisoformat(str(m.get("date", "")).replace("Z", "+00:00")).timestamp() >= int(envoye)
        except ValueError:
            return False

    def candidat(m: dict) -> bool:
        return (str(m["uid"]) not in deja and apres_envoi(m)
                and {str(x.get("email", "")).lower() for x in m.get("from") or [] if isinstance(x, dict)} == {AUTOREPONSE}
                and mail.BOITE in {str(x.get("email", "")).lower() for x in m.get("to") or [] if isinstance(x, dict)})

    # La réponse automatique ne reprend pas la marque (vérifié le 22.12.2026) : corrélation par l'expéditeur exact, le
    # destinataire info@justeo.ch et l'heure (après l'envoi). Unicité sur réception ET indésirables ensemble : plus d'une
    # candidate = ambiguïté, réussite constatée mais rien n'est supprimé (contre-revues Codex B1).
    while time.time() < fin:
        time.sleep(15)
        trouves = [(nom, m) for nom, dossier in (("réception", inbox), ("indésirables", spam)) if dossier
                   for m in mail.messages(boite, dossier, max_pages=2) if candidat(m)]
        if not trouves:
            continue
        nom = trouves[0][0]
        # Aucune suppression automatique : sans marque dans la réponse, une réponse étrangère ne peut être exclue
        # (contre-revue Codex n° 6). La réponse de test reste dans la boîte, à effacer à la main si on le souhaite.
        print(f"Réponse automatique reçue dans « {nom} » après {round(time.time() - t0)} s ({len(trouves)} candidate(s), rien supprimé)")
        return 0 if all(n == "réception" for n, _ in trouves) else 2
    print(f"Réponse automatique non reçue après {a.delai} s : vérifier dans Formspark la réponse automatique et le journal des envois.", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
