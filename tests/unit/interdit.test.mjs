import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../../site/vendor/chess.js';
import { pourquoiInterdit } from '../../site/js/interdit-core.js';
import { coupOrdi, niveauSF, sansChiffres, nomSimple } from '../../site/js/partie-stockfish-core.js';

const DEPART = new Chess().fen();
const fenDe = (sans) => { const c = new Chess(); for (const s of sans) c.move(s); return c.fen(); };

test('coup interdit expliqué : marche des pièces, chemin, propre pièce, pion', () => {
  assert.match(pourquoiInterdit(DEPART, 'g1', 'g3'), /Cavalier saute en « L »/);
  assert.match(pourquoiInterdit(DEPART, 'f1', 'f3'), /Fou se déplace seulement en diagonale/);
  assert.match(pourquoiInterdit(DEPART, 'f1', 'b5'), /bloque le chemin/);
  assert.match(pourquoiInterdit(DEPART, 'a1', 'a2'), /propres pièces/);
  assert.match(pourquoiInterdit(DEPART, 'e2', 'd3'), /diagonale seulement pour prendre/);
  assert.match(pourquoiInterdit(DEPART, 'e2', 'e5'), /tout droit d’une case/);
  assert.match(pourquoiInterdit(fenDe(['e4', 'e5']), 'e4', 'e5'), /ne prend jamais tout droit/);
  assert.match(pourquoiInterdit(fenDe(['e4', 'e5']), 'e4', 'e3'), /ne recule jamais/);
  assert.match(pourquoiInterdit(fenDe(['a4', 'e5']), 'a4', 'a6'), /premier coup/);
  assert.equal(pourquoiInterdit(DEPART, 'e2', 'e4'), null); // coup légal
  assert.match(pourquoiInterdit(DEPART, 'e7', 'e5'), /pas ta pièce/);
});

test('coup interdit expliqué : échec, clouage, Roi, roque', () => {
  // 1.e4 f5 2.Dh5+ : Roi noir en échec.
  const echec = fenDe(['e4', 'f5', 'Qh5+']);
  assert.match(pourquoiInterdit(echec, 'a7', 'a6'), /en échec : ce coup ne le protège pas/);
  assert.match(pourquoiInterdit(echec, 'a7'), /en échec : joue un coup/);
  const cloue = fenDe(['e4', 'e5', 'Nf3', 'd6', 'Bb5+', 'Nc6', 'a3']); // Cc6 cloué par le Fou b5
  assert.match(pourquoiInterdit(cloue, 'c6', 'd4'), /protège ton roi/);
  assert.match(pourquoiInterdit(cloue, 'c6'), /ne peut pas bouger/);
  const roi = fenDe(['e4', 'e5', 'Ke2', 'Bc5', 'd3']);
  assert.match(pourquoiInterdit(roi, 'e8', 'e6'), /une seule case/);
  const r = fenDe(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'Nc3', 'd6']);
  assert.equal(pourquoiInterdit(r, 'e1', 'g1'), null); // roque possible : légal
  assert.match(pourquoiInterdit(fenDe(['e4', 'e5', 'Nf3', 'Nc6']), 'e1', 'g1'), /Pour roquer/);
  const att = fenDe(['e4', 'e5', 'Ke2', 'Qg5', 'd3']);
  assert.match(pourquoiInterdit(att, 'g5', 'g1'), /bloque le chemin/);
  const att2 = fenDe(['e4', 'e5', 'Ke2', 'Qg5', 'Kd3', 'a6']); // e3 attaquée par la Dame g5
  assert.match(pourquoiInterdit(att2, 'd3', 'e3'), /serait en échec sur cette case/);
});

test('niveau Découverte : coups au hasard un sur deux, sans chiffres', () => {
  const c = new Chess();
  const n0 = niveauSF(0);
  assert.equal(nomSimple(0), 'Découverte');
  assert.equal(coupOrdi(c, 'e2e4', n0, () => 0.9), 'e2e4'); // au-dessus du seuil : coup de Stockfish
  const h = coupOrdi(c, 'e2e4', n0, (() => { const v = [0.1, 0]; let i = 0; return () => v[i++]; })());
  assert.ok(c.moves({ verbose: true }).some((m) => m.from + m.to === h));
  assert.equal(coupOrdi(c, 'e2e4', niveauSF(3), () => 0), 'e2e4'); // autres niveaux : jamais de hasard
  assert.ok(sansChiffres(0) && sansChiffres(2) && !sansChiffres(3));
});
