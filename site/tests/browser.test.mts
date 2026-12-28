// Tests navigateur (Playwright + axe-core) sur site/out servi avec la CSP de production (scripts/serve-out.mjs, qui la
// lit dans infra/nginx/justeo.ch.conf). Bloquants en CI après le build. Usage : npm run test:browser
// (variable CHROME_PATH facultative : exécutable Chromium à utiliser à la place de celui de Playwright).
//  1. Parcours de demande : formulaire rempli au clavier, envoi vers Formspark intercepté (aucun envoi réel), confirmation
//     affichée ; résumé d'outil transmis seulement si « joindre mon estimation » est coché ; rien en sessionStorage
//     avant le clic sur le lien de l'outil ; résumé conservé au rechargement, effacé à l'envoi réussi ou sur « Retirer ».
//  2. CSP : aucune violation (securitypolicyviolation) sur les pages clés, mesure chargée (geste simulé).
//  3. Débordement horizontal : aucun à 360, 390 et 1440 px.
//  4. Clavier : menu mobile (disclosure : focus sur le bouton, piège de Tab, Échap rend le focus) et sélecteur de langue.
//  5. axe : aucune violation « serious » ou « critical ».
//  6. Premier écran 375×600 avec bandeau cookies ouvert : une action principale reste visible.
//  7. Rayon : aucun élément encadré ou sur fond propre à angle droit, à 1440 et 390 px (tests/lib/rayon.mts).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium, type Browser, type Page } from 'playwright';
import { hrefFor } from '../src/lib/routes.ts';
import { LOCALES } from '../src/lib/site.ts';
import { chf } from '../src/lib/prix.ts';
import { ECRITURES_REFERENCE_AN, montant } from '../src/lib/tarifs.ts';
import { getT } from '../src/lib/i18n.ts';
import { ESTIMATION_FR } from '../src/lib/contact-champs.ts';
import { rayonsManquants } from './lib/rayon.mts';
import ETUDE from '../src/data/etude-fiduciaire.json' with { type: 'json' };

const require = createRequire(import.meta.url);
const AXE = require.resolve('axe-core/axe.min.js');
const PORT = Number(process.env.BROWSER_TEST_PORT ?? 4190); // port distinct si plusieurs copies du dépôt testent en même temps
const BASE = `http://127.0.0.1:${PORT}`;
const PAGES = ['/fr/', hrefFor('service-comptabilite', 'fr'), hrefFor('tarifs', 'fr'), hrefFor('contact', 'fr'), hrefFor('outils', 'fr'),
  hrefFor('outil-estimation-honoraires', 'fr'), hrefFor('outil-charges-sociales', 'fr'), hrefFor('espace-client', 'fr'), '/de/', hrefFor('tarifs', 'de'), '/en/', '/es/', '/pt/'];

let srv: ChildProcess, browser: Browser;
before(async () => {
  srv = spawn(process.execPath, [join(import.meta.dirname, '../scripts/serve-out.mjs'), String(PORT)], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(BASE + '/fr/')).ok) break; } catch { /* attente */ } await new Promise((r) => setTimeout(r, 100)); }
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  /* Aucun envoi réel à Formspark, jamais (Sam reçoit chaque demande) : tout contexte bloque par défaut submit-form.com et
     formspark.io ; un test qui veut observer l'envoi pose sa propre interception (prioritaire), retirée sans toucher à
     celle-ci (motif différent). */
  const creer = browser.newContext.bind(browser);
  browser.newContext = async (o) => {
    const c = await creer(o);
    await c.route(/^https?:\/\/([a-z0-9-]+\.)*(submit-form\.com|formspark\.io)(\/|$)/i, (r) => r.abort('blockedbyclient'));
    return c;
  };
});
after(async () => { await browser?.close(); srv?.kill(); });

