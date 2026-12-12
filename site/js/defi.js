// Page « Défi » (#/defi/<fiche>/<p|g>) : un piège partagé par lien. Position juste après l'erreur, à toi
// de trouver le coup qui la punit (ligne vérifiée par Stockfish). Indice au 1er essai raté, solution au 2e.
// Ouverte même à la première visite (aucun choix d'ouvertures demandé).
import { localiserData } from './donnees-langue.js';
import { REPERTOIRES, aChoisi, choisis } from './mon-repertoire.js';
import { canOpenFiche } from './pro.js';
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { sanFr } from './analysis.js';
import { lireLien, defiDe, verdict, numerote } from './defi-core.js';
import { partager, lienDuDefi, texteDuDefi, afficherResultat } from './partage.js';
import { langue } from './i18n.js';
import { chargerRepertoire } from './repertoire-data.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOM = { p: L('ton pion', 'pawn'), n: L('ton Cavalier', 'knight'), b: L('ton Fou', 'bishop'), r: L('ta Tour', 'rook'), q: L('ta Dame', 'queen'), k: L('ton Roi', 'king') };
const fmt = (s) => (langue() === 'en' ? s : sanFr(s));

export class DefiPage {
  constructor({ el, onVoirFiche }) {
    this.el = el;
    this.onVoirFiche = onVoirFiche;
    this.data = null;
  }

  async show() {
    const l = lireLien(location.hash);
    if (!this.data) {
      this.el.innerHTML = `<div class="defi"><p class="state small"><span class="spinner"></span> ${L('Chargement du défi…', 'Loading the challenge…')}</p></div>`;
      try { this.data = localiserData(await chargerRepertoire()); } catch { this.data = { entries: [] }; }
    }
    const e = l && this.data.entries.find((x) => x.id === l.id);
    this.d = e ? defiDe(e, l.genre) : null;
    this.e = e;
    this.render();
  }

  render() {
    const d = this.d;
    if (!d) {
      this.el.innerHTML = `<div class="defi"><section class="card"><h2>🎯 ${L('Défi introuvable', 'Challenge not found')}</h2>
        <p class="small">${L('Ce lien ne correspond à aucun piège (il est peut-être incomplet).', 'This link does not match any trap (it may be incomplete).')}</p>
        <p><a class="pro-cta acc-mini" href="#/maison">${L('Découvrir BlitzRefute →', 'Discover BlitzRefute →')}</a></p></section></div>`;
      return;
    }
    const rep = REPERTOIRES[d.rep];
    const camp = d.trait === 'w' ? L('les Blancs', 'White') : L('les Noirs', 'Black');
    this.el.innerHTML = `<div class="defi">
      <section class="card">
        <h2>🎯 ${/\/jour$/.test(location.hash) ? L('Problème du jour', 'Today’s puzzle') : /\/suite$/.test(location.hash) ? L('Problème', 'Puzzle') : L('Défi BlitzRefute', 'BlitzRefute challenge')}</h2>
        <p class="small muted">${esc(rep?.titre || '')} · ${esc(this.e.famille)}</p>
        <p>${L(`Le coup <strong>${esc(numerote(d.erreur.san, d.erreur.ply, fmt))} ?</strong> est une erreur connue. Tu as ${camp} : <strong>trouve le coup qui la punit.</strong>`, `The move <strong>${esc(numerote(d.erreur.san, d.erreur.ply, fmt))}?</strong> is a known mistake. You have ${camp}: <strong>find the move that punishes it.</strong>`)}</p>
        <div class="acc-defi-grid">
          <div class="board-wrap" data-defi-board></div>
          <div class="small" data-defi-msg aria-live="polite">${L('Joue ton coup sur l’échiquier.', 'Play your move on the board.')}</div>
        </div>
        <div class="actions"><button type="button" data-defi-partager>🔗 ${L('Partager ce défi', 'Share this challenge')}</button></div>
        <p class="small" data-defi-partage role="status"></p>
      </section>
    </div>`;
    this.el.querySelector('[data-defi-partager]').addEventListener('click', async () => {
      const url = lienDuDefi(d.id, d.genre);
      afficherResultat(this.el.querySelector('[data-defi-partage]'), await partager({ titre: 'BlitzRefute', texte: texteDuDefi(rep?.titre || ''), url }), url);
    });
    this.monter();
  }

