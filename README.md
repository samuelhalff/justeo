# Justeo

Site statique Next.js 15 (export `site/out`), servi par nginx. Langues : fr (défaut, x-default), en, de, es, pt, sous `/<langue>/`.
Les notes de travail (`docs/`, `design/`, `content-staging/`, `CLAUDE.md`) restent locales et ne sont pas versionnées.

## Prérequis

Node 22 (≥ 22.18, voir `.nvmrc`) : `nvm use`.

## Commandes (dans `site/`)

```bash
npm ci                 # dépendances
npm run dev            # serveur de développement
npm run build          # contrôles i18n et métadonnées (prebuild), puis export statique dans out/
npm test               # tests unitaires (slugs, contenus, i18n, métadonnées, SEO)
npm run test:html      # contrôles SEO du HTML généré (après build)
npm run lint && npx tsc --noEmit
npm run lighthouse     # Lighthouse CI mobile sur out/ (Chrome requis)
```

Depuis la racine :

```bash
bash scripts/check-forbidden.sh            # mentions interdites dans le dépôt (hors docs/)
bash scripts/check-forbidden.sh site/out   # … et dans le site généré
node scripts/check-links.mjs site/out      # liens internes
```

`check-forbidden.sh` lit les motifs dans `FORBIDDEN_PATTERNS` (secret GitHub) ou, en local, dans `.env.forbidden`
(non versionné, une expression régulière par ligne).

## Organisation

- `site/content/<langue>/<id>.md` : un fichier par contenu et par langue (en-tête : slug, title, description, h1, dates).
- `site/src/i18n/<langue>/<espace>.json` : textes d'interface, appelés par `t("espace:clé")`.
- `site/src/lib/` : réglages (`site.ts`), URL/canonical/hreflang (`paths.ts`), contenus, JSON-LD, plan du site.
- `site/tests/` : tests unitaires (`unit/`) et contrôle du HTML généré (`html.test.mts`).
- `.github/workflows/ci.yml` : CI sur pull request ; push sur main : contrôles puis déploiement.
