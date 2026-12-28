import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL("../../" + path, import.meta.url));
const paths = (path: string) => [...read(path).toString().matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map((m) => m[1]);

test("identité : même symbole dans le favicon, la signature et le motif d'accueil", () => {
  const symbol = paths("public/brand/justeo-symbol.svg");
  assert.equal(symbol.length, 2);
  assert.deepEqual(paths("public/favicon.svg"), symbol);
  assert.deepEqual(paths("src/brand/logo.svg").slice(0, 2), symbol);
});

test("identité : formats des icônes PNG et cartes de partage", () => {
  const files: [string, number, number][] = [
    ["favicon-48.png", 48, 48], ["favicon-96.png", 96, 96],
    ["favicon-512.png", 512, 512], ["icon-192.png", 192, 192],
    ["apple-touch-icon.png", 180, 180],
    ...["fr", "en", "de", "es", "pt"].map((locale): [string, number, number] => [`og/og-${locale}.png`, 1200, 630]),
  ];
  for (const [file, width, height] of files) {
    const png = read("public/" + file);
    assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a", file);
    assert.equal(png.readUInt32BE(16), width, file);
    assert.equal(png.readUInt32BE(20), height, file);
    if (file.startsWith("og/")) assert.ok(png.length <= 300 * 1024, file);
  }
  const ico = read("public/favicon.ico");
  assert.equal(ico.readUInt16LE(2), 1);
  const sizes: number[] = [];
  for (let i = 0; i < ico.readUInt16LE(4); i++) sizes.push(ico[6 + 16 * i]! || 256);
  assert.deepEqual(sizes.sort((a, b) => a - b), [16, 32, 48]);
});
