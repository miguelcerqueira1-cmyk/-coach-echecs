// « Gagner en Blitz » : cours de 5 leçons sur la pendule (logique sans affichage).
// Les exercices utilisent site/data/blitz.json, GÉNÉRÉ par scripts/blitz.mjs : positions de championnats du monde
// classées par Stockfish (profondeur 18) — « reflechis » (un seul bon coup), « vite » (plusieurs coups se valent),
// « sur » (1 coup sûr, 2 coups tentants qui perdent). Les textes des leçons sont des conseils, sans aucun chiffre inventé.
// Progression : coach-echecs:blitz-v1 = { lecons: { <id>: { bons, total, essais, fait } } }.

const CLE = 'coach-echecs:blitz-v1';

// Chaque leçon : quelques phrases (Miguel), puis un exercice. `tirage` = nombre de positions de chaque sorte.
export const LECONS = [
  {
    id: 'pendule', titre: ['Ta pendule est une pièce de plus', 'Your clock is one more piece'],
    textes: [
      ['En Blitz, chaque joueur a quelques minutes pour toute la partie. Si ta pendule tombe à zéro, tu perds, même avec une position gagnante (sauf si ton adversaire n’a plus de quoi te mater).', 'In Blitz, each player has a few minutes for the whole game. If your clock runs out you lose, even in a winning position (unless your opponent has nothing left to mate you with).'],
      ['Le secret : ne pas penser autant à chaque coup. Certains coups se jouent tout de suite, d’autres méritent qu’on s’arrête.', 'The secret: don’t think the same amount on every move. Some moves can be played at once, others deserve a pause.'],
      ['Exercice : pour chaque position, décide vite : « je réfléchis » ou « je joue vite ». Tu as quelques secondes.', 'Exercise: for each position, decide quickly: “I think” or “I play fast”. You have a few seconds.'],
    ],
    tirage: { reflechis: 3, vite: 3 }, secondes: 6,
  },
  {
    id: 'ouverture', titre: ['Tes coups d’ouverture : vite, tu les connais', 'Your opening moves: fast, you know them'],
    textes: [
      ['Au début de la partie, joue vite les coups que tu as appris dans tes leçons : tu gardes ton temps pour plus tard.', 'At the start of the game, play the moves you learnt in your lessons quickly: you save your time for later.'],
      ['Quand plusieurs coups sont bons, ne cherche pas le coup parfait : prends un bon coup et avance.', 'When several moves are good, don’t look for the perfect one: take a good move and move on.'],
    ],
    tirage: { vite: 5, reflechis: 1 }, secondes: 5,
  },
  {
    id: 'reflechir', titre: ['Les moments où il faut réfléchir', 'The moments to think'],
    textes: [
      ['Arrête-toi quand ton adversaire vient de menacer quelque chose, quand tu peux prendre une pièce, ou quand il y a un échec.', 'Stop when your opponent has just threatened something, when you can take a piece, or when there is a check.'],
      ['Ce sont souvent des positions où un seul coup est bon : là, quelques secondes de plus valent la peine.', 'These are often positions where only one move is good: there, a few more seconds are worth it.'],
    ],
    tirage: { reflechis: 4, vite: 3 }, secondes: 5,
  },
  {
    id: 'sur', titre: ['Peu de temps : joue des coups sûrs', 'Short on time: play safe moves'],
    textes: [
      ['Quand ta pendule est presque vide, ne joue pas une prise ou un échec sans regarder ce qui revient : c’est comme ça qu’on perd des pièces. Un coup sûr peut être une prise, à condition que rien ne soit laissé en prise après.', 'When your clock is almost empty, don’t play a capture or a check without looking at what comes back: that’s how pieces get lost. A safe move can be a capture, as long as nothing is left hanging afterwards.'],
      ['Exercice : parmi 3 coups, trouve le coup sûr. Les 2 autres sont tentants, mais Stockfish les trouve nettement moins bons.', 'Exercise: among 3 moves, find the safe one. The other 2 are tempting, but Stockfish finds them clearly weaker.'],
    ],
    tirage: { sur: 6 }, secondes: 8,
  },
  {
    id: 'finir', titre: ['Gagner une position gagnante… à temps', 'Win a winning position… in time'],
    textes: [
      ['Quand tu as l’avantage, garde le jeu simple : protège tes pièces, échange quand tu es en avance, ne laisse pas de chances à ton adversaire.', 'When you are ahead, keep it simple: protect your pieces, trade when you are ahead, give your opponent no chances.'],
      ['Dernier exercice : tout mélangé. Puis joue une vraie partie avec une pendule contre Miguel.', 'Last exercise: everything mixed. Then play a real game with a clock against Miguel.'],
    ],
    tirage: { reflechis: 2, vite: 2, sur: 2 }, secondes: 6, partie: true,
  },
];

// Positions d'un essai : `tirage` de chaque sorte, en décalant à chaque nouvel essai (on ne revoit pas tout de suite les mêmes).
export function tirer(data, lecon, essai = 0) {
  const out = [];
  for (const [type, n] of Object.entries(lecon.tirage)) {
    const pool = data[type] || [];
    const depart = LECONS.slice(0, LECONS.indexOf(lecon)).reduce((s, l) => s + (l.tirage[type] || 0), 0);
    for (let k = 0; k < n && pool.length; k++) out.push({ type, ...pool[(depart + essai * n + k) % pool.length] });
  }
  // Mélange fixe : les sortes alternent.
  return out.map((x, i) => [(i * 7 + 3) % (out.length + 5), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
}

// Bonne réponse d'une position : « reflechis » / « vite » ; pour « sur », le coup sûr.
export const bonneReponse = (pos) => (pos.type === 'sur' ? pos.bon : pos.type);

// Les 3 coups proposés pour « sur », ordre fixe mélangé.
export function choixSur(pos) {
  const t = [pos.bon, ...pos.mauvais];
  const k = pos.id.length % 3;
  return [...t.slice(k), ...t.slice(0, k)];
}

let cache = null;
export async function chargerBlitz(url = './data/blitz.json') {
  if (cache) return cache;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`blitz ${r.status}`);
  cache = await r.json();
  return cache;
}
export function lire(store = globalThis.localStorage) {
  try { const v = JSON.parse(store?.getItem(CLE) || 'null'); return { lecons: v?.lecons || {} }; } catch { return { lecons: {} }; }
}
export function enregistrer(etat, store = globalThis.localStorage) {
  try { store?.setItem(CLE, JSON.stringify(etat)); } catch { /* plein */ }
}
// Résultat d'un essai : meilleur score gardé, nombre d'essais compté.
export function noter(etat, id, bons, total, date = new Date().toISOString().slice(0, 10)) {
  const a = etat.lecons[id];
  const mieux = !a || bons / total > a.bons / a.total;
  etat.lecons[id] = { bons: mieux ? bons : a.bons, total: mieux ? total : a.total, essais: (a?.essais || 0) + 1, fait: date };
  return etat;
}
// Leçon réussie : au moins 2 bonnes réponses sur 3 à son meilleur essai (audit 24 déc. : 0 sur 6 ne compte plus).
export const SEUIL_REUSSITE = 2 / 3;
export const reussie = (r) => !!r && r.total > 0 && r.bons / r.total >= SEUIL_REUSSITE - 1e-9;
export const prochaine = (etat) => LECONS.find((l) => !reussie(etat.lecons[l.id])) || null;
