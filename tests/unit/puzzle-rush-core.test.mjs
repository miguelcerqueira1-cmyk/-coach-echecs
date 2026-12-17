import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cible, choisir, enregistrer, lire, derniers, chrono, MODES, KEY } from '../../site/js/puzzle-rush-core.js';

const banque = JSON.parse(readFileSync(new URL('../../site/data/problemes-rush.json', import.meta.url))).problemes;
const memoire = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('Puzzle Rush : difficulté qui monte, du très facile au très dur, sans doublon', () => {
  assert.equal(cible(0), 450);
  assert.ok(cible(10) > cible(5));
  assert.equal(cible(500), 2350);
  const vus = new Set();
  const notes = [];
  for (let i = 0; i < 40; i++) {
    const p = choisir(banque, i, vus, () => 0.5);
    assert.ok(p, `problème ${i}`);
    assert.ok(!vus.has(p.id));
    vus.add(p.id);
    notes.push(p.rating);
    assert.ok(Math.abs(p.rating - cible(i)) <= 60, `problème ${i} : ${p.rating} pour ${cible(i)}`);
    assert.ok(p.solution.length >= 1 && p.solution.length <= 5);
  }
  assert.ok(notes[0] < 600 && notes[39] > 2000);
});

test('Puzzle Rush : record par mode, dernières parties, chrono', () => {
  const s = memoire();
  assert.deepEqual(Object.keys(MODES), ['m3', 'm5', 'survie']);
  assert.deepEqual(enregistrer('m3', 12, { storage: s }), { record: true, best: 12, avant: 0 });
  assert.deepEqual(enregistrer('m3', 9, { storage: s }), { record: false, best: 12, avant: 12 });
  assert.equal(enregistrer('m5', 0, { storage: s }).record, false);
  const d = lire(s);
  assert.deepEqual(d.best, { m3: 12, m5: 0, survie: 0 });
  assert.deepEqual(derniers(d, 'm3'), [12, 9]);
  assert.ok(s.getItem(KEY));
  assert.equal(chrono(180000), '3:00');
  assert.equal(chrono(65400), '1:06');
  assert.equal(chrono(-5), '0:00');
});
