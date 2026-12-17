// Banque du Puzzle Rush (2026-12-17) : construite à partir des banques locales par thème
// (site/data/problemes/<thème>.json, base de problèmes Lichess CC0). Rien n'est inventé : chaque problème
// est repris tel quel (position, coups, difficulté) et rejoué avec chess.js.
// Sélection : sans doublon, solutions courtes (au plus 5 coups après le coup adverse, comme un Rush),
// au plus PAR_PALIER problèmes par tranche de 50 points de difficulté (choix stable : tri par identifiant).
//   node scripts/problemes-rush.mjs            → écrit site/data/problemes-rush.json
//   node scripts/problemes-rush.mjs --check    → échoue si le fichier n'est pas à jour
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';

const DIR = 'site/data/problemes';
const OUT = 'site/data/problemes-rush.json';
const PAR_PALIER = 60;
const MAX_COUPS = 6; // coup adverse + 5 coups de solution

const vus = new Map();
for (const f of readdirSync(DIR).filter((n) => n.endsWith('.json')).sort()) {
  const j = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
  for (const e of j.problemes || []) if (Array.isArray(e) && !vus.has(e[0])) vus.set(e[0], e);
}

const valide = ([, fen, coups]) => {
  const ucis = String(coups).split(' ');
  if (ucis.length < 2 || ucis.length > MAX_COUPS) return false;
  try {
    const c = new Chess(fen);
    for (const u of ucis) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    return true;
  } catch { return false; }
};

const paliers = new Map();
for (const e of [...vus.values()].filter(valide).sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const k = Math.floor(Number(e[3]) / 50);
  const l = paliers.get(k) || [];
  if (l.length < PAR_PALIER) { l.push(e); paliers.set(k, l); }
}
const problemes = [...paliers.keys()].sort((a, b) => a - b).flatMap((k) => paliers.get(k)).sort((a, b) => a[3] - b[3] || (a[0] < b[0] ? -1 : 1));
const sortie = JSON.stringify({ source: 'Base de problèmes Lichess (database.lichess.org)', licence: 'CC0', problemes }) + '\n';

if (process.argv.includes('--check')) {
  let actuel = '';
  try { actuel = readFileSync(OUT, 'utf8'); } catch { /* absent */ }
  if (actuel !== sortie) { console.error(`${OUT} n'est pas à jour : node scripts/problemes-rush.mjs`); process.exit(1); }
  console.log(`${OUT} à jour (${problemes.length} problèmes).`);
} else {
  writeFileSync(OUT, sortie);
  console.log(`${OUT} : ${problemes.length} problèmes, de ${problemes[0][3]} à ${problemes.at(-1)[3]}.`);
}
