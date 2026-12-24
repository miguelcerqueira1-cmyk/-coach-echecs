// « Ma routine du jour » (logique pure) : blocs du jour, cases cochées et suivi du soir, conservés
// par date sur l'appareil (clé coach-echecs:routine-v1, exportée par « Mes données »).
// La même routine tous les jours de la semaine (plus de « dimanche off » depuis le 2026-12-06 : quelqu'un qui
// s'inscrivait un dimanche n'avait qu'une leçon).

import { langue, pl } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:routine-v1';

// Thèmes de problèmes Lichess (anti-vision tunnel), en alternance un jour sur deux.
// Niveau 0–4 du questionnaire (prefs-core), lu sans dépendance ; -1 sans niveau enregistré.
function niveauPrefs() {
  try { const n = JSON.parse(globalThis.localStorage?.getItem('coach-echecs:prefs-v1') || 'null')?.level; return Number.isFinite(n) ? n : -1; } catch { return -1; }
}
export const THEMES = [
  { id: 'hangingPiece', nom: L('Pièce en prise', 'Hanging piece'), url: 'https://lichess.org/training/hangingPiece' },
  { id: 'defensiveMove', nom: L('Coup défensif', 'Defensive move'), url: 'https://lichess.org/training/defensiveMove' },
];
// À partir de 800 : tous les thèmes mélangés (fourchettes, clouages, mats…) en alternance avec le coup défensif.
export const THEMES_CONFIRMES = [
  { id: 'mix', nom: L('Tous les thèmes', 'All themes'), url: 'https://lichess.org/training/mix' },
  THEMES[1],
];

// Niveau des problèmes Lichess (paramètre `difficulty` de l'API, sans compte : relatif à 1500).
// Fourchettes observées le 2026-11-16 sur l'API (thème « Pièce en prise »).
export const NIVEAUX = [
  { id: 'easiest', nom: L('Très facile (≈ 700–850)', 'Very easy (≈ 700–850)') },
  { id: 'easier', nom: L('Facile (≈ 950–1250)', 'Easy (≈ 950–1250)') },
  { id: 'normal', nom: L('Moyen (≈ 1500)', 'Medium (≈ 1500)') },
  // 2026-12-05 : les joueurs au-dessus de 1400 peuvent monter (mêmes 5 niveaux que le parcours).
  { id: 'harder', nom: L('Difficile (≈ 1650–1950)', 'Hard (≈ 1650–1950)') },
  { id: 'hardest', nom: L('Très difficile (≈ 1950 et plus)', 'Very hard (≈ 1950 and up)') },
];
// Chrono par problème (secondes, 0 = sans chrono) : s'entraîner à trouver vite, sans tout calculer.
export const CHRONOS = [0, 30, 15];
export const chronoProblemes = (data) => (CHRONOS.includes(Number(data?.chrono)) ? Number(data.chrono) : 0);
export const niveauProblemes = (data) => (NIVEAUX.some((n) => n.id === data?.niveau) ? data.niveau : 'easiest');

