// Page « Mes parties » : import simulé (formats réels Lichess NDJSON et Chess.com),
// analyse avec le vrai Stockfish, bilan, ouverture d'une partie sur l'échiquier.
import { test, expect } from '@playwright/test';
async function notation(page) { if (!(await page.locator('#notation-input').isVisible())) await page.click('#btn-outils'); }

// Écran d'analyse allégé : outils secondaires derrière « Outils ▾ ».
async function outils(page) { if ((await page.locator('#btn-outils').getAttribute('aria-expanded')) !== 'true') await page.click('#btn-outils'); }


const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

const lichessGames = [
  // Blancs, sortie du répertoire au 2e coup (2.Cf3 au lieu de 2.c4), gaffe ensuite.
  // Perdue au temps (pendules Lichess en centièmes de seconde, 3+0) : 35 s sur 4.Ff4.
  { id: 'aaaa1111', rated: true, variant: 'standard', speed: 'blitz', createdAt: 1760900000000, status: 'outoftime', winner: 'black',
    players: { white: { user: { name: 'LeugiMC' }, rating: 985 }, black: { user: { name: 'Adversaire1' }, rating: 1002 } },
    opening: { eco: 'D02', name: 'Queen\'s Pawn Game' }, moves: 'd4 d5 Nf3 Nf6 Bg5 Ne4 Bf4 Nc6 e3 e5 dxe5 Bb4+ c3 Bxc3+',
    clocks: [18000, 18000, 17800, 17700, 17000, 17500, 13500, 17300, 13300, 17000, 13000, 16800, 12800, 16500, 0], clock: { initial: 180, increment: 0 } },
  // Noirs, Caro-Kann, victoire.
  { id: 'bbbb2222', rated: true, variant: 'standard', speed: 'blitz', createdAt: 1760800000000, status: 'mate', winner: 'black',
    players: { white: { user: { name: 'Adversaire2' }, rating: 960 }, black: { user: { name: 'LeugiMC' }, rating: 980 } },
    opening: { eco: 'B12', name: 'Caro-Kann Defense' }, moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5' },
];

const chessComMonth = { games: [{
  url: 'https://www.chess.com/game/live/999', rules: 'chess', time_class: 'blitz', rated: true, end_time: 1760700000,
  white: { username: 'QG_Miguel', rating: 870, result: 'win' }, black: { username: 'Inconnu', rating: 850, result: 'resigned' },
  pgn: '[Event "Live Chess"]\n[White "QG_Miguel"]\n[Black "Inconnu"]\n[Result "1-0"]\n[ECO "D06"]\n\n1. d4 d5 2. c4 Bg4 3. Qb3 Nc6 4. cxd5 1-0',
}] };

async function setup(page, { token = 'lip_test' } = {}) {
  const calls = [];
  await page.route(/https:\/\/(explorer\.)?lichess\.org\/(?!api\/games)/, (r) => r.abort());
  await page.route('https://lichess.org/api/games/user/**', (r) => {
    calls.push({ url: r.request().url(), auth: r.request().headers().authorization });
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    return r.fulfill({ headers: { ...CORS, 'content-type': 'application/x-ndjson' }, body: lichessGames.map((g) => JSON.stringify(g)).join('\n') + '\n' });
  });
  await page.route('https://api.chess.com/pub/player/**', (r) => {
    const u = r.request().url();
    calls.push({ url: u });
    if (u.endsWith('/archives')) return r.fulfill({ headers: CORS, json: { archives: ['https://api.chess.com/pub/player/qg_miguel/games/2026/10'] } });
    return r.fulfill({ headers: CORS, json: chessComMonth });
  });
  await page.addInitScript(([t]) => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      localStorage.setItem('coach-echecs:pro', '{"pro":true}'); // tests fonctionnels en formule Pro (pro.spec.mjs : formule gratuite)
      localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false }));
      localStorage.setItem('coach-echecs:mes-parties', JSON.stringify({ lichess: 'LeugiMC', chesscom: 'QG_Miguel', max: 20, speed: 'blitz', precision: 150 }));
      if (t) localStorage.setItem('coach-echecs:jeton-lichess', t);
      sessionStorage.setItem('e2e-init', '1');
    }
  }, [token]);
  return calls;
}

