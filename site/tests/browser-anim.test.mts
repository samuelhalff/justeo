// Tests navigateur des écrans animés : page espace client, bandeau d'accueil et pages de prestations (comptabilité,
// salaires, TVA, Odoo), sur site/out servi avec la CSP de production : en mouvement réduit, état final sans mouvement ;
// animation jouée jusqu'à l'état final, sans débordement horizontal ni décalage de mise en page à aucun instant ; écran
// déjà visible au chargement joué une fois par CSS (mode auto) ; bandeau d'accueil compact sur mobile, H1 en LCP.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { hrefFor } from '../src/lib/routes.ts';
import { rayonsManquants } from './lib/rayon.mts';

const PORT = 4191;
const BASE = `http://127.0.0.1:${PORT}`;
const SERVICES = ['service-comptabilite', 'service-salaires', 'service-tva', 'service-odoo'] as const;
const PAGES = [hrefFor('espace-client', 'fr'), hrefFor('espace-client', 'de'), hrefFor('espace-client', 'en'), '/fr/', '/de/',
  ...SERVICES.map((id) => hrefFor(id, 'fr')), hrefFor('service-tva', 'de'), hrefFor('service-salaires', 'en')];
const LANGUES = ['fr', 'en', 'de', 'es', 'pt'] as const;
/* Fin des animations CSS en cours (mode auto, sans JavaScript compris). */
const finAnimations = () => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))).then(() => undefined);

let srv: ChildProcess, browser: Browser;
before(async () => {
  srv = spawn(process.execPath, [join(import.meta.dirname, '../scripts/serve-out.mjs'), String(PORT)], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(BASE + '/fr/')).ok) break; } catch { /* attente */ } await new Promise((r) => setTimeout(r, 100)); }
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(async () => { await browser?.close(); srv?.kill(); });

async function nouvelle(w: number, reduit: boolean): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: w, height: w > 500 ? 900 : 844 }, reducedMotion: reduit ? 'reduce' : 'no-preference' });
  await ctx.addCookies([{ name: 'justeo_consent', value: 'none', url: BASE }]);
  await ctx.route(/^https?:\/\/([a-z0-9-]+\.)*(submit-form\.com|formspark\.io|googletagmanager\.com|google-analytics\.com|posthog\.com)(\/|$)/i, (r) => r.abort('blockedbyclient'));
  await ctx.addInitScript(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls += e.value; })
      .observe({ type: 'layout-shift', buffered: true });
  });
  return ctx.newPage();
}

/* État final : tout [data-on] sans [data-off] visible et à sa place, tout [data-off] et le pointeur invisibles, aucun
   écran armé sans avoir joué. seul : indice d'un écran (sinon tous). */
const etatFinal = (seul?: number) => [...document.querySelectorAll<HTMLElement>('.anim')].filter((a) => a.getClientRects().length > 0).flatMap((a, i) => {
  const ko: string[] = [];
  if (seul !== undefined && i !== seul) return ko;
  if (a.classList.contains('arme') && !a.classList.contains('e1')) ko.push(`écran ${i} armé sans avoir joué`);
  /* Seules exceptions : les lignes de l'accueil volontairement masquées sur mobile (.mrow--bureau, passe 10), hors de
     l'écran affiché ; tout autre élément, rendu ou non, reste contrôlé (revue Codex rev21). */
  const rendu = (e: HTMLElement) => !e.closest('.mrow--bureau') || e.getClientRects().length > 0;
  for (const e of a.querySelectorAll<HTMLElement>('[data-on]:not([data-off])')) {
    if (!rendu(e) && !e.classList.contains('cur')) continue;
    const s = getComputedStyle(e);
    if (e.classList.contains('cur')) { if (s.display !== 'none' && Number(s.opacity) > 0) ko.push(`écran ${i} : pointeur visible`); continue; }
    if (Number(s.opacity) < 0.99 || s.transform !== 'none' && !/matrix\(1, 0, 0, 1, 0, 0\)/.test(s.transform)) ko.push(`écran ${i} : ${e.tagName} « ${e.textContent?.slice(0, 30)} » pas dans l’état final (${s.opacity}, ${s.transform})`);
  }
  for (const e of a.querySelectorAll<HTMLElement>('[data-off]')) if (rendu(e) && Number(getComputedStyle(e).opacity) > 0.01) ko.push(`écran ${i} : état intermédiaire « ${e.textContent?.slice(0, 30)} » visible`);
  for (const m of a.querySelectorAll<HTMLElement>('mark[data-tr]')) { const t = getComputedStyle(m).backgroundSize.split(/\s+/)[0]; if (t !== '100%' && t !== 'auto') ko.push(`écran ${i} : surlignage incomplet (${t})`); }
  for (const f of a.querySelectorAll<HTMLElement>('[data-fade]')) if (!getComputedStyle(f).textDecorationLine.includes('line-through')) ko.push(`écran ${i} : demande traitée non barrée`);
  return ko;
});

