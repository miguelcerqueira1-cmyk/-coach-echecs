// « Avant le drapeau » : écran de jeu et écran de fin (logique : drapeau-core.js ; contrôle des coups : finales-core.js).
// Ma pendule ne tourne que pendant mon tour ; Stockfish se défend au mieux et son temps ne compte pas.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { sons } from './sons.js';
import { profHtml } from './prof.js';
import { gagner, GAINS } from './succes-core.js';
import { cpPour, apresMonCoup, apresSonCoup } from './finales-core.js';
import { PAR_SERIE, lire, ecrire, finSerie, pendule, positions } from './drapeau-core.js';
import FINALES from '../data/finales.js';
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MOVETIME = 300;

let _gagnantes = null;
const chargerGagnantes = () => (_gagnantes ??= fetch('./data/drapeau.json')
  .then((r) => (r.ok ? r.json() : null)).then((j) => (Array.isArray(j?.positions) ? j.positions : []))
  .catch(() => { _gagnantes = null; return []; }));

export const nomCategorie = (c) => ({ mats: L('Mats de base', 'Basic mates'), gagnantes: L('Positions très gagnantes', 'Winning positions'), pions: L('Finales de pions', 'Pawn endings') }[c]);
export const sousCategorie = (c) => ({ mats: L('Dame, tour, deux tours, deux fous contre roi seul', 'Queen, rook, two rooks, two bishops against a lone king'), gagnantes: L('Gros avantage : mate vite', 'Big advantage: mate fast'), pions: L('Va à dame à temps', 'Promote in time') }[c]);

// Réserve de positions d'une catégorie (les positions gagnantes se chargent depuis data/drapeau.json).
export async function reserve(cat) {
  return positions(cat, { finales: FINALES, gagnantes: cat === 'gagnantes' ? await chargerGagnantes() : [] });
}

export class DrapeauRunner {
  constructor({ el, engine, cat, temps, liste, onRejouer, onQuitter }) {
    Object.assign(this, { el, engine, cat, temps, liste, onRejouer, onQuitter });
    this.alive = true;
    this.i = -1;
    this.resultats = [];
    this.layout();
    this.suivante();
  }

  $(s) { return this.el.querySelector(s); }
  later(fn, ms) { setTimeout(() => { if (this.alive) fn(); }, ms); }

