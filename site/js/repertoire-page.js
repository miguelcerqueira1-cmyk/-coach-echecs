// Page « Répertoire » : encyclopédie du Gambit Dame (Blancs) et de la Caro-Kann (Noirs).
//  - filtres rapides (ouverture, type), recherche par nom, coup (FR/EN) ou code ECO ;
//  - tableau 9 colonnes : fiches rédigées + vérification Stockfish faite à la construction,
//    colonnes dynamiques (Cloud Eval, statistiques « mon niveau », « maîtres » et « Élite ») ;
//  - vue « Anti-trash Blitz » : coups adverses loufoques et leur réfutation immédiate ;
//  - « Tester cette ligne » (lecture animée sur la page Moteur), export PGN ;
//  - arbre des coups réellement joués (mon niveau, maîtres ou Élite) ; vidéos YouTube multilingues.
import { Chess } from '../vendor/chess.js';
import { START_FEN } from './lines.js';
import { enrichMoves, bucketLabel, SPEED_LABELS } from './lichess.js';
import { sanFr, formatScore, formatLine } from './analysis.js';
import { repertoireToPgn } from './repertoire-pgn.js';
import { LANGS, searchLink, decodeEntities } from './youtube.js';
import { loadJoueurs } from './joueurs.js';
import { datalistHtml, playersSectionHtml, bindPlayers } from './joueurs-ui.js';
import { loadElite, lookupElite, eliteSummary, absentText, splitText, eliteHeaders, recentInfo, ago, NOCAMP_TEXT, CAMP_LABEL } from './elite.js';
import { loadSettings } from './storage.js';
import { canOpenFiche, openPaywall } from './pro.js';
import { loadProgress, bilanFiches, etatFiche, chargerRevision, compteOuverture } from './progress.js';
import { demanderEntrainement } from './demande-entrainement.js';
import { boutonLichess } from './lien-lichess.js';
import { filtrerData, REPERTOIRES, aChoisi, estSurprise } from './mon-repertoire.js';
import { couleurDe } from '../data/repertoires/meta.js';
import { partager, lienDuDefi, texteDuDefi, afficherResultat } from './partage.js';
import { langue, pl } from './i18n.js';
import { nomFr, courseOrder, premierePhrase } from './lesson-core.js';
import { texteSimple } from './lexique.js';
import { plateauHtml, finDeLigne, flecheSvg, momentPiege } from './vitrine-core.js';
import { profHtml } from './prof.js';
import { chargerRepertoire } from './repertoire-data.js';
import { titreAffiche, texteAffiche } from './titre-mots-core.js';

// Phrases en français ou en anglais selon la langue de l'interface.
const L = (fr, en) => (langue() === 'en' ? en : fr);
const LOC = () => L('fr-FR', 'en-US');
const camp = (turn) => (turn === 'w' ? L('Blancs', 'White') : L('Noirs', 'Black'));

