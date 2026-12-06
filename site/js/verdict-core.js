// Verdict du dernier coup joué (écran Moteur, maquette https://claude.ai/artifact/NuAVDj9YdkxSrHiraqvzTM) :
// bon coup / imprécision / erreur / gaffe, et en une phrase qui prend l'avantage. Tout vient des deux
// évaluations Stockfish (position avant et après le coup) ; aucun chiffre dans la phrase.
// Seuils identiques au bilan de « Mes parties » (games-core.js : CLASSES).

export const SEUILS = [
  { min: 300, id: 'gaffe', fr: 'Gaffe', en: 'Blunder', mark: '??' },
  { min: 120, id: 'erreur', fr: 'Erreur', en: 'Mistake', mark: '?' },
  { min: 50, id: 'imprecision', fr: 'Imprécision', en: 'Inaccuracy', mark: '?!' },
];

// Score (point de vue des Blancs) → centipions bornés ; un mat compte ±1000.
export function cpBlancs(s) {
  if (!s) return null;
  if (s.type === 'mate') return s.value > 0 ? 1000 : s.value < 0 ? -1000 : null;
  return Math.max(-1000, Math.min(1000, s.value));
}

// Camp qui a l'avantage et palier (0 égalité, 1 léger, 2 net, 3 gagnant), mêmes bornes que la barre.
export function niveau(s) {
  const v = cpBlancs(s);
  if (v == null) return { camp: null, palier: 0 };
  const a = Math.abs(v);
  const palier = a < 30 ? 0 : a < 100 ? 1 : a < 300 ? 2 : 3;
  return { camp: palier ? (v > 0 ? 'w' : 'b') : null, palier };
}

/**
 * @param {{ avant: object, apres: object, joueur: 'w'|'b', joue: string, meilleur?: string|null, lang?: 'fr'|'en' }} p
 * avant / apres : scores Stockfish (Blancs) avant et après le coup ; joue / meilleur : coups (déjà en notation affichée).
 * @returns {{ id, label, mark, phrase, mieux } | null}
 */
// etat (facultatif) : score de la position affichée par la barre d'avantage (ex. après la réponse adverse) ; la
// phrase « qui a l'avantage » le suit, pour que la bulle et la barre disent la même chose. Le verdict (catégorie)
// reste calculé sur avant / après.
export function verdictCoup({ avant, apres, joueur, joue, meilleur = null, lang = 'fr', etat = null }) {
  const a0 = cpBlancs(avant), a1 = cpBlancs(apres);
  if (a0 == null || a1 == null && !(apres?.type === 'mate' && apres.value === 0)) return null;
  const en = lang === 'en';
  const signe = joueur === 'w' ? 1 : -1;
  const v1 = apres.type === 'mate' && apres.value === 0 ? signe * 1000 : a1; // mat donné : rien de mieux
  const perte = meilleur && meilleur !== joue ? Math.max(0, signe * (a0 - v1)) : 0;
  const s = SEUILS.find((x) => perte >= x.min);
  if (!s) return { id: 'bon', label: en ? 'Good move' : 'Bon coup', mark: '', phrase: '', mieux: null };

  const autre = joueur === 'w' ? 'b' : 'w';
  const nom = (c, maj = true) => (en ? (c === 'w' ? 'White' : 'Black') : `${maj ? 'L' : 'l'}es ${c === 'w' ? 'Blancs' : 'Noirs'}`);
  const n0 = niveau(avant), n1 = niveau(etat || apres);
  let phrase;
  if (n1.camp === autre && n1.palier === 3 && n0.camp !== autre) {
    phrase = en ? `The game turns: ${nom(autre)} are winning.` : `La partie bascule : ${nom(autre, false)} sont gagnants.`;
  } else if (n1.camp === autre && n0.camp !== autre) {
    // Mêmes mots que la barre : « léger avantage » (palier 1), « l'avantage » (palier 2).
    phrase = n1.palier === 1
      ? (en ? `${nom(autre)} get a slight edge.` : `${nom(autre)} prennent un léger avantage.`)
      : (en ? `${nom(autre)} take the advantage.` : `${nom(autre)} prennent l’avantage.`);
  } else if (n1.camp === autre) {
    phrase = n1.palier > n0.palier
      ? (en ? `${nom(autre)} increase their lead.` : `${nom(autre)} creusent l’écart.`)
      : n1.palier === 1
        ? (en ? `${nom(autre)} keep a slight edge.` : `${nom(autre)} gardent un léger avantage.`)
        : (en ? `${nom(autre)} keep the advantage.` : `${nom(autre)} gardent l’avantage.`);
  } else if (n0.camp === joueur && n1.camp !== joueur) {
    phrase = en ? `${nom(joueur)} let their advantage slip: the position is equal.` : `${nom(joueur)} laissent filer leur avantage : c’est l’égalité.`;
  } else if (n1.camp === joueur) {
    phrase = n1.palier < n0.palier
      ? (en ? `${nom(joueur)} keep the advantage, but less clearly.` : `${nom(joueur)} gardent l’avantage, mais moins nettement.`)
      : n1.palier === 1
        ? (en ? `${nom(joueur)} keep a slight edge.` : `${nom(joueur)} gardent un léger avantage.`)
        : (en ? `${nom(joueur)} keep the advantage.` : `${nom(joueur)} gardent l’avantage.`);
  } else {
    phrase = en ? 'Still equal, but there was a more precise move.' : 'L’égalité tient, mais il y avait plus précis.';
  }
  // Mat manqué : le joueur avait un mat forcé, il ne l'a plus.
  const matAvant = avant.type === 'mate' && signe * avant.value > 0;
  const matApres = apres.type === 'mate' && (apres.value === 0 || signe * apres.value > 0);
  if (matAvant && !matApres) {
    phrase = (en ? `There was mate in ${Math.abs(avant.value)}. ` : `Il y avait un mat en ${Math.abs(avant.value)}. `) + phrase;
  }
  return { id: s.id, label: en ? s.en : s.fr, mark: s.mark, phrase, mieux: meilleur };
}
