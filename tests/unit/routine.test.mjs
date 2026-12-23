import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jour, blocsDuJour, cocher, noter, historique, serie, THEMES, profilDe, normaliserProfil, tempsValide, PROFIL_HISTORIQUE } from '../../site/js/routine-core.js';

test('routine : 6 blocs tous les jours (dimanche compris), thème de problèmes en alternance', () => {
  const lundi = blocsDuJour('2026-11-16');
  assert.equal(lundi.dimanche, false);
  assert.deepEqual(lundi.blocs.map((b) => b.id), ['tactique', 'vitesse', 'theorie', 'rapide', 'analyse', 'blitz']);
  const dim = blocsDuJour('2026-11-22');
  assert.equal(dim.dimanche, false);
  assert.deepEqual(dim.blocs.map((b) => b.id), ['tactique', 'vitesse', 'theorie', 'rapide', 'analyse', 'blitz']);
  const t1 = blocsDuJour('2026-11-16').blocs[0].lien.url;
  const t2 = blocsDuJour('2026-11-17').blocs[0].lien.url;
  assert.notEqual(t1, t2);
  assert.ok(THEMES.some((t) => t.url === t1));
  assert.equal(jour(new Date(2026, 0, 5)), '2026-01-05');
});

test('routine : cases cochées, suivi borné, historique et série de jours complets', () => {
  let d = { jours: {} };
  for (const b of blocsDuJour('2026-11-16').blocs) d = cocher(d, '2026-11-16', b.id, true);
  d = cocher(d, '2026-11-17', 'tactique', true);
  d = cocher(d, '2026-11-17', 'tactique', false);
  assert.deepEqual(d.jours['2026-11-17'].faits, []);
  d = noter(d, '2026-11-16', 'problemes', '14');
  d = noter(d, '2026-11-16', 'menaces', '3');
  d = noter(d, '2026-11-16', 'blitz', '');
  assert.equal(d.jours['2026-11-16'].problemes, 10, 'borné à 10');
  assert.equal(d.jours['2026-11-16'].blitz, null);
  const h = historique(d, '2026-11-17', 3);
  assert.deepEqual(h.map((x) => [x.date, x.faits, x.total, x.menaces]), [['2026-11-17', 0, 6, null], ['2026-11-16', 6, 6, 3], ['2026-11-15', 0, 6, null]]);
  assert.equal(serie(d, '2026-11-17'), 1, 'aujourd’hui pas fini : la série d’hier compte');
  assert.equal(serie(d, '2026-11-18'), 0);
});

test('routine : données abîmées → routine vide, pas de plantage', async () => {
  const { charger, historique } = await import('../../site/js/routine-core.js');
  for (const raw of ['{}', '[1]', 'null', '{"jours":null}', '{oups']) {
    const st = { getItem: () => raw };
    const d = charger(st);
    assert.deepEqual(d.jours, {});
    assert.equal(historique(d, '2026-11-16').length, 7);
  }
});

