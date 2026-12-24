// Accueil de BlitzRefute (#/maison ; #/accueil y renvoie) — un seul écran pour tout le monde (2026-12) :
// en-tête (logo, nom, slogan ; panier → boutique = fenêtre Pro avec le tableau des forfaits), puis 4 boutons
// (« Le problème du jour » retiré le 2026-12-17 : il est dans S'entraîner → Problèmes ; « Mes ouvertures » retiré le 2026-12-01 : les débutants n'en ont pas encore ; ⚙ Réglages et Répertoire) : Commencer (questionnaire pour un nouveau
// visiteur ; sinon il devient la carte « Ta prochaine étape » avec son titre), Jouer contre l'ordinateur,
// Entraîne-toi en solo (#/seul, seul.js, 2026-12-17), Parcourir les ouvertures (« Je découvre », 2e bouton, mis en avant le 2026-12-04). Animation de « Commencer » : transitions.js.
import { langue } from './i18n.js';
import { accueilEssaiHtml } from './essai.js';
import { carteRangHtml } from './rangs.js';
import { aChoisi } from './mon-repertoire.js';
import { lire as lireMondes, MONDES } from './mondes-core.js';
import { demanderEntrainement } from './demande-entrainement.js';
import { svgIcone } from './icones.js';
import { transitionEchiquier } from './transitions.js';
import { LEGAL } from '../data/legal.js';
import { LIMITES } from './quota-core.js';
import { PIEGE_VITRINE, positionDe, finDeLigne, plateauHtml } from './vitrine-core.js';
import { bilanSemaine, lire as lireSuivi } from './progres-core.js';
import { charger as chargerRoutine } from './routine-core.js';
import { sanFr } from './analysis.js';
import { pl } from './i18n.js';
import { planAujourdhui } from './plan-core.js';
import { lire as lireAjouts, duJour as ajoutsDuJour } from './ajouts-core.js';
import { lancerAjout, txt as txtAjout } from './ajouts.js';
import { profHtml } from './prof.js';
import { sons } from './sons.js';