  layout() {
    this.el.innerHTML = `<div class="prush drapeau" data-drapeau data-drapeau-cat="${this.cat}">
      <div class="prush-haut">
        <div class="prush-barre"><span class="dr-points" data-dr-points>${Array.from({ length: this.liste.length }, () => '<span></span>').join('')}</span><span class="prush-temps" data-dr-pendule>${pendule(this.temps * 1000)}</span></div>
        <div class="dr-jauge" aria-hidden="true"><b data-dr-jauge></b></div>
      </div>
      <div class="prush-feuille">
        <p class="prush-trait" data-dr-trait></p>
        <div class="board-wrap" data-board></div>
        <div class="dr-prof" data-dr-prof></div>
        <div class="actions"><button type="button" data-dr-stop>${L('Arrêter', 'Stop')}</button></div>
      </div>
    </div>`;
    this.board = new Board(this.$('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => this.onMove(mv) });
    this.$('[data-dr-stop]').addEventListener('click', () => this.fin());
  }

  but(p) {
    const roi = p.camp === 'w' ? L('le roi noir', 'the black king') : L('le roi blanc', 'the white king');
    return p.but === 'promotion' ? L('Va à dame en gardant le gain', 'Promote while keeping the win') : L(`Mate ${roi}`, `Checkmate ${roi}`);
  }

  conseil(p) {
    if (p.mat) return L(`Stockfish voit un mat en ${p.mat}. Trouve-le avant le drapeau !`, `Stockfish sees mate in ${p.mat}. Find it before your flag falls!`);
    const a = langue() === 'en' ? p.en?.astuce : p.astuce;
    if (a) return a;
    return p.but === 'promotion'
      ? L('Ton roi devant ton pion, et compte bien les cases.', 'Your king in front of your pawn, and count the squares.')
      : L('Pousse son roi vers le bord, et attention au pat !', 'Drive its king to the edge, and watch out for stalemate!');
  }

  async pret() {
    for (let k = 0; k < 100 && this.alive; k++) {
      if (this.engine?.state === 'ready') return true;
      await new Promise((r) => setTimeout(r, 200));
    }
    return this.engine?.state === 'ready';
  }

  async suivante() {
    if (!this.alive) return;
    this.i++;
    if (this.i >= this.liste.length) { this.fin(); return; }
    const p = this.liste[this.i];
    this.p = p;
    this.chess = new Chess(p.fen);
    this.n = 0;
    this.fini = false;
    this.attente = true;
    this.reste = this.temps * 1000;
    this.board.setOrientation(p.camp);
    this.board.setArrows([]);
    this.dessiner(false);
    this.$('[data-dr-trait]').innerHTML = `<strong>${esc(this.but(p))}</strong> · ${L(`Position ${this.i + 1} / ${this.liste.length}`, `Position ${this.i + 1} / ${this.liste.length}`)}`;
    this.$('[data-dr-prof]').innerHTML = profHtml(`<p>${esc(this.conseil(p))}</p>`, 'concentre');
    this.afficherPendule();
    if (!(await this.pret())) {
      this.$('[data-dr-trait]').textContent = L('Stockfish n’est pas prêt : réessaie dans un instant.', 'Stockfish is not ready: try again in a moment.');
      return;
    }
    if (!this.alive) return;
    this.attente = false;
    this.dessiner(true);
    this.lancerPendule();
  }

  dessiner(interactive) {
    const last = this.chess.history({ verbose: true }).at(-1) || null;
    this.board.setPosition(this.chess, { lastMove: last, interactive });
  }

  // Pendule : ne tourne que pendant mon tour.
  lancerPendule() {
    this.t0 = performance.now();
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (!this.alive) { clearInterval(this.timer); return; }
      this.afficherPendule();
      if (this.t0 != null && this.restant() <= 0) this.drapeau();
    }, 100);
  }
  arreterPendule() {
    if (this.t0 != null) this.reste = Math.max(0, this.reste - (performance.now() - this.t0));
    this.t0 = null;
    clearInterval(this.timer);
    this.afficherPendule();
  }
  restant() { return this.t0 == null ? this.reste : this.reste - (performance.now() - this.t0); }
  afficherPendule() {
    const r = this.restant();
    const t = this.$('[data-dr-pendule]');
    if (t) { t.textContent = pendule(r); t.classList.toggle('bas', r < 10000); }
    const j = this.$('[data-dr-jauge]');
    if (j) j.style.width = `${Math.max(0, Math.min(100, (100 * r) / (this.temps * 1000)))}%`;
  }

  async analyser(fen, movetime = MOVETIME) {
    if (!this.engine || this.engine.state !== 'ready') return null;
    try {
      const r = await this.engine.analyze({ position: `position fen ${fen}`, movetime, token: { gameId: 'drapeau', branchId: this.p.id, revision: Date.now(), ply: this.n } });
      return r?.cancelled ? null : r;
    } catch { return null; }
  }

  async onMove(mv) {
    if (this.fini || this.attente || !this.alive) return;
    this.arreterPendule();
    if (this.reste <= 0) { this.drapeau(); return; }
    const i = this.i;
    let coup;
    try { coup = this.chess.move({ from: mv.from, to: mv.to, promotion: mv.promotion }); } catch { this.dessiner(true); this.lancerPendule(); return; }
    this.n++;
    this.attente = true;
    this.dessiner(false);
    const r = this.chess.isGameOver() ? null : await this.analyser(this.chess.fen());
    if (!this.alive || i !== this.i || this.fini) return;
    if (!this.chess.isGameOver() && (!r?.bestmove || r.bestmove === '(none)')) {
      this.chess.undo();
      this.n--;
      this.attente = false;
      this.dessiner(true);
      this.$('[data-dr-trait]').textContent = L('Stockfish n’a pas répondu : rejoue ton coup.', 'Stockfish did not respond: play your move again.');
      this.lancerPendule();
      return;
    }
    const cp = r ? cpPour(r.info?.score, this.chess.turn(), this.p.camp) : null;
    const v = apresMonCoup(this.p, this.chess, coup, this.n, cp);
    if (v.etat !== 'continue') { this.resultat(v.etat === 'reussi', v.raison); return; }
    const b = r.bestmove;
    this.chess.move({ from: b.slice(0, 2), to: b.slice(2, 4), promotion: b[4] });
    this.dessiner(true);
    const v2 = apresSonCoup(this.p, this.chess);
    if (v2.etat !== 'continue') { this.resultat(v2.etat === 'reussi', v2.raison); return; }
    this.attente = false;
    this.lancerPendule();
  }

