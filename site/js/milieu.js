// Milieu de partie : « jouer le plan » (page S'entraîner). La position au bout d'une ligne de mes ouvertures,
// le plan de la fiche et ses cases clés ; je joue mon coup, Stockfish le juge (même verdict et même
// « pourquoi » que la partie contre l'ordinateur), puis montre sa suite. Ensuite : rejouer, autre position,
// ou jouer la suite contre l'ordinateur.
import { Board } from './board.js';
import { sanFr, whitePovScore } from './analysis.js';
import { expliquerCoup } from './coup-partie-core.js';
import { texteSimple } from './lexique.js';
import { departMilieu, casesCles, suiteMoteur, chargerMilieu, noterMilieu, KEY } from './milieu-core.js';
import { Chess } from '../vendor/chess.js';
import { langue } from './i18n.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MOVETIME = 700;

// Coups SAN joués depuis `fen`, numérotés en notation française (« 12. Fxe7 Dxe7 13. O-O »).
export function texteSuite(fen, sans) {
  const c = new Chess(fen);
  const out = [];
  for (const s of sans) {
    const n = c.moveNumber();
    const blanc = c.turn() === 'w';
    let m;
    try { m = c.move(s); } catch { break; }
    out.push(blanc ? `${n}. ${sanFr(m.san)}` : out.length ? sanFr(m.san) : `${n}… ${sanFr(m.san)}`);
  }
  return out.join(' ');
}

export class MilieuRunner {
  // fiches : fiches de mes ouvertures (fichesMilieu) ; camp(e) : ma couleur pour la fiche ;
  // onJouer(e) : partie contre l'ordinateur depuis la ligne ; onDone : retour.
  constructor({ el, engine, fiches, fiche, camp, onJouer, onDone }) {
    Object.assign(this, { el, engine, fiches, camp, onJouer, onDone });
    this.alive = true;
    this.ouvrir(fiche || this.auHasard());
  }

  $(s) { return this.el.querySelector(s); }
  status(t, cls = '') { const s = this.$('[data-status]'); if (s) { s.className = `train-status ${cls}`; s.innerHTML = `<span>${t}</span>`; } }
  auHasard(sauf = null) {
    const l = this.fiches.filter((x) => x.id !== sauf);
    return (l.length ? l : this.fiches)[Math.floor(Math.random() * (l.length || this.fiches.length))];
  }

  ouvrir(e) {
    this.e = e;
    this.moi = this.camp(e);
    this.layout();
    this.demarrer();
  }

