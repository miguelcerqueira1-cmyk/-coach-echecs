// Site grand public : page d'accueil de première visite, choix des ouvertures en 4 étapes,
// répertoires « bientôt », changement de choix dans ⚙, utilisateur existant (Gambit Dame + Caro-Kann).
import { test, expect } from '@playwright/test';

const KEY = 'coach-echecs:mon-repertoire';

// existant : données d'avant le passage grand public (réglages enregistrés) ; sinon visiteur neuf.
// Premier lancement raccourci (2026-12-15) : le niveau puis l'objectif, un toucher chacun, avant les ouvertures.
async function depart(page, { cote = 't3', objectif = 'gagner' } = {}) {
  const ch = page.locator('#page-ouvertures');
  await ch.locator(`[data-rt="cote"][data-val="${cote}"]`).click();
  await ch.locator(`[data-rt="objectif"][data-val="${objectif}"]`).click();
  // Étape « Mon compte » (16 déc.) : pas de compte.
  await ch.locator('[data-cpt="aucun"]').click();
  await ch.locator('[data-choix-next]').click();
}

async function setup(page, { existant = false } = {}) {
  await page.route(/https:\/\/(lichess\.org|explorer\.lichess\.org|raw\.githubusercontent\.com)\//, (r) => r.abort());
  await page.addInitScript((ex) => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      if (ex) localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false }));
      if (ex) localStorage.setItem('coach-echecs:apprendre-v1', JSON.stringify({ onglet: 'variantes' })); // ces tests lisent la liste des variantes
      sessionStorage.setItem('e2e-init', '1');
    }
  }, existant);
}

// Une ouverture hors des 3 classiques est derrière « Voir toutes » (ou les débuts rares) : on l'ouvre d'abord.
const choisir = async (page, ids) => {
  for (const id of ids) {
    const b = page.locator(`#page-ouvertures [data-rep="${id}"]`);
    if (!(await b.isVisible())) await page.locator(`#page-ouvertures details:has([data-rep="${id}"]) > summary`).first().click();
    await b.click();
  }
};

test('première visite : accueil, choix en 4 étapes (Londres, Sicilienne, Indienne du Roi), ouvertures « bientôt »', async ({ page }) => {
  await setup(page);
  // Données servies sans les fiches de l'Indienne du Roi : couvre l'affichage « bientôt »
  // d'un répertoire sans contenu (tous les répertoires réels en ont désormais).
  await page.route('**/data/repertoire.json', async (route) => {
    const res = await route.fetch();
    const data = await res.json();
    data.entries = data.entries.filter((e) => e.rep !== 'indienne-roi');
    await route.fulfill({ response: res, json: data });
  });
  await page.goto('./#/moteur');
  const acc = page.locator('#page-maison');
  await expect(acc).toBeVisible();
  await expect(page).toHaveURL(/#\/maison$/);
  // Pas de bloc « Mes ouvertures » sur l'Accueil : « Commencer » mène au questionnaire.
  await expect(acc.locator('[data-m-ouvertures]')).toHaveCount(0);
  await acc.locator('[data-m-commencer]').click();
  const ch = page.locator('#page-ouvertures');
  // Premier lancement raccourci : niveau et objectif (un toucher chacun, sans « Suivant »), puis les ouvertures.
  await expect(ch.locator('.choix-steps li')).toHaveText(['1. Mon niveau', '2. Mon objectif', '3. Mon compte', '4. Avec les Blancs', '5. Avec les Noirs']);
  await expect(ch.locator('[data-choix-q]')).toHaveText('Où en es-tu aux échecs ?');
  await expect(ch.locator('[data-choix-next]')).toHaveCount(0);
  await expect(ch.locator('[data-rt="cote"] .choix-classement')).toHaveText(['0–400', '400–600', '600–800', '800–1200', '1200–1500+']);
  await ch.locator('[data-rt="cote"][data-val="t3"]').click();
  // 5 niveaux (23 déc.) : la phrase d'abord, le classement en petit ; puis 4 objectifs + « Juste m'amuser » en lien.
  await expect(ch.locator('[data-choix-q]')).toHaveText('Qu’est-ce que tu veux en premier ?');
  await expect(ch.locator('[data-rt="objectif"]')).toHaveText(['Ne plus donner de piècesVoir avant de jouer si ma pièce peut être prise', 'Comprendre mes partiesSavoir où j’ai perdu, coup par coup', 'Bien commencer mes partiesMes ouvertures et les pièges à éviter', 'Gagner plus de partiesProblèmes, vitesse, jouer avec la pendule', 'Ou juste m’amuser : des pièges et des petits défis']);
  await expect(ch.locator('[data-rt="objectif"][aria-pressed="true"]')).toHaveCount(0);
  await ch.locator('[data-rt="objectif"][data-val="gagner"]').click();
  // Mon compte : plusieurs choix (Lichess + Chess.com), pseudo vérifié par l'API publique (simulée ici).
  await expect(ch.locator('[data-choix-q]')).toHaveText('Tu joues en ligne ?');
  await ch.locator('[data-choix-next]').click();
  await expect(ch.locator('[data-choix-err]')).toContainText('Choisis une réponse');
  await page.route('https://lichess.org/api/user/**', (r) => r.fulfill({ json: { id: 'testeur', perfs: { blitz: { rating: 1342 } } } }));
  await page.route('https://api.chess.com/pub/player/**', (r) => r.fulfill({ status: 404, json: {} }));
  await ch.locator('[data-cpt="lichess"]').click();
  await ch.locator('[data-choix-next]').click();
  await expect(ch.locator('[data-choix-err]')).toContainText('Tape ton pseudo Lichess');
  await ch.locator('[data-cpt-pseudo="lichess"]').fill('Testeur');
  await expect(ch.locator('[data-cpt-statut="lichess"]')).toHaveText('✓ Compte trouvé : 1342 en blitz');
  await expect(ch.locator('[data-cpt-info]')).toContainText('Mes parties');
  await ch.locator('[data-cpt="chesscom"]').click();
  await ch.locator('[data-cpt-pseudo="chesscom"]').fill('pseudo_inconnu');
  await expect(ch.locator('[data-cpt-statut="chesscom"]')).toContainText('Compte introuvable');
  await expect(ch.locator('[data-cpt-pseudo="lichess"]')).toHaveValue('Testeur');
  await ch.locator('[data-choix-next]').click();
  await expect(ch.locator('[data-choix-q]')).toHaveText('Avec les Blancs, je joue…');
  // « Conseillé pour débuter » (règles du conseiller) : le Système de Londres, pas l'Espagnole.
  await expect(ch.locator('[data-rep="londres"] [data-conseille]')).toBeVisible();
  await expect(ch.locator('[data-rep="espagnole"] [data-conseille]')).toHaveCount(0);
  await expect(ch.locator('[data-rep="gd"]')).toContainText('31 variantes');
  // Rien choisi : la validation finale est refusée.
  await ch.locator('[data-choix-next]').click();
  await ch.locator('[data-choix-next]').click();
  await expect(ch.locator('[data-choix-err]')).toHaveText('Choisis au moins une ouverture.');
  await ch.locator('[data-choix-prev]').click();
  await choisir(page, ['londres']);
  await expect(ch.locator('[data-rep="londres"]')).toHaveAttribute('aria-pressed', 'true');
  await ch.locator('[data-choix-next]').click();
  // Avec les Noirs : un bloc par premier coup adverse, expliqué sans notation ; débuts rares repliés.
  await expect(ch.locator('[data-choix-q]')).toHaveText('Avec les Noirs, je joue…');
  await expect(ch.locator('[data-bloc="contre-e4"]')).toContainText('pion devant son roi');
  await expect(ch.locator('[data-bloc="contre-e4"] .mini-plateau')).toBeVisible();
  await expect(ch.locator('[data-bloc="contre-d4"]')).toContainText('pion devant sa dame');
  await expect(ch.locator('[data-bloc="autres"]')).not.toHaveAttribute('open', '');
  await expect(ch.locator('[data-rep="contre-anglaise"]')).toBeHidden();
  // Premier choix : UNE défense avec les Noirs (la nouvelle remplace l'ancienne).
  await choisir(page, ['indienne-roi', 'sicilienne']);
  await expect(ch.locator('[data-rep="indienne-roi"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(ch.locator('.choix-recap')).toHaveText(/Système de Londres · Défense sicilienne$/);
  await expect(ch.locator('[data-choix-next]')).toHaveText('C’est parti : ma 1re leçon');
  await ch.locator('[data-choix-next]').click();
  // Les deux pseudos sont rangés dans Mes parties.
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:mes-parties') || '{}')).catch(() => ({}))).toMatchObject({ lichess: 'Testeur', chesscom: 'pseudo_inconnu' });
  // Parties chargées en arrière-plan dès la fin du questionnaire (sans ouvrir Mes parties).
  await expect.poll(() => page.evaluate(() => window.__coach?.games?.prefs?.lichess || '')).toBe('Testeur');
  // La 1re leçon s'ouvre tout de suite ; temps, besoins et lieu de jeu seront demandés plus tard.
  await expect(page).toHaveURL(/#\/entrainement$/);
  await expect(page.locator('#page-entrainement [data-lecon-simple]')).toContainText('Système de Londres');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('coach-echecs:questions-v1'))).aDemander).toEqual(['temps', 'besoins', 'jeu']);
  // Nouvel utilisateur : plus de visite guidée, une bulle à la 1re visite de chaque page (une seule fois).
  await page.goto('./#/maison');
  await page.reload();
  const bulle = page.locator('.tour-bulle[data-bulle-page]');
  await expect(bulle).toHaveAttribute('data-bulle-page', 'maison');
  await expect(bulle).toContainText('Ta prochaine étape');
  await expect(page.locator('.tour-cible')).toHaveCount(1);
  await bulle.locator('[data-bulle-ok]').click();
  await expect(bulle).toHaveCount(0);
  // Aucune leçon suivie : « Ta prochaine étape » est la 1re leçon.
  await expect(page.locator('[data-m-suite] [data-m-sous]')).toContainText('Ta première leçon');
  // S'entraîner : les questions rapides, une à la fois, puis la routine sur mesure (pourquoi ces blocs, « ton besoin »).
  await page.click('.tabs [data-page="entrainement"]');
  await expect(bulle).toContainText('Ton plan du jour');
  await bulle.locator('[data-bulle-ok]').click();
  const routine = page.locator('[data-routine]');
  await expect(routine.locator('[data-question]')).toHaveAttribute('data-question', 'temps');
  await routine.locator('[data-qr="temps"][data-val="20"]').click();
  await expect(routine.locator('[data-question]')).toHaveAttribute('data-question', 'besoins');
  await routine.locator('[data-qr-ok]').click();
  await expect(routine.locator('[data-qr-err]')).toContainText('Choisis au moins une réponse');
  await routine.locator('[data-qr="besoins"][data-val="pieges"]').click();
  await routine.locator('[data-qr="besoins"][data-val="pieces"]').click();
  // « Je ne sais pas » remplace les autres réponses (et inversement).
  await routine.locator('[data-qr="besoins"][data-val="inconnu"]').click();
  await expect(routine.locator('[data-qr="besoins"][aria-pressed="true"]')).toHaveCount(1);
  await routine.locator('[data-qr="besoins"][data-val="pieges"]').click();
  await routine.locator('[data-qr="besoins"][data-val="pieces"]').click();
  await expect(routine.locator('[data-qr="besoins"][data-val="inconnu"]')).toHaveAttribute('aria-pressed', 'false');
  await routine.locator('[data-qr-ok]').click();
  await expect(routine.locator('[data-question]')).toHaveAttribute('data-question', 'jeu');
  await routine.locator('[data-qr-ok]').click();
  await expect(routine.locator('[data-qr-err]')).toHaveText('Choisis au moins un site et une cadence.');
  await routine.locator('[data-qr="sites"][data-val="lichess"]').click();
  await routine.locator('[data-qr="cadences"][data-val="blitz"]').click();
  await routine.locator('[data-qr-ok]').click();
  await expect(routine.locator('[data-question]')).toHaveCount(0);
  await expect(routine.locator('[data-routine-pourquoi]')).toContainText('Fait pour toi : tu veux gagner plus de parties, et tu perds surtout sur les pièges d’ouverture et les pièces oubliées');
  // « Gagner plus de parties » ajoute un bloc vitesse (23 déc.).
  await expect(routine.locator('[data-routine-item]')).toHaveCount(4);
  await expect(routine.locator('[data-routine-item="vitesse"]')).toHaveCount(1);
  await expect(routine.locator('[data-routine-item="piege"]')).toContainText('1 piège à éviter');
  await expect(routine.locator('[data-routine-besoin]')).toHaveCount(2);
  await expect(routine.locator('[data-routine-continuer]')).toContainText('leçon'); // ordre leçon → exercices → partie
  expect(await page.evaluate(() => document.querySelector('.train-hub').firstElementChild.matches('[data-routine]'))).toBe(true);
  // « 1 piège à éviter » : un piège de mes ouvertures, joué coup par coup.
  await routine.locator('[data-routine-piege]').click();
  await expect(page.locator('[data-drill-card]')).toBeVisible();
  await page.click('#page-entrainement [data-close]');
  await expect(routine.locator('[data-routine-piege]')).toBeVisible(); // retour à la routine
  await page.click('.tabs [data-page="maison"]');
  await expect(bulle).toHaveCount(0); // déjà vue
  await page.click('.tabs [data-page="entrainement"]');
  await page.locator('[data-routine-lecon]').click();
  await expect(page.locator('#page-entrainement [data-lecon-simple]')).toContainText('Système de Londres');
  // Accueil : UNE seule « Ta prochaine étape » = le prochain exercice de la routine (plus de liste « premiers pas »).
  await page.goto('./#/maison');
  await expect(page.locator('[data-m-suite]')).toContainText('Ta prochaine étape');
  await expect(page.locator('[data-m-suite] [data-m-sous]')).toContainText('Ta première leçon');
  await expect(page.locator('#page-maison [data-premiers-pas]')).toHaveCount(0);
  // Problèmes faits : la prochaine étape est la leçon de la routine (la même leçon que dans S'entraîner).
  await page.evaluate(async () => { const m = await import('./js/routine-core.js'); m.enregistrer(m.cocher(m.charger(), m.jour(), 'tactique', true)); });
  await page.reload();
  await expect(page.locator('[data-m-suite] [data-m-titre]')).toContainText('Système de Londres');
  // Leçon 1 du Londres suivie : la leçon suivante passe à l'ouverture des Noirs (alternance), une variante « théorie ».
  await page.evaluate(() => localStorage.setItem('coach-echecs:progression-v1', JSON.stringify({ lignes: {}, drills: {}, jours: [], sorties: [], cours: { 'lon-classique': { vue: Date.now(), n: 1 } } })));
  await page.reload();
  await expect(page.locator('[data-m-suite] [data-m-titre]')).toContainText('Taimanov');
  await page.click('.tabs [data-page="entrainement"]');
  await expect(page.locator('[data-routine-item="theorie"]')).toContainText('Taimanov');
  await page.goto('./#/maison');
  await page.evaluate(() => localStorage.removeItem('coach-echecs:progression-v1'));
  // Le problème du jour n'est plus sur l'Accueil (il est dans S'entraîner → Problèmes).
  await page.reload();
  await expect(page.locator('[data-m-suite] [data-m-titre]')).toContainText('Système de Londres');
  await expect(page.locator('#page-maison [data-m-probleme]')).toHaveCount(0);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('coach-echecs:bulles-v1'))).vues).toEqual(['maison', 'entrainement']);
  // Plus tard (« Modifier mes ouvertures »), une 2e défense ajoutée : l'Indienne du Roi.
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.ids.push('indienne-roi'); localStorage.setItem(k, JSON.stringify(d)); }, KEY);
  await page.goto('./#/repertoire/o');
  await page.reload();
  await expect(page.locator('.tour-bulle[data-bulle-page="repertoire"]')).toContainText('Apprendre');
  await page.click('[data-bulle-ok]');
  // Répertoire : seulement les ouvertures choisies ; le Londres a ses fiches
  // (3 gratuites, les autres verrouillées), l'Indienne du Roi est annoncée « bientôt ».
  const rep = page.locator('#page-repertoire');
  // Un nouveau joueur arrive sur l'onglet Leçons (sa prochaine leçon) ; la liste est dans Variantes.
  await expect(rep.locator('[data-onglet="lecons"]')).toHaveAttribute('aria-selected', 'true');
  await expect(rep.locator('.rep-etape.actu [data-lecon-ouvrir]')).toBeVisible();
  await rep.locator('[data-onglet="variantes"]').click();
  await expect(rep.locator('tr[data-id="lon-classique"]:not([data-locked])')).toBeVisible();
  await expect(rep.locator('tr[data-id]')).toHaveCount(21);
  await expect(rep.locator('tr[data-id][data-locked]')).toHaveCount(18); // 3 fiches gratuites par ouverture
  await rep.locator('[data-rep-liste-retour]').click();
  await expect(rep.locator('[data-rep-cartes] [data-view]')).toHaveCount(4); // 3 ouvertures + Anti-trash
  await expect(rep.locator('[data-view="gd"]')).toHaveCount(0);
  // Tous les répertoires ont désormais des fiches : l'Indienne du Roi a été vidée dans les données
  // servies à ce test (voir plus haut) pour garder la couverture de l'affichage « bientôt ».
  await rep.locator('[data-view="indienne-roi"]').click();
  await expect(rep.locator('[data-soon="indienne-roi"]')).toBeVisible();
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).ids).toEqual(['londres', 'sicilienne', 'indienne-roi']);
  // Entraînement : le cours du Londres est proposé ; la routine est déjà prête (pas de questions).
  await page.goto('./#/entrainement');
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await expect(page.locator('.hub-learn [data-course="londres"]')).toBeVisible();
  await expect(page.locator('[data-routine-profil]')).toHaveCount(0);
  await expect(page.locator('[data-routine]')).toContainText('Fait pour toi');
  await expect(page.locator('.train-hub > [data-parcours]')).toHaveCount(0); // 1000–1400 : parcours dans « Plus » seulement
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('coach-echecs:routine-v1'))).niveau).toBe('easier');
  // Revenir à l'accueil depuis le logo.
  await page.click('.tabs [data-page="maison"]');
  await expect(page.locator('#page-maison')).toBeVisible();
  await expect(page.locator('#page-maison [data-m-commencer]')).toBeVisible();
});

