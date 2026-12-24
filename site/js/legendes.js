// Page « Parties légendaires » (#/legendes, Apprendre → Nouveau ; maquette https://claude.ai/artifact/GiqUcH4uPTH4L9MQwDZwmq) :
// on rejoue une partie de championnat du monde avec le camp du gagnant et l'on devine, à chaque moment clé, le coup
// du champion parmi 3 (son coup + les 2 idées suivantes de Stockfish). Liste triée par époque, partie du jour, étoiles.
// Rien d'inventé : joueurs, dates et coups viennent des études Lichess (lien de la source affiché), les choix de
// Stockfish (scripts/legendes.mjs), la description du coup de chess.js.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { langue } from './i18n.js';
import { sanFr, describeMove } from './analysis.js';
import { avecMots } from './notation-core.js';
import { lire as lirePrefs, politique as politiquePrefs } from './prefs-core.js';
import * as G from './legendes-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const etoilesHtml = (n, max = 3) => `<span class="lg-etoiles" aria-label="${n} / ${max}">${'★'.repeat(n)}<span>${'★'.repeat(max - n)}</span></span>`;

export class LegendesPage {
  constructor({ el }) {
    this.el = el;
    this.epoque = 'toutes';
    this.tri = 'ancien';
    this.joueur = '';
  }

  mots() { try { return politiquePrefs(lirePrefs()).titresEnMots; } catch { return false; } }
  // Phrase de la question, variée d'un coup à l'autre (audit 24 déc. : la même 7 fois de suite).
  question(nom) {
    const n = esc(nom);
    const q = [
      [`${n} a trouvé un très bon coup. À toi : lequel ?`, `${n} found a very strong move. Your turn: which one?`],
      [`Moment clé : qu’a joué ${n} ?`, `Key moment: what did ${n} play?`],
      [`Ici, ${n} a vu le meilleur coup. Et toi ?`, `Here ${n} saw the best move. Can you?`],
      [`Mets-toi à la place de ${n} : quel coup ?`, `Put yourself in ${n}’s shoes: which move?`],
    ][this.i % 4];
    return L(q[0], q[1]);
  }

  coup(san) { return this.mots() ? avecMots(san) : sanFr(san); }