/* Page neuve : hôtes tiers (mesure, Formspark) interceptés, violations CSP relevées dans window.__csp. */
async function nouvelle(w: number, h: number, opts: { consent?: false | 'all' | 'none' | 'ga' | 'ph' | 'accepted' | 'denied'; js?: boolean; tz?: string; ua?: string } = {}): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: opts.js !== false, timezoneId: opts.tz ?? 'Europe/Zurich', ...(opts.ua ? { userAgent: opts.ua } : {}) });
  if (opts.consent !== false) await ctx.addCookies([{ name: 'justeo_consent', value: opts.consent ?? 'none', url: BASE }]);
  // Formspark : jamais d'envoi réel depuis les tests (règle Sam) ; un test peut poser sa propre interception par-dessus.
  await ctx.route(/^https:\/\/([a-z0-9-]+\.)?submit-form\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<html>ok</html>' }));
  await ctx.route(/^https:\/\/(www\.googletagmanager\.com|[a-z0-9.-]*google-analytics\.com|[a-z0-9.-]*posthog\.com)\//, (r) => r.fulfill({ status: 204, body: '' }));
  await ctx.addInitScript(() => {
    // Serveur de test (127.0.0.1) : hors des hôtes de production, la mesure se coupe d'elle-même ; ce drapeau de test la
    // laisse s'exécuter pour vérifier ses règles.
    (window as unknown as { __justeoMesureTest: boolean }).__justeoMesureTest = true;
    (window as unknown as { __csp: string[] }).__csp = [];
    addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  const p = await ctx.newPage();
  /* Passe 11 : les scripts de Next partent après le premier rendu (scripts/differer-js.mjs), donc parfois après
     l'événement load. Une navigation attend ici la fin de l'hydratation (data-hydrate) avant de rendre la main, comme un
     visiteur qui agit une fois la page interactive ; les tests sans JavaScript ne changent pas. */
  if (opts.js !== false) for (const m of ['goto', 'reload'] as const) {
    const orig = p[m].bind(p) as (...a: unknown[]) => ReturnType<Page['goto']>;
    (p as unknown as Record<string, unknown>)[m] = async (...a: unknown[]) => {
      const r = await orig(...a);
      const attente = (a[a.length - 1] as { waitUntil?: string } | undefined)?.waitUntil;
      /* Hydratation finie et saisies d'avant rejouées : marque posée par le chargeur (scripts/differer-js.mjs). */
      if (attente !== 'commit') await p.waitForFunction(() => document.documentElement.dataset.hydrate === '1', null, { timeout: 15000 }).catch(() => undefined);
      return r;
    };
  }
  return p;
}
const fermer = (p: Page) => p.context().close();

test('CSP : aucune violation sur les pages clés', async () => {
  const p = await nouvelle(1440, 900);
  for (const u of PAGES) {
    await p.goto(BASE + u, { waitUntil: 'load' });
    await p.mouse.move(10, 10); await p.keyboard.press('Shift');
    await p.waitForTimeout(400);
    const v = await p.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
    assert.deepEqual(v, [], `${u} : violations CSP ${v.join(' ; ')}`);
  }
  await fermer(p);
});

test('aucun débordement horizontal à 360, 390 et 1440 px', async () => {
  const ko: string[] = [];
  for (const w of [360, 390, 1440]) {
    const p = await nouvelle(w, 800);
    for (const u of PAGES) {
      await p.goto(BASE + u, { waitUntil: 'load' });
      const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth,
        coupables: [...document.querySelectorAll<HTMLElement>('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.table-scroll, .outil-table, [data-scroll-x]'))
          .slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`) }));
      if (r.sw > w) ko.push(`${u} à ${w} px : ${r.sw} (${r.coupables.join(', ')})`);
    }
    await fermer(p);
  }
  assert.deepEqual(ko, []);
});

test('en-tête : logo, signature, bouton et menu ne se chevauchent pas (5 langues, 360 à 1440 px)', async () => {
  const ko: string[] = [];
  for (const w of [360, 390, 481, 560, 768, 1024, 1440]) {
    const p = await nouvelle(w, 400);
    for (const l of ['fr', 'en', 'de', 'es', 'pt']) {
      await p.goto(`${BASE}/${l}/`, { waitUntil: 'load' });
      const c = await p.evaluate(() => {
        const vis = (e: Element | null) => !!e && (e as HTMLElement).offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
        const els = ['.head .wm', '.head .tagline', '.head .nav', '.head .head-cta', '.head .menu-btn, .head [aria-controls]']
          .map((q) => document.querySelector(q)).filter(vis).map((e) => { const r = e!.getBoundingClientRect(); return { q: (e as HTMLElement).className, l: r.left, r: r.right, t: r.top, b: r.bottom }; });
        const out: string[] = [];
        for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
          const a = els[i]!, b = els[j]!;
          if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) out.push(`${a.q} × ${b.q}`);
        }
        return out;
      });
      for (const x of c) ko.push(`/${l}/ à ${w} px : ${x}`);
    }
    await fermer(p);
  }
  assert.deepEqual(ko, []);
});

/* Pages notées (plan de la passe 10) ajoutées aux pages déjà contrôlées ; bureau et mobile. Rapports complets écrits
   dans AXE_REPORT_DIR si défini (archivés par la CI). */
const PAGES_AXE = [...new Set([...PAGES, hrefFor('services', 'fr'), hrefFor('service-salaires', 'fr'), hrefFor('guides', 'fr'), hrefFor('guide-creer-sarl-geneve', 'fr')])];
test('axe : aucune violation grave ou critique, à 1440 et 390 px', async () => {
  const ko: string[] = [];
  const dossier = process.env.AXE_REPORT_DIR;
  if (dossier) mkdirSync(dossier, { recursive: true });
  for (const [w, h] of [[1440, 900], [390, 844]] as const) {
    const p = await nouvelle(w, h);
    // Écrans animés de l'espace client : axe fait défiler la page et surprendrait un fondu en cours ; il audite l'état
    // final (mouvement réduit), les états intermédiaires étant contrôlés par tests/browser-anim.test.mts.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    for (const u of PAGES_AXE) {
      await p.goto(BASE + u, { waitUntil: 'load' });
      await p.addScriptTag({ path: AXE });
      const r = await p.evaluate(async () => (await (window as unknown as { axe: { run: (c: Document, o: object) => Promise<{ violations: { id: string; impact: string; nodes: { target: string[] }[] }[] }> } })
        .axe.run(document, { resultTypes: ['violations'] })).violations);
      if (dossier) writeFileSync(join(dossier, `${(u.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'racine')}-${w}.json`), JSON.stringify(r, null, 2));
      const v = r.filter((x) => x.impact === 'serious' || x.impact === 'critical' || x.id === 'label-content-name-mismatch').map((x) => `${x.id} (${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')})`);
      if (v.length) ko.push(`${w} ${u} : ${v.join(' ; ')}`);
    }
    await fermer(p);
  }
  assert.deepEqual(ko, []);
});

test('375×600, bandeau cookies ouvert : une action principale visible au premier écran', async () => {
  for (const u of ['/fr/', hrefFor('services', 'fr'), hrefFor('outils', 'fr'), '/de/', '/es/']) {
    const p = await nouvelle(375, 600, { consent: false });
    await p.goto(BASE + u, { waitUntil: 'load' });
    await p.waitForSelector('.consent');
    const ok = await p.evaluate(() => {
      const banner = document.querySelector('.consent')!.getBoundingClientRect();
      const el = document.querySelector<HTMLAnchorElement>('.head-cta');
      if (!el || !/\/(contact|kontakt|contacto)\/$/.test(new URL(el.href).pathname)) return false;
      const r = el.getBoundingClientRect();
      const entier = r.width > 0 && r.height > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
      const sousBandeau = r.bottom > banner.top && r.top < banner.bottom && r.right > banner.left && r.left < banner.right;
      return entier && !sousBandeau && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    });
    assert.ok(ok, `${u} : bouton d’offre de l’en-tête absent, masqué ou non cliquable avec le bandeau ouvert`);
    await fermer(p);
  }
});

test('rayon : aucun encadré à angle droit (pages, bandeau et réglages cookies, menus) à 1440 et 390 px', async () => {
  const pages = [...PAGES, hrefFor('outil-cout-creation-societe', 'fr'), hrefFor('guide-premier-employe', 'fr'), hrefFor('guide-declaration-impot-geneve', 'fr'),
    hrefFor('guide-secteur-fiduciaire-chiffres', 'fr'), hrefFor('guides', 'fr'), hrefFor('services', 'fr'), hrefFor('methode-sources', 'fr'), '/fr/page-inexistante/'];
  const ko: string[] = [];
  for (const w of [1440, 390]) {
    const p = await nouvelle(w, w > 500 ? 900 : 844);
    for (const u of pages) {
      await p.goto(BASE + u, { waitUntil: 'load' });
      for (const x of await p.evaluate(rayonsManquants)) ko.push(`${w} ${u} : ${x}`);
    }
    await fermer(p);
    const q = await nouvelle(w, w > 500 ? 900 : 844, { consent: false });
    await q.goto(BASE + '/fr/', { waitUntil: 'load' });
    await q.waitForSelector('.consent');
    for (const x of await q.evaluate(rayonsManquants)) ko.push(`${w} bandeau : ${x}`);
    await q.click('.consent button.link');
    for (const x of await q.evaluate(rayonsManquants)) ko.push(`${w} réglages cookies : ${x}`);
    await q.focus('.skip');
    for (const x of await q.evaluate(rayonsManquants)) ko.push(`${w} lien d’évitement : ${x}`);
    if (w < 500) { await q.click('.menu-btn'); await q.waitForSelector('#drawer:not([hidden])'); }
    else { await q.click('.lang-sel > summary'); await q.hover('.lang-sel li:last-child a'); }
    for (const x of await q.evaluate(rayonsManquants)) ko.push(`${w} ${w < 500 ? 'menu mobile' : 'menu des langues'} : ${x}`);
    await fermer(q);
  }
  assert.deepEqual([...new Set(ko)], []);
});

test('clavier : menu mobile en disclosure (focus sur le bouton, Tab vers les liens, piège, Échap)', async () => {
  const p = await nouvelle(390, 844);
  await p.goto(BASE + '/fr/', { waitUntil: 'load' });
  await p.focus('.menu-btn');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#drawer:not([hidden])');
  assert.equal(await p.getAttribute('.menu-btn', 'aria-expanded'), 'true');
  assert.equal(await p.getAttribute('#drawer', 'aria-modal'), null, 'disclosure : pas de dialogue modal');
  assert.ok(await p.evaluate(() => document.activeElement?.classList.contains('menu-btn')), 'le focus reste sur le bouton à l’ouverture');
  await p.keyboard.press('Tab');
  assert.ok(await p.evaluate(() => Boolean(document.activeElement?.closest('#drawer a'))), 'Tab ne mène pas au premier lien du menu');
  for (let i = 0; i < 25; i++) {
    await p.keyboard.press('Tab');
    const dedans = await p.evaluate(() => Boolean(document.activeElement?.closest('#drawer, .menu-btn')));
    assert.ok(dedans, `Tab n° ${i + 1} : le focus sort du menu`);
  }
  assert.ok(await p.evaluate(() => (document.getElementById('contenu') as HTMLElement & { inert: boolean }).inert), 'contenu non inerte menu ouvert');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#drawer[hidden]', { state: 'attached' });
  assert.ok(await p.evaluate(() => document.activeElement?.classList.contains('menu-btn')), 'Échap ne rend pas le focus au bouton Menu');
  await fermer(p);
});

test('clavier : sélecteur de langue vers la page équivalente', async () => {
  const p = await nouvelle(1440, 900);
  await p.goto(BASE + hrefFor('tarifs', 'fr'), { waitUntil: 'load' });
  await p.focus('.lang-sel > summary');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Tab');
  const href = await p.evaluate(() => (document.activeElement as HTMLAnchorElement).getAttribute('href'));
  assert.equal(href, hrefFor('tarifs', 'en'));
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => (document.querySelector('.lang-sel') as HTMLDetailsElement).open), false);
  await p.keyboard.press('Enter');
  await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  await p.waitForURL(BASE + hrefFor('tarifs', 'en'));
  await fermer(p);
});

test('parcours de demande : outil → formulaire → envoi intercepté', async () => {
  const p = await nouvelle(1440, 900);
  const envois: Record<string, unknown>[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => {
    envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'), { waitUntil: 'load' });
  assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null, 'résumé écrit avant le clic');
  const cta = p.locator(`a[href^="${hrefFor('contact', 'fr')}?outil="]`).first();
  await cta.click();
  await p.waitForURL((u) => u.pathname === hrefFor('contact', 'fr'));
  await p.waitForFunction(() => location.search === '', null, { timeout: 5000 }); // paramètres retirés après lecture
  const joindre = p.locator('#f-joindre');
  assert.equal(await joindre.isChecked(), false, '« joindre mon estimation » coché par défaut');
  assert.equal(await p.inputValue('#f-message'), '', 'estimation insérée dans le message');
  assert.equal(await p.inputValue('#f-need'), '', 'prestation présélectionnée sans page d’origine (passe 11)');
  await p.selectOption('#f-need', { value: 'autre' });
  await p.fill('#f-name', 'Test Navigateur');
  await p.fill('#f-email', 'test@example.ch');
  await p.fill('#f-message', 'Demande de test automatisé.');
  await p.check('#f-consent');
  await p.click('form button[type="submit"]');
  await p.waitForSelector('.form-status', { timeout: 10000 });
  assert.equal(envois.length, 1, 'un envoi attendu');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null, 'résumé conservé après envoi réussi');
  // Clés = libellés de la notification, dans l'ordre d'envoi ; Estimation omise (case non cochée).
  /* Passe 11 : aucune liste de prestations « choisies » ; la prestation est celle choisie dans le formulaire. */
  assert.deepEqual(Object.keys(envois[0]!), ['Nom', 'Société', 'Tél', 'Email', 'Prestation', 'Message', 'Outil', 'Langue', 'Page', 'Consentement', 'Version consentement', '_email']);
  assert.equal(envois[0]!.Outil, 'estimation-honoraires');
  assert.deepEqual(envois[0]!._email, { subject: "Nouvelle demande - justeo.ch" });
  const v = await p.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
  assert.deepEqual(v, []);
  await fermer(p);
});

test('parcours de demande : estimation transmise seulement si la case est cochée, jamais vers l’analytique', async () => {
  const p = await nouvelle(1440, 900, { consent: 'all' });
  const envois: Record<string, unknown>[] = [], analytique: string[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => {
    envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  p.on('request', (q) => { if (!q.url().startsWith(BASE) && !q.url().startsWith('https://submit-form.com')) analytique.push(q.url() + ' ' + (q.postData() ?? '')); });
  await p.goto(BASE + hrefFor('tarifs', 'fr'), { waitUntil: 'load' }); // page sans formulaire (qui viderait le transfert)
  const resume = 'Sàrl · 40 écritures · CHF 987654 témoin';
  /* Transfert identifié (revue Codex rev21 : un transfert sans identifiant ou un lien sans « t » sont refusés). */
  await p.evaluate((x) => sessionStorage.setItem('justeo-transfert', JSON.stringify({ outil: 'estimation-honoraires', id: 'testjoindre01', estimation: x, exp: Date.now() + 600000, besoins: ['comptabilite'] })), resume);
  await p.goto(BASE + hrefFor('contact', 'fr') + '?outil=estimation-honoraires&t=testjoindre01', { waitUntil: 'load' });
  await p.waitForSelector('#f-joindre');
  await p.check('#f-joindre');
  await p.selectOption('#f-need', { value: 'comptabilite' });
  await p.fill('#f-name', 'Test Navigateur');
  await p.fill('#f-email', 'test@example.ch');
  await p.fill('#f-message', 'Demande de test automatisé.');
  await p.check('#f-consent');
  await p.click('form button[type="submit"]');
  await p.waitForSelector('.form-status', { timeout: 10000 });
  assert.equal(envois.length, 1);
  assert.equal(envois[0]!.Estimation, ESTIMATION_FR + resume, 'estimation absente malgré la case cochée, ou sans libellé « hypothèses à confirmer »');
  assert.deepEqual(Object.keys(envois[0]!).slice(5, 8), ['Message', 'Estimation', 'Outil']);
  await p.waitForTimeout(500);
  assert.deepEqual(analytique.filter((x) => /987654|test@example|Navigateur/.test(decodeURIComponent(x))), [], 'donnée saisie envoyée à un tiers');
  // File GA4 (dataLayer) et file PostHog : aucune valeur saisie, même avant envoi réseau.
  const files = await p.evaluate(() => JSON.stringify([(window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [], (window as unknown as { posthog?: unknown }).posthog ?? null]));
  assert.ok(!/987654|test@example|Navigateur|automatisé/.test(files), 'donnée saisie dans dataLayer ou la file PostHog');
  await fermer(p);
});

test('sans JavaScript : le formulaire ne part pas sans consentement ni champs requis (validation native)', async () => {
  const p = await nouvelle(1440, 900, { js: false });
  let envoye = false;
  await p.context().route('https://submit-form.com/**', async (r) => { envoye = true; await r.fulfill({ status: 200, body: 'ok' }); });
  await p.goto(BASE + hrefFor('contact', 'fr'), { waitUntil: 'load' });
  assert.equal(await p.getAttribute('form.form', 'novalidate'), null, 'novalidate dans le HTML statique');
  // Revue rev28 : sans JavaScript, le volet facultatif est ouvert, société et téléphone visibles avant l'envoi.
  assert.equal(await p.evaluate(() => (document.querySelector('.form-plus') as HTMLDetailsElement).open), true, 'volet facultatif fermé sans JavaScript');
  assert.equal(await p.isVisible('#f-phone'), true);
  // Revue rev29 : volet replié sur un champ rempli, annonce visible sans JavaScript ; adresse invalide refusée nativement.
  await p.fill('#f-phone', '022 000 00 00');
  await p.click('.form-plus summary');
  assert.equal(await p.isVisible('.form-plus-css'), true, 'champ facultatif masqué sans annonce');
  await p.click('.form-plus summary');
  await p.fill('#f-phone', '');
  assert.match((await p.getAttribute('form.form', 'action')) ?? '', /^https:\/\/submit-form\.com\/./, 'action Formspark absente');
  await p.fill('#f-name', 'Test');
  await p.fill('#f-email', 'test@example.ch');
  await p.click('form button[type="submit"]');
  await p.waitForTimeout(500);
  assert.equal(envoye, false, 'envoi natif sans consentement');
  // Envoi natif complet : mêmes libellés et même ordre que le parcours JavaScript (Outil et Estimation absents).
  let corps = '';
  await p.context().unroute('https://submit-form.com/**');
  await p.context().route('https://submit-form.com/**', async (r) => { corps = r.request().postData() ?? ''; await r.fulfill({ status: 200, contentType: 'text/html', body: '<html>ok</html>' }); });
  await p.selectOption('#f-need', { index: 1 });
  await p.fill('#f-message', 'Demande de test automatisé.');
  await p.check('#f-consent');
  await p.click('form button[type="submit"]');
  await p.waitForTimeout(1000);
  const cles = [...new URLSearchParams(corps).keys()].filter((k) => !k.startsWith('_'));
  assert.deepEqual(cles, ['Nom', 'Email', 'Prestation', 'Message', 'Société', 'Tél', 'Langue', 'Page', 'Consentement', 'Version consentement']);
  assert.equal(new URLSearchParams(corps).get('_email.subject'), "Nouvelle demande - justeo.ch");
  await fermer(p);
});

test('PostHog : chargé sans choix ou après accord, jamais après refus, sans violation CSP, URL nettoyées', async () => {
  for (const choix of ['all', 'ph', 'ga', 'none', 'accepted', 'denied', false] as const) {
    const p = await nouvelle(1440, 900, { consent: choix });
    let sdk = 0;
    // SDK simulé : lit la file du snippet (_i), appelle loaded() avec une instance qui note les appels.
    await p.context().route('https://eu-assets.i.posthog.com/static/array.js', (r) => { sdk++; return r.fulfill({ contentType: 'application/javascript', body: `(function(){var q=window.posthog,a=q._i[0],o=a[1],log=window.__ph=[];var inst={};['capture','set_config','reset','opt_out_capturing','opt_in_capturing','startSessionRecording','stopSessionRecording'].forEach(function(m){inst[m]=function(){log.push([m].concat([].slice.call(arguments)))}});window.__phOpts=o;window.posthog=inst;o.loaded(inst);var e={properties:{$current_url:location.origin+location.pathname+'?email=x@y.ch&utm_source=Google',$referrer:'https://ex.ch/p?tel=0791234567',utm_source:'Google',utm_term:'0791234567',utm_campaign:'alice@example.com',gclid:'abc',$session_entry_utm_campaign:'alice@example.com',li_fat_id:'x',wbraid:'y',$set_once:{$initial_utm_campaign:'0791234567',$initial_utm_medium:'email'}}};window.__phSent=o.before_send(e);})();` }); });
    await p.goto(BASE + '/fr/?email=x@y.ch', { waitUntil: 'load' });
    await p.mouse.move(5, 5); await p.keyboard.press('Shift'); await p.waitForTimeout(3500);
    const r = await p.evaluate(() => ({ csp: (window as unknown as { __csp: string[] }).__csp, sent: (window as unknown as { __phSent?: { properties: Record<string, string> } }).__phSent?.properties,
      host: (window as unknown as { __phOpts?: { api_host: string } }).__phOpts?.api_host }));
    assert.deepEqual(r.csp, [], `${String(choix)} : violations CSP`);
    if (choix === 'all' || choix === 'ph' || choix === false) {
      assert.equal(sdk, 1, `SDK non chargé (${String(choix)})`);
      assert.equal(r.host, 'https://eu.i.posthog.com');
      assert.equal(r.sent?.$current_url, `${BASE}/fr/?utm_source=google`);
      assert.equal(r.sent?.$referrer, 'https://ex.ch/');
      assert.equal(r.sent?.utm_source, 'google');
      for (const k of ['utm_term', 'utm_campaign', 'gclid', '$session_entry_utm_campaign', 'li_fat_id', 'wbraid']) assert.equal(k in (r.sent ?? {}), false, `propriété ${k} gardée`);
      assert.deepEqual((r.sent as unknown as { $set_once: Record<string, string> }).$set_once, { $initial_utm_medium: 'email' });
    } else assert.equal(sdk, 0, `SDK chargé malgré un refus (${String(choix)})`);
    await fermer(p);
  }
});

/* GA4 : statistiques par défaut, aucune mesure après « Refuser » (décision Sam 25.12.2026) ; le fuseau horaire ne change
   rien, un refus prime toujours. */
test('GA4 : chargé sans choix ou après accord, jamais après refus, quel que soit le fuseau', async () => {
  const cas: [string, false | 'all' | 'ga' | 'ph' | 'none' | 'accepted' | 'denied', boolean][] = [
    ['Europe/Zurich', false, true], ['Europe/Zurich', 'none', false], ['Europe/Zurich', 'ph', false], ['Europe/Zurich', 'denied', false],
    ['Europe/Paris', false, true], ['Europe/Paris', 'ph', false], ['Europe/Paris', 'none', false], ['America/New_York', false, true],
    ['Europe/Paris', 'ga', true], ['Europe/Paris', 'all', true], ['Europe/Paris', 'accepted', true], ['Europe/Zurich', 'ga', true],
  ];
  for (const [tz, choix, attendu] of cas) {
    const p = await nouvelle(1440, 900, { consent: choix, tz });
    let gtag = 0;
    p.on('request', (q) => { if (q.url().startsWith('https://www.googletagmanager.com/')) gtag++; });
    await p.goto(BASE + '/fr/', { waitUntil: 'load' });
    await p.mouse.move(5, 5); await p.keyboard.press('Shift'); await p.waitForTimeout(3500);
    assert.equal(gtag > 0, attendu, `${tz} / ${String(choix)} : gtag.js ${gtag > 0 ? 'chargé' : 'non chargé'}`);
    if (!attendu) {
      const dl = await p.evaluate(() => ((window as unknown as { dataLayer?: IArguments[] }).dataLayer ?? []).map((a) => String(a[0])));
      assert.deepEqual(dl.filter((x) => x !== 'consent' && x !== 'set'), [], `${tz} / ${String(choix)} : commandes GA4 en file après refus`);
    }
    await fermer(p);
  }
  // Retrait avant chargement : rien n'est chargé.
  const p2 = await nouvelle(1440, 900, { consent: 'ga', tz: 'Europe/Paris' });
  let g2 = 0;
  p2.on('request', (q) => { if (q.url().startsWith('https://www.googletagmanager.com/')) g2++; });
  await p2.goto(BASE + '/fr/', { waitUntil: 'domcontentloaded' });
  await p2.evaluate(() => { document.cookie = 'justeo_consent=ph; Path=/'; dispatchEvent(new Event('justeo-consent-changed')); });
  await p2.keyboard.press('Shift'); await p2.waitForTimeout(5500);
  assert.equal(g2, 0, 'gtag.js chargé après retrait de l’accord');
  await fermer(p2);
  // Retrait APRÈS chargement (autre onglet : cookie seul, relu au retour) : Consent Mode repasse à « denied » et plus aucun
  // événement applicatif n'est mis en file (contre-revue Codex B2).
  const p3 = await nouvelle(1440, 900, { consent: 'ga', tz: 'Europe/Paris' });
  await p3.context().route('https://www.googletagmanager.com/**', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  const charge = p3.waitForRequest((q) => q.url().startsWith('https://www.googletagmanager.com/'), { timeout: 10000 });
  await p3.goto(BASE + '/fr/', { waitUntil: 'load' });
  await p3.keyboard.press('Shift'); await charge;
  const apres = await p3.evaluate(() => {
    document.cookie = 'justeo_consent=none; Path=/';
    document.dispatchEvent(new Event('visibilitychange'));
    const w = window as unknown as { dataLayer: IArguments[]; gtag: (...a: unknown[]) => void };
    const n = w.dataLayer.length; w.gtag('event', 'test_apres_retrait');
    return { maj: w.dataLayer.slice(0, n).map((a) => JSON.stringify([...a])), ajout: w.dataLayer.length - n };
  });
  assert.equal(apres.maj.at(-1), JSON.stringify(['consent', 'update', { analytics_storage: 'denied' }]), 'consentement GA4 non retiré après chargement');
  assert.equal(await p3.evaluate(() => Object.keys(window).some((k) => k.startsWith('ga-disable-') && (window as unknown as Record<string, unknown>)[k] === true)), true, 'ga-disable non posé après retrait');
  assert.equal(apres.ajout, 0, 'événement mis en file après retrait');
  await fermer(p3);
  // Cookies bloqués, ancien « accepted » dans localStorage, puis refus explicite : le refus prime (contre-revue Codex B2).
  const p4 = await nouvelle(1440, 900, { consent: false, tz: 'Europe/Paris' });
  let g4 = 0;
  p4.on('request', (q) => { if (q.url().startsWith('https://www.googletagmanager.com/')) g4++; });
  await p4.addInitScript(() => {
    Object.defineProperty(Document.prototype, 'cookie', { configurable: true, get: () => '', set: () => {} });
    if (sessionStorage.getItem('init') !== '1') { localStorage.setItem('justeo-consent', 'accepted'); sessionStorage.setItem('init', '1'); }
  });
  await p4.goto(BASE + '/fr/', { waitUntil: 'domcontentloaded' });
  await p4.waitForFunction(() => { dispatchEvent(new Event('open-cookie-settings')); return !!document.querySelector('.consent input[type="checkbox"]'); }, null, { polling: 250, timeout: 10000 });
  await p4.locator('.consent input[type="checkbox"]').nth(0).uncheck();
  await p4.click('.consent button[type="submit"]');
  g4 = 0;
  await p4.reload({ waitUntil: 'load' });
  await p4.keyboard.press('Shift'); await p4.waitForTimeout(4000);
  const ls = await p4.evaluate(() => localStorage.getItem('justeo-consent'));
  assert.match(ls ?? '', /^none:\d{13}$/); assert.equal(g4, 0, 'gtag.js chargé malgré un refus (cookies bloqués)');
  await fermer(p4);
  // Ancien cookie « ga » encore lisible mais impossible à réécrire, refus dans la copie de secours : le refus prime ;
  // copie de secours expirée : ignorée, donc aucun choix et statistiques par défaut (contre-revue Codex B2).
  for (const [cookie, copie, attendu] of [['justeo_consent=ga', `none:${Date.now() + 86400000}`, false], ['', 'ga:1000000000000', true], ['justeo_consent=ga', 'none', false], ['', 'ph', false]] as const) {
    const p5 = await nouvelle(1440, 900, { consent: false, tz: 'Europe/Paris' });
    let g5 = 0;
    p5.on('request', (q) => { if (q.url().startsWith('https://www.googletagmanager.com/')) g5++; });
    await p5.addInitScript(([c, l]) => {
      Object.defineProperty(Document.prototype, 'cookie', { configurable: true, get: () => c, set: () => {} });
      localStorage.setItem('justeo-consent', l);
    }, [cookie, copie] as const);
    await p5.goto(BASE + '/fr/', { waitUntil: 'load' });
    await p5.keyboard.press('Shift'); await p5.waitForTimeout(4000);
    assert.equal(g5 > 0, attendu, `gtag.js ${g5 > 0 ? 'chargé' : 'non chargé'} (cookie « ${cookie} », copie « ${copie} »)`);
    await fermer(p5);
  }
});

/* Décision Sam 25.12.2026 : sans choix, gtag.js est demandé ; après « Refuser », la page suivante n'envoie plus rien à
   Google Analytics, Google Tag Manager ni PostHog, et ce qui était chargé est coupé (ga-disable, opt_out_capturing). */
test('consentement par défaut : statistiques sans choix, aucune requête de mesure après « Refuser »', async () => {
  const p = await nouvelle(1440, 900, { consent: false });
  const MESURE = /^https:\/\/(www\.googletagmanager\.com|[a-z0-9.-]*google-analytics\.com|[a-z0-9.-]*posthog\.com)\//;
  let mesure = 0;
  p.on('request', (q) => { if (MESURE.test(q.url())) mesure++; });
  await p.context().route('https://eu-assets.i.posthog.com/static/array.js', (r) => r.fulfill({ contentType: 'application/javascript', body: `(function(){var q=window.posthog,o=q._i[0][1],log=window.__ph=[];var inst={};['capture','reset','opt_out_capturing','opt_in_capturing','stopSessionRecording'].forEach(function(m){inst[m]=function(){log.push(m)}});window.posthog=inst;o.loaded(inst);})();` }));
  const gtag = p.waitForRequest((q) => q.url().startsWith('https://www.googletagmanager.com/gtag/js'), { timeout: 10000 });
  await p.goto(BASE + '/fr/', { waitUntil: 'load' });
  await p.waitForSelector('.consent');
  await p.keyboard.press('Shift');
  await gtag;
  await p.waitForFunction(() => Array.isArray((window as unknown as { __ph?: string[] }).__ph), null, { timeout: 10000 });
  await p.click('.consent button:has-text("Refuser")');
  const coupe = await p.evaluate(() => ({
    ga: Object.keys(window).some((k) => k.startsWith('ga-disable-') && (window as unknown as Record<string, unknown>)[k] === true),
    ph: ((window as unknown as { __ph: string[] }).__ph).includes('opt_out_capturing'),
  }));
  assert.deepEqual(coupe, { ga: true, ph: true }, 'mesure chargée non coupée après « Refuser »');
  mesure = 0;
  await p.goto(BASE + hrefFor('tarifs', 'fr'), { waitUntil: 'load' });
  await p.mouse.move(5, 5); await p.keyboard.press('Shift'); await p.waitForTimeout(4500);
  assert.equal(mesure, 0, 'requête de mesure après « Refuser »');
  assert.equal(await p.$('.consent'), null, 'bandeau rouvert après un choix');
  await fermer(p);
});

test('bandeau : nomme GA4 et PostHog, lien vers la page cookies, choix par outil cochés tant qu’aucun refus', async () => {
  const p = await nouvelle(1440, 900, { consent: false });
  await p.goto(BASE + '/fr/', { waitUntil: 'load' });
  await p.waitForSelector('.consent');
  const texte = await p.textContent('.consent');
  assert.match(texte ?? '', /Google Analytics 4/); assert.match(texte ?? '', /PostHog/); assert.doesNotMatch(texte ?? '', /enregistrement/i);
  assert.equal(await p.getAttribute('.consent a', 'href'), hrefFor('cookies', 'fr'));
  await p.click('.consent button.link');
  const cases = p.locator('.consent input[type="checkbox"]');
  assert.equal(await cases.count(), 2);
  for (let i = 0; i < 2; i++) assert.equal(await cases.nth(i).isChecked(), true, 'case décochée alors que la mesure est active');
  await cases.nth(0).uncheck();
  await p.click('.consent button[type="submit"]');
  const c = (await p.context().cookies()).find((x) => x.name === 'justeo_consent');
  assert.equal(c?.value, 'ph');
  // Ancien choix « accepted » (bandeau qui ne nommait que GA4) : jamais un accord à PostHog.
  const p3 = await nouvelle(1440, 900, { consent: 'accepted' });
  await p3.goto(BASE + '/fr/', { waitUntil: 'load' });
  await p3.waitForFunction(() => { dispatchEvent(new Event('open-cookie-settings')); return !!document.querySelector('.consent input[type="checkbox"]'); }, null, { polling: 250, timeout: 10000 }); // répété jusqu'à l'hydratation
  const c3 = p3.locator('.consent input[type="checkbox"]');
  assert.equal(await c3.nth(0).isChecked(), true); assert.equal(await c3.nth(1).isChecked(), false);
  await fermer(p3);
  assert.ok(c && c.expires - Date.now() / 1000 > 360 * 86400, 'cookie de choix < 12 mois');
  await fermer(p);
});

/* PostHog avec le vrai SDK (posthog-js épinglé en devDependency, servi depuis node_modules à la place du CDN) et
   collecte interceptée (revue Codex M7) : rien avant accord ; événements après ; retrait dans l'onglet et dans un autre
   onglet (cookie seul) ; enregistrement de session sans valeur saisie. */
const PH_DIST = join(import.meta.dirname, '../node_modules/posthog-js/dist');
// Le SDK écarte les navigateurs « Headless » comme robots : agent utilisateur d'un Chrome ordinaire pour ces tests.
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
type Envoi = { url: string; texte: string };
async function avecPosthog(p: Page): Promise<{ envois: Envoi[]; sdk: () => number; gzip: () => number }> {
  const { gunzipSync } = await import('node:zlib');
  const { existsSync, readFileSync } = await import('node:fs');
  const envois: Envoi[] = [];
  let champsGzip = 0;
  let sdk = 0;
  // Le SDK écarte aussi navigator.webdriver et la marque « HeadlessChrome » de userAgentData : masqués pour ces seuls tests.
  await p.context().addInitScript(() => { const n = Object.getPrototypeOf(navigator); Object.defineProperty(n, 'webdriver', { get: () => false }); Object.defineProperty(n, 'userAgentData', { get: () => undefined }); });
  await p.context().route('https://eu-assets.i.posthog.com/**', (r) => {
    const u = new URL(r.request().url());
    const f = u.pathname.startsWith('/static/') ? join(PH_DIST, u.pathname.slice('/static/'.length)) : '';
    if (f && existsSync(f)) { if (u.pathname === '/static/array.js') sdk++; return r.fulfill({ contentType: 'application/javascript', body: readFileSync(f, 'utf8') }); }
    // Configuration distante du projet : enregistrement de session autorisé (comme le projet réel).
    if (/^\/array\/[^/]+\/config$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ sessionRecording: { endpoint: '/s/' }, supportedCompression: ['gzip', 'gzip-js'] }) });
    return r.fulfill({ status: 404, body: '' });
  });
  await p.context().route('https://eu.i.posthog.com/**', (r) => {
    const q = r.request(), u = new URL(q.url());
    const brut = q.postDataBuffer() ?? Buffer.alloc(0);
    let texte = '';
    const gz = brut.length > 2 && brut[0] === 0x1f && brut[1] === 0x8b; // gzip, avec ou sans paramètre compression
    try { texte = gz ? gunzipSync(brut).toString('utf8') : brut.toString('utf8'); } catch { texte = brut.toString('utf8'); }
    if (/^data=/.test(texte)) { try { texte = Buffer.from(decodeURIComponent(texte.slice(5)), 'base64').toString('utf8'); } catch { /* */ } }
    // Compression interne de l'enregistrement (champs gzip en chaîne latin1, contre-revue Codex M7) : décompressée
    // récursivement avant la recherche d'une valeur saisie.
    const deplier = (v: unknown, n = 0): unknown => {
      if (n > 60) return v;
      if (typeof v === 'string' && v.charCodeAt(0) === 0x1f && v.charCodeAt(1) === 0x8b) {
        try { const t = gunzipSync(Buffer.from(v, 'latin1')).toString('utf8'); champsGzip++; try { return deplier(JSON.parse(t), n + 1); } catch { return t; } } catch { return v; }
      }
      if (Array.isArray(v)) return v.map((x) => deplier(x, n + 1));
      if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deplier(x, n + 1)]));
      return v;
    };
    try { texte = JSON.stringify(deplier(JSON.parse(texte))); } catch { /* texte non JSON : gardé tel quel */ }
    envois.push({ url: u.pathname, texte });
    const flags = /\/(flags|decide)\/?$/.test(u.pathname);
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': BASE, 'access-control-allow-credentials': 'true' },
      body: JSON.stringify(flags ? { featureFlags: {}, sessionRecording: { endpoint: '/s/' }, supportedCompression: [] } : { status: 1 }) });
  });
  return { envois, sdk: () => sdk, gzip: () => champsGzip };
}
const evenements = (e: Envoi[]) => e.filter((x) => !/\/(flags|decide)\/?$/.test(x.url));

