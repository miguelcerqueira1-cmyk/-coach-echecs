import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nomFr, commentaires, lessonSteps, courseOrder } from '../../site/js/lesson-core.js';

const data = JSON.parse(readFileSync(new URL('../../site/data/repertoire.json', import.meta.url), 'utf8'));
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

test('noms d’ouverture traduits (nom officiel conservé à part)', () => {
  assert.equal(nomFr("Queen's Gambit Declined: Orthodox Defense, Main Line"), 'Gambit Dame refusé : Défense orthodoxe, ligne principale');
  assert.equal(nomFr('Caro-Kann Defense: Advance Variation, Short Variation'), 'Défense Caro-Kann : Variante d’avance, variante Short');
  assert.equal(nomFr("Queen's Gambit Declined: Orthodox Defense, Bd3 Line"), 'Gambit Dame refusé : Défense orthodoxe, ligne Fd3');
  assert.equal(nomFr('Caro-Kann Defense: Karpov Variation'), 'Défense Caro-Kann : Variante Karpov');
});

test('commentaires factuels : centre, développement, clouage, roque, prise, échec', () => {
  assert.match(commentaires(START, 'd4').join(' '), /centre/);
  const fen = 'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 0 4';
  const n = commentaires(fen, 'Bg5').join(' ');
  assert.match(n, /Développement/);
  assert.match(n, /Cloue le Cavalier en f6 sur la Dame en d8/);
  assert.match(commentaires('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'O-O').join(' '), /Petit roque/);
  assert.match(commentaires('rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2', 'dxc4').join(' '), /Prend le pion en c4/);
});

test('leçon : un pas par demi-coup, noms atteints, coups de notre camp marqués', () => {
  const e = data.entries.find((x) => x.id === 'gd-orthodoxe');
  const steps = lessonSteps(e, 'w');
  assert.equal(steps.length, e.san.length);
  assert.ok(steps[0].ours && !steps[1].ours);
  assert.equal(steps[2].nom.fr, 'Gambit Dame');
  assert.ok(steps.some((s) => s.nom?.fr === 'Gambit Dame refusé : Défense orthodoxe'));
  for (const s of steps) assert.ok(s.notes.length >= 1);
});

test('ordre du cours : théorie d’abord, toutes les fiches présentes', () => {
  for (const rep of ['gd', 'ck']) {
    const o = courseOrder(data.entries, rep);
    assert.equal(o.length, data.entries.filter((e) => e.rep === rep).length);
    const firstNonTheory = o.findIndex((e) => e.badge !== 'theorie');
    assert.ok(o.slice(firstNonTheory).every((e) => e.badge !== 'theorie'));
  }
});

test('premierePhrase : « À retenir » de l’écran de fin, sans couper les coups', async () => {
  const { premierePhrase } = await import('../../site/js/lesson-core.js');
  assert.equal(premierePhrase('Après …c4, la Dame b3 est attaquée par un pion : prendre en b7 par réflexe la perd simplement (…Fxb7). Il fallait retirer la Dame (Dc2, Dd1).'),
    'Après …c4, la Dame b3 est attaquée par un pion : prendre en b7 par réflexe la perd simplement (…Fxb7).');
  assert.equal(premierePhrase('Le pion g5 tombe gratuitement. Après 6.Cb5, la menace Cc7+ gagne. Fin.'), 'Le pion g5 tombe gratuitement. Après 6.Cb5, la menace Cc7+ gagne.');
  assert.equal(premierePhrase('Une seule phrase avec 1.d4 dedans.'), 'Une seule phrase avec 1.d4 dedans.');
  assert.equal(premierePhrase(''), '');
});

test('mots simples : 1re apparition de chaque mot technique soulignée, texte échappé, accents gérés', async () => {
  const { annoter } = await import('../../site/js/lexique.js');
  const h = annoter('Cloue le Cavalier <f6> ; cloue encore, puis développe vers le centre.', false);
  assert.equal((h.match(/data-mot="clouer"/g) || []).length, 1);
  assert.match(h, /data-mot="developper"[^>]*>développe</);
  assert.match(h, /data-mot="centre"/);
  assert.match(h, /&lt;f6&gt;/);
  assert.doesNotMatch(annoter('Le déclouage', false), /data-mot/); // pas au milieu d'un mot
  assert.match(annoter('The bishop pins the knight.', true), /data-mot="clouer"[^>]*>pins</);
});

test('nomFr : noms courants des leçons entièrement en français (audit 24 déc.)', () => {
  assert.equal(nomFr('Italian Game: Two Knights Defense, Knight Attack'), 'Partie italienne : Défense des deux Cavaliers, attaque du Cavalier');
  assert.equal(nomFr('Four Knights Game: Spanish Variation'), 'Partie des quatre Cavaliers : Variante espagnole');
  assert.equal(nomFr('Nimzo-Indian Defense'), 'Défense nimzo-indienne');
  assert.equal(nomFr("Petrov's Defense: Stafford Gambit Accepted"), 'Défense Petrov : Gambit Stafford accepté');
  assert.equal(nomFr('Italian Game: Two Knights Defense, Traxler Counterattack'), 'Partie italienne : Défense des deux Cavaliers, contre-attaque Traxler');
  assert.equal(nomFr('London System, with Be2'), 'Système de Londres, avec Fe2');
});
