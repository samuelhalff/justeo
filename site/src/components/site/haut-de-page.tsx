"use client";
// Retour en haut à chaque changement de page (Sam, 25.12 : « le scroll ne remonte pas toujours jusqu'en haut »).
// Le routeur de Next ne remonte que si le haut du nouveau segment est hors de la vue ; avec l'en-tête collant,
// une page courte ou un défilement faible laissait la nouvelle page à mi-hauteur. Ancres (#…) et retour arrière
// (restauration du navigateur) inchangés.
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function HautDePage() {
  const chemin = usePathname();
  const precedent = useRef(chemin);
  const retour = useRef(false);
  useEffect(() => {
    const surPop = () => { retour.current = true; };
    window.addEventListener("popstate", surPop);
    return () => window.removeEventListener("popstate", surPop);
  }, []);
  useEffect(() => {
    if (precedent.current === chemin) return;
    precedent.current = chemin;
    if (retour.current) { retour.current = false; return; }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [chemin]);
  return null;
}
