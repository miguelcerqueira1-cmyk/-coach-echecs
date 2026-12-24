// Page « Parcours débutant » (#/parcours, #/parcours/<étape>) : 9 étapes présentées comme les mondes, chacune en 3
// temps (l'idée avec Miguel, 5 problèmes, le match contre Miguel). Logique dans debutant-core.js. On peut quitter à tout
// moment : l'idée vue et les problèmes faits restent ; un match se rejoue depuis le début.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import * as D from './debutant-core.js';
import { profHtml } from './prof.js';
import { langue } from './i18n.js';
import { PuzzleRunner } from './puzzles.js';
import { StockfishGameRunner } from './partie-stockfish.js';
import { lire as lireSF } from './partie-stockfish-core.js';
import { niveauxOuverts, lire as lireMiguel, versionDe } from './miguel-core.js';
import { conseiller } from './conseiller-core.js';
import { enregistrer as enregistrerChoix, choisis, aChoisi, choixAuto, REPERTOIRES } from './mon-repertoire.js';
import { lire as lireParcours, ecrire as ecrireParcours } from './parcours-core.js';
import { sanFr } from './analysis.js';
import { avecMots } from './notation-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const T = (a) => (Array.isArray(a) ? (langue() === 'en' ? a[1] : a[0]) : a);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const etoilesTxt = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

let fichier = null;
const chargerFichier = () => (fichier ??= fetch('./data/parcours-problemes.json').then((r) => (r.ok ? r.json() : null)).catch(() => { fichier = null; return null; }));
const chargerBanque = () => chargerFichier().then((j) => j?.etapes || {});
const chargerPositions = () => chargerFichier().then((j) => j?.matchs || {});

// Ouverture proposée à l'étape 9 : le conseiller, réglé pour débuter (peu de théorie), une par situation.
export function propositionOuverture() {
  const p = conseiller({ style: 'inconnu', theorie: 'peu', niveau: 'moins1000' });
  return ['blancs', 'contre-e4', 'contre-d4'].map((g) => p[g] && { groupe: g, reps: p[g].reps, texte: T(p[g].texte) }).filter(Boolean);
}

export class ParcoursPage {
  constructor({ el, engine }) { this.el = el; this.engine = engine; }

  $(s) { return this.el.querySelector(s); }

  arreter() { this.runner?.destroy?.(); if (this.runner) this.runner.alive = false; this.runner = null; }