  monter() {
    const d = this.d;
    const c = new Chess(d.fen);
    const msg = this.el.querySelector('[data-defi-msg]');
    let essais = 0;
    const dernier = () => { const h = new Chess(); for (const m of this.e[d.genre === 'p' ? 'punition' : 'piege'].san.slice(0, d.erreur.ply + 1)) h.move(m); return h.history({ verbose: true }).at(-1); };
    const board = new Board(this.el.querySelector('[data-defi-board]'), {
      onMove: ({ from, to, promotion }) => {
        let mv;
        try { mv = new Chess(c.fen()).move({ from, to, promotion }); } catch { return; }
        if (verdict(d, mv.lan) === 'ok') {
          c.move(mv.san);
          board.setPosition(c, { lastMove: mv, interactive: false });
          board.showBubble(L('Bien joué !', 'Well played!'), 'ok');
          msg.innerHTML = this.reussiHtml(mv.san);
          msg.querySelector('[data-defi-fiche]')?.addEventListener('click', () => this.onVoirFiche?.(d.id));
          return;
        }
        essais++;
        board.flashError(to, L('Pas tout à fait…', 'Not quite…'));
        msg.innerHTML = essais === 1
          ? L(`Indice : c’est ${NOM[d.attendu.piece]} ${d.attendu.from} qui joue.`, `Hint: it’s your ${d.attendu.from} ${NOM[d.attendu.piece]} that moves.`)
          : L(`Solution : <strong>${esc(numerote(d.attendu.san, d.erreur.ply + 1, fmt))}</strong>. Rejoue-le sur l’échiquier !`, `Solution: <strong>${esc(numerote(d.attendu.san, d.erreur.ply + 1, fmt))}</strong>. Play it on the board!`);
        board.setPosition(c, { lastMove: dernier(), interactive: true });
      },
    });
    board.setOrientation(d.trait);
    board.setPosition(c, { lastMove: dernier(), interactive: true });
  }

  // Défi suivant : une autre punition vérifiée, dans mes ouvertures (fiches ouvertes d'abord), au hasard.
  suivant() {
    const mes = aChoisi() ? choisis() : null;
    const ok = this.data.entries.filter((e) => e.id !== this.d.id && defiDe(e, 'p') && (!mes || mes.includes(e.rep)));
    const libres = ok.filter((e) => canOpenFiche(e.id));
    const liste = libres.length ? libres : ok;
    return liste.length ? `#/defi/${liste[Math.floor(Math.random() * liste.length)].id}/p/suite` : null;
  }

  reussiHtml(san) {
    const d = this.d;
    const suite = d.suite.map((m, i) => numerote(m, d.erreur.ply + 1 + i, fmt)).join(' ');
    const suiv = this.suivant();
    const cta = aChoisi()
      ? `<button type="button" class="link-btn" data-defi-fiche>${L('Voir la fiche →', 'Open the line →')}</button>`
      : `<a class="pro-cta acc-mini" href="#/maison">${L('Découvrir BlitzRefute (gratuit) →', 'Discover BlitzRefute (free) →')}</a>`;
    return `<p><strong>✔ ${L(`Bravo : ${esc(fmt(san))} !`, `Well done: ${esc(fmt(san))}!`)}</strong> ${esc(d.texte)}</p>
      <p class="tiny muted">${L('Suite vérifiée par Stockfish (profondeur 18) :', 'Continuation checked by Stockfish (depth 18):')} ${esc(suite)}</p>
      <div class="actions defi-suite">${suiv ? `<a class="btn-like primary" href="${suiv}" data-defi-suivant>${L('Problème suivant', 'Next puzzle')}</a>` : ''}${aChoisi() ? `<a class="btn-like" href="#/maison" data-defi-accueil>${L('Retour à l’Accueil', 'Back to Home')}</a>` : ''}</div>
      <p>${cta}</p>`;
  }
}
