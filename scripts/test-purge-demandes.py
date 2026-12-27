#!/usr/bin/env python3
"""Tests hors ligne de la sélection de scripts/purge-demandes.py (boîte fictive, aucun accès réseau).
Cas reproduits par la contre-revue Codex M6 : expéditeur voisin, notification ancienne dans une conversation récente,
date illisible, conversation marquée. Lancé en CI : python3 scripts/test-purge-demandes.py"""
import datetime as dt
import importlib.util
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
spec = importlib.util.spec_from_file_location("purge", os.path.join(ICI, "purge-demandes.py"))
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)

LIM = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc)
FS = [{"email": "notifications@formspark.io", "name": "Formspark Notifications"}]
AUTRE = [{"email": "client@exemple.ch", "name": "Client"}]
VIEUX, RECENT = "2025-06-01T10:00:00+0200", "2026-06-01T10:00:00+0200"


def m(uid, frm, date, flagged=False):
    return {"uid": uid, "from": frm, "date": date, "flagged": flagged}


cas = [
    ("demande ancienne sans suite", [m("1", FS, VIEUX), m("2", AUTRE, VIEUX)], "supprimer"),
    ("expéditeur voisin NotFormspark", [m("3", [{"email": "notformspark@exemple.ch", "name": "NotFormspark"}], VIEUX)], "hors"),
    ("sous-domaine trompeur", [m("4", [{"email": "notifications@formspark.io.exemple.ch", "name": "x"}], VIEUX)], "hors"),
    ("ancienne notification, conversation récente", [m("5", FS, VIEUX), m("6", AUTRE, RECENT)], "garder"),
    ("date illisible", [m("7", FS, VIEUX), m("8", AUTRE, "hier")], "garder"),
    ("date sans fuseau", [m("9", FS, "2025-06-01T10:00:00")], "garder"),
    ("demande devenue mandat (étoile)", [m("10", FS, VIEUX), m("11", AUTRE, VIEUX, flagged=True)], "garder"),
    ("demande récente", [m("12", FS, RECENT)], "garder"),
]
ko = 0
# Deux fils recouvrants (même notification vue depuis deux dossiers) dont l'un porte un échange récent marqué : la
# conversation réunie est conservée.
sup, conv, gard = p.selectionner([[m("20", FS, VIEUX), m("21", AUTRE, VIEUX)], [m("21", AUTRE, VIEUX), m("22", AUTRE, RECENT, flagged=True)]], LIM)
if sup or conv != 1 or gard != 1:
    print(f"ÉCHEC : fils recouvrants → supprimés {sup}, conversations {conv}", file=sys.stderr)
    ko = 1
sup, conv, gard = p.selectionner([[m("30", FS, VIEUX)], [m("30", FS, VIEUX), m("31", AUTRE, VIEUX)]], LIM)
if sorted(sup) != ["30", "31"] or conv != 1:
    print(f"ÉCHEC : fils recouvrants anciens → {sup}", file=sys.stderr)
    ko = 1
# Même UID dans deux fils, étoile sur une seule copie (ordre quelconque) : conservée.
for ordre in (0, 1):
    fils = [[m("40", FS, VIEUX), m("41", AUTRE, VIEUX, flagged=True)], [m("41", AUTRE, VIEUX), m("40", FS, VIEUX)]]
    sup, conv, gard = p.selectionner(fils if ordre == 0 else fils[::-1], LIM)
    if sup or gard != 1:
        print(f"ÉCHEC : étoile écrasée par un doublon (ordre {ordre}) → {sup}", file=sys.stderr)
        ko = 1
# Même UID, deux dates lisibles contradictoires (une vieille, une récente) : la récente prime, dans les deux ordres.
for ordre in (0, 1):
    fils = [[m("50", FS, VIEUX)], [m("50", FS, RECENT)]]
    sup, conv, gard = p.selectionner(fils if ordre == 0 else fils[::-1], LIM)
    if sup:
        print(f"ÉCHEC : date récente ignorée (ordre {ordre}) → {sup}", file=sys.stderr)
        ko = 1
for nom, fil, attendu in cas:
    r = p.decision(fil, LIM)
    if r != attendu:
        print(f"ÉCHEC : {nom} → {r}, attendu {attendu}", file=sys.stderr)
        ko = 1
if not ko:
    print(f"OK purge-demandes ({len(cas) + 6} cas)")
sys.exit(ko)
