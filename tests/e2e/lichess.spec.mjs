// Pages « Moteur » (panneau Coup optimal) et « Répertoire ».
// Les API Lichess sont simulées par un faux serveur qui calcule les coups légaux avec chess.js,
// sauf les tests @online qui interrogent le vrai Lichess (lancés en CI sur le site publié).
import { test, expect } from '@playwright/test';
import { Chess } from '../../site/vendor/chess.js';
async function notation(page) { if (!(await page.locator('#notation-input').isVisible())) await page.click('#btn-outils'); }

// Écran d'analyse allégé : outils secondaires derrière « Outils ▾ ».
async function outils(page) { if ((await page.locator('#btn-outils').getAttribute('aria-expanded')) !== 'true') await page.click('#btn-outils'); }


const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

function positionFrom(url) {
  const u = new URL(url);
  const c = new Chess(u.searchParams.get('fen') || START);
  for (const m of (u.searchParams.get('play') || '').split(',').filter(Boolean)) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  return c;
}

// Faux Lichess : 3 premiers coups légaux, le 2e a le meilleur % sur un gros échantillon,
// le 3e a 100 % sur 5 parties (doit être écarté par le seuil).
async function mockLichess(page, { explorerCalls = [], cloud = 'ok', explorerStatus = 200 } = {}) {
  await page.route('https://lichess.org/api/cloud-eval**', (r) => {
    if (cloud === 'absent') return r.fulfill({ status: 404, headers: CORS, json: { error: 'Not found' } });
    const c = positionFrom(r.request().url());
    const mv = c.moves({ verbose: true })[0];
    return r.fulfill({ headers: CORS, json: { fen: c.fen(), knodes: 54321, depth: 37, pvs: [{ moves: mv ? mv.lan : '', cp: 31 }] } });
  });
  await page.route('https://explorer.lichess.org/**', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    explorerCalls.push({ url: r.request().url(), auth: r.request().headers().authorization });
    if (explorerStatus !== 200) return r.fulfill({ status: explorerStatus, headers: CORS, json: {} });
    const c = positionFrom(r.request().url());
    const legal = c.moves({ verbose: true }).slice(0, 3);
    const counts = [[400, 50, 550], [700, 50, 250], [5, 0, 0]];
    const moves = legal.map((m, i) => {
      const [w, d, b] = c.turn() === 'w' ? counts[i] : [counts[i][2], counts[i][1], counts[i][0]];
      return { uci: m.lan, san: m.san, white: w, draws: d, black: b, averageRating: 1100 };
    });
    const tot = moves.reduce((a, m) => [a[0] + m.white, a[1] + m.draws, a[2] + m.black], [0, 0, 0]);
    return r.fulfill({ headers: CORS, json: { white: tot[0], draws: tot[1], black: tot[2], moves, opening: { eco: 'X00', name: 'Ouverture de test' } } });
  });
}

async function setup(page, { token = 'lip_test', settings = {} } = {}) {
  await page.addInitScript(([t, s]) => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      localStorage.setItem('coach-echecs:apprendre-v1', JSON.stringify({ onglet: 'variantes' })); // ces tests lisent la liste des variantes
      localStorage.setItem('coach-echecs:pro', '{"pro":true}'); // tests fonctionnels en formule Pro (pro.spec.mjs : formule gratuite)
      localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false, ...s }));
      if (t) localStorage.setItem('coach-echecs:jeton-lichess', t);
      sessionStorage.setItem('e2e-init', '1');
    }
  }, [token, settings]);
}

const waitEngine = (page) => page.waitForFunction(() => {
  const s = window.__coach?.state;
  return s && s.analysis.status === 'ready' && s.game.isCurrent(s.analysis.advice.token);
}, null, { timeout: 60000 });

