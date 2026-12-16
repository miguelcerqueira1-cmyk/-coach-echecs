// Essai Pro de 7 jours (maquette validée https://claude.ai/artifact/7vVdK6k9hBg2ZGphg7M7he) : fonctions pures.
// coach-echecs:essai-v1 { debut, fin, depart: { problemesOk }, bilanVu } : propre à l'appareil, gardé après
// l'essai (pour savoir qu'il a été utilisé et montrer le bilan une seule fois). Le droit à l'essai est
// accordé par le serveur (POST /v1/licence/essai : une fois par appareil, 3 par connexion sur 30 jours).
export const CLE_ESSAI = 'coach-echecs:essai-v1';
export const DUREE_ESSAI = 7 * 86400000;
const JOUR = 86400000;

// 'jamais' | 'actif' | 'fini' ; jours = jours restants (arrondi au-dessus, au moins 1 tant qu'il reste du temps).
export function etatEssai(e, now = Date.now()) {
  if (!e?.fin) return { statut: 'jamais', jours: 0 };
  if (e.fin > now) return { statut: 'actif', jours: Math.max(1, Math.ceil((e.fin - now) / JOUR)) };
  return { statut: 'fini', jours: 0 };
}

const okProblemes = (pb) => Object.values(pb?.themes || {}).reduce((a, t) => a + (t.ok || 0), 0);

// Photo de départ : seulement ce qu'il faut pour le bilan (problèmes réussis jusque-là).
export const depart = (problemes) => ({ problemesOk: okProblemes(problemes) });

// Ce qui a été fait pendant l'essai, tiré de la progression réelle de l'appareil (jamais inventé) :
// variantes Pro apprises (leçons non gratuites vues depuis le début), problèmes réussis, erreurs de mes parties corrigées.
export function bilanEssai(e, { progression = {}, problemes = {}, gratuite = () => false } = {}) {
  const debut = e?.debut || 0;
  const fin = e?.fin || Infinity;
  const dans = (t) => { const x = typeof t === 'string' ? Date.parse(t) : t; return x >= debut && x <= fin; };
  const variantes = Object.entries(progression.cours || {}).filter(([id, c]) => !gratuite(id) && dans(c?.vue)).length;
  const resolus = Math.max(0, okProblemes(problemes) - (e?.depart?.problemesOk || 0));
  const corrections = (progression.sorties || []).filter((x) => x.corrige && dans(x.corrige)).length;
  return { variantes, problemes: resolus, corrections };
}
