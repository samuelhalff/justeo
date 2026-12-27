/* Espace client : écrans reconstitués en HTML/CSS (aucune image), données fictives, animés par ./anime.tsx (le HTML rendu
   est l'état final ; data-on/data-off/data-press/data-tr décrivent la séquence, voir anime.css).
   Corps de la page (EspaceClientPage) ; l'accueil et les prestations ont leurs petits écrans (./maquettes.tsx). Textes par langue dans ./<langue>.ts. */
import type { Locale } from "@/lib/site";
import { typo } from "@/lib/typo";
import { getT } from "@/lib/i18n";
import { hrefFor } from "@/lib/routes";
import { serviceName, tarifLabel } from "@/components/site/labels";
import { montant, TVA } from "@/lib/tarifs";
import { chf } from "@/lib/prix";
import type { TextesEspaceClient } from "./types";
import { ordinal } from "./maquettes";
import { Anime, Envoi } from "./anime";
import { fr } from "./fr";
import { en } from "./en";
import { de } from "./de";
import { es } from "./es";
import { pt } from "./pt";

const TEXTES: Record<Locale, TextesEspaceClient> = { fr, en, de, es, pt };
const SOCIETE = "Atelier Rhône Sàrl";

function textes(locale: Locale) { return TEXTES[locale]; }

function Barre({ x }: { x: TextesEspaceClient }) {
  return <div className="app-bar"><span className="mk" aria-hidden="true">AR</span><span className="co">{SOCIETE}</span><span className="fx">{x.fictif}</span></div>;
}

/* Factures fictives au 15 janvier 2027, conformes à la grille publiée (notation du 25.12) : seules des lignes de
   tarifs.json, sous leur libellé de la grille, facturées au rythme des conditions générales (forfaits mensuels chaque
   mois, forfaits annuels une fois par an, prestation unique à son exécution). Comptes annuels compris dans le forfait
   comptable, donc jamais facturés à part. Montants TVA au taux normal comprise, arrondis à 5 centimes. */
const ttc = (ht: number) => Math.round(ht * (1 + TVA.taux_normal / 100) * (100 / TVA.arrondi_centimes)) / (100 / TVA.arrondi_centimes);
const deux = (n: number) => `${chf(Math.trunc(n))}.${n.toFixed(2).split(".")[1]}`;
/* Salaires de décembre : deux salariés, la troisième personne de l'écran de paie étant entrée le 4 janvier 2027. */
const SALARIES_DECEMBRE = 2;
function factures(locale: Locale, e: TextesEspaceClient["ecran"]) {
  const lb = (id: string) => tarifLabel(locale, id).label;
  return [
    { n: `2027-012 · ${lb("salaires.entree")}, ${e.moisEntree}`, s: e.echeance, m: ttc(montant("salaires.entree")), ouverte: true },
    { n: `2027-011 · ${lb("salaires.par_collaborateur")}, ${e.mois}`, s: `${e.salaries} · ${e.echeance}`, m: ttc(SALARIES_DECEMBRE * montant("salaires.par_collaborateur")), ouverte: true },
    { n: `2027-010 · ${lb("comptabilite.suivi_simple")}, ${e.mois}`, s: e.echeance, m: ttc(montant("comptabilite.suivi_simple")), ouverte: true },
    { n: `2026-198 · ${lb("tva.decomptes")} ${e.annee}`, m: ttc(montant("tva.decomptes")), ouverte: false },
  ];
}
const solde = (locale: Locale) => deux(factures(locale, textes(locale).ecran).filter((f) => f.ouverte).reduce((a, f) => a + f.m, 0));

function Kpi({ x, rq, locale }: { x: TextesEspaceClient; rq: number; locale: Locale }) {
  return <div className="kpi"><div><span>{x.ecran.soldeOuvert}</span><b>CHF{"\u00a0"}{solde(locale)}</b></div><div><span className="bdg ok" data-on={rq}>{x.ecran.aJour}</span></div></div>;
}
/* Réponse à une pièce demandée (Envoi) : le pointeur arrive (étape c), appuie (c + 1 : chargement dans le bouton), le
   fichier déposé prend la place du bouton (c + 2) et la demande se barre (data-fade sur son libellé). */
function Fournir({ e, c, p, g }: { e: TextesEspaceClient["ecran"]; c: number; p?: boolean; g?: boolean }) {
  return <Envoi c={c} p={p} g={g} label={e.fournir} charge={e.envoi} resultat={<span className="bdg ok gl" data-on={c + 2}>✓ {e.fichierReleve}</span>} />;
}
function CarteH({ b, s, action }: { b: string; s: string; action?: string }) {
  return <div className="card-h"><div><b>{b}</b><span>{s}</span></div>{action && <span className="abtn">{action}</span>}</div>;
}