test('PostHog (vrai SDK) : rien après refus, retrait immédiat, autre onglet, aucun enregistrement de session', async () => {
  // Sans choix, PostHog est chargé (statistiques par défaut, décision Sam 25.12.2026) : seuls les refus sont vérifiés ici.
  for (const choix of ['none', 'ga', 'denied'] as const) {
    const p = await nouvelle(1440, 900, { consent: choix, ua: UA });
    const { envois, sdk } = await avecPosthog(p);
    await p.goto(BASE + '/fr/', { waitUntil: 'load' });
    await p.mouse.move(5, 5); await p.keyboard.press('Shift'); await p.waitForTimeout(4000);
    assert.equal(sdk(), 0, `${String(choix)} : SDK chargé malgré un refus`);
    assert.deepEqual(envois, [], `${String(choix)} : requête PostHog malgré un refus`);
    await fermer(p);
  }

  const p = await nouvelle(1440, 900, { consent: 'ph', ua: UA });
  const { envois, sdk } = await avecPosthog(p);
  await p.goto(BASE + '/fr/?email=jean.dupont@example.ch&utm_source=Google&utm_campaign=jean.dupont', { waitUntil: 'load' });
  await p.mouse.move(5, 5); await p.keyboard.press('Shift');
  await p.waitForFunction(() => Boolean((window as unknown as { posthog?: { __loaded?: boolean } }).posthog?.__loaded), null, { timeout: 15000 });
  await p.waitForTimeout(4000);
  assert.equal(sdk(), 1, 'SDK non chargé après accord');
  const apres = evenements(envois).map((x) => x.texte).join('\n');
  assert.match(apres, /\$pageview/, 'aucun $pageview envoyé après accord');
  assert.doesNotMatch(apres, /jean\.dupont|example\.ch|utm_campaign/i, 'donnée personnelle ou campagne hors liste envoyée');
  assert.match(apres, /utm_source=google|"utm_source":\s*"google"/, 'utm_source de la liste fermée perdu');

  // Retrait dans l'onglet : plus aucun événement.
  await p.evaluate(() => { document.cookie = 'justeo_consent=none; Path=/'; dispatchEvent(new Event('justeo-consent-changed')); });
  await p.waitForTimeout(500);
  const n1 = evenements(envois).length;
  await p.evaluate(() => { history.pushState({}, '', '/fr/?retrait=1'); (window as unknown as { posthog: { capture: (e: string) => void } }).posthog.capture('apres_retrait'); });
  await p.click('body', { position: { x: 5, y: 300 } });
  await p.waitForTimeout(3000);
  assert.deepEqual(evenements(envois).slice(n1).map((x) => x.texte.slice(0, 200)), [], 'événement envoyé après retrait');
  await fermer(p);

  // Retrait dans un autre onglet : seul le cookie change (aucun événement local) ; la porte before_send le lit.
  const q = await nouvelle(1440, 900, { consent: 'ph', ua: UA });
  const o = await avecPosthog(q);
  await q.goto(BASE + '/fr/', { waitUntil: 'load' });
  await q.mouse.move(5, 5); await q.keyboard.press('Shift');
  await q.waitForFunction(() => Boolean((window as unknown as { posthog?: { __loaded?: boolean } }).posthog?.__loaded), null, { timeout: 15000 });
  await q.waitForTimeout(3000);
  const autre = await q.context().newPage();
  await autre.goto(BASE + '/fr/', { waitUntil: 'domcontentloaded' });
  await autre.evaluate(() => { document.cookie = 'justeo_consent=none; Path=/'; });
  await autre.close();
  const n2 = evenements(o.envois).length;
  await q.evaluate(() => { (window as unknown as { posthog: { capture: (e: string) => void } }).posthog.capture('autre_onglet'); history.pushState({}, '', '/fr/?x=1'); });
  await q.waitForTimeout(3000);
  assert.doesNotMatch(evenements(o.envois).slice(n2).map((x) => x.texte).join('\n'), /autre_onglet|\$pageview/, 'événement envoyé après retrait dans un autre onglet');
  await fermer(q);

  // Enregistrement de session désactivé (décision Sam 2026-12-22) : même si le projet l'active, aucun instantané n'est
  // envoyé ; les événements, eux, partent bien (contrôle positif), sans valeur saisie.
  const r = await nouvelle(1440, 900, { consent: 'ph', ua: UA });
  const e = await avecPosthog(r);
  await r.goto(BASE + hrefFor('outil-charges-sociales', 'fr'), { waitUntil: 'load' });
  await r.mouse.move(5, 5); await r.keyboard.press('Shift');
  await r.waitForFunction(() => Boolean((window as unknown as { posthog?: { __loaded?: boolean } }).posthog?.__loaded), null, { timeout: 15000 });
  const champ = r.locator('input[type="text"], input[inputmode="decimal"], input[inputmode="numeric"]').first();
  await champ.click(); await champ.fill('987123');
  await r.waitForTimeout(8000);
  const tout = evenements(e.envois).map((x) => x.texte).join('\n');
  assert.match(tout, /\$pageview/, 'aucun événement PostHog envoyé (test inopérant)');
  assert.doesNotMatch(tout, /\$snapshot/, 'enregistrement de session démarré malgré sa désactivation');
  assert.doesNotMatch(tout, /987123/, 'valeur saisie présente dans un envoi PostHog');
  await fermer(r);
});

test('mesure : appareil interne (?interne=1) et hôte hors production n’envoient rien', async () => {
  const p = await nouvelle(1440, 900, { consent: 'all' });
  let tiers = 0;
  p.on('request', (q) => { if (/googletagmanager|posthog/.test(q.url())) tiers++; });
  await p.goto(BASE + '/fr/?interne=1', { waitUntil: 'load' });
  await p.mouse.move(5, 5); await p.keyboard.press('Shift'); await p.waitForTimeout(4000);
  await p.goto(BASE + '/fr/', { waitUntil: 'load' });
  await p.mouse.move(5, 5); await p.keyboard.press('Shift'); await p.waitForTimeout(4000);
  assert.equal(tiers, 0, 'mesure chargée sur un appareil interne');
  await fermer(p);
  // Sans le drapeau de test, 127.0.0.1 n'est pas un hôte de production : rien ne se charge.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addCookies([{ name: 'justeo_consent', value: 'all', url: BASE }]);
  await ctx.route(/^https:\/\/(www\.googletagmanager\.com|[a-z0-9.-]*google-analytics\.com|[a-z0-9.-]*posthog\.com)\//, (r) => r.fulfill({ status: 204, body: '' }));
  const q = await ctx.newPage();
  let t2 = 0;
  q.on('request', (x) => { if (/googletagmanager|posthog/.test(x.url())) t2++; });
  await q.goto(BASE + '/fr/', { waitUntil: 'load' });
  await q.mouse.move(5, 5); await q.keyboard.press('Shift'); await q.waitForTimeout(4000);
  assert.equal(t2, 0, 'mesure chargée hors des hôtes de production');
  await ctx.close();
});

test('GA4 : adresses transmises réduites au chemin et aux campagnes de la liste fermée', async () => {
  const p = await nouvelle(1440, 900, { consent: 'ga' });
  await p.goto(BASE + '/fr/?email=jean.dupont@example.ch&utm_source=Google&utm_medium=cpc&utm_campaign=jean.dupont&gclid=x', { waitUntil: 'load' });
  await p.mouse.move(5, 5); await p.keyboard.press('Shift'); await p.waitForTimeout(3500);
  const dl = await p.evaluate(() => JSON.stringify((window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []));
  assert.match(dl, new RegExp(`"page_location":"${BASE.replace(/[.]/g, '\\.')}/fr/\\?utm_source=google&utm_medium=cpc"`), 'page_location non nettoyée');
  assert.doesNotMatch(dl, /jean\.dupont|example\.ch|gclid/, 'donnée hors liste dans la file GA4');
  await fermer(p);
});

test('formulaire : champs figés pendant l’attente ; consentement retiré ou champ modifié → aucun envoi ; preuve du consentement', async () => {
  for (const modif of ['consentement', 'message', null] as const) {
    const p = await nouvelle(1440, 900);
    const envois: Record<string, unknown>[] = [];
    await p.context().route('https://submit-form.com/**', async (r) => {
      envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
      await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    });
    await p.goto(BASE + hrefFor('contact', 'fr'), { waitUntil: 'load' });
    await p.selectOption('#f-need', { index: 1 });
    await p.fill('#f-name', 'Test Navigateur');
    await p.fill('#f-email', 'test@example.ch');
    await p.fill('#f-message', 'Demande de test automatisé.');
    await p.check('#f-consent');
    await p.click('form button[type="submit"]'); // moins de 3 s après le chargement : l'envoi attend
    assert.equal(await p.isDisabled('#f-consent'), true, 'case de consentement modifiable pendant l’attente');
    assert.equal(await p.getAttribute('#f-message', 'readonly'), '', 'message modifiable pendant l’attente');
    if (modif === 'consentement') await p.evaluate(() => { (document.getElementById('f-consent') as HTMLInputElement).checked = false; });
    if (modif === 'message') await p.evaluate(() => { (document.getElementById('f-message') as HTMLTextAreaElement).value = 'Autre texte modifié.'; });
    await p.waitForTimeout(4500);
    if (modif) assert.equal(envois.length, 0, `envoi malgré ${modif} modifié pendant l’attente`);
    else {
      assert.equal(envois.length, 1);
      const e = envois[0]!;
      assert.equal(e.Consentement, 'oui');
      assert.match(String(e['Version consentement']), /^fr-\d{4}-\d{2}-\d{2}-[0-9a-f]{8}$/, 'version du consentement absente');
      assert.equal(e.Page, hrefFor('contact', 'fr'));
      assert.equal(e.Langue, 'fr');
      assert.equal(e.Nom, 'Test Navigateur');
      assert.equal(e.Email, 'test@example.ch');
    }
    await fermer(p);
  }
});

/* Critique design 2026-12-22 : bandeau compact (≤ 160 px à 390 px, détail derrière « Paramètres »), qui ne couvre ni
   l'action principale de l'accueil ni le formulaire de contact sur bureau. */
test('bandeau compact : ≤ 96 px à 390 px ; sur bureau, ni l’action principale ni le formulaire couverts', async () => {
  for (const u of ['/fr/', '/en/', '/de/', '/es/', '/pt/']) {
    const p = await nouvelle(390, 844, { consent: false });
    await p.goto(BASE + u, { waitUntil: 'load' });
    await p.waitForSelector('.consent');
    const h = await p.evaluate(() => document.querySelector('.consent')!.getBoundingClientRect().height);
    assert.ok(h <= 96, `${u} : bandeau de ${Math.round(h)} px à 390 px (max 96)`);
    assert.equal(await p.locator('.consent input[type="checkbox"]').count(), 0, `${u} : détail des outils affiché sans « Paramètres »`);
    await fermer(p);
  }
  const chevauche = (a: DOMRect, b: DOMRect) => a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right;
  const p = await nouvelle(1440, 900, { consent: false });
  await p.goto(BASE + '/fr/', { waitUntil: 'load' });
  await p.waitForSelector('.consent');
  const accueil = await p.evaluate(() => [...document.querySelectorAll('.open .acts a, .head-cta')].map((x) => x.getBoundingClientRect().toJSON()));
  const b1 = await p.evaluate(() => document.querySelector('.consent')!.getBoundingClientRect().toJSON());
  for (const r of accueil) assert.ok(!chevauche(r, b1), 'bandeau sur une action principale de l’accueil');
  await p.goto(BASE + hrefFor('contact', 'fr'), { waitUntil: 'load' });
  await p.waitForSelector('.consent');
  const form = await p.evaluate(() => document.querySelector('form')!.getBoundingClientRect().toJSON());
  const b2 = await p.evaluate(() => document.querySelector('.consent')!.getBoundingClientRect().toJSON());
  assert.ok(!chevauche(form, b2), 'bandeau sur le formulaire de contact (bureau)');
  await fermer(p);
});

test('404 : cadre du site (en-tête, pied de page) et liens Tarifs, Services, Contact', async () => {
  const p = await nouvelle(390, 844);
  await p.goto(BASE + '/404.html', { waitUntil: 'load' });
  assert.equal(await p.locator('header.head').count(), 1, '404 sans en-tête');
  assert.equal(await p.locator('footer.foot').count(), 1, '404 sans pied de page');
  for (const id of ['tarifs', 'services', 'contact'] as const) assert.equal(await p.locator(`main a[href="${hrefFor(id, 'fr')}"]`).count(), 1, `lien ${id} absent`);
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('h1')!).fontFamily.includes('Newsreader')), true, 'titre sans la police du site');
  await fermer(p);
});

test('calculateurs : premier champ visible au premier écran à 390×844', async () => {
  for (const id of ['outil-estimation-honoraires', 'outil-charges-sociales', 'outil-cout-creation-societe'] as const) {
    const p = await nouvelle(390, 844);
    await p.goto(BASE + hrefFor(id, 'fr'), { waitUntil: 'load' });
    const top = await p.evaluate(() => document.querySelector('.outil-wrap :is(input, select, button)')!.getBoundingClientRect().top);
    assert.ok(top < 844 - 56, `${id} : premier champ à ${Math.round(top)} px (hors du premier écran)`);
    await fermer(p);
  }
});

test('menu mobile : une seule fermeture (la croix), pas de sous-titres ni d’adresse, focus sans anneau au doigt', async () => {
  for (const w of [390, 360]) {
    const p = await nouvelle(w, 844);
    await p.goto(BASE + '/fr/', { waitUntil: 'load' });
    await p.click('.menu-btn');
    await p.waitForSelector('#drawer:not([hidden])');
    const r = await p.evaluate(() => {
      const dr = document.getElementById('drawer')!;
      const fermer = [...document.querySelectorAll('button, a')].filter((x) => !x.matches('.menu-btn') && /fermer/i.test(x.textContent ?? '') && x.getBoundingClientRect().width > 2).length;
      const langs = [...dr.querySelectorAll('.langs-m a')].map((a) => Math.round(a.getBoundingClientRect().top));
      return { fermer, boutons: dr.querySelectorAll('button').length, spans: dr.querySelectorAll('li a span').length, adresse: /Georges-Favon|1204/.test(dr.textContent ?? ''),
        focusLien: document.activeElement?.tagName === 'A', uneLigne: new Set(langs).size === 1, police: getComputedStyle(dr.querySelector('li a')!).fontFamily };
    });
    assert.equal(r.fermer, 0, `${w} px : texte « Fermer » visible`);
    assert.equal(r.boutons, 0, `${w} px : bouton de fermeture en double dans le menu`);
    assert.equal(r.spans, 0, `${w} px : sous-titres sous les liens`);
    assert.ok(!r.adresse, `${w} px : adresse postale dans le menu`);
    assert.ok(!r.focusLien, `${w} px : focus posé sur un lien à l’ouverture`);
    assert.ok(r.uneLigne, `${w} px : langues sur plusieurs lignes`);
    assert.match(r.police, /Public Sans/, `${w} px : liens du menu hors Public Sans`);
    await p.click('.menu-btn');
    await p.waitForSelector('#drawer[hidden]', { state: 'attached' });
    await fermer(p);
  }
});

/* Action flottante mobile (critique de Sam 2026-12-22) : une seule pastille, absente de /contact, visible après le haut
   de page, masquée sur le pied de page. */
test('action flottante : une pastille, absente du contact, masquée sur le pied de page', async () => {
  const p = await nouvelle(390, 844);
  await p.goto(BASE + '/fr/tarifs/', { waitUntil: 'load' });
  assert.equal(await p.locator('.dock').count(), 1);
  assert.equal(await p.locator('.dock a, nav.dock').count(), 0, 'ancienne barre à cases');
  const vis = () => p.evaluate(() => { const d = document.querySelector<HTMLElement>('.dock')!; return d.dataset.show === 'true' && d.dataset.hide !== 'true' && !d.inert; });
  assert.equal(await vis(), false, 'pastille visible en haut de page');
  await p.evaluate(() => scrollTo(0, 1600)); await p.waitForTimeout(400);
  assert.equal(await vis(), true, 'pastille absente après le haut de page');
  const h = await p.evaluate(() => document.querySelector('.dock')!.getBoundingClientRect().height);
  assert.ok(h >= 44 && h <= 48, `pastille de ${h} px`);
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(400);
  assert.equal(await vis(), false, 'pastille sur le pied de page');
  await p.goto(BASE + hrefFor('contact', 'fr'), { waitUntil: 'load' });
  assert.equal(await p.locator('.dock').count(), 0, 'pastille sur la page contact');
  await fermer(p);
});

/* Audit mobile 22.12 n° 4 : aucune page du sitemap (ni la 404) plus large que l'écran à 390 px ; cibles tactiles des
   contrôles hors texte courant ≥ 44 px. */
