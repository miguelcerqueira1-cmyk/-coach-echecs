// Page « Je découvre » (#/decouvrir) : on choisit sa couleur, puis coup par coup l'appli montre les coups
// possibles, expliqués simplement (« 💡 Pourquoi ce coup ? » vérifiés), et le nom de l'ouverture dès qu'il
// existe (« aux échecs, ça s'appelle… »). Gratuit, ouvert même à la première visite. Cœur : decouvrir-core.js.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { langue } from './i18n.js';
import { sanFr, describeMove } from './analysis.js';
import { nomFr } from './lesson-core.js';
import { chargerPourquoi } from './pourquoi.js';
import { chargerOuvertures, numero } from './ouverture.js';
import { indexer, coupsExpliques, nomPosition, ouverturesDuSite, fichesPar, tirerCoup } from './decouvrir-core.js';
import { cle } from './ouverture-core.js';
import { REPERTOIRES, aChoisi, choisis, enregistrer } from './mon-repertoire.js';
import { demanderEntrainement } from './demande-entrainement.js';
import { svgIcone } from './icones.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PREMIERS = 4; // coups montrés d'abord ; les autres derrière « Voir les autres coups »

// Page d'où l'on vient (bouton « ‹ Retour » de l'en-tête) : la précédente adresse avant « Je découvre ».
let depuis = null;
window.addEventListener('hashchange', (e) => {
  if (/#\/decouvrir/.test(location.hash) && !/#\/decouvrir/.test(e.oldURL)) {
    const h = new URL(e.oldURL).hash;
    depuis = h && h !== '#' ? h : null;
  }
});
// Bouton « ‹ Retour » : un seul écouteur pour la page (l'en-tête est redessiné à chaque coup).
document.addEventListener('click', (ev) => {
  if (!ev.target.closest('[data-dec-quitter]')) return;
  location.hash = depuis || '#/maison';
});

export class DecouvrirPage {
  constructor({ el }) {
    this.el = el;
    this.couleur = null;
    this.coups = []; // SAN anglais
    this.tous = false;
    // L'ordinateur joue pour l'adversaire (retour de l'utilisateur, 2026-12-04 : jouer les deux camps était trop
    // compliqué pour un nouveau joueur) ; il suit d'abord les lignes des ouvertures choisies.
    this.auto = true;
    this.adv = null; // dernier coup joué automatiquement : { san, texte }
    this.jeton = 0;
  }

  async charger() {
    if (this.idx) return true;
    const reps = Object.keys(REPERTOIRES);
    const [ouv, ...tables] = await Promise.all([chargerOuvertures(), ...reps.map((r) => chargerPourquoi(r))]);
    if (!ouv) return false;
    this.ouv = ouv;
    this.idx = indexer(Object.fromEntries(reps.map((r, i) => [r, tables[i]])), Object.fromEntries(reps.map((r) => [r, REPERTOIRES[r].couleur])));
    return true;
  }

  async show() {
    if (!this.idx) this.el.innerHTML = `<div class="decouvrir"><p class="state"><span class="spinner"></span> ${L('Chargement…', 'Loading…')}</p></div>`;
    if (!(await this.charger())) {
      this.el.innerHTML = `<div class="decouvrir"><p class="errbox">${L('Impossible de charger les explications. Vérifie ta connexion puis réessaie.', 'Could not load the explanations. Check your connection and try again.')}</p></div>`;
      return;
    }
    this.render();
  }

  partie() {
    const c = new Chess();
    for (const m of this.coups) c.move(m);
    return c;
  }

  jouer(uci) {
    const c = this.partie();
    const mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
    this.coups.push(mv.san);
    this.tous = false;
    this.adv = null;
    this.render();
    this.planifierAdversaire();
  }

  // Coup de l'adversaire choisi par l'ordinateur : tiré AU HASARD parmi les coups expliqués (retour de l'utilisateur,
  // 2026-12-17 : il jouait toujours la même variante). Les coups qui restent dans MES ouvertures comptent double, les
  // plus courants (début de la liste) un peu plus que les autres ; seuls les 4 premiers de chaque groupe sont tirés.
  coupAdverse(fen, cands, rnd = Math.random) {
    return tirerCoup(cands, (k) => this.dansMes(fen, k.uci) > 0, rnd);
  }