export function EspaceClientSommaire({ locale }: { locale: Locale }) {
  const x = textes(locale), ids = ["factures", "documents", "impots", "pieces", "employes"];
  return (
    <aside className="c-9-12 side" aria-label={x.sommaire}>
      <b>{x.sommaire}</b>
      <ul className="index-list">{x.page.toc.map((l, i) => <li key={ids[i]}><a href={`#${ids[i]}`}>{l}</a></li>)}</ul>
    </aside>
  );
}

function Rangee({ id, rev, bloc, locale, etapes, children }: { id: string; rev?: boolean; bloc: TextesEspaceClient["page"]["factures"]; locale: Locale; etapes: number[]; children: React.ReactNode }) {
  const ty = (s: string) => typo(locale, s), x = textes(locale);
  return (
    <article className={rev ? "feat feat--rev" : "feat"} id={id}>
      <div>
        <h2>{ty(bloc.h2)}</h2>
        <p>{ty(bloc.p)}</p>
        <ul className="does">{bloc.does.map((d) => <li key={d}>{ty(d)}</li>)}</ul>
      </div>
      <figure className="shot">
        <Anime className="plate" etapes={etapes}>
          <div className="app" role="img" aria-label={ty(bloc.alt)}>
            <Barre x={x} />
            <div className="app-body">{children}</div>
          </div>
        </Anime>
        <figcaption>{ty(bloc.legende)}</figcaption>
      </figure>
    </article>
  );
}