  layout() {
    const e = this.e;
    const cases = casesCles(e.cases);
    this.el.innerHTML = `<div class="train-layout drill" data-milieu="${esc(e.id)}">
      <section>
        <div class="train-status" data-status></div>
        <div class="board-wrap" data-board></div>
        <div class="actions" data-milieu-actions>
          <button type="button" data-milieu-autre>${L('Autre position', 'Another position')}</button>
          <button type="button" data-quit>${L('Terminer', 'Finish')}</button>
        </div>
      </section>
      <section class="card train-panel">
        <p class="muted tiny">${L('Milieu de partie · jouer le plan', 'Middlegame · play the plan')}</p>
        <h2>${esc(e.nom)}</h2>
        <h3>${L('Ton plan', 'Your plan')}</h3>
        <p class="small">${texteSimple(e.plan)}</p>
        ${cases.length ? `<p class="small"><strong>${L('Cases clés', 'Key squares')}</strong> <span class="muted tiny">${L('(entourées sur l’échiquier)', '(circled on the board)')}</span> : ${esc(e.cases)}</p>` : ''}
        <details class="en-savoir-plus"><summary>${L('En savoir plus', 'Learn more')}</summary>
          ${e.structure ? `<p class="small"><strong>${L('Structure :', 'Structure:')}</strong> ${texteSimple(e.structure)}</p>` : ''}
          ${e.echanger ? `<p class="small"><strong>${L('À échanger :', 'Trade:')}</strong> ${texteSimple(e.echanger)}</p>` : ''}
          ${e.conserver ? `<p class="small"><strong>${L('À garder :', 'Keep:')}</strong> ${texteSimple(e.conserver)}</p>` : ''}
        </details>
        <div data-milieu-verdict class="small" aria-live="polite"></div>
        <p class="muted tiny">${L('Ton coup est jugé par Stockfish, sur ton appareil. Plusieurs coups peuvent être bons.', 'Your move is judged by Stockfish, on your device. Several moves can be good.')}</p>
      </section>
    </div>`;
    this.board = new Board(this.$('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => this.onMove(mv) });
    this.board.setOrientation(this.moi);
    this.$('[data-quit]').addEventListener('click', () => this.finir());
    this.$('[data-milieu-autre]').addEventListener('click', () => this.ouvrir(this.auHasard(this.e.id)));
  }

  marquerCases() {
    const cases = new Set(casesCles(this.e.cases));
    for (const [name, sq] of Object.entries(this.board.squares || {})) sq.classList.toggle('case-cle', cases.has(name));
  }

  dessiner(interactive) {
    const last = this.chess.history({ verbose: true }).at(-1) || null;
    this.board.setPosition(this.chess, { lastMove: last, interactive });
    this.marquerCases();
  }

  async analyser(fen) {
    if (!this.engine || this.engine.state !== 'ready') return null;
    try {
      const r = await this.engine.analyze({ position: `position fen ${fen}`, movetime: MOVETIME, token: { gameId: 'milieu', branchId: this.e.id, revision: this.jeton, ply: this.chess.history().length } });
      return r?.cancelled ? null : r;
    } catch { return null; }
  }

  demarrer() {
    this.jeton = (this.jeton || 0) + 1;
    const d = departMilieu(this.e, this.moi);
    this.chess = d.chess;
    this.adverse = d.adverse;
    this.fenDepart = this.chess.fen();
    this.fini = false;
    this.$('[data-milieu-verdict]').innerHTML = '';
    this.board.setArrows([]);
    if (!d.aMoi) {
      this.dessiner(false);
      this.status(L('Cette position n’est pas jouable ici : essaie une autre position.', 'This position cannot be played here: try another position.'), 'err');
      return;
    }
    this.dessiner(true);
    const intro = this.adverse ? L(`Ton adversaire a joué ${esc(sanFr(this.adverse))} (coup de Stockfish). `, `Your opponent played ${esc(sanFr(this.adverse))} (Stockfish’s move). `) : '';
    this.status(`${intro}${L('À toi : quel coup joues-tu, avec ce plan en tête ?', 'Your move: what do you play, with this plan in mind?')}`, 'player');
    // Évaluation de la position de départ, calculée pendant que je réfléchis.
    const jeton = this.jeton;
    this.evalAvant = this.analyser(this.fenDepart).then((r) => (jeton === this.jeton ? r : null));
  }

  async onMove(mv) {
    if (this.fini || !this.alive) return;
    const fenAvant = this.chess.fen();
    let coup;
    try { coup = this.chess.move({ from: mv.from, to: mv.to, promotion: mv.promotion }); } catch { this.dessiner(true); return; }
    this.fini = true;
    const jeton = this.jeton;
    this.dessiner(false);
    this.status(`<span class="spinner"></span> ${L('Stockfish juge ton coup…', 'Stockfish is judging your move…')}`, 'opponent');
    const r0 = await this.evalAvant;
    const r1 = this.chess.isGameOver() ? null : await this.analyser(this.chess.fen());
    if (!this.alive || jeton !== this.jeton) return;
    const avant = whitePovScore(r0?.info?.score, fenAvant.split(' ')[1]);
    const apres = r1 ? whitePovScore(r1.info?.score, this.chess.turn()) : null;
    const v = avant && apres ? expliquerCoup({ fenAvant, uci: coup.lan, avant, apres, meilleur: r0.bestmove, reponse: r1.bestmove }) : null;
    if (!v) {
      this.chess.undo();
      this.fini = false;
      this.dessiner(true);
      this.status(L('Stockfish n’a pas répondu : rejoue ton coup dans un instant.', 'Stockfish did not respond: play your move again in a moment.'), 'err');
      return;
    }
    try { localStorage.setItem(KEY, JSON.stringify(noterMilieu(chargerMilieu(), this.e.id, v.id))); } catch { /* stockage plein */ }
    const bon = v.id === 'meilleur' || v.id === 'bon';
    if (r0?.bestmove && !bon) this.board.setArrows([{ from: r0.bestmove.slice(0, 2), to: r0.bestmove.slice(2, 4), kind: 'best' }]);
    this.status(`<strong>${esc(sanFr(coup.san))}</strong> : ${esc(v.label)}`, bon ? 'ok' : 'err');
    const suite = suiteMoteur(this.e, !!this.adverse);
    this.$('[data-milieu-verdict]').innerHTML = `
      ${v.pourquoi ? `<p>${esc(v.pourquoi)}</p>` : ''}
      ${v.mieux ? `<p>${L('Stockfish préférait', 'Stockfish preferred')} <strong>${esc(v.mieux)}</strong>${L(' (flèche verte).', ' (green arrow).')}</p>` : ''}
      ${suite.length ? `<p>${L('La suite de Stockfish depuis la position :', 'Stockfish’s continuation from the position:')} <span class="mono">${esc(texteSuite(this.fenDepart, suite))}</span></p>
        <p class="muted tiny">${L('Suite calculée par le moteur, pas de la théorie publiée.', 'Line calculated by the engine, not published theory.')}</p>` : ''}
      <div class="actions">
        <button type="button" class="primary" data-milieu-jouer>${L('Jouer la suite contre l’ordinateur', 'Play on against the computer')}</button>
        <button type="button" data-milieu-rejouer>${L('Rejouer cette position', 'Replay this position')}</button>
      </div>`;
    this.$('[data-milieu-jouer]').addEventListener('click', () => { this.alive = false; this.onJouer?.(this.e); });
    this.$('[data-milieu-rejouer]').addEventListener('click', () => this.demarrer());
  }

  finir() {
    this.alive = false;
    this.onDone?.();
  }

  destroy() { this.alive = false; }
}
