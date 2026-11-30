// Étapes 5 et 6 : objectif de cote (départ, avancement, atteint), rappel quotidien (heure, une fois
// par jour, pas après une séance), défi partagé (lien, position après l'erreur, verdict), avis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creer, avancement, coteDe, lire as lireObjectif } from '../../site/js/objectif-core.js';
import { estDu, message, capacite, heureValide, jourLocal } from '../../site/js/rappels-core.js';
import { lireLien, lien, defiDe, verdict, numerote } from '../../site/js/defi-core.js';
import { messageAvis } from '../../site/js/aide.js';

test('objectif : la cote actuelle devient le départ, cible au-dessus, avancement réel', () => {
  const o = creer({ site: 'lichess', perf: 'blitz', cible: '1200', actuel: 1042, now: new Date('2026-11-30T10:00:00Z') });
  assert.deepEqual(o, { site: 'lichess', perf: 'blitz', cible: 1200, depart: 1042, debut: '2026-11-30' });
  assert.throws(() => creer({ site: 'lichess', perf: 'blitz', cible: 1000, actuel: 1042 }));
  assert.throws(() => creer({ site: 'lichess', perf: 'blitz', cible: 1200, actuel: null }));
  assert.deepEqual(avancement(o, 1121), { depart: 1042, actuel: 1121, cible: 1200, reste: 79, gagne: 79, pct: 50, atteint: false });
  assert.equal(avancement(o, 1000).pct, 0);
  assert.equal(avancement(o, 1250).atteint, true);
  assert.equal(avancement(o, 1250).pct, 100);
  assert.equal(avancement(o, null), null);
  assert.equal(coteDe([{ id: 'rapid', actuel: 1240 }, { id: 'blitz', actuel: 1042 }], 'blitz'), 1042);
  const st = { getItem: () => JSON.stringify({ site: 'x', perf: 'blitz', cible: 1, depart: 0 }) };
  assert.equal(lireObjectif(st), null);
});

test('rappel : dû après l’heure choisie, une seule fois par jour, jamais après une séance du jour', () => {
  const soir = new Date(2026, 10, 30, 19, 30);
  const matin = new Date(2026, 10, 30, 8, 0);
  const c = { actif: true, heure: '19:00', dernier: '' };
  assert.equal(estDu(c, soir, []), true);
  assert.equal(estDu(c, matin, []), false);
  assert.equal(estDu({ ...c, actif: false }, soir, []), false);
  assert.equal(estDu({ ...c, dernier: jourLocal(soir) }, soir, []), false);
  assert.equal(estDu(c, soir, [jourLocal(soir)]), false);
  assert.equal(heureValide('07:45'), true);
  assert.equal(heureValide('25:00'), false);
  assert.match(message().texte, /routine du jour/);
  assert.match(message({ aRevoir: 3 }).texte, /^3 position/);
  assert.equal(capacite({ notification: true, ios: true, installee: false }), 'ios-navigateur');
  assert.equal(capacite({ notification: true, ios: true, installee: true }), 'notif');
  assert.equal(capacite({ notification: false }), 'aucune');
});

test('défi : lien, position après l’erreur, coup de la ligne ou mat accepté', () => {
  assert.deepEqual(lireLien('#/defi/vie-fc4-cxe4/p'), { id: 'vie-fc4-cxe4', genre: 'p' });
  assert.equal(lireLien('#/defi/'), null);
  assert.equal(lien({ origin: 'https://x.io', pathname: '/app/', id: 'a-b', genre: 'g', langue: 'en' }), 'https://x.io/app/?lang=en#/defi/a-b/g');
  const data = JSON.parse(readFileSync('site/data/repertoire.json', 'utf8'));
  const e = data.entries.find((x) => x.id === 'vie-fc4-cxe4');
  const d = defiDe(e, 'p');
  assert.equal(d.trait, 'w');
  assert.equal(d.erreur.san, 'Nxb5');
  assert.equal(d.attendu.uci, 'h5f7');
  assert.equal(verdict(d, 'h5f7'), 'ok');
  assert.equal(verdict(d, 'b3f7'), 'ko');
  assert.equal(defiDe(e, 'g'), null);
  assert.equal(numerote('Nxb5', 11, (s) => s.replace('N', 'C')), '6…Cxb5');
  // Chaque punition et chaque piège publiés donnent un défi jouable.
  for (const x of data.entries) for (const g of ['p', 'g']) {
    if (!x[g === 'p' ? 'punition' : 'piege']) continue;
    const df = defiDe(x, g);
    assert.ok(df && verdict(df, df.attendu.uci) === 'ok', `${x.id} ${g}`);
  }
});

test('avis : note et texte dans le message, aucune donnée personnelle', () => {
  const m = messageAvis({ note: 4, texte: 'Super appli', build: 'abc1234' });
  assert.match(m, /★★★★☆ \(4\/5\)/);
  assert.match(m, /Super appli/);
  assert.match(m, /Version : abc1234/);
});

test('formule gratuite : Rush limité par jour, fiches gratuites de mes ouvertures comptées', async () => {
  const { partiesDuJour } = await import('../../site/js/rush-core.js');
  const now = new Date(2026, 10, 30, 20, 0);
  const hier = new Date(2026, 10, 29, 20, 0);
  assert.equal(partiesDuJour({ parties: [{ date: now.toISOString() }, { date: hier.toISOString() }, { date: now.toISOString() }] }, now), 2);
  const { fichesDeMesOuvertures } = await import('../../site/js/pro.js');
  const m = fichesDeMesOuvertures({ gd: ['gd-orthodoxe', 'gd-ff4', 'gd-echange', 'gd-tarrasch'], ck: ['ck-classique', 'ck-x'] }, ['gd', 'ck', 'inconnu']);
  assert.deepEqual(m, { reps: ['gd', 'ck'], toutes: 6, gratuites: 4 });
});
