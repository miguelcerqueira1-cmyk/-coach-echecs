// Parcours débutant : 9 étapes dans l'ordre, déblocage par la précédente, 5 problèmes terminés
// (avec ou sans aide), 3 finales de mat, ouvertures choisies + 1re leçon ; textes FR + EN.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ETAPES, OBJECTIF, FINALES_PARCOURS, FINALES_BONUS, etat, enCours, noter, pourDebutant } from '../../site/js/parcours-core.js';
import { THEMES_PROBLEMES } from '../../site/js/problemes-core.js';
import FINALES from '../../site/data/finales.js';

test('9 étapes : thèmes Lichess connus, finales existantes et gratuites, textes sans chiffre inventé', () => {
  assert.equal(ETAPES.length, 9);
  assert.deepEqual(ETAPES.map((e) => e.id), ['en-prise', 'mat-1', 'couloir', 'fourchette', 'clouage', 'enfilade', 'mats-base', 'mat-2', 'ouvertures']);
  for (const e of ETAPES.filter((x) => x.type === 'problemes')) assert.ok(THEMES_PROBLEMES.some((t) => t.id === e.theme), e.theme);
  for (const id of [...FINALES_PARCOURS, ...FINALES_BONUS]) assert.ok(FINALES.find((f) => f.id === id)?.gratuit, id);
  for (const e of ETAPES) for (const t of [e.titre, e.explication, e.retenir]) assert.ok(t && !/%/.test(t));
});

test('déblocage dans l’ordre ; un problème terminé avec de l’aide compte aussi (rien ne bloque)', () => {
  let d = { propose: true, etapes: {} };
  let s = etat(d);
  assert.equal(enCours(s).id, 'en-prise');
  assert.deepEqual(s.map((e) => e.ouverte), [true, false, false, false, false, false, false, false, false]);
  d = noter(d, 'en-prise', false);
  d = noter(d, 'en-prise', false);
  for (let i = 0; i < OBJECTIF - 3; i++) d = noter(d, 'en-prise', true);
  assert.equal(etat(d)[0].ok, OBJECTIF - 1);
  assert.equal(d.etapes['en-prise'].ok, OBJECTIF - 3); // réussis du premier coup : gardés pour info
  assert.equal(enCours(etat(d)).id, 'en-prise');
  d = noter(d, 'en-prise', false);
  assert.equal(enCours(etat(d)).id, 'mat-1');
  // Une étape réussie plus loin ne s'ouvre pas tant que les précédentes ne sont pas faites.
  for (let i = 0; i < OBJECTIF; i++) d = noter(d, 'fourchette', true);
  s = etat(d);
  assert.equal(s[3].fait, true);
  assert.equal(s[3].ouverte, false);
});

test('mats de base (deux Tours + Dame, mat Roi + Tour en bonus) et ouvertures (choix + 1re leçon), puis parcours terminé', () => {
  let d = { propose: true, etapes: {} };
  for (const e of ETAPES.filter((x) => x.type === 'problemes')) for (let i = 0; i < OBJECTIF; i++) d = noter(d, e.id, true);
  assert.equal(enCours(etat(d)).id, 'mats-base');
  assert.deepEqual(FINALES_BONUS, ['tour']);
  assert.equal(etat(d, { finales: { escalier: { ok: true }, tour: { ok: true } } }).find((e) => e.id === 'mats-base').fait, false);
  const finales = { escalier: { ok: true }, dame: { ok: true } };
  assert.equal(etat(d, { finales }).find((e) => e.id === 'mats-base').ok, 2);
  assert.equal(enCours(etat(d, { finales })).id, 'ouvertures');
  assert.equal(enCours(etat(d, { finales, aChoisi: true, lecons: 0 })).id, 'ouvertures');
  assert.equal(enCours(etat(d, { finales, aChoisi: true, lecons: 1 })), null);
});

test('proposé d’office aux débutants seulement', () => {
  assert.equal(pourDebutant('moins1000'), true);
  assert.equal(pourDebutant('inconnu'), true);
  assert.equal(pourDebutant('1000-1400'), false);
  assert.equal(pourDebutant('plus1400'), false);
});
