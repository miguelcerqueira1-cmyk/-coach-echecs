// « Ta revanche » (S'entraîner → Problèmes) : écran de la série, bulle d'explication (1re fois, puis « ? »),
// tour chronométré et fin de tour. Logique : revanche-core.js. Maquette validée
// https://claude.ai/artifact/CaUiCF8W7EpHgUJR76Gvq2.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { sons } from './sons.js';
import { verdict, lireLocal, choisirLocal } from './puzzles-core.js';
import { chargerBanque } from './puzzles.js';
import { noter as noterSuivi } from './progres-core.js';
import { gagner, GAINS } from './succes-core.js';
import { lire as lireProblemes, difficultePour } from './problemes-core.js';
import { lire, ecrire, composer, finirTour, objectif, meilleur, duree, ecart, TAILLES } from './revanche-core.js';
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toObj = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const pl = (n, a, b) => (n > 1 ? b : a);

// Ligne du menu Problèmes : sous-titre (où tu en es) et pastille « Nouveau » tant que la bulle n'a pas été lue.
export function sousTitreMenu() {
  const d = lire();
  const s = d.serie;
  if (!s) return L('Rejoue tes problèmes ratés, de plus en plus vite', 'Replay the puzzles you missed, faster and faster');
  const m = meilleur(s);
  return L(`${s.taille} problèmes · Tour ${s.tours.length + 1}${m !== null ? ` · record ${duree(m)}` : ''}`, `${s.taille} puzzles · Round ${s.tours.length + 1}${m !== null ? ` · best ${duree(m)}` : ''}`);
}
export const dejaVu = () => lire().vu;

// Bulle qui monte du bas : le principe, « C'est parti » (marque comme lue) ou « Plus tard ».
export function ouvrirExplication({ onGo } = {}) {
  document.querySelector('dialog.dlg-revanche')?.remove();
  const dlg = document.createElement('dialog');
  dlg.className = 'dlg-revanche';
  dlg.dataset.revancheBulle = '';
  dlg.innerHTML = `<div class="rv-tiroir"><span class="rv-poignee" aria-hidden="true"></span>
    <h2>${L('Ta revanche', 'Your revenge')}</h2>
    <p>${L('Tu rejoues les problèmes que tu as ratés. Tous, puis encore, de plus en plus vite.', 'You replay the puzzles you missed. All of them, then again, faster and faster.')}</p>
    <p>${L('À force, tu vois ces coups tout de suite, même en partie. Bats ton temps à chaque tour !', 'In the end you see these moves at once, even in a game. Beat your time every round!')}</p>
    <div class="rv-tiroir-boutons"><button type="button" class="primary" data-rv-parti>${L('C’est parti', 'Let’s go')}</button>
    <button type="button" class="link-btn" data-rv-tard>${L('Plus tard', 'Later')}</button></div></div>`;
  document.body.append(dlg);
  const fermer = () => { dlg.close(); dlg.remove(); };
  dlg.querySelector('[data-rv-tard]').addEventListener('click', fermer);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) fermer(); });
  dlg.querySelector('[data-rv-parti]').addEventListener('click', () => {
    const d = lire();
    if (!d.vu) ecrire({ ...d, vu: true });
    fermer();
    onGo?.();
  });
  dlg.showModal();
  return dlg;
}