test('Coup optimal : Stockfish local, Cloud Eval et meilleur % de victoire avec seuil', async ({ page }) => {
  const calls = [];
  await mockLichess(page, { explorerCalls: calls });
  await setup(page);
  await page.goto('./#/moteur');
  await waitEngine(page);
  const panel = page.locator('#optimal');
  await expect(panel).toContainText('Meilleur coup — Stockfish');
  await expect(panel).toContainText('prof. 37');
  await expect(panel).toContainText('% de victoires blanches');
  const best = await page.evaluate(() => window.__coach.optimal.explorer.best);
  const legal = new Chess(START).moves({ verbose: true }).slice(0, 3);
  expect(best.uci).toBe(legal[1].lan); // 70 % sur 1000 parties, pas le 100 % sur 5 parties
  await expect(panel.locator('tr.small-sample')).toHaveCount(1);
  await expect(page.locator('.board-arrows line.arrow-stat')).toHaveCount(1);
  // Base des maîtres : coup le plus joué (le mock donne 1000 parties au 2e coup sur 1505).
  await expect(panel.locator('.mv-master')).toBeVisible();
  await expect(panel).toContainText('des parties');
  expect(calls.some((c) => c.url.startsWith('https://explorer.lichess.org/masters') && !c.url.includes('ratings='))).toBe(true);
  // Filtre par défaut : blitz, < 1000 et 1000–1199 ; jeton envoyé en Bearer.
  const lc = calls.find((c) => c.url.startsWith('https://explorer.lichess.org/lichess'));
  expect(lc.url).toContain('speeds=blitz');
  expect(lc.url).toContain('ratings=0%2C1000');
  expect(lc.auth).toBe('Bearer lip_test');
  // Changer de préréglage relance la requête avec le nouveau filtre.
  await panel.locator('summary').click();
  await panel.locator('[data-f=preset]').selectOption('fort');
  await expect.poll(() => calls.some((c) => c.url.includes('ratings=2200%2C2500'))).toBe(true);
  // Après un coup, les statistiques suivent la nouvelle position (play=...).
  await notation(page); await page.fill('#notation-input', 'd4');
  await page.press('#notation-input', 'Enter');
  await expect.poll(() => calls.some((c) => c.url.includes('play=d2d4'))).toBe(true);
});

test('Coup optimal : position absente du cache, explorateur sans jeton, erreur explicite', async ({ page }) => {
  await mockLichess(page, { cloud: 'absent', explorerStatus: 401 });
  await setup(page, { token: '' });
  await page.goto('./#/moteur');
  await waitEngine(page);
  const panel = page.locator('#optimal');
  await expect(panel.locator('[data-lichess-connect]')).toContainText('Se connecter avec Lichess');
  // Avec un jeton refusé : message d'erreur, aucune statistique inventée.
  await page.evaluate(() => { localStorage.setItem('coach-echecs:jeton-lichess', 'mauvais'); window.__coach.optimal.update(window.__coach.state.game); });
  await expect(panel).toContainText('Jeton Lichess refusé');
  await expect(panel.locator('table')).toHaveCount(0);
});

test('navigation entre les pages @smoke : la partie et l’analyse sont conservées', async ({ page }) => {
  await mockLichess(page);
  await setup(page);
  await page.goto('./#/moteur');
  await waitEngine(page);
  await notation(page); await page.fill('#notation-input', 'e4');
  await page.press('#notation-input', 'Enter');
  await page.click('.tabs a[data-page=repertoire]');
  await expect(page.locator('#page-repertoire')).toBeVisible();
  await expect(page.locator('#page-moteur')).toBeHidden();
  await page.evaluate(() => { location.hash = '#/moteur'; });
  const moves = await page.evaluate(() => window.__coach.state.game.moves.map((m) => m.san));
  expect(moves).toEqual(['e4']);
});

