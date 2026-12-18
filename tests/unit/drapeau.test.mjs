import test from 'node:test';
import assert from 'node:assert/strict';
import { positions, serie, finSerie, pendule, lire } from '../../site/js/drapeau-core.js';
import FINALES from '../../site/data/finales.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('Avant le drapeau : positions des mats de base, des pions (promotion seulement) et des positions gagnantes', () => {
  const mats = positions('mats', { finales: FINALES });
  assert.ok(mats.length >= 10);
  assert.ok(mats.every((p) => p.but === 'mat' && p.fen && p.poids > 0));
  const pions = positions('pions', { finales: FINALES });
  assert.ok(pions.length >= 5);
  assert.ok(pions.every((p) => p.but === 'promotion'));
  const g = positions('gagnantes', { gagnantes: [['abc', '6k1/8/8/8/8/8/5PPP/3R2K1 b - - 0 1', 4]] });
  assert.deepEqual(g[0], { id: 'g-abc', fen: '6k1/8/8/8/8/8/5PPP/3R2K1 b - - 0 1', but: 'mat', camp: 'b', limite: 999, poids: 4, mat: 4 });
});

test('série : 5 positions de difficulté croissante, les ratées d’abord, pendule courte = positions plus courtes', () => {
  const pool = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, poids: i + 1 }));
  const s = serie(pool, { temps: 60, rnd: () => 0 });
  assert.equal(s.length, 5);
  assert.deepEqual(s.map((p) => p.poids), [...s.map((p) => p.poids)].sort((a, b) => a - b));
  assert.equal(new Set(s.map((p) => p.id)).size, 5);
  assert.ok(serie(pool, { temps: 15, rnd: () => 0.99 }).every((p) => p.poids <= 12));
  assert.ok(serie(pool, { temps: 30, rates: ['p19'], rnd: () => 0 }).some((p) => p.id === 'p19'));
  assert.equal(serie([{ id: 'a', poids: 1 }], { rnd: () => 0 }).length, 5);
  assert.deepEqual(serie([], {}), []);
});

test('fin de série : record par catégorie et pendule, ratées gardées, réussies retirées', () => {
  const st = mem();
  let d = lire(st);
  let r = finSerie(d, { cat: 'mats', temps: 30, resultats: [{ id: 'a', ok: true }, { id: 'b', ok: false }] });
  assert.equal(r.score, 1); assert.equal(r.record, true);
  assert.deepEqual(r.d, { best: { 'mats-30': 1 }, rates: ['b'] });
  r = finSerie(r.d, { cat: 'mats', temps: 30, resultats: [{ id: 'b', ok: true }] });
  assert.equal(r.record, false); assert.equal(r.avant, 1);
  assert.deepEqual(r.d.rates, []);
});

test('pendule : minutes:secondes, puis dixièmes sous 10 s', () => {
  assert.equal(pendule(60000), '1:00');
  assert.equal(pendule(27300), '0:28');
  assert.equal(pendule(9440), '9.4');
  assert.equal(pendule(-5), '0.0');
});

test('data/drapeau.json : positions légales, au joueur de jouer, mat en 2 à 10 annoncé (vérifié par Stockfish à la génération)', async () => {
  const { readFileSync } = await import('node:fs');
  const { Chess } = await import('chess.js');
  const d = JSON.parse(readFileSync(new URL('../../site/data/drapeau.json', import.meta.url)));
  assert.equal(d.licence, 'CC0');
  assert.ok(d.positions.length >= 40);
  for (const [id, fen, mat] of d.positions) {
    const c = new Chess(fen);
    assert.ok(!c.isGameOver(), id);
    assert.ok(mat >= 2 && mat <= 10, id);
  }
  assert.equal(new Set(d.positions.map((p) => p[0])).size, d.positions.length);
});
