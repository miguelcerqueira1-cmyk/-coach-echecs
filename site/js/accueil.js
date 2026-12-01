// Page d'accueil publique (#/accueil) : présentation de BlitzRefute, ouvertures couvertes,
// formule Gratuit / Pro, puis « Choisir mes ouvertures ». Montrée à la première visite.
// Aucun témoignage ni chiffre inventé : les nombres de fiches viennent de data/repertoire.json.
// Un piège à punir tout de suite (DEFI), des captures de l'appli, et « sans compte » expliqué.
import { localiserData } from './donnees-langue.js';
import { GROUPES, REPERTOIRES, parGroupe, aChoisi } from './mon-repertoire.js';
import { langue } from './i18n.js';
import { comparatifHtml, getPaymentUrl, lienPrevenir } from './pro.js';
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { svgIcone } from './icones.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const FEATURES = [
  ['♟', L('Analyse gratuite', 'Free analysis'), L('Joue ou colle une position : Stockfish te montre le meilleur coup et les autres bons coups, et t’explique pourquoi. Gratuit, même sans connexion.', 'Play or paste a position: Stockfish shows you the best move and the other good moves, and explains why. Free, even offline.')],
  ['📚', L('Encyclopédie des ouvertures', 'Openings encyclopedia'), L('Pour chaque variante : le plan, les cases importantes, les pièges et comment les punir (vérifiés par Stockfish), avec des vidéos choisies.', 'For each line: the plan, the key squares, the traps and how to punish them (checked by Stockfish), with selected videos.')],
  ['⏱', L('Punis les mauvais coups', 'Punish bad moves'), L('Les coups douteux qu’on voit sans arrêt en Blitz et en Rapide : trouve la punition avant la fin du chrono.', 'The dubious moves you meet all the time in Blitz and Rapid: find the punishment before the clock runs out.')],
  ['📖', L('Leçons et révisions', 'Lessons and reviews'), L('Chaque variante en leçon pas à pas, avec « 💡 Pourquoi ce coup ? » à chaque coup, puis à rejouer de mémoire : ce que tu rates revient jusqu’à ce que tu le saches.', 'Each line as a step-by-step lesson, with “💡 Why this move?” at every move, then replayed from memory: what you miss comes back until you know it.')],
  ['🎯', L('Tes vraies parties', 'Your real games'), L('Importe tes parties Lichess ou Chess.com : l’appli te montre où tu as quitté ta théorie, qui a pris l’avantage et pourquoi, et en fait des exercices.', 'Import your Lichess or Chess.com games: the app shows where you left your theory, who took the advantage and why, and turns it into exercises.')],
  ['📱', L('Sur téléphone et ordinateur', 'On phone and computer'), L('Rien à installer : l’appli s’ajoute à l’écran d’accueil et marche hors connexion.', 'Nothing to install: the app adds itself to your home screen and works offline.')],
];

// Piège à punir tout de suite, sans rien choisir (fiche gratuite vie-fc4-cxe4, punition vérifiée par
// Stockfish : 6…Cxb5 ? 7.Dxf7#). Position après l'erreur, les Blancs au trait.
const DEFI = { fiche: 'vie-fc4-cxe4', ligne: ['e4', 'e5', 'Nc3', 'Nf6', 'Bc4', 'Nxe4', 'Qh5', 'Nd6', 'Bb3', 'Nc6', 'Nb5', 'Nxb5'], solution: 'h5f7' };

// Captures de l'appli (scripts/captures-accueil.mjs).
const CAPTURES = [
  ['moteur', L('L’ouverture reconnue en direct, coup par coup', 'The opening recognised live, move by move')],
  ['lecon', L('Les leçons : « 💡 Pourquoi ce coup ? » à chaque coup', 'Lessons: “💡 Why this move?” at every move')],
  ['bilan', L('Le bilan de tes parties : qui a pris l’avantage, et pourquoi', 'Your game review: who took the advantage, and why')],
];

export class AccueilPage {
  constructor({ el }) {
    this.el = el;
    this.counts = null;
  }

  async show() {
    this.render();
    if (this.counts) return;
    try {
      const data = localiserData(await (await fetch('./data/repertoire.json', { cache: 'no-cache' })).json());
      this.counts = {};
      for (const e of data.entries) this.counts[e.rep] = (this.counts[e.rep] || 0) + 1;
    } catch { this.counts = {}; }
    this.render();
  }

