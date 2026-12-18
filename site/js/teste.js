// « Teste ton ouverture » (maquette https://claude.ai/artifact/TN9QLGSpvYYC6n5tnhT6KZ) : l'adversaire joue les coups
// réels des joueurs de ton niveau (Opening Explorer Lichess, si disponible), sinon les coups de tes leçons, les plus
// joués d'abord. Tu joues ta théorie. Une erreur : on s'arrête, Miguel dit pourquoi (réponse calculée par Stockfish,
// rejouée par chess.js : ton-core.js), la flèche montre le bon coup, tu le joues et on continue.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { START_FEN } from './lines.js';
import { sanFr } from './analysis.js';
import { buildTree, key, weightedPick, cpFrom } from './training-core.js';
import { coupsFiches, coupsLichess, favoriser, pourcent, etoilesTeste } from './teste-core.js';
import { phrase, erreurExpliquee, messageSerie } from './ton-core.js';
import { profHtml, profExpression } from './prof.js';
import { REPERTOIRES } from './mon-repertoire.js';
import { couleurDe } from '../data/repertoires/meta.js';
import { sons, sonDuCoup } from './sons.js';
import { langue, pl } from './i18n.js';
import { boutonAjoutHtml, brancherAjouts } from './ajouts.js';
import { demain } from './ajouts-core.js';
import { gagner, GAINS } from './succes-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toObj = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' });
const LONGUEUR = 10; // coups à toi, au plus

export class TesteRunner {
  // fiche : leçon qui vient d'être faite (« Teste-la ») → son coup est le plus souvent choisi par l'adversaire.
  constructor({ el, data, rep, fiche = null, engine, client, getFilter, filterLabel, onQuitter }) {
    Object.assign(this, { el, data, rep, fiche, engine, client, getFilter, filterLabel, onQuitter });
    this.color = couleurDe(rep);
    this.freq = Object.fromEntries((data.entries || []).filter((e) => e.freq).map((e) => [e.id, e.freq.n]));
    this.tree = buildTree(data.entries, rep);
    this.n = 0;
    this.start();
  }

  get alive() { return this.el.isConnected && this.el.querySelector('[data-teste]') === this.racine; }

