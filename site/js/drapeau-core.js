// « Avant le drapeau » (maquette validée https://claude.ai/artifact/3CytSuArCVpYNodVKuMjun) : logique pure.
// Une série = 5 positions gagnantes, de plus en plus longues à conclure ; ma pendule (15 s, 30 s ou 1 min par
// position) ne tourne que quand c'est à moi ; l'ordinateur répond tout de suite. Gagné = mat (ou pion promu en
// gardant le gain) avant 0:00 ; perdu = drapeau tombé, pat, ou gain lâché (contrôle Stockfish, finales-core).
// Sources : mats de base et finales de pions = site/data/finales.js ; positions très gagnantes =
// site/data/drapeau.json (problèmes Lichess CC0, mat en 2 à 10 vérifié par Stockfish, scripts/drapeau-positions.mjs).
// Clé `coach-echecs:drapeau-v1` : { best: { 'mats-30': 4 }, rates: [ids] } (positions ratées, rejouées en tête).

export const KEY = 'coach-echecs:drapeau-v1';
export const TEMPS = [15, 30, 60];
export const PAR_SERIE = 5;
export const CATEGORIES = ['mats', 'gagnantes', 'pions'];
const LIMITE = 999; // la pendule est la seule limite (apresMonCoup compare le nombre de coups à `limite`)

export function lire(storage = globalThis.localStorage) {
  try {
    const d = JSON.parse(storage?.getItem(KEY) || 'null');
    return { best: d?.best && typeof d.best === 'object' ? d.best : {}, rates: Array.isArray(d?.rates) ? d.rates : [] };
  } catch { return { best: {}, rates: [] }; }
}
export function ecrire(d, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify(d)); } catch { /* stockage plein */ }
}

// Positions d'une catégorie. finales : site/data/finales.js ; gagnantes : positions de drapeau.json.
// Chaque position : { id, fen, but, camp, limite, poids (difficulté croissante), astuce?, en? }.
export function positions(cat, { finales = [], gagnantes = [] } = {}) {
  if (cat === 'gagnantes') {
    return gagnantes.map(([id, fen, mat]) => ({ id: `g-${id}`, fen, but: 'mat', camp: fen.split(' ')[1], limite: LIMITE, poids: mat, mat }));
  }
  const groupe = cat === 'pions' ? 'pions' : 'mats';
  const but = cat === 'pions' ? 'promotion' : 'mat';
  const out = [];
  for (const f of finales) {
    if (f.groupe !== groupe || f.but !== but) continue;
    const versions = [...Object.entries(f.niveaux || {}).map(([n, v]) => [n, v]), ['difficile', f]];
    for (const [n, v] of versions) {
      out.push({ id: `${f.id}-${n}`, finale: f.id, fen: v.fen, but, camp: f.camp, limite: LIMITE, poids: v.limite ?? f.limite, astuce: v.astuce || null, en: v.en || null, titre: f.titre, enTitre: f.en?.titre || null });
    }
  }
  return out;
}

// Série de n positions de difficulté croissante : la réserve triée par poids est coupée en n tranches, une
// position tirée par tranche. Plus la pendule est courte, plus on reste dans les positions courtes à conclure.
// Les positions ratées (rates) passent en premier. rnd : fonction aléatoire (tests).
export function serie(pool, { temps = 30, rates = [], n = PAR_SERIE, rnd = Math.random } = {}) {
  if (!pool.length) return [];
  const tri = [...pool].sort((a, b) => a.poids - b.poids);
  const part = temps <= 15 ? 0.6 : temps <= 30 ? 0.85 : 1;
  const reserve = tri.slice(0, Math.max(n, Math.ceil(tri.length * part)));
  const out = [];
  const dejaRates = rates.map((id) => pool.find((p) => p.id === id)).filter(Boolean).slice(0, 2);
  out.push(...dejaRates);
  const reste = n - out.length;
  for (let i = 0; i < reste; i++) {
    const a = Math.floor((i * reserve.length) / reste);
    const b = Math.max(a + 1, Math.floor(((i + 1) * reserve.length) / reste));
    const tranche = reserve.slice(a, b).filter((p) => !out.includes(p));
    const choix = tranche.length ? tranche : reserve.filter((p) => !out.includes(p));
    out.push((choix.length ? choix : reserve)[Math.floor(rnd() * (choix.length || reserve.length))]);
  }
  return out.sort((x, y) => x.poids - y.poids);
}

// Fin de série : record par catégorie et pendule ; positions ratées gardées (20 au plus), réussies retirées.
export function finSerie(d, { cat, temps, resultats }) {
  const cle = `${cat}-${temps}`;
  const score = resultats.filter((r) => r.ok).length;
  const avant = d.best[cle] ?? null;
  const best = { ...d.best, [cle]: Math.max(avant ?? 0, score) };
  const okIds = new Set(resultats.filter((r) => r.ok).map((r) => r.id));
  const koIds = resultats.filter((r) => !r.ok).map((r) => r.id);
  const rates = [...new Set([...koIds, ...d.rates.filter((id) => !okIds.has(id))])].slice(0, 20);
  return { d: { best, rates }, score, record: avant == null || score > avant, avant };
}

// Pendule : « 0:27 », et dixièmes sous 10 s (« 9.4 »).
export function pendule(ms) {
  const t = Math.max(0, ms);
  if (t < 10000) return (Math.floor(t / 100) / 10).toFixed(1);
  const s = Math.ceil(t / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