  show() {
    this.arreter();
    this.d = D.lire();
    // Le parcours est proposé dès qu'on l'ouvre (Accueil, S'entraîner, fin du questionnaire).
    const p = lireParcours();
    if (!p.propose) ecrireParcours({ ...p, propose: true });
    // #/parcours/<étape>/<idee|pb|match> (Accueil, plan du jour) : ce temps-là directement ; l'ordre conseillé reste
    // l'idée → les problèmes → le match, mais chacun se lance dans l'ordre qu'on veut (23 déc.).
    const m = location.hash.match(/^#\/parcours\/([\w-]+)(?:\/(idee|pb|match))?/);
    const e = m && D.etapeDe(m[1]);
    if (e && D.etat(this.d).find((x) => x.id === e.id)?.ouverte) {
      this.renderEtape(e.id);
      if (m[2]) this.$(`[data-pa-temps="${m[2]}"]`)?.click();
    }
    else this.renderListe();
  }

  aller(hash) { if (location.hash === hash) this.show(); else location.hash = hash; }

  page(tete, corps, cls = '') {
    this.el.innerHTML = `<div class="decouvrir mondes parcours-deb ${cls}">${tete}<div class="dec-feuille">${corps}</div></div>`;
    window.scrollTo(0, 0);
  }

  tete({ titre, sous = '', retour = null }) {
    return `<header class="dec-tete">${retour ? `<button type="button" class="dec-quitter" data-retour>${esc(retour)}</button>` : ''}<h1>${esc(titre)}</h1>${sous ? `<p class="small muted">${sous}</p>` : ''}</header>`;
  }

  // ---------- Les 9 étapes ----------
  renderListe() {
    const etats = D.etat(this.d);
    const cur = D.enCours(etats);
    const n = D.faites(etats);
    const ligne = (e, i) => {
      const cls = e.fait ? 'fait' : e === cur ? 'actu' : e.ouverte ? 'actu' : 'ferme';
      const droite = e.passee ? `<span class="mo-etat">${L('Passée', 'Skipped')}</span>` : e.fait ? `<span class="mo-etat">${etoilesTxt(e.etoiles)}</span>` : e.ouverte ? `<span class="mo-go">${e.commencee ? L('Continuer', 'Continue') : L('Commencer', 'Start')}</span>` : '';
      return `<button type="button" class="mo-monde ${cls}" data-pa-etape="${e.id}" ${e.ouverte ? '' : 'disabled'}><span class="mo-n">${e.fait ? '✓' : i + 1}</span><span class="mo-txt"><strong>${esc(e.titre)}</strong><small>${esc(e.sous)}</small></span>${droite}</button>`;
    };
    const fini = !cur;
    this.page(this.tete({ titre: L('Parcours débutant', 'Beginner path'), sous: fini ? L('Parcours terminé : bravo !', 'Path complete: well done!') : L(`Étape ${n + 1} sur ${D.ETAPES.length} · chaque étape : l’idée, 5 problèmes, un match contre Miguel`, `Step ${n + 1} of ${D.ETAPES.length} · each step: the idea, 5 puzzles, a match against Miguel`), retour: L('‹ Accueil', '‹ Home') }), `
      ${fini ? `<div class="mo-carte mo-fin-parcours" data-pa-fini>${profHtml(`<p>${L('Tu as les bases : tu ne donnes plus tes pièces, tu vois les menaces et tu as ton ouverture. Place à ton plan du jour !', 'You have the basics: you no longer give pieces away, you see threats and you have your opening. Now on to your plan for today!')}</p>`, 'fier')}<button type="button" class="primary" data-pa-routine>${L('Voir mon plan du jour', 'See my daily plan')}</button></div>`
        : profHtml(`<p>${n ? L('On continue ? Tu peux faire une pause quand tu veux : tout est gardé.', 'Shall we go on? You can pause whenever you like: everything is saved.') : L('Salut ! 9 étapes pour arrêter de donner tes pièces et gagner tes premières parties. Pas besoin de battre Miguel : il suffit de ne rien lui donner.', 'Hi! 9 steps to stop giving pieces away and win your first games. No need to beat Miguel: just give him nothing.')}</p>`)}
      <div class="mo-mondes pa-etapes">${etats.map(ligne).join('')}</div>`);
    this.$('[data-retour]').addEventListener('click', () => { location.hash = '#/maison'; });
    this.$('[data-pa-routine]')?.addEventListener('click', () => { location.hash = '#/maison'; });
    this.el.querySelectorAll('[data-pa-etape]').forEach((b) => b.addEventListener('click', () => this.aller(`#/parcours/${b.dataset.paEtape}`)));
  }

  // ---------- Une étape : ses 3 temps ----------
  renderEtape(id, msg = '') {
    this.arreter();
    this.d = D.lire();
    const e = D.etat(this.d).find((x) => x.id === id);
    const i = D.ETAPES.findIndex((x) => x.id === id);
    const suivant = D.tempsSuivant(e);
    const temps = (cle, titre, sous, ok, ouvert) => `<button type="button" class="mo-cours${suivant === cle ? ' actu' : ''}${ouvert ? '' : ' ferme'}" data-pa-temps="${cle}" ${ouvert ? '' : 'disabled'}><span class="mo-txt"><strong>${ok ? '✓ ' : ''}${esc(titre)}</strong><small>${sous}</small></span>${suivant === cle ? `<span class="mo-go">${L('À toi', 'Your turn')}</span>` : ok && cle !== 'match' ? `<span class="mo-etat">${L('Refaire', 'Redo')}</span>` : ''}</button>`;
    const m = e.match;
    const butMatch = m.objectif === 'mat' ? L('Donne mat avec ta tour (Miguel défend)', 'Mate with your rook (Miguel defends)')
      : m.objectif === 'dame' ? L('Fais une dame sans perdre de pion', 'Make a queen without losing a pawn')
        : m.objectif === 'avantage' ? L('20 coups avec une pièce de plus : garde-la', '20 moves with an extra piece: keep it')
          : m.objectif === 'menace' ? L('20 coups : pare chacune de ses menaces', '20 moves: parry each of his threats')
            : m.objectif === 'plan' ? L('20 coups : sors tes pièces et roque à temps', '20 moves: develop your pieces and castle in time')
              : m.objectif === 'cachee' ? L('Une vraie position : trouve l’attaque cachée', 'A real position: find the hidden attack')
                : m.objectif === 'mat2' ? L('Une vraie position : trouve le mat en 2', 'A real position: find the mate in 2')
          : L('20 coups : ne donne aucune pièce, garde la partie équilibrée', '20 moves: give no piece away, keep the game balanced');
    this.page(this.tete({ titre: L(`Étape ${i + 1} · ${e.titre}`, `Step ${i + 1} · ${e.titre}`), sous: esc(e.sous), retour: L('‹ Parcours', '‹ Path') }), `
      ${msg ? `<p class="hub-result" data-pa-msg>${msg}</p>` : ''}
      <div class="mo-liste">
        ${temps('idee', L('1. L’idée', '1. The idea'), L(`${e.idee.length} écrans avec Miguel`, `${e.idee.length} screens with Miguel`), e.ideeOk, true)}
        ${temps('pb', L('2. Cinq problèmes', '2. Five puzzles'), L(`${e.pbOk} / ${D.NB_PROBLEMES} · ${e.themes}`, `${e.pbOk} / ${D.NB_PROBLEMES} · ${e.themes}`), e.pbOk >= D.NB_PROBLEMES, true)}
        ${temps('match', L('3. Le match contre Miguel', '3. The match against Miguel'), `${esc(butMatch)}${e.matchJoue ? ` · <span class="mo-etoiles">${etoilesTxt(e.etoiles)}</span>` : ''}`, e.matchOk, true)}
      </div>
      ${e.passee ? `<p class="small muted">${L('Étape passée : tu connais déjà les bases. Tu peux la faire quand tu veux.', 'Step skipped: you already know the basics. You can do it whenever you like.')}</p>` : e.fait ? `<p class="small muted">${L('Étape réussie. Tu peux tout refaire quand tu veux.', 'Step passed. You can redo anything whenever you like.')}</p>` : ''}`);
    this.$('[data-retour]').addEventListener('click', () => this.aller('#/parcours'));
    this.$('[data-pa-temps="idee"]').addEventListener('click', () => this.renderIdee(id, 0));
    this.$('[data-pa-temps="pb"]')?.addEventListener('click', () => this.lancerProblemes(id));
    this.$('[data-pa-temps="match"]')?.addEventListener('click', () => this.renderAvantMatch(id));
  }

  // ---------- 1. L'idée ----------
  renderIdee(id, k) {
    const e = D.etapeDe(id);
    const ecrans = e.idee;
    // Étape 9 : un écran de plus, la proposition d'ouverture.
    if (id === 'ouverture' && k === ecrans.length) { this.renderProposition(); return; }
    const ex = ecrans[k];
    const total = ecrans.length + (id === 'ouverture' ? 1 : 0);
    const dernier = k === total - 1;
    this.page(this.tete({ titre: e.titre, sous: L(`L’idée · ${k + 1} sur ${total}`, `The idea · ${k + 1} of ${total}`), retour: '✕' }), `
      <div class="mo-points" aria-hidden="true">${Array.from({ length: total }, (_, j) => `<i class="${j <= k ? 'on' : ''}"></i>`).join('')}</div>
      ${profHtml(`<p data-pa-texte>${esc(ex.texte)}</p>`, k === 0 ? 'content' : 'reflechit')}
      <div class="board-wrap mo-board" data-pa-board></div>
      <div class="mo-nav">${k ? `<button type="button" data-pa-avant>${L('‹ Avant', '‹ Back')}</button>` : ''}<button type="button" class="primary" data-pa-suivant>${dernier ? L('Aux problèmes', 'To the puzzles') : L('Suivant', 'Next')}</button></div>`, 'mo-explication');
    const board = new Board(this.$('[data-pa-board]'), {});
    board.setOrientation(ex.camp || 'w');
    board.setPosition(new Chess(ex.fen, { skipValidation: true }));
    if (ex.fleches) board.setArrows(ex.fleches);
    this.$('[data-retour]').addEventListener('click', () => this.renderEtape(id));
    this.$('[data-pa-avant]')?.addEventListener('click', () => this.renderIdee(id, k - 1));
    this.$('[data-pa-suivant]').addEventListener('click', () => {
      if (!dernier) { this.renderIdee(id, k + 1); return; }
      this.d = D.ecrire(D.ideeVue(D.lire(), id));
      this.lancerProblemes(id);
    });
  }

  // Étape 9 : Miguel propose une ouverture par situation (conseiller, réglé pour débuter).
  renderProposition() {
    const props = propositionOuverture();
    const nom = (r) => REPERTOIRES[r]?.titre || r;
    const situation = { blancs: L('Avec les Blancs', 'With White'), 'contre-e4': L('Avec les Noirs contre 1.e4', 'With Black against 1.e4'), 'contre-d4': L('Avec les Noirs contre 1.d4', 'With Black against 1.d4') };
    this.page(this.tete({ titre: L('Ton ouverture', 'Your opening'), sous: L('Proposée par Miguel', 'Suggested by Miguel'), retour: '✕' }), `
      ${profHtml(`<p>${L('Voici ce que je te propose : peu de choses à retenir, des idées simples. Tu pourras en changer plus tard.', 'Here is what I suggest: little to memorise, simple ideas. You can change later.')}</p>`, 'fier')}
      <ul class="pa-props" data-pa-props>${props.map((p) => `<li><strong>${esc(situation[p.groupe])} : ${esc(p.reps.map(nom).join(' + '))}</strong><small>${esc(p.texte)}</small></li>`).join('')}</ul>
      <div class="mo-nav"><button type="button" class="primary" data-pa-accord>${L('C’est d’accord', 'Sounds good')}</button></div>
      <p class="mo-passer"><button type="button" class="link-btn" data-pa-choisir>${L('Je préfère choisir moi-même', 'I’d rather choose myself')}</button></p>`, 'mo-explication');
    this.$('[data-retour]').addEventListener('click', () => this.renderEtape('ouverture'));
    const fini = () => { this.d = D.ecrire(D.ideeVue(D.lire(), 'ouverture')); };
    this.$('[data-pa-accord]').addEventListener('click', () => {
      enregistrerChoix([...new Set([...(aChoisi() && !choixAuto() ? choisis() : []), ...props.flatMap((p) => p.reps)])]);
      fini();
      this.lancerProblemes('ouverture');
    });
    this.$('[data-pa-choisir]').addEventListener('click', () => { fini(); location.hash = '#/ouvertures'; });
  }

  // ---------- 2. Cinq problèmes ----------
  async lancerProblemes(id) {
    const e = D.etapeDe(id);
    const liste = D.problemesDe(D.lire(), id, await chargerBanque());
    if (!liste.length) { this.renderEtape(id, esc(L('Problèmes indisponibles pour le moment.', 'Puzzles unavailable for now.'))); return; }
    this.el.innerHTML = '<div class="pa-run"></div>';
    window.scrollTo(0, 0);
    this.runner = new PuzzleRunner({
      el: this.$('.pa-run'), queue: null, theme: { id: `parcours-${id}`, nom: e.titre, url: 'https://lichess.org/training' }, n: liste.length, liste,
      titre: e.titre,
      note: L('Problèmes de la base Lichess (licence CC0), choisis faciles.', 'Puzzles from the Lichess database (CC0 licence), picked easy.'),
      onResultat: (p) => {
        this.d = D.ecrire(D.problemeFait(D.lire(), id, p.id));
        const n = Math.min(D.NB_PROBLEMES, (this.d.pb[id] || []).length);
        return L(`Parcours : ${n} / ${D.NB_PROBLEMES}`, `Path: ${n} / ${D.NB_PROBLEMES}`);
      },
      onDone: () => {
        this.runner = null;
        const ok = (D.lire().pb[id] || []).length >= D.NB_PROBLEMES;
        this.renderEtape(id, ok ? esc(L('Problèmes faits ! Place au match contre Miguel.', 'Puzzles done! Now the match against Miguel.')) : '');
      },
    });
  }

  // ---------- 3. Le match ----------
  niveauMatch(e) {
    const ouverts = niveauxOuverts(lireMiguel(), lireSF().niveaux || {});
    const n = e.match.niveau;
    return ouverts.includes(n) ? n : Math.max(...ouverts.filter((x) => x <= n), ouverts[0]);
  }

  departMatch(e, pos = null) {
    // Vraie position (étapes 3 et 8) : [id, fen après le coup de Miguel, son coup, coups de la solution, difficulté].
    if (pos) return { fen: pos[1], titre: '', chess: new Chess(pos[1]), adv: pos[2], solution: pos[3] };
    if (e.match.fen) return { fen: e.match.fen, titre: '', chess: new Chess(e.match.fen) };
    const c = new Chess();
    let titre = '';
    if (e.match.ouverture) {
      const rep = propositionOuverture().find((p) => p.groupe === 'blancs')?.reps.find((r) => !aChoisi() || choisis().includes(r))
        || (aChoisi() ? choisis().find((r) => REPERTOIRES[r]?.couleur === 'w') : null);
      const racine = REPERTOIRES[rep]?.racine || [];
      for (const s of racine) { try { c.move(s); } catch { break; } }
      titre = REPERTOIRES[rep]?.titre || '';
    }
    return { chess: c, titre };
  }

  renderAvantMatch(id) {
    const e = D.etapeDe(id);
    const v = versionDe(this.niveauMatch(e));
    const regle = e.match.objectif === 'mat' ? L('Donne mat avec ta tour et ton roi. Pense au pat !', 'Mate with your rook and king. Mind stalemate!')
      : e.match.objectif === 'dame' ? L('Amène un pion jusqu’au bout pour faire une dame, sans en perdre.', 'Get a pawn to the end to make a queen, without losing one.')
        : e.match.objectif === 'avantage' ? L('Il me manque un cavalier. Joue 20 coups et garde ta pièce en plus.', 'I’m missing a knight. Play 20 moves and keep your extra piece.')
          : e.match.objectif === 'menace' ? L('On joue 20 coups. Je vais attaquer tes pièces : après chacun de mes coups, regarde ce que j’attaque, et mets ta pièce à l’abri.', 'We play 20 moves. I’ll attack your pieces: after each of my moves, look at what I attack, and get your piece to safety.')
            : e.match.objectif === 'plan' ? L('On joue 20 coups. Ton plan : sors tes 2 cavaliers et tes 2 fous, et roque avant ton 10e coup. La liste se coche toute seule.', 'We play 20 moves. Your plan: bring out both knights and both bishops, and castle before your 10th move. The list ticks itself.')
              : e.match.objectif === 'cachee' ? L('On part d’une vraie partie. Une attaque cachée t’attend : trouve-la, puis garde l’avantage jusqu’à la fin du match.', 'We start from a real game. A hidden attack is waiting: find it, then keep the advantage to the end of the match.')
                : e.match.objectif === 'mat2' ? L('On part d’une vraie partie. Tu as un mat en 2 coups : trouve-le ! Si tu le rates, je me défends.', 'We start from a real game. You have a mate in 2: find it! If you miss it, I’ll defend.')
                  : L('On joue 20 coups. Pas besoin de gagner : ne me donne aucune pièce, et garde la partie équilibrée.', 'We play 20 moves. No need to win: don’t give me any piece, and keep the game balanced.');
    this.page(this.tete({ titre: L('Le match', 'The match'), sous: esc(`${e.titre} · ${v.nom}`), retour: '✕' }), `
      ${profHtml(`<p data-pa-regle>${esc(regle)}</p>`, v.expr)}
      <div class="mo-nav"><button type="button" class="primary" data-pa-jouer>${L('Jouer', 'Play')}</button></div>`, 'mo-explication');
    this.$('[data-retour]').addEventListener('click', () => this.renderEtape(id));
    this.$('[data-pa-jouer]').addEventListener('click', () => this.lancerMatch(id));
  }

  async lancerMatch(id) {
    const e = D.etapeDe(id);
    let pos = null;
    if (e.match.positions) {
      const l = (await chargerPositions())[e.match.positions] || [];
      // Une autre position que la dernière jouée, au hasard.
      const choix = l.length > 1 ? l.filter((x) => x[0] !== this.dernierePos) : l;
      pos = choix[Math.floor(Math.random() * choix.length)] || null;
      this.dernierePos = pos?.[0];
    }
    const depart = this.departMatch(e, pos);
    const camp = depart.fen ? depart.fen.split(' ')[1] : 'w';
    this.el.innerHTML = '<div class="pa-run" data-pa-match></div>';
    window.scrollTo(0, 0);
    this.runner = new StockfishGameRunner({
      el: this.$('.pa-run'), engine: this.engine, niveau: this.niveauMatch(e), camp, depart,
      match: { coups: e.match.coups || D.COUPS_MATCH, objectif: e.match.objectif, onFin: (res) => this.renderBilan(id, res) },
      onDone: () => { this.runner = null; this.renderEtape(id); },
    });
  }

  // Bilan : étoiles, validé ou non, et 2 moments expliqués (verdicts calculés par Stockfish pendant la partie).
  renderBilan(id, res) {
    this.runner = null;
    const e = D.etapeDe(id);
    const r = D.etoilesMatch(e, res);
    this.d = D.ecrire(D.noterMatch(D.lire(), id, r, new Date().toISOString().slice(0, 10)));
    const etapeFaite = D.etat(this.d).find((x) => x.id === id)?.fait;
    const o = e.match.objectif;
    const nm = (res.menaces || []).length;
    const np = (res.menaces || []).filter((m) => m.statut === 'paree').length;
    const plan = res.plan || {};
    const SF = L('Stockfish, le programme d’échecs qui calcule les positions', 'Stockfish, the chess program that calculates positions');
    const faits = [
      o === 'menace' ? (nm ? L(`Menaces parées : ${np} sur ${nm}.`, `Threats parried: ${np} of ${nm}.`) : L('Miguel n’a mis aucune pièce en prise.', 'Miguel didn’t put any piece in danger.')) : null,
      o === 'plan' ? L(`Plan : cavaliers ${plan.cav ? 'sortis ✓' : 'pas tous sortis'}, fous ${plan.fous ? 'sortis ✓' : 'pas tous sortis'}, ${plan.roque ? 'roque à temps ✓' : 'pas de roque avant le 10e coup'}.`, `Plan: knights ${plan.cav ? 'out ✓' : 'not all out'}, bishops ${plan.fous ? 'out ✓' : 'not all out'}, ${plan.roque ? 'castled in time ✓' : 'no castling before move 10'}.`) : null,
      o === 'cachee' || o === 'mat2' ? (res.premierOk ? L('Tu as trouvé le bon premier coup.', 'You found the right first move.') : res.solution ? L(`Le coup de la solution était ${sanSolution(res)}.`, `The solution move was ${sanSolution(res)}.`) : null) : null,
      o === 'mat2' ? (res.mat ? L('Et tu as donné mat !', 'And you gave mate!') : L('Pas de mat cette fois.', 'No mate this time.')) : null,
      o === 'mat' ? (res.mat ? L(`Mat en ${res.coups} coups.`, `Mate in ${res.coups} moves.`) : L('Pas de mat cette fois.', 'No mate this time.')) : null,
      o === 'dame' ? (res.dame || res.mat ? L('Tu as fait une dame.', 'You made a queen.') : L('Pas encore de dame.', 'No queen yet.')) : null,
      res.donnees ? L(`Pièces données : ${res.donnees}.`, `Pieces given away: ${res.donnees}.`) : L('Aucune pièce donnée.', 'No piece given away.'),
      o === 'normal' || o === 'avantage' || o === 'menace' || o === 'cachee' ? (res.issue === 'v' ? L('Et tu as gagné !', 'And you won!') : res.cp == null ? null : res.cp >= D.SEUIL_NET ? L(`À la fin, tu avais l’avantage (selon ${SF}).`, `At the end you were ahead (according to ${SF}).`) : res.cp >= D.SEUIL_DERRIERE ? L(`À la fin, la position était à peu près égale (selon ${SF}).`, `At the end the position was about equal (according to ${SF}).`) : L(`À la fin, Miguel avait l’avantage (selon ${SF}).`, `At the end Miguel was ahead (according to ${SF}).`)) : null,
    ].filter(Boolean);
    const moments = D.deuxMoments(res.notes);
    const moment = (m) => `<li class="pa-moment ${m.genre}"><strong>${m.genre === 'bien' ? L('Ton meilleur moment', 'Your best moment') : L('Le moment à revoir', 'The moment to review')} : <span class="cv-coup">${esc(m.n)}. ${esc(m.sanMots || m.san)}</span></strong>${m.pourquoi ? `<small>${esc(m.pourquoi)}</small>` : ''}${m.genre === 'rate' && m.mieux ? `<small>${L('Mieux :', 'Better:')} <span class="cv-coup">${esc(m.mieuxMots || m.mieux)}</span></small>` : ''}</li>`;
    const phrase = r.ok ? (r.etoiles === 3 ? L('Parfait ! Match validé avec les 3 étoiles.', 'Perfect! Match passed with all 3 stars.') : L('Match validé ! Tu peux viser 3 étoiles en le rejouant.', 'Match passed! Replay it to aim for 3 stars.'))
      : L('Pas encore validé. Relis tes 2 moments et rejoue : tu y es presque.', 'Not passed yet. Read your 2 moments and replay: you’re nearly there.');
    const idx = D.ETAPES.findIndex((x) => x.id === id);
    const prochaine = etapeFaite ? D.ETAPES[idx + 1] : null;
    this.page(this.tete({ titre: L('Bilan du match', 'Match summary'), sous: esc(e.titre) }), `
      <div class="pa-bilan" data-pa-bilan data-ok="${r.ok}">
        <p class="pa-etoiles" aria-label="${r.etoiles} / 3">${etoilesTxt(r.etoiles)}</p>
        ${profHtml(`<p>${esc(phrase)}</p>`, r.ok ? 'fier' : 'reflechit')}
        <p class="small">${faits.map(esc).join(' ')}</p>
        ${moments.length ? `<ul class="pa-moments">${moments.map(moment).join('')}</ul>` : ''}
      </div>
      <div class="mo-nav">${prochaine ? `<button type="button" class="primary" data-pa-suite>${esc(L(`Étape suivante : ${prochaine.titre}`, `Next step: ${prochaine.titre}`))}</button>` : etapeFaite && idx === D.ETAPES.length - 1 ? `<button type="button" class="primary" data-pa-fin>${L('Terminer le parcours', 'Finish the path')}</button>` : ''}<button type="button" class="${r.ok ? '' : 'primary'}" data-pa-rejouer>↺ ${L('Rejouer le match', 'Replay the match')}</button><button type="button" data-pa-etape>${L('Retour à l’étape', 'Back to the step')}</button></div>`);
    this.$('[data-pa-suite]')?.addEventListener('click', () => this.aller(`#/parcours/${prochaine.id}`));
    this.$('[data-pa-fin]')?.addEventListener('click', () => this.aller('#/parcours'));
    this.$('[data-pa-rejouer]').addEventListener('click', () => this.lancerMatch(id));
    this.$('[data-pa-etape]').addEventListener('click', () => this.renderEtape(id));
  }
}

// Le premier coup de la solution d'une position de match, en notation française (départ = 1re position du PGN).
function sanSolution(res) {
  try {
    const c = new Chess(res.fenDepart);
    const u = res.solution[0];
    return avecMots(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
  } catch { return ''; }
}

// Ligne SAN en notation française (pour les tests et l'affichage éventuel).
export const sanLigne = (l) => l.map(sanFr).join(' ');
