import test from 'node:test';
import assert from 'node:assert/strict';
import { etatEssai, bilanEssai, depart, DUREE_ESSAI } from '../../site/js/essai-core.js';

const J = 86400000;
const debut = Date.UTC(2026, 11, 16, 10);
const e = { debut, fin: debut + DUREE_ESSAI, depart: { problemesOk: 10 } };

test('état de l’essai : jamais, actif (jours restants arrondis au-dessus), fini', () => {
  assert.deepEqual(etatEssai(null), { statut: 'jamais', jours: 0 });
  assert.deepEqual(etatEssai(e, debut + 1000), { statut: 'actif', jours: 7 });
  assert.deepEqual(etatEssai(e, debut + 5.5 * J), { statut: 'actif', jours: 2 });
  assert.deepEqual(etatEssai(e, debut + 7 * J - 60000), { statut: 'actif', jours: 1 });
  assert.equal(etatEssai(e, debut + 7 * J).statut, 'fini');
});

test('bilan : seulement ce qui a été fait pendant l’essai, variantes gratuites exclues', () => {
  const progression = {
    cours: { 'pro-a': { vue: debut + J }, 'pro-b': { vue: debut + 3 * J }, gratuite: { vue: debut + J }, 'pro-avant': { vue: debut - J }, 'pro-apres': { vue: debut + 9 * J } },
    sorties: [{ corrige: new Date(debut + 2 * J).toISOString() }, { corrige: new Date(debut - J).toISOString() }, {}],
  };
  const problemes = { themes: { fourchette: { n: 20, ok: 14 }, mat: { n: 5, ok: 4 } } };
  assert.deepEqual(bilanEssai(e, { progression, problemes, gratuite: (id) => id === 'gratuite' }), { variantes: 2, problemes: 8, corrections: 1 });
  assert.deepEqual(depart(problemes), { problemesOk: 18 });
  assert.deepEqual(bilanEssai(e, {}), { variantes: 0, problemes: 0, corrections: 0 });
});
