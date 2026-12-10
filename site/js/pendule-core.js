// Pendule de la partie contre l'ordinateur (2026-12-10, chantier « le temps en blitz et en rapide ») : cadences
// réelles (3+2, 5+0, 10+0), décompte au dixième, incrément après chaque coup, chute du drapeau. Logique pure
// (horloge injectable, tests node:test) ; l'affichage est dans partie-stockfish.js.
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const CADENCES_PENDULE = [
  { id: 'libre', init: 0, inc: 0 },
  { id: '3+2', init: 180, inc: 2 },
  { id: '5+0', init: 300, inc: 0 },
  { id: '10+0', init: 600, inc: 0 },
];
export const cadenceDe = (id) => CADENCES_PENDULE.find((c) => c.id === id) || CADENCES_PENDULE[0];
export const nomCadence = (c) => (c.id === 'libre' ? L('Sans pendule', 'No clock') : c.id);

export class Pendule {
  constructor({ init, inc }, now = () => Date.now()) {
    this.inc = inc * 1000;
    this.now = now;
    this.reste = { w: init * 1000, b: init * 1000 };
    this.actif = null;
    this.depuis = 0;
  }

  // Le camp `camp` commence à réfléchir.
  demarrer(camp) {
    if (this.actif) this.arreter();
    this.actif = camp;
    this.depuis = this.now();
  }

  // Le camp actif a joué : on retire le temps passé, on ajoute l'incrément. Renvoie les secondes passées.
  arreter({ incrementer = true } = {}) {
    if (!this.actif) return 0;
    const passe = this.now() - this.depuis;
    const c = this.actif;
    this.reste[c] = Math.max(0, this.reste[c] - passe);
    if (incrementer && this.reste[c] > 0) this.reste[c] += this.inc;
    this.actif = null;
    return passe / 1000;
  }

  // Temps restant (ms) d'un camp, en comptant la réflexion en cours.
  restant(camp) {
    const r = this.reste[camp];
    return this.actif === camp ? Math.max(0, r - (this.now() - this.depuis)) : r;
  }

  tombe(camp) { return this.restant(camp) <= 0; }
}

// « 2:58 », et au dixième sous 10 s (« 7.4 »).
export function formatPendule(ms) {
  const s = Math.max(0, ms) / 1000;
  if (s < 10) return (Math.floor(s * 10) / 10).toFixed(1);
  const t = Math.ceil(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

// Bilan du temps de MES coups (fin de partie) : coups = [{ n, san, s }] (secondes).
// Faits seulement : temps total, moyenne, deux plus longues réflexions, coups joués en moins de 2 s.
export function bilanTemps(coups) {
  if (!coups?.length) return null;
  const total = coups.reduce((a, c) => a + c.s, 0);
  return {
    total, moy: total / coups.length,
    longs: [...coups].sort((a, b) => b.s - a.s).slice(0, 2),
    rapides: coups.filter((c) => c.s < 2).length,
    n: coups.length,
  };
}
