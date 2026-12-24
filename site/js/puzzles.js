// « Problèmes du jour » (ex-« Tactique anti-tunnel ») dans l'application : 10 problèmes Lichess du thème du jour, joués sur
// l'échiquier de BlitzRefute. Le dernier coup adverse est rejoué sous tes yeux (habitude « son coup
// d'abord ») ; coup faux : la pièce ne bouge pas, bulle d'explication ; « Voir la solution » rejoue
// la suite de Lichess. Problème réussi = résolu sans erreur ni solution affichée.
import { sons } from './sons.js';
import { phrase, indiceCoup } from './ton-core.js';
import { noter as noterSuivi } from './progres-core.js';
import { gagner, GAINS } from './succes-core.js';
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { sanFr } from './analysis.js';
import { avecMots } from './notation-core.js';
import { lire as lirePrefs } from './prefs-core.js';
import { urlProbleme, lireProbleme, verdict, bilan, N_PROBLEMES, choisirLocal, lireLocal } from './puzzles-core.js';
import { langue } from './i18n.js';
import { lire as lireRevanche, ecrire as ecrireRevanche, noterRate, entreeDe } from './revanche-core.js';
import { profHtml, profExpression } from './prof.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Banque locale d'un thème (« mix » pour le mélange), lue une fois ; absente → [] (API Lichess seule).
const banques = new Map();
export function chargerBanque(theme) {
  if (!banques.has(theme)) {
    banques.set(theme, fetch(`./data/problemes/${encodeURIComponent(theme)}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (Array.isArray(j?.problemes) ? j.problemes : []))
      .catch(() => { banques.delete(theme); return []; }));
  }
  return banques.get(theme);
}

const toObj = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

export class PuzzleRunner {
  // theme : { id, nom, url } (routine-core THEMES) ; queue : file Lichess (une requête à la fois).
  // difficulty : valeur ou fonction (problèmes par thème : selon le classement à jour) ;
  // onResultat(p, reussi) → texte affiché (ex. évolution du classement) ; note : texte du panneau.
  // niveaux : { liste: [{ id, nom }], valeur: () => id, onChange(id) } → boutons de niveau dans le panneau
  // (le problème suivant suit le nouveau niveau).
  // parcours : parcours débutant, où un problème terminé avec de l'aide compte quand même (messages adaptés).
  // Débutant (parcours, ou niveau sous 800) : pas de chiffre de difficulté, coups écrits en mots (audit 24 déc.).
  petit() { const p = lirePrefs(); return this.parcours || (p ? p.level <= 2 : false); }

  constructor({ el, queue, theme, n = N_PROBLEMES, sansFin = false, difficulty = 'easiest', chrono = 0, onDone, onResultat = null, note = null, titre = null, vus = [], niveaux = null, parcours = false, probleme = null, annonce = '', onAnalyser = null, liste = null }) {
    this.liste = liste; // entrées de banque imposées, dans l'ordre (« Ta revanche » : revoir les ratés)
    this.iListe = 0;
    this.probleme = probleme; // entrée de banque imposée (Problème du jour)
    this.annonce = annonce; // phrase de Miguel avant le problème (« Mat en 3. »)
    this.niveaux = niveaux;
    this.parcours = parcours;
    this.onResultat = onResultat;
    this.onAnalyser = onAnalyser; // Problème du jour : « Analyser avec Stockfish » une fois le problème fini
    this.note = note;
    this.titre = titre;
    this.chrono = chrono; // secondes par problème (0 = sans chrono) ; temps écoulé = raté
    this.difficulty = difficulty;
    this.el = el;
    this.queue = queue;
    this.theme = theme;
    this.n = n;
    this.sansFin = sansFin; // pas de « / n » affiché : on s'arrête avec « Terminer »
    this.onDone = onDone;
    this.vus = new Set(vus); // problèmes déjà vus (séance, et historique des problèmes par thème)
    this.seance = new Set(); // problèmes de cette séance seulement
    this.resultats = [];
    this.alive = true;
    this.layout();
    this.prochain = this.charger();
    this.suivant();
  }

  $(s) { return this.el.querySelector(s); }
  later(fn, ms) { setTimeout(() => { if (this.alive) fn(); }, ms); }

  layout() {
    this.el.innerHTML = `<div class="train-layout drill" data-puzzles>
      <section>
        ${profHtml('<div class="train-status" data-status></div>')}
        ${this.chrono ? '<div class="drill-timer" data-timer><span></span></div>' : ''}
        <div class="board-wrap" data-board></div>
        <div class="actions">
          <button type="button" data-solution>💡 ${L('Voir la solution', 'Show solution')}</button>
          <button type="button" class="primary" data-next hidden>${L('Problème suivant →', 'Next puzzle →')}</button>
          <button type="button" data-quit>${L('Terminer', 'Finish')}</button>
        </div>
      </section>
      <section class="card train-panel">
        <h2>${esc(this.titre || L(`🧩 Tactique : ${this.theme.nom}`, `🧩 Tactics: ${this.theme.nom}`))}</h2>
        <p class="small"><strong>${L('Son coup d’abord :', 'Their move first:')}</strong> ${L('regarde le coup qu’il vient de jouer (surligné). Qu’a-t-il changé ? Puis trouve le meilleur coup.', 'look at the move they just played (highlighted). What did it change? Then find the best move.')}</p>
        ${this.niveaux ? `<div class="sf-niveaux" role="group" aria-label="${L('Niveau', 'Level')}" data-pb-niveaux>${this.niveaux.liste.map((n) => `<button type="button" class="chip" data-pb-niveau="${n.id}" aria-pressed="${n.id === this.niveaux.valeur()}">${esc(n.nom)}</button>`).join('')}</div>` : ''}
        <div data-head class="small"></div>
        <div data-feedback class="small"></div>
        <p class="muted tiny">${esc(this.note || L('Problèmes de la base Lichess (licence CC0). Niveau et chrono réglables dans ton plan du jour. Ils ne comptent pas pour ton classement Lichess.', 'Puzzles from the Lichess database (CC0 licence). Level and timer can be set in the routine. They don’t count for your Lichess rating.'))}</p>
      </section>
    </div>`;
    this.board = new Board(this.$('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => this.onMove(mv) });
    this.$('[data-quit]').addEventListener('click', () => this.finir());
    this.$('[data-next]').addEventListener('click', () => this.suivant());
    this.$('[data-solution]').addEventListener('click', () => this.montrerSolution());
    const chips = this.el.querySelectorAll('[data-pb-niveau]');
    chips.forEach((b) => b.addEventListener('click', () => {
      this.niveaux.onChange(b.dataset.pbNiveau);
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      // Le problème déjà préparé était de l'ancien niveau : on en prépare un autre.
      if (this.cur && this.resultats.length + 1 < this.n) { this.prochain = this.charger(); this.prochain.catch(() => {}); }
    }));
  }

  // Miguel parle au-dessus de l'échiquier : déçu (gentil) après une erreur, bravo (petit saut) après une réussite.
  status(t, cls = '', expr = cls === 'err' ? 'decu' : cls === 'ok' ? 'bravo' : 'content') {
    const s = this.$('[data-status]');
    s.className = `train-status ${cls}`;
    s.innerHTML = `<span>${t}</span>`;
    profExpression(this.el, expr);
  }

  // Un problème pas encore vu, TOUJOURS au niveau demandé (audit du 2026-12-05) :
  // 1. banque locale, niveau demandé, jamais vu (aucune requête réseau) ;
  // 2. API Lichess au même niveau (paramètre `difficulty`) ;
  // 3. Lichess injoignable → banque locale, même niveau, déjà vu autrefois (pas dans cette séance) ;
  // 4. en dernier recours seulement, un niveau voisin (jamais vu, puis pas dans cette séance).
  async charger() {
    const diff = () => (typeof this.difficulty === 'function' ? this.difficulty() : this.difficulty);
    if (this.probleme) {
      const p = lireLocal(this.probleme);
      if (p) return p;
    }
    if (this.liste) {
      const p = lireLocal(this.liste[this.iListe++]);
      if (p) return p;
      throw new Error(L('Problème introuvable.', 'Puzzle not found.'));
    }
    const banque = await chargerBanque(this.theme.id);
    const local = (exclus, voisines = false) => {
      const p = choisirLocal(banque, diff(), exclus, Math.random, voisines);
      if (p) { this.vus.add(p.id); this.seance.add(p.id); }
      return p;
    };
    const p0 = local(this.vus);
    if (p0) return p0;
    try {
      for (let essai = 0; essai < 3; essai++) {
        const r = await this.queue.run(urlProbleme(this.theme.id, diff()), { headers: { accept: 'application/json' } });
        if (!r.res.ok) throw new Error(L(`Lichess : erreur ${r.res.status}`, `Lichess: error ${r.res.status}`));
        const p = lireProbleme(await r.res.json());
        if (p && !this.vus.has(p.id)) { this.vus.add(p.id); this.seance.add(p.id); return p; }
      }
      throw new Error(L('Lichess n’a pas renvoyé de nouveau problème.', 'Lichess did not return a new puzzle.'));
    } catch (err) {
      const p = local(this.seance) || local(this.vus, true) || local(this.seance, true);
      if (p) return p;
      throw err;
    }
  }

  async suivant() {
    this.$('[data-next]').hidden = true;
    this.$('[data-solution]').hidden = false;
    this.$('[data-feedback]').innerHTML = '';
    this.board.hideBubble();
    this.board.setArrows([]);
    if (this.resultats.length >= this.n) { this.finir(); return; }
    this.status(L('Chargement du problème…', 'Loading puzzle…'));
    let p;
    try { p = await this.prochain; } catch (err) { if (this.alive) this.erreur(err); return; }
    if (!this.alive) return;
    if (this.resultats.length + 1 < this.n) { this.prochain = this.charger(); this.prochain.catch(() => {}); }
    this.p = p;
    // pret : le coup adverse a été rejoué (avant, « Voir la solution » jouait la solution sur la mauvaise
    // position et cassait le problème : audit du 2026-12-05).
    const c = { i: 0, erreurs: 0, vu: false, fini: false, pret: false };
    this.cur = c;
    this.$('[data-solution]').disabled = true;
    this.chess = new Chess(p.fenAvant);
    this.board.setOrientation(new Chess(p.fen).turn());
    this.$('[data-head]').innerHTML = `<p><strong>${L('Problème', 'Puzzle')} ${this.resultats.length + 1}${this.sansFin ? '' : ` / ${this.n}`}</strong>${p.rating && !this.petit() ? ` · ${L('difficulté', 'difficulty')} ${esc(p.rating)}` : ''} · <a href="${esc(p.url)}" target="_blank" rel="noopener">${L('voir sur Lichess ↗', 'view on Lichess ↗')}</a></p>`;
    this.board.setPosition(this.chess, {});
    this.status((this.annonce ? `<strong>${esc(this.annonce)}</strong> ` : '') + L('Regarde son coup…', 'Watch their move…'));
    this.later(() => this.jouerSonCoup(c), 700);
  }

  // Le coup adverse du problème, rejoué une seule fois (après 700 ms, ou tout de suite si on demande la solution).
  jouerSonCoup(c) {
    if (c !== this.cur || c.pret) return;
    c.pret = true;
    const p = this.p;
    this.$('[data-solution]').disabled = false;
    this.chess.move(p.dernier);
    if (c.fini) return;
    this.dessiner(true);
    this.status((this.annonce ? `<strong>${esc(this.annonce)}</strong> ` : '') + L(`Il a joué <strong>${esc(this.petit() ? avecMots(p.dernier.san) : sanFr(p.dernier.san))}</strong>. À toi : trouve le meilleur coup.`, `They played <strong>${esc(this.petit() ? avecMots(p.dernier.san) : sanFr(p.dernier.san))}</strong>. Your turn: find the best move.`), 'player');
    this.lancerChrono();
  }

  // ---------- Chrono (option de la routine) ----------
  lancerChrono() {
    this.arreterChrono();
    if (!this.chrono) return;
    const c = this.cur;
    const t0 = performance.now();
    const bar = this.$('[data-timer]');
    this.timer = setInterval(() => {
      if (!this.alive || this.cur !== c || c.fini) { this.arreterChrono(); return; }
      const left = Math.max(0, 1 - (performance.now() - t0) / (this.chrono * 1000));
      bar.querySelector('span').style.width = `${Math.round(left * 100)}%`;
      bar.classList.toggle('low', left < 0.3);
      if (left <= 0) {
        this.arreterChrono();
        c.horsTemps = true;
        this.status(L('⏱ Temps écoulé : il ne compte pas comme réussi, mais finis-le ou regarde la solution, tu retiendras le motif.', '⏱ Time’s up: it won’t count as solved, but finish it or look at the solution to learn the pattern.'), 'err');
      }
    }, 100);
  }

  arreterChrono() { clearInterval(this.timer); this.timer = null; }

  dessiner(interactive) {
    const last = this.chess.history({ verbose: true }).at(-1) || null;
    this.board.setPosition(this.chess, { lastMove: last, interactive });
  }

  onMove(mv) {
    const c = this.cur;
    if (!c || c.fini || !this.alive) return;
    const uci = `${mv.from}${mv.to}${mv.promotion || ''}`;
    const v = verdict(this.chess.fen(), uci, this.p.solution, c.i);
    if (v === 'ko') {
      c.erreurs++;
      this.dessiner(true);
      this.board.flashError(mv.to, c.erreurs === 1
        ? L('Pas le bon coup. Regarde ce que menace la dernière pièce qu’il a jouée, et ce qui est en prise.', 'Not the right move. Look at what the last piece they moved threatens, and what is hanging.')
        : L('Toujours pas. Tu peux réessayer ou « Voir la solution ».', 'Still not. You can try again or “Show solution”.'));
      this.nTon = (this.nTon || 0) + 1;
      const sol = this.p.solution[c.i];
      this.status(c.erreurs === 1
        ? `${phrase('erreur', this.nTon, langue())} ${sol ? indiceCoup(this.chess.fen(), sol, langue()) : ''}`.trim()
        : L('Tu y es presque : réessaie, ou regarde la solution. C’est comme ça qu’on apprend les motifs.', 'You’re close: try again, or look at the solution. That’s how you learn the patterns.'), 'err');
      return;
    }
    this.chess.move(toObj(uci));
    c.i++;
    if (v === 'mat' || c.i >= this.p.solution.length) { this.dessiner(false); this.reussi(); return; }
    this.dessiner(false);
    this.board.showBubble(L('✔ Bien vu !', '✔ Well spotted!'), 'ok');
    this.later(() => this.jouerReponse(), 450);
  }

  jouerReponse() {
    const c = this.cur;
    this.chess.move(toObj(this.p.solution[c.i]));
    c.i++;
    this.dessiner(true);
    this.status(L('Continue : quel est le coup suivant ?', 'Keep going: what is the next move?'), 'player');
  }

  reussi() {
    const c = this.cur;
    c.fini = true;
    this.arreterChrono();
    const ok = !c.erreurs && !c.vu && !c.horsTemps;
    this.resultats.push({ id: this.p.id, reussi: ok });
    this.annoncer(ok);
    if (ok) { sons.reussite(); gagner(GAINS.probleme); }
    this.status(ok ? L('✔ Résolu du premier coup !', '✔ Solved on the first try!') : this.parcours ? L('✔ Résolu avec de l’aide : il compte quand même pour ton parcours.', '✔ Solved with some help: it still counts for your path.') : c.horsTemps && !c.erreurs ? L('✔ Trouvé ! Après le temps, il ne compte pas comme réussi, mais tu as appris le motif.', '✔ Found it! After the time limit it doesn’t count as solved, but you learned the pattern.') : L('✔ Trouvé ! Après une erreur, il ne compte pas comme réussi, mais tu as appris le motif.', '✔ Found it! After a mistake it doesn’t count as solved, but you learned the pattern.'), ok ? 'ok' : '');
    this.board.showBubble(ok ? L('✔ Résolu !', '✔ Solved!') : L('✔ Résolu', '✔ Solved'), 'ok');
    this.finProbleme();
  }

  async montrerSolution() {
    const c = this.cur;
    if (!c || c.fini) return;
    c.vu = true;
    c.fini = true;
    if (!c.pret) this.jouerSonCoup(c);
    this.arreterChrono();
    this.$('[data-solution]').hidden = true;
    const sans = [];
    while (c.i < this.p.solution.length && this.alive) {
      const m = this.chess.move(toObj(this.p.solution[c.i]));
      sans.push(sanFr(m.san));
      c.i++;
      this.dessiner(false);
      this.board.setArrows([{ from: m.from, to: m.to, kind: 'best' }]);
      await new Promise((r) => setTimeout(r, 700));
    }
    if (!this.alive) return;
    this.resultats.push({ id: this.p.id, reussi: false });
    this.status(this.parcours ? L('Solution affichée : regarde bien l’idée, ce problème compte quand même pour ton parcours.', 'Solution shown: look closely at the idea, this puzzle still counts for your path.') : L('Solution affichée : ce problème compte comme raté.', 'Solution shown: this puzzle counts as failed.'), '', 'reflechit');
    this.$('[data-feedback]').innerHTML = `<p>${L('Solution :', 'Solution:')} <strong>${esc(sans.join(' '))}</strong></p>`;
    this.annoncer(false);
    this.finProbleme();
  }

  // Résultat d'un problème transmis à l'appelant (classement des problèmes par thème).
  annoncer(reussi) {
    noterSuivi('pb'); // « Mes progrès » : un problème de plus aujourd'hui
    // Raté : gardé pour « Ta revanche » (sauf quand on revoit justement les ratés d'un tour).
    if (!reussi && !this.liste) { const e = entreeDe(this.p); if (e) ecrireRevanche(noterRate(lireRevanche(), e)); }
    const t = this.onResultat?.(this.p, reussi);
    if (t) this.$('[data-feedback]').insertAdjacentHTML('beforeend', `<p class="puz-classement">${esc(t)}</p>`);
  }

  finProbleme() {
    this.$('[data-solution]').hidden = true;
    const b = this.$('[data-next]');
    b.hidden = false;
    b.textContent = this.resultats.length >= this.n ? L('Voir mon bilan →', 'See my summary →') : L('Problème suivant →', 'Next puzzle →');
    if (this.onAnalyser && !this.$('[data-puz-analyser]')) {
      b.insertAdjacentHTML('afterend', `<button type="button" data-puz-analyser>${L('Analyser avec Stockfish', 'Analyse with Stockfish')}</button>`);
      this.$('[data-puz-analyser]').addEventListener('click', () => { const p = this.p; this.finir(); this.onAnalyser(p); });
    }
    b.focus({ preventScroll: true });
  }

  // Lichess ne répond pas (hors connexion, service en panne) : pas d'échiquier vide, mais le message, la
  // solution de repli et un bouton pour réessayer, tout en haut de l'écran.
  erreur(err) {
    this.status(L('Problèmes indisponibles pour le moment.', 'Puzzles unavailable for now.'), 'err');
    this.$('[data-solution]').hidden = true;
    const board = this.$('[data-board]');
    board.hidden = true;
    board.insertAdjacentHTML('afterend', `<div class="errbox puz-indispo" data-puz-indispo>
      <p>${L('Les problèmes viennent de Lichess, qui ne répond pas en ce moment', 'Puzzles come from Lichess, which isn’t responding right now')}${err?.message ? ` (${esc(String(err.message).replace(/\.$/, ''))})` : ''}. ${L('Vérifie ta connexion Internet, puis réessaie.', 'Check your Internet connection, then try again.')}</p>
      <div class="actions"><button type="button" class="primary" data-puz-reessayer>${L('↻ Réessayer', '↻ Try again')}</button>
      <a class="btn-like" href="${esc(this.theme.url || `https://lichess.org/training/${this.theme.id}`)}" target="_blank" rel="noopener">${L(`Faire « ${esc(this.theme.nom)} » sur Lichess ↗`, `Do “${esc(this.theme.nom)}” on Lichess ↗`)}</a></div>
    </div>`);
    this.$('[data-puz-reessayer]').addEventListener('click', () => {
      this.$('[data-puz-indispo]')?.remove();
      board.hidden = false;
      this.prochain = this.charger();
      this.prochain.catch(() => {});
      this.suivant();
    });
  }

  finir() {
    if (!this.alive) return;
    this.alive = false;
    this.arreterChrono();
    this.onDone(bilan(this.resultats));
  }

  destroy() { this.alive = false; }
}
