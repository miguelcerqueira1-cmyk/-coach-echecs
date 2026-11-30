// Objectif de cote (logique pure) : un but sur un site et une cadence, comparé à la cote réelle lue sur
// Lichess (historique public) ou Chess.com (classement actuel). Aucune prédiction ni estimation : départ,
// actuel, objectif et écart, rien d'autre.
// Données : coach-echecs:objectif-v1 { site: 'lichess' | 'chesscom', perf: 'blitz' | 'rapid' | 'bullet',
//   cible, depart, debut: 'AAAA-MM-JJ' } (ou absent).

export const KEY = 'coach-echecs:objectif-v1';
export const PERFS_OBJECTIF = ['blitz', 'rapid', 'bullet'];
export const SITES_OBJECTIF = ['lichess', 'chesscom'];

export function lire(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || 'null');
    if (v && SITES_OBJECTIF.includes(v.site) && PERFS_OBJECTIF.includes(v.perf) && Number.isFinite(v.cible) && Number.isFinite(v.depart)) return v;
  } catch { /* illisible */ }
  return null;
}
export function ecrire(o, storage = globalThis.localStorage) {
  try { if (o) storage.setItem(KEY, JSON.stringify(o)); else storage.removeItem(KEY); } catch { /* stockage plein */ }
}

// Nouvel objectif : la cote actuelle devient le point de départ ; la cible doit être au-dessus.
export function creer({ site, perf, cible, actuel, now = new Date() }) {
  const c = Math.round(Number(cible));
  const a = Math.round(Number(actuel));
  if (!SITES_OBJECTIF.includes(site) || !PERFS_OBJECTIF.includes(perf)) throw new Error('site ou cadence inconnu');
  if (actuel == null || actuel === '' || !Number.isFinite(a)) throw new Error('cote actuelle inconnue');
  if (!Number.isFinite(c) || c <= a || c > 3500) throw new Error('objectif invalide');
  return { site, perf, cible: c, depart: a, debut: now.toISOString().slice(0, 10) };
}

// Où j'en suis : écart restant et part du chemin faite (0 à 100, arrondie), objectif atteint ou non.
export function avancement(o, actuel) {
  if (!o || !Number.isFinite(actuel)) return null;
  const total = o.cible - o.depart;
  const fait = actuel - o.depart;
  return { depart: o.depart, actuel, cible: o.cible, reste: Math.max(0, o.cible - actuel), gagne: fait, pct: Math.max(0, Math.min(100, Math.round((100 * fait) / total))), atteint: actuel >= o.cible };
}

// Cote actuelle d'une cadence : séries Lichess (seriesLichess : { id, actuel }) ou classements
// Chess.com (statsChessCom : { id, actuel }).
export const coteDe = (liste, perf) => (liste || []).find((s) => s.id === perf)?.actuel ?? null;
