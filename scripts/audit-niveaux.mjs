// Audit par niveau (docs/PERSONAS.md, .claude/skills/audit-niveaux) : pour chacun des 5 niveaux du questionnaire,
// un joueur neuf répond au questionnaire comme un vrai joueur (niveau + objectif), puis on photographie les écrans
// principaux sur téléphone. Les captures servent à l'audit (VALIDÉ / TROP SIMPLE / TROP DUR / BLOQUÉ) fait par
// Claude ou un agent ; ce script ne juge rien.
//   node scripts/audit-niveaux.mjs [--base http://localhost:4190/coach-echecs/] [--out <dossier>] [--niveaux 0,1,2,3,4] [--en]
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
  const tech = await page.evaluate(() => document.documentElement.dataset.tech || 'on');
  rapport.push({ niveau: n, ecran: '(réglage)', detailsTechniques: tech });
  await ctx.close();
}
await browser.close();
writeFileSync(join(OUT, 'captures.json'), JSON.stringify(rapport, null, 2));
console.log(`${rapport.length} entrées → ${join(OUT, 'captures.json')}`);