test('utilisateur existant : Gambit Dame + Caro-Kann gardés, choix modifié dans ⚙', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/moteur');
  await expect(page.locator('#page-moteur')).toBeVisible();
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY))).toMatchObject({ ids: ['gd', 'ck'], auto: true });
  await page.goto('./#/repertoire/o');
  await expect(page.locator('#page-repertoire tr[data-id="gd-orthodoxe"]')).toBeVisible();
  await page.click('#btn-settings');
  await page.evaluate(() => document.querySelectorAll('#dlg-settings details.set-bloc').forEach((d) => { d.open = true; })); // Réglages : 3 volets repliés
  await expect(page.locator('#set-ouvertures')).toHaveText('Ton répertoire : Gambit Dame · Défense Caro-Kann.');
  await page.click('#set-ouvertures-btn');
  const ch = page.locator('#page-ouvertures');
  await expect(ch.locator('[data-rep="gd"]')).toHaveAttribute('aria-pressed', 'true');
  await ch.locator('[data-choix-next]').click();
  await expect(ch.locator('[data-rep="ck"]')).toHaveAttribute('aria-pressed', 'true');
  await choisir(page, ['ck', 'sicilienne']);
  await ch.locator('[data-choix-next]').click();
  // Choix enregistré : retour à l'écran Accueil de l'appli, qui montre les nouvelles ouvertures.
  await expect(page).toHaveURL(/#\/maison$/);
  await page.click('.tabs [data-page="repertoire"]');
  const rep = page.locator('#page-repertoire');
  await expect(rep.locator('[data-view="gd"]')).toBeVisible();
  await expect(rep.locator('[data-view="sicilienne"]')).not.toContainText('bientôt');
  await expect(rep.locator('[data-view="ck"]')).toHaveCount(0);
  // Entraînement : leçons du Gambit Dame et de la Sicilienne, plus de Caro-Kann.
  await page.goto('./#/entrainement');
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await expect(page.locator('.hub-learn [data-course="gd"]')).toBeVisible();
  await expect(page.locator('.hub-learn [data-course="sicilienne"]')).toBeVisible();
  await expect(page.locator('.hub-learn [data-course="ck"]')).toHaveCount(0);
  // Le choix fait partie de « Mes données ».
  const keys = await page.evaluate(async () => {
    const { exportData } = await import('./js/transfer.js');
    return Object.keys(exportData().data);
  });
  expect(keys).toContain(KEY);
});

test('« Choisis pour moi » : pas besoin de choisir, l’ouverture conseillée de chaque couleur est prise et la leçon s’ouvre', async ({ page }) => {
  await setup(page);
  await page.goto('./#/ouvertures');
  const ch = page.locator('#page-ouvertures');
  await depart(page, { objectif: 'amuser' });
  await expect(ch.locator('[data-choix-q]')).toHaveText('Avec les Blancs, je joue…');
  await ch.locator('[data-pour-moi]').click();
  await expect(ch.locator('[data-choix-q]')).toHaveText('Avec les Noirs, je joue…');
  await expect(ch.locator('[data-rep="londres"]')).toHaveCount(0);
  await ch.locator('[data-pour-moi]').click();
  await expect(page.locator('[data-lecon-simple]')).toBeVisible();
  const mon = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:mon-repertoire')));
  expect(JSON.stringify(mon)).toContain('londres');
  expect(JSON.stringify(mon)).toContain('scandinave');
  // Miguel, le petit prof, parle au-dessus de l'échiquier.
  await expect(page.locator('[data-lecon-simple] [data-prof]')).toContainText('Miguel');
});

test('« Je ne sais pas quoi jouer » : 3 questions, une ouverture par situation, cochées dans le choix', async ({ page }) => {
  await setup(page);
  await page.goto('./#/ouvertures');
  await depart(page, { objectif: 'amuser' });
  const ch = page.locator('#page-ouvertures');
  await ch.locator('[data-conseil-ouvrir]').click();
  await expect(ch.locator('[data-choix-q]')).toHaveText('Je ne sais pas quoi jouer : 3 questions');
  await expect(ch.locator('[data-conseil-res]')).toHaveCount(0);
  await ch.locator('[data-cs="style"][data-val="solide"]').click();
  await ch.locator('[data-cs="theorie"][data-val="peu"]').click();
  await ch.locator('[data-cs="niveau"][data-val="moins1000"]').click();
  const res = ch.locator('[data-conseil-res]');
  await expect(res.locator('[data-conseil-groupe="blancs"]')).toContainText('Système de Londres');
  await expect(res.locator('[data-conseil-groupe="contre-e4"]')).toContainText('Défense scandinave');
  // Premier choix : une ouverture avec les Blancs, une avec les Noirs.
  await expect(res.locator('li')).toHaveCount(2);
  await expect(res).toContainText('une ouverture avec les Blancs, une avec les Noirs');
  await ch.locator('[data-conseil-prendre]').click();
  await expect(ch.locator('[data-choix-q]')).toHaveText('Avec les Blancs, je joue…');
  await expect(ch.locator('[data-choix-info]')).toContainText('Les ouvertures conseillées sont cochées');
  await expect(ch.locator('[data-rep="londres"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(ch.locator('[data-rep="gd"]')).toHaveAttribute('aria-pressed', 'false');
  await ch.locator('[data-choix-next]').click();
  await expect(ch.locator('.choix-recap')).toHaveText(/Système de Londres · Défense scandinave$/);
  await expect(ch.locator('.choix-recap')).not.toContainText('Réti');
  await ch.locator('[data-choix-next]').click();
  await expect(page.locator('#page-entrainement [data-lecon-simple]')).toBeVisible();
  // « (Noirs) » n'est plus écrit deux fois après « Gambit Dame refusé / Slave (Noirs) » (ajouté plus tard).
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.ids.push('gdr-noirs'); localStorage.setItem(k, JSON.stringify(d)); }, KEY);
  await page.goto('./#/repertoire');
  await expect(page.locator('#page-repertoire')).toContainText('Gambit Dame refusé / Slave (Noirs)');
  await expect(page.locator('#page-repertoire')).not.toContainText('(Noirs) (Noirs)');
});

