import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ajouter, noterOuvertures, bilanSemaine, serieJours, meilleureSerie, parSemaine, palier, paliersCote, categories } from '../../site/js/progres-core.js';

const vide = () => ({ j: {}, ouv: [] });
const le = (iso) => new Date(`${iso}T12:00:00`);

test('journal : activités du jour et variantes apprises (un point par changement)', () => {
  let d = ajouter(vide(), 'pb', 3, le('2026-12-01'));
  d = ajouter(d, 'pb', 2, le('2026-12-01'));
  d = ajouter(d, 'inconnu', 1, le('2026-12-01'));
  assert.deepEqual(d.j['2026-12-01'], { pb: 5 });
  d = noterOuvertures(d, 1, le('2026-12-01'));
  d = noterOuvertures(d, 1, le('2026-12-02'));
  d = noterOuvertures(d, 2, le('2026-12-02'));
  assert.deepEqual(d.ouv, [{ d: '2026-12-01', n: 1 }, { d: '2026-12-02', n: 2 }]);
});

test('bilan de la semaine comparé aux 7 jours d’avant ; séries de jours', () => {
  let d = vide();
  d = ajouter(d, 'pb', 10, le('2026-11-24'));
  d = ajouter(d, 'pb', 4, le('2026-12-02'));
  d = ajouter(d, 'lec', 1, le('2026-12-03'));
  const routine = { '2026-12-01': { faits: ['theorie'] } };
  const b = Object.fromEntries(bilanSemaine(d, routine, le('2026-12-03')).map((x) => [x.id, x]));
  assert.equal(b.pb.v, 4); assert.equal(b.pb.ecart, -6);
  assert.equal(b.lec.v, 1); assert.equal(b.jours.v, 3);
  assert.equal(serieJours(d, routine, le('2026-12-03')), 3);
  assert.equal(meilleureSerie(d, routine), 3);
  assert.equal(parSemaine(d, routine, le('2026-12-03')).at(-1), 6);
});

test('paliers : prochain palier, reste et pourcentage', () => {
  assert.deepEqual(palier(1276, [1200, 1250, 1300]), { bas: 1250, haut: 1300, reste: 24, pct: 52 });
  assert.equal(palier(500, [1, 3]).haut, null);
  assert.deepEqual(paliersCote(1276), [1150, 1200, 1250, 1300, 1350]);
});

test('catégories : vides au départ (avec un conseil), remplies avec les vraies données', () => {
  const c0 = categories({ suivi: vide(), problemes: { classement: 1200, histo: [] }, rush: { best: 0, parties: [] }, now: le('2026-12-03') });
  assert.deepEqual(c0.map((c) => c.id), ['pb', 'ouv', 'part', 'don', 'vit', 'reg']);
  assert.ok(c0.find((c) => c.id === 'pb').vide);
  const c = categories({
    suivi: { j: { '2026-12-02': { gag: 2 } }, ouv: [{ d: '2026-12-01', n: 4 }] },
    problemes: { classement: 1276, histo: [{ d: '2026-12-01', r: 1210 }, { d: '2026-12-02', r: 1276 }] },
    rush: { best: 12, parties: [{ score: 8 }, { score: 12 }] },
    enLigne: { nom: 'Lichess Blitz', points: [{ t: 1, r: 1100 }, { t: 2, r: 1190 }] },
    now: le('2026-12-03'),
  });
  const pb = c.find((x) => x.id === 'pb');
  assert.equal(pb.valeur, 1276); assert.equal(pb.record, 1276); assert.equal(pb.palier.reste, 24);
  const part = c.find((x) => x.id === 'part');
  assert.equal(part.source, 'Lichess Blitz'); assert.equal(part.valeur, 1190);
  assert.equal(c.find((x) => x.id === 'ouv').valeur, 4);
  assert.equal(c.find((x) => x.id === 'vit').record, 12);
});

test('catégorie Pièces données : dernière partie, record = minimum, badges sans rien donner', () => {
  const c = categories({ suivi: vide(), problemes: { classement: 1200, histo: [] }, rush: { best: 0, parties: [] },
    donnees: [{ n: 3 }, { n: 0 }, { n: 0 }, { n: 0 }, { n: 1 }], now: le('2026-12-03') }).find((x) => x.id === 'don');
  assert.equal(c.valeur, 1); assert.equal(c.record, 0); assert.ok(c.inverse);
  assert.deepEqual(c.badges.map((b) => b.ok), [true, true, false]);
});
