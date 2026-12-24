// Verdict du dernier coup joué (écran Moteur, maquette https://claude.ai/artifact/NuAVDj9YdkxSrHiraqvzTM) :
// bon coup / imprécision / erreur / gaffe, et en une phrase qui prend l'avantage. Tout vient des deux
// évaluations Stockfish (position avant et après le coup) ; aucun chiffre dans la phrase.
// Même jugement pour le bilan de « Mes parties » (games-core.js utilise classer()).
//
// Jugement (revu le 7 déc., retour « une simple prise / un échange marqué Erreur alors que j'ai l'avantage ») :
// on ne mesure plus la perte en centipions bruts, mais en CHANCES DE GAIN (courbe logistique de l'évaluation,
// formule publique utilisée par Lichess pour ses analyses ; seuils un peu plus indulgents, calés pour qu'à égalité
// on retrouve à peu près les anciens repères : imprécision ≈ 0,6 pion, erreur ≈ 1,4 pion, gaffe ≈ 2,8 pions). Perdre 1,5 pion d'évaluation compte beaucoup à
// égalité, presque rien quand on est déjà largement gagnant ou perdant.
// Garde-fou : un joueur qui reste nettement gagnant (≥ +3 avant ET après) n'a jamais plus qu'une imprécision.

export const SEUILS = [
  { min: 0.45, id: 'gaffe', fr: 'Gaffe', en: 'Blunder', mark: '??' },
  { min: 0.25, id: 'erreur', fr: 'Erreur', en: 'Mistake', mark: '?' },
  { min: 0.12, id: 'imprecision', fr: 'Imprécision', en: 'Inaccuracy', mark: '?!' },
];
const GAGNANT = 300; // centipions : « gagnant » sur la barre d'avantage (palier 3)

// Chances de gain du point de vue d'un camp, de −1 (perdu) à +1 (gagné), d'après l'évaluation en centipions.
export function chances(cp) { return 2 / (1 + Math.exp(-0.00368208 * cp)) - 1; }

/**
 * Classe un coup d'après les évaluations (centipions, point de vue des Blancs, mats bornés à ±1000) avant et après.
 * @returns {{ id, fr, en, mark, perte } | null} null = pas de faute.
 */
export function classer(avantBlancs, apresBlancs, joueur) {
  if (avantBlancs == null || apresBlancs == null) return null;
  const sg = joueur === 'w' ? 1 : -1;
  const p0 = sg * avantBlancs, p1 = sg * apresBlancs;
  const perte = Math.max(0, chances(p0) - chances(p1));
  let s = SEUILS.find((x) => perte >= x.min);
  if (!s) return null;
  if (p0 >= GAGNANT && p1 >= GAGNANT) s = SEUILS[2];
  return { ...s, perte };
}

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
// toi : nom de l'adversaire (partie contre Miguel) → phrases à la 2e personne (« Tu gardes l'avantage », « Miguel prend l'avantage »).
export function verdictCoup({ avant, apres, joueur, joue, meilleur = null, lang = 'fr', etat = null, toi = null }) {
  const a0 = cpBlancs(avant), a1 = cpBlancs(apres);
  if (a0 == null || a1 == null && !(apres?.type === 'mate' && apres.value === 0)) return null;
  const en = lang === 'en';
  const signe = joueur === 'w' ? 1 : -1;
  const v1 = apres.type === 'mate' && apres.value === 0 ? signe * 1000 : a1; // mat donné : rien de mieux
  const s = meilleur && meilleur !== joue ? classer(a0, v1, joueur) : null;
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
  if (toi) phrase = deuxiemePersonne(phrase, nom(joueur), nom(autre), nom(autre, false), toi, en);
  // Mat manqué : le joueur avait un mat forcé, il ne l'a plus.
  const matAvant = avant.type === 'mate' && signe * avant.value > 0;
  const matApres = apres.type === 'mate' && (apres.value === 0 || signe * apres.value > 0);
  if (matAvant && !matApres) {
    // Mat lointain (audit 24 déc. : « mat en 17 » pour un débutant) : on dit seulement qu'un mat forcé existait.
    const n = Math.abs(avant.value);
    phrase = (n <= 3 ? (en ? `There was mate in ${n}. ` : `Il y avait un mat en ${n}. `)
      : (en ? 'There was a forced mate (calculated by Stockfish). ' : 'Il y avait un mat forcé (calculé par Stockfish). ')) + phrase;
  }
  return { id: s.id, label: en ? s.en : s.fr, mark: s.mark, phrase, mieux: meilleur };
}

// « Les Blancs gardent l'avantage » → « Tu gardes l'avantage » ; « Les Noirs prennent l'avantage » → « Miguel prend l'avantage ».
function deuxiemePersonne(phrase, moi, lui, luiMin, adv, en) {
  if (en) {
    return phrase.replace(`${moi} let their`, 'You let your').replace(`${moi} keep`, 'You keep')
      .replace(`${lui} are winning`, `${adv} is winning`).replace(`${lui} get`, `${adv} gets`).replace(`${lui} take`, `${adv} takes`)
      .replace(`${lui} increase their`, `${adv} increases their`).replace(`${lui} keep`, `${adv} keeps`);
  }
  return phrase.replace(`${moi} laissent filer leur`, 'Tu laisses filer ton').replace(`${moi} gardent`, 'Tu gardes')
    .replace(`${luiMin} sont gagnants`, `${adv} est gagnant`).replace(`${lui} prennent`, `${adv} prend`)
    .replace(`${lui} creusent`, `${adv} creuse`).replace(`${lui} gardent`, `${adv} garde`);
}