// Charger les parties : bouton du formulaire (aucune partie) ou « ↻ » de la ligne compacte (parties déjà là).
async function charger(page) {
  await page.locator('[data-actualiser]:visible, [data-import]:visible').first().click();
}

// Avec des parties, le formulaire (Lichess, pseudos, PGN) est rangé derrière la roue de la ligne compacte.
async function ouvrirPanneau(page) {
  await page.locator('[data-games-roue]:visible, .games-form:not([hidden]) [data-import]:visible').first().waitFor();
  const roue = page.locator('[data-games-roue]');
  if (await roue.isVisible() && (await roue.getAttribute('aria-expanded')) !== 'true') await roue.click();
}

test('Mes parties : import Lichess + Chess.com, sorties du répertoire, analyse et bilan', async ({ page }) => {
  const calls = await setup(page);
  await page.goto('./#/parties');
  await page.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 });
  await charger(page);
  await expect(page.locator('[data-games-compact]')).toContainText('3 parties');
  // Le jeton Lichess est utilisé pour l'export.
  expect(calls.find((c) => c.url.includes('/api/games/user/LeugiMC')).auth).toBe('Bearer lip_test');
  await expect(page.locator('.game-card')).toHaveCount(3);
  // Sortie du répertoire détectée (2.Cf3 au lieu de 2.c4) et erreur adverse punie (2…Fg4 3.Db3).
  await expect(page.locator('.games-summary')).toContainText('2. Cf3 au lieu de c4');
  await expect(page.locator('.game-card').filter({ hasText: 'Inconnu' })).toContainText('punie');
  // « Ta théorie dans tes vraies parties » : compté sur les parties chargées (maquette TN9QLGSpvYYC6n5tnhT6KZ).
  await expect(page.locator('[data-theorie]')).toContainText('Ta théorie dans tes vraies parties', { ignoreCase: true });
  await expect(page.locator('[data-theorie-bout]')).toHaveText(/^\d+ \/ \d+$/);
  await expect(page.locator('[data-theorie]')).toContainText('erreur adverse punie');
  // Analyse de la première partie avec Stockfish.
  await page.locator('.game-card').filter({ hasText: 'Adversaire1' }).locator('[data-analyse]').click();
  await expect(page.locator('.analysis-card')).toContainText('Tes leçons de la partie', { timeout: 60000 });
  await expect(page.locator('.analysis-card')).toContainText('Revoir l’ouverture');
  await expect(page.locator('[data-revue-temps]')).toContainText('Tu as perdu au temps');
  await expect(page.locator('[data-revue-temps]')).toContainText('35,0 s');
  const t = page.locator('[data-temps]');
  await expect(t).toContainText('Perdue au temps');
  await expect(t).toContainText('35,0 s');
  // Voir la longue réflexion sur l'échiquier : position avant 4.Ff4, temps affiché, ouverture possible sur le Moteur.
  await t.locator('[data-temps-ply]').first().click();
  await expect(page.locator('[data-review-caption]')).toContainText('Tu as réfléchi 35,0 s ici');
  await expect(page.locator('[data-review-caption]')).toContainText('Avant 4. Ff4');
  await expect(page.locator('[data-temps-moteur]')).toBeVisible();
  await expect(page.locator('.eval-graph')).toBeVisible();
  await page.locator('.moves-annot .m').nth(4).click();
  await expect(page.locator('[data-revue-bulle]')).toContainText('3. Fg5');
  await expect(page.locator('[data-rv-compteur]')).toContainText('5 /');
  // Résultat mis en cache : la vue d’ensemble inclut la partie analysée.
  await expect(page.locator('.games-summary')).toContainText('Sur 1 partie analysée');
  // Ouvrir sur l'échiquier principal.
  page.once('dialog', (d) => d.accept());
  await page.locator('.game-card').filter({ hasText: 'Adversaire2' }).locator('[data-open]').click();
  await expect(page.locator('#page-moteur')).toBeVisible();
  const g = await page.evaluate(() => ({ n: window.__coach.state.game.ply, c: window.__coach.state.game.playerColor }));
  expect(g).toEqual({ n: 10, c: 'b' });
  // 1 clic depuis Mes parties : « Travailler mon erreur » ouvre la position ratée dans l'Entraînement.
  await page.goto('./#/parties');
  await page.locator('.game-card').filter({ hasText: 'Adversaire1' }).locator('[data-travailler]').click();
  await expect(page).toHaveURL(/#\/entrainement/);
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('sorti du répertoire');
  await page.click('#page-entrainement [data-quit]');
  // Entraînement : la sortie réelle (2.Cf3 au lieu de 2.c4) devient une position à corriger.
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="entrainer"]');
  const card = page.locator('[data-reelles]');
  await expect(card).toContainText(/sorties? de répertoire/);
  await expect(card).toContainText('contre Adversaire1');
  const first = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:progression-v1')).sorties
    .filter((x) => x.moves && !x.corrige).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]);
  await card.locator('[data-real]').click();
  const sq = (s) => page.locator(`#page-entrainement [data-sq="${s}"]`);
  await expect(page.locator('#page-entrainement [data-status]')).toContainText(first.kind === 'punition' ? 'punis' : 'sorti du répertoire');
  // Mauvais coup : refusé, bulle, la position repasse en fin de liste.
  const wrong = first.color === 'w' ? ['h2', 'h3'] : ['h7', 'h6'];
  await sq(wrong[0]).click(); await sq(wrong[1]).click();
  await expect(page.locator('#page-entrainement .board-bubble')).toBeVisible();
  await page.click('#page-entrainement [data-continue]');
  await sq(first.expected[0].slice(0, 2)).click(); await sq(first.expected[0].slice(2, 4)).click();
  await expect(page.locator('#page-entrainement [data-log]')).toContainText('position corrigée');
  await page.click('#page-entrainement [data-quit]');
  await expect(page.locator('.hub-result')).toContainText('Positions de mes parties : 1 corrigée');
  const left = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:progression-v1')).sorties.filter((x) => x.corrige).length);
  expect(left).toBe(1);
  // Apprendre : bilan de mes vraies parties par variante (sortie 2.Cf3 → variante à revoir).
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="gd"]');
  const mv = page.locator('[data-mes-variantes]');
  await expect(mv).toContainText('D’après mes');
  await expect(mv).toContainText('À revoir');
  await expect(page.locator('[data-bilan]').first()).toBeVisible();
  await page.click('[data-cordre="revoir"]');
  await expect(page.locator('.course-item').first().locator('.var-bilan')).toContainText('À revoir');
  // Mes parties dans cette variante → la leçon s'ouvre sur l'écart, comparaison théorie / ma partie.
  const det = page.locator('.course-item').first().locator('[data-mes-parties]');
  await det.locator('summary').click();
  await expect(det).toContainText('je quitte la leçon au coup 2.');
  await det.locator('[data-replay]').first().click();
  const cmp = page.locator('[data-cmp]');
  await expect(cmp).toContainText('Ta partie quitte la théorie au coup');
  await expect(cmp).toContainText('c’est toi qui en sors');
  await expect(cmp.locator('.m.ecart')).toHaveCount(1);
  await expect(page.locator('.cmp-ligne')).toContainText('c’est ici que ta partie quitte la théorie');
  await expect(page.locator('[data-name]')).toContainText('Ma partie');
  await cmp.locator('[data-cmp-vue="theorie"]').click();
  await expect(page.locator('[data-cmp-vue="theorie"]')).toHaveAttribute('aria-pressed', 'true');
});

