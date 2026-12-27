// Variables de build obligatoires en CI (build de production publié) : sans identifiant Formspark, le formulaire de
// contact ne transmettrait aucune demande. Le build échoue plutôt que de publier un formulaire muet.
// Hors CI (poste local), simple avertissement.
const requis = { NEXT_PUBLIC_FORMSPARK_FORM_ID: /^[A-Za-z0-9_-]{4,40}$/, NEXT_PUBLIC_GA4_ID: /^G-[A-Z0-9]+$/ };
const manquants = Object.entries(requis).filter(([k, re]) => !re.test(process.env[k] ?? "")).map(([k]) => k);
// Identifiants de test (build local, tests) : jamais dans un build de CI (revue Codex B1).
if (/^(test|demo|exemple|example|xxx+)(-|_|$)/i.test(process.env.NEXT_PUBLIC_FORMSPARK_FORM_ID ?? "")) manquants.push("NEXT_PUBLIC_FORMSPARK_FORM_ID (identifiant de test)");
// PostHog : obligatoire en CI comme GA4 (les tests navigateur exercent le vrai SDK ; contre-revue Codex, section 6),
// complet et compatible avec la CSP (hôte UE seul).
const tok = process.env.NEXT_PUBLIC_POSTHOG_TOKEN ?? "", hote = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "";
if (!(/^phc_[A-Za-z0-9]{10,80}$/.test(tok) && hote === "https://eu.i.posthog.com")) manquants.push("NEXT_PUBLIC_POSTHOG_TOKEN/NEXT_PUBLIC_POSTHOG_HOST (absents, incomplets ou hôte ≠ https://eu.i.posthog.com)");
if (manquants.length) {
  const msg = `variables de build absentes ou invalides : ${manquants.join(", ")} (GitHub → Settings → Variables ; docs/deploy.md)`;
  if (process.env.CI) { console.error(`ÉCHEC ${msg}`); process.exit(1); }
  console.warn(`AVERTISSEMENT ${msg} — build local seulement`);
} else console.log("OK variables de build");
