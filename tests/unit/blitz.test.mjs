import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import * as B from '../../site/js/blitz-core.js';

const data = JSON.parse(readFileSync('site/data/blitz.json', 'utf8'));

test('blitz : positions classées par Stockfish, coups légaux, sources Lichess', () => {
  assert.ok(data.reflechis.length >= 12 && data.vite.length >= 15 && data.sur.length >= 10);
  for (const p of data.reflechis) { assert.ok(new Chess(p.fen).move(p.bon)); assert.match(p.source, /^https:\/\/lichess\.org\/study\//); }
  for (const p of data.vite) { assert.equal(p.bons.length, 3); for (const s of p.bons) assert.ok(new Chess(p.fen).move(s)); }
  for (const p of data.sur) {
    assert.equal(p.mauvais.length, 2);
    for (const s of [p.bon, ...p.mauvais]) assert.ok(new Chess(p.fen).move(s));
    for (const s of p.mauvais) assert.match(s, /x|\+/, 'les coups tentants sont des prises ou des échecs');
    assert.deepEqual([...B.choixSur(p)].sort(), [p.bon, ...p.mauvais].sort());
  }
});

test('blitz : 5 leçons FR + EN, tirage par leçon, nouveaux essais décalés, meilleur score gardé', () => {
  assert.equal(B.LECONS.length, 5);
  for (const l of B.LECONS) {
    assert.ok(l.titre[0] && l.titre[1] && l.textes.every((t) => t[0] && t[1]));
    const t = B.tirer(data, l, 0);
    assert.equal(t.length, Object.values(l.tirage).reduce((a, b) => a + b, 0));
    assert.notDeepEqual(t.map((x) => x.id), B.tirer(data, l, 1).map((x) => x.id));
    for (const x of t) assert.ok(['reflechis', 'vite', 'sur'].includes(x.type));
  }
  assert.ok(B.LECONS.at(-1).partie);
  const e = B.noter(B.noter({ lecons: {} }, 'pendule', 5, 6), 'pendule', 2, 6);
  assert.equal(e.lecons.pendule.bons, 5);
  assert.equal(e.lecons.pendule.essais, 2);
  assert.equal(B.prochaine(e).id, 'ouverture');
});

test('Blitz : leçon réussie à partir de 2 bonnes réponses sur 3', async () => {
  const B = await import('../../site/js/blitz-core.js');
  assert.equal(B.reussie({ bons: 4, total: 6 }), true);
  assert.equal(B.reussie({ bons: 3, total: 6 }), false);
  const e = B.noter({ lecons: {} }, 'pendule', 0, 6);
  assert.equal(B.prochaine(e).id, 'pendule');
});