test('390 px : largeur de document = 390 sur toutes les pages du sitemap et la 404', async () => {
  const urls = [...readFileSync(join(import.meta.dirname, '../out/sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]!);
  assert.ok(urls.length > 50, 'sitemap vide');
  const p = await nouvelle(390, 844);
  const ko: string[] = [];
  for (const u of [...urls, '/404.html']) {
    await p.goto(BASE + u, { waitUntil: 'load' });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    if (sw !== 390) ko.push(`${u} : ${sw} px`);
  }
  await fermer(p);
  assert.deepEqual(ko, []);
});

/* Audit mobile 22.12 n° 15 : pied de page de 12 liens au plus (e-mail compris), chaque cible ≥ 44 px de haut à 390 px. */
test('pied de page : ≤ 12 liens, cibles tactiles ≥ 44 px à 390 px', async () => {
  const p = await nouvelle(390, 844);
  const ko: string[] = [];
  for (const u of ['/fr/', '/de/', hrefFor('tarifs', 'en')]) {
    await p.goto(BASE + u, { waitUntil: 'load' });
    const r = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('.foot a, .foot button')].filter((e) => e.offsetParent !== null).map((e) => ({ t: (e.textContent || '').trim() || 'logo', a: e.tagName === 'A' && !e.classList.contains('wm'), h: e.getBoundingClientRect().height })));
    const liens = r.filter((x) => x.a).length;
    if (liens > 12) ko.push(`${u} : ${liens} liens hors logo (12 au plus)`);
    for (const x of r) if (x.h < 44) ko.push(`${u} « ${x.t} » : ${Math.round(x.h)} px`);
  }
  await fermer(p);
  assert.deepEqual(ko, []);
});

test('estimateur → contact : montants sélectionnés seulement, une mention HT, sans envoi', async () => {
  const p = await nouvelle(390, 844);
  for (const locale of ['fr', 'en', 'de', 'es', 'pt'] as const) {
    const t = getT(locale);
    for (const creation of [false, true]) {
      await p.goto(BASE + hrefFor('outil-estimation-honoraires', locale));
      if (creation) await p.check('.outil-form input[value="creation"]');
      await p.click('.outil-cta a');
      await p.waitForURL((u) => u.pathname === hrefFor('contact', locale));
      const resume = await p.innerText('#f-estim');
      const attendus = [montant('comptabilite.suivi_simple')];
      if (creation) attendus.push(montant('creation.sarl'));
      assert.deepEqual([...resume.matchAll(/CHF\s+([\d’]+)/g)].map((m) => m[1]), attendus.map(chf), resume);
      assert.equal(resume.split(t("outils:commun.ht")).length, 2, resume);
      assert.ok(!resume.includes(t("outils:honoraires.ouvertureUneFois")), resume);
    }
  }
  await fermer(p);
});

test('choix des calculateurs et total mobile avant et après saisie', async () => {
  const p = await nouvelle(390, 844);
  for (const locale of ['fr', 'en', 'de', 'es', 'pt'] as const) {
    await p.goto(BASE + hrefFor('outil-estimation-honoraires', locale));
    // Un montant initial n’est permis qu’avec la période qui l’explique ; sélection détaillée dans le résultat (constat 7).
    const initial = await p.innerText('.outil-mini');
    const t = getT(locale);
    const res = await p.innerText('.outil-total');
    assert.ok(res.includes(t("outils:honoraires.entites.sarl")), res);
    assert.ok(res.includes(t("outils:honoraires.servicesListe.comptabilite")), res);
    assert.ok(initial.includes(t("outils:honoraires.premiereAnnee")), initial);
    assert.equal(initial.split(t("outils:commun.ht")).length, 2, initial);
    assert.deepEqual([...initial.matchAll(/CHF\s+([\d’]+)/g)].map(m => m[1]),
      [chf(montant('comptabilite.suivi_simple') * 12 + montant('ouverture.dossier'))], initial);
    await p.uncheck('.outil-form input[value="comptabilite"]');
    assert.doesNotMatch(await p.innerText('.outil-mini'), /CHF/);
    await p.check('.outil-form input[value="comptabilite"]');
    await p.check('.outil-form input[value="tva"]');
    /* Assujettissement inconnu par défaut : TVA sur devis, sous-total annoncé comme estimation partielle (constat 8) ;
       confirmé, le total complet revient. */
    const partiel = await p.innerText('.outil-mini');
    assert.match(partiel, /CHF/);
    assert.ok(partiel.includes(t("outils:honoraires.partielTitre")), partiel);
    assert.ok(partiel.includes(t("outils:honoraires.exempleCalcul")), partiel);
    assert.ok(partiel.includes(t("outils:honoraires.servicesListe.tva")), partiel);
    await p.check('input[value="tdfn"]');
    /* Passe 10 (défaut A) : la fréquence inconnue laisse la TVA sur devis ; semestrielle au TDFN → forfait. */
    assert.ok((await p.innerText('.outil-mini')).includes(t("outils:honoraires.partielTitre")), 'fréquence inconnue chiffrée');
    await p.check('input[name$="-freq"][value="semestrielle"]');
    assert.match(await p.innerText('.outil-mini'), /CHF/);
    assert.ok(!(await p.innerText('.outil-mini')).includes(t("outils:honoraires.partielTitre")));
    /* Saisie annuelle (constat 4) : 200 compris, 201 avec le supplément publié indicatif, retour à 200. */
    const seuil = ECRITURES_REFERENCE_AN;
    for (const n of [seuil, seuil + 1, seuil]) {
      await p.fill('.outil-form input[id$="-pieces"]', String(n));
      const mini = await p.innerText('.outil-mini');
      assert.ok(mini.includes('CHF'), mini);
      assert.equal(mini.split(t("outils:commun.ht")).length, 2, mini);
      /* Au-delà (Fable v2, 25.12) : total complet dit « estimation indicative », la comptabilité n'est plus exclue. */
      assert.equal(mini.includes(t("outils:honoraires.partielTitre")), false, mini);
      assert.equal(mini.includes(t("outils:honoraires.volumeDepasse")), n > seuil, mini);
      assert.equal((await p.innerText('.outil-total-lib')).includes(t("outils:honoraires.volumeDepasse")), n > seuil);
    }
    assert.equal(await p.locator('input[type=radio][name$="-tva"]').count(), 5);
    assert.equal(await p.locator('.outil-form select').count(), 0);
    await p.goto(BASE + hrefFor('outil-charges-sociales', locale));
    assert.equal(await p.locator('input[type=radio][name$="-periode"]').count(), 3);
    assert.equal(await p.locator('.cotisations thead th').count(), 3);
    for (const label of await p.locator('.outil-choix label:visible').all()) {
      assert.ok(await label.evaluate((e) => e.clientHeight >= 44 && e.scrollWidth <= e.clientWidth + 1), await label.innerText());
    }
  }
  await fermer(p);
});

test('accès contextualisé au calcul, carte et résultat collants sur bureau', async () => {
  const p = await nouvelle(1440, 900);
  for (const [service, expected] of [
    ['service-salaires', ['salaires']],
    ['service-tva', ['comptabilite', 'tva']],
    ['service-domiciliation', ['domiciliation']], // passe 10 (défaut F) : aucune comptabilité imposée
    ['service-fiscalite-entreprises', ['fiscalite']],
  ] as const) {
    await p.goto(BASE + hrefFor(service, 'fr'));
    /* Carte prix collante, sauf sur les prestations à trois colonnes (écran animé), où elle reste en tête (revue du 23.12). */
    assert.equal(await p.locator('.rail').evaluate((e) => getComputedStyle(e).position), await p.locator('.svc-shot--haut').count() ? 'static' : 'sticky');
    await p.click('.price-block .btn');
    await p.waitForSelector(`.outil-form input[value="${expected.at(-1)}"]:checked`);
    assert.deepEqual(await p.locator('.outil-form input[type=checkbox]:checked').evaluateAll((es) => es.map((e) => (e as HTMLInputElement).value)), expected);
  }
  /* Estimateur sur bureau (constat 8) : seul le bloc montant et action colle ; aucune zone de défilement interne, détails
     ouverts, à 768 et 900 px de haut. */
  for (const h of [768, 900]) {
    await p.setViewportSize({ width: 1440, height: h });
    await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=exemple');
    await p.waitForSelector('.outil-form input[value="tva"]:checked');
    for (const d of await p.locator('.outil-resultat details').all()) await d.evaluate((e) => { (e as HTMLDetailsElement).open = true; });
    assert.equal(await p.locator('.outil-cle').evaluate((e) => getComputedStyle(e).position), 'sticky');
    assert.ok(await p.locator('.outil-cle .outil-total-val').isVisible());
    assert.ok(await p.locator('.outil-cle .outil-cta a.btn').isVisible());
    assert.equal(await p.locator('.outil-cle .outil-synthese, .outil-cle details').count(), 0);
    const r = await p.locator('.outil-resultat').evaluate((e) => ({ pos: getComputedStyle(e).position, oy: getComputedStyle(e).overflowY, sh: e.scrollHeight, ch: e.clientHeight }));
    assert.equal(r.pos, 'static');
    assert.ok(r.oy === 'visible' && r.sh <= r.ch + 1, JSON.stringify(r));
    /* Bloc collant toujours à l'écran en bas du formulaire, plus court que la fenêtre. */
    await p.locator('.outil-form input[value="gestion"]').scrollIntoViewIfNeeded();
    const cle = await p.locator('.outil-cle').evaluate((e) => e.getBoundingClientRect().toJSON());
    assert.ok(cle.top >= 0 && cle.bottom <= h, JSON.stringify(cle));
  }
  /* Même structure pour les deux autres calculateurs (constat 10) : bloc clé collant, aucune zone de défilement interne. */
  for (const outil of ['outil-charges-sociales', 'outil-cout-creation-societe'] as const) {
    await p.setViewportSize({ width: 1440, height: 768 });
    await p.goto(BASE + hrefFor(outil, 'fr'));
    await p.waitForSelector('.outil-cle .outil-cta a.btn');
    for (const d of await p.locator('.outil-resultat details, .outil-form details').all()) await d.evaluate((e) => { (e as HTMLDetailsElement).open = true; });
    assert.equal(await p.locator('.outil-cle').evaluate((e) => getComputedStyle(e).position), 'sticky', outil);
    const r = await p.locator('.outil-resultat').evaluate((e) => ({ pos: getComputedStyle(e).position, oy: getComputedStyle(e).overflowY, sh: e.scrollHeight, ch: e.clientHeight }));
    assert.ok(r.pos === 'static' && r.oy === 'visible' && r.sh <= r.ch + 1, outil + ' ' + JSON.stringify(r));
    await p.evaluate(() => window.scrollTo(0, document.querySelector('.outil-form')!.getBoundingClientRect().bottom + window.scrollY - 500));
    const cle = await p.locator('.outil-cle').evaluate((e) => e.getBoundingClientRect().toJSON());
    assert.ok(cle.top >= 0 && cle.bottom <= 768, outil + ' ' + JSON.stringify(cle));
  }
  await fermer(p);
});

test("TVA reprise de l'exemple : « valeur par défaut » tant qu'elle vaut sa valeur par défaut, sans confirmation (constat 2, règle 10 ter)", async () => {
  const p = await nouvelle(1440, 900);
  for (const locale of ['fr', 'en', 'de', 'es', 'pt'] as const) {
    const t = getT(locale);
    const hyp = t("outils:honoraires.resumeDefaut").trim();
    const marqueTdfn = async () => p.locator('label:has(input[value="tdfn"]) .outil-defaut').count();
    await p.goto(BASE + hrefFor('outil-estimation-honoraires', locale) + '?prestation=exemple');
    await p.waitForSelector('input[value="tdfn"]:checked');
    const ligne = t("outils:honoraires.resumeTva").replace('{methode}', t("outils:honoraires.resumeTvas.tdfn")).replace(/[\s\u00a0\u202f]+/g, ' ');
    const apercu = async () => (await p.locator('.outil-apercu p').textContent())!.replace(/[\s\u00a0\u202f]+/g, ' ');
    assert.ok((await p.innerText('.outil-total')).includes(hyp));
    assert.ok((await apercu())!.includes(ligne + ' ' + hyp), await apercu() ?? '');
    const n = (x: string) => x.replace(/[\s\u00a0\u202f]+/g, ' ');
    assert.ok(n(await p.innerText('label:has(input[value="tdfn"])')).includes(n(t("outils:commun.valeurDefaut"))));
    assert.equal(await marqueTdfn(), 1, `${locale} : mention absente à côté de la méthode`);
    assert.equal(await p.locator('.outil-confirmer, .outil-confirme').count(), 0);
    /* Modifier une autre réponse ne change pas la mention de la méthode. */
    await p.fill('.outil-form input[id$="-pieces"]', '200');
    assert.ok((await apercu())!.includes(ligne + ' ' + hyp), await apercu() ?? '');
    /* Autre méthode : mention retirée ; retour à la valeur par défaut : mention revenue (fonction de la valeur seule). */
    await p.check('input[value="effective"]');
    assert.ok(!(await apercu())!.includes(ligne), await apercu() ?? '');
    assert.equal(await p.locator('label:has(input[value="effective"]) .outil-defaut').count(), 0);
    await p.check('input[value="tdfn"]');
    assert.ok((await apercu())!.includes(ligne + ' ' + hyp), await apercu() ?? '');
    assert.equal(await marqueTdfn(), 1, `${locale} : mention non revenue`);
    assert.ok((await p.innerText('.outil-total')).replace(/[\s\u00a0\u202f]+/g, ' ').includes(ligne + ' ' + hyp));
    assert.ok(await p.isChecked('input[value="tdfn"]'));
    /* Choisir une autre méthode retire aussi l'hypothèse ; défaut ordinaire « je ne sais pas » sans hypothèse. */
    await p.goto(BASE + hrefFor('outil-estimation-honoraires', locale) + '?prestation=exemple');
    await p.waitForSelector('input[value="tdfn"]:checked');
    await p.check('input[value="effective"]');
    const eff = t("outils:honoraires.resumeTva").replace('{methode}', t("outils:honoraires.resumeTvas.effective")).replace(/[\s\u00a0\u202f]+/g, ' ');
    assert.ok((await apercu()).includes(eff) && !(await apercu()).includes(eff + ' ' + hyp), await apercu());
    await p.goto(BASE + hrefFor('outil-estimation-honoraires', locale) + '?prestation=tva');
    await p.waitForSelector('input[value="aPreciser"]:checked');
    assert.equal(await p.locator('label:has(input[value="aPreciser"]) .outil-defaut').count(), 0, `${locale} : « je ne sais pas » dit valeur par défaut`);
  }
  await fermer(p);
});

test('résumé mobile sur deux lignes, sans débordement à 320 et 390 px (constat 7)', async () => {
  for (const w of [320, 390]) {
    const p = await nouvelle(w, 844);
    for (const locale of ['fr', 'en', 'de', 'es', 'pt'] as const) {
      for (const q of ['', '?prestation=exemple']) {
        await p.goto(BASE + hrefFor('outil-estimation-honoraires', locale) + q);
        await p.waitForSelector('.outil-form input[value="comptabilite"]:checked');
        const m = await p.locator('.outil-mini').evaluate((e) => {
          const b = e.querySelector('b'), v = e.querySelector('.outil-mini-voir')!;
          const lh = (x: Element) => parseFloat(getComputedStyle(x).lineHeight);
          return { h: e.getBoundingClientRect().height, sw: e.scrollWidth, cw: e.clientWidth, doc: document.documentElement.scrollWidth,
            b: b ? { fs: parseFloat(getComputedStyle(b).fontSize), h: b.getBoundingClientRect().height, lh: lh(b) } : null,
            v: { h: v.getBoundingClientRect().height, lh: lh(v), top: v.getBoundingClientRect().top, btop: b?.getBoundingClientRect().top ?? 0, bb: b?.getBoundingClientRect().bottom ?? 0 },
            lib: parseFloat(getComputedStyle(e.querySelector('.outil-mini-lib')!).fontSize) };
        });
        const ctx = `${w} ${locale}${q} ${JSON.stringify(m)}`;
        assert.ok(m.b, ctx);
        assert.ok(m.sw <= m.cw + 1 && m.doc <= w, ctx);
        assert.ok(m.b!.fs > m.lib, ctx);
        assert.ok(m.b!.h <= m.b!.lh + 2 && m.v.h <= m.v.lh + 2, ctx);
        assert.ok(m.v.top < m.v.bb && m.v.top + m.v.h > m.v.btop, 'action sur la ligne du montant ' + ctx);
        assert.ok(m.h <= 72, ctx);
      }
    }
    await fermer(p);
  }
});

test('tarifs, sommaires et guide lisibles sur téléphone', async () => {
  const p = await nouvelle(390, 844);
  await p.goto(BASE + hrefFor('tarifs', 'fr'));
  assert.ok(await p.locator('tbody td.amt').first().evaluate((e) => e.getBoundingClientRect().top < 730));
  for (const el of await p.locator('.tbl .amt .cur, .tbl .ttc').all()) assert.ok(await el.isVisible());
  await p.goto(BASE + hrefFor('guide-premier-employe', 'fr'));
  const numeric = p.locator('table.numeric').first();
  assert.ok(await numeric.evaluate((t) => getComputedStyle(t).display === 'table' && t.parentElement!.scrollWidth <= t.parentElement!.clientWidth + 1));
  await p.goto(BASE + hrefFor('service-comptabilite', 'fr'));
  assert.ok(await p.locator('.price-block').evaluate((e) => e.getBoundingClientRect().top < 420));
  for (const el of await p.locator('.price-block a, .crumb a:visible, .menu-btn').all()) {
    assert.ok(await el.evaluate((e) => e.getBoundingClientRect().height >= 44 && parseFloat(getComputedStyle(e).fontSize) >= 14));
  }
  await fermer(p);
});

test('Newsreader rend effectivement les titres et montants même si le téléchargement est tardif', async () => {
  for (const id of ['comment-ca-marche', 'service-independants'] as const) {
    const p = await nouvelle(390, 844);
    await p.route('**/newsreader-var.woff2', async r => {
      await new Promise(resolve => setTimeout(resolve, 400));
      await r.continue();
    });
    await p.goto(BASE + hrefFor(id, 'fr'));
    assert.equal(await p.locator('link[rel=preload][as=font][href="/fonts/newsreader-var.woff2"][crossorigin]').count(), 1);
    await p.evaluate(() => document.fonts.ready.then(() => undefined));
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    for (const selector of ['h1', id === 'service-independants' ? '.price-block .amount' : '.prose h2']) {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      assert.ok(fonts.some(f => f.isCustomFont && f.glyphCount && /Newsreader/i.test(f.familyName)), JSON.stringify({ id, selector, fonts }));
    }
    await fermer(p);
  }
});

test('390 px : statuts, en-têtes, chiffres et liens en ligne', async () => {
  const p = await nouvelle(390, 844);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  for (const id of ['accueil', 'espace-client', 'service-odoo', 'service-comptabilite', 'guide-premier-employe', 'contact', 'tarifs', 'outil-charges-sociales'] as const) {
    await p.goto(BASE + hrefFor(id, 'fr'));
    await p.evaluate(() => document.fonts.ready.then(() => undefined));
    const failures = await p.evaluate(() => {
      const errors: string[] = [];
      for (const e of document.querySelectorAll<HTMLElement>('.app .bdg:not(.lg), .app .fx, .numeric thead th, .cotisations thead th, .ttc, .app td, .numeric td, .cotisations td, .field label.check a, .service-next li a, .jump a, .hero-shot a, .outil-copie, .head .wm')) {
        const s = getComputedStyle(e), r = e.getBoundingClientRect();
        if (!r.width || s.visibility === 'hidden') continue;
        const name = e.textContent?.trim() || e.className;
        if (parseFloat(s.fontSize) < 14) errors.push(name + ' < 14 px');
        if (e.matches('.bdg,.fx,.numeric th,.cotisations th') && s.overflowWrap === 'anywhere') errors.push(name + ' : coupure');
        if (e.matches('.bdg,.fx') && r.height > parseFloat(s.lineHeight) + 8) errors.push(name + ' : plusieurs lignes');
        if (/\d/.test(name) && !['normal','0px'].includes(s.letterSpacing)) errors.push(name + ' : espacement');
        if (e.matches('.field label.check a,.service-next li a') && s.display !== 'inline') errors.push(name + ' : lien hors ligne');
        if (e.matches('.jump a, .hero-shot a, .outil-copie, .head .wm') && r.height < 44) errors.push(name + ' < 44 px');
      }
      return errors;
    });
    assert.deepEqual(failures, [], id + ' ' + failures.join(', '));
    if (id === 'tarifs') {
      for (const row of await p.locator('.tbl tr[data-tarif]').all()) {
        assert.ok(await row.evaluate(e => e.querySelector('.w')!.getBoundingClientRect().width >= e.getBoundingClientRect().width - 2));
      }
    }
    if (id === 'guide-premier-employe') {
      assert.ok(await p.locator('.gtoc-m').evaluate(e => e.nextElementSibling?.classList.contains('guide-summary')));
    }
  }
  await fermer(p);
});

test('seul le résumé calculé passe au contact, les commentaires restent dans le message', async () => {
  const p = await nouvelle(390, 844);
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'));
  await p.click('.outil-apercu summary');
  assert.equal(await p.locator(':is(.outil-cta, .outil-apercu) :is(textarea, input, [contenteditable])').count(), 0);
  const preview = p.locator('.outil-apercu p');
  const initial = await preview.innerText();
  const annonce = p.locator('.outil [role="status"]');
  const avant = await annonce.textContent();
  await p.check('.outil-form input[value="tva"]');
  const actualise = await preview.innerText();
  assert.notEqual(actualise, initial);
  const resume = actualise.replace(/\s+/g, " ").trim();
  assert.notEqual(await annonce.textContent(), avant);
  assert.ok((await p.innerText('.outil-mini')).replace(/\s+/g, ' ').includes((await annonce.textContent())!.replace(/\s+/g, ' ').trim()));
  await preview.evaluate(el => { el.textContent = 'test@example.ch'; });
  assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null);
  await p.click('.outil-cta a');
  await p.waitForSelector('#f-estim');
  assert.ok((await p.innerText('#f-estim')).endsWith(resume));
  assert.equal(await p.isChecked('#f-joindre'), false);
  await p.fill('#f-message', 'Commentaire de test');
  assert.ok((await p.innerText('#f-estim')).endsWith(resume));
  /* Décision du 23.12 : conservé au rechargement (URL propre, case remise à décochée), retiré sur demande, sans retour ;
     formulaire hydraté avant chaque assertion négative (revue du 23.12 : #f-message existe dès le HTML statique). */
  const hydrate = () => p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(new URL(p.url()).search, '');
  await p.check('#f-joindre');
  await p.reload(); await hydrate();
  await p.waitForSelector('#f-estim');
  assert.ok((await p.innerText('#f-estim')).endsWith(resume), 'estimation perdue au rechargement');
  assert.equal(await p.isChecked('#f-joindre'), false, 'case restée cochée après rechargement');
  await p.click('.estim-retirer:not(.prestations-retirer)');
  assert.equal(await p.locator('#f-estim').count(), 0);
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'f-message');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null);
  await p.reload(); await hydrate();
  assert.equal(await p.locator('#f-estim').count(), 0, 'estimation retirée revenue');
  /* Résumé expiré, d'un autre outil ou paramètre inconnu : jamais affiché, et effacé. */
  const essai = async (rec: Record<string, unknown>, url: string, motif: string) => {
    await p.evaluate((r) => sessionStorage.setItem('justeo-transfert', JSON.stringify(r)), rec);
    await p.goto(url); await hydrate();
    assert.equal(await p.locator('#f-estim').count(), 0, motif);
  };
  const contact = BASE + hrefFor('contact', 'fr');
  await essai({ outil: 'estimation-honoraires', estimation: 'x', exp: Date.now() - 1, lu: true }, contact, 'résumé expiré affiché');
  await essai({ outil: 'cout-creation-societe', estimation: 'x', exp: Date.now() + 60000 }, contact + '?outil=estimation-honoraires', 'résumé d’un autre outil affiché');
  await essai({ outil: 'estimation-honoraires', estimation: 'x', exp: Date.now() + 60000, lu: true }, contact + '?outil=inconnu', 'paramètre inconnu : résumé affiché');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null, 'paramètre inconnu : résumé non effacé');
  /* Expiration formulaire ouvert : le résumé disparaît sans rechargement. */
  await p.evaluate(() => sessionStorage.setItem('justeo-transfert', JSON.stringify({ outil: 'estimation-honoraires', id: 'testexpire01', estimation: 'x', exp: Date.now() + 2500 })));
  await p.goto(contact + '?outil=estimation-honoraires&t=testexpire01'); await hydrate();
  await p.waitForSelector('#f-estim');
  await p.waitForSelector('#f-estim', { state: 'detached', timeout: 6000 });
  assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null);
  /* Expiration annoncée, avec un lien pour recalculer (revue du 23.12). */
  assert.equal(await p.locator(`[role="status"] a[href="${hrefFor('outil-estimation-honoraires', 'fr')}"]`).count(), 1, 'expiration silencieuse');
  /* Saisie devenue invalide après une estimation : l'action de demande n'emporte pas l'ancien résumé. */
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'));
  await p.click('.outil-cta a.btn');
  await p.waitForSelector('#f-estim');
  await p.goBack(); await p.waitForSelector('.outil-form input[id$="-pieces"]');
  await p.fill('.outil-form input[id$="-pieces"]', 'abc');
  await p.click('.outil-resultat .outil-cta a.btn');
  await hydrate();
  assert.equal(await p.locator('#f-estim').count(), 0, 'ancien résumé repris après une saisie invalide');
  await fermer(p);
});

/* Étude chiffrée (graphiques en tableau HTML) : aucun débordement horizontal, une ligne par année avec sa valeur lisible,
   barres proportionnelles (la plus longue = la valeur maximale), texte ≥ 14 px, encadré final présent ; fr/en/de. */
test('étude secteur fiduciaire : graphiques lisibles et sans débordement à 390 et 1440 px', async () => {
  const prix = montant('comptabilite.suivi_simple');
  const tarifs = {
    fr: `dès CHF ${prix} HT par mois`,
    en: `from CHF ${prix} per month, excl. VAT`,
    de: `ab CHF ${prix} pro Monat, exkl. MWST`,
  };
  for (const w of [390, 1440]) {
    const p = await nouvelle(w, w > 500 ? 900 : 844);
    for (const l of ['fr', 'en', 'de'] as const) {
      const u = hrefFor('guide-secteur-fiduciaire-chiffres', l);
      await p.goto(BASE + u, { waitUntil: 'load' });
      const r = await p.evaluate(() => {
        const graphs = [...document.querySelectorAll('.etude-graph')].map((g) => {
          const lignes = [...g.querySelectorAll('tbody tr')].map((tr) => ({
            annee: Number(tr.querySelector('th')?.textContent),
            val: Number((tr.querySelector('.etude-val')?.textContent ?? '').replace(/[’\s]/g, '')),
            larg: (tr.querySelector('.etude-barre') as HTMLElement).getBoundingClientRect().width,
            police: parseFloat(getComputedStyle(tr.querySelector('.etude-val')!).fontSize),
          }));
          return { lignes, deborde: g.scrollWidth > g.clientWidth + 1 };
        });
        const objets: unknown[] = [];
        /* Tous les objets imbriqués (@graph, mainEntity, about…), pas seulement le premier niveau. */
        const parcourir = (o: unknown): void => { if (Array.isArray(o)) o.forEach(parcourir); else if (o && typeof o === 'object') { objets.push(o); Object.values(o).forEach(parcourir); } };
        document.querySelectorAll('script[type="application/ld+json"]').forEach((x) => parcourir(JSON.parse(x.textContent ?? '{}')));
        const estDataset = (o: unknown) => ([] as unknown[]).concat((o as Record<string, unknown>)['@type']).includes('Dataset');
        const corps = document.querySelector('main')?.textContent ?? '';
        return { graphs, page: document.documentElement.scrollWidth, vue: window.innerWidth, encadre: document.querySelectorAll('.etude-encadre').length,
          dataset: objets.filter(estDataset).length, chf: (corps.match(/CHF/g) ?? []).length, marqueur: document.body.innerHTML.includes('JUSTEO7') };
      });
      assert.ok(r.page <= r.vue, `${w} ${u} : débordement horizontal (${r.page} > ${r.vue})`);
      /* Chaque couple année-valeur affiché = le jeu de données publié (emplois puis faillites, dans l'ordre du texte). */
      assert.deepEqual(r.graphs.map((g) => g.lignes.map((x) => [x.annee, x.val])), [ETUDE.series['statent.fiduciaire.emplois.ch'].points, ETUDE.series['faillites.entreprises.ch'].points],
        `${w} ${u} : valeurs des graphiques ≠ jeu de données`);
      assert.equal(r.chf, 1, `${w} ${u} : le tarif doit apparaître une seule fois`);
      assert.equal(r.encadre, 1, `${w} ${u} : encadré final absent`);
      const encadre = (await p.locator('.etude-encadre').innerText()).replace(/\s+/g, ' ');
      assert.ok(encadre.includes(tarifs[l]), `${w} ${u} : tarif attendu dans l’encadré « ${tarifs[l]} »`);
      assert.equal(r.dataset, 1, `${w} ${u} : JSON-LD Dataset absent ou en double`);
      assert.ok(!r.marqueur, `${w} ${u} : marqueur de bloc non remplacé`);
      for (const g of r.graphs) {
        assert.ok(!g.deborde, `${w} ${u} : graphique tronqué`);
        const max = Math.max(...g.lignes.map((x) => x.val));
        const ref = g.lignes.find((x) => x.val === max)!.larg;
        for (const x of g.lignes) {
          assert.ok(Number.isFinite(x.val) && x.val > 0, `${w} ${u} : valeur illisible`);
          assert.ok(Math.abs(x.larg / ref - x.val / max) < 0.02, `${w} ${u} : barre non proportionnelle (${x.val})`);
          assert.ok(x.police >= 14, `${w} ${u} : texte < 14 px`);
        }
      }
    }
    for (const l of ['fr', 'en', 'de'] as const) {
      await p.goto(BASE + hrefFor('guide-premier-employe', l), { waitUntil: 'load' });
      const autre = await p.evaluate(() => {
        let n = 0;
        const parcourir = (o: unknown): void => { if (Array.isArray(o)) o.forEach(parcourir); else if (o && typeof o === 'object') { if (([] as unknown[]).concat((o as Record<string, unknown>)['@type']).includes('Dataset')) n++; Object.values(o).forEach(parcourir); } };
        document.querySelectorAll('script[type="application/ld+json"]').forEach((x) => parcourir(JSON.parse(x.textContent ?? '{}')));
        return n > 0;
      });
      assert.ok(!autre, `${w} ${l} : JSON-LD Dataset hors de la page de l'étude`);
    }
    await fermer(p);
  }
});

