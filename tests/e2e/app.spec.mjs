// Tests de bout en bout avec le vrai moteur Stockfish (WASM) dans le navigateur.
// Seule l'API Claude est simulée (interception réseau), pour ne rien dépenser.
import { test, expect } from '@playwright/test';
async function notation(page) { if (!(await page.locator('#notation-input').isVisible())) await page.click('#btn-outils'); }

// Écran d'analyse allégé : outils secondaires derrière « Outils ▾ ».
async function outils(page) { if ((await page.locator('#btn-outils').getAttribute('aria-expanded')) !== 'true') await page.click('#btn-outils'); }


const FAST = { budget: 'rapide', autoExplain: false, level: 'intermediaire', showOpponentArrow: true, apiUrl: '' };

async function setup(page, settings = {}, code = '') {
  // Pas d'appel réseau réel vers Lichess dans ces tests : réponses déterministes.
  await page.route(/https:\/\/(explorer\.)?lichess\.org\//, (r) => r.abort());
  await page.addInitScript(([s, c]) => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      localStorage.setItem('coach-echecs:apprendre-v1', JSON.stringify({ onglet: 'variantes' })); // ces tests lisent la liste des variantes
      localStorage.setItem('coach-echecs:pro', '{"pro":true}'); // tests fonctionnels en formule Pro (pro.spec.mjs : formule gratuite)
      localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify(s));
      if (c) localStorage.setItem('coach-echecs:code-acces', c);
      sessionStorage.setItem('e2e-init', '1');
    }
  }, [{ ...FAST, ...settings }, code]);
}

const snap = (page) => page.evaluate(() => {
  const s = window.__coach.state;
  return {
    fen: s.game.fen(), ply: s.game.ply, revision: s.game.revision, id: s.game.id, turn: s.game.turn(),
    moves: s.game.moves.map((m) => m.san), status: s.analysis.status,
    best: s.analysis.advice?.best?.lan, adviceFen: s.analysis.advice?.fen, depth: s.analysis.advice?.depth,
    coach: s.coach.status, engine: window.__coach.engine.state,
  };
});

// Attend un conseil calculé pour la position actuelle exacte.
async function waitAdvice(page) {
  await page.waitForFunction(() => {
    const s = window.__coach?.state;
    return s && s.analysis.status === 'ready' && s.analysis.advice && s.game.isCurrent(s.analysis.advice.token);
  }, null, { timeout: 120000 });
  return snap(page);
}

async function clickMove(page, from, to) {
  await page.locator(`[data-sq="${from}"]`).click();
  await page.locator(`[data-sq="${to}"]`).click();
}

async function typeMove(page, text) {
  await notation(page); await page.fill('#notation-input', text);
  await page.press('#notation-input', 'Enter');
}

async function newGame(page, { color = 'w', source = 'initial', text = '' } = {}) {
  if (source !== 'initial') await outils(page);
  await page.click(source === 'initial' ? '#btn-new' : '#btn-import');
  await page.check(`#form-new input[name=color][value=${color}]`);
  await page.check(`#form-new input[name=source][value=${source}]`);
  if (source === 'pgn') await page.fill('#new-pgn', text);
  if (source === 'fen') await page.fill('#new-fen', text);
  await page.click('#new-ok');
}


// L'Accueil n'affiche pas l'en-tête global (⚙) : on passe par le Moteur s'il le faut.
async function ouvrirReglages(page) {
  if (!(await page.locator('#btn-settings').isVisible())) await page.evaluate(() => { location.hash = '#/moteur'; });
  await page.click('#btn-settings');
  await page.evaluate(() => document.querySelectorAll('#dlg-settings details.set-bloc').forEach((d) => { d.open = true; })); // Réglages : 3 volets repliés
}