test('Mes parties : erreur explicite si l’export Lichess est refusé', async ({ page }) => {
  await setup(page, { token: '' });
  await page.route('https://lichess.org/api/games/user/**', (r) => r.fulfill({ status: 404, headers: CORS, json: { error: 'Not found' } }));
  await page.goto('./#/parties');
  await charger(page);
  await expect(page.locator('.games-status')).toContainText('Se connecter avec Lichess');
  await expect(page.locator('[data-games-compact]')).toContainText('1 partie');
});

// ---------- Vraies API depuis le site publié (CI) ----------

test('@online import Chess.com réel (compte public)', async ({ page }) => {
  test.skip(!process.env.ONLINE, 'uniquement en ligne');
  await page.addInitScript(() => localStorage.setItem('coach-echecs:mes-parties', JSON.stringify({ lichess: '', chesscom: 'Hikaru', max: 10, speed: 'toutes', precision: 300 })));
  await page.goto('./#/parties');
  await charger(page);
  const statut = page.locator('.games-status');
  // Fin de l'import : la ligne compacte compte les parties, ou une erreur reste affichée.
  await expect(page.locator('[data-games-compact]', { hasText: /\b[1-9]\d* partie/ })
    .or(page.locator('.games-status', { hasText: /injoignable/ }))).toBeVisible({ timeout: 30000 });
  // Chess.com refuse les serveurs de GitHub depuis 2026-12-09 (« injoignable (réseau) ») alors que l'import marche
  // depuis un téléphone (vérifié par l'utilisateur) : dans ce cas seulement, le test est noté comme non joué.
  test.skip(/injoignable/.test(await statut.innerText()), 'Chess.com injoignable depuis les serveurs GitHub');
  expect(await page.locator('.game-card').count()).toBeGreaterThan(0);
});

