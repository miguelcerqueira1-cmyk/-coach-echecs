import test from 'node:test';
import assert from 'node:assert/strict';
import { matiereSons, sons } from '../../site/js/sons.js';

test('sons : verre par défaut, bois pour Érable et Noyer', () => {
  assert.equal(matiereSons('verre'), 'verre');
  assert.equal(matiereSons('foret'), 'verre');
  assert.equal(matiereSons(undefined), 'verre');
  assert.equal(matiereSons('erable'), 'bois');
  assert.equal(matiereSons('noyer'), 'bois');
});

test('sons : tous les sons existent et ne plantent pas sans audio', () => {
  for (const k of ['coup', 'prise', 'echec', 'reussite', 'erreur', 'fin', 'etoile', 'valide', 'monte', 'dame', 'coche', 'journee', 'monde']) {
    assert.equal(typeof sons[k], 'function');
    assert.doesNotThrow(() => sons[k]());
  }
});