test('nouveau joueur débutant : questionnaire → parcours débutant tout de suite, sans choix d’ouverture (proposée à l’étape 9)', async ({ page }) => {
  await setup(page);
  await page.goto('./#/ouvertures');
  const ch = page.locator('#page-ouvertures');
  await ch.locator('[data-rt="cote"][data-val="t1"]').click();
  await ch.locator('[data-rt="objectif"][data-val="pieces"]').click();
  await ch.locator('[data-cpt="aucun"]').click();
  // 3 étapes seulement : niveau, objectif, compte ; pas d'écran « Avec les Blancs, je joue… ».
  await expect(ch.locator('.choix-steps li')).toHaveCount(3);
  await expect(ch.locator('[data-choix-next]')).toHaveText('C’est parti : mon parcours');
  await ch.locator('[data-choix-next]').click();
  await expect(page).toHaveURL(/#\/parcours$/);
  await expect(page.locator('#page-parcours [data-pa-etape="check-list"]')).toBeVisible();
  // 400–600 : les 2 premières étapes sont « passées » (rejouables), le parcours commence à l'étape 3.
  await expect(page.locator('#page-parcours [data-pa-etape="check-list"]')).toContainText('Passée');
  // Des ouvertures simples sont mises d'office (« auto ») ; Miguel les propose à l'étape 9.
  const mon = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:mon-repertoire')));
  expect(mon.auto).toBe(true);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('coach-echecs:parcours-v1'))).propose).toBe(true);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('coach-echecs:reglages:v1'))).level).toBe('debutant');
  // 400–600 (prefs-core) : PGN, FEN, ECO et outils techniques masqués partout ; la question « Pièces oubliées » ne reviendra pas.
  expect(await page.evaluate(() => document.documentElement.dataset.tech)).toBe('off');
  await page.goto('./#/');
  await expect(page.locator('#btn-export')).toBeHidden();
  // L'Accueil et S'entraîner mènent à l'étape en cours du parcours, jamais à une leçon d'ouverture.
  await page.goto('./#/maison');
  await page.reload();
  await expect(page.locator('[data-m-suite] [data-m-sous]')).toContainText('Parcours débutant');
  await page.click('.tour-bulle [data-bulle-ok]');
  // Plan du jour = l'étape du parcours ; chaque temps se lance dans l'ordre qu'on veut (ici le match d'abord).
  await expect(page.locator('[data-plan-etape]')).toHaveCount(3);
  await page.click('[data-plan-etape="match"]');
  await expect(page).toHaveURL(/#\/parcours\/cachees\/match$/);
  await expect(page.locator('#page-parcours [data-pa-jouer]')).toBeVisible();
  await page.goto('./#/maison');
  await page.click('.tabs [data-page="entrainement"]');
  await expect(page.locator('.train-hub > [data-parcours]')).toContainText('Les attaques cachées');
  await expect(page.locator('.train-hub > [data-parcours] [data-parcours-go]')).toHaveAttribute('href', '#/parcours/cachees');
  await expect(page.locator('[data-continuer]')).toHaveCount(0);
  await expect(page.locator('.train-hub [data-course]:visible')).toHaveCount(0);
  await expect(page.locator('[data-routine-item="theorie"]')).toContainText('Je découvre');
});

test('nouveau visiteur arrivé sur une adresse de page (« #/moteur ») : accueil d’abord ; onglets sans ouvertures choisies → choix proposé', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await expect(page).toHaveURL(/#\/maison$/);
  await expect(page.locator('#page-maison')).toBeVisible();
  // Par l'onglet, sans avoir choisi : pas les questions de la routine, mais le choix des ouvertures.
  await page.click('.tabs [data-page="entrainement"]');
  await expect(page.locator('[data-choix-dabord]')).toContainText('Commençons par tes ouvertures');
  await expect(page.locator('[data-routine-profil]')).toHaveCount(0);
  await page.click('.tabs [data-page="repertoire"]');
  await expect(page.locator('#page-repertoire [data-choix-dabord]')).toContainText('ouvertures d’exemple');
  await page.locator('#page-repertoire [data-choix-dabord] a').click();
  await expect(page.locator('#page-ouvertures [data-choix-q]')).toHaveText('Où en es-tu aux échecs ?');
});

test('jouer contre l’ordinateur depuis l’accueil, et « Je ne joue pas encore en ligne » (question posée plus tard)', async ({ page }) => {
  await setup(page);
  await page.goto('./#/ouvertures');
  await depart(page, { objectif: 'amuser' });
  const ch = page.locator('#page-ouvertures');
  await ch.locator('[data-rep="londres"]').click();
  await ch.locator('[data-choix-next]').click();
  await ch.locator('[data-rep="ck"]').click();
  await ch.locator('[data-choix-next]').click();
  await expect(page.locator('#page-entrainement [data-lecon-simple]')).toBeVisible();
  await page.goto('./#/maison');
  await page.reload();
  await page.click('.tour-bulle [data-bulle-ok]');
  await page.click('.tabs a[href="#/entrainement"]');
  await page.click('.tour-bulle [data-bulle-ok]');
  const routine = page.locator('[data-routine]');
  await routine.evaluate((d) => { d.open = true; });
  await routine.locator('[data-qr="temps"][data-val="45"]').click();
  await routine.locator('[data-qr="besoins"][data-val="finales"]').click();
  await routine.locator('[data-qr-ok]').click();
  // « Je ne joue pas encore en ligne » : plus de cadence à choisir.
  await routine.locator('[data-qr="horsligne"]').click();
  await expect(routine.locator('[data-qr-cadences]')).toBeHidden();
  await routine.locator('[data-qr-ok]').click();
  await expect(routine.locator('[data-question]')).toHaveCount(0);
  await expect(routine).toContainText('1 partie contre Miguel');
  await expect(routine.locator('a[href="#/entrainement/jouer/lecon"]')).toBeVisible();
  await expect(routine).not.toContainText('Blitz (récompense)');
  await expect(routine.locator('[data-routine-item="finale"]')).toContainText('1 mat à réussir');
  // Plan du jour : ordre conseillé leçon → exercices → partie ; chaque étape se lance directement depuis l'Accueil.
  await page.goto('./#/maison');
  const etapes = page.locator('#page-maison [data-plan-etape]');
  await expect(etapes.first()).toHaveAttribute('data-plan-etape', 'theorie');
  await expect(etapes.last()).toHaveAttribute('data-plan-etape', 'rapide');
  await page.click('#page-maison [data-plan-etape="rapide"]');
  await expect(page.locator('#page-entrainement [data-stockfish], #page-entrainement [data-partie-sf]').first()).toBeVisible();
  // Accueil (ouvertures choisies) : « Jouer contre l'ordinateur » et « Le problème du jour ».
  await page.goto('./#/maison');
  await page.click('#page-maison [data-m-jouer]');
  await expect(page.locator('#page-entrainement [data-stockfish] [data-mg-version].actif')).toBeVisible(); // les cartes de Miguel suffisent
  await expect(page.locator('#page-entrainement [data-stockfish] [data-sf-niveau]')).toBeHidden(); // niveau précis replié
  await page.click('#page-entrainement [data-sf-start]');
  await expect(page.locator('#page-entrainement [data-partie-sf]')).toBeVisible();
  await expect(page).toHaveURL(/#\/entrainement$/);
});

test('accueil et choix des ouvertures sur téléphone @mobile : pas de défilement horizontal', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await expect(page.locator('#page-maison')).toBeVisible();
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.locator('#page-maison [data-m-commencer]').click();
  expect(await overflow()).toBeLessThanOrEqual(0);
  await depart(page);
  await expect(page.locator('#page-ouvertures [data-rep="gd"]')).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.locator('#page-ouvertures [data-conseil-ouvrir]').click();
  for (const [q, v] of [['style', 'attaque'], ['theorie', 'beaucoup'], ['niveau', '1000-1400']]) await page.click(`#page-ouvertures [data-cs="${q}"][data-val="${v}"]`);
  await expect(page.locator('#page-ouvertures [data-conseil-res]')).toContainText('Défense sicilienne');
  expect(await overflow()).toBeLessThanOrEqual(0);
});

test('Aide : questions fréquentes, signaler un problème (message préparé, diagnostic joint)', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/moteur');
  await page.click('#btn-settings');
  await page.evaluate(() => document.querySelectorAll('#dlg-settings details.set-bloc').forEach((d) => { d.open = true; })); // Réglages : 3 volets repliés
  await page.click('#set-aide-btn');
  const dlg = page.locator('#dlg-aide');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('.aide-demarrer .faq')).toHaveCount(7);
  await expect(dlg.locator('.faq')).toHaveCount(20);
  await expect(dlg).toContainText('application indépendante');
  await dlg.locator('.faq summary', { hasText: 'installer' }).click();
  await expect(dlg).toContainText('Sur l’écran d’accueil');
  await dlg.locator('[data-bug-envoyer]').click();
  await expect(dlg.locator('[data-bug-msg]')).toContainText('Décris le problème');
  await dlg.locator('[data-bug]').fill('Le bouton ne répond pas.');
  await dlg.locator('[data-bug-envoyer]').click();
  await expect(dlg.locator('[data-bug-msg]')).toContainText(/copié|Copie impossible|messagerie/);
  await dlg.locator('button[value="close"]').click();
  await expect(dlg).toBeHidden();
});

