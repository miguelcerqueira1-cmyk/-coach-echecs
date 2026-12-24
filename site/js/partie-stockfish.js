// Partie contre Stockfish à niveau réglable (page Entraînement). L'utilisateur joue son camp,
// Stockfish répond avec la force choisie (partie-stockfish-core). Reprendre un coup, abandonner,
// proposer… rien n'est inventé : la fin de partie vient de chess.js, les coups de Stockfish.
import { Chess } from '../vendor/chess.js';
import { lire as lirePrefs, politique as politiquePrefs } from './prefs-core.js';
import { Board } from './board.js';
import { sanFr, barreAvantage, whitePovScore } from './analysis.js';
import { Pendule, cadenceDe, nomCadence, formatPendule, bilanTemps } from './pendule-core.js';
import { niveauSF, nomSimple, sansChiffres, coupOrdi, finDePartie, pourMoi, lire, ecrire, noterPartie, niveauConseille, pgnPartie } from './partie-stockfish-core.js';
import { langue, pl } from './i18n.js';
import { noter as noterSuivi } from './progres-core.js';
import { gagner, GAINS } from './succes-core.js';
import { expliquerCoup, bilanCoups } from './coup-partie-core.js';
import { coupDeTheorie, theorieVoisine } from './theorie-core.js';
import { chargerOuvertures, ouverturesPretes } from './ouverture.js';
import { loadElite } from './elite.js';
import { profSvg } from './prof.js';
import { avecMots } from './notation-core.js';
import { nouvellesMenaces, resoudreMenaces, planFait } from './match-parcours-core.js';
import { amiDe, coupLivre, phraseAmi, annonceAmi } from './amis-core.js';
import { versionDe, VERSIONS, phrase, expressionDe, estDonnee, lire as lireMiguel, ecrire as ecrireMiguel, noterTenue, noterPartie as noterPartieMiguel, COUPS_TENUE } from './miguel-core.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ISSUE = { v: L('🏆 Victoire', '🏆 Win'), n: L('🤝 Nulle', '🤝 Draw'), d: L('✘ Défaite', '✘ Loss') };

export class StockfishGameRunner {
  // depart : { chess (position de départ), titre } ; onAnalyse(san, camp, label) ouvre la partie sur la page Moteur.
  // suite (premiers pas) : { label, run } → bouton « étape suivante » à la fin de la partie.
  // onReglages() : « ‹ Réglages » (niveau 1 à 10, couleur, pendule, départ : écran d'avant la partie, js/training.js).
  // onFin(issue) : partie terminée (routine du jour) → { suite } éventuelle pour le bouton de fin.
  constructor({ el, engine, niveau, camp, depart, onDone, onAnalyse, suite = null, onReglages = null, onFin = null, match = null, ami = null }) {
    // match (parcours débutant) : { coups, objectif, onFin(res) } : partie arrêtée au bout de « coups » coups à moi
    // (ou à la première Dame pour l'objectif « dame »), puis bilan calculé (pièces données, avantage à la fin).
    this.match = match;
    this.suite = suite;
    this.onFin = onFin;
    this.onReglages = onReglages;
    this.el = el;
    this.engine = engine;
    this.niv = niveauSF(niveau);
    // L'adversaire a le visage de Miguel (21 déc.) ou d'un ami (amis-core, 22 déc.) ; c'est Stockfish qui calcule.
    this.ami = typeof ami === 'string' ? amiDe(ami) : ami;
    this.miguel = this.ami ? { id: this.ami.id, nom: this.ami.nom, expr: this.ami.expr, perso: this.ami.perso } : versionDe(this.niv.n);
    this.prenom = this.ami ? this.ami.prenom : 'Miguel';
    // Débutants (parcours, niveaux sans chiffres) : chaque coup écrit aussi en mots, « Cf3 (le cavalier va en f3) ».
    // Coups en mots aussi pour les joueurs de moins de 800 (prefs-core), quel que soit le niveau de Miguel.
    this.mots = !!match || sansChiffres(this.niv.n) || politiquePrefs(lirePrefs()).titresEnMots;
    if (this.ami?.hasard != null) this.niv = { ...this.niv, hasard: this.ami.hasard }; // plus faible que son niveau de base
    this.cadence = cadenceDe(lire().cadence);
    this.camp = camp;
    this.depart = depart;
    this.onDone = onDone;
    this.onAnalyse = onAnalyse;
    this.alive = true;
    // Théorie d'ouverture (base ECO, fiches, données Élite) : chargées en arrière-plan, pour ne pas présenter un
    // coup connu comme une imprécision. Absentes (hors connexion…) : rien de cassé, le verdict reste celui du moteur.
    chargerOuvertures();
    loadElite().then((r) => { this.elite = r?.status === 'ok' ? r.data : null; }).catch(() => { this.elite = null; });
    this.layout();
    this.demarrer();
  }

  $(s) { return this.el.querySelector(s); }
  status(t, cls = '') { const s = this.$('[data-status]'); s.className = `train-status ${cls}`; s.innerHTML = `<span>${t}</span>`; }

