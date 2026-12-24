// Leçon simple (2026-12-03, maquette validée par l'utilisateur : https://claude.ai/artifact/8hdGHpcx4B1iEKVhfuNkSY) :
// un seul écran, on joue la ligne tout de suite. À chacun de MES coups : 3 choix (ou l'échiquier) ;
// l'adversaire est joué tout seul par l'appli. Sous l'échiquier, une phrase par coup (« Pourquoi ce coup ? »
// vérifiés, sinon le commentaire factuel de chess.js). 2 erreurs → la bonne réponse est montrée (flèche verte).
// Barre de progression ; à la fin, onFini({ entry, bons, total }) → écran « Bravo » (training.js).
// La leçon détaillée (présentation, à retenir, séquences jouables, vidéos) reste accessible : onDetail.
import { texteSimple } from './lexique.js';
import { chargerPourquoi, pourquoi } from './pourquoi.js';
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { lessonSteps, choixDevinette, premierePhrase } from './lesson-core.js';
import { sons } from './sons.js';
import { langue } from './i18n.js';
import { profHtml, profExpression } from './prof.js';
import { phrase, indiceCoup, messageSerie, erreurExpliquee } from './ton-core.js';
import { sanFr } from './analysis.js';
import { cpFrom } from './training-core.js';
import { loadProgress } from './progress.js';
import { lire as lirePrefs } from './prefs-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PAUSE = 900; // ms avant la réponse de l'adversaire
export const AUTO = 3000; // démonstration : un coup toutes les 3 s en lecture auto (le temps de lire Miguel)

// Les 2 étapes d'une nouvelle leçon : 1. Apprendre (leçon expliquée) puis 2. Jouer. Aussi à la fin de la leçon expliquée.
export function etapesHtml(apprisFait) {
  return `<div class="ls-etapes" data-ls-etapes><div class="${apprisFait ? 'fait' : 'on'}"><b>${apprisFait ? '✓ ' : ''}${L('1. Apprendre', '1. Learn')}</b>${apprisFait ? L('fait', 'done') : L('la ligne expliquée', 'the line explained')}</div><div class="${apprisFait ? 'on' : ''}"><b>${L('2. Jouer', '2. Play')}</b>${L('à toi les coups', 'your moves')}</div></div>`;
}

export class LeconSimple {
  // numero : rang de la leçon dans l'ouverture (affiché « Leçon 2 »), ou null.
  constructor({ el, data, entry, numero = null, onFini, onClose, onDetail = null, pause = PAUSE, direct = false, engine = null, ouverture = '', auto = AUTO }) {
    this.ouverture = ouverture; // nom de l'ouverture (bouton retour)
    this.auto = auto;
    this.el = el;
    this.e = entry;
    this.color = data.repertoires[entry.rep].couleur;
    this.steps = lessonSteps(entry, this.color, { complet: false });
    this.total = this.steps.filter((s) => s.ours).length;
    this.numero = numero;
    this.onFini = onFini;
    this.onClose = onClose;
    this.onDetail = onDetail;
    this.pause = pause;
    this.alive = true;
    this.engine = engine; // Stockfish : explique pourquoi un mauvais choix est moins bon
    this.pq = null;
    this.layout();
    // Explications chargées d'abord (au plus 1,5 s d'attente : sinon les commentaires factuels).
    Promise.race([chargerPourquoi(entry.rep), new Promise((r) => setTimeout(r, 1500))]).then((t) => {
      if (!this.alive) return;
      if (t) this.pq = t;
      // Leçon jamais faite (maquette validée https://claude.ai/artifact/BFmiP77yQ6UEkTcVqH8iYV) : d'abord apprendre
      // (leçon expliquée), puis jouer ; « Je la connais déjà » lance le jeu. direct = on revient de la leçon expliquée.
      let faite = false;
      try { faite = !!loadProgress().cours?.[entry.id]; } catch { /* progression illisible */ }
      // 2026-12-18 (maquette validée https://claude.ai/artifact/7wVP74Kf3ixEc9Z32nf9Rw) : la 1re fois, étape 1
      // « Regarde » (la ligne montrée coup par coup), puis étape 2 « À toi ».
      // À partir de 800 (prefs-core, audit du 23 déc.) : directement « À toi » ; la ligne reste visible par « Revoir ».
      const confirme = (lirePrefs()?.level ?? -1) >= 3;
      this.nouvelle = !faite && !direct && !confirme;
      if (this.nouvelle) this.regarder();
      else this.demarrer();
    });
  }

