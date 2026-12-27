/* Petits écrans fictifs animés : accueil (bandeau) et pages de prestations (comptabilité, salaires, TVA, Odoo). Même moteur
   que la page espace client (./anime.tsx, mode « auto » : un écran déjà visible au chargement joue sa séquence une fois
   par CSS, voir anime.css). Le HTML rendu est l'état final. Textes dans ./maquettes-textes.ts ; seuls des faits réels du
   service y figurent (libellés de l'espace client pour les écrans qui le reproduisent). */
import type { Locale } from "@/lib/site";
import { hrefFor, type RouteId } from "@/lib/routes";
import { typo } from "@/lib/typo";
import { chf } from "@/lib/prix";
import { dateLongue, faitFr, resoudre } from "@/lib/jetons";
import { Anime, Curseur, Envoi } from "./anime";
import { MAQUETTES, PERIODE_TVA_FIN, TVA_DUE } from "./maquettes-textes";
import { fr } from "./fr";
import { en } from "./en";
import { de } from "./de";
import { es } from "./es";
import { pt } from "./pt";

const LIEN_ESPACE: Record<Locale, string> = { fr: fr.accueil.lien, en: en.accueil.lien, de: de.accueil.lien, es: es.accueil.lien, pt: pt.accueil.lien };
const FICTIF: Record<Locale, string> = { fr: fr.fictif, en: en.fictif, de: de.fictif, es: es.fictif, pt: pt.fictif };
/* Libellé de chargement du bouton d'envoi, repris de l'espace client. */
const ENVOI: Record<Locale, string> = { fr: fr.ecran.envoi, en: en.ecran.envoi, de: de.ecran.envoi, es: es.ecran.envoi, pt: pt.ecran.envoi };

/* Montant à deux décimales, milliers « ’ » (format unique du site, src/lib/typo.ts). */
const deux = (n: number) => `${chf(Math.trunc(n))}.${n.toFixed(2).split(".")[1]}`;
const signe = (n: number) => `${n < 0 ? "−" : "+"}${deux(Math.abs(n))}`;

export function ordinal(locale: Locale, texte: string) {
  if (locale !== "fr") return texte;
  return texte.split(/(?<=\d)(er|e)\b/g).map((part, i) => i % 2 ? <sup key={i}>{part}</sup> : part);
}

function Entete({ titre, sous, fictif }: { titre: React.ReactNode; sous?: string; fictif: string }) {
  return <div className="mh"><div><b>{titre}</b>{sous && <span className="s">{sous}</span>}</div><span className="fx">{fictif}</span></div>;
}

/* Accueil : état d'un dossier. Chaque pièce demandée passe de « À envoyer » à « Reçu », puis la déclaration fiscale passe « En cours ». */
export function MaquetteAccueil({ locale }: { locale: Locale }) {
  const x = MAQUETTES[locale].accueil, ty = (s: string) => typo(locale, s), n = x.lignes.length;
  return (
    <figure className="shot hero-shot">
      {/* Texte accessible conforme à ce qui est affiché : sur mobile, une seule pièce et la déclaration (globals.css,
          accueil mobile ; revue Codex rev21). La variante masquée par la mise en page sort de l'arbre d'accessibilité. */}
      <p className="vh"><span className="alt-large">{ty(x.alt)}</span><span className="alt-court">{ty(x.altCourt)}</span></p>
      <Anime auto className="ec14" etapes={[700, 1300, 1900, 2700]}>
        <div className="app" aria-hidden="true">
          <Entete titre={ty(x.titre)} sous={ty(x.sous)} fictif={FICTIF[locale]} />
          {x.lignes.map((l, i) => (
            <div className={i === 0 ? "mrow mrow--h" : "mrow mrow--h mrow--bureau"} key={l}>
              <span>{ty(l)}</span>
              <span className="sw"><span className="bdg" data-off={i + 1}>{x.attendu}</span><span className="bdg ok gl" data-on={i + 1}>✓ {x.recu}</span></span>
            </div>
          ))}
          <div className="mrow mrow--h mrow--fond">
            <b>{ty(x.comptes)}</b>
            <span className="sw"><span className="bdg" data-off={n + 1}>{x.avant}</span><span className="bdg gl" data-on={n + 1}>{x.apres}</span></span>
          </div>
        </div>
      </Anime>
      <figcaption><a href={hrefFor("espace-client", locale)}>{ty(x.lien)}</a></figcaption>
    </figure>
  );
}

