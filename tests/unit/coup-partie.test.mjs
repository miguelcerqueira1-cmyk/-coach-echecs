import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expliquerCoup, bilanCoups } from '../../site/js/coup-partie-core.js';

const DEPART = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';

test('coup de la partie : meilleur coup, avec un fait chess.js comme raison', () => {
  const v = expliquerCoup({ fenAvant: DEPART, uci: 'f1b5', avant: { type: 'cp', value: 30 }, apres: { type: 'cp', value: 30 }, meilleur: 'f1b5' });
  assert.equal(v.id, 'meilleur');
  assert.equal(v.san, 'Fb5');
  assert.equal(v.mieux, null);
});

test('coup de la partie : bon coup (pas le meilleur, perte faible)', () => {
  const v = expliquerCoup({ fenAvant: DEPART, uci: 'b1c3', avant: { type: 'cp', value: 30 }, apres: { type: 'cp', value: 10 }, meilleur: 'f1b5' });
  assert.equal(v.id, 'bon');
  assert.match(v.pourquoi, /sort le (cavalier|fou) de sa case de départ/);
});

test('coup de la partie : gaffe expliquée par la meilleure réponse de Stockfish (prise), et le meilleur coup', () => {
  const v = expliquerCoup({ fenAvant: DEPART, uci: 'f1a6', avant: { type: 'cp', value: 30 }, apres: { type: 'cp', value: -300 }, meilleur: 'f1b5', reponse: 'b7a6' });
  assert.equal(v.id, 'gaffe');
  assert.match(v.pourquoi, /L’ordinateur pouvait répondre bxa6 : il prend ton fou en a6, et aucune de tes pièces ne peut le reprendre tout de suite\./);
  assert.equal(v.mieux, 'Fb5');
  assert.deepEqual(bilanCoups([v, { id: 'meilleur' }, { id: 'bon' }, { id: 'bon' }]), { meilleur: 1, bon: 2, theorie: 0, imprecision: 0, erreur: 0, gaffe: 1 });
});

test('coup de la partie : coup illégal ou score absent → rien', () => {
  assert.equal(expliquerCoup({ fenAvant: DEPART, uci: 'e1e5', avant: { type: 'cp', value: 0 }, apres: { type: 'cp', value: 0 } }), null);
  assert.equal(expliquerCoup({ fenAvant: DEPART, uci: 'f1b5', avant: null, apres: { type: 'cp', value: 0 } }), null);
});

test('coup de la partie : la réponse adverse qui attaque une pièce est décrite (fait chess.js)', () => {
  const v = expliquerCoup({ fenAvant: DEPART, uci: 'd2d3', avant: { type: 'cp', value: 30 }, apres: { type: 'cp', value: -120 }, meilleur: 'f1b5', reponse: 'c6d4' });
  assert.equal(v.id, 'erreur');
  assert.match(v.pourquoi, /L’ordinateur pouvait répondre Cd4, qui attaque ton cavalier en f3\./);
});

import { coupDeTheorie } from '../../site/js/theorie-core.js';
import { cle } from '../../site/js/ouverture-core.js';
import { Chess as C2 } from '../../site/vendor/chess.js';

