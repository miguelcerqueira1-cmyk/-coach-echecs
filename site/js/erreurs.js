// « Corrige tes erreurs » (S'entraîner → Problèmes) : résumé, analyse des 10 dernières parties, exercice.
// Maquette validée https://claude.ai/artifact/8fgRmoXkvPJSDXoPHeAWiC. Logique pure : erreurs-core.js.
// Le moteur ne fait qu'un calcul à la fois : l'analyse avance tant que l'écran « Corrige tes erreurs » est ouvert,
// et reprend où elle en était quand on y revient.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { langue, pl } from './i18n.js';
import { profHtml, profExpression } from './prof.js';
import { sanFr } from './analysis.js';
import { lire, ecrire, compte, aFaire, marquer, verdict, entreeRevanche, aAnalyser } from './erreurs-core.js';
import { LIMITES } from './quota-core.js';
import { lire as lireRevanche, ecrire as ecrireRevanche, noterRate } from './revanche-core.js';
import { lire as lireProblemes } from './problemes-core.js';
import { gagner, GAINS } from './succes-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sanL = (s) => (langue() === 'en' ? s : sanFr(s));
const toObj = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const LIMITES_JOUR = LIMITES.erreurs;
const numero = (i) => `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '…'}`;
const NOMS = { erreur: () => L('Erreur', 'Mistake'), cadeau: () => L('Cadeau manqué', 'Missed gift'), mat: () => L('Mat raté', 'Missed mate') };

// Ligne du menu Problèmes.
export function sousTitreMenu() {
  const n = compte(lire()).total;
  return n ? L(`${n} ${pl(n, 'position tirée', 'positions tirées')} de tes parties`, `${n} ${pl(n, 'position', 'positions')} from your games`)
    : L('Tes erreurs deviennent des exercices', 'Your mistakes become exercises');
}

// État de l'analyse (partagé entre les affichages de la vue) : null | { fait, total, enCours }.
let analyse = null;

