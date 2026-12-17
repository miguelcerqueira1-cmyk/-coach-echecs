// Page « Entraîne-toi seul/e » (#/seul, bouton de l'Accueil, maquette validée
// https://claude.ai/artifact/WgvM4t2eBR3SUNXfdLi2MQ, 2026-12-17) : on part de la position de départ et l'on joue
// soi-même les coups des deux camps. En haut, le nom de l'ouverture et de la variante (base ECO, dernier nom connu
// de la ligne) ; sous l'échiquier, les 3 meilleurs coups calculés par Stockfish pour le camp qui doit jouer, flèche
// verte sur le meilleur. Boutons juste sous l'échiquier : reprendre, changer de couleur (tourner l'échiquier), recommencer.
// Rien d'inventé : coups et ordre viennent du moteur, la description du coup de chess.js (describeMove).
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { langue } from './i18n.js';
import { sanFr, describeMove } from './analysis.js';
import { nomFr } from './lesson-core.js';
import { chargerOuvertures, numero } from './ouverture.js';
import { nomPosition } from './decouvrir-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N_COUPS = 3;
const MOVETIME = 900;

// « Italian Game: Giuoco Piano » → { famille, variante } (la variante est absente pour un nom sans « : »).
export function decouperNom(name) {
  if (!name) return null;
  const i = name.indexOf(': ');
  return i < 0 ? { famille: name, variante: '' } : { famille: name.slice(0, i), variante: name.slice(i + 2) };
}

// Dernier nom d'ouverture connu sur la ligne jouée (on garde le nom quand on sort de la base).
export function dernierNom(ouv, sans) {
  const c = new Chess();
  let nom = null;
  for (const s of sans) {
    try { c.move(s); } catch { break; }
    nom = nomPosition(ouv, c.fen()) || nom;
  }
  return nom;
}

let depuis = null;
window.addEventListener('hashchange', (e) => {
  if (/#\/seul/.test(location.hash) && !/#\/seul/.test(e.oldURL)) {
    const h = new URL(e.oldURL).hash;
    depuis = h && h !== '#' ? h : null;
  }
});

export class SeulPage {
  constructor({ el, engine }) {
    this.el = el;
    this.engine = engine;
    this.coups = [];
    this.orientation = 'w';
    this.jeton = 0;
    this.conseil = null; // { fen, lignes }
  }

  async show() {
    this.ouv = await chargerOuvertures();
    this.render();
  }

  partie() {
    const c = new Chess();
    for (const m of this.coups) c.move(m);
    return c;
  }

  render() {
    const c = this.partie();
    const fen = c.fen();
    const nom = dernierNom(this.ouv, this.coups);
    const parts = decouperNom(nom?.name);
    const trait = c.turn();
    const fin = c.isGameOver();
    const camp = trait === 'w' ? L('Blancs', 'White') : L('Noirs', 'Black');
    this.el.innerHTML = `<div class="decouvrir seul" data-seul>
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-seul-quitter>‹ ${L('Retour', 'Back')}</button>
        <h1>${L('Entraîne-toi seul/e', 'Practise on your own')}</h1>
        <p class="seul-ouv" data-seul-nom>${parts
    ? `<strong>${esc(nomFr(parts.famille))}</strong>${parts.variante ? `<span>${L('Variante :', 'Variation:')} ${esc(nomFr(parts.variante))}</span>` : ''}`
    : `<span>${L('Tu joues les Blancs et les Noirs. Le nom de l’ouverture apparaît ici dès le premier coup.', 'You play both White and Black. The opening name shows here from the first move.')}</span>`}</p>
      </header>
      <div class="board-wrap dec-board" data-seul-board></div>
      <div class="dec-feuille">
        <div class="dec-nav seul-nav">
          <button type="button" data-seul-reprendre ${this.coups.length ? '' : 'disabled'}>↶ ${L('Reprendre', 'Undo')}</button>
          <button type="button" data-seul-tourner>${L('Changer de couleur', 'Switch sides')}</button>
          <button type="button" data-seul-zero ${this.coups.length ? '' : 'disabled'}>${L('Recommencer', 'Start again')}</button>
        </div>
        <section class="seul-sf" data-seul-sf aria-live="polite">
          <p class="seul-sf-tete">${fin ? L('Partie terminée.', 'Game over.') : L(`Stockfish conseille aux <b>${camp}</b> (c’est à eux)`, `Stockfish suggests for <b>${camp}</b> (their move)`)}</p>
          <div data-seul-coups>${fin ? '' : `<p class="seul-calcul"><span class="spinner"></span> ${L('Stockfish calcule…', 'Stockfish is thinking…')}</p>`}</div>
        </section>
        <p class="muted tiny">${L('Coups calculés par Stockfish sur ton appareil ; noms officiels de la base des ouvertures (ECO).', 'Moves calculated by Stockfish on your device; official names from the opening database (ECO).')}</p>
      </div>
    </div>`;
    this.board = new Board(this.el.querySelector('[data-seul-board]'), {
      piecesUrl: './pieces/',
      onMove: ({ from, to, promotion }) => {
        const x = this.partie();
        let mv;
        try { mv = x.move({ from, to, promotion: promotion || 'q' }); } catch { mv = null; }
        if (!mv) { this.dessiner(); return; }
        this.coups.push(mv.san);
        this.render();
      },
    });
    this.board.setOrientation(this.orientation);
    this.dessiner();
    this.el.querySelector('[data-seul-quitter]').addEventListener('click', () => { location.hash = depuis || '#/maison'; });
    this.el.querySelector('[data-seul-reprendre]').addEventListener('click', () => { this.coups.pop(); this.render(); });
    this.el.querySelector('[data-seul-zero]').addEventListener('click', () => { this.coups = []; this.render(); });
    this.el.querySelector('[data-seul-tourner]').addEventListener('click', () => {
      this.orientation = this.orientation === 'w' ? 'b' : 'w';
      this.board.setOrientation(this.orientation);
      this.dessiner();
    });
    if (!fin) this.calculer(fen);
  }