  layout() {
    this.el.innerHTML = `<div class="train-layout drill" data-partie-sf>
      <section>
        <div class="train-status" data-status></div>
        <div class="mg-adv" data-mg-adv><span class="mg-av" data-mg-av>${profSvg(this.miguel.expr, { pull: this.miguel.pull, perso: this.miguel.perso })}</span><span class="mg-nom"><strong>${esc(this.miguel.nom)}</strong><small>${this.ami ? esc(this.niveauAmi()) : L(`Niveau ${this.niv.n}`, `Level ${this.niv.n}`)}</small></span><p class="mg-bulle" data-mg-bulle aria-live="polite"></p></div>
        <div class="sf-pendule sf-pendule-adv${this.cadence.init ? '' : ' hidden'}" data-pendule="adv"><span>${esc(this.prenom)}</span><b data-pendule-t="adv"></b></div>
        <div class="board-wrap" data-board></div>
        <div class="sf-pendule sf-pendule-moi${this.cadence.init ? '' : ' hidden'}" data-pendule="moi"><span>${L('Toi', 'You')}</span><b data-pendule-t="moi"></b></div>
        <div class="eval-bar calcul" data-sf-eval aria-live="polite"${['mat2', 'cachee'].includes(this.match?.objectif) ? ' hidden' : ''} title="${L('Calcul de Stockfish à pleine force sur cet appareil (point de vue des Blancs).', 'Full-strength Stockfish calculation on this device (from White’s point of view).')}">
          <div class="eval-barre" aria-hidden="true"><i data-sf-eval-blancs></i></div>
          <div class="eval-txt"><strong data-sf-eval-phrase>${L('Égalité', 'Equal position')}</strong><span class="eval-num" data-sf-eval-num></span></div>
        </div>
        <div class="coup-verdict sf-coup hidden" data-sf-coup aria-live="polite"></div>
        ${this.match && ['menace', 'plan', 'cachee', 'mat2'].includes(this.match.objectif) ? '<div class="pa-suivi" data-pa-suivi aria-live="polite"></div>' : ''}
        <div class="actions">
          <button type="button" data-indice>💡 ${L('Indice', 'Hint')}</button>
          <button type="button" data-reprendre>↶ ${L('Reprendre mon coup', 'Take back my move')}</button>
          <button type="button" data-abandon>🏳 ${L('Abandonner', 'Resign')}</button>
          <button type="button" data-quit>${L('Quitter', 'Quit')}</button>
        </div>
      </section>
      <section class="card train-panel">
        ${this.onReglages ? `<p class="ordi-retour"><button type="button" class="link-btn" data-sf-reglages>${L('‹ Réglages', '‹ Settings')}</button></p>` : ''}
        <h2>${esc(this.miguel.nom)} · ${this.ami ? esc(this.niveauAmi()) : L(`niveau ${this.niv.n}`, `level ${this.niv.n}`)}${this.cadence.init ? ` <span class="ordi-cadence">${esc(nomCadence(this.cadence))}</span>` : ''}</h2>
        <p class="small">${L('Tu joues les', 'You play')} <strong>${this.camp === 'w' ? L('Blancs', 'White') : L('Noirs', 'Black')}</strong>${this.depart.titre ? ` · ${L('départ :', 'start:')} ${esc(this.depart.titre)}` : ''}.</p>
        <p class="small" data-coups></p>
        <p class="small mg-donnees" data-mg-donnees></p>
        <div data-feedback class="small"></div>
        <details class="en-savoir-plus sf-detail"><summary>${this.mots && !this.ami ? L('Comment Miguel choisit ses coups ?', 'How does Miguel choose his moves?') : L('Comment sont réglés les niveaux ?', 'How are the levels set?')}</summary>
        <p class="muted tiny">${this.mots && !this.ami ? L(`Miguel a le visage ; ses coups sont choisis par Stockfish, un programme d’échecs qui calcule très vite. Plus le niveau est haut, plus Miguel joue fort. Ici : ${esc(nomSimple(this.niv.n))}.`, `Miguel is the face; his moves are chosen by Stockfish, a chess program that calculates very fast. The higher the level, the stronger Miguel plays. Here: ${esc(nomSimple(this.niv.n))}.`) : this.ami ? L(`${esc(this.prenom)} a le visage ; ses premiers coups sont ses ouvertures habituelles (${esc(this.ami.ouvertures.w)} avec les Blancs, ${esc(this.ami.ouvertures.b)} avec les Noirs), ensuite Stockfish calcule. Ici : ${esc(this.niv.nom)}.`, `${esc(this.prenom)} is the face; his first moves are his usual openings (${esc(this.ami.ouvertures.w)} with White, ${esc(this.ami.ouvertures.b)} with Black), then Stockfish calculates. Here: ${esc(this.niv.nom)}.`) : L(`Miguel a le visage, Stockfish calcule ses coups. Ici : ${esc(this.niv.nom)}.`, `Miguel is the face, Stockfish calculates his moves. Here: ${esc(this.niv.nom)}.`)} ${this.mots ? '' : L('Niveaux 1 à 6 : option « Skill Level » de Stockfish ; 7 à 9 : Elo de l’échelle officielle de Stockfish (pas celle de Lichess ou Chess.com) ; 10 : pleine force.', 'Levels 1 to 6: Stockfish “Skill Level” option; 7 to 9: Elo on Stockfish’s official scale (not that of Lichess or Chess.com); 10: full strength.')}</p></details>
      </section>
    </div>`;
    this.board = new Board(this.$('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => this.onMove(mv), expliquer: true });
    this.board.setOrientation(this.camp);
    this.$('[data-quit]').addEventListener('click', () => this.finir());
    // Changer de niveau, de couleur ou de pendule : retour aux réglages (après confirmation si la partie est en cours).
    this.$('[data-sf-reglages]')?.addEventListener('click', () => {
      const joue = this.chess && this.chess.history().length > this.debut && !this.fini;
      if (joue && !window.confirm(L('Quitter cette partie pour changer les réglages ?', 'Leave this game to change the settings?'))) return;
      this.alive = false;
      this.jeton = (this.jeton || 0) + 1;
      this.arreterPendule();
      this.onReglages();
    });
    this.$('[data-reprendre]').hidden = !!this.cadence.init; // avec pendule : conditions réelles, pas de reprise
    this.$('[data-reprendre]').addEventListener('click', () => this.reprendre());
    this.$('[data-indice]').addEventListener('click', () => this.donnerIndice());
    this.$('[data-abandon]').addEventListener('click', () => { if (!this.fini && window.confirm(L('Abandonner cette partie ?', 'Resign this game?'))) this.terminer({ resultat: this.camp === 'w' ? '0-1' : '1-0', raison: L('abandon', 'resignation') }); });
  }

  demarrer() {
    this.jeton = (this.jeton || 0) + 1;
    this.chess = this.depart.fen ? new Chess(this.depart.fen) : new Chess();
    if (!this.depart.fen) for (const m of this.depart.chess.history({ verbose: true })) this.chess.move(m.san);
    this.debut = this.chess.history().length;
    this.fini = false;
    this.attente = false;
    this.reprises = 0;
    this.indices = 0; // coups pour lesquels j'ai demandé un indice (bilan)
    this.indice = null; // { fen, uci, etape } : 1 = la pièce entourée, 2 = la flèche du coup
    this.notes = []; // verdict de chacun de mes coups (bilan de fin)
    this.donnees = []; // demi-coups où j'ai donné une pièce (miguel-core : échanges comptés en entier)
    this.menaces = []; // match 'menace' : { sq, type, n, ply, statut?, plyRes? } (match-parcours-core)
    this.premier = null; // matchs 'cachee' / 'mat2' : mon 1er coup (uci) et si un indice l'a précédé
    this.indicesPremier = 0;
    this.jetonPartie = (this.jetonPartie || 0) + 1;
    this.evalAvant = null;
    this.arreterPendule();
    this.pendule = this.cadence.init ? new Pendule(this.cadence) : null;
    this.tempsCoups = [];
    if (this.pendule) this.tic = setInterval(() => this.majPendule(), 100);
    this.majPendule();
    this.montrerCoup(null);
    this.$('[data-feedback]').innerHTML = '';
    this.dire('debut');
    this.dessiner();
    if (this.chess.turn() !== this.camp) this.repondre();
    else { this.status(L('À toi de jouer.', 'Your move.'), 'player'); this.pendule?.demarrer(this.camp); this.evaluer(); }
  }

  // Pendule : affichage au dixième, chute du drapeau (la mienne pendant mon tour).
  majPendule() {
    const p = this.pendule;
    if (!p) return;
    const autre = this.camp === 'w' ? 'b' : 'w';
    for (const [k, c] of [['moi', this.camp], ['adv', autre]]) {
      const t = this.$(`[data-pendule-t="${k}"]`);
      if (!t) continue;
      const ms = p.restant(c);
      t.textContent = formatPendule(ms);
      const box = this.$(`[data-pendule="${k}"]`);
      box.classList.toggle('actif', p.actif === c);
      box.classList.toggle('presse', ms < 20000);
    }
    if (!this.fini && p.actif === this.camp && p.tombe(this.camp)) this.tomberDrapeau(this.camp);
  }

  // Drapeau tombé : perdu, sauf si l'autre camp n'a pas de quoi mater (nulle).
  tomberDrapeau(camp) {
    this.pendule.arreter({ incrementer: false });
    const autre = camp === 'w' ? 'b' : 'w';
    const pieces = this.chess.board().flat().filter((x) => x && x.color === autre && x.type !== 'k');
    const peutMater = pieces.some((x) => 'pqr'.includes(x.type)) || pieces.length >= 2;
    this.jeton++;
    this.terminer(peutMater
      ? { resultat: camp === 'w' ? '0-1' : '1-0', raison: L('temps écoulé', 'time out') }
      : { resultat: '½-½', raison: L('temps écoulé, mais pas assez de matériel pour mater', 'time out, but not enough material to mate') });
  }

  arreterPendule() { clearInterval(this.tic); this.tic = null; }

  // Barre d'avantage sous l'échiquier : un court calcul à PLEINE force (pas le niveau de l'adversaire),
  // lancé quand c'est mon tour ; annulé d'office si je joue avant la fin (le moteur ne fait qu'une tâche).
  async evaluer() {
    const jeton = this.jeton;
    const fen = this.chess.fen();
    const box = this.$('[data-sf-eval]');
    if (!box || this.engine?.state !== 'ready') return;
    box.classList.add('calcul');
    let r = null;
    try {
      r = await this.engine.analyze({ position: `position fen ${fen}`, movetime: 400, token: { gameId: 'partie-sf-eval', branchId: String(jeton), revision: this.chess.history().length, ply: this.chess.history().length } });
    } catch { r = null; }
    if (!this.alive || jeton !== this.jeton || this.chess.fen() !== fen || !r || r.cancelled) return;
    const score = whitePovScore(r.info?.score, fen.split(' ')[1]);
    // Gardé pour juger mon prochain coup (verdict : avant / après).
    this.evalAvant = score ? { fen, score, best: r.bestmove || null } : null;
    this.afficherEval(barreAvantage(score));
    // La bulle de mon dernier coup suit le même calcul que la barre (pas de « Égalité » d'un côté et
    // « les Noirs prennent l'avantage » de l'autre) : sa phrase est recalculée avec ce score.
    const j = this.dernierJuge;
    if (score && j && j.plyApres === this.chess.history().length) {
      const v = expliquerCoup({ ...j.args, etat: score });
      if (v && v.id === j.id) this.montrerCoup(v);
    }
  }

  // Bulle « Bon coup ✔ / Erreur ✘… » sous l'échiquier, avec le pourquoi et le meilleur coup.
  montrerCoup(v) {
    const box = this.$('[data-sf-coup]');
    if (!box) return;
    box.className = `coup-verdict sf-coup${v ? ` cv-${['meilleur', 'theorie'].includes(v.id) ? 'bon' : v.id} cv-${v.id}` : ' hidden'}`;
    if (!v) { box.innerHTML = ''; return; }
    box.innerHTML = `<p class="cv-t"><b>${esc(v.label)}</b> <span class="cv-coup">${this.mots && v.sanMots ? esc(v.sanMots) : esc(v.san)}</span></p>`
      + (v.pourquoi ? `<p class="cv-p">${esc(v.pourquoi)}</p>` : '')
      + (v.mieux ? `<p class="cv-m">${L('Mieux : ', 'Better: ')}<span class="cv-coup">${esc(v.mieux)}</span></p>` : '');
    box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  }

  // Après mon coup : un court calcul à pleine force de la nouvelle position → verdict (avant que l'ordinateur réponde).
  async jugerCoup(ev, uci, jeton, fenAvant) {
    if (this.engine?.state !== 'ready') { this.montrerCoup(null); return; }
    const fen = this.chess.fen();
    let r = null;
    // Position d'avant pas encore calculée (coup joué très vite, ou moteur prêt après le début) : on la calcule d'abord.
    if (!ev && fenAvant) {
      try {
        const r0 = await this.engine.analyze({ position: `position fen ${fenAvant}`, movetime: 300, token: { gameId: 'partie-sf-avant', branchId: String(jeton), revision: this.chess.history().length, ply: this.chess.history().length } });
        const sc = r0 && !r0.cancelled ? whitePovScore(r0.info?.score, fenAvant.split(' ')[1]) : null;
        if (sc) ev = { fen: fenAvant, score: sc, best: r0.bestmove || null };
      } catch { ev = null; }
      if (!this.alive || jeton !== this.jeton || this.chess.fen() !== fen) return;
      if (!ev) { this.montrerCoup(null); return; }
    }
    try {
      r = await this.engine.analyze({ position: `position fen ${fen}`, movetime: 300, token: { gameId: 'partie-sf-coup', branchId: String(jeton), revision: this.chess.history().length, ply: this.chess.history().length } });
    } catch { r = null; }
    if (!this.alive || jeton !== this.jeton || this.chess.fen() !== fen || !r || r.cancelled) return;
    const apres = whitePovScore(r.info?.score, fen.split(' ')[1]);
    let args = { fenAvant: ev.fen, uci, avant: ev.score, apres, meilleur: ev.best, reponse: r.bestmove, qui: this.prenom || 'ordi', mots: this.mots };
    let v = apres ? expliquerCoup(args) : null;
    // Coup jugé faible par les calculs courts : on vérifie avant de le dire. Deux calculs plus longs depuis la
    // position d'avant, l'un libre (meilleur coup), l'autre limité à mon coup (searchmoves) : mêmes conditions,
    // scores comparables. Évite les « Erreur » dus au bruit d'un calcul trop court (échanges, reprises).
    if (v && !['meilleur', 'bon'].includes(v.id) && this.engine?.state === 'ready') {
      const tok = (k) => ({ gameId: 'partie-sf-juge', branchId: String(jeton), revision: this.chess.history().length, ply: k });
      let rb = null, rj = null;
      try {
        rb = await this.engine.analyze({ position: `position fen ${ev.fen}`, movetime: 900, token: tok(1) });
        if (this.alive && jeton === this.jeton && rb && !rb.cancelled) rj = await this.engine.analyze({ position: `position fen ${ev.fen}`, movetime: 900, searchmoves: uci, token: tok(2) });
      } catch { rb = rj = null; }
      if (!this.alive || jeton !== this.jeton || this.chess.fen() !== fen) return;
      const tour = ev.fen.split(' ')[1];
      const sb = rb && !rb.cancelled ? whitePovScore(rb.info?.score, tour) : null;
      const sj = rj && !rj.cancelled ? whitePovScore(rj.info?.score, tour) : null;
      if (sb && sj) {
        const rep = rj.info?.pv?.[0] === uci && rj.info.pv[1] ? rj.info.pv[1] : r.bestmove;
        args = { fenAvant: ev.fen, uci, avant: sb, apres: sj, meilleur: rb.bestmove || ev.best, reponse: rep, qui: this.prenom || 'ordi', mots: this.mots };
        v = expliquerCoup(args) || v;
      }
    }
    if (v && ['imprecision', 'erreur'].includes(v.id)) {
      const m = new Chess(args.fenAvant).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      const theorie = coupDeTheorie({ ouv: ouverturesPretes(), elite: this.elite, fenAvant: args.fenAvant, fenApres: fen, san: m.san });
      if (theorie) { args = { ...args, theorie }; v = expliquerCoup(args) || v; }
      else {
        // Pas de la théorie ici, mais dans une ligne voisine (un seul coup précédent différent) : on le dit.
        const hist = this.chess.history({ verbose: true });
        const voisine = theorieVoisine({ ouv: ouverturesPretes(), sans: hist.map((x) => x.san), startFen: hist[0]?.before });
        if (voisine) { args = { ...args, voisine }; v = expliquerCoup(args) || v; }
      }
    }
    // Après la réponse de l'ordinateur (2 demi-coups plus loin), la barre est recalculée : la bulle suivra.
    this.dernierJuge = v ? { args, id: v.id, plyApres: this.chess.history().length + 1 } : null;
    if (v) this.notes.push({ ...v, ply: this.chess.history().length - 1, n: Math.floor((this.chess.history().length - 1) / 2) + 1 });
    this.montrerCoup(v);
    if (apres) this.afficherEval(barreAvantage(apres));
  }

  afficherEval(b) {
    const box = this.$('[data-sf-eval]');
    if (!box || !b) return;
    box.classList.remove('calcul');
    box.dataset.camp = b.camp || '';
    this.$('[data-sf-eval-blancs]').style.width = `${b.pct}%`;
    this.$('[data-sf-eval-phrase]').textContent = b.phrase;
    this.$('[data-sf-eval-num]').textContent = sansChiffres(this.niv.n) ? '' : b.num; // débutants : pas de chiffres
  }

  // Indice progressif (2026-12-17) : 1er appui, la pièce à jouer est entourée ; 2e appui, la flèche du coup. Le coup
  // vient de Stockfish à pleine force (celui de la barre d'avantage s'il est déjà calculé pour cette position).
  async donnerIndice() {
    if (this.fini || this.attente || this.chess.turn() !== this.camp) return;
    const fen = this.chess.fen();
    if (this.indice?.fen === fen) {
      if (this.indice.etape === 1) { this.indice.etape = 2; this.montrerIndice(); }
      return;
    }
    let uci = this.evalAvant?.fen === fen ? this.evalAvant.best : null;
    const jeton = this.jeton;
    if (!uci && this.engine?.state === 'ready') {
      this.status(`<span class="spinner"></span> ${L('Stockfish cherche un indice…', 'Stockfish is looking for a hint…')}`, 'player');
      let r = null;
      try { r = await this.engine.analyze({ position: `position fen ${fen}`, movetime: 600, token: { gameId: 'partie-sf-indice', branchId: String(jeton), revision: this.chess.history().length, ply: this.chess.history().length } }); } catch { r = null; }
      if (!this.alive || jeton !== this.jeton || this.chess.fen() !== fen) return;
      uci = r && !r.cancelled && r.bestmove && r.bestmove !== '(none)' ? r.bestmove : null;
    }
    if (!uci) { this.status(L('Pas d’indice pour le moment : Stockfish n’est pas prêt.', 'No hint right now: Stockfish is not ready.'), 'err'); return; }
    this.indice = { fen, uci, etape: 1 };
    this.indices++;
    this.montrerIndice();
  }

  montrerIndice() {
    const i = this.indice;
    if (!i || i.fen !== this.chess.fen()) { this.board.setHint(null); this.board.setArrows([]); return; }
    const piece = this.chess.get(i.uci.slice(0, 2));
    const noms = { p: L('ce pion', 'this pawn'), n: L('ce cavalier', 'this knight'), b: L('ce fou', 'this bishop'), r: L('cette tour', 'this rook'), q: L('ta dame', 'your queen'), k: L('ton roi', 'your king') };
    this.board.setHint(i.uci.slice(0, 2));
    if (i.etape === 2) {
      this.board.setArrows([{ from: i.uci.slice(0, 2), to: i.uci.slice(2, 4), kind: 'best' }]);
      const x = new Chess(i.fen);
      let san = '';
      try { san = x.move({ from: i.uci.slice(0, 2), to: i.uci.slice(2, 4), promotion: i.uci[4] }).san; } catch { san = ''; }
      const c = this.mots ? avecMots(san) : sanFr(san);
      this.status(L(`Indice : joue <strong>${esc(c)}</strong>.`, `Hint: play <strong>${esc(c)}</strong>.`), 'player');
      this.$('[data-indice]').textContent = `💡 ${L('Indice', 'Hint')}`;
    } else {
      this.board.setArrows([]);
      this.status(L(`Indice : regarde ${noms[piece?.type] || L('cette pièce', 'this piece')}. Touche encore « Indice » pour voir le coup.`, `Hint: look at ${noms[piece?.type] || 'this piece'}. Tap “Hint” again to see the move.`), 'player');
      this.$('[data-indice]').textContent = `💡 ${L('Voir le coup', 'Show the move')}`;
    }
  }

  dessiner() {
    const last = this.chess.history({ verbose: true }).at(-1) || null;
    this.board.setPosition(this.chess, { lastMove: last, interactive: !this.fini && !this.attente && this.chess.turn() === this.camp });
    if (this.indice && this.indice.fen !== this.chess.fen()) {
      this.indice = null;
      this.board.setHint(null);
      this.board.setArrows([]);
      const b = this.$('[data-indice]');
      if (b) b.textContent = `💡 ${L('Indice', 'Hint')}`;
    }
    const bi = this.$('[data-indice]');
    if (bi) bi.hidden = !!this.fini;
    // Partie finie : plus de « Reprendre mon coup » ni d'« Abandonner » (audit du 24 déc.).
    const br = this.$('[data-reprendre]');
    if (br) br.hidden = !!this.cadence.init || !!this.fini;
    const ba = this.$('[data-abandon]');
    if (ba) ba.hidden = !!this.fini;
    const h = this.chess.history();
    const n = Math.floor((h.length - this.debut + 1) / 2);
    const nd = (this.donnees || []).length;
    const dz = this.$('[data-mg-donnees]');
    if (dz) { dz.hidden = !!this.fini; dz.innerHTML = L(`Pièces données : <b>${nd}</b>`, `Pieces given away: <b>${nd}</b>`); }
    this.majSuivi();
    this.$('[data-coups]').textContent = L(`Coups joués dans la partie : ${n}${this.reprises ? ` · coups repris : ${this.reprises}` : ''}`, `Moves played in the game: ${n}${this.reprises ? ` · moves taken back: ${this.reprises}` : ''}`);
  }

  // Panneau du match (parcours) : menaces parées, plan coché, ou consigne de la position de départ.
  majSuivi() {
    const z = this.$('[data-pa-suivi]');
    if (!z) return;
    const o = this.match.objectif;
    const noms = { n: L('ton cavalier', 'your knight'), b: L('ton fou', 'your bishop'), r: L('ta tour', 'your rook'), q: L('ta dame', 'your queen') };
    if (o === 'menace') {
      const l = this.menaces;
      z.innerHTML = `<strong>${L('Ses menaces', 'His threats')}</strong>${l.length ? `<ul>${l.map((m) => `<li data-menace="${m.statut || 'ouverte'}">${m.statut === 'paree' ? '✓' : m.statut === 'ratee' ? '✘' : '•'} ${L(`Coup ${m.n} : il attaque ${noms[m.type]} en ${m.sq}`, `Move ${m.n}: he attacks ${noms[m.type]} on ${m.sq}`)}${m.statut === 'paree' ? L(' → paré', ' → parried') : m.statut === 'ratee' ? L(' → pas paré', ' → not parried') : L(' → à toi !', ' → your move!')}</li>`).join('')}</ul>` : `<p>${L('Pas encore de menace. Regarde chacun de ses coups !', 'No threat yet. Look at each of his moves!')}</p>`}`;
    } else if (o === 'plan') {
      const p = planFait(this.chess.history({ verbose: true }).slice(this.debut), this.camp);
      const li = (ok, t) => `<li data-plan="${ok}">${ok ? '✓' : '○'} ${t}</li>`;
      z.innerHTML = `<strong>${L('Ton plan', 'Your plan')}</strong><ul>${li(p.cav, L('Sors tes 2 cavaliers', 'Bring out both knights'))}${li(p.fous, L('Sors tes 2 fous', 'Bring out both bishops'))}${li(p.roque, L('Roque avant ton 10e coup', 'Castle before your 10th move'))}</ul>`;
    } else {
      const adv = this.depart.adv ? L(`${esc(this.prenom)} vient de jouer <b>${esc(avecMots(this.depart.adv))}</b>. `, `${esc(this.prenom)} has just played <b>${esc(avecMots(this.depart.adv))}</b>. `) : '';
      const quoi = o === 'mat2' ? L('Trouve le mat en 2 coups !', 'Find the mate in 2!') : L('Trouve l’attaque cachée qui gagne du matériel, puis garde l’avantage.', 'Find the hidden attack that wins material, then keep the advantage.');
      const fait = this.premier ? (this.premier === this.depart.solution?.[0] ? L(' ✓ Bon premier coup !', ' ✓ Good first move!') : L(' Ce n’était pas le coup de la solution : continue, la partie n’est pas finie.', ' That wasn’t the solution move: carry on, the game isn’t over.')) : '';
      z.innerHTML = `<p>${adv}${quoi}${fait}</p>`;
    }
  }

  onMove(mv) {
    if (this.fini || this.attente || !this.alive || this.chess.turn() !== this.camp) return;
    const fenAvant = this.chess.fen();
    const ev = this.evalAvant?.fen === fenAvant ? this.evalAvant : null;
    let donnee = false;
    try { donnee = estDonnee(fenAvant, mv); } catch { donnee = false; }
    let m;
    try { m = this.chess.move({ from: mv.from, to: mv.to, promotion: mv.promotion }); } catch { this.dessiner(); return; }
    if (donnee) this.donnees.push(this.chess.history().length - 1);
    if (this.match?.objectif === 'menace' && this.menaces.some((x) => !x.statut)) {
      const ply = this.chess.history().length - 1;
      this.menaces = resoudreMenaces(this.menaces, this.chess.fen(), m, this.camp).map((x, i) => (x.statut && !this.menaces[i].statut ? { ...x, plyRes: ply } : x));
    }
    if (this.premier == null && this.chess.history().length - 1 === this.debut) { this.premier = `${m.from}${m.to}${m.promotion || ''}`; this.indicesPremier = this.indices; }
    if (m.captured) this.dire('tuPrends'); else if (this.chess.inCheck()) this.dire('echec');
    if (this.pendule) {
      const sec = this.pendule.arreter();
      this.tempsCoups.push({ n: Math.floor((this.chess.history().length - 1) / 2) + 1, san: sanFr(m.san), s: sec, noir: m.color === 'b' });
      this.majPendule();
    }
    const uci = `${m.from}${m.to}${m.promotion || ''}`;
    const fin = finDePartie(this.chess);
    if (fin) {
      if (this.chess.isCheckmate()) { const v = expliquerCoup({ fenAvant, uci, avant: { type: 'mate', value: this.camp === 'w' ? 1 : -1 }, apres: { type: 'mate', value: 0 }, meilleur: uci }); if (v) { this.notes.push({ ...v, ply: this.chess.history().length - 1, n: Math.floor((this.chess.history().length - 1) / 2) + 1 }); this.montrerCoup(v); } }
      this.terminer(fin);
      return;
    }
    if (this.match?.objectif === 'dame' && m.promotion) { this.finirMatch(); return; }
    this.repondre({ ev, uci, fenAvant });
  }

  mesCoups() { return Math.ceil((this.chess.history().length - this.debut) / 2); }

  // Match du parcours débutant arrivé au bout : la partie s'arrête, Stockfish (pleine force, court calcul) donne
  // l'avantage de la position finale, puis le parcours affiche le bilan.
  async finirMatch(fin = null) {
    this.pendule?.arreter({ incrementer: false });
    this.arreterPendule();
    this.fini = true;
    this.attente = false;
    const jeton = ++this.jeton;
    const issue = fin ? pourMoi(fin.resultat, this.camp) : null;
    let cp = null;
    if (this.chess.isCheckmate()) cp = issue === 'v' ? 10000 : -10000;
    else if (fin) cp = issue === 'v' ? 10000 : issue === 'd' ? -10000 : 0;
    else if (this.engine?.state === 'ready') {
      this.status(`<span class="spinner"></span> ${L(`Fin du match : ${esc(this.prenom)} fait le bilan…`, `End of the match: ${esc(this.prenom)} is making the summary…`)}`, 'opponent');
      const fen = this.chess.fen();
      try {
        const r = await this.engine.analyze({ position: `position fen ${fen}`, movetime: 800, token: { gameId: 'partie-sf-match', branchId: String(jeton), revision: this.chess.history().length, ply: this.chess.history().length } });
        const sc = r && !r.cancelled ? whitePovScore(r.info?.score, fen.split(' ')[1]) : null;
        if (sc) cp = (sc.type === 'mate' ? (sc.value >= 0 ? 10000 : -10000) : sc.value) * (this.camp === 'w' ? 1 : -1);
      } catch { cp = null; }
    }
    if (!this.alive || jeton !== this.jeton) return;
    const dame = this.chess.history({ verbose: true }).slice(this.debut).some((m) => m.color === this.camp && m.promotion);
    if (!fin) this.noterDonnees(); // fin de partie : déjà noté par terminer()
    this.match.onFin?.({ issue, cp, donnees: this.donnees.length, coups: this.mesCoups(), mat: issue === 'v' && this.chess.isCheckmate(), dame, notes: this.notes.slice(), pgn: this.chess.history(),
      menaces: this.menaces.slice(), plan: planFait(this.chess.history({ verbose: true }).slice(this.debut), this.camp),
      premierOk: !!this.premier && this.premier === this.depart.solution?.[0], indicesPremier: this.indicesPremier, solution: this.depart.solution || null, fenDepart: this.depart.fen || null });
  }

  async repondre(juger = null) {
    const jeton = this.jeton;
    this.attente = true;
    this.dessiner();
    if (juger) {
      this.status(`<span class="spinner"></span> ${L(`${esc(this.prenom)} regarde ton coup…`, `${esc(this.prenom)} is looking at your move…`)}`, 'opponent');
      await this.jugerCoup(juger.ev, juger.uci, jeton, juger.fenAvant);
      if (!this.alive || jeton !== this.jeton) return;
    }
    this.status(`<span class="spinner"></span> ${L(`${esc(this.prenom)} réfléchit…`, `${esc(this.prenom)} is thinking…`)}`, 'opponent');
    let r = null;
    // Un ami joue d'abord ses ouvertures habituelles (amis-core), tant que la partie part du début et les suit.
    const livre = this.ami && !this.depart.fen && coupLivre(this.ami, this.chess.history());
    if (livre) {
      await new Promise((ok) => setTimeout(ok, 450));
      if (!this.alive || jeton !== this.jeton) return;
      const c = new Chess(this.chess.fen());
      const mv = c.move(livre);
      r = { bestmove: mv.from + mv.to + (mv.promotion || ''), livre: true, annonce: annonceAmi(this.ami, this.chess.history()) };
    } else if (this.engine?.state === 'ready') {
      this.pendule?.demarrer(this.camp === 'w' ? 'b' : 'w');
      try {
        r = await this.engine.analyze({ position: `position fen ${this.chess.fen()}`, movetime: this.niv.movetime, force: this.niv.force, token: { gameId: 'partie-sf', branchId: String(this.jeton), revision: this.chess.history().length, ply: this.chess.history().length } });
      } catch { r = null; }
    }
    if (!this.alive || jeton !== this.jeton) return;
    this.pendule?.arreter();
    this.attente = false;
    if (this.pendule && this.pendule.reste[this.camp === 'w' ? 'b' : 'w'] <= 0) { this.tomberDrapeau(this.camp === 'w' ? 'b' : 'w'); return; }
    if (!r || r.cancelled || !r.bestmove || r.bestmove === '(none)') {
      this.status(L(`${esc(this.prenom)} (Stockfish) n’a pas répondu. Touche « Reprendre mon coup » puis rejoue, ou réessaie dans un instant.`, `${esc(this.prenom)} (Stockfish) did not respond. Tap “Take back my move” then play again, or retry in a moment.`), 'err');
      this.dessiner();
      return;
    }
    const b = r.livre ? r.bestmove : coupOrdi(this.chess, r.bestmove, this.niv);
    const fenAvantAdv = this.chess.fen();
    const m = this.chess.move({ from: b.slice(0, 2), to: b.slice(2, 4), promotion: b[4] });
    if (this.match?.objectif === 'menace') {
      const ply = this.chess.history().length - 1;
      const n = this.mesCoups() + 1;
      for (const x of nouvellesMenaces(fenAvantAdv, this.chess.fen(), this.camp)) this.menaces.push({ ...x, n, ply });
    }
    // « Je prends » seulement pour une pièce offerte (audit 24 déc.) : pas dans un échange normal où l'on reprend.
    const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const offerte = m.captured && (!this.chess.isAttacked(m.to, this.camp) || V[m.captured] > V[m.piece]);
    if (offerte) this.dire('jePrends');
    else { const bu = this.$('[data-mg-bulle]'); if (bu) bu.textContent = r.annonce || ''; } // sinon l'ancienne phrase (« je prends… ») restait affichée
    this.dessiner();
    const fin = finDePartie(this.chess);
    if (fin) { this.terminer(fin); return; }
    if (this.match && this.mesCoups() >= (this.match.coups || 20)) { this.finirMatch(); return; }
    const joue = this.mots ? avecMots(m.san) : sanFr(m.san);
    this.status(L(`${esc(this.prenom)} a joué <strong>${esc(joue)}</strong>. À toi.`, `${esc(this.prenom)} played <strong>${esc(joue)}</strong>. Your move.`), 'player');
    this.pendule?.demarrer(this.camp);
    this.majPendule();
    this.evaluer();
  }

  reprendre() {
    if (this.fini || this.attente) return;
    // Annule la réponse de Stockfish et mon dernier coup (jamais avant la position de départ).
    let n = 0;
    while (this.chess.history().length > this.debut && (n === 0 || this.chess.turn() !== this.camp)) { this.chess.undo(); n++; if (this.chess.turn() === this.camp) break; }
    if (!n) return;
    this.notes = (this.notes || []).filter((x) => x.ply == null || x.ply < this.chess.history().length);
    this.donnees = (this.donnees || []).filter((ply) => ply < this.chess.history().length);
    const lg = this.chess.history().length;
    this.menaces = (this.menaces || []).filter((x) => x.ply < lg).map((x) => (x.plyRes != null && x.plyRes >= lg ? { sq: x.sq, type: x.type, n: x.n, ply: x.ply } : x));
    if (lg <= this.debut) { this.premier = null; this.indicesPremier = 0; }
    this.montrerCoup(null);
    this.reprises++;
    this.jeton++;
    this.dessiner();
    this.status(L('Coup repris. À toi de jouer.', 'Move taken back. Your move.'), 'player');
    this.evaluer();
  }

  terminer(fin) {
    this.pendule?.arreter({ incrementer: false });
    this.arreterPendule();
    this.majPendule();
    this.fini = true;
    this.attente = false;
    this.jeton++;
    const issue = pourMoi(fin.resultat, this.camp);
    let data = noterPartie(lire(), this.niv.n, issue);
    noterSuivi('part');
    if (issue === 'v') noterSuivi('gag');
    // Points du rang : partie vraiment jouée (au moins 5 coups chacun), 20 si gagnée, 10 sinon.
    if (this.chess.history().length - this.debut >= 10) gagner(issue === 'v' ? GAINS.partieGagnee : GAINS.partie);
    data = { ...data, dernier: { niveau: this.niv.n, camp: this.camp } };
    ecrire(data);
    this.noterDonnees();
    // Miguel tenu : au moins 10 coups à moi, aucune pièce donnée, pas perdu → la version suivante se débloque.
    const mesCoups = Math.ceil((this.chess.history().length - this.debut) / 2);
    let debloque = null;
    if (!this.ami && mesCoups >= COUPS_TENUE && !this.donnees.length && issue !== 'd') {
      const avant = lireMiguel();
      if (!avant.tenues[this.miguel.id]) {
        ecrireMiguel(noterTenue(avant, this.miguel.id, new Date().toISOString().slice(0, 10)));
        debloque = VERSIONS[VERSIONS.indexOf(this.miguel) + 1] || null;
      }
    }
    this.dire(issue === 'v' ? 'gagne' : issue === 'd' ? 'perd' : 'nulle');
    if (this.match) { this.dessiner(); this.finirMatch(fin); return; }
    const fin2 = this.onFin?.(issue);
    if (fin2?.suite) this.suite = fin2.suite;
    this.dessiner();
    if (this.chess.isCheckmate()) {
      const gagnant = this.chess.turn() === 'w' ? 'b' : 'w';
      this.afficherEval({ pct: gagnant === 'w' ? 100 : 0, phrase: L('Échec et mat', 'Checkmate'), num: '', camp: gagnant });
    } else if (fin.resultat === '1/2-1/2') this.afficherEval({ pct: 50, phrase: L('Nulle', 'Draw'), num: '', camp: null });
    const b = data.niveaux[this.niv.n];
    const conseil = niveauConseille(data, this.niv.n);
    this.status(politiquePrefs(lirePrefs()).technique ? `${ISSUE[issue]} (${esc(fin.resultat)}, ${esc(fin.raison)})` : `${ISSUE[issue]} : ${esc(fin.raison === L('abandon', 'resignation') ? L('tu as abandonné', 'you resigned') : fin.raison)}`, issue === 'v' ? 'ok' : issue === 'd' ? 'err' : '');
    this.pgn = pgnPartie(this.chess, { camp: this.camp, niveau: this.niv.n });
    const nd = this.donnees.length;
    // Bilan : le compte des pièces données n'est dit qu'une fois (dans le bilan), pas aussi dans le compteur de la partie.
    const dzFin = this.$('[data-mg-donnees]');
    if (dzFin) dzFin.hidden = true;
    this.$('[data-reprendre]')?.setAttribute('hidden', '');
    this.$('[data-abandon]')?.setAttribute('hidden', '');
    const tenueHtml = `<p class="mg-fin" data-mg-fin>${nd && this.ami ? L(`Pièces données : <b>${nd}</b>. Vise 0 !`, `Pieces given away: <b>${nd}</b>. Aim for 0!`) : nd ? L(`Pièces données : <b>${nd}</b>. Vise 0 pour « tenir » ${esc(this.miguel.nom)}.`, `Pieces given away: <b>${nd}</b>. Aim for 0 to “hold” ${esc(this.miguel.nom)}.`) : L('Aucune pièce donnée : bravo !', 'No piece given away: well done!')}${debloque ? ` <b data-mg-debloque>${L(`Tu as tenu ${esc(this.miguel.nom)} : ${esc(debloque.nom)} est débloqué !`, `You held ${esc(this.miguel.nom)}: ${esc(debloque.nom)} is unlocked!`)}</b>` : ''}</p>`;
    this.$('[data-feedback]').innerHTML = `${tenueHtml}${this.bilanHtml()}${this.tempsHtml(fin)}<p>${L(`Ton bilan au niveau ${this.niv.n} : ${b.v} ${pl(b.v, 'victoire', 'victoires')}, ${b.n} ${pl(b.n, 'nulle', 'nulles')}, ${b.d} ${pl(b.d, 'défaite', 'défaites')}.${conseil ? ` Bon bilan : essaie le niveau ${conseil} !` : ''}`, `Your record at level ${this.niv.n}: ${b.v} ${pl(b.v, 'win', 'wins')}, ${b.n} ${pl(b.n, 'draw', 'draws')}, ${b.d} ${pl(b.d, 'loss', 'losses')}.${conseil ? ` Good record: try level ${conseil}!` : ''}`)}</p>
      <div class="actions">${this.suite ? `<button type="button" class="primary" data-suite>${esc(this.suite.label)}</button>` : ''}<button type="button" class="${this.suite ? '' : 'primary'}" data-rejouer>↺ ${L('Rejouer', 'Play again')}</button>${this.onAnalyse ? `<button type="button" data-analyser>🔍 ${L('Revoir la partie coup par coup', 'Review the game move by move')}</button>` : ''}</div>`;
    this.$('[data-rejouer]').addEventListener('click', () => this.demarrer());
    this.$('[data-suite]')?.addEventListener('click', () => { const run = this.suite.run; this.finir(); run(); });
    this.$('[data-analyser]')?.addEventListener('click', () => { const san = this.chess.history(); this.finir(); this.onAnalyse(san, this.camp, L(`ta partie contre ${this.miguel.nom}${this.ami ? '' : ` (niveau ${this.niv.n})`}`, `your game against ${this.miguel.nom}${this.ami ? '' : ` (level ${this.niv.n})`}`)); });
  }

  // Pièces données dans cette partie → courbe « Pièces données » de Mes progrès (une fois par partie).
  noterDonnees() {
    if (this.donneesNotees === this.jetonPartie) return;
    this.donneesNotees = this.jetonPartie;
    ecrireMiguel(noterPartieMiguel(lireMiguel(), { donnees: this.donnees.length, coups: this.mesCoups(), date: new Date().toISOString().slice(0, 10) }));
  }

  niveauAmi() { return L(`niveau inspiré de ${this.ami.prenom}`, `level inspired by ${this.ami.prenom}`); }

  // Miguel parle (bulle au-dessus de l'échiquier) et change d'expression selon le moment.
  dire(moment) {
    const b = this.$('[data-mg-bulle]');
    if (!b) return;
    b.textContent = this.ami ? phraseAmi(this.ami, moment) : phrase(moment, this.miguel.id);
    const av = this.$('[data-mg-av]');
    if (av) av.innerHTML = profSvg(expressionDe(moment, this.miguel), { pull: this.miguel.pull, perso: this.miguel.perso });
  }

  // Bilan de mon temps (partie avec pendule) : faits mesurés, sans conseil inventé.
  tempsHtml(fin) {
    const b = this.pendule && bilanTemps(this.tempsCoups);
    if (!b) return '';
    const sec = (x) => (langue() === 'en' ? `${x.toFixed(1)} s` : `${x.toFixed(1).replace('.', ',')} s`);
    const coup = (c) => `${c.n}${c.noir ? '…' : '.'} ${esc(c.san)}`;
    const perdu = /temps|time/.test(fin?.raison || '') && pourMoi(fin.resultat, this.camp) === 'd';
    return `<div class="sf-temps" data-sf-temps>
      <p><strong>${L('Ton temps', 'Your time')} (${esc(this.cadence.id)})${L(' :', ':')}</strong> ${L(`${formatPendule(b.total * 1000)} au total, ${sec(b.moy)} par coup en moyenne.`, `${formatPendule(b.total * 1000)} in total, ${sec(b.moy)} per move on average.`)}${perdu ? ` <b>${L('Tu as perdu au temps.', 'You lost on time.')}</b>` : ''}</p>
      <p class="small">${L('Tes plus longues réflexions :', 'Your longest thinks:')} ${b.longs.map((c) => `${coup(c)} (${sec(c.s)})`).join(' · ')}${b.rapides ? L(` · ${b.rapides} ${pl(b.rapides, 'coup joué', 'coups joués')} en moins de 2 s`, ` · ${b.rapides} ${pl(b.rapides, 'move', 'moves')} played in under 2 s`) : ''}.</p>
    </div>`;
  }

  // Bilan de mes coups (fin de partie) : les catégories, puis mes erreurs à revoir (pourquoi + meilleur coup).
  bilanHtml() {
    const notes = this.notes || [];
    if (!notes.length) return '';
    const b = bilanCoups(notes);
    const part = [
      b.meilleur && L(`★ ${b.meilleur} meilleur${b.meilleur > 1 ? 's' : ''} coup${b.meilleur > 1 ? 's' : ''}`, `★ ${b.meilleur} best move${b.meilleur > 1 ? 's' : ''}`),
      b.bon && L(`✔ ${b.bon} bon${b.bon > 1 ? 's' : ''} coup${b.bon > 1 ? 's' : ''}`, `✔ ${b.bon} good move${b.bon > 1 ? 's' : ''}`),
      b.theorie && L(`📖 ${b.theorie} coup${b.theorie > 1 ? 's' : ''} de théorie`, `📖 ${b.theorie} book move${b.theorie > 1 ? 's' : ''}`),
      b.imprecision && L(`?! ${b.imprecision} imprécision${b.imprecision > 1 ? 's' : ''}`, `?! ${b.imprecision} inaccurac${b.imprecision > 1 ? 'ies' : 'y'}`),
      b.erreur && L(`✘ ${b.erreur} erreur${b.erreur > 1 ? 's' : ''}`, `✘ ${b.erreur} mistake${b.erreur > 1 ? 's' : ''}`),
      b.gaffe && L(`✘✘ ${b.gaffe} gaffe${b.gaffe > 1 ? 's' : ''}`, `✘✘ ${b.gaffe} blunder${b.gaffe > 1 ? 's' : ''}`),
    ].filter(Boolean);
    const fautes = notes.filter((x) => !['meilleur', 'bon', 'theorie'].includes(x.id));
    const liste = fautes.map((x) => `<li><span class="cv-coup">${esc(x.n)}. ${esc(x.san)}</span> — <b>${esc(x.label)}</b>${x.pourquoi ? ` ${esc(x.pourquoi)}` : ''}${x.mieux ? ` ${L('Mieux :', 'Better:')} <span class="cv-coup">${esc(x.mieux)}</span>` : ''}</li>`).join('');
    return `<div class="sf-bilan" data-sf-bilan>
      <p><strong>${L('Tes coups :', 'Your moves:')}</strong> ${part.map(esc).join(' · ')}</p>
      ${this.indices ? `<p class="sf-indice-n">${L(`💡 ${this.indices} ${pl(this.indices, 'coup joué avec un indice', 'coups joués avec un indice')}.`, `💡 ${this.indices} ${pl(this.indices, 'move played with a hint', 'moves played with a hint')}.`)}</p>` : ''}
      ${fautes.length ? `<details class="en-savoir-plus"><summary>${L(`Revoir mes coups à corriger (${fautes.length})`, `Review the moves to fix (${fautes.length})`)}</summary><ol class="sf-fautes">${liste}</ol></details>` : `<p>${L('Partie propre : aucune erreur, bravo !', 'Clean game: no mistakes, well done!')}</p>`}
    </div>`;
  }

  finir() {
    this.arreterPendule();
    if (!this.alive) return;
    this.alive = false;
    this.jeton++;
    this.onDone?.();
  }

  destroy() { this.alive = false; this.arreterPendule(); }
}