test('Ma progression : courbe Lichess, classements Chess.com, routine sur 4 semaines', async ({ page }) => {
  await setup(page, { existant: true });
  const CORS = { 'access-control-allow-origin': '*' };
  await page.route('https://lichess.org/api/user/LeugiMC/rating-history', (r) => r.fulfill({ headers: CORS, json: [
    { name: 'Blitz', points: [[2026, 5, 1, 990], [2026, 8, 1, 1010], [2026, 10, 20, 1042]] },
    { name: 'Rapid', points: [[2026, 7, 1, 1200], [2026, 10, 1, 1240]] },
  ] }));
  await page.route(/api\.chess\.com\/pub\/player\/qg_miguel\/stats/, (r) => r.fulfill({ headers: CORS, json: { chess_rapid: { last: { rating: 760 }, best: { rating: 812 } } } }));
  await page.addInitScript(() => {
    localStorage.setItem('coach-echecs:mes-parties', JSON.stringify({ lichess: 'LeugiMC', chesscom: 'QG_Miguel' }));
    localStorage.setItem('coach-echecs:finales-v1', JSON.stringify({ dame: { ok: true, sansIndice: true, essais: 1 } }));
  });
  await page.goto('./#/entrainement');
  await page.click('[data-lien-progression]');
  await expect(page).toHaveURL(/#\/progression\/rang$/);
  await page.click('[data-prog-onglet="progres"]');
  const li = page.locator('[data-prog-lichess]');
  await expect(li).toContainText('Blitz');
  await expect(li).toContainText('1042');
  await expect(li.locator('.prog-courbe').first()).toBeVisible();
  await expect(page.locator('[data-prog-chesscom]')).toContainText('760');
  await expect(page.locator('[data-prog-chesscom]')).toContainText('record 812');
  await page.locator('[data-prog-plus] > summary').click();
  await expect(page.locator('[data-prog-routine] tbody tr')).toHaveCount(4);
  await expect(page.locator('[data-prog-entrainement]')).toContainText('1/22');
  await page.click('[data-periode="0"]');
  await expect(page.locator('[data-periode="0"]')).toHaveAttribute('aria-pressed', 'true');
});

test('Ma progression : objectif de cote (départ = cote actuelle, avancement), rappel quotidien en bandeau', async ({ page }) => {
  await setup(page, { existant: true });
  const CORS = { 'access-control-allow-origin': '*' };
  await page.route('https://lichess.org/api/user/LeugiMC/rating-history', (r) => r.fulfill({ headers: CORS, json: [
    { name: 'Blitz', points: [[2026, 5, 1, 990], [2026, 10, 20, 1042]] },
  ] }));
  await page.addInitScript(() => localStorage.setItem('coach-echecs:mes-parties', JSON.stringify({ lichess: 'LeugiMC' })));
  await page.goto('./#/progression/objectifs');
  const obj = page.locator('[data-prog-objectif]');
  await expect(obj.locator('[data-obj-actuel]')).toHaveText('1042');
  await obj.locator('[data-obj-cible]').fill('1000');
  await obj.locator('[data-obj-fixer]').click();
  await expect(obj.locator('[data-obj-err]')).toContainText('plus haut que ta cote actuelle');
  await obj.locator('[data-obj-cible]').fill('1200');
  await obj.locator('[data-obj-fixer]').click();
  await expect(obj).toContainText('Mon objectif · Blitz Lichess');
  await expect(obj).toContainText('Encore 158 points');
  const o = await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:objectif-v1')));
  expect(o).toMatchObject({ site: 'lichess', perf: 'blitz', cible: 1200, depart: 1042 });
  // Rappel : activé à 00:00 (donc déjà dû aujourd'hui), pas d'entraînement aujourd'hui → bandeau au chargement suivant.
  const rp = page.locator('[data-prog-rappels]');
  await rp.locator('[data-rappel-actif]').check();
  await rp.locator('[data-rappel-heure]').fill('00:00');
  await rp.locator('[data-rappel-heure]').dispatchEvent('change');
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:rappels-v1')))).heure).toBe('00:00');
  await page.reload();
  const bandeau = page.locator('.rappel-bandeau');
  await expect(bandeau).toContainText('Ton plan du jour t’attend');
  await bandeau.locator('[data-rappel-go]').click();
  await expect(page).toHaveURL(/#\/entrainement$/);
  await expect(bandeau).toHaveCount(0);
  // Une seule fois par jour.
  await page.reload();
  await page.waitForTimeout(500);
  await expect(page.locator('.rappel-bandeau')).toHaveCount(0);
  // Le rappel est propre à l'appareil : pas dans « Mes données ».
  const exp = await page.evaluate(async () => (await import('./js/transfer.js')).exportData?.() ?? null);
  if (exp) expect(JSON.stringify(exp)).not.toContain('rappels-v1');
});

test('Défi partagé : lien ouvert à la première visite, indice, coup gagnant, puis accueil ; piège joué avec les Noirs', async ({ page }) => {
  await setup(page);
  await page.goto('./#/defi/vie-fc4-cxe4/p');
  const d = page.locator('#page-defi');
  await expect(d).toContainText('Défi BlitzRefute');
  await expect(d).toContainText('Le coup 6…Cxb5 ? est une erreur connue. Tu as les Blancs');
  await d.locator('[data-sq="b3"]').click();
  await d.locator('[data-sq="f7"]').click();
  await expect(d.locator('[data-defi-msg]')).toContainText('Indice : c’est ta dame h5 qui joue.');
  await d.locator('[data-sq="h5"]').click();
  await d.locator('[data-sq="f7"]').click();
  await expect(d.locator('[data-defi-msg]')).toContainText('Bravo : Dxf7# !');
  await expect(d.locator('[data-defi-msg]')).toContainText('Suite vérifiée par Stockfish');
  await d.locator('[data-defi-msg] a[href="#/maison"]').click();
  await expect(page.locator('#page-maison')).toBeVisible();
  // Piège : l'erreur est au camp de la fiche (Blancs), c'est aux Noirs de punir (8.Dc2 ? Cxg5 !).
  await page.goto('./#/defi/gd-orthodoxe/g');
  await expect(d).toContainText('Le coup 8.Dc2 ? est une erreur connue. Tu as les Noirs');
  await d.locator('[data-sq="e4"]').click();
  await d.locator('[data-sq="g5"]').click();
  await expect(d.locator('[data-defi-msg]')).toContainText('Bravo : Cxg5 !');
  await page.goto('./#/defi/nexistepas/p');
  await expect(d).toContainText('Défi introuvable');
});

test('Partager un piège depuis une fiche (lien vers le défi) et donner son avis', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/repertoire/o');
  const row = page.locator('#page-repertoire tr[data-id="gd-orthodoxe"]');
  await row.locator('[data-choisir]').click();
  await row.locator('[data-onglet-btn="piege"]').click();
  await row.locator('[data-partager="gd-orthodoxe:g"]').click();
  const msg = row.locator('[data-partage-msg="gd-orthodoxe:g"]');
  await expect(msg).toContainText(/Lien copié|Copie ce lien/);
  if (await msg.locator('input').count()) await expect(msg.locator('input')).toHaveValue(/#\/defi\/gd-orthodoxe\/g$/);
  // Avis : depuis le pied de page, note + texte, message préparé (e-mail ou copie).
  await page.goto('./#/progression');
  await page.click('#foot-avis');
  const dlg = page.locator('#dlg-aide');
  await expect(dlg).toBeVisible();
  await dlg.locator('[data-avis-envoyer]').click();
  await expect(dlg.locator('[data-avis-msg]')).toContainText('Choisis une note');
  await dlg.locator('[data-avis-note="4"]').click();
  await expect(dlg.locator('[data-avis-note="4"]')).toHaveText('★');
  await expect(dlg.locator('[data-avis-note="5"]')).toHaveText('☆');
  await dlg.locator('[data-avis]').fill('Très utile pour mes ouvertures');
  await dlg.locator('[data-avis-envoyer]').click();
  await expect(dlg.locator('[data-avis-msg]')).toContainText(/messagerie|copié|Copie impossible/);
});

test('version anglaise : bouton EN, interface traduite, notation anglaise, retour en français', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/moteur');
  await page.click('#btn-langue');
  await expect(page.locator('.tabs [data-page="entrainement"]')).toContainText('Train');
  await expect(page.locator('#btn-langue')).toHaveText('FR');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto('./#/repertoire/o');
  await expect(page.locator('#page-repertoire')).toContainText('Queen’s Gambit');
  await page.goto('./#/entrainement');
  await expect(page.locator('#page-entrainement')).toContainText('Puzzle of the day');
  await page.goto('./#/maison');
  await expect(page.locator('#page-maison')).toContainText('Play against Miguel');
  // Le choix de langue n'est pas une « donnée » de visiteur : il est exporté avec le reste, pas un secret.
  await page.click('#btn-settings');
  await page.evaluate(() => document.querySelectorAll('#dlg-settings details.set-bloc').forEach((d) => { d.open = true; })); // Réglages : 3 volets repliés
  await expect(page.locator('#set-langue')).toHaveValue('en');
  await page.selectOption('#set-langue', 'fr');
  await expect(page.locator('.tabs [data-page="entrainement"]')).toContainText('S’entraîner');
});

test('première visite : choisir l’anglais sur l’accueil ne compte pas comme un ancien utilisateur', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await expect(page).toHaveURL(/#\/maison$/);
  // L'Accueil n'a pas l'en-tête global : la langue se choisit depuis une autre page (ici le Moteur ouvert par « Jouer… »).
  await page.goto('./#/decouvrir');
  await page.click('#btn-langue');
  await page.goto('./#/maison');
  await expect(page.locator('#page-maison [data-m-commencer]')).toHaveText('Start for free');
  await expect(page.locator('#page-maison .vt-titre')).toHaveText('The traps that win blitz games.');
  await expect(page.locator('#page-maison .vt-pro .vt-offre-tete strong')).toHaveText('€29');
  expect(await page.evaluate(() => localStorage.getItem('coach-echecs:mon-repertoire'))).toBeNull();
});

test('Accueil nouveau visiteur (vitrine) : en-tête, promesse, piège joué tout seul, offres, destinations, panier → boutique', async ({ page }) => {
  await setup(page);
  await page.goto('./');
  const m = page.locator('#page-maison');
  await expect(m.locator('.m-nom')).toHaveText('BlitzRefute');
  await expect(m.locator('.m-slogan')).toHaveText('Ouvertures & pièges · Blitz et Rapide');
  await expect(m.locator('.vt-titre')).toHaveText('Les pièges qui font gagner en blitz.');
  await expect(m.locator('[data-m-commencer]')).toHaveText('Commencer gratuitement');
  // Le piège de Légal : échiquier de l'appli (64 cases), un coup après l'autre jusqu'au mat.
  await expect(m.locator('[data-vt-grille] .sq')).toHaveCount(64);
  await expect(m.locator('[data-vt-san]')).toHaveText('5.h3');
  await expect(m.locator('[data-vt-san]')).toHaveText('6.Cxe5 !', { timeout: 8000 });
  await expect(m.locator('.vt-pro .vt-offre-tete strong')).toHaveText('29 €');
  await expect(m.locator('.vt-offre').first()).toContainText('15 par jour');
  // « Passer à Pro » : la boutique.
  await m.locator('.vt-pro .vt-offre-btn').click();
  await expect(page).toHaveURL(/#\/boutique$/);
  await page.goto('./#/maison');
  await expect(m.locator('[data-m-ouvertures]')).toHaveCount(0);
  await expect(m.locator('.vt-final')).toHaveCount(0);
  // Je découvre : bouton « Retour » vers la page d'avant.
  await page.goto('./#/decouvrir');
  await page.click('[data-dec-quitter]');
  await expect(page).toHaveURL(/#\/maison$/);
  // Panier : la boutique (fenêtre Pro) avec le tableau des forfaits déplié et le tarif.
  await page.locator('#page-maison [data-m-panier]:visible, #btn-pro:visible').first().click(); // téléphone : en-tête de l’Accueil ; ordinateur : bandeau du haut
  const bq = page.locator('#page-boutique');
  await expect(bq).toBeVisible();
  await expect(bq.locator('.pro-compare')).toContainText('Parties contre Miguel');
  await expect(bq.locator('.pro-compare tfoot')).toContainText('29 €');
  await page.goto('./#/maison');
  await expect(m.locator('[data-m-probleme]')).toHaveCount(0); // le problème du jour est dans S'entraîner → Problèmes
  // « Parcourir les ouvertures » : « Je découvre ».
  await m.locator('[data-m-decouvrir]').click();
  await expect(page).toHaveURL(/#\/decouvrir$/);
  await page.goto('./#/maison');
  // « Commencer », nouveau visiteur : le questionnaire (après l'animation échiquier).
  await m.locator('[data-m-commencer]').click();
  await expect(page).toHaveURL(/#\/ouvertures$/);
  await expect(page.locator('#page-ouvertures [data-choix-q]')).toHaveText('Où en es-tu aux échecs ?');
});

test('Accueil : « Commencer » (animation échiquier) mène à la prochaine étape ; animations réduites respectées', async ({ page, browser }) => {
  await setup(page, { existant: true });
  await page.goto('./#/maison');
  await page.locator('#page-maison [data-m-commencer]').click();
  await expect(page).toHaveURL(/#\/entrainement$/);
  await expect(page.locator('.transition-voile')).toHaveCount(0);
  await expect(page.locator('#page-entrainement')).toBeVisible();
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const p2 = await ctx.newPage();
  await p2.goto('./#/maison');
  await p2.locator('#page-maison [data-m-commencer]').click();
  await expect(p2).toHaveURL(/#\/ouvertures$/);
  expect(await p2.locator('.transition-case').count()).toBe(0);
  await ctx.close();
});

test('refonte : Accueil sur téléphone, tout visible sans défiler, barre d’onglets en bas @mobile', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./');
  const m = page.locator('#page-maison');
  const vp = page.viewportSize();
  const nav = await page.locator('.tabs').boundingBox();
  expect(Math.round(nav.y + nav.height)).toBeGreaterThanOrEqual(vp.height - 2);
  // Le plan du jour et le premier bouton au-dessus de la barre du bas, sans défilement.
  const premier = await m.locator('.m-principal').first().boundingBox();
  expect(premier.y).toBeLessThanOrEqual(nav.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(vp.width);
  await expect(page.locator('.tabs a')).toHaveCount(5);
  await expect(page.locator('.tabs [data-page="maison"]')).toHaveAttribute('aria-current', 'page');
  await m.locator('[data-m-jouer]').click();
  await expect(page.locator('#page-entrainement [data-stockfish]')).toBeVisible();
  await page.click('.tabs [data-page="repertoire"]');
  await expect(page.locator('#page-repertoire')).toBeVisible();
  await page.click('.tabs [data-page="maison"]');
  await expect(m.locator('[data-m-commencer]')).toBeVisible();
  // Un émoji des textes est dessiné en icône (l'émoji reste dans le texte, masqué).
  await page.goto('./#/entrainement');
  await expect(page.locator('#page-entrainement .ico').first().locator('svg')).toBeVisible();
});

test('Je découvre : depuis la présentation, coup par coup jusqu’au nom de l’ouverture', async ({ page }) => {
  await setup(page);
  await page.goto('./#/accueil'); // ancienne adresse : renvoie à l'Accueil
  await page.click('#page-maison [data-m-decouvrir]');
  await expect(page).toHaveURL(/#\/decouvrir$/);
  const d = page.locator('#page-decouvrir');
  await d.locator('[data-dec-couleur="b"]').click();
  // Par défaut, l'ordinateur joue le coup de l'adversaire tout seul.
  await expect(d.locator('[data-dec-adv]')).toContainText('Ton adversaire a joué');
  await expect(d).toContainText('À toi');
  // On peut aussi choisir soi-même les coups de l'adversaire.
  await d.locator('[data-dec-auto]').uncheck();
  await d.locator('[data-dec-zero]').click();
  await expect(d).toContainText('Ton adversaire commence');
  await d.locator('[data-dec-coup="e2e4"]').click();
  await expect(d.locator('[data-dec-nom]')).toContainText('Partie du pion Roi');
  if (!(await d.locator('[data-dec-coup="c7c6"]').count())) await d.locator('[data-dec-tous]').click();
  await expect(d.locator('[data-dec-coup="c7c6"]')).toContainText('Caro-Kann');
  await d.locator('[data-dec-coup="c7c6"]').click();
  await expect(d.locator('[data-dec-nom]')).toContainText('Aux échecs, ça s’appelle');
  await expect(d.locator('[data-dec-nom]')).toContainText('Défense Caro-Kann');
  // Nouveau visiteur : pas d'ouvertures encore, on l'invite à les choisir.
  await expect(d.locator('[data-dec-choisir]')).toBeVisible();
  await d.locator('[data-dec-retour]').click();
  await expect(d.locator('[data-dec-nom]')).toContainText('Partie du pion Roi');
});

test('Je découvre : depuis l’Accueil de l’appli, « Apprendre » ouvre la leçon de l’ouverture choisie', async ({ page }) => {
  await setup(page, { existant: true });
  // L'adversaire est tiré au hasard (plus toujours la même variante) : hasard fixé à 0 ici → le coup le plus courant.
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto('./#/maison');
  await page.click('#page-maison [data-m-decouvrir]');
  const d = page.locator('#page-decouvrir');
  await d.locator('[data-dec-couleur="b"]').click();
  // L'ordinateur joue 1.e4 (le plus courant ; il est aussi dans mes ouvertures : Caro-Kann avec les Noirs).
  await expect(d.locator('[data-dec-adv]')).toContainText('1. e4');
  if (!(await d.locator('[data-dec-coup="c7c6"]').count())) await d.locator('[data-dec-tous]').click();
  await d.locator('[data-dec-coup="c7c6"]').click();
  // Puis il répond tout seul, et « Revenir d'un coup » ramène à mon coup.
  await expect(d.locator('[data-dec-adv]')).toContainText('2.');
  await d.locator('[data-dec-apprendre]').first().click();
  await expect(page).toHaveURL(/#\/entrainement/);
  await expect(page.locator('#page-entrainement [data-lecon-simple]')).toBeVisible();
});

test('premier lancement : « Je ne connais pas encore les règles » → parcours « Apprendre à jouer », 1er cours fini', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  await page.click('#page-maison [data-m-commencer]');
  const ch = page.locator('#page-ouvertures');
  await expect(ch.locator('[data-choix-q]')).toHaveText('Où en es-tu aux échecs ?');
  await ch.locator('[data-rt="cote"][data-val="regles"]').click();
  await expect(page).toHaveURL(/#\/regles$/);
  const r = page.locator('#page-regles');
  // Arrivée (une seule fois) : l'échiquier se pose, le pion tombe sur e2, puis « C'est parti ».
  await expect(r.locator('[data-mo-intro]')).toBeVisible();
  await r.locator('[data-mo-intro-go]').click();
  await expect(r.locator('[data-mo-rangee="2"]')).toBeVisible(); // le pion part de la 2e rangée
  await expect(r.locator('[data-mo-monde="1"]')).toContainText('Commencer');
  await expect(r.locator('[data-mo-monde="2"]')).toBeDisabled();
  await r.locator('[data-mo-monde="1"]').click();
  await expect(page).toHaveURL(/#\/regles\/1$/);
  await expect(r.locator('[data-mo-cours]')).toHaveCount(11);
  await expect(r.locator('[data-mo-cours="tour"]')).toBeDisabled();
  await r.locator('[data-mo-cours="echiquier"]').click();
  for (let i = 0; i < 3; i++) await r.locator('[data-mo-suivant]').click();
  // 6 exercices : toucher la case demandée, ou la bonne réponse.
  for (let i = 0; i < 6; i++) {
    await expect(r.locator('h1 + p')).toContainText(`Exercice ${i + 1} sur 6`);
    const txt = await r.locator('[data-mo-consigne]').textContent();
    const m = txt.match(/case ([a-h][1-8])/);
    if (m) await r.locator(`[data-mo-board] [data-sq="${m[1]}"]`).click();
    else await r.locator('[data-mo-choix]', { hasText: /^(64|Les Blancs)$/ }).click();
  }
  await expect(r.locator('[data-mo-etoiles="3"]')).toBeVisible();
  await expect(r.locator('.mo-memo li')).toHaveCount(3);
  await r.locator('[data-mo-apres]').click(); // cours suivant : la tour
  await expect(r.locator('h1')).toHaveText('La tour');
  // L'Accueil ramène au parcours ; « Je connais déjà les règles » mène au questionnaire.
  await page.goto('./#/maison');
  await page.click('#page-maison [data-m-commencer]');
  await expect(page).toHaveURL(/#\/regles$/);
  await expect(r.locator('[data-mo-monde="1"]')).toContainText('1/11');
  await r.locator('[data-mo-passer]').click();
  await expect(ch.locator('[data-choix-q]')).toHaveText('Où en es-tu aux échecs ?');
});

test('Apprendre à jouer : le roque se joue sur l’échiquier (monde 2), puis la bataille de pions de l’examen du monde 1', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  await page.evaluate(() => {
    const f = { etoiles: 3, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 };
    const cours = Object.fromEntries(['echec', 'sortir', 'interdit'].map((id) => [`2:${id}`, f]));
    localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify({ actif: true, introVue: true, cours, examens: { 1: true } }));
  });
  await page.goto('./#/regles/2');
  const r = page.locator('#page-regles');
  await r.locator('[data-mo-cours="roque"]').click();
  for (let i = 0; i < 5; i++) await r.locator('[data-mo-suivant]').click();
  const b = r.locator('[data-mo-board]');
  const petit = await b.locator('[data-sq="h1"] .piece').count();
  await b.locator('[data-sq="e1"]').click();
  await b.locator(`[data-sq="${petit ? 'g1' : 'c1'}"]`).click();
  await expect(r.locator('[data-mo-fb]')).toHaveText('Bravo !');
  await expect(r.locator('h1 + p')).toContainText('Exercice 2 sur 6');
  // Monde 1 : tous les cours faits + exercices de l'examen réussis : il reste la bataille de pions.
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('coach-echecs:mondes-v1'));
    for (const id of ['echiquier', 'tour', 'fou', 'dame', 'roi', 'cavalier', 'pion', 'installer', 'prendre', 'promotion', 'valeur']) d.cours[`1:${id}`] = { etoiles: 2, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 };
    d.examens = {};
    d.examensExos = { 1: true };
    localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify(d));
  });
  await page.goto('./#/regles');
  await page.goto('./#/regles/1');
  await r.locator('[data-mo-examen]').click();
  await expect(r.locator('h1')).toHaveText('La bataille de pions');
  await expect(b.locator('.piece')).toHaveCount(16);
  await b.locator('[data-sq="e2"]').click();
  await b.locator('[data-sq="e4"]').click();
  await expect(b.locator('.sq.last')).toHaveCount(2);
  await expect.poll(async () => b.locator('[data-sq="e4"] .piece').count()).toBe(1);
  await expect.poll(async () => b.locator('[data-sq="a7"] .piece, [data-sq="b7"] .piece, [data-sq="c7"] .piece, [data-sq="d7"] .piece, [data-sq="e7"] .piece, [data-sq="f7"] .piece, [data-sq="g7"] .piece, [data-sq="h7"] .piece').count()).toBe(7);
});

test('Apprendre à jouer : monde 2 (le roi) — mat en un coup, puis l’épreuve du mat avec la dame', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  await page.evaluate(() => localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify({ actif: true, cours: Object.fromEntries(['echec', 'sortir', 'interdit', 'roque', 'passant', 'mat'].map((id) => [`2:${id}`, { etoiles: 3, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 }])), examens: { 1: true } })));
  await page.goto('./#/regles');
  const r = page.locator('#page-regles');
  await r.locator('[data-mo-monde="2"]').click();
  await expect(page).toHaveURL(/#\/regles\/2$/);
  await expect(r.locator('[data-mo-cours]')).toHaveCount(11);
  await r.locator('[data-mo-cours="mat1"]').click();
  await r.locator('[data-mo-suivant]').click();
  await expect(r.locator('h1 + p')).toContainText('Exercice 1 sur 6');
  // Position lue sur l'échiquier, mat trouvé par chess.js, puis joué au doigt.
  const coup = await page.evaluate(async () => {
    const { Chess } = await import('./vendor/chess.js');
    const rangs = [];
    for (let rg = 8; rg >= 1; rg--) {
      let ligne = ''; let vide = 0;
      for (const f of 'abcdefgh') {
        const pc = document.querySelector(`#page-regles [data-mo-board] [data-sq="${f}${rg}"] .piece`);
        const m = pc && /^([wb])([KQRBNP])$/.exec(pc.dataset.key || "");
        if (!m) { vide++; continue; }
        if (vide) { ligne += vide; vide = 0; }
        ligne += m[1] === 'w' ? m[2] : m[2].toLowerCase();
      }
      rangs.push(ligne + (vide || ''));
    }
    const trait = document.querySelector('#page-regles [data-mo-consigne]').textContent.includes('Noirs') ? 'b' : 'w';
    const fen = `${rangs.join('/')} ${trait} - - 0 1`;
    const ok = new Chess(fen).moves({ verbose: true }).filter((m) => m.san.endsWith('#'));
    return ok.find((m) => !m.promotion) || ok[0];
  });
  const b = r.locator('[data-mo-board]');
  await b.locator(`[data-sq="${coup.from}"]`).click();
  await b.locator(`[data-sq="${coup.to}"]`).click();
  if (coup.promotion) await page.locator('[data-p="q"]').click();
  await expect(r.locator('[data-mo-fb]')).toHaveText('Bravo !');
  await expect(r.locator('h1 + p')).toContainText('Exercice 2 sur 6');
  // Épreuve : roi et dame contre le roi seul de l'ordinateur.
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('coach-echecs:mondes-v1'));
    for (const id of ['echec', 'sortir', 'interdit', 'roque', 'passant', 'mat', 'mat1', 'pat', 'nulles', 'fin', 'dame']) d.cours[`2:${id}`] = { etoiles: 3, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 };
    d.examensExos = { 2: true };
    localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify(d));
  });
  await page.goto('./#/regles');
  await page.goto('./#/regles/2');
  await expect(r.locator('[data-mo-examen]')).toContainText('mat avec la dame');
  await r.locator('[data-mo-examen]').click();
  await expect(r.locator('h1')).toHaveText('Mat avec la dame');
  await expect(b.locator('.piece')).toHaveCount(3);
  await expect(r.locator('[data-mo-compteur]')).toContainText('0 / 40');
  // Bouton « Aide » : une flèche verte sur un bon coup.
  await r.locator('[data-mo-aide]').click();
  await expect(b.locator('.arrow-best')).toHaveCount(1);
  // La dame s'avance sans protection : le roi noir la prend, plus de mat possible.
  await b.locator('[data-sq="d1"]').click();
  await b.locator('[data-sq="d4"]').click();
  await expect(r.locator('[data-mo-compteur]')).toContainText('1 / 40');
  await expect(r.locator('[data-mo-fb]')).toContainText('a pris ta dame');
  await expect(r.locator('[data-mo-rejouer]')).toBeVisible();
});