  // Nombre de fiches de MES ouvertures (de ma couleur) qui passent par la position après ce coup.
  dansMes(fen, uci) {
    const mes = choisis();
    if (!mes.length) return 0;
    const x = new Chess(fen);
    x.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
    const ids = this.ouv?.pos?.[cle(x.fen())] || [];
    return ids.filter((i) => { const f = this.ouv.fiches?.[i]; return f && f[3] === this.couleur && mes.includes(f[1]); }).length;
  }

  // Après mon coup (ou au départ avec les Noirs) : l'adversaire joue tout seul après une courte pause.
  planifierAdversaire() {
    if (!this.auto || !this.couleur) return;
    const c = this.partie();
    if (c.turn() === this.couleur) return;
    const fen = c.fen();
    const cands = coupsExpliques(this.idx, fen, langue());
    const k = this.coupAdverse(fen, cands);
    if (!k) return;
    const jeton = ++this.jeton;
    setTimeout(() => {
      if (jeton !== this.jeton || this.partie().fen() !== fen || !this.el.isConnected) return;
      const x = new Chess(fen);
      const mv = x.move({ from: k.uci.slice(0, 2), to: k.uci.slice(2, 4), promotion: k.uci[4] || 'q' });
      this.coups.push(mv.san);
      this.tous = false;
      this.adv = { san: mv.san, texte: k.texte, ply: this.coups.length };
      this.render();
    }, 700);
  }

  // « Revenir d'un coup » : avec l'adversaire automatique, on revient à MON coup précédent.
  retour() {
    this.jeton++;
    this.coups.pop();
    if (this.auto) {
      const c = this.partie();
      if (c.turn() !== this.couleur && this.coups.length) this.coups.pop();
    }
    this.adv = null;
    this.render();
    this.planifierAdversaire();
  }