function Compta({ locale }: { locale: Locale }) {
  const x = MAQUETTES[locale].compta, ty = (s: string) => typo(locale, s), f = x.fournisseur;
  return {
    alt: x.alt, legende: x.legende, plate: true,
    /* reçu → chez votre comptable → comptabilisé ; le relevé est lu, le pointeur l'envoie (chargement dans le bouton) et il
       est transmis ; puis le pointeur signale la période prête de la même manière. */
    etapes: [300, 600, 900, 1850, 2300, 3250, 3600],
    ecran: (
      <>
        <Entete titre={ordinal(locale, x.titre)} fictif={FICTIF[locale]} />
        <div className="card-sub">{x.fournisseurs}</div>
        <div className="mrow">
          <div className="ln"><span>{f.n}</span><span>{deux(f.m)}</span></div>
          <span className="s">{ty(f.s)}</span>
          <span className="sw sw--g">
            <span className="bdg" data-off="1">{x.recu}</span>
            <span data-on="1"><span className="bdg" data-off="2">{x.chez}</span></span>
            <span className="bdg ok gl" data-on="2">✓ {x.comptabilise}</span>
          </span>
        </div>
        <div className="card-sub">{x.releves}</div>
        <div className="mrow">
          <span>{x.releve}</span>
          <span className="s gl" data-on="3">{ty(x.lu)}</span>
          <Envoi g p c={3} label={x.envoyer} charge={ENVOI[locale]} resultat={<span className="bdg ok gl lg" data-on="5">✓ {ty(x.transmis)}</span>} />
        </div>
        <div className="card-sub">{x.pret}</div>
        <div className="mrow">
          <span>{ty(x.periode)}</span>
          <Envoi g c={5} label={ty(x.direPret)} charge={ENVOI[locale]} resultat={<span className="bdg ok gl lg" data-on="7">✓ {ty(x.merci)}</span>} />
        </div>
      </>
    ),
  };
}

function Salaires({ locale }: { locale: Locale }) {
  const x = MAQUETTES[locale].salaires, ty = (s: string) => typo(locale, s);
  return {
    alt: x.alt, legende: x.legende, plate: true,
    /* Employés posés un à un, le pointeur ouvre le dossier de la première, sa fiche du mois s'ajoute en tête. */
    etapes: [150, 300, 450, 600, 1600, 1950],
    ecran: (
      <>
        <Entete titre={ordinal(locale, x.titre)} sous={ty(x.desc)} fictif={FICTIF[locale]} />
        <table>
          <thead><tr><th>{x.colPers}</th><th className="s-hide">{x.colEntree}</th><th className="r">{x.colCanton}</th></tr></thead>
          <tbody>{x.pers.map((p, i) => (
            <tr key={p.n} className="gl" data-on={i + 1}>
              <td>{i === 0 ? <span className="sw sw--g" data-press="5"><b className="dl">{p.n}</b><Curseur on={4} off={6} /></span> : p.n}</td>
              <td className="s-hide">{ordinal(locale, ty(p.e))}</td>
              <td className="r">{p.c}</td>
            </tr>
          ))}</tbody>
        </table>
        <div className="card-sub">{x.fiches}</div>
        <table><tbody>{x.mois.map((m, i) => (
          <tr key={m} className={i === 0 ? "gl" : undefined} data-on={i === 0 ? 6 : undefined}><td>{m}</td><td className="r"><span className="dl">PDF</span></td></tr>
        ))}</tbody></table>
        <div className="card-sub">{x.congesT}</div>
        <div className="req"><div>{x.conges}</div><span className="bdg ok">{ty(x.congesV)}</span></div>
      </>
    ),
  };
}

