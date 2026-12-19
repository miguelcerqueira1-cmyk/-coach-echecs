import { readFileSync } from 'node:fs';
// Mode Entraînement avec le vrai Stockfish. Lichess est simulé (coups légaux et fréquences).
import { test, expect } from '@playwright/test';
import { Chess } from '../../site/vendor/chess.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// routine : profil de la routine du jour (null = premier lancement, les 3 questions s'affichent).
async function setup(page, { token = '', prefs = {}, routine = { temps: 90, sites: ['lichess', 'chesscom'], cadences: ['blitz', 'rapide'] } } = {}) {
  await page.route(/https:\/\/lichess\.org\//, (r) => r.abort());
  await page.addInitScript(([t, p, r]) => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      localStorage.setItem('coach-echecs:apprendre-v1', JSON.stringify({ onglet: 'variantes' })); // ces tests lisent la liste des variantes
      localStorage.setItem('coach-echecs:pro', '{"pro":true}'); // tests fonctionnels en formule Pro (pro.spec.mjs : formule gratuite)
      localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false }));
      localStorage.setItem('coach-echecs:entrainement', JSON.stringify({ complet: '0', cOrdre: 'conseil', ...p })); // lignes de la fiche seule, sauf test dédié
      if (t) localStorage.setItem('coach-echecs:jeton-lichess', t);
      if (r) localStorage.setItem('coach-echecs:routine-v1', JSON.stringify({ jours: {}, profil: r }));
      sessionStorage.setItem('e2e-init', '1');
    }
  }, [token, prefs, routine]);
}

const engineReady = (page) => page.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 });
const sq = (page, s) => page.locator(`#page-entrainement [data-sq="${s}"]`);
async function move(page, uci) {
  await sq(page, uci.slice(0, 2)).click();
  await sq(page, uci.slice(2, 4)).click();
}


// Leçon détaillée : « Suivant » (la ligne est montrée coup par coup, sans devinette).
async function avancer(page) {
  await page.click('[data-step]');
}

// Leçon simple : répond juste à chacun de mes coups (l'appli joue l'adversaire) jusqu'à l'écran « Bravo ».
async function finirLecon(page) {
  for (let i = 0; i < 60 && !(await page.locator('[data-ecran-bravo]').count()); i++) {
    const u = await page.evaluate(() => window.__coach.training.lesson?.attente?.uci || null);
    if (u && await page.locator(`[data-ls-choix="${u}"]`).count()) await page.click(`[data-ls-choix="${u}"]`);
    else await page.waitForTimeout(300);
  }
  await expect(page.locator('[data-ecran-bravo]')).toBeVisible({ timeout: 15000 });
}

test('Entraînement (fiches) : coup du répertoire validé, erreur détectée par Stockfish, réessai', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches', length: 5 } });
  await page.goto('./#/entrainement');
  await engineReady(page);
  await page.click('[data-tuile="plus"]');
  await page.click('[data-pb-menu-item="autres"]');
  await page.click('[data-start]');
  const log = page.locator('[data-log]');
  // 1.d4 : coup du répertoire.
  await expect(page.locator('[data-status]')).toContainText('À toi');
  await move(page, 'd2d4');
  await expect(log).toContainText('Coup du répertoire');
  await expect(log).toContainText('Adversaire :');
  await expect(page.locator('[data-status]')).toContainText('À toi', { timeout: 10000 });
  // Un coup faible : le pion a2-a4 laisse b4 ; selon la position, verdict par Stockfish ou fiche.
  await move(page, 'a2a4');
  await expect(log).toContainText(/Toi : .*a4/, { timeout: 30000 });
  const first = await log.locator('li').first().innerText();
  expect(first).toMatch(/répertoire joue|Imprécision|Erreur|Gaffe|Bon coup/);
  if (await page.locator('[data-retry]').count()) {
    await page.click('[data-retry]');
    await expect(log).toContainText('Nouvel essai');
    await expect(page.locator('[data-status]')).toContainText('À toi');
  }
});

test('Entraînement (Lichess) : adversaire tiré des parties réelles, avec sa fréquence', async ({ page }) => {
  const calls = [];
  await setup(page, { token: 'lip_test', prefs: { rep: 'ck', source: 'lichess', length: 5 } });
  await page.route('https://explorer.lichess.org/**', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    const u = new URL(r.request().url());
    calls.push(u.searchParams.get('play'));
    const c = new Chess(START);
    for (const m of (u.searchParams.get('play') || '').split(',').filter(Boolean)) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    const legal = c.moves({ verbose: true });
    // Un seul coup très majoritaire (90 %) et un coup rare.
    const moves = [{ uci: legal[0].lan, san: legal[0].san, white: 50, draws: 0, black: 40 }, { uci: legal[1].lan, san: legal[1].san, white: 5, draws: 0, black: 5 }];
    return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { white: 55, draws: 0, black: 45, moves } });
  });
  await page.goto('./#/entrainement');
  await engineReady(page);
  await page.click('[data-tuile="plus"]');
  await page.click('[data-pb-menu-item="autres"]');
  await page.click('[data-start]');
  const log = page.locator('[data-log]');
  // Caro-Kann : 1.e4 imposé, puis notre 1…c6 (répertoire).
  await expect(log).toContainText('ouverture imposée');
  await move(page, 'c7c6');
  await expect(log).toContainText('Coup du répertoire');
  await expect(log).toContainText(/parties de ce niveau/, { timeout: 10000 });
  expect(calls.some((p) => p === 'e2e4,c7c6')).toBe(true);
});

test('Révision espacée : position ratée revient, réussie s’espace, compteur mis à jour', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches', length: 5, mode: 'revision' } });
  await page.goto('./#/entrainement');
  await engineReady(page);
  await expect(page.locator('[data-rev-stats]')).toContainText('0 / ');
  await page.click('[data-tuile="plus"]');
  await page.click('[data-pb-menu-item="autres"]');
  await page.click('[data-start]');
  const log = page.locator('[data-log]');
  // 1re carte : position de départ (nouvelle), coup du répertoire 1.d4.
  await expect(log).toContainText('Position 1 / 5');
  await move(page, 'd2d4');
  await expect(log).toContainText('Coup du répertoire');
  // 2e carte : on se trompe exprès (a2-a4) → proposition du bon coup.
  await expect(log).toContainText('Position 2 / 5', { timeout: 10000 });
  await move(page, 'a2a4');
  await expect(page.locator('[data-fix]')).toBeVisible({ timeout: 20000 });
  await page.click('[data-fix]');
  await expect(log).toContainText('Position 3 / 5', { timeout: 10000 });
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:revision-v1')).gd);
  const vals = Object.values(st);
  expect(vals.length).toBe(2);
  const ok = vals.find((x) => x.reps === 1);
  const ko = vals.find((x) => x.lapses === 1);
  expect(ok.due - ok.seen).toBe(86400000); // revient dans 1 jour
  expect(ko.due - ko.seen).toBe(600000); // revient dans 10 minutes
  await page.click('[data-stop]');
  await expect(log).toContainText('Révision :');
});

const status = (page) => page.locator('#page-entrainement [data-status]');
const openAll = (page) => page.evaluate(() => document.querySelectorAll('.dash-more, [data-dashboard]').forEach((d) => { d.open = true; }));
// Le tableau de bord peut s'afficher (ou se réafficher, repliés) après l'ouverture : on rouvre
// jusqu'à ce que le bouton voulu soit visible, puis on clique.
async function cliquerDash(page, sel) {
  await expect(async () => {
    const tuile = page.locator('[data-tuile="entrainer"]');
    if (await tuile.isVisible()) await tuile.click();
    await openAll(page);
    await expect(page.locator(sel).first()).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20000 });
  await page.locator(sel).first().click();
}
async function ours(page, uci) {
  await expect(status(page)).toContainText('À toi', { timeout: 10000 });
  await move(page, uci);
}

test('Lignes : l’application joue l’adversaire, erreur refusée et expliquée, série, bilan puis révision ciblée', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' } });
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="entrainer"]');
  await expect(page.locator('[data-dashboard]')).toContainText('Progression par variante');
  const line = 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 b8d7 a1c1 c7c6 f1d3 d5c4 d3c4 f6d5 g5e7 d8e7 e1g1'.split(' ');
  await cliquerDash(page, '[data-dash-line="gd-orthodoxe"]');
  const log = page.locator('#page-entrainement [data-log]');
  await ours(page, 'd2d4');
  await expect(log).toContainText('✔ d4');
  const streak = page.locator('#page-entrainement [data-streak]');
  await expect(streak).toHaveText('🔥 Série : 1');
  // Erreur volontaire au 2e coup : coup refusé (pion resté en a2), bulle, plan, bon coup.
  await ours(page, 'a2a3');
  const bubble = page.locator('#page-entrainement .board-bubble');
  await expect(bubble).toContainText('Ce n’est pas le coup de la ligne. Ici, on joue c4.');
  await expect(page.locator('#page-entrainement [data-sq="a2"] .piece')).toBeVisible();
  await expect(streak).toHaveText('🔥 Série : 0');
  const fb = page.locator('#page-entrainement [data-feedback]');
  await expect(fb).toContainText('Le bon coup : c4');
  // Le Gambit Dame a ses « 💡 Pourquoi ce coup ? » : l'explication du coup remplace le plan.
  await expect(fb).toContainText('💡 Pourquoi c4 ?');
  await expect(fb).toContainText('détourner ce défenseur du centre');
  await page.click('[data-continue]');
  for (let i = 4; i < line.length; i += 2) await ours(page, line[i]);
  await expect(log).toContainText('Ligne terminée');
  await expect(streak).toHaveText('🔥 Série : 9');
  // Bilan : 8 positions trouvées du premier coup, 1 ratée ; révision ciblée jusqu'à validation.
  const recap = page.locator('#page-entrainement [data-recap]');
  await expect(recap).toContainText('✔ 10 réussies', { timeout: 10000 });
  await expect(recap).toContainText('✘ 1 ratée');
  await expect(recap).toContainText('meilleure série 9');
  await recap.locator('[data-review]').click();
  await expect(page.locator('#page-entrainement [data-head]')).toContainText('Révision ciblée — encore 1 position');
  await ours(page, 'h2h3');
  await expect(bubble).toContainText('Ici, on joue c4');
  await page.click('#page-entrainement [data-continue]');
  await ours(page, 'c2c4');
  await expect(page.locator('#page-entrainement [data-review-done]')).toContainText('Toutes les positions ratées sont validées', { timeout: 10000 });
  await page.click('#page-entrainement [data-review-done] [data-end]');
  await expect(page.locator('.hub-result')).toContainText('Lignes terminées : 0 / 1 sans faute', { timeout: 10000 });
  // Progression mise à jour : positions révisées → maîtrise > 0 pour cette fiche.
  const pctTxt = await page.locator('.dash-row', { hasText: 'Variante orthodoxe' }).first().locator('.dash-pct').textContent().catch(() => null);
  const prog = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:progression-v1')));
  expect(prog.lignes['gd-orthodoxe']).toMatchObject({ ok: 0, ko: 1 });
  if (pctTxt) expect(parseInt(pctTxt, 10)).toBeGreaterThan(0);
});

test('Drill anti-trash : punition réussie dans le temps, puis ratée avec la solution affichée', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' } });
  await page.goto('./#/entrainement');
  await cliquerDash(page, '[data-dash-trash="gd-orthodoxe"]');
  const log = page.locator('#page-entrainement [data-log]');
  await expect(log).toContainText('L’adversaire joue', { timeout: 10000 });
  await expect(page.locator('#page-entrainement [data-timer]')).toBeVisible();
  for (const u of ['c4b5', 'g1f3']) await ours(page, u);
  await expect(page.locator('#page-entrainement [data-feedback]')).toContainText('+1 point');
  await page.click('[data-continue]');
  await expect(page.locator('.hub-result')).toContainText('1 / 1 punition réussie');
  // Deuxième essai : mauvais coup → solution complète.
  await cliquerDash(page, '[data-dash-trash="gd-orthodoxe"]');
  await expect(log).toContainText('L’adversaire joue', { timeout: 10000 });
  await ours(page, 'a2a3');
  await expect(page.locator('#page-entrainement [data-feedback]')).toContainText('La punition : 7. Fxb5+ Cbd7 8. Cf3');
  const prog = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:progression-v1')));
  expect(prog.drills['gd-orthodoxe']).toMatchObject({ ok: 1, ko: 1 });
  expect(prog.jours.length).toBe(1);
});

