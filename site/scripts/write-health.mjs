// Écrit out/health.json ({site, buildId}) après le build : le déploiement vérifie ce buildId en ligne.
import { execSync } from "node:child_process";
import { writeFileSync, existsSync } from "node:fs";

let id = process.env.GITHUB_SHA?.slice(0, 12);
if (!id) {
  try { id = execSync("git rev-parse --short=12 HEAD", { encoding: "utf8" }).trim(); } catch { id = "local"; }
}
// Une relance GitHub garde le même GITHUB_RUN_ID : la tentative fait partie de l'identité de la release.
const runId = process.env.GITHUB_RUN_ID ? `-${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT ?? "1"}` : "";
const buildId = `${id}${runId}`.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 64);
if (!existsSync("out")) throw new Error("out/ introuvable : lancer après next build");
writeFileSync("out/health.json", JSON.stringify({ site: "justeo.ch", buildId, builtAt: new Date().toISOString() }) + "\n");
console.log(`health.json : ${buildId}`);
