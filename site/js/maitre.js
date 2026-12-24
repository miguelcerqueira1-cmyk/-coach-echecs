// Page « Pense comme un maître » (#/maitre, Apprendre → Nouveau ; maquette https://claude.ai/artifact/GiqUcH4uPTH4L9MQwDZwmq) :
// séries de 5 positions de championnats du monde, thèmes mélangés (choisir un thème donnerait la réponse) ; pour
// chacune, 3 plans dont celui du maître. Les thèmes viennent de chess.js, la vérification de Stockfish
// (scripts/maitre.mjs) ; joueurs, année et coup joué de la partie (source affichée).
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { langue } from './i18n.js';
import { sanFr } from './analysis.js';
import { avecMots } from './notation-core.js';
import { lire as lirePrefs, politique as politiquePrefs } from './prefs-core.js';
import * as M from './maitre-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SERIE = 5;
const plan = (th) => L(M.THEMES[th].fr, M.THEMES[th].en);

export class MaitrePage {
  constructor({ el }) { this.el = el; }

  coup(san) { let mots = false; try { mots = politiquePrefs(lirePrefs()).titresEnMots; } catch { /* défaut */ } return mots ? avecMots(san) : sanFr(san); }

  async show() {
    try { this.data = await M.chargerMaitre(); } catch {
      this.el.innerHTML = `<div class="decouvrir"><p class="small">${L('Les positions n’ont pas pu être chargées. Réessaie avec une connexion.', 'The positions could not be loaded. Try again with a connection.')}</p></div>`;
      return;
    }
    this.accueil();
  }

  accueil() {
    const etat = M.lire();
    const P = this.data.positions;
    const reussies = P.filter((p) => etat.faites[p.id]?.ok).length;
    const ligne = (th) => {
      const t = P.filter((p) => p.theme === th);
      const ok = t.filter((p) => etat.faites[p.id]?.ok).length;
      return `<li><span>${esc(plan(th))}</span><span class="mt-n">${ok} / ${t.length}</span></li>`;
    };
    this.el.innerHTML = `<div class="decouvrir legendes maitre" data-maitre>
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-mt-retour>‹ ${L('Apprendre', 'Learn')}</button>
        <h1>${L('Pense comme un maître', 'Think like a master')}</h1>
        <p>${L('Pas de coup à trouver : choisis le bon plan, comme un champion du monde.', 'No move to find: pick the right plan, like a world champion.')}</p>
      </header>
      <div class="dec-feuille lg-feuille">
        <p class="lg-progres"><b>${reussies}</b> ${L(`sur ${P.length} positions réussies`, `of ${P.length} positions solved`)}</p>
        <button type="button" class="primary" data-mt-serie>${L(`Une série de ${SERIE} positions`, `A set of ${SERIE} positions`)}</button>
        <h2>${L('Les plans que tu reconnais', 'Plans you recognise')}</h2>
        <ul class="mt-themes">${M.ORDRE_THEMES.map(ligne).join('')}</ul>
        <p class="muted tiny">${L('Positions tirées de parties de championnats du monde (études publiques de Lichess). Chaque plan correspond à de vrais coups de la position, vérifiés par Stockfish.', 'Positions from World Championship games (Lichess public studies). Each plan matches real moves in the position, checked by Stockfish.')}</p>
      </div>
    </div>`;
    this.el.querySelector('[data-mt-retour]').addEventListener('click', () => { location.hash = '#/repertoire'; });
    this.el.querySelector('[data-mt-serie]').addEventListener('click', () => this.serie());
  }

  // Série : d'abord les positions pas encore réussies, thèmes mélangés (ordre fixe), puis les autres.
  serie() {
    const etat = M.lire();
    const P = this.data.positions;
    const ordre = [];
    for (let k = 0; ordre.length < P.length; k++) for (const th of M.ORDRE_THEMES) { const t = P.filter((p) => p.theme === th); if (t[k]) ordre.push(t[k]); }
    const pasFaites = ordre.filter((p) => !etat.faites[p.id]?.ok);
    this.liste = [...pasFaites, ...ordre.filter((p) => etat.faites[p.id]?.ok)].slice(0, SERIE);
    this.i = 0;
    this.bons = 0;
    this.el.innerHTML = `<div class="decouvrir legendes maitre" data-maitre>
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-mt-fin>‹ ${L('Pense comme un maître', 'Think like a master')}</button>
        <p class="small lg-ou" data-mt-partie></p>
        <h1 data-mt-titre></h1>
      </header>
      <div class="board-wrap dec-board" data-mt-board></div>
      <div class="dec-feuille lg-feuille" data-mt-zone aria-live="polite"></div>
    </div>`;
    this.board = new Board(this.el.querySelector('[data-mt-board]'), { piecesUrl: './pieces/' });
    this.el.querySelector('[data-mt-fin]').addEventListener('click', () => this.accueil());
    this.position();
  }

