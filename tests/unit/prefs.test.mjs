import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NIVEAUX, lire, ecrire, terminerQuestionnaire, changerDetails, politique, couperLigne, KEY } from '../../site/js/prefs-core.js';
import { blocsDuJour, normaliserProfil, OBJECTIFS } from '../../site/js/routine-core.js';
import { parcoursPour } from '../../site/js/parcours-core.js';

const memoire = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('5 niveaux (0–400 à 1200–1500+), la tranche 800–1200 comprise, ramenés aux anciens niveaux', () => {
  assert.deepEqual(NIVEAUX.map((n) => n.classement), ['0–400', '400–600', '600–800', '800–1200', '1200–1500+']);
  assert.deepEqual(NIVEAUX.map((n) => n.cote), ['moins1000', 'moins1000', 'moins1000', '1000-1400', 'plus1400']);
  for (const n of NIVEAUX) assert.ok(n.nom() && n.sous());
});

test('questionnaire fini : niveau et objectif gardés ; sans niveau enregistré, tout reste affiché', () => {
  const st = memoire();
  assert.equal(lire(st), null);
  assert.equal(politique(null).technique, true);
  terminerQuestionnaire(1, 'pieces', '2026-12-23T00:00:00Z', st);
  assert.deepEqual(lire(st), { level: 1, intent: 'pieces', showTechnicalDetails: false, calibratedAt: '2026-12-23T00:00:00Z' });
  assert.ok(st.getItem(KEY));
  terminerQuestionnaire(9, 'gagner', undefined, st);
  assert.equal(lire(st).level, 4); // borné
  assert.equal(lire(st).showTechnicalDetails, true);
});

test('règles d’affichage : PGN/FEN/ECO et chiffres à partir de 1200 (ou case cochée), variantes coupées en dessous', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((t) => politique({ level: t }).technique), [false, false, false, false, true]);
  assert.deepEqual([0, 1, 2, 3, 4].map((t) => politique({ level: t }).maxLineDepth), [1, 2, 4, 4, 99]);
  assert.equal(politique({ level: 3, showTechnicalDetails: true }).technique, true);
  assert.deepEqual(couperLigne(['e4', 'e5', 'Cf3', 'Cc6', 'Fb5'], { level: 1 }), ['e4', 'e5']);
  const st = memoire();
  ecrire({ level: 3, intent: 'parties', showTechnicalDetails: false }, st);
  changerDetails(true, st);
  assert.equal(politique(lire(st)).technique, true);
});

test('nouveaux objectifs branchés sur la routine ; les anciens ne sont plus proposés', () => {
  const proposes = Object.entries(OBJECTIFS).filter(([, o]) => !o.ancien).map(([k]) => k);
  assert.deepEqual(proposes, ['pieces', 'parties', 'ouvertures', 'gagner', 'amuser']);
  const ids = (objectif, extra = {}) => blocsDuJour('2026-12-23', normaliserProfil({ temps: 45, sites: ['lichess'], cadences: ['blitz'], objectif, ...extra }), null).blocs.map((b) => b.id);
  const r = (objectif) => blocsDuJour('2026-12-23', normaliserProfil({ temps: 45, sites: ['lichess'], cadences: ['blitz'], objectif }), null).blocs;
  // Ne plus donner de pièces : les problèmes « pièce en prise » d'abord, comme le besoin « pièces oubliées ».
  assert.equal(ids('pieces')[0], 'tactique');
  assert.ok(r('pieces')[0].besoin);
  // Gagner plus de parties : un bloc vitesse.
  assert.ok(ids('gagner').includes('vitesse'));
  // Bien commencer : la leçon d'abord et un piège.
  assert.equal(ids('ouvertures')[0], 'theorie');
  assert.ok(ids('ouvertures').includes('piege'));
  // Comprendre mes parties : l'analyse de la partie dès 30 min.
  assert.ok(ids('parties', { temps: 60 }).includes('analyse'));
  assert.ok(!ids('gagner', { temps: 60 }).includes('analyse'));
  // Parcours débutant : proposé à un débutant qui veut ne plus donner de pièces, pas à celui qui vise le résultat.
  assert.equal(parcoursPour({ cote: 'moins1000', objectif: 'pieces' }), true);
  assert.equal(parcoursPour({ cote: 'moins1000', objectif: 'gagner' }), false);
});
