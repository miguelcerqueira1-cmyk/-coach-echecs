// Formule Gratuit / Pro (site/js/pro.js) : marque, verrous, fenêtre BlitzRefute Pro.
// Les autres fichiers de tests tournent en formule Pro.
import { test, expect } from '@playwright/test';

async function setup(page, { pro = false } = {}) {
  await page.route(/https:\/\/(lichess\.org|raw\.githubusercontent\.com)\//, (r) => r.abort());
  await page.addInitScript((p) => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.clear();
      localStorage.setItem('coach-echecs:apprendre-v1', JSON.stringify({ onglet: 'variantes' })); // ces tests lisent la liste des variantes
      localStorage.setItem('coach-echecs:reglages:v1', JSON.stringify({ budget: 'rapide', autoExplain: false }));
      if (p) localStorage.setItem('coach-echecs:pro', '{"pro":true}');
      sessionStorage.setItem('e2e-init', '1');
    }
  }, pro);
}

test('formule gratuite : marque, 3 variantes ouvertes, contenu Pro verrouillé, fenêtre Pro', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await expect(page.locator('h1')).toHaveText('BlitzRefute');
  await expect(page.locator('#plan-pill')).toHaveText('Gratuit');
  await expect(page.locator('#btn-pro')).toBeVisible();
  // Répertoire : la ligne principale est ouverte, une autre fiche est verrouillée.
  await page.goto('./#/repertoire');
  await expect(page.locator('tr[data-id="gd-orthodoxe"]:not([data-locked]) [data-test="gd-orthodoxe"]')).toBeVisible();
  // 3 fiches gratuites par ouverture : gd-orthodoxe, gd-ff4, gd-echange ; la Tarrasch est Pro.
  await expect(page.locator('tr[data-id="gd-echange"]:not([data-locked])')).toBeVisible();
  const locked = page.locator('tr[data-id="gd-tarrasch"][data-locked]');
  await expect(locked).toContainText('🔒 Pro');
  await expect(locked.locator('[data-test]')).toHaveCount(0);
  // Formule gratuite : les variantes Pro sont rangées dans un dernier groupe replié.
  await page.click('#page-repertoire [data-groupe-pro] [data-groupe-btn]');
  await locked.locator('[data-choisir]').click();
  await locked.locator('[data-unlock]').click();
  const dlg = page.locator('#dlg-pro');
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('fait partie de BlitzRefute Pro');
  await expect(dlg).toContainText('Réflexes : coups douteux à punir');
  await expect(dlg.locator('[data-pro-soon]')).toContainText('Le paiement en ligne ouvre bientôt');
  // Code d'accès inconnu : refusé, rien n'est débloqué.
  await dlg.locator('.pro-code summary').click();
  await dlg.locator('[data-pro-code]').fill('MAUVAIS');
  await dlg.locator('[data-pro-form] button').click();
  await expect(dlg.locator('[data-pro-msg]')).toContainText('Code non reconnu.');
  await dlg.locator('[data-pro-close]').click();
  expect(await page.evaluate(() => localStorage.getItem('coach-echecs:pro'))).toBeNull();
  // Entraînement : Réflexes anti-trash ouverts sur les fiches gratuites, leçon de base ouverte, leçon Pro verrouillée.
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="reflexes"]');
  await expect(page.locator('[data-zone="reflexes"]').first()).toBeVisible();
  await page.click('[data-trash]');
  await expect(page.locator('#page-entrainement [data-quit]')).toBeVisible();
  await expect(dlg).toBeHidden();
  await page.click('#page-entrainement [data-quit]');
  await page.goto('./#/repertoire');
  await page.click('[data-mes-lecons]');
  await page.click('[data-course="gd"]');
  // Formule gratuite : les leçons gratuites d'abord, la ligne principale en tête.
  await expect(page.locator('.course-item [data-lesson]').first()).toHaveAttribute('data-lesson', 'gd-orthodoxe');
  await expect(page.locator('[data-lesson="gd-tarrasch"]')).toHaveText('🔒 Pro');
  await page.click('[data-lesson="gd-orthodoxe"]');
  await page.click('[data-ls-jouer]');
  await expect(page.locator('[data-lecon-simple="gd-orthodoxe"]')).toContainText('Ta mission');
});

test('formule Pro : badge Pro, bouton d’achat masqué, toutes les fiches ouvertes', async ({ page }) => {
  await setup(page, { pro: true });
  await page.goto('./#/repertoire');
  await expect(page.locator('#plan-pill')).toHaveText('Pro');
  await expect(page.locator('#btn-pro')).toBeHidden();
  await expect(page.locator('tr[data-locked]')).toHaveCount(0);
  await expect(page.locator('tr[data-id="gd-echange"]:not([data-locked])')).toHaveCount(1);
});