  render() {
    if (!this.couleur) { this.renderCouleur(); return; }
    const c = this.partie();
    const fen = c.fen();
    const trait = c.turn();
    const aMoi = trait === this.couleur;
    const poids = (uci) => { const x = new Chess(fen); x.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); return fichesPar(this.ouv, x.fen()); };
    let cands = coupsExpliques(this.idx, fen, langue(), poids);
    // À mon tour : les coups de MES ouvertures d'abord, marqués « Ton ouverture ».
    if (aMoi) {
      const n = new Map(cands.map((k) => [k.uci, this.dansMes(fen, k.uci)]));
      cands = [...cands].sort((a, b) => (n.get(b.uci) > 0) - (n.get(a.uci) > 0)).map((k) => ({ ...k, mien: n.get(k.uci) > 0 }));
    }
    const nom = nomPosition(this.ouv, fen);
    const ply = this.coups.length;
    const carte = (k) => {
      const x = new Chess(fen);
      const mv = x.move({ from: k.uci.slice(0, 2), to: k.uci.slice(2, 4), promotion: k.uci[4] || 'q' });
      const apres = nomPosition(this.ouv, x.fen());
      const nouveau = apres && apres.name !== nom?.name ? apres : null;
      return `<button type="button" class="dec-coup" data-dec-coup="${k.uci}">
        <span class="dec-coup-tete"><strong>${esc(numero(ply + 1))} ${esc(sanFr(mv.san))}</strong> <span class="muted small">${esc(describeMove(mv))}</span>${k.mien ? ` <span class="badge ok dec-mien">${L('Ton ouverture', 'Your opening')}</span>` : ''}</span>
        <span class="dec-coup-texte">${esc(k.texte)}</span>
        ${nouveau ? `<span class="dec-coup-nom">${svgIcone('fleche')} ${esc(nomFr(nouveau.name))}</span>` : ''}
      </button>`;
    };
    const montres = this.tous ? cands : cands.slice(0, PREMIERS);
    const attente = !aMoi && this.auto && cands.length > 0;
    const question = !cands.length
      ? L('Les explications s’arrêtent ici pour cette ligne. Reviens d’un coup ou recommence pour explorer une autre idée.', 'The explanations stop here for this line. Go back one move or start again to explore another idea.')
      : aMoi
        ? L('À toi : voici ce que tu peux jouer. Touche un coup pour le jouer.', 'Your move: here is what you can play. Tap a move to play it.')
        : ply === 0
          ? L('Ton adversaire commence. Quel coup joue-t-il ? Choisis-le.', 'Your opponent starts. Which move do they play? Choose it.')
          : L('Que joue ton adversaire ? Choisis son coup.', 'What does your opponent play? Choose their move.');
    this.el.innerHTML = `<div class="decouvrir">
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-dec-quitter>‹ ${L('Retour', 'Back')}</button>
        <h1>${L('Je découvre', 'Discover')}</h1>
        <p class="small muted">${L(`Tu as les ${this.couleur === 'w' ? 'Blancs' : 'Noirs'} · coup ${Math.floor(ply / 2) + 1}`, `You play ${this.couleur === 'w' ? 'White' : 'Black'} · move ${Math.floor(ply / 2) + 1}`)} · <button type="button" class="link-btn" data-dec-changer>${L('Changer de couleur', 'Switch colour')}</button></p>
      </header>
      <div class="board-wrap dec-board" data-dec-board></div>
      <div class="dec-feuille">
      ${this.adv && this.adv.ply === ply ? `<p class="dec-adv" data-dec-adv>${L(`Ton adversaire a joué <strong>${esc(numero(ply))} ${esc(sanFr(this.adv.san))}</strong>`, `Your opponent played <strong>${esc(numero(ply))} ${esc(sanFr(this.adv.san))}</strong>`)}${this.adv.texte ? ` : ${esc(this.adv.texte.charAt(0).toLowerCase() + this.adv.texte.slice(1))}` : '.'}</p>` : ''}
      ${nom ? this.nomHtml(nom, fen) : ''}
      ${attente
    ? `<p class="dec-question" data-dec-attente><span class="spinner"></span> <strong>${L('Ton adversaire joue…', 'Your opponent is playing…')}</strong></p>`
    : `<p class="dec-question"><strong>${question}</strong></p>
      <div class="dec-coups">${montres.map(carte).join('')}</div>`}
      ${!attente && !this.tous && cands.length > PREMIERS ? `<button type="button" class="link-btn dec-autres" data-dec-tous>${L(`Voir les autres coups (${cands.length - PREMIERS})`, `See the other moves (${cands.length - PREMIERS})`)}</button>` : ''}
      <div class="dec-nav">
        <button type="button" data-dec-retour ${ply > (this.auto && this.couleur === 'b' ? 1 : 0) ? '' : 'disabled'}>${L('◀ Revenir d’un coup', '◀ Back one move')}</button>
        <button type="button" data-dec-zero ${ply ? '' : 'disabled'}>${L('Recommencer', 'Start again')}</button>
      </div>
      <label class="small dec-auto"><input type="checkbox" data-dec-auto ${this.auto ? 'checked' : ''}> ${L('L’ordinateur joue les coups de ton adversaire', 'The computer plays your opponent’s moves')}</label>
      <p class="muted tiny dec-source">${L('Explications rédigées pour les leçons de BlitzRefute et vérifiées sur la position ; noms officiels de la base des ouvertures (ECO). Ce sont des idées, pas une évaluation.', 'Explanations written for BlitzRefute’s lines and checked on the position; official names from the openings database (ECO). These are ideas, not an evaluation.')}</p>
      </div>
    </div>`;

    const board = new Board(this.el.querySelector('[data-dec-board]'), {
      onMove: ({ from, to, promotion }) => {
        const k = cands.find((x) => x.uci.slice(0, 4) === from + to);
        if (k) { this.jouer(k.uci); return; }
        board.flashError(to, L('Pas encore expliqué ici : choisis un coup de la liste', 'Not explained here yet: pick a move from the list'));
        board.setPosition(c, { lastMove: c.history({ verbose: true }).at(-1), interactive: true });
        void promotion;
      },
    });
    board.setOrientation(this.couleur);
    const last = c.history({ verbose: true }).at(-1);
    board.setPosition(c, { lastMove: last, interactive: cands.length > 0 && !attente });
    board.setArrows(last ? [{ from: last.from, to: last.to, kind: last.color === this.couleur ? 'best' : 'reply' }] : []);