// Écran de la série : taille (10, ou 20 en Pro), temps des tours, objectif, bouton du prochain tour.
export function vueHtml({ pro = false } = {}) {
  const d = lire();
  const s = d.serie;
  const taille = s?.taille || d.taille || 10;
  const obj = objectif(s);
  const tours = s?.tours || [];
  const max = Math.max(1, ...tours.map((t) => t.ms), obj || 0);
  const barre = (n, ms, txt, cls = '') => `<li class="${cls}"><span class="rv-tour-n">${L(`Tour ${n}`, `Round ${n}`)}</span><span class="rv-tour-barre"><span style="width:${Math.max(3, Math.round((100 * ms) / max))}%"></span></span><span class="rv-tour-t">${txt}</span></li>`;
  const nRates = Math.min(d.rates.length, taille);
  return `<section class="card hub-card rv-serie" data-revanche>
    <div class="rv-tete"><h2>${L('Ta revanche', 'Your revenge')}</h2><button type="button" class="rv-aide" data-rv-aide aria-label="${L('C’est quoi ?', 'What is it?')}">?</button></div>
    <div class="sf-niveaux rv-tailles" role="group" aria-label="${L('Taille de la série', 'Series size')}">${TAILLES.map((n) => {
      const verrou = n > 10 && !pro;
      const fige = s && tours.length && n !== taille;
      return `<button type="button" class="chip" data-rv-taille="${n}" aria-pressed="${n === taille}"${fige ? ' disabled' : ''}>${L(`${n} problèmes`, `${n} puzzles`)}${verrou ? ' <span class="rv-pro">Pro</span>' : ''}</button>`;
    }).join('')}</div>
    ${s ? `<p class="small muted">${L(`Ta série : ${s.nRates} ${pl(s.nRates, 'problème raté', 'problèmes ratés')}${s.taille > s.nRates ? `, complétée par des problèmes de ton niveau` : ''}.`, `Your series: ${s.nRates} missed ${pl(s.nRates, 'puzzle', 'puzzles')}${s.taille > s.nRates ? ', topped up with puzzles at your level' : ''}.`)}</p>`
      : `<p class="small muted" data-rv-prochaine>${nRates ? L(`Ta prochaine série : ${nRates} ${pl(nRates, 'problème raté', 'problèmes ratés')}${taille > nRates ? ` + ${taille - nRates} de ton niveau` : ''}.`, `Your next series: ${nRates} missed ${pl(nRates, 'puzzle', 'puzzles')}${taille > nRates ? ` + ${taille - nRates} at your level` : ''}.`) : L('Tu n’as pas encore de problème raté : ta série sera faite de problèmes de ton niveau.', 'You have no missed puzzle yet: your series will be made of puzzles at your level.')}</p>`}
    ${tours.length ? `<ol class="rv-tours" data-rv-tours>${tours.map((t, i) => barre(i + 1, t.ms, duree(t.ms))).join('')}${barre(tours.length + 1, obj, L(`objectif ≤ ${duree(obj)}`, `goal ≤ ${duree(obj)}`), 'rv-objectif')}</ol>` : ''}
    <p class="small">${L(`Série battue quand tu fais ${taille} sur ${taille} en deux fois moins de temps qu’au tour 1. Ensuite, une nouvelle série.`, `Series beaten when you get ${taille} out of ${taille} in half the time of round 1. Then, a new series.`)}</p>
    <button type="button" class="primary" data-rv-go>${L(`Commencer le tour ${tours.length + 1}`, `Start round ${tours.length + 1}`)}</button>
    ${d.battues ? `<p class="tiny muted">${L(`${d.battues} ${pl(d.battues, 'série battue', 'séries battues')} jusqu’ici.`, `${d.battues} ${pl(d.battues, 'series', 'series')} beaten so far.`)}</p>` : ''}
    <p class="tiny muted">${L('Problèmes de la base Lichess (licence CC0). Ils ne changent pas ton classement problèmes.', 'Puzzles from the Lichess database (CC0 licence). They don’t change your puzzle rating.')}</p>
  </section>`;
}

// Branche l'écran de la série (taille 20 réservée au Pro : onPro).
export function brancherVue(root, { pro = false, onGo, onPro, onChange } = {}) {
  const sec = root.querySelector('[data-revanche]');
  if (!sec) return;
  sec.querySelector('[data-rv-aide]').addEventListener('click', () => ouvrirExplication());
  sec.querySelectorAll('[data-rv-taille]').forEach((b) => b.addEventListener('click', () => {
    const n = Number(b.dataset.rvTaille);
    if (n > 10 && !pro) { onPro?.(); return; }
    const d = lire();
    // Taille changée avant le 1er tour : la série (pas encore jouée) est refaite à la nouvelle taille.
    if (d.serie && !d.serie.tours.length && d.serie.taille !== n) {
      ecrire({ ...d, taille: n, serie: null, rates: [...d.rates, ...d.serie.entrees.slice(0, d.serie.nRates).reverse()] });
    } else ecrire({ ...d, taille: n });
    onChange?.();
  }));
  sec.querySelector('[data-rv-go]').addEventListener('click', () => onGo?.());
}