test('Apprendre à jouer : monde 3 (ne rien donner) — prendre la pièce gratuite, puis l’épreuve des 12 coups', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  const fait = { etoiles: 3, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 };
  await page.evaluate((f) => localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify({ actif: true, introVue: true, rangeeVue: 5, cours: Object.fromEntries(['attaque', 'defendue', 'abri'].map((id) => [`3:${id}`, f])), examens: { 1: true, 2: true } })), fait);
  await page.goto('./#/regles');
  const r = page.locator('#page-regles');
  await expect(r.locator('[data-mo-rangee="5"]')).toBeVisible();
  await r.locator('[data-mo-monde="3"]').click();
  await expect(r.locator('[data-mo-cours]')).toHaveCount(6);
  await r.locator('[data-mo-cours="gratuite"]').click();
  for (let i = 0; i < 2; i++) await r.locator('[data-mo-suivant]').click();
  await expect(r.locator('h1 + p')).toContainText('Exercice 1 sur 6');
  // Position lue sur l'échiquier ; la pièce gratuite est trouvée par chess.js, puis prise au doigt.
  const coup = await page.evaluate(async () => {
    const { Chess } = await import('./vendor/chess.js');
    const M = await import('./js/mondes-core.js');
    const rangs = [];
    for (let rg = 8; rg >= 1; rg--) {
      let ligne = ''; let vide = 0;
      for (const f of 'abcdefgh') {
        const pc = document.querySelector(`#page-regles [data-mo-board] [data-sq="${f}${rg}"] .piece`);
        const m = pc && /^([wb])([KQRBNP])$/.exec(pc.dataset.key || "");
        if (!m) { vide++; continue; }
        if (vide) { ligne += vide; vide = 0; }
        ligne += m[1] === 'w' ? m[2] : m[2].toLowerCase();
      }
      rangs.push(ligne + (vide || ''));
    }
    const fen = `${rangs.join('/')} w - - 0 1`;
    const ok = new Chess(fen).moves({ verbose: true }).filter((m) => M.coupConvient('gratuite', fen, m));
    return ok.find((m) => !m.promotion) || ok[0]; // une promotion ouvrirait le choix de la pièce
  });
  const b = r.locator('[data-mo-board]');
  await b.locator(`[data-sq="${coup.from}"]`).click();
  await b.locator(`[data-sq="${coup.to}"]`).click();
  if (coup.promotion) await page.locator('[data-p="q"]').click();
  await expect(r.locator('[data-mo-fb]')).toHaveText('Bravo !');
  // Épreuve : 12 coups sans rien donner, le matériel est compté.
  await page.evaluate((f) => {
    const d = JSON.parse(localStorage.getItem('coach-echecs:mondes-v1'));
    for (const id of ['attaque', 'defendue', 'abri', 'gratuite', 'echange', 'verifie']) d.cours[`3:${id}`] = f;
    d.examensExos = { 3: true };
    localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify(d));
  }, fait);
  await page.goto('./#/regles');
  await page.goto('./#/regles/3');
  await r.locator('[data-mo-examen]').click();
  await expect(r.locator('h1')).toHaveText('Ne rien donner');
  await expect(r.locator('[data-mo-compteur]')).toContainText('0 / 12');
  await expect(r.locator('[data-mo-compteur]')).toContainText('Points : 0');
  await b.locator('[data-sq="e1"]').click();
  await b.locator('[data-sq="g1"]').click(); // petit roque
  await expect(r.locator('[data-mo-compteur]')).toContainText('1 / 12');
  await expect(b.locator('.sq.last')).toHaveCount(2);
});

