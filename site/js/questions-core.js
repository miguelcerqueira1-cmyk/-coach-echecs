// Questions posées plus tard (2026-12-15, premier lancement raccourci) : le questionnaire de départ ne demande
// plus que le niveau, l'objectif et les ouvertures ; le temps par jour, ce qui fait perdre et où l'on joue
// sont demandés ensuite, une question à la fois (écran « Bravo » de fin de leçon, routine du jour).
// En attendant, la routine utilise des valeurs provisoires (PROVISOIRE). Logique pure, testée par node:test.
// Données : coach-echecs:questions-v1 { aDemander: [id…], reporte: { id: 'AAAA-MM-JJ' } }.

export const KEY = 'coach-echecs:questions-v1';
export const ORDRE = ['temps', 'besoins', 'jeu'];
// Routine provisoire d'un nouveau joueur : courte (15 min), parties contre l'ordinateur dans l'appli.
export const PROVISOIRE = { temps: 15, sites: [], cadences: [], horsLigne: true };

const jourDe = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function lire(storage = globalThis.localStorage) {
  try {
    const d = JSON.parse(storage.getItem(KEY) || 'null');
    if (d && Array.isArray(d.aDemander)) return { aDemander: d.aDemander.filter((x) => ORDRE.includes(x)), reporte: d.reporte && typeof d.reporte === 'object' ? d.reporte : {} };
  } catch { /* données illisibles : rien à demander */ }
  return { aDemander: [], reporte: {} };
}

function ecrire(d, storage) {
  try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage bloqué */ }
}

// Joueur arrivé par le questionnaire raccourci (sa 1re leçon passe avant la routine tant qu'il n'en a suivi aucune).
export function nouveauDepart(storage = globalThis.localStorage) {
  try { return storage.getItem(KEY) !== null; } catch { return false; }
}

// Fin du questionnaire de départ : toutes les questions restent à poser.
export function initialiser(storage = globalThis.localStorage) {
  ecrire({ aDemander: [...ORDRE], reporte: {} }, storage);
}

// Prochaine question à poser (null s'il n'y en a plus, ou si toutes ont été remises à plus tard aujourd'hui).
export function prochaine(storage = globalThis.localStorage, now = new Date()) {
  const d = lire(storage);
  const auj = jourDe(now);
  return d.aDemander.find((id) => d.reporte[id] !== auj) || null;
}

export function repondue(id, storage = globalThis.localStorage) {
  const d = lire(storage);
  d.aDemander = d.aDemander.filter((x) => x !== id);
  delete d.reporte[id];
  ecrire(d, storage);
}

// « Plus tard » : la question revient demain.
export function reporter(id, storage = globalThis.localStorage, now = new Date()) {
  const d = lire(storage);
  if (!d.aDemander.includes(id)) return;
  d.reporte[id] = jourDe(now);
  ecrire(d, storage);
}

// Réponse appliquée au profil de la routine (objet profil brut, avant normaliserProfil).
export function appliquer(profil, id, valeur) {
  const p = { ...profil };
  if (id === 'temps') p.temps = Number(valeur);
  if (id === 'besoins') p.besoins = [...valeur];
  if (id === 'jeu') {
    if (valeur.horsLigne) { p.horsLigne = true; p.sites = []; p.cadences = []; }
    else { p.horsLigne = false; p.sites = [...valeur.sites]; p.cadences = [...valeur.cadences]; }
  }
  return p;
}