test('@online import Lichess réel avec jeton', async ({ page }) => {
  test.skip(!process.env.ONLINE || !process.env.LICHESS_TOKEN, 'nécessite ONLINE et le secret LICHESS_TOKEN');
  await page.addInitScript((t) => {
    localStorage.setItem('coach-echecs:jeton-lichess', t);
    localStorage.setItem('coach-echecs:mes-parties', JSON.stringify({ lichess: 'DrNykterstein', chesscom: '', max: 10, speed: 'toutes', precision: 300 }));
  }, process.env.LICHESS_TOKEN);
  await page.goto('./#/parties');
  await charger(page);
  await expect(page.locator('[data-games-compact]')).toContainText(/\b[1-9]\d* partie/, { timeout: 30000 });
});

test('Mes parties : revenir sur Moteur pendant une analyse ne bloque pas le calcul', async ({ page }) => {
  await setup(page);
  await page.goto('./#/parties');
  await page.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 });
  await charger(page);
  await expect(page.locator('.game-card')).toHaveCount(3);
  // Analyse « précise » (longue) lancée, puis retour immédiat sur la page Moteur.
  await page.evaluate(() => { window.__coach.games.prefs.precision = 800; });
  await page.locator('.game-card').first().locator('[data-analyse]').click();
  await page.waitForTimeout(500);
  await page.evaluate(() => { location.hash = '#/moteur'; });
  await page.waitForFunction(() => {
    const s = window.__coach.state;
    return s.analysis.status === 'ready' && s.game.isCurrent(s.analysis.advice.token);
  }, null, { timeout: 30000 });
  await expect(page.locator('#optimal')).toContainText(/prof\. \d+/);
  // De retour sur Mes parties, l'analyse reprend et se termine.
  await page.click('.tabs a[data-page=parties]');
  await expect(page.locator('.analysis-card')).toContainText('Tes leçons de la partie', { timeout: 90000 });
});