  dessiner() {
    const c = this.partie();
    this.board.setPosition(c, { lastMove: c.history({ verbose: true }).at(-1) || null, interactive: !c.isGameOver() });
    const best = this.conseil?.fen === c.fen() ? this.conseil.lignes[0]?.uci : null;
    this.board.setArrows(best ? [{ from: best.slice(0, 2), to: best.slice(2, 4), kind: 'best' }] : []);
  }

  // 3 meilleurs coups (MultiPV) pour le camp au trait ; ignoré si la position a changé entre-temps.
  async calculer(fen) {
    const jeton = ++this.jeton;
    const box = () => this.el.querySelector('[data-seul-coups]');
    if (this.engine?.state !== 'ready') {
      if (this.engine?.state === 'error') { box().innerHTML = `<p class="small">${L('Stockfish n’a pas pu démarrer sur cet appareil.', 'Stockfish could not start on this device.')}</p>`; return; }
      setTimeout(() => { if (jeton === this.jeton && this.el.isConnected) this.calculer(fen); }, 700);
      return;
    }
    let r = null;
    try {
      r = await this.engine.analyze({ position: `position fen ${fen}`, movetime: MOVETIME, multipv: N_COUPS, token: { gameId: 'seul', branchId: 'seul', revision: jeton, ply: this.coups.length } });
    } catch { r = null; }
    if (jeton !== this.jeton || !this.el.isConnected || this.partie().fen() !== fen) return;
    if (!r || r.cancelled || !r.lines?.length) { box().innerHTML = `<p class="small">${L('Pas de calcul pour cette position. Rejoue un coup pour relancer.', 'No calculation for this position. Play a move to try again.')}</p>`; return; }
    const ply = this.coups.length;
    const lignes = r.lines.filter((l) => l?.pv?.length).slice(0, N_COUPS).map((l) => {
      const x = new Chess(fen);
      const u = l.pv[0];
      let mv = null;
      try { mv = x.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { mv = null; }
      return mv ? { uci: u, san: mv.san, desc: describeMove(mv) } : null;
    }).filter(Boolean);
    this.conseil = { fen, lignes };
    box().innerHTML = lignes.map((l, i) => `<button type="button" class="seul-coup" data-seul-coup="${esc(l.uci)}"><span class="seul-san">${esc(numero(ply + 1))}${esc(sanFr(l.san))}</span><span class="small muted">${esc(l.desc)}</span>${i === 0 ? `<span class="seul-best">${L('meilleur', 'best')}</span>` : ''}</button>`).join('');
    box().querySelectorAll('[data-seul-coup]').forEach((b) => b.addEventListener('click', () => {
      const l = lignes.find((x) => x.uci === b.dataset.seulCoup);
      if (l) { this.coups.push(l.san); this.render(); }
    }));
    this.dessiner();
  }
}
