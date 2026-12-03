// Mots simples (2026-12-03, maquette validée https://claude.ai/artifact/58BS8fLD2xnevfrsD5CpQy) : pour un
// débutant (niveau « débutant » : moins de 1000, « je ne sais pas » ou objectif « apprendre les bases »), les
// mots techniques des explications sont soulignés ; on touche le mot → sa définition simple s'affiche.
// Les textes vérifiés (« Pourquoi ce coup ? », commentaires) ne changent pas : on ajoute seulement la définition.
import { langue } from './i18n.js';
import { loadSettings } from './storage.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LETTRE = 'A-Za-zÀ-ÖØ-öø-ÿœŒ';
// Motif sans lettre juste avant ni juste après (les \b de JavaScript ignorent les accents).
const mot = (corps) => new RegExp(`(?<![${LETTRE}])(?:${corps})(?![${LETTRE}])`, 'i');

// id → [motif FR, motif EN, définition FR, définition EN]
export const MOTS = {
  clouer: [mot('clou(?:e|ent|er|é|ée|és|ées|age)'), mot('pin(?:s|ned|ning)?'), 'Clouer : la pièce ne peut plus bouger, sinon la pièce plus forte derrière elle serait prise.', 'Pin: the piece can’t move, or the stronger piece behind it would be taken.'],
  fourchette: [mot('fourchettes?'), mot('forks?|forked|forking'), 'Fourchette : une seule pièce attaque deux pièces à la fois ; l’adversaire ne peut en sauver qu’une.', 'Fork: one piece attacks two pieces at once; your opponent can only save one.'],
  roquer: [mot('roqu(?:e|er|é|ent|ait)|petit roque|grand roque'), mot('castl(?:e|es|ed|ing)'), 'Roquer : en un seul coup, le Roi se met à l’abri sur le côté et la Tour vient vers le centre.', 'Castle: in a single move, the King goes to safety on the side and the Rook comes towards the centre.'],
  developper: [mot('développ(?:e|er|é|ée|és|ées|ent|ement)'), mot('develop(?:s|ed|ing|ment)?'), 'Développer : sortir une pièce de sa case de départ pour qu’elle participe au jeu.', 'Develop: bring a piece out from its starting square so it joins the game.'],
  gambit: [mot('gambits?'), mot('gambits?'), 'Gambit : on donne un pion au début pour gagner du temps ou de la place.', 'Gambit: you give up a pawn early to gain time or space.'],
  fianchetto: [mot('fianchetto'), mot('fianchetto'), 'Fianchetto : le Fou se place sur la grande diagonale, en b2, g2, b7 ou g7.', 'Fianchetto: the Bishop goes on the long diagonal, on b2, g2, b7 or g7.'],
  centre: [mot('centre'), mot('cent(?:re|er)'), 'Le centre : les 4 cases du milieu (d4, e4, d5, e5). Les pièces y sont plus fortes.', 'The centre: the 4 middle squares (d4, e4, d5, e5). Pieces are stronger there.'],
  tempo: [mot('tempos?'), mot('tempos?'), 'Tempo : un coup d’avance. Perdre un tempo, c’est jouer un coup qui ne sert à rien.', 'Tempo: one move ahead. Losing a tempo means playing a move that achieves nothing.'],
  enfilade: [mot('enfilades?'), mot('skewers?|skewered'), 'Enfilade : on attaque une pièce forte ; quand elle s’en va, celle qui était derrière est prise.', 'Skewer: you attack a strong piece; when it moves away, the one behind it is taken.'],
  avantPoste: [mot('avant-postes?'), mot('outposts?'), 'Avant-poste : une case avancée d’où aucun pion adverse ne peut chasser ta pièce.', 'Outpost: an advanced square from which no enemy pawn can chase your piece away.'],
  colonne: [mot('colonnes? (?:ouvertes?|semi-ouvertes?)'), mot('(?:half-|semi-)?open files?'), 'Colonne ouverte : une colonne sans pion ; une Tour y est très forte.', 'Open file: a file with no pawns; a Rook is very strong there.'],
  pionPasse: [mot('pions? passés?'), mot('passed pawns?'), 'Pion passé : un pion qu’aucun pion adverse ne peut plus arrêter sur le chemin de la promotion.', 'Passed pawn: a pawn that no enemy pawn can stop on its way to promotion.'],
  decouverte: [mot('à la découverte|découverte'), mot('discovered'), 'À la découverte : une pièce bouge et laisse attaquer celle qui était cachée derrière elle.', 'Discovered: a piece moves and lets the one hidden behind it attack.'],
  structure: [mot('structures? de pions|structure'), mot('pawn structures?'), 'Structure de pions : la façon dont les pions sont placés ; elle donne le plan de la partie.', 'Pawn structure: how the pawns are placed; it gives the plan of the game.'],
  initiative: [mot('initiative'), mot('initiative'), 'Initiative : c’est toi qui menaces ; l’adversaire doit répondre.', 'Initiative: you are the one making threats; your opponent has to respond.'],
  sacrifice: [mot('sacrifi(?:ce|ces|er|e|é|ée)'), mot('sacrific(?:e|es|ed|ing)'), 'Sacrifice : donner exprès du matériel pour obtenir mieux (un mat, une attaque…).', 'Sacrifice: giving up material on purpose to get something better (a mate, an attack…).'],
};

export const motsSimples = () => { try { return loadSettings().level === 'debutant'; } catch { return false; } };

// Texte → HTML échappé, avec la 1re apparition de chaque mot technique soulignée (bouton à toucher).
export function annoter(texte, en = langue() === 'en') {
  const t = String(texte ?? '');
  const trouves = [];
  for (const [id, [fr, eng]] of Object.entries(MOTS)) {
    const m = (en ? eng : fr).exec(t);
    if (m) trouves.push({ id, i: m.index, n: m[0].length });
  }
  trouves.sort((a, b) => a.i - b.i);
  let html = '';
  let pos = 0;
  for (const x of trouves) {
    if (x.i < pos) continue; // chevauchement : le premier mot trouvé l'emporte
    html += esc(t.slice(pos, x.i)) + `<button type="button" class="mot-simple" data-mot="${x.id}" aria-expanded="false">${esc(t.slice(x.i, x.i + x.n))}</button>`;
    pos = x.i + x.n;
  }
  return html + esc(t.slice(pos));
}

// Texte d'explication à afficher : annoté pour un débutant, simplement échappé sinon.
export const texteSimple = (texte) => (motsSimples() ? annoter(texte) : esc(texte));

// Un seul écouteur pour toute l'appli : toucher un mot ouvre (ou referme) sa définition juste après.
if (typeof document !== 'undefined') {
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('.mot-simple');
    if (!b) return;
    ev.preventDefault();
    ev.stopPropagation();
    const suite = b.nextElementSibling;
    if (suite?.classList.contains('mot-def')) { suite.remove(); b.setAttribute('aria-expanded', 'false'); return; }
    const d = MOTS[b.dataset.mot];
    if (!d) return;
    const span = document.createElement('span');
    span.className = 'mot-def';
    span.dataset.motDef = b.dataset.mot;
    span.textContent = langue() === 'en' ? d[3] : d[2];
    b.after(span);
    b.setAttribute('aria-expanded', 'true');
  }, true);
}