test('Accueil Entraînement sur téléphone @mobile : modules et progression lisibles', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' } });
  await page.goto('./#/entrainement');
  await expect(page.locator('[data-routine]')).toBeVisible();
  // Allégé : points et badges dans Profil ; détail des blocs de la routine replié.
  await expect(page.locator('#page-entrainement [data-xp-niveau]')).toHaveCount(0);
  await expect(page.locator('[data-routine-detail]').first()).not.toHaveAttribute('open', '');
  await page.click('[data-tuile="entrainer"]');
  await openAll(page);
  await expect(page.locator('.dash-row').first()).toBeVisible();
  // En cas d'échec, le message liste les éléments qui dépassent (diagnostic Safari).
  const wide = await page.evaluate(() => {
    const out = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n && out.length < 6; n = w.nextNode()) {
      if (!n.textContent.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const b of r.getClientRects()) if (b.right > innerWidth + 1) { out.push(`texte « ${n.textContent.trim().slice(0, 30)} » dans ${n.parentElement.tagName.toLowerCase()}.${n.parentElement.className} → ${Math.round(b.right)}`); break; }
    }
    for (const el of document.querySelectorAll('body *')) {
      if (out.length >= 10) break;
      const st = getComputedStyle(el);
      if (el.scrollWidth > el.clientWidth + 1 && st.overflowX === 'visible' && el.clientWidth > 0) out.push(`contenu plus large que ${el.tagName.toLowerCase()}.${el.className} (${el.scrollWidth} > ${el.clientWidth})`);
    }
    return out;
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), wide.join(' | ')).toBeLessThanOrEqual(0);
  await page.click('[data-dash-rep="ck"]');
  await expect(page.locator('.dash-row').first()).toContainText(/B1\d/);
});

test('Leçon simple : on joue la ligne tout de suite (3 choix, l’appli joue l’adversaire), 2 erreurs → coup montré, écran Bravo', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' } });
  await page.goto('./#/entrainement');
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="gd"]');
  await expect(page.locator('.course-item.next')).toContainText('Variante orthodoxe');
  await page.click('[data-lesson="gd-orthodoxe"]');
  const ls = page.locator('[data-lecon-simple="gd-orthodoxe"]');
  // Nouvelle leçon (maquette 7wVP74Kf3ixEc9Z32nf9Rw) : d'abord 1 · Regarde (démonstration), « Je la connais déjà » saute.
  await expect(ls.locator('[data-ls-etapes2]')).toContainText('1 · Regarde');
  await expect(ls.locator('[data-ls-apprendre]')).toContainText('Leçon détaillée');
  await ls.locator('[data-ls-jouer]').click();
  await expect(ls).toContainText('Leçon 1');
  await expect(ls).toContainText('Ta mission');
  await expect(ls.locator('[data-compte]')).toContainText('Coup 1 / 11');
  // Pas de présentation ni d'étapes : directement « À toi : quel coup ? » avec 3 choix.
  await expect(ls.locator('[data-ls-choix]')).toHaveCount(3);
  const faux = await ls.locator('[data-ls-choix]').evaluateAll((bs) => bs.map((b) => b.dataset.lsChoix).filter((u) => u !== 'd2d4'));
  await ls.locator(`[data-ls-choix="${faux[0]}"]`).click();
  await expect(ls.locator('[data-msg]')).toContainText('Indice :');
  await expect(ls.locator(`[data-ls-choix="${faux[0]}"]`)).toBeDisabled();
  // Pourquoi ce choix est moins bon : la réponse calculée par Stockfish (ou « se joue aussi » si l'écart est faible).
  await expect(ls.locator('[data-ls-faux]')).toContainText(/l’adversaire répond|se joue aussi/, { timeout: 15000 });
  await ls.locator(`[data-ls-choix="${faux[1]}"]`).click();
  // 2 erreurs : la bonne réponse est montrée (bouton entouré, flèche verte), à jouer sur l'échiquier.
  await expect(ls.locator('[data-ls-choix="d2d4"]')).toHaveClass(/aide/);
  await expect(ls.locator('.board-arrows line.arrow-best')).toHaveCount(1);
  await move(page, 'd2d4');
  // Trouvé après des erreurs : la phrase à retenir (bon coup plutôt que le coup raté).
  await expect(ls.locator('[data-ls-retenir]')).toContainText('À retenir : d4');
  await expect(ls.locator('[data-ls-coup="0"]')).toContainText('Ton coup');
  // L'adversaire répond tout seul, avec sa phrase.
  await expect(ls.locator('[data-ls-coup="1"]')).toContainText('Il répond', { timeout: 5000 });
  await expect(ls.locator('[data-compte]')).toContainText('Coup 2 / 11');
  await finirLecon(page);
  const fin = page.locator('[data-ecran-bravo]');
  await expect(fin).toContainText('Leçon terminée !');
  await expect(fin).toContainText('Tu sais maintenant jouer « Variante orthodoxe');
  await expect(fin).toContainText('10 coups sur 11 du premier coup');
  await expect(fin.locator('[data-bravo-retenir]')).toContainText('Le piège à éviter');
  await expect(fin.locator('[data-bravo-suite]')).toContainText('Ta prochaine étape');
  const prog = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:progression-v1')));
  expect(prog.cours['gd-orthodoxe'].n).toBe(1);
  expect(prog.etoiles['gd-orthodoxe']).toBe(3);
  // Une leçon par jour dans la routine : bloc « Théorie » coché, la prochaine étape n'est pas une autre leçon ;
  // les autres variantes sont indiquées dans « Apprendre ».
  await expect(fin.locator('[data-bravo-apprendre]')).toContainText('« Apprendre »');
  const faits = await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('coach-echecs:routine-v1')); const t = new Date(); const j = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; return d.jours[j]?.faits || []; });
  expect(faits).toContain('theorie');
  await expect(fin.locator('[data-bravo-suite]')).not.toContainText('Apprendre :');
  // « Encore, jusqu'à la savoir » : leçon avec erreurs → 0 sur 3 ; la même ligne sans aide, sans faute → 1 sur 3.
  await expect(fin.locator('[data-bravo-encore]')).toContainText('0 réussite sans faute sur 3');
  await expect(fin.locator('[data-bravo-teste]')).toContainText('Teste-la contre un adversaire');
  await fin.locator('[data-bravo-encore-go]').click();
  const ligne = 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 b8d7 a1c1 c7c6 f1d3 d5c4 d3c4 f6d5 g5e7 d8e7 e1g1'.split(' ');
  for (let i = 0; i < ligne.length; i += 2) await ours(page, ligne[i]);
  await expect(fin).toContainText('Sans faute !', { timeout: 15000 });
  await expect(fin.locator('[data-bravo-encore]')).toContainText('1 réussite sans faute sur 3');
  await expect(fin.locator('[data-bravo-cours]')).toContainText('Retour à « Gambit Dame »');
  await fin.locator('[data-bravo-cours]').click(); // retour à la page de l'ouverture, dans Apprendre
  await expect(page.locator('#page-repertoire [data-rep-ouverture="gd"]')).toBeVisible();
  await page.click('[data-rep-liste-retour]');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="gd"]');
  await expect(page.locator('.course-item', { hasText: 'Variante orthodoxe' })).toContainText('Leçon suivie');
  await expect(page.locator('[data-etoiles-lecon="gd-orthodoxe"]')).toHaveAttribute('aria-label', '3 étoiles sur 3');
});

test('Leçon détaillée (« En savoir plus ») : nom officiel à chaque étape, à retenir, piège joué coup par coup, puis rejouer la leçon', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' } });
  await page.goto('./#/entrainement');
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="gd"]');
  await page.click('[data-lesson="gd-orthodoxe"]');
  await page.click('[data-lecon-simple] [data-ls-apprendre]');
  // 1. Présentation (3 étapes seulement : plus de « À toi » à part)
  await expect(page.locator('.lesson-stages [data-stage]')).toHaveCount(3);
  await expect(page.locator('[data-panel]')).toContainText('Nom officiel');
  await expect(page.locator('[data-panel]')).toContainText('Défense orthodoxe');
  await expect(page.locator('[data-panel] [data-lesson-mode="detail"]')).toContainText('Regarde la ligne');
  await page.click('[data-panel] [data-next]');
  // 2. Les coups : 2.c4 = « Gambit Dame », 4.Fg5 cloue le Cavalier ; aucune devinette.
  for (let i = 0; i < 3; i++) await avancer(page);
  await expect(page.locator('[data-devinette]')).toHaveCount(0);
  await expect(page.locator('[data-under]')).toContainText('2. c4');
  await expect(page.locator('[data-name]')).toContainText('Gambit Dame');
  for (let i = 0; i < 4; i++) await avancer(page);
  await page.locator('[data-under] .en-savoir-plus > summary').click();
  await expect(page.locator('[data-under]')).toContainText('Cloue le Cavalier en f6 sur la Dame en d8');
  await page.click('[data-panel] [data-ply="20"]');
  await page.click('[data-under] [data-next]');
  // 3. À retenir
  await expect(page.locator('[data-panel]')).toContainText('Le piège à éviter');
  await page.locator('[data-panel] [data-lesson-plus] > summary').click();
  await expect(page.locator('[data-panel]')).toContainText('Cases et pièces clés');
  // Vidéos : horodatage seulement depuis un chapitre publié par l'auteur, affiché.
  await expect(page.locator('[data-panel] a[href*="TSTnJNs9wdw&t=560s"]')).toHaveCount(1);
  await expect(page.locator('[data-panel] .video-chap')).toContainText('s’ouvre à 9:20');
  // Le piège, joué coup par coup : seul le coup de la séquence est accepté, le coup fautif est signalé.
  await page.click('[data-panel] [data-drill="piege"]');
  const card = page.locator('[data-drill-card="piege"]');
  await expect(card).toContainText('coup 1 / 20');
  await move(page, 'a2a3');
  await expect(card.locator('.drill-msg')).toContainText('1. d4');
  await expect(page.locator('#page-entrainement .board-bubble')).toContainText('Ici, on joue d4');
  await move(page, 'd2d4');
  // Les coups de l'adversaire (Noirs) se jouent tout seuls : on revient à mon coup.
  await expect(card).toContainText('coup 3 / 20');
  await card.locator('[data-drill-skip]').click();
  await expect(card).toContainText('C’est le coup fautif');
  await expect(card).toContainText('7. Fd3?');
  await move(page, 'f1d3');
  await expect(card.locator('.drill-msg')).toContainText('Voilà l’erreur');
  // Je ne joue que les Blancs : 8. Dc2, 9. Cxg5, 10. Fxc4 ; les réponses noires arrivent seules.
  for (const [u, n] of [['d1c2', 'coup 15 / 20'], ['f3g5', 'coup 17 / 20'], ['d3c4', 'coup 19 / 20']]) {
    await expect(card).toContainText(n);
    await move(page, u);
  }
  await expect(card.locator('.drill-done')).toContainText('Séquence jouée');
  await card.locator('[data-drill-back]').click();
  await expect(card).toContainText('coup 19 / 20');
  await card.locator('[data-drill-quit]').click();
  await expect(card).toHaveCount(0);
  // Dernier bouton : « Maintenant, joue-la » (étape 1 cochée) → la leçon simple, qui démarre tout de suite le jeu.
  await expect(page.locator('[data-panel] [data-fin-apprendre]')).toContainText('✓ 1. Apprendre');
  await expect(page.locator('[data-panel] [data-next]')).toContainText('Maintenant, joue-la');
  await page.click('[data-panel] [data-next]');
  await expect(page.locator('[data-lecon-simple="gd-orthodoxe"]')).toContainText('Ta mission');
  await expect(page.locator('[data-ls-accueil]')).toHaveCount(0);
});