  // Drapeau tombé : Stockfish dit ce qu'il restait (mat en N) si c'est encore gagnant.
  async drapeau() {
    if (this.fini) return;
    this.reste = 0;
    this.t0 = null;
    clearInterval(this.timer);
    this.afficherPendule();
    this.fini = true;
    this.dessiner(false);
    const i = this.i;
    const r = this.chess.isGameOver() ? null : await this.analyser(this.chess.fen(), 600);
    if (!this.alive || i !== this.i) return;
    const sc = r?.info?.score;
    const mat = sc?.type === 'mate' && sc.value > 0 && this.chess.turn() === this.p.camp ? sc.value : null;
    this.resultat(false, mat ? L(`Drapeau tombé ! Il restait un mat en ${mat} (calculé par Stockfish).`, `Flag fell! There was still mate in ${mat} (calculated by Stockfish).`) : L('Drapeau tombé !', 'Flag fell!'), true);
  }

  resultat(ok, raison, dejaFini = false) {
    if (!dejaFini) { this.fini = true; this.arreterPendule(); }
    this.attente = true;
    this.dessiner(false);
    this.resultats.push({ id: this.p.id, ok, reste: ok ? this.reste : 0, raison });
    const pts = this.el.querySelectorAll('[data-dr-points] span');
    if (pts[this.i]) pts[this.i].className = ok ? 'ok' : 'ko';
    if (ok) { sons.reussite?.(); gagner(GAINS.finale); } else sons.erreur?.();
    this.$('[data-dr-prof]').innerHTML = profHtml(`<p>${ok ? `✔ ${esc(raison)} ${L(`Il te restait ${pendule(this.reste)}.`, `You had ${pendule(this.reste)} left.`)}` : `✘ ${esc(raison)}`}</p>`, ok ? 'bravo' : 'decu');
    this.later(() => this.suivante(), ok ? 1400 : 2600);
  }

  fin() {
    if (this.termine) return;
    this.termine = true;
    this.arreterPendule();
    this.fini = true;
    const res = finSerie(lire(), { cat: this.cat, temps: this.temps, resultats: this.resultats });
    ecrire(res.d);
    const total = this.resultats.reduce((s, r) => s + r.reste, 0);
    const rates = this.resultats.filter((r) => !r.ok);
    this.el.innerHTML = `<div class="dr-fin" data-dr-fin>
      <h2>${L(`Série finie : ${res.score} / ${this.liste.length}`, `Run over: ${res.score} / ${this.liste.length}`)}</h2>
      <div class="dr-points dr-points-fin">${this.liste.map((_, k) => `<span class="${this.resultats[k] ? (this.resultats[k].ok ? 'ok' : 'ko') : ''}">${this.resultats[k] ? (this.resultats[k].ok ? '✓' : '✕') : ''}</span>`).join('')}</div>
      <p class="small muted">${L('Temps restant en tout', 'Total time left')}</p>
      <p class="dr-total" data-dr-total>${pendule(total)}</p>
      ${rates.map((r) => `<p class="dr-rec">${L(`Position ${this.resultats.indexOf(r) + 1}`, `Position ${this.resultats.indexOf(r) + 1}`)} : ${esc(r.raison)} ${L('Elle revient au début de ta prochaine série.', 'It comes back at the start of your next run.')}</p>`).join('')}
      <p class="dr-rec" data-dr-record>${res.record && res.score ? L(`Nouveau record (${pendule(this.temps * 1000)}, ${nomCategorie(this.cat).toLowerCase()}) : <strong>${res.score} / ${PAR_SERIE}</strong>`, `New best (${pendule(this.temps * 1000)}, ${nomCategorie(this.cat).toLowerCase()}): <strong>${res.score} / ${PAR_SERIE}</strong>`) : L(`Record (${pendule(this.temps * 1000)}, ${nomCategorie(this.cat).toLowerCase()}) : <strong>${res.d.best[`${this.cat}-${this.temps}`]} / ${PAR_SERIE}</strong>`, `Best (${pendule(this.temps * 1000)}, ${nomCategorie(this.cat).toLowerCase()}): <strong>${res.d.best[`${this.cat}-${this.temps}`]} / ${PAR_SERIE}</strong>`)}</p>
      <div class="actions"><button type="button" class="primary" data-dr-rejouer>${L('Rejouer', 'Play again')}</button><button type="button" data-dr-retour>${L('Retour', 'Back')}</button></div>
    </div>`;
    this.$('[data-dr-rejouer]').addEventListener('click', () => { this.stop(); this.onRejouer?.(); });
    this.$('[data-dr-retour]').addEventListener('click', () => { this.stop(); this.onQuitter?.(); });
  }

  stop() { this.alive = false; clearInterval(this.timer); }
}

