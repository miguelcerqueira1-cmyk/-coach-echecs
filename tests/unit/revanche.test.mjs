import test from 'node:test';
import assert from 'node:assert/strict';
import { lire, ecrire, entreeDe, noterRate, composer, finirTour, objectif, estBattue, duree, ecart, RATES_MAX, KEY } from '../../site/js/revanche-core.js';
import { lireLocal } from '../../site/js/puzzles-core.js';

const memoire = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const E = (id) => [id, '1rr3k1/3bppbp/3p1np1/1B1N4/P2BP3/5P2/P2R2PP/R5K1 b - - 0 21', 'd7b5 d5e7 g8f8 e7c8', 906];

test('entreeDe : un problème joué redevient une entrée de banque relisible', () => {
  const p = lireLocal(E('00BNd'));
  const e = entreeDe(p);
  assert.deepEqual(e, E('00BNd'));
  assert.equal(lireLocal(e).solution.join(' '), 'd5e7 g8f8 e7c8');
  assert.equal(entreeDe({ id: 'x' }), null);
});

test('noterRate : sans doublon, le plus récent en dernier, plafonné, pas ceux de la série en cours', () => {
  let d = lire(memoire());
  d = noterRate(d, E('a'));
  d = noterRate(d, E('b'));
  d = noterRate(d, E('a'));
  assert.deepEqual(d.rates.map((e) => e[0]), ['b', 'a']);
  for (let i = 0; i < RATES_MAX + 5; i++) d = noterRate(d, E(`p${i}`));
  assert.equal(d.rates.length, RATES_MAX);
  const s = { ...lire(memoire()), serie: { entrees: [E('z')], tours: [] } };
  assert.equal(noterRate(s, E('z')).rates.length, 0);
});

test('composer : les ratés les plus récents, complétés par des problèmes de ton niveau', () => {
  let d = lire(memoire());
  for (const id of ['a', 'b', 'c']) d = noterRate(d, E(id));
  let demande = null;
  const r = composer(d, 5, (n, exclus) => { demande = { n, exclus: [...exclus] }; return [E('a'), E('x'), E('y'), E('w')]; });
  assert.equal(demande.n, 2);
  assert.deepEqual(r.serie.entrees.map((e) => e[0]), ['c', 'b', 'a', 'x', 'y']);
  assert.equal(r.serie.nRates, 3);
  assert.equal(r.rates.length, 0);
  const r2 = composer(r, 2);
  assert.equal(r2.serie.entrees.length, 0);
});

test('tours : objectif = moitié du tour 1, série battue = tout réussi sous l\'objectif, +1 série battue', () => {
  const st = memoire();
  let d = composer(lire(st), 2, () => [E('a'), E('b')]);
  assert.equal(objectif(d.serie), null);
  let r = finirTour(d, { ms: 600000, ok: 2 });
  assert.equal(r.battue, false); // le tour 1 ne peut pas battre la série
  assert.equal(r.gain, null);
  assert.equal(objectif(r.d.serie), 300000);
  r = finirTour(r.d, { ms: 290000, ok: 1, rates: ['b'] });
  assert.equal(r.battue, false); // un raté
  assert.equal(r.gain, 310000);
  assert.equal(estBattue(r.d.serie, { ms: 310000, ok: 2 }), false); // trop lent
  r = finirTour(r.d, { ms: 250000, ok: 2 });
  assert.equal(r.battue, true);
  assert.equal(r.d.serie, null);
  assert.equal(r.d.battues, 1);
  ecrire(r.d, st);
  assert.equal(JSON.parse(st.getItem(KEY)).battues, 1);
});

test('duree / ecart : affichage des temps', () => {
  assert.equal(duree(372000), '6:12');
  assert.equal(duree(5000), '0:05');
  assert.equal(ecart(173000), '2 min 53');
  assert.equal(ecart(-42000), '42 s');
});