export function vueHtml({ pro, reste, parties = null }) {
  const c = compte(lire());
  const a = parties ? aAnalyser(parties.games, parties.cache) : null;
  const sansParties = parties && !parties.games.length;
  const bulle = sansParties
    ? L('Je n’ai pas encore tes parties. Ajoute ton pseudo Lichess ou Chess.com dans <b>Mes parties</b> : je chercherai les moments où tu pouvais mieux faire.', 'I don’t have your games yet. Add your Lichess or Chess.com username in <b>My games</b>: I’ll find the moments where you could have done better.')
    : analyse?.enCours ? L('Je regarde tes parties avec Stockfish… Garde cet écran ouvert : l’analyse s’arrête si tu le quittes, et reprend quand tu reviens.', 'I’m going through your games with Stockfish… Keep this screen open: the analysis pauses if you leave, and picks up when you come back.')
      : c.total ? L(`Dans tes parties, Stockfish a trouvé <b>${c.total} ${pl(c.total, 'moment', 'moments')}</b> où tu pouvais mieux faire. On les rejoue !`, `In your games, Stockfish found <b>${c.total} ${pl(c.total, 'moment', 'moments')}</b> where you could have done better. Let’s replay them!`)
        : a?.restantes.length ? L('Analyse tes dernières parties : chaque moment où tu pouvais mieux faire deviendra un exercice.', 'Analyse your latest games: every moment where you could have done better becomes an exercise.')
          : L('Rien à corriger pour l’instant dans tes parties analysées. Joue, puis reviens !', 'Nothing to fix for now in your analysed games. Play, then come back!');
  const boite = (n, t) => `<div><b>${n}</b><small>${t}</small></div>`;
  const quota = pro ? '' : `<p class="er-quota small muted" data-er-quota>${L(`Gratuit : ${LIMITES_JOUR} par jour (${LIMITES_JOUR - reste} / ${LIMITES_JOUR} aujourd’hui) · Pro : sans limite`, `Free: ${LIMITES_JOUR} a day (${LIMITES_JOUR - reste} / ${LIMITES_JOUR} today) · Pro: unlimited`)}</p>`;
  let ana = '';
  if (a && a.dernieres.length) {
    const nb = a.dernieres.length;
    if (analyse?.enCours) {
      const pct = Math.round((100 * analyse.fait) / Math.max(1, analyse.total));
      ana = `<div class="er-ana" data-er-ana><b>${L(`Analyse en cours : ${analyse.fait} / ${analyse.total} ${pl(analyse.total, 'partie', 'parties')}`, `Analysis in progress: ${analyse.fait} / ${analyse.total} ${pl(analyse.total, 'game', 'games')}`)}</b><span class="pb-barre" aria-hidden="true"><span style="width:${pct}%"></span></span></div>`;
    } else if (a.restantes.length) {
      ana = `<button type="button" class="er-ana er-ana-btn" data-er-analyser><b>${L(`Analyser mes ${nb} dernières parties`, `Analyse my last ${nb} games`)}</b><small>${L(`Stockfish, sur ton appareil · ${a.restantes.length} ${pl(a.restantes.length, 'partie', 'parties')} pas encore ${pl(a.restantes.length, 'analysée', 'analysées')}`, `Stockfish, on your device · ${a.restantes.length} ${pl(a.restantes.length, 'game', 'games')} not analysed yet`)}</small></button>`;
    } else ana = `<p class="small muted er-ana-ok">${L(`Tes ${nb} dernières parties sont analysées.`, `Your last ${nb} games are analysed.`)}</p>`;
  }
  return `<section class="card hub-card er-hub" data-erreurs>
    ${profHtml(`<p class="er-bulle">${bulle}</p>`)}
    ${c.total ? `<div class="er-compte">${boite(c.erreur, L(pl(c.erreur, 'erreur ou gaffe', 'erreurs et gaffes'), pl(c.erreur, 'mistake or blunder', 'mistakes and blunders')))}${boite(c.cadeau, L(pl(c.cadeau, 'cadeau manqué', 'cadeaux manqués'), pl(c.cadeau, 'missed gift', 'missed gifts')))}${boite(c.mat, L(pl(c.mat, 'mat raté', 'mats ratés'), pl(c.mat, 'missed mate', 'missed mates')))}</div>
    <button type="button" class="primary er-go" data-er-go>${L('Commencer', 'Start')}</button>${quota}` : ''}
    ${sansParties ? `<p class="actions"><a class="btn-like primary" href="#/parties">${L('Ouvrir Mes parties', 'Open My games')}</a></p>` : ''}
    ${ana}
    <p class="muted tiny">${L('Positions tirées de tes vraies parties, analysées par Stockfish. Un coup presque aussi bon que celui de Stockfish est accepté aussi. Une position ratée part dans « Ta revanche ».', 'Positions from your real games, analysed by Stockfish. A move almost as good as Stockfish’s is accepted too. A missed position goes to “Your revenge”.')}</p>
  </section>`;
}

// Analyse des dernières parties, une par une, tant que actif() est vrai. onProgres() : redessiner la vue.
export async function analyserDernieres(page, { actif, onProgres }) {
  if (analyse?.enCours) return;
  const games = await page.partiesPourErreurs();
  const { restantes, dernieres } = aAnalyser(games, page.cache);
  if (!restantes.length) return;
  analyse = { fait: dernieres.length - restantes.length, total: dernieres.length, enCours: true };
  onProgres();
  try {
    for (const g of restantes) {
      if (!actif()) break;
      const fini = await page.analyserFond(g, actif);
      if (!fini) break;
      analyse.fait++;
      if (actif()) onProgres();
    }
  } catch { /* moteur indisponible : on s'arrête, reprise au prochain appui */ }
  analyse = { ...analyse, enCours: false };
  if (actif()) onProgres();
}

// Exercice : la position juste avant ton coup dans la partie. 2 essais, puis la solution.
export class ErreursRunner {
  constructor({ el, engine, liste, onResultat = () => {}, onDone }) {
    this.el = el;
    this.engine = engine;
    this.liste = liste;
    this.k = 0;
    this.onResultat = onResultat;
    this.onDone = onDone;
    this.alive = true;
    this.layout();
    this.suivant();
  }

  $(s) { return this.el.querySelector(s); }

