import type { Locale } from "@/lib/site";
import { typo } from "@/lib/typo";

type FaitSource = { ref: string; source: string; checked: string };

/* Sources officielles d'un outil, repliées comme celles des guides : « Sources officielles (n) · vérifié le … ».
   Une ligne par texte ou par page (URL sans ancre : les articles d'un même acte sont réunis), références dédoublonnées
   (revue Fable n° 8). Les précisions propres à un seul taux (« masse salariale … ») et les variantes « réf., précision »
   d'une référence déjà citée ne sont pas répétées. Les références légales sont rédigées en français (langue des textes
   cités). Date : la plus ancienne vérification. */
const PRECISION = /^masse salariale /;

export function Sources({ faits, locale, titre, verifieLe }: { faits: FaitSource[]; locale: Locale; titre: string; verifieLe: string }) {
  const parTexte = new Map<string, { url: string; refs: string[] }>();
  let checked = "";
  for (const f of faits) {
    const cle = f.source.replace(/#.*$/, "");
    const e = parTexte.get(cle) ?? { url: f.source, refs: [] };
    for (const r of f.ref.split(" ; ").map((x) => x.trim()).filter(Boolean)) if (!PRECISION.test(r) && !e.refs.includes(r)) e.refs.push(r);
    parTexte.set(cle, e);
    if (!checked || f.checked < checked) checked = f.checked;
  }
  /* « art. 8 LAF (rsGE J 5 10), montant indexé » et « art. 8 LAF (rsGE J 5 10) » : une seule mention, la plus courte. */
  const lignes = [...parTexte.values()].map((e) => ({ url: e.url, refs: e.refs.filter((r) => !e.refs.some((x) => x !== r && r.startsWith(`${x},`))) }));
  const date = (d: string) => new Intl.DateTimeFormat(`${locale}-CH`, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  return (
    <details className="outil-sources">
      <summary>{titre} ({lignes.length}){checked && <> · {verifieLe.replace("{date}", date(checked))}</>}</summary>
      <ul>
        {lignes.map((l) => (
          <li key={l.url}>
            <a href={l.url} rel="noopener" lang="fr">{typo("fr", l.refs.join(" ; "))}</a>{" "}
            <span className="outil-source-host">({new URL(l.url).hostname.replace(/^www\./, "")})</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