test('profil de routine : questions au premier lancement, routine d’origine gardée, routines adaptées', () => {
  assert.equal(profilDe({ jours: {} }), null);
  assert.equal(profilDe({ jours: { '2026-11-16': { faits: [] } } }), PROFIL_HISTORIQUE);
  const p20 = normaliserProfil({ temps: '20', sites: ['lichess'], cadences: ['blitz'] });
  assert.deepEqual(profilDe({ jours: {}, profil: p20 }), p20);
  // Routine d'origine inchangée : 6 blocs, partie rapide sur Chess.com, Blitz sur Lichess.
  const h = blocsDuJour('2026-11-16');
  assert.deepEqual(h.blocs.map((b) => b.id), ['tactique', 'vitesse', 'theorie', 'rapide', 'analyse', 'blitz']);
  assert.match(h.blocs.find((b) => b.id === 'rapide').lien.url, /chess\.com/);
  assert.match(h.blocs.find((b) => b.id === 'blitz').lien.url, /lichess/);
  assert.equal(h.blocs.find((b) => b.id === 'blitz').titre, 'Blitz (récompense)');
  // 20 min : 5 problèmes + théorie.
  const c = blocsDuJour('2026-11-16', p20);
  assert.deepEqual(c.blocs.map((b) => b.id), ['tactique', 'theorie']);
  assert.equal(c.blocs[0].n, 5);
  // 45 min, Lichess seul, Bullet + Rapide : Puzzle Storm, parties sur Lichess, 3 parties courtes.
  const m = blocsDuJour('2026-11-16', normaliserProfil({ temps: 45, sites: ['lichess'], cadences: ['bullet', 'rapide'] }));
  assert.deepEqual(m.blocs.map((b) => b.id), ['tactique', 'vitesse', 'theorie', 'rapide', 'analyse', 'blitz']);
  assert.match(m.blocs[1].lien.url, /lichess\.org\/storm/);
  assert.match(m.blocs.find((b) => b.id === 'rapide').lien.url, /lichess/);
  assert.equal(m.blocs.find((b) => b.id === 'blitz').titre, 'Bullet (récompense)');
  // Dimanche : la même routine qu'en semaine.
  assert.deepEqual(blocsDuJour('2026-11-22', p20).blocs.map((b) => b.id), blocsDuJour('2026-11-16', p20).blocs.map((b) => b.id));
  // Valeurs inconnues ignorées ; temps hors de 5 à 240 min → 45 min.
  assert.deepEqual(normaliserProfil({ temps: 3, sites: ['x'], cadences: [] }), { temps: 45, sites: ['lichess'], cadences: ['blitz'] });
  assert.equal(normaliserProfil({ temps: 500 }).temps, 45);
  assert.equal(normaliserProfil({ temps: 'abc' }).temps, 45);
});

test('temps par jour libre : 5 à 240 min, routine répartie selon le temps', () => {
  assert.equal(tempsValide('25'), 25);
  assert.equal(tempsValide(7.4), 7);
  assert.equal(tempsValide(''), null);
  assert.equal(tempsValide(4), null);
  assert.equal(tempsValide(241), null);
  const prof = (t) => normaliserProfil({ temps: t, sites: ['lichess'], cadences: ['blitz', 'rapide'] });
  assert.deepEqual(profilDe({ jours: {}, profil: prof(25) }).temps, 25);
  const total = (b) => b.blocs.reduce((a, x) => a + x.min, 0);
  // Moins de 45 min : problèmes + théorie, la somme fait le temps choisi.
  for (const t of [5, 10, 15, 20, 25, 30, 40]) {
    const b = blocsDuJour('2026-11-16', prof(t));
    assert.deepEqual(b.blocs.map((x) => x.id), ['tactique', 'theorie'], `${t} min`);
    assert.ok(Math.abs(total(b) - t) <= 1, `${t} min : ${total(b)}`);
  }
  assert.equal(blocsDuJour('2026-11-16', prof(10)).blocs[0].n, 3);
  assert.equal(blocsDuJour('2026-11-16', prof(40)).blocs[0].n, 10);
  // 20, 45 et 90 min : mêmes durées qu'avant.
  assert.deepEqual(blocsDuJour('2026-11-16', prof(20)).blocs.map((x) => x.min), [8, 12]);
  assert.equal(blocsDuJour('2026-11-16', prof(45)).blocs.find((x) => x.id === 'theorie').min, 10);
  assert.equal(blocsDuJour('2026-11-16', prof(90)).blocs.find((x) => x.id === 'theorie').min, 10);
  // Au-delà de 90 min : plus de théorie (30 min de plus au maximum).
  assert.equal(blocsDuJour('2026-11-16', prof(120)).blocs.find((x) => x.id === 'theorie').min, 40);
  assert.equal(blocsDuJour('2026-11-16', prof(240)).blocs.find((x) => x.id === 'theorie').min, 40);
});