test('parcours complet @smoke : conseil → coup confirmé → réponse adverse réelle différente → rechargement', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await expect(page.locator('#engine-pill')).toHaveText(/^Prêt/u, { timeout: 60000 });
  let s = await waitAdvice(page);
  expect(s.ply).toBe(0);
  expect(s.depth).toBeGreaterThan(5);
  await expect(page.locator('#turn-banner')).toContainText('À toi de jouer');
  await expect(page.locator('#advice')).toContainText('Coup conseillé par le moteur');
  await expect(page.locator('.board-arrows line.arrow-best')).toHaveCount(1);
  // La recommandation n'est pas jouée tant qu'elle n'est pas confirmée.
  expect((await snap(page)).ply).toBe(0);
  const best = s.best;
  // Sur téléphone, le détail du conseil est replié : on joue avec « Je joue … » sous l'échiquier.
  await page.click((await page.locator('#btn-play-best').isVisible()) ? '#btn-play-best' : '[data-mini-jouer]');
  s = await snap(page);
  expect(s.ply).toBe(1);
  expect(s.moves.length).toBe(1);

  // Tour de l'adversaire : meilleure réponse calculée, puis saisie du coup réel.
  s = await waitAdvice(page);
  await expect(page.locator('#turn-banner')).toContainText('coup réellement joué');
  await expect(page.locator('#advice')).toContainText('Meilleure réponse adverse calculée');
  const engineReply = s.best;
  // On choisit volontairement un coup légal différent de la réponse calculée.
  const alt = await page.evaluate((avoid) => window.__coach.state.game.legalMoves().find((m) => m.lan !== avoid).lan, engineReply);
  await typeMove(page, alt);
  s = await snap(page);
  expect(s.ply).toBe(2);
  await expect(page.locator('#advice')).toContainText('L’adversaire a joué');
  s = await waitAdvice(page);
  expect(s.adviceFen).toBe(s.fen);
  expect(s.turn).toBe('w');

  // Rechargement : même partie, même position, nouveau calcul.
  const before = await snap(page);
  await page.reload();
  const after = await waitAdvice(page);
  expect(after.id).toBe(before.id);
  expect(after.fen).toBe(before.fen);
  expect(after.moves).toEqual(before.moves);
  expect(after.revision).toBe(before.revision);
  expect(after.adviceFen).toBe(after.fen);
  expect(best).toMatch(/^[a-h][1-8][a-h][1-8]/);
});

test('coup différent du conseil : on repart du vrai choix du joueur', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  const s = await waitAdvice(page);
  const other = s.best === 'g1f3' ? ['b1', 'c3'] : ['g1', 'f3'];
  await clickMove(page, ...other);
  await expect(page.locator('#advice')).toContainText('le moteur proposait');
  const s2 = await waitAdvice(page);
  expect(s2.moves[0]).toBe(other[0] === 'g1' ? 'Nf3' : 'Nc3');
  expect(s2.adviceFen).toBe(s2.fen);
});

test('glisser-déposer', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  await page.locator('[data-sq="d2"] .piece').dragTo(page.locator('[data-sq="d4"]'));
  expect((await snap(page)).moves).toEqual(['d4']);
});

test('promotion : choix explicite de la pièce', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  await newGame(page, { source: 'fen', text: '8/P6k/8/8/8/8/8/K7 w - - 0 1' });
  await waitAdvice(page);
  await clickMove(page, 'a7', 'a8');
  await expect(page.locator('.promo-box')).toBeVisible();
  expect((await snap(page)).ply).toBe(0);
  await page.click('.promo-choices button[data-p="n"]');
  expect((await snap(page)).moves).toEqual(['a8=N']);
  await expect(page.locator('#start-note')).toContainText('historique antérieur');
});

test('annulation : le coup disparaît, la révision augmente, nouveau calcul', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  await typeMove(page, 'e4');
  const a = await snap(page);
  await page.click('#btn-undo');
  const b = await waitAdvice(page);
  expect(b.ply).toBe(0);
  expect(b.revision).toBeGreaterThan(a.revision);
  expect(b.adviceFen).toBe(b.fen);
});

test('réponse d’analyse tardive ignorée après changement de position', async ({ page }) => {
  await setup(page, { budget: 'approfondi' });
  await page.goto('./#/moteur');
  await page.waitForFunction(() => window.__coach?.state.analysis.status === 'computing', null, { timeout: 60000 });
  // On joue pendant le calcul de 10 s : l'ancien résultat ne doit jamais s'afficher.
  await typeMove(page, 'e4');
  await page.evaluate(() => {
    window.__seen = [];
    const s = window.__coach.state;
    const iv = setInterval(() => {
      const a = s.analysis;
      if (a.advice) window.__seen.push({ adviceFen: a.advice.fen, fen: s.game.fen() });
    }, 50);
    window.__stopWatch = () => clearInterval(iv);
  });
  await typeMove(page, 'c5');
  await page.evaluate(() => window.__coach.state.settings.budget = 'rapide');
  await page.click('#btn-undo');
  await page.click('#btn-undo');
  await typeMove(page, 'd4');
  const s = await waitAdvice(page);
  const seen = await page.evaluate(() => { window.__stopWatch(); return window.__seen; });
  expect(seen.every((x) => x.adviceFen === x.fen)).toBe(true);
  expect(s.moves).toEqual(['d4']);
  expect(s.adviceFen).toBe(s.fen);
});