// Série en cours, ou nouvelle série composée (ratés + problèmes de ton niveau, banque locale « mix »).
export async function serieEnCours({ pro = false } = {}) {
  let d = lire();
  if (d.serie?.entrees?.length) return d.serie;
  const taille = pro ? (d.taille || 10) : 10;
  const banque = await chargerBanque('mix');
  const diff = difficultePour(lireProblemes().classement);
  const vus = new Set(lireProblemes().vus || []);
  const ids = new Set(d.rates.map((e) => String(e[0])));
  d = composer(d, taille, (n, exclus) => {
    const pris = [];
    const ex = new Set([...exclus, ...ids, ...vus]);
    for (let i = 0; i < n; i++) {
      const p = choisirLocal(banque, diff, ex, Math.random, false) || choisirLocal(banque, diff, new Set([...exclus, ...ids, ...pris.map((e) => e[0])]), Math.random, true);
      if (!p) break;
      ex.add(p.id);
      pris.push(banque.find((e) => String(e[0]) === p.id));
    }
    return pris;
  });
  ecrire(d);
  return d.serie;
}

// Un tour : les problèmes de la série, à la suite, chrono qui monte. Mauvais coup : ✕, la bonne flèche un
// instant, puis le problème suivant.
export class TourRunner {
  constructor({ el, serie, onFini, onQuitter, onRevoir, onEncore }) {
    Object.assign(this, { el, serie, onFini, onQuitter, onRevoir, onEncore });
    this.alive = true;
    this.i = 0;
    this.ok = 0;
    this.rates = [];
    this.n = serie.entrees.length;
    this.numero = serie.tours.length + 1;
    this.layout();
    this.t0 = performance.now();
    this.timer = setInterval(() => { if (!this.alive) { clearInterval(this.timer); return; } this.horloge(); }, 250);
    this.suivant();
  }

  $(s) { return this.el.querySelector(s); }
  later(fn, ms) { setTimeout(() => { if (this.alive) fn(); }, ms); }
  ms() { return performance.now() - this.t0; }
  horloge() { const t = this.$('[data-rv-chrono]'); if (t) t.textContent = duree(this.ms()); }

