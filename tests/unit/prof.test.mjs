import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profSvg, profHtml, NOM_PROF, EXPRESSIONS } from '../../site/js/prof.js';

test('Miguel : 10 expressions, un dessin SVG (jamais une image externe)', () => {
  assert.deepEqual(EXPRESSIONS, ['content', 'bravo', 'fier', 'reflechit', 'concentre', 'surpris', 'decu', 'clin', 'enerve', 'furieux']);
  for (const e of EXPRESSIONS) {
    const s = profSvg(e);
    assert.match(s, /^<svg /);
    assert.match(s, new RegExp(`data-prof-expr="${e}"`));
    assert.doesNotMatch(s, /<image|href=|\.jpe?g|\.png/i);
  }
  // Chaque tête est différente des autres (10 dessins distincts, nom compris à part).
  const dessins = EXPRESSIONS.map((e) => profSvg(e).replace(/aria-label="[^"]*" data-prof-expr="[^"]*"/, ''));
  assert.equal(new Set(dessins).size, EXPRESSIONS.length);
  // Une expression inconnue retombe sur « content ».
  assert.match(profSvg('xyz'), /data-prof-expr="content"/);
});

test('bravo, fier et déçu bougent (classe d’animation), les autres non', () => {
  assert.match(profHtml('', 'bravo'), /prof-tete prof-saut"/);
  assert.match(profHtml('', 'fier'), /prof-tete prof-saut2"/);
  assert.match(profHtml('', 'decu'), /prof-tete prof-hoche"/);
  assert.match(profHtml('', 'content'), /class="prof-tete"/);
  assert.match(profSvg('content'), /class="prof-yeux"/);
});

test('la bulle porte son nom et garde le contenu donné', () => {
  const h = profHtml('<p data-msg>Salut</p>');
  assert.equal(NOM_PROF, 'Miguel');
  assert.match(h, /data-prof/);
  assert.match(h, />Miguel</);
  assert.match(h, /<p data-msg>Salut<\/p>/);
});