// Date locale « AAAA-MM-JJ ».
export function jour(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const numJour = (date) => Math.floor(Date.parse(`${date}T12:00:00Z`) / 86400000);

// Profil de routine (3 questions au premier lancement) : temps par jour, sites, cadences.
// Profil « historique » : la routine d'origine (6 blocs, ~80 min, Lichess + Chess.com, Blitz +
// Rapide), gardée telle quelle pour les utilisateurs qui avaient déjà commencé.
// Boutons proposés ; on peut aussi taper son propre temps (TEMPS_MIN à TEMPS_MAX minutes).
export const TEMPS = [10, 15, 20, 30, 45, 60, 90, 120];
export const TEMPS_MIN = 5;
export const TEMPS_MAX = 240;
// Temps tapé ou choisi → nombre entier de minutes entre TEMPS_MIN et TEMPS_MAX, sinon null.
export function tempsValide(t) {
  const n = Math.round(Number(t));
  return t !== '' && t != null && Number.isFinite(n) && n >= TEMPS_MIN && n <= TEMPS_MAX ? n : null;
}
export const SITES = { lichess: 'Lichess', chesscom: 'Chess.com' };
export const CADENCES = { bullet: 'Bullet', blitz: 'Blitz', rapide: L('Rapide', 'Rapid') };
export const PROFIL_HISTORIQUE = { temps: 90, sites: ['lichess', 'chesscom'], cadences: ['blitz', 'rapide'] };

// Profil enregistré, sinon historique si la routine a déjà servi, sinon null (questions à poser).
export function profilDe(data) {
  const p = data?.profil;
  if (p && tempsValide(p.temps) != null && Array.isArray(p.sites) && Array.isArray(p.cadences)) return p;
  return data && Object.keys(data.jours || {}).length ? PROFIL_HISTORIQUE : null;
}

// Routine sur mesure (2026-12-03, maquette validée https://claude.ai/artifact/58BS8fLD2xnevfrsD5CpQy) :
// l'objectif (un choix) règle le dosage ; ce qui fait perdre (plusieurs choix) ajoute des blocs.
// Objectifs du 1er lancement (23 déc.) : 4 grands choix + « Juste m'amuser » en lien discret. Les anciens (bases, points,
// tournoi : ancien: true) restent pour les joueurs qui les avaient choisis, sans être proposés aux nouveaux.
export const OBJECTIFS = {
  pieces: { nom: L('Ne plus donner de pièces', 'Stop giving pieces away'), sous: L('Voir avant de jouer si ma pièce peut être prise', 'See before I move whether my piece can be taken'), court: L('ne plus donner de pièces', 'stop giving pieces away') },
  parties: { nom: L('Comprendre mes parties', 'Understand my games'), sous: L('Savoir où j’ai perdu, coup par coup', 'Know where I lost, move by move'), court: L('comprendre tes parties', 'understand your games') },
  ouvertures: { nom: L('Bien commencer mes parties', 'Start my games well'), sous: L('Mes ouvertures et les pièges à éviter', 'My openings and the traps to avoid'), court: L('bien commencer tes parties', 'start your games well') },
  gagner: { nom: L('Gagner plus de parties', 'Win more games'), sous: L('Problèmes, vitesse, jouer avec la pendule', 'Puzzles, speed, playing with the clock'), court: L('gagner plus de parties', 'win more games') },
  amuser: { nom: L('Juste m’amuser', 'Just have fun'), sous: L('Des pièges et des petits défis', 'Traps and small challenges'), court: L('t’amuser', 'have fun'), discret: true },
  bases: { ancien: true, nom: L('Apprendre les bases', 'Learn the basics'), sous: L('Je débute, je veux comprendre', 'I’m starting out, I want to understand'), court: L('apprendre les bases', 'learn the basics') },
  points: { ancien: true, nom: L('Gagner des points', 'Gain rating points'), sous: L('Monter mon classement en ligne', 'Climb my online rating'), court: L('gagner des points', 'gain rating points') },
  tournoi: { ancien: true, nom: L('Préparer un tournoi', 'Prepare for a tournament'), sous: L('Connaître mes ouvertures par cœur', 'Know my openings by heart'), court: L('préparer un tournoi', 'prepare for a tournament') },
};
export const BESOINS = {
  pieges: { nom: L('Pièges dans l’ouverture', 'Opening traps'), sous: L('Je me fais avoir dès le début', 'I get caught right from the start'), court: L('les pièges d’ouverture', 'opening traps') },
  pieces: { nom: L('Pièces oubliées', 'Forgotten pieces'), sous: L('Je laisse une pièce se faire prendre', 'I leave a piece to be taken'), court: L('les pièces oubliées', 'forgotten pieces') },
  finales: { nom: L('La fin de partie', 'The endgame'), sous: L('Je n’arrive pas à faire mat', 'I can’t deliver mate'), court: L('la fin de partie', 'the endgame') },
  temps: { nom: L('Le temps', 'The clock'), sous: L('Je perds à la pendule', 'I lose on time'), court: L('le temps', 'the clock') },
  inconnu: { nom: L('Je ne sais pas', 'I don’t know'), sous: L('On équilibre tout', 'We balance everything'), court: '' },
};

// horsLigne : « je ne joue pas encore en ligne » → la partie du jour se joue contre l'ordinateur, dans l'appli.
// objectif / besoins (facultatifs) : routine sur mesure ; sans eux, la routine d'avant (inchangée).
export function normaliserProfil({ temps, sites = [], cadences = [], horsLigne = false, objectif = null, besoins = null } = {}) {
  const t = tempsValide(temps) ?? 45;
  const sm = {};
  if (OBJECTIFS[objectif]) sm.objectif = objectif;
  const be = Array.isArray(besoins) ? [...new Set(besoins.filter((x) => BESOINS[x]))] : [];
  if (be.length) sm.besoins = be.includes('inconnu') ? ['inconnu'] : be;
  if (horsLigne) return { temps: t, sites: ['lichess'], cadences: ['rapide'], horsLigne: true, ...sm };
  const si = sites.filter((x) => SITES[x]);
  const ca = cadences.filter((x) => CADENCES[x]);
  return { temps: t, sites: si.length ? si : ['lichess'], cadences: ca.length ? ca : ['blitz'], ...sm };
}

export const surMesure = (p) => !!(p && (p.objectif || p.besoins?.length));

// Phrase « Faite pour toi : … » (null pour une routine sans objectif ni besoins).
export function pourquoiRoutine(p) {
  if (!surMesure(p)) return null;
  const b = (p.besoins || []).filter((x) => x !== 'inconnu').map((x) => BESOINS[x].court);
  const liste = b.length > 1 ? `${b.slice(0, -1).join(', ')} ${L('et', 'and')} ${b.at(-1)}` : b[0];
  const obj = p.objectif ? L(`tu veux ${OBJECTIFS[p.objectif].court}`, `you want to ${OBJECTIFS[p.objectif].court}`) : '';
  const perd = liste ? L(`tu perds surtout sur ${liste}`, `you mostly lose to ${liste}`) : p.besoins?.includes('inconnu') ? L('on équilibre tout', 'we balance everything') : '';
  return L('Fait pour toi : ', 'Made for you: ') + [obj, perd].filter(Boolean).join(L(', et ', ', and '));
}

// Routine sur mesure (refaite le 2026-12-04, audit : « 5 min donnait 12 min, 240 min donnait 1 leçon de 1 h 30 ») :
// - la durée totale ne dépasse JAMAIS le temps choisi ; quand le temps manque, les blocs les moins utiles sautent ;
// - chaque bloc a une durée réaliste (plafond) ; le temps en plus va aux parties (plusieurs si besoin), puis à
//   l'analyse ; au-delà, le reste est laissé libre (affiché par training.js) ;
// - « je perds au temps » donne TOUJOURS un bloc vitesse (Rush dans l'appli si on ne joue pas en ligne) ;
// - la partie suit la cadence choisie (Rapide ≈ 25 min, Blitz ≈ 10 min, Bullet ≈ 5 min, ordinateur ≈ 15 min).
export const DUREES = {
  tactique: { min: 3, max: 15 }, // ≈ 1,5 min par problème : 2 au moins (audit du 2026-12-05), 10 au plus
  theorie: { min: 3, max: 20 }, // une leçon puis la révision ; 30 min au plus pour « préparer un tournoi »
  piege: { min: 3, max: 8 },
  finale: { min: 3, max: 10 },
};
export const PARTIE = { rapide: 25, blitz: 10, bullet: 5, ordi: 15 };
const PARTIES_MAX = { rapide: 3, blitz: 5, bullet: 5, ordi: 3 };

// Cadence de la partie du jour : Rapide seulement si on a le temps (45 min), sinon Blitz / Bullet si cochés.
function cadencePartie(p, T) {
  if (p.horsLigne) return T >= 30 ? 'ordi' : null;
  const c = p.cadences || [];
  if (c.includes('rapide') && T >= 45) return 'rapide';
  if (c.includes('blitz') && T >= 30) return 'blitz';
  if (c.includes('bullet') && T >= 25) return 'bullet';
  return null;
}

function blocsSurMesure(date, p, niveauJoueur = niveauPrefs()) {
  const T = p.temps;
  const be = new Set(p.besoins?.includes('inconnu') ? ['pieges', 'pieces'] : p.besoins || []);
  const inconnu = !!p.besoins?.includes('inconnu');
  // Nouveaux objectifs (23 déc.) ramenés aux règles des anciens : « Ne plus donner de pièces » = besoin « pièces oubliées »
  // + l'ordre de « gagner des points » ; « Bien commencer » = « préparer un tournoi » ; « Comprendre mes parties » :
  // problèmes et leçon à parts égales, analyse de la partie dès 30 min ; « Gagner plus de parties » : + un bloc vitesse.
  const choisi = p.objectif || 'points';
  const obj = { pieces: 'points', gagner: 'points', ouvertures: 'tournoi', parties: 'equilibre' }[choisi] || choisi;
  if (choisi === 'pieces' && !inconnu) be.add('pieces');
  const besoin = (id) => !inconnu && be.has(id);
  // Pièces oubliées : « pièce en prise » / « coup défensif » en alternance (même thème du jour que d'habitude).
  // À partir de 800 (prefs-core, audit du 23 déc.), sans besoin « pièces oubliées » : tous les thèmes / coup défensif.
  const liste = niveauJoueur >= 3 && !besoin('pieces') ? THEMES_CONFIRMES : THEMES;
  const theme = liste[numJour(date) % liste.length];
  const poids = {
    tactique: obj === 'points' ? 1.5 : obj === 'tournoi' ? 0.8 : 1,
    theorie: obj === 'tournoi' ? 1.6 : obj === 'amuser' ? 0.6 : 1,
    piege: obj === 'amuser' ? 1 : 0.7,
    finale: 0.6,
  };
  const max = { ...Object.fromEntries(Object.entries(DUREES).map(([k, v]) => [k, v.max])), ...(obj === 'tournoi' ? { theorie: 30 } : {}) };
  // Blocs candidats, du plus utile au moins utile : besoins d'abord, puis l'objectif, puis la partie.
  // « Comprendre mes parties » : toujours une partie (contre Miguel si rien d'autre ne tient), pour avoir un bilan à lire.
  const cad = cadencePartie(p, T) || (choisi === 'parties' && T >= 15 ? 'ordi' : null);
  const cands = [];
  if (be.has('temps')) cands.push({ id: 'vitesse', fixe: T >= 15 ? 5 : 3, besoin: true });
  else if (choisi === 'gagner') cands.push({ id: 'vitesse', fixe: T >= 15 ? 5 : 3 }); // objectif, pas un besoin déclaré
  if (besoin('pieces')) cands.push({ id: 'tactique', besoin: true });
  if (besoin('pieges')) cands.push({ id: 'piege', besoin: true });
  if (be.has('finales')) cands.push({ id: 'finale', besoin: true });
  const parObjectif = obj === 'amuser' ? ['piege', 'tactique', 'theorie'] : obj === 'points' ? ['tactique', 'theorie'] : choisi === 'ouvertures' ? ['theorie', 'piege', 'tactique'] : ['theorie', 'tactique'];
  for (const id of parObjectif) if (!cands.some((x) => x.id === id)) cands.push({ id, besoin: id === 'tactique' && besoin('pieces') });
  if (inconnu && !cands.some((x) => x.id === 'piege')) cands.push({ id: 'piege' });
  // « Comprendre mes parties » : la partie passe avant le reste (10 min contre Miguel si le temps manque).
  if (cad && choisi === 'parties') cands.unshift({ id: 'rapide', fixe: cad === 'ordi' && T < 30 ? 10 : PARTIE[cad] });
  else if (cad) cands.push({ id: 'rapide', fixe: PARTIE[cad] });
  // On garde les blocs tant que leurs durées minimales tiennent dans le temps choisi.
  const parts = [];
  let pris = 0;
  for (const c of cands) {
    // Très peu de temps (moins de 10 min) : 2 min de problèmes suffisent pour garder le bloc.
    const m = c.fixe || (c.id === 'tactique' && T < 10 ? 2 : DUREES[c.id].min);
    if (pris + m > T) continue;
    parts.push({ ...c, min: m });
    pris += m;
  }
  // Temps restant : aux blocs souples selon les poids, sans dépasser leur plafond.
  let reste = T - pris;
  const souples = parts.filter((x) => !x.fixe);
  for (let tour = 0; reste > 0 && tour < 50; tour++) {
    const ouverts = souples.filter((x) => x.min < max[x.id]);
    if (!ouverts.length) break;
    const somme = ouverts.reduce((a, x) => a + poids[x.id], 0);
    let donne = 0;
    for (const x of ouverts) {
      const part = Math.min(max[x.id] - x.min, Math.floor((reste * poids[x.id]) / somme));
      x.min += part;
      donne += part;
    }
    if (!donne) { // reliquat d'arrondi : une minute à la fois, au plus gros poids
      const x = ouverts.sort((a, b) => poids[b.id] - poids[a.id])[0];
      x.min++;
      donne = 1;
    }
    reste -= donne;
  }
  // Encore du temps : l'analyse de la partie (en ligne, à partir de 75 min), puis d'autres parties.
  const partie = parts.find((x) => x.id === 'rapide');
  let nParties = partie ? 1 : 0;
  if (partie && cad !== 'ordi' && T >= (choisi === 'parties' ? 30 : 75) && reste >= 10) { parts.push({ id: 'analyse', fixe: 10, min: 10 }); reste -= 10; }
  while (partie && nParties < PARTIES_MAX[cad] && reste >= PARTIE[cad]) { nParties++; partie.min += PARTIE[cad]; reste -= PARTIE[cad]; }
  // Reliquat de moins de 15 min : à la leçon (révision des variantes apprises) ; au-delà, temps libre affiché.
  const lecon = parts.find((x) => x.id === 'theorie') || souples[0];
  if (lecon && reste > 0 && reste < 15) { lecon.min += reste; reste = 0; }

  const site = p.sites[0];
  const vit = VITESSE[p.sites.includes('chesscom') ? 'chesscom' : 'lichess'];
  // Ordre conseillé (23 déc.) : apprendre (leçon), s'exercer (piège, problèmes, finale, vitesse), puis appliquer dans
  // une partie qui part de la leçon. Chaque étape du plan reste lançable dans l'ordre qu'on veut (Accueil).
  const ordre = ['theorie', 'piege', 'tactique', 'finale', 'vitesse', 'rapide', 'analyse'];
  return parts.sort((a, b) => ordre.indexOf(a.id) - ordre.indexOf(b.id)).map((x) => {
    const tag = x.besoin ? { besoin: true } : {};
    if (x.id === 'tactique') {
      const n = Math.min(10, Math.max(2, Math.round(x.min / 1.5)));
      return { id: 'tactique', n, titre: L(`${n} problème${n > 1 ? 's' : ''} « ${theme.nom} »`, `${n} “${theme.nom}” puzzle${n > 1 ? 's' : ''}`), min: x.min, texte: besoin('pieces') ? L('Pour ne plus oublier de pièces. Avant de jouer : qu’a changé le dernier coup adverse ?', 'So you stop forgetting pieces. Before moving: what did the opponent’s last move change?') : L(`${n} ${pl(n, 'problème', 'problèmes')}, ici dans l’appli (chrono au choix).`, `${n} ${pl(n, 'puzzle', 'puzzles')}, here in the app (optional timer).`), action: 'problemes', n, theme, lien: { url: theme.url, label: L('ou sur Lichess', 'or on Lichess') }, ...tag };
    }
    if (x.id === 'theorie') return { id: 'theorie', titre: L('1 leçon', '1 lesson'), min: x.min, texte: x.min >= 10 ? L('Une nouvelle variante de tes ouvertures, puis la révision de celles déjà apprises.', 'A new line from your openings, then a review of the ones already learned.') : L('Une nouvelle variante de tes ouvertures (ou la révision d’une variante déjà apprise).', 'A new line from your openings (or a review of one already learned).'), action: 'theorie', ...tag };
    if (x.id === 'piege') return { id: 'piege', titre: L('1 piège à éviter', '1 trap to avoid'), min: x.min, texte: L('Rejoue coup par coup un piège (ou une punition) de tes ouvertures, pour le reconnaître en partie.', 'Replay a trap (or a punishment) from your openings move by move, so you recognise it in a game.'), action: 'piege', ...tag };
    if (x.id === 'finale') return { id: 'finale', titre: L('1 mat à réussir', '1 mate to deliver'), min: x.min, texte: L('Une finale contre Miguel, au niveau que tu choisis (Facile, Moyen, Difficile).', 'An endgame against Miguel, at the level you choose (Easy, Medium, Hard).'), action: 'finale', ...tag };
    if (x.id === 'vitesse') {
      // Pas de jeu en ligne : le Rush réfutations de l'appli (chrono qui raccourcit), sinon Puzzle Storm / Rush.
      return p.horsLigne
        ? { id: 'vitesse', titre: L('Vitesse : 1 série de punitions', 'Speed: 1 punishment streak'), min: x.min, texte: L('Une série de punitions ici dans l’appli : punis les coups douteux de tes ouvertures avant la fin du chrono.', 'A punishment streak here in the app: punish the dubious moves of your openings before the clock runs out.'), action: 'rush', ...tag }
        : { id: 'vitesse', titre: L('Vitesse', 'Speed'), min: x.min, ...vit, ...tag };
    }
    if (x.id === 'analyse') return { id: 'analyse', titre: L('Analyse', 'Analysis'), min: x.min, texte: L('Rejoue ta partie moteur coupé : compte les menaces adverses ratées. Ensuite seulement, l’analyse du moteur (Mes parties).', 'Replay your game with the engine off: count the opponent threats you missed. Only then, the engine analysis (My games).'), lien: { url: '#/parties', label: L('Mes parties', 'My games'), interne: true } };
    const g = nParties;
    const conseil = be.has('temps') ? L('Joue plus vite les coups que tu connais : garde ton temps pour les moments difficiles.', 'Play the moves you know faster: keep your time for the hard moments.') : L('À CHAQUE coup : « son coup d’abord ».', 'On EVERY move: “their move first”.');
    if (cad === 'ordi' && choisi === 'parties') return { id: 'rapide', titre: L('1 partie contre Miguel, puis son bilan', '1 game against Miguel, then its review'), min: x.min, texte: L('Ici dans l’appli. À la fin, lis le bilan : chacun de tes coups y est expliqué.', 'Here in the app. At the end, read the review: each of your moves is explained.'), lien: ORDI };
    if (cad === 'ordi') return { id: 'rapide', titre: g > 1 ? L(`${g} parties contre Miguel`, `${g} games against Miguel`) : L('1 partie contre Miguel', '1 game against Miguel'), min: x.min, texte: L(`Ici dans l’appli. ${conseil}`, `Here in the app. ${conseil}`), lien: ORDI };
    const nom = { rapide: L('en 10 minutes', '10-minute'), blitz: L('de Blitz (3 ou 5 min)', 'Blitz (3 or 5 min)'), bullet: L('de Bullet (1 ou 2 min)', 'Bullet (1 or 2 min)') }[cad];
    const titre = L(`${g} partie${g > 1 ? 's' : ''} ${nom}`, cad === 'rapide' ? `${g} ${nom} game${g > 1 ? 's' : ''}` : `${g} ${nom} game${g > 1 ? 's' : ''}`);
    return { id: 'rapide', titre, min: x.min, texte: conseil, lien: JOUER[site], cadence: cad };
  });
}
// Partie du plan : elle commence au bout de la dernière leçon apprise (training.js), pour réutiliser ce qu'on vient d'apprendre.
const ORDI = { url: '#/entrainement/jouer/lecon', label: L('♟ Jouer contre Miguel', '♟ Play against Miguel'), interne: true };

const JOUER = { lichess: { url: 'https://lichess.org/', label: L('Lichess : jouer', 'Lichess: play') }, chesscom: { url: 'https://www.chess.com/play/online', label: L('Chess.com : jouer', 'Chess.com: play') } };
const VITESSE = {
  chesscom: { texte: L('Un seul Puzzle Rush de 3 minutes : échauffement des réflexes.', 'A single 3-minute Puzzle Rush: reflex warm-up.'), lien: { url: 'https://www.chess.com/puzzles/rush', label: L('Chess.com : Puzzle Rush', 'Chess.com: Puzzle Rush') } },
  lichess: { texte: L('Un seul Puzzle Storm de 3 minutes : échauffement des réflexes.', 'A single 3-minute Puzzle Storm: reflex warm-up.'), lien: { url: 'https://lichess.org/storm', label: L('Lichess : Puzzle Storm', 'Lichess: Puzzle Storm') } },
};

// Liens vers les sites où jouer, visibles sous chaque exercice (2026-12-03, maquette
// https://claude.ai/artifact/HXzuLNeA6wPEDT2mU7wZYb) : les sites cochés au questionnaire (les deux si les deux) ;
// routine d'origine (sans objectif ni besoins, Lichess + Chess.com) : problèmes, vitesse et partie rapide sur
// Chess.com, Blitz sur Lichess, comme avant.
const PROBLEMES_CC = { url: 'https://www.chess.com/puzzles', label: L('Chess.com : problèmes', 'Chess.com: puzzles') };
const ORIGINE = { tactique: 'chesscom', vitesse: 'chesscom', rapide: 'chesscom', blitz: 'lichess' };
export function liensDe(b, p) {
  if (!p || p.horsLigne) return [];
  const sites = (p.sites || []).filter((x) => x in JOUER);
  const origine = !surMesure(p) && sites.includes('lichess') && sites.includes('chesscom');
  const par = {
    tactique: (x) => (x === 'chesscom' ? PROBLEMES_CC : { url: b.theme?.url || 'https://lichess.org/training', label: L('Lichess : problèmes', 'Lichess: puzzles') }),
    vitesse: (x) => VITESSE[x].lien,
    rapide: (x) => JOUER[x],
    blitz: (x) => JOUER[x],
  }[b.id];
  if (!par || (b.id === 'rapide' && b.lien?.interne)) return [];
  return (origine ? [ORIGINE[b.id]] : sites).map(par);
}

const avecLiens = (r, p) => ({ ...r, blocs: r.blocs.map((b) => ({ ...b, liens: liensDe(b, p) })) });

// « Monde N sans faute » (après les 5 mondes d'« Apprendre à jouer ») : en tête de la routine, un monde par jour
// jusqu'à ce que les 5 soient réussis à 100 %. Même règle que mondeSansFaute (mondes-core.js), relue ici sans
// charger chess.js.
const MONDES_KEY = 'coach-echecs:mondes-v1';
export function lireMondes(storage = globalThis.localStorage) {
  try { return JSON.parse(storage?.getItem(MONDES_KEY) || 'null'); } catch { return null; }
}
export function blocMonde(mondes, date = jour()) {
  if (!mondes?.fini) return null;
  const sf = mondes.sansFaute || {};
  let n = 0;
  for (let m = 1; m <= 5 && !n; m++) if (!sf[m] || sf[m] === date) n = m;
  if (!n) return null;
  return { id: 'monde', monde: n, titre: L(`Monde ${n} sans faute`, `World ${n} without a mistake`), min: 5, texte: L('10 exercices des règles, tous réussis. Réussi : demain, le monde suivant ; après le monde 5, ce bloc disparaît.', '10 rules exercises, all correct. Passed: tomorrow, the next world; after world 5, this block goes away.'), lien: { url: '#/regles/jour', label: L(`Monde ${n} sans faute`, `World ${n} without a mistake`), interne: true } };
}

export function blocsDuJour(date, profil, mondes = lireMondes()) {
  const p = profil || PROFIL_HISTORIQUE;
  const r = avecLiens(blocsDuJourSansLiens(date, p), p);
  const m = blocMonde(mondes, date || jour());
  return m ? { ...r, blocs: [{ ...m, liens: [] }, ...r.blocs] } : r;
}

function blocsDuJourSansLiens(date = jour(), profil = PROFIL_HISTORIQUE) {
  const p = profil || PROFIL_HISTORIQUE;
  const dimanche = false; // gardé dans le résultat pour les anciens appels
  if (surMesure(p)) {
    const blocs = blocsSurMesure(date, p);
    return { dimanche, blocs };
  }
  const theme = THEMES[numJour(date) % THEMES.length];
  const historique = p === PROFIL_HISTORIQUE;
  // Site pour jouer : Chess.com pour la partie longue et Lichess pour le Blitz dans la routine
  // d'origine ; sinon le premier site choisi.
  const site = p.sites[0];
  const vit = VITESSE[p.sites.includes('chesscom') ? 'chesscom' : 'lichess'];
  const rapide = p.cadences.includes('rapide');
  const court = p.cadences.filter((c) => c !== 'rapide');
  const nomCourt = court.map((c) => CADENCES[c]).join(' / ');
  // Moins de 45 min : problèmes + théorie, partagés selon le temps (20 min → 8 + 12, 5 problèmes).
  // 45 min et plus : la routine complète ; au-delà de 90 min, le surplus va à la théorie (30 min de plus au maximum).
  const T = p.temps;
  const bref = T < 45;
  const minTactique = bref ? Math.max(2, Math.round(T * 0.4)) : 15;
  const nProblemes = bref ? Math.min(10, Math.max(3, Math.round(T / 4))) : 10;
  const minTheorie = bref ? Math.max(3, T - minTactique) : 10 + Math.min(30, Math.max(0, T - 90));
  const tous = [
    { id: 'tactique', titre: L('Problèmes du jour', 'Today’s puzzles'), min: minTactique, texte: L(`${nProblemes} problèmes, thème « ${theme.nom} », ici dans l’appli (chrono au choix). Avant de jouer : qu’a changé le dernier coup adverse ?`, `${nProblemes} puzzles, theme “${theme.nom}”, here in the app (optional timer). Before moving: what did the opponent’s last move change?`), action: 'problemes', n: nProblemes, theme, lien: { url: theme.url, label: L('ou sur Lichess', 'or on Lichess') } },
    !bref && { id: 'vitesse', titre: L('Vitesse', 'Speed'), min: 5, ...vit },
    { id: 'theorie', titre: L('Théorie', 'Theory'), min: minTheorie, texte: L('Apprendre 1 nouvelle variante, puis réviser celles déjà apprises, sans chrono. Le rythme Blitz (5 s par coup) ne vient que sur les variantes maîtrisées.', 'Learn 1 new line, then review the ones already learned, without a timer. Blitz pace (5 s per move) only comes on mastered lines.'), action: 'theorie' },
    !bref && p.horsLigne && { id: 'rapide', titre: L('1 partie contre Miguel', '1 game against Miguel'), min: 25, texte: L('Une partie ici dans l’appli, contre Miguel à ton niveau. À CHAQUE coup : « son coup d’abord ».', 'One game here in the app, against Miguel at your level. On EVERY move: “their move first”.'), lien: ORDI },
    !bref && rapide && !p.horsLigne && { id: 'rapide', titre: L('1 partie rapide', '1 rapid game'), min: 25, texte: L('Une partie en 10 minutes. À CHAQUE coup : « son coup d’abord ».', 'One 10-minute game. On EVERY move: “their move first”.'), lien: historique ? JOUER.chesscom : JOUER[site] },
    !bref && rapide && !p.horsLigne && { id: 'analyse', titre: L('Analyse', 'Analysis'), min: 10, texte: L('Rejoue ta partie rapide moteur coupé : compte les menaces adverses ratées. Ensuite seulement, l’analyse du moteur (Mes parties).', 'Replay your rapid game with the engine off: count the opponent threats you missed. Only then, the engine analysis (My games).'), lien: { url: '#/parties', label: L('Mes parties', 'My games'), interne: true } },
    !bref && court.length && !p.horsLigne && { id: 'blitz', titre: L(`${nomCourt} (récompense)`, `${nomCourt} (reward)`), min: p.temps >= 90 ? 15 : 10, texte: L(`${p.temps >= 90 ? 5 : 3} parties maximum. 2 défaites d’affilée = stop pour aujourd’hui.`, `${p.temps >= 90 ? 5 : 3} games maximum. 2 losses in a row = stop for today.`), lien: historique ? JOUER.lichess : JOUER[site] },
  ].filter(Boolean);
  return { dimanche, blocs: tous };
}

export function charger(storage = globalThis.localStorage) {
  try { const d = JSON.parse(storage.getItem(KEY) || 'null'); return d && typeof d.jours === 'object' && d.jours ? d : { jours: {} }; } catch { return { jours: {} }; }
}

export function enregistrer(data, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(data)); } catch { /* stockage plein */ }
}