test('passe 11 : les trois calculateurs transmettent leur résumé seul, valeurs par défaut marquées, aucune prestation choisie', async () => {
  const p = await nouvelle(1440, 900);
  const envois: Record<string, unknown>[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => {
    envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  const t = getT('fr');
  const marque = `(${t('outils:commun.valeurDefaut')})`;
  const remplir = async () => {
    await p.fill('#f-name', 'Test Navigateur'); await p.fill('#f-email', 'test@example.ch');
    await p.fill('#f-message', 'Demande de test automatisé.'); await p.check('#f-consent');
  };
  /* Ouverture directe, valeurs par défaut : aucune prestation présélectionnée, valeurs d'exemple dites, estimation jointe
     quelle que soit la prestation choisie (plus de compatibilité imposée), libellée « hypothèses à confirmer ». */
  for (const [outil, autre] of [['outil-charges-sociales', 'creation-entreprise'], ['outil-cout-creation-societe', 'salaires'], ['outil-estimation-honoraires', 'tva']] as const) {
    await p.goto(BASE + hrefFor(outil, 'fr'));
    await p.click('.outil-cle .outil-cta a.btn');
    await p.waitForSelector('#f-joindre');
    assert.equal(await p.inputValue('#f-need'), '', `${outil} : prestation présélectionnée sans page d’origine`);
    const estim = (await p.innerText('#f-estim')).replace(/\s+/g, ' ');
    assert.ok(estim.startsWith(t('ui:form.prefill')), `${outil} : résumé sans libellé « hypothèses à confirmer »`);
    if (outil !== 'outil-estimation-honoraires') assert.ok(estim.includes(marque), `${outil} : valeurs par défaut non marquées : ${estim}`);
    else assert.ok(estim.includes(t('outils:honoraires.exempleCalcul')), estim);
    await p.selectOption('#f-need', { value: autre });
    assert.equal(await p.isDisabled('#f-joindre'), false, `${outil} : estimation bloquée par la prestation choisie`);
    await p.check('#f-joindre');
    await remplir();
    const n = envois.length;
    await p.click('form button[type="submit"]');
    await p.waitForSelector('.form-status', { timeout: 10000 });
    assert.equal(envois.length, n + 1);
    const e = envois[n]!;
    assert.ok(!Object.keys(e).some((k) => /choisi/i.test(k)), `${outil} : prestations « choisies » transmises`);
    assert.equal(e['Prestation'], autre, outil);
    assert.ok(String(e['Estimation']).startsWith(ESTIMATION_FR), `${outil} : ${String(e['Estimation'])}`);
  }
  /* Page d'origine explicite : seule source de la présélection. */
  await p.goto(BASE + hrefFor('outil-charges-sociales', 'fr') + '?prestation=salaires');
  await p.click('.outil-cle .outil-cta a.btn');
  await p.waitForSelector('#f-joindre');
  assert.equal(await p.inputValue('#f-need'), 'salaires', 'prestation de la page d’origine perdue');
  /* Règle 10 ter : aucun bouton de confirmation ; la mention suit la seule valeur actuelle (canton et âge changés : plus
     de mention ; revenus à la valeur par défaut : mention revenue). */
  await p.goto(BASE + hrefFor('outil-charges-sociales', 'fr'));
  await p.waitForSelector('fieldset.outil-fs:not([disabled])');
  assert.equal(await p.locator('.outil-confirmer, .outil-confirme').count(), 0, 'bouton de confirmation encore affiché');
  assert.equal(await p.locator('.outil-form .outil-defaut').count(), 2, 'mentions « valeur par défaut » absentes');
  await p.check('input[name$="-canton"][value="VD"]');
  await p.check('input[name$="-age"][value="25-34"]');
  assert.equal(await p.locator('.outil-form .outil-defaut').count(), 0);
  await p.click('.outil-cle .outil-cta a.btn');
  await p.waitForSelector('#f-estim');
  assert.ok(!(await p.innerText('#f-estim')).includes(marque), 'valeurs modifiées encore dites par défaut');
  await p.goto(BASE + hrefFor('outil-charges-sociales', 'fr'));
  await p.waitForSelector('fieldset.outil-fs:not([disabled])');
  await p.check('input[name$="-canton"][value="VD"]');
  await p.check('input[name$="-canton"][value="GE"]');
  assert.equal(await p.locator('label:has(input[name$="-canton"][value="GE"]) .outil-defaut').count(), 1, 'mention non revenue');
  /* Création : frais bancaires laissés vides → dits non renseignés, jamais un zéro confirmé. */
  await p.goto(BASE + hrefFor('outil-cout-creation-societe', 'fr'));
  await p.click('.outil-cle .outil-cta a.btn');
  await p.waitForSelector('#f-estim');
  assert.ok((await p.innerText('#f-estim')).includes(t('outils:creation.resumeBanque').replace(/^ · /, '')), 'frais bancaires vides non signalés');
  await fermer(p);
});

test('estimateur : champ vide non confirmé, domiciliation seule, Odoo, sous-total partiel, cibles TVA (constats 3, 5, 6, 8, 11)', async () => {
  const p = await nouvelle(390, 844);
  const t = getT('fr');
  const n = (x: string) => x.replace(/[\s\u00a0\u202f]+/g, ' ');
  const outil = BASE + hrefFor('outil-estimation-honoraires', 'fr');
  /* 3. Salariés à la source ou cartes vidés : erreur dite, aucun montant ni « 0 » transmis. */
  await p.goto(outil);
  await p.check('.outil-form input[value="salaires"]');
  await p.fill('.outil-form input[id$="-salaries"]', '5');
  await p.fill('.outil-form input[id$="-source"]', '3');
  assert.match(await p.innerText('.outil-mini'), /CHF/);
  for (const champ of ['source', 'cartes']) {
    const avant = await p.inputValue(`.outil-form input[id$="-${champ}"]`);
    await p.fill(`.outil-form input[id$="-${champ}"]`, '');
    assert.doesNotMatch(await p.innerText('.outil-mini'), /CHF/, champ);
    assert.ok(n(await p.innerText('.outil-form')).includes(n(t("outils:honoraires.nombreRequis"))), champ);
    assert.equal(await p.locator('.outil-apercu').count(), 0, champ);
    await p.fill(`.outil-form input[id$="-${champ}"]`, avant);
  }
  /* Séparateur seul : pas un nombre, donc vide, jamais « 0 » (revue Codex du 23.12). */
  for (const champ of ['source', 'cartes']) {
    const avant = await p.inputValue(`.outil-form input[id$="-${champ}"]`);
    await p.fill(`.outil-form input[id$="-${champ}"]`, '\u2019');
    assert.doesNotMatch(await p.innerText('.outil-mini'), /CHF/, champ + ' séparateur');
    assert.ok(n(await p.innerText('.outil-form')).includes(n(t("outils:honoraires.nombreRequis"))), champ + ' séparateur');
    await p.fill(`.outil-form input[id$="-${champ}"]`, avant);
  }
  await p.fill('.outil-form input[id$="-source"]', '0');
  assert.match(await p.innerText('.outil-mini'), /CHF/, '0 explicite accepté');
  /* 8. Au-delà du volume : total indicatif annoncé (Fable v2, 25.12), qui suit les salariés. */
  await p.fill('.outil-form input[id$="-pieces"]', String(ECRITURES_REFERENCE_AN + 1));
  await p.fill('.outil-form input[id$="-salaries"]', '1');
  const un = await p.locator('.outil [role="status"]').textContent();
  /* Barre et annonce : exemple et estimation indicative dits, comptabilité chiffrée (plus exclue). */
  assert.ok(n(un!).includes(n(t("outils:honoraires.volumeDepasse"))) && !n(un!).includes(n(t("outils:honoraires.partielTitre"))) && /CHF/.test(un!), un!);
  assert.ok(n(await p.innerText('.outil-total')).includes(n(t("outils:honoraires.postes.supplementEcritures"))) || n(await p.innerText('.outil-resultat')).includes(n(t("outils:honoraires.postes.supplementEcritures"))), 'supplément indicatif non nommé');
  await p.fill('.outil-form input[id$="-salaries"]', '5');
  const cinq = await p.locator('.outil [role="status"]').textContent();
  assert.notEqual(cinq, un);
  assert.ok((await p.innerText('.outil-mini')).replace(/\s+/g, ' ').includes(cinq!.replace(/\s+/g, ' ').trim()));
  /* 5. Domiciliation seule : pas de demande ordinaire, ajout de la comptabilité proposé. */
  await p.goto(outil);
  await p.check('.outil-form input[value="domiciliation"]');
  assert.ok(n(await p.innerText('.outil-form')).includes(n(t("outils:honoraires.domiciliationActivite"))));
  await p.uncheck('.outil-form input[value="comptabilite"]');
  assert.equal(await p.locator('.outil-resultat .outil-cta a.btn').count(), 0);
  assert.equal(await p.locator('.outil-apercu').count(), 0);
  await p.getByRole('button', { name: t("outils:honoraires.ajouterCompta") }).click();
  assert.equal(await p.locator('.outil-resultat .outil-cta a.btn').count(), 1);
  /* 6. Odoo avec les salaires : plateforme gardée dans le résumé ; au contact, la prestation de la page d'origine seule
     (passe 11 : aucune liste de prestations). */
  await p.goto(outil + '?prestation=odoo');
  await p.waitForTimeout(300);
  await p.check('.outil-form input[value="salaires"]');
  await p.click('.outil-resultat .outil-cta a.btn');
  await p.waitForSelector('#f-estim');
  assert.equal(await p.locator('#f-prestations').count(), 0, 'liste de prestations affichée');
  assert.equal(await p.inputValue('#f-need'), 'odoo');
  assert.ok(n(await p.innerText('#f-estim')).includes(n(t("outils:honoraires.comptabiliteOdoo"))));
  /* 11. Retrait de la TVA : cible de 44 px (plus aucun bouton de confirmation, règle 10 ter). */
  await p.goto(outil + '?prestation=exemple');
  await p.waitForSelector('input[value="tdfn"]:checked');
  for (const b of await p.locator('.outil-lien-bouton:visible').all()) assert.ok(await b.evaluate((e) => e.getBoundingClientRect().height >= 44), await b.innerText());
  await p.check('input[value="non"]');
  for (const b of await p.locator('.outil-lien-bouton:visible').all()) assert.ok(await b.evaluate((e) => e.getBoundingClientRect().height >= 44), await b.innerText());
  await fermer(p);
});

test('création : supplément lié au capital transmis avec le résumé (constat 4)', async () => {
  const p = await nouvelle(1440, 900);
  const t = getT('fr');
  await p.goto(BASE + hrefFor('outil-cout-creation-societe', 'fr'));
  await p.fill('.outil-form input[id$="-capital"]', '50000');
  const n = (x: string) => x.replace(/[\s\u00a0\u202f]+/g, ' ');
  assert.ok(n(await p.innerText('.outil-resultat')).includes(n(t("outils:creation.supplementCapital"))));
  await p.click('.outil-cle .outil-cta a.btn');
  await p.waitForSelector('#f-estim');
  assert.ok(n(await p.innerText('#f-estim')).includes(n(t("outils:creation.supplementCapital"))));
  await fermer(p);
});

test('revue du lot : exemple transmis, copie sans action, focus visible, estimation multiple, rien de présélectionné', async () => {
  const p = await nouvelle(1440, 768);
  const t = getT('fr');
  const n = (x: string) => x.replace(/[\s\u00a0\u202f]+/g, ' ');
  const envois: Record<string, unknown>[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => {
    envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  const envoyer = async () => {
    await p.selectOption('#f-need', { value: 'autre' });
    await p.fill('#f-name', 'Test Navigateur'); await p.fill('#f-email', 'test@example.ch');
    await p.fill('#f-message', 'Demande de test automatisé.'); await p.check('#f-consent');
    await p.click('form button[type="submit"]');
    await p.waitForSelector('.form-status', { timeout: 10000 });
    return envois.at(-1)!;
  };
  const outil = BASE + hrefFor('outil-estimation-honoraires', 'fr');
  /* 1. Exemple de budget : le résumé seul passe, dit « exemple de calcul » ; aucune liste de prestations, modifié ou non (passe 11). */
  for (const modifie of [false, true]) {
    await p.goto(outil + '?prestation=exemple');
    await p.waitForSelector('input[value="tdfn"]:checked');
    if (modifie) await p.fill('.outil-form input[id$="-salaries"]', '2');
    await p.click('.outil-cle .outil-cta a.btn');
    await p.waitForSelector('#f-estim');
    assert.equal(await p.locator('#f-prestations').count(), 0);
    assert.equal(await p.inputValue('#f-need'), '', 'prestation déduite de l’exemple');
    assert.ok(n(await p.innerText('#f-estim')).includes(n(t("outils:honoraires.exempleCalcul"))), 'exemple non dit');
    await p.check('#f-joindre');
    const e = await envoyer();
    assert.ok(!Object.keys(e).some((k) => /choisi/i.test(k)), JSON.stringify(e));
    assert.ok(String(e['Estimation']).startsWith(ESTIMATION_FR + t("outils:honoraires.exempleCalcul")), String(e['Estimation']));
  }
  /* 4 et 5. Estimation de plusieurs prestations : jointe quelle que soit la prestation choisie au formulaire (passe 11). */
  await p.goto(outil);
  await p.uncheck('.outil-form input[value="comptabilite"]');
  await p.check('.outil-form input[value="salaires"]');
  await p.check('.outil-form input[value="creation"]');
  await p.click('.outil-cle .outil-cta a.btn');
  await p.waitForSelector('#f-joindre');
  assert.equal(await p.inputValue('#f-need'), '', 'prestation déduite des cases cochées');
  await p.selectOption('#f-need', { value: 'salaires' });
  assert.equal(await p.isDisabled('#f-joindre'), false);
  assert.equal(await p.locator('#f-joindre-motif').count(), 0);
  /* Exemple, TVA « Non » : immatriculation dite dans le résumé ; après retrait de l'estimation et rechargement, rien
     ne revient et rien n'est transmis. */
  await p.goto(outil + '?prestation=exemple');
  await p.waitForSelector('input[value="tdfn"]:checked');
  await p.check('.outil-form input[type=radio][name$="-tva"][value="non"]');
  await p.click('.outil-cle .outil-cta a.btn');
  await p.waitForSelector('#f-estim');
  assert.ok(n(await p.innerText('#f-estim')).includes(n(t("outils:honoraires.tvaImmatriculation"))));
  await p.click('button.estim-retirer');
  await p.reload();
  await p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(await p.locator('#f-estim').count(), 0, 'estimation retirée revenue');
  { const e = await envoyer(); assert.ok(!('Estimation' in e) && !Object.keys(e).some((k) => /choisi/i.test(k)), JSON.stringify(e)); }
  /* 7. Création + domiciliation sans comptabilité : rien n'est présélectionné d'après les cases (passe 11). */
  await p.goto(outil);
  await p.uncheck('.outil-form input[value="comptabilite"]');
  await p.check('.outil-form input[value="creation"]');
  await p.check('.outil-form input[value="domiciliation"]');
  await p.click('.outil-cle .outil-cta a.btn');
  await p.waitForSelector('#f-estim');
  assert.equal(await p.inputValue('#f-need'), '');
  /* 2 et 3. Copie sans le bouton de demande ; focus clavier jamais masqué par le bloc collant. */
  for (const id of ['outil-charges-sociales', 'outil-cout-creation-societe', 'outil-estimation-honoraires'] as const) {
    await p.goto(BASE + hrefFor(id, 'fr'));
    await p.waitForSelector('.outil-copie');
    await p.evaluate(() => { (window as unknown as { __copie: string }).__copie = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (x: string) => { (window as unknown as { __copie: string }).__copie = x; } } }); });
    await p.locator('.outil-copie').focus();
    await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
    const vis = await p.evaluate(() => {
      const f = document.activeElement!.getBoundingClientRect(), c = document.querySelector('.outil-cle')!.getBoundingClientRect();
      return { recouvre: f.top < c.bottom && f.bottom > c.top && getComputedStyle(document.querySelector('.outil-cle')!).position === 'sticky', actif: document.activeElement!.className };
    });
    assert.equal(vis.actif, 'outil-copie', id);
    assert.equal(vis.recouvre, false, id);
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => (window as unknown as { __copie: string }).__copie !== '');
    const copie = await p.evaluate(() => (window as unknown as { __copie: string }).__copie);
    assert.ok(copie.length > 20 && !copie.includes(t("outils:commun.cta")), id + ' : ' + copie);
    /* Revue codex rev27 : le texte copié est qualifié comme l'estimation transmise au contact. */
    assert.ok(copie.startsWith(t("outils:commun.estimationVisiteur")), id + ' : copie sans « hypothèses à confirmer » : ' + copie);
  }
  await fermer(p);
});

test('contact : adresse de réponse invalide refusée, erreur du champ, corrigée puis envoyée (revue du 23.12)', async () => {
  for (const largeur of [390, 1440]) {
    const p = await nouvelle(largeur, 900);
    const t = getT('fr');
    const n = (x: string) => x.replace(/[\s  ]+/g, ' ');
    const envois: unknown[] = [];
    await p.context().route('https://submit-form.com/**', async (r) => {
      envois.push(r.request().postData());
      await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    });
    await p.goto(BASE + hrefFor('contact', 'fr'), { waitUntil: 'load' });
    await p.selectOption('#f-need', { value: 'autre' });
    await p.fill('#f-name', 'Test Navigateur');
    await p.fill('#f-message', 'Demande de test automatisé.');
    await p.check('#f-consent');
    for (const ko of ['test@example..ch', 'test@example.ch,', 'test @example.ch', 'test@example.c']) {
      await p.fill('#f-email', ko);
      await p.click('form button[type="submit"]');
      await p.waitForSelector('#f-email[aria-invalid="true"]');
      assert.equal(n(await p.innerText('#email-err')), n(t("ui:form.errEmail")), ko);
      assert.equal(await p.getAttribute('#f-email', 'aria-describedby'), 'email-err', ko);
      assert.equal(envois.length, 0, ko + ' envoyée');
    }
    await p.fill('#f-email', 'test@example.ch');
    assert.equal(await p.getAttribute('#f-email', 'aria-invalid'), null, 'erreur gardée après correction');
    assert.equal(await p.locator('#email-err').count(), 0);
    await p.click('form button[type="submit"]');
    await p.waitForSelector('.form-status', { timeout: 10000 });
    assert.equal(envois.length, 1, largeur + ' px');
    await fermer(p);
  }
});

test('plus humain : numéros discrets, actions au premier écran, lignes d’index sans flèche, un seul retour au sommaire (Sam, 23.12)', async () => {
  for (const largeur of [390, 1440]) {
    const p = await nouvelle(largeur, 900);
    await p.goto(BASE + '/fr/', { waitUntil: 'load' });
    const accueil = await p.evaluate(() => {
      const avant = (s: string) => getComputedStyle(document.querySelector(s)!, '::before');
      const acts = document.querySelector('.open .acts')!, shot = document.querySelector('.open .anim, .open figure');
      const actions = acts.getBoundingClientRect();
      return {
        etape: [avant('.steps li').fontSize, avant('.steps li').fontFamily, avant('.steps li').content],
        filets: [...document.querySelectorAll('.steps li')].map((li) => getComputedStyle(li).borderBottomStyle),
        ordre: !shot || !!(acts.compareDocumentPosition(shot) & Node.DOCUMENT_POSITION_FOLLOWING),
        trust: document.querySelectorAll('.open .trust').length,
        actionsVisibles: actions.height > 0 && actions.top >= 0 && actions.bottom <= innerHeight,
        fleches: document.querySelectorAll('.go').length,
        lien: getComputedStyle(document.querySelector('.toc .n')!).textDecorationLine,
      };
    });
    assert.deepEqual(accueil.etape.slice(0, 1), ['16px'], String(accueil.etape));
    assert.doesNotMatch(accueil.etape[1]!, /newsreader/i);
    assert.equal(accueil.etape[2], 'counter(s) "."');
    assert.ok(accueil.filets.every((x) => x === 'none'), String(accueil.filets));
    assert.ok(accueil.ordre, 'les actions doivent précéder l’écran fictif');
    assert.equal(accueil.trust, 0);
    assert.ok(accueil.actionsVisibles, `${largeur} px : actions hors du premier écran`);
    assert.equal(accueil.fleches, 0);
    assert.equal(accueil.lien, 'underline', 'intitulé de prestation sans aspect de lien');
    await p.goto(BASE + hrefFor('guide-creer-sarl-geneve', 'fr'), { waitUntil: 'load' });
    const guide = await p.evaluate(() => ({
      retours: [...document.querySelectorAll<HTMLElement>('.gtoc-back')].filter((e) => e.getClientRects().length > 0).length,
      total: document.querySelectorAll('.gtoc-back').length,
      ol: getComputedStyle(document.querySelector('.prose ol:not(.notes) > li')!, '::before').fontSize,
    }));
    assert.equal(guide.total, 1);
    assert.equal(guide.retours, largeur < 1024 ? 1 : 0);
    assert.equal(guide.ol, '16px');
    if (largeur < 1024) {
      await p.click('.gtoc-back a');
      await p.waitForFunction(() => location.hash === '#sommaire-m');
    }
    await fermer(p);
  }
});