  layout() {
    this.el.innerHTML = `<div class="prush rv-jeu" data-rv-jeu>
      <div class="prush-haut"><div class="prush-barre"><span class="rv-compte" data-rv-compte>${L(`Tour ${this.numero} · 1 / ${this.n}`, `Round ${this.numero} · 1 / ${this.n}`)}</span><span class="prush-temps" data-rv-chrono>0:00</span></div></div>
      <div class="prush-feuille">
        <p class="prush-trait" data-rv-trait>${L('Chargement…', 'Loading…')}</p>
        <div class="board-wrap" data-board></div>
        <div class="prush-suite" data-rv-suite></div>
        <div class="actions"><button type="button" data-rv-stop>${L('Arrêter le tour', 'Stop the round')}</button></div>
      </div>
    </div>`;
    this.board = new Board(this.$('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => this.onMove(mv) });
    this.$('[data-rv-stop]').addEventListener('click', () => { this.destroy(); this.onQuitter?.(); });
  }

  suivant() {
    if (!this.alive) return;
    if (this.i >= this.n) { this.fin(); return; }
    const p = lireLocal(this.serie.entrees[this.i]);
    if (!p) { this.i++; this.suivant(); return; }
    this.p = p;
    this.cur = { k: 0, fini: false, pret: false };
    this.$('[data-rv-compte]').textContent = L(`Tour ${this.numero} · ${this.i + 1} / ${this.n}`, `Round ${this.numero} · ${this.i + 1} / ${this.n}`);
    this.chess = new Chess(p.fenAvant);
    const camp = new Chess(p.fen).turn();
    this.board.setArrows([]);
    this.board.hideBubble?.();
    this.board.setOrientation(camp);
    this.board.setPosition(this.chess, {});
    this.$('[data-rv-trait]').innerHTML = `<i class="prush-pion ${camp === 'w' ? 'blanc' : 'noir'}"></i>${camp === 'w' ? L('Aux Blancs : trouve le coup gagnant', 'White: find the winning move') : L('Aux Noirs : trouve le coup gagnant', 'Black: find the winning move')}`;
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
      this.ok++;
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

  rate(mv) {
    const c = this.cur;
    c.fini = true;
    this.rates.push(this.p.id);
    this.marquer(false);
    this.dessiner(false);
    this.board.flashError(mv.to);
    const bon = this.p.solution[c.k];
    if (bon) this.board.setArrows([{ from: bon.slice(0, 2), to: bon.slice(2, 4), kind: 'best' }]);
    this.i++;
    this.later(() => this.suivant(), 1100);
  }

  marquer(ok) {
    noterSuivi('pb');
    this.$('[data-rv-suite]').insertAdjacentHTML('beforeend', `<span class="${ok ? 'ok' : 'ko'}">${ok ? '✓' : '✕'}</span>`);
  }

  fin() {
    if (!this.alive) return;
    const ms = this.ms();
    this.destroy();
    const r = finirTour(lire(), { ms, ok: this.ok, rates: this.rates });
    ecrire(r.d);
    if (r.battue) { gagner(GAINS.revanche); sons.fin?.(); }
    this.onFini?.();
    this.ecranFin(r, ms);
  }

  ecranFin(r, ms) {
    const s = r.serie;
    const tours = s.tours;
    const max = Math.max(1, ...tours.map((t) => t.ms));
    const reste = this.n - this.ok;
    const gros = r.gain === null ? L('Ton temps de départ. Au prochain tour, bats-le !', 'Your starting time. Next round, beat it!')
      : r.gain > 0 ? L(`${ecart(r.gain)} plus vite qu’au tour ${tours.length - 1}`, `${ecart(r.gain)} faster than round ${tours.length - 1}`)
        : L(`${ecart(r.gain)} plus lent qu’au tour ${tours.length - 1}`, `${ecart(r.gain)} slower than round ${tours.length - 1}`);
    const bilan = r.battue ? L(`Série battue ! ${this.n} sur ${this.n} en moins de ${duree(Math.round(tours[0].ms / 2))}. +${GAINS.revanche} points de rang.`, `Series beaten! ${this.n} out of ${this.n} in under ${duree(Math.round(tours[0].ms / 2))}. +${GAINS.revanche} rank points.`)
      : reste ? L(`${this.ok} sur ${this.n} ${pl(this.ok, 'réussi', 'réussis')}. Encore ${reste} ${pl(reste, 'problème', 'problèmes')} à battre.`, `${this.ok} out of ${this.n} solved. ${reste} more ${pl(reste, 'puzzle', 'puzzles')} to beat.`)
        : L(`${this.n} sur ${this.n} ! Objectif du prochain tour : ${duree(objectif(s))} ou moins.`, `${this.n} out of ${this.n}! Next round goal: ${duree(objectif(s))} or less.`);
    this.el.innerHTML = `<div class="prush prush-fin rv-fin" data-rv-fin>
      <div class="prush-haut"><h2>${r.battue ? L('Série battue !', 'Series beaten!') : L(`Tour ${tours.length} terminé`, `Round ${tours.length} done`)}</h2><p>${L('Ta revanche', 'Your revenge')}</p></div>
      <div class="prush-feuille">
        <div class="prush-gros"><div class="n" data-rv-temps>${duree(ms)}</div><div class="t">${gros}</div></div>
        <ol class="rv-tours">${tours.map((t, i) => `<li><span class="rv-tour-n">${L(`Tour ${i + 1}`, `Round ${i + 1}`)}</span><span class="rv-tour-barre"><span style="width:${Math.max(3, Math.round((100 * t.ms) / max))}%"></span></span><span class="rv-tour-t">${duree(t.ms)}</span></li>`).join('')}</ol>
        <p class="small" data-rv-bilan>${bilan}</p>
        <div class="prush-boutons"><button type="button" class="primary" data-rv-encore>${r.battue ? L('Nouvelle série', 'New series') : L(`Tour ${tours.length + 1}`, `Round ${tours.length + 1}`)}</button>
        ${this.rates.length ? `<button type="button" data-rv-revoir>${pl(this.rates.length, L('Revoir le problème raté', 'Review the missed puzzle'), L('Revoir les problèmes ratés', 'Review the missed puzzles'))}</button>` : ''}
        <button type="button" class="link-btn" data-rv-retour>${L('Retour aux problèmes', 'Back to puzzles')}</button></div>
        <p class="tiny muted">${L('Problèmes de la base Lichess (licence CC0).', 'Puzzles from the Lichess database (CC0 licence).')}</p>
      </div>
    </div>`;
    const entrees = this.serie.entrees.filter((e) => this.rates.includes(String(e[0])));
    this.$('[data-rv-encore]').addEventListener('click', () => this.onEncore?.());
    this.$('[data-rv-revoir]')?.addEventListener('click', () => this.onRevoir?.(entrees));
    this.$('[data-rv-retour]').addEventListener('click', () => this.onQuitter?.());
    window.scrollTo(0, 0);
  }

  destroy() { this.alive = false; clearInterval(this.timer); }
}