  async show() {
    try { this.data = await G.chargerLegendes(); } catch {
      this.el.innerHTML = `<div class="decouvrir"><p class="small">${L('Les parties n’ont pas pu être chargées. Réessaie avec une connexion.', 'The games could not be loaded. Try again with a connection.')}</p></div>`;
      return;
    }
    const id = decodeURIComponent((/^#\/legendes\/([^/?]+)/.exec(location.hash) || [])[1] || '');
    const p = id && this.data.parties.find((x) => x.id === id);
    if (p) this.jouer(p); else this.liste();
  }

  liste() {
    const etat = G.lire();
    const parties = this.data.parties;
    const faites = parties.filter((p) => etat.parties[p.id]).length;
    const jour = G.partieDuJour(parties);
    const ep = G.EPOQUES.find((e) => e.id === this.epoque) || G.EPOQUES[0];
    const liste = G.trier(parties.filter(ep.ok), this.tri, etat).filter((p) => !this.joueur || p.blancs === this.joueur || p.noirs === this.joueur);
    const carte = (p, cls = '') => {
      const e = etat.parties[p.id];
      return `<a class="lg-carte ${cls}" href="#/legendes/${encodeURIComponent(p.id)}" data-lg-partie="${esc(p.id)}">
        <span class="lg-annee">${p.annee}</span>
        <span class="lg-noms"><b>${esc(p.blancs)}</b> – <b>${esc(p.noirs)}</b></span>
        <span class="lg-info small muted">${esc(G.evenementFr(p, langue() === 'en'))}</span>
        <span class="lg-info small muted">${L(`${p.moments.length} coups à deviner · difficulté`, `${p.moments.length} moves to guess · difficulty`)} ${etoilesHtml(G.difficulte(p))}</span>
        ${e ? `<span class="lg-fait">${etoilesHtml(e.etoiles)}</span>` : ''}
      </a>`;
    };
    this.el.innerHTML = `<div class="decouvrir legendes" data-legendes>
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-lg-retour>‹ ${L('Apprendre', 'Learn')}</button>
        <h1>${L('Parties légendaires', 'Legendary games')}</h1>
        <p>${L('Joue avec le grand joueur qui a gagné et devine ses meilleurs coups.', 'Play as the great player who won and guess their best moves.')}</p>
      </header>
      <div class="dec-feuille lg-feuille">
        <p class="lg-progres"><b>${faites}</b> ${L(`sur ${parties.length} parties jouées`, `of ${parties.length} games played`)}</p>
        ${jour ? `<h2>${L('La partie du jour', 'Game of the day')}</h2>${carte(jour, 'lg-jour')}` : ''}
        <h2>${L('Toutes les parties', 'All games')}</h2>
        <div class="lg-filtres" role="group" aria-label="${L('Époque', 'Era')}">${G.EPOQUES.map((e) => `<button type="button" data-lg-epoque="${e.id}" aria-pressed="${e.id === ep.id}">${L(e.fr, e.en)}</button>`).join('')}</div>
        <div class="lg-menus">
          <label>${L('Trier', 'Sort')}<select data-lg-tri>${G.TRIS.map((t) => `<option value="${t.id}" ${t.id === this.tri ? 'selected' : ''}>${L(t.fr, t.en)}</option>`).join('')}</select></label>
          <label>${L('Joueur', 'Player')}<select data-lg-joueur><option value="">${L('Tous les joueurs', 'All players')}</option>${G.joueurs(parties).map((j) => `<option ${j === this.joueur ? 'selected' : ''}>${esc(j)}</option>`).join('')}</select></label>
        </div>
        <div class="lg-liste">${liste.length ? liste.map((p) => carte(p)).join('') : `<p class="small muted">${L('Aucune partie avec ce choix.', 'No game with this choice.')}</p>`}</div>
        <p class="muted tiny">${L('Parties de grands matchs, la plupart pour le titre de champion du monde, tirées des études publiques de Lichess. Les coups à deviner et les autres choix sont calculés par Stockfish.', 'Games from great matches, most of them for the World Championship title, from Lichess public studies. The moves to guess and the other choices are calculated by Stockfish.')}</p>
      </div>
    </div>`;
    this.el.querySelector('[data-lg-retour]').addEventListener('click', () => { location.hash = '#/repertoire'; });
    this.el.querySelector('[data-lg-tri]').addEventListener('change', (ev) => { this.tri = ev.target.value; this.liste(); });
    this.el.querySelector('[data-lg-joueur]').addEventListener('change', (ev) => { this.joueur = ev.target.value; this.liste(); });
    this.el.querySelectorAll('[data-lg-epoque]').forEach((b) => b.addEventListener('click', () => { this.epoque = b.dataset.lgEpoque; this.liste(); }));
  }

  jouer(p) {
    this.p = p;
    this.i = 0;
    this.bons = 0;
    this.rates = [];
    this.reponse = null;
    this.el.innerHTML = `<div class="decouvrir legendes" data-legendes>
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-lg-liste>‹ ${L('Les parties', 'All games')}</button>
        <p class="small lg-ou">${esc(G.evenementFr(p, langue() === 'en'))}</p>
        <h1>${esc(p.blancs)} – ${esc(p.noirs)}</h1>
        <p>${L(`Tu joues avec ${esc(G.champion(p))} (${G.campGagnant(p) === 'w' ? 'les Blancs' : 'les Noirs'}).`, `You play as ${esc(G.champion(p))} (${G.campGagnant(p) === 'w' ? 'White' : 'Black'}).`)}</p>
      </header>
      <div class="board-wrap dec-board" data-lg-board></div>
      <div class="dec-feuille lg-feuille" data-lg-zone aria-live="polite"></div>
    </div>`;
    this.board = new Board(this.el.querySelector('[data-lg-board]'), { piecesUrl: './pieces/' });
    this.board.setOrientation(G.campGagnant(p));
    this.el.querySelector('[data-lg-liste]').addEventListener('click', () => { location.hash = '#/legendes'; });
    this.moment();
  }

  // Position juste avant le coup à deviner, dernier coup de l'adversaire en couleur.
  poser(ply, montrerCoup = false) {
    const c = new Chess();
    let last = null;
    for (let k = 0; k < ply + (montrerCoup ? 1 : 0); k++) last = c.move(this.p.coups[k]);
    this.board.setPosition(c, { lastMove: last, interactive: false });
    return c;
  }

  moment() {
    const p = this.p;
    const m = p.moments[this.i];
    const zone = this.el.querySelector('[data-lg-zone]');
    if (!m) { this.bilan(); return; }
    this.poser(m.ply);
    this.board.setArrows([]);
    const ch = G.choix(m);
    zone.innerHTML = `<p class="lg-etape small muted">${L(`Coup à deviner ${this.i + 1} sur ${p.moments.length}`, `Move to guess ${this.i + 1} of ${p.moments.length}`)}</p>
      <p class="lg-q"><b>${L(`Coup ${G.numeroCoup(m.ply)}`, `Move ${G.numeroCoup(m.ply)}`)}</b> ${this.question(G.champion(p))}</p>
      <div class="lg-choix">${ch.map((s) => `<button type="button" class="lg-coup" data-lg-coup="${esc(s)}">${esc(this.coup(s))}</button>`).join('')}</div>
      <div data-lg-retour-coup></div>`;
    zone.querySelectorAll('[data-lg-coup]').forEach((b) => b.addEventListener('click', () => this.repondre(b.dataset.lgCoup)));
  }

  repondre(san) {
    const p = this.p;
    const m = p.moments[this.i];
    if (this.reponse != null) return;
    this.reponse = san;
    const ok = san === m.san;
    if (ok) this.bons++; else this.rates.push(m);
    const zone = this.el.querySelector('[data-lg-zone]');
    zone.querySelectorAll('[data-lg-coup]').forEach((b) => {
      b.disabled = true;
      if (b.dataset.lgCoup === m.san) b.classList.add('ok');
      else if (b.dataset.lgCoup === san) b.classList.add('ko');
    });
    const c = new Chess(G.fenAvant(p, m.ply));
    const mv = c.move(m.san);
    this.poser(m.ply, true);
    this.board.setArrows([{ from: mv.from, to: mv.to, kind: 'best' }]);
    const desc = describeMove(mv);
    const mat = m.mat ? L(' Ce coup mène au mat.', ' This move leads to checkmate.') : '';
    zone.querySelector('[data-lg-retour-coup]').innerHTML = `<div class="lg-retour ${ok ? 'ok' : 'ko'}">
      <p><b>${ok ? L(`Bravo, c’est ${esc(this.coup(m.san))} !`, `Well done, it’s ${esc(this.coup(m.san))}!`) : L(`${esc(G.champion(p))} a joué ${esc(this.coup(m.san))}.`, `${esc(G.champion(p))} played ${esc(this.coup(m.san))}.`)}</b>
      ${esc(desc)}.${mat} ${ok ? L('Stockfish le choisit aussi.', 'Stockfish picks it too.') : L(`D’après Stockfish, ${esc(this.coup(san))} était nettement moins fort.`, `According to Stockfish, ${esc(this.coup(san))} was clearly weaker.`)}</p>
      <button type="button" class="primary" data-lg-suite>${this.i + 1 < p.moments.length ? L('Coup suivant', 'Next move') : L('Voir mon résultat', 'See my result')}</button>
    </div>`;
    zone.querySelector('[data-lg-suite]').addEventListener('click', () => { this.i++; this.reponse = null; this.moment(); });
  }

  bilan() {
    const p = this.p;
    const total = p.moments.length;
    const etat = G.noter(G.lire(), p.id, this.bons, total);
    G.enregistrer(etat);
    const e = G.etoiles(this.bons, total);
    this.poser(p.coups.length - 1, true);
    this.board.setArrows([]);
    const zone = this.el.querySelector('[data-lg-zone]');
    const fin = p.resultat === '1-0' ? L('Les Blancs ont gagné.', 'White won.') : L('Les Noirs ont gagné.', 'Black won.');
    zone.innerHTML = `<div class="lg-bilan">
      <p class="lg-score">${etoilesHtml(e)}</p>
      <p><b>${L(`${this.bons} sur ${total} coups trouvés.`, `${this.bons} of ${total} moves found.`)}</b> ${fin}</p>
      ${this.rates.length ? `<div class="lg-rates"><p class="small"><b>${L('Les coups à revoir :', 'Moves to review:')}</b></p><ul>${this.rates.map((m) => `<li><button type="button" class="link-btn" data-lg-voir="${m.ply}">${esc(G.numeroCoup(m.ply))} ${esc(this.coup(m.san))}</button></li>`).join('')}</ul></div>` : ''}
      <div class="lg-actions">
        <button type="button" class="primary" data-lg-revoir>${L('Revoir la partie coup par coup', 'Replay the game move by move')}</button>
        <button type="button" data-lg-encore>${L('Rejouer cette partie', 'Play this game again')}</button>
        <a href="#/legendes" class="lg-lien">${L('Choisir une autre partie', 'Pick another game')}</a>
      </div>
      <p class="muted tiny">${L('Source :', 'Source:')} <a href="${esc(p.source)}" target="_blank" rel="noopener">${L('étude Lichess', 'Lichess study')}</a> · ${esc(G.lieuFr(p.lieu, langue() === 'en'))}</p>
    </div>`;
    zone.querySelector('[data-lg-encore]').addEventListener('click', () => this.jouer(p));
    zone.querySelector('[data-lg-revoir]').addEventListener('click', () => this.revoir(0));
    // Coup manqué : on revoit la partie à ce moment-là (audit 24 déc.).
    zone.querySelectorAll('[data-lg-voir]').forEach((b) => b.addEventListener('click', () => this.revoir(Number(b.dataset.lgVoir))));
  }

  revoir(ply) {
    const p = this.p;
    const n = p.coups.length;
    ply = Math.max(0, Math.min(n, ply));
    const c = new Chess();
    let last = null;
    for (let k = 0; k < ply; k++) last = c.move(p.coups[k]);
    this.board.setPosition(c, { lastMove: last, interactive: false });
    this.board.setArrows([]);
    const moment = p.moments.find((m) => m.ply === ply - 1);
    const zone = this.el.querySelector('[data-lg-zone]');
    zone.innerHTML = `<p class="lg-q">${last ? `<b>${G.numeroCoup(ply - 1)} ${esc(this.coup(last.san))}</b>${moment ? ` · ${L('un des coups à deviner', 'one of the moves to guess')}` : ''}` : L('Position de départ.', 'Starting position.')}</p>
      <div class="dec-nav">
        <button type="button" data-lg-nav="0" aria-label="${L('Début', 'Start')}">⏮</button>
        <button type="button" data-lg-nav="${ply - 1}" ${ply ? '' : 'disabled'}>◀ ${L('Avant', 'Back')}</button>
        <button type="button" data-lg-nav="${ply + 1}" ${ply < n ? '' : 'disabled'}>${L('Après', 'Next')} ▶</button>
      </div>
      <a href="#/legendes" class="lg-lien">${L('Choisir une autre partie', 'Pick another game')}</a>`;
    zone.querySelectorAll('[data-lg-nav]').forEach((b) => b.addEventListener('click', () => this.revoir(Number(b.dataset.lgNav))));
  }
}