export function cocher(data, date, bloc, fait) {
  const j = data.jours[date] ??= { faits: [] };
  j.faits = fait ? [...new Set([...j.faits, bloc])] : j.faits.filter((b) => b !== bloc);
  return data;
}

// Suivi du soir : menaces ratées (partie rapide), parties de Blitz, Blitz perdus au temps (rempli
// tout seul par « Mes parties » s'il est vide), problèmes réussis sur 10.
export const SUIVI = {
  menaces: { label: L('Menaces adverses ratées dans ma partie rapide', 'Opponent threats missed in my rapid game'), min: 0, max: 50 },
  blitz: { label: L('Parties de Blitz jouées (5 max)', 'Blitz games played (5 max)'), min: 0, max: 50 },
  temps: { label: L('Blitz perdus au temps', 'Blitz games lost on time'), min: 0, max: 50 },
  problemes: { label: L('Problèmes réussis du 1er coup, sur 10', 'Puzzles solved on the first try, out of 10'), min: 0, max: 10 },
};

export function noter(data, date, champ, valeur) {
  const j = data.jours[date] ??= { faits: [] };
  const s = SUIVI[champ];
  const n = valeur === '' || valeur == null ? null : Math.round(Number(valeur));
  j[champ] = n == null || Number.isNaN(n) ? null : Math.min(s.max, Math.max(s.min, n));
  return data;
}

// Les N derniers jours (le plus récent d'abord) et la série de jours où la routine est complète.
export function historique(data, date = jour(), n = 7) {
  const out = [];
  const t = numJour(date);
  for (let i = 0; i < n; i++) {
    const d = jour(new Date((t - i) * 86400000 + 12 * 3600000));
    const j = data.jours[d] || { faits: [] };
    out.push({ date: d, faits: j.faits.length, total: blocsDuJour(d, profilDe(data)).blocs.length, menaces: j.menaces ?? null, blitz: j.blitz ?? null, temps: j.temps ?? null, problemes: j.problemes ?? null });
  }
  return out;
}

export function serie(data, date = jour()) {
  let s = 0;
  const t = numJour(date);
  for (let i = 0; ; i++) {
    const d = jour(new Date((t - i) * 86400000 + 12 * 3600000));
    const j = data.jours[d];
    const total = blocsDuJour(d, profilDe(data)).blocs.length;
    if (j && j.faits.length >= total) s++;
    else if (i > 0) break; // aujourd'hui pas encore fini : la série d'hier compte
    if (i > 400) break;
  }
  return s;
}
