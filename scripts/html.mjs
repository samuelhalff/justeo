// Même analyseur que Next, installé par npm ci dans site/. Le texte inclut les entités décodées.
import { createRequire } from "node:module";

export const siteRequire = createRequire(new URL("../site/package.json", import.meta.url));
const { parse } = siteRequire("next/dist/compiled/node-html-parser");

export function parseHtml(source) {
  const root = parse(source);
  for (const node of root.querySelectorAll("script,style,template,svg")) node.remove();
  return root;
}

export function visibleText(root) {
  return root.structuredText.replace(/\s+/gu, " ").trim();
}