test('import PGN puis export PGN identique', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  const pgn = '[Event "Test"]\n[White "Moi"]\n[Black "Adv"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 *';
  await newGame(page, { source: 'pgn', text: pgn, color: 'b' });
  const s = await waitAdvice(page);
  expect(s.ply).toBe(8);
  await expect(page.locator('#turn-banner')).toContainText('Saisis le coup réellement joué');
  await outils(page);
  await page.click('#btn-export');
  const out = await page.inputValue('#export-pgn');
  expect(out).toContain('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6');
  await page.click('#dlg-export button[value=close]');
});

test('répétition : nulle réclamable signalée, la partie continue', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  for (const m of ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']) await typeMove(page, m);
  await waitAdvice(page);
  await expect(page.locator('#advice')).toContainText('Nulle réclamable');
  await expect(page.locator('#advice')).toContainText('triple répétition');
});

test('mat : fin de partie, plus aucun calcul', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  for (const m of ['e4', 'e5', 'Fc4', 'Cc6', 'Dh5', 'Cf6', 'Dxf7']) await typeMove(page, m);
  await expect(page.locator('#turn-banner')).toContainText('Partie terminée : 1-0');
  await expect(page.locator('#advice')).toContainText('Plus aucun calcul');
  expect((await snap(page)).status).toBe('over');
});

test('navigation dans l’historique sans modifier la partie', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  for (const m of ['e4', 'e5', 'Nf3']) await typeMove(page, m);
  await page.click('[data-nav=start]');
  await expect(page.locator('#view-banner')).toBeVisible();
  await expect(page.locator('#notation-input')).toBeDisabled();
  await page.click('#btn-live');
  expect((await snap(page)).ply).toBe(3);
});

test('panne du moteur affichée, aucun conseil fabriqué', async ({ page }) => {
  await setup(page);
  await page.route('**/engine/stockfish.wasm*', (r) => r.fulfill({ status: 404, body: '' }));
  await page.goto('./#/moteur');
  await expect(page.locator('#engine-pill')).toContainText('Analyse indisponible');
  await expect(page.locator('#advice')).toContainText('Moteur indisponible');
  await expect(page.locator('#advice')).not.toContainText('Coup conseillé');
  await expect(page.locator('.board-arrows line')).toHaveCount(0);
  // L'échiquier reste utilisable.
  await typeMove(page, 'e4');
  expect((await snap(page)).moves).toEqual(['e4']);
});

test('sans API Claude : explication gratuite calculée, Claude indiqué comme indisponible', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  await expect(page.locator('#coach-pill')).toHaveText('Claude : indisponible');
  await expect(page.locator('#coach')).toContainText('calculée · gratuite');
  await expect(page.locator('#advice')).toContainText('Coup conseillé');
});

test('Claude (API simulée) : explication affichée, coup non calculé signalé, réponse tardive ignorée', async ({ page }) => {
  let delay = 0;
  const bodies = [];
  await setup(page, { apiUrl: 'https://api.test' }, 'code-secret-test');
  await page.route('https://api.test/**', async (route) => {
    const req = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (req.headers().authorization !== 'Bearer code-secret-test') return route.fulfill({ status: 401, headers: cors, json: { error: 'x' } });
    if (req.url().endsWith('/v1/status')) return route.fulfill({ headers: cors, json: { ok: true, model: 'claude-test', usedToday: 0, dailyLimit: 100 } });
    const body = req.postDataJSON();
    bodies.push(body);
    if (delay) await new Promise((r) => setTimeout(r, delay));
    const best = body.engine.bestMove.fr;
    return route.fulfill({ headers: cors, json: { text: `**Pourquoi ce coup :** [${best}] est le coup calculé. Évitez [Rh8] et [Cxz9].`, model: 'claude-test', remainingToday: 99 } });
  });
  await page.goto('./#/moteur');
  await expect(page.locator('#coach-pill')).toHaveText('Claude : prêt');
  await expect(page.locator('#engine-pill')).toHaveText('Prêt · IA', { timeout: 60000 }); // un seul repère : « Prêt · IA » quand Claude répond
  await waitAdvice(page);
  await outils(page);
  await page.click('#btn-explain');
  await expect(page.locator('#coach .text')).toContainText('est le coup calculé');
  await expect(page.locator('#coach .mv.ok')).toHaveCount(1);
  await expect(page.locator('#coach')).toContainText('non vérifié');
  // Les données envoyées viennent du moteur et de l'état de partie.
  expect(bodies[0].engine.principalVariationSan.length).toBeGreaterThan(0);
  expect(bodies[0].fen).toBe((await snap(page)).fen);
  expect(JSON.stringify(bodies[0])).not.toContain('code-secret-test');

  // Réponse lente : on joue un coup avant qu'elle n'arrive ; elle doit être ignorée.
  delay = 2500;
  await outils(page);
  await page.click('#btn-explain');
  await expect(page.locator('#coach')).toContainText('Claude rédige');
  await page.click('#btn-play-best');
  await page.waitForTimeout(3500);
  await expect(page.locator('#coach')).not.toContainText('est le coup calculé');
});

