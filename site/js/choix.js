// Écran « Mes ouvertures » (#/ouvertures) : choix en 4 étapes (avec les Blancs, contre 1.e4,
// contre 1.d4, contre 1.c4 / 1.Cf3), un ou plusieurs répertoires par étape, étape passable. Enregistré dans
// Mon répertoire ; l'application est ensuite rechargée pour que toutes les pages suivent le choix.
// Accueil unique du premier lancement : tant que la routine n'a pas de profil, deux étapes de plus
// (où et à quelle cadence je joue ; temps par jour et niveau) remplissent la routine (routine-core.js) :
// la routine du jour est alors prête, bâtie sur les ouvertures choisies. Rien ne quitte l'appareil.
import { lire as lireDebutant, ecrire as ecrireDebutant, avecDepart } from './debutant-core.js';
import { localiserData } from './donnees-langue.js';
import { Chess } from '../vendor/chess.js';
import { GROUPES, REPERTOIRES, parGroupe, choisis, aChoisi, enregistrer } from './mon-repertoire.js';
import { activer as activerBulles } from './bulles-pages.js';
import { commencer as commencerPremiersPas } from './demarrage-core.js';
import { langue } from './i18n.js';
import { conseiller, conseillesDebut } from './conseiller-core.js';
const CONSEILLES = conseillesDebut();
import { loadSettings, saveSettings } from './storage.js';
import { ecrireNiveau } from './niveaux-core.js';
import { lire as lireProblemes, ecrire as ecrireProblemes, partirDe } from './problemes-core.js';
import { parcoursPour, niveauExplications, lire as lireParcours, ecrire as ecrireParcours } from './parcours-core.js';
import { NIVEAUX as PREFS_NIVEAUX, terminerQuestionnaire, appliquer as appliquerPrefs } from './prefs-core.js';
import { charger as chargerRoutine, enregistrer as enregistrerRoutine, profilDe, normaliserProfil, OBJECTIFS, BESOINS, TEMPS, TEMPS_MIN, TEMPS_MAX, tempsValide, SITES, CADENCES } from './routine-core.js';
import { chargerRepertoire } from './repertoire-data.js';
import { initialiser as initialiserQuestions, PROVISOIRE } from './questions-core.js';
import { lire as lireMondes, ecrire as ecrireMondes } from './mondes-core.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Deux étapes d'ouvertures (avec les Blancs, avec les Noirs) : avec les Noirs, les défenses sont rangées
// selon le premier coup adverse, expliqué sans notation (pion du roi / pion de la dame), débuts rares repliés.
const ETAPES = ['blancs', 'noirs'];
const TITRES_OUVERTURES = { blancs: L('Avec les Blancs', 'With White'), noirs: L('Avec les Noirs', 'With Black') };
// Questionnaire allégé (13 déc.) : 3 ouvertures très répandues par groupe d'abord, les autres derrière « Voir toutes ».
const CLASSIQUES = { blancs: ['italienne', 'londres', 'gd'], 'contre-e4': ['sicilienne', 'e5-noirs', 'ck'], 'contre-d4': ['gdr-noirs', 'indienne-roi', 'contre-londres'] };
// « Choisis pour moi » : les ouvertures « Conseillé pour débuter » (les plus simples à apprendre) de chaque couleur.
const pourMoi = () => ({
  blancs: [...CONSEILLES].filter((r) => REPERTOIRES[r]?.groupe === 'blancs').slice(0, 1),
  noirs1: [...CONSEILLES].filter((r) => REPERTOIRES[r]?.groupe === 'contre-e4').slice(0, 1),
  noirs: ['contre-e4', 'contre-d4'].flatMap((g) => [...CONSEILLES].filter((r) => REPERTOIRES[r]?.groupe === g).slice(0, 1)),
});
const BLOCS_NOIRS = [
  { id: 'contre-e4', coup: 'e2e4', titre: L('Si l’adversaire avance le pion devant son roi', 'If your opponent pushes the pawn in front of their king'), sous: L('Le début le plus fréquent (on l’écrit 1.e4).', 'The most common start (written 1.e4).') },
  { id: 'contre-d4', coup: 'd2d4', titre: L('Si l’adversaire avance le pion devant sa dame', 'If your opponent pushes the pawn in front of their queen'), sous: L('Le deuxième début le plus fréquent (on l’écrit 1.d4).', 'The second most common start (written 1.d4).') },
  { id: 'autres', rare: true, titre: L('Autres débuts, plus rares (1.c4, 1.Cf3)', 'Other, rarer starts (1.c4, 1.Nf3)'), sous: L('Tu pourras t’en occuper plus tard.', 'You can deal with these later.') },
];
// Libellés simples des situations (résultats du conseiller).
export const SITUATIONS = {
  blancs: L('Avec les Blancs', 'With White'),
  'contre-e4': L('Avec les Noirs, si l’adversaire avance le pion du roi (1.e4)', 'With Black, if your opponent pushes the king’s pawn (1.e4)'),
  'contre-d4': L('Avec les Noirs, si l’adversaire avance le pion de la dame (1.d4)', 'With Black, if your opponent pushes the queen’s pawn (1.d4)'),
  autres: L('Avec les Noirs, débuts plus rares (1.c4, 1.Cf3)', 'With Black, rarer starts (1.c4, 1.Nf3)'),
};

// Petit échiquier de la position après le premier coup adverse (case de départ et d'arrivée surlignées).
function miniPlateau(uci) {
  const c = new Chess();
  const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
  const rangs = c.board().slice().reverse().map((r) => r.slice().reverse()); // vu des Noirs
  return `<div class="mini-plateau" aria-hidden="true">${rangs.flatMap((r, ri) => r.map((p, ci) => {
    const sq = `${'hgfedcba'[ci]}${ri + 1}`;
    const cls = `${(ri + ci) % 2 ? 'f' : 'c'}${sq === m.from || sq === m.to ? ' coup' : ''}`;
    return `<span class="${cls}">${p ? `<img src="./pieces/verre/${p.color}${p.type.toUpperCase()}.webp" alt="">` : ''}</span>`;
  })).join('')}</div>`;
}
// Niveau approximatif → difficulté des problèmes de la routine (NIVEAUX de routine-core.js).
// Brouillon du questionnaire du premier lancement (étape, ouvertures cochées, réponses), effacé à la fin.
export const BROUILLON_KEY = 'coach-echecs:choix-brouillon-v1';
function lireBrouillon() {
  try { const b = JSON.parse(localStorage.getItem(BROUILLON_KEY) || 'null'); return b && Number.isInteger(b.step) && Array.isArray(b.sel) && b.profil ? b : null; } catch { return null; }
}
function ecrireBrouillon(b) { try { localStorage.setItem(BROUILLON_KEY, JSON.stringify(b)); } catch { /* stockage bloqué */ } }
function effacerBrouillon() { try { localStorage.removeItem(BROUILLON_KEY); } catch { /* stockage bloqué */ } }