    this.el.querySelectorAll('[data-dec-coup]').forEach((b) => b.addEventListener('click', () => { this.jouer(b.dataset.decCoup); window.scrollTo({ top: 0 }); }));
    this.el.querySelector('[data-dec-tous]')?.addEventListener('click', () => { this.tous = true; this.render(); });
    this.el.querySelector('[data-dec-retour]').addEventListener('click', () => this.retour());
    this.el.querySelector('[data-dec-zero]').addEventListener('click', () => { this.jeton++; this.coups = []; this.adv = null; this.render(); this.planifierAdversaire(); });
    this.el.querySelector('[data-dec-changer]').addEventListener('click', () => { this.jeton++; this.couleur = null; this.coups = []; this.adv = null; this.render(); });
    this.el.querySelector('[data-dec-auto]').addEventListener('change', (ev) => { this.auto = ev.target.checked; this.jeton++; this.render(); this.planifierAdversaire(); });
    this.el.querySelectorAll('[data-dec-apprendre]').forEach((b) => b.addEventListener('click', () => demanderEntrainement({ type: 'fiche', id: b.dataset.decApprendre })));
    this.el.querySelectorAll('[data-dec-ajouter]').forEach((b) => b.addEventListener('click', () => {
      enregistrer([...choisis(), b.dataset.decAjouter]);
      location.hash = '#/maison';
      location.reload();
    }));
  }

  // « Aux échecs, ça s'appelle… » + ce que l'on peut faire de cette ouverture dans l'appli.
  nomHtml(nom, fen) {
    const reps = ouverturesDuSite(this.ouv, fen, this.couleur).slice(0, 2);
    const mes = choisis();
    const actions = reps.map((rep) => {
      const r = REPERTOIRES[rep];
      if (aChoisi() && mes.includes(rep)) return `<button type="button" class="primary small-btn" data-dec-apprendre="${esc(r.gratuites[0])}">${L(`Apprendre : ${esc(r.titre)}`, `Learn: ${esc(r.titre)}`)}</button>`;
      if (aChoisi()) return `<button type="button" class="small-btn" data-dec-ajouter="${rep}">${L(`Ajouter « ${esc(r.titre)} » à mes ouvertures`, `Add “${esc(r.titre)}” to my openings`)}</button>`;
      return '';
    }).filter(Boolean);
    if (reps.length && !aChoisi()) actions.push(`<a class="btn-like primary" href="#/ouvertures" data-dec-choisir>${L('Choisir mes ouvertures →', 'Choose my openings →')}</a>`);
    return `<section class="dec-nom" data-dec-nom>
      <span class="dec-nom-sur">${L('Aux échecs, ça s’appelle', 'In chess, this is called')}</span>
      <strong class="dec-nom-titre">${esc(nomFr(nom.name))}</strong> <span class="dec-nom-eco">${esc(nom.eco)}</span>
      ${reps.length ? `<span class="small">${L('Dans BlitzRefute :', 'In BlitzRefute:')} ${reps.map((r) => esc(REPERTOIRES[r].titre)).join(' · ')}</span>` : ''}
      ${actions.length ? `<div class="dec-nom-actions">${actions.join('')}</div>` : ''}
    </section>`;
  }

  renderCouleur() {
    this.el.innerHTML = `<div class="decouvrir">
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-dec-quitter>‹ ${L('Retour', 'Back')}</button>
        <h1>${L('Je découvre', 'Discover')}</h1>
        <p>${L('Pas besoin de connaître une ouverture : joue coup par coup, l’appli t’explique simplement chaque idée et te dit comment ça s’appelle.', 'No need to know any opening: play move by move, the app explains each idea simply and tells you what it is called.')}</p>
      </header>
      <p class="dec-question"><strong>${L('Avec quelle couleur veux-tu jouer ?', 'Which colour do you want to play?')}</strong></p>
      <div class="dec-couleurs">
        <button type="button" class="dec-couleur" data-dec-couleur="w"><img src="pieces/verre/wN.webp" alt="" width="56" height="56"><strong>${L('Les Blancs', 'White')}</strong><span class="small muted">${L('Tu joues le premier coup', 'You play the first move')}</span></button>
        <button type="button" class="dec-couleur" data-dec-couleur="b"><img src="pieces/verre/bN.webp" alt="" width="56" height="56"><strong>${L('Les Noirs', 'Black')}</strong><span class="small muted">${L('L’ordinateur commence, tu réponds', 'The computer starts, you reply')}</span></button>
      </div>
    </div>`;
    this.el.querySelectorAll('[data-dec-couleur]').forEach((b) => b.addEventListener('click', () => { this.couleur = b.dataset.decCouleur; this.coups = []; this.adv = null; this.render(); this.planifierAdversaire(); }));
  }
}
