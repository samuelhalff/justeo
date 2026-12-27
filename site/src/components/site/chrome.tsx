"use client";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

/* Comportements de l'en-tête et de la barre d'action, sans état React (le balisage est rendu côté serveur) :
   - menu plein écran (dialogue modal) : ouverture/fermeture, Échap, clic sur un lien, verrou de défilement,
     reste de la page inerte, piège de focus, focus sur le dialogue ;
   - sélecteur de langue (<details>) : fermeture à Échap et au clic extérieur ;
   - action flottante mobile : visible quand [data-dock-sentinel] est sorti de l'écran par le haut, masquée pendant
     la saisie d'un formulaire et quand un formulaire ou le pied de page est à l'écran ;
   - clic sur un lien mailto: → événement GA4 contact_click (sans l'adresse). */
export function Chrome() {
  useEffect(() => {
    const ac = new AbortController();
    const o = { signal: ac.signal };
    const btn = document.querySelector<HTMLButtonElement>(".menu-btn");
    const dr = document.getElementById("drawer");
    const set = (open: boolean) => {
      if (!btn || !dr) return;
      dr.dataset.open = String(open);
      btn.setAttribute("aria-expanded", String(open));
      const lbl = btn.querySelector(".lbl");
      if (lbl) lbl.textContent = open ? (btn.dataset.close ?? "") : (btn.dataset.open ?? "");
      dr.hidden = !open;
      document.body.dataset.menu = open ? "open" : "";
      document.documentElement.style.overflow = open ? "hidden" : "";
      // Menu plein écran (disclosure) : la page masquée est inerte, sauf la croix de l'en-tête, seul bouton de fermeture
      // (critique de Sam 2026-12-22), comprise dans le piège de focus ; Échap ferme aussi.
      document.querySelectorAll<HTMLElement>("#contenu, footer.foot, .skip, .head .brand, .head .nav, .head .lang-sel, .head .btn").forEach((el) => { el.inert = open; });
      majDock();
      // Disclosure : le focus reste sur le bouton (aria-expanded) ; Tab mène aux liens du menu, qui le suit dans le DOM.
    };
    /* Barre d'action mobile : inerte (ni focus clavier ni lecteur d'écran) tant qu'elle est hors écran, menu ouvert ou
       pendant la saisie d'un formulaire (revue Codex n° 25). */
    const dock = document.querySelector<HTMLElement>(".dock");
    /* Éléments visibles qui masquent la pastille : formulaires et pied de page. */
    const cache = new Set<Element>();
    const majDock = () => {
      if (!dock) return;
      dock.inert = dr?.dataset.open === "true" || dock.dataset.show !== "true" || document.body.dataset.form === "on" || cache.size > 0;
      dock.dataset.hide = String(cache.size > 0);
    };
    /* Piège de focus : Tab et Maj+Tab restent entre la croix de l'en-tête et les liens du dialogue. */
    addEventListener("keydown", (e) => {
      if (e.key !== "Tab" || dr?.dataset.open !== "true") return;
      const f = [...(btn ? [btn] : []), ...dr.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1]!.focus(); }
      else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0]!.focus(); }
    }, o);
    btn?.addEventListener("click", () => set(dr?.dataset.open !== "true"), o);
    /* Passage en largeur bureau (menu masqué par le CSS) : fermeture, pour ne pas laisser la page inerte. */
    const bureau = matchMedia("(min-width: 1100px)");
    bureau.addEventListener("change", (e) => { if (e.matches && dr?.dataset.open === "true") set(false); }, o);
    dr?.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) set(false); }, o);
    const langs = document.querySelector<HTMLDetailsElement>(".lang-sel");
    addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (dr?.dataset.open === "true") { set(false); btn?.focus(); }
      if (langs?.open) { langs.open = false; langs.querySelector("summary")?.focus(); }
    }, o);
    document.addEventListener("click", (e) => { if (langs?.open && !langs.contains(e.target as Node)) langs.open = false; }, o);
    // Retour au sommaire d'un guide (mobile) : le sommaire s'ouvre (revue du 23.12).
    document.addEventListener("click", (e) => { if ((e.target as Element).closest('a[href="#sommaire-m"]')) { const d = document.getElementById("sommaire-m"); if (d instanceof HTMLDetailsElement) d.open = true; } }, o);
    /* Sélecteur de langue : état ouvert ou fermé exposé nativement par summary, juste avant comme après l'hydratation
       (revue rev27 : aria-expanded figé à false avant l'hydratation). */

    const s = document.querySelector("[data-dock-sentinel]");
    let io: IntersectionObserver | undefined;
    if (dock && s && "IntersectionObserver" in window) {
      io = new IntersectionObserver(([en]) => { if (en) { dock.dataset.show = String(!en.isIntersecting && en.boundingClientRect.top < 0); majDock(); } });
      io.observe(s);
    } else if (dock) dock.dataset.show = "true";
    let io2: IntersectionObserver | undefined;
    if (dock && "IntersectionObserver" in window) {
      io2 = new IntersectionObserver((es) => { for (const en of es) { if (en.isIntersecting) cache.add(en.target); else cache.delete(en.target); } majDock(); });
      document.querySelectorAll("footer.foot, main form, main .cta, main .ask, main .faq, .outil-resultat, #estimer").forEach((el) => io2!.observe(el));
    }
    majDock();
    document.addEventListener("focusin", (e) => { document.body.dataset.form = (e.target as Element).closest("form") ? "on" : ""; majDock(); }, o);
    document.addEventListener("click", (e) => {
      const a = (e.target as Element).closest?.("a[href^='mailto:']");
      if (a) track("contact_click", { method: "email", placement: a.closest("footer") ? "footer" : a.closest(".drawer") ? "menu" : "content" });
    }, o);
    return () => { ac.abort(); io?.disconnect(); io2?.disconnect(); if (dr?.dataset.open === "true") set(false); };
  }, []);
  return null;
}