  layout() {
    this.el.innerHTML = `<div class="train-layout drill er-ex" data-er-ex>
      <section>
        <p class="er-ctx small" data-er-ctx></p>
        ${profHtml('<div class="train-status" data-status></div>')}
        <div class="board-wrap" data-board></div>
        <div class="actions">
          <button type="button" data-er-indice>${L('Indice', 'Hint')}</button>
          <button type="button" data-er-solution>${L('Voir la solution', 'Show solution')}</button>
          <button type="button" class="primary" data-er-suivant hidden>${L('Suivant →', 'Next →')}</button>
          <a class="btn-like" data-er-partie hidden target="_blank" rel="noopener">${L('Voir dans ma partie', 'See in my game')}</a>
          <button type="button" data-quit>${L('Terminer', 'Finish')}</button>
        </div>
      </section>
    </div>`;
    this.board = new Board(this.$('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => this.jouer(mv) });
    this.$('[data-quit]').addEventListener('click', () => this.finir());
    this.$('[data-er-suivant]').addEventListener('click', () => this.suivant());
    this.$('[data-er-solution]').addEventListener('click', () => this.terminer(false, null));
    this.$('[data-er-indice]').addEventListener('click', () => { if (this.e) { this.board.setHint(this.e.best.slice(0, 2)); this.indice = true; } });
  }

  status(t, cls = '', expr = cls === 'err' ? 'decu' : cls === 'ok' ? 'bravo' : 'content') {
    const s = this.$('[data-status]');
    s.className = `train-status ${cls}`;
    s.innerHTML = `<span>${t}</span>`;
    profExpression(this.el, expr);
  }

  suivant() {
    if (!this.alive) return;
    const e = this.liste[this.k];
    if (!e) { this.finir(); return; }
    this.k++;
    this.e = e;
    this.essais = 0;
    this.indice = false;
    this.fini = false;
    this.chess = new Chess(e.fen);
    const d = e.dernier;
    this.board.setOrientation(e.couleur);
    this.board.setArrows([]);
    this.board.setPosition(this.chess, { lastMove: toObj(d), interactive: true });
    const date = e.ctx.date ? new Date(e.ctx.date).toLocaleDateString(langue() === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short' }) : '';
    this.$('[data-er-ctx]').innerHTML = `<span>${[e.ctx.adv ? L(`Contre <b>${esc(e.ctx.adv)}</b>`, `Against <b>${esc(e.ctx.adv)}</b>`) : '', esc(e.ctx.speed), esc(date)].filter(Boolean).join(' · ')}</span><span class="er-etq er-${e.type}">${NOMS[e.type]()}</span> <span class="muted">${this.k} / ${this.liste.length}</span>`;
    const avant = new Chess(e.fenAvant).move(toObj(d));
    const coupAdv = `${numero(e.i - 1)}${sanL(avant.san)}`;
    const joue = `${e.ctx.coup}${sanL(e.joue)}`;
    const t = {
      erreur: L(`Ton adversaire vient de jouer <b>${coupAdv}</b>. Dans la partie, tu as joué ${joue}, une erreur. <b>Trouve mieux !</b>`, `Your opponent just played <b>${coupAdv}</b>. In the game, you played ${joue}, a mistake. <b>Find better!</b>`),
      cadeau: L(`Ton adversaire vient de jouer <b>${coupAdv}</b>, une erreur. Dans la partie, tu as joué ${joue} et laissé passer ta chance. <b>Trouve la punition !</b>`, `Your opponent just played <b>${coupAdv}</b>, a mistake. In the game, you played ${joue} and let your chance slip. <b>Find the punishment!</b>`),
      mat: L(`Ici, tu avais un mat forcé. Dans la partie, tu as joué ${joue}. <b>Trouve le coup qui mène au mat !</b>`, `Here you had a forced mate. In the game, you played ${joue}. <b>Find the move that leads to mate!</b>`),
    }[e.type];
    this.status(t);
    this.$('[data-er-suivant]').hidden = true;
    this.$('[data-er-partie]').hidden = true;
    this.$('[data-er-indice]').hidden = false;
    this.$('[data-er-solution]').hidden = false;
  }

  async jouer(mv) {
    if (this.fini || this.calcul) return;
    const uci = `${mv.from}${mv.to}${mv.promotion || ''}`;
    let v = verdict(this.e, uci);
    if (v === 'non' && this.engine?.state === 'ready') {
      // Autre coup : Stockfish calcule la position après ce coup ; accepté s'il garde presque toute l'évaluation.
      const c = new Chess(this.e.fen);
      const m = c.move(toObj(uci));
      if (m) {
        this.calcul = true;
        this.board.setPosition(c, { lastMove: m, interactive: false });
        this.status(L('Je vérifie ce coup avec Stockfish…', 'Checking this move with Stockfish…'), '', 'concentre');
        try {
          const res = await this.engine.analyze({ position: `position fen ${c.fen()}`, movetime: 800, token: { gameId: `erreurs-${this.e.id}`, branchId: 'essai', revision: this.essais, ply: 0 } });
          if (!res.cancelled) v = verdict(this.e, uci, res.info?.score || null);
        } catch { /* moteur indisponible : coup refusé */ }
        this.calcul = false;
        if (!this.alive) return;
      }
    }
    if (v === 'meilleur' || v === 'aussi') { this.terminer(true, { uci, v }); return; }
    this.essais++;
    this.board.setPosition(this.chess, { lastMove: toObj(this.e.dernier), interactive: true });
    this.board.flashError(mv.to);
    if (this.essais >= 2) { this.terminer(false, null); return; }
    this.status(v === 'partie' ? L('C’est le coup de ta partie : cherche mieux !', 'That’s the move from your game: look for better!')
      : L('Stockfish trouve mieux. Réessaie (ou demande un indice).', 'Stockfish finds better. Try again (or ask for a hint).'), 'err');
  }

  terminer(ok, essai) {
    if (this.fini) return;
    this.fini = true;
    const e = this.e;
    const c = new Chess(e.fen);
    const best = c.move(toObj(e.best));
    c.undo();
    const joue = c.move(e.joue);
    c.undo();
    this.board.setPosition(new Chess(e.fen), { lastMove: toObj(e.dernier), interactive: false });
    this.board.setArrows([{ from: best.from, to: best.to, kind: 'best' }, ...(joue ? [{ from: joue.from, to: joue.to, kind: 'threat' }] : [])]);
    const bestTxt = `${e.ctx.coup}${sanL(e.bestSan)}`;
    const joueTxt = `${e.ctx.coup}${sanL(e.joue)}`;
    let t;
    if (ok && essai?.v === 'meilleur') t = L(`<b>Bien vu ! ${bestTxt} !</b> C’est le coup que Stockfish préférait. Dans ta partie, tu avais joué <b>${joueTxt}</b>.`, `<b>Well spotted! ${bestTxt}!</b> That’s the move Stockfish preferred. In your game, you had played <b>${joueTxt}</b>.`);
    else if (ok) {
      const m = new Chess(e.fen).move(toObj(essai.uci));
      t = L(`<b>Bien vu !</b> ${e.ctx.coup}${sanL(m.san)} tient aussi (Stockfish). Son coup préféré : <b>${bestTxt}</b>. Dans ta partie : ${joueTxt}.`, `<b>Well spotted!</b> ${e.ctx.coup}${m.san} works too (Stockfish). Its preferred move: <b>${bestTxt}</b>. In your game: ${joueTxt}.`);
    } else t = L(`Le coup de Stockfish : <b>${bestTxt}</b> (flèche verte). Dans ta partie : ${joueTxt} (flèche rouge). Cette position part dans « Ta revanche ».`, `Stockfish’s move: <b>${bestTxt}</b> (green arrow). In your game: ${joueTxt} (red arrow). This position goes to “Your revenge”.`);
    this.status(t, ok ? 'ok' : '', ok ? 'bravo' : 'decu');
    ecrire(marquer(lire(), e.id, ok));
    if (!ok) ecrireRevanche(noterRate(lireRevanche(), entreeRevanche(e, lireProblemes().classement)));
    else gagner(GAINS.erreur);
    this.onResultat(e, ok);
    this.$('[data-er-indice]').hidden = true;
    this.$('[data-er-solution]').hidden = true;
    this.$('[data-er-suivant]').hidden = this.k >= this.liste.length;
    const lien = this.$('[data-er-partie]');
    if (e.ctx.url) { lien.href = e.ctx.url; lien.hidden = false; }
    if (this.k >= this.liste.length) this.$('[data-quit]').textContent = L('Terminer', 'Finish');
  }

  finir() {
    if (!this.alive) return;
    this.alive = false;
    this.onDone?.();
  }

  stop() { this.alive = false; }
}

export { aFaire, lire };