  start() {
    this.n++;
    this.s = { chess: new Chess(), path: [], ours: 0, bons: 0, total: 0, serie: 0, attente: null, fini: false, busy: false, id: this.n, ratees: new Map() };
    const titre = REPERTOIRES[this.rep]?.titre || this.rep;
    this.el.innerHTML = `<section class="teste" data-teste>
      <div class="teste-tete"><button type="button" class="small-btn" data-teste-quitter>${L('← Retour', '← Back')}</button>
        <h2>${L('Teste ton ouverture', 'Test your opening')}</h2><span class="teste-rep">${esc(titre)}</span></div>
      ${profHtml(`<p data-teste-msg></p>`)}
      <div class="board-wrap" data-board></div>
      <div class="teste-ligne"><p class="th-lab">${L('Tu tiens ta ligne', 'You’re holding your line')}</p>
        <p class="coups" data-teste-coups></p><p class="small muted" data-teste-score></p></div>
      <div class="teste-fin" data-teste-fin hidden></div>
    </section>`;
    this.racine = this.el.querySelector('[data-teste]');
    this.board = new Board(this.el.querySelector('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => this.onUserMove(mv) });
    this.board.setOrientation(this.color);
    this.el.querySelector('[data-teste-quitter]').addEventListener('click', () => this.onQuitter?.());
    window.scrollTo(0, 0);
    this.dire(this.color === 'b'
      ? L('L’adversaire commence. Joue les coups de tes leçons !', 'Your opponent starts. Play the moves from your lessons!')
      : L('À toi de commencer. Joue les coups de tes leçons !', 'You start. Play the moves from your lessons!'));
    this.render();
    if (this.color === 'b') setTimeout(() => this.opponentMove(this.s), 500);
  }

  $(sel) { return this.el.querySelector(sel); }
  ok(s) { return this.alive && this.s === s && !s.fini; }
  sanL(san) { return langue() === 'en' ? san : sanFr(san); }

  dire(html, e = 'content') {
    const m = this.$('[data-teste-msg]');
    if (m) m.innerHTML = html;
    profExpression(this.racine, e);
  }

  coupsTexte() {
    const h = this.s.chess.history();
    const t = h.map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}.${this.sanL(m)}` : this.sanL(m))).join(' ');
    return t;
  }

  render() {
    const s = this.s;
    const monTour = s.chess.turn() === this.color && !s.busy && !s.fini;
    const last = s.chess.history({ verbose: true }).at(-1) || null;
    this.board.setPosition(s.chess, { lastMove: last, interactive: monTour });
    this.board.setArrows(s.attente?.fleche ? [s.attente.fleche] : []);
    this.$('[data-teste-coups]').innerHTML = `${esc(this.coupsTexte())}${monTour ? ` <span class="teste-atoi">${L('à toi', 'your move')}</span>` : ''}`;
    this.$('[data-teste-score]').textContent = s.total
      ? L(`Trouvés du premier coup : ${s.bons} sur ${s.total} · coup ${s.ours} / ${LONGUEUR}`, `Found first time: ${s.bons} of ${s.total} · move ${s.ours} / ${LONGUEUR}`)
      : L(`Coup 0 / ${LONGUEUR}`, `Move 0 / ${LONGUEUR}`);
  }

  jouer(uci) {
    const mv = this.s.chess.move(toObj(uci));
    this.s.path.push(mv.lan);
    return mv;
  }

  // ---------- L'adversaire ----------

  async choisir(s) {
    const permis = coupsFiches(this.tree, s.path, (id) => this.freq[id]);
    if (!permis.length) return null;
    const prefere = this.fiche?.uci?.[s.path.length];
    const suitLecon = this.fiche && this.fiche.uci.slice(0, s.path.length).every((u, i) => u === s.path[i]);
    const pousse = (m) => (suitLecon ? favoriser(m, prefere) : m);
    if (this.client?.explorerMode?.()) {
      try {
        const f = this.getFilter();
        const r = await this.client.explorer({ fen: START_FEN, play: s.path, ratings: f.ratings, speeds: f.speeds, moves: 30, isStale: () => !this.ok(s) });
        if (r.stale || !this.ok(s)) return null;
        const { moves, total } = coupsLichess(r.moves, permis);
        const pick = weightedPick(pousse(moves));
        if (pick) {
          const brut = moves.find((m) => m.uci === pick.uci);
          return { uci: pick.uci, pct: pourcent(brut.weight, total) };
        }
      } catch { /* Lichess indisponible : coups des leçons */ }
    }
    const pick = weightedPick(pousse(permis));
    return pick ? { uci: pick.uci, pct: null } : null;
  }

  async opponentMove(s) {
    if (!this.ok(s)) return;
    s.busy = true;
    this.render();
    const pick = await this.choisir(s);
    if (!this.ok(s)) return;
    s.busy = false;
    if (!pick) { this.terminer(L('Tu as tenu ta ligne jusqu’au bout de tes leçons !', 'You held your line to the end of your lessons!')); return; }
    const mv = this.jouer(pick.uci);
    sonDuCoup(mv);
    const coup = `<strong class="coups">${esc(this.coupTexte(s.path.length - 1, mv.san))}</strong>`;
    const err = this.tree.errors.get(key(s.path));
    if (!this.tree.ours.get(key(s.path))) { this.render(); this.terminer(L('Tu as tenu ta ligne jusqu’au bout de tes leçons !', 'You held your line to the end of your lessons!')); return; }
    if (err) this.dire(L(`Il a joué ${coup} : c’est une erreur connue. Trouve la punition !`, `They played ${coup}: it’s a known mistake. Find the punishment!`), 'clin');
    else if (pick.pct) this.dire(L(`Il a joué ${coup} comme ${pick.pct} % des joueurs ${esc(this.filterLabel())}. À toi !`, `They played ${coup}, like ${pick.pct}% of ${esc(this.filterLabel())} players. Your move!`));
    else this.dire(L(`Il a joué ${coup}, un coup prévu par tes leçons. À toi !`, `They played ${coup}, a move your lessons cover. Your move!`));
    this.render();
  }

  coupTexte(i, san) { return `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '…'}${this.sanL(san)}`; }

  // ---------- Toi ----------

  onUserMove(input) {
    const s = this.s;
    if (!this.ok(s) || s.busy || s.chess.turn() !== this.color) return;
    const fen = s.chess.fen();
    let mv;
    try { mv = new Chess(fen).move(input); } catch { return; }
    if (!mv) return;
    const book = this.tree.ours.get(key(s.path));
    if (!book) return;
    const uci = mv.lan;
    if (book.has(uci)) {
      const premier = !s.attente;
      s.attente = null;
      if (premier) { s.total++; s.bons++; s.serie++; } else s.serie = 0;
      s.ours++;
      this.jouer(uci);
      sons.reussite?.();
      const serie = premier ? messageSerie(s.serie, langue()) : '';
      this.dire(premier ? (serie || L('Bien joué, c’est ta leçon.', 'Well played, that’s your lesson.')) : phrase('trouveApres', s.total, langue()), premier ? (serie ? 'fier' : 'bravo') : 'content');
      this.render();
      if (s.ours >= LONGUEUR) { setTimeout(() => this.terminer(L(`Tu as tenu ${LONGUEUR} coups !`, `You held ${LONGUEUR} moves!`)), 400); return; }
      setTimeout(() => this.opponentMove(s), 450);
      return;
    }
    // Erreur : on s'arrête, Miguel explique, la flèche verte montre le coup de la leçon.
    const bon = [...book.keys()][0];
    const fiche = book.get(bon)?.[0];
    if (fiche && !s.ratees.has(fiche.id)) s.ratees.set(fiche.id, fiche.nom);
    const bonSan = new Chess(fen).move(toObj(bon)).san;
    if (!s.attente) { s.total++; s.serie = 0; }
    s.attente = { fleche: { from: bon.slice(0, 2), to: bon.slice(2, 4), kind: 'best' }, uci: bon };
    sons.erreur?.();
    const piege = this.tree.traps.get(key(s.path));
    const base = L(`Pas ${esc(this.sanL(mv.san))} : ta leçon joue <strong class="coups">${esc(this.sanL(bonSan))}</strong> (flèche verte). Joue-le et on continue.`,
      `Not ${esc(this.sanL(mv.san))}: your lesson plays <strong class="coups">${esc(this.sanL(bonSan))}</strong> (green arrow). Play it and we go on.`);
    this.dire(`${base}${piege?.uci === uci ? ` <span class="teste-pourquoi">${esc(piege.texte)}</span>` : ''}`, 'decu');
    this.render();
    if (piege?.uci !== uci) this.expliquer(s, fen, uci, bon);
  }

  // Pourquoi c'est moins bon : réponse calculée par Stockfish, rejouée par chess.js. Sans moteur, rien de plus.
  async expliquer(s, fen, uci, bon) {
    const eng = this.engine;
    if (!eng || eng.state !== 'ready') return;
    const moi = new Chess(fen).turn();
    const evalApres = async (u) => {
      const c = new Chess(fen);
      try { if (!c.move(toObj(u))) return null; } catch { return null; }
      if (c.isCheckmate()) return { cp: 10000, pv: [], mat: false };
      if (c.isGameOver()) return { cp: 0, pv: [], mat: false };
      const r = await eng.analyze({ position: `position fen ${c.fen()}`, movetime: 700, token: { gameId: 'teste', branchId: 'teste', revision: Date.now(), ply: s.path.length } });
      if (!r || r.cancelled || !r.info?.score) return null;
      return { cp: cpFrom(r.info.score, c.turn(), moi), pv: r.info.pv || [], mat: r.info.score.type === 'mate' && r.info.score.value > 0 ? r.info.score.value : false };
    };
    try {
      const faux = await evalApres(uci);
      if (!faux || !this.ok(s) || s.attente?.uci !== bon) return;
      const vrai = await evalApres(bon);
      if (!vrai || !this.ok(s) || s.attente?.uci !== bon) return;
      const { texte } = erreurExpliquee({ fen, uci, pv: faux.pv, ecart: vrai.cp - faux.cp, mat: faux.mat, lang: langue() });
      if (texte) this.$('[data-teste-msg]')?.insertAdjacentHTML('beforeend', ` <span class="teste-pourquoi" data-teste-pourquoi>${esc(texte)}</span>`);
    } catch { /* moteur occupé : on garde le message simple */ }
  }

  // ---------- Fin ----------

  terminer(raison) {
    const s = this.s;
    if (s.fini) return;
    s.fini = true;
    s.attente = null;
    this.render();
    const et = etoilesTeste(s.bons, s.total);
    if (et >= 2) gagner(GAINS.teste); // points du rang : test réussi (au moins 2 étoiles)
    sons.fin?.();
    this.dire(`${esc(raison)} ${s.total ? L(`${s.bons} ${pl(s.bons, 'coup', 'coups')} sur ${s.total} du premier coup.`, `${s.bons} of ${s.total} ${pl(s.total, 'move', 'moves')} right first time.`) : ''}`, 'content');
    const fin = this.$('[data-teste-fin]');
    fin.hidden = false;
    // Une erreur : « Revoir cette ligne demain » (la 1re variante ratée revient dans « Ajouté par toi »).
    const [rid, rnom] = [...s.ratees.entries()][0] || [];
    const ajout = rid ? { cle: `fiche:${rid}`, type: 'fiche', id: rid, titre: [`Revoir : ${rnom}`, `Review: ${rnom}`], tag: ['Test', 'Test'], des: demain() } : null;
    fin.innerHTML = `${s.total ? `<p class="devine-etoiles" aria-label="${L(`${et} ${pl(et, 'étoile', 'étoiles')} sur 3`, `${et} ${pl(et, 'star', 'stars')} out of 3`)}">${'★'.repeat(et)}<span class="vide">${'★'.repeat(3 - et)}</span></p>` : ''}
      ${ajout ? `<p>${boutonAjoutHtml('ligne', ajout, L('Revoir cette ligne demain', 'Review this line tomorrow'))}</p>` : ''}
      <div class="actions"><button type="button" class="primary" data-teste-encore>${L('Rejouer contre un autre adversaire', 'Play another opponent')}</button>
      <button type="button" data-teste-retour>${L('Retour', 'Back')}</button></div>`;
    brancherAjouts(fin, { ligne: ajout });
    fin.querySelector('[data-teste-encore]').addEventListener('click', () => this.start());
    fin.querySelector('[data-teste-retour]').addEventListener('click', () => this.onQuitter?.());
  }
}