  position() {
    const p = this.liste[this.i];
    if (!p) { this.bilan(); return; }
    this.reponse = null;
    const trait = p.fen.split(' ')[1];
    const joueur = trait === 'w' ? p.blancs : p.noirs;
    this.el.querySelector('[data-mt-partie]').textContent = `${p.blancs} – ${p.noirs} · ${p.annee}`;
    this.el.querySelector('[data-mt-titre]').textContent = L(`Position ${this.i + 1} sur ${this.liste.length}`, `Position ${this.i + 1} of ${this.liste.length}`);
    this.board.setOrientation(trait);
    const c = new Chess(p.fen);
    this.board.setPosition(c, { lastMove: p.dernier, interactive: false });
    this.board.setArrows([]);
    const zone = this.el.querySelector('[data-mt-zone]');
    zone.innerHTML = `<p class="lg-q">${L(`Tu as les ${trait === 'w' ? 'Blancs' : 'Noirs'}, comme ${esc(joueur)}. Ici, que dois-tu chercher à faire ?`, `You have ${trait === 'w' ? 'White' : 'Black'}, like ${esc(joueur)}. What should you aim for here?`)}</p>
      <div class="mt-plans">${M.plansAffiches(p).map((th, k) => `<button type="button" class="mt-plan" data-mt-plan="${th}"><b>${'ABC'[k]}.</b> ${esc(plan(th))}</button>`).join('')}</div>
      <div data-mt-retour-plan></div>`;
    zone.querySelectorAll('[data-mt-plan]').forEach((b) => b.addEventListener('click', () => this.repondre(b.dataset.mtPlan)));
  }

  repondre(th) {
    if (this.reponse) return;
    this.reponse = th;
    const p = this.liste[this.i];
    const ok = th === p.bon;
    if (ok) this.bons++;
    M.enregistrer(M.noter(M.lire(), p.id, ok));
    const zone = this.el.querySelector('[data-mt-zone]');
    zone.querySelectorAll('[data-mt-plan]').forEach((b) => {
      b.disabled = true;
      if (b.dataset.mtPlan === p.bon) b.classList.add('ok');
      else if (b.dataset.mtPlan === th) b.classList.add('ko');
    });
    const c = new Chess(p.fen);
    const mv = c.move(p.joue);
    this.board.setPosition(c, { lastMove: mv, interactive: false });
    this.board.setArrows([{ from: mv.from, to: mv.to, kind: 'best' }]);
    const joueur = p.fen.split(' ')[1] === 'w' ? p.blancs : p.noirs;
    const [pfr, pen] = M.THEMES[p.bon].pourquoi;
    const ex = !ok && p.exemples?.[th];
    zone.querySelector('[data-mt-retour-plan]').innerHTML = `<div class="lg-retour ${ok ? 'ok' : 'ko'}">
      <p><b>${ok ? L(`Oui : ${esc(plan(p.bon).toLowerCase())}.`, `Yes: ${esc(plan(p.bon).toLowerCase())}.`) : L(`Le bon plan : ${esc(plan(p.bon).toLowerCase())}.`, `The right plan: ${esc(plan(p.bon).toLowerCase())}.`)}</b>
      ${L(`${esc(joueur)} a joué ${esc(this.coup(p.joue))}.`, `${esc(joueur)} played ${esc(this.coup(p.joue))}.`)} ${esc(L(pfr, pen))} ${L('Stockfish le classe parmi les meilleurs coups.', 'Stockfish ranks it among the best moves.')}</p>
      ${ex ? `<p class="small">${L(`Ton plan, par exemple ${esc(this.coup(ex))}, est nettement moins bon d’après Stockfish.`, `Your plan, for example ${esc(this.coup(ex))}, is clearly weaker according to Stockfish.`)}</p>` : ''}
      <p class="muted tiny">${L('Source :', 'Source:')} <a href="${esc(p.source)}" target="_blank" rel="noopener">${L('étude Lichess', 'Lichess study')}</a></p>
      <button type="button" class="primary" data-mt-suite>${this.i + 1 < this.liste.length ? L('Position suivante', 'Next position') : L('Voir mon résultat', 'See my result')}</button>
    </div>`;
    zone.querySelector('[data-mt-suite]').addEventListener('click', () => { this.i++; this.position(); });
  }

  bilan() {
    const zone = this.el.querySelector('[data-mt-zone]');
    this.el.querySelector('[data-mt-titre]').textContent = L('Série terminée', 'Set complete');
    zone.innerHTML = `<div class="lg-bilan">
      <p><b>${L(`${this.bons} sur ${this.liste.length} bons plans.`, `${this.bons} of ${this.liste.length} right plans.`)}</b></p>
      <div class="lg-actions">
        <button type="button" class="primary" data-mt-encore>${L('Une autre série', 'Another set')}</button>
        <button type="button" data-mt-accueil>${L('Voir mes plans', 'See my plans')}</button>
      </div>
    </div>`;
    zone.querySelector('[data-mt-encore]').addEventListener('click', () => this.serie());
    zone.querySelector('[data-mt-accueil]').addEventListener('click', () => this.accueil());
  }
}
