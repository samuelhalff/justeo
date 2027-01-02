"use client";
/* Champ de recherche d'un long tableau de données (taux de la dette fiscale nette par branche). Placé par
   {{graphique:filtre-tableau}} juste avant le tableau : il masque les lignes du premier tableau qui le suit dont le texte
   ne contient pas la saisie (sans tenir compte de la casse ni des accents). Le tableau complet est dans le HTML servi :
   sans JavaScript, toutes les lignes restent affichées et le champ n'apparaît pas. */
import { useEffect, useId, useRef, useState } from "react";

const plat = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function FiltreTableau({ label, compte }: { label: string; compte: string }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [pret, setPret] = useState(false);
  const [q, setQ] = useState("");
  const [n, setN] = useState<number | null>(null);
  useEffect(() => setPret(true), []);
  useEffect(() => {
    let table: HTMLTableElement | null = null;
    for (let el = ref.current?.nextElementSibling ?? null; el && !table; el = el.nextElementSibling) table = el.matches("table") ? (el as HTMLTableElement) : el.querySelector("table");
    if (!table) return;
    const besoin = plat(q.trim());
    let vus = 0;
    for (const tr of table.querySelectorAll<HTMLTableRowElement>("tbody tr")) {
      const ok = !besoin || plat(tr.textContent ?? "").includes(besoin);
      tr.hidden = !ok;
      if (ok) vus++;
    }
    setN(besoin ? vus : null);
  }, [q]);
  return (
    <div className="field filtre-tableau" ref={ref} hidden={!pret}>
      <label htmlFor={id}>{label}</label>
      <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      <p className="hint" role="status">{n === null ? "" : compte.replace("{n}", String(n))}</p>
    </div>
  );
}