test('coup de théorie (retour du 7 déc.) : un coup connu n’est pas une imprécision, une gaffe reste une gaffe', () => {
  const c = new C2();
  for (const m of ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']) c.move(m);
  const fenAvant = c.fen();
  c.move('Bg5');
  const ouv = { eco: { [cle(c.fen())]: ['D51', "Queen's Gambit Declined"] }, pos: {}, err: {} };
  const t = coupDeTheorie({ ouv, fenAvant, fenApres: c.fen(), san: 'Bg5' });
  assert.equal(t.source, 'eco');
  const v = expliquerCoup({ fenAvant, uci: 'c1g5', avant: { type: 'cp', value: 40 }, apres: { type: 'cp', value: -60 }, meilleur: 'g1f3', theorie: t });
  assert.equal(v.id, 'theorie');
  assert.equal(v.label, 'Coup de théorie');
  assert.match(v.pourquoi, /^Coup connu : il figure dans la théorie \(Gambit Dame refusé\)\. Stockfish préfère Cf3, mais ton coup se joue\.$/);
  const g = expliquerCoup({ fenAvant, uci: 'c1g5', avant: { type: 'cp', value: 40 }, apres: { type: 'cp', value: -500 }, meilleur: 'g1f3', theorie: t });
  assert.equal(g.id, 'gaffe');
  // Erreur connue (clé err) : pas de la théorie. Élite : au moins 10 parties et 5 %.
  assert.equal(coupDeTheorie({ ouv: { ...ouv, err: { [cle(c.fen())]: [[0, 't', 'a7a6', 6]] } }, fenAvant, fenApres: c.fen(), san: 'Bg5' }), null);
  const k = fenAvant.split(' ').slice(0, 4).join(' ');
  const elite = (n) => ({ positions: { [k]: { m: [['cxd5', 80, 40, 30], ['Bg5', n, 0, 0]] } } });
  assert.equal(coupDeTheorie({ elite: elite(12), fenAvant, fenApres: c.fen(), san: 'Bg5' }).source, 'elite');
  assert.equal(coupDeTheorie({ elite: elite(1), fenAvant, fenApres: c.fen(), san: 'Bg5' }), null);
});

import { theorieVoisine } from '../../site/js/theorie-core.js';

test('théorie voisine : Fg5 contre la Slave → la bulle cite le Gambit Dame refusé (…e6 au lieu de …c6)', () => {
  const sans = ['d4', 'd5', 'c4', 'c6', 'Nc3', 'Nf6', 'Bg5'];
  const qgd = new C2();
  for (const m of ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5']) qgd.move(m);
  const ouv = { eco: { [cle(qgd.fen())]: ['D50', "Queen's Gambit Declined: Modern Variation"] }, pos: {}, err: {} };
  const vois = theorieVoisine({ ouv, sans });
  assert.deepEqual({ ply: vois.ply, orig: vois.orig, alt: vois.alt, blanc: vois.blanc }, { ply: 3, orig: 'c6', alt: 'e6', blanc: false });
  const c = new C2();
  for (const m of sans.slice(0, -1)) c.move(m);
  const v = expliquerCoup({ fenAvant: c.fen(), uci: 'c1g5', avant: { type: 'cp', value: 35 }, apres: { type: 'cp', value: -37 }, meilleur: 'e2e3', reponse: 'd5c4', voisine: vois });
  assert.equal(v.id, 'imprecision');
  assert.match(v.pourquoi, /Avec …e6 au lieu de …c6 \(Gambit Dame refusé : .+\), Fg5 serait un coup de théorie ; ici, il est moins bon\./);
  // Déjà de la théorie, ou rien de voisin : pas de phrase.
  assert.equal(theorieVoisine({ ouv, sans: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5'] }), null);
  assert.equal(theorieVoisine({ ouv: { eco: {}, pos: {}, err: {} }, sans }), null);
});

test('partie déjà perdue : un coup qui donne une pièce n’est pas « Bon coup » (audit 24 déc.)', () => {
  const fen = 'rnb1kbnr/ppp2ppp/8/3p4/8/2N5/PPPP1PPP/R1B1KBNR w KQkq - 0 5';
  const r = expliquerCoup({ fenAvant: fen, uci: 'c3e4', avant: { cp: -1200 }, apres: { cp: -1500 }, meilleur: 'c3d5', reponse: 'd5e4' });
  assert.equal(r.id, 'erreur');
  assert.match(r.pourquoi, /prendre ton cavalier en e4/);
  // Le meilleur coup calculé, lui, reste « Meilleur coup ».
  const b = expliquerCoup({ fenAvant: fen, uci: 'c3d5', avant: { cp: -1200 }, apres: { cp: -1150 }, meilleur: 'c3d5', reponse: null });
  assert.equal(b.id, 'meilleur');
});