test('routine sur mesure : objectif et besoins → blocs marqués, durée totale = temps choisi ; sans eux, routine d’avant', async () => {
  const { normaliserProfil, blocsDuJour, pourquoiRoutine, surMesure } = await import('../../site/js/routine-core.js');
  const p = normaliserProfil({ temps: 20, sites: ['lichess'], cadences: ['blitz'], objectif: 'points', besoins: ['pieges', 'pieces', 'faux'] });
  assert.deepEqual(p.besoins, ['pieges', 'pieces']);
  const { blocs } = blocsDuJour('2026-12-02', p);
  assert.deepEqual(blocs.map((b) => b.id), ['theorie', 'piege', 'tactique']); // leçon → exercices → partie
  assert.equal(blocs.reduce((a, b) => a + b.min, 0), 20);
  assert.ok(blocs.find((b) => b.id === 'piege').besoin && blocs.find((b) => b.id === 'tactique').besoin);
  assert.match(pourquoiRoutine(p), /gagner des points.*pièges d’ouverture et les pièces oubliées/);
  const q = normaliserProfil({ temps: 60, sites: ['chesscom'], cadences: ['rapide'], objectif: 'tournoi', besoins: ['finales', 'temps'] });
  const b2 = blocsDuJour('2026-12-02', q).blocs;
  assert.deepEqual(b2.map((b) => b.id), ['theorie', 'tactique', 'finale', 'vitesse', 'rapide']);
  assert.equal(b2.reduce((a, b) => a + b.min, 0), 60);
  // « Je ne sais pas » : un peu de tout ; le dimanche, la même routine qu'en semaine.
  assert.deepEqual(normaliserProfil({ temps: 30, besoins: ['inconnu', 'pieces'] }).besoins, ['inconnu']);
  assert.deepEqual(blocsDuJour('2026-12-06', q).blocs.map((b) => b.id), b2.map((b) => b.id));
  // Ancien profil (sans objectif ni besoins) : inchangé.
  const vieux = normaliserProfil({ temps: 20, sites: ['lichess'], cadences: ['blitz'] });
  assert.equal(surMesure(vieux), false);
  assert.equal(pourquoiRoutine(vieux), null);
  assert.deepEqual(blocsDuJour('2026-12-02', vieux).blocs.map((b) => b.id), ['tactique', 'theorie']);
});

test('liens visibles : routine d’origine comme avant ; sinon les sites cochés', () => {
  const lundi = '2026-11-30';
  const urls = (p, id) => (blocsDuJour(lundi, p).blocs.find((b) => b.id === id)?.liens || []).map((l) => l.url);
  assert.deepEqual(urls(PROFIL_HISTORIQUE, 'tactique'), ['https://www.chess.com/puzzles']);
  assert.deepEqual(urls(PROFIL_HISTORIQUE, 'vitesse'), ['https://www.chess.com/puzzles/rush']);
  assert.deepEqual(urls(PROFIL_HISTORIQUE, 'rapide'), ['https://www.chess.com/play/online']);
  assert.deepEqual(urls(PROFIL_HISTORIQUE, 'blitz'), ['https://lichess.org/']);
  const deux = { temps: 60, sites: ['lichess', 'chesscom'], cadences: ['blitz'], objectif: 'points', besoins: ['temps'] };
  assert.deepEqual(urls(deux, 'rapide'), ['https://lichess.org/', 'https://www.chess.com/play/online']);
  assert.deepEqual(urls(deux, 'vitesse'), ['https://lichess.org/storm', 'https://www.chess.com/puzzles/rush']);
  assert.equal(urls({ ...deux, sites: ['chesscom'] }, 'tactique').length, 1);
  assert.deepEqual(urls({ ...deux, horsLigne: true, sites: [] }, 'rapide'), []);
});