  $(s) { return this.el.querySelector(s); }
  later(fn, ms) { setTimeout(() => { if (this.alive) fn(); }, ms); }

  layout() {
    const camp = this.color === 'w' ? L('les Blancs', 'White') : L('les Noirs', 'Black');
    this.el.innerHTML = `<div class="lecon-simple" data-lecon-simple="${esc(this.e.id)}">
      <div class="ls-bande">
        <div class="ls-haut">
          <button type="button" class="ls-retour" data-close aria-label="${esc(this.ouverture ? L(`Retour à ${this.ouverture}`, `Back to ${this.ouverture}`) : L('Retour', 'Back'))}">←</button>
          <strong class="ls-titre">${esc(this.e.nom)}</strong>
          <span class="ls-compte" data-compte></span>
        </div>
        <div class="ls-barre" aria-hidden="true"><span data-barre></span></div>
      </div>
      <div class="ls-feuille">
        <div class="ls-etapes2" data-ls-etapes2 hidden></div>
        <p class="small ls-revoir" data-ls-revoir-p hidden><button type="button" class="link-btn" data-ls-revoir>${L('Revoir la démonstration', 'Watch the demonstration again')}</button></p>
        ${profHtml('<p class="ls-msg" data-msg role="status" aria-live="polite"></p>')}
        <div class="board-wrap" data-board></div>
        <p class="ls-question" data-question hidden>${L('À toi : quel coup ?', 'Your turn: which move?')}</p>
        <div class="ls-choix" data-choix></div>
        <div class="ls-bulles" data-bulles></div>
        <p class="small ls-detail" data-ls-detail>${L('Nouvelle ouverture pour toi ?', 'New opening for you?')} <button type="button" class="link-btn" data-detail>${L('Regarde d’abord la leçon détaillée', 'Watch the detailed lesson first')}</button></p>
      </div>
    </div>`;
    this.sousTitre = `${this.numero ? L(`Leçon ${this.numero} · `, `Lesson ${this.numero} · `) : ''}${L(`tu as ${camp}`, `you have ${camp}`)}`;
    // Ouverte depuis une liste (en bas de page) : l'écran remonte tout de suite sur la leçon.
    window.scrollTo(0, 0);
    requestAnimationFrame(() => { if (this.alive) this.el.querySelector('.lecon-simple')?.scrollIntoView({ block: 'start' }); });
    this.board = new Board(this.$('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => (this.demo ? this.demoCoup(mv) : this.repondre(`${mv.from}${mv.to}${mv.promotion || ''}`, true)) });
    this.$('[data-ls-revoir]').addEventListener('click', () => this.regarder());
    this.board.setOrientation(this.color);
    this.$('[data-close]').addEventListener('click', () => this.fermer(() => this.onClose?.()));
    const det = this.$('[data-detail]');
    if (this.onDetail) det.addEventListener('click', () => this.fermer(() => this.onDetail(this.e.id)));
    else det.parentElement.hidden = true;
  }

  fermer(fn) {
    this.alive = false;
    this.stopAuto();
    fn?.();
  }

  // ---------- Étape 1 « Regarde » : la ligne montrée coup par coup ----------
  etapes(k) {
    const e = this.$('[data-ls-etapes2]');
    e.hidden = !this.nouvelle;
    e.innerHTML = `<span class="${k === 1 ? 'on' : 'fait'}">${L('1 · Regarde', '1 · Watch')}</span><span class="${k === 2 ? 'on' : ''}">${L('2 · À toi', '2 · Your turn')}</span>`;
  }

  regarder() {
    this.stopAuto();
    this.demo = { ply: 0 };
    this.$('.lecon-simple').classList.add('ls-regarde'); // échiquier un peu plus petit : les boutons restent visibles
    this.attente = null;
    this.fini = false;
    this.etapes(1);
    this.$('[data-ls-revoir-p]').hidden = true;
    this.$('[data-question]').hidden = true;
    this.$('[data-bulles]').innerHTML = '';
    this.$('[data-ls-detail]').hidden = true;
    this.$('[data-choix]').innerHTML = `<div class="ls-demo" data-ls-demo>
        <div class="ls-ctrl"><button type="button" class="ls-rond" data-ls-prec aria-label="${L('Coup précédent', 'Previous move')}">‹</button>
        <button type="button" class="primary ls-auto" data-ls-auto>${L('▶ Lecture auto', '▶ Autoplay')}</button>
        <button type="button" class="ls-rond" data-ls-suiv aria-label="${L('Coup suivant', 'Next move')}">›</button></div>
        <p class="small muted ls-demo-aide">${L('Ou joue toi-même la flèche verte sur l’échiquier.', 'Or play the green arrow yourself on the board.')}</p>
        <p class="small ls-demo-passer"><button type="button" class="link-btn" data-ls-jouer>${L('Je la connais déjà : je joue', 'I already know it: let me play')}</button>${this.onDetail ? ` · <button type="button" class="link-btn" data-ls-apprendre>${L('Leçon détaillée', 'Detailed lesson')}</button>` : ''}</p>
      </div>`;
    this.$('[data-ls-prec]').addEventListener('click', () => { this.stopAuto(); this.demoAller(this.demo.ply - 1); });
    this.$('[data-ls-suiv]').addEventListener('click', () => { this.stopAuto(); this.demoAller(this.demo.ply + 1); });
    this.$('[data-ls-auto]').addEventListener('click', () => (this.timerAuto ? this.stopAuto() : this.lancerAuto()));
    this.$('[data-ls-jouer]').addEventListener('click', () => this.aToi());
    this.$('[data-ls-apprendre]')?.addEventListener('click', () => this.fermer(() => this.onDetail(this.e.id)));
    this.demoAller(0);
  }

  // Position après n coups de la ligne, flèche verte sur le suivant, phrase de Miguel sur ce coup.
  demoAller(n) {
    if (!this.demo) return;
    n = Math.max(0, Math.min(this.steps.length, n));
    this.demo.ply = n;
    const c = new Chess();
    let last = null;
    for (let i = 0; i < n; i++) last = c.move(this.steps[i].san);
    this.chess = c;
    const s = this.steps[n];
    this.board.setPosition(c, { lastMove: last, interactive: Boolean(s) });
    this.board.setArrows(s ? [{ from: s.uci.slice(0, 2), to: s.uci.slice(2, 4), kind: 'best' }] : []);
    this.$('[data-barre]').style.width = `${(n / this.steps.length) * 100}%`;
    this.$('[data-compte]').textContent = L(`Coup ${Math.min(n + 1, this.steps.length)} / ${this.steps.length}`, `Move ${Math.min(n + 1, this.steps.length)} / ${this.steps.length}`);
    this.$('[data-ls-prec]').disabled = n === 0;
    this.$('[data-ls-suiv]').disabled = n >= this.steps.length;
    const msg = this.$('[data-msg]');
    msg.className = 'ls-msg';
    profExpression(this.el, 'content');
    if (s) {
      const t = this.texte(s);
      msg.innerHTML = `<b class="ls-demo-coup">${esc(s.label)}</b> ${t ? texteSimple(t) : ''}${s.nom ? ` <span class="ls-nom">${L('On entre dans : ', 'Entering: ')}<strong>${esc(s.nom[langue() === 'en' ? 'en' : 'fr'] || s.nom.fr)}</strong></span>` : ''}`;
    } else this.demoFin();
  }

  demoFin() {
    this.stopAuto();
    const plan = premierePhrase(this.e.plan || '');
    const msg = this.$('[data-msg]');
    msg.innerHTML = `<strong>${L('Tu as vu toute la ligne !', 'You have seen the whole line!')}</strong>${plan ? ` ${L('À retenir :', 'Remember:')} ${texteSimple(plan)}` : ''}`;
    this.$('[data-ls-demo]').innerHTML = `<button type="button" class="primary ls-go" data-ls-atoi>${L('À toi de la jouer', 'Your turn to play it')}</button>
      <button type="button" class="ls-second" data-ls-revoir-ligne>${L('Revoir la ligne', 'Watch the line again')}</button>`;
    this.$('[data-ls-atoi]').addEventListener('click', () => this.aToi());
    this.$('[data-ls-revoir-ligne]').addEventListener('click', () => this.regarder());
  }

  lancerAuto() {
    if (!this.demo) return;
    if (this.demo.ply >= this.steps.length) this.demoAller(0);
    const b = this.$('[data-ls-auto]');
    if (b) b.textContent = L('❚❚ Pause', '❚❚ Pause');
    this.timerAuto = setInterval(() => {
      if (!this.alive || !this.demo) { this.stopAuto(); return; }
      this.demoAller(this.demo.ply + 1);
    }, this.auto);
    this.demoAller(this.demo.ply + 1);
  }

  stopAuto() {
    clearInterval(this.timerAuto);
    this.timerAuto = null;
    const b = this.el.querySelector('[data-ls-auto]');
    if (b) b.textContent = L('▶ Lecture auto', '▶ Autoplay');
  }

  // Coup joué sur l'échiquier pendant la démonstration : le bon → la ligne avance (avec la réponse) ;
  // un autre → Miguel montre celui de la ligne, rien n'est compté.
  demoCoup(mv) {
    const s = this.steps[this.demo.ply];
    if (!s) return;
    this.stopAuto();
    const uci = `${mv.from}${mv.to}${mv.promotion || ''}`;
    if (uci === s.uci || (uci.slice(0, 4) === s.uci.slice(0, 4) && !s.uci[4])) {
      sons.reussite?.();
      const n = this.demo.ply + 1;
      this.demoAller(n);
      const r = this.steps[n];
      if (r && !r.ours && s.ours) this.later(() => { if (this.demo?.ply === n) this.demoAller(n + 1); }, this.pause);
      return;
    }
    this.board.flashError(mv.to, L('Pas dans cette ligne', 'Not in this line'));
    this.demoAller(this.demo.ply);
    const t = this.texte(s);
    const msg = this.$('[data-msg]');
    msg.innerHTML = `${L('Pas dans cette ligne : ici, on joue', 'Not in this line: here, the move is')} <b>${esc(this.sanL(s.san))}</b>.${t ? ` ${texteSimple(t)}` : ''} ${L('Joue la flèche verte.', 'Play the green arrow.')}`;
    profExpression(this.el, 'reflechit');
  }

  aToi() {
    this.stopAuto();
    this.demo = null;
    this.$('[data-choix]').innerHTML = '';
    this.demarrer();
  }

  demarrer() {
    this.stopAuto();
    this.demo = null;
    this.$('.lecon-simple').classList.remove('ls-regarde');
    this.etapes(2);
    this.$('[data-ls-revoir-p]').hidden = this.nouvelle;
    this.chess = new Chess();
    this.ply = 0;
    this.bons = 0;
    this.essais = 0;
    this.fini = false;
    this.board.setPosition(this.chess, {});
    this.board.setArrows([]);
    this.$('[data-bulles]').innerHTML = '';
    this.mission();
    this.barre();
    this.suite(this.steps[0] && !this.steps[0].ours ? this.pause : 0);
  }

  // Premier message de Miguel : la mission (remplacé par « Bien vu ! » dès mon premier coup).
  mission() {
    const msg = this.$('[data-msg]');
    msg.className = 'ls-msg';
    msg.innerHTML = `<span class="ls-mission-qui">${L('Ta mission', 'Your mission')} · ${esc(this.sousTitre)}</span> ${L('Choisis le bon coup parmi 3 (ou joue-le sur l’échiquier). Je joue l’adversaire.', 'Pick the right move out of 3 (or play it on the board). I’ll play your opponent.')}`;
    profExpression(this.el, 'content');
  }

  barre() {
    const faits = this.steps.slice(0, this.ply).filter((s) => s.ours).length;
    this.$('[data-barre]').style.width = `${this.total ? (faits / this.total) * 100 : 0}%`;
    this.$('[data-compte]').textContent = L(`Coup ${Math.min(faits + 1, this.total)} / ${this.total}`, `Move ${Math.min(faits + 1, this.total)} / ${this.total}`);
  }

  // Coup suivant : le mien → les 3 choix ; celui de l'adversaire → joué tout seul après une courte pause.
  suite(delai = this.pause) {
    if (this.ply >= this.steps.length) { this.terminer(); return; }
    const s = this.steps[this.ply];
    if (s.ours) { this.proposer(s); return; }
    this.later(() => { this.jouer(s); this.suite(); }, delai);
  }

  texte(s) { return pourquoi(this.pq, s.fen, s.uci, langue()) || s.notes[0] || ''; }

  // Joue le coup de la ligne et ajoute sa phrase (mon coup : nouvelle bulle ; sa réponse : à la suite).
  jouer(s) {
    const mv = this.chess.move(s.san);
    this.ply++;
    this.board.setPosition(this.chess, { lastMove: mv, interactive: false });
    this.board.setArrows([]);
    const t = this.texte(s);
    // Mon coup : sa phrase s'affiche juste après « Bien vu ! » (visible sans faire défiler sur téléphone) ;
    // la bulle garde le coup et le nom de l'ouverture.
    const phrase = t && !s.ours ? `<p>${texteSimple(t)}</p>` : '';
    if (t && s.ours) this.$('[data-msg]').insertAdjacentHTML('beforeend', ` <span class="ls-pourquoi">${this.faux ? `<b>${L(`Pourquoi ${esc(this.sanL(s.san))} :`, `Why ${esc(this.sanL(s.san))}:`)}</b> ` : ''}${texteSimple(t)}</span>`);
    if (s.ours) this.faux = null;
    const bulle = `<div class="ls-coup ${s.ours ? '' : 'lui'}" data-ls-coup="${s.ply}"><span class="ls-qui">${s.ours ? L('Ton coup', 'Your move') : L('Il répond', 'They reply')}</span><b>${esc(s.label)}</b>${s.nom ? `<span class="ls-nom">${L('Tu entres dans : ', 'You are entering: ')}<strong>${esc(s.nom.fr)}</strong></span>` : ''}${phrase}</div>`;
    const b = this.$('[data-bulles]');
    if (s.ours) b.innerHTML = bulle; else b.insertAdjacentHTML('beforeend', bulle);
    // Le lien vers la leçon détaillée disparaît après mon premier coup.
    if (s.ours) this.$('[data-ls-detail]').hidden = true;
    this.barre();
  }

  proposer(s) {
    this.essais = 0;
    this.attente = s;
    const autres = this.pq ? Object.keys(this.pq).filter((k) => k.startsWith(`${s.fen.split(' ').slice(0, 4).join(' ')}|`)).map((k) => k.split('|')[1]) : [];
    this.autres = autres;
    const choix = choixDevinette(s.fen, s.uci, autres);
    this.$('[data-question]').hidden = false;
    this.$('[data-choix]').innerHTML = choix.map((x) => `<button type="button" class="devine-btn ls-btn" data-ls-choix="${x.uci}">${esc(x.sanFr)}</button>`).join('');
    this.$('[data-choix]').querySelectorAll('[data-ls-choix]').forEach((b) => b.addEventListener('click', () => this.repondre(b.dataset.lsChoix, false)));
    this.board.setPosition(this.chess, { lastMove: this.chess.history({ verbose: true }).at(-1) || null, interactive: true });
  }

  repondre(uci, surEchiquier) {
    const s = this.attente;
    if (!s || this.fini || !this.alive) return;
    if (uci === s.uci || (uci.slice(0, 4) === s.uci.slice(0, 4) && !s.uci[4])) {
      if (!this.essais) { this.bons++; this.serie = (this.serie || 0) + 1; } else this.serie = 0;
      sons.reussite?.();
      const msg = this.$('[data-msg]');
      const serie = this.essais ? '' : messageSerie(this.serie, langue());
      this.nTon = (this.nTon || 0) + 1;
      msg.innerHTML = `<strong>${this.essais ? esc(phrase('trouveApres', this.nTon, langue())) : serie ? esc(`${L('Bien vu', 'Well spotted')} · ${serie}`) : L('Bien vu !', 'Well spotted!')}</strong>${this.essais ? this.retenirHtml(s) : ''}`;
      msg.className = 'ls-msg';
      void msg.offsetWidth;
      msg.className = 'ls-msg ok';
      profExpression(this.el, serie ? 'fier' : this.essais ? 'content' : 'bravo');
      this.attente = null;
      this.$('[data-question]').hidden = true;
      this.$('[data-choix]').innerHTML = '';
      this.jouer(s);
      this.suite();
      return;
    }
    // Coup juste d'une autre leçon de mon répertoire (audit 24 déc.) : pas une erreur, on le dit et on continue.
    if ((this.autres || []).some((u) => u.slice(0, 4) === uci.slice(0, 4))) {
      if (surEchiquier) this.board.setPosition(this.chess, { lastMove: this.chess.history({ verbose: true }).at(-1) || null, interactive: true });
      const msg = this.$('[data-msg]');
      msg.className = 'ls-msg';
      msg.textContent = L('Bon coup aussi : il se joue dans une autre leçon de ton répertoire. Ici, on apprend une autre suite : cherche-la !', 'A good move too: it’s played in another lesson of your repertoire. Here we learn a different line: find it!');
      profExpression(this.el, 'clin');
      return;
    }
    sons.erreur?.();
    this.essais++;
    try { const c = new Chess(this.chess.fen()); this.faux = { san: c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }).san, court: '' }; } catch { this.faux = null; }
    const btn = this.$(`[data-ls-choix="${uci}"]`);
    if (btn) { btn.disabled = true; btn.classList.add('non'); }
    if (surEchiquier) this.board.setPosition(this.chess, { lastMove: this.chess.history({ verbose: true }).at(-1) || null, interactive: true });
    const msg = this.$('[data-msg]');
    msg.className = 'ls-msg';
    profExpression(this.el, this.essais >= 2 ? 'reflechit' : 'decu');
    if (this.essais >= 2) {
      this.$(`[data-ls-choix="${s.uci}"]`)?.classList.add('aide');
      this.board.setArrows([{ from: s.uci.slice(0, 2), to: s.uci.slice(2, 4), kind: 'best' }]);
      msg.textContent = phrase('montre', this.nTon || 0, langue());
    } else {
      this.nTon = (this.nTon || 0) + 1;
      msg.textContent = `${phrase('erreur', this.nTon, langue())} ${indiceCoup(this.chess.fen(), s.uci, langue())}`.trim();
      if (surEchiquier && !btn) this.board.flashError(uci.slice(2, 4), L('Pas ce coup-là', 'Not that one'));
    }
    this.expliquerErreur(s, uci);
  }