export const COTES = [
// finale : niveau de départ des mats (niveaux-core) ; ordi : niveau de l'ordinateur (Facile 1 / Moyen 3 / Difficile 4).
  { id: 'moins1000', niveau: 'easiest', classement: 800, finale: 'facile', ordi: 1, nom: L('Moins de 1000', 'Under 1000') },
  { id: '1000-1400', niveau: 'easier', classement: 1200, finale: 'moyen', ordi: 3, nom: '1000 – 1400' },
  { id: 'plus1400', niveau: 'normal', classement: 1500, finale: 'difficile', ordi: 4, nom: L('Plus de 1400', 'Over 1400') },
  { id: 'inconnu', niveau: 'easiest', classement: 800, finale: 'facile', ordi: 1, nom: L('Je ne sais pas', 'I don’t know') },
];

// Conseiller (« Je ne sais pas quoi jouer ») : 3 questions → une proposition par situation.
const Q_STYLE = [
  ['attaque', L('⚔ Attaquer, tendre des pièges', '⚔ Attack, set traps')],
  ['solide', L('🛡 Jouer solide et tranquille', '🛡 Play solid and calm')],
  ['inconnu', L('🤷 Je ne sais pas', '🤷 I don’t know')],
];
const Q_THEORIE = [
  ['peu', L('📄 Peu de théorie : le même plan contre presque tout', '📄 Little theory: the same plan against almost everything')],
  ['beaucoup', L('📚 J’aime apprendre des variantes', '📚 I like learning lines')],
];

// Premier écran (2026-12-15, inspiré de l'accueil des grandes applis) : le niveau, règles comprises, en un toucher.
// 23 déc. (docs/PERSONAS.md, maquette https://claude.ai/artifact/Y6NhWX5UeSTSK3EnbmRgtw) : 5 niveaux, la phrase d'abord et le
// classement en petit ; « t0 » à « t4 » (prefs-core NIVEAUX), ramenés aux anciens niveaux (COTES) pour la suite.
const NIVEAUX_DEPART = [
  { id: 'regles', nom: L('Je ne connais pas encore les règles', 'I don’t know the rules yet'), sous: L('Comment bougent les pièces, le mat…', 'How the pieces move, checkmate…') },
  ...PREFS_NIVEAUX.map((n) => ({ id: `t${n.tier}`, tier: n.tier, cote: n.cote, classement: n.classement, nom: n.nom(), sous: n.sous() })),
];

const TITRES_ROUTINE = { niveau: L('Mon niveau', 'My level'), objectif: L('Mon objectif', 'My goal'), compte: L('Mon compte', 'My account'), besoins: L('Ce qui me fait perdre', 'What makes me lose'), jeu: L('Où je joue', 'Where I play'), temps: L('Mon temps', 'My time') };

export class ChoixPage {
  constructor({ el, onSaved }) {
    this.el = el;
    this.onSaved = onSaved;
    this.counts = null;
  }

  async show() {
    // Point de départ : le choix enregistré, sinon rien de coché (première visite).
    this.sel = new Set(aChoisi() ? choisis() : []);
    // Premier choix (2026-12-03, demande de l'utilisateur) : UNE ouverture avec les Blancs et UNE avec les
    // Noirs, pour ne pas disperser un débutant ; les autres s'ajoutent plus tard (« Modifier mes ouvertures »).
    this.unique = !aChoisi();
    this.step = 0;
    // Premier lancement (aucun choix d'ouvertures encore) et routine pas encore configurée :
    // étapes « jeu » et « temps » en plus. « Modifier mes ouvertures » ensuite : ouvertures seules.
    this.avecRoutine = !aChoisi() && !profilDe(chargerRoutine());
    // Routine sur mesure (2026-12-03) : d'abord l'objectif et ce qui fait perdre, puis les ouvertures.
    // Premier lancement raccourci (2026-12-15) : niveau, objectif, puis une ouverture par couleur ; le temps par jour,
    // ce qui fait perdre et où l'on joue sont demandés plus tard (questions-core.js).
    // Pseudo Lichess / Chess.com (16 déc., maquette https://claude.ai/artifact/WpcjuYUz6BjG6W6AzmH8xX) : étape « compte »
    // après l'objectif ; plusieurs choix possibles, ou « Je n'ai pas de compte ». Rangé dans Mes parties.
    this.etapes = this.avecRoutine ? ['niveau', 'objectif', 'compte', ...ETAPES] : [...ETAPES];
    this.profil ??= { temps: null, sites: [], cadences: [], cote: null, objectif: null, besoins: [] };
    this.profil.comptes ??= { lichess: null, chesscom: null, aucun: false }; // null = pas coché ; texte = pseudo
    this.verifs ??= {};
    this.error = '';
    this.info = '';
    this.conseil = null; // { style, theorie, niveau } pendant le conseiller
    // Parcours « Apprendre à jouer » fini (5 mondes) : on sait qu'il connaît les règles, la question du niveau est sautée.
    if (this.avecRoutine && lireMondes().fini && this.etapes[0] === 'niveau') { this.profil.cote ??= 'moins1000'; this.profil.tier ??= 0; this.step = 1; }
    // Questionnaire quitté en cours de route : on reprend là où on s'était arrêté (brouillon local).
    if (this.avecRoutine) {
      const b = lireBrouillon();
      if (b) { this.sel = new Set(b.sel.filter((r) => REPERTOIRES[r])); this.profil = { ...this.profil, ...b.profil }; this.step = Math.min(b.step, this.etapes.length - 1); }
    }
    this.render();
    if (this.counts) return;
    try {
      const data = localiserData(await chargerRepertoire());
      this.counts = {};
      for (const e of data.entries) this.counts[e.rep] = (this.counts[e.rep] || 0) + 1;
    } catch { this.counts = {}; }
    this.render();
  }