test('Apprendre à jouer : mondes 4 et 5 — sortir une pièce, la fourchette, puis les épreuves', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  const fait = { etoiles: 3, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 };
  await page.evaluate(() => localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify({ actif: true, introVue: true, rangeeVue: 6, cours: {}, examens: { 1: true, 2: true, 3: true } })));
  await page.goto('./#/regles');
  const r = page.locator('#page-regles');
  const b = r.locator('[data-mo-board]');
  const lire = (trait) => page.evaluate(async (t) => {
    const rangs = [];
    for (let rg = 8; rg >= 1; rg--) {
      let ligne = ''; let vide = 0;
      for (const f of 'abcdefgh') {
        const pc = document.querySelector(`#page-regles [data-mo-board] [data-sq="${f}${rg}"] .piece`);
        const m = pc && /^([wb])([KQRBNP])$/.exec(pc.dataset.key || "");
        if (!m) { vide++; continue; }
        if (vide) { ligne += vide; vide = 0; }
        ligne += m[1] === 'w' ? m[2] : m[2].toLowerCase();
      }
      rangs.push(ligne + (vide || ''));
    }
    return `${rangs.join('/')} ${t} - - 0 1`;
  }, trait);
  const jouer = async (special) => {
    const fen = await lire('w');
    const coup = await page.evaluate(async ([f, sp]) => {
      const { Chess } = await import('./vendor/chess.js');
      const M = await import('./js/mondes-core.js');
      const ok = new Chess(f).moves({ verbose: true }).filter((m) => M.coupConvient(sp, f, m));
      return ok.find((m) => !m.promotion) || ok[0];
    }, [fen, special]);
    await b.locator(`[data-sq="${coup.from}"]`).click();
    await b.locator(`[data-sq="${coup.to}"]`).click();
  if (coup.promotion) await page.locator('[data-p="q"]').click();
    await expect(r.locator('[data-mo-fb]')).toHaveText('Bravo !');
  };
  // Monde 4 : sortir un cavalier ou un fou.
  await r.locator('[data-mo-monde="4"]').click();
  await expect(r.locator('[data-mo-cours]')).toHaveCount(5);
  await page.evaluate((f) => { const d = JSON.parse(localStorage.getItem('coach-echecs:mondes-v1')); d.cours['4:centre'] = f; localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify(d)); }, fait);
  await page.goto('./#/regles'); await page.goto('./#/regles/4');
  await r.locator('[data-mo-cours="developper"]').click();
  for (let i = 0; i < 2; i++) await r.locator('[data-mo-suivant]').click();
  await jouer('developpe');
  // Monde 5 : la fourchette.
  await page.evaluate((f) => {
    const d = JSON.parse(localStorage.getItem('coach-echecs:mondes-v1'));
    for (const id of ['centre', 'developper', 'roquer', 'berger', 'conseils']) d.cours[`4:${id}`] = f;
    d.examens[4] = true;
    localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify(d));
  }, fait);
  await page.goto('./#/regles');
  await r.locator('[data-mo-monde="5"]').click();
  await expect(r.locator('[data-mo-cours]')).toHaveCount(5);
  await r.locator('[data-mo-cours="fourchette"]').click();
  for (let i = 0; i < 2; i++) await r.locator('[data-mo-suivant]').click();
  await jouer('fourchette');
  // Épreuves : le début de partie (avec sa liste) et le mat de l'escalier.
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('coach-echecs:mondes-v1')); delete d.examens[4]; d.examensExos = { 4: true, 5: true }; localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify(d)); });
  await page.goto('./#/regles'); await page.goto('./#/regles/4');
  await r.locator('[data-mo-examen]').click();
  await expect(r.locator('h1')).toHaveText('Un bon début');
  await expect(r.locator('[data-mo-compteur]')).toContainText('Cavaliers 0/2');
  await b.locator('[data-sq="g1"]').click();
  await b.locator('[data-sq="f3"]').click();
  await expect(r.locator('[data-mo-compteur]')).toContainText('Cavaliers 1/2');
  await page.evaluate((f) => { const d = JSON.parse(localStorage.getItem('coach-echecs:mondes-v1')); d.examens[4] = true; for (const id of ['fourchette', 'clouage', 'couloir', 'escalier', 'melange']) d.cours[`5:${id}`] = f; localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify(d)); }, fait);
  await page.goto('./#/regles'); await page.goto('./#/regles/5');
  await r.locator('[data-mo-examen]').click();
  await expect(r.locator('h1')).toHaveText('Le mat de l’escalier');
  await expect(b.locator('.piece')).toHaveCount(4);
});

test('routine juste : hors ligne + « je perds au temps » → Rush dans l’appli ; 4 h → blocs réalistes et temps libre affiché', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/maison');
  const profil = async (p) => page.evaluate(async (pr) => {
    const m = await import('./js/routine-core.js');
    localStorage.setItem('coach-echecs:mon-repertoire', JSON.stringify(['londres', 'ck']));
    m.enregistrer({ jours: {}, profil: m.normaliserProfil(pr) });
  }, p);
  await profil({ temps: 10, objectif: 'points', besoins: ['temps'], horsLigne: true });
  await page.goto('./#/entrainement');
  await page.reload();
  const r = page.locator('[data-routine]');
  await r.evaluate((d) => { d.open = true; });
  await expect(r.locator('[data-routine-item="vitesse"]')).toContainText('Vitesse : 1 série de punitions');
  await expect(r.locator('[data-routine-rush]')).toBeVisible();
  await expect(r.locator('[data-routine-libre]')).toHaveCount(0);
  await profil({ temps: 240, objectif: 'tournoi', besoins: ['pieges'], sites: ['lichess'], cadences: ['blitz'] });
  await page.reload();
  await r.evaluate((d) => { d.open = true; });
  await expect(r.locator('[data-routine-item="rapide"]')).toContainText('5 parties de Blitz');
  await expect(r.locator('[data-routine-libre]')).toContainText('temps libre');
});

test('« ne plus donner de pièces » au-dessus de 1200 : pas de parcours débutant ; la 1re leçon tout de suite ; PGN/FEN affichés', async ({ page }) => {
  await setup(page);
  await page.goto('./#/ouvertures');
  await depart(page, { cote: 't4', objectif: 'pieces' });
  const ch = page.locator('#page-ouvertures');
  await choisir(page, ['italienne']);
  await ch.locator('[data-choix-next]').click();
  await choisir(page, ['francaise']);
  await ch.locator('[data-choix-next]').click();
  await expect(page).toHaveURL(/#\/entrainement$/);
  await expect(page.locator('#page-entrainement [data-lecon-simple]')).toBeVisible();
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('coach-echecs:parcours-v1')) || '{}').propose).not.toBe(true);
  // La cote règle aussi l'ordinateur (Difficile = niveau 4) et les mats (Difficile).
  const st = await page.evaluate(() => ({ e: JSON.parse(localStorage.getItem('coach-echecs:entrainement') || '{}'), n: JSON.parse(localStorage.getItem('coach-echecs:niveaux-v1') || '{}') }));
  expect(st.e.sfNiveau).toBe('4');
  expect(st.n.finales).toBe('difficile');
  // 1200–1500+ : détails techniques affichés (prefs-core).
  expect(await page.evaluate(() => document.documentElement.dataset.tech)).toBe('on');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('coach-echecs:prefs-v1'))).level).toBe(4);
});

test('« Ta prochaine étape » : à la fin de l’exercice lancé depuis l’Accueil, retour à l’Accueil', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/maison');
  await page.evaluate(async () => {
    localStorage.setItem('coach-echecs:mon-repertoire', JSON.stringify(['londres', 'ck']));
    const m = await import('./js/routine-core.js');
    // Leçon du jour déjà faite : la prochaine étape (ordre leçon → exercices → partie) = les problèmes.
    m.enregistrer({ jours: { [m.jour()]: { faits: ['theorie'] } }, profil: m.normaliserProfil({ temps: 20, objectif: 'points', besoins: ['pieces'], sites: ['lichess'], cadences: ['blitz'] }) });
  });
  await page.reload();
  const carte = page.locator('[data-m-suite]');
  await expect(carte.locator('[data-m-titre]')).toContainText('problème');
  await carte.click();
  await expect(page).toHaveURL(/#\/entrainement$/);
  await page.locator('#page-entrainement [data-quit]').click();
  await expect(page).toHaveURL(/#\/maison$/);
  await expect(page.locator('#page-maison [data-m-suite]')).toBeVisible();
  // Lancé depuis l'onglet S'entraîner, on y reste.
  await page.click('.tabs [data-page="entrainement"]');
  await page.locator('[data-routine-problemes]').click();
  await page.locator('#page-entrainement [data-quit]').click();
  await expect(page).toHaveURL(/#\/entrainement$/);
});

test('écrans vides @mobile : Mes parties, Profil et Positions de mes parties expliquent quoi faire, sans faux chiffre', async ({ page }) => {
  await setup(page);
  await page.addInitScript(() => localStorage.setItem('coach-echecs:mon-repertoire', JSON.stringify({ ids: ['gd'], auto: false, at: Date.now() })));
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.goto('./#/parties');
  const promesse = page.locator('#page-parties [data-games-vide]');
  await expect(promesse).toContainText('Tes parties, revues coup par coup');
  await expect(promesse.locator('li')).toHaveCount(3);
  await page.locator('#page-parties .pgn-paste > summary').click();
  await expect(page.locator('#page-parties .pgn-paste')).toHaveAttribute('open', '');
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.goto('./#/progression');
  await expect(page.locator('.pg-jours .pg-jour')).toHaveCount(7);
  await expect(page.locator('.pg-jour.auj')).toHaveCount(1);
  await expect(page.locator('[data-pg-premier]')).toBeVisible();
  await expect(page.locator('[data-progres] .pg-badge')).toHaveCount(0);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.goto('./#/entrainement');
  await page.locator('[data-tuile="entrainer"]').first().click();
  await page.locator('[data-reelles-pro] > summary').click(); // formule gratuite : bloc Pro replié
  const vide = page.locator('[data-reelles-vide]');
  await expect(vide).toContainText('Tes erreurs deviendront tes exercices');
  await expect(vide.locator('a[href="#/parties"]')).toBeVisible();
});

test('page d’une ouverture en 3 onglets : Leçons (Miguel, prochaine leçon), Pièges (mini-échiquiers), Variantes', async ({ page }) => {
  await setup(page, { existant: true });
  await page.addInitScript(() => localStorage.setItem('coach-echecs:apprendre-v1', JSON.stringify({ onglet: 'lecons' })));
  await page.goto('./#/repertoire/o');
  const onglets = page.locator('[data-rep-onglets]');
  await expect(onglets.locator('[data-onglet]')).toHaveCount(3);
  await expect(onglets.locator('[data-onglet="lecons"]')).toHaveAttribute('aria-selected', 'true');
  const chemin = page.locator('[data-rep-chemin]');
  await expect(chemin.locator('[data-prof]')).toContainText('Ta prochaine leçon');
  await expect(chemin.locator('.rep-etape.actu')).toHaveCount(1);
  await expect(page.locator('.rep-table')).toHaveCount(0);
  await onglets.locator('[data-onglet="pieges"]').click();
  const pieges = page.locator('[data-rep-pieges] .rep-piege');
  await expect(pieges.first()).toBeVisible();
  await expect(pieges.first().locator('.sq')).toHaveCount(64);
  await expect(pieges.first().locator('.mini-fleche')).toHaveCount(1);
  // Un piège ouvre sa variante dans l’onglet Variantes ; l’onglet choisi est gardé.
  await pieges.first().click();
  await expect(onglets.locator('[data-onglet="variantes"]')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.rep-table')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coach-echecs:apprendre-v1')).onglet)).toBe('variantes');
  await onglets.locator('[data-onglet="lecons"]').click();
  await chemin.locator('[data-lecon-ouvrir]').first().click();
  await expect(page).toHaveURL(/#\/entrainement/);
});

