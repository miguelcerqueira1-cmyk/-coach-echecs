// « Apprendre à jouer » (#/regles) : parcours en 5 mondes pour qui ne connaît pas les règles (mondes-core.js).
// Écrans : le parcours (marche du pion, carte « À revoir aujourd'hui », les mondes) → un monde (#/regles/<n> : ses
// cours, puis l'examen) → un cours (explication de Miguel, puis exercices) → fin du cours (étoiles, à retenir,
// révision conseillée). Examen : 20 exercices sans aide (80 %), puis l'épreuve pratique (EPREUVES : pions, mat avec la dame…).
// Toutes les règles viennent de chess.js (mondes-core.js).
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import * as M from './mondes-core.js';
import { profHtml, profExpression } from './prof.js';
import { langue } from './i18n.js';
import { sons } from './sons.js';
import { charger as chargerRoutine, enregistrer as enregistrerRoutine, cocher as cocherRoutine } from './routine-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const T = (a) => (Array.isArray(a) ? (langue() === 'en' ? a[1] : a[0]) : a);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const etoilesTxt = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const etoilesHtml = () => '<span class="mo-et">★</span><span class="mo-et">★</span><span class="mo-et">★</span>';
// Ce qui attend dans le monde suivant (écran « Monde validé »).
const RECAPS = {
  2: { ce: [['L’échec, et les 3 façons d’en sortir', 'Check, and the 3 ways out of it'], ['Le roque et la prise en passant', 'Castling and en passant'], ['Le mat, le pat, comment finit une partie', 'Mate, stalemate, how a game ends']], ep: ['Épreuve : faire mat avec la dame', 'Challenge: checkmate with the queen'] },
  3: { ce: [['Voir les pièces attaquées', 'Spot the attacked pieces'], ['Défendre ou mettre à l’abri', 'Defend or move to safety'], ['Prendre les pièces gratuites, bien échanger', 'Take free pieces, trade well']], ep: ['Épreuve : 12 coups sans rien perdre', 'Challenge: 12 moves without losing anything'] },
  4: { ce: [['Les 3 principes de l’ouverture : le centre, sortir ses pièces, roquer', 'The 3 principles: the centre, developing, castling'], ['Pourquoi le centre compte', 'Why the centre matters'], ['Le mat du berger : le faire et l’empêcher', 'Scholar’s mate: doing it and stopping it']], ep: ['Épreuve : sortir 4 pièces et roquer en 12 coups', 'Challenge: develop 4 pieces and castle in 12 moves'] },
  5: { ce: [['La fourchette et le clouage', 'The fork and the pin'], ['Le mat du couloir', 'The back-rank mate'], ['Le mat de l’escalier', 'The ladder mate']], ep: ['Épreuve : le mat de l’escalier avec deux tours', 'Challenge: the ladder mate with two rooks'] },
};
const RECAP_FIN = { ce: [['Quelques questions rapides sur ta façon de jouer', 'A few quick questions about how you play'], ['Ton plan du jour, fait pour toi', 'Your plan for today, made for you'], ['Chaque jour : un monde à refaire sans faute', 'Each day: one world to redo without a mistake']] };
const nomPiece = (t) => M.nomPiece(t, langue());
const Maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const NOMS_VAL = { p: ['pion', 'pawn'], n: ['cavalier', 'knight'], b: ['fou', 'bishop'], r: ['tour', 'rook'], q: ['dame', 'queen'] };

export class MondesPage {
  constructor({ el }) { this.el = el; }

  $(s) { return this.el.querySelector(s); }