  // Étapes de la routine (premier lancement) : boutons-cartes cochables, comme pour les ouvertures.
  routineHtml(id) {
    const p = this.profil;
    const puce = (groupe, val, label, on) => `<button type="button" class="choix-card choix-mini" data-rt="${groupe}" data-val="${esc(val)}" aria-pressed="${on}"><strong>${esc(label)}</strong><span class="choix-check" aria-hidden="true">${on ? '✔' : ''}</span></button>`;
    const option = (groupe, val, o, on) => `<button type="button" class="choix-card choix-besoin" data-rt="${groupe}" data-val="${esc(val)}" aria-pressed="${on}"><strong>${esc(o.nom)}</strong><span class="small muted">${esc(o.sous)}</span><span class="choix-check" aria-hidden="true">${on ? '✔' : ''}</span></button>`;
    if (id === 'niveau') {
      const niv = (o) => `<button type="button" class="choix-card choix-besoin" data-rt="cote" data-val="${esc(o.id)}" aria-pressed="${p.tier === o.tier && o.tier != null}"><span class="choix-niv"><strong>${esc(o.nom)}</strong>${o.classement ? `<span class="choix-classement">${esc(o.classement)}</span>` : ''}</span><span class="small muted">${esc(o.sous)}</span><span class="choix-check" aria-hidden="true">${p.tier === o.tier && o.tier != null ? '✔' : ''}</span></button>`;
      return `<h2 data-choix-q>${L('Où en es-tu aux échecs ?', 'How good are you at chess?')}</h2>
        <p class="small muted">${L('Choisis la phrase qui te ressemble. Tu pourras changer.', 'Pick the sentence that sounds like you. You can change it later.')}</p>
        <div class="choix-grid choix-grid-besoins">${NIVEAUX_DEPART.filter((o) => o.id !== 'regles' || !lireMondes().fini).map(niv).join('')}</div>
        <p class="tiny muted">${L('Les chiffres : ton classement Chess.com à peu près (sur Lichess, enlève environ 300).', 'The numbers: your rough Chess.com rating (on Lichess, take off about 300).')}</p>`;
    }
    if (id === 'objectif') {
      // 4 grands choix, puis « Juste m'amuser » en lien discret. Ordre selon le niveau (rien n'est coché d'avance) :
      // jusqu'à 600, « Ne plus donner de pièces » d'abord ; au-dessus de 1200, « Gagner plus de parties » d'abord.
      const ordre = p.tier >= 4 ? ['gagner', 'ouvertures', 'parties', 'pieces'] : ['pieces', 'parties', 'ouvertures', 'gagner'];
      const am = OBJECTIFS.amuser;
      return `<h2 data-choix-q>${L('Qu’est-ce que tu veux en premier ?', 'What do you want first?')}</h2>
        <p class="small muted">${L('Ton plan du jour se construit là-dessus.', 'Your plan for today is built on this.')}</p>
        <div class="choix-grid choix-grid-besoins">${ordre.map((k) => option('objectif', k, OBJECTIFS[k], p.objectif === k)).join('')}</div>
        <button type="button" class="lien choix-amuser" data-rt="objectif" data-val="amuser" aria-pressed="${p.objectif === 'amuser'}">${esc(L(`Ou juste m’amuser : ${am.sous.toLowerCase()}`, `Or just have fun: ${am.sous.toLowerCase()}`))}</button>`;
    }
    if (id === 'compte') {
      const c = p.comptes;
      const site = (k, nom, sous) => {
        const on = c[k] != null;
        return `<button type="button" class="choix-card choix-besoin" data-cpt="${k}" aria-pressed="${on}"><strong>${nom}</strong><span class="small muted">${sous}</span><span class="choix-check" aria-hidden="true">${on ? '✔' : ''}</span></button>
          ${on ? `<div class="choix-pseudo"><label class="small">${L(`Ton pseudo ${nom}`, `Your ${nom} username`)} <input type="text" data-cpt-pseudo="${k}" value="${esc(c[k])}" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="${L('ex. MonPseudo', 'e.g. MyUsername')}"></label><p class="small choix-pseudo-statut" data-cpt-statut="${k}" aria-live="polite">${esc(this.verifs[k]?.nom === c[k] ? this.verifs[k].texte : '')}</p></div>` : ''}`;
      };
      return `<h2 data-choix-q>${L('Tu joues en ligne ?', 'Do you play online?')}</h2>
        <p class="small muted">${L('Donne ton pseudo : l’appli retrouve tes parties et te montre où tu perds des points. Tu peux en mettre deux.', 'Give your username: the app finds your games and shows you where you lose points. You can add both.')}</p>
        <div class="choix-grid choix-grid-besoins">${site('lichess', 'Lichess', L('J’ai un compte Lichess', 'I have a Lichess account'))}${site('chesscom', 'Chess.com', L('J’ai un compte Chess.com', 'I have a Chess.com account'))}<button type="button" class="choix-card choix-besoin" data-cpt="aucun" aria-pressed="${!!c.aucun}"><strong>${L('Je n’ai pas de compte', 'I don’t have an account')}</strong><span class="small muted">${L('Ou je ne sais pas : tu pourras l’ajouter plus tard', 'Or I don’t know: you can add it later')}</span><span class="choix-check" aria-hidden="true">${c.aucun ? '✔' : ''}</span></button></div>
        ${c.lichess != null || c.chesscom != null ? `<p class="small choix-pseudo-info" data-cpt-info>${L('Tes 20 dernières parties seront chargées toutes seules dans l’onglet « Mes parties », prêtes à être analysées. Ton pseudo reste sur ton téléphone.', 'Your last 20 games will be loaded automatically in the “My games” tab, ready to be analysed. Your username stays on your phone.')}</p>` : ''}`;
    }
    if (id === 'besoins') {
      return `<h2 data-choix-q>${L('Tu perds surtout à cause de…', 'You mostly lose because of…')}</h2>
        <p class="small muted">${L('Plusieurs choix possibles : chacun ajoute un exercice à ton plan du jour.', 'Several choices allowed: each one adds an exercise to your daily plan.')}</p>
        <div class="choix-grid choix-grid-besoins">${Object.entries(BESOINS).map(([k, o]) => option('besoins', k, o, p.besoins.includes(k))).join('')}</div>`;
    }
    if (id === 'jeu') {
      return `<h2 data-choix-q>${L('Où et à quelle cadence joues-tu ?', 'Where and at what time control do you play?')}</h2>
        <p class="small muted">${L('Ton plan du jour te proposera des liens et des exercices adaptés (par exemple Puzzle Storm sur Lichess, Puzzle Rush sur Chess.com).', 'Your plan for today will offer matching links and exercises (for example Puzzle Storm on Lichess, Puzzle Rush on Chess.com).')}</p>
        <h3 class="small">${L('🌐 Sites', '🌐 Sites')}</h3>
        <div class="choix-grid choix-grid-mini">${Object.entries(SITES).map(([k, l]) => puce('sites', k, l, p.sites.includes(k))).join('')}${puce('horsligne', '1', L('🙋 Je ne joue pas encore en ligne', '🙋 I don’t play online yet'), !!p.horsLigne)}</div>
        ${p.horsLigne ? `<p class="small muted">${L('Pas de souci : ton plan du jour te proposera de jouer contre Miguel, ici dans l’appli. Tu pourras ajouter un site plus tard.', 'No problem: your daily plan will suggest playing against Miguel, here in the app. You can add a site later.')}</p>` : `<h3 class="small">${L('⚡ Cadences', '⚡ Time controls')}</h3>
        <div class="choix-grid choix-grid-mini">${Object.entries(CADENCES).map(([k, l]) => puce('cadences', k, l, p.cadences.includes(k))).join('')}</div>`}`;
    }
    const recap = [...this.sel].map((r) => REPERTOIRES[r]?.titre).filter(Boolean);
    return `<h2 data-choix-q>${L('Combien de temps par jour, et quel est ton niveau ?', 'How much time per day, and what is your level?')}</h2>
      <h3 class="small">${L('⏱ Temps par jour', '⏱ Time per day')}</h3>
      <div class="choix-grid choix-grid-mini choix-temps">${TEMPS.map((t) => puce('temps', t, `${t} min`, Number(p.temps) === t)).join('')}</div>
      <label class="choix-temps-libre small">${L('Ou tape ton temps :', 'Or type your time:')} <input type="number" inputmode="numeric" min="${TEMPS_MIN}" max="${TEMPS_MAX}" step="1" data-temps-libre value="${esc(this.tempsTape ?? (p.temps == null || TEMPS.includes(Number(p.temps)) ? '' : p.temps))}" placeholder="${L('ex. 25', 'e.g. 25')}" aria-label="${L('Minutes par jour', 'Minutes per day')}"> ${L('min par jour', 'min a day')}</label>
      <h3 class="small">${L('📈 Ta cote environ (pour régler la difficulté des problèmes)', '📈 Your rating, roughly (to set the puzzle difficulty)')}</h3>
      <div class="choix-grid choix-grid-mini">${COTES.map((c) => puce('cote', c.id, c.nom, p.cote === c.id)).join('')}</div>
      <p class="small choix-recap">${L('Ton plan du jour sera bâti sur :', 'Your daily plan will be built on:')} <strong>${recap.map(esc).join(' · ')}</strong> · <span data-recap-temps>${p.temps == null ? esc(L('temps à choisir', 'time to choose')) : esc(L(`${p.temps} min par jour`, `${p.temps} min a day`))}</span> · ${p.horsLigne ? esc(L('parties contre Miguel', 'games against Miguel')) : `${esc(p.sites.map((x) => SITES[x]).join(' + '))} · ${esc(p.cadences.map((x) => CADENCES[x]).join(', '))}`}.
      <span class="muted">${L('Tout reste sur ton appareil ; modifiable ensuite (S’entraîner → Ton plan du jour → ⚙ Modifier).', 'Everything stays on your device; you can change it later (Train → Your plan for today → ⚙ Edit).')}</span></p>`;
  }

