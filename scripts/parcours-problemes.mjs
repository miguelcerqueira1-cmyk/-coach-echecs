// Parcours débutant (21 déc.) : 10 problèmes faciles par étape (5 à faire, 5 de réserve pour « Refaire »), pris tels
// quels dans les banques locales (site/data/problemes/<thème>.json, base Lichess CC0) : position, coups et difficulté
// ne sont jamais inventés ; chaque problème est rejoué avec chess.js. Choix stable : les plus faciles d'abord (tri par
// difficulté puis identifiant), solutions courtes (2 à 4 demi-coups), thèmes mêlés quand une étape en a plusieurs.
// + « matchs » : positions de départ des matchs des étapes 3 et 8 (voir plus bas).
//   node scripts/parcours-problemes.mjs          → écrit site/data/parcours-problemes.json
//   node scripts/parcours-problemes.mjs --check  → échoue si le fichier n'est pas à jour
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const OUT = 'site/data/parcours-problemes.json';
const PAR_ETAPE = 10;
const pionsSeuls = (fen) => !/[nbrqNBRQ]/.test(fen.split(' ')[0]);
// Étape → thèmes (pris à tour de rôle) et filtre éventuel.
const ETAPES = {
  'check-list': { themes: ['hangingPiece'] },
  menace: { themes: ['defensiveMove'] },
  cachees: { themes: ['discoveredAttack', 'doubleCheck', 'skewer'] },
  tour: { themes: ['backRankMate'], filtre: (fen) => !/[qQ]/.test(fen.split(' ')[0]) },
  pions: { themes: ['endgame', 'promotion', 'defensiveMove', 'crushing', 'quietMove'], filtre: pionsSeuls, ensemble: true },
  avantage: { themes: ['crushing'] },
  plan: { themes: ['middlegame'] },
  'mat-2': { themes: ['mateIn2'] },
  ouverture: { themes: ['opening'] },
};

const valide = ([, fen, coups]) => {
  const ucis = String(coups).split(' ');
  if (ucis.length < 3 || ucis.length > 5) return false;
  try {
    const c = new Chess(fen);
    for (const u of ucis) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    return true;
  } catch { return false; }
};
const banque = (t) => JSON.parse(readFileSync(`site/data/problemes/${t}.json`, 'utf8')).problemes;
const pris = new Set();
const sortie = {};
for (const [id, { themes, filtre, ensemble }] of Object.entries(ETAPES)) {
  // ensemble : toutes les banques réunies (les plus faciles d'abord) ; sinon les thèmes à tour de rôle.
  const listes = (ensemble ? [themes.flatMap((t) => banque(t))] : themes.map((t) => banque(t))).map((b) => b.filter((e) => valide(e) && (!filtre || filtre(e[1])))
    .sort((a, b) => a[3] - b[3] || (a[0] < b[0] ? -1 : 1)));
  const l = [];
  for (let i = 0; l.length < PAR_ETAPE; i++) {
    const src = listes[i % listes.length];
    const p = src.find((e) => !pris.has(e[0]));
    if (!p) { if (listes.every((x) => x.every((e) => pris.has(e[0])))) throw new Error(`pas assez de problèmes : ${id}`); continue; }
    pris.add(p[0]);
    l.push(p.slice(0, 4));
  }
  sortie[id] = l;
}
// Matchs qui partent d'une vraie position (22 déc.) : étape 3 (attaque cachée) et étape 8 (mat en 2). On stocke la
// position APRÈS le coup de l'adversaire (le joueur a le trait), son coup en SAN et les coups du joueur dans la solution.
const MATCHS = { cachees: ['discoveredAttack'], 'mat-2': ['mateIn2'] };
const PAR_MATCH = 8;
const matchs = {};
for (const [id, themes] of Object.entries(MATCHS)) {
  const l = themes.flatMap((t) => banque(t)).filter((e) => valide(e) && !pris.has(e[0]))
    .sort((a, b) => a[3] - b[3] || (a[0] < b[0] ? -1 : 1)).slice(0, PAR_MATCH);
  if (l.length < PAR_MATCH) throw new Error(`pas assez de positions de match : ${id}`);
  matchs[id] = l.map(([pid, fen, coups, note]) => {
    pris.add(pid);
    const ucis = String(coups).split(' ');
    const c = new Chess(fen);
    const adv = c.move({ from: ucis[0].slice(0, 2), to: ucis[0].slice(2, 4), promotion: ucis[0][4] }).san;
    return [pid, c.fen(), adv, ucis.slice(1).filter((_, i) => i % 2 === 0), note];
  });
}
const texte = JSON.stringify({ source: 'Base de problèmes Lichess (database.lichess.org)', licence: 'CC0', etapes: sortie, matchs }) + '\n';
if (process.argv.includes('--check')) {
  let actuel = '';
  try { actuel = readFileSync(OUT, 'utf8'); } catch { /* absent */ }
  if (actuel !== texte) { console.error(`${OUT} n'est pas à jour : node scripts/parcours-problemes.mjs`); process.exit(1); }
  console.log(`${OUT} à jour.`);
} else {
  writeFileSync(OUT, texte);
  console.log(`${OUT} : ${Object.values(sortie).map((l) => l.length).join(' + ')} problèmes.`);
}