test('Répertoire : liste + fiche, filtres rapides, vérification Stockfish, stats niveau + maîtres', async ({ page }) => {
  const calls = [];
  await mockLichess(page, { explorerCalls: calls });
  await setup(page);
  await page.goto('./#/repertoire/o');
  const rows = page.locator('.rep-table tbody tr[data-id]');
  await expect(rows.first()).toBeVisible();
  await expect(page.locator('tr.choisie td.rep-fiche')).toBeVisible(); // ordinateur : la 1re fiche affichée à droite
  const nGd = await rows.count();
  expect(nGd).toBeGreaterThan(25);
  await expect(page.locator('.rep-table tbody')).toContainText('D67');
  await expect(page.locator('.badge.ok').first()).toContainText('Stockfish');
  await expect(page.locator('.badge.err')).toHaveCount(0);
  // Colonnes dynamiques remplies depuis le (faux) Lichess : mon niveau ET base des maîtres.
  const stats = rows.first().locator('[data-label="Statistiques"]');
  await expect(stats).toContainText('Mon niveau');
  await expect(stats).toContainText('Maîtres');
  await expect(stats.locator('.stat-line:not(.stat-elite)')).toHaveCount(2);
  expect(calls.some((c) => c.url.startsWith('https://explorer.lichess.org/masters'))).toBe(true);
  await expect(rows.first().locator('[data-label="Évaluation"]')).toContainText('Cloud Eval');
  await page.goto('./#/repertoire/o/ck');
  await expect(page.locator('.rep-table tbody')).toContainText('B17');
  await page.locator('[data-rep-plus] summary').click();
  await page.click('[data-badge-chip=loufoque]');
  const badges = await page.locator('.rep-table tbody .badge.b-loufoque').count();
  expect(badges).toBe(await rows.count());
  await page.click('[data-badge-chip=""]');
  await page.fill('[data-q]', 'Karpov');
  await expect(rows.first()).toBeVisible();
  await expect.poll(() => rows.count()).toBeLessThan(5);
  await expect(page.locator('tr[data-id="ck-karpov"]')).toBeVisible();
});

test('Répertoire : recherche par coup (français ou anglais) et par code ECO', async ({ page }) => {
  await mockLichess(page);
  await setup(page);
  await page.goto('./#/repertoire/o');
  const rows = page.locator('.rep-table tbody tr[data-id]');
  await expect(rows.first()).toBeVisible();
  await page.goto('./#/repertoire/o/ck');
  const shown = page.locator('#page-repertoire .rep-head p.small.muted').first();
  const total = await rows.count();
  // On attend que le filtre soit appliqué (compteur mis à jour), pas seulement des lignes visibles.
  await page.fill('[data-q]', '3...Fg4');
  await expect(shown).not.toContainText(`${total} variantes`);
  const fr = await rows.count();
  expect(fr).toBeGreaterThan(0);
  const ids = await rows.evaluateAll((rs) => rs.map((r) => r.dataset.id));
  await page.fill('[data-q]', '3...Bg4');
  await expect.poll(() => rows.evaluateAll((rs) => rs.map((r) => r.dataset.id))).toEqual(ids);
  // « 3…Fg4 » ne correspond pas à « 13…Fg4 » : chaque fiche trouvée a bien …Fg4 au 3e coup noir.
  for (const id of ids) {
    const san = await page.evaluate((x) => window.__coach.repertoire.data.entries.find((e) => e.id === x), id);
    expect([san.san, san.punition?.san, san.piege?.san].some((l) => l && l[5] === 'Bg4')).toBe(true);
  }
  await page.fill('[data-q]', 'B12');
  await expect.poll(() => rows.locator('.badge.eco').allTextContents()).toContain('B12');
  await page.fill('[data-q]', 'zzzz');
  await expect(rows).toHaveCount(0);
});

test('Répertoire : arbre Lichess navigable (niveau et maîtres)', async ({ page }) => {
  const calls = [];
  await mockLichess(page, { explorerCalls: calls });
  await setup(page);
  await page.goto('./#/repertoire/o');
  await page.click('[data-tree="gd-orthodoxe"]');
  const tree = page.locator('#rep-tree');
  await expect(tree.locator('.tree-table tbody tr')).toHaveCount(3);
  const before = await page.evaluate(() => window.__coach.repertoire.tree.path.length);
  await tree.locator('[data-child]').first().click();
  await expect.poll(() => page.evaluate(() => window.__coach.repertoire.tree.path.length)).toBe(before + 1);
  await tree.locator('[data-crumb="0"]').click();
  await expect.poll(() => page.evaluate(() => window.__coach.repertoire.tree.path.length)).toBe(0);
  const n = calls.length;
  await tree.locator('[data-tree-src=maitres]').click();
  await expect.poll(() => calls.slice(n).some((c) => c.url.startsWith('https://explorer.lichess.org/masters'))).toBe(true);
  await expect(tree.locator('.tree-table tbody tr')).toHaveCount(3);
});