export function EspaceClientPage({ locale, cta }: { locale: Locale; cta: React.ReactNode }) {
  const t = getT(locale);
  const x = textes(locale), e = x.ecran, p = x.page, ty = (s: string) => typo(locale, s);
  const ok = (b: boolean) => (b ? "bdg ok" : "bdg");
  return (
    <>
      <section className="sec">
        <div className="wrap">
          {/* Les factures apparaissent avant le statut du compte. */}
          <Rangee id="factures" bloc={{ ...p.factures, alt: p.factures.alt.replace("{solde}", solde(locale)) }} locale={locale} etapes={[150, 300, 450, 600, 1300]}>
            <div className="app-top"><span className="role">{e.role}</span><b>{SOCIETE}</b><span className="d s-hide">{ty(e.roleD)}</span></div>
            <Kpi x={x} rq={5} locale={locale} />
            <div className="card">
              <CarteH b={e.factures} s={ty(e.facturesD)} />
              <table>
                <thead><tr><th>{e.colFacture}</th><th className="r s-hide">{e.colTotal}</th><th className="r">{e.colOuvert}</th><th className="r s-hide">{e.colDocument}</th></tr></thead>
                <tbody>
                  {factures(locale, e).map((f, i) => (
                    <tr key={f.n} className="gl" data-on={i + 1}>
                      <td>{ty(f.n)}{f.s && <span className="s">{ty(f.s)}</span>}</td>
                      <td className="r s-hide">{deux(f.m)}</td>
                      <td className="r">{f.ouverte ? deux(f.m) : <span className="bdg ok">{e.payee}</span>}</td>
                      <td className="r s-hide"><span className="dl">PDF</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Rangee>

          {/* La première pièce demandée reçoit son fichier, qui s'ajoute en tête des documents échangés. */}
          <Rangee id="documents" rev bloc={p.documents} locale={locale} etapes={[300, 1350, 2150]}>
            <div className="card">
              <CarteH b={e.documents} s={ty(e.documentsD)} action={e.envoyerDoc} />
              <div className="card-sub">{e.manque}</div>
              <div className="req"><div data-fade="3">{e.r1}<span className="s">{e.r1s}</span></div><Fournir e={e} c={1} p /></div>
              <div className="req"><div>{e.r2}<span className="s">{e.r2s}</span></div><span className="abtn">{e.fournir}</span></div>
              <table>
                <thead><tr><th>{e.colDoc}</th><th>{e.colEnvoye}</th><th className="r s-hide">{e.colTaille}</th></tr></thead>
                <tbody>
                  <tr className="gl" data-on="3"><td>{e.fichierReleve}<span className="s">{e.docNouveau.d}</span></td><td><span className="bdg">{e.duClient}</span></td><td className="r s-hide">{e.docNouveau.t}</td></tr>
                  {e.docs.map((d) => (
                  <tr key={d.n}><td>{ordinal(locale, d.n)}<span className="s">{d.d}</span></td><td><span className={ok(d.de === "fiduciaire")}>{d.de === "client" ? e.duClient : e.deFid}</span></td><td className="r s-hide">{d.t}</td></tr>
                ))}
                </tbody>
              </table>
            </div>
          </Rangee>

          {/* Le délai se surligne, puis la première déclaration passe de « pas encore commencée » à « en cours ». */}
          <Rangee id="impots" bloc={p.impots} locale={locale} etapes={[350, 1600]}>
            <div className="card">
              <CarteH b={e.impots} s={ty(e.impotsD)} />
              <table>
                <thead><tr><th>{e.colDecl}</th><th className="s-hide">{e.colEtat}</th><th className="r">{e.colDelai}</th></tr></thead>
                <tbody>{e.decl.map((d, i) => {
                  const etat = i === 0
                    ? <span className="sw sw--g"><span className={ok(d.ok)} data-off="2">{d.etat}</span><span className="bdg gl" data-on="2">{e.enCours}</span></span>
                    : <span className={ok(d.ok)}>{d.etat}</span>;
                  return (
                  <tr key={d.n + d.s}>
                    <td>{d.n}<span className="s">{d.s}</span><span className="s-only">{etat}</span></td>
                    <td className="s-hide">{etat}</td>
                    <td className="r">{d.delai ? <><mark data-tr="1">{d.delai}</mark><span className="s">{d.reste}</span></> : <span className="s">—</span>}</td>
                  </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </Rangee>

          {/* Le pointeur envoie une nouvelle facture (chargement dans le bouton), qui arrive « reçue » ; puis les statuts
              avancent d'un cran (reçu → chez votre comptable → comptabilisé) ; enfin le relevé est lu. L'état final est l'écran d'origine. */}
          <Rangee id="pieces" rev bloc={p.pieces} locale={locale} etapes={[300, 1350, 2150, 2800, 3500]}>
            <div className="card">
              <CarteH b={e.compta} s={ty(e.comptaD)} />
              <div className="card-sub">{e.fournisseurs} <Envoi c={1} label={e.envoyerFacture} charge={e.envoi} /></div>
              <table>
                <tbody>{e.ff.map((f, i) => {
                  const avant = e.ff[i + 1], dernier = i === e.ff.length - 1;
                  return (
                    <tr key={f.n} className={dernier ? "gl" : undefined} data-on={dernier ? 3 : undefined}><td>{f.n}<span className="s">{f.s}</span></td><td className="r">{f.m}<span className="s" style={{ marginTop: 4 }}>
                      {avant
                        ? <span className="sw"><span className={ok(avant.ok)} data-off="4">{avant.etat}</span><span className={`${ok(f.ok)} gl`} data-on="4">{f.etat}</span></span>
                        : <span className={ok(f.ok)}>{f.etat}</span>}
                    </span></td></tr>
                  );
                })}</tbody>
              </table>
              <div className="card-sub">{e.releves}</div>
              <div className="drop"><div>{e.releve}<span className="s gl" data-on="5">{ty(e.releveS)}</span></div><span className="abtn p">{e.envoyerReleve}</span></div>
              <div className="card-sub">{e.pret}</div>
              <div className="req"><div>{ty(e.periode)}<span className="s s-hide">{ty(e.periodeS)}</span></div><span className="abtn">{e.direPret}</span></div>
            </div>
          </Rangee>
        </div>
      </section>

      <section className="sec sec--sheet" id="employes">
        <div className="wrap pair">
          <div>
            <h2 className="d-2">{ty(p.employes.h2)}</h2>
            {p.employes.p.map((s, i) => <p key={i} style={i === 0 ? { marginTop: 16 } : undefined}>{ty(s)}</p>)}
          </div>
          <div>
            <h2 className="d-2">{ty(p.email.h2)}</h2>
            {p.email.p.map((s, i) => <p key={i} style={i === 0 ? { marginTop: 16 } : undefined}>{ty(s)}</p>)}
            <p className="small muted">{ty(p.email.note)}</p>
          </div>
        </div>
      </section>

      <section className="sec sec--sm">
        <div className="wrap">
          <p className="lede" style={{ marginBottom: 16 }}>{ty(p.fin)}</p>
          {/* Prestations qui donnent accès aux écrans montrés, et accès des clients actuels (revue du 23.12). */}
          <ul className="ec-fin">
            {(["service-comptabilite", "service-salaires", "service-tva"] as const).map((r) => <li key={r}><a href={hrefFor(r, locale)}>{ty(serviceName(locale, r))}</a></li>)}
          </ul>
          <p className="ec-acces" style={{ marginBottom: 24 }}>{ty(t("ui:dejaClientAvant"))} <a href="mailto:info@justeo.ch">info@justeo.ch</a> {ty(t("ui:dejaClientApres"))}</p>
          {cta}
        </div>
      </section>
    </>
  );
}
