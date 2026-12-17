import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { indexDuJour, entreeDuJour, lireEtat, noterEtat, annonce, jourLocal } from '../../site/js/probleme-jour-core.js';

const memoire = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('Problème du jour : un problème par jour, change le lendemain, revient après un an', () => {
  const j1 = new Date(2026, 11, 17, 9);
  const j1soir = new Date(2026, 11, 17, 23, 59);
  const j2 = new Date(2026, 11, 18, 0, 1);
  assert.equal(indexDuJour(j1), indexDuJour(j1soir));
  assert.notEqual(indexDuJour(j1), indexDuJour(j2));
  assert.equal(indexDuJour(new Date(2026, 0, 1)), 0);
  assert.ok(indexDuJour(new Date(2025, 11, 31)) >= 0); // avant l'origine : jamais négatif
  assert.equal(entreeDuJour([], j1), null);
  assert.equal(entreeDuJour(['a', 'b', 'c'], new Date(2026, 0, 2)), 'b');
});

test('Problème du jour : le premier essai compte, l’état s’efface le lendemain', () => {
  const s = memoire();
  const d = new Date(2026, 11, 17, 10);
  assert.equal(lireEtat(s, d), null);
  noterEtat('abc', false, s, d);
  noterEtat('abc', true, s, d); // réussi après un échec : reste « fait », pas « réussi »
  assert.deepEqual(lireEtat(s, d), { jour: jourLocal(d), id: 'abc', reussi: false, fait: true });
  assert.equal(lireEtat(s, new Date(2026, 11, 18, 8)), null);
});

test('Problème du jour : annonce de Miguel (FR + EN)', () => {
  assert.equal(annonce('mateIn3', 'Mat en 3'), 'Mat en 3.');
  assert.equal(annonce('fork', 'Fourchette'), 'Thème : Fourchette.');
  assert.equal(annonce('fork', 'Fork', true), 'Theme: Fork.');
});

test('Problème du jour : fichier de données (366 problèmes valides, sources CC0)', () => {
  const d = JSON.parse(readFileSync(new URL('../../site/data/problemes-jour.json', import.meta.url), 'utf8'));
  assert.equal(d.licence, 'CC0');
  assert.equal(d.problemes.length, 366);
  for (const [id, fen, coups, rating, theme] of d.problemes) {
    assert.ok(id && fen.split(' ').length === 6 && coups.split(' ').length >= 2 && Number(rating) > 0 && theme);
  }
});
