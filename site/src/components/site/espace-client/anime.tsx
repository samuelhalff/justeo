"use client";
/* Animation des écrans fictifs de l'espace client (technique reprise des démos de houle.ai, sans bibliothèque).
   Le HTML rendu est l'état final : sans JavaScript, en mouvement réduit, ou si l'écran est déjà visible au chargement,
   rien ne bouge. Un écran hors de la vue est « armé » (classe arme : état initial, invisible puisqu'hors champ), puis joue
   sa séquence une fois quand il entre dans la vue : la classe eN s'ajoute à l'instant etapes[N-1] (ms). Il se réarme
   quand il ressort de la vue, et rejoue au retour. Seules opacity et transform changent (aucun décalage de mise en page) ;
   les règles sont dans anime.css. */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import "./anime.css";

/* Moteur d'un écran affiché : renvoie de quoi le détacher : minuteries annulées et état final rétabli. */
function attacher(el: HTMLDivElement, cle: string) {
  const t = cle.split(",").map(Number), fin = (t[t.length - 1] ?? 0) + 900;
  let etat: "final" | "pret" | "joue" = "final";
  let minuteries: number[] = [];
  const armer = () => { el.classList.add("arme"); t.forEach((_, i) => el.classList.remove(`e${i + 1}`)); etat = "pret"; };
  const jouer = () => {
    etat = "joue";
    minuteries = t.map((ms, i) => window.setTimeout(() => el.classList.add(`e${i + 1}`), ms));
    minuteries.push(window.setTimeout(() => { etat = "final"; }, fin));
  };
  const io = new IntersectionObserver((es) => {
    const x = es[es.length - 1]; // lot de plusieurs changements : le dernier fait foi
    if (!x) return;
    // Armé seulement hors de la vue (un écran même à peine visible au chargement reste dans son état final). Sorti de la
    // vue en pleine séquence : minuteries annulées, réarmé pour rejouer au retour.
    if (!x.isIntersecting) { if (etat !== "pret") { minuteries.forEach((m) => clearTimeout(m)); armer(); } }
    // Joue à 35 % visibles, ou quand l'écran occupe 60 % d'une fenêtre trop basse pour en montrer 35 %.
    else if (etat === "pret" && (x.intersectionRatio >= 0.35 || x.intersectionRect.height >= 0.6 * (x.rootBounds?.height ?? innerHeight))) jouer();
  }, { threshold: [0, 0.1, 0.2, 0.3, 0.35] });
  io.observe(el);
  return () => {
    io.disconnect(); minuteries.forEach((m) => clearTimeout(m));
    el.classList.remove("arme"); t.forEach((_, i) => el.classList.remove(`e${i + 1}`));
  };
}

/* auto : un écran déjà visible au chargement (bandeau d'accueil, haut des pages de prestations) joue aussi sa séquence, une
   fois, par animations CSS retardées de --t1…--tN (anime.css, sélecteur .auto:not(.arme)) : aucun passage de l'état final à
   l'état initial, avec ou sans JavaScript. Hors de la vue, le moteur l'arme comme les autres. */
/* media : requête CSS de la largeur où l'écran est affiché (écran de prestation rendu à deux places, une seule visible par
   largeur). Hors de cette largeur, le moteur ne s'attache pas : ni observateur, ni minuterie, ni classe posée ; il
   s'attache ou se détache quand la largeur change : rotation de l'appareil, fenêtre redimensionnée. */
export function Anime({ etapes, className, auto, media, children }: { etapes: number[]; className: string; auto?: boolean; media?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const cle = etapes.join(",");
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mq = media ? matchMedia(media) : null;
    let detacher: (() => void) | null = null;
    const suivre = () => {
      if (mq && !mq.matches) { detacher?.(); detacher = null; }
      else if (!detacher) detacher = attacher(el, cle);
    };
    suivre();
    mq?.addEventListener("change", suivre);
    return () => { mq?.removeEventListener("change", suivre); detacher?.(); };
  }, [cle, media]);
  const style = auto ? (Object.fromEntries(etapes.map((ms, i) => [`--t${i + 1}`, `${ms}ms`])) as CSSProperties) : undefined;
  return <div ref={ref} className={`anim ${auto ? "auto " : ""}${className}`} style={style}>{children}</div>;
}

/* Pointeur décoratif : apparaît à l'étape on en glissant vers sa cible (le bouton qui le contient), disparaît à l'étape off. */
export function Curseur({ on, off }: { on: number; off: number }) {
  return (
    <span className="cur" data-on={on} data-off={off} aria-hidden="true">
      <svg viewBox="0 0 16 20" width="16" height="20" focusable="false"><path d="M1.5 1.5v14.6l3.9-3.7 2.7 5.9 2.5-1.1-2.7-5.8h5.4z" /></svg>
    </span>
  );
}

/* Bouton d'envoi : le pointeur arrive (étape c), appuie (c + 1) et, dans la même boîte, le libellé laisse place à
   l'indicateur de chargement ; à c + 2 l'envoi est fait : le résultat prend la place du bouton, ou, sans résultat, le
   bouton retrouve son libellé. La boîte garde la largeur du plus long des libellés : rien ne bouge. Le pointeur vise le bouton (pas le résultat, parfois plus large). g : aligné à gauche. */
export function Envoi({ c, label, charge, p, g, resultat }: { c: number; label: ReactNode; charge: string; p?: boolean; g?: boolean; resultat?: ReactNode }) {
  return (
    <span className={g ? "sw sw--g" : "sw"} data-press={c + 1}>
      <span className={p ? "abtn p bc" : "abtn bc"} data-off={resultat ? c + 2 : undefined}>
        <span className="bc-l" data-off={c + 1}>{label}</span>
        <span className="bc-l" data-on={c + 1}><span className="bc-l" data-off={c + 2}><svg className="spin" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2a6 6 0 1 1-6 6" /></svg>{charge}</span></span>
        {!resultat && <span className="bc-l" data-on={c + 2}>{label}</span>}
        <Curseur on={c} off={c + 2} />
      </span>
      {resultat}
    </span>
  );
}
