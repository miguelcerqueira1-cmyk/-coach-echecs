// Conseiller d'ouvertures : une proposition par situation, ouvertures existantes du bon groupe,
// niveau respecté, textes FR + EN sans chiffre inventé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conseiller, PROPOSITIONS, STYLES, THEORIES, NIVEAUX } from '../../site/js/conseiller-core.js';
import { REPERTOIRES } from '../../site/data/repertoires/meta.js';

test('chaque proposition cite des répertoires existants du bon groupe, avec un texte FR + EN', () => {
  for (const [g, liste] of Object.entries(PROPOSITIONS)) {
    for (const p of liste) {
      for (const r of p.reps) assert.equal(REPERTOIRES[r]?.groupe, g, `${r} dans ${g}`);
      assert.equal(p.texte.length, 2);
      assert.ok(p.texte.every((t) => t.length > 20));
      assert.ok(p.texte.every((t) => !/%|Elo/.test(t)), `pas de statistique : ${p.texte[0]}`);
    }
  }
});

test('toutes les combinaisons de réponses donnent une ouverture par situation, sans dépasser le niveau', () => {
  for (const style of STYLES) for (const theorie of THEORIES) for (const niveau of Object.keys(NIVEAUX)) {
    const r = conseiller({ style, theorie, niveau });
    // Débutant (niveau 0) : 3 ouvertures ; sinon une par situation, 1.c4 / 1.Cf3 compris.
    assert.deepEqual(Object.keys(r).sort(), NIVEAUX[niveau] === 0 ? ['blancs', 'contre-d4', 'contre-e4'] : ['autres', 'blancs', 'contre-d4', 'contre-e4']);
    for (const p of Object.values(r)) assert.ok(p.niveau <= NIVEAUX[niveau], `${p.reps} trop difficile pour ${niveau}`);
  }
});

test('exemples : débutant solide et peu de théorie → Londres ; attaquant 1000–1400 qui aime apprendre → Sicilienne', () => {
  const a = conseiller({ style: 'solide', theorie: 'peu', niveau: 'moins1000' });
  assert.deepEqual(a.blancs.reps, ['londres']);
  assert.deepEqual(a['contre-d4'].reps, ['gdr-noirs', 'contre-londres']);
  const b = conseiller({ style: 'attaque', theorie: 'beaucoup', niveau: '1000-1400' });
  assert.deepEqual(b['contre-e4'].reps, ['sicilienne']);
  assert.deepEqual(b['contre-d4'].reps, ['indienne-roi']);
  assert.deepEqual(b.blancs.reps, ['italienne', 'smith-morra']);
});
