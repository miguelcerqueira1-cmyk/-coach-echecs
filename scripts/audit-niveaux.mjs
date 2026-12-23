// Audit par niveau (docs/PERSONAS.md, .claude/skills/audit-niveaux) : pour chacun des 5 niveaux du questionnaire,
// un joueur neuf répond au questionnaire comme un vrai joueur (niveau + objectif), puis on photographie les écrans
// principaux sur téléphone. Les captures servent à l'audit (VALIDÉ / TROP SIMPLE / TROP DUR / BLOQUÉ) fait par
// Claude ou un agent ; ce script ne juge rien.
//   node scripts/audit-niveaux.mjs [--base http://localhost:4190/coach-echecs/] [--out <dossier>] [--niveaux 0,1,2,3,4] [--en] [--sans-partie]
// Avec la partie contre Miguel (réglages, verdict de chaque coup, bilan après abandon) sauf --sans-partie.
import { chromium, devices } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('base', process.env.BASE_URL || 'http://localhost:4190/coach-echecs/');
const OUT = arg('out', 'audit-niveaux');
const NIVEAUX = arg('niveaux', '0,1,2,3,4').split(',').map(Number);
const EN = process.argv.includes('--en');
// Objectif choisi par chaque persona (le plus probable à ce niveau, d'après PERSONAS.md).
const OBJECTIF = { 0: 'pieces', 1: 'pieces', 2: 'parties', 3: 'ouvertures', 4: 'gagner' };
const ECRANS = [['accueil', '#/maison'], ['sentrainer', '#/entrainement'], ['apprendre', '#/repertoire'], ['ouverture', '#/repertoire/o/italienne'], ['mes-parties', '#/parties'], ['analyse', '#/moteur']];

const SANS_PARTIE = process.argv.includes('--sans-partie');
// Coups joués contre Miguel (Blancs) : un bon coup, puis des coups faibles exprès, pour voir les verdicts et le
// « pourquoi » ; coup sauté s'il n'est pas possible. Puis abandon et bilan de fin.
const COUPS = ['e2e4', 'd1h5', 'g2g4', 'f1c4'];

async function partieMiguel(page, photo) {
  const sq = (s) => page.locator(`#page-entrainement [data-partie-sf] [data-sq="${s}"]`);
  await page.goto(`${BASE}#/entrainement/jouer`);
  await page.locator('.tour-bulle [data-bulle-ok]').click({ timeout: 1500 }).catch(() => {});
  await page.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 }).catch(() => {});
  await photo('partie-1-reglages');
  const card = page.locator('[data-stockfish]');
  await card.locator('[data-sf-camp="w"]').click({ timeout: 3000 }).catch(() => {});
  await card.locator('[data-sf-start]').click();
  const st = page.locator('#page-entrainement [data-status]');
  await st.filter({ hasText: /À toi|Your move/ }).waitFor({ timeout: 30000 }).catch(() => {});
  let k = 0;
  for (const uci of COUPS) {
    const avant = await page.locator('#page-entrainement [data-coups]').innerText().catch(() => '');
    await sq(uci.slice(0, 2)).click();
    await sq(uci.slice(2, 4)).click();
    await page.waitForTimeout(300);
    const apres = await page.locator('#page-entrainement [data-coups]').innerText().catch(() => '');
    if (apres === avant) { await page.keyboard.press('Escape').catch(() => {}); continue; } // coup impossible : sauté
    await st.filter({ hasText: /a joué|played/ }).last().waitFor({ timeout: 30000 }).catch(() => {});
    await page.locator('#page-entrainement [data-sf-coup] .cv-t').waitFor({ timeout: 30000 }).catch(() => {});
    await photo(`partie-${2 + k++}-coup-${uci}`);
  }
  page.once('dialog', (d) => d.accept());
  await page.locator('#page-entrainement [data-abandon]').click();
  await page.locator('#page-entrainement [data-sf-bilan]').waitFor({ timeout: 20000 }).catch(() => {});
  await page.locator('#page-entrainement [data-feedback]').scrollIntoViewIfNeeded().catch(() => {});
  await photo('partie-fin-bilan');
}

const browser = await chromium.launch();
const rapport = [];
for (const n of NIVEAUX) {
  const dir = join(OUT, `niveau-${n}`);
  mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.route(/https:\/\/(explorer\.lichess\.org|raw\.githubusercontent\.com)\//, (r) => r.abort());
  await page.addInitScript((en) => {
    if (!sessionStorage.getItem('audit')) { localStorage.clear(); if (en) localStorage.setItem('coach-echecs:langue', 'en'); sessionStorage.setItem('audit', '1'); }
  }, EN);
  const photo = async (nom) => { await page.waitForTimeout(600); const f = join(dir, `${nom}.png`); await page.screenshot({ path: f, fullPage: true }); rapport.push({ niveau: n, ecran: nom, fichier: f, url: page.url() }); };
  await page.goto(`${BASE}#/ouvertures`);
  const ch = page.locator('#page-ouvertures');
  await photo('1-questionnaire-niveau');
  await ch.locator(`[data-rt="cote"][data-val="t${n}"]`).click();
  await photo('2-questionnaire-objectif');
  await ch.locator(`[data-rt="objectif"][data-val="${OBJECTIF[n]}"]`).click();
  await ch.locator('[data-cpt="aucun"]').click();
  await ch.locator('[data-choix-next]').click();
  // Choix des ouvertures (joueurs qui ne vont pas au parcours débutant) : les conseillées d'office.
  for (let i = 0; i < 2 && (await ch.locator('[data-choix-next]').isVisible().catch(() => false)); i++) {
    const rep = ch.locator('[data-rep]').first();
    if (await rep.isVisible().catch(() => false)) await rep.click();
    await ch.locator('[data-choix-next]').click();
  }
  await photo('3-apres-questionnaire');
  for (const [nom, hash] of ECRANS) {
    await page.goto(`${BASE}${hash}`);
    await page.locator('.tour-bulle [data-bulle-ok]').click({ timeout: 1500 }).catch(() => {});
    await photo(nom);
  }
  if (!SANS_PARTIE) await partieMiguel(page, photo);
  const tech = await page.evaluate(() => document.documentElement.dataset.tech || 'on');
  rapport.push({ niveau: n, ecran: '(réglage)', detailsTechniques: tech });
  await ctx.close();
}
await browser.close();
writeFileSync(join(OUT, 'captures.json'), JSON.stringify(rapport, null, 2));
console.log(`${rapport.length} entrées → ${join(OUT, 'captures.json')}`);
