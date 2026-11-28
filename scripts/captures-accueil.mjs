// Captures d'écran de l'appli pour la page d'accueil (site/img/accueil/*.jpg), format téléphone.
// À relancer quand l'interface change : site construit et servi en local.
//   npm run build && node scripts/serve.mjs 4180 dist /coach-echecs/
//   BASE_URL=http://localhost:4180/coach-echecs/ node scripts/captures-accueil.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:4180/coach-echecs/';
const OUT = 'site/img/accueil';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => {
  if (sessionStorage.getItem('init')) return;
  localStorage.setItem('coach-echecs:pro', '{"pro":true}');
  localStorage.setItem('coach-echecs:mon-repertoire', JSON.stringify({ ids: ['gd', 'ck'], auto: false, at: '2026-11-28T00:00:00Z' }));
  localStorage.setItem('coach-echecs:visite', 'faite');
  localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false }));
  localStorage.setItem('coach-echecs:routine-v1', JSON.stringify({ jours: {}, profil: { temps: 45, sites: ['lichess'], cadences: ['blitz'] } }));
  sessionStorage.setItem('init', '1');
});
const p = await ctx.newPage();
const jouer = async (m) => { await p.fill('#notation-input', m); await p.press('#notation-input', 'Enter'); await p.waitForTimeout(250); };
// Capture de 390 × 600 : la zone utile (sel) en bas de l'image (fin = true) ou en haut.
const capture = async (nom, sel, { fin = true, marge = 12 } = {}) => {
  const box = await p.locator(sel).first().boundingBox();
  box.y += await p.evaluate(() => window.scrollY); // boundingBox : coordonnées de la fenêtre ; clip : de la page
  const y = fin ? box.y + box.height + marge - 600 : box.y - marge;
  await p.screenshot({ path: `${OUT}/${nom}.jpg`, type: 'jpeg', quality: 72, fullPage: true, clip: { x: 0, y: Math.max(0, y), width: 390, height: 600 } });
};

// 1. Moteur : ouverture reconnue sous l'échiquier.
await p.goto(BASE + '#/moteur');
await p.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 });
for (const m of ['d4', 'd5', 'c4', 'e6', 'Cc3', 'Cf6', 'cxd5', 'exd5']) await jouer(m);
await p.waitForTimeout(2500);
await capture('moteur', '#opening-line');

// 2. Leçon : « Pourquoi ce coup ? ».
await p.goto(BASE + '#/entrainement');
await p.click('[data-course="ck"]');
await p.click('[data-lesson="ck-classique"]');
await p.click('[data-panel] [data-next]');
for (let i = 0; i < 4; i++) { await p.click('[data-step]'); await p.waitForTimeout(150); }
await p.waitForTimeout(500);
await capture('lecon', '[data-pourquoi]');

// 3. Bilan : moments clés.
await p.evaluate(() => localStorage.removeItem('coach-echecs:partie:v1')); // nouvelle partie
await p.goto(BASE + '#/moteur');
await p.reload();
await p.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 });
for (const m of ['e4', 'e5', 'Cf3', 'Cc6', 'Fc4', 'Cd4', 'Cxe5', 'Dg5', 'Cxf7', 'Dxg2', 'Tf1', 'Dxe4+', 'Fe2', 'Cf3#']) await jouer(m);
await p.click('#btn-bilan');
await p.waitForSelector('.moments', { timeout: 180000 });
await p.waitForTimeout(800);
await capture('bilan', '.moments', { fin: false, marge: 40 });
await b.close();
console.log('captures écrites dans', OUT);
