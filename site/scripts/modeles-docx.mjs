#!/usr/bin/env node
/* Génère les modèles Word (public/modeles/<langue>/<fichier>.docx) depuis la section « modèle » des contenus
   content/<langue>/modele-*.md : une seule source pour la page et le fichier. Le paquet « docx » n'est pas une
   dépendance du site : `npm i --no-save docx@9` puis `node scripts/modeles-docx.mjs` (ou DOCX_MODULE=<chemin>). */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(import.meta.dirname, "..");
const TITRES = { fr: "Le modèle", en: "The template", de: "Die Vorlage" };
const AVIS = {
  fr: "Modèle à adapter, ne constitue pas un conseil. Source : justeo.ch",
  en: "Template to adapt; not legal advice. Source: justeo.ch",
  de: "Vorlage zum Anpassen, keine Rechtsberatung. Quelle: justeo.ch",
};

/* « **gras** » → segments ; le reste du Markdown de la section est du texte simple. */
const runs = (TextRun, line) => line.split(/(\*\*[^*]+\*\*)/).filter(Boolean)
  .map((p) => p.startsWith("**") ? new TextRun({ text: p.slice(2, -2), bold: true }) : new TextRun(p));

export function section(md, lang) {
  const corps = md.split(/^---$/m).slice(2).join("---");
  const m = new RegExp(`^## ${TITRES[lang]}\\s*$([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(corps);
  if (!m) throw new Error(`section « ${TITRES[lang]} » absente`);
  return m[1].trim().split(/\n\s*\n/).map((bloc) => bloc.split("\n").map((l) => l.replace(/\\$/, "").trim()));
}

async function generer() {
const require = createRequire(process.env.DOCX_MODULE ? join(process.env.DOCX_MODULE, "x.js") : import.meta.url);
const { Document, Packer, Paragraph, TextRun } = require("docx");
for (const lang of Object.keys(TITRES)) {
  const dir = join(ROOT, "content", lang);
  for (const f of readdirSync(dir).filter((x) => /^modele-.*\.md$/.test(x))) {
    const md = readFileSync(join(dir, f), "utf8");
    const lien = new RegExp(`\\(/modeles/${lang}/([a-z0-9-]+)\\.docx\\)`).exec(md);
    if (!lien) throw new Error(`${lang}/${f} : lien de téléchargement absent`);
    const children = [];
    for (const lignes of section(md, lang)) {
      lignes.forEach((l, i) => children.push(new Paragraph({ children: runs(TextRun, l), spacing: { after: i === lignes.length - 1 ? 200 : 0 } })));
    }
    children.push(new Paragraph({ children: [new TextRun({ text: AVIS[lang], italics: true, size: 16 })], spacing: { before: 400 } }));
    const doc = new Document({
      creator: "justeo.ch",
      styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
      sections: [{ properties: { page: { margin: { top: 1134, bottom: 1134, left: 1417, right: 1417 } } }, children }],
    });
    const out = join(ROOT, "public", "modeles", lang);
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, `${lien[1]}.docx`), await Packer.toBuffer(doc));
    console.log(`public/modeles/${lang}/${lien[1]}.docx`);
  }
}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await generer();