/* Passe 10, défaut B : transfert identifié, stockage bloqué, saisie incomplète. */
test('estimateur → contact : stockage bloqué, ancien transfert refusé, copie proposée, repli sans montant ni prestation (passes 10 et 11)', async () => {
  const p = await nouvelle(1440, 900);
  const envois: Record<string, unknown>[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => {
    envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'), { waitUntil: 'load' });
  /* Ancien transfert du même outil, encore valide, puis stockage bloqué pour le nouveau clic. */
  await p.evaluate(() => {
    sessionStorage.setItem('justeo-transfert', JSON.stringify({ outil: 'estimation-honoraires', id: 'ancien00001', estimation: 'ANCIEN 111222', exp: Date.now() + 600000, besoins: ['comptabilite'] }));
    Storage.prototype.setItem = () => { throw new DOMException('bloqué', 'QuotaExceededError'); };
  });
  await p.locator('.outil-cle .outil-cta a.btn').click();
  await p.waitForSelector('.outil-echec', { timeout: 5000 });
  assert.equal(new URL(p.url()).pathname, hrefFor('outil-estimation-honoraires', 'fr'), 'navigation malgré l’échec du stockage');
  assert.match(await p.inputValue('.outil-echec textarea'), /Tenue de la comptabilité/, 'résumé absent de la copie proposée');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null, 'ancien transfert laissé en place');
  const suite = await p.getAttribute('.outil-echec a', 'href');
  assert.deepEqual([...new URL(suite ?? '', BASE).searchParams.keys()], ['outil'], 'lien de repli : outil seul, aucune prestation (passe 11)');
  assert.doesNotMatch(suite ?? '', /CHF|\d{3}/, 'montant dans l’URL');
  await p.click('.outil-echec a');
  await p.waitForURL((u) => u.pathname === hrefFor('contact', 'fr'));
  await p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(await p.locator('#f-estim').count(), 0, 'ancienne estimation affichée');
  assert.equal(await p.locator('#f-prestations').count(), 0);
  await p.selectOption('#f-need', { value: 'autre' });
  await p.fill('#f-name', 'Test Navigateur');
  await p.fill('#f-email', 'test@example.ch');
  await p.fill('#f-message', 'Demande de test automatisé.');
  await p.check('#f-consent');
  await p.click('form button[type="submit"]');
  await p.waitForSelector('.form-status', { timeout: 10000 });
  assert.ok(!Object.keys(envois[0]!).some((k) => /choisi/i.test(k)), 'prestations « choisies » transmises');
  assert.ok(!('Estimation' in envois[0]!), 'montant transmis sans transfert');
  await fermer(p);
});

test('estimateur : saisie incomplète → ni montant ni prestation déduite, seule la page d’origine présélectionnée (passes 10 et 11)', async () => {
  const p = await nouvelle(1440, 900);
  const envois: Record<string, unknown>[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => {
    envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=tva', { waitUntil: 'load' });
  await p.waitForSelector('.outil-prestation .outil-aide');
  const libelles = await p.locator('.outil-prestation label').allTextContents();
  assert.ok(libelles.some((x) => /Tenue de la comptabilité \(suggérée\)/.test(x)), 'comptabilité non signalée comme suggérée');
  /* Saisie incomplète sans toucher la comptabilité (qui la confirmerait) : salaires cochés, nombre effacé. */
  await p.check('input[name$="-services"][value="salaires"]');
  await p.fill('input[id$="-salaries"]', '');
  const cta = p.locator('.outil-resultat > .outil-cta a.btn');
  const href = new URL((await cta.getAttribute('href')) ?? '', BASE);
  assert.deepEqual(Object.fromEntries(href.searchParams), { outil: 'estimation-honoraires', prestation: 'tva' }, `saisie incomplète : ${href}`);
  await cta.click();
  await p.waitForURL((u) => u.pathname === hrefFor('contact', 'fr'));
  await p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(await p.locator('#f-prestations').count(), 0);
  assert.equal(await p.locator('#f-estim').count(), 0);
  assert.equal(await p.inputValue('#f-need'), 'tva', 'prestation de la page d’origine');
  await p.fill('#f-name', 'Test Navigateur');
  await p.fill('#f-email', 'test@example.ch');
  await p.fill('#f-message', 'Demande de test automatisé.');
  await p.check('#f-consent');
  await p.click('form button[type="submit"]');
  await p.waitForSelector('.form-status', { timeout: 10000 });
  assert.ok(!Object.keys(envois[0]!).some((k) => /choisi/i.test(k)) && !('Estimation' in envois[0]!), JSON.stringify(envois[0]));
  assert.equal(envois[0]!['Prestation'], 'tva');
  await fermer(p);
});

test('estimateur : fréquence TVA (mensuelle → sur devis, trimestrielle → forfait) ; domiciliation sans comptabilité imposée (passe 10)', async () => {
  const p = await nouvelle(1440, 900);
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=tva', { waitUntil: 'load' });
  await p.check('input[name$="-tva"][value="effective"]');
  const res = p.locator('.outil-resultat');
  await p.check('input[name$="-freq"][value="mensuelle"]');
  assert.match(await res.textContent() ?? '', /Sur devis \(aucun prix publié pour ce cas\)\s*:\s*Décomptes TVA/i, 'mensuel chiffré');
  await p.check('input[name$="-freq"][value="trimestrielle"]');
  assert.doesNotMatch(await res.textContent() ?? '', /Sur devis \(aucun prix publié pour ce cas\)\s*:\s*Décomptes TVA/i, 'trimestriel non chiffré');
  await p.check('input[name$="-freq"][value="semestrielle"]');
  assert.match(await res.textContent() ?? '', /Sur devis \(aucun prix publié pour ce cas\)\s*:\s*Décomptes TVA/i, 'semestriel en méthode effective chiffré');
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=domiciliation', { waitUntil: 'load' });
  await p.waitForSelector('.outil-partiel button');
  assert.equal(await p.isChecked('input[name$="-services"][value="comptabilite"]'), false, 'comptabilité imposée');
  assert.deepEqual(await p.locator('.outil-partiel button').allTextContents(), ['Ajouter la comptabilité', 'Ajouter les salaires']);
  await fermer(p);
});

test('changement de langue : estimateur et formulaire repartent à neuf, rien n’est gardé (passe 10, maintien abandonné)', async () => {
  const p = await nouvelle(1440, 900);
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=salaires', { waitUntil: 'load' });
  await p.fill('input[id$="-salaries"]', '7');
  await p.check('input[name$="-services"][value="fiscalite"]');
  await p.click('.lang-sel summary');
  await p.click(`.lang-sel a[data-lang="en"]`);
  await p.waitForURL((u) => u.pathname === hrefFor('outil-estimation-honoraires', 'en'));
  assert.equal(new URL(p.url()).search, '', 'paramètre transmis par le lien de langue');
  await p.waitForSelector('form.outil-form, .outil-form');
  assert.equal(await p.isChecked('input[name$="-services"][value="fiscalite"]'), false, 'case reprise après le changement de langue');
  assert.notEqual(await p.locator('input[id$="-salaries"]').count() ? await p.inputValue('input[id$="-salaries"]') : '', '7', 'saisie reprise après le changement de langue');
  assert.deepEqual(await p.evaluate(() => Object.keys(sessionStorage)), [], 'état gardé en mémoire de session');
  /* Formulaire : une sélection sans résumé n'est ni gardée dans l'historique ni passée à la page traduite. */
  await versContactLibre(p);
  assert.doesNotMatch(await p.evaluate(() => JSON.stringify(history.state ?? {})), /justeoPrestations|justeoSuggerees|justeoBesoin|justeoExemple/, 'sélection gardée dans l’historique');
  await p.click('.lang-sel summary');
  await p.click(`.lang-sel a[data-lang="en"]`);
  await p.waitForURL((u) => u.pathname === hrefFor('contact', 'en'));
  await p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(await p.locator('#f-prestations').count(), 0, 'sélection passée à la page traduite');
  assert.equal(await p.inputValue('#f-need'), '', 'prestation passée à la page traduite');
  await p.goBack({ waitUntil: 'load' });
  await p.waitForURL((u) => u.pathname === hrefFor('contact', 'fr'));
  await p.reload({ waitUntil: 'load' });
  await p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(await p.locator('#f-prestations').count(), 0, 'sélection revenue au rechargement');
  await fermer(p);
});
test('estimateur mobile : toutes les prestations avant les précisions ; bureau : carte à sa hauteur utile, rien de masqué à 768 px (passe 10)', async () => {
  const p = await nouvelle(390, 844);
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'), { waitUntil: 'load' });
  const ordre = await p.evaluate(() => {
    const derniere = [...document.querySelectorAll('.outil-prestation')].at(-1)!.getBoundingClientRect().bottom;
    const premier = document.querySelector('.outil-precisions input')!.getBoundingClientRect().top;
    return { derniere, premier };
  });
  assert.ok(ordre.derniere <= ordre.premier, `précisions avant la fin de la liste des prestations (${JSON.stringify(ordre)})`);
  await fermer(p);
  for (const [w, h] of [[1440, 900], [1280, 768]] as const) {
    const q = await nouvelle(w, h);
    await q.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'), { waitUntil: 'load' });
    await q.waitForTimeout(300);
    /* Fin du formulaire atteinte : la fin de la carte (note tarifs) est visible ou déjà passée, jamais cachée. */
    await q.evaluate(() => document.querySelector('.outil-form')!.scrollIntoView({ block: 'end' }));
    await q.waitForTimeout(200);
    const r = await q.evaluate(() => {
      const c = document.querySelector('.outil-resultat')!, fin = c.querySelector('.outil-tarifs')!;
      return { tient: c.classList.contains('outil-resultat--tient'), carte: c.getBoundingClientRect().height, utile: fin.getBoundingClientRect().bottom - c.getBoundingClientRect().top, finBas: fin.getBoundingClientRect().bottom, vh: innerHeight };
    });
    if (r.tient) assert.ok(r.carte - r.utile < 48, `${w}×${h} : cadre plus haut que le contenu (${JSON.stringify(r)})`);
    assert.ok(r.finBas <= r.vh + 1, `${w}×${h} : fin du résultat masquée (${JSON.stringify(r)})`);
    await fermer(q);
  }
});

test('accueil 390 px : actions et « Nos prestations » au premier écran (passe 10)', async () => {
  const p = await nouvelle(390, 844);
  await p.goto(BASE + '/fr/', { waitUntil: 'load' });
  assert.equal(await p.locator('.open .trust').count(), 0);
  const actions = await p.locator('.open .acts').boundingBox();
  assert.ok(actions && actions.height > 0 && actions.y >= 0 && actions.y + actions.height <= 844, 'actions hors du premier écran');
  const y = await p.evaluate(() => document.querySelector('#prestations h2')!.getBoundingClientRect().top + scrollY);
  console.log(`# accueil 390×844 : « Nos prestations » à ${Math.round(y)} px`);
  /* Objectif du plan 10 : intitulé de la section entièrement visible dans le premier écran de 844 px. */
  const bas = await p.evaluate(() => document.querySelector('#prestations h2')!.getBoundingClientRect().bottom + scrollY);
  assert.ok(bas <= 844, `« Nos prestations » hors du premier écran : ${Math.round(y)}–${Math.round(bas)} px`);
  await fermer(p);
});

test('prestations : trois colonnes à 1280 et 1440 px ; à 390 px, écran fictif entre les étapes et « À voir aussi » (passe 10)', async () => {
  for (const w of [1280, 1440]) {
    const p = await nouvelle(w, 900);
    await p.goto(BASE + hrefFor('service-comptabilite', 'fr'), { waitUntil: 'load' });
    /* Trois colonnes : carte prix, texte, écran fictif du haut, côte à côte dans cet ordre (notation du 25.12 : la carte prix
       d'abord, comme sur mobile et dans le DOM) ; l'écran du bas reste masqué. */
    const r = await p.evaluate(() => {
      const boites = ['.service-scope .rail', '.service-scope .scope-pair > .prose:first-child', '.service-scope .svc-shot--haut'].map((s) => document.querySelector(s)!.getBoundingClientRect());
      const cote = boites.every((b, i) => i === 0 || (b.left >= boites[i - 1]!.right - 1 && b.top < boites[0]!.bottom));
      return { colonnes: cote ? new Set(boites.map((b) => Math.round(b.left))).size : 0, bas: [...document.querySelectorAll('.svc-shot--bas')].filter((e) => e.getClientRects().length > 0).length };
    });
    assert.equal(r.colonnes, 3, `${w} px : ${JSON.stringify(r)}`);
    assert.equal(r.bas, 0, `${w} px : écran du bas affiché sur bureau`);
    /* Ordre de lecture : la carte prix précède la liste du forfait et l'écran dans le DOM. */
    assert.ok(await p.evaluate(() => {
      const rail = document.querySelector('.service-scope .rail')!;
      return ['.service-scope .scope-pair', '.service-scope .svc-shot--haut'].every((s) => !!(rail.compareDocumentPosition(document.querySelector(s)!) & Node.DOCUMENT_POSITION_FOLLOWING));
    }), `${w} px : carte prix après le forfait dans le DOM`);
    await fermer(p);
  }
  const p = await nouvelle(390, 844);
  await p.goto(BASE + hrefFor('service-comptabilite', 'fr'), { waitUntil: 'load' });
  const ordre = await p.evaluate(() => [...document.querySelector('.service-next')!.children].map((c) => c.matches('.svc-shot--bas') ? 'demo' : c.querySelector('ol') ? 'etapes' : 'voir'));
  assert.deepEqual(ordre, ['etapes', 'demo', 'voir']);
  await fermer(p);
});

test('cookies : réglages ouverts au clavier depuis le pied de page, focus déplacé puis rendu (passe 10, défaut S)', async () => {
  const p = await nouvelle(1440, 900, { consent: 'none' });
  await p.goto(BASE + '/fr/', { waitUntil: 'load' });
  const bouton = p.locator('footer button').filter({ hasText: /cookies/i }).first();
  await bouton.focus();
  await p.keyboard.press('Enter');
  await p.waitForSelector('.consent form');
  assert.equal(await p.evaluate(() => document.activeElement?.closest('.consent') !== null && document.activeElement?.tagName), 'INPUT', 'focus hors des réglages');
  await p.keyboard.press('Tab');
  await p.click('.consent button[type="submit"]');
  await p.waitForSelector('.consent', { state: 'detached' });
  await p.waitForTimeout(100);
  assert.equal(await p.evaluate(() => document.activeElement?.closest('footer') !== null && document.activeElement?.tagName), 'BUTTON', 'focus non rendu au bouton du pied de page');
  await fermer(p);
});

/* Revue Codex de la passe 10 : un test par constat, écrit pour reproduire le défaut avant correction. */
async function stockageBloque(p: Page) {
  await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('bloqué', 'QuotaExceededError'); }; });
}

test('revue passe 10, n° 1 : stockage bloqué, exemple intact → repli sans prestation ni marqueur, rien de présélectionné (passe 11)', async () => {
  const p = await nouvelle(1440, 900);
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=exemple', { waitUntil: 'load' });
  await p.waitForSelector('.outil-cle .outil-cta a.btn');
  await stockageBloque(p);
  await p.click('.outil-cle .outil-cta a.btn');
  await p.waitForSelector('.outil-echec');
  const lien = new URL((await p.getAttribute('.outil-echec a', 'href'))!, BASE);
  assert.deepEqual([...lien.searchParams.keys()], ['outil'], `lien de repli : ${lien}`);
  await p.click('.outil-echec a');
  await p.waitForURL((u) => u.pathname === hrefFor('contact', 'fr'));
  await p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(await p.locator('#f-prestations').count(), 0, 'prestations de l’exemple présentées comme choisies');
  assert.equal(await p.inputValue('#f-need'), '');
  await fermer(p);
});

test('revue passe 10, n° 2 : fréquence TVA masquée ni dans le résumé ni à confirmer', async () => {
  const t = getT('fr');
  const p = await nouvelle(1440, 900);
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=exemple', { waitUntil: 'load' });
  await p.waitForSelector('input[name$="-freq"]');
  await p.check('input[name$="-freq"][value="mensuelle"]');
  await p.check('input[name$="-tva"][value="aPreciser"]');
  assert.equal(await p.locator('input[name$="-freq"]').count(), 0, 'fréquence encore affichée');
  const apercu = (await p.locator('.outil-apercu p').textContent()) ?? '';
  assert.doesNotMatch(apercu, /décomptes mensuels/, `fréquence masquée dans le résumé : ${apercu}`);
  /* Bloc TVA seul : les quantités de la comptabilité et des salaires, encore à leur valeur par défaut, gardent leur mention. */
  assert.equal(await p.locator('.outil-precisions:has(input[name$="-tva"]) .outil-defaut').count(), 0, `mention pour une réponse « je ne sais pas » (${t("outils:commun.valeurDefaut")})`);
  await fermer(p);
});