test('Ligne complète (suite Stockfish jusqu’au 15e coup) et rythme Blitz : trop lent = raté, bilan des temps', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches', complet: '1', lTemps: 3 } });
  await page.goto('./#/entrainement');
  // Cours : même longueur que les exercices de la leçon (ligne de la fiche, sans suite Stockfish).
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="gd"]');
  await page.click('[data-lesson="gd-orthodoxe"]');
  await page.click('[data-lecon-simple] [data-ls-apprendre]');
  await page.click('[data-panel] [data-next]');
  await expect(page.locator('[data-panel] .m').first()).toBeVisible();
  await expect(page.locator('[data-panel] .m.moteur')).toHaveCount(0);
  await expect(page.locator('[data-panel] .suite-sep')).toHaveCount(0);
  await page.click('[data-close]');
  // S'entraîner : 3 s par coup ; on laisse filer le 1er coup.
  const full = await page.evaluate(async () => {
    const d = await (await fetch('./data/repertoire.json')).json();
    const e = d.entries.find((x) => x.id === 'gd-orthodoxe');
    return e.uci.concat(e.suite.uci);
  });
  expect(full.length).toBe(30);
  await expect(page).toHaveURL(/#\/repertoire/); // fermer la leçon ramène à l'ouverture, dans Apprendre
  await page.goto('./#/entrainement');
  await cliquerDash(page, '[data-dash-line="gd-orthodoxe"]');
  await expect(page.locator('#page-entrainement [data-timer]')).toBeVisible();
  await expect(page.locator('#page-entrainement .board-bubble')).toContainText('Trop lent', { timeout: 8000 });
  for (let i = 2; i < full.length; i += 2) await ours(page, full[i]);
  const recap = page.locator('#page-entrainement [data-recap]');
  await expect(recap).toContainText('Temps moyen', { timeout: 15000 });
  await expect(recap).toContainText('✘ 1 ratée');
  await expect(recap).toContainText('temps écoulé');
});

test('Cours : variantes classées de la plus jouée à la moins jouée (données Élite), bascule vers l’ordre conseillé', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches', cOrdre: 'freq' } });
  await page.goto('./#/entrainement');
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="gd"]');
  await expect(page.locator('[data-cordre="freq"]')).toHaveAttribute('aria-pressed', 'true');
  const counts = await page.locator('.course-item .freq').allTextContents();
  const n = counts.map((t) => parseInt(t.replace(/\D+/g, ''), 10));
  expect(n.length).toBeGreaterThan(5);
  expect(n).toEqual([...n].sort((a, b) => b - a));
  await expect(page.locator('.course')).toContainText('Fréquence observée');
  await page.click('[data-cordre="conseil"]');
  await expect(page.locator('.course-item').first()).toContainText('Variante orthodoxe');
  const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:entrainement')));
  expect(prefs.cOrdre).toBe('conseil');
});

// Le plan du jour (routine) est replié par défaut : l'ouvrir avant d'y toucher.
async function ouvrirRoutine(page) {
  const r = page.locator('[data-routine]');
  if ((await r.getAttribute('open')) === null) await r.locator('summary').first().click();
}

test('Ma routine du jour : blocs à cocher (gardés), suivi du soir, théorie progressive (apprendre puis réviser sans chrono)', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' }, routine: null });
  await page.goto('./#/entrainement');
  // Premier lancement : 3 questions ; sans site ni cadence, refus expliqué.
  const q = page.locator('[data-routine-profil]');
  await expect(q).toContainText('Construisons ta routine');
  await q.locator('input[name="rp-sites"][value="chesscom"]').uncheck().catch(() => {});
  await q.locator('[data-profil-ok]').click();
  await expect(q.locator('[data-profil-err]')).toContainText('au moins un site');
  await q.locator('input[name="rp-temps"][value="20"]').check();
  await q.locator('input[name="rp-sites"][value="lichess"]').check();
  await q.locator('input[name="rp-cadences"][value="blitz"]').check();
  await q.locator('[data-profil-ok]').click();
  const r = page.locator('[data-routine]');
  if ((await r.getAttribute('open')) === null) await r.locator('summary').first().click();
  await expect(r).toContainText('Ma routine : 20 min par jour · Lichess · Blitz');
  // 20 min : tactique (5 problèmes) + théorie, tous les jours.
  expect(await r.locator('[data-bloc]').count()).toBe(2);
  // Modifier : 90 min, Lichess + Chess.com, Blitz + Rapide → la routine complète de 6 blocs.
  await r.locator('[data-routine-infos] > summary').click();
  await r.locator('[data-routine-edit]').click();
  await q.locator('input[name="rp-temps"][value="90"]').check();
  await q.locator('input[name="rp-sites"][value="chesscom"]').check();
  await q.locator('input[name="rp-cadences"][value="rapide"]').check();
  await q.locator('[data-profil-ok]').click();
  await expect(r).toContainText('Mon plan du jour');
  await expect(r).toContainText('Son coup d’abord');
  const n = await r.locator('[data-bloc]').count();
  expect([1, 6]).toContain(n);
  await r.locator('[data-bloc]').first().check();
  await expect(page.locator('[data-routine] .routine-prog')).toHaveText(`1 / ${n}`);
  // « Mon bilan du jour » est replié : il s'ouvre d'un toucher.
  await page.click('[data-routine-soir] > summary');
  await page.fill('[data-suivi="problemes"]', '7');
  await page.locator('[data-suivi="problemes"]').blur();
  await page.reload();
  await ouvrirRoutine(page);
  await page.click('[data-routine-soir] > summary');
  await expect(page.locator('[data-routine] .routine-prog')).toHaveText(`1 / ${n}`);
  await expect(page.locator('[data-suivi="problemes"]')).toHaveValue('7');
  await page.locator('[data-routine] .routine-hist summary').click();
  await expect(page.locator('.routine-table')).toContainText('7/10');
  // Aucune leçon suivie : pas de révision « à l'aveugle », on commence par apprendre.
  await expect(page.locator('[data-routine-theorie]')).toHaveCount(0);
  await expect(r).toContainText('La révision s’ouvre après ta première leçon');
  await page.click('[data-routine-lecon]');
  await expect(page.locator('#page-entrainement [data-lecon-simple]')).toBeVisible();
  // Une leçon suivie (non maîtrisée) : révision de cette variante, sans chrono.
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('coach-echecs:progression-v1') || '{}');
    p.cours = { 'gd-orthodoxe': { vue: Date.now(), n: 1 } };
    localStorage.setItem('coach-echecs:progression-v1', JSON.stringify(p));
  });
  await page.reload();
  await ouvrirRoutine(page);
  await expect(page.locator('[data-routine-theorie]')).toContainText('relire puis jouer');
  // Mes variantes apprises : nom, ECO, coups en notation française, revoir la leçon (dans « Détails » du bloc Théorie).
  if ((await page.locator('[data-routine-infos]').getAttribute('open')) === null) await page.click('[data-routine-infos] > summary');
  await page.click('[data-routine-detail="theorie"] > summary');
  await page.click('[data-appris] summary');
  await expect(page.locator('[data-appris]')).toContainText('Mes variantes apprises (1)');
  await expect(page.locator('[data-appris] .appris-coups')).toContainText('1. d4 d5 2. c4');
  await page.click('[data-appris-copier]');
  await expect(page.locator('[data-appris-msg]')).not.toBeEmpty();
  await page.click('[data-routine-theorie]');
  await expect(page.locator('#page-entrainement [data-drill="lignes"]')).toBeVisible();
  await expect(page.locator('#page-entrainement [data-timer]')).toHaveCount(0);
  await expect(page.locator('#page-entrainement [data-head]')).toContainText('1 / 1');
  // Révision d'abord : la ligne défile, puis « À moi de jouer ».
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Révision');
  await expect(page.locator('#page-entrainement [data-relire-coups] span.cur')).toHaveCount(1, { timeout: 5000 });
  await page.click('#page-entrainement [data-relire-go2]');
  await expect(page.locator('#page-entrainement [data-relire-go2]')).toHaveCount(0);
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('À toi', { timeout: 10000 });
});

test('Routine : 10 problèmes Lichess dans l’appli (dernier coup adverse, coup faux refusé, solution)', async ({ page }) => {
  await setup(page);
  const fx = JSON.parse(readFileSync(new URL('../fixtures/puzzle-hanging.json', import.meta.url), 'utf8'));
  let k = 0;
  await page.route(/\/data\/problemes\//, (r) => r.fulfill({ status: 404, body: '' })); // API Lichess seule (banque locale absente)
  await page.route(/https:\/\/lichess\.org\/api\/puzzle\/next/, (r) => {
    k++;
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ...fx, puzzle: { ...fx.puzzle, id: `test${k}` } }) });
  });
  await page.goto('./#/entrainement');
  const btn = page.locator('[data-routine-problemes]');
  // Niveau et chrono : dans « Détails » du bloc (liste courte). La routine est repliée par défaut.
  await page.click('[data-routine] > summary');
  await page.click('[data-routine-infos] > summary');
  await page.click('[data-routine-detail="tactique"] > summary');
  await page.selectOption('[data-routine-niveau]', 'easier');
  await page.selectOption('[data-routine-chrono]', '15');
  await page.reload();
  await ouvrirRoutine(page);
  await expect(page.locator('[data-routine-niveau]')).toHaveValue('easier');
  await expect(page.locator('[data-routine-chrono]')).toHaveValue('15');
  let url = '';
  page.on('request', (r) => { if (r.url().includes('/api/puzzle/next')) url = r.url(); });
  await page.locator('[data-routine-problemes]').click();
  const P = page.locator('#page-entrainement [data-puzzles]');
  await expect.poll(() => url).toContain('difficulty=easier');
  await expect(P).toContainText('Problème 1 / 10');
  await expect(P.locator('[data-timer]')).toBeVisible();
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Il a joué', { timeout: 10000 });
  // Coup faux (roi en h7) : refusé, rien ne bouge.
  await sq(page, 'g8').click();
  await sq(page, 'h7').click();
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Indice :');
  // Bonne solution : Tb6, l'appli répond Tc8+, puis Rh7.
  await sq(page, 'a6').click();
  await sq(page, 'b6').click();
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Continue', { timeout: 5000 });
  await sq(page, 'g8').click();
  await sq(page, 'h7').click();
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Après une erreur, il ne compte pas comme réussi');
  await page.click('#page-entrainement [data-next]');
  await expect(P).toContainText('Problème 2 / 10');
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Il a joué', { timeout: 10000 });
  await page.click('#page-entrainement [data-solution]');
  await expect(page.locator('#page-entrainement [data-feedback]')).toContainText('Solution', { timeout: 8000 });
  await page.click('#page-entrainement [data-quit]');
  await expect(page.locator('.hub-result')).toContainText('Problèmes : 0 / 2');
});