test('Bilan de la partie de l’échiquier : analyse Stockfish et pistes sur la page Mes parties', async ({ page }) => {
  await page.route(/https:\/\/(lichess\.org|explorer\.lichess\.org)\//, (r) => r.abort());
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      localStorage.setItem('coach-echecs:pro', '{"pro":true}'); // tests fonctionnels en formule Pro (pro.spec.mjs : formule gratuite)
      localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false }));
      sessionStorage.setItem('e2e-init', '1');
    }
  });
  await page.goto('./#/moteur');
  await page.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 });
  for (const m of ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7']) {
    await notation(page); await page.fill('#notation-input', m);
    await page.press('#notation-input', 'Enter');
    await expect.poll(() => page.evaluate(() => window.__coach.state.game.moves.at(-1)?.san)).toBe(m);
  }
  await outils(page);
  await page.click('#btn-bilan');
  await expect(page.locator('#page-parties')).toBeVisible();
  const box = page.locator('#page-parties [data-analysis]');
  await expect(box).toContainText('Tes leçons de la partie', { timeout: 60000 });
  await expect(box).toContainText('Répertoire suivi');
  await expect(page.locator('#page-parties .game-card').first()).toContainText('Échiquier');
});

test('rapport détaillé : erreur expliquée avec la suite du moteur, bon coup, exercice', async ({ page }) => {
  await page.route(/https:\/\/(lichess\.org|explorer\.lichess\.org)\//, (r) => r.abort());
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      localStorage.setItem('coach-echecs:pro', '{"pro":true}'); // tests fonctionnels en formule Pro (pro.spec.mjs : formule gratuite)
      localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false }));
      sessionStorage.setItem('e2e-init', '1');
    }
  });
  await page.goto('./#/moteur');
  await page.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 });
  for (const m of ['f3', 'e5', 'g4', 'Qh4#']) {
    await notation(page); await page.fill('#notation-input', m);
    await page.press('#notation-input', 'Enter');
    await expect.poll(() => page.evaluate(() => window.__coach.state.game.moves.at(-1)?.san)).toBe(m);
  }
  await outils(page);
  await page.click('#btn-bilan');
  const rep = page.locator('#page-parties [data-report]');
  await expect(rep).toContainText('Rapport détaillé', { timeout: 60000 });
  await expect(rep).toContainText('Tu as perdu');
  await expect(rep).toContainText('2. g4');
  // Variantes approfondies : la réfutation est le mat.
  await expect(rep).toContainText('Ce qui pouvait suivre : 2… Dh4#', { timeout: 60000 });
  await expect(rep).toContainText('À retenir pour la prochaine partie');
  // Revue coup par coup : ma gaffe 2.g4, le bon coup, puis « Trouve le bon coup toi-même ».
  const revue = page.locator('#page-parties [data-revue]');
  await revue.locator('[data-rv="debut"]').click();
  await expect(revue.locator('[data-revue-bulle]')).toContainText('1. f3');
  await revue.locator('[data-rv="suiv"]').click();
  await expect(revue.locator('[data-revue-bulle]')).toContainText('Coup de ton adversaire');
  await revue.locator('[data-rv="faute"]').click();
  const bulle = revue.locator('[data-revue-bulle]');
  await expect(bulle).toContainText('2. g4');
  await expect(bulle).toContainText('Gaffe');
  await expect(bulle).toContainText('Ton adversaire pouvait faire échec et mat : Dh4#.');
  await expect(bulle).toContainText('Il fallait jouer');
  await bulle.locator('[data-rv="essai"]').click();
  await expect(bulle).toContainText('Trouve le meilleur coup pour les Blancs.');
  await expect(revue.locator('[data-review-board] .board-arrows line')).toHaveCount(0);
  await bulle.locator('[data-rv="solution"]').click();
  await expect(bulle).toContainText('Il fallait jouer');
  await rep.locator('[data-exo]').first().click();
  await expect(page.locator('#page-parties [data-review-caption]')).toContainText('Exercice');
  await expect(page.locator('#page-parties [data-review-board] .board-arrows line')).toHaveCount(0);
  // Mes points faibles : la gaffe 2.g4 compte comme une faute dans l’ouverture ; elle peut aller dans la routine.
  const fb = page.locator('#page-parties [data-faiblesses]');
  await expect(fb).toContainText('D’après 1 partie analysée');
  await expect(fb).toContainText('Fautes dans l’ouverture');
  await page.locator('[data-games-detail] > summary').click(); // détail replié sous « Ce qu’il faut retenir »
  await fb.locator('[data-faiblesses-routine]').click();
  await expect(page.locator('#page-parties [data-faiblesses]')).toContainText('C’est noté : ton plan du jour travaille maintenant les pièges d’ouverture');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:routine-v1')).profil.besoins)).toContain('pieges');
});