  render() {
    const c = this.counts;
    const total = c ? Object.values(c).reduce((a, b) => a + b, 0) : null;
    const opening = (r) => {
      const n = c?.[r.id] || 0;
      return `<li class="acc-opening"><span>${r.couleur === 'w' ? '♙' : '♟'} ${esc(r.titre)}</span>${c ? (n ? `<span class="badge ok">${n} ${L('fiches', 'lines')}</span>` : `<span class="badge soon-badge">${L('bientôt', 'soon')}</span>`) : ''}</li>`;
    };
    const cta = aChoisi() ? L('Modifier mes ouvertures', 'Change my openings') : L('Commencer gratuitement', 'Start for free');
    this.el.innerHTML = `<div class="acc">
      <section class="acc-hero" aria-label="BlitzRefute">
        <div class="acc-hero-marque"><span class="brand-mark acc-mark" aria-hidden="true">${svgIcone('cavalier', 'acc-mark-svg')}</span><span class="acc-title">BlitzRefute</span></div>
        <div class="acc-hero-piece" aria-hidden="true"><span class="acc-rond acc-rond-1"></span><span class="acc-rond acc-rond-2"></span><span class="acc-ombre"></span><img src="pieces/wN.svg" alt="" width="190" height="190"></div>
        <div class="acc-hero-texte">
          <h2 class="acc-slogan">${L('Maîtrise tes ouvertures.', 'Master your openings.')}<br><span>${L('Punis les pièges.', 'Punish the traps.')}</span></h2>
          <p class="acc-tagline">${L('L’encyclopédie interactive et l’arme fatale pour maîtriser tes ouvertures et détruire les pièges, en Blitz comme en Rapide.', 'The interactive encyclopedia and the ultimate weapon to master your openings and crush traps, in Blitz as in Rapid.')}</p>
          <p class="acc-sub">${L('Pour les joueurs de club, en Blitz et en Rapide : apprends tes ouvertures en leçons courtes, repère les pièges, punis les mauvais coups, et comprends tes vraies parties.', 'For club players, in Blitz and Rapid: learn your openings in short lessons, spot the traps, punish bad moves, and understand your real games.')}</p>
        </div>
        <div class="acc-cta">
          <a class="acc-main" href="#/ouvertures" data-acc-choix>${cta} ${svgIcone('fleche')}</a>
          <a class="acc-second" href="#/decouvrir" data-acc-decouvrir>${L('Je découvre les ouvertures, coup par coup', 'Discover openings, move by move')}</a>
          <a class="acc-second" href="#/entrainement/jouer" data-acc-jouer>${L('Jouer contre l’ordinateur', 'Play against the computer')}</a>
          <a class="acc-lien" href="#/moteur">${L('Analyser une position (gratuit)', 'Analyse a position (free)')}</a>
        </div>
        <p class="acc-note">${L('Tous les calculs viennent de Stockfish, l’un des moteurs d’échecs les plus forts au monde : aucune évaluation, aucun piège ni aucune statistique n’est inventé.', 'All calculations come from Stockfish, one of the strongest chess engines in the world: no evaluation, trap or statistic is made up.')}</p>
      </section>

      <section class="card acc-defi" aria-label="${L('Essaie tout de suite', 'Try it now')}">
        <h2>${L('🎯 Essaie tout de suite', '🎯 Try it now')}</h2>
        <p class="small">${L('Tu as les Blancs. Les Noirs viennent de prendre ton Cavalier en b5 (6…Cxb5 ?). <strong>Trouve le coup qui gagne.</strong>', 'You have White. Black has just taken your knight on b5 (6…Nxb5?). <strong>Find the winning move.</strong>')}</p>
        <div class="acc-defi-grid">
          <div class="board-wrap" data-acc-board></div>
          <div class="acc-defi-msg small" data-acc-msg aria-live="polite">${L('Joue ton coup sur l’échiquier.', 'Play your move on the board.')}</div>
        </div>
      </section>

      <section class="acc-captures" aria-label="${L('L’appli en images', 'The app in pictures')}">
        ${CAPTURES.map(([id, t]) => `<figure class="card acc-capture"><img src="./img/accueil/${id}.jpg" alt="${esc(t)}" loading="lazy" width="390" height="600"><figcaption class="small">${esc(t)}</figcaption></figure>`).join('')}
      </section>

      <section class="acc-features" aria-label="${L('Ce que fait BlitzRefute', 'What BlitzRefute does')}">
        ${FEATURES.map(([i, t, d]) => `<article class="card acc-feature"><span class="pro-ico" aria-hidden="true">${i}</span><h3>${esc(t)}</h3><p class="small">${esc(d)}</p></article>`).join('')}
      </section>

      <section class="card acc-donnees">
        <h2>${L('🔒 Pas de compte à créer', '🔒 No account to create')}</h2>
        <p class="small">${L('Tes progrès restent sur ton appareil : rien n’est envoyé à un serveur sans toi. Pour ne rien perdre, tu peux les sauvegarder dans un fichier, ou les synchroniser entre ton téléphone et ton ordinateur (⚙ Réglages → Mes données). Fonctionne avec tes comptes Lichess et Chess.com.', 'Your progress stays on your device: nothing is sent to a server without you. To lose nothing, you can save it to a file, or sync it between your phone and your computer (⚙ Settings → My data). Works with your Lichess and Chess.com accounts.')}</p>
        <p class="muted tiny">${L('BlitzRefute est une application indépendante, ni affiliée ni approuvée par Lichess ou Chess.com.', 'BlitzRefute is an independent app, neither affiliated with nor endorsed by Lichess or Chess.com.')}</p>
      </section>

      <section class="card acc-openings">
        <h2>${L('Les ouvertures', 'The openings')}</h2>
        <p class="small muted">${L('Choisis les tiennes : l’appli ne te montre que celles-là.', 'Choose yours: the app only shows you those.')}${total ? L(` ${total} fiches publiées à ce jour ; les ouvertures « bientôt » sont en préparation.`, ` ${total} lines published so far; openings marked “soon” are in preparation.`) : ''}</p>
        <div class="acc-groups">
          ${Object.values(GROUPES).map((g) => `<div><h3>${esc(g.titre)}</h3><ul class="acc-list">${parGroupe(g.id).map(opening).join('')}</ul></div>`).join('')}
        </div>
      </section>

      <section class="card acc-steps">
        <h2>${L('Comment ça marche', 'How it works')}</h2>
        <ol>
          <li>${L('<strong>Choisis tes ouvertures</strong> (avec les Blancs, avec les Noirs) ; tu ne sais pas quoi jouer ? Le bouton « Je ne sais pas quoi jouer » te pose 3 questions et te propose une ouverture pour chaque situation ; tu pourras changer. Puis dis où, à quelle cadence et combien de temps tu joues : l’appli te prépare une routine du jour sur mesure.', '<strong>Choose your openings</strong> (with White, with Black); not sure what to play? The “I don’t know what to play” button asks you 3 questions and suggests one opening for each situation. Then where, at what time control and how long you play: the app prepares a tailored daily routine.')}</li>
          <li>${L('<strong>Apprends</strong> chaque variante en leçon, avec ses pièges et ses punitions à jouer sur l’échiquier.', '<strong>Learn</strong> each line as a lesson, with its traps and punishments to play on the board.')}</li>
          <li>${L('<strong>Entraîne-toi</strong> : lignes de mémoire, punitions chronométrées, et tes propres erreurs tirées de tes parties.', '<strong>Train</strong>: lines from memory, timed anti-trash reflexes, and your own mistakes taken from your games.')}</li>
        </ol>
      </section>

      <section class="card acc-pricing" aria-label="${L('Formules', 'Plans')}">
        <h2>${L('Gratuit ou Pro', 'Free or Pro')}</h2>
        ${comparatifHtml()}
        ${getPaymentUrl() ? `<p><a class="pro-cta" href="${esc(getPaymentUrl())}" target="_blank" rel="noopener">${L('⚡ Passer Pro — accès à vie', '⚡ Go Pro — lifetime access')}</a></p>` : `<p class="pro-soon small">${L('Le paiement en ligne ouvre bientôt.', 'Online payment opens soon.')}</p>${lienPrevenir() ? `<p><a class="btn-like" href="${esc(lienPrevenir())}" data-acc-prevenir>${L('🔔 Préviens-moi à l’ouverture', '🔔 Let me know when it opens')}</a></p>` : ''}`}
      </section>

      <p class="acc-bottom"><a class="pro-cta acc-main" href="#/ouvertures">${cta} →</a></p>
    </div>`;
    this.monterDefi(cta);
  }

