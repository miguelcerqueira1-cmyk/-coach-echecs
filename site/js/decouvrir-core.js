// Explorateur « Je découvre » (idée d'un testeur, 2026-12) : coup par coup, les coups expliqués des
// fiches et le nom officiel de la position. Aucune IA en direct, aucun chiffre :
//   - explications = « 💡 Pourquoi ce coup ? » déjà vérifiées (site/data/pourquoi/<rep>.json) ;
//   - noms = base ECO CC0 (site/data/ouvertures.json, clé de position de ouverture-core.js) ;
//   - ouvertures du site qui passent par la position = fiches (ouvertures.json : pos → fiches).
import { cle } from './ouverture-core.js';

const pos4 = (fen) => fen.split(' ').slice(0, 4).join(' ');

// tables : { rep: { 'fen4|uci': [fr, en] } } ; couleurs : { rep: 'w' | 'b' }.
// Index : fen4 → Map(uci → { uci, textes: [{ rep, fr, en }] }).
export function indexer(tables, couleurs = {}) {
  const idx = new Map();
  for (const [rep, t] of Object.entries(tables)) {
    if (!t) continue;
    for (const [k, v] of Object.entries(t)) {
      const i = k.lastIndexOf('|');
      const f = k.slice(0, i), uci = k.slice(i + 1);
      if (!idx.has(f)) idx.set(f, new Map());
      const m = idx.get(f);
      if (!m.has(uci)) m.set(uci, { uci, textes: [] });
      m.get(uci).textes.push({ rep, couleur: couleurs[rep] || null, fr: v[0], en: v[1] || v[0] });
    }
  }
  return idx;
}

// Coups expliqués depuis une position, les plus cités d'abord, puis (poids) ceux qui mènent aux lignes les plus
// couvertes par les fiches, puis ordre UCI (ordre stable). L'explication retenue vient d'abord d'un
// répertoire du camp qui joue le coup (c'est « son » coup).
export function coupsExpliques(idx, fen, lang = 'fr', poids = () => 0) {
  const m = idx.get(pos4(fen));
  if (!m) return [];
  const trait = fen.split(' ')[1];
  return [...m.values()]
    .map((c) => {
      const t = c.textes.find((x) => x.couleur === trait) || c.textes[0];
      return { uci: c.uci, texte: lang === 'en' ? t.en : t.fr, n: new Set(c.textes.map((x) => x.rep)).size, p: poids(c.uci) };
    })
    .sort((a, b) => b.n - a.n || b.p - a.p || (a.uci < b.uci ? -1 : 1));
}

// Nom officiel de la position (base ECO) : { eco, name } ou null.
export function nomPosition(ouv, fen) {
  const e = ouv?.eco?.[cle(fen)];
  return e ? { eco: e[0], name: e[1] } : null;
}

// Répertoires du site, joués avec `couleur`, dont au moins une fiche passe par cette position.
export function ouverturesDuSite(ouv, fen, couleur) {
  const ids = ouv?.pos?.[cle(fen)] || [];
  const reps = [];
  for (const i of ids) {
    const f = ouv.fiches?.[i];
    if (f && f[3] === couleur && !reps.includes(f[1])) reps.push(f[1]);
  }
  return reps;
}

// Nombre de fiches du site qui passent par une position (sert de poids : lignes principales d'abord).
export const fichesPar = (ouv, fen) => (ouv?.pos?.[cle(fen)] || []).length;

// Coup de l'adversaire de « Je découvre », tiré au hasard (pas toujours la même variante). cands : coups expliqués,
// les plus courants d'abord ; mien(k) : le coup reste dans une ouverture choisie. Poids : 4 premiers coups seulement,
// rang 1 → 4, rang 2 → 3…, ×2 pour un coup de mes ouvertures.
export function tirerCoup(cands, mien = () => false, rnd = Math.random) {
  const pool = (cands || []).slice(0, 4).map((k, i) => ({ k, w: (4 - i) * (mien(k) ? 2 : 1) }));
  const mes = (cands || []).slice(4).filter((k) => mien(k)).slice(0, 2).map((k) => ({ k, w: 2 }));
  const tous = [...pool, ...mes];
  if (!tous.length) return null;
  let r = rnd() * tous.reduce((t, x) => t + x.w, 0);
  for (const x of tous) { r -= x.w; if (r < 0) return x.k; }
  return tous.at(-1).k;
}