// Échiquier de l'appli en petit (classes .board / .sq / .piece / .coord) ; `span` pour pouvoir le mettre dans un bouton.

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Problème proposé : la punition gratuite de la Partie viennoise (6…Cxb5 ? 7.Dxf7#), vérifiée par Stockfish.
export const PROBLEME = '#/defi/vie-fc4-cxe4/p';

const PANIER = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>';

export class MaisonPage {
  // prochaine() : promesse de { titre, sous, premiersPas (liste HTML ou '') } (« Ta prochaine étape », calculée par l'Entraînement), ou null.
  constructor({ el, prochaine = null }) {
    this.el = el;
    this.prochaine = prochaine;
  }

  // En-tête commun (logo, langue, aide, boutique, réglages).
  entete() {
    return `<header class="m-entete">
        <a class="m-marque" href="#/maison" aria-label="BlitzRefute">
          <span class="brand-mark" aria-hidden="true">${svgIcone('cavalier', 'acc-mark-svg')}</span>
          <span class="m-marque-txt"><span class="m-nom">BlitzRefute</span><span class="m-slogan">${L('Ouvertures & pièges · Blitz et Rapide', 'Openings & traps · Blitz and Rapid')}</span></span>
        </a>
        <span class="m-entete-btns"><button type="button" class="m-panier m-langue" data-m-langue data-no-i18n aria-label="${L('Switch to English', 'Passer en français')}">${L('EN', 'FR')}</button>
        <button type="button" class="m-panier m-aide" data-m-aide aria-label="${L('Aide : comment marche l’appli', 'Help: how the app works')}">?</button>
        <button type="button" class="m-panier" data-m-panier aria-label="${L('Boutique : forfaits et tarifs', 'Shop: plans and prices')}">${PANIER}</button>
        <button type="button" class="m-panier m-reglages" data-m-reglages aria-label="${L('Réglages', 'Settings')}">⚙</button></span>
      </header>`;
  }

  show() {
    this.probleme = null;
    clearInterval(this.minuterie);
    // Nouveau visiteur (aucune ouverture choisie) : la page vitrine ; sinon l'accueil « Ta prochaine étape ».
    if (!aChoisi()) { this.showVitrine(); return; }
    const plan = this.planHtml();
    this.el.innerHTML = `<div class="maison">
      ${this.entete()}
      <div class="m-feuille">${accueilEssaiHtml()}${carteRangHtml()}${plan}${this.ajoutsHtml()}${plan ? '' : `<span class="m-sur" aria-hidden="true">${L('Que veux-tu faire ?', 'What do you want to do?')}</span>`}<nav class="m-boutons" aria-label="${L('Que veux-tu faire ?', 'What do you want to do?')}">
        ${aChoisi()
    // Ouvertures déjà choisies : le bouton principal devient « Ta prochaine étape » (une seule action, qui change toute seule).
    ? `<button type="button" class="m-bouton m-principal m-suite" data-m-commencer data-m-suite><span class="m-suite-txt"><span class="m-suite-sur">${L('Ta prochaine étape', 'Your next step')}</span><span class="m-suite-titre" data-m-titre>${L('Continuer', 'Continue')}</span><span class="m-suite-sous" data-m-sous></span><span class="m-suite-go" aria-hidden="true">${L('C’est parti', 'Let’s go')}</span></span><span class="m-plateau" data-m-plateau hidden></span></button>`
    : `<button type="button" class="m-bouton m-principal" data-m-commencer>${L('Commencer', 'Start')}</button>`}
        <button type="button" class="m-bouton m-decouvrir" data-m-decouvrir><span class="m-dec-txt"><span class="m-dec-titre">${L('Parcourir les ouvertures', 'Browse the openings')}</span><span class="m-dec-sous">${L('Joue un coup : l’appli te dit son nom', 'Play a move: the app tells you its name')}</span></span></button>
        <button type="button" class="m-bouton" data-m-seul><span class="m-dec-txt"><span class="m-dec-titre">${L('Entraîne-toi en solo', 'Practise on your own')}</span><span class="m-dec-sous m-sous-bureau">${L('Tu joues Blancs et Noirs, Stockfish te conseille', 'You play White and Black, Stockfish advises you')}</span></span></button>
        <button type="button" class="m-bouton" data-m-jouer><span class="m-dec-txt"><span class="m-dec-titre">${L('Jouer contre Miguel', 'Play against Miguel')}</span><span class="m-dec-sous m-sous-bureau">${L('Un avis après chacun de tes coups', 'Feedback after each of your moves')}</span></span></button>
      </nav>${this.semaineHtml()}</div>
    </div>`;
    const q = (s) => this.el.querySelector(s);
    this.el.querySelectorAll('[data-ajout-lancer]').forEach((b) => b.addEventListener('click', () => {
      const item = this.ajouts?.[b.dataset.ajoutLancer];
      if (item) lancerAjout(item, { ouvrirLigne: (x) => window.dispatchEvent(new CustomEvent('ouvrir-ligne', { detail: { san: x.san, color: x.color, label: txtAjout(x.titre) } })) });
    }));
    const commencer = this.lier();
    // Plan du jour (23 déc.) : chaque étape se lance directement, dans l'ordre qu'on veut ; le bouton « Ta prochaine
    // étape » suit l'ordre conseillé (leçon → exercices → partie). Parcours débutant : le temps de l'étape en cours.
    this.el.querySelectorAll('[data-plan-etape]').forEach((li) => {
      const go = () => {
        const id = li.dataset.planEtape;
        if (this.plan?.parcours) location.hash = `#/parcours/${this.plan.parcours.id}/${id}`;
        else demanderEntrainement({ type: 'bloc', id });
      };
      li.addEventListener('click', go);
      li.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
    });
    if (aChoisi() && this.prochaine) {
      const jeton = (this.jeton = (this.jeton || 0) + 1);
      this.prochaine().then((a) => {
        if (!a || jeton !== this.jeton || !commencer.isConnected) return;
        q('[data-m-titre]').textContent = a.titre;
        // Journée faite (« Ta journée est faite ✔ ») ou pratique à refaire (« ↺ Rejouer ») : autre sur-titre.
        if (a.sur) q('.m-suite-sur').textContent = a.sur;
        q('[data-m-sous]').textContent = a.sous || '';
        // Plan du jour : l'étape surlignée est celle que lance le bouton (une leçon → l'étape « leçon »).
        const etape = a.fiche ? q('[data-plan-etape="theorie"]:not(.fait)') : null;
        if (etape) { q('.m-plan-etapes li.suivant')?.classList.remove('suivant'); etape.classList.add('suivant'); }
        // Nouveau joueur : « Tes premiers pas » (repliés) juste sous la carte.
        if (a.premiersPas) commencer.insertAdjacentHTML('afterend', a.premiersPas);
        // Ordinateur : l'échiquier de la leçon proposée (position au bout de sa ligne), à côté du titre.
        const fin = finDeLigne(a.ligne);
        const pl8 = q('[data-m-plateau]');
        if (fin && pl8) {
          const coup = `${fin.num}${fin.blanc ? '.' : '…'}${sanFr(fin.san)}`;
          pl8.innerHTML = `<span class="board m-board"><span class="board-grid">${plateauHtml(fin.fen, fin)}</span></span><span class="m-plateau-coup"><span class="m-plateau-san">${esc(coup)}</span><span>${L('La position où mène la leçon', 'Where the lesson leads')}</span></span>`;
          pl8.hidden = false;
        }
        commencer.setAttribute('aria-label', `${L('Ta prochaine étape :', 'Your next step:')} ${a.titre}`);
      }).catch(() => { /* titre générique gardé */ });
    }
  }

  // « Mon plan du jour » (15 déc.) : Miguel qui encourage, la barre du jour, les étapes avec compteur.
  // Le bouton « Ta prochaine étape » juste dessous lance la suite.
  planHtml() {
    let p;
    try { p = planAujourdhui(); } catch { return ''; }
    this.plan = p;
    if (!p.etapes.length) return '';
    const reste = p.etapes.filter((e) => e.fait < e.total);
    const phrase = p.fini
      ? L('Journée faite ! Reviens demain pour garder ta série.', 'Day done! Come back tomorrow to keep your streak.')
      : !p.commence
        ? L('On s’y met ? Appuie sur une étape ou sur le bouton.', 'Shall we start? Tap a step or the button.')
        : reste.length === 1
          ? L(`Bien joué ! Plus qu’une étape : ${reste[0].titre}.`, `Well done! Just one step left: ${reste[0].titre}.`)
          : L(`Bien joué ! Encore ${reste.length} étapes aujourd’hui.`, `Well done! ${reste.length} more steps today.`);
    const li = p.etapes.map((e) => {
      const ok = e.fait >= e.total;
      return `<li class="${ok ? 'fait' : e === p.prochaine ? 'suivant' : ''}" data-plan-etape="${esc(e.id)}" role="button" tabindex="0"><span class="m-plan-ico" aria-hidden="true">${ok ? '✓' : ''}</span><span class="m-plan-nom">${esc(e.titre)}</span><span class="m-plan-n">${e.fait}/${e.total}</span></li>`;
    }).join('');
    return `${profHtml(`<p class="m-plan-phrase">${phrase}</p>`)}
      <section class="m-plan" data-m-plan aria-label="${L('Ton plan du jour', 'Your plan for today')}">
        <div class="m-plan-haut"><span>${L('Ton plan du jour', 'Your plan for today')}</span><span data-m-plan-pct>${p.pct} %</span></div>
        <div class="m-plan-barre" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.pct}"><i style="width:${p.pct}%"></i></div>
        <ul class="m-plan-etapes">${li}</ul>
      </section>`;
  }

  // « Ajouté par toi » (maquette LmLuris2RZxxKF4GB3GDy1) : ce que j'ai ajouté à ma routine depuis mes parties, le test
  // d'ouverture ou les problèmes ; un appui le lance (coché aujourd'hui, disparaît demain).
  ajoutsHtml() {
    let l = [];
    try { l = ajoutsDuJour(lireAjouts()); } catch { l = []; }
    this.ajouts = l;
    if (!l.length) return '';
    return `<section class="m-plan m-ajouts" data-m-ajouts aria-label="${L('Ajouté par toi', 'Added by you')}">
      <div class="m-plan-haut"><span>${L('Ajouté par toi', 'Added by you')}</span></div>
      <ul class="m-plan-etapes">${l.map((x, i) => `<li class="${x.fait ? 'fait' : ''}"><button type="button" class="m-ajout" data-ajout-lancer="${i}" ${x.fait ? 'disabled' : ''}><span class="m-plan-ico" aria-hidden="true">${x.fait ? '✓' : ''}</span><span class="m-plan-nom">${esc(txtAjout(x.titre))}</span><span class="m-ajout-tag">${esc(txtAjout(x.tag))}</span></button></li>`).join('')}</ul>
    </section>`;
  }

  // Ordinateur : « Ta semaine » (mêmes chiffres que Mes progrès, 7 derniers jours) sous les boutons.
  semaineHtml() {
    let sem = [];
    try { sem = bilanSemaine(lireSuivi(), chargerRoutine().jours || {}); } catch { return ''; }
    const val = (id) => sem.find((x) => x.id === id)?.v || 0;
    const n = (id, fr1, frN, en1, enN) => { const v = val(id); return `<span><b>${v}</b> ${L(pl(v, fr1, frN), pl(v, en1, enN))}</span>`; };
    return `<div class="m-semaine" data-m-semaine><strong>${L('Ta semaine', 'Your week')}</strong>
      ${n('lec', 'leçon', 'leçons', 'lesson', 'lessons')}${n('pb', 'problème', 'problèmes', 'puzzle', 'puzzles')}${n('jours', 'jour actif', 'jours actifs', 'active day', 'active days')}
      <a href="#/progression">${L('Mes progrès', 'My progress')} →</a></div>`;
  }

  // Boutons communs aux deux accueils ; renvoie le bouton « Commencer ».
  lier() {
    const q = (s) => this.el.querySelector(s);
    q('[data-m-panier]').addEventListener('click', () => { location.hash = '#/boutique'; });
    q('[data-m-langue]').addEventListener('click', () => document.getElementById('btn-langue')?.click());
    q('[data-m-reglages]').addEventListener('click', () => document.getElementById('btn-settings')?.click());
    q('[data-m-aide]').addEventListener('click', () => window.dispatchEvent(new CustomEvent('ouvrir-aide')));
    const commencers = [...this.el.querySelectorAll('[data-m-commencer], [data-m-commencer-bis]')];
    for (const b of commencers) {
      b.addEventListener('click', () => {
        if (this.enCours) return;
        this.enCours = true;
        // Nouveau visiteur : le questionnaire (règles, ouvertures, routine) ; sinon la prochaine étape.
        // … sauf qui a répondu « Je ne connais pas les règles » : son parcours « Apprendre à jouer » (5 mondes).
        const aller = () => (aChoisi() ? demanderEntrainement({ type: 'continuer' }) : (location.hash = lireMondes().actif ? '#/regles' : '#/ouvertures'));
        transitionEchiquier(b, aller).finally(() => { this.enCours = false; });
      });
    }
    q('[data-m-jouer]')?.addEventListener('click', () => { location.hash = '#/entrainement/jouer'; });
    q('[data-m-decouvrir]')?.addEventListener('click', () => { location.hash = '#/decouvrir'; });
    this.el.querySelectorAll('[data-m-seul]').forEach((b) => b.addEventListener('click', () => { location.hash = '#/seul'; }));
    for (const b of this.el.querySelectorAll('[data-m-pro]')) b.addEventListener('click', () => { location.hash = '#/boutique'; });
    return commencers[0];
  }

  // Page vitrine des nouveaux visiteurs (maquette validée le 2026-12-09) : promesse, piège de Légal joué tout seul
  // sur l'échiquier de l'appli, 3 étapes, Gratuit / Pro, appel final (allégée le 2026-12-09 : un seul bouton en haut).
  showVitrine() {
    // Joueur des mondes (« Je ne connais pas les règles ») : la vitrine le ramène à son monde (audit 24 déc.).
    const md = lireMondes();
    const nMonde = md.actif && !md.fini ? (MONDES.find((m) => !md.examens?.[m.n])?.n || 1) : 0;
    this.el.innerHTML = `<div class="maison vitrine">
      <div class="vt-haut"><div class="vt-large">
        ${this.entete()}
        <div class="vt-hero">
          <div class="vt-texte">
            <div class="vt-prof">${profHtml(`<p>${nMonde ? L(`On reprend « Apprendre à jouer » ? Tu en es au monde ${nMonde}.`, `Shall we carry on with “Learn to play”? You’re on world ${nMonde}.`) : L('Salut ! Je t’apprends les pièges qui font gagner.', 'Hi! I teach you the traps that win games.')}</p>`)}</div>
            <h1 class="vt-titre">${L('Les pièges qui font gagner en blitz.', 'The traps that win blitz games.')}</h1>
            <p class="vt-sous">${L('Apprends les pièges d’ouverture qui font gagner, et la réponse quand on te les tend. Chaque ligne est vérifiée par Stockfish.', 'Learn the opening traps that win games, and the answer when someone sets one for you. Every line is checked by Stockfish.')}</p>
            <div class="vt-actions">
              <button type="button" class="vt-cta" data-m-commencer>${nMonde ? L(`Continuer : monde ${nMonde}`, `Continue: world ${nMonde}`) : L('Commencer gratuitement', 'Start for free')}</button>
              <span class="vt-sans">${L('Sans compte · 5 minutes par jour', 'No account · 5 minutes a day')}</span>
            </div>
            <p class="vt-essai"><button type="button" class="vt-mini" data-m-jouer>${L('Jouer contre Miguel', 'Play Miguel')}</button> <button type="button" class="vt-mini" data-m-seul>${L('Entraîne-toi en solo', 'Practise alone')}</button> <button type="button" class="vt-mini" data-m-decouvrir>${L('Les ouvertures', 'The openings')}</button></p>
          </div>
          <figure class="vt-piege" data-vt-piege>
            <figcaption class="vt-piege-tete"><span class="vt-piege-txt"><span class="vt-surtitre">${L('Piège à connaître', 'Trap to know')}</span><span class="vt-piege-nom">${L('Le mat de Légal', 'Légal’s mate')}</span></span><span class="vt-verifie">${L('Vérifié par Stockfish', 'Checked by Stockfish')}</span></figcaption>
            <div class="board vt-plateau" role="img" aria-label="${L('Échiquier : le piège de Légal joué coup par coup', 'Board: Légal’s trap played move by move')}"><div class="board-grid" data-vt-grille></div></div>
            <div class="vt-coup" aria-live="polite"><span class="vt-coup-san" data-vt-san></span><span class="vt-coup-txt" data-vt-txt></span></div>
            <div class="vt-piege-bas"><span class="vt-points" data-vt-points aria-hidden="true"></span><button type="button" class="vt-rejouer" data-vt-rejouer>${L('Rejouer', 'Replay')}</button></div>
          </figure>
        </div>
      </div></div>
      <div class="vt-feuille"><div class="vt-large">
        <section class="vt-section">
          <span class="vt-surtitre">${L('Comment ça marche', 'How it works')}</span>
          <h2 class="vt-h2">${L('5 minutes par jour, et tu sais quoi jouer.', '5 minutes a day, and you know what to play.')}</h2>
          <ol class="vt-etapes">
            <li><span class="vt-num">1</span><h3>${L('Choisis tes ouvertures', 'Pick your openings')}</h3><p>${L('Italienne, Londres, Sicilienne… ou laisse-toi conseiller en trois questions.', 'Italian, London, Sicilian… or get a suggestion in three questions.')}</p></li>
            <li><span class="vt-num">2</span><h3>${L('Apprends les pièges et leur punition', 'Learn the traps and how to punish them')}</h3><p>${L('Trois choix par coup, une phrase pour comprendre pourquoi. Pas de pavé de théorie.', 'Three choices per move, one sentence to understand why. No wall of theory.')}</p></li>
            <li><span class="vt-num">3</span><h3>${L('Révise et corrige tes parties', 'Review and fix your games')}</h3><p>${L('Les lignes reviennent avant que tu les oublies, et tes erreurs de partie deviennent des exercices.', 'Lines come back before you forget them, and your game mistakes become exercises.')}</p></li>
          </ol>
        </section>
        <section class="vt-section">
          <span class="vt-surtitre">${L('Gratuit ou Pro', 'Free or Pro')}</span>
          <h2 class="vt-h2">${L('Essaie gratuitement. Débloque tout quand tu veux.', 'Try it for free. Unlock everything whenever you like.')}</h2>
          <div class="vt-offres">
            <div class="vt-offre">
              <div class="vt-offre-tete"><h3>${L('Gratuit', 'Free')}</h3><strong>0 €</strong></div>
              <span class="vt-offre-sous">${L('Chaque jour, sans compte', 'Every day, no account')}</span>
              <dl>
                <div><dt>${L('Variantes et leçons', 'Lines and lessons')}</dt><dd>${L('3 par ouverture', '3 per opening')}</dd></div>
                <div><dt>${L('Problèmes', 'Puzzles')}</dt><dd>${L(`${LIMITES.problemes} par jour`, `${LIMITES.problemes} a day`)}</dd></div>
                <div><dt>${L('Partie contre Miguel', 'Game against Miguel')}</dt><dd>${L('Niveaux 1 à 4', 'Levels 1 to 4')}</dd></div>
              </dl>
              <button type="button" class="vt-offre-btn" data-m-commencer-bis>${L('Commencer gratuitement', 'Start for free')}</button>
            </div>
            <div class="vt-offre vt-pro">
              <div class="vt-offre-tete"><h3>Pro</h3><strong>${esc(L(LEGAL.prix, '€' + LEGAL.prix.replace(/\s*€/, '')))}</strong></div>
              <span class="vt-offre-sous">${L('Une seule fois, à vie. Pas d’abonnement.', 'One payment, for life. No subscription.')}</span>
              <dl>
                <div><dt>${L('Variantes et leçons', 'Lines and lessons')}</dt><dd>${L('Toutes, et les nouvelles', 'All, and new ones')}</dd></div>
                <div><dt>${L('Problèmes', 'Puzzles')}</dt><dd>${L('Sans limite', 'Unlimited')}</dd></div>
                <div><dt>${L('Partie contre Miguel', 'Game against Miguel')}</dt><dd>${L('10 niveaux', '10 levels')}</dd></div>
              </dl>
              <button type="button" class="vt-offre-btn" data-m-pro>${L('Passer à Pro', 'Go Pro')}</button>
              <button type="button" class="vt-comparer" data-m-pro>${L('Tout comparer', 'Compare everything')}</button>
            </div>
          </div>
        </section>
        <footer class="vt-pied">
          <span>BlitzRefute</span>
          <a href="#/legal/mentions">${L('Mentions légales', 'Legal notice')}</a>
          <a href="#/legal/cgv">${L('Conditions de vente', 'Terms of sale')}</a>
          <a href="#/legal/confidentialite">${L('Confidentialité', 'Privacy')}</a>
          <span>${L('Noms officiels des ouvertures, calculs de Stockfish (le meilleur programme d’échecs) et vraies parties des meilleurs joueurs.', 'Official opening names, calculations by Stockfish (the strongest chess program) and real games of top players.')}</span>
        </footer>
      </div></div>
    </div>`;
    this.lier();
    this.piege();
  }

  // Le piège de Légal se joue tout seul, un coup toutes les 1,9 s ; « Rejouer » recommence.
  piege() {
    const q = (s) => this.el.querySelector(s);
    const grille = q('[data-vt-grille]');
    const etapes = PIEGE_VITRINE;
    let i = 0;
    const dessiner = () => {
      const e = etapes[i];
      const pos = positionDe(e.fen);
      grille.innerHTML = pos.map((c) => `<div class="sq ${c.clair ? 'light' : 'dark'}${e.de === c.nom || e.vers === c.nom ? ' last' : ''}">${
        c.rang ? `<span class="coord rank">${c.rang}</span>` : ''}${c.col ? `<span class="coord file">${c.col}</span>` : ''}${
        c.piece ? `<div class="piece" data-key="${c.piece}" style="background-image:url(./pieces/verre/${c.piece}.webp)"></div>` : ''}</div>`).join('');
      q('[data-vt-san]').textContent = L(e.fr, e.en);
      q('[data-vt-san]').dataset.ton = e.ton;
      q('[data-vt-txt]').textContent = L(e.texteFr, e.texteEn);
      q('[data-vt-points]').innerHTML = etapes.map((_, k) => `<span class="${k === i ? 'actif' : k < i ? 'vu' : ''}"></span>`).join('');
    };
    const lancer = () => {
      clearInterval(this.minuterie);
      this.minuterie = setInterval(() => {
        // Page quittée : on arrête.
        if (!grille.isConnected || this.el.classList.contains('hidden')) { clearInterval(this.minuterie); return; }
        if (i >= etapes.length - 1) { clearInterval(this.minuterie); return; }
        i += 1;
        dessiner();
      }, 1900);
    };
    q('[data-vt-rejouer]').addEventListener('click', () => { i = 0; dessiner(); lancer(); });
    // Toucher l'échiquier : coup suivant, avec le son (le navigateur n'autorise le son qu'après un geste).
    q('.vt-plateau').addEventListener('click', () => {
      i = i >= etapes.length - 1 ? 0 : i + 1;
      dessiner();
      const e = etapes[i];
      if (/x/.test(e.fr)) sons.prise(); else sons.coup();
      lancer();
    });
    dessiner();
    lancer();
  }
}