// Racine d'un répertoire en UCI (point de départ de l'arbre des coups).
const racineUci = (id) => {
  const c = new Chess();
  return (REPERTOIRES[id]?.racine || []).map((m) => c.move(m).lan);
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p1 = (x) => L(x.toFixed(1).replace('.', ',') + ' %', x.toFixed(1) + '%');
const SCORE_MIN_GAMES = 50; // en dessous, un % de score ne veut rien dire
const VIDEO_KEY = 'coach-echecs:videos-perso';
// Onglet de la page d'une ouverture (Leçons / Pièges / Variantes), propre à l'appareil.
const ONGLET_KEY = 'coach-echecs:apprendre-v1';
const ONGLETS = ['lecons', 'pieges', 'variantes'];
const lireOnglet = () => { try { const o = JSON.parse(localStorage.getItem(ONGLET_KEY) || '{}').onglet; return ONGLETS.includes(o) ? o : 'lecons'; } catch { return 'lecons'; } };
const ecrireOnglet = (o) => { try { localStorage.setItem(ONGLET_KEY, JSON.stringify({ onglet: o })); } catch { /* rien */ } };
const BADGE_CLASS = { theorie: 'b-theorie', piege: 'b-piege', loufoque: 'b-loufoque' };
const BADGE_LABEL = { theorie: L('Classique', 'Main line'), piege: L('Piège Blitz', 'Blitz trap'), loufoque: L('Coup loufoque à réfuter', 'Odd move to refute') };

function sanLine(san, startFen = START_FEN) {
  const c = new Chess(startFen);
  const moves = san.map((s) => c.move(s));
  return formatLine(moves, startFen);
}

// Ligne complète numérotée, en notation française, avec le coup fautif surligné.
function markedLineHtml(san, markIndex, from = 0) {
  const c = new Chess();
  const out = [];
  san.forEach((m, i) => {
    const mv = c.move(m);
    if (i < from) return;
    const no = Math.floor(i / 2) + 1;
    let t = esc(sanFr(mv.san));
    if (i === markIndex) t = `<mark title="${L('Coup fautif', 'Faulty move')}">${t} ?</mark>`;
    out.push(mv.color === 'w' ? `${no}. ${t}` : (i === from ? `${no}… ${t}` : t));
  });
  return out.join(' ');
}

// Texte de recherche : chaque coup avec son numéro, en anglais et en français.
function searchText(e) {
  const lines = [e.san, e.punition?.san, e.piege?.san].filter(Boolean);
  // Coups numérotés séparés par « | » : « 3.Fg4 » ne doit pas correspondre à « 13.Fg4 ».
  const numbered = lines.map((sans) => sans.map((s, i) => `|${Math.floor(i / 2) + 1}${i % 2 ? '...' : '.'}${s}|${Math.floor(i / 2) + 1}${i % 2 ? '...' : '.'}${sanFr(s)}`).join('')).join('');
  return norm([e.id, e.nom, e.famille, e.eco, e.ecoNom, e.plan, e.structure, e.cases].join(' ')) + norm(numbered);
}
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/…|\.\.\./g, '.').replace(/[\s+#!?]/g, '');

function scoreText(v) {
  if (!v) return '—';
  if (v.mated) return L('Mat', 'Mate');
  return formatScore({ type: v.type, value: v.value });
}
function toWhite(v, pov) {
  if (!v || v.mated) return v;
  return pov === 'w' ? v : { ...v, value: -v.value };
}

// Lien YouTube horodaté construit à partir d'une URL et d'un temps (mm:ss ou secondes).
export function buildVideoLink(url, time) {
  const m = String(url).match(/(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/);
  if (!m) return null;
  let secs = 0;
  const t = String(time || '').trim();
  if (/^\d+$/.test(t)) secs = Number(t);
  else if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(t)) secs = t.split(':').map(Number).reduce((a, b) => a * 60 + b, 0);
  else if (t) return null;
  return `https://www.youtube.com/watch?v=${m[1]}${secs ? `&t=${secs}s` : ''}`;
}
// Vidéos choisies à la main (video.liens) : « ▶ Titre (chaîne, EN) », ouvertes dans un nouvel onglet,
// en français d'abord, puis en anglais, puis les autres langues. Chaîne omise si non confirmée (null).
// Un horodatage n'existe que s'il vient d'un chapitre publié par l'auteur (champ `chapitre`).
function curatedVideosHtml(e, cls = 'vd-curated') {
  const rank = (l) => ({ fr: 0, en: 1 }[l.langue] ?? 2);
  const liens = (e.video?.liens || []).map((l, i) => [l, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([l]) => l);
  if (!liens.length) return '';
  return `<div class="${cls}" data-curated="${esc(e.id)}">${liens.map((l) => {
    const debut = l.chapitre ? (l.url.match(/&t=(\d+)s/) || [])[1] : null;
    const at = debut ? ` · ${L('dès', 'from')} ${Math.floor(debut / 60)}:${String(debut % 60).padStart(2, '0')}` : '';
    return `<div class="small"><a class="btn-link" href="${esc(l.url)}" target="_blank" rel="noopener"${l.chapitre ? ` title="${L('Chapitre :', 'Chapter:')} ${esc(l.chapitre)}"` : ''}>▶ ${esc(l.titre)}</a> <span class="muted tiny">(${l.chaine ? `${esc(l.chaine)}, ` : ''}${esc(String(l.langue).toUpperCase())}${at})</span></div>`;
  }).join('')}</div>`;
}
function loadVideos() { try { return JSON.parse(localStorage.getItem(VIDEO_KEY) || '{}'); } catch { return {}; } }
function saveVideos(v) { try { localStorage.setItem(VIDEO_KEY, JSON.stringify(v)); } catch { /* stockage indisponible */ } }

const wdl = (s) => L(`Blancs ${p1(s.white)} · nulles ${p1(s.draws)} · Noirs ${p1(s.black)}`, `White ${p1(s.white)} · draws ${p1(s.draws)} · Black ${p1(s.black)}`);
const bar = (s) => `<div class="wdl-bar" title="${wdl(s)}"><span class="w" style="width:${s.white}%"></span><span class="d" style="width:${s.draws}%"></span><span class="b" style="width:${s.black}%"></span></div>`;

export class RepertoirePage {
  constructor({ el, client, getFilter, openSan, openMaster, openGame = null, youtube, loadEliteData = loadElite }) {
    this.el = el;
    // « Débloquer avec Pro » (fiches verrouillées) : fenêtre BlitzRefute Pro.
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-unlock]');
      if (b) openPaywall({ reason: b.dataset.unlock });
      // Liste + fiche : choisir une variante, revenir à la liste (téléphone), changer d'onglet.
      const choix = ev.target.closest('[data-choisir]');
      if (choix) this.choisir(choix.dataset.choisir);
      if (ev.target.closest('[data-retour]')) this.fermerFiche();
      const og = ev.target.closest('[data-onglet-btn]');
      if (og) {
        const tr = og.closest('tr');
        tr.dataset.onglet = og.dataset.ongletBtn;
        tr.querySelectorAll('[data-onglet-btn]').forEach((b) => b.setAttribute('aria-selected', String(b === og)));
        this.ajusterHauteur();
      }
      const g = ev.target.closest('[data-groupe-btn]');
      if (g) {
        const ouvert = g.getAttribute('aria-expanded') !== 'true';
        const set = this.ouverts();
        if (ouvert) set.add(g.dataset.famille); else set.delete(g.dataset.famille);
        g.setAttribute('aria-expanded', String(ouvert));
        g.querySelector('.rep-groupe-fl').textContent = ouvert ? '▴' : '▾';
        this.el.querySelectorAll(`tr[data-g="${g.dataset.groupeBtn}"]`).forEach((tr) => tr.classList.toggle('g-cache', !ouvert));
        this.observe();
      }
      const t = ev.target.closest('[data-entrainer]');
      if (t) demanderEntrainement({ type: 'fiche', id: t.dataset.entrainer });
    });
    this.client = client;
    this.getFilter = getFilter;
    this.openSan = openSan;
    this.openMaster = openMaster;
    this.openGame = openGame;
    this.youtube = youtube;
    this.loadEliteData = loadEliteData;
    this.elite = { status: 'loading' }; // jeu Élite (branche donnees-elite ou data/elite.json)
    this.data = null;
    this.view = ''; // identifiant d'un répertoire choisi, ou 'trash'
    this.badge = '';
    this.query = '';
    this.sort = ''; // '' | 'joue-niveau' | 'score-niveau' | 'joue-maitres' | 'score-maitres' | 'eval'
    this.live = new Map(); // id → { cloud, explorer, masters }
    this.tree = null; // { path, node, source }
    this.treeSource = 'niveau';
    this.videos = loadVideos();
    this.videoLang = 'fr';
    this.generation = 0; // invalide les réponses tardives après changement de filtre
  }

  async show() {
    if (!this.data) {
      this.el.innerHTML = `<p class="state pad"><span class="spinner"></span> ${L('Chargement du répertoire…', 'Loading the repertoire…')}</p>`;
      try {
        // Seulement les ouvertures choisies (Mon répertoire).
        this.data = filtrerData(await chargerRepertoire());
      } catch {
        this.el.innerHTML = `<p class="errbox pad">${L('Impossible de charger le répertoire (data/repertoire.json).', 'Could not load the repertoire (data/repertoire.json).')}</p>`;
        return;
      }
      for (const e of this.data.entries) e._search = searchText(e);
    }
    // À chaque affichage (rechargé au plus toutes les 5 min) : nouvelles parties visibles sans recharger la page.
    this.loadEliteData().then((r) => {
      if (r === this.eliteResult) return;
      this.eliteResult = r;
      this.elite = r;
      if (this.el.querySelector('.rep-table')) this.data.entries.forEach((e) => this.updateRow(e));
      this.renderLive();
      if (this.tree?.source === 'elite') this.openTree(this.tree.path);
    });
    const fk = this.filterKey();
    if (this.lastFilterKey && this.lastFilterKey !== fk) { this.live.clear(); this.generation++; }
    this.lastFilterKey = fk;
    // Adresse : #/repertoire = les cartes des ouvertures ; #/repertoire/o/<id> = la page d'une ouverture
    // (#/repertoire/o seul : la dernière ouverture vue, sinon la première choisie).
    const m = location.hash.match(/^#\/repertoire\/o(?:\/([\w-]+))?/);
    const avant = this.modeOuverture;
    this.modeOuverture = !!m;
    if (m?.[1]) { if (m[1] !== this.view) { this.badge = ''; this.query = ''; this.sort = ''; } this.view = m[1]; }
    if (avant !== undefined && avant !== this.modeOuverture) window.scrollTo(0, 0);
    this.render();
  }

  // Une carte touchée : la page de l'ouverture (nouvelle adresse : le retour du téléphone ramène aux cartes).
  allerOuverture(id) {
    this.depuisListe = true;
    location.hash = `#/repertoire/o/${id}`;
  }

  // « ‹ Apprendre » : retour aux cartes.
  allerListe() {
    if (this.depuisListe) { this.depuisListe = false; history.back(); return; }
    // Ouverture affichée depuis une autre page (adresse #/repertoire) : les cartes, sans changer d'adresse.
    if (location.hash === '#/repertoire') { this.modeOuverture = false; this.render(); window.scrollTo(0, 0); return; }
    location.hash = '#/repertoire';
  }

  // Retour d'une leçon : la page de son ouverture (onglet choisi gardé), en haut.
  ouvrirOuverture(rep) {
    if (!this.data?.repertoires?.[rep]) return;
    this.view = rep; this.badge = ''; this.query = ''; this.sort = '';
    this.modeOuverture = true;
    this.render();
    window.scrollTo(0, 0);
  }

  // Ouvre une fiche depuis une autre page (ligne « ouverture reconnue » du Moteur) : son répertoire,
  // sans filtre, fiche dépliée et mise en évidence.
  ouvrirFiche(id) {
    const e = this.data?.entries.find((x) => x.id === id);
    if (!e) return false;
    this.view = e.rep; this.badge = ''; this.query = ''; this.sort = '';
    this.modeOuverture = true;
    this.onglet = 'variantes';
    this.ouverts().add(e.famille);
    this.render();
    const tr = this.el.querySelector(`tr[data-id="${CSS.escape(id)}"]`);
    if (!tr) return false;
    this.choisir(id);
    tr.classList.add('surbrillance');
    tr.scrollIntoView({ block: 'start' });
    return true;
  }

  filterKey() {
    const f = this.getFilter();
    return JSON.stringify([f.ratings, f.speeds]);
  }

  entries() {
    const q = norm(this.query.trim());
    const list = this.data.entries.filter((e) => ((this.view === 'trash' && !estSurprise(e.rep)) || e.rep === this.view)
      && (!this.badge || e.badge === this.badge) && (!q || e._search.includes(/^\d/.test(q) ? '|' + q : q)));
    if (!this.sort || this.view === 'trash') return list;
    // Tri stable : les fiches sans donnée (ou sous le seuil de parties) restent en fin de liste.
    const val = (e) => this.sortValue(e);
    return list.map((e, i) => ({ e, i, v: val(e) })).sort((a, b) => (b.v ?? -Infinity) - (a.v ?? -Infinity) || a.i - b.i).map((x) => x.e);
  }

  // ---------- Classement des variantes ----------

  // Score du camp qui joue la fiche (Blancs pour le Gambit Dame, Noirs pour la Caro-Kann).
  myScore(e, s) {
    const mine = this.data.repertoires[e.rep].couleur === 'w' ? s.white : s.black;
    return mine + s.draws / 2;
  }

  sortStats(e) {
    const src = this.sort.endsWith('maitres') ? 'masters' : 'explorer';
    const x = this.live.get(e.id)?.[src];
    return x?.status === 'ok' ? x.stats : null;
  }

  sortValue(e) {
    if (this.sort === 'eval') {
      const m = e.verification?.main;
      if (!m) return null;
      const w = m.type === 'mate' ? Math.sign(m.value) * 100000 : m.value;
      return this.data.repertoires[e.rep].couleur === 'w' ? w : -w;
    }
    const s = this.sortStats(e);
    if (!s || !s.total) return null;
    if (this.sort.startsWith('joue')) return s.total;
    return s.total >= SCORE_MIN_GAMES ? this.myScore(e, s) : null;
  }

  // Toutes les données du classement sont-elles arrivées (ok, erreur ou absence de jeton) ?
  sortPending(list) {
    if (!this.sort || this.sort === 'eval') return 0;
    const src = this.sort.endsWith('maitres') ? 'masters' : 'explorer';
    return list.filter((e) => { const x = this.live.get(e.id)?.[src]; return !x || x.status === 'loading'; }).length;
  }

  rankingHtml(list) {
    if (!this.sort || this.view === 'trash') return '';
    if (!this.client.explorerMode() && this.sort !== 'eval') return `<p class="small">${L('Classement par parties : il faut les statistiques Lichess.', 'Ranking by games: Lichess statistics are needed.')} ${boutonLichess(L('♞ Se connecter avec Lichess', '♞ Log in with Lichess'))}</p>`;
    const pending = this.sortPending(list);
    if (pending) return `<p class="state small"><span class="spinner"></span> ${L(`Classement : statistiques en cours de chargement (${list.length - pending}/${list.length})…`, `Ranking: loading statistics (${list.length - pending}/${list.length})…`)}</p>`;
    const src = this.sort.endsWith('maitres') ? L('maîtres', 'masters') : L('mon niveau', 'my level');
    const name = (e) => `<button type="button" class="link-btn" data-goto="${e.id}">${esc(e.nom)}</button>`;
    if (this.sort === 'eval') {
      const top = list.filter((e) => this.sortValue(e) != null).slice(0, 3);
      return `<div class="card ranking small"><strong>${L('La variante la plus favorable pour toi', 'The most favourable line for you')}</strong> ${L(`(fin de la ligne, profondeur ${this.data.moteur.profondeur}) :`, `(end of the line, depth ${this.data.moteur.profondeur}):`)} ${top.map((e) => `${name(e)} (${esc(scoreText(toWhite(e.verification.main, 'w')))})`).join(' · ')}<p class="muted tiny">${L('Qui est mieux à la fin de la ligne, selon l’ordinateur (+ : les Blancs, − : les Noirs).', 'Who is better at the end of the line, according to the computer (+: White, −: Black).')}</p></div>`;
    }
    const withStats = list.map((e) => ({ e, s: this.sortStats(e) })).filter((x) => x.s?.total);
    if (!withStats.length) return `<p class="muted small">${L(`Aucune statistique (${src}) pour ces leçons.`, `No statistics (${src}) for these lines.`)}</p>`;
    const most = withStats.reduce((a, b) => (b.s.total > a.s.total ? b : a));
    const scored = withStats.filter((x) => x.s.total >= SCORE_MIN_GAMES);
    const best = scored.length ? scored.reduce((a, b) => (this.myScore(b.e, b.s) > this.myScore(a.e, a.s) ? b : a)) : null;
    const worst = scored.length ? scored.reduce((a, b) => (this.myScore(b.e, b.s) < this.myScore(a.e, a.s) ? b : a)) : null;
    return `<div class="card ranking small">
      <div>📊 <strong>${L('La plus jouée', 'Most played')}</strong> (${src})${L(' :', ':')} ${name(most.e)} — ${most.s.total.toLocaleString(LOC())} ${L('parties', 'games')}</div>
      ${best ? `<div>🏆 <strong>${L('Meilleur score pour toi', 'Best score for you')}</strong>${L(' :', ':')} ${name(best.e)} — ${p1(this.myScore(best.e, best.s))} (${best.s.total.toLocaleString(LOC())} ${L('parties', 'games')})</div>` : ''}
      ${worst && worst !== best ? `<div>⚠️ <strong>${L('Score le plus faible', 'Lowest score')}</strong>${L(' :', ':')} ${name(worst.e)} — ${p1(this.myScore(worst.e, worst.s))}</div>` : ''}
      <p class="muted tiny">${L(`Sur les vraies parties arrivées à la fin de la ligne : la part de points de ton camp (au moins ${SCORE_MIN_GAMES} parties).`, `In real games that reached the end of the line: the share of points for your side (at least ${SCORE_MIN_GAMES} games).`)}</p>
    </div>`;
  }

  // ---------- Rendu ----------

  // Répertoire affiché (onglet), ou le premier répertoire choisi si l'onglet est « Anti-trash ».
  repVue() { return this.view !== 'trash' && (this.data.choisis.includes(this.view) || this.data.surprises?.includes(this.view)) ? this.view : this.data.choisis[0]; }

  // État d'avancement des fiches (progression locale), recalculé à chaque affichage.
  etat(e) {
    if (!this._etats) {
      const p = loadProgress();
      this._etats = { p, rev: chargerRevision(), bilan: bilanFiches(p), cache: new Map() };
    }
    const c = this._etats;
    if (!c.cache.has(e.id)) c.cache.set(e.id, etatFiche(e, this.data.repertoires[e.rep].couleur, c.rev[e.rep], c.p, c.bilan[e.id]));
    return c.cache.get(e.id);
  }

  etatHtml(e) {
    const st = this.etat(e);
    const lab = {
      revoir: L('⚠ À revoir', '⚠ To review'),
      maitrisee: L('✅ Maîtrisée', '✅ Mastered'),
      encours: L(`📈 En cours · ${st.pct} %`, `📈 In progress · ${st.pct}%`),
      nouvelle: L('🆕 Nouvelle', '🆕 New'),
    }[st.etat];
    return `<span class="badge etat-${st.etat}" title="${L('Maîtrise', 'Mastery')} ${st.pct} %">${lab}</span>`;
  }

  // « Mes leçons » (15 déc.) : les leçons sont rangées dans Apprendre (S'entraîner = répéter ce qu'on sait).
  // Pour chaque ouverture choisie, la prochaine leçon pas encore suivie ; « Toutes mes leçons » ouvre la liste.
  mesLeconsHtml(d) {
    const p = loadProgress();
    const lignes = d.choisis.map((id) => {
      const e = courseOrder(d.entries, id).find((x) => !p.cours?.[x.id] && canOpenFiche(x.id));
      return e ? `<button type="button" class="rep-lecon" data-ma-lecon="${esc(e.id)}"><span class="small muted">${esc(REPERTOIRES[id]?.titre || '')}</span><strong>${esc(titreAffiche(e, { titreRep: REPERTOIRES[id]?.titre }))}</strong><span class="rep-lecon-go" aria-hidden="true">→</span></button>` : '';
    }).filter(Boolean);
    return `<section class="rep-lecons" data-rep-lecons><div class="rep-lecons-tete"><h2>${L('📖 Mes leçons', '📖 My lessons')}</h2><button type="button" class="link-btn" data-mes-lecons>${L('Toutes mes leçons →', 'All my lessons →')}</button></div>
      ${lignes.length ? `<div class="rep-lecons-liste">${lignes.join('')}</div>` : `<p class="small">${L('Toutes les leçons de tes ouvertures sont faites. Bravo !', 'All the lessons of your openings are done. Well done!')}</p>`}
      </section>`;
  }

  // Cartes « Mes ouvertures » (18 déc., maquette https://claude.ai/artifact/TrpcwUVNNUv9MUdBQrpyMX) : mini-échiquier
  // de la position de départ, barre et compteurs (leçons faites / toutes, pièges vus / tous) ; remplacent le menu.
  // Position de départ d'une ouverture (sa racine), pour les mini-échiquiers.
  fenDe(id) {
    this._fens ??= new Map();
    if (!this._fens.has(id)) {
      const c = new Chess();
      try { for (const m of REPERTOIRES[id].racine || []) c.move(m); } catch { /* racine illisible : position atteinte */ }
      this._fens.set(id, c.fen());
    }
    return this._fens.get(id);
  }

  cartesHtml(d, count) {
    const p = loadProgress();
    const fenDe = (id) => this.fenDe(id);
    const carte = (id) => {
      const r = REPERTOIRES[id];
      const noir = couleurDe(id) === 'b';
      const k = compteOuverture(d.entries, id, p);
      const titre = `${esc(r.titre)}${/\((Noirs|Blancs|Black|White)\)\s*$/.test(r.titre) ? '' : ` <span class="rep-carte-camp">(${camp(couleurDe(id))})</span>`}`;
      const pct = k.leconsTotal ? Math.round(100 * k.lecons / k.leconsTotal) : 0;
      const corps = k.leconsTotal
        ? `<span class="rep-carte-barre" aria-hidden="true"><b style="width:${pct}%"></b></span>
          <span class="rep-carte-n" data-carte-lecons><strong>${k.lecons}</strong> / ${k.leconsTotal} ${k.leconsTotal > 1 ? L('leçons', 'lessons') : L('leçon', 'lesson')}</span>
          ${k.piegesTotal ? `<span class="rep-carte-n" data-carte-pieges><strong>${k.pieges}</strong> / ${k.piegesTotal} ${k.piegesTotal > 1 ? L('pièges', 'traps') : L('piège', 'trap')}</span>` : ''}`
        : `<span class="badge soon-badge">${L('bientôt', 'soon')}</span>`;
      return `<button type="button" class="rep-carte" data-view="${id}">
        ${k.fini ? `<span class="rep-carte-finie">${L('Finie', 'Done')}</span>` : ''}
        <span class="board mini-ech" aria-hidden="true"><span class="board-grid">${plateauHtml(fenDe(id), { noir, coords: false })}</span></span>
        <span class="rep-carte-nom">${titre}</span>${corps}</button>`;
    };
    return `<div class="rep-cartes-tete"><h2>${L('Mes ouvertures', 'My openings')}</h2></div>
      <div class="rep-cartes" data-rep-cartes aria-label="${L('Ouverture', 'Opening')}">
        ${d.choisis.map(carte).join('')}
        <button type="button" class="rep-carte rep-carte-mini" data-view="trash"><span class="rep-carte-nom">${L('🗑 Coups douteux à punir', '🗑 Dubious moves to punish')}</span><span class="rep-carte-n"><strong>${count((e) => !estSurprise(e.rep) && (e.punition || e.piege || e.badge === 'loufoque'))}</strong> ${L('en Blitz', 'in Blitz')}</span></button>
        <a class="rep-carte rep-carte-mini rep-carte-ajout" href="#/ouvertures">${L('+ Ajouter une ouverture', '+ Add an opening')}</a>
      </div>
      ${this.surprisesHtml(d, carte)}
      ${this.nouveauHtml()}`;
  }

  // « Nouveau » (24 déc., maquette https://claude.ai/artifact/GiqUcH4uPTH4L9MQwDZwmq) : d'autres façons d'apprendre.
  nouveauHtml() {
    const carte = (href, attr, icone, titre, texte) => `<a class="rep-nouveau-carte" href="${href}" ${attr}>
        <span class="rep-nouveau-ic" aria-hidden="true">${icone}</span>
        <span><b>${titre}</b><span class="small muted">${texte}</span></span></a>`;
    return `<section class="rep-nouveau" data-rep-nouveau>
      <div class="rep-cartes-tete"><h2>${L('Nouveau', 'New')}</h2></div>
      ${carte('#/legendes', 'data-rep-legendes', '🏆', L('Parties légendaires', 'Legendary games'), L('Devine les coups des plus grands joueurs.', 'Guess the moves of the greatest players.'))}
      ${carte('#/maitre', 'data-rep-maitre', '🧠', L('Pense comme un maître', 'Think like a master'), L('Pas de coup à trouver : choisis le bon plan parmi 3.', 'No move to find: pick the right plan out of 3.'))}
      ${carte('#/blitz', 'data-rep-blitz', '⏱', L('Gagner en Blitz', 'Winning at Blitz'), L('Un cours sur la pendule : quand jouer vite, quand réfléchir.', 'A course on the clock: when to play fast, when to think.'))}
    </section>`;
  }

  // « Ouvertures surprises » (19 déc.) : rangée à part, qui défile de côté, Blancs et Noirs mélangés ;
  // toujours visible, hors écran de choix et hors routine.
  surprisesHtml(d, carte) {
    const ids = d.surprises || [];
    if (!ids.length) return '';
    // Mélange fixe (alterne Blancs / Noirs) : même ordre à chaque visite.
    const w = ids.filter((id) => couleurDe(id) === 'w'), b = ids.filter((id) => couleurDe(id) !== 'w');
    const ordre = [];
    while (w.length || b.length) { if (b.length) ordre.push(b.shift()); if (w.length) ordre.push(w.shift()); }
    return `<section class="rep-surprises" data-rep-surprises data-pas-n0>
      <div class="rep-cartes-tete"><h2>${L('Ouvertures surprises', 'Surprise openings')}</h2></div>
      <p class="small muted">${L('Des ouvertures bizarres, pleines de pièges, pour surprendre ton adversaire.', 'Weird openings full of traps, to surprise your opponent.')}</p>
      <div class="rep-surprises-rang">${ordre.map(carte).join('')}</div>
    </section>`;
  }

  // Apprendre (19 déc., maquette https://claude.ai/artifact/PhkiWp6RN3g9WXLonpSCQW) : les cartes des ouvertures ;
  // une carte touchée ouvre la page de l'ouverture (render), avec tout dedans.
  renderListe() {
    const d = this.data;
    const count = (pred) => d.entries.filter(pred).length;
    this.el.classList.remove('rep-focus');
    this.el.innerHTML = `
      ${aChoisi() ? '' : `<p class="card small choix-dabord" data-choix-dabord>${L('👋 Tu vois ici deux ouvertures d’exemple (Gambit Dame, Caro-Kann).', '👋 You are seeing two example openings here (Queen’s Gambit, Caro-Kann).')} <a class="btn-like primary" href="#/ouvertures">${L('Choisir mes ouvertures →', 'Choose my openings →')}</a></p>`}
      <div class="rep-head rep-liste" data-rep-liste>
        <div class="rep-titre"><h1>${L('Apprendre', 'Learn')}</h1><p>${L('Choisis une ouverture : sa page s’ouvre, avec ses leçons, ses pièges et ses variantes.', 'Pick an opening: its page opens, with its lessons, traps and lines.')}</p></div>
        ${aChoisi() ? this.mesLeconsHtml(d) : ''}
        ${this.cartesHtml(d, count)}
      </div>`;
    this.el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => this.allerOuverture(b.dataset.view)));
    this.el.querySelectorAll('[data-ma-lecon]').forEach((b) => b.addEventListener('click', () => demanderEntrainement({ type: 'fiche', id: b.dataset.maLecon })));
    this.el.querySelector('[data-mes-lecons]')?.addEventListener('click', () => demanderEntrainement({ type: 'zone', zone: 'apprendre' }));
  }

  // En-tête de la page d'une ouverture : retour aux cartes, nom, mini-échiquier, couleur jouée.
  enteteOuvertureHtml() {
    const retour = `<p class="rep-retour-liste"><button type="button" class="link-btn" data-rep-liste-retour>${L('‹ Apprendre', '‹ Learn')}</button></p>`;
    if (this.view === 'trash') return `${retour}<div class="rep-titre"><h1>${L('Coups douteux à punir', 'Dubious moves to punish')}</h1><p>${L('Les coups bizarres qu’on voit en Blitz, et comment les punir.', 'The odd moves you see in Blitz, and how to punish them.')}</p></div>`;
    const r = REPERTOIRES[this.view];
    if (!r) return retour;
    const c = couleurDe(this.view);
    return `${retour}<div class="rep-ouv-tete" data-rep-ouverture="${esc(this.view)}">
      <span class="board mini-ech" aria-hidden="true"><span class="board-grid">${plateauHtml(this.fenDe(this.view), { noir: c === 'b', coords: false })}</span></span>
      <div class="rep-titre"><h1>${esc(r.titre.replace(/\s*\((Noirs|Blancs|Black|White)\)\s*$/, ''))}</h1><p>${c === 'b' ? L('Tu joues les Noirs', 'You play Black') : L('Tu joues les Blancs', 'You play White')}</p></div>
    </div>`;
  }

  render() {
    this._etats = null;
    const d = this.data;
    if (!this.modeOuverture) { this.renderListe(); return; }
    if (this.view !== 'trash') this.view = this.repVue();
    const f = this.getFilter();
    const filt = `${f.speeds.map((s) => SPEED_LABELS[s]).join(', ') || L('toutes cadences', 'all time controls')} · ${f.ratings.map(bucketLabel).join(', ') || L('tous classements', 'all ratings')}`;
    const list = this.entries();
    const count = (pred) => d.entries.filter(pred).length;
    const chip = (attr, val, cur, label, n) => `<button type="button" class="chip" ${attr}="${val}" aria-pressed="${cur === val}">${label}${n != null ? ` <span class="chip-n">${n}</span>` : ''}</button>`;
    // Sur téléphone : l'ouverture dans un menu, et « ⚙ Filtrer et trier » replié (ouvert d'office sur grand écran).
    const plusOuvert = this.plusOuvert ?? false;
    const actifs = [this.badge && { theorie: L('Classique', 'Main line'), piege: L('Piège Blitz', 'Blitz trap'), loufoque: L('Coup loufoque', 'Odd move') }[this.badge], this.sort && L('trié', 'sorted')].filter(Boolean);
    this.el.innerHTML = `
      ${aChoisi() ? '' : `<p class="card small choix-dabord" data-choix-dabord>${L('👋 Tu vois ici deux ouvertures d’exemple (Gambit Dame, Caro-Kann).', '👋 You are seeing two example openings here (Queen’s Gambit, Caro-Kann).')} <a class="btn-like primary" href="#/ouvertures">${L('Choisir mes ouvertures →', 'Choose my openings →')}</a></p>`}
      <div class="rep-head">
        ${this.enteteOuvertureHtml()}
        <div class="rep-filters">
          <input type="search" data-q list="rep-joueurs" placeholder="${L('Ouverture, coup, joueur…', 'Opening, move, player…')}" aria-label="${L('Chercher une ouverture, un coup ou un joueur', 'Search an opening, a move or a player')}" value="${esc(this.query)}">
          <datalist id="rep-joueurs">${datalistHtml(this.joueurs, this.query)}</datalist>
        </div>
        <details class="rep-plus" data-rep-plus data-pas-n0 ${plusOuvert ? 'open' : ''}><summary>${L('Trier et filtrer', 'Sort and filter')}${actifs.length ? ` <span class="chip-aide">· ${esc(actifs.join(' · '))}</span>` : ''}</summary>
        <div class="chips" aria-label="${L('Type de ligne', 'Line type')}">
          ${chip('data-badge-chip', '', this.badge, L('Tous types', 'All types'))}
          ${chip('data-badge-chip', 'theorie', this.badge, L('Classique', 'Main line'))}
          ${chip('data-badge-chip', 'piege', this.badge, L('Piège Blitz', 'Blitz trap'))}
          ${chip('data-badge-chip', 'loufoque', this.badge, L('Coup loufoque <span class="chip-aide">· coup bizarre</span>', 'Odd move <span class="chip-aide">· strange move</span>'))}
        </div>
        <div class="rep-filters">
          ${this.view === 'trash' ? '' : `<select data-sort aria-label="${L('Classer les variantes', 'Sort the lines')}">
            ${[['', L('Ordre du répertoire', 'Repertoire order')], ['joue-niveau', L('Les plus jouées (mon niveau)', 'Most played (my level)')], ['score-niveau', L('Meilleur score pour moi (mon niveau)', 'Best score for me (my level)')], ['joue-maitres', L('Les plus jouées (maîtres)', 'Most played (masters)')], ['score-maitres', L('Meilleur score pour moi (maîtres)', 'Best score for me (masters)')], ['eval', L('Meilleure évaluation Stockfish', 'Best Stockfish evaluation')]].map(([v, l]) => `<option value="${v}"${this.sort === v ? ' selected' : ''}>${l}</option>`).join('')}
          </select>`}
        </div>
        </details>
        <p class="small muted" data-count-p ${this.compteCache() ? 'hidden' : ''}><span data-count>${L(`${list.length} ${pl(list.length, 'variante affichée', 'variantes affichées')}.`, `${list.length} ${pl(list.length, 'line', 'lines')} shown.`)}</span></p>
      </div>
      <div data-ranking>${this.rankingHtml(list)}</div>
      <section id="rep-players">${playersSectionHtml(this.joueurs, this.query, list.length)}</section>
      <div data-results>${this.resultsHtml(list)}</div>
      <details class="plus-loin" data-plus-loin data-pas-n0 ${this.plusLoin ? 'open' : ''}><summary>${L('Pour aller plus loin', 'Going further')} <span class="chip-aide">${L('d’où viennent les chiffres, téléchargement, parties du top, coups joués', 'where the numbers come from, download, top games, played moves')}</span></summary>
      <div class="rep-pied small muted">
        <details class="rep-sources small muted"><summary>${L('ℹ️ D’où viennent les chiffres ?', 'ℹ️ Where do the figures come from?')}</summary><p>${L(`Statistiques « mon niveau » : ${esc(filt)} (réglable dans « Coup optimal ») ; « maîtres » : joueurs titrés 2200+ FIDE ; « Élite » : parties blitz/rapide des meilleurs joueurs Lichess et Chess.com (fréquences observées, pas une évaluation). Évaluations vérifiées : ${esc(d.moteur.nom)}, profondeur ${d.moteur.profondeur}. Codes ECO et noms : base Lichess chess-openings (CC0) ; il n’existe pas de nomenclature FIDE officielle des variantes.`, `“My level” statistics: ${esc(filt)} (adjustable in “Best move”); “masters”: titled players 2200+ FIDE; “Elite”: blitz/rapid games of the best Lichess and Chess.com players (observed frequencies, not an evaluation). Verified evaluations: ${esc(d.moteur.nom)}, depth ${d.moteur.profondeur}. ECO codes and names: Lichess chess-openings database (CC0); there is no official FIDE nomenclature of variations.`)}</p></details>
          <details class="export-menu" data-tech><summary>⤓ ${L('Télécharger pour Lichess ou Chess.com', 'Download for Lichess or Chess.com')}</summary>
            <div class="export-box">
              ${d.choisis.filter((id) => count((e) => e.rep === id)).map((id) => `<button type="button" data-export="${id}">${esc(REPERTOIRES[id].titre)} (${count((e) => e.rep === id)} ${L('variantes', 'lines')})</button>`).join('')}
              <button type="button" data-export="all">${L('Tout le répertoire', 'Whole repertoire')}</button>
              <p class="muted tiny">${L('Lichess : Étude → « + » (nouveau chapitre) → onglet PGN → coller ou importer le fichier (64 chapitres max par étude : un fichier par ouverture). Chess.com : Analyse → Importer PGN. Les punitions et pièges sont inclus en variantes commentées.', 'Lichess: Study → “+” (new chapter) → PGN tab → paste or import the file (64 chapters max per study: one file per opening). Chess.com: Analysis → Import PGN. Punishments and traps are included as commented variations.')}</p>
            </div>
          </details>
      </div>
      <section class="card live-card" id="rep-live">${this.liveHtml()}</section>
      <section class="card tree-card" id="rep-tree">${this.treeHtml()}</section>
      </details>
      <dialog class="video-dlg" data-video-dlg></dialog>
    `;
    this.el.querySelector('[data-plus-loin]')?.addEventListener('toggle', (ev) => { this.plusLoin = ev.currentTarget.open; });
    this.bind();
    this.apresListe();
    this.observe();
    if (this.sort && this.sort !== 'eval' && this.view !== 'trash') list.forEach((e) => this.load(e));
  }

  // Mise à jour des seuls résultats (saisie dans la recherche) : la case de recherche n'est
  // jamais recréée pendant la frappe (sinon Safari iPhone perd la saisie et se fige).
  renderResults() {
    const list = this.entries();
    this.el.querySelector('[data-count]').textContent = L(`${list.length} ${pl(list.length, 'variante affichée', 'variantes affichées')}.`, `${list.length} ${pl(list.length, 'line', 'lines')} shown.`);
    this.el.querySelector('[data-count-p]').hidden = this.compteCache();
    this.el.querySelector('[data-ranking]').innerHTML = this.rankingHtml(list);
    const sec = this.el.querySelector('#rep-players');
    sec.innerHTML = playersSectionHtml(this.joueurs, this.query, list.length);
    bindPlayers(sec, this.joueurs, this.openGame);
    this.el.querySelector('[data-results]').innerHTML = this.resultsHtml(list);
    this.apresListe();
    const dl = this.el.querySelector('#rep-joueurs');
    if (dl) dl.innerHTML = datalistHtml(this.joueurs, this.query);
    this.observe();
    if (this.sort && this.sort !== 'eval' && this.view !== 'trash') list.forEach((e) => this.load(e));
  }

  resultsHtml(list) {
    if (this.view === 'trash') return this.trashHtml(list);
    if (!this.data.entries.some((e) => e.rep === this.view)) return this.soonHtml(this.view);
    // Page d'une ouverture en 3 onglets (maquette validée https://claude.ai/artifact/WFpg765c2XrzjpVv6cohjc) ;
    // une recherche, un filtre ou un tri montrent directement les variantes.
    const o = this.ongletActif();
    const fiches = this.data.entries.filter((e) => e.rep === this.view);
    const k = compteOuverture(this.data.entries, this.view, loadProgress());
    const tab = (id, label, n) => `<button type="button" role="tab" class="rep-onglet" data-onglet="${id}" aria-selected="${o === id}">${label}${n ? ` <span>${n}</span>` : ''}</button>`;
    return `<div class="rep-onglets" role="tablist" data-rep-onglets>${tab('lecons', L('Leçons', 'Lessons'), `${k.lecons}/${k.leconsTotal}`)}${tab('pieges', L('Pièges', 'Traps'), k.piegesTotal ? `${k.pieges}/${k.piegesTotal}` : '')}${tab('variantes', L('Variantes', 'Lines'), fiches.length)}</div>
      ${o === 'lecons' ? this.leconsHtml() : o === 'pieges' ? this.piegesHtml(fiches) : this.tableHtml(list)}`;
  }

  ongletActif() {
    this.onglet ??= lireOnglet();
    return this.query || this.badge || this.sort ? 'variantes' : this.onglet;
  }

  // Le nombre de variantes affichées ne sert que dans l'onglet Variantes (place gagnée sur téléphone).
  compteCache() {
    return this.view !== 'trash' && this.data.entries.some((e) => e.rep === this.view) && this.ongletActif() !== 'variantes';
  }

  changerOnglet(o) {
    this.onglet = o;
    ecrireOnglet(o);
    this.renderResults();
  }

  // Onglet Leçons : le chemin dans l'ordre du cours ; Miguel montre la prochaine leçon.
  leconsHtml() {
    const p = loadProgress();
    const ordre = courseOrder(this.data.entries, this.view);
    const prochaine = ordre.find((e) => !p.cours?.[e.id] && canOpenFiche(e.id));
    const verrous = ordre.filter((e) => !canOpenFiche(e.id));
    const visibles = ordre.filter((e) => canOpenFiche(e.id)).concat(verrous.slice(0, 3));
    const etape = (e, i) => {
      const fait = !!p.cours?.[e.id];
      const verrou = !canOpenFiche(e.id);
      const actu = e === prochaine;
      const cls = fait ? 'fait' : verrou ? 'verrou' : actu ? 'actu' : '';
      const rond = fait ? '✓' : verrou ? '🔒' : String(i + 1);
      const sous = fait ? L('Faite · la revoir', 'Done · review it') : verrou ? L('Avec Pro', 'With Pro') : esc(texteAffiche(e.famille || ''));
      const bulle = actu ? `<li class="rep-etape-prof">${profHtml(`<p>${L('Ta prochaine leçon. Quelques minutes, c’est parti !', 'Your next lesson. A few minutes, let’s go!')}</p>`)}</li>` : '';
      return `${bulle}<li class="rep-etape ${cls}"><button type="button" ${verrou ? `data-lecon-pro="${esc(e.id)}"` : `data-lecon-ouvrir="${esc(e.id)}"`}><span class="rep-etape-rond" aria-hidden="true">${rond}</span><span class="rep-etape-txt"><strong>${esc(titreAffiche(e))}</strong><span class="small muted">${sous}</span></span>${actu ? `<span class="rep-etape-go">${L('C’est parti', 'Let’s go')}</span>` : ''}</button></li>`;
    };
    const reste = verrous.length - Math.min(3, verrous.length);
    return `<section class="rep-chemin" data-rep-chemin>
      ${prochaine ? '' : `<p class="small">${L('Toutes les leçons ouvertes de cette ouverture sont faites. Bravo !', 'All the open lessons of this opening are done. Well done!')}</p>`}
      <ol class="rep-etapes">${visibles.map((e) => etape(e, ordre.indexOf(e))).join('')}</ol>
      ${reste > 0 ? `<button type="button" class="link-btn" data-lecon-pro="">${L(`+ ${reste} autres leçons avec Pro`, `+ ${reste} more lessons with Pro`)}</button>` : ''}
    </section>`;
  }

  // Onglet Pièges : à tendre (l'adversaire se trompe, on punit) et à éviter ; tous vérifiés par Stockfish.
  piegesHtml(fiches) {
    const noir = couleurDe(this.view) === 'b';
    const ouvertes = fiches.filter((e) => canOpenFiche(e.id));
    const verrou = fiches.filter((e) => !canOpenFiche(e.id)).length;
    const carte = (e, x, type) => {
      const m = momentPiege(x.ligne, type);
      if (!m) return '';
      // Couleur du coup fautif : celle qui a le trait avant lui.
      const t = m.fen.split(' ')[1];
      const trait = type === 'tendre' ? (t === 'w' ? 'b' : 'w') : t;
      const plateau = `<span class="board mini-ech" aria-hidden="true"><span class="board-grid">${plateauHtml(m.fen, { noir, coords: false })}</span>${flecheSvg(m.de, m.vers, { noir, couleur: type === 'eviter' ? 'err' : 'best' })}</span>`;
      return `<button type="button" class="rep-piege" data-piege-fiche="${esc(e.id)}">${plateau}<span class="rep-piege-txt"><strong>${esc(titreAffiche(e))}</strong><span class="small"><span class="rep-piege-coup">${trait === 'b' ? '…' : ''}${esc(sanFr(m.faute))} ?</span> ${esc(premierePhrase(x.texte))}</span></span></button>`;
    };
    const tendre = ouvertes.filter((e) => e.punition).map((e) => carte(e, e.punition, 'tendre')).filter(Boolean);
    const eviter = ouvertes.filter((e) => e.piege).map((e) => carte(e, e.piege, 'eviter')).filter(Boolean);
    return `<section class="rep-pieges" data-rep-pieges>
      ${tendre.length ? `<h3 class="rep-pieges-titre">${L(`À tendre : l’adversaire se trompe, tu punis (${tendre.length})`, `To set: the opponent slips, you punish (${tendre.length})`)}</h3>${tendre.join('')}` : ''}
      ${eviter.length ? `<h3 class="rep-pieges-titre">${L(`À éviter : ne tombe pas dedans (${eviter.length})`, `To avoid: don’t fall for it (${eviter.length})`)}</h3>${eviter.join('')}` : ''}
      ${!tendre.length && !eviter.length ? `<p class="small muted">${L('Pas encore de piège dans les variantes ouvertes de cette ouverture.', 'No trap yet in the open lines of this opening.')}</p>` : ''}
      ${verrou ? `<button type="button" class="link-btn" data-lecon-pro="">${L(`🔒 Les pièges des ${verrou} autres variantes avec Pro`, `🔒 The traps of the ${verrou} other lines with Pro`)}</button>` : ''}
      <p class="muted tiny">${L('Chaque piège est vérifié par Stockfish (profondeur 18).', 'Every trap is checked by Stockfish (depth 18).')}</p>
    </section>`;
  }

  // Répertoire choisi sans fiche publiée : annoncé tel quel, rien d'inventé.
  soonHtml(id) {
    const r = REPERTOIRES[id];
    return `<section class="card soon-card" data-soon="${esc(id)}">
      <h2>${couleurDe(id) === 'w' ? '♙' : '♟'} ${esc(r.titre)} <span class="badge soon-badge">${L('bientôt', 'soon')}</span></h2>
      <p class="small muted">${esc(r.sousTitre)}</p>
      <p>${L('Les leçons de cette ouverture sont en préparation : chaque piège et chaque punition sera vérifié par Stockfish avant publication.', 'The lines of this opening are being prepared: every trap and every punishment will be checked by Stockfish before publication.')}</p>
      <p class="small">${L('En attendant, l’<strong>arbre des coups joués</strong> ci-dessous (statistiques Lichess, à ton niveau ou chez les maîtres) et le <strong>Moteur</strong> fonctionnent déjà pour cette ouverture.', 'Meanwhile, the <strong>tree of played moves</strong> below (Lichess statistics, at your level or among masters) and the <strong>Engine</strong> already work for this opening.')}</p>
    </section>`;
  }

  // Groupes de variantes (2026-12-03, maquette validée https://claude.ai/artifact/Dp19xwa7M9dvriTnzQCQmd) :
  // sans recherche, filtre ni tri, les fiches sont rangées par famille (Gambit Dame refusé, accepté, Slave…),
  // groupes repliés sauf le premier ; le groupe s'ouvre au toucher (sans recréer la page).
  groupes() { return !this.query && !this.badge && !this.sort; }
  ouverts() {
    this._ouverts ??= new Map();
    if (!this._ouverts.has(this.view)) {
      const premier = (this.data.entries.find((e) => e.rep === this.view && canOpenFiche(e.id)) || this.data.entries.find((e) => e.rep === this.view))?.famille;
      this._ouverts.set(this.view, new Set(premier ? [premier] : []));
    }
    return this._ouverts.get(this.view);
  }

  groupesHtml(list, choisie = null) {
    const ordre = [];
    const par = new Map();
    // Formule gratuite : les variantes réservées à Pro sont toutes rangées dans un dernier groupe replié.
    const PRO = '__pro';
    for (const e of list) {
      const f = canOpenFiche(e.id) ? e.famille : PRO;
      if (!par.has(f)) { par.set(f, []); if (f !== PRO) ordre.push(f); }
      par.get(f).push(e);
    }
    if (par.has(PRO)) ordre.push(PRO);
    const ouverts = this.ouverts();
    return ordre.map((f, gi) => {
      const fiches = par.get(f);
      if (f === PRO) {
        const open = ouverts.has(f);
        return `<tr class="rep-groupe rep-groupe-pro" data-groupe="${gi}" data-groupe-pro><td colspan="2"><button type="button" class="rep-groupe-btn" data-groupe-btn="${gi}" data-famille="${PRO}" aria-expanded="${open}">
          <span><strong>${L(`🔒 ${fiches.length} autres variantes avec Pro`, `🔒 ${fiches.length} more lines with Pro`)}</strong><span class="small muted">${L('Touche pour voir ce qu’elles contiennent', 'Tap to see what they contain')}</span></span><span class="rep-groupe-fl" aria-hidden="true">${open ? '▴' : '▾'}</span></button></td></tr>
        ${fiches.map((e) => this.row(e, { groupe: gi, cache: !open, choisie })).join('')}`;
      }
      const open = ouverts.has(f);
      const vues = fiches.filter((e) => this.etat(e).cours).length;
      return `<tr class="rep-groupe" data-groupe="${gi}"><td colspan="2"><button type="button" class="rep-groupe-btn" data-groupe-btn="${gi}" data-famille="${esc(f)}" aria-expanded="${open}">
          <span><strong>${esc(f)}</strong><span class="small muted">${L(`${fiches.length} ${pl(fiches.length, 'variante', 'variantes')}`, `${fiches.length} ${pl(fiches.length, 'line', 'lines')}`)}${vues ? L(` · ${vues} ${pl(vues, 'apprise', 'apprises')}`, ` · ${vues} learned`) : ''}</span></span><span class="rep-groupe-fl" aria-hidden="true">${open ? '▴' : '▾'}</span></button></td></tr>
        ${fiches.map((e) => this.row(e, { groupe: gi, cache: !open, choisie })).join('')}`;
    }).join('');
  }

  // Liste + fiche (2026-12-09, maquette validée https://claude.ai/artifact/CcY5hYVL7iXBmeX8ZYq71R) : chaque fiche
  // est une ligne du tableau à deux cellules, son nom (liste) et sa fiche (échiquier, boutons, onglets). Sur
  // ordinateur, la fiche choisie s'affiche à droite de la liste ; sur téléphone, en plein écran au toucher.
  tableHtml(list) {
    const choisie = this.choisieDe(list);
    return `<div class="rep-table-wrap rep-md" data-md>
      <table class="rep-table">
        <tbody>${(this.groupes() ? this.groupesHtml(list, choisie) : list.map((e) => this.row(e, { choisie })).join('')) || `<tr><td colspan="2" class="muted">${L('Aucune leçon pour ce filtre.', 'No line for this filter.')}</td></tr>`}</tbody>
      </table>
    </div>`;
  }

  // Après chaque affichage de la liste : échiquier de la fiche affichée, mode plein écran (téléphone).
  apresListe() {
    const tr = this.el.querySelector('[data-md] tr.choisie');
    const focus = !!tr && !this.bureau();
    this.el.querySelector('[data-md]')?.classList.toggle('focus', focus);
    this.el.classList.toggle('rep-focus', focus);
    if (tr) this.remplirPlateau(tr);
    if (!this._ro && 'ResizeObserver' in globalThis) {
      this._ro = new ResizeObserver(() => this.ajusterHauteur());
      this._ro.observe(this.el);
    }
    requestAnimationFrame(() => this.ajusterHauteur());
  }

  // Fiche affichée : celle choisie dans ce répertoire si elle est dans la liste ; sur ordinateur, sinon la
  // première fiche ouverte (gratuite) de la liste ; sur téléphone, aucune (la liste d'abord).
  bureau() { return globalThis.matchMedia?.('(min-width: 1000px)').matches ?? false; }
  choisieDe(list) {
    this._choix ??= new Map();
    const id = this._choix.get(this.view);
    if (id && list.some((e) => e.id === id)) return id;
    if (!this.bureau()) return null;
    const ouverts = this.groupes() ? this.ouverts() : null;
    const e = list.find((x) => canOpenFiche(x.id) && (!ouverts || ouverts.has(x.famille))) || list.find((x) => canOpenFiche(x.id)) || list[0];
    return e?.id || null;
  }

  choisir(id, { focus = true } = {}) {
    this._choix ??= new Map();
    this._choix.set(this.view, id);
    const md = this.el.querySelector('[data-md]');
    if (!md) return;
    md.querySelectorAll('tr.choisie').forEach((tr) => { tr.classList.remove('choisie'); tr.querySelector('[data-choisir]')?.setAttribute('aria-current', 'false'); });
    const tr = md.querySelector(`tr[data-id="${CSS.escape(id)}"]`);
    if (!tr) return;
    tr.classList.add('choisie');
    tr.querySelector('[data-choisir]')?.setAttribute('aria-current', 'true');
    this.remplirPlateau(tr);
    const e = this.data.entries.find((x) => x.id === id);
    if (e) this.load(e);
    if (!this.bureau() && focus) {
      md.classList.add('focus');
      this.el.classList.add('rep-focus');
      this.el.scrollIntoView({ block: 'start' });
    }
    this.ajusterHauteur();
  }

  fermerFiche() {
    if (this.retourTrash) { this.retourTrash = false; this._choix?.delete(this.view); this.el.classList.remove('rep-focus'); this.view = 'trash'; this.render(); return; }
    this._choix?.delete(this.view);
    const md = this.el.querySelector('[data-md]');
    md?.classList.remove('focus');
    this.el.classList.remove('rep-focus');
    md?.querySelectorAll('tr.choisie').forEach((tr) => tr.classList.remove('choisie'));
  }

  // Échiquier de la fiche : dessiné seulement quand la fiche est affichée (position de fin de ligne).
  remplirPlateau(tr) {
    const box = tr.querySelector('[data-rf-plateau]');
    if (!box || box.childElementCount) return;
    const e = this.data.entries.find((x) => x.id === tr.dataset.id);
    const fin = e && finDeLigne(e.ligne);
    if (!fin) return;
    const noir = this.data.repertoires[e.rep]?.couleur === 'b';
    box.innerHTML = `<span class="board-grid">${plateauHtml(fin.fen, { ...fin, noir })}</span>`;
  }

  // Ordinateur : la fiche (à droite, hors du flux) ne doit pas déborder sous la page.
  ajusterHauteur() {
    const md = this.el.querySelector('[data-md]');
    if (!md) return;
    const f = md.querySelector('tr.choisie td.rep-fiche');
    md.style.minHeight = this.bureau() && f ? `${f.offsetHeight}px` : '';
  }

  // Fiche réservée à BlitzRefute Pro : nom, code ECO et premiers coups visibles, le reste flouté.
  // Ce que contient une fiche verrouillée, sans en dévoiler la solution (aperçu avant achat).
  teaser(e) {
    const t = [
      (e.piege || e.aPiege) && L('🪤 Un piège à connaître', '🪤 A trap to know'),
      (e.punition || e.aPunition) && L('⚔ Une punition vérifiée par Stockfish', '⚔ A Stockfish-verified punishment'),
      L('📖 Leçon pas à pas', '📖 Step-by-step lesson'),
      (e.video || e.aVideo) && L('🎬 Vidéo', '🎬 Video'),
      e.freq && L(`📊 ${e.freq.n} ${pl(e.freq.n, 'partie', 'parties')} du top`, `📊 ${e.freq.n} top ${pl(e.freq.n, 'game', 'games')}`),
    ].filter(Boolean);
    return `<div class="locked-teaser">${t.map((x) => `<span class="badge">${esc(x)}</span>`).join('')}</div>`;
  }

  itemHtml(e, { verrou = false, choisie = false } = {}) {
    return `<td class="rep-item-cell" data-label="ECO · Nom" data-l="${L('Nom', 'Name')}"><button type="button" class="rep-item" data-choisir="${e.id}" aria-current="${choisie}">
        <span class="rep-item-eco">${esc(e.eco)}</span><span class="rep-name">${esc(titreAffiche(e))}</span>${verrou
          ? `<span class="lock-badge" title="Pro">🔒<span class="sr-only"> Pro</span></span>`
          : `<span class="rep-item-type ${BADGE_CLASS[e.badge]}">${esc({ theorie: L('Classique', 'Main line'), piege: L('Piège', 'Trap'), loufoque: L('Loufoque', 'Odd move') }[e.badge] || '')}</span>`}</button></td>`;
  }

  retourHtml() {
    return `<button type="button" class="rep-retour${this.retourTrash ? ' vers-trash' : ''}" data-retour>‹ ${this.retourTrash ? L('Retour aux coups douteux', 'Back to dubious moves') : L('Toutes les variantes', 'All lines')}</button>`;
  }

  lockedRow(e, { groupe = null, cache = false, choisie = null } = {}) {
    const ch = choisie === e.id;
    return `<tr data-id="${e.id}" data-locked class="locked-card${cache ? ' g-cache' : ''}${ch ? ' choisie' : ''}"${groupe != null ? ` data-g="${groupe}"` : ''}>
      ${this.itemHtml(e, { verrou: true, choisie: ch })}
      <td class="rep-fiche">${this.retourHtml()}
        <p class="rf-sur"><span class="badge eco">${esc(e.eco)}</span> <span class="lock-badge">🔒 Pro</span></p>
        <h2 class="rf-nom">${esc(e.nom)}</h2>
        <p class="muted small">${esc(nomFr(e.ecoNom))}</p>
        <p class="line small" data-label="Séquence">${esc(sanLine(e.san.slice(0, 4)))} …</p>
        ${this.teaser(e)}
        <p class="small locked-blur" aria-hidden="true">${esc(e.plan)}</p>
        <p class="small muted">${L('Plan, pièges, réfutation vérifiée par Stockfish, statistiques et vidéos dans BlitzRefute Pro.', 'Plan, traps, Stockfish-verified refutation, statistics and videos in BlitzRefute Pro.')}</p>
        <button type="button" class="primary unlock-btn" data-unlock="${L(`La leçon « ${esc(e.nom)} »`, `The line “${esc(e.nom)}”`)}">${L('Débloquer avec Pro', 'Unlock with Pro')}</button>
      </td>
    </tr>`;
  }

  row(e, { groupe = null, cache = false, choisie = null } = {}) {
    if (!canOpenFiche(e.id)) return this.lockedRow(e, { groupe, cache, choisie });
    const v = e.verification;
    const live = this.live.get(e.id) || {};
    const color = this.data.repertoires[e.rep].couleur;
    const ch = choisie === e.id;
    const onglets = [['plan', L('Le plan', 'The plan')], e.piege && ['piege', L('Piège à éviter', 'Trap to avoid')], e.punition && ['punition', L('Punir l’erreur', 'Punish the mistake')], ['videos', L('Vidéos', 'Videos')], ['chiffres', L('Chiffres', 'Figures')]].filter(Boolean);
    return `<tr data-id="${e.id}" data-onglet="plan" class="${cache ? 'g-cache' : ''}${ch ? ' choisie' : ''}"${groupe != null ? ` data-g="${groupe}"` : ''}>
      ${this.itemHtml(e, { choisie: ch })}
      <td class="rep-fiche">${this.retourHtml()}
        <div class="rf-grille">
          <div class="rf-gauche">
            <div class="board rf-board" data-rf-plateau role="img" aria-label="${L('Position à la fin de la ligne', 'Position at the end of the line')}"></div>
            <p class="line rf-ligne" data-label="Séquence">${esc(sanLine(e.san))}</p>
          </div>
          <div class="rf-droite">
            <p class="rf-sur"><span class="badge eco">${esc(e.eco)}</span> <button type="button" class="badge badge-btn ${BADGE_CLASS[e.badge]}" data-badge-filter="${e.badge}" title="${L('Afficher toutes les leçons de ce type', 'Show all lines of this type')}">${esc(BADGE_LABEL[e.badge])}</button> <span class="etat-fiche">${this.etatHtml(e)}</span></p>
            <h2 class="rf-nom">${esc(e.nom)}</h2>
            <p class="muted small">${esc(nomFr(e.ecoNom))}</p>
            <div class="row-actions">
              <button type="button" class="primary" data-entrainer="${e.id}">${this.etat(e).cours ? L('S’entraîner sur cette ligne', 'Practise this line') : L('Apprendre cette ligne', 'Learn this line')}</button>
              <button type="button" class="rf-tester" data-test="${e.id}">${L('Me tester', 'Test me')}</button>
            </div>
            <div class="rf-onglets" role="tablist" aria-label="${L('Détails de la leçon', 'Line details')}">${onglets.map(([k, l]) => `<button type="button" role="tab" data-onglet-btn="${k}" aria-selected="${k === 'plan'}">${l}</button>`).join('')}</div>
            <div class="rf-panneau" data-panneau="plan" data-label="Plan & structure" data-l="${L('Plan & structure', 'Plan & structure')}">
              <p>${texteSimple(e.plan)}</p><p class="small"><strong>${L('Structure :', 'Structure:')}</strong> ${texteSimple(e.structure)}</p>
              <div class="rf-cases" data-label="Cases & pièces">
                <p><strong>${L('Cases clés', 'Key squares')}</strong>${esc(e.cases)}</p><p><strong>${L('À échanger', 'To trade')}</strong>${esc(e.echanger)}</p><p><strong>${L('À conserver', 'To keep')}</strong>${esc(e.conserver)}</p>
              </div>
              <button type="button" class="link-btn" data-tree="${e.id}">${L('Voir les coups joués dans cette position →', 'See the moves played in this position →')}</button>
            </div>
            ${e.piege ? `<div class="rf-panneau" data-panneau="piege" data-label="Piège à éviter">${this.claimCell(e, 'piege', v?.piege, color)}</div>` : ''}
            ${e.punition ? `<div class="rf-panneau" data-panneau="punition" data-label="Punition tactique">${this.claimCell(e, 'punition', v?.punition, color)}</div>` : ''}
            <div class="rf-panneau" data-panneau="videos" data-label="Vidéo">${this.videoCell(e)}</div>
            <div class="rf-panneau" data-panneau="chiffres">
              <div data-label="Évaluation">${this.evalCell(e, live)}</div>
              <div data-label="Statistiques">${this.statsCell(live, e)}</div>
            </div>
          </div>
        </div>
      </td>
    </tr>`;
  }

  evalCell(e, live) {
    const c = live.cloud;
    let cloud;
    if (!c) cloud = `<span class="muted small">${L('Cloud Eval : en attente', 'Cloud Eval: pending')}</span>`;
    else if (c.status === 'loading') cloud = '<span class="state small"><span class="spinner"></span>Cloud Eval…</span>';
    else if (c.status === 'absent') cloud = `<span class="muted small">${L('Cloud Eval : position absente du cache Lichess', 'Cloud Eval: position not in the Lichess cache')}</span>`;
    else if (c.status === 'error') cloud = `<span class="error-text small">${esc(c.error)}</span>`;
    else cloud = `<div><strong>${esc(formatScore(c.score))}</strong> <span class="muted tiny">Cloud Eval, ${L('prof.', 'depth')} ${c.depth}</span></div><div class="tiny">${L('Meilleur :', 'Best:')} ${esc(sanFr(c.san))}</div>`;
    const v = e.verification;
    return cloud + (v ? `<div class="small">${L('Stockfish (vérif.) :', 'Stockfish (check):')} <strong>${esc(scoreText(toWhite(v.main, v.main.pov)))}</strong></div>` : '');
  }

  statsCell(live, e) {
    const one = (x, label) => {
      if (!x) return `<div class="muted tiny">${L(`${label} : en attente`, `${label}: pending`)}</div>`;
      if (x.status === 'loading') return `<div class="state tiny"><span class="spinner"></span>${label}…</div>`;
      if (x.status === 'notoken') return `<div class="muted tiny">${L(`${label} : jeton Lichess requis (⚙)`, `${label}: Lichess token required (⚙)`)}</div>`;
      if (x.status === 'error') return `<div class="error-text tiny">${label}${L(' :', ':')} ${esc(x.error)}</div>`;
      const s = x.stats;
      if (!s.total) return `<div class="muted tiny">${L(`${label} : aucune partie`, `${label}: no games`)}</div>`;
      return `<div class="stat-line"><span class="tiny"><strong>${label}</strong> · ${s.total.toLocaleString(LOC())} ${L('parties', 'games')}</span>${bar(s)}<span class="tiny">${wdl(s)}</span></div>`;
    };
    // Sans connexion Lichess : un seul bouton au lieu de deux lignes « jeton requis ».
    if (live.explorer?.status === 'notoken' || (!this.client.explorerMode() && !live.explorer)) return `<div class="tiny">${boutonLichess()}</div>` + this.eliteLine(e.fenFinale, e.rep);
    return one(live.explorer, L('Mon niveau', 'My level')) + one(live.masters, L('Maîtres', 'Masters')) + this.eliteLine(e.fenFinale, e.rep);
  }

  // Ligne « Élite » : lue dans le fichier statique, sans requête réseau supplémentaire.
  eliteLine(fen, rep = null) {
    const el = this.elite;
    const camp = !!loadSettings().eliteCamp;
    const E = L('Élite', 'Elite');
    const label = camp ? `${E} (${CAMP_LABEL})` : E;
    const sep = L(' :', ':');
    if (rep && !REPERTOIRES[rep]?.elite) return `<div class="muted tiny elite-absent">${label}${sep} ${L('données Élite pas encore collectées pour cette ouverture', 'Elite data not yet collected for this opening')}</div>`;
    if (el.status === 'loading') return `<div class="state tiny"><span class="spinner"></span>${label}…</div>`;
    if (el.status !== 'ok') return `<div class="muted tiny">${label}${sep} ${L('jeu de données non publié', 'dataset not published')}</div>`;
    const x = lookupElite(el.data, fen, { camp, side: REPERTOIRES[rep]?.couleur || 'w' });
    if (x.status === 'nocamp') return `<div class="muted tiny elite-absent">${label}${sep} ${esc(NOCAMP_TEXT)}</div>`;
    if (x.status !== 'ok') return `<div class="muted tiny elite-absent">${label}${sep} ${L('position absente (aucune partie du top retenue)', 'position missing (no top game kept)')}</div>`;
    const s = x.stats;
    return `<div class="stat-line stat-elite"><span class="tiny"><strong>${label}</strong> · ${s.total.toLocaleString(LOC())} ${L('parties', 'games')} · ${L('ensuite surtout', 'then mostly')} ${esc(sanFr(x.top.san))} (${p1((100 * x.top.stats.total) / x.total)})</span>${bar(s)}<span class="tiny">${wdl(s)} · ${esc(splitText(x.split))}</span></div>`;
  }

  claimCell(e, kind, v, color) {
    const c = e[kind];
    if (!c) return '<span class="muted small">—</span>';
    let verdict = `<span class="badge">${L('non vérifié', 'not verified')}</span>`;
    if (v) {
      const fin = v.final.mated ? (v.final.mated === color ? L('mat contre nous', 'mate against us') : L('mat', 'mate')) : formatScore({ type: v.final.type, value: v.final.value });
      verdict = v.ok
        ? `<span class="badge ok" title="${L('Évaluation finale du point de vue de notre camp', 'Final evaluation from our side’s point of view')}">✔ Stockfish${L(' :', ':')} ${esc(fin)}</span>`
        : `<span class="badge err">✘ ${L('non confirmé', 'not confirmed')} (${esc(fin)})</span>`;
    }
    const rest = c.san.slice(c.marked);
    const engineAlt = v && v.afterError?.best && kind === 'punition' && v.afterError.best !== rest[1]
      ? `<div class="muted tiny">${L('Meilleure suite selon le moteur après l’erreur :', 'Best continuation according to the engine after the mistake:')} ${esc(v.afterError.pv.slice(0, 4).map(sanFr).join(' '))}</div>` : '';
    return `<div class="line small">${markedLineHtml(c.san, c.marked)}</div><p class="small">${esc(c.texte)}</p>${verdict}${engineAlt}
      <div><button type="button" class="link-btn small" data-test-claim="${e.id}:${kind}">▶ ${L('Tester', 'Test')}</button> · <button type="button" class="link-btn small" data-partager="${e.id}:${kind === 'punition' ? 'p' : 'g'}">🔗 ${L('Partager en défi', 'Share as a challenge')}</button></div><p class="tiny" data-partage-msg="${e.id}:${kind === 'punition' ? 'p' : 'g'}" role="status"></p>`;
  }

  videoCell(e) {
    const perso = this.videos[e.id];
    const verified = e.video.url && e.video.verifie
      ? `<a class="btn-link" href="${esc(e.video.url)}" target="_blank" rel="noopener">▶ ${L('Vidéo (passage précis)', 'Video (exact moment)')}</a>` : '';
    const mine = perso
      ? `<a class="btn-link" href="${esc(perso)}" target="_blank" rel="noopener">▶ ${L('Mon lien horodaté', 'My timestamped link')}</a> <button type="button" class="link-btn tiny" data-video-del="${e.id}">${L('retirer', 'remove')}</button>`
      : `<button type="button" class="link-btn" data-video-add="${e.id}">+ ${L('Ajouter mon lien horodaté', 'Add my timestamped link')}</button>`;
    return `${verified}${curatedVideosHtml(e)}<button type="button" class="small-btn" data-videos="${e.id}">🎬 ${L(`Vidéos (${Object.keys(LANGS).length} langues)`, `Videos (${Object.keys(LANGS).length} languages)`)}</button><div>${mine}</div>`;
  }

  // ---------- Vue Anti-trash ----------

  trashHtml(list) {
    const reps = this.data.repertoires;
    const punitions = list.filter((e) => e.punition || e.aPunition);
    const loufoques = list.filter((e) => !e.punition && !e.aPunition && e.badge === 'loufoque');
    const pieges = list.filter((e) => e.piege || e.aPiege);
    const lockedCard = (e) => `<article class="card trash-card locked-card">
        <div class="trash-top"><span class="badge">${esc(reps[e.rep].titre)}</span> <span class="badge eco">${esc(e.eco)}</span> <span class="lock-badge">🔒 Pro</span></div>
        <h3>${esc(e.nom)}</h3>
        ${this.teaser(e)}
        <button type="button" class="primary small-btn" data-unlock="${L(`La réfutation « ${esc(e.nom)} »`, `The refutation “${esc(e.nom)}”`)}">${L('Débloquer avec Pro', 'Unlock with Pro')}</button>
      </article>`;
    const card = (e, kind) => {
      if (!canOpenFiche(e.id) || !e[kind]) return lockedCard(e);
      const c = e[kind];
      const v = e.verification?.[kind];
      const color = reps[e.rep].couleur;
      const fin = v ? (v.final.mated ? (v.final.mated === color ? L('mat contre nous', 'mate against us') : L('mat', 'mate')) : formatScore({ type: v.final.type, value: v.final.value })) : null;
      const err = c.san[c.marked];
      const no = `${Math.floor(c.marked / 2) + 1}${c.marked % 2 ? '…' : '.'}`;
      return `<article class="card trash-card ${kind}">
        <div class="trash-top"><span class="badge">${esc(reps[e.rep].titre)}</span> <span class="badge eco">${esc(e.eco)}</span> ${v?.ok ? `<span class="badge ok">✔ Stockfish${L(' :', ':')} ${esc(fin)}</span>` : ''}</div>
        <h3>${esc(e.nom)}</h3>
        <p class="trash-move">${kind === 'punition' ? L('Coup adverse', 'Opponent’s move') : L('Ton erreur à éviter', 'Your mistake to avoid')}${L(' :', ':')} <mark>${esc(no)} ${esc(sanFr(err))} ?</mark></p>
        <p class="small"><strong>${kind === 'punition' ? L('Réfutation immédiate', 'Immediate refutation') : L('Sanction', 'Penalty')}${L(' :', ':')}</strong> <span class="line">${markedLineHtml(c.san, -1, c.marked + 1) || '—'}</span></p>
        <p class="small">${esc(c.texte)}</p>
        <div class="actions"><button type="button" class="primary small-btn" data-test-claim="${e.id}:${kind}">▶ ${L('Tester', 'Test')}</button>
          <button type="button" class="link-btn" data-goto="${e.id}">${L('Voir la leçon', 'View the line')}</button></div>
      </article>`;
    };
    const plain = (e) => (!canOpenFiche(e.id) ? lockedCard(e) : `<article class="card trash-card">
        <div class="trash-top"><span class="badge">${esc(reps[e.rep].titre)}</span> <span class="badge eco">${esc(e.eco)}</span></div>
        <h3>${esc(e.nom)}</h3><p class="small line">${esc(sanLine(e.san))}</p><p class="small">${esc(e.plan)}</p>
        <div class="actions"><button type="button" class="primary small-btn" data-test="${e.id}">▶ ${L('Tester', 'Test')}</button><button type="button" class="link-btn" data-goto="${e.id}">${L('Voir la leçon', 'View the line')}</button></div>
      </article>`);
    // Rangé comme les ouvertures (demande de l'utilisateur) : dans chaque partie, un groupe repliable par ouverture
    // (le tout premier ouvert) ; les fiches réservées à Pro dans un volet replié en fin de groupe.
    const ordre = [...new Set([...(this.data.choisis || []), ...list.map((e) => e.rep)])];
    let premier = true;
    const groupes = (items, rendu) => {
      const html = ordre.map((rep) => {
        const g = items.filter((e) => e.rep === rep);
        if (!g.length) return '';
        const libres = g.filter((e) => canOpenFiche(e.id));
        const pro = g.filter((e) => !canOpenFiche(e.id));
        const open = premier && libres.length; if (open) premier = false;
        return `<details class="trash-groupe" data-trash-groupe="${esc(rep)}" ${open ? 'open' : ''}><summary><strong>${esc(reps[rep]?.titre || rep)}</strong> <span class="small muted">${L(`${g.length} ${pl(g.length, 'variante', 'variantes')}`, `${g.length} ${pl(g.length, 'line', 'lines')}`)}</span></summary>
          ${libres.length ? `<div class="trash-grid">${libres.map(rendu).join('')}</div>` : ''}
          ${pro.length ? `<details class="cours-pro"><summary>${L(`🔒 ${pro.length} ${pl(pro.length, 'autre', 'autres')} avec Pro`, `🔒 ${pro.length} more with Pro`)}</summary><div class="trash-grid">${pro.map(rendu).join('')}</div></details>` : ''}
        </details>`;
      }).join('');
      return html || `<p class="muted">${L('Aucun.', 'None.')}</p>`;
    };
    return `<section class="trash">
      <p class="small">${L('Coups bizarres fréquents en Blitz autour de 1000 Elo : sorties de Dame précoces, gambits douteux, poussées de pions hâtives, et tes propres réflexes perdants. Chaque réfutation est vérifiée par Stockfish.', 'Odd moves common in Blitz around 1000 Elo: early queen sorties, dubious gambits, hasty pawn pushes, and your own losing reflexes. Every refutation is checked by Stockfish.')}</p>
      <h2>${L('Coups adverses à punir', 'Opponent moves to punish')} (${punitions.length})</h2>${groupes(punitions, (e) => card(e, 'punition'))}
      ${loufoques.length ? `<h2>${L('Coups atypiques sans réfutation forcée', 'Unusual moves without a forced refutation')} (${loufoques.length})</h2><p class="muted small">${L('Le moteur les juge inférieurs mais sans punition tactique immédiate : jouer simplement le plan indiqué.', 'The engine rates them as inferior but with no immediate tactical punishment: simply play the plan given.')}</p>${groupes(loufoques, plain)}` : ''}
      <h2>${L('Pièges à ne pas commettre', 'Traps not to fall into')} (${pieges.length})</h2>${groupes(pieges, (e) => card(e, 'piege'))}
    </section>`;
  }

  // ---------- Données dynamiques ----------

  // Statistiques en direct : seulement pour la fiche affichée (le classement charge toute la liste à part).
  observe() {
    const ch = this.el.querySelector('[data-md] tr.choisie:not([data-locked])');
    const e = ch && this.data.entries.find((x) => x.id === ch.dataset.id);
    if (e) this.load(e);
  }

  load(e) {
    if (!canOpenFiche(e.id)) return; // fiche Pro verrouillée : aucune requête
    if (this.live.has(e.id)) return;
    const gen = this.generation;
    const hasToken = !!this.client.explorerMode();
    const st = { cloud: { status: 'loading' }, explorer: hasToken ? { status: 'loading' } : { status: 'notoken' }, masters: hasToken ? { status: 'loading' } : { status: 'notoken' } };
    this.live.set(e.id, st);
    this.updateRow(e);
    const isStale = () => gen !== this.generation || this.el.classList.contains('hidden');
    const done = (r) => { if (r?.stale) { this.live.delete(e.id); return false; } return gen === this.generation; };
    this.client.cloudEval(e.fenFinale, { isStale }).then((r) => {
      if (!done(r)) return;
      if (r.status === 'absent') st.cloud = { status: 'absent' };
      else {
        const u = r.pvs[0]?.moves[0];
        let san = null;
        try { san = new Chess(e.fenFinale).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san; } catch { /* coup invalide ignoré */ }
        st.cloud = san ? { status: 'ok', score: r.pvs[0].score, depth: r.depth, san } : { status: 'error', error: L('Réponse Cloud Eval invalide', 'Invalid Cloud Eval response') };
      }
      this.updateRow(e);
    }).catch((err) => { if (gen === this.generation) { st.cloud = { status: 'error', error: err.message }; this.updateRow(e); } });
    if (!hasToken) return;
    const f = this.getFilter();
    this.client.explorer({ fen: START_FEN, play: e.uci, ratings: f.ratings, speeds: f.speeds, moves: 1, isStale }).then((r) => {
      if (!done(r)) return;
      st.explorer = { status: 'ok', stats: r.stats };
      this.updateRow(e);
    }).catch((err) => { if (gen === this.generation) { st.explorer = { status: 'error', error: err.message }; this.updateRow(e); } });
    this.client.explorer({ fen: START_FEN, play: e.uci, db: 'masters', moves: 1, isStale }).then((r) => {
      if (!done(r)) return;
      st.masters = { status: 'ok', stats: r.stats };
      this.updateRow(e);
    }).catch((err) => { if (gen === this.generation) { st.masters = { status: 'error', error: err.message }; this.updateRow(e); } });
  }

  updateRow(e) {
    const tr = this.el.querySelector(`tr[data-id="${e.id}"]`);
    if (!tr) return;
    const live = this.live.get(e.id) || {};
    // Ligne verrouillée (formule gratuite) : pas de cellules à mettre à jour.
    const ev = tr.querySelector('[data-label=\"Évaluation\"]');
    const st = tr.querySelector('[data-label=\"Statistiques\"]');
    if (ev) ev.innerHTML = this.evalCell(e, live);
    if (st) st.innerHTML = this.statsCell(live, e);
    if (this.sort && this.sort !== 'eval') {
      clearTimeout(this.sortTimer);
      this.sortTimer = setTimeout(() => {
        const list = this.entries();
        const box = this.el.querySelector('[data-ranking]');
        if (box) box.innerHTML = this.rankingHtml(list);
        const order = [...this.el.querySelectorAll('.rep-table tbody tr[data-id]')].map((r) => r.dataset.id).join();
        if (!this.sortPending(list) && order !== list.map((x) => x.id).join()) this.renderResults();
      }, 200);
    }
  }

  // ---------- Arbre dynamique ----------

  treeHtml() {
    const src = this.treeSource;
    const toggle = `<div class="seg"><button type="button" data-tree-src="niveau" aria-selected="${src === 'niveau'}">${L('Mon niveau', 'My level')}</button><button type="button" data-tree-src="maitres" aria-selected="${src === 'maitres'}">${L('Maîtres', 'Masters')}</button><button type="button" data-tree-src="elite" aria-selected="${src === 'elite'}">${L('Élite blitz/rapide', 'Elite blitz/rapid')}</button></div>`;
    const titre = `<h2>${L('Arbre des coups joués', 'Tree of played moves')}</h2>`;
    if (!this.tree) {
      return `${titre}${toggle}<p class="muted small">${L('Touche « Arbre des coups joués » sur une leçon, ou', 'Tap “Tree of played moves” on a line, or')} <button type="button" class="link-btn" data-tree-root>${L('pars de la racine du répertoire', 'start from the root of the repertoire')}</button>${L(', pour explorer tous les coups réellement joués — à ton niveau (coups loufoques compris), chez les maîtres ou chez les meilleurs joueurs blitz/rapide en ligne.', ', to explore every move actually played — at your level (odd moves included), among masters or among the best online blitz/rapid players.')}</p>`;
    }
    const t = this.tree;
    const c = new Chess();
    const moves = t.path.map((u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
    const crumbs = moves.map((m, i) => `<button type="button" class="link-btn" data-crumb="${i + 1}">${esc((i % 2 === 0 ? `${i / 2 + 1}. ` : '') + sanFr(m.san))}</button>`).join(' ');
    const turn = c.turn();
    let body = '';
    const n = t.node;
    if (!n || n.status === 'loading') body = `<p class="state"><span class="spinner"></span> ${L('Chargement…', 'Loading…')}</p>`;
    else if (n.status === 'notoken') body = `<p>${boutonLichess()}</p>`;
    else if (n.status === 'unavailable') body = `<p class="muted">${L(`Jeu de données Élite non publié sur ce site (${esc(n.error)}).`, `Elite dataset not published on this site (${esc(n.error)}).`)}</p>`;
    else if (n.status === 'nocamp') body = `<p class="muted elite-absent">${esc(NOCAMP_TEXT)}</p>`;
    else if (n.status === 'absent') body = `<p class="muted elite-absent">${esc(absentText(n.meta, n.camp))}</p>`;
    else if (n.status === 'error') body = `<p class="errbox">${esc(n.error)}</p>`;
    else {
      const known = this.knownChildren(t.path);
      const rows = n.moves.map((m) => {
        const s = m.stats;
        const tag = known.get(m.uci);
        return `<tr>
          <td><button type="button" class="link-btn" data-child="${m.uci}">${esc(sanFr(m.san))}</button>${tag ? ` <span class="badge tiny" title="${esc(tag)}">${L('leçon', 'line')}</span>` : ''}</td>
          <td class="num">${s.total.toLocaleString(LOC())}</td>
          <td>${bar(s)}<span class="tiny">${p1(s.white)} / ${p1(s.draws)} / ${p1(s.black)}</span></td>
          <td class="num">${p1(m.win)}</td>
        </tr>`;
      }).join('');
      const res = (g) => (g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : '½-½');
      let games = src === 'maitres' && n.games?.length
        ? `<details class="master-games" open><summary>${L('Parties de référence de maîtres', 'Masters’ reference games')} (${n.games.length})</summary><ul>${n.games.map((g) => `<li><button type="button" class="link-btn" data-master="${esc(g.id)}">${esc(g.white.name)} (${g.white.rating}) – ${esc(g.black.name)} (${g.black.rating})</button> <span class="muted small">${res(g)}, ${esc(String(g.year))}</span></li>`).join('')}</ul></details>` : '';
      if (src === 'elite' && n.games?.length) {
        games = `<details class="master-games elite-games" open><summary>${L('Parties exemples du top', 'Example games from the top')} (${n.games.length})</summary><ul>${n.games.map((g, i) => `<li><button type="button" class="link-btn" data-elite-game="${i}">${esc(g.label)}</button> <span class="muted small">${esc(g.r.replace('1/2-1/2', '½-½'))}, ${esc(String(g.y))} · ${esc(g.platform)} ${esc(SPEED_LABELS[g.s] || g.s)}</span> <a class="tiny" href="${esc(g.url)}" target="_blank" rel="noopener" title="${L(`Voir la partie sur ${esc(g.platform)}`, `View the game on ${esc(g.platform)}`)}">↗</a></li>`).join('')}</ul></details>`;
      }
      const who = { niveau: L('à ton niveau', 'at your level'), maitres: L('de maîtres', 'by masters'), elite: L(`du top blitz/rapide (${esc(splitText(n.split))})`, `from the blitz/rapid top (${esc(splitText(n.split))})`) }[src];
      body = `${n.opening ? `<p class="small"><span class="badge eco">${esc(n.opening.eco)}</span> ${esc(n.opening.name)}</p>` : ''}
        <p class="muted small">${L(`${n.total.toLocaleString(LOC())} parties ${who} · trait aux ${turn === 'w' ? 'Blancs' : 'Noirs'}`, `${n.total.toLocaleString('en-US')} games ${who} · ${camp(turn)} to move`)}</p>
        ${src === 'elite' ? `<p class="muted tiny">${L('Fréquences observées chez les meilleurs joueurs en ligne, pas une évaluation moteur.', 'Observed frequencies among the best online players, not an engine evaluation.')} ${esc(eliteSummary(n.meta))}</p>` : ''}
        <table class="tree-table"><thead><tr><th>${L('Coup', 'Move')}</th><th>${L('Parties', 'Games')}</th><th>${L('Blancs / nulles / Noirs', 'White / draws / Black')}</th><th>${L(`% victoire ${turn === 'w' ? 'Blancs' : 'Noirs'}`, `${camp(turn)} win %`)}</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="4" class="muted">${L(`Aucun coup joué ici ${{ niveau: 'avec ce filtre', maitres: 'par les maîtres', elite: 'dans le jeu Élite' }[src]}.`, `No move played here ${{ niveau: 'with this filter', maitres: 'by masters', elite: 'in the Elite dataset' }[src]}.`)}</td></tr>`}</tbody></table>${games}`;
    }
    return `${titre}${toggle}
      <p class="crumbs"><button type="button" class="link-btn" data-crumb="0">${L('Départ', 'Start')}</button> ${crumbs}</p>
      ${body}
      <p class="muted small">${L('« leçon » : coup couvert par une leçon du répertoire. Coups validés par chess.js avant affichage.', '“line”: move covered by a repertoire line. Moves validated by chess.js before display.')}</p>`;
  }

  knownChildren(path) {
    const out = new Map();
    const lines = [];
    for (const e of this.data.entries) {
      lines.push([e.uci, e.nom]);
      if (e.punition) lines.push([e.punition.uci, `${e.nom} (${L('punition', 'punishment')})`]);
      if (e.piege) lines.push([e.piege.uci, `${e.nom} (${L('piège', 'trap')})`]);
    }
    for (const [uci, nom] of lines) {
      if (uci.length > path.length && path.every((u, i) => uci[i] === u) && !out.has(uci[path.length])) out.set(uci[path.length], nom);
    }
    return out;
  }

  openTree(path, rep = this.tree?.rep) {
    const pl = this.el.querySelector('[data-plus-loin]');
    if (pl && !pl.open) { pl.open = true; this.plusLoin = true; }
    const gen = this.generation;
    const src = this.treeSource;
    this.tree = { path, rep, source: src, node: { status: 'loading' } };
    this.renderTree();
    if (src === 'elite') {
      // Lecture locale du fichier Élite (rechargé à la fin du chargement s'il est en cours).
      const el = this.elite;
      if (el.status === 'loading') return;
      if (el.status !== 'ok') this.tree.node = el;
      else {
        const c = new Chess();
        path.forEach((u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
        const x = lookupElite(el.data, c.fen(), { camp: !!loadSettings().eliteCamp, side: REPERTOIRES[this.tree.rep]?.couleur || 'w' });
        this.tree.node = { ...x, meta: el.data.meta };
      }
      this.renderTree();
      return;
    }
    if (!this.client.explorerMode()) {
      this.tree.node = { status: 'notoken' };
      this.renderTree();
      return;
    }
    const f = this.getFilter();
    const isStale = () => this.tree?.path !== path || gen !== this.generation || this.treeSource !== src;
    const q = src === 'maitres'
      ? { db: 'masters', topGames: 8 }
      : { ratings: f.ratings, speeds: f.speeds };
    this.client.explorer({ fen: START_FEN, play: path, moves: 30, isStale, ...q }).then((r) => {
      if (r.stale || isStale()) return;
      const c = new Chess();
      path.forEach((u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
      const fen = c.fen();
      const legal = (u) => { try { new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return true; } catch { return false; } };
      this.tree.node = { status: 'ok', moves: enrichMoves(r.moves.filter((m) => legal(m.uci)), c.turn()), total: r.stats.total, opening: r.opening, games: r.topGames || [] };
      this.renderTree();
    }).catch((err) => {
      if (isStale()) return;
      this.tree.node = { status: 'error', error: err.message };
      this.renderTree();
    });
  }

  // ---------- Nouvelles parties du top (jeu Élite) ----------

  liveHtml() {
    const el = this.elite;
    const head = `<h2>🔴 ${L('Nouvelles parties du top', 'New games from the top')}</h2>`;
    if (el.status === 'loading') return `${head}<p class="state small"><span class="spinner"></span> ${L('Chargement…', 'Loading…')}</p>`;
    if (el.status !== 'ok') return `${head}<p class="muted small">${L('Jeu de données Élite non publié sur ce site.', 'Elite dataset not published on this site.')}</p>`;
    // Parties du top limitées aux ouvertures choisies dont les données Élite sont collectées.
    const suivis = this.data.choisis.filter((id) => REPERTOIRES[id]?.elite);
    if (!suivis.length) return `${head}<p class="muted small">${L(`Données Élite pas encore collectées pour tes ouvertures (${esc(this.data.choisis.map((id) => REPERTOIRES[id].titre).join(', '))}).`, `Elite data not yet collected for your openings (${esc(this.data.choisis.map((id) => REPERTOIRES[id].titre).join(', '))}).`)}</p>`;
    const list = recentInfo(el.data).filter((g) => suivis.includes(g.rep));
    this.liveList = list; // le numéro des boutons renvoie à CETTE liste filtrée
    const rows = list.map((g, i) => `<li>
        <span class="tiny live-when" title="${esc(new Date(g.t).toLocaleString(LOC()))}">${esc(ago(g.t))}</span>
        <button type="button" class="link-btn" data-live-game="${i}">${esc(g.label)}</button>
        <span class="muted small">${esc(g.r.replace('1/2-1/2', '½-½'))} · ${esc(g.platform)} ${esc(SPEED_LABELS[g.s] || g.s)}${g.opening ? ` · ${esc(g.opening)}` : ''}</span>
        <a class="tiny" href="${esc(g.url)}" target="_blank" rel="noopener" title="${L(`Voir la partie sur ${esc(g.platform)}`, `View the game on ${esc(g.platform)}`)}">↗</a></li>`).join('');
    return `${head}
      <p class="muted tiny">${esc(eliteSummary(el.data.meta))} ${L(`Dernières parties des 50 meilleurs joueurs blitz/rapide de Lichess et Chess.com qui atteignent ton répertoire (${esc(suivis.map((id) => REPERTOIRES[id].titre).join(' ou '))}, quel que soit l’ordre des coups) ; une partie apparaît au passage suivant sa fin (≈ toutes les 30 min, parfois plus tard).`, `Latest games of the 50 best blitz/rapid players on Lichess and Chess.com that reach your repertoire (${esc(suivis.map((id) => REPERTOIRES[id].titre).join(' or '))}, whatever the move order); a game appears on the next run after it ends (≈ every 30 min, sometimes later).`)}</p>
      ${rows ? `<ul class="live-list">${rows}</ul>` : `<p class="muted small">${L('Aucune partie récente dans le jeu de données.', 'No recent game in the dataset.')}</p>`}
      <p class="muted tiny">${L('Toucher une partie l’ouvre sur l’échiquier (ta partie actuelle est sauvegardée).', 'Tapping a game opens it on the board (your current game is saved).')}</p>`;
  }

  renderLive() {
    const el = this.el.querySelector('#rep-live');
    if (!el) return;
    el.innerHTML = this.liveHtml();
    this.bindLive(el);
  }

  bindLive(el) {
    el.querySelectorAll('[data-live-game]').forEach((b) => b.addEventListener('click', () => {
      const g = (this.liveList || [])[Number(b.dataset.liveGame)];
      if (g) this.openGame?.(g.san, g.color, L(`la partie ${g.label}`, `the game ${g.label}`), eliteHeaders(g));
    }));
  }

  renderTree() {
    const el = this.el.querySelector('#rep-tree');
    if (!el) return;
    el.innerHTML = this.treeHtml();
    this.bindTree(el);
  }

  // ---------- Vidéos ----------

  async openVideos(id, lang = this.videoLang) {
    const e = this.data.entries.find((x) => x.id === id);
    const dlg = this.el.querySelector('[data-video-dlg]');
    this.videoLang = lang;
    const head = `<div class="vd-head"><h2>${L('Vidéos :', 'Videos:')} ${esc(e.nom)}</h2><button type="button" class="icon-btn" data-vclose aria-label="${L('Fermer', 'Close')}">✕</button></div>
      ${e.video?.liens?.length ? `<h3 class="small">${L('Sélection vérifiée', 'Verified selection')}</h3>${curatedVideosHtml(e, 'vd-curated vd-curated-dlg')}<h3 class="small">${L('Recherche par langue', 'Search by language')}</h3>` : ''}
      <div class="chips">${Object.entries(LANGS).map(([k, l]) => `<button type="button" class="chip" data-vlang="${k}" aria-pressed="${k === lang}">${esc(l.label)}</button>`).join('')}</div>`;
    const render = (body) => {
      dlg.innerHTML = `${head}${body}<p class="muted tiny">${L('L’application trouve et classe les vidéos ; elle ne les regarde pas. Pour garder un passage précis, utilise « ⏱ Garder ce passage ».', 'The app finds and sorts videos; it does not watch them. To keep an exact moment, use “⏱ Keep this moment”.')}</p>`;
      dlg.querySelector('[data-vclose]').onclick = () => dlg.close();
      dlg.querySelectorAll('[data-vlang]').forEach((b) => { b.onclick = () => this.openVideos(id, b.dataset.vlang); });
      dlg.querySelectorAll('[data-vkeep]').forEach((b) => { b.onclick = () => this.keepVideo(id, `https://www.youtube.com/watch?v=${b.dataset.vkeep}`); });
    };
    if (!dlg.open) dlg.showModal();
    if (!this.youtube?.hasKey()) {
      render(`<p class="small">${L('Sans clé API YouTube, l’application ouvre une recherche YouTube dans la langue choisie :', 'Without a YouTube API key, the app opens a YouTube search in the chosen language:')}</p>
        <p><a class="primary-link" href="${esc(searchLink(e, lang))}" target="_blank" rel="noopener">▶ ${L(`Rechercher « ${esc(e.nom)} » en ${esc(LANGS[lang].label)}`, `Search “${esc(e.nom)}” in ${esc(LANGS[lang].label)}`)}</a></p>
        <p class="muted small">${L('Avec une clé gratuite (⚙ Réglages → Clé API YouTube), la liste des vidéos s’affiche ici avec chaîne, durée et vues.', 'With a free key (⚙ Settings → YouTube API key), the list of videos is shown here with channel, length and views.')}</p>`);
      return;
    }
    render(`<p class="state"><span class="spinner"></span> ${L('Recherche des vidéos…', 'Searching videos…')}</p>`);
    try {
      const items = await this.youtube.search(e, lang);
      if (this.videoLang !== lang || !dlg.open) return;
      render(items.length ? `<ul class="vd-list">${items.map((it) => `<li>
          <a href="https://www.youtube.com/watch?v=${esc(it.id)}" target="_blank" rel="noopener" class="vd-thumb">${it.thumb ? `<img src="${esc(it.thumb)}" alt="" loading="lazy">` : ''}</a>
          <div><a href="https://www.youtube.com/watch?v=${esc(it.id)}" target="_blank" rel="noopener" class="vd-title">${esc(decodeEntities(it.title))}</a>
          <div class="muted tiny">${esc(decodeEntities(it.channel))}${it.duration ? ` · ${esc(it.duration)}` : ''}${it.views ? ` · ${it.views.toLocaleString(LOC())} ${L('vues', 'views')}` : ''}${it.published ? ` · ${esc(it.published)}` : ''}</div>
          <button type="button" class="link-btn tiny" data-vkeep="${esc(it.id)}">⏱ ${L('Garder ce passage', 'Keep this moment')}</button></div></li>`).join('')}</ul>`
        : `<p class="muted">${L(`Aucune vidéo trouvée en ${esc(LANGS[lang].label)}.`, `No video found in ${esc(LANGS[lang].label)}.`)} <a href="${esc(searchLink(e, lang))}" target="_blank" rel="noopener">${L('Recherche YouTube', 'YouTube search')}</a></p>`);
    } catch (err) {
      // Clé personnelle refusée ou quota épuisé : pas un message rouge technique, la recherche YouTube directe
      // reste proposée et la raison est dite simplement.
      render(`<p><a class="primary-link" href="${esc(searchLink(e, lang))}" target="_blank" rel="noopener">▶ ${L(`Rechercher « ${esc(e.nom)} » sur YouTube`, `Search “${esc(e.nom)}” on YouTube`)}</a></p>
        <p class="muted small" data-yt-erreur>${L('La liste des vidéos ne peut pas s’afficher ici pour l’instant', 'The list of videos can’t be shown here right now')} (${esc(err.message)}). ${L('La sélection vérifiée et la recherche YouTube marchent quand même.', 'The verified selection and the YouTube search still work.')}</p>`);
    }
  }

  keepVideo(id, url) {
    const time = window.prompt(L('Moment précis à garder (mm:ss, hh:mm:ss ou secondes ; vide = début) :', 'Exact moment to keep (mm:ss, hh:mm:ss or seconds; empty = start):'), '');
    if (time === null) return;
    const link = buildVideoLink(url, time);
    if (!link) { window.alert(L('Horodatage non reconnu.', 'Timestamp not recognised.')); return; }
    this.videos[id] = link;
    saveVideos(this.videos);
    this.el.querySelector('[data-video-dlg]').close();
    this.render();
  }

  addVideo(id) {
    const url = window.prompt(L('Adresse de la vidéo YouTube (youtube.com/watch?v=… ou youtu.be/…) :', 'YouTube video address (youtube.com/watch?v=… or youtu.be/…):'));
    if (!url) return;
    const time = window.prompt(L('Moment précis (mm:ss, hh:mm:ss ou secondes ; laisser vide pour le début) :', 'Exact moment (mm:ss, hh:mm:ss or seconds; leave empty for the start):'), '');
    const link = buildVideoLink(url, time);
    if (!link) { window.alert(L('Adresse ou horodatage non reconnu.', 'Address or timestamp not recognised.')); return; }
    this.videos[id] = link;
    saveVideos(this.videos);
    this.render();
  }

  // ---------- Export ----------

  exportPgn(which) {
    const d = this.data;
    const pgn = repertoireToPgn(d.entries, d.repertoires, which === 'all' ? null : which);
    const name = { gd: 'repertoire-gambit-dame', ck: 'repertoire-caro-kann', all: 'repertoire-complet' }[which] || `repertoire-${which}`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([pgn], { type: 'application/x-chess-pgn' }));
    a.download = `${name}.pgn`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    navigator.clipboard?.writeText(pgn).catch(() => {});
    this.lastExport = pgn;
  }

  // ---------- Événements ----------

  test(id, kind = null) {
    const e = this.data.entries.find((x) => x.id === id);
    const color = this.data.repertoires[e.rep].couleur;
    const san = kind ? e[kind].san : e.san;
    const label = kind ? `${e.nom} (${kind === 'punition' ? L('punition', 'punishment') : L('piège', 'trap')})` : e.nom;
    this.openSan(san, color, label);
  }

  bind() {
    this.el.querySelector('[data-rep-liste-retour]')?.addEventListener('click', () => this.allerListe());
    this.el.querySelector('[data-rep-plus]')?.addEventListener('toggle', (ev) => { this.plusOuvert = ev.target.open; });
    this.el.querySelectorAll('[data-badge-chip]').forEach((b) => b.addEventListener('click', () => { this.badge = b.dataset.badgeChip; this.render(); }));
    this.el.querySelector('[data-sort]')?.addEventListener('change', (ev) => { this.sort = ev.target.value; this.render(); });
    this.el.querySelector('[data-ranking]').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-goto]');
      if (!b) return;
      this.choisir(b.dataset.goto); this.el.querySelector(`tr[data-id="${b.dataset.goto}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    this.el.querySelectorAll('[data-export]').forEach((b) => b.addEventListener('click', () => this.exportPgn(b.dataset.export)));
    const q = this.el.querySelector('[data-q]');
    // Index des joueurs chargé à la demande (première saisie) : suggestions et parties par nom.
    const wantPlayers = () => {
      if (this.joueurs) return;
      this.joueurs = { status: 'loading' };
      loadJoueurs().then((r) => {
        this.joueurs = r;
        const dl = this.el.querySelector('#rep-joueurs');
        if (dl) dl.innerHTML = datalistHtml(r, this.query);
        const sec = this.el.querySelector('#rep-players');
        if (sec) {
          sec.innerHTML = playersSectionHtml(r, this.query, this.entries().length);
          bindPlayers(sec, r, this.openGame);
        }
      });
    };
    q.addEventListener('focus', wantPlayers);
    if (this.query) wantPlayers();
    bindPlayers(this.el.querySelector('#rep-players'), this.joueurs, this.openGame);
    q.addEventListener('input', () => {
      clearTimeout(this.qTimer);
      this.qTimer = setTimeout(() => {
        this.query = q.value;
        this.renderResults();
      }, 300);
    });
    // Délégation sur le conteneur des résultats : reste valable après renderResults().
    this.el.querySelector('[data-results]').addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      const entry = (id) => this.data.entries.find((x) => x.id === id);
      if (b.dataset.onglet) { this.changerOnglet(b.dataset.onglet); return; }
      if (b.dataset.leconOuvrir) { demanderEntrainement({ type: 'fiche', id: b.dataset.leconOuvrir }); return; }
      if (b.dataset.leconPro !== undefined) { openPaywall(b.dataset.leconPro ? { fiche: b.dataset.leconPro } : {}); return; }
      if (b.dataset.piegeFiche) { this.onglet = 'variantes'; ecrireOnglet('variantes'); this.ouvrirFiche(b.dataset.piegeFiche); return; }
      if (b.dataset.badgeFilter) {
        this.badge = b.dataset.badgeFilter;
        this.render();
        this.el.querySelector('.rep-head').scrollIntoView({ block: 'start' });
        return;
      }
      if (b.dataset.test) this.test(b.dataset.test);
      if (b.dataset.testClaim) { const [id, kind] = b.dataset.testClaim.split(':'); this.test(id, kind); }
      if (b.dataset.partager) {
        const [id, genre] = b.dataset.partager.split(':');
        const url = lienDuDefi(id, genre);
        const e = entry(id);
        partager({ titre: 'BlitzRefute', texte: texteDuDefi(REPERTOIRES[e?.rep]?.titre || ''), url })
          .then((etat) => afficherResultat(this.el.querySelector(`[data-partage-msg="${b.dataset.partager}"]`), etat, url));
      }
      if (b.dataset.goto) {
        // « Voir la fiche » (Anti-trash) : la fiche s'ouvre dans la vue de son ouverture (groupe ouvert) et
        // « ‹ Retour à l'anti-trash » y ramène.
        const e = entry(b.dataset.goto);
        this.retourTrash = this.view === 'trash';
        this.view = e.rep; this.badge = ''; this.query = '';
        this.onglet = 'variantes';
        this.ouverts().add(canOpenFiche(e.id) ? e.famille : '__pro');
        this.render();
        this.choisir(e.id);
        this.el.querySelector(`tr[data-id="${CSS.escape(e.id)}"]`)?.scrollIntoView({ block: 'center' });
      }
      if (b.dataset.tree) {
        this.openTree(entry(b.dataset.tree).uci, entry(b.dataset.tree).rep);
        this.el.querySelector('#rep-tree').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (b.dataset.videos) this.openVideos(b.dataset.videos);
      if (b.dataset.videoAdd) this.addVideo(b.dataset.videoAdd);
      if (b.dataset.videoDel) {
        delete this.videos[b.dataset.videoDel];
        saveVideos(this.videos);
        this.render();
      }
    });
    this.bindTree(this.el.querySelector('#rep-tree'));
    this.bindLive(this.el.querySelector('#rep-live'));
  }

  // Règle de couleur changée dans ⚙ Réglages : lignes Élite et arbre relus (fichier déjà chargé).
  refreshElite() {
    this.render();
    if (this.tree && this.treeSource === 'elite') this.openTree(this.tree.path);
  }

  bindTree(el) {
    const root = () => racineUci(this.repVue());
    el.querySelector('[data-tree-root]')?.addEventListener('click', () => this.openTree(root()));
    el.querySelectorAll('[data-tree-src]').forEach((b) => b.addEventListener('click', () => {
      this.treeSource = b.dataset.treeSrc;
      if (this.tree) this.openTree(this.tree.path); else this.renderTree();
    }));
    el.querySelectorAll('[data-child]').forEach((b) => b.addEventListener('click', () => this.openTree([...this.tree.path, b.dataset.child])));
    el.querySelectorAll('[data-crumb]').forEach((b) => b.addEventListener('click', () => this.openTree(this.tree.path.slice(0, Number(b.dataset.crumb)))));
    el.querySelectorAll('[data-master]').forEach((b) => b.addEventListener('click', () => {
      const color = couleurDe(this.repVue());
      this.openMaster(b.dataset.master, color);
    }));
    el.querySelectorAll('[data-elite-game]').forEach((b) => b.addEventListener('click', () => {
      const g = this.tree?.node?.games?.[Number(b.dataset.eliteGame)];
      if (g) this.openGame?.(g.san, couleurDe(this.repVue()), L(`la partie ${g.label}`, `the game ${g.label}`), eliteHeaders(g));
    }));
  }
}
