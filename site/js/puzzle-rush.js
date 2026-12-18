// Puzzle Rush : écran de jeu et écran de fin (logique : puzzle-rush-core.js).
// Un mauvais coup = une croix, la bonne flèche s'affiche un instant, puis problème suivant ; 3 croix ou chrono à 0 = fin.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { sons } from './sons.js';
import { verdict } from './puzzles-core.js';
import { noter as noterSuivi } from './progres-core.js';
import { gagner, GAINS } from './succes-core.js';
import { MODES, ERREURS, choisir, enregistrer, lire, derniers, chrono, courbeHtml } from './puzzle-rush-core.js';
import { langue } from './i18n.js';
import { lire as lireRevanche, ecrire as ecrireRevanche, noterRate, entreeDe } from './revanche-core.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toObj = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

let _banque = null;
export const chargerBanqueRush = () => (_banque ??= fetch('./data/problemes-rush.json')
  .then((r) => (r.ok ? r.json() : null)).then((j) => (Array.isArray(j?.problemes) ? j.problemes : []))
  .catch(() => { _banque = null; return []; }));

export const nomMode = (m) => L(MODES[m]?.fr, MODES[m]?.en);

export class PuzzleRushRunner {
  constructor({ el, mode, onQuitter, onRejouer }) {
    Object.assign(this, { el, mode, onQuitter, onRejouer });
    this.alive = true;
    this.i = 0;
    this.score = 0;
    this.erreurs = 0;
    this.suite = [];
    this.vus = new Set();
    this.maxReussi = null;
    this.layout();
    this.demarrer();
  }

  $(s) { return this.el.querySelector(s); }
  later(fn, ms) { setTimeout(() => { if (this.alive) fn(); }, ms); }