test('Rangs du Pion au Roi : carte de l’Accueil, écran « Tu passes … » une seule fois, échelle du Profil', async ({ page }) => {
  await page.route(/https:\/\/(lichess\.org|explorer\.lichess\.org|raw\.githubusercontent\.com)\//, (r) => r.abort());
  await page.addInitScript(() => {
    globalThis.__testRangs = true;
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      localStorage.setItem('coach-echecs:mon-repertoire', JSON.stringify(['londres', 'caro-kann']));
      localStorage.setItem('coach-echecs:xp-v1', JSON.stringify({ total: 570, jours: {}, badges: {}, objectif: 50 }));
      localStorage.setItem('coach-echecs:rang-v1', JSON.stringify({ vu: 3 })); // dernier rang vu : Cavalier I
      sessionStorage.setItem('e2e-init', '1');
    }
  });
  await page.goto('./#/maison');
  const carte = page.locator('#page-maison [data-rang-carte]');
  await expect(carte).toContainText('Cavalier II');
  await expect(carte).toContainText('30 points');
  await expect(carte.locator('img')).toHaveAttribute('src', /verre\/wN\.webp/);
  // Montée Cavalier I → II : l'écran de fête, une seule fois.
  await expect(page.locator('dialog.dlg-rang [data-rang-fete]')).toHaveText('Tu passes Cavalier II !');
  await page.locator('dialog.dlg-rang [data-rang-ok]').click();
  await expect(page.locator('dialog.dlg-rang')).toHaveCount(0);
  await carte.click();
  await expect(page).toHaveURL(/#\/progression/);
  const ech = page.locator('[data-rangs]');
  await expect(ech).toBeInViewport(); // on arrive directement sur « Mes rangs »
  await expect(ech.locator('[data-rang-piece="N"]')).toContainText('Cavalier II · 570 points');
  await expect(ech.locator('[data-rang-piece="P"]')).toContainText('Atteint');
  await expect(ech.locator('[data-rang-piece="K"]')).toContainText('à 7 200 points');
  await page.waitForTimeout(600);
  await expect(page.locator('dialog.dlg-rang')).toHaveCount(0);
});

test('Apprendre à jouer : écran « Monde validé » (coche, étoiles, pion, Miguel, monde suivant)', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  await page.evaluate(() => {
    const f = (e) => ({ etoiles: e, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 });
    const cours = { '1:echiquier': f(3), '1:tour': f(2), '1:fou': f(2) };
    localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify({ actif: true, introVue: true, rangeeVue: 2, cours, examens: { 1: true } }));
  });
  await page.goto('./#/regles/valide/1');
  const r = page.locator('#page-regles');
  await expect(r.locator('[data-mo-valide]')).toContainText('Monde 1 validé');
  await expect(r.locator('[data-mo-etoiles]')).toHaveAttribute('data-mo-etoiles', '1'); // moyenne des cours (non faits = 1)
  await expect(r.locator('[data-mo-rangee="4"]')).toBeAttached();
  await expect(r.locator('[data-mo-bulle]')).toContainText('Bravo, tu as validé le monde 1 ! Maintenant, on passe au monde 2 : le roi.');
  await expect(r.locator('[data-mo-recap]')).toContainText('Épreuve : faire mat avec la dame');
  await expect(r.locator('.mo-fin')).toHaveClass(/go4/, { timeout: 8000 });
  await r.locator('[data-mo-ok]').click();
  await expect(page).toHaveURL(/#\/regles\/2$/);
  await expect(r.locator('h1')).toContainText('Monde 2');
});

test('Ouvertures surprises : rangée à part dans Apprendre (Blancs et Noirs mélangés), absente de l’écran de choix et de mes ouvertures', async ({ page }) => {
  await setup(page, { existant: true });
  await page.addInitScript(() => localStorage.setItem('coach-echecs:apprendre-v1', JSON.stringify({ onglet: 'lecons' })));
  await page.goto('./#/repertoire');
  const rang = page.locator('[data-rep-surprises]');
  await expect(rang.locator('h2')).toHaveText('Ouvertures surprises');
  await expect(rang.locator('.rep-carte')).toHaveCount(6);
  await expect(rang.locator('.rep-carte').first()).toContainText('(Noirs)');
  await expect(rang.locator('.rep-carte').nth(1)).toContainText('(Blancs)');
  await expect(page.locator('[data-rep-cartes] [data-view="stafford"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  await rang.locator('[data-view="stafford"]').click();
  await expect(page).toHaveURL(/#\/repertoire\/o\/stafford/);
  await expect(page.locator('.rep-ouv-tete h1')).toHaveText('Gambit Stafford');
  await page.locator('[data-rep-chemin] [data-lecon-ouvrir]').first().click();
  await expect(page).toHaveURL(/#\/entrainement/);
  // L’écran de choix ne propose pas les ouvertures surprises.
  await page.goto('./#/ouvertures');
  await expect(page.locator('#page-ouvertures')).toBeVisible();
  await expect(page.locator('#page-ouvertures')).not.toContainText('Stafford');
});

test('débutants contre l’ordinateur : niveau Découverte par défaut, sans chiffres, coup interdit expliqué', async ({ page }) => {
  await setup(page, { existant: true });
  await page.addInitScript(() => localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify({ actif: true, cours: { '1:pion': 3 } })));
  await page.goto('./#/entrainement/jouer');
  await expect(page.locator('[data-sf-niveau]')).toHaveValue('0');
  await page.locator('[data-sf-start]').click();
  const partie = page.locator('[data-partie-sf]');
  await expect(partie.locator('h2')).toContainText('Miguel tranquille · niveau 0');
  await partie.locator('[data-sq="g1"]').click();
  await partie.locator('[data-sq="g3"]').click();
  await expect(partie.locator('[role=status]')).toContainText('Le Cavalier saute en « L »');
  await partie.locator('[data-sq="e2"]').click();
  await partie.locator('[data-sq="e4"]').click();
  await expect(page.locator('[data-status]')).toContainText('À toi', { timeout: 30000 });
  await expect(page.locator('[data-sf-eval-num]')).toHaveText('');
});

test('Apprendre à jouer : monde 2 — petit rappel du monde 1 et antisèche, sortir de l’échec de n’importe quelle façon', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  await page.evaluate(() => localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify({ actif: true, introVue: true, cours: { '2:echec': { etoiles: 3, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 } }, examens: { 1: true } })));
  await page.goto('./#/regles/2');
  const r = page.locator('#page-regles');
  await expect(r.locator('[data-mo-antiseche] li')).toHaveCount(11);
  await expect(r.locator('[data-mo-rappel]')).toHaveCount(0); // un cours du monde 2 est déjà fait
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('coach-echecs:mondes-v1')); d.cours = {}; localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify(d)); });
  await page.goto('./#/regles');
  await page.goto('./#/regles/2');
  await r.locator('[data-mo-rappel]').click();
  await expect(r.locator('h1')).toHaveText('Rappel du monde 1');
  await expect(r.locator('h1 + p')).toContainText('Exercice 1 sur 6');
  // Sortir de l'échec : n'importe quel coup permis est juste, et Miguel dit quelle façon on a utilisée.
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('coach-echecs:mondes-v1')); d.cours['2:echec'] = { etoiles: 3, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 }; localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify(d)); });
  page.on('dialog', (d) => d.accept());
  await page.goto('./#/regles');
  await page.goto('./#/regles/2');
  await r.locator('[data-mo-cours="sortir"]').click();
  for (let i = 0; i < 3; i++) await r.locator('[data-mo-suivant]').click();
  await expect(r.locator('[data-mo-consigne]')).toContainText('Les 3 façons marchent');
  const coup = await page.evaluate(async () => {
    const { Chess } = await import('./vendor/chess.js');
    const sq = [...document.querySelectorAll('#page-regles [data-mo-board] [data-sq] .piece')].map((p) => p.parentElement.dataset.sq);
    const pieces = {};
    document.querySelectorAll('#page-regles [data-mo-board] [data-sq]').forEach((s) => { const pc = s.querySelector('.piece'); if (pc) pieces[s.dataset.sq] = pc.dataset.key; });
    // Reconstitue la position (trait aux Blancs) et prend le premier coup permis.
    const rows = [];
    for (let r = 8; r >= 1; r--) { let row = ''; let vide = 0; for (const f of 'abcdefgh') { const k = pieces[f + r]; if (!k) { vide++; continue; } if (vide) { row += vide; vide = 0; } row += k[0] === 'w' ? k[1] : k[1].toLowerCase(); } if (vide) row += vide; rows.push(row); }
    const c = new Chess(`${rows.join('/')} w - - 0 1`);
    const m = c.moves({ verbose: true })[0];
    return { from: m.from, to: m.to, n: sq.length };
  });
  await r.locator(`[data-mo-board] [data-sq="${coup.from}"]`).click();
  await r.locator(`[data-mo-board] [data-sq="${coup.to}"]`).click();
  await expect(r.locator('[data-mo-fb]')).toContainText('Ton roi n’est plus en échec');
});

test('Apprendre à jouer : dans le cours de la tour, la pièce saute sur ses cases, puis tous les points apparaissent', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  await page.evaluate(() => localStorage.setItem('coach-echecs:mondes-v1', JSON.stringify({ actif: true, introVue: true, cours: { '1:echiquier': { etoiles: 3, fait: '2026-12-01', prochaine: '2099-01-01', reussites: 0 } }, examens: {} })));
  await page.goto('./#/regles/1');
  const r = page.locator('#page-regles');
  await r.locator('[data-mo-cours="tour"]').click();
  await expect(r.locator('[data-mo-board] .mo-vol')).toHaveCount(1);
  // La page défile pendant l'animation : la pièce reste sur l'échiquier (retour du testeur, 24 déc.).
  await page.evaluate(() => window.scrollBy(0, 200));
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(400);
    const dedans = await page.evaluate(() => {
      const v = document.querySelector('[data-mo-board] .mo-vol'); const b = document.querySelector('[data-mo-board]');
      if (!v) return true;
      const a = v.getBoundingClientRect(), c = b.getBoundingClientRect();
      return a.left >= c.left - 2 && a.top >= c.top - 2 && a.right <= c.right + 2 && a.bottom <= c.bottom + 2;
    });
    expect(dedans).toBe(true);
  }
  await expect(r.locator('[data-mo-board] .mo-vol')).toHaveCount(0, { timeout: 10000 });
  await expect(r.locator('[data-mo-board] .mo-point')).toHaveCount(14);
  // Toucher l'échiquier rejoue l'animation.
  await r.locator('[data-mo-board] [data-sq="a1"]').click();
  await expect(r.locator('[data-mo-board] .mo-vol')).toHaveCount(1);
});

