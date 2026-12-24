// Nouveau parcours débutant (debutant-core.js) : écrans d'idée justes (chess.js), étapes, problèmes, étoiles du match.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from '../../site/vendor/chess.js';
import { ETAPES, etat, enCours, tempsSuivant, ideeVue, problemeFait, problemesDe, noterMatch, etoilesMatch, deuxMoments, NB_PROBLEMES } from '../../site/js/debutant-core.js';

test('9 étapes, chacune avec 2 à 4 écrans d’idée et un match', () => {
  assert.equal(ETAPES.length, 9);
  for (const e of ETAPES) {
    assert.ok(e.idee.length >= 2 && e.idee.length <= 4, e.id);
    assert.ok(['normal', 'mat', 'dame', 'avantage', 'menace', 'cachee', 'plan', 'mat2'].includes(e.match.objectif), e.id);
  }
});

test('écrans d’idée : positions valides, flèches vertes = coups légaux', () => {
  for (const e of ETAPES) for (const ex of e.idee) {
    const c = new Chess(ex.fen);
    for (const f of ex.fleches || []) if (f.kind === 'best') assert.ok(c.moves({ verbose: true }).some((m) => m.from === f.from && m.to === f.to), `${e.id} ${f.from}${f.to}`);
  }
});

test('écrans d’idée : ce que disent les textes est vrai sur l’échiquier', () => {
  const coup = (fen, from, to) => { const c = new Chess(fen); c.move({ from, to }); return c; };
  const [cachees] = [ETAPES.find((e) => e.id === 'cachees')];
  // Découverte : Fxb7 prend la Dame et donne échec (Tour e1).
  const d1 = coup(cachees.idee[0].fen, 'e4', 'b7');
  assert.ok(d1.inCheck());
  // Échec double : Cd6 donne échec avec le Cavalier ET la Tour ; le Roi bouge, le Cavalier prend la Dame b7.
  const d2 = coup(cachees.idee[1].fen, 'e4', 'd6');
  assert.ok(d2.inCheck());
  assert.deepEqual(d2.attackers('e8', 'w').sort(), ['d6', 'e1']);
  assert.ok(d2.moves({ verbose: true }).every((m) => m.piece === 'k'));
  assert.ok(d2.attackers('b7', 'w').includes('d6'));
  // Check-list : 3…De7 défend f7 et e5.
  const q = coup(ETAPES[0].idee[2].fen, 'd8', 'e7');
  assert.ok(q.attackers('f7', 'b').includes('e7') && q.attackers('e5', 'b').includes('e7'));
  // Enfilade : Fa2+ puis le Fou prend la Dame g8 quel que soit le coup du Roi.
  const d3 = coup(cachees.idee[2].fen, 'b1', 'a2');
  assert.ok(d3.inCheck());
  for (const m of d3.moves({ verbose: true })) { const c = new Chess(d3.fen()); c.move(m); assert.ok(c.moves({ verbose: true }).some((x) => x.from === 'a2' && x.to === 'g8'), m.san); }
  // Mat avec une Tour : l'écran final est un mat.
  assert.ok(new Chess(ETAPES.find((e) => e.id === 'tour').idee[2].fen).isCheckmate());
  // Mat en 2 : Td8+ force Txd8, puis Txd8 mat.
  const m2 = coup(ETAPES.find((e) => e.id === 'mat-2').idee[0].fen, 'd2', 'd8');
  assert.deepEqual(m2.moves(), ['Rxd8']);
  m2.move('Rxd8'); m2.move('Rxd8');
  assert.ok(m2.isCheckmate());
  // Check-list : f7 attaqué deux fois, défendu par le Roi seul.
  const cl = new Chess(ETAPES[0].idee[1].fen);
  assert.deepEqual(cl.attackers('f7', 'w').sort(), ['c4', 'h5']);
  assert.deepEqual(cl.attackers('f7', 'b'), ['e8']);
  // Voir la menace : Cxf7 attaquerait la Dame d8 et la Tour h8.
  const mn = new Chess(ETAPES[1].idee[0].fen.replace(' b ', ' w '));
  mn.move({ from: 'g5', to: 'f7' });
  assert.ok(mn.attackers('d8', 'w').includes('f7') && mn.attackers('h8', 'w').includes('f7'));
});

test('étapes : ordre, temps suivant, ouverture de la suivante', () => {
  let d = { idee: {}, pb: {}, match: {} };
  let ets = etat(d);
  assert.equal(enCours(ets).id, 'check-list');
  assert.equal(tempsSuivant(ets[0]), 'idee');
  assert.equal(ets[1].ouverte, false);
  d = ideeVue(d, 'check-list');
  for (let i = 0; i < NB_PROBLEMES; i++) d = problemeFait(d, 'check-list', `p${i}`);
  assert.equal(tempsSuivant(etat(d)[0]), 'match');
  d = noterMatch(d, 'check-list', { etoiles: 2, ok: true }, '2026-12-21');
  ets = etat(d);
  assert.equal(ets[0].fait, true);
  assert.equal(ets[1].ouverte, true);
  // Les étoiles ne redescendent pas.
  assert.equal(noterMatch(d, 'check-list', { etoiles: 1, ok: false }, 'x').match['check-list'].etoiles, 2);
});

