// Garde-fou du rayon (décision Sam 2026-12-22) : tout élément encadré (bordure sur ses quatre côtés) ou posé sur un fond
// différent de celui de son parent porte border-radius: var(--radius) ; aucun angle droit. Fonction évaluée dans la page
// (Playwright page.evaluate) : renvoie la liste des éléments visibles en faute. Exemptés : filets et cellules de tableau,
// éléments en ligne (liens, surlignage, code dans le texte), éléments transparents (opacity 0), traits de 3 px au plus, éléments hors écran, barres pleine largeur
// (en-tête, pied, sections pleine largeur, dock), médias, contrôles natifs (case à cocher, bouton radio), angle d'un élément fixé posé sur
// le bord de la fenêtre (dock), éléments marqués data-radius-exempt, et angle posé sur le bord d'un ancêtre arrondi qui
// découpe (overflow hidden/clip), angle par angle : un angle intérieur reste en faute.
export function rayonsManquants(): string[] {
  const vw = document.documentElement.clientWidth;
  const opaque = (c: string) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c !== 'transparent'; const p = (m[1] ?? '').split(/[ ,/]+/).filter(Boolean); return p.length < 4 || Number(p[3]) > 0; };
  const fondDe = (e: Element | null): string => { for (let x = e; x; x = x.parentElement) { const b = getComputedStyle(x).backgroundColor; if (opaque(b)) return b; } return 'rgb(255, 255, 255)'; };
  const rayons = (s: CSSStyleDeclaration) => [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map((v) => Math.min(...v.split(/\s+/).map((x) => parseFloat(x) || 0)));
  const exempt = /^(HR|TD|TH|TR|THEAD|TBODY|TFOOT|COL|COLGROUP|CAPTION|IMG|SVG|PICTURE|VIDEO|CANVAS|IFRAME|HTML|BODY|PATH|G|USE|SOURCE|BR)$/;
  const ko: string[] = [];
  for (const e of document.querySelectorAll<HTMLElement>('body *')) {
    if (exempt.test(e.tagName.toUpperCase()) || e.closest('[data-radius-exempt], svg')) continue;
    const s = getComputedStyle(e);
    if (s.display === 'inline' || s.display === 'contents' || s.display === 'none' || s.visibility !== 'visible' || Number(s.opacity) === 0) continue;
    if (e instanceof HTMLInputElement && /^(checkbox|radio)$/.test(e.type) && s.appearance !== 'none') continue;
    const r = e.getBoundingClientRect();
    if (r.width <= 3 || r.height <= 3) continue; // trait (filet, barre d'icône)
    if (r.right <= 0 || r.bottom <= 0 || r.left >= document.documentElement.scrollWidth) continue; // hors écran (lien d'évitement, piège à robots)
    if (r.width >= vw - 1) continue; // barre pleine largeur
    const cotes = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(s.getPropertyValue(`border-${k.toLowerCase()}-width`)) > 0
      && s.getPropertyValue(`border-${k.toLowerCase()}-style`) !== 'none' && opaque(s.getPropertyValue(`border-${k.toLowerCase()}-color`)));
    const cadre = cotes.every(Boolean);
    const fond = opaque(s.backgroundColor) && s.backgroundColor !== fondDe(e.parentElement);
    if (!cadre && !fond) continue;
    const vh = innerHeight, bord = (x: number, y: number) => x <= 1 || x >= vw - 1 || y <= 1 || y >= vh - 1;
    const cx = [r.left, r.right, r.right, r.left], cy = [r.top, r.top, r.bottom, r.bottom];
    const fixe = s.position === 'fixed' || Boolean(e.parentElement && getComputedStyle(e.parentElement).position === 'fixed');
    // Angle droit admis : posé sur le bord de la fenêtre (élément fixé, comme le dock) ou sur le bord d'un ancêtre arrondi
    // qui découpe (overflow hidden/clip) : un bandeau intérieur collé à ce bord n'a pas d'angle visible à lui.
    const decoupeurs = [] as DOMRect[];
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const sa = getComputedStyle(a);
      if (sa.overflow !== 'visible' && Math.min(...rayons(sa)) > 0) decoupeurs.push(a.getBoundingClientRect());
    }
    const t = 1.5, surBord = (x: number, y: number, ra: DOMRect) => Math.abs(x - ra.left) < t || Math.abs(x - ra.right) < t || Math.abs(y - ra.top) < t || Math.abs(y - ra.bottom) < t;
    if (rayons(s).every((v, i) => v > 0 || (fixe && bord(cx[i] ?? 0, cy[i] ?? 0)) || decoupeurs.some((ra) => surBord(cx[i] ?? 0, cy[i] ?? 0, ra)))) continue;
    ko.push(`${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${[...e.classList].map((c) => '.' + c).join('')} (${cadre ? 'cadre' : 'fond'}, rayon ${s.borderRadius})`);
  }
  return [...new Set(ko)];
}