  // Vérifie qu'un pseudo existe (API publiques Lichess / Chess.com) et montre son vrai classement blitz.
  async verifierCompte(k) {
    const nom = this.profil.comptes[k];
    const ecrire = (texte, ok) => {
      this.verifs[k] = { nom, texte };
      const el = this.el.querySelector(`[data-cpt-statut="${k}"]`);
      if (el && this.profil.comptes[k] === nom) { el.textContent = texte; el.classList.toggle('ok', !!ok); }
    };
    if (!nom) { ecrire(''); return; }
    if (!/^[A-Za-z0-9_-]{2,30}$/.test(nom)) { ecrire(L('Ce pseudo contient des caractères inattendus : vérifie-le.', 'This username has unexpected characters: check it.')); return; }
    try {
      const url = k === 'lichess' ? `https://lichess.org/api/user/${encodeURIComponent(nom)}` : `https://api.chess.com/pub/player/${encodeURIComponent(nom.toLowerCase())}/stats`;
      const r = await fetch(url, { headers: { Accept: 'application/json' } });
      if (this.profil.comptes[k] !== nom) return;
      if (r.status === 404) { ecrire(L('Compte introuvable : vérifie l’orthographe. Tu peux quand même continuer.', 'Account not found: check the spelling. You can still continue.')); return; }
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      if (k === 'lichess' && (j.disabled || j.closed)) { ecrire(L('Ce compte Lichess est fermé.', 'This Lichess account is closed.')); return; }
      const cote = k === 'lichess' ? j.perfs?.blitz?.rating : j.chess_blitz?.last?.rating;
      ecrire(Number.isFinite(cote) ? L(`✓ Compte trouvé : ${cote} en blitz`, `✓ Account found: ${cote} in blitz`) : L('✓ Compte trouvé', '✓ Account found'), true);
    } catch {
      ecrire(L('Vérification impossible pour l’instant : on garde ton pseudo.', 'Can’t check right now: we keep your username.'));
    }
  }