test('Milieu de partie : position de fin de ligne, plan et cases clés, coup jugé par Stockfish, suite contre l’ordinateur', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  await engineReady(page);
  await page.click('[data-tuile="plus"]');
  await page.click('[data-pb-menu-item="milieu"]');
  const card = page.locator('[data-milieu-hub]');
  await expect(card).toContainText('Milieu de partie');
  await card.locator('summary').click();
  await card.locator('[data-milieu-fiche]').selectOption('gd-orthodoxe');
  await card.locator('[data-milieu-choisir]').click();
  const M = page.locator('#page-entrainement [data-milieu="gd-orthodoxe"]');
  await expect(M).toContainText('Ton plan');
  await expect(M).toContainText('Cases clés');
  expect(await M.locator('.sq.case-cle').count()).toBeGreaterThan(0);
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('À toi');
  await move(page, 'f1e1');
  const V = M.locator('[data-milieu-verdict]');
  await expect(V).toContainText('La suite de Stockfish', { timeout: 30000 });
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Te1');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:milieu-v1'))['gd-orthodoxe'].essais)).toBe(1);
  await V.locator('[data-milieu-jouer]').click();
  await expect(page.locator('#page-entrainement')).toContainText('départ :');
});

test('Milieu de partie : leçon par thème (principe + positions de mes ouvertures), puis une position à jouer', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="plus"]');
  await page.click('[data-pb-menu-item="milieu"]');
  const chip = page.locator('[data-milieu-hub] [data-milieu-theme]').first();
  await expect(chip).toBeVisible();
  await chip.click();
  const lecon = page.locator('[data-milieu-lecon]');
  await expect(lecon).toContainText('Dans tes ouvertures');
  await lecon.locator('[data-milieu-exemple]').first().click();
  await expect(page.locator('#page-entrainement [data-milieu]')).toContainText('Ton plan');
});

test('Finales (étape « Mats de base » du parcours) : jouer contre Stockfish, indice, verdict, progression', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  // Étapes 1 et 2 faites : l'étape en cours est « Mats de base » (finales jouées contre Stockfish).
  await page.evaluate(() => {
    localStorage.setItem('coach-echecs:parcours-v1', JSON.stringify({ propose: true, etapes: { 'mat-1': { ok: 5, n: 5 } } }));
    const p = JSON.parse(localStorage.getItem('coach-echecs:progression-v1') || '{}');
    localStorage.setItem('coach-echecs:progression-v1', JSON.stringify({ ...p, cours: { ...(p.cours || {}), 'test-lecon': { date: Date.now() } } }));
  });
  await page.reload();
  await engineReady(page);
  await page.click('[data-tuile="plus"]');
  const card = page.locator('.train-hub > [data-parcours]');
  await expect(card.locator('[data-finale-id]')).toHaveCount(4);
  // Mat avec deux Tours : 1.Th5 (Stockfish) puis la réponse adverse.
  await card.locator('[data-finale-id="escalier"]').click();
  const F = page.locator('#page-entrainement [data-finale="escalier"]');
  await expect(F).toContainText('La méthode');
  // Niveau Facile par défaut (roi adverse déjà au bord, astuce) ; Difficile = la position d'origine, gardé.
  await expect(F.locator('[data-finale-niveau="facile"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(F.locator('[data-astuce]')).toContainText('déjà sur le bord');
  await expect(F.locator('[data-but]')).toContainText('en 6 coups au plus');
  await F.locator('[data-finale-niveau="difficile"]').click();
  await expect(F.locator('[data-astuce]')).toBeHidden();
  await expect(F.locator('[data-but]')).toContainText('en 15 coups au plus');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:niveaux-v1')).finales)).toBe('difficile');
  await page.click('#page-entrainement [data-indice]');
  await expect(page.locator('#page-entrainement .board-arrows line.arrow-best')).toHaveCount(1, { timeout: 15000 });
  await sq(page, 'h1').click();
  await sq(page, 'h5').click();
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Il a joué', { timeout: 15000 });
  await expect(F.locator('[data-compte]')).toContainText('Coups joués : 1');
  await page.click('#page-entrainement [data-quit]');
  await expect(card).toBeVisible();
  // Progression : une réussie notée apparaît avec ✔.
  await page.evaluate(() => localStorage.setItem('coach-echecs:finales-v1', JSON.stringify({ dame: { ok: true, sansIndice: true, essais: 1, reussis: ['facile'] } })));
  await page.reload();
  await page.click('[data-tuile="plus"]');
  await expect(page.locator('.train-hub > [data-parcours] [data-finale-id="dame"]')).toContainText('✔');
});

test('Problèmes par thème : thème choisi, difficulté selon le classement, classement mis à jour', async ({ page }) => {
  await setup(page);
  const fx = JSON.parse(readFileSync(new URL('../fixtures/puzzle-hanging.json', import.meta.url), 'utf8'));
  let k = 0;
  const urls = [];
  await page.route(/\/data\/problemes\//, (r) => r.fulfill({ status: 404, body: '' })); // API Lichess seule (banque locale absente)
  await page.route(/https:\/\/lichess\.org\/api\/puzzle\/next/, (r) => {
    k++;
    urls.push(r.request().url());
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ...fx, puzzle: { ...fx.puzzle, id: `th${k}` } }) });
  });
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="plus"]');
  const card = page.locator('[data-problemes]');
  await expect(card).toContainText('1200');
  await page.click('[data-pb-menu-item="theme"]');
  // Tuiles par thème : un vrai problème de la banque en aperçu (mini-échiquier + flèche).
  await expect(card.locator('[data-pb-tuile="fork"] .board-grid .sq')).toHaveCount(64);
  await expect(card.locator('[data-pb-tuile="fork"] .mini-fleche')).toHaveCount(1);
  // Par défaut : série sans fin (Pro), pas de « / n ».
  await expect(card.locator('[data-pb-n]')).toHaveValue('0');
  // Groupes repliables : seul le 1er est ouvert ; « Fourchette » est dans « Motifs ».
  await expect(card.locator('[data-pb-tuile="fork"]')).toBeHidden();
  await card.locator('.pb-groupe-bloc', { has: page.locator('[data-pb-tuile="fork"]') }).locator('summary').click();
  await card.locator('[data-pb-tuile="fork"]').click();
  await expect(page.locator('#page-entrainement [data-puzzles] [data-head]')).toContainText(/Problème 1(?! \/)/);
  await page.click('#page-entrainement [data-quit]');
  await card.locator('[data-pb-n]').selectOption('5');
  await card.locator('[data-pb-tuile="fork"]').click();
  await expect.poll(() => urls[0] || '').toContain('angle=fork');
  expect(urls[0]).toContain('difficulty=easier'); // 1200 → « easier »
  const P = page.locator('#page-entrainement [data-puzzles]');
  await expect(P).toContainText('Fourchette');
  await expect(P).toContainText('Problème 1 / 5');
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Il a joué', { timeout: 10000 });
  // Solution du premier coup : Tb6, Tc8+, Rh7 → réussi, classement en hausse (problème 1144).
  await sq(page, 'a6').click();
  await sq(page, 'b6').click();
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Continue', { timeout: 5000 });
  await sq(page, 'g8').click();
  await sq(page, 'h7').click();
  await expect(page.locator('#page-entrainement [data-feedback]')).toContainText('Classement problèmes : 1217 (+17)');
  await page.click('#page-entrainement [data-quit]');
  await expect(page.locator('.hub-result')).toContainText('Fourchette : 1 / 1');
  await expect(page.locator('[data-problemes]')).toContainText('1217');
  const d = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:problemes-v1')));
  expect(d.themes.fork).toEqual({ n: 1, ok: 1 });
});

test('Contre l’ordinateur : Indice progressif (la pièce, puis la flèche du coup) ; Entraîne-toi seul/e depuis l’Accueil', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  await engineReady(page);
  // Une seule partie contre l'ordinateur : l'écran de réglages ouvert depuis l'Accueil (plus dans Problèmes).
  await page.goto('./#/entrainement/jouer');
  const card = page.locator('[data-stockfish]');
  await card.locator('[data-sf-niveau]').selectOption('1');
  await card.locator('[data-sf-camp="w"]').click();
  await card.locator('[data-sf-start]').click();
  const st = page.locator('#page-entrainement [data-status]');
  await expect(st).toContainText('À toi de jouer');
  await page.click('#page-entrainement [data-indice]');
  await expect(st).toContainText('Indice : regarde', { timeout: 15000 });
  await expect(page.locator('#page-entrainement .sq.hint')).toHaveCount(1);
  await expect(page.locator('#page-entrainement [data-indice]')).toContainText('Voir le coup');
  await page.click('#page-entrainement [data-indice]');
  await expect(st).toContainText('Indice : joue');
  await expect(page.locator('#page-entrainement .arrow-best')).toHaveCount(1);
  // Entraîne-toi seul/e : je joue les deux camps ; nom de l'ouverture + 3 coups de Stockfish pour le camp au trait.
  await page.goto('./#/maison');
  await page.click('#page-maison [data-m-seul]');
  await expect(page).toHaveURL(/#\/seul$/);
  const S = page.locator('#page-seul');
  await expect(S.locator('h1')).toContainText('Entraîne-toi seul/e');
  await expect(S.locator('[data-seul-coup]')).toHaveCount(3, { timeout: 15000 });
  await expect(S.locator('[data-seul-sf]')).toContainText('Stockfish conseille aux Blancs');
  await S.locator('[data-sq="e2"]').click();
  await S.locator('[data-sq="e4"]').click();
  await expect(S.locator('[data-seul-nom]')).toContainText('pion Roi');
  // Barre d'avantage et verdict de mon coup (Stockfish, avant / après).
  await expect(S.locator('[data-seul-eval]')).not.toHaveClass(/calcul/, { timeout: 15000 });
  await expect(S.locator('[data-seul-eval-phrase]')).toContainText(/Égalité|avantage/);
  await expect(S.locator('[data-seul-verdict]')).toContainText(/coup|Imprécision|Erreur|Gaffe/, { timeout: 15000 });
  await expect(S.locator('[data-seul-verdict]')).toContainText('1.e4');
  await expect(S.locator('[data-seul-sf]')).toContainText('Stockfish conseille aux Noirs');
  await expect(S.locator('[data-seul-coup]')).toHaveCount(3, { timeout: 15000 });
  await S.locator('[data-sq="c7"]').click();
  await S.locator('[data-sq="c6"]').click();
  await expect(S.locator('[data-seul-nom]')).toContainText('Caro-Kann');
  await S.locator('[data-seul-tourner]').click();
  await S.locator('[data-seul-reprendre]').click();
  await expect(S.locator('[data-seul-nom]')).not.toContainText('Caro-Kann');
  await S.locator('[data-seul-zero]').click();
  await expect(S.locator('[data-seul-reprendre]')).toBeDisabled();
});