test('Parcours débutant : 9 étapes, l’idée avec Miguel, 5 problèmes, match de 20 coups contre Miguel et bilan', async ({ page }) => {
  test.setTimeout(300000);
  await setup(page);
  await page.goto('./#/parcours');
  const P = page.locator('#page-parcours');
  await expect(P.locator('[data-pa-etape]')).toHaveCount(9);
  await expect(P.locator('[data-pa-etape="menace"]')).toBeDisabled();
  await P.locator('[data-pa-etape="check-list"]').click();
  await expect(page).toHaveURL(/#\/parcours\/check-list$/);
  // Les 3 temps se font dans l'ordre qu'on veut ; l'ordre conseillé (l'idée d'abord) est surligné.
  await expect(P.locator('[data-pa-temps="pb"]')).toBeEnabled();
  await expect(P.locator('[data-pa-temps="idee"]')).toHaveClass(/actu/);
  // 1. L'idée : 3 écrans avec Miguel et l'échiquier.
  await P.locator('[data-pa-temps="idee"]').click();
  await expect(P.locator('[data-pa-texte]')).toContainText('Question 1');
  await expect(P.locator('[data-pa-board] .board-arrows line')).toHaveCount(2);
  await P.locator('[data-pa-suivant]').click();
  await expect(P.locator('[data-pa-texte]')).toContainText('Question 2');
  await P.locator('[data-pa-suivant]').click();
  await expect(P.locator('[data-pa-suivant]')).toHaveText('Aux problèmes');
  await P.locator('[data-pa-suivant]').click();
  // 2. Cinq problèmes de la banque du parcours (solution affichée : ils comptent quand même).
  for (let i = 1; i <= 5; i++) {
    await expect(P.locator('[data-head]')).toContainText(`${i} / 5`, { timeout: 10000 });
    await expect(P.locator('[data-status]')).toContainText('Il a joué', { timeout: 10000 });
    await P.locator('[data-solution]').click();
    await expect(P.locator('[data-next]')).toBeVisible({ timeout: 15000 });
    await P.locator('[data-next]').click();
  }
  await expect(P.locator('[data-pa-msg]')).toContainText('Place au match');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('coach-echecs:debutant-v1'))).pb['check-list']).toHaveLength(5);
  // 3. Le match : Miguel tranquille, 20 coups, puis le bilan (étoiles + moments).
  await P.locator('[data-pa-temps="match"]').click();
  await expect(P.locator('[data-pa-regle]')).toContainText('20 coups');
  await P.locator('[data-pa-jouer]').click();
  await expect(P.locator('[data-partie-sf] h2')).toContainText('Miguel tranquille');
  await expect(P.locator('[data-mg-bulle]')).not.toBeEmpty();
  const st = P.locator('[data-status]');
  for (let i = 0; i < 30 && !(await P.locator('[data-pa-bilan]').count()); i++) {
    await expect(st.or(P.locator('[data-pa-bilan]'))).toContainText(/À toi|Bilan|★|☆/, { timeout: 30000 });
    if (await P.locator('[data-pa-bilan]').count()) break;
    const coup = await page.evaluate(async () => {
      const { Chess } = await import('./vendor/chess.js');
      const { estDonnee } = await import('./js/miguel-core.js');
      const rangs = [];
      for (let rg = 8; rg >= 1; rg--) {
        let ligne = ''; let vide = 0;
        for (const f of 'abcdefgh') {
          const pc = document.querySelector(`#page-parcours [data-board] [data-sq="${f}${rg}"] .piece`);
          const m = pc && /^([wb])([KQRBNP])$/.exec(pc.dataset.key || '');
          if (!m) { vide++; continue; }
          if (vide) { ligne += vide; vide = 0; }
          ligne += m[1] === 'w' ? m[2] : m[2].toLowerCase();
        }
        rangs.push(ligne + (vide || ''));
      }
      const c = new Chess(`${rangs.join('/')} w - - 0 1`);
      const tous = c.moves({ verbose: true }).filter((m) => !m.promotion);
      const surs = tous.filter((m) => !estDonnee(c.fen(), m));
      return (surs.find((m) => m.captured) || surs[0] || tous[0]);
    });
    if (!coup) break;
    await P.locator(`[data-board] [data-sq="${coup.from}"]`).click();
    await P.locator(`[data-board] [data-sq="${coup.to}"]`).click();
    await expect(st.or(P.locator('[data-pa-bilan]'))).not.toContainText('À toi de jouer.', { timeout: 10000 }).catch(() => {});
  }
  const bilan = P.locator('[data-pa-bilan]');
  await expect(bilan).toBeVisible({ timeout: 60000 });
  await expect(bilan.locator('.pa-etoiles')).toHaveText(/^[★☆]{3}$/);
  await expect(bilan).toContainText(/Pièces données|Aucune pièce donnée/);
  const d = JSON.parse(await page.evaluate(() => localStorage.getItem('coach-echecs:debutant-v1')));
  // Le match est noté (0 à 3 étoiles : le résultat dépend des coups au hasard de Miguel, le robot du test peut perdre).
  expect([0, 1, 2, 3]).toContain(d.match['check-list'].etoiles);
  // Retour à l'étape : le match est noté ; « Rejouer le match » toujours possible.
  await expect(P.locator('[data-pa-rejouer]')).toBeVisible();
  await P.locator('[data-pa-etape]').click();
  await expect(P.locator('[data-pa-temps="match"]')).toContainText(/★|☆/);
});

test('page cachée Testeur : aller directement au monde 3, à l’étape « Tour » du parcours (match), à Miguel débloqué', async ({ page }) => {
  await setup(page);
  await page.goto('./#/testeur');
  await page.click('[data-t="m3"]');
  await expect(page).toHaveURL(/#\/regles\/3$/);
  await expect(page.locator('#page-regles [data-mo-cours="attaque"]')).toBeVisible();
  await page.goto('./#/testeur');
  await page.selectOption('[data-t-etape]', 'tour');
  await page.click('[data-t="pmatch"]');
  await expect(page).toHaveURL(/#\/parcours\/tour$/);
  await expect(page.locator('#page-parcours [data-pa-temps="match"]')).toBeVisible();
  await page.goto('./#/testeur');
  await page.click('[data-t="miguel"]');
  await expect(page.locator('[data-mg-version]:not([disabled])')).toHaveCount(6);
  // Jamais la formule Pro.
  expect(await page.evaluate(() => localStorage.getItem('coach-echecs:pro'))).toBeNull();
});

test('parcours : un match différent par étape (mat en 2 depuis une vraie position, plan coché, menaces)', async ({ page }) => {
  await setup(page);
  const P = page.locator('#page-parcours');
  // Étape 8 : départ d'une vraie position (base Lichess CC0), consigne « mat en 2 » et coup de Miguel affiché.
  await page.goto('./#/testeur');
  await page.selectOption('[data-t-etape]', 'mat-2');
  await page.click('[data-t="pmatch"]');
  await expect(P.locator('[data-pa-temps="match"]')).toContainText('mat en 2');
  await P.locator('[data-pa-temps="match"]').click();
  await expect(P.locator('[data-pa-regle]')).toContainText('mat en 2');
  await P.locator('[data-pa-jouer]').click();
  await expect(P.locator('[data-pa-suivi]')).toContainText(/Miguel vient de jouer .+ Trouve le mat en 2 coups/);
  await expect(P.locator('[data-partie-sf] [data-status]')).toContainText('À toi');
  // Étape 7 : la liste du plan, vide au départ, se coche quand je sors un Cavalier… seulement quand les deux sont sortis.
  await page.goto('./#/testeur');
  await page.selectOption('[data-t-etape]', 'plan');
  await page.click('[data-t="pmatch"]');
  await P.locator('[data-pa-temps="match"]').click();
  await P.locator('[data-pa-jouer]').click();
  await expect(P.locator('[data-pa-suivi] [data-plan="false"]')).toHaveCount(3);
  // Étape 2 : le panneau des menaces.
  await page.goto('./#/testeur');
  await page.selectOption('[data-t-etape]', 'menace');
  await page.click('[data-t="pmatch"]');
  await P.locator('[data-pa-temps="match"]').click();
  await P.locator('[data-pa-jouer]').click();
  await expect(P.locator('[data-pa-suivi]')).toContainText('Ses menaces');
});

test('ami Dimitry : carte dans « Contre Miguel », il ouvre au Gambit dame (Blancs) et répond en Sicilienne (Noirs)', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/entrainement/jouer');
  await expect(page.locator('[data-mg-ami="vincent"] svg[data-perso="vincent"]')).toBeVisible(); // Vincent, à côté de Dimitry
  await page.locator('[data-mg-ami="dimitry"]').click();
  await expect(page.locator('[data-mg-ami="dimitry"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-mg-version].actif')).toHaveCount(0);
  await expect(page.locator('[data-sf-niveau-champ]')).toBeHidden(); // son niveau à lui
  await page.locator('[data-sf-camp="b"]').click();
  await page.locator('[data-sf-start]').click();
  const partie = page.locator('[data-partie-sf]');
  await expect(partie.locator('h2')).toContainText('Dimitry · niveau inspiré de Dimitry');
  await expect(partie.locator('[data-perso="dimitry"]').first()).toBeVisible();
  await expect(page.locator('[data-status]')).toContainText('Dimitry a joué', { timeout: 30000 });
  await expect(page.locator('[data-status]')).toContainText('d4');
  await partie.locator('[data-sq="d7"]').click();
  await partie.locator('[data-sq="d5"]').click();
  await expect(page.locator('[data-status]')).toContainText('c4', { timeout: 30000 });
  await expect(partie.locator('[data-mg-bulle]')).toHaveText('Ok, moi je joue le Gambit dame !');
  // Avec les Blancs : 1.e4, Dimitry répond c5.
  page.once('dialog', (d) => d.accept());
  await partie.locator('[data-sf-reglages]').click();
  await expect(page.locator('[data-mg-ami="dimitry"]')).toHaveAttribute('aria-pressed', 'true'); // choix gardé
  await page.locator('[data-sf-camp="w"]').click();
  await page.locator('[data-sf-start]').click();
  await partie.locator('[data-sq="e2"]').click();
  await partie.locator('[data-sq="e4"]').click();
  await expect(page.locator('[data-status]')).toContainText('c5', { timeout: 30000 });
});

test('Parties légendaires : carte dans Apprendre, liste, devine les coups du champion, bilan avec étoiles et source', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/repertoire');
  await page.locator('[data-rep-legendes]').click();
  await expect(page).toHaveURL(/#\/legendes$/);
  const P = page.locator('#page-legendes');
  await expect(P.locator('.lg-liste .lg-carte')).toHaveCount(30);
  await P.locator('[data-lg-tri]').selectOption('recent');
  await expect(P.locator('.lg-liste .lg-annee').first()).toHaveText('2020');
  await P.locator('[data-lg-joueur]').selectOption('Garry Kasparov');
  const nk = await P.locator('.lg-liste .lg-carte').count();
  expect(nk).toBeGreaterThan(1);
  await expect(P.locator('.lg-liste .lg-carte').first()).toContainText('Kasparov');
  await P.locator('[data-lg-joueur]').selectOption('');
  await P.locator('[data-lg-epoque="femmes"]').click();
  await expect(P.locator('.lg-liste .lg-carte')).toHaveCount(6);
  await P.locator('.lg-liste .lg-carte').first().click();
  await expect(page).toHaveURL(/#\/legendes\/.+/);
  const n = await P.locator('.lg-etape').textContent().then((t) => Number(/sur (\d+)/.exec(t)[1]));
  for (let i = 0; i < n; i++) {
    await expect(P.locator('[data-lg-coup]')).toHaveCount(3);
    await P.locator('[data-lg-coup]').first().click();
    await expect(P.locator('.lg-retour')).toBeVisible();
    await expect(P.locator('.lg-coup.ok')).toHaveCount(1);
    await P.locator('[data-lg-suite]').click();
  }
  await expect(P.locator('.lg-bilan')).toContainText(`sur ${n} coups trouvés`);
  await expect(P.locator('.lg-bilan a[href^="https://lichess.org/study/"]')).toHaveCount(1);
  await P.locator('[data-lg-revoir]').click();
  await P.locator('[data-lg-nav]').nth(2).click();
  await expect(P.locator('.lg-q')).toContainText('1.');
  await page.goto('./#/legendes');
  await expect(P.locator('.lg-fait').first()).toBeVisible(); // la partie jouée porte ses étoiles
});

test('Pense comme un maître : carte dans Apprendre, série de 5 positions, 3 plans, bon plan montré, progression par thème', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/repertoire');
  await page.locator('[data-rep-maitre]').click();
  await expect(page).toHaveURL(/#\/maitre$/);
  const P = page.locator('#page-maitre');
  await expect(P.locator('.mt-themes li')).toHaveCount(8);
  await P.locator('[data-mt-serie]').click();
  for (let i = 0; i < 5; i++) {
    await expect(P.locator('[data-mt-plan]')).toHaveCount(3);
    await P.locator('[data-mt-plan]').first().click();
    await expect(P.locator('.mt-plan.ok')).toHaveCount(1);
    await expect(P.locator('.lg-retour')).toContainText('a joué');
    await P.locator('[data-mt-suite]').click();
  }
  await expect(P.locator('.lg-bilan')).toContainText('sur 5 bons plans');
  await P.locator('[data-mt-accueil]').click();
  await expect(P.locator('.lg-progres')).toContainText('sur 40 positions réussies');
});

test('Gagner en Blitz : carte dans Apprendre, leçon avec Miguel, exercice chronométré (je réfléchis / je joue vite), bilan', async ({ page }) => {
  await setup(page, { existant: true });
  await page.goto('./#/repertoire');
  await page.locator('[data-rep-blitz]').click();
  await expect(page).toHaveURL(/#\/blitz$/);
  const P = page.locator('#page-blitz');
  await expect(P.locator('.bz-lecon')).toHaveCount(5);
  await P.locator('.bz-go').click();
  await expect(P.locator('.prof')).toContainText('pendule');
  for (let i = 0; i < 3; i++) await P.locator('[data-bz-suivant]').click();
  await expect(P.locator('[data-bz-chrono]')).toBeVisible();
  // 1re position : on répond ; 2e : on laisse filer le temps (« Trop tard ! »).
  await P.locator('[data-bz-rep]').first().click();
  await expect(P.locator('.lg-retour')).toContainText('Stockfish');
  await P.locator('[data-bz-suite]').click();
  await expect(P.locator('.lg-retour')).toContainText('Trop tard', { timeout: 9000 });
  for (let i = 2; i < 6; i++) { await P.locator('[data-bz-suite]').click(); await P.locator('[data-bz-rep]').first().click(); }
  await P.locator('[data-bz-suite]').click();
  await expect(P.locator('.lg-bilan')).toContainText('sur 6 bonnes réponses');
  await P.locator('[data-bz-cours]').click();
  await expect(P.locator('.bz-score')).toHaveCount(1); // essai noté (réussie seulement à partir de 4 sur 6)
});