function Tva({ locale }: { locale: Locale }) {
  const x = MAQUETTES[locale].tva, ty = (s: string) => typo(locale, s);
  /* Délai = fin de période + délai légal du fait tva.delai_decompte (art. 71 LTVA), en jours. */
  const jours = Number(faitFr("tva.delai_decompte")?.value);
  if (!Number.isInteger(jours) || jours <= 0) throw new Error("maquette TVA : fait tva.delai_decompte illisible");
  const fin = new Date(`${PERIODE_TVA_FIN}T00:00:00Z`);
  fin.setUTCDate(fin.getUTCDate() + jours);
  const delai = dateLongue(fin.toISOString().slice(0, 10), locale);
  const erreurs: string[] = [];
  const legende = resoudre(x.legende, locale, erreurs);
  if (erreurs.length) throw new Error(`maquette TVA (${locale}) : ${erreurs.join(", ")}`);
  return {
    alt: x.alt, legende, plate: true,
    /* Le délai se surligne, les étapes se posent l'une après l'autre, puis le décompte passe « déposé ». */
    etapes: [300, 700, 1200, 1700, 2200, 2700],
    ecran: (
      <>
        <Entete titre={ordinal(locale, x.titre)} fictif={FICTIF[locale]} />
        <div className="mrow mrow--h mrow--fond">
          <span>{x.delai} <mark data-tr="1">{ordinal(locale, delai)}</mark></span>
          <span className="sw"><span className="bdg" data-off="6">{x.enCours}</span><span className="bdg ok gl" data-on="6">✓ {x.depose}</span></span>
        </div>
        <table><tbody>{x.etapes.map((s, i) => (
          <tr key={s.n} className="gl" data-on={i + 2}>
            <td className="ck"><span className="bdg ok">✓</span></td>
            <td>{s.n}<span className="s">{ty(s.d.replace("{m}", `CHF ${deux(TVA_DUE)}`))}</span></td>
          </tr>
        ))}</tbody></table>
      </>
    ),
  };
}

function Odoo({ locale }: { locale: Locale }) {
  const x = MAQUETTES[locale].odoo, ty = (s: string) => typo(locale, s), n = x.lignes.length;
  return {
    alt: x.alt, legende: x.legende, plate: true,
    /* Chaque ligne du relevé trouve sa pièce, puis le compteur confirme. */
    etapes: [600, 1100, 1600, 2100, 2600],
    ecran: (
      <>
        <Entete titre={ordinal(locale, x.titre)} sous={x.sous.replace(/ · /g, "\u00a0· ").replace(/(?: de)? \d{4}$/, (m) => m.replace(/ /g, "\u00a0"))} fictif={FICTIF[locale]} />
        <table><tbody>{x.lignes.map((l, i) => (
          <tr key={l.n}>
            <td>{l.n}<span className="s">{l.d}<span className="gl" data-on={i + 1}> · {l.doc}</span></span></td>
            <td className="r">{signe(l.m)}<span className="s" style={{ marginTop: 4 }}><span className="sw">
              <span className="bdg" data-off={i + 1}>{x.aRapprocher}</span><span className="bdg ok gl" data-on={i + 1}>✓ {x.rapproche}</span>
            </span></span></td>
          </tr>
        ))}</tbody></table>
        <div className="mrow mrow--f"><span className="bdg ok gl" data-on={n + 1}>{ty(x.total)}</span></div>
      </>
    ),
  };
}

const ECRANS: Partial<Record<RouteId, (p: { locale: Locale }) => { alt: string; legende: string; plate: boolean; etapes: number[]; ecran: React.ReactNode }>> = {
  "service-comptabilite": Compta, "service-salaires": Salaires, "service-tva": Tva, "service-odoo": Odoo,
};

/* Écran d'une page de prestation (rien pour les autres prestations), rendu à deux places : en haut sur bureau, visible au
   chargement (mode auto) ; en bas sur mobile, entre les étapes et « À voir aussi », toujours sous le premier écran, donc
   armé puis joué à son entrée dans la vue, sans animation CSS pendant le chargement. Chaque copie ne lance son moteur qu'à
   la largeur où elle est affichée : la copie masquée par globals.css ne coûte ni observateur, ni minuterie, ni animation. */
const BUREAU = "(min-width: 1024px)";
export function MaquetteService({ id, locale, bas = false }: { id: RouteId; locale: Locale; bas?: boolean }) {
  const f = ECRANS[id];
  if (!f) return null;
  const m = f({ locale }), ty = (s: string) => typo(locale, s);
  return (
    <figure className={bas ? "shot svc-shot svc-shot--bas" : "shot svc-shot svc-shot--haut"}>
      <Anime auto={!bas} media={bas ? `not all and ${BUREAU}` : BUREAU} className={m.plate ? "plate ec14" : "ec14"} etapes={m.etapes}>
        <div className="app" role="img" aria-label={ty(m.alt)}>{m.ecran}</div>
      </Anime>
      {/* Légende puis lien vers la démonstration complète (revue du 23.12). */}
      <figcaption>{ty(m.legende)}<br /><a href={hrefFor("espace-client", locale)}>{ty(LIEN_ESPACE[locale])}</a></figcaption>
    </figure>
  );
}
