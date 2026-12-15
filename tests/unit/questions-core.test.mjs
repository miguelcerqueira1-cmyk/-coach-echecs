import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialiser, prochaine, repondue, reporter, appliquer, lire, ORDRE } from '../../site/js/questions-core.js';

const memoire = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('rien à demander tant que le questionnaire n’est pas fini', () => {
  assert.equal(prochaine(memoire()), null);
});

test('les questions arrivent une à la fois, dans l’ordre', () => {
  const s = memoire();
  initialiser(s);
  assert.equal(prochaine(s), ORDRE[0]);
  repondue('temps', s);
  assert.equal(prochaine(s), 'besoins');
  repondue('besoins', s);
  repondue('jeu', s);
  assert.equal(prochaine(s), null);
});

test('« Plus tard » : la question revient le lendemain', () => {
  const s = memoire();
  initialiser(s);
  const auj = new Date(2026, 11, 15, 10);
  reporter('temps', s, auj);
  assert.equal(prochaine(s, auj), 'besoins');
  assert.equal(prochaine(s, new Date(2026, 11, 16, 10)), 'temps');
  assert.deepEqual(lire(s).aDemander, ORDRE);
});

test('les réponses remplissent le profil de la routine', () => {
  const p = { temps: 15, sites: [], cadences: [], horsLigne: true, objectif: 'points' };
  assert.equal(appliquer(p, 'temps', 30).temps, 30);
  assert.deepEqual(appliquer(p, 'besoins', ['pieges']).besoins, ['pieges']);
  const j = appliquer(p, 'jeu', { horsLigne: false, sites: ['lichess'], cadences: ['blitz'] });
  assert.equal(j.horsLigne, false);
  assert.deepEqual(j.sites, ['lichess']);
  assert.equal(j.objectif, 'points');
});