/* Débordement intérieur : aucun élément visible ne dépasse le bord droit de son écran (.app découpe, le test le voit). */
const debordInterieur = () => [...document.querySelectorAll<HTMLElement>('.anim .app')].flatMap((app) => {
  const b = app.getBoundingClientRect(), d = b.right;
  return [...app.querySelectorAll<HTMLElement>('*')].filter((e) => {
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    return r.width > 0 && s.visibility === 'visible' && Number(s.opacity) > 0 && !e.closest('.cur') && (r.right > d + 1 || r.left < b.left - 1);
  }).slice(0, 2).map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()} « ${e.textContent?.slice(0, 24)} » dépasse de ${Math.round(Math.max(r.right - d, b.left - r.left))} px`; });
});

test('mouvement réduit : écrans fictifs dans leur état final, sans armement ni mouvement', async () => {
  const ko: string[] = [];
  for (const w of [1440, 390]) {
    const p = await nouvelle(w, true);
    for (const u of PAGES) {
      await p.goto(BASE + u, { waitUntil: 'load' });
      const n = await p.locator('.anim:visible').count();
      if (!n) ko.push(`${w} ${u} : aucun écran animé`);
      for (let i = 0; i < n; i++) { await p.locator('.anim:visible').nth(i).scrollIntoViewIfNeeded(); await p.waitForTimeout(250); }
      await p.waitForTimeout(500);
      if (await p.evaluate(() => document.querySelectorAll('.anim.arme').length)) ko.push(`${w} ${u} : écran armé malgré le mouvement réduit`);
      for (const x of await p.evaluate(etatFinal, undefined)) ko.push(`${w} ${u} : ${x}`);
      for (const x of await p.evaluate(debordInterieur)) ko.push(`${w} ${u} : ${x}`);
      if (await p.evaluate(() => document.getAnimations().length)) ko.push(`${w} ${u} : animation CSS malgré le mouvement réduit`);
      for (const x of await p.evaluate(rayonsManquants)) ko.push(`${w} ${u} : rayon ${x}`);
    }
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});

test('sans JavaScript : écrans fictifs dans leur état final', async () => {
  const ko: string[] = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const p = await ctx.newPage();
  for (const u of PAGES) {
    await p.goto(BASE + u, { waitUntil: 'load' });
    if (!(await p.locator('.anim:visible').count())) ko.push(`${u} : aucun écran animé`);
    await p.evaluate(finAnimations); // mode auto : la séquence CSS joue aussi sans JavaScript, puis s'arrête sur l'état final
    for (const x of await p.evaluate(etatFinal, undefined)) ko.push(`${u} : ${x}`);
  }
  await ctx.close();
  assert.deepEqual(ko, []);
});

test('fenêtre basse (390×240) : un écran plus haut que la fenêtre joue quand même jusqu’à l’état final', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 240 } });
  await ctx.addCookies([{ name: 'justeo_consent', value: 'none', url: BASE }]);
  const p = await ctx.newPage();
  await p.goto(BASE + hrefFor('espace-client', 'fr'), { waitUntil: 'load' });
  const a = p.locator('#documents .anim');
  /* Passe 11 : l'hydratation suit le premier rendu (scripts/differer-js.mjs), plus l'événement load : attendre que
     l'écran hors de la vue soit armé avant de le faire défiler. */
  await p.waitForSelector('#documents .anim.arme', { state: 'attached' });
  await a.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(3500);
  assert.ok(await a.evaluate((e) => e.classList.contains('arme') && e.classList.contains('e3')), 'séquence non jouée dans une fenêtre basse');
  const i = await a.evaluate((e) => [...document.querySelectorAll('.anim')].filter((x) => x.getClientRects().length > 0).indexOf(e));
  assert.deepEqual(await p.evaluate(etatFinal, i), []);
  await ctx.close();
});

test('écran quitté en pleine séquence : réarmé, rejoue au retour jusqu’à l’état final', async () => {
  const p = await nouvelle(1440, false);
  await p.goto(BASE + hrefFor('espace-client', 'fr'), { waitUntil: 'load' });
  const a = p.locator('#documents .anim');
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  /* Runner lent : attendre l'armement, puis le départ réel de la séquence, plutôt que des durées fixes. */
  await p.waitForSelector('#documents .anim.arme:not(.e1)', { state: 'attached' });
  await a.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForSelector('#documents .anim.e1', { state: 'attached', timeout: 5000 });
  assert.ok(await a.evaluate((e) => e.classList.contains('e1') && !e.classList.contains('e3')), 'séquence non commencée');
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(2500);
  assert.ok(await a.evaluate((e) => e.classList.contains('arme') && !e.classList.contains('e1')), 'écran non réarmé après sortie');
  await a.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(3200);
  const i = await a.evaluate((e) => [...document.querySelectorAll('.anim')].filter((x) => x.getClientRects().length > 0).indexOf(e));
  assert.deepEqual(await p.evaluate(etatFinal, i), []);
  await p.context().close();
});

test('animation : jouée jusqu’à l’état final, sans débordement horizontal ni décalage de mise en page, à 360, 390 et 1440 px', async () => {
  const ko: string[] = [];
  for (const w of [360, 390, 1440]) {
    const p = await nouvelle(w, false);
    for (const u of PAGES) {
      await p.goto(BASE + u, { waitUntil: 'load' });
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); // arme aussi l'écran visible au chargement
      await p.waitForTimeout(300);
      /* Écrans affichés seulement (l'écran de prestation existe en deux places, une seule visible par largeur). */
      const n = await p.locator('.anim:visible').count();
      for (let i = 0; i < n; i++) {
        const a = p.locator('.anim:visible').nth(i);
        if (!(await a.evaluate((e) => e.classList.contains('arme')))) { ko.push(`${w} ${u} : écran ${i} non armé hors de la vue`); continue; }
        await a.evaluate((e) => e.scrollIntoView({ block: 'center' }));
        const cls0 = await p.evaluate(() => (window as unknown as { __cls: number }).__cls);
        for (const t of [100, 500, 900, 1300, 1800, 2400, 3000, 3600, 4400]) {
          await p.waitForTimeout(t === 100 ? 100 : 400 + (t > 1800 ? 200 : 0));
          const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
          if (r.sw > r.iw) ko.push(`${w} ${u} : écran ${i}, débordement ${r.sw} > ${r.iw} à ~${t} ms`);
        const cls = await p.evaluate(() => (window as unknown as { __cls: number }).__cls) - cls0;
        if (cls > 0.001) ko.push(`${w} ${u} : écran ${i}, décalage de mise en page ${cls.toFixed(4)} pendant l’animation`);
          if (w < 500) for (const x of await p.evaluate(debordInterieur)) ko.push(`${w} ${u} : écran ${i} à ~${t} ms : ${x}`);
        }
        if (!(await a.evaluate((e) => e.classList.contains('e1')))) ko.push(`${w} ${u} : écran ${i} n’a pas joué`);
        await p.waitForTimeout(400);
        for (const x of await p.evaluate(etatFinal, i)) ko.push(`${w} ${u} après animation : ${x}`);
      }
    }
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});

test('mode auto : un écran visible au chargement joue sa séquence une fois (CSS), sans armement, jusqu’à l’état final et sans décalage', async () => {
  const ko: string[] = [];
  for (const [w, u] of [[1440, '/fr/'], [1440, hrefFor('service-tva', 'fr')], [1440, hrefFor('service-comptabilite', 'fr')], [390, '/fr/']] as const) {
    const p = await nouvelle(w, false);
    await p.goto(BASE + u, { waitUntil: 'load' });
    const i = await p.evaluate(() => [...document.querySelectorAll('.anim.auto')].findIndex((a) => { const r = a.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }));
    if (i < 0) { ko.push(`${w} ${u} : aucun écran auto visible au chargement`); await p.context().close(); continue; }
    const a = p.locator('.anim.auto').nth(i);
    // Au départ, au moins un élément de la séquence est dans son état initial : la séquence joue (pas d'écran figé).
    const initial = await a.evaluate((e) => [...e.querySelectorAll<HTMLElement>('[data-on]:not(.cur)')].some((x) => Number(getComputedStyle(x).opacity) < 0.99));
    if (!initial) ko.push(`${w} ${u} : séquence auto non jouée au chargement`);
    await p.evaluate(finAnimations);
    if (await a.evaluate((e) => e.classList.contains('arme'))) ko.push(`${w} ${u} : écran visible au chargement armé`);
    const j = await a.evaluate((e) => [...document.querySelectorAll('.anim')].filter((x) => x.getClientRects().length > 0).indexOf(e));
    for (const x of await p.evaluate(etatFinal, j)) ko.push(`${w} ${u} : ${x}`);
    const cls = await p.evaluate(() => (window as unknown as { __cls: number }).__cls);
    if (cls > 0.001) ko.push(`${w} ${u} : décalage de mise en page ${cls.toFixed(4)}`);
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});

test('bandeau d’accueil : écran ≤ 320 px de haut sur mobile, sous les actions qui restent dans le premier écran, LCP = texte du bandeau (H1 ou chapô), jamais l’écran', async () => {
  const ko: string[] = [];
  for (const w of [360, 390, 1440]) for (const l of LANGUES) {
    const p = await nouvelle(w, false);
    await p.addInitScript(() => {
      const x = window as unknown as { __lcp?: string };
      new PerformanceObserver((li) => { const e = li.getEntries().at(-1) as unknown as { element?: Element } | undefined; if (e?.element) x.__lcp = e.element.closest('.hero-shot') ? 'écran' : `${e.element.tagName}${e.element.classList.contains('lede') ? '.lede' : ''}`; })
        .observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await p.goto(`${BASE}/${l}/`, { waitUntil: 'load' });
    await p.evaluate(finAnimations);
    await p.waitForTimeout(200);
    const r = await p.evaluate(() => {
      const app = document.querySelector('.open .hero-shot .app')?.getBoundingClientRect(), acts = document.querySelector('.open .acts')?.getBoundingClientRect();
      return { app: app?.height ?? -1, appTop: app?.top ?? -1, acts: acts?.bottom ?? -1, vh: innerHeight, lcp: (window as unknown as { __lcp?: string }).__lcp };
    });
    if (r.app < 0 || r.acts < 0) { ko.push(`${w} ${l} : écran ou actions du bandeau absents`); await p.context().close(); continue; }
    if (w < 500 && r.app > 320) ko.push(`${w} ${l} : écran du bandeau trop haut (${Math.round(r.app)} px)`);
    if (w < 500 && r.appTop < r.acts) ko.push(`${w} ${l} : écran du bandeau au-dessus des actions`);
    if (r.acts > r.vh) ko.push(`${w} ${l} : actions du bandeau sous le premier écran (${Math.round(r.acts)} > ${r.vh})`);
    // Sur mobile, le chapô peut dépasser le H1 en surface (avant cet écran déjà) : seuls ces deux textes sont admis.
    if (r.lcp !== 'H1' && r.lcp !== 'P.lede') ko.push(`${w} ${l} : LCP = ${r.lcp ?? 'aucun'}, attendu le H1 ou le chapô`);
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});

test('petits écrans (bandeau, prestations, 5 langues) : aucun texte sous 14 px ni débordement intérieur, à 360, 390 et 1440 px', async () => {
  const ko: string[] = [];
  for (const w of [360, 390, 1440]) {
    const p = await nouvelle(w, true);
    for (const u of LANGUES.flatMap((l) => [`/${l}/`, ...SERVICES.map((id) => hrefFor(id, l))])) {
      await p.goto(BASE + u, { waitUntil: 'load' });
      const petits = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ec14 .app *')].filter((e) =>
        [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14)
        .slice(0, 3).map((e) => `« ${e.textContent?.slice(0, 24)} » ${getComputedStyle(e).fontSize}`));
      if (!(await p.locator('.ec14 .app').count())) ko.push(`${w} ${u} : aucun petit écran`);
      for (const x of petits) ko.push(`${w} ${u} : ${x}`);
      for (const x of await p.evaluate(debordInterieur)) ko.push(`${w} ${u} : ${x}`);
    }
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});

/* Ordre de la séquence auto : chaque élément [data-on] apparaît (opacité ≥ 0,5) à son tour, sans précéder une étape
   antérieure ; le pointeur se montre puis disparaît ; les états intermédiaires (« Chez votre comptable ») sont vus. */
test('mode auto : séquence jouée dans l’ordre des étapes, pointeur et états intermédiaires compris', async () => {
  const ko: string[] = [];
  for (const [w, id] of [[1440, 'service-comptabilite'], [1440, 'service-salaires'], [1440, 'service-tva'], [1440, 'service-odoo']] as const) {
    const p = await nouvelle(w, false);
    await p.goto(BASE + hrefFor(id, 'fr'), { waitUntil: 'commit' });
    const r = await p.evaluate(() => new Promise<{ vus: [number, number][]; cur: boolean; inter: boolean; n: number }>((ok) => {
      const debut = performance.now(), vus = new Map<Element, number>();
      let cur = false, inter = false;
      const tour = () => {
        const a = document.querySelector('.anim.auto');
        if (a) {
          for (const e of a.querySelectorAll<HTMLElement>('[data-on]:not(.cur)')) if (!vus.has(e) && Number(getComputedStyle(e).opacity) >= 0.5) vus.set(e, performance.now() - debut);
          const c = a.querySelector<HTMLElement>('.cur'); if (c && Number(getComputedStyle(c).opacity) > 0.5 && getComputedStyle(c).display !== 'none') cur = true;
          for (const e of a.querySelectorAll<HTMLElement>('[data-on] > [data-off]')) if (Number(getComputedStyle(e).opacity) > 0.5 && Number(getComputedStyle(e.parentElement!).opacity) > 0.5) inter = true;
        }
        if (performance.now() - debut < 4500) requestAnimationFrame(tour);
        else ok({ vus: [...vus].map(([e, t]) => [Number((e as HTMLElement).dataset.on), t]), cur, inter, n: a ? a.querySelectorAll('[data-on]:not(.cur)').length : 0 });
      };
      requestAnimationFrame(tour);
    }));
    if (r.vus.length !== r.n || !r.n) ko.push(`${id} : ${r.vus.length} éléments vus apparaître sur ${r.n}`);
    for (const [a, ta] of r.vus) for (const [b, tb] of r.vus) if (a < b && ta > tb + 60) ko.push(`${id} : étape ${a} vue après l’étape ${b} (${Math.round(ta)} > ${Math.round(tb)} ms)`);
    const avecPointeur = await p.locator('.anim.auto .cur').count(), avecInter = await p.locator('.anim.auto [data-on] > [data-off]').count();
    if (avecPointeur && !r.cur) ko.push(`${id} : pointeur jamais visible`);
    if (avecInter && !r.inter) ko.push(`${id} : état intermédiaire jamais visible`);
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});

test('lignes des écrans : fondu sans glissement, dans les deux modes ; une seule mention « fictif » par écran visible (Sam, 23.12)', async () => {
  const ko: string[] = [];
  /* Échantillonne la transformation des lignes .gl pendant la séquence : jamais de translation. */
  const glissent = () => [...document.querySelectorAll<HTMLElement>('.anim .gl')].filter((e) => { const t = getComputedStyle(e).transform; return t !== 'none' && t !== 'matrix(1, 0, 0, 1, 0, 0)'; }).length;
  for (const w of [390, 1440]) {
    const p = await nouvelle(w, false);
    /* Mode par étapes (défilement) : écran des documents de l'espace client. */
    await p.goto(BASE + hrefFor('espace-client', 'fr'), { waitUntil: 'load' });
    await p.locator('#documents .anim').evaluate((e) => e.scrollIntoView({ block: 'center' }));
    /* Fenêtre de 3,6 s : couvre l'apparition de chaque ligne (la dernière vers 2,15 s, revue Codex du 23.12). */
    for (let i = 0; i < 24; i++) { const n = await p.evaluate(glissent); if (n) ko.push(`${w} espace client t${i} : ${n} ligne(s) glissent`); await p.waitForTimeout(150); }
    const cachees = await p.locator('#documents .anim').evaluate((a) => [...a.querySelectorAll<HTMLElement>('.gl')].filter((e) => getComputedStyle(e).visibility !== 'visible' || Number(getComputedStyle(e).opacity) < 1).length);
    if (cachees) ko.push(`${w} espace client : ${cachees} ligne(s) pas encore apparue(s) en fin de fenêtre`);
    /* Mode auto : écran du bandeau, visible au chargement. */
    await p.goto(BASE + '/fr/', { waitUntil: 'load' });
    for (let i = 0; i < 24; i++) { const n = await p.evaluate(glissent); if (n) ko.push(`${w} accueil t${i} : ${n} ligne(s) glissent`); await p.waitForTimeout(150); }
    for (const u of PAGES) {
      await p.goto(BASE + u, { waitUntil: 'load' });
      const r = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('figure')].filter((f) => f.querySelector('.app, .anim') && f.getClientRects().length > 0 && getComputedStyle(f).display !== 'none')
        .map((f) => ({ fx: [...f.querySelectorAll<HTMLElement>('.fx')].filter((e) => e.getClientRects().length > 0).length, legende: /fictif|fictitious|fiktiv|ficticio|fictício/i.test(f.querySelector('figcaption')?.textContent ?? '') })));
      r.forEach((x, i) => { if (x.fx + (x.legende ? 1 : 0) !== 1) ko.push(`${w} ${u} écran ${i} : ${x.fx} badge(s), légende fictive ${x.legende}`); });
    }
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});

/* Contraste pendant la lecture (revue du 24.12) : chaque texte visible d'un écran animé, pastilles, libellés et boutons
   compris, garde un rapport d'au moins 4,5:1 avec son fond effectif à chaque étape, pendant les transitions et au rejeu.
   Complète le contrôle axe de tests/browser.test.mts : toutes les pages animées, deux largeurs, relevé à chaque classe eN.
   Le fond et le texte sont composés comme le fait le navigateur : couleurs de fond des ancêtres, puis opacité de groupe
   de chaque ancêtre. Un texte entièrement masqué par opacité nulle, visibility hidden ou clip-path fermé est ignoré. */
type Fenetre = { __contraste?: string[]; __arret?: () => void };
const installerContraste = (sel: string) => {
  const w = window as unknown as Fenetre, ko = new Set<string>();
  w.__contraste = [];
  type C = [number, number, number, number];
  const lire = (s: string): C => {
    const m = s.match(/[\d.]+(?:e-?\d+)?/g)?.map(Number) ?? [0, 0, 0, 0];
    const srgb = s.startsWith('color(');
    const [r = 0, g = 0, b = 0] = srgb ? m.slice(0, 3).map((x) => x * 255) : m;
    return [r, g, b, m.length > 3 ? m[3]! : 1];
  };
  const sur = (h: C, b: C): C => { const a = h[3]; return [h[0] * a + b[0] * (1 - a), h[1] * a + b[1] * (1 - a), h[2] * a + b[2] * (1 - a), 1]; };
  const lum = (c: C) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ferme = (s: CSSStyleDeclaration) => { const m = s.clipPath.match(/^inset\(\s*(\S+)\s+(\S+)/); return !!m && (parseFloat(m[2]!) >= 99.5 && m[2]!.endsWith('%') || parseFloat(m[1]!) >= 99.5 && m[1]!.endsWith('%')); };
  /* Couleur du pixel : groupes imbriqués du document jusqu'à l'élément ; texte posé en dernier si avecTexte. */
  const pixel = (chaine: HTMLElement[], k: number, fond: C, texte: C | null): C => {
    const s = getComputedStyle(chaine[k]!), o = Number(s.opacity);
    let dedans = sur(lire(s.backgroundColor), fond);
    dedans = k + 1 < chaine.length ? pixel(chaine, k + 1, dedans, texte) : texte ? sur(texte, dedans) : dedans;
    return [fond[0] + (dedans[0] - fond[0]) * o, fond[1] + (dedans[1] - fond[1]) * o, fond[2] + (dedans[2] - fond[2]) * o, 1];
  };
  const releve = () => {
    for (const a of document.querySelectorAll<HTMLElement>(sel)) {
      if (!a.getClientRects().length) continue;
      for (const e of a.querySelectorAll<HTMLElement>('*')) {
        if (e.closest('.cur, .vh') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim())) continue;
        const r = e.getBoundingClientRect(), s = getComputedStyle(e);
        if (r.width <= 1 || r.height <= 1 || s.visibility !== 'visible') continue;
        const chaine: HTMLElement[] = [];
        for (let x: HTMLElement | null = e; x; x = x.parentElement) chaine.unshift(x);
        let op = 1;
        if (chaine.some((x) => { const t = getComputedStyle(x); op *= Number(t.opacity); return t.display === 'none' || ferme(t); })) continue;
        const fg = lire(s.color);
        if (op * fg[3] <= 0.01) continue;
        const blanc: C = [255, 255, 255, 1];
        const l1 = lum(pixel(chaine, 0, blanc, fg)), l2 = lum(pixel(chaine, 0, blanc, null));
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        if (ratio < 4.5) ko.add(`« ${e.textContent?.trim().slice(0, 30)} » ${ratio.toFixed(2)}:1 (opacité ${op.toFixed(2)}, classes ${a.className})`);
      }
    }
    w.__contraste = [...ko];
  };
  const mo = new MutationObserver(() => { releve(); setTimeout(releve, 120); setTimeout(releve, 260); setTimeout(releve, 600); });
  for (const a of document.querySelectorAll(sel)) mo.observe(a, { attributes: true, attributeFilter: ['class'] });
  const iv = setInterval(releve, 90);
  releve();
  w.__arret = () => { mo.disconnect(); clearInterval(iv); releve(); };
};
const releverContraste = () => { const w = window as unknown as Fenetre; w.__arret?.(); return w.__contraste ?? []; };

test('contraste pendant la lecture : tout texte visible des écrans animés ≥ 4,5:1, à chaque étape et au rejeu', async () => {
  const ko: string[] = [];
  for (const w of [390, 1440]) {
    const p = await nouvelle(w, false);
    /* Mode par étapes : écran armé hors de la vue, joué en entrant, puis réarmé en sortant et rejoué au retour. */
    for (const u of PAGES) {
      await p.goto(BASE + u, { waitUntil: 'load' });
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await p.waitForTimeout(300);
      const n = await p.locator('.anim:visible').count();
      for (let i = 0; i < n; i++) {
        const a = p.locator('.anim:visible').nth(i);
        await a.evaluate((e) => { e.setAttribute('data-contraste', ''); });
        await p.evaluate(installerContraste, '.anim[data-contraste]');
        /* Rejeu contrôlé à 1440 px seulement (durée du test) : l'écran sort de la vue, se réarme, puis rejoue. */
        const tours = w === 1440 ? 2 : 1;
        for (let tour = 0; tour < tours; tour++) {
          await a.evaluate((e) => e.scrollIntoView({ block: 'center' }));
          await p.waitForTimeout(4600);
          if (tour + 1 < tours) {
            await a.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY > innerHeight * 2 ? 0 : document.documentElement.scrollHeight));
            await p.waitForTimeout(2500);
          }
        }
        if (!(await a.evaluate((e) => e.classList.contains('e1')))) ko.push(`${w} ${u} : écran ${i} n’a pas joué`);
        for (const x of await p.evaluate(releverContraste)) ko.push(`${w} ${u} : écran ${i} : ${x}`);
        await a.evaluate((e) => e.removeAttribute('data-contraste'));
      }
    }
    /* Mode auto : écran visible au chargement, séquence jouée par CSS dès le premier rendu. */
    for (const u of ['/fr/', ...SERVICES.map((id) => hrefFor(id, 'fr'))]) {
      await p.goto(BASE + u, { waitUntil: 'commit' });
      await p.waitForSelector('.anim.auto', { state: 'attached' });
      await p.evaluate(installerContraste, '.anim.auto:not(.arme)');
      await p.waitForTimeout(5000);
      for (const x of await p.evaluate(releverContraste)) ko.push(`${w} ${u} (auto) : ${x}`);
    }
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});

/* Écran de prestation rendu à deux places (haut sur bureau, bas sur mobile) : la copie masquée ne coûte rien au fil
   principal (notation du 25.12, TBT mobile de la comptabilité). Après hydratation et un aller-retour de défilement, la
   copie masquée n'est jamais armée ; à 390 px, aucune animation CSS ne joue au chargement, l'écran du bas étant sous le
   premier écran et joué seulement à son entrée dans la vue. */
test('prestations : copie masquée de l’écran sans moteur ; à 390 px, aucune animation au chargement', async () => {
  const ko: string[] = [];
  for (const w of [390, 1440]) {
    const p = await nouvelle(w, false);
    for (const id of SERVICES) {
      const u = hrefFor(id, 'fr');
      await p.goto(BASE + u, { waitUntil: 'load' });
      if (w < 500) {
        const n = await p.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName?.startsWith('ec-')).length);
        if (n) ko.push(`${w} ${u} : ${n} animation(s) d’écran au chargement`);
      }
      await p.waitForFunction(() => document.documentElement.dataset.hydrate === '1', undefined, { timeout: 10000 });
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await p.waitForTimeout(300);
      await p.evaluate(() => scrollTo(0, 0));
      await p.waitForTimeout(300);
      const masque = w < 500 ? '.svc-shot--haut' : '.svc-shot--bas', affiche = w < 500 ? '.svc-shot--bas' : '.svc-shot--haut';
      if (await p.locator(`${masque} .anim`).evaluate((e) => e.getClientRects().length > 0)) ko.push(`${w} ${u} : copie ${masque} affichée`);
      if (await p.locator(`${masque} .anim.arme`).count()) ko.push(`${w} ${u} : copie masquée armée`);
      if (!(await p.locator(`${affiche} .anim.arme`).count())) ko.push(`${w} ${u} : copie affichée non armée hors de la vue`);
    }
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});

test('écrans fictifs de toutes les pages : aucun texte sous 14 px, à 390, 768 et 1440 px', async () => {
  const ko: string[] = [];
  for (const w of [390, 768, 1440]) {
    const p = await nouvelle(w, true);
    for (const u of PAGES) {
      await p.goto(BASE + u, { waitUntil: 'load' });
      const petits = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('.app *')].filter((e) => e.getClientRects().length > 0 && !e.closest('.vh') &&
        [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14)
        .slice(0, 3).map((e) => `« ${e.textContent?.slice(0, 24)} » ${getComputedStyle(e).fontSize}`));
      for (const x of petits) ko.push(`${w} ${u} : ${x}`);
    }
    await p.context().close();
  }
  assert.deepEqual(ko, []);
});