test('problèmes : 5 pas encore faits, puis la liste pour refaire ; fichier généré valable', () => {
  const j = JSON.parse(readFileSync('site/data/parcours-problemes.json', 'utf8'));
  for (const e of ETAPES) assert.ok(j.etapes[e.id]?.length >= NB_PROBLEMES, e.id);
  const d0 = { idee: {}, pb: {}, match: {} };
  assert.equal(problemesDe(d0, 'pions', j.etapes).length, 5);
  for (const p of j.etapes.pions) assert.doesNotMatch(p[1].split(' ')[0], /[nbrqNBRQ]/);
  const d1 = problemeFait(d0, 'pions', j.etapes.pions[0][0]);
  assert.equal(problemesDe(d1, 'pions', j.etapes).length, 4);
  assert.ok(!problemesDe(d1, 'pions', j.etapes).some((p) => p[0] === j.etapes.pions[0][0]));
});

test('match : validé sans gagner si rien donné et pas derrière ; 3 étoiles avec un avantage net', () => {
  const normal = ETAPES[0];
  assert.deepEqual(etoilesMatch(normal, { donnees: 0, cp: 20, coups: 20, issue: null }), { etoiles: 2, ok: true });
  assert.deepEqual(etoilesMatch(normal, { donnees: 0, cp: 250, coups: 20, issue: null }), { etoiles: 3, ok: true });
  assert.equal(etoilesMatch(normal, { donnees: 1, cp: 250, coups: 20, issue: null }).ok, false);
  assert.equal(etoilesMatch(normal, { donnees: 0, cp: -300, coups: 20, issue: null }).ok, false);
  assert.equal(etoilesMatch(normal, { donnees: 0, cp: -10000, coups: 12, issue: 'd' }).etoiles, 0);
  assert.deepEqual(etoilesMatch(normal, { donnees: 0, cp: 10000, coups: 15, issue: 'v' }), { etoiles: 3, ok: true });
  const tour = ETAPES.find((e) => e.id === 'tour');
  assert.equal(etoilesMatch(tour, { donnees: 0, mat: true, coups: 14, issue: 'v' }).etoiles, 3);
  assert.equal(etoilesMatch(tour, { donnees: 0, mat: false, coups: 40, issue: null }).ok, false);
  const pions = ETAPES.find((e) => e.id === 'pions');
  assert.deepEqual(etoilesMatch(pions, { donnees: 0, dame: true, coups: 9, issue: null }), { etoiles: 3, ok: true });
  const avantage = ETAPES.find((e) => e.id === 'avantage');
  assert.equal(etoilesMatch(avantage, { donnees: 0, cp: 100, coups: 20, issue: null }).ok, false);
  assert.equal(etoilesMatch(avantage, { donnees: 0, cp: 350, coups: 20, issue: null }).ok, true);
});

test('bilan : mon meilleur coup et mon plus gros raté', () => {
  const notes = [{ id: 'bon', ply: 0 }, { id: 'imprecision', ply: 2 }, { id: 'meilleur', ply: 4 }, { id: 'gaffe', ply: 6 }, { id: 'erreur', ply: 8 }];
  const m = deuxMoments(notes);
  assert.deepEqual(m.map((x) => [x.genre, x.id]), [['bien', 'meilleur'], ['rate', 'gaffe']]);
  assert.deepEqual(deuxMoments([]), []);
});

test('étape 7 : relier les tours et colonne ouverte, vrais sur l’échiquier', async () => {
  const { Chess } = await import('../../site/vendor/chess.js');
  const plan = ETAPES.find((e) => e.id === 'plan');
  // Tours reliées : plus rien entre a1 et f1, roi roqué en g1.
  const c1 = new Chess(plan.idee[1].fen);
  for (const sq of ['b1', 'c1', 'd1', 'e1']) assert.equal(c1.get(sq), undefined, sq);
  assert.equal(c1.get('g1')?.type, 'k');
  // Colonne d ouverte : aucun pion de d1 à d8, tour blanche en d1.
  const c2 = new Chess(plan.idee[2].fen);
  assert.equal(c2.get('d1')?.type, 'r');
  for (let r = 1; r <= 8; r++) assert.notEqual(c2.get(`d${r}`)?.type, 'p');
  // Pièces pas encore sorties : cavalier b1 et fou c1.
  const c3 = new Chess(plan.idee[3].fen);
  assert.equal(c3.get('b1')?.type, 'n'); assert.equal(c3.get('c1')?.type, 'b');
});

test('coups en mots pour les débutants', async () => {
  const { enMots, avecMots } = await import('../../site/js/notation-core.js');
  assert.equal(avecMots('Qe7', 'fr'), 'De7 (la dame va en e7)');
  assert.equal(enMots('exd5', 'fr'), 'le pion prend en d5');
  assert.equal(enMots('Rd8+', 'fr'), 'la tour va en d8, échec');
  assert.equal(enMots('O-O-O', 'fr'), 'grand roque');
  assert.equal(enMots('e8=Q#', 'fr'), 'le pion va en e8 et devient une dame, échec et mat');
  assert.equal(enMots('Nf3', 'en'), 'the knight goes to f3');
});

test('400–800 : le parcours commence à l’étape 3, les 2 premières « passées » restent rejouables', async () => {
  const D = await import('../../site/js/debutant-core.js');
  const d = D.avecDepart({ idee: {}, pb: {}, match: {} });
  const et = D.etat(d);
  assert.equal(et[0].passee, true);
  assert.equal(et[0].fait, true);
  assert.equal(et[1].passee, true);
  assert.equal(et[0].ouverte, true);
  assert.equal(D.enCours(et).id, D.ETAPES[2].id);
  assert.equal(D.faites(et), 2);
  // Une étape passée qu'on recommence ne redevient pas « en cours » : la suite reste l'étape 3.
  const d2 = D.ideeVue(d, D.ETAPES[0].id);
  assert.equal(D.enCours(D.etat(d2)).id, D.ETAPES[2].id);
});
