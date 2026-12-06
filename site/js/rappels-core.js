// Rappel d'entraînement quotidien (logique pure). Sans serveur : le rappel part à l'heure choisie quand
// l'appareil le permet (notification via le service worker), sinon il s'affiche à l'ouverture de l'appli.
// Pas de rappel si tu t'es déjà entraîné aujourd'hui, ni deux fois le même jour.
// Données (propres à l'appareil, non exportées) : coach-echecs:rappels-v1 { actif, heure: 'HH:MM', dernier: 'AAAA-MM-JJ' }.

import { langue, pl } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:rappels-v1';
export const HEURE_DEFAUT = '19:00';

const jourLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export { jourLocal };
const minutes = (hhmm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
export const heureValide = (h) => { const m = minutes(h); return m !== null && m < 24 * 60; };

export function lire(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || 'null');
    if (v && typeof v === 'object') return { actif: !!v.actif, heure: heureValide(v.heure) ? v.heure : HEURE_DEFAUT, dernier: v.dernier || '' };
  } catch { /* illisible */ }
  return { actif: false, heure: HEURE_DEFAUT, dernier: '' };
}
export function ecrire(c, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(c)); } catch { /* stockage plein */ }
}

// Le rappel est-il dû maintenant ? entraineLe : jours d'entraînement (progression-v1.jours, dates UTC
// AAAA-MM-JJ) ; on compare au jour local et au jour UTC pour ne jamais rappeler après une séance.
export function estDu(c, now = new Date(), joursEntraines = []) {
  if (!c?.actif) return false;
  const h = minutes(c.heure);
  if (h === null || now.getHours() * 60 + now.getMinutes() < h) return false;
  const j = jourLocal(now);
  if (c.dernier === j) return false;
  const jours = new Set(joursEntraines);
  return !jours.has(j) && !jours.has(now.toISOString().slice(0, 10));
}

// Texte du rappel (aucun chiffre inventé : le nombre de positions à revoir est celui du tableau de bord).
export function message({ aRevoir = 0 } = {}) {
  return {
    titre: L('BlitzRefute : ton entraînement du jour', 'BlitzRefute: today’s training'),
    texte: aRevoir > 0
      ? L(`${aRevoir} ${pl(aRevoir, 'position', 'positions')} à revoir t’attendent, et ta routine du jour.`, `${aRevoir} ${pl(aRevoir, 'position', 'positions')} to review are waiting for you, and your daily routine.`)
      : L('Ta routine du jour t’attend : quelques minutes suffisent.', 'Your daily routine is waiting: a few minutes is enough.'),
  };
}

// Ce que peut faire l'appareil. env : { notification: 'Notification' in window, permission, ios, installee }.
// 'notif' : notifications possibles ; 'ios-navigateur' : iPhone hors appli installée (pas de notification) ;
// 'aucune' : navigateur sans notifications ; dans ces deux cas, rappel à l'ouverture de l'appli.
export function capacite({ notification = false, ios = false, installee = false } = {}) {
  if (ios && !installee) return 'ios-navigateur';
  return notification ? 'notif' : 'aucune';
}