test('Mes parties : partie collée en PGN, déviation connue signalée, réfutation ouverte sur l’échiquier', async ({ page }) => {
  await setup(page);
  await page.goto('./#/parties');
  await expect(page.locator('.game-card').first()).toBeVisible({ timeout: 15000 });
  await ouvrirPanneau(page);
  await page.locator('.pgn-paste summary').click();
  await page.fill('[data-pgn]', '[Site "https://lichess.org/abcdEFGH"]\n[Date "2026.10.20"]\n[White "LeugiMC"]\n[Black "Adversaire9"]\n[Result "*"]\n\n1. d4 d5 2. c4 Bg4 3. cxd5 Qxd5 *');
  await page.click('[data-pgn-go]');
  const alert = page.locator('[data-pgn-alert]');
  await expect(alert).toContainText('Au coup 2… Fg4, l’adversaire a joué une déviation connue');
  await expect(page.locator('.game-card').first()).toContainText('Adversaire9');
  // La punition manquée devient une position de « Mes vraies erreurs ».
  const rec = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:progression-v1')).sorties.find((x) => x.gameId.startsWith('pgn-')));
  expect(rec).toMatchObject({ kind: 'punition', expected: ['d1b3'], opp: 'Adversaire9', url: 'https://lichess.org/abcdEFGH' });
  await alert.locator('[data-pgn-line]').click();
  await expect(page.locator('#page-moteur')).toBeVisible();
  const g = await page.evaluate(() => window.__coach.state.game.record.moves?.length ?? window.__coach.state.game.ply);
  expect(g).toBeGreaterThanOrEqual(5);
});

test('Mes parties : partie collée sans pseudo connu → l’appli demande la couleur, retient le nom, garde la partie', async ({ page }) => {
  await setup(page);
  await page.goto('./#/parties');
  await expect(page.locator('.game-card').first()).toBeVisible({ timeout: 15000 });
  await ouvrirPanneau(page);
  await page.locator('.pgn-paste summary').click();
  await page.fill('[data-pgn]', '[Date "2026.10.21"]\n[White "Joueur7"]\n[Black "Rival"]\n[Result "0-1"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 0-1');
  await page.click('[data-pgn-go]');
  // Pas de devinette d'après le premier coup : on demande.
  const q = page.locator('[data-pgn-question]');
  await expect(q).toContainText('Qui étais-tu dans cette partie ?');
  await expect(page.locator('[data-pgn-alert]')).toHaveCount(0);
  await q.locator('[data-pgn-camp="w"]').click();
  // Message selon les ouvertures choisies (pas un texte figé).
  await expect(page.locator('[data-pgn-alert]')).toContainText('Avec les Blancs, tes ouvertures sont : Gambit Dame');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:mes-parties')).noms)).toEqual(['Joueur7']);
  // Deuxième partie : le nom retenu suffit, les Noirs sont reconnus tout seuls.
  await page.fill('[data-pgn]', '[Date "2026.10.22"]\n[White "Rival"]\n[Black "Joueur7"]\n[Result "*"]\n\n1. f4 e5 *');
  await page.click('[data-pgn-go]');
  await expect(page.locator('[data-pgn-question]')).toHaveCount(0);
  await expect(page.locator('[data-pgn-alert]')).toContainText('Avec les Noirs');
  // Les parties collées restent après fermeture de l'appli.
  await page.reload();
  await expect(page.locator('.game-card', { hasText: 'Rival' })).toHaveCount(2, { timeout: 15000 });
});