  // Pourquoi ce choix est moins bon : la réponse calculée par Stockfish, rejouée par chess.js (ton-core).
  // Ajoutée sous le message de Miguel si la question est toujours la même ; sans moteur, rien de plus.
  async expliquerErreur(s, uci) {
    const eng = this.engine;
    if (!eng || eng.state !== 'ready') return;
    const fen = this.chess.fen();
    const moi = this.chess.turn();
    const evalApres = async (u) => {
      const c = new Chess(fen);
      try { if (!c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' })) return null; } catch { return null; }
      if (c.isCheckmate()) return { cp: 10000, pv: [], mat: false };
      if (c.isGameOver()) return { cp: 0, pv: [], mat: false };
      const r = await eng.analyze({ position: `position fen ${c.fen()}`, movetime: 700, token: { gameId: 'lecon', branchId: 'lecon', revision: Date.now(), ply: this.ply } });
      if (!r || r.cancelled || !r.info?.score) return null;
      return { cp: cpFrom(r.info.score, c.turn(), moi), pv: r.info.pv || [], mat: r.info.score.type === 'mate' && r.info.score.value > 0 ? r.info.score.value : false };
    };
    let t = '';
    try {
      const faux = await evalApres(uci);
      if (!faux || !this.alive || this.attente !== s) return;
      const bon = await evalApres(s.uci);
      if (!bon || !this.alive || this.attente !== s) return;
      const ex = erreurExpliquee({ fen, uci, pv: faux.pv, ecart: bon.cp - faux.cp, mat: faux.mat, lang: langue() });
      t = ex.texte;
      if (this.faux && this.attente === s) { this.faux.court = ex.court; this.faux.jouable = !!ex.jouable; }
    } catch { return; }
    if (!t || !this.alive || this.attente !== s) return;
    this.$('[data-msg]').insertAdjacentHTML('beforeend', ` <span class="ls-pourquoi-faux" data-ls-faux>${esc(t)}</span>`);
  }

  sanL(san) { return langue() === 'en' ? san : sanFr(san); }

  // Après une erreur, quand je trouve le bon coup : la phrase à retenir (bon coup, coup raté, pourquoi le raté était moins bon).
  retenirHtml(s) {
    const f = this.faux;
    if (!f) return '';
    const bon = esc(this.sanL(s.san));
    const raté = esc(this.sanL(f.san));
    if (f.jouable) return ` <span class="ls-retenir" data-ls-retenir>${L(`À retenir : <b>${bon}</b>, le coup de la leçon (${raté} se joue aussi).`, `Remember: <b>${bon}</b>, the move in this lesson (${raté} is playable too).`)}</span>`;
    const court = f.court ? ` : ${esc(f.court)}` : '';
    return ` <span class="ls-retenir" data-ls-retenir>${L(`À retenir : <b>${bon}</b> plutôt que <b>${raté}</b>${court}.`, `Remember: <b>${bon}</b> rather than <b>${raté}</b>${court}.`)}</span>`;
  }

  terminer() {
    if (this.fini) return;
    this.fini = true;
    this.$('[data-question]').hidden = true;
    this.$('[data-choix]').innerHTML = '';
    this.$('[data-barre]').style.width = '100%';
    this.later(() => sons.fin?.(), 450);
    this.later(() => { this.alive = false; this.onFini?.({ entry: this.e, bons: this.bons, total: this.total }); }, this.pause);
  }
}