test('Partie contre Stockfish : niveau 1, Stockfish répond, reprise du coup, abandon et bilan', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  await engineReady(page);
  // Une seule partie contre l'ordinateur : l'écran de réglages ouvert depuis l'Accueil (plus dans Problèmes).
  await page.goto('./#/entrainement/jouer');
  const card = page.locator('[data-stockfish]');
  await card.locator('[data-sf-niveau]').selectOption('1');
  await card.locator('[data-sf-camp="w"]').click();
  await card.locator('[data-sf-start]').click();
  const st = page.locator('#page-entrainement [data-status]');
  await expect(st).toContainText('À toi de jouer');
  // Titre « Niveau 1 · Facile », détail Stockfish replié ; plus de boutons de niveau dans la partie.
  await expect(page.locator('#page-entrainement [data-partie-sf] h2')).toContainText('Niveau 1 · Facile');
  await expect(page.locator('#page-entrainement [data-partie-sf] [data-sf-simple]')).toHaveCount(0);
  await expect(page.locator('#page-entrainement .sf-detail')).not.toHaveAttribute('open', '');
  await expect(page.locator('#page-entrainement [data-sf-eval]')).not.toHaveClass(/calcul/, { timeout: 15000 });
  await move(page, 'e2e4');
  await expect(st).toContainText('Stockfish a joué', { timeout: 20000 });
  // Mon coup est jugé (calcul Stockfish avant / après) : bulle sous l'échiquier.
  const coup = page.locator('#page-entrainement [data-sf-coup]');
  await expect(coup).toBeVisible();
  await expect(coup.locator('.cv-t')).toContainText(/Meilleur coup|Bon coup|Imprécision|Erreur|Gaffe/u);
  await expect(coup.locator('.cv-coup')).toHaveText('e4');
  // Barre d'avantage sous l'échiquier (calcul à pleine force, point de vue des Blancs).
  const evalBar = page.locator('#page-entrainement [data-sf-eval]');
  await expect(evalBar).not.toHaveClass(/calcul/, { timeout: 15000 });
  await expect(evalBar.locator('[data-sf-eval-phrase]')).toHaveText(/Égalité|avantage|gagnants/u);
  await page.click('#page-entrainement [data-reprendre]');
  await expect(st).toContainText('Coup repris');
  await expect(page.locator('#page-entrainement [data-sf-coup]')).toBeHidden();
  await expect(page.locator('#page-entrainement [data-sq="e2"] .piece')).toHaveCount(1);
  await expect(page.locator('#page-entrainement [data-sq="e4"] .piece')).toHaveCount(0);
  page.once('dialog', (d) => d.accept());
  await page.click('#page-entrainement [data-abandon]');
  await expect(st).toContainText('Défaite');
  await expect(page.locator('#page-entrainement [data-feedback]')).toContainText('0 victoire, 0 nulle, 1 défaite');
  // Quitter ramène aux réglages, avec le bilan du niveau ; « ‹ Accueil » ramène à l'Accueil.
  await page.click('#page-entrainement [data-quit]');
  await expect(page.locator('[data-stockfish]')).toContainText('niv. 1 : 0-0-1');
  await expect(page.locator('[data-stockfish] [data-sf-niveau]')).toHaveValue('1');
  await page.click('[data-stockfish] [data-sf-retour]');
  await expect(page).toHaveURL(/#\/maison/);
});

test('Partie contre l’ordinateur avec pendule 3+2 : temps qui tourne, incrément, pas de reprise, bilan du temps', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  await engineReady(page);
  // Une seule partie contre l'ordinateur : l'écran de réglages ouvert depuis l'Accueil (plus dans Problèmes).
  await page.goto('./#/entrainement/jouer');
  const card = page.locator('[data-stockfish]');
  await card.locator('[data-sf-niveau]').selectOption('1');
  await card.locator('[data-sf-camp="w"]').click();
  // La pendule se choisit dans les réglages, sans que l'écran ne bouge.
  const y = await page.evaluate(() => window.scrollY);
  await card.locator('[data-sf-cadence="3+2"]').click();
  await expect(card.locator('[data-sf-cadence="3+2"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
  await card.locator('[data-sf-start]').click();
  const sf = page.locator('#page-entrainement [data-partie-sf]');
  await expect(sf.locator('h2')).toContainText('3+2');
  await expect(sf.locator('[data-pendule="moi"]')).toHaveClass(/actif/);
  await expect(sf.locator('[data-pendule-t="adv"]')).toHaveText('3:00');
  await expect(sf.locator('[data-reprendre]')).toBeHidden();
  await expect.poll(() => sf.locator('[data-pendule-t="moi"]').innerText(), { timeout: 5000 }).not.toBe('3:00');
  await move(page, 'e2e4');
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Stockfish a joué', { timeout: 20000 });
  page.once('dialog', (d) => d.accept());
  await page.click('#page-entrainement [data-abandon]');
  await expect(sf.locator('[data-sf-temps]')).toContainText('Ton temps (3+2)');
  await expect(sf.locator('[data-sf-temps]')).toContainText('1. e4');
});

test('Routine : la partie contre l’ordinateur se coche toute seule, puis « Bravo ! Envie de plus ? »', async ({ page }) => {
  await setup(page, { routine: { temps: 30, horsLigne: true, sites: [], cadences: [], objectif: 'points', besoins: ['pieces'] } });
  await page.goto('./#/entrainement');
  await engineReady(page);
  // Tout est fait sauf la partie.
  await page.evaluate(async () => {
    const m = await import('./js/routine-core.js');
    let d = m.charger();
    const date = m.jour();
    for (const b of m.blocsDuJour(date, m.profilDe(d)).blocs) if (b.id !== 'rapide') d = m.cocher(d, date, b.id, true);
    m.enregistrer(d);
  });
  await page.goto('./#/entrainement/jouer');
  await page.click('[data-stockfish] [data-sf-start]');
  const st = page.locator('#page-entrainement [data-status]');
  await expect(st).toContainText('À toi de jouer', { timeout: 20000 });
  page.once('dialog', (d) => d.accept());
  await page.click('#page-entrainement [data-abandon]');
  await expect(st).toContainText('Défaite');
  // Après un court instant : la page « Bravo ! Envie de plus ? », d'où l'on peut rejouer.
  const j = page.locator('#page-entrainement [data-journee]').first();
  await expect(j).toContainText('Envie de plus', { timeout: 8000 });
  await expect(j.locator('[data-journee="ordi"]')).toBeVisible();
  const faits = await page.evaluate(async () => { const m = await import('./js/routine-core.js'); return m.charger().jours[m.jour()].faits; });
  expect(faits).toContain('rapide');
});

test('1 clic : état et « Apprendre » depuis le Répertoire, bouton « Continuer » de l’Entraînement', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' }, routine: null }); // sans routine : l'ancien « Continuer »
  await page.goto('./#/repertoire/o');
  const row = page.locator('tr[data-id="gd-orthodoxe"]');
  await expect(row.locator('.etat-fiche')).toContainText('Nouvelle');
  await row.locator('[data-entrainer]').click();
  await expect(page).toHaveURL(/#\/entrainement/);
  await page.click('[data-ls-jouer]'); // nouvelle leçon : « Je la connais déjà : je joue »
  await expect(page.locator('[data-lecon-simple]')).toContainText('Ta mission');
  // Accueil de l'Entraînement : « Continuer » indique et lance la prochaine étape.
  await page.goto('./#/repertoire/o');
  await page.goto('./#/entrainement');
  await page.reload();
  const suite = page.locator('.continuer');
  await expect(suite).toContainText('Prochaine étape');
  // Nouveau venu (aucune leçon terminée) : « Continuer » propose la 1re leçon de son ouverture.
  await expect(suite).toContainText('Ta première leçon');
  await suite.locator('[data-continuer]').click();
  await expect(page.locator('#page-entrainement [data-lecon-simple]')).toBeVisible();
});

test('Rush réfutations : 3 vies, score, fin de partie et record', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' } });
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="reflexes"]');
  const carte = page.locator('.hub-rush');
  await expect(carte).toContainText('Record : 0');
  await carte.locator('[data-rush]').click();
  await expect(page.locator('#page-entrainement .rush-head')).toContainText('Score : 0');
  await expect(page.locator('#page-entrainement .rush-vies')).toHaveText('❤️❤️❤️');
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('punis', { timeout: 10000 });
  const sq = (s) => page.locator(`#page-entrainement [data-sq="${s}"]`);
  // Réussite : la punition de la fiche, coup par coup → +1 et position suivante.
  const jouerPunition = async () => {
    for (;;) {
      const st = await page.evaluate(() => { const c = window.__coach.training.drill.cur; return { over: c.over, i: c.i, steps: c.steps }; });
      if (st.over || st.i >= st.steps.length) return;
      const step = st.steps[st.i];
      if (!step.ours) { await page.waitForTimeout(150); continue; }
      await sq(step.uci.slice(0, 2)).click(); await sq(step.uci.slice(2, 4)).click();
      await page.waitForTimeout(100);
    }
  };
  await jouerPunition();
  await expect(page.locator('#page-entrainement .rush-head')).toContainText('Score : 1');
  // Erreur : temps écoulé simulé → une vie de moins, punition montrée.
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('punis', { timeout: 10000 });
  await page.evaluate(() => window.__coach.training.drill.endTrash(false, 'test'));
  await expect(page.locator('#page-entrainement .rush-vies')).toHaveText('❤️❤️🤍');
  await expect(page.locator('#page-entrainement [data-feedback]')).toContainText('La punition');
  await page.click('#page-entrainement [data-quit]');
  await expect(page.locator('.hub-result')).toContainText('nouveau record');
  const d = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:rush-v1')));
  expect(d.parties.length).toBe(1);
});

test('Test de départ : 5 positions, un essai chacune, bilan avec les variantes à apprendre ; points et niveau', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' }, routine: null });
  await page.goto('./#/entrainement');
  // Le test de départ est dans la section « Plus » (« Continuer » propose la 1re leçon).
  await expect(page.locator('.continuer')).not.toContainText('Test de départ');
  await page.click('[data-tuile="plus"]');
  await page.click('[data-pb-menu-item="depart"]');
  await page.click('[data-depart-go]');
  await expect(page.locator('#page-entrainement [data-drill="examen"]')).toBeVisible();
  const sq = (s) => page.locator(`#page-entrainement [data-sq="${s}"]`);
  for (let i = 0; i < 5; i++) {
    // Position i affichée et prête (la précédente est terminée).
    await expect.poll(() => page.evaluate((n) => { const d = window.__coach.training.drill; return !!d && d.results.length === n && !!d.cur && !d.cur.wait; }, i), { timeout: 10000 }).toBe(true);
    const m = await page.evaluate(() => window.__coach.training.drill.queue[0]);
    if (i === 0) {
      // Première position ratée exprès : coup d'un pion du bord.
      const faux = m.color === 'w' ? ['h2', 'h3'] : ['h7', 'h6'];
      const legal = await page.evaluate(([f, t]) => window.__coach.training.drill.chess.moves({ verbose: true }).some((x) => x.from === f && x.to === t), faux);
      if (legal && !m.expected.includes(faux[0] + faux[1])) {
        await sq(faux[0]).click(); await sq(faux[1]).click();
        await page.click('#page-entrainement [data-continue]');
        continue;
      }
    }
    await sq(m.expected[0].slice(0, 2)).click(); await sq(m.expected[0].slice(2, 4)).click();
  }
  const res = page.locator('.depart-result');
  await expect(res).toContainText('Test de départ');
  await expect(res).toContainText('/ 5');
  const d = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:depart-v1')));
  expect(d.total).toBe(5);
  expect(d.ok).toBeGreaterThanOrEqual(4);
  await expect(page.locator('.continuer')).not.toContainText('Test de départ');
  // Points gagnés (5 par bonne réponse) : visibles dans Profil (objectif du jour, niveau).
  await page.click('[data-lien-progression]');
  await expect(page.locator('[data-rangs] [data-rang-piece="P"]')).toContainText('Pion I');
  await expect(page.locator('[data-xp-objectif]')).toContainText(`${d.ok * 5} / 50 XP`);
});

test('Leçon Caro-Kann (Noirs) : l’adversaire commence tout seul ; « Pourquoi ce coup ? » sous l’échiquier, coup par coup', async ({ page }) => {
  await setup(page, { prefs: { rep: 'ck', source: 'fiches' } });
  await page.goto('./#/entrainement');
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="ck"]');
  await page.click('[data-lesson="ck-classique"]');
  const ls = page.locator('[data-lecon-simple="ck-classique"]');
  await ls.locator('[data-ls-jouer]').click();
  await expect(ls).toContainText('tu as les Noirs');
  // 1.e4 : joué par l'appli, avec sa phrase ; puis 1…c6, mon coup, expliqué.
  await expect(ls.locator('[data-ls-coup="0"]')).toContainText('Il répond', { timeout: 5000 });
  await expect(ls.locator('[data-ls-coup="0"] p')).not.toBeEmpty();
  await ls.locator('[data-ls-choix="c7c6"]').click();
  // Ma phrase s'affiche juste après « Bien vu ! » (visible sans faire défiler).
  await expect(ls.locator('[data-msg]')).toContainText('Bien vu');
  await expect(ls.locator('[data-msg]')).toContainText('prépare …d5');
  await expect(ls.locator('[data-ls-coup="1"]')).toContainText('Ton coup');
});