test('formule gratuite : comparatif Gratuit / Pro dans la fenêtre Pro et aperçu des fiches verrouillées', async ({ page }) => {
  await setup(page);
  await page.goto('./#/repertoire');
  const locked = page.locator('tr.locked-card').first();
  await page.click('#page-repertoire [data-groupe-pro] [data-groupe-btn]');
  await locked.locator('[data-choisir]').click();
  await expect(locked.locator('.locked-teaser')).toContainText('Leçon pas à pas');
  await locked.locator('.unlock-btn').click();
  const dlg = page.locator('#dlg-pro');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('.pro-compare')).toContainText('Réflexes chronométrés (coups douteux)');
  await expect(dlg.locator('.pro-compare tfoot')).toContainText('29 €');
  await expect(dlg).toContainText('sans abonnement');
});

test('accueil : le panier ouvre la boutique (comparatif Gratuit / Pro)', async ({ page }) => {
  await setup(page);
  await page.goto('./#/maison');
  await page.locator('#page-maison [data-m-panier]:visible, #btn-pro:visible').first().click();
  await expect(page).toHaveURL(/#\/boutique$/);
  const bq = page.locator('#page-boutique');
  await expect(bq.locator('.pro-compare')).toContainText('Partie contre Stockfish');
  await expect(bq).toContainText('accès à vie');
  await expect(bq.locator('[data-bq-bientot]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('pages légales : mentions, conditions de vente, confidentialité (brouillon tant qu’une info de l’éditeur manque)', async ({ page }) => {
  await setup(page);
  await page.goto('./#/moteur');
  await page.goto('./#/progression');
  await page.locator('footer a[href="#/legal/cgv"]').click();
  await expect(page.locator('#page-legal')).toContainText('Conditions générales de vente');
  await expect(page.locator('#page-legal')).toContainText('Stripe');
  await expect(page.locator('#page-legal')).toContainText('Version provisoire');
  await page.locator('#page-legal a[href="#/legal/confidentialite"]').click();
  await expect(page.locator('#page-legal')).toContainText('Politique de confidentialité');
  await page.locator('#page-legal a[href="#/legal/mentions"]').click();
  await expect(page.locator('#page-legal')).toContainText('Hébergement');
});

test('formule gratuite : de quoi essayer (S’entraîner sur les fiches gratuites, 3 Rush par jour) ; fenêtre Pro courte et personnalisée', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  // S'entraîner : ouvert sur les fiches gratuites (pas de fenêtre Pro).
  await page.click('[data-tuile="entrainer"]');
  await expect(page.locator('[data-zone="entrainer"] .gratuit-note').first()).toContainText('3 variantes gratuites de chaque ouverture');
  await page.click('[data-lines]');
  await expect(page.locator('#dlg-pro')).toBeHidden();
  await expect(page.locator('#page-entrainement [data-quit]')).toBeVisible();
  const ids = await page.evaluate(() => (window.__coach.training.drill?.entries || []).map((e) => e.id));
  expect(ids.length).toBeGreaterThan(0);
  expect(ids.every((id) => ['gd-orthodoxe', 'gd-ff4', 'gd-echange', 'ck-classique', 'ck-avance-short', 'ck-avance-tal'].includes(id))).toBe(true);
  await page.click('#page-entrainement [data-quit]');
  // Rush : 3 parties gratuites par jour, puis la fenêtre Pro.
  await page.evaluate(() => {
    const now = new Date().toISOString();
    localStorage.setItem('coach-echecs:rush-v1', JSON.stringify({ best: 4, parties: [{ date: now, score: 1 }, { date: now, score: 4 }, { date: now, score: 2 }] }));
  });
  await page.reload();
  await page.click('[data-tuile="reflexes"]');
  await expect(page.locator('[data-rush-gratuit]')).toContainText('encore 0 aujourd’hui');
  await page.click('[data-rush]');
  const dlg = page.locator('#dlg-pro');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('[data-pro-reason]')).toContainText('Plus de 3 parties de Rush par jour');
  // Fenêtre courte : mes ouvertures en chiffres réels, garantie, « Préviens-moi », comparatif replié.
  await expect(dlg.locator('.pro-perso')).toContainText('Gambit Dame, Défense Caro-Kann');
  await expect(dlg.locator('.pro-perso')).toContainText(/6 variantes gratuites → \d+ avec Pro/);
  await expect(dlg.locator('.pro-garantie')).toContainText('14 jours');
  await expect(dlg.locator('[data-pro-prevenir]')).toHaveAttribute('href', /^mailto:blitzrefute@gmail\.com\?subject=/);
  await expect(dlg.locator('[data-pro-comparatif]')).not.toHaveAttribute('open', '');
  expect(await dlg.evaluate((d) => d.scrollTop)).toBe(0);
});

test('formule gratuite : limites par jour (problèmes, finales, Réflexes) ; Pro sans limite ; journée faite → explorer l’appli', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  await page.click('[data-tuile="plus"]');
  // Tous les thèmes de problèmes ouverts (plus de 🔒), 15 par jour.
  await page.click('[data-pb-menu-item="theme"]');
  await expect(page.locator('[data-pb-tuile]').first()).toBeVisible();
  await page.click('[data-pb-retour]');
  await expect(page.locator('[data-problemes] .lock-badge')).toHaveCount(0);
  // Compteur du jour bien visible sous le Mélange (maquette DQvWMEYcG8bV6nR2oKpZcT).
  await expect(page.locator('[data-quota="problemes"]')).toContainText('Aujourd’hui0 / 15');
  await expect(page.locator('[data-quota="problemes"]')).toContainText('Gratuit : 15 problèmes par jour. Pro : sans limite.');
  await expect(page.locator('[data-quota="finales"]')).toContainText('3 finales par jour (encore 3 aujourd’hui)');
  await expect(page.locator('[data-finales] .lock-badge')).toHaveCount(0);
  // Limites atteintes aujourd'hui : message « reviens demain », rien ne se lance.
  await page.evaluate(() => {
    const d = new Date();
    const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    localStorage.setItem('coach-echecs:quota-v1', JSON.stringify({ jour, problemes: 15, finales: 3, reflexes: 3 }));
  });
  await page.reload();
  await page.click('[data-tuile="plus"]');
  // Journée faite : Miguel félicite, Mélange grisé « De nouveau ouvert demain », tuiles pâles, plus de compteur.
  await expect(page.locator('[data-pb-fin]')).toContainText('Bravo, ta journée est faite !');
  await expect(page.locator('[data-pb-fin] [data-pb-pro]')).toBeVisible();
  await expect(page.locator('[data-pb-start]')).toContainText('De nouveau ouvert demain');
  await expect(page.locator('[data-quota="problemes"]')).toHaveCount(0);
  await expect(page.locator('.pb-tuile.pb-pause')).not.toHaveCount(0);
  const dlg = page.locator('#dlg-pro');
  await page.click('[data-pb-start]');
  await expect(dlg.locator('[data-pro-dose]')).toContainText('tes 15 problèmes du jour');
  await expect(dlg.locator('[data-pro-dose]')).toContainText('Reviens demain');
  await dlg.locator('button[aria-label="Fermer la fenêtre"]').first().click();
  await page.click('[data-pb-menu-item="finales"]');
  await page.click('[data-finales] [data-finale-id]');
  await expect(dlg.locator('[data-pro-dose]')).toContainText('tes 3 finales du jour');
  await dlg.locator('button[aria-label="Fermer la fenêtre"]').first().click();
  // Milieu de partie : sans limite par jour, fiches gratuites seulement ; ce que Pro ajoute est montré.
  await expect(page.locator('[data-milieu-hub] [data-milieu-pro]')).toContainText(/\d+ positions gratuites · \d+ avec Pro/);
  await page.click('[data-tuile="reflexes"]');
  await page.click('[data-trash]');
  await expect(dlg.locator('[data-pro-dose]')).toContainText('tes 3 séries de Réflexes du jour');
  await dlg.locator('button[aria-label="Fermer la fenêtre"]').first().click();
  // Routine du jour toute cochée : « Ta journée est faite », des idées pour explorer, pas de « Continuer ».
  await page.evaluate(async () => {
    const m = await import('./js/routine-core.js');
    let d = m.charger();
    if (!m.profilDe(d)) d = { ...d, profil: m.normaliserProfil({ temps: 20, sites: ['lichess'], cadences: ['blitz'] }) };
    const date = m.jour();
    for (const b of m.blocsDuJour(date, m.profilDe(d)).blocs) d = m.cocher(d, date, b.id, true);
    m.enregistrer(d);
  });
  await page.reload();
  const j = page.locator('[data-journee]').first();
  await expect(j).toContainText('Ta journée est faite');
  await expect(j.locator('[data-journee="decouvrir"]')).toBeVisible();
  await expect(j.locator('[data-journee="problemes"]')).toHaveCount(0); // plus de problèmes gratuits aujourd'hui
  await expect(j.locator('[data-journee="ordi"]')).toContainText('sans limite');
  await expect(page.locator('[data-continuer]')).toHaveCount(0);
  // Accueil : la carte verte annonce la journée faite.
  await page.goto('./#/maison');
  await expect(page.locator('.m-suite-sur')).toHaveText('Ta journée est faite ✔');
  await page.goto('./#/entrainement');
  await page.locator('[data-journee="decouvrir"]').click();
  await expect(page).toHaveURL(/#\/decouvrir$/);
});

test('Réflexes anti-trash : 3 séries par jour, chacune différente (toutes mes ouvertures, même en gratuit)', async ({ page }) => {
  await setup(page);
  await page.goto('./#/entrainement');
  const series = [];
  for (let i = 0; i < 3; i++) {
    await page.click('[data-tuile="reflexes"]');
    if (!(await page.locator('[data-trash]').isVisible())) await page.click('[data-tuile="reflexes"]');
    await page.click('[data-trash]');
    await expect(page.locator('#page-entrainement [data-quit]')).toBeVisible();
    series.push(await page.evaluate(() => (window.__coach.training.drill?.entries || []).map((e) => e.id)));
    await page.click('#page-entrainement [data-quit]');
  }
  const pool = await page.evaluate(() => window.__coach.training.idsRush().length);
  expect(pool).toBeGreaterThan(5);
  expect(series[0].length).toBeGreaterThan(0);
  // Pas deux fois les mêmes exercices tant qu'il en reste de nouveaux.
  for (let i = 1; i < 3; i++) {
    const avant = new Set(series.slice(0, i).flat());
    const neufs = series[i].filter((id) => !avant.has(id)).length;
    expect(neufs).toBe(Math.min(series[i].length, Math.max(0, pool - avant.size)));
  }
});

test('essai Pro de 7 jours : bouton dans la boutique, pastille sur l’Accueil, bilan une seule fois à la fin', async ({ page }) => {
  await setup(page);
  await page.addInitScript(() => { if (!localStorage.getItem('coach-echecs:mon-repertoire')) localStorage.setItem('coach-echecs:mon-repertoire', JSON.stringify({ ids: ['londres'] })); });
  await page.route('**/config.json', async (r) => { const res = await r.fetch(); r.fulfill({ response: res, json: { ...(await res.json()), apiUrl: 'https://api.essai.test' } }); });
  let appels = 0;
  await page.route('https://api.essai.test/v1/licence/essai', (r) => {
    appels++;
    const debut = Date.now();
    r.fulfill({ json: { essai: true, debut, fin: debut + 7 * 86400000, jeton: 'jeton.essai', expire: new Date(debut + 7 * 86400000).toISOString() } });
  });
  await page.goto('./#/boutique');
  const bq = page.locator('#page-boutique');
  await expect(bq.locator('[data-essai]')).toContainText('Essayer 7 jours gratuits');
  await expect(bq.locator('[data-essai]')).toContainText('Sans carte bancaire');
  await bq.locator('[data-essai]').click();
  const d = page.locator('dialog.dlg-essai');
  await expect(d).toContainText('Ton essai Pro commence');
  expect(appels).toBe(1);
  await d.locator('[data-essai-go]').click();
  await expect(page).toHaveURL(/#\/repertoire/);
  // Pendant l'essai : Pro actif, pastille sur l'Accueil, l'achat reste proposé dans la boutique.
  await page.goto('./#/maison');
  await expect(page.locator('[data-m-essai]')).toContainText('Pro · essai, encore 7 jours');
  await page.goto('./#/boutique');
  await expect(bq.locator('[data-bq-essai]')).toContainText('encore 7 jours');
  await expect(bq.locator('[data-essai]')).toHaveCount(0);
  // Fin de l'essai (horloge avancée en reculant les dates) : bilan une seule fois, retour au gratuit.
  await page.evaluate(() => {
    const avant = Date.now() - 8 * 86400000;
    const l = JSON.parse(localStorage.getItem('coach-echecs:licence'));
    localStorage.setItem('coach-echecs:licence', JSON.stringify({ ...l, expire: new Date(avant + 7 * 86400000).toISOString() }));
    const e = JSON.parse(localStorage.getItem('coach-echecs:essai-v1'));
    localStorage.setItem('coach-echecs:essai-v1', JSON.stringify({ ...e, debut: avant, fin: avant + 7 * 86400000 }));
  });
  await page.goto('./#/maison');
  await expect(d).toContainText('Ton essai Pro est terminé');
  await expect(d.locator('[data-essai-bilan]')).toBeHidden(); // rien fait pendant l'essai : pas de « 0 »
  await expect(d).toContainText('Pro t’attend quand tu veux');
  await d.locator('[data-essai-fermer]').click();
  await expect(d).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('coach-echecs:licence'))).toBeNull();
  await page.goto('./#/boutique');
  await expect(bq.locator('[data-essai]')).toHaveCount(0); // un seul essai par appareil
  await expect(page.locator('dialog.dlg-essai')).toHaveCount(0); // bilan montré une seule fois
});
