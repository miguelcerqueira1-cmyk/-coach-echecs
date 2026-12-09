import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from '../../site/vendor/chess.js';
import { PIEGE_VITRINE, LIGNE_LEGAL, positionDe } from '../../site/js/vitrine-core.js';

test('vitrine : le piège de Légal suit la fiche ita-legal, coups légaux, mat à la fin', () => {
  const fiche = readFileSync(new URL('../../site/data/repertoires/italienne.js', import.meta.url), 'utf8');
  assert.match(fiche, /id: 'ita-legal'/);
  assert.match(fiche, /5\. h3 Bh5\? 6\. Nxe5/);
  const c = new Chess();
  const coups = LIGNE_LEGAL.split(' ');
  const debut = coups.length - PIEGE_VITRINE.length;
  coups.forEach((san, k) => {
    const m = c.move(san);
    if (k < debut) return;
    const e = PIEGE_VITRINE[k - debut];
    assert.equal(c.fen().split(' ')[0], e.fen, `position après ${san}`);
    assert.equal(m.from, e.de);
    assert.equal(m.to, e.vers);
    assert.ok(e.en.replace(/[?!]/g, '').endsWith(m.san.replace(/[?!]/g, '')), `${e.en} ≠ ${m.san}`);
  });
  assert.ok(c.isCheckmate());
});

test('vitrine : positionDe donne 64 cases, coordonnées sur la colonne a et la rangée 1', () => {
  const p = positionDe(PIEGE_VITRINE[0].fen);
  assert.equal(p.length, 64);
  assert.deepEqual(p[0], { nom: 'a8', clair: true, piece: 'bR', rang: '8', col: '' });
  assert.equal(p[63].nom, 'h1');
  assert.equal(p[63].col, 'h');
  assert.equal(p.filter((c) => c.rang).length, 8);
  assert.equal(p.find((c) => c.nom === 'g4').piece, 'bB');
});