// Étapes 1 à 3 faites (tes ouvertures + 1re leçon, mat en 1, mats de base) : la tactique commence par « Pièce en prise ».
const AVANT_EN_PRISE = (etapes = {}) => {
  localStorage.setItem('coach-echecs:parcours-v1', JSON.stringify({ propose: true, etapes: { 'mat-1': { ok: 5, n: 5 }, ...etapes } }));
  localStorage.setItem('coach-echecs:finales-v1', JSON.stringify({ escalier: { ok: true }, dame: { ok: true } }));
  const p = JSON.parse(localStorage.getItem('coach-echecs:progression-v1') || '{}');
  localStorage.setItem('coach-echecs:progression-v1', JSON.stringify({ ...p, cours: { ...(p.cours || {}), 'test-lecon': { date: Date.now() } } }));
};

test('Problèmes : menu par catégories (une seule à la fois, « ‹ Problèmes » revient) ; Problème du jour annoncé par Miguel, puis analysé avec Stockfish', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="plus"]');
  const menu = page.locator('[data-pb-menu]');
  await expect(menu).toBeVisible();
  await expect(menu.locator('[data-pb-menu-item]')).toHaveCount(7);
  await expect(menu.locator('[data-pb-menu-item="ordi"]')).toHaveCount(0);
  await expect(menu.locator('[data-pb-menu-item="finales"]')).toHaveCount(0);
  await expect(page.locator('[data-milieu-hub]')).toBeHidden();
  await expect(page.locator('[data-pb-tuile]').first()).toBeHidden();
  await page.click('[data-pb-menu-item="milieu"]');
  await expect(page.locator('[data-milieu-hub]')).toBeVisible();
  await expect(menu).toBeHidden();
  await expect(page.locator('[data-stockfish]')).toBeHidden();
  await page.click('[data-pb-retour]');
  await expect(menu).toBeVisible();
  await expect(page.locator('[data-milieu-hub]')).toBeHidden();
  // Problème du jour : gratuit, Miguel annonce le thème ; une fois fini, « Analyser avec Stockfish ».
  await page.click('[data-pb-jour-go]');
  const st = page.locator('#page-entrainement [data-status]');
  await expect(st).toContainText(/Mat en \d\.|Thème : /, { timeout: 10000 });
  await expect(page.locator('#page-entrainement [data-puzzles] h2')).toContainText('Problème du jour');
  await page.click('#page-entrainement [data-solution]');
  await page.locator('#page-entrainement [data-puz-analyser]').click({ timeout: 15000 });
  await expect(page).toHaveURL(/#\/moteur/);
  const e = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:probleme-jour-v1')));
  expect(e.fait).toBe(true);
  expect(e.reussi).toBe(false);
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="plus"]');
  await expect(page.locator('[data-pb-jour-go]')).toContainText('Fait aujourd’hui');
});

test('Parcours débutant terminé : « Et maintenant : le milieu de partie » mène à « jouer le plan »', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  const toutes = Object.fromEntries(['mat-1', 'en-prise', 'couloir', 'fourchette', 'clouage', 'enfilade', 'mat-2'].map((id) => [id, { ok: 5, n: 5 }]));
  await page.evaluate(`(${AVANT_EN_PRISE})(${JSON.stringify(toutes)})`);
  await page.reload();
  await page.click('[data-tuile="plus"]');
  await page.click('[data-pb-menu-item="parcours"]');
  const suite = page.locator('[data-parcours] [data-parcours-suite]');
  await expect(suite).toContainText('le milieu de partie');
  await suite.locator('[data-milieu-go]').click();
  await expect(page.locator('#page-entrainement [data-milieu]')).toContainText('Ton plan');
});

test('Parcours débutant : proposé en haut, étape « Pièce en prise » (5 problèmes réussis), étapes suivantes verrouillées', async ({ page }) => {
  await setup(page);
  const fx = JSON.parse(readFileSync(new URL('../fixtures/puzzle-hanging.json', import.meta.url), 'utf8'));
  let k = 0;
  const urls = [];
  await page.route(/\/data\/problemes\//, (r) => r.fulfill({ status: 404, body: '' })); // API Lichess seule (banque locale absente)
  await page.route(/https:\/\/lichess\.org\/api\/puzzle\/next/, (r) => {
    k++;
    urls.push(r.request().url());
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ...fx, puzzle: { ...fx.puzzle, id: `pa${k}` } }) });
  });
  await page.goto('./#/entrainement');
  // Sans « proposé » : le parcours est dans la section « Plus ».
  await expect(page.locator('.train-hub > [data-parcours]')).toHaveCount(0);
  await page.evaluate(`(${AVANT_EN_PRISE})({ 'en-prise': { ok: 2, n: 4 } })`);
  await page.reload();
  const card = page.locator('.train-hub > [data-parcours]');
  await expect(card).toBeVisible();
  await expect(card).toContainText('3 / 9 faites');
  await expect(card.locator('[data-parcours-etape="en-prise"]')).toContainText('4 / 5');
  await expect(card.locator('[data-parcours-etape="couloir"]')).toHaveClass(/ferme/);
  await expect(card.locator('[data-parcours-cours="en-prise"]')).toContainText('Valeur des pièces');
  await card.locator('[data-parcours-go="en-prise"]').click();
  await expect.poll(() => urls[0] || '').toContain('angle=hangingPiece');
  expect(urls[0]).toContain('difficulty=easiest');
  await expect(page.locator('#page-entrainement [data-puzzles]')).toContainText('🌱 Pièce en prise');
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Il a joué', { timeout: 10000 });
  await sq(page, 'a6').click();
  await sq(page, 'b6').click();
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Continue', { timeout: 5000 });
  await sq(page, 'g8').click();
  await sq(page, 'h7').click();
  await expect(page.locator('#page-entrainement [data-feedback]')).toContainText('Étape « Pièce en prise » réussie');
  await page.click('#page-entrainement [data-quit]');
  const apres = page.locator('.train-hub > [data-parcours]');
  await expect(apres.locator('.hub-result')).toContainText('l’étape suivante est ouverte');
  await expect(apres).toContainText('4 / 9 faites');
  await expect(apres.locator('[data-parcours-cours="couloir"]')).toContainText('Mat du couloir');
  // Le problème compte aussi pour le classement des problèmes par thème.
  const d = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:problemes-v1')));
  expect(d.themes.hangingPiece).toEqual({ n: 1, ok: 1 });
});

test('Mat du couloir sans Lichess : 5 problèmes de la banque locale, aucune requête à l’API', async ({ page }) => {
  await setup(page); // Lichess bloqué
  const api = [];
  page.on('request', (r) => { if (r.url().includes('/api/puzzle/')) api.push(r.url()); });
  await page.goto('./#/entrainement');
  await page.evaluate(`(${AVANT_EN_PRISE})({ 'en-prise': { ok: 5, n: 5 } })`);
  await page.reload();
  // Niveau réglable : « Difficile » choisi avant de commencer, gardé, et repris dans l'écran des problèmes.
  await page.locator('[data-parcours-niveau="harder"]').click();
  await expect(page.locator('[data-parcours-niveau="harder"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.train-hub > [data-parcours] [data-parcours-go="couloir"]').click();
  const P = page.locator('#page-entrainement [data-puzzles]');
  await expect(P).toContainText('Mat du couloir');
  await expect(P.locator('[data-pb-niveau="harder"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(P.locator('[data-head]')).toContainText(/difficulté (16[5-9]\d|1[78]\d\d|19[0-4]\d)/, { timeout: 10000 });
  // Retour au plus facile pendant la séance : le problème suivant suit.
  await P.locator('[data-pb-niveau="easiest"]').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:niveaux-v1')).problemes)).toBe('easiest');
  for (let i = 1; i <= 5; i++) {
    await expect(P.locator('[data-head]')).toContainText(`Problème ${i} / 5`, { timeout: 10000 });
    await expect(P.locator('[data-status]')).toContainText('Il a joué', { timeout: 10000 });
    await P.locator('[data-solution]').click();
    await expect(P.locator('[data-next]')).toBeVisible({ timeout: 15000 });
    await expect(P.locator('[data-status]')).toContainText('compte quand même pour ton parcours');
    await P.locator('[data-next]').click();
  }
  await expect(page.locator('[data-puz-indispo]')).toHaveCount(0);
  // 5 problèmes terminés avec la solution affichée : l'étape est passée quand même (rien ne bloque).
  await expect(page.locator('.train-hub > [data-parcours] .hub-result')).toContainText('l’étape suivante est ouverte');
  expect(api).toEqual([]);
});

test('Lichess injoignable : pas d’échiquier vide, message clair, réessayer et lien vers Lichess', async ({ page }) => {
  await setup(page); // Lichess bloqué
  await page.route(/\/data\/problemes\//, (r) => r.fulfill({ status: 404, body: '' })); // et pas de banque locale
  await page.goto('./#/entrainement');
  await page.evaluate(`(${AVANT_EN_PRISE})()`);
  await page.reload();
  // L'étape en cours et son bouton passent avant la liste des étapes (repliée).
  const card = page.locator('.train-hub > [data-parcours]');
  await expect(card.locator('[data-parcours-cours="en-prise"]')).toContainText('Étape 4 / 9');
  await expect(card.locator('[data-parcours-tout]')).not.toHaveAttribute('open', '');
  await card.locator('[data-parcours-go="en-prise"]').click();
  const indispo = page.locator('[data-puz-indispo]');
  await expect(indispo).toContainText('Lichess, qui ne répond pas');
  await expect(page.locator('#page-entrainement [data-board]')).toBeHidden();
  await expect(indispo.locator('a[href*="lichess.org/training/hangingPiece"]')).toBeVisible();
  await indispo.locator('[data-puz-reessayer]').click();
  await expect(page.locator('[data-puz-indispo]')).toContainText('ne répond pas'); // toujours bloqué : message à nouveau
});

test('Aide : « ? » de l’Accueil → « Bien démarrer », « Y aller » ouvre le bon écran ; aussi depuis Profil', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' } });
  await page.goto('./#/maison');
  await page.locator('#page-maison [data-m-aide]:visible, #btn-aide:visible').first().click();
  const dlg = page.locator('#dlg-aide');
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('Bien démarrer');
  await expect(dlg).toContainText('Par où je commence ?');
  await expect(dlg).toContainText('Autres questions');
  await dlg.locator('summary', { hasText: 'Comment jouer contre l’ordinateur ?' }).click();
  await dlg.locator('[data-aide-aller="2"]').click();
  await expect(dlg).toBeHidden();
  await expect(page).toHaveURL(/#\/entrainement/);
  await page.goto('./#/progression');
  await page.click('#page-progression [data-prog-aide]');
  await expect(dlg).toContainText('Bien démarrer');
});


test('Échiquier « Verre » (pièces sculptées) et piège rejoué en 3D en fin de leçon', async ({ page }) => {
  await setup(page, { prefs: { rep: 'gd', source: 'fiches' } });
  await page.addInitScript(() => {
    const r = JSON.parse(localStorage.getItem('coach-echecs:reglages:v1') || '{}');
    localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ ...r, design: 2, theme: 'foret', board: 'verre' }));
  });
  await page.goto('./#/entrainement');
  await expect(page.locator('html')).toHaveAttribute('data-board', 'verre');
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="gd"]');
  await page.click('[data-lesson="gd-orthodoxe"]');
  await page.click('[data-ls-jouer]'); // nouvelle leçon : « Je la connais déjà : je joue »
  const img = await page.locator('.piece[data-key="wK"]').first().evaluate((p) => getComputedStyle(p).backgroundImage);
  expect(img).toContain('pieces/verre/wK.webp');
  await finirLecon(page);
  const fin = page.locator('[data-ecran-bravo]');
  const bouton = fin.locator('[data-bravo-3d]');
  const webgl = await page.evaluate(() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } });
  if (!webgl) { await expect(bouton).toHaveCount(0); return; }
  await expect(bouton).toContainText('Voir le piège en 3D');
  await bouton.click();
  const p3d = page.locator('.p3d');
  await expect(p3d).toBeVisible();
  await expect(p3d.locator('.p3d-titre')).toContainText('Variante orthodoxe');
  // Lecteur : pause, fin, coup précédent (la bande des coups suit), puis fermer.
  await expect(p3d.locator('[data-p3d-lecture]')).toHaveAttribute('aria-label', 'Pause', { timeout: 20000 });
  await p3d.locator('[data-p3d-lecture]').click();
  await expect(p3d.locator('[data-p3d-lecture]')).toHaveAttribute('aria-label', /Lecture|Rejouer/);
  const n = await p3d.locator('[data-p3d-coup]').count();
  await p3d.locator('[data-p3d-der]').click();
  await expect(p3d.locator(`[data-p3d-coup="${n}"]`)).toHaveClass(/actuel/);
  await expect(p3d.locator('[data-p3d-suiv]')).toBeDisabled();
  await p3d.locator('[data-p3d-prec]').click();
  await expect(p3d.locator(`[data-p3d-coup="${n - 1}"]`)).toHaveClass(/actuel/);
  await p3d.locator('[data-p3d-debut]').click();
  await expect(p3d.locator('[data-p3d-prec]')).toBeDisabled();
  await p3d.locator('[data-p3d-fermer]').click();
  await expect(p3d).toHaveCount(0);
  await expect(fin).toBeVisible();
});