test('téléphone @mobile : pas de défilement horizontal, saisie au toucher', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const box = await page.locator('#board').boundingBox();
  expect(box.width).toBeGreaterThan(300);
  await page.locator('[data-sq="e2"]').tap();
  await page.locator('[data-sq="e4"]').tap();
  expect((await snap(page)).moves).toEqual(['e4']);
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
});

test('téléphone @mobile : Moteur allégé (détail du conseil, statistiques et outils repliés)', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  // Conseil sur une ligne + barre d'avantage ; la carte détaillée et les statistiques sont repliées.
  await expect(page.locator('#advice-mini [data-mini-jouer]')).toBeVisible();
  await expect(page.locator('#eval-bar')).toBeVisible();
  await expect(page.locator('#eval-phrase')).not.toBeEmpty();
  await expect(page.locator('#advice')).toBeHidden();
  await expect(page.locator('#optimal')).toBeHidden();
  await expect(page.locator('#coach')).toBeHidden();
  await page.click('#btn-stats');
  await expect(page.locator('#optimal')).toBeVisible();
  const vp = page.locator('#advice [data-voir-plus]').first();
  await expect(vp).not.toHaveAttribute('open', '');
  await vp.locator('> summary').click();
  await expect(vp.locator('dl').first()).toBeVisible();
  await page.click('#btn-pourquoi');
  await expect(page.locator('#coach')).toBeVisible();
  await expect(page.locator('#btn-explain')).toBeHidden();
  await page.click('#btn-outils');
  await expect(page.locator('#btn-explain')).toBeVisible();
});

test('téléphone @mobile : jouer un coup ne fait pas défiler la page loin de l’échiquier', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  // Plusieurs coups pour que la liste des coups doive défiler.
  for (const [a, b] of [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6'], ['f1', 'b5'], ['a7', 'a6'], ['b5', 'a4'], ['g8', 'f6']]) {
    const before = await page.evaluate(() => window.scrollY);
    await page.locator(`[data-sq="${a}"]`).tap();
    await page.locator(`[data-sq="${b}"]`).tap();
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  }
  // « Je joue … » est sous l'échiquier : après le coup, l'échiquier revient à l'écran.
  await waitAdvice(page);
  await page.locator('[data-mini-jouer]').scrollIntoViewIfNeeded();
  await page.locator('[data-mini-jouer]').tap();
  await expect.poll(async () => (await page.locator('#turn-banner').boundingBox()).y, { timeout: 5000 }).toBeLessThan(200);
  await expect.poll(async () => (await page.locator('#turn-banner').boundingBox()).y).toBeGreaterThanOrEqual(0);
});

test('mode « Indice d’abord » : coup caché jusqu’à « Montrer le coup »', async ({ page }) => {
  await setup(page, { helpMode: 'indice' });
  await page.goto('./#/moteur');
  const s = await waitAdvice(page);
  const advice = page.locator('#advice');
  await expect(advice).toContainText('À toi de trouver le meilleur coup');
  await expect(page.locator('.board-arrows line')).toHaveCount(0);
  await expect(advice.locator('.candidates')).toHaveCount(0);
  await expect(page.locator('#optimal')).toContainText('Masqué');
  await expect(page.locator('#advice-mini')).toContainText('Mode indice');
  await page.click('#btn-hint1');
  await expect(advice).toContainText('Pièce à jouer');
  await expect(page.locator('.board-arrows line')).toHaveCount(0);
  await page.click('#btn-hint2');
  const from = s.best.slice(0, 2);
  await expect(page.locator(`[data-sq="${from}"]`)).toHaveClass(/hint/);
  await expect(page.locator('#coach')).toContainText('sans le coup', { timeout: 15000 });
  await expect(page.locator('#coach')).not.toContainText('Pourquoi ce coup');
  await page.click('#btn-hint3');
  await expect(advice).toContainText('Coup conseillé par le moteur');
  await expect(page.locator('.board-arrows line.arrow-best')).toHaveCount(1);
  // MultiPV 3 sur un budget court : Stockfish peut ne rendre que 2 lignes à temps (affichées telles quelles).
  await expect.poll(() => advice.locator('.cand-list li').count()).toBeGreaterThanOrEqual(2);
  expect(await advice.locator('.cand-list li').count()).toBeLessThanOrEqual(3);
  // Coup suivant : le masquage reprend à zéro.
  await page.click('#btn-play-best');
  await waitAdvice(page);
  await notation(page); await page.fill('#notation-input', (await page.evaluate(() => window.__coach.state.analysis.advice.best.lan)));
  await page.press('#notation-input', 'Enter');
  await waitAdvice(page);
  await expect(advice).toContainText('À toi de trouver le meilleur coup');
});

