// Parcours débutant : 9 étapes dans l'ordre (tes ouvertures d'abord), déblocage par la précédente, 5 problèmes terminés
// (avec ou sans aide), 3 finales de mat, ouvertures choisies + 1re leçon ; textes FR + EN.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ETAPES, OBJECTIF, FINALES_PARCOURS, FINALES_BONUS, etat, enCours, noter, pourDebutant, parcoursPour } from '../../site/js/parcours-core.js';
import { THEMES_PROBLEMES } from '../../site/js/problemes-core.js';
import FINALES from '../../site/data/finales.js';

test('9 étapes : thèmes Lichess connus, finales existantes et gratuites, textes sans chiffre inventé', () => {
  assert.equal(ETAPES.length, 9);
  assert.deepEqual(ETAPES.map((e) => e.id), ['ouvertures', 'mat-1', 'mats-base', 'en-prise', 'couloir', 'fourchette', 'clouage', 'enfilade', 'mat-2']);
  for (const e of ETAPES.filter((x) => x.type === 'problemes')) assert.ok(THEMES_PROBLEMES.some((t) => t.id === e.theme), e.theme);
  for (const id of [...FINALES_PARCOURS, ...FINALES_BONUS]) assert.ok(FINALES.find((f) => f.id === id)?.gratuit, id);
  for (const e of ETAPES) for (const t of [e.titre, e.explication, e.retenir]) assert.ok(t && !/%/.test(t));
});

test('déblocage dans l’ordre : tes ouvertures d’abord ; un problème terminé avec de l’aide compte aussi', () => {
  let d = { propose: true, etapes: {} };
  let s = etat(d);
  assert.equal(enCours(s).id, 'ouvertures');
  assert.deepEqual(s.map((e) => e.ouverte), [true, false, false, false, false, false, false, false, false]);
  assert.equal(enCours(etat(d, { aChoisi: true, lecons: 0 })).id, 'ouvertures');
  const ctx = { aChoisi: true, lecons: 1 };
  assert.equal(enCours(etat(d, ctx)).id, 'mat-1');
  d = noter(d, 'mat-1', false);
  d = noter(d, 'mat-1', false);
  for (let i = 0; i < OBJECTIF - 3; i++) d = noter(d, 'mat-1', true);
  assert.equal(etat(d, ctx)[1].ok, OBJECTIF - 1);
  assert.equal(d.etapes['mat-1'].ok, OBJECTIF - 3); // réussis du premier coup : gardés pour info
  d = noter(d, 'mat-1', false);
  assert.equal(enCours(etat(d, ctx)).id, 'mats-base');
  const finales = { escalier: { ok: true }, dame: { ok: true } };
  assert.equal(enCours(etat(d, { ...ctx, finales })).id, 'en-prise');
  // Une étape pas commencée plus loin ne s'ouvre pas tant que les précédentes ne sont pas faites…
  s = etat(d, ctx);
  assert.equal(s.find((e) => e.id === 'clouage').ouverte, false);
  // … mais une étape déjà commencée (ancien ordre) reste ouverte.
  d = noter(d, 'fourchette', true);
  assert.equal(etat(d, ctx).find((e) => e.id === 'fourchette').ouverte, true);
});

test('mats de base (deux Tours + Dame, mat Roi + Tour en bonus), puis parcours terminé', () => {
  let d = { propose: true, etapes: {} };
  const ctx = { aChoisi: true, lecons: 1 };
  for (const e of ETAPES.filter((x) => x.type === 'problemes')) for (let i = 0; i < OBJECTIF; i++) d = noter(d, e.id, true);
  assert.equal(enCours(etat(d, ctx)).id, 'mats-base');
  assert.deepEqual(FINALES_BONUS, ['tour', 'mat-ou-pat']);
  assert.equal(etat(d, { ...ctx, finales: { escalier: { ok: true }, tour: { ok: true } } }).find((e) => e.id === 'mats-base').fait, false);
  const finales = { escalier: { ok: true }, dame: { ok: true } };
  assert.equal(etat(d, { ...ctx, finales }).find((e) => e.id === 'mats-base').ok, 2);
  assert.equal(enCours(etat(d, { finales, aChoisi: true, lecons: 0 })).id, 'ouvertures');
  assert.equal(enCours(etat(d, { ...ctx, finales })), null);
});

test('proposé d’office aux débutants seulement', () => {
  assert.equal(pourDebutant('moins1000'), true);
  assert.equal(pourDebutant('inconnu'), true);
  assert.equal(pourDebutant('1000-1400'), false);
  assert.equal(pourDebutant('plus1400'), false);
});

test('parcours proposé selon l’objectif : pas pour « gagner des points » ni « préparer un tournoi »', () => {
  assert.equal(parcoursPour({ objectif: 'bases', cote: '1000-1400' }), true);
  assert.equal(parcoursPour({ objectif: 'bases', cote: 'plus1400' }), false);
  assert.equal(parcoursPour({ objectif: 'points', cote: 'moins1000' }), false);
  assert.equal(parcoursPour({ objectif: 'tournoi', cote: 'inconnu' }), false);
  assert.equal(parcoursPour({ objectif: 'amuser', cote: 'moins1000' }), true);
  assert.equal(parcoursPour({ objectif: 'amuser', cote: '1000-1400' }), false);
  assert.equal(parcoursPour(null), false);
});

test('niveau des explications d’après le questionnaire', async () => {
  const { niveauExplications } = await import('../../site/js/parcours-core.js');
  assert.equal(niveauExplications({ cote: 'regles' }), 'debutant');
  assert.equal(niveauExplications({ cote: 'moins1000' }), 'debutant');
  assert.equal(niveauExplications({ cote: 'inconnu' }), 'debutant');
  assert.equal(niveauExplications({ cote: '1000-1400' }), 'intermediaire');
  assert.equal(niveauExplications({ cote: '1000-1400', objectif: 'bases' }), 'debutant');
  assert.equal(niveauExplications({ cote: 'plus1400', objectif: 'bases' }), 'confirme');
  assert.equal(niveauExplications({ cote: null }), null);
});
