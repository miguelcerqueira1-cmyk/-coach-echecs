// Problème du jour (2026-12-17) : un problème par jour de l'année, de tout niveau et de tout thème, pris dans les
// banques locales par thème (site/data/problemes/<thème>.json, base Lichess CC0). Rien n'est inventé : position, coups,
// difficulté et thème viennent tels quels de la base ; chaque problème est rejoué avec chess.js.
// Choix stable : thème = THEMES[i % nb], difficulté visée = NIVEAUX[i % 8] (nb de thèmes et 8 premiers entre eux :
// toutes les combinaisons reviennent), problème le plus proche pas encore pris (tri par identifiant en cas d'égalité).
//   node scripts/problemes-jour.mjs            → écrit site/data/problemes-jour.json
//   node scripts/problemes-jour.mjs --check    → échoue si le fichier n'est pas à jour
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const OUT = 'site/data/problemes-jour.json';
const JOURS = 366;
const THEMES = ['mateIn2', 'fork', 'pin', 'hangingPiece', 'mateIn3', 'skewer', 'discoveredAttack', 'backRankMate', 'deflection',
  'attraction', 'sacrifice', 'trappedPiece', 'doubleCheck', 'capturingDefender', 'intermezzo', 'quietMove', 'xRayAttack',
  'defensiveMove', 'mateIn1', 'promotion', 'endgame', 'kingsideAttack', 'exposedKing', 'middlegame', 'opening'];
const NIVEAUX = [900, 1200, 1000, 1400, 1100, 1500, 1300, 1000]; // public visé 1000–1400 (audit 24 déc. : il montait à 2100)

const valide = ([, fen, coups]) => {
  const ucis = String(coups).split(' ');
  if (ucis.length < 2 || ucis.length > 8) return false;
  try {
    const c = new Chess(fen);
    for (const u of ucis) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    return true;
  } catch { return false; }
};

const banques = Object.fromEntries(THEMES.map((t) => [t,
  JSON.parse(readFileSync(`site/data/problemes/${t}.json`, 'utf8')).problemes.filter(valide).sort((a, b) => (a[0] < b[0] ? -1 : 1))]));
const pris = new Set();
const problemes = [];
for (let i = 0; i < JOURS; i++) {
  const theme = THEMES[i % THEMES.length];
  const cible = NIVEAUX[i % NIVEAUX.length];
  const p = banques[theme].filter((e) => !pris.has(e[0])).sort((a, b) => Math.abs(a[3] - cible) - Math.abs(b[3] - cible))[0];
  if (!p) throw new Error(`plus de problème pour ${theme}`);
  pris.add(p[0]);
  problemes.push([...p.slice(0, 4), theme]);
}
const sortie = JSON.stringify({ source: 'Base de problèmes Lichess (database.lichess.org)', licence: 'CC0', problemes }) + '\n';

if (process.argv.includes('--check')) {
  let actuel = '';
  try { actuel = readFileSync(OUT, 'utf8'); } catch { /* absent */ }
  if (actuel !== sortie) { console.error(`${OUT} n'est pas à jour : node scripts/problemes-jour.mjs`); process.exit(1); }
  console.log(`${OUT} à jour (${problemes.length} problèmes).`);
} else {
  writeFileSync(OUT, sortie);
  console.log(`${OUT} : ${problemes.length} problèmes.`);
}
