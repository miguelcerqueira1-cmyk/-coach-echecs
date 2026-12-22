import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from '../../site/vendor/chess.js';
import { enPrise, nouvellesMenaces, resoudreMenaces, planFait, etoilesNouveau } from '../../site/js/match-parcours-core.js';
import { ETAPES, etoilesMatch, etapeDe } from '../../site/js/debutant-core.js';

test('menaces : pièce attaquée non défendue, puis parée', () => {
  // Les Blancs ont un Fou en c4 ; 1…d5 l'attaque (pion contre Fou).
  const avant = 'rnbqkbnr/pppppppp/8/8/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq - 0 2';
  const c = new Chess(avant);
  c.move('d5');
  const m = nouvellesMenaces(avant, c.fen(), 'w');
  assert.deepEqual(m.map((x) => x.sq), ['c4']);
  const mv = c.move('Bb3');
  const r = resoudreMenaces(m, c.fen(), mv, 'w');
  assert.equal(r[0].statut, 'paree');
  assert.equal(enPrise(c.fen(), 'w').length, 0);
});

test('menaces : laissée en prise = pas parée', () => {
  const c = new Chess('rnbqkbnr/pppppppp/8/8/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq - 0 2');
  const f0 = c.fen();
  c.move('d5');
  const m = nouvellesMenaces(f0, c.fen(), 'w');
  const mv = c.move('a3');
  assert.equal(resoudreMenaces(m, c.fen(), mv, 'w')[0].statut, 'ratee');
});

test('plan : Cavaliers, Fous, roque avant le 10e coup', () => {
  const c = new Chess();
  for (const s of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O', 'Nf6', 'Nc3', 'd6', 'd3', 'a6', 'Bg5', 'h6']) c.move(s);
  assert.deepEqual(planFait(c.history({ verbose: true }), 'w'), { cav: true, fous: true, roque: true, n: 3 });
  assert.deepEqual(planFait(c.history({ verbose: true }), 'b'), { cav: true, fous: false, roque: false, n: 1 });
});

test('étoiles des nouveaux matchs', () => {
  assert.deepEqual(etoilesNouveau('menace', { issue: null, donnees: 0, menaces: [{ statut: 'paree' }] }), { etoiles: 3, ok: true });
  assert.deepEqual(etoilesNouveau('menace', { issue: null, donnees: 0, menaces: [{ statut: 'ratee' }] }), { etoiles: 2, ok: true });
  assert.deepEqual(etoilesNouveau('menace', { issue: null, donnees: 1, menaces: [] }), { etoiles: 1, ok: false });
  assert.deepEqual(etoilesNouveau('plan', { issue: null, donnees: 0, plan: { n: 3 } }), { etoiles: 3, ok: true });
  assert.deepEqual(etoilesNouveau('plan', { issue: null, donnees: 2, plan: { n: 3 } }), { etoiles: 2, ok: true });
  assert.deepEqual(etoilesNouveau('mat2', { premierOk: true, mat: true, indicesPremier: 0 }), { etoiles: 3, ok: true });
  assert.deepEqual(etoilesNouveau('mat2', { premierOk: false, mat: false }), { etoiles: 0, ok: false });
  assert.deepEqual(etoilesNouveau('cachee', { premierOk: true, donnees: 0, cp: 400 }), { etoiles: 3, ok: true });
  assert.equal(etoilesNouveau('normal', {}), null);
  assert.equal(etoilesMatch(etapeDe('plan'), { issue: null, donnees: 0, plan: { n: 3 } }).etoiles, 3);
});

test('un match différent par étape ; positions de départ réelles et jouables', () => {
  const o = ETAPES.map((e) => e.match.objectif);
  assert.deepEqual(o, ['normal', 'menace', 'cachee', 'mat', 'dame', 'avantage', 'plan', 'mat2', 'normal']);
  const { matchs } = JSON.parse(readFileSync('site/data/parcours-problemes.json', 'utf8'));
  for (const e of ETAPES.filter((x) => x.match.positions)) {
    const l = matchs[e.match.positions];
    assert.ok(l.length >= 6);
    for (const [, fen, adv, sol] of l) {
      const c = new Chess(fen);
      assert.ok(adv && sol.length >= 2);
      c.move({ from: sol[0].slice(0, 2), to: sol[0].slice(2, 4), promotion: sol[0][4] }); // 1er coup de la solution légal
    }
  }
});