  conseilHtml() {
    const c = this.conseil;
    const puce = (q, val, label) => `<button type="button" class="choix-card choix-mini" data-cs="${q}" data-val="${esc(val)}" aria-pressed="${c[q] === val}"><strong>${esc(label)}</strong><span class="choix-check" aria-hidden="true">${c[q] === val ? '✔' : ''}</span></button>`;
    const pret = c.style && c.theorie && c.niveau;
    const res = pret ? conseiller(c, this.unique ? ['blancs', 'contre-e4'] : undefined) : null;
    return `<div class="choix">
      <h2 data-choix-q>${L('Je ne sais pas quoi jouer : 3 questions', 'I don’t know what to play: 3 questions')}</h2>
      <p class="small muted">${L('Réponds, et l’appli te propose une ouverture pour chaque situation. Rien n’est définitif : tu pourras en changer quand tu veux.', 'Answer, and the app suggests one opening for each situation. Nothing is final: you can change whenever you like.')}</p>
      <h3 class="small">${L('1. Ce que tu préfères', '1. What you prefer')}</h3>
      <div class="choix-grid choix-grid-mini">${Q_STYLE.map(([v, l]) => puce('style', v, l)).join('')}</div>
      <h3 class="small">${L('2. Le temps que tu veux passer à apprendre', '2. How much time you want to spend learning')}</h3>
      <div class="choix-grid choix-grid-mini">${Q_THEORIE.map(([v, l]) => puce('theorie', v, l)).join('')}</div>
      <h3 class="small">${L('3. Ta cote environ', '3. Your rating, roughly')}</h3>
      <div class="choix-grid choix-grid-mini">${COTES.map((x) => puce('niveau', x.id, x.nom)).join('')}</div>
      ${res ? `<section class="card conseil-res" data-conseil-res>
        <h3>${L('💡 Nos conseils pour toi', '💡 Our suggestions for you')}</h3>
        <ul class="conseil-liste">${Object.entries(res).map(([g, p]) => `<li data-conseil-groupe="${esc(g)}"><span class="small muted">${esc(SITUATIONS[g] || GROUPES[g].titre)}</span>
          <strong>${p.reps.map((r) => `${REPERTOIRES[r].couleur === 'w' ? '♙' : '♟'} ${esc(REPERTOIRES[r].titre)}`).join(' + ')}</strong>
          <span class="small">${esc(L(...p.texte))}</span></li>`).join('')}</ul>
        ${this.unique ? `<p class="small">${L('Pour bien démarrer : une ouverture avec les Blancs, une avec les Noirs. Tu pourras en ajouter d’autres plus tard (par exemple contre 1.d4).', 'To get started: one opening with White, one with Black. You can add more later (for example against 1.d4).')}</p>` : Object.keys(res).length < Object.keys(GROUPES).length ? `<p class="small">${L('Pour bien démarrer, 3 ouvertures suffisent. Contre 1.c4 ou 1.Cf3 (plus rares à ton niveau), tu pourras en ajouter plus tard.', 'To get started, 3 openings are enough. Against 1.c4 or 1.Nf3 (rarer at your level), you can add some later.')}</p>` : ''}
        <p class="small muted">${L('Choisies selon tes réponses parmi les ouvertures de l’appli ; chacune a des variantes gratuites pour essayer.', 'Picked from the app’s openings according to your answers; each has free lines to try.')}</p>
      </section>` : ''}
      <p class="error-text small" data-choix-err role="alert">${esc(this.error)}</p>
      <div class="actions choix-nav">
        <button type="button" data-conseil-retour>${L('← Retour au choix', '← Back to the choice')}</button>
        ${res ? `<button type="button" class="primary" data-conseil-prendre>${L('Prendre ces ouvertures', 'Take these openings')}</button>` : ''}
      </div>
    </div>`;
  }

  renderConseil() {
    this.el.innerHTML = this.conseilHtml();
    this.el.querySelectorAll('[data-cs]').forEach((b) => b.addEventListener('click', () => {
      this.conseil[b.dataset.cs] = b.dataset.val;
      this.render();
    }));
    this.el.querySelector('[data-conseil-retour]').addEventListener('click', () => { this.conseil = null; this.render(); window.scrollTo(0, 0); });
    this.el.querySelector('[data-conseil-prendre]')?.addEventListener('click', () => {
      const res = conseiller(this.conseil, this.unique ? ['blancs', 'contre-e4'] : undefined);
      this.sel = new Set(this.unique
        ? [res.blancs?.reps?.[0], res['contre-e4']?.reps?.[0]].filter(Boolean)
        : Object.values(res).flatMap((p) => p.reps));
      this.profil.cote ??= this.conseil.niveau; // la cote sert aussi à la routine (premier lancement)
      this.conseil = null;
      this.step = this.etapes.indexOf('blancs');
      this.error = '';
      this.info = this.unique
        ? L('✔ Les ouvertures conseillées sont cochées : une avec les Blancs, une avec les Noirs. Tu peux en choisir une autre à chaque étape.', '✔ The suggested openings are ticked: one with White, one with Black. You can pick another one at each step.')
        : L('✔ Les ouvertures conseillées sont cochées. Vérifie chaque étape : tu peux en ajouter ou en retirer.', '✔ The suggested openings are ticked. Check each step: you can add or remove some.');
      this.render();
      window.scrollTo(0, 0);
    });
  }

  // Nouveau joueur débutant (morceau 3, 21 déc.) : pas de choix d'ouverture au départ ; il part tout de suite dans le
  // parcours débutant, et Miguel lui propose une ouverture à l'étape 9. Recalculé à chaque écran (niveau et objectif).
  majEtapes() {
    if (!this.avecRoutine) return;
    this.sansOuverture = parcoursPour(this.profil);
    this.etapes = this.sansOuverture ? ['niveau', 'objectif', 'compte'] : ['niveau', 'objectif', 'compte', ...ETAPES];
    this.step = Math.min(this.step, this.etapes.length - 1);
  }