test('Teste ton ouverture : l’adversaire joue les coups de mes leçons, erreur expliquée puis bon coup, bilan', async ({ page }) => {
  await setup(page, { prefs: { teRep: 'gd' } });
  await page.goto('./#/entrainement');
  await engineReady(page);
  await page.click('[data-tuile="entrainer"]');
  await expect(page.locator('[data-teste-carte]')).toContainText('Teste ton ouverture');
  if (await page.locator('[data-teste-rep]').count()) await page.selectOption('[data-teste-rep]', 'gd');
  await page.click('[data-teste-go]');
  const msg = page.locator('[data-teste-msg]');
  await expect(msg).toContainText('À toi de commencer');
  await expect(page.locator('[data-teste] [data-prof-voix]')).toBeVisible(); // Miguel peut lire sa bulle
  const etat = () => page.evaluate(() => {
    const t = window.__coach.training.teste;
    const m = t.tree.ours.get(t.s.path.join(','));
    return { bon: m ? [...m.keys()][0] : null, aMoi: t.s.chess.turn() === t.color && !t.s.busy && !t.s.fini, fini: t.s.fini };
  });
  await move(page, 'd2d4');
  await expect(msg).toContainText('Il a joué');
  // Erreur : on s'arrête, la flèche montre le coup de la leçon ; on le joue et on continue.
  await expect.poll(async () => (await etat()).aMoi).toBe(true);
  await move(page, 'a2a3');
  await expect(msg).toContainText('ta leçon joue');
  await move(page, (await etat()).bon);
  for (let i = 0; i < 40; i++) {
    const e = await etat();
    if (e.fini) break;
    if (e.aMoi && e.bon) await move(page, e.bon);
    else await page.waitForTimeout(250);
  }
  await expect(page.locator('[data-teste-fin]')).toBeVisible();
  await expect(page.locator('[data-teste-score]')).toContainText('premier coup');
  // Une erreur : « Revoir cette ligne demain » → ajout daté de demain (pas encore sur l'Accueil aujourd'hui).
  await page.click('[data-teste-fin] [data-ajout-routine]');
  await expect(page.locator('[data-teste-fin] [data-ajout-msg]')).toContainText('revient demain');
  const ajouts = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:ajouts-v1')));
  expect(ajouts).toHaveLength(1);
  expect(ajouts[0]).toMatchObject({ type: 'fiche', tag: ['Test', 'Test'] });
  await page.click('[data-teste-retour]');
  await expect(page.locator('[data-teste-carte]')).toBeVisible();
  // « Ajouté par toi » sur l'Accueil : un ajout du jour se lance d'un appui puis reste coché.
  await page.evaluate(() => {
    const t = new Date(); const j = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    localStorage.setItem('coach-echecs:mon-repertoire', localStorage.getItem('coach-echecs:mon-repertoire') || JSON.stringify(['gd']));
    localStorage.setItem('coach-echecs:ajouts-v1', JSON.stringify([{ cle: 'fiche:gd-orthodoxe', type: 'fiche', id: 'gd-orthodoxe', titre: ['Piège : Variante orthodoxe', 'Trap: Orthodox'], tag: ['Piège', 'Trap'], des: j, fait: null }]));
  });
  await page.goto('./#/maison');
  const groupe = page.locator('[data-m-ajouts]');
  await expect(groupe).toContainText('Ajouté par toi');
  await expect(groupe).toContainText('Piège : Variante orthodoxe');
  await groupe.locator('[data-ajout-lancer="0"]').click();
  await expect(page.locator('[data-lecon-simple="gd-orthodoxe"]')).toBeVisible({ timeout: 15000 });
  const apres = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:ajouts-v1')));
  expect(apres[0].fait).toBeTruthy();
});

test('Puzzle Rush : tuile, mode Survie, problèmes de plus en plus durs, 3 erreurs = fin, record et courbe', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="rush"]');
  const carte = page.locator('[data-prush-carte]');
  await expect(carte).toBeVisible();
  await expect(carte.locator('[data-prush-choix]')).toHaveCount(3);
  await page.click('[data-prush-choix="survie"]');
  await expect(page.locator('[data-prush-go]')).toContainText('Survie');
  await page.click('[data-prush-go]');
  await expect(page.locator('[data-prush]')).toBeVisible();
  const etat = () => page.evaluate(() => {
    const d = window.__coach.training.drill;
    return { pret: !!d.cur?.pret && !d.cur.fini && d.chess.turn() === d.board.orientation, bon: d.p?.solution[d.cur?.k], note: d.p?.rating, score: d.score };
  });
  const notes = [];
  // 3 problèmes réussis : le bon coup de la solution Lichess, jusqu'au bout.
  for (let n = 1; n <= 3; n++) {
    let e;
    for (let i = 0; i < 20; i++) {
      await expect.poll(async () => (e = await etat()).pret || e.score >= n, { timeout: 10000 }).toBe(true);
      if (e.score >= n) break;
      if (i === 0) notes.push(e.note);
      if (e.bon.length > 4) await page.evaluate((u) => window.__coach.training.drill.onMove({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), e.bon);
      else await move(page, e.bon);
      await page.waitForTimeout(80);
    }
    await expect(page.locator('[data-prush-score]')).toHaveText(String(n));
  }
  expect(notes[0]).toBeLessThan(600);
  expect(notes[2]).toBeGreaterThan(notes[0]);
  // 3 mauvais coups : 3 croix, puis l'écran de fin.
  for (let x = 1; x <= 3; x++) {
    await expect.poll(async () => (await etat()).pret, { timeout: 10000 }).toBe(true);
    await page.evaluate(() => window.__coach.training.drill.onMove({ from: 'a1', to: 'a1' }));
    if (x < 3) await expect(page.locator('[data-prush-croix] .x')).toHaveCount(x);
  }
  const fin = page.locator('[data-prush-fin]');
  await expect(fin).toBeVisible({ timeout: 5000 });
  await expect(fin).toContainText('3 erreurs, c’est fini');
  await expect(page.locator('[data-prush-final]')).toHaveText('3');
  await expect(fin).toContainText('Nouveau record');
  await expect(fin.locator('[data-prush-courbe] div')).toHaveCount(1);
  // Changer de mode : retour au choix, record affiché sur Survie.
  await page.click('[data-prush-modes]');
  await expect(page.locator('[data-prush-choix="survie"] .prush-rec b')).toHaveText('3');
  // Mode 3 minutes : le chrono tourne.
  await page.click('[data-prush-choix="m3"]');
  await page.click('[data-prush-go]');
  await expect(page.locator('[data-prush-temps]')).toHaveText(/^[23]:\d\d$/);
  await page.click('[data-prush-stop]');
  await expect(page.locator('[data-prush-fin]')).toContainText('Partie arrêtée');
  // Arrêtée avant d'avoir joué : pas comptée.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:puzzle-rush-v1')).parties.filter((p) => p.mode === 'm3').length)).toBe(0);
});

test('Ta revanche : bulle la 1re fois (puis « ? »), tour chronométré, raté revu, série battue → +30 points', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  // Série en cours de 2 problèmes de la banque Lichess (CC0) ; tour 1 fait en 10 min → objectif ≤ 5:00.
  const P1 = ['00BNd', '1rr3k1/3bppbp/3p1np1/1B1N4/P2BP3/5P2/P2R2PP/R5K1 b - - 0 21', 'd7b5 d5e7 g8f8 e7c8', 906];
  const P2 = ['00GBX', 'r6k/pp2n1pp/2nN4/4p1Br/1PB5/2P4b/P3Nb1P/R2R3K b - - 1 22', 'h5g5 d6f7 h8g8 f7g5', 862];
  await page.evaluate(([a, b]) => {
    localStorage.setItem('coach-echecs:revanche-v1', JSON.stringify({ rates: [], vu: false, battues: 0, serie: { taille: 10, entrees: [a, b], nRates: 2, tours: [{ ms: 600000, ok: 1, rates: ['00GBX'] }] } }));
  }, [P1, P2]);
  await page.reload();
  await page.click('[data-tuile="plus"]');
  const item = page.locator('[data-pb-menu-item="revanche"]');
  await expect(item).toContainText('Tour 2');
  await expect(item).toContainText('Nouveau');
  await item.click();
  const bulle = page.locator('dialog[data-revanche-bulle]');
  await expect(bulle).toContainText('de plus en plus vite');
  await bulle.locator('[data-rv-tard]').click();
  await expect(bulle).toHaveCount(0);
  await expect(page.locator('[data-pb-vue="revanche"]')).toBeHidden();
  await item.click();
  await page.locator('dialog[data-revanche-bulle] [data-rv-parti]').click();
  const vue = page.locator('[data-pb-vue="revanche"]');
  await expect(vue).toBeVisible();
  await expect(vue.locator('[data-rv-tours]')).toContainText('10:00');
  await expect(vue.locator('[data-rv-tours]')).toContainText('objectif ≤ 5:00');
  await vue.locator('[data-rv-aide]').click(); // « ? » : la bulle se relit
  await page.locator('dialog[data-revanche-bulle] [data-rv-tard]').click();
  // Tour 2 : P1 réussi, P2 raté (Ta1-b1 au lieu de Cf7+).
  await vue.locator('[data-rv-go]').click();
  const jeu = page.locator('#page-entrainement [data-rv-jeu]');
  await expect(jeu.locator('[data-rv-compte]')).toContainText('Tour 2 · 1 / 2');
  const coup = async (a, b) => { await sq(page, a).click(); await sq(page, b).click(); };
  const resoudreP1 = async () => {
    await page.waitForTimeout(700);
    await coup('d5', 'e7');
    await page.waitForTimeout(600);
    await coup('e7', 'c8');
  };
  await resoudreP1();
  await expect(jeu.locator('[data-rv-compte]')).toContainText('2 / 2');
  await page.waitForTimeout(700);
  await coup('a1', 'b1');
  const fin = page.locator('#page-entrainement [data-rv-fin]');
  await expect(fin).toContainText('Tour 2 terminé', { timeout: 5000 });
  await expect(fin.locator('[data-rv-bilan]')).toContainText('1 sur 2');
  await expect(fin).toContainText('plus vite qu’au tour 1');
  await fin.locator('[data-rv-revoir]').click();
  await expect(page.locator('#page-entrainement [data-puzzles]')).toContainText('les ratés du tour');
  await page.click('#page-entrainement [data-quit]');
  await expect(page.locator('[data-pb-vue="revanche"] [data-rv-go]')).toContainText('Commencer le tour 3');
  // Tour 3 : les deux réussis en moins de 5 min → série battue, +30 points de rang.
  const xp0 = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:xp-v1') || '{}').total || 0);
  await page.locator('[data-pb-vue="revanche"] [data-rv-go]').click();
  await resoudreP1();
  await page.waitForTimeout(800);
  await coup('d6', 'f7');
  await page.waitForTimeout(600);
  await coup('f7', 'g5');
  await expect(fin).toContainText('Série battue !', { timeout: 5000 });
  await expect(fin.locator('[data-rv-bilan]')).toContainText('+30 points de rang');
  const d = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:revanche-v1')));
  expect(d.battues).toBe(1);
  expect(d.serie).toBeNull();
  expect(d.vu).toBe(true);
  const xp1 = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:xp-v1') || '{}').total || 0);
  expect(xp1 - xp0).toBeGreaterThanOrEqual(30);
});

