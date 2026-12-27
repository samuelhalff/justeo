import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { OutilsMessages } from "@/lib/outils/messages";
import { mesurer } from "@/lib/outils/mesure";
import { effacerTransfert, ID_ATTENTE, lienContact, nouvelIdTransfert, transfertEnPlace, transmettre, type OutilId } from "@/lib/outils/contact";

/* Copie locale à la demande. Le résumé contient uniquement le résultat visible,
   jamais le formulaire ni le transfert (plus restreint) vers la demande d'offre. */
/* texte : résumé à copier à la place du bloc affiché (estimation d'honoraires : sans l'ouverture de dossier, revue du 23.12). */
/* Texte affiché du résultat, sans le bouton de demande, sa note (.outil-cta) ni la synthèse transmise (.outil-recap), masqués le temps de la lecture
   (revue du 23.12 : la copie reprenait « Demander une offre »). */
function texteAffiche(el: HTMLElement | null): string | undefined {
  if (!el) return undefined;
  const ctas = [...el.querySelectorAll<HTMLElement>(".outil-cta, .outil-recap")];
  const avant = ctas.map((c) => c.style.display);
  ctas.forEach((c) => { c.style.display = "none"; });
  try { return el.innerText; } finally { ctas.forEach((c, i) => { c.style.display = avant[i]!; }); }
}

/* version : empreinte du résultat affiché, pour les outils sans texte préparé ; le repli manuel se ferme dès qu'elle
   change (revue codex rev27, I5 : la copie manuelle gardait l'ancien montant). Le texte copié commence toujours par
   la qualification « Estimation du visiteur, hypothèses à confirmer » (rev27). */
export function Copier({ k, cible, texte, version }: { k: OutilsMessages["commun"]; cible: string; texte?: string; version?: string }) {
  const [etat, setEtat] = useState("");
  const [manuel, setManuel] = useState("");
  /* Sans JavaScript, le bouton ne ferait rien (rev28) : invisible et inactif jusqu'à l'hydratation, place gardée. */
  const pret = usePret();
  /* Repli fermé dès que le résumé change ; sélection seulement à son ouverture (revue du 23.12). */
  useEffect(() => setManuel(""), [texte, version]);
  const zone = useRef<HTMLTextAreaElement>(null);
  const courant = useRef(texte);
  courant.current = texte;
  const qualifier = (x: string) => `${k.estimationVisiteur}\n${x}`;
  const lu = () => { const x = courant.current ?? texteAffiche(document.getElementById(cible)); return x === undefined ? undefined : qualifier(x); };
  useEffect(() => { if (manuel) { zone.current?.focus(); zone.current?.select(); } }, [manuel]);
  return (
    <>
    <button className="outil-copie" type="button" aria-live="polite" disabled={!pret} style={pret ? undefined : { visibility: "hidden" }}
      onBlur={() => setEtat("")}
      onClick={async () => {
        const el = document.getElementById(cible);
        if (!el) return;
        /* Génération : texte préparé, ou contenu affiché pour les outils sans texte préparé (revue du 23.12). */
        const demande = qualifier(texte ?? texteAffiche(el)!);
        try {
          await navigator.clipboard.writeText(demande);
          if (lu() === demande) setEtat(k.copied);
        } catch {
          /* Réponse devenue obsolète (le calcul a changé entre-temps) : ignorée (revue du 23.12). */
          if (lu() !== demande) return;
          /* Repli : le même résumé préparé, à sélectionner à la main (revue du 23.12 : le repli prenait le bloc affiché). */
          setManuel(demande);
          setEtat(k.manual);
        }
      }}>{etat || k.copy}</button>
    {manuel && <textarea className="outil-copie-txt" readOnly value={manuel} rows={4} aria-label={k.copy} ref={zone} />}
    </>
  );
}

export function Mini({ cible, titre, montant, voir }: { cible: string; titre: string; montant?: string; voir?: string }) {
  return (
    <>
      {/* La barre disparaît sur bureau. Seul ce résumé reste annoncé à toute largeur. */}
      <span className="vh" role="status" aria-atomic="true">{titre} {montant}</span>
      {/* Deux lignes compactes (revue du 23.12, constat 7) : libellé et période, puis montant dominant et action sur une ligne.
          Le contexte détaillé reste dans le panneau résultat. */}
      <a className="outil-mini" href={`#${cible}`}>
        <span className="outil-mini-lib">{titre}</span>{" "}
        <span className="outil-mini-ligne">
          {montant && <b>{montant}</b>}
          {/* Destination dite en clair (revue du 23.12 : la flèche seule ne disait pas où mène la barre). */}
          {voir && <span className="outil-mini-voir">{voir}</span>}
          <span className="outil-mini-fl" aria-hidden="true" />
        </span>
      </a>
    </>
  );
}

/* Saisie active seulement une fois le calcul chargé : sans JavaScript, les champs restent désactivés et l'exemple affiché
   ne peut pas sembler recalculé (revue du 23.12). */
export function usePret(): boolean {
  const [pret, setPret] = useState(false);
  useEffect(() => setPret(true), []);
  return pret;
}

/* Prestation de la page d'où vient le visiteur (paramètre « prestation » explicite du lien vers l'outil), reprise
   telle quelle au formulaire ; jamais déduite des saisies (passe 11). Lue après le montage (export statique). */
export function useOrigine(): string | null {
  const [p, setP] = useState<string | null>(null);
  useEffect(() => setP(new URLSearchParams(location.search).get("prestation")), []);
  return p;
}

