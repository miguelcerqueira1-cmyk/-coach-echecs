// Livre d'ouverture d'un ami tiré de ses vraies parties (sortie de scripts/amis-chesscom.mjs, lancé par
// .github/workflows/amis.yml) → site/js/amis-livres.js (GÉNÉRÉ). Seuls des comptes de coups sont gardés (ni parties,
// ni pseudo, ni dates). « imposes » : coups qu'il joue toujours (choix de l'utilisateur), prioritaires sur ses parties.
// Usage : node scripts/amis-livre.mjs <id> <parties.json>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { Chess } from 'chess.js';

const [id, fichier] = process.argv.slice(2);
const IMPOSES = { dimitry: { w: { '': 'd4', 'd4 d5': 'c4' }, b: { e4: 'c5' } } };
const MIN_COUP = 2; // un coup joué une seule fois n'entre pas dans le livre
const MAX_PLY = 14;

const { parties } = JSON.parse(readFileSync(fichier, 'utf8'));
// Un livre par couleur jouée par l'ami (w : il a les Blancs ; b : les Noirs).
const livre = { w: {}, b: {} };
for (const camp of ['w', 'b']) {
  const comptes = {};
  for (const p of parties.filter((x) => x.c === camp)) {
    for (let i = camp === 'w' ? 0 : 1; i < Math.min(p.san.length, MAX_PLY); i += 2) {
      const cle = p.san.slice(0, i).join(' ');
      (comptes[cle] ||= {})[p.san[i]] = (comptes[cle][p.san[i]] || 0) + 1;
    }
  }
  const L = livre[camp];
  for (const [cle, coups] of Object.entries(comptes)) {
    const garde = Object.entries(coups).filter(([, n]) => n >= MIN_COUP).sort((a, b) => b[1] - a[1]);
    if (garde.length) L[cle] = garde;
  }
  const imp = IMPOSES[id]?.[camp] || {};
  for (const [cle, coup] of Object.entries(imp)) L[cle] = [[coup, comptes[cle]?.[coup] || 1]];
  // Une suite qui passe par un coup imposé contraire n'est plus atteignable : on la retire.
  for (const cle of Object.keys(L)) {
    const sans = cle ? cle.split(' ') : [];
    if (sans.some((m, i) => imp[sans.slice(0, i).join(' ')] && imp[sans.slice(0, i).join(' ')] !== m)) { delete L[cle]; continue; }
    const c = new Chess();
    try { for (const m of sans) c.move(m); for (const [m] of L[cle]) new Chess(c.fen()).move(m); } catch { delete L[cle]; }
  }
  livre[camp] = Object.fromEntries(Object.entries(L).sort((a, b) => a[0].split(' ').length - b[0].split(' ').length || a[0].localeCompare(b[0])));
}
const sortie = 'site/js/amis-livres.js';
const tous = existsSync(sortie) ? (await import(`../${sortie}?${Date.now()}`)).LIVRES : {};
tous[id] = livre;
writeFileSync(sortie, `// GÉNÉRÉ par scripts/amis-livre.mjs depuis les parties publiques de l'ami (avec son accord) : ne pas éditer.
// { ami: { w|b (couleur de l'ami): { "coups joués avant (SAN)": [[coup, nombre de fois joué], …] } } }
export const LIVRES = ${JSON.stringify(tous, null, 0).replace(/\],"/g, '],\n    "')};
`);
console.log(id, 'Blancs', Object.keys(livre.w).length, 'positions ; Noirs', Object.keys(livre.b).length);
