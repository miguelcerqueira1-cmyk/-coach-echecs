// « Ta revanche » (S'entraîner → Problèmes) : logique pure. Méthode « Woodpecker » : une série fixe de problèmes
// ratés (complétée par des problèmes de ton niveau), rejouée en plusieurs tours, de plus en plus vite.
// Série battue = tous réussis en deux fois moins de temps qu'au tour 1 → +30 points de rang, puis nouvelle série.
// Problèmes : base Lichess CC0 (entrées [id, fen avant le coup adverse, coups UCI, difficulté]) ; rien d'inventé.
export const KEY = 'coach-echecs:revanche-v1';
export const TAILLES = [10, 20];
export const RATES_MAX = 200;

const vide = () => ({ rates: [], serie: null, battues: 0, vu: false });

export function lire(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || 'null');
    if (v && typeof v === 'object') return { ...vide(), ...v, rates: Array.isArray(v.rates) ? v.rates : [] };
  } catch { /* illisible */ }
  return vide();
}
export function ecrire(d, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage plein */ }
}

// Problème joué (objet de puzzles-core) → entrée de banque, pour le rejouer plus tard sans réseau.
export function entreeDe(p) {
  const d = p?.dernier;
  if (!p?.id || !p.fenAvant || !d?.from || !Array.isArray(p.solution) || !p.solution.length) return null;
  return [String(p.id), p.fenAvant, [`${d.from}${d.to}${d.promotion || ''}`, ...p.solution].join(' '), Number(p.rating) || 0];
}

// Un problème raté de plus (le plus récent en dernier, sans doublon ni problème déjà dans la série en cours).
export function noterRate(d, entree) {
  if (!Array.isArray(entree) || !entree[0]) return d;
  const id = String(entree[0]);
  if (d.serie?.entrees?.some((e) => String(e[0]) === id)) return d;
  const rates = d.rates.filter((e) => String(e[0]) !== id);
  rates.push(entree);
  return { ...d, rates: rates.slice(-RATES_MAX) };
}

// Nouvelle série de `taille` problèmes : les ratés les plus récents, complétés par `complement(n, exclus)`
// (problèmes de ton niveau). Les ratés pris sortent de la liste d'attente.
export function composer(d, taille, complement = () => []) {
  const pris = d.rates.slice(-taille).reverse();
  const exclus = new Set(pris.map((e) => String(e[0])));
  const reste = taille - pris.length;
  const ajout = reste > 0 ? (complement(reste, exclus) || []).filter((e) => Array.isArray(e) && !exclus.has(String(e[0]))).slice(0, reste) : [];
  const entrees = [...pris, ...ajout];
  return { ...d, rates: d.rates.slice(0, Math.max(0, d.rates.length - pris.length)), serie: { taille, entrees, nRates: pris.length, tours: [] } };
}

// Objectif de temps du prochain tour : la moitié du tour 1 (null avant le tour 1).
export const objectif = (serie) => (serie?.tours?.length ? Math.round(serie.tours[0].ms / 2) : null);

export function estBattue(serie, tour) {
  const obj = objectif(serie);
  return Boolean(obj && serie.tours.length >= 1 && tour.ok >= serie.entrees.length && tour.ms <= obj);
}

// Fin d'un tour : { d, battue, gain (ms gagnées sur le tour d'avant, ou null) }. Série battue → plus de série
// en cours (la prochaine ouverture en compose une nouvelle).
export function finirTour(d, { ms, ok, rates = [] }) {
  const serie = d.serie;
  if (!serie) return { d, battue: false, gain: null };
  const tour = { ms: Math.round(ms), ok, rates };
  const avant = serie.tours.at(-1)?.ms ?? null;
  const battue = estBattue(serie, tour);
  const s = { ...serie, tours: [...serie.tours, tour] };
  const nd = battue ? { ...d, serie: null, battues: (d.battues || 0) + 1, derniere: s } : { ...d, serie: s };
  return { d: nd, battue, gain: avant === null ? null : avant - tour.ms, serie: s };
}

export const meilleur = (serie) => (serie?.tours?.length ? Math.min(...serie.tours.map((t) => t.ms)) : null);

// 372000 → « 6:12 ».
export function duree(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
// 173000 → « 2 min 53 » (« 53 s » sous la minute).
export function ecart(ms) {
  const s = Math.max(0, Math.round(Math.abs(ms) / 1000));
  return s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s} s`;
}