test('3 coups candidats (MultiPV) : rejoués, notation française, flèches discrètes, position passée', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  const cands = await page.evaluate(() => window.__coach.state.analysis.advice.candidates.map((c) => ({ san: c.san, lan: c.move.lan, gap: c.gap })));
  expect(cands).toHaveLength(3);
  expect(new Set(cands.map((c) => c.lan)).size).toBe(3);
  expect(cands[0].lan).toBe((await snap(page)).best);
  for (const c of cands.slice(1)) if (c.gap != null) expect(c.gap).toBeLessThanOrEqual(0.01);
  const items = page.locator('#advice .cand-list li');
  await expect(items).toHaveCount(3);
  await expect(page.locator('#advice .candidates summary')).toContainText('Comparer les 3 meilleurs coups');
  const fr = (san) => san.replace(/^N/, 'C').replace(/^B/, 'F').replace(/^R/, 'T').replace(/^Q/, 'D').replace(/^K/, 'R');
  for (let i = 0; i < 3; i++) await expect(items.nth(i).locator('.cand-move')).toHaveText(fr(cands[i].san));
  await expect(page.locator('.board-arrows line.arrow-best')).toHaveCount(1);
  await expect(page.locator('.board-arrows line.arrow-alt')).toHaveCount(2);
  // Coup joué : l'ancienne comparaison disparaît, la nouvelle concerne la nouvelle position.
  await typeMove(page, 'e4');
  await waitAdvice(page);
  const after = await page.evaluate(() => window.__coach.state.analysis.advice);
  expect(after.candidates.every((c) => c.move.color === 'b')).toBe(true);
  // Position passée : comparaison calculée aussi pour la position consultée.
  await page.click('[data-nav="start"]');
  await expect(page.locator('#advice .cand-list li')).toHaveCount(3, { timeout: 60000 });
});

test('brouillon : essayer des coups depuis une position passée sans modifier la partie', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  for (const m of ['e4', 'e5', 'Cf3', 'Cc6']) await typeMove(page, m);
  const avant = await waitAdvice(page);
  // Retour après 1…e5 puis coup différent sur l'échiquier : brouillon, partie intacte.
  await page.click('.board-nav [data-nav=prev]');
  await page.click('.board-nav [data-nav=prev]');
  await clickMove(page, 'f1', 'c4');
  const banner = page.locator('#view-banner');
  await expect(banner).toContainText('Brouillon');
  await expect(banner).toContainText('Fc4');
  await expect(page.locator('#advice')).toContainText('Meilleur coup selon Stockfish', { timeout: 30000 });
  await expect(page.locator('.board-arrows line.arrow-best')).toHaveCount(1);
  // On répond pour les Noirs aussi : le brouillon joue les deux camps.
  await clickMove(page, 'g8', 'f6');
  await expect(banner).toContainText('Cf6');
  let s = await snap(page);
  expect(s.moves).toEqual(avant.moves);
  expect(s.revision).toBe(avant.revision);
  // « Annuler » retire le dernier coup du brouillon, pas un coup de la partie.
  await page.click('#btn-undo');
  await expect(banner).not.toContainText('Cf6');
  expect((await snap(page)).moves).toEqual(avant.moves);
  // Le bouton « Essayer » joue le coup de Stockfish dans le brouillon.
  await expect(page.locator('#btn-brouillon-best')).toBeVisible({ timeout: 30000 });
  await page.click('#btn-brouillon-best');
  await expect(page.locator('#view-text [data-vply]')).toHaveCount(2);
  // Quitter : retour à la position de départ du brouillon, puis à la partie.
  await page.click('#btn-quitter-brouillon');
  await expect(banner).not.toContainText('Brouillon');
  await expect(page.locator('#advice')).toContainText('Position consultée');
  await page.click('#btn-live');
  s = await waitAdvice(page);
  expect(s.moves).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
  // Depuis la position actuelle, le bouton « 🧪 Brouillon » ouvre un brouillon sans jouer de coup.
  await outils(page);
  await page.click('#btn-brouillon');
  await clickMove(page, 'f1', 'b5');
  await expect(banner).toContainText('Fb5');
  expect((await snap(page)).ply).toBe(4);
  await page.reload();
  expect((await snap(page)).moves).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
});