/* « Demander une offre » : le résumé est enregistré dès que le lien est visé (pointeur, menu contextuel ou clic,
   clavier compris), avec un identifiant inscrit dans le lien ; ouvert dans un nouvel onglet, le lien porte donc déjà le
   transfert (passe 11). Le rendu n'écrit rien. Stockage impossible (navigation privée, quota) : au clic, la navigation
   est suspendue, le résumé est proposé à la copie et le formulaire reste accessible sans montant (passe 10, défaut B). */
/* Mesure du clic : nom de l'outil et action seulement (I8). */
export function LienOffre({ k, contact, outil, origine, resume, note }: { k: OutilsMessages["commun"]; contact: string; outil: OutilId; origine: string | null; resume: string; note?: string }) {
  const [echec, setEchec] = useState(false);
  const idRef = useRef<{ resume: string; id: string } | null>(null);
  useEffect(() => setEchec(false), [resume]);
  const sans = lienContact(contact, outil, origine);
  /* Lien statique (clic avant l'hydratation) : identifiant d'attente, pour que le formulaire signale l'estimation perdue. */
  const statique = lienContact(contact, outil, origine, { t: ID_ATTENTE });
  /* Stockage bloqué (rev27, I3) : le lien garde son identifiant et la page d'origine ; ouvert dans un nouvel onglet, le
     formulaire ne trouve aucun transfert pour cet identifiant et l'annonce. Ici, la copie du résumé est proposée. */
  const preparer = (a: HTMLAnchorElement): boolean => {
    if (idRef.current?.resume !== resume) idRef.current = { resume, id: nouvelIdTransfert() };
    const ok = transmettre(outil, resume, Date.now(), idRef.current.id);
    a.href = lienContact(contact, outil, origine, { t: idRef.current.id });
    if (!ok) setEchec(true);
    return ok;
  };
  /* Menu contextuel (rev30) : il peut être fermé sans navigation. Il n'enregistre que si aucun transfert n'est en place,
     ou si celui en place vient de ce lien ; sinon l'ancien transfert reste intact et le lien garde l'identifiant
     d'attente, pour qu'un nouvel onglet annonce l'estimation absente au lieu d'en reprendre une autre. */
  const preparerMenu = (a: HTMLAnchorElement) => {
    const enPlace = transfertEnPlace();
    if (enPlace === null || (idRef.current !== null && enPlace === idRef.current.id)) preparer(a);
    else a.href = statique;
  };
  return (
    <div className="outil-cta">
      {/* Enregistré au clic (avec modificateur compris), au clic du milieu et au menu contextuel, jamais au simple appui
          (rev29) : un geste de défilement annulé ne remplace pas le transfert déjà enregistré. Menu contextuel : voir preparerMenu. */}
      <a className="btn" href={statique} onContextMenu={(e) => preparerMenu(e.currentTarget)}
        onAuxClick={(e) => { if (e.button !== 1) return; mesurer(outil, "contact"); preparer(e.currentTarget); }}
        onClick={(e) => { mesurer(outil, "contact"); if (!preparer(e.currentTarget)) e.preventDefault(); }}>{k.cta}</a>
      {note && <p className="outil-aide">{note}</p>}
      {echec && <div className="outil-echec" role="alert">
        <p>{k.transfertEchec}</p>
        <textarea className="outil-copie-txt" readOnly value={`${k.estimationVisiteur}\n${resume}`} rows={4} aria-label={k.copy} onFocus={(e) => e.currentTarget.select()} />
        <a className="more" href={sans} onClick={() => effacerTransfert()}>{k.transfertContinuer}</a>
      </div>}
    </div>
  );
}

/* Valeur par défaut (règle 10 ter, 24.12) : indication statique, fonction de la seule valeur actuelle ; aucun état
   « confirmé » ni « modifié » n'est gardé. Revenir à la valeur par défaut fait réapparaître la mention. */
export function MarqueDefaut({ k, actif }: { k: OutilsMessages["commun"]; actif: boolean }) {
  return actif ? <>{" "}<span className="outil-defaut">{k.valeurDefaut}</span></> : null;
}

/* Bureau : carte résultat collante en entier quand elle tient dans la fenêtre ; sinon la colonne s'étire à la hauteur du
   formulaire pour le bloc montant collant, et le cadre visible, dessiné par la colonne, s'arrête avec le contenu
   (variable --carte-h posée sur la colonne, mesurée jusqu'au dernier élément de la carte). Revue du 24.12 : cadre vide de plusieurs centaines de pixels à 1440 px. */
export function useCarte(): [RefObject<HTMLElement | null>, boolean] {
  const carte = useRef<HTMLElement>(null);
  const [tient, setTient] = useState(false);
  useLayoutEffect(() => {
    const el = carte.current;
    if (!el) return;
    const mesurerCarte = () => {
      const fin = el.querySelector<HTMLElement>(".outil-tarifs") ?? el.lastElementChild as HTMLElement | null;
      if (!fin) return;
      const head = document.querySelector<HTMLElement>(".head")?.offsetHeight ?? 64;
      const utile = fin.getBoundingClientRect().bottom - el.getBoundingClientRect().top + parseFloat(getComputedStyle(el).paddingBottom || "0");
      (el.parentElement ?? el).style.setProperty("--carte-h", `${Math.ceil(utile) + 1}px`);
      setTient(utile <= window.innerHeight - head - 16);
    };
    mesurerCarte();
    el.addEventListener("toggle", mesurerCarte, true);
    window.addEventListener("resize", mesurerCarte);
    return () => { el.removeEventListener("toggle", mesurerCarte, true); window.removeEventListener("resize", mesurerCarte); };
  });
  return [carte, tient];
}
