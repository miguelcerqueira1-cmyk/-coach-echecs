import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from '../../site/vendor/chess.js';
import { PIEGE_VITRINE, LIGNE_LEGAL, positionDe, finDeLigne, plateauHtml } from '../../site/js/vitrine-core.js';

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

test('accueil ordinateur : finDeLigne donne la position et le dernier coup d’une fiche', () => {
  const f = finDeLigne('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4');
  assert.equal(f.fen.split(' ')[0], 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2BPP3/2P2N2/PP3PPP/RNBQK2R');
  assert.deepEqual([f.de, f.vers, f.san, f.num, f.blanc], ['d2', 'd4', 'd4', 5, true]);
  assert.equal(finDeLigne('1. e4 e5 2. Ke2?!').san, 'Ke2');
  assert.equal(finDeLigne(''), null);
  assert.equal(finDeLigne('1. e4 Qh4'), null);
});

test('Apprendre : échiquier de la fiche, vu des Blancs ou des Noirs (coordonnées au bon bord)', () => {
  const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  const cases = (h) => h.match(/<span class="sq [^"]*">.*?(?=<span class="sq |$)/g);
  const blanc = cases(plateauHtml(fen, { de: 'e2', vers: 'e4' }));
  const noir = cases(plateauHtml(fen, { de: 'e2', vers: 'e4', noir: true }));
  assert.equal(blanc.length, 64);
  assert.equal(noir.length, 64);
  assert.match(blanc[0], /coord rank">8</);
  assert.match(blanc[0], /verre\/bR\.webp/);
  assert.match(noir[0], /coord rank">1</);
  assert.match(noir[0], /verre\/wR\.webp/);
  assert.match(noir[63], /coord file">a</);
  assert.equal(noir.filter((c) => c.includes(' last')).length, 2);
});

test('momentPiege : piège à tendre (après la faute, flèche = punition) et à éviter (avant la faute)', async () => {
  const { momentPiege, flecheSvg } = await import('../../site/js/vitrine-core.js');
  const t = momentPiege('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4? 4. Nxe5', 'tendre');
  assert.equal(t.faute, 'Nd4');
  assert.equal(t.reponse, 'Nxe5');
  assert.deepEqual([t.de, t.vers], ['f3', 'e5']);
  assert.equal(t.fen.split(' ')[1], 'w');
  const e = momentPiege('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4? 4. Nxe5', 'eviter');
  assert.deepEqual([e.de, e.vers, e.faute], ['c6', 'd4', 'Nd4']);
  assert.equal(e.fen.split(' ')[1], 'b');
  assert.equal(momentPiege('1. e4 e5', 'tendre'), null);
  assert.match(flecheSvg('e2', 'e4', { couleur: 'err' }), /mini-fleche-err/);
  assert.match(flecheSvg('e2', 'e4'), /mini-fleche-best/);
});