test('position passée : meilleur coup Stockfish calculé pour la position consultée', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  await notation(page);
  for (const m of ['e4', 'e5', 'Cf3', 'Cc6', 'Fc4']) await page.fill('#notation-input', m).then(() => page.press('#notation-input', 'Enter'));
  await waitAdvice(page);
  // On remonte deux demi-coups : position après 2.Cf3, trait aux Noirs (l'adversaire).
  await page.click('.board-nav [data-nav=prev]');
  await page.click('.board-nav [data-nav=prev]');
  const advice = page.locator('#advice');
  await expect(advice).toContainText('Position consultée');
  await expect(advice).toContainText('Meilleur coup selon Stockfish', { timeout: 30000 });
  await expect(advice).toContainText('Coup réellement joué');
  await expect(page.locator('.board-arrows line.arrow-reply')).toHaveCount(1);
  await expect(page.locator('#optimal')).toContainText(/prof\. \d+/);
  // Un demi-coup de plus en arrière : trait aux Blancs (nous), flèche verte.
  await page.click('.board-nav [data-nav=prev]');
  await expect(advice).toContainText('Meilleur coup selon Stockfish', { timeout: 30000 });
  await expect(page.locator('.board-arrows line.arrow-best')).toHaveCount(1);
  // Retour à la position actuelle : le conseil de la partie réelle revient.
  await page.click('.board-nav [data-nav=end]');
  await expect(advice).not.toContainText('Position consultée');
  await expect(advice).toContainText(/Coup conseillé|Meilleure réponse adverse/, { timeout: 30000 });
});

test('partie importée : noms et classements des joueurs affichés au-dessus de l’échiquier', async ({ page }) => {
  await page.goto('./#/moteur'); // nouveau visiteur : accueil, puis le Moteur par l'onglet
  await page.evaluate(() => { location.hash = '#/moteur'; });
  const pgn = '[Event "Tata Steel"]\n[Site "https://lichess.org/abcdefgh"]\n[Date "2019.01.20"]\n[White "Carlsen, Magnus"]\n[Black "Giri, Anish"]\n[WhiteElo "2835"]\n[BlackElo "2783"]\n[Result "1/2-1/2"]\n\n1. d4 d5 2. c4 c6 1/2-1/2';
  await newGame(page, { source: 'pgn', text: pgn });
  const info = page.locator('#game-info');
  await expect(info).toContainText('Carlsen, Magnus (2835)');
  await expect(info).toContainText('Giri, Anish (2783)');
  await expect(info).toContainText('Tata Steel · 2019 · 1/2-1/2');
  await expect(info.locator('a')).toHaveAttribute('href', 'https://lichess.org/abcdefgh');
  await newGame(page);
  await expect(info).toBeHidden();
});

test('apparence : Forêt + échiquier en verre par défaut, anciens réglages migrés, choix du thème et de l’échiquier, aperçu annulable', async ({ page }) => {
  await page.goto('./#/moteur');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'foret');
  await expect(root).toHaveAttribute('data-board', 'verre');
  const sq = () => page.evaluate(() => getComputedStyle(document.querySelector('#board .sq.light')).backgroundColor);
  await expect(page.locator('#board .piece[data-key="wK"]')).toHaveCSS('background-image', /verre\/wK\.webp/);
  // Réglages d'avant la refonte (Nuit néon enregistré) : passage unique au nouveau thème.
  await page.evaluate(() => localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ theme: 'neon', board: 'noyer' })));
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'foret');
  await expect(root).toHaveAttribute('data-board', 'verre');
  // Aperçu puis fermeture sans enregistrer : retour à l'apparence précédente.
  await ouvrirReglages(page);
  await page.selectOption('#set-board', 'noyer');
  await expect(root).toHaveAttribute('data-board', 'noyer');
  await page.click('#form-settings button[value=cancel]');
  await expect(root).toHaveAttribute('data-board', 'verre');
  // Enregistré : conservé après rechargement, sans flash (appliqué dès le <head>).
  await ouvrirReglages(page);
  await page.selectOption('#set-theme', 'clair');
  await page.selectOption('#set-board', 'marbre');
  await page.click('#form-settings button[value=ok]');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(root).toHaveAttribute('data-board', 'marbre');
  expect(await sq()).toBe('rgb(236, 233, 228)');
  // Mode sombre « vert nuit » : choisi, il reste choisi.
  await ouvrirReglages(page);
  await page.selectOption('#set-theme', 'nuit');
  await page.selectOption('#set-board', 'auto');
  await page.click('#form-settings button[value=ok]');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'nuit');
  await expect(root).toHaveAttribute('data-board', 'verre');
});