  // Mini-échiquier du piège : un essai libre, indice au 2e essai, solution au 3e.
  monterDefi(cta) {
    const el = this.el.querySelector('[data-acc-board]');
    if (!el) return;
    const c = new Chess();
    for (const m of DEFI.ligne) c.move(m);
    const msg = this.el.querySelector('[data-acc-msg]');
    let essais = 0;
    const board = new Board(el, {
      onMove: ({ from, to, promotion }) => {
        let mv;
        try { mv = new Chess(c.fen()).move({ from, to, promotion }); } catch { return; }
        if (mv.lan === DEFI.solution) {
          c.move(mv.san);
          board.setPosition(c, { lastMove: mv, interactive: false });
          board.showBubble(L('Échec et mat !', 'Checkmate!'), 'ok');
          msg.innerHTML = L(`<strong>✔ Bravo : Dxf7 est mat !</strong> Le Fou b3 protège la Dame, et le roi noir n’a aucune case. C’est un piège de la Partie viennoise, l’une des 3 fiches gratuites de cette ouverture. <a class="pro-cta acc-mini" href="#/ouvertures">${cta} →</a>`, `<strong>✔ Well done: Qxf7 is mate!</strong> The b3 bishop protects the queen, and the black king has no square. It is a trap from the Vienna Game, one of the 3 free lines of this opening. <a class="pro-cta acc-mini" href="#/ouvertures">${cta} →</a>`);
          return;
        }
        essais++;
        board.flashError(to, L('Pas tout à fait…', 'Not quite…'));
        msg.innerHTML = essais === 1 ? L('Indice : la Dame h5 et le Fou b3 visent la même case.', 'Hint: the h5 queen and the b3 bishop aim at the same square.')
          : L('Solution : <strong>Dxf7#</strong> (la Dame prend en f7, protégée par le Fou b3). Rejoue-le sur l’échiquier !', 'Solution: <strong>Qxf7#</strong> (the queen takes on f7, protected by the b3 bishop). Play it on the board!');
        board.setPosition(c, { lastMove: c.history({ verbose: true }).at(-1), interactive: true });
      },
    });
    board.setPosition(c, { lastMove: c.history({ verbose: true }).at(-1), interactive: true });
  }
}

export { REPERTOIRES };
