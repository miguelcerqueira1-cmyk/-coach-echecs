import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIMITES, lireQuota, restant, compter, QUOTA_KEY } from '../../site/js/quota-core.js';

const memoire = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('formule gratuite : 15 problèmes, 3 finales, 3 séries de Réflexes par jour', () => {
  assert.deepEqual(LIMITES, { problemes: 15, finales: 3, reflexes: 3, puzzleRush: 3, erreurs: 5, drapeau: 3 });
});

test('compter puis bloquer à la limite ; Pro sans limite', () => {
  const st = memoire();
  const now = new Date(2026, 11, 4, 10);
  assert.equal(restant('finales', { storage: st, now }), 3);
  assert.equal(compter('finales', { storage: st, now }), 2);
  compter('finales', { storage: st, now });
  compter('finales', { storage: st, now });
  assert.equal(restant('finales', { storage: st, now }), 0);
  assert.equal(compter('finales', { storage: st, now }), 0, 'jamais en dessous de zéro');
  assert.equal(restant('problemes', { storage: st, now }), 15, 'compteurs séparés');
  assert.equal(restant('finales', { pro: true, storage: st, now }), Infinity);
  assert.equal(compter('reflexes', { pro: true, storage: st, now }), Infinity);
  assert.equal(restant('reflexes', { storage: st, now }), 3, 'Pro ne consomme rien');
});

test('le lendemain, tout revient', () => {
  const st = memoire();
  compter('problemes', { n: 15, storage: st, now: new Date(2026, 11, 4, 23, 50) });
  assert.equal(restant('problemes', { storage: st, now: new Date(2026, 11, 4, 23, 59) }), 0);
  assert.equal(restant('problemes', { storage: st, now: new Date(2026, 11, 5, 0, 5) }), 15);
  assert.equal(lireQuota(st, new Date(2026, 11, 5)).problemes, 0);
  // Nouveau jour : chaque type a son compteur à 0 (bug du 18 déc. : « erreurs » absent → restant NaN, bloqué à tort).
  for (const k of Object.keys(LIMITES)) assert.equal(restant(k, { storage: st, now: new Date(2026, 11, 6) }), LIMITES[k], k);
});

test('stockage illisible : on repart de zéro', () => {
  const st = memoire();
  st.setItem(QUOTA_KEY, '{oups');
  assert.equal(restant('problemes', { storage: st }), 15);
});