test('mes données : copier dans le navigateur puis coller dans l’appli installée (iPhone)', async ({ page, browser }) => {
  await page.goto('./#/moteur');
  await page.evaluate(() => {
    localStorage.setItem('coach-echecs:progression-v1', JSON.stringify({ lignes: { 'gd-orthodoxe': { ok: 3, ko: 0 } }, drills: {}, jours: ['2026-11-20'], sorties: [], cours: {} }));
    localStorage.setItem('coach-echecs:jeton-lichess', 'lip_secret');
  });
  await ouvrirReglages(page);
  // Presse-papiers refusé : le texte s'affiche pour une copie à la main.
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('refus')), readText: () => Promise.reject(new Error('refus')) } }); });
  await page.click('#data-copy');
  await expect(page.locator('#data-paste-box')).toBeVisible();
  const texte = await page.inputValue('#data-paste-text');
  expect(texte).toContain('gd-orthodoxe');
  expect(texte).not.toContain('lip_secret');
  // « Appli installée » : mémoire vierge, collage à la main.
  const other = await (await browser.newContext()).newPage();
  await other.goto(page.url());
  await ouvrirReglages(other);
  await other.click('#data-paste');
  await other.fill('#data-paste-text', 'pas une sauvegarde');
  await other.click('#data-paste-ok');
  await expect(other.locator('#data-msg')).toContainText('illisibles');
  await other.fill('#data-paste-text', texte);
  other.once('dialog', (d) => d.accept());
  await other.click('#data-paste-ok');
  await expect.poll(() => other.evaluate(() => localStorage.getItem('coach-echecs:progression-v1'))).toContain('gd-orthodoxe');
  await other.context().close();
});

test('mes données : export (sans secrets) puis import sur un autre appareil', async ({ page, browser }) => {
  await page.goto('./#/moteur');
  await page.evaluate(() => {
    localStorage.setItem('coach-echecs:progression-v1', JSON.stringify({ lignes: { 'gd-orthodoxe': { ok: 2, ko: 0 } }, drills: {}, jours: ['2026-10-22'], sorties: [], cours: {} }));
    localStorage.setItem('coach-echecs:jeton-lichess', 'lip_secret');
  });
  await ouvrirReglages(page);
  const dl = page.waitForEvent('download');
  await page.click('#data-export');
  const file = await (await dl).path();
  const { readFileSync } = await import('node:fs');
  const dump = JSON.parse(readFileSync(file, 'utf8'));
  expect(dump.data['coach-echecs:progression-v1']).toContain('gd-orthodoxe');
  expect(dump.data['coach-echecs:jeton-lichess']).toBeUndefined();
  // « Autre appareil » : nouveau contexte vierge.
  const other = await (await browser.newContext()).newPage();
  await other.goto(page.url());
  await ouvrirReglages(other);
  other.once('dialog', (d) => d.accept());
  await other.setInputFiles('#data-import', file);
  await other.waitForLoadState('load');
  await expect.poll(() => other.evaluate(() => localStorage.getItem('coach-echecs:progression-v1'))).toContain('gd-orthodoxe');
  expect(await other.evaluate(() => localStorage.getItem('coach-echecs:jeton-lichess'))).toBeNull();
  await other.context().close();
});

test('réglages : visites par page indisponibles sans serveur (site local)', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await ouvrirReglages(page);
  await page.locator('#form-settings details summary', { hasText: 'Avancé' }).click();
  await page.locator('#outils-proprio summary').click();
  await page.click('#btn-vues');
  await expect(page.locator('#vues-resultat')).toContainText('Serveur non configuré');
});

test('réglages : empreinte d’un nouveau code Pro, sans enregistrer le code', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await ouvrirReglages(page);
  await page.locator('#form-settings details summary', { hasText: 'Avancé' }).click();
  await page.locator('#outils-proprio summary').click();
  await page.fill('#empreinte-code', 'court');
  await page.click('#btn-empreinte');
  await expect(page.locator('#empreinte-resultat')).toContainText('au moins 8');
  await page.fill('#empreinte-code', 'exemple-de-code');
  await page.press('#empreinte-code', 'Enter');
  const attendu = await page.evaluate(async () => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('exemple-de-code')))].map((b) => b.toString(16).padStart(2, '0')).join(''));
  await expect(page.locator('#empreinte-resultat')).toHaveText(attendu);
  await expect(page.locator('#empreinte-code')).toHaveValue('');
  await expect(page.locator('#dlg-settings')).toBeVisible();
  const tout = await page.evaluate(() => Object.keys(localStorage).map((k) => localStorage.getItem(k)).join('|'));
  expect(tout).not.toContain('exemple-de-code');
});

