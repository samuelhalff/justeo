/* Typographie au rendu (DESIGN.md §3), appliquée au texte et au HTML du contenu.
   Toutes langues (critique design 2026-12-22) :
   - nombres : un seul format, celui des prix (src/lib/prix.ts) : milliers séparés par « ’ » (20 000 → 20’000), jamais
     coupés en fin de ligne ; « CHF » lié au montant et « % » au nombre par une espace insécable ;
   - citations : « (art. 773 al. 1 CO (RS 220)) » → « (art. 773 al. 1 CO, RS 220) », plus de « )) ».
   Français seulement : espace fine insécable U+202F avant ; : ! ? et à l'intérieur des guillemets « », apostrophe
   typographique ’ entre deux lettres. Ne touche que les espaces existantes devant la ponctuation : les URL (https://)
   restent intactes. */
import type { Locale } from "./site.ts";

/* Transformation limitée au texte : dans du HTML, les balises et leurs attributs (href, aria-label…) restent intacts. */
const horsBalises = (s: string, f: (x: string) => string) => (s.includes("<") ? s.split(/(<[^>]*>)/).map((x, i) => (i % 2 ? x : f(x))).join("") : f(s));
/* Numéros de téléphone (+41 22 123 45 67) : jamais lus comme des milliers. */

export function nombres(s: string): string {
  return horsBalises(s, (t) => t.split(/(\+\d{1,3}(?:[ \u00a0]\d{1,4})+)/).map((x, i) => (i % 2 ? x : milliersTexte(x))).join(""));
}
function milliersTexte(s: string): string {
  return s
    .replace(/(?<![\d’'.,])(\d{1,3})((?:[ \u00a0\u202f]\d{3})+)(?![\d’])/g, (_m, a: string, b: string) => a + b.replace(/[ \u00a0\u202f]/g, "’"))
    .replace(/\bCHF (?=[\d{-])/g, "CHF\u00a0")
    .replace(/([\d}]) %/g, "$1\u00a0%") // y compris un paramètre « {max} % » remplacé plus tard
    .replace(/ \((RS [\d.]+)\)\)/g, ", $1)");
}

export function typo(locale: Locale, s: string): string {
  const n = nombres(s);
  if (locale !== "fr") return n;
  return horsBalises(n, (t) => ordinaux(t)
    /* Le Markdown encode l'apostrophe droite en « &#39; » : les deux formes sont converties. */
    .replace(/([A-Za-zÀ-ÿ])(?:'|&#39;|&#x27;)(?=[A-Za-zÀ-ÿ])/g, "$1’")
    .replace(/[ \u00a0]([;:!?»])/g, "\u202f$1")
    .replace(/(\d+) (?=semaines?\b|jours? ouvrables?\b)/g, "$1\u00a0")
    .replace(/«[ \u00a0]/g, "«\u202f"));
}

/* Ordinaux français, une seule graphie : 1er, 1re, 2e, 3e et leurs pluriels. « 2ème », « 2eme », « 2è », « 3° » et
   « 1ère » deviennent 2e, 3e et 1re ; un degré suivi de « C » n'est pas un ordinal. */
const ORDINAL_FR = /(?<![\p{L}\p{N}.,’'])(\d+)(i?[èe]me|[èe]re|è|°(?!\s?C\b))(s?)(?![\p{L}\p{N}])/gu;
function ordinaux(s: string): string {
  return s.replace(ORDINAL_FR, (_m, n: string, suffixe: string, pluriel: string) => n + (/^[èe]re$/.test(suffixe) ? "re" : "e") + pluriel);
}

/* Exposants des ordinaux normalisés et des numéros d'article : 1er, 1re, 2e, leurs pluriels, 6quater. */
const EXPOSANT_FR = /(?<![\p{L}\p{N}])(\d+)(ers?|res?|es?|quater)(?![\p{L}\p{N}])/gu;
/* Variante pour du texte rendu sans HTML (FAQ) : segments pairs en texte, impairs en exposant. */
export function exposants(locale: Locale, s: string): string[] {
  return locale === "fr" ? s.split(/(?<=(?<![\p{L}\p{N}])\d+)(ers?|res?|es?|quater)(?![\p{L}\p{N}])/u) : [s];
}

/* Balisage réservé au HTML des articles. Ni les métadonnées ni les attributs ne changent. */
export function articleHtml(locale: Locale, html: string): string {
  const texte = typo(locale, html);
  if (locale !== "fr") return texte;
  return horsBalises(texte, (s) => s
    .replace(EXPOSANT_FR, "$1<sup>$2</sup>")
    .replace(/\(([^()]*?(?:\((?:rsGE|RSV|RS) [^()]+\)[^()]*)+)\)/g,
      (_, ref: string) => "(" + ref.replace(/ \(((?:rsGE|RSV|RS) [^()]+)\)/g, ", $1") + ")")
    .replace(/\((?:art\.|RSV? |rsGE |LPCFam\b|notice CCVD\b|Accord |Constitution du canton )(?:[^()]|\([^()]*\))*\)/g, '<span class="ref">$&</span>'));
}
/* Une référence garde un niveau de parenthèses internes, comme « (art. 3 LIFD (version 2025)) ». */
const REF_SPAN = /<span class="ref">\(((?:[^()]|\([^()]*\))+)\)<\/span>/g;

/* Les renvois longs restent accessibles dans les deux sens, même sans JavaScript. */
export function guideHtml(locale: Locale, html: string): string {
  const notes: string[] = [];
  const body = articleHtml(locale, html).replace(REF_SPAN, (inline, ref: string) => {
    if (ref.length <= 60) return inline;
    const n = notes.push(ref);
    return '<sup id="appel-' + n + '"><a href="#note-' + n + '">[' + n + ']</a></sup>';
  });
  if (!notes.length) return body;
  return body + '<ol class="notes">' + notes.map((ref, i) =>
    '<li id="note-' + (i + 1) + '">' + ref + ' <a href="#appel-' + (i + 1) + '">↑</a></li>').join("") + "</ol>";
}

/* Seules les listes composées entièrement de couples libellé/valeur sont transformées.
   Le contenu vient du Markdown déjà validé, jamais de données saisies. */
export function chiffresCles(html: string): string {
  return html.replace(/<ul>\s*((?:<li>[^<]+<\/li>\s*)+)<\/ul>/g, (list, items: string) => {
    const rows = [...items.matchAll(/<li>([^<]+?) (?:·|:) ([^<]+)<\/li>/g)];
    if (rows.length !== items.split("<li>").length - 1) return list;
    return '<ul class="facts">' + rows.map(([, label, values]) => {
      const chiffres = values!.split(/(?<=\)), /).map(v => "<span>" + v + "</span>").join(" ");
      return "<li><span>" + label + "</span><strong>" + chiffres + "</strong></li>";
    }).join("") + "</ul>";
  });
}