test('Leçon nouvelle : 1 · Regarde (flèche, ‹ ›, lecture auto, coup joué soi-même), puis 2 · À toi ; onglet Apprendre et retour à l’ouverture', async ({ page }) => {
  await setup(page);
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="gd"]');
  await page.click('[data-lesson="gd-orthodoxe"]');
  const ls = page.locator('[data-lecon-simple="gd-orthodoxe"]');
  await expect(ls.locator('[data-ls-etapes2] .on')).toContainText('1 · Regarde');
  // L'onglet du bas reste sur « Apprendre ».
  await expect(page.locator('.tabs [data-page="repertoire"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.tabs [data-page="entrainement"]')).toHaveAttribute('aria-current', 'false');
  // Coup 1 : flèche verte d2-d4 et sa phrase.
  await expect(ls.locator('[data-msg]')).toContainText('1. d4');
  await expect(ls.locator('[data-compte]')).toContainText('Coup 1 /');
  await expect(ls.locator('[data-ls-prec]')).toBeDisabled();
  await ls.locator('[data-ls-suiv]').click();
  await expect(ls.locator('[data-compte]')).toContainText('Coup 2 /');
  await ls.locator('[data-ls-prec]').click();
  await expect(ls.locator('[data-compte]')).toContainText('Coup 1 /');
  // Coup joué soi-même : un autre coup → Miguel montre celui de la ligne ; le bon → la ligne avance, réponse comprise.
  await page.click('#page-entrainement [data-sq="e2"]');
  await page.click('#page-entrainement [data-sq="e4"]');
  await expect(ls.locator('[data-msg]')).toContainText('Pas dans cette ligne');
  await expect(ls.locator('[data-compte]')).toContainText('Coup 1 /');
  await page.click('#page-entrainement [data-sq="d2"]');
  await page.click('#page-entrainement [data-sq="d4"]');
  await expect(ls.locator('[data-compte]')).toContainText('Coup 3 /', { timeout: 5000 });
  // Lecture auto : avance toute seule, Pause l'arrête.
  await ls.locator('[data-ls-auto]').click();
  await expect(ls.locator('[data-ls-auto]')).toContainText('Pause');
  await expect(ls.locator('[data-compte]')).toContainText('Coup 4 /');
  await ls.locator('[data-ls-auto]').click();
  await expect(ls.locator('[data-ls-auto]')).toContainText('Lecture auto');
  // Fin de la démonstration (dernier coup) → « À toi de la jouer » → étape 2.
  for (let i = 0; i < 40 && await ls.locator('[data-ls-suiv]').count() && await ls.locator('[data-ls-suiv]').isEnabled(); i++) await ls.locator('[data-ls-suiv]').click();
  await expect(ls.locator('[data-msg]')).toContainText('Tu as vu toute la ligne');
  await ls.locator('[data-ls-atoi]').click();
  await expect(ls.locator('[data-ls-etapes2] .on')).toContainText('2 · À toi');
  await expect(ls).toContainText('Ta mission');
  // Retour : la page de l'ouverture dans Apprendre.
  await ls.locator('[data-close]').click();
  await expect(page).toHaveURL(/#\/repertoire/);
  await expect(page.locator('#page-repertoire')).toContainText('Gambit');
});

test('Corrige tes erreurs : exercices tirés de tes parties analysées, analyse des dernières parties, bon coup accepté', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  // Partie de Légal collée et déjà analysée : 4…g6 ? puis 5.h3 (cadeau manqué, Stockfish préférait 5.Cxe5).
  await page.evaluate(() => {
    const san = ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6', 'h3', 'Bxf3'];
    const g = { site: 'PGN collé', id: 'pgn-legal', url: null, local: false, date: '2026-12-12T10:00:00.000Z', speed: 'PGN', rated: false, color: 'w', white: 'Moi', black: 'Adv', result: '0-1', outcome: 'défaite', opening: '', san };
    const g2 = { ...g, id: 'pgn-courte', date: '2026-12-11T10:00:00.000Z', san: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'], result: '1-0' };
    localStorage.setItem('coach-echecs:parties-collees-v1', JSON.stringify([g, g2]));
    const evals = [[30, 'e2e4'], [30, 'e7e5'], [30, 'g1f3'], [40, 'd7d6'], [40, 'f1c4'], [40, 'g8f6'], [60, 'b1c3'], [60, 'g8f6'], [250, 'f3e5'], [20, 'g4f3'], [20, null]].map(([cp, best]) => ({ cp, best }));
    localStorage.setItem('coach-echecs:analyses-v1', JSON.stringify({ 'pgn-legal': { evals, at: Date.now() } }));
  });
  await page.reload();
  await engineReady(page);
  await page.click('[data-tuile="plus"]');
  await page.click('[data-pb-menu-item="erreurs"]');
  const vue = page.locator('[data-erreurs]');
  await expect(vue.locator('.er-compte')).toContainText('1cadeau manqué');
  await expect(vue.locator('[data-er-quota]')).toHaveCount(0); // formule Pro : sans limite
  // La 2e partie n'est pas analysée : bouton « Analyser mes 2 dernières parties », Stockfish la termine.
  await vue.locator('[data-er-analyser]').click();
  await expect(page.locator('[data-erreurs]')).toContainText('Tes 2 dernières parties sont analysées.', { timeout: 60000 });
  await page.locator('[data-erreurs] [data-er-go]').click();
  const ex = page.locator('[data-er-ex]');
  await expect(ex.locator('[data-er-ctx]')).toContainText('Contre Adv');
  await expect(ex.locator('[data-er-ctx]')).toContainText('Cadeau manqué');
  await expect(ex.locator('[data-status]')).toContainText('4…g6');
  await expect(ex.locator('[data-status]')).toContainText('tu as joué 5.h3');
  // Le coup de la partie est refusé, le coup de Stockfish réussit.
  await sq(page, 'h2').click();
  await sq(page, 'h3').click();
  await expect(ex.locator('[data-status]')).toContainText('C’est le coup de ta partie');
  await sq(page, 'f3').click();
  await sq(page, 'e5').click();
  await expect(ex.locator('[data-status]')).toContainText('Bien vu ! 5.Cxe5 !');
  await expect(ex.locator('.board-arrows line.arrow-best')).toHaveCount(1);
  const faites = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:erreurs-v1')).faites);
  expect(Object.keys(faites)).toEqual(['pgn-legal:8']);
});

test('Avant le drapeau : mat avant la chute du drapeau, drapeau tombé (Stockfish dit ce qu’il restait), écran de fin et record', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page, { prefs: { drCat: 'gagnantes', drTemps: 15 } });
  // Une seule position (mat en 1 : Th8#) : la série la reprend 5 fois.
  await page.route(/\/data\/drapeau\.json$/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ positions: [['test', '4k3/R7/8/8/8/8/8/4K2R w - - 0 1', 1]] }) }));
  await page.goto('./#/entrainement');
  await engineReady(page);
  await page.click('[data-tuile="rush"]');
  const carte = page.locator('[data-drapeau-carte]');
  await expect(carte).toBeVisible();
  await expect(carte.locator('[data-dr-cat="gagnantes"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(carte.locator('[data-dr-temps="15"]')).toHaveAttribute('aria-pressed', 'true');
  // Changer de choix ne redessine pas la page : l'écran ne bouge pas.
  await carte.scrollIntoViewIfNeeded();
  const y0 = await page.evaluate(() => scrollY);
  await carte.locator('[data-dr-cat="mats"]').click();
  await expect(carte.locator('[data-dr-cat="mats"]')).toHaveAttribute('aria-pressed', 'true');
  await carte.locator('[data-dr-temps="60"]').click();
  await expect(carte.locator('[data-dr-temps="60"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => scrollY)).toBe(y0);
  await carte.locator('[data-dr-cat="gagnantes"]').click();
  await carte.locator('[data-dr-temps="15"]').click();
  await carte.locator('[data-dr-go]').click();
  const jeu = page.locator('[data-drapeau]');
  await expect(jeu.locator('[data-dr-trait]')).toContainText('Mate le roi noir');
  await expect(jeu.locator('[data-dr-prof]')).toContainText('Stockfish voit un mat en 1');
  await sq(page, 'h1').click();
  await sq(page, 'h8').click();
  await expect(jeu.locator('[data-dr-prof]')).toContainText('Échec et mat !');
  await expect(jeu.locator('[data-dr-points] span.ok')).toHaveCount(1);
  // Position 2 : on ne joue pas, le drapeau tombe au bout de 15 s.
  await expect(jeu.locator('[data-dr-trait]')).toContainText('Position 2 / 5');
  await expect(jeu.locator('[data-dr-prof]')).toContainText('Drapeau tombé ! Il restait un mat en 1', { timeout: 30000 });
  await expect(jeu.locator('[data-dr-points] span.ko')).toHaveCount(1);
  await jeu.locator('[data-dr-stop]').click();
  const fin = page.locator('[data-dr-fin]');
  await expect(fin).toContainText('Série finie : 1 / 5');
  await expect(fin.locator('[data-dr-record]')).toContainText('Nouveau record');
  const d = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:drapeau-v1')));
  expect(d.best['gagnantes-15']).toBe(1);
  expect(d.rates).toEqual(['g-test']);
  await fin.locator('[data-dr-retour]').click();
  await expect(page.locator('[data-drapeau-carte]')).toBeVisible();
});

test('Routine : « Monde N sans faute » en tête après les 5 mondes, un monde par jour, puis plus rien', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  const hier = await page.evaluate(() => { const t = new Date(Date.now() - 864e5); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; });
  const mondes = (sansFaute) => page.evaluate((sf) => localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify({ actif: false, introVue: true, cours: {}, examens: { 1: true, 2: true, 3: true, 4: true, 5: true }, fini: true, sansFaute: sf })), sansFaute);
  await mondes({});
  await page.goto('./#/entrainement');
  const premier = page.locator('[data-routine] .routine-list > li').first();
  await expect(premier).toHaveAttribute('data-routine-item', 'monde');
  await expect(premier).toContainText('Monde 1 sans faute');
  // Le bloc ouvre 10 exercices sans aide.
  await page.goto('./#/regles/jour');
  const r = page.locator('#page-regles');
  await expect(r.locator('h1')).toContainText('Monde 1 sans faute');
  await expect(r).toContainText('Exercice 1 sur 10');
  // Monde 1 réussi hier : aujourd'hui, le monde 2.
  await mondes({ 1: hier });
  await page.goto('./#/entrainement');
  await expect(premier).toContainText('Monde 2 sans faute');
  // Les 5 réussis : le bloc disparaît.
  await mondes({ 1: hier, 2: hier, 3: hier, 4: hier, 5: hier });
  await page.reload();
  await expect(page.locator('[data-routine] .routine-list > li').first()).not.toHaveAttribute('data-routine-item', 'monde');
});