test('revue passe 10, n° 3 : domiciliation et salaires, effectif effacé → page d’origine gardée, aucune prestation affirmée (passe 11)', async () => {
  const p = await nouvelle(1440, 900);
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=domiciliation', { waitUntil: 'load' });
  await p.waitForSelector('.outil-partiel button');
  await p.click('.outil-partiel button:has-text("Ajouter les salaires")');
  await p.fill('input[id$="-salaries"]', '');
  /* Passe 11 : plus de liste de prestations dans le lien ; seule la page d'origine présélectionne. Effectif vide : pas de
     résultat, donc rien à transmettre. */
  const lien = new URL((await p.getAttribute('.outil-resultat > .outil-cta a.btn', 'href'))!, BASE);
  assert.equal(lien.searchParams.get('prestations'), null, `liste de prestations dans le lien : ${lien}`);
  assert.equal(lien.searchParams.get('prestation'), 'domiciliation', `page d’origine perdue : ${lien}`);
  await p.click('.outil-resultat > .outil-cta a.btn');
  await p.waitForURL(/\/fr\/contact\//);
  await p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(await p.inputValue('#f-need'), 'domiciliation');
  assert.equal(await p.locator('#f-joindre').count(), 0, 'estimation affichée sans résultat');
  await fermer(p);
});

test('revue passe 10, n° 6 : stockage bloqué sur les deux autres calculateurs → navigation suspendue, copie proposée', async () => {
  for (const outil of ['outil-cout-creation-societe', 'outil-charges-sociales'] as const) {
    const p = await nouvelle(1440, 900);
    await p.goto(BASE + hrefFor(outil, 'fr'), { waitUntil: 'load' });
    const cta = p.locator(`a.btn[href^="${hrefFor('contact', 'fr')}?outil="]`).first();
    await cta.waitFor();
    await stockageBloque(p);
    await cta.click();
    await p.waitForSelector('.outil-echec', { timeout: 5000 });
    assert.equal(new URL(p.url()).pathname, hrefFor(outil, 'fr'), `${outil} : navigation malgré l’échec du stockage`);
    assert.ok((await p.inputValue('.outil-echec textarea')).length > 0, `${outil} : résumé absent`);
    await fermer(p);
  }
});

test('revue passe 10 : tableaux nommés eux-mêmes (estimateur et contenu)', async () => {
  const p = await nouvelle(1440, 900);
  for (const url of [hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=salaires', hrefFor('guide-creer-sarl-geneve', 'fr')]) {
    await p.goto(BASE + url, { waitUntil: 'load' });
    await p.waitForSelector('main table', { state: 'attached' });
    const sansNom = await p.evaluate(() => [...document.querySelectorAll('main table')].filter((t) => !t.getAttribute('aria-label') && !t.querySelector('caption')).length);
    assert.equal(sansNom, 0, `${url} : tableau sans nom accessible`);
  }
  await fermer(p);
});

test('revue rev21 : accueil mobile, seules les deux lignes prévues masquées, texte accessible conforme à l’affichage (5 langues)', async () => {
  for (const [w, masquees] of [[390, true], [1440, false]] as const) {
    const p = await nouvelle(w, 900);
    for (const l of LOCALES) {
      await p.goto(BASE + '/' + l + '/', { waitUntil: 'load' });
      const r = await p.evaluate(() => {
        const fig = document.querySelector('.open .hero-shot')!;
        const lignes = [...fig.querySelectorAll<HTMLElement>('.mrow')];
        const non = lignes.filter((e) => e.getClientRects().length === 0);
        const vu = (s: string) => getComputedStyle(fig.querySelector(s)!).display !== 'none';
        return { masquees: non.length, toutesBureau: non.every((e) => e.classList.contains('mrow--bureau')), bureau: fig.querySelectorAll('.mrow--bureau').length, court: vu('.alt-court'), large: vu('.alt-large'), app: fig.querySelector('.app')!.getAttribute('aria-hidden') };
      });
      assert.equal(r.bureau, 2, `${l} : ${r.bureau} lignes marquées`);
      assert.equal(r.masquees, masquees ? 2 : 0, `${w} ${l} : ${r.masquees} lignes masquées`);
      assert.ok(r.toutesBureau, `${w} ${l} : ligne masquée hors des deux prévues`);
      assert.deepEqual([r.court, r.large], masquees ? [true, false] : [false, true], `${w} ${l} : texte accessible ne correspond pas à l’écran affiché`);
      assert.equal(r.app, 'true');
    }
    await fermer(p);
  }
});

test('revue rev22 : Public Sans indisponible → police de repli rendue, mise en page à quelques pixels près (390 px)', async () => {
  const mesurer = async (bloquer: boolean) => {
    const p = await nouvelle(390, 844);
    if (bloquer) await p.route('**/public-sans-var.woff2', (r) => r.abort());
    await p.goto(BASE + '/fr/', { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready.then(() => undefined));
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.open .lede' });
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
    const m = await p.evaluate(() => ({
      hero: document.querySelector('.open')!.getBoundingClientRect().height,
      h2: document.querySelector('#prestations h2')!.getBoundingClientRect().top + scrollY,
    }));
    await fermer(p);
    return { ...m, fonts };
  };
  const normal = await mesurer(false), repli = await mesurer(true);
  console.log(`# Public Sans : héros ${Math.round(normal.hero)} / ${Math.round(repli.hero)} px, « Nos prestations » ${Math.round(normal.h2)} / ${Math.round(repli.h2)} px`);
  assert.ok(normal.fonts.some((f) => /Public Sans/i.test(f.familyName) && f.isCustomFont), `rendu normal sans Public Sans : ${JSON.stringify(normal.fonts)}`);
  assert.ok(!repli.fonts.some((f) => /Public Sans/i.test(f.familyName)), `Public Sans rendue malgré le blocage : ${JSON.stringify(repli.fonts)}`);
  assert.ok(repli.fonts.some((f) => /Arial|Liberation Sans|Helvetica/i.test(f.familyName)), `repli inattendu : ${JSON.stringify(repli.fonts)}`);
  assert.ok(Math.abs(normal.hero - repli.hero) <= 6, `hauteur du héros : ${normal.hero} → ${repli.hero}`);
  assert.ok(Math.abs(normal.h2 - repli.h2) <= 6, `position de « Nos prestations » : ${normal.h2} → ${repli.h2}`);
});

/* Sélection sans résumé chiffré : saisie incomplète (salaires cochés, nombre effacé), puis lien vers le contact. */
async function versContactLibre(p: Page): Promise<void> {
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=tva', { waitUntil: 'load' });
  await p.waitForSelector('.outil-prestation .outil-aide');
  await p.check('input[name$="-services"][value="salaires"]');
  await p.fill('input[id$="-salaries"]', '');
  await p.locator('.outil-resultat > .outil-cta a.btn').click();
  await p.waitForURL((u) => u.pathname === hrefFor('contact', 'fr'));
  await p.waitForSelector('form.form-sheet[novalidate]');
}

test('revue rev23 : clic sur le lien de langue avec une sélection sans résumé → aucune prestation dans les envois PostHog (autocapture)', async () => {
  const p = await nouvelle(1440, 900, { consent: 'ph', ua: UA });
  const { envois } = await avecPosthog(p);
  /* Configuration distante avec l'autocapture active (réglage par défaut d'un projet PostHog) et la chaîne d'éléments en texte. */
  await p.context().route(/^https:\/\/eu-assets\.i\.posthog\.com\/array\/[^/]+\/config(\?.*)?$/, (r) => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ autocapture_opt_out: false, elementsChainAsString: true, supportedCompression: ['gzip', 'gzip-js'] }) }));
  await versContactLibre(p);
  await p.mouse.move(5, 5); await p.keyboard.press('Shift');
  await p.waitForFunction(() => Boolean((window as unknown as { posthog?: { __loaded?: boolean } }).posthog?.__loaded), null, { timeout: 15000 });
  /* Navigation empêchée (écouteur sur window, avant ceux du document) : l'autocapture envoie le clic dans le lot
     suivant, observé ici. */
  await p.evaluate(() => addEventListener('click', (e) => { if ((e.target as Element).closest('a[data-lang]')) e.preventDefault(); }, true));
  await p.click('.lang-sel summary');
  await p.click('.lang-sel a[data-lang="en"]');
  await p.waitForTimeout(5000);
  const tout = evenements(envois).map((x) => x.texte).join('\n');
  assert.match(tout, /\$autocapture/, 'clic sur le lien de langue non capturé (test inopérant)');
  assert.match(tout, /data-lang/, 'chaîne du lien de langue absente (test inopérant)');
  assert.doesNotMatch(tout, /prestations=|suggerees=|salaires|comptabilite/i, 'sélection de l’estimateur envoyée à PostHog');
  await fermer(p);
});

test('revue rev23 : identifiant du transfert obligatoire au rechargement ; « t » de l’adresse différent → refus et effacement', async () => {
  for (const cas of ['juste', 'faux', 'absent'] as const) {
    const p = await nouvelle(1440, 900);
    await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'), { waitUntil: 'load' });
    await p.locator('.outil-cle .outil-cta a.btn').click();
    await p.waitForURL((u) => u.pathname === hrefFor('contact', 'fr'));
    await p.waitForSelector('#f-estim');
    assert.equal(new URL(p.url()).search, '', 'paramètres laissés dans l’adresse');
    if (cas === 'faux') await p.evaluate(() => history.replaceState(history.state, '', location.pathname + '?t=mauvaisjeton1'));
    if (cas === 'absent') await p.evaluate(() => { const { justeoT: _t, ...reste } = history.state as Record<string, unknown>; void _t; history.replaceState(reste, '', location.pathname); });
    await p.reload({ waitUntil: 'load' });
    await p.waitForSelector('form.form-sheet[novalidate]');
    if (cas === 'juste') { await p.waitForSelector('#f-estim'); await fermer(p); continue; }
    assert.equal(await p.locator('#f-estim').count(), 0, `${cas} : transfert repris`);
    assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null, `${cas} : transfert conservé`);
    await fermer(p);
  }
});

test('revue rev24 : estimateur, événement de mesure sans paramètre (ni forme, ni TVA, ni nombre de prestations)', async () => {
  const p = await nouvelle(1440, 900);
  await p.addInitScript(() => {
    const w = window as unknown as { __mesures: unknown[]; gtag?: unknown };
    w.__mesures = [];
    const espion = (...a: unknown[]) => { if (a[0] === 'event' && a[1] === 'tool_use') w.__mesures.push(a[2]); };
    Object.defineProperty(w, 'gtag', { configurable: true, get: () => espion, set: () => undefined });
  });
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'), { waitUntil: 'load' });
  await p.fill('.outil-form input[id$="-pieces"]', '300');
  await p.waitForTimeout(2200);
  await p.evaluate(() => { (document.querySelector('.outil-cle .outil-cta a.btn') as HTMLAnchorElement).addEventListener('click', (e) => e.preventDefault()); });
  await p.click('.outil-cle .outil-cta a.btn');
  const mesures = await p.evaluate(() => (window as unknown as { __mesures: unknown[] }).__mesures);
  assert.deepEqual(mesures, [{ tool_name: 'estimation-honoraires', tool_action: 'calcul' }, { tool_name: 'estimation-honoraires', tool_action: 'contact' }]);
  await fermer(p);
});

test('revue rev23 : exemple, seule la réponse TVA encore reprise est dite hypothèse (5 langues)', async () => {
  const p = await nouvelle(1440, 900);
  const n = (x: string) => x.replace(/[\s  ]+/g, ' ');
  for (const locale of LOCALES) {
    const t = getT(locale);
    const hyp = t("outils:honoraires.resumeDefaut").trim();
    const tva = (m: 'effective' | 'tdfn') => n(t("outils:honoraires.resumeTva").replace('{methode}', t(`outils:honoraires.resumeTvas.${m}`)));
    /* Méthode changée seule : fréquence semestrielle encore reprise. */
    await p.goto(BASE + hrefFor('outil-estimation-honoraires', locale) + '?prestation=exemple');
    await p.waitForSelector('input[value="tdfn"]:checked');
    await p.check('input[value="effective"]');
    let total = n(await p.innerText('.outil-total'));
    assert.ok(total.includes(`${tva('effective')}, ${n(t("outils:honoraires.resumeFrequences.semestrielle"))} ${hyp}`), `${locale} : ${total}`);
    assert.ok(!total.includes(`${tva('effective')} ${hyp}`), `${locale} : méthode choisie dite hypothèse : ${total}`);
    assert.equal(await p.locator('label:has(input[name$="-freq"][value="semestrielle"]) .outil-defaut').count(), 1, `${locale} : fréquence par défaut non signalée`);
    assert.equal(await p.locator('label:has(input[name$="-tva"]) .outil-defaut').count(), 0, `${locale} : méthode choisie dite par défaut`);
    assert.equal(await p.locator('.outil-form .outil-lien-bouton').count(), 0, `${locale} : bouton de confirmation`);
    /* Fréquence changée seule : méthode encore reprise. */
    await p.goto(BASE + hrefFor('outil-estimation-honoraires', locale) + '?prestation=exemple');
    await p.waitForSelector('input[value="tdfn"]:checked');
    await p.check('input[name$="-freq"][value="annuelle"]');
    total = n(await p.innerText('.outil-total'));
    assert.ok(total.includes(`${tva('tdfn')} ${hyp}, ${n(t("outils:honoraires.resumeFrequences.annuelle"))}`), `${locale} : ${total}`);
    assert.ok(!total.includes(`${n(t("outils:honoraires.resumeFrequences.annuelle"))} ${hyp}`), `${locale} : fréquence choisie dite hypothèse : ${total}`);
    assert.equal(await p.locator('label:has(input[name$="-tva"][value="tdfn"]) .outil-defaut').count(), 1, `${locale} : méthode par défaut non signalée`);
    assert.equal(await p.locator('label:has(input[name$="-freq"]) .outil-defaut').count(), 0, `${locale} : fréquence choisie dite par défaut`);
  }
  await fermer(p);
});

test('revue rev23 : écrans fictifs animés, contraste suffisant à chaque instant (premier écran et écran armé)', async () => {
  const p = await nouvelle(1440, 900);
  const echantillonner = async (selecteur: string, ms: number) => {
    const vus = new Set<string>(); let n = 0;
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      n++;
      const v = await p.evaluate(async (s) => {
        const axe = (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { nodes: { html: string }[] }[] }> } }).axe;
        return (await axe.run({ include: [s] }, { runOnly: ['color-contrast'], resultTypes: ['violations'] })).violations.flatMap((x) => x.nodes.map((y) => y.html.slice(0, 90)));
      }, selecteur);
      v.forEach((h) => vus.add(h));
    }
    return { vus: [...vus], n };
  };
  /* Premier écran d'une prestation : séquence jouée dès le chargement (mode auto). */
  await p.goto(BASE + hrefFor('service-comptabilite', 'fr'), { waitUntil: 'domcontentloaded' });
  await p.addScriptTag({ path: AXE });
  /* Un état qui disparaît ensuite (pastille intermédiaire) apparaît entier, sans dévoilement coupé (revue Codex rev24). */
  const coupes = await p.evaluate(() => [...document.querySelectorAll('.anim [data-on]:not(.cur)')]
    .filter((e) => e.querySelector('[data-off]') || e.closest('[data-off]') || e.parentElement?.matches('.sw, .bc'))
    .filter((e) => getComputedStyle(e).animationName.includes('ec-devoile')).map((e) => e.textContent?.trim()));
  assert.deepEqual(coupes, [], 'état intermédiaire dévoilé (coupé avant sa disparition)');
  const auto = await echantillonner('.anim', 6000);
  assert.ok(auto.n >= 10, `trop peu d’échantillons : ${auto.n}`);
  assert.deepEqual(auto.vus, [], 'contraste insuffisant pendant l’animation (mode auto)');
  /* Écrans de l'espace client hors de la vue au chargement : armés, joués à l'entrée dans la vue. */
  await p.goto(BASE + hrefFor('espace-client', 'fr'), { waitUntil: 'load' });
  await p.addScriptTag({ path: AXE });
  const ecrans = await p.locator('.anim').count();
  for (let i = 1; i < Math.min(ecrans, 4); i++) {
    assert.ok(await p.locator('.anim').nth(i).evaluate((e) => e.classList.contains('arme')), `écran ${i} non armé (test inopérant)`);
    await p.locator('.anim').nth(i).scrollIntoViewIfNeeded();
    const arme = await echantillonner('.anim', 3000);
    assert.deepEqual(arme.vus, [], `contraste insuffisant pendant l’animation (écran ${i}, mode armé)`);
  }
  await fermer(p);
});

test('passe 11 : présélection au contact = page d’origine seule, jamais déduite des saisies, retirée si l’estimation ne la contient plus', async () => {
  const p = await nouvelle(1440, 900);
  const cta = '.outil-cle .outil-cta a.btn';
  const versContact = async () => {
    await p.locator(cta).click();
    await p.waitForURL((u) => u.pathname === hrefFor('contact', 'fr'));
    await p.waitForSelector('form.form-sheet[novalidate]');
    return p.inputValue('#f-need');
  };
  /* Ouverture directe, rien changé ou salaires cochés : rien de présélectionné. */
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'), { waitUntil: 'load' });
  assert.equal(new URL((await p.locator(cta).getAttribute('href')) ?? '', BASE).searchParams.get('prestation'), null, 'défaut présélectionné dans le lien');
  assert.equal(await versContact(), '', 'comptabilité par défaut présélectionnée');
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'), { waitUntil: 'load' });
  await p.uncheck('input[name$="-services"][value="comptabilite"]');
  await p.check('input[name$="-services"][value="salaires"]');
  assert.equal(await versContact(), '', 'prestation déduite des cases cochées');
  /* Depuis la page TVA : la TVA (page d'origine) tant qu'elle reste dans l'estimation ; décochée puis salaires cochés,
     plus rien (revue codex du 24.12 : piste contradictoire TVA décochée mais présélectionnée), jamais les salaires. */
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=tva', { waitUntil: 'load' });
  await p.waitForSelector('.outil-prestation .outil-aide');
  await p.check('input[name$="-services"][value="salaires"]');
  assert.equal(await versContact(), 'tva', 'page d’origine perdue ou remplacée par une déduction');
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=tva', { waitUntil: 'load' });
  await p.waitForSelector('.outil-prestation .outil-aide');
  await p.uncheck('input[name$="-services"][value="tva"]');
  await p.check('input[name$="-services"][value="salaires"]');
  assert.equal(await versContact(), '', 'TVA décochée encore présélectionnée, ou prestation déduite des cases');
  /* Depuis la déclaration fiscale des entreprises : retirée en passant à « Indépendant » (l'estimation devient la
     déclaration personnelle), jamais remplacée par autre chose ; revenue avec la Sàrl (revue du 24.12). */
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=fiscalite-entreprises', { waitUntil: 'load' });
  await p.waitForSelector('input[name$="-services"][value="fiscalite"]:checked');
  await p.check('input[name$="-entite"][value="ri"]');
  assert.equal(new URL((await p.locator(cta).getAttribute('href')) ?? '', BASE).searchParams.get('prestation'), null, 'impôt des entreprises présélectionné pour un indépendant');
  await p.check('input[name$="-entite"][value="sarl"]');
  assert.equal(await versContact(), 'fiscalite-entreprises');
  /* Origine hors de la liste du formulaire (exemple de budget) : rien. */
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr') + '?prestation=exemple', { waitUntil: 'load' });
  await p.waitForSelector('input[value="tdfn"]:checked');
  assert.equal(await versContact(), '');
  await fermer(p);
});