test('Se connecter avec Lichess : aller-retour officiel, jeton gardé, pseudo rempli, déconnexion', async ({ page }) => {
  await setup(page, { token: '' });
  let revoque = false;
  await page.route(/https:\/\/lichess\.org\/oauth\?/, (r) => {
    const u = new URL(r.request().url());
    expect(u.searchParams.get('code_challenge_method')).toBe('S256');
    const back = `${u.searchParams.get('redirect_uri')}?code=c0de&state=${u.searchParams.get('state')}`;
    return r.fulfill({ status: 302, headers: { location: back } });
  });
  await page.route('https://lichess.org/api/token', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    if (r.request().method() === 'DELETE') { revoque = true; return r.fulfill({ status: 204, headers: CORS }); }
    expect(new URLSearchParams(r.request().postData()).get('code')).toBe('c0de');
    return r.fulfill({ headers: CORS, json: { access_token: 'lio_test', expires_in: 31536000 } });
  });
  await page.route('https://lichess.org/api/account', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    return r.fulfill({ headers: CORS, json: { username: 'LeugiMC' } });
  });
  await page.goto('./#/parties');
  await ouvrirPanneau(page);
  await page.click('[data-lichess-login]');
  await expect(page.locator('[data-lichess-auth]')).toContainText('Lichess connecté : LeugiMC', { timeout: 15000 });
  expect(page.url()).not.toContain('code=');
  expect(page.url()).toContain('#/parties');
  expect(await page.evaluate(() => localStorage.getItem('coach-echecs:jeton-lichess'))).toBe('lio_test');
  await expect(page.locator('[data-lichess-msg]')).toContainText('Connecté à Lichess');
  await page.click('[data-lichess-logout]');
  await expect(page.locator('[data-lichess-login]')).toBeVisible();
  expect(revoque).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('coach-echecs:jeton-lichess'))).toBeNull();
});

test('bilan : moment clé « avantage donné » avec l’évaluation, puis « Rejouer ce moment » dans l’Entraînement', async ({ page }) => {
  await page.route(/https:\/\/(lichess\.org|explorer\.lichess\.org)\//, (r) => r.abort());
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      localStorage.setItem('coach-echecs:pro', '{"pro":true}');
      localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false }));
      sessionStorage.setItem('e2e-init', '1');
    }
  });
  await page.goto('./#/moteur');
  await page.waitForFunction(() => window.__coach?.engine.state === 'ready', null, { timeout: 60000 });
  for (const m of ['e4', 'e5', 'Qh5', 'Nc6', 'Qxe5+', 'Nxe5']) {
    await notation(page); await page.fill('#notation-input', m);
    await page.press('#notation-input', 'Enter');
    await expect.poll(() => page.evaluate(() => window.__coach.state.game.moves.at(-1)?.san)).toBe(m);
  }
  await outils(page);
  await page.click('#btn-bilan');
  const box = page.locator('#page-parties [data-analysis]');
  const moment = box.locator('.moments li.moment-donne').first();
  await expect(moment).toContainText('Avantage donné', { timeout: 90000 });
  await expect(moment).toContainText('avantage décisif pour les Noirs');
  await expect(moment).toContainText('→ −');
  await moment.locator('[data-rejouer]').click();
  await expect(page.locator('#page-entrainement [data-status]')).toContainText('Moment clé de ta partie', { timeout: 15000 });
});
