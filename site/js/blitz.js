// Page « Gagner en Blitz » (#/blitz, Apprendre → Nouveau ; maquette https://claude.ai/artifact/GiqUcH4uPTH4L9MQwDZwmq) :
// 5 leçons courtes (Miguel parle), chacune suivie d'un exercice chronométré sur de vraies positions de championnats du
// monde classées par Stockfish (blitz-core.js, data/blitz.json). La dernière leçon mène à une partie avec pendule.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { langue } from './i18n.js';
import { sanFr } from './analysis.js';
import { avecMots } from './notation-core.js';
import { lire as lirePrefs, politique as politiquePrefs } from './prefs-core.js';
import { profHtml } from './prof.js';
import * as B from './blitz-core.js';
import { lire as lireSF, ecrire as ecrireSF } from './partie-stockfish-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const T = (paire) => (langue() === 'en' ? paire[1] : paire[0]);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class BlitzPage {
  constructor({ el }) { this.el = el; }

  coup(san) { let mots = false; try { mots = politiquePrefs(lirePrefs()).titresEnMots; } catch { /* défaut */ } return mots ? avecMots(san) : sanFr(san); }
  arreter() { clearInterval(this.minuteur); this.minuteur = null; }

  async show() {
    this.arreter();
    try { this.data = await B.chargerBlitz(); } catch {
      this.el.innerHTML = `<div class="decouvrir"><p class="small">${L('Les exercices n’ont pas pu être chargés. Réessaie avec une connexion.', 'The exercises could not be loaded. Try again with a connection.')}</p></div>`;
      return;
    }
    this.accueil();
  }

  accueil() {
    this.arreter();
    const etat = B.lire();
    const faites = B.LECONS.filter((l) => B.reussie(etat.lecons[l.id])).length;
    const rienFait = !Object.keys(etat.lecons).length;
    const suite = B.prochaine(etat);
    this.el.innerHTML = `<div class="decouvrir legendes blitz" data-blitz>
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-bz-retour>‹ ${L('Apprendre', 'Learn')}</button>
        <p class="small lg-ou">${L(`Cours · ${B.LECONS.length} leçons · ${faites} réussies`, `Course · ${B.LECONS.length} lessons · ${faites} passed`)}</p>
        <h1>${L('Gagner en Blitz', 'Winning at Blitz')}</h1>
        <p>${L('En Blitz, le temps compte autant que les pièces.', 'In Blitz, time counts as much as the pieces.')}</p>
      </header>
      <div class="dec-feuille lg-feuille">
        <ol class="bz-lecons">${B.LECONS.map((l, i) => {
          const r = etat.lecons[l.id];
          const ok = B.reussie(r);
          return `<li><button type="button" class="bz-lecon${ok ? ' faite' : ''}${suite?.id === l.id ? ' actu' : ''}" data-bz-lecon="${l.id}">
            <span class="bz-num">${ok ? '✓' : i + 1}</span><span class="bz-nom">${esc(T(l.titre))}</span>${r ? `<span class="bz-score">${r.bons} / ${r.total}</span>` : ''}</button></li>`;
        }).join('')}</ol>
        <button type="button" class="primary bz-go" data-bz-lecon="${(suite || B.LECONS[0]).id}">${rienFait ? L('Commencer le cours', 'Start the course') : suite ? L(`Continuer : leçon ${B.LECONS.indexOf(suite) + 1}`, `Continue: lesson ${B.LECONS.indexOf(suite) + 1}`) : L('Recommencer le cours', 'Start the course again')}</button>
        <p class="muted tiny">${L('Positions tirées de parties de championnats du monde (études publiques de Lichess), classées par Stockfish.', 'Positions from World Championship games (Lichess public studies), classified by Stockfish.')}</p>
      </div>
    </div>`;
    this.el.querySelector('[data-bz-retour]').addEventListener('click', () => { location.hash = '#/repertoire'; });
    this.el.querySelectorAll('[data-bz-lecon]').forEach((b) => b.addEventListener('click', () => this.lecon(B.LECONS.find((l) => l.id === b.dataset.bzLecon))));
  }

  lecon(l, etape = 0) {
    this.arreter();
    this.l = l;
    const n = B.LECONS.indexOf(l) + 1;
    const dernier = etape === l.textes.length - 1;
    this.el.innerHTML = `<div class="decouvrir legendes blitz" data-blitz>
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-bz-accueil>‹ ${L('Le cours', 'The course')}</button>
        <p class="small lg-ou">${L(`Leçon ${n} sur ${B.LECONS.length}`, `Lesson ${n} of ${B.LECONS.length}`)}</p>
        <h1>${esc(T(l.titre))}</h1>
      </header>
      <div class="dec-feuille lg-feuille">
        ${profHtml(`<p>${esc(T(l.textes[etape]))}</p>`, dernier ? 'content' : 'reflechit')}
        <div class="bz-nav">
          ${etape ? '<button type="button" data-bz-avant>‹</button>' : ''}
          <button type="button" class="primary" data-bz-suivant>${dernier ? L('Commencer l’exercice', 'Start the exercise') : L('Suivant', 'Next')}</button>
        </div>
      </div>
    </div>`;
    this.el.querySelector('[data-bz-accueil]').addEventListener('click', () => this.accueil());
    this.el.querySelector('[data-bz-avant]')?.addEventListener('click', () => this.lecon(l, etape - 1));
    this.el.querySelector('[data-bz-suivant]').addEventListener('click', () => (dernier ? this.exercice(l) : this.lecon(l, etape + 1)));
  }

  exercice(l) {
    const essai = B.lire().lecons[l.id]?.essais || 0;
    this.liste = B.tirer(this.data, l, essai);
    this.i = 0;
    this.bons = 0;
    this.el.innerHTML = `<div class="decouvrir legendes blitz" data-blitz>
      <header class="dec-tete">
        <button type="button" class="dec-quitter" data-bz-accueil>‹ ${L('Le cours', 'The course')}</button>
        <p class="small lg-ou" data-bz-partie></p>
        <h1 data-bz-titre></h1>
      </header>
      <div class="board-wrap dec-board" data-bz-board></div>
      <div class="dec-feuille lg-feuille" data-bz-zone aria-live="polite"></div>
    </div>`;
    this.board = new Board(this.el.querySelector('[data-bz-board]'), { piecesUrl: './pieces/' });
    this.el.querySelector('[data-bz-accueil]').addEventListener('click', () => this.accueil());
    this.position();
  }

  position() {
    this.arreter();
    const p = this.liste[this.i];
    if (!p) { this.bilan(); return; }
    this.repondu = false;
    const trait = p.fen.split(' ')[1];
    this.el.querySelector('[data-bz-partie]').textContent = `${p.blancs} – ${p.noirs} · ${p.annee}`;
    this.el.querySelector('[data-bz-titre]').textContent = L(`Position ${this.i + 1} sur ${this.liste.length}`, `Position ${this.i + 1} of ${this.liste.length}`);
    this.board.setOrientation(trait);
    this.board.setPosition(new Chess(p.fen), { lastMove: p.dernier, interactive: false });
    this.board.setArrows([]);
    const camp = trait === 'w' ? L('Blancs', 'White') : L('Noirs', 'Black');
    const choix = p.type === 'sur'
      ? B.choixSur(p).map((s) => `<button type="button" class="lg-coup" data-bz-rep="${esc(s)}">${esc(this.coup(s))}</button>`).join('')
      : `<button type="button" class="lg-coup bz-mot" data-bz-rep="reflechis">${L('Je réfléchis', 'I think')}</button><button type="button" class="lg-coup bz-mot" data-bz-rep="vite">${L('Je joue vite', 'I play fast')}</button>`;
    const zone = this.el.querySelector('[data-bz-zone]');
    zone.innerHTML = `<div class="bz-haut"><p class="lg-q">${p.type === 'sur'
      ? L(`Aux ${camp} de jouer, presque plus de temps : quel est le coup sûr ?`, `${camp} to play, almost no time left: which is the safe move?`)
      : L(`Aux ${camp} de jouer. Tu réfléchis ou tu joues vite ?`, `${camp} to play. Do you think or play fast?`)}</p>
      <span class="bz-chrono" data-bz-chrono>${this.l.secondes}</span></div>
      <div class="lg-choix${p.type === 'sur' ? '' : ' bz-deux'}">${choix}</div>
      <div data-bz-retour-rep></div>`;
    zone.querySelectorAll('[data-bz-rep]').forEach((b) => b.addEventListener('click', () => this.repondre(b.dataset.bzRep)));
    const fin = Date.now() + this.l.secondes * 1000;
    this.minuteur = setInterval(() => {
      const reste = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
      const c = this.el.querySelector('[data-bz-chrono]');
      if (c) { c.textContent = reste; c.classList.toggle('presque', reste <= 2); }
      if (reste === 0) this.repondre(null);
    }, 200);
  }

  repondre(rep) {
    if (this.repondu) return;
    this.repondu = true;
    this.arreter();
    const p = this.liste[this.i];
    const bonne = B.bonneReponse(p);
    const ok = rep === bonne;
    if (ok) this.bons++;
    const zone = this.el.querySelector('[data-bz-zone]');
    zone.querySelectorAll('[data-bz-rep]').forEach((b) => {
      b.disabled = true;
      if (b.dataset.bzRep === bonne) b.classList.add('ok');
      else if (b.dataset.bzRep === rep) b.classList.add('ko');
    });
    let texte;
    if (p.type === 'reflechis') {
      const mv = new Chess(p.fen).move(p.bon);
      this.board.setArrows([{ from: mv.from, to: mv.to, kind: 'best' }]);
      texte = L(`Ici, il fallait réfléchir : un seul coup est vraiment bon, ${esc(this.coup(p.bon))}. Les autres sont nettement moins bons d’après Stockfish.`, `Here you had to think: only one move is really good, ${esc(this.coup(p.bon))}. The others are clearly weaker according to Stockfish.`);
    } else if (p.type === 'vite') {
      texte = L(`Ici, tu pouvais jouer vite : plusieurs coups se valent d’après Stockfish (${p.bons.map((s) => esc(this.coup(s))).join(', ')}). Garde ton temps pour plus tard.`, `Here you could play fast: several moves are as good as each other according to Stockfish (${p.bons.map((s) => esc(this.coup(s))).join(', ')}). Save your time for later.`);
    } else {
      const mv = new Chess(p.fen).move(p.bon);
      this.board.setArrows([{ from: mv.from, to: mv.to, kind: 'best' }]);
      texte = L(`Le coup sûr : ${esc(this.coup(p.bon))}. ${p.mauvais.map((s) => esc(this.coup(s))).join(' et ')} sont tentants, mais nettement moins bons d’après Stockfish.`, `The safe move: ${esc(this.coup(p.bon))}. ${p.mauvais.map((s) => esc(this.coup(s))).join(' and ')} are tempting, but clearly weaker according to Stockfish.`);
    }
    const titre = rep == null ? L('Trop tard !', 'Too late!') : ok ? L('Bien vu !', 'Well spotted!') : L('Pas cette fois.', 'Not this time.');
    zone.querySelector('[data-bz-retour-rep]').innerHTML = `<div class="lg-retour ${ok ? 'ok' : 'ko'}">
      <p><b>${titre}</b> ${texte}</p>
      <button type="button" class="primary" data-bz-suite>${this.i + 1 < this.liste.length ? L('Position suivante', 'Next position') : L('Voir mon résultat', 'See my result')}</button>
    </div>`;
    zone.querySelector('[data-bz-suite]').addEventListener('click', () => { this.i++; this.position(); });
  }

  bilan() {
    this.arreter();
    const l = this.l;
    B.enregistrer(B.noter(B.lire(), l.id, this.bons, this.liste.length));
    const suite = B.LECONS[B.LECONS.indexOf(l) + 1];
    const valide = B.reussie({ bons: this.bons, total: this.liste.length });
    const besoin = Math.ceil(this.liste.length * B.SEUIL_REUSSITE - 1e-9);
    this.el.querySelector('[data-bz-titre]').textContent = L('Exercice terminé', 'Exercise complete');
    const zone = this.el.querySelector('[data-bz-zone]');
    zone.innerHTML = `<div class="lg-bilan">
      <p><b>${L(`${this.bons} sur ${this.liste.length} bonnes réponses.`, `${this.bons} of ${this.liste.length} correct answers.`)}</b>
        ${valide ? L(' Leçon réussie !', ' Lesson passed!') : L(` Il en faut ${besoin} pour réussir la leçon : refais l’exercice, les positions changent.`, ` You need ${besoin} to pass the lesson: try the exercise again, the positions change.`)}</p>
      <div class="lg-actions">
        ${l.partie ? `<a class="primary-link bz-partie" href="#/entrainement/jouer" data-bz-partie-miguel>${L('Jouer contre Miguel avec une pendule', 'Play Miguel with a clock')}</a>` : ''}
        ${suite ? `<button type="button" class="${valide ? 'primary' : ''}" data-bz-suivante>${L(`Leçon suivante : ${esc(T(suite.titre))}`, `Next lesson: ${esc(T(suite.titre))}`)}</button>` : ''}
        <button type="button" class="${valide ? '' : 'primary'}" data-bz-encore>${L('Refaire l’exercice', 'Do the exercise again')}</button>
        <button type="button" data-bz-cours>${L('Retour au cours', 'Back to the course')}</button>
      </div>
    </div>`;
    zone.querySelector('[data-bz-suivante]')?.addEventListener('click', () => this.lecon(suite));
    zone.querySelector('[data-bz-encore]').addEventListener('click', () => this.exercice(l));
    zone.querySelector('[data-bz-cours]').addEventListener('click', () => this.accueil());
    // « avec une pendule » : la partie contre Miguel démarre en 3+2 si aucune pendule n'était choisie (audit 24 déc.).
    zone.querySelector('[data-bz-partie-miguel]')?.addEventListener('click', () => {
      const d = lireSF();
      if (!d.cadence || d.cadence === 'libre') ecrireSF({ ...d, cadence: '3+2' });
    });
  }
}