test('routine sur mesure : jamais plus que le temps choisi, blocs réalistes, vitesse si « je perds au temps »', async () => {
  const { normaliserProfil, blocsDuJour, DUREES, PARTIE } = await import('../../site/js/routine-core.js');
  const lundi = '2026-11-30';
  const objectifs = ['bases', 'points', 'tournoi', 'amuser'];
  const listes = [['inconnu'], ['pieces'], ['pieges'], ['finales'], ['temps'], ['pieces', 'temps'], ['pieges', 'pieces', 'finales', 'temps']];
  const jeux = [{ horsLigne: true }, { sites: ['lichess'], cadences: ['bullet'] }, { sites: ['lichess'], cadences: ['blitz'] }, { sites: ['chesscom'], cadences: ['rapide'] }, { sites: ['lichess', 'chesscom'], cadences: ['bullet', 'blitz', 'rapide'] }];
  for (const objectif of objectifs) for (const besoins of listes) for (const jeu of jeux) for (const temps of [5, 7, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240]) {
    const p = normaliserProfil({ temps, objectif, besoins, ...jeu });
    const { blocs } = blocsDuJour(lundi, p);
    const quoi = `${objectif} ${besoins} ${JSON.stringify(jeu)} ${temps} min`;
    const total = blocs.reduce((a, b) => a + b.min, 0);
    assert.ok(total <= temps, `${quoi} : ${total} min`);
    assert.ok(blocs.length >= 1, quoi);
    // Jusqu'à 60 min, la routine remplit exactement le temps choisi.
    if (temps <= 60) assert.equal(total, temps, quoi);
    for (const b of blocs) {
      if (DUREES[b.id]) assert.ok(b.min <= (b.id === 'theorie' ? (objectif === 'tournoi' ? 30 : DUREES.theorie.max) + 14 : DUREES[b.id].max), `${quoi} : ${b.id} ${b.min} min`);
      if (b.id === 'tactique') assert.ok(b.n >= 1 && b.n <= 10, quoi);
      if (b.id === 'rapide') assert.equal(b.min % PARTIE[jeu.horsLigne ? 'ordi' : b.cadence], 0, quoi);
    }
    if (besoins.includes('temps')) assert.ok(blocs.some((b) => b.id === 'vitesse'), `${quoi} : vitesse`);
  }
  // Hors ligne : la vitesse se fait avec le Rush de l'appli.
  const hors = blocsDuJour(lundi, normaliserProfil({ temps: 10, objectif: 'points', besoins: ['temps'], horsLigne: true })).blocs;
  assert.equal(hors.find((b) => b.id === 'vitesse').action, 'rush');
  // Blitz seulement : la partie dure ≈ 10 min ; beaucoup de temps → plusieurs parties, pas une leçon de 1 h.
  const long = blocsDuJour(lundi, normaliserProfil({ temps: 240, objectif: 'tournoi', besoins: ['pieges'], sites: ['lichess'], cadences: ['blitz'] })).blocs;
  assert.equal(long.find((b) => b.id === 'theorie').min, 30);
  assert.match(long.find((b) => b.id === 'rapide').titre, /^5 parties de Blitz/);
});

test('routine : 5 niveaux de problèmes (comme le parcours), et 2 problèmes au moins même avec 10 min', async () => {
  const { NIVEAUX, blocsDuJour, normaliserProfil } = await import('../../site/js/routine-core.js');
  assert.deepEqual(NIVEAUX.map((n) => n.id), ['easiest', 'easier', 'normal', 'harder', 'hardest']);
  const r = blocsDuJour('2026-12-05', normaliserProfil({ objectif: 'amuser', besoins: ['pieges'], horsLigne: true, temps: 10 }));
  const t = r.blocs.find((b) => b.id === 'tactique');
  assert.ok(t && t.n >= 2, JSON.stringify(r.blocs.map((b) => b.titre)));
});