test('serveur en ligne sans Claude activé (503) : pas de badge « erreur », explication gratuite', async ({ page }) => {
  await setup(page, { apiUrl: 'https://api.test' }, 'un-code-quelconque');
  await page.route('https://api.test/**', (route) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    return route.fulfill({ status: 503, headers: cors, json: { error: 'Serveur mal configuré : code d’accès absent.' } });
  });
  await page.goto('./#/moteur');
  await waitAdvice(page);
  await expect(page.locator('#coach-pill')).toHaveClass(/hidden/);
  await expect(page.locator('#coach-pill')).not.toHaveText('Claude : erreur');
  await expect(page.locator('#coach')).toContainText('calculée · gratuite');
});

test('réglages simplifiés : l’essentiel en haut, le technique replié dans « Avancé »', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await ouvrirReglages(page);
  for (const id of ['#set-langue', '#set-ouvertures-btn', '#set-level', '#set-help', '#connect-lichess', '#set-theme', '#data-export']) await expect(page.locator(id)).toBeVisible();
  for (const id of ['#set-budget', '#set-code', '#set-lichess', '#set-youtube', '#set-auto', '#set-api']) await expect(page.locator(id)).toBeHidden();
  await page.locator('#set-avance > summary').click();
  for (const id of ['#set-budget', '#set-code', '#set-lichess', '#set-youtube']) await expect(page.locator(id)).toBeVisible();
});

test('téléphone : Apprendre montre la liste, une variante s’ouvre en plein écran d’un toucher ; réglage des sons', async ({ page }) => {
  await setup(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/repertoire/o');
  const row = page.locator('tr[data-id="gd-orthodoxe"]');
  await expect(row.locator('[data-choisir]')).toBeVisible();
  await expect(row.locator('[data-entrainer]')).toBeHidden();
  await row.locator('[data-choisir]').click();
  await expect(row.locator('[data-entrainer]')).toBeVisible();
  await expect(row.locator('[data-panneau="plan"]')).toBeVisible();
  await expect(row.locator('[data-rf-plateau] .sq')).toHaveCount(64);
  await expect(page.locator('tr[data-id="gd-echange"]')).toBeHidden(); // plein écran : les autres variantes cachées
  await row.locator('[data-onglet-btn="chiffres"]').click();
  await expect(row.locator('[data-panneau="plan"]')).toBeHidden();
  await expect(row.locator('[data-label="Statistiques"]')).toBeVisible();
  await row.locator('[data-retour]').click();
  await expect(row.locator('[data-entrainer]')).toBeHidden();
  await expect(page.locator('tr[data-id="gd-echange"]')).toBeVisible();
  // Sons : activés par défaut, désactivables.
  await ouvrirReglages(page);
  await expect(page.locator('#set-sons')).toBeChecked();
  await page.uncheck('#set-sons');
  await page.click('#form-settings button[value=ok]');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:reglages:v1')).sons)).toBe(false);
});

test('Moteur : meilleur coup provisoire fléché pendant le calcul, avant le résultat final', async ({ page }) => {
  await setup(page, { budget: 'approfondi' });
  await page.goto('./#/moteur');
  const t0 = Date.now();
  await expect(page.locator('#live-text')).toContainText('meilleur coup provisoire', { timeout: 8000 });
  await expect(page.locator('.board-arrows line').first()).toBeAttached();
  expect(Date.now() - t0).toBeLessThan(9000); // bien avant la fin du calcul de 10 s
  expect(await page.evaluate(() => window.__coach.state.analysis.status)).toBe('computing');
});

test('ouverture reconnue en direct : nom, suivi de la position affichée, sortie des lignes connues', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await waitAdvice(page);
  for (const m of ['d4', 'd5', 'c4', 'e6']) await typeMove(page, m);
  await expect(page.locator('#opening-line')).toContainText('Gambit Dame refusé');
  await expect(page.locator('#opening-line')).toContainText('(D3');
  // Retour en arrière : la ligne suit la position affichée.
  await page.locator('[data-nav=start]').click();
  await expect(page.locator('#opening-line')).toBeEmpty();
  await page.locator('[data-nav=end]').click();
  await expect(page.locator('#opening-line')).toContainText('Gambit Dame refusé');
  // Coup hors théorie : signalé sans jugement.
  await typeMove(page, 'h4');
  await expect(page.locator('#opening-line')).toContainText('Hors des lignes connues depuis 3.h4');
});