  layout() {
    const sec = MODES[this.mode].secondes;
    this.el.innerHTML = `<div class="prush" data-prush data-prush-mode="${this.mode}">
      <div class="prush-haut">
        <div class="prush-barre"><span class="prush-score" data-prush-score>0</span><span class="prush-temps" data-prush-temps>${sec ? chrono(sec * 1000) : esc(nomMode('survie'))}</span></div>
        <div class="prush-croix" data-prush-croix>${Array.from({ length: ERREURS }, () => '<span>✕</span>').join('')}</div>
      </div>
      <div class="prush-feuille">
        <p class="prush-trait" data-prush-trait>${L('Chargement…', 'Loading…')}</p>
        <div class="board-wrap" data-board></div>
        <div class="prush-suite" data-prush-suite></div>
        <div class="actions"><button type="button" data-prush-stop>${L('Arrêter', 'Stop')}</button></div>
      </div>
    </div>`;
    this.board = new Board(this.$('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => this.onMove(mv) });
    this.$('[data-prush-stop]').addEventListener('click', () => this.fin('stop'));
  }

  async demarrer() {
    this.banque = await chargerBanqueRush();
    if (!this.alive) return;
    if (!this.banque.length) {
      this.$('[data-prush-trait]').textContent = L('Problèmes indisponibles pour le moment : vérifie ta connexion, puis réessaie.', 'Puzzles unavailable for now: check your connection, then try again.');
      return;
    }
    const sec = MODES[this.mode].secondes;
    if (sec) {
      this.finA = performance.now() + sec * 1000;
      this.timer = setInterval(() => {
        if (!this.alive) { clearInterval(this.timer); return; }
        const reste = this.finA - performance.now();
        const t = this.$('[data-prush-temps]');
        if (t) { t.textContent = chrono(reste); t.classList.toggle('bas', reste < 20000); }
        if (reste <= 0) this.fin('temps');
      }, 200);
    }
    this.suivant();
  }

  suivant() {
    if (!this.alive) return;
    const p = choisir(this.banque, this.i, this.vus);
    if (!p) { this.fin('vide'); return; }
    this.vus.add(p.id);
    this.p = p;
    this.cur = { k: 0, fini: false, pret: false };
    this.chess = new Chess(p.fenAvant);
    const camp = new Chess(p.fen).turn();
    this.board.setArrows([]);
    this.board.hideBubble?.();
    this.board.setOrientation(camp);
    this.board.setPosition(this.chess, {});
    this.$('[data-prush-trait]').innerHTML = `<i class="prush-pion ${camp === 'w' ? 'blanc' : 'noir'}"></i>${camp === 'w' ? L('Aux Blancs de jouer', 'White to move') : L('Aux Noirs de jouer', 'Black to move')}`;
    const c = this.cur;
    this.later(() => {
      if (c !== this.cur) return;
      this.chess.move(p.dernier);
      c.pret = true;
      this.dessiner(true);
    }, 450);
  }

  dessiner(interactive) {
    const last = this.chess.history({ verbose: true }).at(-1) || null;
    this.board.setPosition(this.chess, { lastMove: last, interactive });
  }

  onMove(mv) {
    const c = this.cur;
    if (!this.alive || !c || c.fini || !c.pret) return;
    const uci = `${mv.from}${mv.to}${mv.promotion || ''}`;
    const v = verdict(this.chess.fen(), uci, this.p.solution, c.k);
    if (v === 'ko') { this.rate(mv); return; }
    this.chess.move(toObj(uci));
    c.k++;
    if (v === 'mat' || c.k >= this.p.solution.length) {
      c.fini = true;
      this.dessiner(false);
      this.score++;
      this.maxReussi = Math.max(this.maxReussi || 0, this.p.rating || 0) || null;
      this.marquer(true);
      sons.reussite();
      this.i++;
      this.later(() => this.suivant(), 350);
      return;
    }
    this.dessiner(false);
    this.later(() => {
      if (c !== this.cur) return;
      this.chess.move(toObj(this.p.solution[c.k]));
      c.k++;
      this.dessiner(true);
    }, 300);
  }

  // Mauvais coup : une croix, la bonne flèche un instant, puis le problème suivant (ou la fin à 3 croix).
  rate(mv) {
    const c = this.cur;
    c.fini = true;
    this.erreurs++;
    this.marquer(false);
    { const e = entreeDe(this.p); if (e) ecrireRevanche(noterRate(lireRevanche(), e)); } // gardé pour « Ta revanche »
    this.dessiner(false);
    this.board.flashError(mv.to); // son d'erreur joué par l'échiquier
    const bon = this.p.solution[c.k];
    if (bon) this.board.setArrows([{ from: bon.slice(0, 2), to: bon.slice(2, 4), kind: 'best' }]);
    this.$('[data-prush-croix]').querySelectorAll('span').forEach((s, n) => s.classList.toggle('x', n < this.erreurs));
    this.i++;
    if (this.erreurs >= ERREURS) { this.later(() => this.fin('erreurs'), 900); return; }
    this.later(() => this.suivant(), 900);
  }

  marquer(ok) {
    this.suite.push(ok);
    noterSuivi('pb');
    this.$('[data-prush-score]').textContent = String(this.score);
    this.$('[data-prush-suite]').insertAdjacentHTML('beforeend', `<span class="${ok ? 'ok' : 'ko'}">${ok ? '✓' : '✕'}</span>`);
  }

  fin(raison) {
    if (!this.alive) return;
    this.alive = false;
    clearInterval(this.timer);
    // Arrêtée avant le moindre problème joué : rien n'est compté (ni partie, ni courbe).
    if (this.score > 0) gagner(this.score * GAINS.rush); // points du rang : 2 par problème réussi
    const r = this.suite.length ? enregistrer(this.mode, this.score, { max: this.maxReussi }) : { record: false, best: lire().best[this.mode], avant: 0 };
    if (r.record) sons.fin();
    const titre = { temps: L('Temps écoulé !', 'Time’s up!'), erreurs: L(`${ERREURS} erreurs, c’est fini`, `${ERREURS} mistakes, it’s over`), vide: L('Tu as fait tous les problèmes !', 'You did every puzzle!') }[raison] || L('Partie arrêtée', 'Run stopped');
    const d = lire();
    this.el.innerHTML = `<div class="prush prush-fin" data-prush-fin>
      <div class="prush-haut"><h2>${titre}</h2><p>${L('Puzzle Rush', 'Puzzle Rush')} · ${esc(nomMode(this.mode))}</p></div>
      <div class="prush-feuille">
        <div class="prush-gros"><div class="n" data-prush-final>${this.score}</div>
          <div class="t">${r.record ? L('Nouveau record !', 'New best!') : L(`Record : ${r.best}`, `Best: ${r.best}`)}</div>
          ${r.record && r.avant ? `<span class="chip">${L(`Avant : ${r.avant}`, `Before: ${r.avant}`)}</span>` : ''}</div>
        <div class="card prush-carte"><h3>${L(`Tes derniers Puzzle Rush (${esc(nomMode(this.mode))})`, `Your latest Puzzle Rush runs (${esc(nomMode(this.mode))})`)}</h3>${courbeHtml(derniers(d, this.mode))}</div>
        ${this.maxReussi ? `<p class="small prush-max">${L('Problème le plus dur réussi :', 'Hardest puzzle solved:')} <b>≈ ${this.maxReussi}</b> <span class="muted">${L('(difficulté Lichess)', '(Lichess difficulty)')}</span></p>` : ''}
        <div class="prush-boutons"><button type="button" class="primary" data-prush-rejouer>${L('Rejouer', 'Play again')}</button>
        <button type="button" data-prush-modes>${L('Changer de mode', 'Change mode')}</button></div>
        <p class="tiny muted">${L('Problèmes de la base Lichess (licence CC0).', 'Puzzles from the Lichess database (CC0 licence).')}</p>
      </div>
    </div>`;
    this.$('[data-prush-rejouer]').addEventListener('click', () => this.onRejouer?.(this.mode));
    this.$('[data-prush-modes]').addEventListener('click', () => this.onQuitter?.());
    window.scrollTo(0, 0);
  }

  destroy() { this.alive = false; clearInterval(this.timer); }
}