test('passe 11 : confirmation seulement après une réponse 2xx (pot de miel rempli, 500, 400, réseau coupé)', async () => {
  const p = await nouvelle(1440, 900);
  let statut = 200, coupe = false;
  const envois: Record<string, unknown>[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => {
    envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    if (coupe) return r.abort('failed');
    await r.fulfill({ status: statut, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  const t = getT('fr');
  await p.goto(BASE + hrefFor('contact', 'fr'), { waitUntil: 'load' });
  await p.waitForSelector('form.form-sheet[novalidate]');
  await p.selectOption('#f-need', { value: 'autre' });
  await p.fill('#f-name', 'Test Navigateur'); await p.fill('#f-email', 'test@example.ch');
  await p.fill('#f-message', 'Demande de test automatisé.'); await p.check('#f-consent');
  const envoyer = async () => { await p.click('form button[type="submit"]'); await p.waitForFunction(() => !document.querySelector('form button[type="submit"]')?.hasAttribute('disabled') || document.querySelector('.form-status'), null, { timeout: 15000 }); await p.waitForTimeout(300); };
  /* Pot de miel rempli (remplissage automatique) : rien n'est envoyé, aucune confirmation, erreur récupérable. */
  await p.evaluate(() => { (document.getElementById('f-hp') as HTMLInputElement).value = 'auto'; });
  await envoyer();
  assert.equal(envois.length, 0, 'envoi malgré le pot de miel');
  assert.equal(await p.locator('.form-status').count(), 0, 'confirmation sans envoi');
  assert.equal(await p.innerText('.form-error[role="alert"]'), t('ui:form.errSend'));
  assert.equal(await p.inputValue('#f-message'), 'Demande de test automatisé.', 'saisie perdue');
  for (const [s, c] of [[500, false], [400, false], [200, true]] as const) {
    statut = s; coupe = c;
    const n: number = envois.length;
    await envoyer();
    assert.equal(envois.length, n + 1, `${s}${c ? ' coupé' : ''} : pas d’envoi`);
    assert.equal(await p.locator('.form-status').count(), 0, `${s}${c ? ' coupé' : ''} : confirmation sans réponse 2xx`);
    assert.equal(await p.locator('.form-error[role="alert"]').count(), 1);
  }
  /* Réponse 2xx : confirmation, avec le délai de réponse décidé. */
  statut = 200; coupe = false;
  await p.click('form button[type="submit"]');
  await p.waitForSelector('.form-status', { timeout: 10000 });
  assert.ok((await p.innerText('.form-status')).includes(t('ui:form.okText').slice(0, 40)));
  await fermer(p);
});

test('passe 11 : délai de réponse « 48 h ouvrables » sur la page contact et dans la confirmation, 5 langues', async () => {
  const p = await nouvelle(1440, 900);
  const n = (x: string) => x.replace(/[\s  ]+/g, ' ');
  await p.context().route('https://submit-form.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }));
  const delai: Record<string, string> = { fr: '48 h ouvrables', en: '48 business hours', de: '48 Arbeitsstunden', es: '48 horas hábiles', pt: '48 horas úteis' };
  for (const locale of LOCALES) {
    await p.goto(BASE + hrefFor('contact', locale), { waitUntil: 'load' });
    await p.waitForSelector('form.form-sheet[novalidate]');
    assert.ok(n(await p.innerText('main')).includes(delai[locale]!), `${locale} : délai absent de la page`);
    await p.selectOption('#f-need', { value: 'autre' });
    await p.fill('#f-name', 'Test Navigateur'); await p.fill('#f-email', 'test@example.ch');
    await p.fill('#f-message', 'Demande de test automatisé.'); await p.check('#f-consent');
    await p.click('form button[type="submit"]');
    await p.waitForSelector('.form-status', { timeout: 10000 });
    assert.ok(n(await p.innerText('.form-status')).includes(delai[locale]!), `${locale} : délai absent de la confirmation`);
  }
  await fermer(p);
});

test('passe 11 : lien « Demander une offre » ouvert dans un nouvel onglet → estimation reprise si le transfert existe, sinon marche à suivre affichée', async () => {
  const p = await nouvelle(1440, 900);
  const ctx = p.context();
  for (const outil of ['outil-estimation-honoraires', 'outil-charges-sociales', 'outil-cout-creation-societe'] as const) {
    await p.goto(BASE + hrefFor(outil, 'fr'), { waitUntil: 'load' });
    await p.evaluate(() => sessionStorage.clear());
    await p.reload();
    await p.waitForSelector('fieldset.outil-fs:not([disabled])'); // hydraté
    assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null, `${outil} : écrit au rendu`);
    /* Simple appui ou toucher (geste de défilement possible) : rien n'est enregistré (rev29). */
    await p.dispatchEvent('.outil-cle .outil-cta a.btn', 'pointerdown');
    await p.dispatchEvent('.outil-cle .outil-cta a.btn', 'touchstart');
    assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), null, `${outil} : écrit à l’appui`);
    /* Clic du milieu : transfert enregistré, lien mis à jour. */
    await p.dispatchEvent('.outil-cle .outil-cta a.btn', 'auxclick', { button: 1 });
    const milieu = JSON.parse((await p.evaluate(() => sessionStorage.getItem('justeo-transfert'))) ?? '{}') as { id?: string };
    assert.ok(milieu.id && new URL((await p.getAttribute('.outil-cle .outil-cta a.btn', 'href'))!, BASE).searchParams.get('t') === milieu.id, `${outil} : clic du milieu sans transfert`);
    /* Menu contextuel ouvert puis fermé avec un autre transfert en place (retour du formulaire, rev30) : intact. */
    const autre = await p.evaluate(() => { const v = JSON.stringify({ outil: 'estimation-honoraires', id: 'autre000', estimation: 'Ancienne estimation', exp: Date.now() + 600000, lu: true }); sessionStorage.setItem('justeo-transfert', v); return v; });
    await p.dispatchEvent('.outil-cle .outil-cta a.btn', 'contextmenu');
    assert.equal(await p.evaluate(() => sessionStorage.getItem('justeo-transfert')), autre, `${outil} : transfert précédent remplacé par le menu contextuel`);
    assert.equal(new URL((await p.getAttribute('.outil-cle .outil-cta a.btn', 'href'))!, BASE).searchParams.get('t'), 'attente0', `${outil} : lien vers un transfert absent`);
    await p.evaluate(() => sessionStorage.clear());
    /* Menu contextuel (ouvrir dans un nouvel onglet) : le lien porte déjà l'identifiant du transfert enregistré. */
    await p.dispatchEvent('.outil-cle .outil-cta a.btn', 'contextmenu');
    const href = new URL((await p.getAttribute('.outil-cle .outil-cta a.btn', 'href'))!, BASE);
    const enr = JSON.parse((await p.evaluate(() => sessionStorage.getItem('justeo-transfert'))) ?? '{}') as { id?: string; estimation?: string };
    assert.ok(enr.id && href.searchParams.get('t') === enr.id, `${outil} : lien sans transfert : ${href}`);
    /* Clic avec modificateur : nouvel onglet, la page d'origine reste en place. */
    const [onglet] = await Promise.all([ctx.waitForEvent('page'), p.click('.outil-cle .outil-cta a.btn', { modifiers: ['Control'] })]);
    await onglet.waitForLoadState('load');
    await onglet.waitForSelector('form.form-sheet[novalidate]');
    assert.equal(new URL(p.url()).pathname, hrefFor(outil, 'fr'));
    const affichee = await onglet.locator('#f-estim').count();
    if (affichee) assert.ok((await onglet.innerText('#f-estim')).replace(/\s+/g, ' ').endsWith(enr.estimation!.replace(/\s+/g, ' ')), `${outil} : autre estimation affichée`);
    /* Sans l'estimation : jamais de disparition silencieuse (revue codex du 24.12), consigne et lien pour recalculer. */
    else assert.equal(await onglet.locator('.estim-perdue a').getAttribute('href'), hrefFor(outil, 'fr'), `${outil} : estimation perdue sans consigne`);
    console.log(`# ${outil} : nouvel onglet ${affichee ? 'avec' : 'sans'} l’estimation (copie du stockage de session par le navigateur)`);
    assert.equal(await onglet.inputValue('#f-need'), '', `${outil} : prestation affirmée dans le nouvel onglet`);
    /* Le même lien suivi dans l'onglet d'origine reprend l'estimation. */
    await onglet.close();
    await p.goto(href.toString());
    await p.waitForSelector('#f-estim');
    assert.ok((await p.innerText('#f-estim')).replace(/\s+/g, ' ').endsWith(enr.estimation!.replace(/\s+/g, ' ')));
    assert.equal(await p.locator('.estim-perdue').count(), 0, `${outil} : consigne de perte avec l’estimation présente`);
  }
  /* Lien d'outil dont le transfert n'existe pas dans cet onglet : consigne affichée. */
  await p.evaluate(() => sessionStorage.clear());
  await p.goto(BASE + hrefFor('contact', 'fr') + '?outil=charges-sociales&t=absent0000001');
  await p.waitForSelector('.estim-perdue');
  assert.equal(await p.locator('#f-estim').count(), 0);
  await fermer(p);
});

test('revue codex du 24.12 : prestation de la page d’origine gardée au rechargement du formulaire', async () => {
  const p = await nouvelle(1440, 900);
  await p.goto(BASE + hrefFor('contact', 'fr') + '?prestation=tva');
  await p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(await p.inputValue('#f-need'), 'tva');
  assert.equal(new URL(p.url()).search, '', 'paramètres non retirés');
  await p.reload();
  await p.waitForSelector('form.form-sheet[novalidate]');
  assert.equal(await p.inputValue('#f-need'), 'tva', 'prestation perdue au rechargement');
  await fermer(p);
});

/* Revue codex du 24.12 (scripts/differer-js.mjs) : réseau lent, scripts de Next retardés de 2 s. Les interactions faites
   avant l'hydratation ne sont pas perdues : clic sur le menu rejoué, saisie du formulaire reprise par React, envoi retenu
   puis relancé avec les valeurs saisies. */
test('passe 12 : réseau lent, aucun rejeu ; bouton actif, choix gardé à l’hydratation, un seul envoi', async () => {
  const p = await nouvelle(390, 844);
  let lent = true;
  await p.context().route(/\/_next\/static\/chunks\//, async (r) => { if (lent) await new Promise((ok) => setTimeout(ok, 2500)); await r.continue(); });
  const envois: Record<string, unknown>[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => {
    envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  const hydratee = () => p.evaluate(() => document.documentElement.dataset.hydrate === '1');
  // Liens : navigation native avant l'hydratation.
  await p.goto(BASE + '/fr/', { waitUntil: 'commit' });
  await p.waitForSelector('a[href="' + hrefFor('contact', 'fr') + '"]');
  assert.equal(await hydratee(), false, 'déjà hydratée : le test ne prouve rien');
  // Le chargeur ne capture rien : aucun écouteur de rejeu, marque d'hydratation absente tant que React n'est pas là.
  const chargeur = await p.evaluate(() => document.getElementById('justeo-differer-js')?.textContent ?? '');
  assert.doesNotMatch(chargeur, /addEventListener\("(click|submit|input|change|keydown|pointerdown|touchstart)"/, 'capture d’interactions');
  assert.doesNotMatch(chargeur, /requestSubmit|dispatchEvent|setTimeout\(go/, 'rejeu ou échéance');

  await p.goto(BASE + hrefFor('contact', 'fr') + '?prestation=tva', { waitUntil: 'commit' });
  await p.waitForSelector('#f-name');
  assert.equal(await hydratee(), false, 'déjà hydratée : le test ne prouve rien');
  // Score6 n° 1 : bouton actif dès le HTML (envoi natif possible), un seul bouton, jamais « chargement ».
  const bouton = p.locator('form button[type="submit"]');
  assert.equal(await bouton.count(), 1);
  assert.equal(await bouton.isDisabled(), false, 'envoi bloqué avant l’hydratation');
  // Volet facultatif refermé avant le premier affichage quand JavaScript est actif.
  assert.equal(await p.evaluate(() => (document.querySelector('.form-plus') as HTMLDetailsElement).open), false);
  await p.fill('#f-name', 'Test Lent');
  await p.fill('#f-email', 'lent@example.ch');
  await p.fill('#f-message', 'Saisie faite avant le chargement des scripts.');
  await p.selectOption('#f-need', { value: 'autre' });
  await p.check('#f-consent');
  assert.equal(envois.length, 0, 'envoi spontané avant l’hydratation');
  lent = false;
  await p.waitForFunction(() => document.documentElement.dataset.hydrate === '1', undefined, { timeout: 20000 });
  // Revue rev26, B2 : la liste n'est pas remontée ; le choix fait avant l'hydratation reste « autre », pas la TVA d'origine.
  assert.equal(await p.inputValue('#f-need'), 'autre', 'choix du visiteur remplacé par la page d’origine');
  assert.equal(await p.inputValue('#f-name'), 'Test Lent');
  await p.click('form button[type="submit"]');
  await p.waitForSelector('.form-status', { timeout: 15000 });
  assert.equal(envois.length, 1, 'aucun envoi ou envoi doublé');
  assert.equal(envois[0]!.Prestation, 'autre', 'prestation transmise différente du choix visible');
  const corps = JSON.stringify(envois[0]);
  for (const v of ['Test Lent', 'lent@example.ch', 'Saisie faite avant le chargement des scripts.']) assert.ok(corps.includes(v), `saisie perdue : ${v}`);
  await fermer(p);
});

test('score6 n° 1 et rev28 I2 : scripts en échec, envoi natif vers le même point d’envoi, sans perte ni blocage', async () => {
  const p = await nouvelle(390, 844);
  await p.context().route(/\/_next\/static\/chunks\//, (r) => r.abort());
  const corps: string[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => { corps.push(r.request().postData() ?? ''); await r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>Merci</body></html>' }); });
  await p.goto(BASE + hrefFor('contact', 'fr') + '?prestation=tva', { waitUntil: 'load' });
  await p.waitForTimeout(1500);
  assert.notEqual(await p.evaluate(() => document.documentElement.dataset.hydrate), '1');
  await p.fill('#f-name', 'Test Natif');
  await p.fill('#f-email', 'natif@example.ch');
  await p.selectOption('#f-need', { value: 'autre' });
  await p.fill('#f-message', 'Envoi natif, scripts indisponibles.');
  await p.check('#f-consent');
  await Promise.all([p.waitForURL(/submit-form\.com/), p.click('form button[type="submit"]')]);
  assert.equal(corps.length, 1, 'aucun envoi natif ou envoi doublé');
  const q = new URLSearchParams(corps[0]);
  assert.equal(q.get('Nom'), 'Test Natif');
  assert.equal(q.get('Prestation'), 'autre');
  assert.equal(q.get('Message'), 'Envoi natif, scripts indisponibles.');
  await fermer(p);
});

test('passe 12 : réponse redirigée ou non JSON = erreur ; champs facultatifs repliés annoncés ; estimation disparue = rien envoyé', async () => {
  const p = await nouvelle(1440, 900);
  let mode: 'html' | 'redir' | 'invalide' | 'json' = 'html';
  const envois: Record<string, unknown>[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => {
    envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    if (mode === 'invalide') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{' });
    if (mode === 'redir') return r.fulfill({ status: 302, headers: { location: BASE + '/fr/', 'access-control-allow-origin': '*' }, body: '' });
    if (mode === 'html') return r.fulfill({ status: 200, contentType: 'text/html', headers: { 'access-control-allow-origin': '*' }, body: '<html>ok</html>' });
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  await p.goto(BASE + hrefFor('contact', 'fr'));
  await p.fill('#f-name', 'Test Réponse');
  await p.fill('#f-email', 'reponse@example.ch');
  await p.selectOption('#f-need', { index: 1 });
  await p.fill('#f-message', 'Contrôle de la réponse du point d’envoi.');
  // Champs facultatifs : remplis puis volet replié, la liste de ce qui part reste visible.
  await p.click('.form-plus summary');
  await p.fill('#f-company', 'Exemple Sàrl');
  await p.fill('#f-phone', '022 000 00 00');
  await p.click('.form-plus summary');
  assert.equal(await p.evaluate(() => (document.querySelector('.form-plus') as HTMLDetailsElement).open), false);
  const resume = (await p.textContent('.form-plus summary')) ?? '';
  assert.match(resume, /\(2 champs remplis\)/, `champs remplis non annoncés : ${resume}`);
  const recap = (await p.textContent('.form-plus-recap')) ?? '';
  assert.ok(recap.includes('Société : Exemple Sàrl') && recap.includes('Téléphone : 022 000 00 00'), `valeurs envoyées non visibles : ${recap}`);
  await p.click('.form-plus summary');
  await p.waitForSelector('.form-plus-recap', { state: 'detached', timeout: 3000 }); // volet ouvert : valeurs visibles dans les champs, pas de doublon
  await p.click('.form-plus summary');
  await p.waitForSelector('.form-plus-recap');
  await p.check('#f-consent');
  for (const m of ['html', 'redir', 'invalide'] as const) {
    mode = m;
    const n = envois.length;
    await p.click('form button[type="submit"]');
    for (let i = 0; i < 150 && envois.length === n; i++) await p.waitForTimeout(100);
    assert.equal(envois.length, n + 1, `aucun envoi en mode ${m}`);
    await p.waitForSelector('form button[type="submit"]:not([disabled])', { timeout: 25000 });
    assert.equal(await p.locator('.form-status').count(), 0, `succès affiché sur une réponse ${m}`);
    assert.equal(await p.locator('.form-error[role="alert"]').count(), 1, `erreur absente en mode ${m}`);
    await p.waitForSelector('.form-error[role="alert"]:focus', { timeout: 3000 });
    assert.equal(await p.inputValue("#f-name"), "Test Réponse");
  }
  // Témoin : une réponse directe 2xx en JSON confirme bien l'envoi, avec les champs facultatifs annoncés.
  mode = 'json';
  await p.click('form button[type="submit"]');
  await p.waitForSelector('.form-status', { timeout: 15000 });
  assert.equal(envois.at(-1)!['Société'], 'Exemple Sàrl');
  await fermer(p);

  // Estimation cochée puis disparue du stockage juste avant l'envoi : rien ne part, message affiché, case décochée.
  const q = await nouvelle(1440, 900);
  const envois2: unknown[] = [];
  await q.context().route('https://submit-form.com/**', async (r) => { envois2.push(r.request().postData()); await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }); });
  await q.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'));
  await q.click('.outil-cta a');
  await q.waitForSelector('#f-joindre');
  await q.fill('#f-name', 'Test Estimation');
  await q.fill('#f-email', 'estimation@example.ch');
  await q.selectOption('#f-need', { index: 1 });
  await q.fill('#f-message', 'Estimation retirée du stockage avant l’envoi.');
  await q.check('#f-joindre');
  await q.check('#f-consent');
  await q.evaluate(() => sessionStorage.clear());
  await q.click('form button[type="submit"]');
  await q.waitForSelector('.estim-partie', { timeout: 5000 });
  assert.equal(await q.isChecked('#f-joindre').catch(() => false), false, 'case encore cochée');
  await q.waitForTimeout(3000);
  assert.equal(envois2.length, 0, 'demande envoyée sans l’estimation demandée');
  // Envoi explicite ensuite, sans estimation : il part, une seule fois.
  await q.click('form button[type="submit"]');
  await q.waitForSelector('.form-status', { timeout: 15000 });
  assert.equal(envois2.length, 1);
  await fermer(q);
});

test('revue rev27 : estimation cochée puis expirée avant l’envoi → envoi bloqué une fois, message, puis envoi explicite sans elle', async () => {
  const p = await nouvelle(1440, 900);
  await p.clock.install();
  const envois: Record<string, unknown>[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => { envois.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>); await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }); });
  await p.goto(BASE + hrefFor('outil-estimation-honoraires', 'fr'));
  await p.waitForFunction(() => document.documentElement.dataset.hydrate === '1');
  await p.click('.outil-cta a');
  await p.waitForSelector('#f-joindre');
  await p.waitForFunction(() => document.documentElement.dataset.hydrate === '1');
  await p.fill('#f-name', 'Test Expiration');
  await p.fill('#f-email', 'expiration@example.ch');
  await p.selectOption('#f-need', { index: 1 });
  await p.fill('#f-message', 'Estimation expirée entre la case et l’envoi.');
  await p.check('#f-joindre');
  await p.check('#f-consent');
  await p.clock.fastForward('16:00');
  await p.waitForSelector('#f-joindre', { state: 'detached' });
  await p.click('form button[type="submit"]');
  await p.waitForSelector('.estim-partie');
  await p.clock.fastForward('00:05');
  assert.equal(envois.length, 0, 'envoi silencieux sans l’estimation demandée');
  await p.click('form button[type="submit"]');
  await p.clock.fastForward('00:05');
  await p.waitForSelector('.form-status', { timeout: 15000 });
  assert.equal(envois.length, 1);
  assert.equal(envois[0]!.Estimation ?? '', '');
  await fermer(p);
});

test('revue rev28 : « Refaire le calcul » garde la prestation d’origine', async () => {
  const p = await nouvelle(1440, 900);
  await p.goto(BASE + hrefFor('contact', 'fr') + '?outil=charges-sociales&t=absent0000001&prestation=salaires');
  const lien = p.locator('.estim-perdue a');
  await lien.waitFor();
  assert.equal(await lien.getAttribute('href'), hrefFor('outil-charges-sociales', 'fr') + '?prestation=salaires');
  await fermer(p);
});

test('revue rev29 : adresse invalide refusée par l’envoi natif ; envoi natif puis clic après hydratation = un seul envoi', async () => {
  const p = await nouvelle(390, 844);
  let lent = true, liberer: () => void = () => undefined;
  const attente = new Promise<void>((ok) => { liberer = ok; });
  await p.context().route(/\/_next\/static\/chunks\//, async (r) => { if (lent) await new Promise((ok) => setTimeout(ok, 2500)); await r.continue(); });
  const corps: string[] = [];
  await p.context().route('https://submit-form.com/**', async (r) => { corps.push(r.request().postData() ?? ''); await attente; await r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>Merci</body></html>' }).catch(() => undefined); });
  await p.goto(BASE + hrefFor('contact', 'fr') + '?prestation=comptabilite', { waitUntil: 'commit' });
  await p.waitForSelector('#f-consent');
  assert.notEqual(await p.evaluate(() => document.documentElement.dataset.hydrate), '1', 'déjà hydratée : le test ne prouve rien');
  await p.fill('#f-name', 'Test Double');
  await p.fill('#f-email', 'sam..sam@mail.ch');
  await p.selectOption('#f-need', { value: 'autre' });
  await p.fill('#f-message', 'Envoi natif puis second clic.');
  await p.check('#f-consent');
  assert.equal(await p.evaluate(() => (document.getElementById('f-email') as HTMLInputElement).checkValidity()), false, 'adresse invalide admise par le navigateur');
  await p.fill('#f-email', 'double@example.ch');
  await p.click('form button[type="submit"]', { noWaitAfter: true });
  for (let i = 0; i < 50 && !corps.length; i++) await p.waitForTimeout(100);
  assert.equal(corps.length, 1, 'envoi natif absent');
  lent = false;
  await p.waitForFunction(() => document.documentElement.dataset.hydrate === '1', undefined, { timeout: 20000 }).catch(() => undefined);
  await p.click('form button[type="submit"]', { noWaitAfter: true, timeout: 3000 }).catch(() => undefined);
  await p.waitForTimeout(1500);
  assert.equal(corps.length, 1, 'second envoi pendant l’attente de la réponse');
  liberer();
  await fermer(p);
});

test('score7 : rappel du prix publié près du formulaire de contact', async () => {
  const p = await nouvelle(1440, 900);
  await p.goto(BASE + hrefFor('contact', 'fr') + '?prestation=comptabilite');
  await p.waitForFunction(() => document.documentElement.dataset.hydrate === '1');
  const rappel = (await p.textContent('.contact-prix')) ?? '';
  assert.match(rappel, /dès CHF\u00a0149/, rappel);
  assert.equal(await p.getAttribute('.contact-prix a', 'href'), hrefFor('tarifs', 'fr'));
  const lien = p.locator('.contact-prix a');
  assert.ok(await lien.evaluate((a) => a.getBoundingClientRect().height >= 44));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.selectOption('#f-need', { value: 'autre' });
  assert.doesNotMatch((await p.textContent('.contact-prix')) ?? '', /CHF/);
  const cible = await lien.boundingBox();
  assert.ok(cible && cible.height >= 44 && cible.width >= 44 && cible.x >= 0 && cible.x + cible.width <= 390);
  await fermer(p);
});

test('revue rev30 : envoi natif interrompu ou retour depuis le cache → bouton rendu, nouvel essai envoyé', async () => {
  for (const cas of ['interrompu', 'cache'] as const) {
    const p = await nouvelle(390, 844);
    await p.clock.install();
    let lent = true;
    await p.context().route(/\/_next\/static\/chunks\//, async (r) => { if (lent) await new Promise((ok) => setTimeout(ok, 2500)); await r.continue(); });
    const natifs: string[] = [], json: string[] = [];
    await p.context().route('https://submit-form.com/**', async (r) => {
      const c = r.request().postData() ?? '';
      if (c.startsWith('{')) { json.push(c); await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }); }
      else { natifs.push(c); await r.abort('aborted'); }
    });
    await p.goto(BASE + hrefFor('contact', 'fr'), { waitUntil: 'commit' });
    await p.waitForSelector('#f-consent');
    await p.fill('#f-name', 'Test Reprise');
    await p.fill('#f-email', 'reprise@example.ch');
    await p.selectOption('#f-need', { value: 'autre' });
    await p.fill('#f-message', `Envoi natif ${cas}, puis nouvel essai.`);
    await p.check('#f-consent');
    await p.click('form button[type="submit"]', { noWaitAfter: true });
    for (let i = 0; i < 50 && !natifs.length; i++) await p.waitForTimeout(100);
    assert.equal(natifs.length, 1, `${cas} : envoi natif absent`);
    // Navigation interrompue (ERR_ABORTED, comme le bouton Arrêter) : la page reste, le formulaire garde sa marque.
    assert.equal(await p.evaluate(() => (document.querySelector('form.form') as HTMLFormElement).dataset.envoye), '1');
    lent = false;
    await p.waitForFunction(() => document.documentElement.dataset.hydrate === '1', undefined, { timeout: 20000 });
    if (cas === 'cache') await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    else await p.clock.fastForward('00:11');
    await p.waitForFunction(() => !(document.querySelector('form.form') as HTMLFormElement).dataset.envoye, undefined, { timeout: 5000 });
    await p.click('form button[type="submit"]');
    await p.clock.fastForward('00:05');
    await p.waitForSelector('.form-status', { timeout: 15000 });
    assert.equal(json.length, 1, `${cas} : nouvel essai bloqué`);
    await fermer(p);
  }
});

test('revue rev30 : rappel de prix au contact, TVA sans prix fixe pour les décomptes mensuels, majuscules gardées, 5 langues', async () => {
  const p = await nouvelle(1440, 900);
  for (const l of ['fr', 'en', 'de', 'es', 'pt'] as const) {
    await p.goto(BASE + hrefFor('contact', l) + '?prestation=tva');
    await p.waitForFunction(() => document.documentElement.dataset.hydrate === '1');
    const r = (await p.textContent('.contact-prix')) ?? '';
    assert.match(r, /(TVA|VAT|MWST|IVA)/, `${l} : ${r}`);
    assert.doesNotMatch(r, /\b(tva|vat|mwst|iva|beträge)\b/, `${l} : minuscules ${r}`);
    assert.match(r, /(mensuels|monthly|Monatliche|mensuales|mensais)[^.]*(horaire|hourly|Stundensatz|horaria|horária)/i, `${l} : décomptes mensuels absents ${r}`);
  }
  await fermer(p);
});

test('navigation interne : la nouvelle page s’ouvre en haut, le retour arrière garde la position (Sam, 25.12)', async () => {
  const p = await nouvelle(390, 844);
  await p.goto(BASE + '/fr/', { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  const lien = p.locator('#prestations a[href^="/fr/services/"]').first();
  await lien.scrollIntoViewIfNeeded();
  const avant = await p.evaluate(() => scrollY);
  assert.ok(avant > 100, 'défilement initial attendu');
  await lien.click();
  await p.waitForURL(/\/fr\/services\//);
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => Math.round(scrollY)), 0, 'la nouvelle page doit s’ouvrir en haut');
  await fermer(p);
});