test('Répertoire : « Tester cette ligne » bascule sur le Moteur et rejoue la séquence', async ({ page }) => {
  await mockLichess(page);
  await setup(page);
  await page.goto('./#/repertoire/o');
  await page.goto('./#/repertoire/o/ck');
  // Variantes rangées par groupe, une ligne chacune : ouvrir le groupe puis la variante.
  const row = page.locator('tr[data-id="ck-karpov"]');
  if (!(await row.isVisible())) await page.locator(`[data-groupe-btn="${await row.getAttribute('data-g')}"]:visible`).click();
  await row.locator('.rep-name').click();
  // Partie vide : pas de confirmation demandée.
  await page.click('[data-test="ck-karpov"]');
  await expect(page.locator('#page-moteur')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__coach.state.viewPly)).not.toBe(null);
  // Fin de l'animation : retour à la position actuelle (vue « en direct »).
  await expect.poll(() => page.evaluate(() => window.__coach.state.viewPly), { timeout: 15000 }).toBe(null);
  const g = await page.evaluate(() => ({ moves: window.__coach.state.game.moves.map((m) => m.san), color: window.__coach.state.game.playerColor }));
  expect(g.moves.slice(0, 4)).toEqual(['e4', 'c6', 'd4', 'd5']);
  expect(g.color).toBe('b');
  // Puis la partie continue seule avec la théorie des maîtres (mock : position connue).
  await expect(page.locator('#auto-text')).toContainText('théorie des maîtres', { timeout: 30000 });
  // Une ligne testée se remplace sans confirmation.
  let asked = false;
  page.on('dialog', (d) => { asked = true; d.accept(); });
  await page.click('.tabs a[data-page=repertoire]');
  await page.click('[data-view=gd]');
  await page.click('[data-test="gd-orthodoxe"]');
  await expect.poll(() => page.evaluate(() => window.__coach.state.game.moves[0]?.san)).toBe('d4');
  expect(asked).toBe(false);
});

test('Tester cette ligne : la partie continue seule jusqu’à la fin (Stockfish), arrêt possible', async ({ page }) => {
  await mockLichess(page);
  await setup(page, { token: '' }); // sans jeton : pas de théorie des maîtres, Stockfish directement
  await page.goto('./#/repertoire/o');
  await page.click('[data-test="gd-orthodoxe"]');
  const len = await page.evaluate(() => window.__coach.repertoire.data.entries.find((e) => e.id === 'gd-orthodoxe').san.length);
  await expect(page.locator('#btn-auto')).toContainText('Arrêter', { timeout: 30000 });
  await expect.poll(() => page.evaluate(() => window.__coach.state.game.ply), { timeout: 60000 }).toBeGreaterThan(len + 1);
  await expect(page.locator('#auto-text')).toContainText('Stockfish');
  await outils(page);
  await page.click('#btn-auto');
  await expect(page.locator('#btn-auto')).toContainText('Jouer la suite');
  const n = await page.evaluate(() => window.__coach.state.game.ply);
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => window.__coach.state.game.ply)).toBe(n);
});

test('Répertoire : classement des variantes (plus jouée, meilleur score, évaluation)', async ({ page }) => {
  await mockLichess(page);
  await setup(page);
  await page.goto('./#/repertoire/o');
  await expect(page.locator('.rep-table tbody tr[data-id]').first()).toBeVisible();
  await page.locator('[data-rep-plus] summary').click();
  await page.selectOption('[data-sort]', 'joue-niveau');
  const box = page.locator('[data-ranking]');
  await expect(box).toContainText('La plus jouée', { timeout: 60000 });
  await expect(box).toContainText('Meilleur score pour toi');
  await page.selectOption('[data-sort]', 'eval');
  await expect(box).toContainText('La variante la plus favorable');
  // Tri décroissant de l'évaluation pour les Blancs.
  const ids = await page.locator('.rep-table tbody tr[data-id]').evaluateAll((rows) => rows.map((r) => r.dataset.id));
  const vals = await page.evaluate((ids) => ids.map((id) => window.__coach.repertoire.sortValue(window.__coach.repertoire.data.entries.find((e) => e.id === id))), ids);
  for (let i = 1; i < vals.length; i++) expect(vals[i - 1]).toBeGreaterThanOrEqual(vals[i]);
});