  show() {
    clearTimeout(this.minuteur);
    this.d = M.lire();
    const m = location.hash.match(/^#\/regles\/(\d)/);
    const v = location.hash.match(/^#\/regles\/valide\/(\d)/);
    if (location.hash.startsWith('#/regles/jour')) this.lancerSansFaute();
    else if (v && M.mondeFini(this.d, Number(v[1]))) this.renderMondeFini(Number(v[1]));
    else if (m && M.MONDES.some((x) => x.n === Number(m[1]))) this.renderMonde(Number(m[1]));
    else if (!this.d.introVue && !M.mondesFinis(this.d) && !M.coursFaits(this.d, 1)) this.renderIntro();
    else this.renderParcours();
  }

  aller(hash) { if (location.hash === hash) this.show(); else location.hash = hash; }

  // haut : remonter en haut de l'écran. Pas entre deux exercices ou deux écrans d'explication (retour du 19 déc. :
  // il fallait réajuster la page à chaque fois).
  page(tete, corps, cls = '', { haut = true } = {}) {
    const arrive = this.arrive ? ' mo-arrive' : '';
    this.arrive = false;
    this.el.innerHTML = `<div class="decouvrir mondes ${cls}${arrive}">${tete}<div class="dec-feuille">${corps}</div></div>`;
    if (haut) window.scrollTo(0, 0);
  }

  tete({ titre, sous = '', retour = null, extra = '' }) {
    return `<header class="dec-tete">${retour ? `<button type="button" class="dec-quitter" data-retour>${esc(retour)}</button>` : ''}<h1>${esc(titre)}</h1>${sous ? `<p class="small muted">${sous}</p>` : ''}${extra}</header>`;
  }

  // Marche du pion : colonne verticale de l'échiquier (rangées 1 à 8), le pion monte de « depuis » à sa rangée actuelle
  // (Dame en 8e). L'animation ne se joue que si le pion a avancé depuis la dernière fois (d.rangeeVue).
  route(depuis = null) {
    const r = M.rangeePion(M.mondesFinis(this.d));
    const de = depuis ?? this.d.rangeeVue ?? 0;
    const cases = [8, 7, 6, 5, 4, 3, 2, 1].map((x) => `<i class="${x % 2 ? 'f' : 'c'}${x < r && x > 1 ? ' fait' : ''}"><b>${x}</b></i>`).join('');
    return `<div class="mo-route" data-mo-rangee="${r}" aria-label="${L(`Ton pion est en ${r}e rangée`, `Your pawn is on rank ${r}`)}">${cases}<img class="mo-dame-loin" src="./pieces/verre/wQ.webp" alt=""><img class="mo-pion" data-mo-pion data-de="${Math.min(de, r)}" data-vers="${r}" src="./pieces/verre/${de >= 8 ? 'wQ' : 'wP'}.webp" alt="" style="--r:${Math.min(de, r)}"></div>`;
  }

  // Lance la montée du pion (après l'affichage) et retient la rangée vue.
  monterPion() {
    const p = this.$('[data-mo-pion]');
    if (!p) return;
    const vers = Number(p.dataset.vers);
    this.d = M.ecrire({ ...M.lire(), rangeeVue: vers });
    if (Number(p.dataset.de) === vers) return;
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fin = () => { if (vers >= 8) p.src = './pieces/verre/wQ.webp'; p.classList.add('arrive'); };
    requestAnimationFrame(() => requestAnimationFrame(() => {
      p.style.setProperty('--r', vers);
      if (reduit) fin(); else this.minuteurPion = setTimeout(fin, 1300);
    }));
  }

  // ---------- Arrivée (une seule fois) : l'échiquier se pose, le pion tombe sur e2, Miguel présente le voyage ----------
  renderIntro() {
    const cases = [];
    for (let r = 8; r >= 1; r--) for (let f = 0; f < 8; f++) cases.push(`<i class="${(r + f) % 2 ? 'c' : 'f'}" style="animation-delay:${((8 - r + f) * 0.04).toFixed(2)}s"></i>`);
    this.el.innerHTML = `<div class="mo-intro" data-mo-intro>
      <h1>${L('Apprendre à jouer', 'Learn to play')}<small>${L('5 mondes · ton pion va traverser l’échiquier', '5 worlds · your pawn will cross the board')}</small></h1>
      <div class="mo-intro-plateau"><div class="mo-intro-cases">${cases.join('')}</div><img class="mo-intro-pion" src="./pieces/verre/wP.webp" alt=""></div>
      <div class="mo-intro-bulle">${profHtml(`<p>${L('Voici ton pion. À chaque monde réussi, il avance. Au bout, il devient une dame !', 'Here is your pawn. Each world you complete, it moves forward. At the end, it becomes a Queen!')}</p>`, 'content')}</div>
      <button type="button" class="mo-intro-go" data-mo-intro-go>${L('C’est parti', 'Let’s go')}</button>
      <button type="button" class="link-btn mo-intro-passer" data-mo-passer>${L('Je connais déjà les règles', 'I already know the rules')}</button>
    </div>`;
    window.scrollTo(0, 0);
    this.$('[data-mo-intro-go]').addEventListener('click', () => {
      this.d = M.ecrire({ ...M.lire(), introVue: true });
      this.renderParcours();
    });
    this.$('[data-mo-passer]').addEventListener('click', () => { M.ecrire({ ...M.lire(), actif: false, introVue: true }); location.hash = '#/ouvertures'; });
  }

  // ---------- Le parcours ----------
  renderParcours() {
    const d = this.d;
    const finis = M.mondesFinis(d);
    const revoir = M.aRevoir(d);
    const ligne = (m) => {
      const ouvert = M.mondeOuvert(d, m.n);
      const fini = M.mondeFini(d, m.n);
      const dispo = M.disponible(m.n);
      const total = (M.COURS[m.n] || []).length;
      const faits = M.coursFaits(d, m.n);
      const maitrises = (M.COURS[m.n] || []).filter((c) => M.estMaitrise(M.etatCours(d, m.n, c.id))).length;
      const etat = fini ? `${faits}/${total}${maitrises ? ` · ${maitrises} ♔` : ''}` : ouvert && dispo ? L(`${faits}/${total} cours`, `${faits}/${total} lessons`) : !dispo ? L('Bientôt', 'Soon') : '';
      const cls = fini ? 'fait' : ouvert && dispo ? 'actu' : 'ferme';
      return `<button type="button" class="mo-monde ${cls}" data-mo-monde="${m.n}" ${ouvert && dispo ? '' : 'disabled'}><span class="mo-n">${fini ? '✓' : m.n}</span><span class="mo-txt"><strong>${esc(T(m.titre))}</strong><small>${esc(T(m.sous))}${cls === 'actu' && faits ? ` · ${esc(etat)}` : ''}</small></span>${cls === 'actu' ? `<span class="mo-go">${faits ? L('Continuer', 'Continue') : L('Commencer', 'Start')}</span>` : `<span class="mo-etat">${esc(etat)}</span>`}</button>`;
    };
    const tete = this.tete({
      titre: L('Apprendre à jouer', 'Learn to play'),
      sous: d.fini ? L('Ton pion est devenu une dame !', 'Your pawn became a Queen!') : L(`Ton pion avance : monde ${Math.min(finis + 1, 5)} sur 5`, `Your pawn is advancing: world ${Math.min(finis + 1, 5)} of 5`),
      retour: L('‹ Accueil', '‹ Home'),
    });
    this.page(tete, `
      ${d.fini ? `<div class="mo-carte mo-fin-parcours">${profHtml(`<p>${L('Tu connais les règles et les bonnes bases. Maintenant, on construit ton plan du jour.', 'You know the rules and the good basics. Now let’s build your plan for today.')}</p>`, 'fier')}<button type="button" class="primary" data-mo-routine>${L('Créer mon plan du jour', 'Create my daily plan')}</button></div>` : ''}
      ${revoir.length ? `<div class="mo-revision" data-mo-revision-carte><span><strong>${L('À revoir aujourd’hui', 'To review today')}</strong><small>${L('5 exercices · conseillé, pas obligatoire', '5 exercises · recommended, not required')}</small></span><button type="button" class="primary" data-mo-revision>${L('À toi', 'Your turn')}</button></div>` : ''}
      <div class="mo-traversee">${this.route()}<div class="mo-mondes">${M.MONDES.map(ligne).join('')}</div></div>
      ${finis === 0 && !M.coursFaits(d, 1) ? profHtml(`<p>${L('Salut ! Ici, tu apprends à jouer, pas à pas. Commence par le monde 1 : les pièces.', 'Hi! Here you learn to play, step by step. Start with world 1: the pieces.')}</p>`) : ''}
      ${d.fini ? '' : `<p class="mo-passer"><button type="button" class="link-btn" data-mo-passer>${L('Je connais déjà les règles', 'I already know the rules')}</button></p>`}`);
    this.monterPion();
    this.$('[data-retour]').addEventListener('click', () => { location.hash = '#/maison'; });
    this.el.querySelectorAll('[data-mo-monde]').forEach((b) => b.addEventListener('click', () => this.aller(`#/regles/${b.dataset.moMonde}`)));
    this.$('[data-mo-revision]')?.addEventListener('click', () => this.lancer({ mode: 'revision', liste: M.revisionDuJour(this.d) }));
    this.$('[data-mo-routine]')?.addEventListener('click', () => { location.hash = '#/ouvertures'; });
    this.$('[data-mo-passer]')?.addEventListener('click', () => { M.ecrire({ ...M.lire(), actif: false }); location.hash = '#/ouvertures'; });
  }

  // ---------- Un monde ----------
  renderMonde(n) {
    const d = this.d;
    const monde = M.MONDES.find((m) => m.n === n);
    const cours = M.COURS[n] || [];
    if (!M.mondeOuvert(d, n) || !cours.length) { this.aller('#/regles'); return; }
    const today = M.jourLocal();
    const actuel = cours.findIndex((c) => !M.etatCours(d, n, c.id));
    const ligne = (c, i) => {
      const e = M.etatCours(d, n, c.id);
      const ouvert = M.coursOuvert(d, n, i);
      const revoir = e && !M.estMaitrise(e) && e.prochaine <= today && e.revu !== today;
      const droite = e ? `<span class="mo-etoiles">${etoilesTxt(e.etoiles)}</span>` : i === actuel ? `<span class="mo-go">${L('À toi', 'Your turn')}</span>` : `<span class="mo-etoiles vide">☆☆☆</span>`;
      return `<button type="button" class="mo-cours${i === actuel ? ' actu' : ''}${ouvert ? '' : ' ferme'}" data-mo-cours="${c.id}" ${ouvert ? '' : 'disabled'}><span class="mo-txt"><strong>${esc(T(c.titre))}${M.estMaitrise(e) ? ` <span class="mo-couronne" title="${L('Maîtrisé', 'Mastered')}">♔ ${L('maîtrisé', 'mastered')}</span>` : ''}${revoir ? ` <span class="mo-pastille">${L('à revoir', 'to review')}</span>` : ''}</strong><small>${esc(T(c.sous))}</small></span>${droite}</button>`;
    };
    const tous = M.tousFaits(d, n);
    const exosOk = M.exercicesExamenOk(d, n);
    const fini = M.mondeFini(d, n);
    const ep = EPREUVES[n] || EPREUVES[1];
    const examen = `<button type="button" class="mo-cours mo-examen${tous && !fini ? ' actu' : ''}${tous ? '' : ' ferme'}" data-mo-examen ${tous ? '' : 'disabled'}><span class="mo-txt"><strong>${fini ? '✓ ' : ''}${L('Examen du monde', 'World exam')}</strong><small>${exosOk && !fini ? L(`Exercices réussis : il reste ${T(ep.reste)}`, `Exercises passed: ${T(ep.reste)} is left`) : L(`20 exercices sans aide, puis ${T(ep.court)}`, `20 exercises without help, then ${T(ep.court)}`)}</small></span></button>`;
    // Retour du testeur (20 déc.) : arrivé au monde 2, il avait oublié le monde 1. Un petit rappel avant de commencer,
    // et l'antisèche du monde précédent (la 1re phrase « À retenir » de chaque cours), toujours là.
    const prec = n > 1 ? M.COURS[n - 1] || [] : [];
    const rappel = prec.length ? `<div class="mo-rappel-monde">${M.coursFaits(d, n) ? '' : `<button type="button" class="mo-revision" data-mo-rappel><span><strong>${L(`Petit rappel du monde ${n - 1}`, `Quick reminder of world ${n - 1}`)}</strong><small>${L('6 exercices · conseillé avant de commencer', '6 exercises · recommended before you start')}</small></span><span class="mo-go">${L('À toi', 'Your turn')}</span></button>`}
      <details class="mo-antiseche" data-mo-antiseche><summary>${L(`Antisèche du monde ${n - 1}`, `World ${n - 1} cheat sheet`)}</summary><ul>${prec.map((c) => `<li><strong>${esc(T(c.titre))}</strong> · ${esc(T(c.memo[0]))}</li>`).join('')}</ul></details></div>` : '';
    this.page(this.tete({ titre: L(`Monde ${n} · ${T(monde.titre)}`, `World ${n} · ${T(monde.titre)}`), sous: L(`${cours.length} cours · 1 examen`, `${cours.length} lessons · 1 exam`), retour: L('‹ Parcours', '‹ Path') }), `${rappel}<div class="mo-liste">${cours.map(ligne).join('')}${examen}</div>`);
    this.$('[data-mo-rappel]')?.addEventListener('click', () => this.lancer({ mode: 'rappel', monde: n, liste: M.rappelDe(n - 1, Date.now() % 1000) }));
    this.$('[data-retour]').addEventListener('click', () => this.aller('#/regles'));
    this.el.querySelectorAll('[data-mo-cours]').forEach((b) => b.addEventListener('click', () => this.renderCours(n, b.dataset.moCours, 0)));
    this.$('[data-mo-examen]')?.addEventListener('click', () => (exosOk && !fini ? this.renderEpreuve(n) : this.lancer({ mode: 'examen', monde: n, liste: M.examenDe(n, Date.now() % 1000) })));
  }

  // ---------- Un cours : l'explication ----------
  renderCours(n, id, etape) {
    const c = M.coursDe(n, id);
    const ex = c.explication[etape];
    const fen = ex.fen || M.fenDe(ex.pieces || {});
    const dernier = etape === c.explication.length - 1;
    this.page(this.tete({ titre: T(c.titre), sous: `${L(`Explication · ${etape + 1} sur ${c.explication.length}`, `Explanation · ${etape + 1} of ${c.explication.length}`)} · ${camp(ex.camp === 'b')}`, retour: '✕' }), `
      <div class="mo-points" aria-hidden="true">${c.explication.map((_, i) => `<i class="${i <= etape ? 'on' : ''}"></i>`).join('')}</div>
      ${profHtml(`<p data-mo-texte>${esc(T(ex.texte))}</p>`)}
      <div class="board-wrap mo-board" data-mo-board></div>
      <div class="mo-nav">${etape ? `<button type="button" data-mo-avant>${L('‹ Avant', '‹ Back')}</button>` : ''}<button type="button" class="primary" data-mo-suivant>${dernier ? L('Aux exercices', 'To the exercises') : L('Suivant', 'Next')}</button></div>`, 'mo-explication', { haut: etape === 0 });
    const board = new Board(this.$('[data-mo-board]'), {});
    board.setPosition(M.partie(fen));
    if (ex.fleches) board.setArrows(ex.fleches.map((f) => ({ ...f, kind: f.kind || 'best' })));
    marquer(board, { point: ex.points || [] });
    // Monde 1 (retour du testeur, 20 déc.) : la pièce saute sur quelques-unes de ses cases, puis tous les points
    // apparaissent ; toucher l'échiquier rejoue l'animation (maquette https://claude.ai/artifact/TKij1efyQ8Jhrn2kWaHXDe).
    const seules = Object.entries(ex.pieces || {}).filter(([, t]) => /[A-Z]/.test(t));
    if (n === 1 && ex.points?.length && seules.length === 1) {
      const [de] = seules[0];
      const vers = M.casesDemo(de, ex.points);
      const jouer = () => this.animerCases(board, de, vers, ex.points, ex.pieces[de] === 'N');
      board.el.addEventListener('click', jouer);
      jouer();
    }
    this.$('[data-retour]').addEventListener('click', () => this.renderMonde(n));
    this.$('[data-mo-avant]')?.addEventListener('click', () => this.renderCours(n, id, etape - 1));
    this.$('[data-mo-suivant]').addEventListener('click', () => (dernier ? this.lancer({ mode: 'cours', monde: n, id, liste: M.exercicesDe(n, id, Date.now() % 1000) }) : this.renderCours(n, id, etape + 1)));
  }

  // La pièce part de sa case, saute sur chaque case de « vers » et revient, en laissant un point ; à la fin, tous les points.
  animerCases(board, de, vers, tous, saut) {
    (this.minuteursAnim || []).forEach(clearTimeout);
    this.minuteursAnim = [];
    board.el.querySelector('.mo-vol')?.remove();
    const src = board.squares[de]?.querySelector('.piece');
    const fin = () => { board.el.querySelector('.mo-vol')?.remove(); if (src) src.style.visibility = ''; marquer(board, { point: tous }); };
    if (!src || !vers.length || matchMedia('(prefers-reduced-motion: reduce)').matches) { fin(); return; }
    // Position mesurée à chaque saut (retour du testeur, 24 déc.) : si la page défile ou glisse pendant l'animation,
    // la pièce reste sur l'échiquier (mesurer l'échiquier une seule fois au début l'envoyait hors des cases).
    const place = (sq) => {
      const boite = board.el.getBoundingClientRect();
      const r = board.squares[sq].getBoundingClientRect();
      return `translate(${r.left - boite.left - board.el.clientLeft}px, ${r.top - boite.top - board.el.clientTop}px)`;
    };
    const taille = board.squares[de].getBoundingClientRect().width;
    const vol = src.cloneNode(true);
    vol.className = `piece mo-vol${saut ? ' saute' : ''}`;
    Object.assign(vol.style, { width: `${taille}px`, height: `${taille}px`, transform: place(de), visibility: '' });
    board.el.append(vol);
    src.style.visibility = 'hidden';
    marquer(board, { point: [] });
    const vus = [];
    const bond = (sq) => { vol.style.transform = place(sq); if (saut) { vol.classList.remove('bond'); void vol.offsetWidth; vol.classList.add('bond'); } };
    const plus = (ms, f) => this.minuteursAnim.push(setTimeout(() => { if (board.el.isConnected) f(); }, ms));
    let t = 400;
    for (const sq of vers) {
      plus(t, () => bond(sq));
      plus(t + 420, () => { vus.push(sq); marquer(board, { point: vus }); });
      t += saut ? 600 : 750;
      plus(t, () => bond(de));
      t += saut ? 450 : 550;
    }
    plus(t, fin);
  }

  // ---------- « Monde N sans faute » (routine du jour, après les 5 mondes) ----------
  lancerSansFaute() {
    const j = M.mondeSansFaute(this.d);
    if (!j) { this.aller('#/regles'); return; }
    this.lancer({ mode: 'sansfaute', monde: j.monde, liste: M.sansFauteDe(j.monde, Date.now() % 1000) });
  }

  renderFinSansFaute(r) {
    const bons = r.resultats.filter((x) => x.ok).length;
    const total = r.resultats.length;
    const ok = bons === total;
    const date = M.jourLocal();
    if (ok) {
      this.d = M.ecrire(M.noterSansFaute(this.d, r.monde, true, date));
      enregistrerRoutine(cocherRoutine(chargerRoutine(), date, 'monde', true));
    }
    const dernier = r.monde >= M.MONDES.length;
    const msg = !ok ? L(`${bons} sur ${total}. Il faut tout réussir : retente maintenant, ou demain dans ton plan du jour.`, `${bons} out of ${total}. You need them all: try again now, or tomorrow in your daily plan.`)
      : dernier ? L('Les 5 mondes sans faute : tu connais vraiment les règles. Ils quittent ton plan du jour.', 'All 5 worlds without a mistake: you really know the rules. They leave your daily plan.')
      : L(`Sans faute ! Demain, dans ton plan du jour : le monde ${r.monde + 1}.`, `No mistakes! Tomorrow, in your daily plan: world ${r.monde + 1}.`);
    this.page(this.tete({ titre: L(`Monde ${r.monde} sans faute`, `World ${r.monde} without a mistake`), sous: esc(T(M.MONDES[r.monde - 1].titre)) }), `
      <div class="mo-res" data-mo-sans-faute="${ok ? 'ok' : 'ko'}"><span><b data-mo-bons>${bons}/${total}</b>${L('réussis', 'correct')}</span></div>
      ${profHtml(`<p>${msg}</p>`, ok ? 'fier' : 'decu')}
      <div class="mo-nav">${ok ? '' : `<button type="button" data-mo-retenter>${L('Retenter', 'Try again')}</button>`}<button type="button" class="primary" data-mo-ok>${L('Retour à mon plan', 'Back to my plan')}</button></div>`);
    this.$('[data-mo-retenter]')?.addEventListener('click', () => this.lancerSansFaute());
    this.$('[data-mo-ok]').addEventListener('click', () => { location.hash = '#/entrainement'; });
  }

  // ---------- Exercices (cours, révision, examen) ----------
  lancer(run) {
    if (!run.liste?.length) { this.aller('#/regles'); return; }
    this.run = { ...run, i: 0, fautes: 0, resultats: [] };
    this.renderExo();
  }

  titreRun() {
    const r = this.run;
    if (r.mode === 'cours') return T(M.coursDe(r.monde, r.id).titre);
    if (r.mode === 'revision') return L('Révision du jour', 'Today’s review');
    if (r.mode === 'rappel') return L(`Rappel du monde ${r.monde - 1}`, `World ${r.monde - 1} reminder`);
    if (r.mode === 'sansfaute') return L(`Monde ${r.monde} sans faute`, `World ${r.monde} without a mistake`);
    return L(`Examen · ${T(M.MONDES[r.monde - 1].titre)}`, `Exam · ${T(M.MONDES[r.monde - 1].titre)}`);
  }

  renderExo() {
    const r = this.run;
    const e = r.liste[r.i];
    const examen = r.mode === 'examen' || r.mode === 'sansfaute';
    const noirs = e.type === 'coup' && e.fen?.split(' ')[1] === 'b';
    this.page(this.tete({ titre: this.titreRun(), sous: `${L(`Exercice ${r.i + 1} sur ${r.liste.length}`, `Exercise ${r.i + 1} of ${r.liste.length}`)} · ${camp(noirs)}`, retour: '✕' }), `
      <div class="mo-barre" aria-hidden="true"><i style="width:${Math.round((r.i / r.liste.length) * 100)}%"></i></div>
      ${profHtml(`<p data-mo-consigne>${consigne(e)}</p>`, examen ? 'concentre' : 'content')}
      <p class="mo-compteur" data-mo-compteur ${e.type === 'etoiles' ? '' : 'hidden'}></p>
      <div class="board-wrap mo-board" data-mo-board ${e.type === 'choix' && !e.fen ? 'hidden' : ''}></div>
      <div class="mo-reponses" data-mo-reponses></div>
      <p class="mo-retour" data-mo-fb role="status"></p>
      <div class="mo-nav" data-mo-continuer hidden><button type="button" data-mo-refaire>${L('Refaire', 'Try again')}</button><button type="button" class="primary" data-mo-continuer-btn>${L('Continuer', 'Continue')}</button></div>`, `mo-exo${r.i ? ' mo-glisse-in' : ''}`, { haut: r.i === 0 });
    this.$('[data-retour]').addEventListener('click', () => { if (confirm(L('Arrêter maintenant ? Ce que tu as fait ici ne sera pas compté.', 'Stop now? What you did here won’t be counted.'))) this.quitterRun(); });
    this.$('[data-mo-continuer-btn]').addEventListener('click', () => this.suivant());
    // Refaire le même exercice (la 1re réponse reste celle qui compte).
    this.$('[data-mo-refaire]').addEventListener('click', () => { clearTimeout(this.minuteur); this.renderExo(); });
    this.repondu = false;
    const board = new Board(this.$('[data-mo-board]'), { onMove: (mv) => this.onMove(mv), expliquer: ['coup', 'prendre', 'mieux', 'etoiles'].includes(e.type) && !examen });
    this.board = board;
    const fen = e.fen || M.fenDe({});
    if (e.type === 'etoiles') { this.cur = e.from; this.restant = [...e.etoiles]; this.coups = 0; this.dessinerEtoiles(); }
    else if (e.type === 'coup') { this.chess = new Chess(e.fen); if (this.chess.turn() === 'b') board.setOrientation('b'); board.setPosition(this.chess, { interactive: true }); if (e.fleche) board.setArrows([{ ...e.fleche, kind: 'reply' }]); }
    else if (e.type === 'prendre' || e.type === 'mieux') { this.chess = M.partie(fen); board.setPosition(this.chess, { interactive: true }); }
    else board.setPosition(M.partie(fen));
    // « Le roi est-il en échec ? » : la case rouge donnerait la réponse (audit 24 déc.).
    if (e.sansEchec) { board.checkSquare = null; board.render(); }
    if (e.type === 'choix' && (e.fleche || e.fleches)) board.setArrows((e.fleches || [e.fleche]).map((f) => ({ ...f, kind: e.fleches ? 'stat' : 'best' })));
    if (e.cible && (e.type === 'choix' || e.type === 'coup')) marquer(board, { cible: [e.cible] });
    if (e.type === 'ouinon') {
      board.selected = e.from; board.render(); // la pièce de la question est surlignée
      marquer(board, { cible: [e.cible] });
      this.boutons([[L('Oui', 'Yes'), true], [L('Non', 'No'), false]], (v) => {
        const ok = v === e.reponse;
        marquer(board, { cible: [e.cible], point: M.destinations(e.fen, e.from) });
        this.resultat(ok, ok ? '' : e.reponse ? L(`Si : ${nomPiece(e.piece)} peut y aller. Les points montrent toutes ses cases.`, `Yes: ${nomPiece(e.piece)} can go there. The dots show all its squares.`) : L(`Non : ${nomPiece(e.piece)} ne peut pas y aller. Les points montrent ses cases.`, `No: ${nomPiece(e.piece)} can’t go there. The dots show its squares.`));
      });
    }
    if (e.type === 'choix') {
      this.boutons(e.options.map((o, i) => [T(o), i]), (v) => {
        const ok = v === e.bonne;
        const pourquoi = e.raison ? ` ${T(e.raison)}` : '';
        this.resultat(ok, ok ? pourquoi.trim() : L(`La bonne réponse : ${T(e.options[e.bonne])}.${pourquoi}`, `The right answer: ${T(e.options[e.bonne])}.${pourquoi}`));
      });
    }
    // Toucher toutes les cases où la pièce peut aller, puis « Vérifier ».
    if (e.type === 'toutes' || e.type === 'marquer') {
      const choisies = new Set();
      if (e.from) { board.selected = e.from; board.render(); }
      board.el.classList.add('mo-cases');
      const zone = this.$('[data-mo-reponses]');
      zone.innerHTML = `<button type="button" class="primary mo-verifier" data-mo-verifier disabled>${L('Vérifier', 'Check')}</button>`;
      const btn = zone.querySelector('[data-mo-verifier]');
      board.el.addEventListener('click', (ev) => {
        const sq = ev.target.closest('[data-sq]')?.dataset.sq;
        if (!sq || this.repondu || sq === e.from) return;
        if (choisies.has(sq)) choisies.delete(sq); else choisies.add(sq);
        marquer(board, { point: [...choisies] });
        btn.disabled = !choisies.size;
        btn.textContent = choisies.size ? L(`Vérifier (${choisies.size})`, `Check (${choisies.size})`) : L('Vérifier', 'Check');
      });
      btn.addEventListener('click', () => {
        if (this.repondu) return;
        btn.disabled = true;
        const bonnes = new Set(e.cases);
        const faux = [...choisies].filter((x) => !bonnes.has(x));
        const oublis = e.cases.filter((x) => !choisies.has(x));
        const ok = !faux.length && !oublis.length;
        marquer(board, { point: e.cases, faux });
        if (e.type === 'marquer') this.resultat(ok, ok ? '' : L(`Les bonnes cases sont marquées (${e.cases.length}).${faux.length ? ' En rouge : tes erreurs.' : ''}`, `The right squares are marked (${e.cases.length}).${faux.length ? ' In red: your mistakes.' : ''}`));
        // Case de prise oubliée (retour du testeur, 24 déc.) : on dit pourquoi elle compte.
        const priseOubliee = prises(e).filter((x) => oublis.includes(x));
        const motPrise = priseOubliee.length ? L(` La case ${priseOubliee.join(', ')} compte aussi : il y a une pièce noire, ta pièce peut la prendre et se poser à sa place.`, ` Square ${priseOubliee.join(', ')} counts too: there is a black piece, your piece can capture it and land there.`) : '';
        if (e.type !== 'marquer') this.resultat(ok, ok ? '' : L(`Les points montrent toutes les cases (${e.cases.length}).${motPrise}${faux.length ? ' En rouge : les cases où elle ne peut pas aller.' : ''}`, `The dots show all the squares (${e.cases.length}).${motPrise}${faux.length ? ' In red: squares it can’t reach.' : ''}`));
      });
    }
    if (e.type === 'case') {
      board.el.classList.add('mo-cases');
      board.el.addEventListener('click', (ev) => {
        const sq = ev.target.closest('[data-sq]')?.dataset.sq;
        if (!sq || this.repondu) return;
        const ok = sq === e.cible;
        marquer(board, ok ? { cible: [sq] } : { faux: [sq], cible: [e.cible] });
        this.resultat(ok, ok ? '' : L(`Tu as touché ${sq}. La case ${e.cible} est entourée.`, `You tapped ${sq}. Square ${e.cible} is circled.`));
      });
    }
  }

  boutons(options, onChoix) {
    const zone = this.$('[data-mo-reponses]');
    zone.innerHTML = options.map(([txt], i) => `<button type="button" class="mo-choix" data-mo-choix="${i}">${esc(txt)}</button>`).join('');
    zone.querySelectorAll('[data-mo-choix]').forEach((b) => b.addEventListener('click', () => {
      if (this.repondu) return;
      zone.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      b.classList.add('choisi');
      onChoix(options[Number(b.dataset.moChoix)][1]);
    }));
  }

  dessinerEtoiles(lastMove = null) {
    const e = this.run.liste[this.run.i];
    const base = {};
    for (const row of M.partie(e.fen).board()) for (const p of row) if (p && p.square !== e.from) base[p.square] = p.color === 'w' ? p.type.toUpperCase() : p.type;
    this.fenEtoiles = M.fenDe({ ...base, [this.cur]: e.piece.toUpperCase() });
    this.board.setPosition(M.partie(this.fenEtoiles), { interactive: !this.repondu, lastMove });
    // Comme à l'examen (retour du testeur, 21 déc.) : on touche sa pièce pour la bouger.
    marquer(this.board, { etoile: this.restant });
    const cpt = this.$('[data-mo-compteur]');
    if (cpt) cpt.innerHTML = L(`Étoiles : <b>${e.etoiles.length - this.restant.length} / ${e.etoiles.length}</b> · Coups : <b>${this.coups}</b> (${e.optimum} au mieux)`, `Stars: <b>${e.etoiles.length - this.restant.length} / ${e.etoiles.length}</b> · Moves: <b>${this.coups}</b> (${e.optimum} at best)`);
  }

  onMove({ from, to, promotion }) {
    if (this.repondu) return;
    const e = this.run.liste[this.run.i];
    if (e.type === 'etoiles') {
      if (from !== this.cur) { this.dessinerEtoiles(); this.board.flashError(to, L(`Joue avec ${nomPiece(e.piece)}.`, `Play with ${nomPiece(e.piece)}.`)); return; }
      this.cur = to; this.coups++;
      this.restant = this.restant.filter((s) => s !== to);
      if (!this.restant.length) {
        const ok = this.coups <= e.optimum + 1;
        this.repondu = true;
        this.dessinerEtoiles({ from, to });
        this.resultat(ok, ok ? '' : L(`Toutes les étoiles en ${this.coups} coups. C’était possible en ${e.optimum} : cherche le chemin le plus court !`, `All the stars in ${this.coups} moves. It was possible in ${e.optimum}: look for the shortest path!`));
        return;
      }
      this.dessinerEtoiles({ from, to });
      return;
    }
    if (e.type === 'prendre' || e.type === 'mieux') {
      const avant = M.partie(e.fen);
      let mv; try { mv = avant.move({ from, to, promotion: promotion || 'q' }); } catch { mv = null; }
      if (!mv) return;
      this.board.setPosition(avant, { lastMove: mv });
      if (e.type === 'prendre') {
        const ok = !!mv.captured;
        if (!ok) this.montrerPrises(e);
        this.resultat(ok, ok ? '' : L('Ce coup ne prend rien. Les flèches montrent les prises possibles.', 'That move captures nothing. The arrows show the possible captures.'));
      } else {
        const ok = to === e.bonne;
        const prise = M.partie(e.fen).get(e.bonne)?.type;
        if (!ok) this.montrerPrises(e, e.bonne);
        this.resultat(ok, ok ? '' : mv.captured ? L(`Tu as pris : ${T(NOMS_VAL[mv.captured])} (${M.VALEURS[mv.captured]}). Mieux : ${T(NOMS_VAL[prise])} (${M.VALEURS[prise]}).`, `You took: ${T(NOMS_VAL[mv.captured])} (${M.VALEURS[mv.captured]}). Better: ${T(NOMS_VAL[prise])} (${M.VALEURS[prise]}).`) : L('Ce coup ne prend rien. La flèche montre la meilleure prise.', 'That move captures nothing. The arrow shows the best capture.'));
      }
      return;
    }
    if (e.type === 'coup') {
      const c = new Chess(e.fen);
      let mv; try { mv = c.move({ from, to, promotion: promotion || 'q' }); } catch { mv = null; }
      if (!mv) return;
      this.board.setPosition(c, { lastMove: mv });
      const flag = { roque: /[kq]/, passant: /e/, promotion: /p/ }[e.special];
      const convient = (m) => (flag ? flag.test(m.flags) : M.coupConvient(e.special, e.fen, m));
      const ok = convient(mv);
      if (!ok) {
        const bon = new Chess(e.fen).moves({ verbose: true }).filter(convient);
        this.board.setArrows(bon.slice(0, 2).map((m) => ({ from: m.from, to: m.to, kind: 'best' })));
      }
      const facon = mv.piece === 'k' ? L('tu as bougé ton roi', 'you moved your king') : mv.captured ? L('tu as pris la pièce qui attaque', 'you captured the attacker') : L('tu as mis une pièce entre les deux', 'you put a piece in between');
      const msg = ok
        ? (e.special === 'sortir' ? L(`Ton roi n’est plus en échec : ${facon}.`, `Your king is out of check: ${facon}.`) : e.special === 'promotion' && mv.promotion !== 'q' ? L('C’est bien une promotion ! Mais la dame est presque toujours le meilleur choix.', 'That is a promotion! But the queen is almost always the best choice.') : '')
        : { roque: L('Ce n’est pas le roque : touche le roi, puis la case à deux pas de lui (flèche verte).', 'That isn’t castling: tap the king, then the square two steps away (green arrow).'), passant: L('Ce n’est pas la prise en passant : la flèche verte la montre.', 'That isn’t the en passant capture: the green arrow shows it.'), promotion: L('Amène ton pion tout au bout (flèche verte).', 'Bring your pawn to the very end (green arrow).'), ...RATE_ROI(mv, c) }[e.special];
      this.resultat(ok, msg);
    }
  }

  montrerPrises(e, seule = null) {
    const prises = M.partie(e.fen).moves({ square: e.from, verbose: true }).filter((m) => m.captured && (!seule || m.to === seule));
    this.board.setArrows(prises.map((m) => ({ from: m.from, to: m.to, kind: 'best' })));
  }

  // Résultat d'un exercice : bravo et suite automatique, ou la bonne réponse et « Continuer ».
  // À l'examen aussi, la bonne réponse est montrée en cas d'erreur ; « Refaire » rejoue l'exercice sans changer la note.
  resultat(ok, msg = '') {
    if (this.repondu && this.run.resultats.length > this.run.i) return;
    this.repondu = true;
    const r = this.run;
    const e = r.liste[r.i];
    const refait = r.resultats.length > r.i; // « Refaire » : la 1re réponse reste celle qui compte
    if (!refait) {
      r.resultats.push({ ok, cours: e.cours || (r.mode === 'cours' ? { monde: r.monde, id: r.id } : null) });
      if (!ok) r.fautes++;
    }
    const fb = this.$('[data-mo-fb]');
    const examen = r.mode === 'examen' || r.mode === 'sansfaute';
    profExpression(this.el, ok ? 'bravo' : examen ? 'concentre' : 'decu');
    if (ok) { sons.reussite(); if (this.board.lastMove) this.board.flashOk(this.board.lastMove.to); } else { sons.erreur(); this.board.trembler(); }
    this.board.interactive = false;
    this.board.render();
    if (ok && !msg) {
      fb.className = 'mo-retour ok';
      fb.textContent = L('Bravo !', 'Well done!');
      this.minuteur = setTimeout(() => this.suivant(), 900);
    } else if (ok) {
      // Réussi avec une explication à lire : on attend « Continuer ».
      fb.className = 'mo-retour ok';
      fb.textContent = `${L('Bravo !', 'Well done!')} ${msg}`;
      this.$('[data-mo-continuer]').hidden = false;
    } else if (examen) {
      // Retour du testeur (21 déc.) : même à l'examen, on montre le bon coup et pourquoi (la faute compte quand même).
      fb.className = 'mo-retour ko';
      fb.textContent = `${L('Raté.', 'Missed.')} ${msg}`.trim();
      this.$('[data-mo-continuer]').hidden = false;
    } else {
      fb.className = 'mo-retour ko';
      fb.textContent = msg || L('Pas tout à fait.', 'Not quite.');
      this.$('[data-mo-continuer]').hidden = false;
    }
    this.$('[data-mo-refaire]').hidden = ok;
    // La réponse et « Continuer » restent visibles sans avoir à faire défiler (barre d'onglets en bas).
    const c = this.$('[data-mo-continuer]');
    (c.hidden ? fb : c).scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }

  suivant() {
    clearTimeout(this.minuteur);
    const r = this.run;
    if (!r || !this.el.isConnected) return;
    r.i++;
    if (r.i < r.liste.length) { this.renderExo(); return; }
    this.finRun();
  }

  quitterRun() {
    clearTimeout(this.minuteur);
    const r = this.run;
    this.run = null;
    if (r?.mode === 'sansfaute') location.hash = '#/entrainement';
    else if (r?.mode === 'revision') this.aller('#/regles'); else this.renderMonde(r?.monde || 1);
  }

  finRun() {
    const r = this.run;
    this.run = null;
    this.d = M.lire();
    if (r.mode === 'cours') {
      const res = M.finirCours(this.d, r.monde, r.id, r.fautes);
      this.d = M.ecrire(res.d);
      this.renderFinCours(r.monde, r.id, res.etoiles);
    } else if (r.mode === 'revision') {
      this.d = M.ecrire(M.noterRevision(this.d, r.resultats.filter((x) => x.cours)));
      const bons = r.resultats.filter((x) => x.ok).length;
      this.page(this.tete({ titre: L('Révision faite', 'Review done') }), `${profHtml(`<p>${L(`${bons} sur ${r.resultats.length} : bien joué ! Revoir un peu chaque jour, c’est comme ça qu’on n’oublie pas.`, `${bons} out of ${r.resultats.length}: well done! A little review every day is how you don’t forget.`)}</p>`, 'bravo')}<div class="mo-nav"><button type="button" class="primary" data-mo-ok>${L('Retour au parcours', 'Back to the path')}</button></div>`);
      this.$('[data-mo-ok]').addEventListener('click', () => this.aller('#/regles'));
    } else if (r.mode === 'rappel') {
      const bons = r.resultats.filter((x) => x.ok).length;
      this.page(this.tete({ titre: L('Rappel fait', 'Reminder done') }), `${profHtml(`<p data-mo-rappel-fin>${L(`${bons} sur ${r.resultats.length}. C’est revenu ? Place au monde ${r.monde} ! L’antisèche reste en haut de la page si besoin.`, `${bons} out of ${r.resultats.length}. Remember now? On to world ${r.monde}! The cheat sheet stays at the top of the page if you need it.`)}</p>`, bons === r.resultats.length ? 'fier' : 'content')}<div class="mo-nav"><button type="button" class="primary" data-mo-ok>${L(`Commencer le monde ${r.monde}`, `Start world ${r.monde}`)}</button></div>`);
      this.$('[data-mo-ok]').addEventListener('click', () => this.renderMonde(r.monde));
    } else if (r.mode === 'sansfaute') this.renderFinSansFaute(r);
    else this.renderFinExamen(r);
  }

  renderFinCours(n, id, etoiles) {
    const c = M.coursDe(n, id);
    const cours = M.COURS[n];
    const idx = cours.findIndex((x) => x.id === id);
    const suivant = cours[idx + 1];
    const jours = M.INTERVALLES[etoiles];
    const quand = jours === 1 ? L('demain', 'tomorrow') : L(`dans ${jours} jours`, `in ${jours} days`);
    this.page(this.tete({ titre: L('Cours terminé', 'Lesson done'), sous: esc(T(c.titre)) }), `
      <div class="mo-grandes-etoiles" data-mo-etoiles="${etoiles}" aria-label="${L(`${etoiles} étoiles sur 3`, `${etoiles} stars out of 3`)}">${etoilesHtml()}</div>
      ${profHtml(`<p>${etoiles === 3 ? L('Parfait !', 'Perfect!') : etoiles === 2 ? L('Bien joué !', 'Well done!') : L('C’est fait ! Tu le reverras bientôt pour bien le retenir.', 'Done! You’ll see it again soon to remember it well.')}</p>`, etoiles === 3 ? 'fier' : 'bravo')}
      <div class="mo-memo"><strong>${L('À retenir', 'Remember')}</strong><ul>${c.memo.map((m) => `<li>${esc(T(m))}</li>`).join('')}</ul></div>
      <p class="mo-rappel">${L(`Avec ${etoiles} étoile${etoiles > 1 ? 's' : ''}, Miguel te conseille de le revoir <strong>${quand}</strong>. Réussi plusieurs jours de suite, le cours devient <strong>maîtrisé</strong> ♔.`, `With ${etoiles} star${etoiles > 1 ? 's' : ''}, Miguel suggests reviewing it <strong>${quand}</strong>. Passed on several days, the lesson becomes <strong>mastered</strong> ♔.`)}</p>
      <div class="mo-nav"><button type="button" data-mo-refaire>${etoiles < 3 ? L('Refaire (3 ★)', 'Redo (3 ★)') : L('Refaire', 'Redo')}</button><button type="button" class="primary" data-mo-apres>${suivant ? L('Cours suivant', 'Next lesson') : L('Passer l’examen', 'Take the exam')}</button></div>`);
    this.poserEtoiles(etoiles, 300);
    this.$('[data-mo-refaire]').addEventListener('click', () => this.renderCours(n, id, 0));
    this.$('[data-mo-apres]').addEventListener('click', () => (suivant ? this.renderCours(n, suivant.id, 0) : this.renderMonde(n)));
  }

  renderFinExamen(r) {
    const bons = r.resultats.filter((x) => x.ok).length;
    const total = r.resultats.length;
    this.d = M.ecrire(M.noterExamenExercices(this.d, r.monde, bons, total));
    const ok = M.examenReussi(bons, total);
    const seuil = Math.ceil(total * M.EXAMEN_SEUIL);
    if (ok) sons.monde();
    this.page(this.tete({ titre: L('Examen', 'Exam'), sous: esc(T(M.MONDES[r.monde - 1].titre)) }), `
      <div class="mo-res"><span><b data-mo-bons>${bons}/${total}</b>${L('réussis', 'correct')}</span><span><b>${seuil}</b>${L('demandés', 'needed')}</span></div>
      ${ok
    ? `${profHtml(`<p>${L(`Exercices réussis ! Dernière étape : ${T((EPREUVES[r.monde] || EPREUVES[1]).but)}`, `Exercises passed! Last step: ${T((EPREUVES[r.monde] || EPREUVES[1]).but)}`)}</p>`, 'fier')}<div class="mo-nav"><button type="button" class="primary" data-mo-bataille>${L('Jouer', 'Play')}</button></div>`
    : `${profHtml(`<p>${(bons >= seuil - 2 ? L('Pas encore, mais tu y es presque. Refais les cours où tu as hésité, puis retente quand tu veux.', 'Not yet, but you’re nearly there. Redo the lessons you hesitated on, then try again whenever you like.') : L('Pas encore. Refais les cours de ce monde tranquillement, puis retente quand tu veux : chaque essai t’entraîne.', 'Not yet. Go through this world’s lessons again calmly, then try again whenever you like: every attempt is practice.'))}</p>`, 'decu')}<div class="mo-nav"><button type="button" data-mo-monde-retour>${L('Revoir les cours', 'Review the lessons')}</button><button type="button" class="primary" data-mo-retenter>${L('Retenter', 'Try again')}</button></div>`}`);
    this.$('[data-mo-bataille]')?.addEventListener('click', () => this.renderEpreuve(r.monde));
    this.$('[data-mo-monde-retour]')?.addEventListener('click', () => this.renderMonde(r.monde));
    this.$('[data-mo-retenter]')?.addEventListener('click', () => this.lancer({ mode: 'examen', monde: r.monde, liste: M.examenDe(r.monde, Date.now() % 1000) }));
  }

  // ---------- Épreuve pratique de fin de monde (partie contre l'ordinateur) ----------
  renderEpreuve(n) {
    const ep = EPREUVES[n] || EPREUVES[1];
    this.page(this.tete({ titre: T(ep.titre), sous: L('Tu as les Blancs', 'You play White'), retour: '✕' }), `
      ${profHtml(`<p data-mo-bataille-txt>${T(ep.regle)}</p>`)}
      <p class="mo-compteur" data-mo-compteur ${ep.max ? '' : 'hidden'}></p>
      <div class="board-wrap mo-board" data-mo-board></div>
      <p class="mo-retour" data-mo-fb role="status"></p>
      ${ep.aide ? `<div class="mo-nav" data-mo-aide-zone><button type="button" data-mo-aide>${L('Aide : un bon coup', 'Help: a good move')}</button></div>` : ''}
      <div class="mo-nav" data-mo-fin hidden></div>`, 'mo-exo');
    this.$('[data-retour]').addEventListener('click', () => this.renderMonde(n));
    let fen = ep.fen;
    let coups = 0;
    let fini = false;
    const compteur = () => { const c = this.$('[data-mo-compteur]'); if (c && ep.max) c.innerHTML = L(`Coups : <b>${coups}</b> / ${ep.max}`, `Moves: <b>${coups}</b> / ${ep.max}`) + (ep.info ? ep.info(fen) : ''); };
    const board = new Board(this.$('[data-mo-board]'), {
      expliquer: true,
      onMove: ({ from, to }) => {
        if (fini) return;
        const c = M.partie(fen);
        let mv; try { mv = c.move({ from, to, promotion: 'q' }); } catch { mv = null; }
        if (!mv) return;
        fen = c.fen(); coups++; compteur();
        board.setPosition(c, { lastMove: mv });
        if (terminer()) return;
        this.minuteur = setTimeout(() => {
          if (!board.el.isConnected) return;
          const c2 = M.partie(fen);
          const r = ep.ordi(fen);
          const mv2 = r && c2.move({ from: r.from, to: r.to, promotion: 'q' });
          fen = c2.fen();
          compteur();
          board.setPosition(c2, { lastMove: mv2, interactive: true });
          terminer();
        }, 600);
      },
    });
    // Aide (retour du testeur, 20 déc. : le mat avec la dame n'est pas facile) : une flèche verte sur un bon coup.
    this.$('[data-mo-aide]')?.addEventListener('click', () => {
      if (fini || M.partie(fen).turn() !== 'w') return;
      const m = M.aideMat(fen);
      if (m) board.setArrows([{ from: m.from, to: m.to, kind: 'best' }]);
    });
    const terminer = () => {
      const issue = ep.issue(fen, coups);
      if (!issue) return false;
      fini = true;
      this.$('[data-mo-aide-zone]')?.setAttribute('hidden', '');
      board.setPosition(M.partie(fen));
      const fb = this.$('[data-mo-fb]');
      const nav = this.$('[data-mo-fin]');
      nav.hidden = false;
      if (issue === 'v') {
        this.d = M.ecrire(M.finirMonde(M.lire(), n));
        sons.monde();
        profExpression(this.el, 'fier');
        fb.className = 'mo-retour ok';
        fb.textContent = T(typeof ep.gagne === 'function' ? ep.gagne(fen, coups) : ep.gagne);
        nav.innerHTML = `<button type="button" class="primary" data-mo-suite>${L('Suite', 'Next')}</button>`;
        this.$('[data-mo-suite]').addEventListener('click', () => this.renderMondeFini(n));
      } else {
        profExpression(this.el, 'decu');
        fb.className = 'mo-retour ko';
        fb.textContent = T(ep.perdu(issue, fen));
        nav.innerHTML = `<button type="button" class="primary" data-mo-rejouer>${L('Rejouer', 'Play again')}</button>`;
        this.$('[data-mo-rejouer]').addEventListener('click', () => this.renderEpreuve(n));
      }
      return true;
    };
    compteur();
    board.setPosition(M.partie(fen), { interactive: true });
  }

  // Étoiles une à une (avec une note chacune) ; tout d'un coup si l'appareil demande moins d'animations.
  poserEtoiles(n, delai = 300, apres = 0) {
    const els = [...this.el.querySelectorAll('[data-mo-etoiles] .mo-et')];
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    els.slice(0, n).forEach((e, i) => this.plus(reduit ? 0 : apres + i * delai, () => { e.classList.add('on'); sons.etoile(i); }));
  }

  plus(ms, f) { (this.minuteursFin ??= []).push(setTimeout(f, ms)); }

  // Fin de monde (maquette https://claude.ai/artifact/WNTQApFMqJhTvm8menaGYY) : la coche verte « Monde n validé »,
  // les étoiles (moyenne des cours) une à une, le pion qui avance (Dame après le monde 5), puis Miguel et ce qui
  // attend dans le monde suivant. Un toucher sur l'écran montre tout d'un coup.
  renderMondeFini(n) {
    (this.minuteursFin || []).forEach(clearTimeout);
    this.minuteursFin = [];
    this.d = M.lire();
    const fin = this.d.fini && n === M.MONDES.length;
    const monde = M.MONDES[n - 1];
    const de = M.rangeePion(n - 1);
    const vers = M.rangeePion(n);
    const cours = M.COURS[n] || [];
    const etoiles = Math.max(1, Math.min(3, Math.round(cours.reduce((a, c) => a + (M.etatCours(this.d, n, c.id)?.etoiles || 1), 0) / (cours.length || 1))));
    const suiv = M.MONDES[n];
    const recap = fin ? RECAP_FIN : RECAPS[n + 1];
    const col = [8, 7, 6, 5, 4, 3, 2, 1].map((x) => `<i class="${x % 2 ? 'f' : 'c'}"></i>`).join('');
    const bulle = fin ? L('Bravo, tu as validé les 5 mondes ! Tu connais les règles et les bonnes bases. Maintenant, on construit ton plan du jour.', 'Well done, you’ve completed all 5 worlds! You know the rules and the good basics. Now let’s build your plan for today.')
      : L(`Bravo, tu as validé le monde ${n} ! Maintenant, on passe au monde ${n + 1} : ${T(suiv.titre).toLowerCase()}.`, `Well done, you’ve completed world ${n}! Now on to world ${n + 1}: ${T(suiv.titre).toLowerCase()}.`);
    this.el.innerHTML = `<div class="mo-fin" data-mo-fin-monde="${n}">
      <div class="mo-fin-haut">
        <div class="mo-fin-rond"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M10 21l7 7 14-15" fill="none" stroke="#1B4332" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <h1 data-mo-valide>${L(`Monde ${n} validé`, `World ${n} complete`)}<small>${esc(T(monde.titre))}</small></h1>
        <div class="mo-fin-etoiles" data-mo-etoiles="${etoiles}" aria-label="${L(`${etoiles} étoiles sur 3`, `${etoiles} stars out of 3`)}">${etoilesHtml()}</div>
      </div>
      <div class="mo-fin-feuille">
        <div class="mo-fin-route"><div class="mo-fin-col" style="--r:${de}" data-mo-rangee="${vers}">${col}<img data-mo-pion src="./pieces/verre/wP.webp" alt=""></div>
          <p>${fin ? L('<b>Ton pion devient une dame !</b>Il a traversé tout l’échiquier.', '<b>Your pawn becomes a Queen!</b>It crossed the whole board.') : L(`<b>Ton pion avance</b>${n === 1 ? 'Double pas : ' : ''}le voilà en ${vers}e rangée.`, `<b>Your pawn moves up</b>${n === 1 ? 'Double step: ' : ''}it’s now on rank ${vers}.`)}</p></div>
        <div class="mo-fin-prof">${profHtml(`<p data-mo-bulle>${bulle}</p>`, 'fier')}</div>
        <div class="mo-fin-recap" data-mo-recap><strong>${fin ? L('Et maintenant', 'What’s next') : L(`Dans le monde ${n + 1}`, `In world ${n + 1}`)}</strong><ul>${recap.ce.map((x) => `<li>${esc(T(x))}</li>`).join('')}${recap.ep ? `<li class="ep">${esc(T(recap.ep))}</li>` : ''}</ul></div>
        <div class="mo-fin-boutons"><button type="button" class="primary" data-mo-ok>${fin ? L('Créer mon plan du jour', 'Create my daily plan') : L(`Commencer le monde ${n + 1}`, `Start world ${n + 1}`)}</button>${fin ? '' : `<button type="button" class="link-btn" data-mo-plus-tard>${L('Plus tard', 'Later')}</button>`}</div>
      </div>
    </div>`;
    window.scrollTo(0, 0);
    this.d = M.ecrire({ ...M.lire(), rangeeVue: vers });
    const racine = this.$('.mo-fin');
    const colEl = this.$('.mo-fin-col');
    const pion = this.$('[data-mo-pion]');
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = (ms) => (reduit ? 0 : ms);
    const dame = () => { if (fin) { pion.src = './pieces/verre/wQ.webp'; pion.classList.add('luit'); } };
    this.plus(t(60), () => { racine.classList.add('go1'); sons.valide(); });
    this.poserEtoiles(etoiles, 300, t(900));
    const t3 = 900 + etoiles * 300 + 250;
    this.plus(t(t3), () => racine.classList.add('go3'));
    this.plus(t(t3 + 200), () => { colEl.style.setProperty('--r', vers); if (fin) sons.dame(); else sons.monte(); });
    this.plus(t(t3 + 1200), dame);
    this.plus(t(t3 + 1800), () => { racine.classList.add('go4'); profExpression(this.el, 'fier'); });
    // Un toucher : tout d'un coup.
    racine.addEventListener('click', (ev) => {
      if (ev.target.closest('button') || racine.classList.contains('go4')) return;
      this.minuteursFin.forEach(clearTimeout);
      racine.classList.add('go1', 'go3', 'go4');
      this.el.querySelectorAll('[data-mo-etoiles] .mo-et').forEach((e, i) => e.classList.toggle('on', i < etoiles));
      colEl.style.setProperty('--r', vers);
      dame();
    });
    const partir = (hash) => {
      this.minuteursFin.forEach(clearTimeout);
      racine.classList.add('mo-sortie');
      setTimeout(() => { this.arrive = true; this.aller(hash); }, t(200));
    };
    this.$('[data-mo-ok]').addEventListener('click', () => (fin ? (location.hash = '#/ouvertures') : partir(`#/regles/${n + 1}`)));
    this.$('[data-mo-plus-tard]')?.addEventListener('click', () => partir('#/regles'));
  }
}

// Message quand le coup demandé (monde 2) n'est pas le bon ; la flèche verte montre un bon coup.
const RATE_ROI = (mv, c) => ({
  echec: L('Ce coup ne met pas le roi noir en échec (flèche verte : un coup qui le fait).', 'That move doesn’t check the black king (green arrow: one that does).'),
  fuite: L('Ici, il fallait bouger le roi lui-même (flèche verte).', 'Here you had to move the king itself (green arrow).'),
  prise: L('Ici, il fallait prendre la pièce qui attaque (flèche verte).', 'Here you had to capture the attacking piece (green arrow).'),
  parade: L('Ici, il fallait mettre une pièce entre le roi et l’attaquant (flèche verte).', 'Here you had to put a piece between the king and the attacker (green arrow).'),
  abri: L('Après ce coup, les Noirs gagnent des points (échanges comptés). La flèche verte montre une solution.', 'After this move, Black wins points (trades counted). The green arrow shows a solution.'),
  gratuite: mv.captured ? L('Cette pièce était défendue : elle va être reprise. La flèche verte montre la pièce gratuite.', 'That piece was defended: it will be taken back. The green arrow shows the free piece.') : L('Ce coup ne prend rien. La flèche verte montre la pièce gratuite.', 'That move captures nothing. The green arrow shows the free piece.'),
  developpe: L('Ici, il fallait sortir un cavalier ou un fou de sa case de départ, vers le centre et sans le laisser en prise (flèche verte).', 'Here you had to bring a knight or bishop off its starting square, towards the centre and without leaving it hanging (green arrow).'),
  fourchette: L('Ce coup n’attaque pas deux cibles à la fois (ou ta pièce serait prise gratuitement). La flèche verte montre la fourchette.', 'That move doesn’t attack two targets at once (or your piece would be taken for free). The green arrow shows the fork.'),
  cloue: c.inCheck() ? L('Ça, c’est un échec, pas un clouage : il faut une pièce noire coincée entre ta pièce et le roi. La flèche verte montre le clouage.', 'That’s a check, not a pin: a black piece must be stuck between your piece and the king. The green arrow shows the pin.') : L('Ce coup ne cloue aucune pièce : il faut une pièce noire coincée entre ta pièce et le roi noir. La flèche verte montre le clouage.', 'That move pins nothing: a black piece must be stuck between your piece and the black king. The green arrow shows the pin.'),
  parer: L('Après ce coup, la dame blanche fait mat en f7. Les flèches vertes montrent des défenses.', 'After that move, the white queen mates on f7. The green arrows show defences.'),
  mat: c.inCheck() ? L('Échec, mais pas mat : le roi peut s’en sortir. La flèche verte montre le mat.', 'Check, but not mate: the king can escape. The green arrow shows the mate.') : L('Ce n’est pas un échec. La flèche verte montre le mat.', 'That isn’t check. The green arrow shows the mate.'),
});

// Épreuves pratiques de fin de monde (règles et messages, partie jouée contre l'ordinateur).
// « Tu joues les Blancs / les Noirs », en tête de chaque leçon et de chaque exercice (retour du testeur, 21 déc.).
const camp = (noirs) => (noirs ? L('Tu joues les Noirs', 'You play Black') : L('Tu joues les Blancs', 'You play White'));
const EPREUVES = {
  1: {
    titre: ['La bataille de pions', 'The pawn battle'], court: ['une bataille de pions contre Miguel', 'a pawn battle against Miguel'],
    reste: ['la bataille de pions', 'the pawn battle'], but: ['gagne une bataille de pions contre Miguel.', 'win a pawn battle against Miguel.'],
    regle: ['Chacun n’a que ses pions. Le premier qui amène un pion tout au bout gagne ! Pense à prendre en biais.', 'Each side has only its pawns. The first to bring a pawn to the very end wins! Remember to capture diagonally.'],
    fen: M.BATAILLE_FEN, ordi: (fen) => M.coupBataille(fen), issue: (fen) => M.issueBataille(fen), gagne: ['Gagné !', 'You won!'],
    perdu: (i, fen) => (i === 'n' ? ['Plus personne ne peut avancer : match nul. On rejoue ?', 'Nobody can move any more: a draw. Play again?'] : (M.issueBataille && new Chess(fen).moves().length === 0 ? ['Tes pions sont bloqués et Miguel peut encore avancer : il gagne. On rejoue ?', 'Your pawns are blocked and Miguel can still move: he wins. Play again?'] : ['Miguel est arrivé au bout avant toi. On rejoue ?', 'Miguel got to the end first. Play again?'])),
  },
  2: {
    titre: ['Mat avec la dame', 'Mate with the queen'], court: ['un mat avec roi et dame contre Miguel', 'a king-and-queen mate against Miguel'],
    reste: ['le mat avec la dame', 'the queen mate'], but: ['fais mat avec ton roi et ta dame contre le roi seul de Miguel.', 'checkmate Miguel’s lone king with your king and queen.'],
    regle: [`Fais échec et mat au roi noir en ${M.DAME_COUPS_MAX} coups au plus. Pousse-le au bord avec ta dame (en restant à un saut de cavalier de lui), fais venir ton roi… et attention au pat ! Si tu bloques, touche « Aide ».`, `Checkmate the black king in at most ${M.DAME_COUPS_MAX} moves. Push it to the edge with your queen (staying a knight’s jump away), bring your king… and beware of stalemate! If you get stuck, tap “Help”.`], aide: true,
    fen: M.DAME_FEN, max: M.DAME_COUPS_MAX, ordi: (fen) => M.coupRoiSeul(fen), issue: (fen, coups) => M.issueDame(fen, coups), gagne: ['Échec et mat ! Gagné !', 'Checkmate! You won!'],
    perdu: (i, fen) => { const c = new Chess(fen); return c.isStalemate() ? ['Pat ! Le roi noir n’a plus aucun coup sans être en échec : partie nulle. On rejoue ?', 'Stalemate! The black king has no move left and isn’t in check: a draw. Play again?'] : c.isInsufficientMaterial() ? ['Le roi noir a pris ta dame : plus de mat possible. On rejoue ?', 'The black king took your queen: no mate possible any more. Play again?'] : [`${M.DAME_COUPS_MAX} coups sans mat. On rejoue ?`, `${M.DAME_COUPS_MAX} moves without mate. Play again?`]; },
  },
  3: {
    titre: ['Ne rien donner', 'Give nothing away'], court: ['12 coups sans rien donner contre Miguel', '12 moves without giving anything away against Miguel'],
    reste: ['les 12 coups sans rien donner', 'the 12 moves without giving anything away'], but: ['joue 12 coups contre Miguel sans perdre de points (les valeurs de tes pièces).', 'play 12 moves against Miguel without losing points (the values of your pieces).'],
    regle: [`Joue ${M.RIEN_COUPS} coups sans perdre de points (pion 1, cavalier et fou 3, tour 5, dame 9). Avant chaque coup, vérifie que ta pièce sera défendue. Et si Miguel laisse une pièce en prise, prends-la !`, `Play ${M.RIEN_COUPS} moves without losing points (pawn 1, knight and bishop 3, rook 5, queen 9). Before each move, check that your piece will be defended. And if Miguel leaves a piece hanging, take it!`],
    fen: M.RIEN_FEN, max: M.RIEN_COUPS, ordi: (fen) => M.coupRien(fen), issue: (fen, coups) => M.issueRien(fen, coups),
    info: (fen) => { const b = M.bilanRien(fen); return L(` · Points : <b>${b > 0 ? '+' : ''}${b}</b>`, ` · Points: <b>${b > 0 ? '+' : ''}${b}</b>`); },
    gagne: ['Bravo : 12 coups sans rien donner !', 'Well done: 12 moves without giving anything away!'],
    perdu: (i, fen) => (i === 'n' ? ['Partie nulle. On rejoue ?', 'A draw. Play again?'] : new Chess(fen).isCheckmate() ? ['Échec et mat… On rejoue ?', 'Checkmate… Play again?'] : ['Tu as perdu des points : une pièce était en prise. On rejoue ?', 'You lost points: a piece was hanging. Play again?']),
  },
  4: {
    titre: ['Un bon début', 'A good start'], court: ['un début de partie contre Miguel', 'an opening against Miguel'],
    reste: ['le début de partie', 'the opening'], but: ['réussis un début de partie : 2 cavaliers et 2 fous sortis, roque, rien donné.', 'play a good opening: 2 knights and 2 bishops out, castle, give nothing away.'],
    regle: [`Tu as ${M.DEBUT_COUPS} coups au plus pour sortir tes 2 cavaliers et tes 2 fous, puis roquer, sans perdre de points. Dès que c’est fait, tu as gagné, même avant ${M.DEBUT_COUPS} coups. Une pièce échangée compte comme sortie.`, `You have ${M.DEBUT_COUPS} moves at most to bring out your 2 knights and 2 bishops, then castle, without losing points. As soon as it’s done you win, even before ${M.DEBUT_COUPS} moves. A traded piece counts as out.`],
    fen: new Chess().fen(), max: M.DEBUT_COUPS, ordi: (fen) => M.coupRien(fen), issue: (fen, coups) => M.issueDebut(fen, coups),
    info: (fen) => { const e = M.etatDebut(fen); return L(`<br>Cavaliers <b>${e.cavaliers}/2</b> · Fous <b>${e.fous}/2</b> · Roque <b>${e.roque ? '✓' : '–'}</b>`, `<br>Knights <b>${e.cavaliers}/2</b> · Bishops <b>${e.fous}/2</b> · Castled <b>${e.roque ? '✓' : '–'}</b>`); },
    gagne: (fen, coups) => [`Bravo : pièces sorties et roi à l’abri en ${coups} coups (${M.DEBUT_COUPS} au plus). Un vrai bon début !`, `Well done: pieces out and king safe in ${coups} moves (${M.DEBUT_COUPS} at most). A really good opening!`],
    perdu: (i, fen) => {
      if (i === 'n') return ['Partie nulle. On rejoue ?', 'A draw. Play again?'];
      if (M.bilanRien(fen) < 0) return ['Tu as perdu des points : une pièce était en prise. On rejoue ?', 'You lost points: a piece was hanging. Play again?'];
      const e = M.etatDebut(fen);
      const manque = [e.cavaliers < 2 && [`${2 - e.cavaliers} cavalier`, `${2 - e.cavaliers} knight`], e.fous < 2 && [`${2 - e.fous} fou`, `${2 - e.fous} bishop`], !e.roque && ['le roque', 'castling']].filter(Boolean);
      return [`${M.DEBUT_COUPS} coups sont passés. Il manquait : ${manque.map((x) => x[0]).join(', ')}. On rejoue ?`, `${M.DEBUT_COUPS} moves are up. Still missing: ${manque.map((x) => x[1]).join(', ')}. Play again?`];
    },
  },
  5: {
    titre: ['Le mat de l’escalier', 'The ladder mate'], court: ['un mat avec deux tours contre Miguel', 'a two-rook mate against Miguel'],
    reste: ['le mat de l’escalier', 'the ladder mate'], but: ['fais mat avec tes deux tours contre le roi seul de Miguel.', 'checkmate Miguel’s lone king with your two rooks.'],
    regle: [`Fais mat avec tes deux tours en ${M.ESCALIER_COUPS} coups au plus : une tour garde une rangée, l’autre donne échec. Garde-les loin du roi noir !`, `Mate with your two rooks in at most ${M.ESCALIER_COUPS} moves: one rook guards a row, the other gives check. Keep them away from the black king!`],
    fen: M.ESCALIER_FEN, max: M.ESCALIER_COUPS, ordi: (fen) => M.coupRoiSeul(fen), issue: (fen, coups) => M.issueEscalier(fen, coups), gagne: ['Échec et mat ! Ton pion devient une Dame !', 'Checkmate! Your pawn becomes a Queen!'],
    perdu: (i, fen) => { const c = new Chess(fen); return c.isStalemate() ? ['Pat ! Le roi noir n’a plus de coup sans être en échec : partie nulle. On rejoue ?', 'Stalemate! The black king has no move and isn’t in check: a draw. Play again?'] : c.isInsufficientMaterial() ? ['Le roi noir a pris tes tours : plus de mat possible. On rejoue ?', 'The black king took your rooks: no mate possible. Play again?'] : [`${M.ESCALIER_COUPS} coups sans mat. On rejoue ?`, `${M.ESCALIER_COUPS} moves without mate. Play again?`]; },
  },
};

// Cases de l'exercice « toutes » où ma pièce prendrait une pièce noire (pas pour le pion : sa consigne le dit déjà).
function prises(e) {
  if (e.type !== 'toutes' || e.piece === 'p' || !e.fen) return [];
  let c;
  try { c = new Chess(e.fen); } catch { return []; }
  return (e.cases || []).filter((x) => c.get(x)?.color === 'b');
}

// Consigne de l'exercice (phrase de Miguel).
function consigne(e) {
  const p = e.piece ? nomPiece(e.piece) : '';
  switch (e.type) {
    case 'case': return L(`Touche la case <strong>${e.cible}</strong>.`, `Tap square <strong>${e.cible}</strong>.`);
    case 'etoiles': return L(`Mange toutes les étoiles avec ${p}, en le moins de coups possible.`, `Collect all the stars with ${p}, in as few moves as possible.`);
    case 'ouinon': return L(`${Maj(p)} peut-${['la tour', 'la dame'].includes(p) ? 'elle' : 'il'} aller sur la case entourée en un coup ?`, `Can ${p} reach the circled square in one move?`);
    case 'toutes': return e.piece === 'p' ? L('Touche toutes les cases où le pion peut aller (tout droit, ou en biais s’il peut y prendre une pièce noire), puis « Vérifier ».', 'Tap every square the pawn can reach (straight ahead, or diagonally if it can capture a black piece there), then “Check”.') : prises(e).length ? L(`Touche toutes les cases où ${p} peut aller, puis « Vérifier ». Une case avec une pièce noire compte aussi : ${p} peut la prendre et se poser à sa place.`, `Tap every square ${p} can reach, then “Check”. A square with a black piece counts too: ${p} can capture it and land there.`) : L(`Touche toutes les cases où ${p} peut aller, puis « Vérifier ».`, `Tap every square ${p} can reach, then “Check”.`);
    case 'prendre': return L(`Prends une pièce noire avec ${p}.`, `Capture a black piece with ${p}.`);
    case 'mieux': return L(`${Maj(p)} peut prendre deux pièces. Prends celle qui vaut le plus.`, `${Maj(p)} can capture two pieces. Take the one worth more.`);
    case 'coup': return { roque: L('Roque ! Touche ton roi, puis la case à deux pas de lui.', 'Castle! Tap your king, then the square two steps away.'), passant: L('Le pion noir vient de faire un double pas (flèche). Prends-le en passant !', 'The black pawn has just made a double step (arrow). Capture it en passant!'), promotion: L('Amène ton pion au bout et transforme-le.', 'Bring your pawn to the end and promote it.'), echec: L('Donne échec au roi noir : attaque-le avec une de tes pièces.', 'Give check to the black king: attack it with one of your pieces.'), fuite: L('Ton roi est en échec. Sors-en en <strong>bougeant ton roi</strong>.', 'Your king is in check. Get out of it by <strong>moving your king</strong>.'), prise: L('Ton roi est en échec. Sors-en en <strong>prenant la pièce qui attaque</strong>.', 'Your king is in check. Get out of it by <strong>capturing the attacker</strong>.'), parade: L('Ton roi est en échec. Sors-en en <strong>mettant une pièce entre les deux</strong>.', 'Your king is in check. Get out of it by <strong>blocking with a piece</strong>.'), sortir: L('Ton roi est en échec : sors-en ! Les 3 façons marchent : bouger le roi, prendre la pièce qui attaque, ou mettre une pièce entre les deux.', 'Your king is in check: get out of it! All 3 ways work: move the king, capture the attacker, or put a piece in between.'), abri: L('Ta pièce entourée est en prise. Mets-la à l’abri : déplace-la, défends-la ou prends son attaquant.', 'Your circled piece is hanging. Get it to safety: move it, defend it or capture its attacker.'), gratuite: L('Une pièce noire est en prise. Prends-la gratuitement… mais pas une pièce défendue !', 'A black piece is hanging. Take it for free… but not a defended one!'), developpe: L('Sors un cavalier ou un fou de sa case de départ, sur une case sûre.', 'Bring a knight or bishop off its starting square, onto a safe square.'), fourchette: L('Trouve la fourchette : un coup de cavalier qui attaque deux pièces (ou le roi et une pièce).', 'Find the fork: a knight move that attacks two pieces (or the king and a piece).'), cloue: L('Cloue une pièce noire : place ta pièce pour qu’une pièce noire soit coincée entre elle et le roi noir (sans donner échec).', 'Pin a black piece: place your piece so a black piece is stuck between it and the black king (without giving check).'), parer: L('Tu as les Noirs. La dame et le fou blancs menacent le mat en f7 : empêche-le !', 'You play Black. The white queen and bishop threaten mate on f7: stop it!'), mat: e.aide === 'escalier' ? L('Mat de l’escalier ! Une tour garde déjà la rangée devant le roi noir : fais monter l’autre sur le bord.', 'Ladder mate! One rook already guards the row in front of the black king: bring the other one to the edge.') : e.aide === 'face' ? L('Fais échec et mat en un coup ! Les deux rois sont face à face : mets ta dame sur le bord, sur la ligne du roi noir.', 'Checkmate in one move! The two kings face each other: put your queen on the edge, on the black king’s line.') : e.fen.split(' ')[1] === 'b' ? L('Tu as les Noirs. Fais échec et mat en un coup !', 'You play Black. Checkmate in one move!') : L('Fais échec et mat en un coup !', 'Checkmate in one move!') }[e.special];
    case 'choix': case 'marquer': return esc(T(e.question));
    default: return '';
  }
}

// Repères sur les cases : points (cases possibles), étoiles, case entourée, case fausse.
function marquer(board, { point = [], etoile = [], cible = [], faux = [] } = {}) {
  for (const [name, sq] of Object.entries(board.squares)) {
    sq.classList.toggle('mo-point', point.includes(name));
    sq.classList.toggle('mo-etoile', etoile.includes(name));
    sq.classList.toggle('mo-cible', cible.includes(name));
    sq.classList.toggle('mo-faux', faux.includes(name));
  }
}
