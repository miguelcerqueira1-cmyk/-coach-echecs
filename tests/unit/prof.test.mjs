import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profSvg, profHtml, NOM_PROF } from '../../site/js/prof.js';

test('Miguel : 3 expressions, un dessin SVG (jamais une image externe)', () => {
  for (const e of ['content', 'reflechit', 'surpris']) {
    const s = profSvg(e);
    assert.match(s, /^<svg /);
    assert.match(s, new RegExp(`data-prof-expr="${e}"`));
    assert.doesNotMatch(s, /<image|href=|\.jpe?g|\.png/i);
  }
  assert.notEqual(profSvg('content'), profSvg('surpris'));
});

test('la bulle porte son nom et garde le contenu donné', () => {
  const h = profHtml('<p data-msg>Salut</p>');
  assert.equal(NOM_PROF, 'Miguel');
  assert.match(h, /data-prof/);
  assert.match(h, />Miguel</);
  assert.match(h, /<p data-msg>Salut<\/p>/);
});