test('Répertoire : section Anti-trash Blitz et test d’une punition', async ({ page }) => {
  await mockLichess(page);
  await setup(page);
  await page.goto('./#/repertoire/o');
  await page.goto('./#/repertoire/o/trash');
  const trash = page.locator('.trash');
  await expect(trash).toContainText('Coups adverses à punir');
  await expect(trash).toContainText('Pièges à ne pas commettre');
  expect(await trash.locator('.trash-card.punition').count()).toBeGreaterThan(10);
  expect(await trash.locator('.trash-card.piege').count()).toBeGreaterThan(3);
  await trash.locator('[data-test-claim="gd-orthodoxe:punition"]').click();
  await expect(page.locator('#page-moteur')).toBeVisible();
  const moves = await page.evaluate(() => window.__coach.state.game.moves.map((m) => m.san));
  expect(moves.slice(12, 15)).toEqual(['Bxb5+', 'Nbd7', 'Nf3']);
  // « ‹ Retour : Apprendre » ramène à l'onglet Anti-trash.
  await page.click('#page-moteur [data-moteur-retour]');
  await expect(page).toHaveURL(/#\/repertoire/);
  await expect(page.locator('.trash')).toBeVisible();
  await expect(page.locator('#page-moteur [data-moteur-retour]')).toBeHidden();
  // « Voir la fiche » ouvre la fiche (groupes rangés par ouverture), et son retour ramène à l'Anti-trash.
  await page.locator('.trash [data-trash-groupe="gd"] [data-goto="gd-orthodoxe"]').first().click();
  const fiche = page.locator('tr[data-id="gd-orthodoxe"].choisie');
  await expect(fiche).toBeVisible();
  await fiche.locator('[data-retour]').click();
  await expect(page.locator('.trash')).toBeVisible();
});

test('Répertoire : export PGN importable (chess.js), annotations ?', async ({ page }) => {
  await mockLichess(page);
  await setup(page);
  await page.goto('./#/repertoire/o');
  await page.locator('[data-plus-loin] > summary').click();
  await page.locator('.export-menu summary').click();
  const dl = page.waitForEvent('download');
  await page.click('[data-export=gd]');
  expect((await dl).suggestedFilename()).toBe('repertoire-gambit-dame.pgn');
  const pgn = await page.evaluate(() => window.__coach.repertoire.lastExport);
  expect(pgn).toContain('[Event "');
  expect(pgn).toContain('$2');
  const games = pgn.split(/\n(?=\[Event )/);
  expect(games.length).toBeGreaterThan(25);
  for (const g of games) new Chess().loadPgn(g);
});

test('Répertoire : vidéos multilingues sans clé (lien de recherche) et avec clé (API simulée)', async ({ page }) => {
  await mockLichess(page);
  const ytCalls = [];
  await page.route('https://www.googleapis.com/youtube/v3/**', (r) => {
    const u = new URL(r.request().url());
    ytCalls.push(u);
    if (u.pathname.endsWith('/search')) {
      return r.fulfill({ headers: CORS, json: { items: [{ id: { videoId: 'abc123def45' }, snippet: { title: 'Gambit Dame : l&#39;Orthodoxe', channelTitle: 'Chaîne test', publishedAt: '2024-01-02T00:00:00Z', thumbnails: {} } }] } });
    }
    return r.fulfill({ headers: CORS, json: { items: [{ id: 'abc123def45', contentDetails: { duration: 'PT12M5S' }, statistics: { viewCount: '12345' } }] } });
  });
  await setup(page);
  await page.goto('./#/repertoire/o');
  // Vidéos choisies à la main : affichées directement dans la cellule, nouvel onglet, chaîne et langue ;
  // en français d'abord, puis en anglais (chaîne omise quand elle n'est pas confirmée).
  const curated = page.locator('tr[data-id="gd-orthodoxe"] [data-curated] a');
  await expect(curated).toHaveCount(3);
  await expect(curated.nth(0)).toHaveAttribute('href', 'https://www.youtube.com/watch?v=xZ6pb498C0s');
  await expect(curated.nth(0)).toHaveAttribute('target', '_blank');
  await expect(page.locator('tr[data-id="gd-orthodoxe"] [data-curated] > div').nth(0)).toContainText(/FR\)/);
  await expect(curated.nth(1)).toHaveAttribute('href', 'https://www.youtube.com/watch?v=RajtCtk9xwM');
  await expect(curated.nth(1)).toContainText('▶ Classical Variation of the Queen’s Gambit Declined');
  await expect(page.locator('tr[data-id="gd-orthodoxe"] [data-curated] > div').nth(1)).toContainText('(Hanging Pawns, EN)');
  await expect(page.locator('tr[data-id="gd-orthodoxe"] [data-curated]')).toContainText('dès 9:20');
  await expect(page.locator('tr[data-id="gd-g5"] [data-curated]')).toHaveCount(0);
  await page.locator('tr[data-id="gd-orthodoxe"] [data-choisir]').click();
  await page.locator('tr[data-id="gd-orthodoxe"] [data-onglet-btn="videos"]').click();
  await page.click('[data-videos="gd-orthodoxe"]');
  const dlg = page.locator('[data-video-dlg]');
  await expect(dlg).toContainText('Sélection vérifiée');
  await expect(dlg.locator('[data-curated] a').first()).toHaveAttribute('href', 'https://www.youtube.com/watch?v=xZ6pb498C0s');
  await expect(dlg.locator('a.primary-link')).toHaveAttribute('href', /youtube\.com\/results\?search_query=/);
  await dlg.locator('[data-vlang=es]').click();
  await expect(dlg.locator('a.primary-link')).toHaveAttribute('href', /ajedrez/);
  await dlg.locator('[data-vclose]').click();
  // Avec une clé : liste avec chaîne, durée et vues ; horodatage personnel conservé.
  await page.evaluate(() => localStorage.setItem('coach-echecs:cle-youtube', 'AIza-test'));
  await page.click('[data-videos="gd-orthodoxe"]');
  await expect(dlg.locator('.vd-title')).toHaveText("Gambit Dame : l'Orthodoxe");
  await expect(dlg).toContainText('12:05');
  expect(ytCalls[0].searchParams.get('relevanceLanguage')).toBe('es');
  page.once('dialog', (d) => d.accept('1:30'));
  await dlg.locator('[data-vkeep]').click();
  await expect(page.locator('tr[data-id="gd-orthodoxe"] a', { hasText: 'Mon lien horodaté' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=abc123def45&t=90s');
});

test('Répertoire sur téléphone @mobile : cartes lisibles, pas de défilement horizontal', async ({ page }) => {
  await mockLichess(page);
  await setup(page);
  // Apprendre : les cartes des ouvertures (compteurs, mini-échiquier) ; une carte ouvre la page de l'ouverture.
  await page.goto('./#/repertoire');
  const carte = page.locator('#page-repertoire [data-rep-cartes] [data-view="gd"]');
  await expect(carte).toBeVisible();
  await expect(carte.locator('[data-carte-lecons]')).toContainText(/^0 \/ \d+ leçons$/);
  await expect(carte.locator('.mini-ech .piece').first()).toBeAttached();
  await expect(page.locator('#page-repertoire .rep-table')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.locator('#page-repertoire [data-rep-cartes] [data-view="ck"]').click();
  await expect(page).toHaveURL(/#\/repertoire\/o\/ck$/);
  await expect(page.locator('#page-repertoire [data-rep-ouverture="ck"] h1')).toContainText('Caro-Kann');
  await expect(page.locator('#page-repertoire [data-rep-cartes]')).toHaveCount(0);
  // Les 3 onglets (Leçons · Pièges · Variantes) commencent sur le premier écran ; filtres et tri repliés.
  const onglets = (await page.locator('#page-repertoire [data-rep-onglets]').boundingBox());
  expect(onglets.y).toBeLessThan(page.viewportSize().height);
  await expect(page.locator('#page-repertoire [data-rep-plus]')).not.toHaveAttribute('open', '');
  await expect(page.locator('#page-repertoire [data-sort]')).toBeHidden();
  await page.locator('#page-repertoire [data-onglet="variantes"]').click();
  await expect(page.locator('#page-repertoire .rep-table tbody tr[data-id^="ck-"]').first()).toBeVisible();
  await expect(page.locator('.rep-table thead')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.locator('#page-repertoire [data-rep-plus] > summary').click();
  await expect(page.locator('#page-repertoire [data-sort]')).toBeVisible();
  // « ‹ Apprendre » (comme le retour du téléphone) ramène aux cartes.
  await page.locator('#page-repertoire [data-rep-liste-retour]').click();
  await expect(page).toHaveURL(/#\/repertoire$/);
  await expect(page.locator('#page-repertoire [data-rep-cartes] [data-view="ck"]')).toBeVisible();
  // Leçons : même menu d'ouverture, explication du classement repliée.
  await page.goto('./#/entrainement');
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.locator('[data-course]').first().click();
  await expect(page.locator('[data-crep-select]')).toBeVisible();
  await expect(page.locator('.course .rep-ouvertures')).toBeHidden();
  await expect(page.locator('.cours-classement')).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

// ---------- Vraies API Lichess (CI, site publié) ----------

test('@online Cloud Eval réel depuis le site publié', async ({ page }) => {
  test.skip(!process.env.ONLINE, 'uniquement en ligne');
  await setup(page, { token: '' });
  await page.goto('./#/moteur');
  await waitEngine(page);
  await expect(page.locator('#optimal')).toContainText(/prof\. \d+/, { timeout: 30000 });
  const cloud = await page.evaluate(() => window.__coach.optimal.cloud);
  expect(cloud.status).toBe('ok');
});

test('@online Opening Explorer réel avec jeton personnel (CORS depuis le site publié)', async ({ page }) => {
  test.skip(!process.env.ONLINE || !process.env.LICHESS_TOKEN, 'nécessite ONLINE et le secret LICHESS_TOKEN');
  await setup(page, { token: process.env.LICHESS_TOKEN });
  await page.goto('./#/moteur');
  await waitEngine(page);
  await expect.poll(() => page.evaluate(() => window.__coach.optimal.explorer.status), { timeout: 30000 }).not.toBe('loading');
  const ex = await page.evaluate(() => window.__coach.optimal.explorer);
  expect(ex.error || '').toBe('');
  expect(ex.total).toBeGreaterThan(1000);
});

test('Répertoire : toucher une étiquette filtre les fiches de ce type', async ({ page }) => {
  await mockLichess(page);
  await setup(page);
  await page.goto('./#/repertoire/o');
  await page.locator('tr[data-id]:not(.g-cache):has([data-badge-filter="loufoque"]) [data-choisir]').first().click();
  await page.locator('tr.choisie [data-badge-filter="loufoque"]').click();
  await expect(page.locator('[data-badge-chip="loufoque"]')).toHaveAttribute('aria-pressed', 'true');
  const rows = page.locator('.rep-table tbody tr[data-id]');
  expect(await rows.count()).toBe(await page.locator('.rep-table tbody .badge-btn.b-loufoque').count());
});

test('Expliquer sans API Claude : explication gratuite sous l’échiquier', async ({ page }) => {
  await mockLichess(page);
  await setup(page);
  await page.goto('./#/moteur');
  await waitEngine(page);
  await outils(page);
  await page.click('#btn-explain');
  const coach = page.locator('.board-col #coach');
  await expect(coach).toContainText('Pourquoi ce coup', { timeout: 15000 });
  await expect(coach).toContainText('Menace à surveiller');
  await expect(coach).toContainText('Suite calculée');
  await expect(coach).not.toContainText('undefined');
  // La navigation ⏮ ◀ ▶ ⏭ est sous l'échiquier et indique la position affichée.
  await notation(page); await page.fill('#notation-input', 'e4');
  await page.press('#notation-input', 'Enter');
  await expect(page.locator('#nav-label')).toContainText('1. e4');
  await page.click('.board-nav [data-nav=prev]');
  await expect(page.locator('#nav-label')).toContainText('départ');
  await expect(page.locator('#view-banner')).toBeVisible();
  await page.click('.board-nav [data-nav=end]');
  await expect(page.locator('#view-banner')).toBeHidden();
});