  render() {
    this.majEtapes();
    if (this.avecRoutine && !this.conseil) ecrireBrouillon({ step: this.step, sel: [...this.sel], profil: this.profil });
    if (this.conseil) { this.renderConseil(); return; }
    const etape = this.etapes[this.step];
    const g = ETAPES.includes(etape) ? etape : null; // étape d'ouvertures (blancs | noirs)
    const last = this.step === this.etapes.length - 1;
    const derniereOuverture = etape === 'noirs';
    const card = (r) => {
      const n = this.counts?.[r.id] || 0;
      const on = this.sel.has(r.id);
      return `<button type="button" class="choix-card" data-rep="${esc(r.id)}" aria-pressed="${on}">
        <span class="choix-top"><strong>${r.couleur === 'w' ? '♙' : '♟'} ${esc(r.titre)}</strong>${this.counts ? (n ? `<span class="badge ok">${n} ${L('variantes', 'lines')}</span>` : `<span class="badge soon-badge">${L('bientôt', 'soon')}</span>`) : ''}</span>
        <span class="small muted">${esc(r.sousTitre)}</span>
        ${CONSEILLES.has(r.id) ? `<span class="badge conseil-debut" data-conseille>${L('Conseillé pour débuter', 'Recommended for beginners')}</span>` : ''}
        <span class="choix-check" aria-hidden="true">${on ? '✔' : ''}</span>
      </button>`;
    };
    // Les 3 classiques du groupe, puis « Voir toutes » (ouvert si une ouverture cachée est choisie).
    this.toutes ??= new Set();
    const grille = (gid) => {
      const reps = parGroupe(gid);
      const top = CLASSIQUES[gid] ? reps.filter((r) => CLASSIQUES[gid].includes(r.id)).sort((x, y) => CLASSIQUES[gid].indexOf(x.id) - CLASSIQUES[gid].indexOf(y.id)) : reps;
      const reste = reps.filter((r) => !top.includes(r));
      if (!reste.length) return `<div class="choix-grid">${top.map(card).join('')}</div>`;
      const ouvert = this.toutes.has(gid) || reste.some((r) => this.sel.has(r.id));
      return `<div class="choix-grid">${top.map(card).join('')}</div>
        <details class="choix-toutes" data-toutes="${gid}" ${ouvert ? 'open' : ''}><summary>${L(`Voir toutes les ouvertures (${reste.length} de plus)`, `See all openings (${reste.length} more)`)}</summary><div class="choix-grid">${reste.map(card).join('')}</div></details>`;
    };
    const resume = [...this.sel].map((id) => REPERTOIRES[id]?.titre).filter(Boolean);
    this.el.innerHTML = `<div class="choix">
      <ol class="choix-steps" aria-label="${L('Étapes', 'Steps')}">${this.etapes.map((id, i) => `<li class="${i === this.step ? 'on' : i < this.step ? 'done' : ''}">${i + 1}. ${esc(TITRES_OUVERTURES[id] || TITRES_ROUTINE[id])}</li>`).join('')}</ol>
      ${g ? `<button type="button" class="primary choix-pour-moi" data-pour-moi><strong>${L('Choisis pour moi', 'Choose for me')}</strong><span>${g === 'blancs' ? L('L’ouverture la plus simple pour débuter', 'The easiest opening to start with') : L('La défense la plus simple pour débuter', 'The easiest defence to start with')}</span></button>` : ''}
      ${g ? `<button type="button" class="choix-aide" data-conseil-ouvrir>${L('🤔 Je ne sais pas quoi jouer : aide-moi à choisir', '🤔 I don’t know what to play: help me choose')}</button>` : ''}
      ${this.info && g ? `<p class="small choix-info" data-choix-info role="status">${esc(this.info)}</p>` : ''}
      ${g === 'blancs' ? `<h2 data-choix-q>${L('Avec les Blancs, je joue…', 'With White, I play…')}</h2>
      <p class="small muted">${this.unique ? L('Avec les Blancs, c’est toi qui commences : choisis <strong>une</strong> ouverture (tu pourras en ajouter d’autres plus tard). Ou aucune : passe l’étape.', 'With White, you move first: choose <strong>one</strong> opening (you can add more later). Or none: skip the step.') : L('Avec les Blancs, c’est toi qui commences : une ouverture suffit. Un ou plusieurs choix, ou aucun : passe l’étape.', 'With White, you move first: one opening is enough. One or more choices, or none: skip the step.')}</p>
      ${grille('blancs')}` : ''}
      ${g === 'noirs' ? `<h2 data-choix-q>${L('Avec les Noirs, je joue…', 'With Black, I play…')}</h2>
      <p class="small muted">${this.unique ? L('Avec les Noirs, c’est l’adversaire qui commence, et ta défense dépend de son premier coup. Pour démarrer, choisis <strong>une seule défense</strong> (le plus souvent, contre le pion du roi) ; tu pourras en ajouter une contre l’autre début plus tard.', 'With Black, your opponent moves first, and your defence depends on their first move. To start, choose <strong>a single defence</strong> (usually against the king’s pawn); you can add one against the other start later.') : L('Avec les Noirs, c’est l’adversaire qui commence, et ta défense dépend de son premier coup. <strong>Choisis une défense dans chacun des deux premiers blocs</strong> pour être prêt dans la plupart des parties.', 'With Black, your opponent moves first, and your defence depends on their first move. <strong>Choose a defence in each of the first two blocks</strong> to be ready in most games.')}</p>
      ${BLOCS_NOIRS.map((b) => {
        const corps = b.rare ? `<div class="choix-grid">${parGroupe(b.id).map(card).join('')}</div>` : grille(b.id);
        const tete = `${b.coup ? miniPlateau(b.coup) : ''}<span><strong>${esc(b.titre)}</strong><br><span class="small muted">${esc(b.sous)}</span></span>`;
        return b.rare
          ? `<details class="choix-bloc rare" data-bloc="${b.id}" ${parGroupe(b.id).some((r) => this.sel.has(r.id)) ? 'open' : ''}><summary class="choix-bloc-tete">${tete}</summary>${corps}</details>`
          : `<section class="choix-bloc" data-bloc="${b.id}"><div class="choix-bloc-tete">${tete}</div>${corps}</section>`;
      }).join('')}` : ''}
      ${g ? '' : this.routineHtml(etape)}
      ${derniereOuverture ? `<p class="small choix-recap">${L('Ton répertoire :', 'Your repertoire:')} ${resume.length ? `<strong>${resume.map(esc).join(' · ')}</strong>` : `<span class="muted">${L('aucune ouverture choisie pour l’instant', 'no opening chosen yet')}</span>`}</p>` : ''}
      <p class="error-text small" data-choix-err role="alert">${esc(this.error)}</p>
      <div class="actions choix-nav">
        ${this.step ? `<button type="button" data-choix-prev>${L('← Retour', '← Back')}</button>` : ''}
        ${etape === 'niveau' || etape === 'objectif' ? '' : `<button type="button" class="primary" data-choix-next>${last ? (this.avecRoutine ? (this.sansOuverture ? L('C’est parti : mon parcours', 'Let’s go: my path') : lireMondes().fini ? L('C’est parti', 'Let’s go') : L('C’est parti : ma 1re leçon', 'Let’s go: my first lesson')) : L('Valider mes ouvertures', 'Confirm my openings')) : L('Suivant →', 'Next →')}</button>`}
      </div>
    </div>`;
    // « Choisis pour moi » (15 déc.) : pour qui débute et ne sait pas quoi prendre, l'ouverture « Conseillé pour
    // débuter » de cette couleur (conseiller-core.js), puis on passe tout de suite à la suite.
    this.el.querySelector('[data-pour-moi]')?.addEventListener('click', () => {
      const ids = pourMoi()[g === 'blancs' ? 'blancs' : this.unique ? 'noirs1' : 'noirs'];
      for (const x of [...this.sel]) if (REPERTOIRES[x]?.couleur === (g === 'blancs' ? 'w' : 'b')) this.sel.delete(x);
      ids.forEach((id) => this.sel.add(id));
      this.error = '';
      this.el.querySelector('[data-choix-next]')?.click();
    });
    this.el.querySelectorAll('[data-toutes]').forEach((d) => d.addEventListener('toggle', () => { if (d.open) this.toutes.add(d.dataset.toutes); else this.toutes.delete(d.dataset.toutes); }));
    this.el.querySelectorAll('[data-rep]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.rep;
      if (this.sel.has(id)) this.sel.delete(id);
      else {
        // Premier choix : une seule ouverture par couleur (la nouvelle remplace l'ancienne).
        if (this.unique) for (const x of [...this.sel]) if (REPERTOIRES[x]?.couleur === REPERTOIRES[id]?.couleur) this.sel.delete(x);
        this.sel.add(id);
      }
      this.error = '';
      this.render();
    }));
    this.el.querySelectorAll('[data-rt]').forEach((b) => b.addEventListener('click', () => {
      const { rt, val } = b.dataset;
      const p = this.profil;
      if (rt === 'horsligne') { p.horsLigne = !p.horsLigne; if (p.horsLigne) { p.sites = []; p.cadences = []; } }
      else if (rt === 'sites' || rt === 'cadences') { p.horsLigne = false; p[rt] = p[rt].includes(val) ? p[rt].filter((x) => x !== val) : [...p[rt], val]; }
      else if (rt === 'temps') { p.temps = Number(val); this.erreurTemps = false; this.tempsTape = ''; }
      // « Je ne connais pas encore les règles » → le parcours « Apprendre à jouer » (5 mondes) ; le questionnaire
      // reprendra à la fin du parcours (ou avec « Je connais déjà les règles »).
      else if (rt === 'cote' && val === 'regles') { ecrireMondes({ ...lireMondes(), actif: true }); effacerBrouillon(); location.hash = '#/regles'; return; }
      else if (rt === 'cote' || rt === 'objectif') {
        // Une seule réponse : on passe tout de suite à l'écran suivant.
        if (rt === 'cote') {
          const n = NIVEAUX_DEPART.find((o) => o.id === val);
          p.tier = n?.tier ?? null;
          p.cote = n?.cote || val;
        } else p.objectif = val;
        this.error = '';
        this.step++;
        this.render();
        window.scrollTo(0, 0);
        return;
      }
      // « Je ne sais pas » exclut les autres réponses (et inversement).
      else if (rt === 'besoins') p.besoins = p.besoins.includes(val) ? p.besoins.filter((x) => x !== val) : val === 'inconnu' ? ['inconnu'] : [...p.besoins.filter((x) => x !== 'inconnu'), val];
      else p[rt] = p[rt].includes(val) ? p[rt].filter((x) => x !== val) : [...p[rt], val];
      this.error = '';
      this.render();
    }));
    // Temps tapé : pris en compte pendant la frappe sans recréer la case (iPhone), boutons mis à jour.
    const libre = this.el.querySelector('[data-temps-libre]');
    libre?.addEventListener('input', () => {
      const t = tempsValide(libre.value);
      this.tempsTape = libre.value;
      if (libre.value === '') { this.erreurTemps = false; return; }
      if (t == null) { this.erreurTemps = true; return; }
      this.erreurTemps = false;
      this.profil.temps = t;
      this.el.querySelectorAll('[data-rt="temps"]').forEach((b) => {
        const on = Number(b.dataset.val) === t;
        b.setAttribute('aria-pressed', on);
        b.querySelector('.choix-check').textContent = on ? '✔' : '';
      });
      const r = this.el.querySelector('[data-recap-temps]');
      if (r) r.textContent = L(`${t} min par jour`, `${t} min a day`);
      const err = this.el.querySelector('[data-choix-err]');
      if (err) err.textContent = '';
    });
    this.el.querySelector('[data-conseil-ouvrir]')?.addEventListener('click', () => {
      this.conseil = { style: null, theorie: null, niveau: COTES.some((c) => c.id === this.profil.cote) ? this.profil.cote : null };
      this.error = '';
      this.info = '';
      this.render();
      window.scrollTo(0, 0);
    });
    this.el.querySelectorAll('[data-cpt]').forEach((b) => b.addEventListener('click', () => {
      const c = this.profil.comptes;
      const k = b.dataset.cpt;
      if (k === 'aucun') { c.aucun = !c.aucun; if (c.aucun) { c.lichess = null; c.chesscom = null; } }
      else { c[k] = c[k] == null ? '' : null; if (c[k] != null) c.aucun = false; }
      this.error = '';
      this.render();
      if (k !== 'aucun' && c[k] != null) this.el.querySelector(`[data-cpt-pseudo="${k}"]`)?.focus();
    }));
    // La case n'est jamais recréée pendant la frappe (Safari) : seul le texte de vérification change.
    this.el.querySelectorAll('[data-cpt-pseudo]').forEach((inp) => inp.addEventListener('input', () => {
      const k = inp.dataset.cptPseudo;
      this.profil.comptes[k] = inp.value.trim();
      if (this.avecRoutine) ecrireBrouillon({ step: this.step, sel: [...this.sel], profil: this.profil });
      clearTimeout(this.minuteurs?.[k]);
      (this.minuteurs ??= {})[k] = setTimeout(() => this.verifierCompte(k), 700);
    }));
    this.el.querySelector('[data-choix-prev]')?.addEventListener('click', () => { this.step--; this.error = ''; this.render(); });
    this.el.querySelector('[data-choix-next]')?.addEventListener('click', () => {
      if (derniereOuverture && !this.sel.size) { this.error = L('Choisis au moins une ouverture.', 'Choose at least one opening.'); this.render(); return; }
      if (etape === 'compte') {
        const c = this.profil.comptes;
        if (c.lichess == null && c.chesscom == null && !c.aucun) { this.error = L('Choisis une réponse (ou « Je n’ai pas de compte »).', 'Choose an answer (or “I don’t have an account”).'); this.render(); return; }
        const vide = ['lichess', 'chesscom'].find((k) => c[k] === '');
        if (vide) { const nom = vide === 'lichess' ? 'Lichess' : 'Chess.com'; this.error = L(`Tape ton pseudo ${nom}, ou décoche ${nom}.`, `Type your ${nom} username, or untick ${nom}.`); this.render(); return; }
      }
      if (etape === 'objectif' && !this.profil.objectif) { this.error = L('Choisis ce que tu veux, d’abord.', 'Choose what you want first.'); this.render(); return; }
      if (etape === 'besoins' && !this.profil.besoins.length) { this.error = L('Choisis au moins une réponse (ou « Je ne sais pas »).', 'Choose at least one answer (or “I don’t know”).'); this.render(); return; }
      if (etape === 'jeu' && !this.profil.horsLigne && (!this.profil.sites.length || !this.profil.cadences.length)) { this.error = L('Choisis au moins un site et une cadence.', 'Choose at least one site and one time control.'); this.render(); return; }
      if (etape === 'temps' && this.erreurTemps) { this.error = L(`Tape un temps entre ${TEMPS_MIN} et ${TEMPS_MAX} minutes.`, `Type a time between ${TEMPS_MIN} and ${TEMPS_MAX} minutes.`); this.render(); return; }
      // Rien n'est coché d'avance (demande de l'utilisateur) : temps par jour et cote à choisir.
      if (etape === 'temps' && !this.erreurTemps && this.profil.temps == null) { this.error = L('Choisis ton temps par jour.', 'Choose your time per day.'); this.render(); return; }
      if (etape === 'temps' && !this.profil.cote) { this.error = L('Choisis ta cote environ (ou « Je ne sais pas »).', 'Choose your rough rating (or “I don’t know”).'); this.render(); return; }
      if (!last) { this.step++; this.error = ''; this.render(); window.scrollTo(0, 0); return; }
      try {
        const premierChoix = !aChoisi();
        // Débutant : des ouvertures simples enregistrées d'office (« auto ») pour que l'appli fonctionne ; il les
        // confirme ou les change à l'étape 9 du parcours.
        if (this.sansOuverture) {
          const p = conseiller({ style: 'inconnu', theorie: 'peu', niveau: 'moins1000' }, ['blancs', 'contre-e4']);
          enregistrer([p.blancs?.reps?.[0], p['contre-e4']?.reps?.[0]].filter(Boolean), localStorage, { auto: true });
        } else enregistrer([...this.sel]);
        if (this.avecRoutine) {
          const d = chargerRoutine();
          // Temps et lieu de jeu provisoires : demandés plus tard, une question à la fois (questions-core.js).
          d.profil = normaliserProfil({ ...PROVISOIRE, objectif: this.profil.objectif });
          const cote = COTES.find((c) => c.id === this.profil.cote) || COTES[0];
          // Niveau 0 à 4 et objectif gardés (prefs-core) : PGN, FEN, ECO, chiffres du moteur et longues variantes
          // seulement à partir de 1200 (ou case des Réglages).
          terminerQuestionnaire(this.profil.tier ?? (this.profil.cote === 'plus1400' ? 4 : this.profil.cote === '1000-1400' ? 3 : 1), this.profil.objectif);
          appliquerPrefs();
          d.niveau = cote.niveau;
          enregistrerRoutine(d);
          // Le même niveau pour tous les problèmes : parcours débutant et problèmes par thème.
          ecrireNiveau('problemes', cote.niveau);
          ecrireProblemes(partirDe(lireProblemes(), cote.classement));
          // … et le même point de départ pour les mats et la partie contre l'ordinateur (audit du 2026-12-05).
          ecrireNiveau('finales', cote.finale);
          try {
            const k = 'coach-echecs:entrainement';
            const pr = JSON.parse(localStorage.getItem(k) || '{}') || {};
            localStorage.setItem(k, JSON.stringify({ ...pr, sfNiveau: String(cote.ordi) }));
          } catch { /* stockage bloqué : niveaux par défaut */ }
          // Débutant (moins de 1000 ou « je ne sais pas », ou « apprendre les bases » sauf au-dessus de 1400) : le parcours
          // débutant est proposé d'office.
          if (parcoursPour(this.profil)) {
            ecrireParcours({ ...lireParcours(), propose: true }); this.debutant = true;
            // 400–800 (« Je connais les bases », « Je progresse ») : le parcours commence à l'étape 3 (audit par niveau).
            const t = this.profil.tier;
            if (t === 1 || t === 2) ecrireDebutant(avecDepart(lireDebutant()));
          }
          // Niveau des explications réglé d'après le niveau donné (modifiable ensuite dans ⚙ Réglages).
          const niveauExpl = niveauExplications(this.profil);
          if (niveauExpl) saveSettings({ ...loadSettings(), level: niveauExpl });
        }
        if (this.avecRoutine) initialiserQuestions();
        // Pseudos donnés au départ : rangés dans Mes parties (qui charge alors les parties tout seul).
        const cpt = this.profil.comptes || {};
        if (cpt.lichess || cpt.chesscom) {
          try {
            const k = 'coach-echecs:mes-parties';
            const pr = JSON.parse(localStorage.getItem(k) || '{}') || {};
            localStorage.setItem(k, JSON.stringify({ ...pr, ...(cpt.lichess ? { lichess: cpt.lichess } : {}), ...(cpt.chesscom ? { chesscom: cpt.chesscom } : {}) }));
          } catch { /* stockage bloqué : à retaper dans Mes parties */ }
          // Chargement tout de suite, en arrière-plan : Mes parties est déjà rempli quand on l'ouvre.
          window.dispatchEvent(new CustomEvent('charger-parties', { detail: { lichess: cpt.lichess || '', chesscom: cpt.chesscom || '' } }));
        }
        if (premierChoix) { activerBulles(); if (!this.sansOuverture) commencerPremiersPas(); } // nouvel utilisateur : une bulle à la 1re visite de chaque page, puis « Tes premiers pas »
      } catch (e) {
        this.error = e.message;
        this.render();
        return;
      }
      effacerBrouillon();
      // Retour du testeur (21 déc.) : qui vient de finir les 5 mondes n'est pas jeté tout de suite dans une ouverture :
      // il arrive sur l'Accueil (routine du jour, « Monde N sans faute », parcours débutant).
      this.onSaved?.({ debutant: !!this.debutant, parcours: !!this.sansOuverture, premiereLecon: this.avecRoutine && !this.sansOuverture && !lireMondes().fini });
    });
  }
}
