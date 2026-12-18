// Rangs du Pion au Roi (18 déc., maquette https://claude.ai/artifact/2EXHLk1xcgwaft7FSHPmht) : 6 pièces, 3 marches
// chacune (I, II, III). On monte avec les points (XP) gagnés en s'entraînant (succes-core.js) : jamais en payant,
// jamais d'Elo inventé. Le dernier rang vu est gardé dans coach-echecs:rang-v1 (écran « Tu passes… » une seule fois).
export const KEY = 'coach-echecs:rang-v1';

export const PIECES = [
  { id: 'P', fr: 'Pion', en: 'Pawn', seuils: [0, 60, 130] },
  { id: 'N', fr: 'Cavalier', en: 'Knight', seuils: [200, 400, 600] },
  { id: 'B', fr: 'Fou', en: 'Bishop', seuils: [800, 1130, 1470] },
  { id: 'R', fr: 'Tour', en: 'Rook', seuils: [1800, 2500, 3250] },
  { id: 'Q', fr: 'Dame', en: 'Queen', seuils: [4000, 5000, 6100] },
  { id: 'K', fr: 'Roi', en: 'King', seuils: [7200, 9600, 12000] },
];
const ROMAIN = ['I', 'II', 'III'];

// Toutes les marches dans l'ordre : { idx, piece, marche (0-2), seuil }.
export const MARCHES = PIECES.flatMap((p, pi) => p.seuils.map((seuil, m) => ({ idx: pi * 3 + m, pi, piece: p, marche: m, seuil })));

export const nomMarche = (mq, lang = 'fr') => `${lang === 'en' ? mq.piece.en : mq.piece.fr} ${ROMAIN[mq.marche]}`;

// Rang atteint pour un total de points : marche actuelle, suivante, % vers la suivante, points restants.
export function rang(total) {
  const t = Math.max(0, Number(total) || 0);
  let i = 0;
  while (i + 1 < MARCHES.length && t >= MARCHES[i + 1].seuil) i++;
  const ici = MARCHES[i];
  const suivante = MARCHES[i + 1] || null;
  const pct = suivante ? Math.round((100 * (t - ici.seuil)) / (suivante.seuil - ici.seuil)) : 100;
  return { ...ici, total: t, suivante, pct, reste: suivante ? suivante.seuil - t : 0 };
}

// Points moyens par jour sur les 7 derniers jours (d.jours de succes-core) → estimation « ≈ n jours ».
export function moyenne7(jours = {}, now = new Date()) {
  let s = 0;
  for (let k = 0; k < 7; k++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - k);
    const cle = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    s += jours[cle] || 0;
  }
  return s / 7;
}

export function estimation(reste, parJour, lang = 'fr') {
  if (!(reste > 0) || !(parJour > 0)) return '';
  const j = Math.ceil(reste / parJour);
  const en = lang === 'en';
  if (j <= 1) return en ? '≈ 1 day' : '≈ 1 jour';
  if (j < 14) return en ? `≈ ${j} days` : `≈ ${j} jours`;
  if (j < 60) return en ? `≈ ${Math.round(j / 7)} wk` : `≈ ${Math.round(j / 7)} sem.`;
  return en ? `≈ ${Math.round(j / 30)} mo` : `≈ ${Math.round(j / 30)} mois`;
}

// Écran « Tu passes … » : à montrer si la marche actuelle dépasse la dernière vue. Un nouveau joueur (rien vu)
// enregistre son rang actuel sans fête.
export function aFeter(total, vu) {
  const r = rang(total);
  if (vu == null) return { r, feter: false };
  return { r, feter: r.idx > vu };
}

export function lireVu(storage = globalThis.localStorage) {
  try { const v = JSON.parse(storage?.getItem(KEY) || 'null'); return Number.isInteger(v?.vu) ? v.vu : null; } catch { return null; }
}
export function ecrireVu(idx, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify({ vu: idx })); } catch { /* stockage plein */ }
}
