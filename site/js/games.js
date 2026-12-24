// Page « Mes parties » : import des dernières parties (Lichess, Chess.com), repérage de la
// sortie du répertoire, analyse Stockfish coup par coup et bilan de chaque partie.
import { lire as lirePrefs, politique as politiquePrefs } from './prefs-core.js';
import { Chess } from '../vendor/chess.js';
import { localiserData } from './donnees-langue.js';
import { Board } from './board.js';
import { loadProgress, saveProgress, recordSortie, recordPartie, recordMoment, vraiesErreurs } from './progress.js';
import { demanderEntrainement } from './demande-entrainement.js';
import { isPro, openPaywall } from './pro.js';
import { loadPgnTolerant } from './game.js';
import { chargerOuvertures, resumeOuverture, resumeOuvertureHtml, ouverturesPretes } from './ouverture.js';
import { notesRevue, compteMesCoups, prochaineFaute, estFaute } from './revue-core.js';
import { loadElite } from './elite.js';
import { choisis, REPERTOIRES } from './mon-repertoire.js';
import { sanFr, formatScore } from './analysis.js';
import {
  parseLichessGame, parseChessComGame, repertoireDeviation, localGame, analyseGame, bilan, whiteCp, moveNo, rapport, keyPlies,
  positionARevoir, alertePgn, ficheJouee, analyseTemps, tempsParCoup, bilanTempsParties, horlogesPgn, lireCadence, phaseTxt, outcomeTxt,
  momentsCles, positionMoment, evalTxt, avantageTxt, avantage,
} from './games-core.js';
import { langue, pl } from './i18n.js';
import { connecter as connecterLichess, deconnecter as deconnecterLichess } from './lichess-auth.js';
import { chargerClassements, noterClassements, KEY as KEY_CLASSEMENTS } from './progression-core.js';
import { jour, charger as chargerRoutine, enregistrer as enregistrerRoutine, noter as noterRoutine } from './routine-core.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fr = (san) => esc(sanFr(san));
const L = (fr, en) => (langue() === 'en' ? en : fr);
// Nombre décimal produit par le code : virgule en français, point en anglais.
const dec = (x) => (langue() === 'en' ? x : x.replace('.', ','));
// Nom affiché du site d'origine (les valeurs françaises restent les valeurs internes).
const siteTxt = (site) => L(site, { 'PGN collé': 'Pasted PGN', 'Échiquier': 'Board' }[site] || site);
import { resumePartie, pointsFaibles, besoinsDe } from './faiblesses-core.js';
import { normaliserProfil, PROFIL_HISTORIQUE, BESOINS } from './routine-core.js';
import { chargerRepertoire } from './repertoire-data.js';
import { bilanTheorie, ligneTxt, trouValide, piegesDansPartie } from './preuve-core.js';
import { boutonAjoutHtml, brancherAjouts } from './ajouts.js';
import { svgIcone } from './icones.js';
import { lire as lireErreurs, ecrire as ecrireErreurs, noterPartie } from './erreurs-core.js';
const PREFS = 'coach-echecs:mes-parties';
const CACHE = 'coach-echecs:analyses-v1';
// Parties collées (PGN) : gardées sur l'appareil (les parties Lichess / Chess.com se rechargent avec le pseudo).
const COLLEES = 'coach-echecs:parties-collees-v1';
const COLLEES_MAX = 50;
function chargerColles() { try { const l = JSON.parse(localStorage.getItem(COLLEES) || '[]'); return Array.isArray(l) ? l.filter((g) => g?.id && Array.isArray(g.san)) : []; } catch { return []; } }
// Titres des ouvertures choisies pour une couleur (message « hors de tes ouvertures »).
const mesOuvertures = (color) => choisis().filter((r) => REPERTOIRES[r]?.couleur === color).map((r) => REPERTOIRES[r].titre);
const toObj = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

function load(k, d) { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...d }; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage plein */ } }

export class GamesPage {
  constructor({ el, engine, client, getToken, setToken = () => {}, authMessage = '', openGame, openLine = null }) {
    this.setToken = setToken;
    this.authMsg = authMessage; // résultat de « Se connecter avec Lichess », affiché dans le bandeau
    this.el = el;
    this.openLine = openLine; // (san, color, label) : ligne ouverte sur l'échiquier Moteur
    this.engine = engine;
    this.client = client;
    this.getToken = getToken;
    this.openGame = openGame;
    this.prefs = load(PREFS, { lichess: '', chesscom: '', max: 20, speed: 'blitz', precision: 300 });
    this.cache = load(CACHE, {}); // id → evals (analyses terminées)
    this.partial = {}; // id → evals partielles (analyse mise en pause)
    this.games = [];
    this.colles = chargerColles();
    this.status = {};
    this.data = null;
    this.selected = null;
    this.job = 0;
  }

  async show() {
    if (!this.data) {
      try { this.data = localiserData(await chargerRepertoire()); } catch { this.data = { entries: [] }; }
    }
    if (!this.collesVues) {
      this.collesVues = true;
      this.ajouterColles();
    }
    if (this.pendingLocal) {
      // Bilan demandé depuis la page Moteur : la partie passe en tête de liste et s'analyse.
      const g = this.pendingLocal;
      this.pendingLocal = null;
      this.suivre(g);
      this.games = [g, ...this.games.filter((x) => x.id !== g.id)];
      this.selected = g.id;
      this.render();
      this.el.querySelector('[data-analysis]')?.scrollIntoView({ block: 'start' });
      if (!this.cache[g.id]) this.analyse(g);
      return;
    }
    if (!this.rendered) this.render();
    // Chargement automatique à la première ouverture si des pseudos sont enregistrés, puis
    // analyse de la plus récente partie non encore analysée.
    if (!this.autoDone && (this.prefs.lichess || this.prefs.chesscom) && (!this.games.length || this.chargement)) {
      this.autoDone = true;
      if (this.chargement) await this.chargement; // chargement déjà lancé en arrière-plan
      if (!this.games.length) await this.importAll();
      const fresh = this.filtered().find((g) => !g.local && !this.cache[g.id]);
      if (fresh && this.visible() && !this.selected) this.analyse(fresh);
      return;
    }
    // Reprise automatique d'une analyse mise en pause quand on avait quitté la page.
    const paused = this.games.find((g) => g.id === this.selected && g.paused);
    if (paused) this.analyse(paused);
  }

  // Chargement en arrière-plan (au démarrage de l'appli et à la fin du questionnaire) : Mes parties est
  // déjà rempli quand on l'ouvre. Une seule fois par ouverture de l'appli.
  precharger(pseudos = {}) {
    this.prefs = { ...this.prefs, ...(pseudos.lichess ? { lichess: pseudos.lichess } : {}), ...(pseudos.chesscom ? { chesscom: pseudos.chesscom } : {}) };
    if (this.chargement || this.autoDone || this.games.length || !(this.prefs.lichess || this.prefs.chesscom)) return;
    this.chargement = (async () => {
      if (!this.data) {
        try { this.data = localiserData(await chargerRepertoire()); } catch { this.data = { entries: [] }; }
      }
      await this.importAll();
    })().catch(() => { /* erreur affichée dans Mes parties */ });
  }

  visible() { return !this.el.classList.contains('hidden'); }

  // Écart au répertoire + pièges de mes fiches arrivés dans la partie (« Ta théorie dans tes vraies parties »).
  suivre(g) {
    const entries = this.data?.entries || [];
    g.deviation = repertoireDeviation(g, entries, choisis());
    const couleurs = Object.fromEntries(Object.entries(this.data?.repertoires || {}).map(([id, r]) => [id, r.couleur]));
    g.pieges = piegesDansPartie(g, entries, { reps: choisis(), couleurs });
  }

  // Sorties de répertoire réelles → signalées dans la progression de l'Entraînement.
  noteSorties(games) {
    const p = loadProgress();
    for (const g of games) {
      const d = g.deviation;
      if (g.local) continue; // partie de l'échiquier Moteur : pas une vraie partie
      const pos = positionARevoir(g, d);
      // Variante jouée et résultat (bilan par variante dans Entraînement > Apprendre).
      const couleurs = Object.fromEntries(Object.entries(this.data?.repertoires || {}).map(([id, r]) => [id, r.couleur]));
      // Sortie de fiche : la variante est celle que la fiche attendait ; sinon la plus suivie.
      const fj = d?.who === 'moi' && d.fiche ? { ficheId: d.fiche.id, rep: d.rep } : ficheJouee(g, this.data?.entries || [], choisis(), couleurs);
      if (fj) {
        recordPartie(p, {
          gameId: g.id, ficheId: fj.ficheId, rep: fj.rep, outcome: g.outcome, date: g.date, sortie: d?.who === 'moi', punition: d?.who === 'adversaire-erreur' && !d.punished,
          san: g.san, color: g.color, opp: g.color === 'w' ? g.black : g.white, url: g.url, ecart: d?.who === 'moi' ? d.ply : (fj.ply ?? null),
        });
      }
      if (pos || (d?.who === 'moi' && d.fiche)) {
        recordSortie(p, { gameId: g.id, ficheId: d.who === 'moi' ? d.fiche?.id || null : d.err?.id || null, rep: d.rep, ply: d.ply, date: g.date, pos, opp: g.color === 'w' ? g.black : g.white, url: g.url });
      }
    }
    saveProgress(p);
  }

  // À appeler avant d'afficher la page (l'analyse ne tourne que page visible).
  bilanLocal(game) { this.pendingLocal = localGame(game); }

  // ---------- Import ----------

  async fetchLichess(user, max) {
    const url = `https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=${max}&moves=true&opening=true&finished=true&clocks=true`;
    const headers = { accept: 'application/x-ndjson' };
    const tok = this.getToken();
    if (tok) headers.authorization = 'Bearer ' + tok;
    const r = await this.client.queue.run(url, { headers });
    const res = r.res;
    if (res.status === 404) throw new Error(tok ? L('compte introuvable ou export refusé par Lichess', 'account not found or export refused by Lichess') : L('Lichess demande une connexion : appuie sur « Se connecter avec Lichess » ci-dessus', 'Lichess requires a login: tap “Log in with Lichess” above'));
    if (res.status === 401) throw new Error(L('jeton Lichess refusé', 'Lichess token rejected'));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    return text.split('\n').filter(Boolean).map((l) => { try { return parseLichessGame(JSON.parse(l), user); } catch { return null; } }).filter(Boolean);
  }

  async fetchChessCom(user, max) {
    const base = `https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games`;
    let r;
    try { r = await fetch(`${base}/archives`); } catch { throw new Error(L('Chess.com injoignable (réseau)', 'Chess.com unreachable (network)')); }
    if (r.status === 404) throw new Error(L('compte Chess.com introuvable', 'Chess.com account not found'));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const archives = ((await r.json()).archives || []).slice().reverse();
    const out = [];
    for (const a of archives.slice(0, 4)) {
      const m = await fetch(a);
      if (!m.ok) continue;
      const games = ((await m.json()).games || []).slice().reverse();
      for (const g of games) {
        const p = parseChessComGame(g, user);
        if (p) out.push(p);
        if (out.length >= max) return out;
      }
    }
    return out;
  }

  async importAll() {
    const p = this.prefs;
    const max = Number(p.max) || 20;
    this.games = [];
    this.status = {};
    this.selected = null;
    const tasks = [];
    if (p.lichess) tasks.push(['Lichess', () => this.fetchLichess(p.lichess.trim(), max)]);
    if (p.chesscom) tasks.push(['Chess.com', () => this.fetchChessCom(p.chesscom.trim(), max)]);
    if (!tasks.length) { this.status.general = L('Indique au moins un pseudo.', 'Enter at least one username.'); this.render(); return; }
    for (const [site] of tasks) this.status[site] = { state: 'loading' };
    this.render();
    await Promise.all(tasks.map(async ([site, fn]) => {
      try {
        const list = await fn();
        this.games.push(...list);
        this.status[site] = { state: 'ok', n: list.length };
      } catch (e) {
        this.status[site] = { state: 'error', error: String(e.message || '').replace(new RegExp(`^${site.replace('.', '\\.')}\\s*:?\\s*`), '') }; // pas de « Chess.com : Chess.com injoignable »
      }
      this.render();
    }));
    this.ajouterColles();
    this.games.sort((a, b) => b.date.localeCompare(a.date));
    for (const g of this.games) this.suivre(g);
    // « Nouveau » : parties terminées depuis le dernier chargement.
    const last = this.prefs.lastSeen || '';
    for (const g of this.games) g.isNew = !!last && g.date > last;
    if (this.games.length) { this.prefs.lastSeen = this.games[0].date; this.prefs.importeLe = Date.now(); save(PREFS, this.prefs); }
    this.noteSorties(this.games);
    this.noteRoutine(this.games);
    this.noterErreurs();
    // Classement de chaque partie importée : courbe Chess.com de « Ma progression ».
    save(KEY_CLASSEMENTS, noterClassements(chargerClassements(), this.games));
    this.render();
    // Message d'erreur visible au-dessus de la barre d'onglets du bas (audit 24 déc.).
    if (!this.games.length) this.el.querySelector('.games-status .error-text, .games-status')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }

  // Suivi du soir de la routine : « Blitz perdus au temps » aujourd'hui, rempli s'il est vide.
  noteRoutine(games) {
    const today = jour();
    const blitz = games.filter((g) => g.speed === 'Blitz' && jour(new Date(g.date)) === today);
    if (!blitz.length) return;
    const d = chargerRoutine();
    if (d.jours[today]?.temps != null) return;
    enregistrerRoutine(noterRoutine(d, today, 'temps', blitz.filter((g) => g.finTemps === 'moi').length));
  }

  filtered() {
    const sp = this.prefs.speed;
    return this.games.filter((g) => g.local || g.site === 'PGN collé' || sp === 'toutes' || g.speed.toLowerCase() === { blitz: 'blitz', rapide: 'rapide', bullet: 'bullet' }[sp]);
  }

  // ---------- Analyse ----------

  async analyse(game) {
    const job = ++this.job;
    this.selected = game.id;
    const n = game.san.length;
    const c = new Chess();
    const ucis = game.san.map((s) => c.move(s).lan);
    const done = this.cache[game.id]?.evals;
    const part = this.partial[game.id];
    const evals = done?.length === n + 1 ? done : (part?.length === n + 1 ? part : new Array(n + 1).fill(null));
    game.progress = evals.filter(Boolean).length / (n + 1);
    this.render();
    const replay = new Chess();
    const fens = [replay.fen()];
    for (const s of game.san) { replay.move(s); fens.push(replay.fen()); }
    for (let i = 0; i <= n; i++) {
      if (evals[i]) continue;
      if (job !== this.job) return;
      // Le moteur est partagé : on s'arrête quand la page n'est plus affichée.
      if (!this.visible()) {
        game.paused = true;
        this.partial[game.id] = evals; // analyse partielle, reprise au retour sur la page
        return;
      }
      const pos = new Chess(fens[i]);
      if (pos.isCheckmate()) evals[i] = { cp: pos.turn() === 'w' ? -1000 : 1000, best: null };
      else if (pos.isStalemate() || pos.isInsufficientMaterial()) evals[i] = { cp: 0, best: null };
      else {
        let res;
        try {
          res = await this.engine.analyze({
            position: `position startpos${i ? ' moves ' + ucis.slice(0, i).join(' ') : ''}`,
            movetime: Number(this.prefs.precision) || 300,
            token: { gameId: `analyse-${game.id}`, branchId: 'analyse', revision: i, ply: i },
          });
        } catch (e) {
          game.error = L(`Moteur indisponible : ${e.message}`, `Engine unavailable: ${e.message}`);
          this.render();
          return;
        }
        if (res.cancelled) { game.paused = true; this.render(); return; }
        evals[i] = { cp: whiteCp(res.info?.score, pos.turn()), best: res.bestmove };
        // Mat forcé vu par Stockfish (côté Blancs : > 0 = les Blancs matent) : sert aux « mats ratés ».
        if (res.info?.score?.type === 'mate' && res.info.score.value) evals[i].mate = pos.turn() === 'w' ? res.info.score.value : -res.info.score.value;
      }
      game.progress = evals.filter(Boolean).length / (n + 1);
      if (i % 4 === 0) this.renderAnalysis();
    }
    game.paused = false;
    delete this.partial[game.id];
    this.terminerAnalyse(game, evals);
    this.render();
    this.deepen(game);
  }

  // Analyse terminée : gardée en cache (40 dernières), et ses moments à corriger deviennent des exercices
  // (« Corrige tes erreurs », erreurs-core.js).
  terminerAnalyse(game, evals) {
    const plies = analyseGame(game, evals);
    this.cache[game.id] = { evals, at: Date.now(), resume: resumePartie(game, plies, game.deviation) };
    const ids = Object.keys(this.cache).sort((a, b) => this.cache[b].at - this.cache[a].at);
    for (const id of ids.slice(40)) delete this.cache[id];
    save(CACHE, this.cache);
    ecrireErreurs(noterPartie(lireErreurs(), game, plies));
  }

  // Parties déjà analysées (avant « Corrige tes erreurs », ou sur un autre écran) : exercices ajoutés une fois.
  noterErreurs() {
    let d = lireErreurs();
    const avant = d.parties.length;
    for (const g of this.games) {
      const ev = this.cache[g.id]?.evals;
      if (ev?.length === g.san.length + 1 && !d.parties.includes(g.id)) d = noterPartie(d, g, analyseGame(g, ev));
    }
    if (d.parties.length !== avant) ecrireErreurs(d);
  }

  // Parties à jour (chargées avec le pseudo si besoin) pour « Corrige tes erreurs ».
  async partiesPourErreurs() {
    if (this.chargement) await this.chargement;
    else if (!this.games.length && (this.prefs.lichess || this.prefs.chesscom) && !this.autoDone) { this.autoDone = true; await this.importAll(); }
    if (!this.collesVues) { this.collesVues = true; this.ajouterColles(); }
    this.noterErreurs();
    return this.games;
  }

  // Analyse d'une partie sans affichage (« Analyser mes 10 dernières », depuis S'entraîner). continuer() → false :
  // pause (analyse partielle gardée, reprise au prochain appel). Retour : true si la partie est entièrement analysée.
  async analyserFond(game, continuer) {
    const n = game.san.length;
    const c = new Chess();
    const ucis = game.san.map((x) => c.move(x).lan);
    const done = this.cache[game.id]?.evals;
    if (done?.length === n + 1) return true;
    const part = this.partial[game.id];
    const evals = part?.length === n + 1 ? part : new Array(n + 1).fill(null);
    this.partial[game.id] = evals;
    const replay = new Chess();
    const fens = [replay.fen()];
    for (const x of game.san) { replay.move(x); fens.push(replay.fen()); }
    for (let i = 0; i <= n; i++) {
      if (evals[i]) continue;
      if (!continuer()) return false;
      const pos = new Chess(fens[i]);
      if (pos.isCheckmate()) evals[i] = { cp: pos.turn() === 'w' ? -1000 : 1000, best: null };
      else if (pos.isStalemate() || pos.isInsufficientMaterial()) evals[i] = { cp: 0, best: null };
      else {
        const res = await this.engine.analyze({
          position: `position startpos${i ? ' moves ' + ucis.slice(0, i).join(' ') : ''}`,
          movetime: Number(this.prefs.precision) || 300,
          token: { gameId: `analyse-${game.id}`, branchId: 'analyse', revision: i, ply: i },
        });
        if (res.cancelled) return false;
        evals[i] = { cp: whiteCp(res.info?.score, pos.turn()), best: res.bestmove };
        if (res.info?.score?.type === 'mate' && res.info.score.value) evals[i].mate = pos.turn() === 'w' ? res.info.score.value : -res.info.score.value;
      }
      game.progress = evals.filter(Boolean).length / (n + 1);
    }
    delete this.partial[game.id];
    this.terminerAnalyse(game, evals);
    return true;
  }

  // Rapport détaillé : variantes de Stockfish (meilleur coup et réfutation du coup joué)
  // pour chaque erreur principale. Mises en cache avec l'analyse.
  async deepen(game) {
    const c = this.cache[game.id];
    if (!c || c.deep || this.deepening === game.id) return;
    this.deepening = game.id;
    const job = this.job;
    const replay = new Chess();
    const ucis = game.san.map((s) => replay.move(s).lan);
    const b = bilan(game, analyseGame(game, c.evals), game.deviation);
    const deep = {};
    try {
      for (const i of keyPlies(b)) {
        for (const [k, n] of [['best', i], ['played', i + 1]]) {
          if (job !== this.job || !this.visible() || this.selected !== game.id) return;
          const pos = new Chess();
          for (const u of ucis.slice(0, n)) pos.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
          if (pos.isGameOver()) continue;
          const res = await this.engine.analyze({
            position: `position startpos${n ? ' moves ' + ucis.slice(0, n).join(' ') : ''}`,
            movetime: Math.max(1000, 3 * (Number(this.prefs.precision) || 300)),
            token: { gameId: `rapport-${game.id}`, branchId: 'rapport', revision: n, ply: n },
          });
          if (res.cancelled) return;
          (deep[i] ||= {})[k] = { pv: (res.info?.pv || []).slice(0, 10), cp: whiteCp(res.info?.score, pos.turn()) };
        }
      }
      c.deep = deep;
      save(CACHE, this.cache);
      if (this.selected === game.id) this.renderAnalysis();
    } catch (e) {
      c.deepError = e.message;
    } finally {
      this.deepening = null;
    }
  }

  // ---------- Rendu ----------

  render() {
    this.rendered = true;
    const p = this.prefs;
    const st = (site) => {
      const s = this.status[site];
      if (!s) return '';
      if (s.state === 'loading') return `<li><span class="spinner"></span> ${site}${L(' : chargement…', ': loading…')}</li>`;
      if (s.state === 'error') return `<li class="error-text">${site}${L(' : ', ': ')}${esc(s.error)}</li>`;
      return `<li>${L(`${site} : ${s.n} ${pl(s.n, 'partie importée', 'parties importées')}`, `${site}: ${s.n} ${pl(s.n, 'game', 'games')} imported`)}</li>`;
    };
    // Aucune partie chargée (maquette validée 2026-12-09, https://claude.ai/artifact/Vo9EfmxmLUiQS1KoJMGuoA) :
    // ce que l'appli en fait, en 3 lignes, puis un seul formulaire.
    const chargement = Object.values(this.status).some((s) => s?.state === 'loading');
    const vide = !this.games.length && !chargement;
    // Mes parties allégé (maquette LmLuris2RZxxKF4GB3GDy1) : avec des parties, une ligne compacte en haut (nombre,
    // cadence, mise à jour, ↻ actualiser, roue = formulaire replié), « Ce qu'il faut retenir » en 3 points, le détail
    // replié, puis les parties. Sans partie : le formulaire en grand, rien d'autre.
    const compact = vide ? '' : this.compactHtml(st);
    this.el.innerHTML = `${compact}
      ${vide ? `<section class="vide-promesse" data-games-vide>
        <h2>${L('Tes parties, revues coup par coup', 'Your games, reviewed move by move')}</h2>
        <ol>
          <li>${politiquePrefs(lirePrefs()).titresEnMots ? L('Le coup où tu quittes ce que tu as appris', 'The move where you leave what you learned') : L('Le coup où tu sors de ta théorie', 'The move where you leave your theory')}</li>
          <li>${L('Ce qu’il fallait jouer, selon Stockfish', 'What you should have played, according to Stockfish')}</li>
          <li>${L('Tes erreurs deviennent des exercices', 'Your mistakes become exercises')}</li>
        </ol>
      </section>` : ''}
      ${vide ? '' : this.retenirHtml()}
      ${vide ? '' : `<div class="card games-form games-panneau" data-games-panneau ${this.panneauOuvert || this.pgnOpen || this.pgnAlert || this.authMsg ? '' : 'hidden'}>`}
      ${vide ? '<div class="card games-form">' : ''}
        <h2>${vide ? L('Où joues-tu ?', 'Where do you play?') : L('Mes parties', 'My games')}</h2>
        ${vide ? '' : `<p class="small games-intro">${L('Tu joues en ligne ? Charge tes parties : l’appli te montre où tu sors de tes ouvertures et ce qu’il fallait jouer.', 'Do you play online? Load your games: the app shows you where you leave your openings and what you should have played.')}</p>`}
        ${this.lichessHtml()}
        <div class="games-inputs games-inputs-simple">
          <label>${L('Pseudo Chess.com', 'Chess.com username')} <input type="text" data-p="chesscom" value="${esc(p.chesscom)}" autocapitalize="off" spellcheck="false" placeholder="${L('ex. MonPseudo', 'e.g. MyUsername')}"></label>
        </div>
        <div class="actions"><button type="button" class="primary" data-import>${L('Charger mes parties', 'Load my games')}</button></div>
        ${vide ? `<p class="muted tiny">${L('Chess.com : ton pseudo suffit.', 'Chess.com: your username is enough.')}</p>` : ''}
        ${vide ? `<ul class="games-status">${st('Lichess')}${st('Chess.com')}${this.status.general ? `<li class="error-text">${esc(this.status.general)}</li>` : ''}</ul>` : ''}
        <!-- Réglages repliés : pseudo Lichess (rempli par la connexion), nombre de parties, cadence, précision de l'analyse. -->
        <details class="en-savoir-plus games-reglages" data-games-reglages ${this.reglagesOuverts ? 'open' : ''}><summary>${L('Réglages', 'Settings')} <span class="muted tiny">${esc(L(`${p.max} parties · ${{ blitz: 'Blitz', rapide: 'Rapide', bullet: 'Bullet', toutes: 'toutes cadences' }[p.speed] || p.speed}`, `${p.max} games · ${{ blitz: 'Blitz', rapide: 'Rapid', bullet: 'Bullet', toutes: 'all time controls' }[p.speed] || p.speed}`))}</span></summary>
        <div class="games-inputs">
          <label>${L('Pseudo Lichess', 'Lichess username')} <input type="text" data-p="lichess" value="${esc(p.lichess)}" autocapitalize="off" spellcheck="false" placeholder="${L('ex. MonPseudo', 'e.g. MyUsername')}"></label>
          <label>${L('Parties par site', 'Games per site')} <select data-p="max">${[10, 20, 40].map((n) => `<option ${Number(p.max) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>${L('Cadence', 'Time control')} <select data-p="speed">${[['blitz', 'Blitz'], ['rapide', L('Rapide', 'Rapid')], ['bullet', 'Bullet'], ['toutes', L('Toutes', 'All')]].map(([v, l]) => `<option value="${v}" ${p.speed === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label>${L('Analyse', 'Analysis')} <select data-p="precision"><option value="300" ${Number(p.precision) === 300 ? 'selected' : ''}>${L('Rapide (0,3 s par position)', 'Fast (0.3 s per position)')}</option><option value="800" ${Number(p.precision) === 800 ? 'selected' : ''}>${L('Précise (0,8 s par position)', 'Accurate (0.8 s per position)')}</option></select></label>
        </div>
        <p class="muted small">${L('Tout est analysé sur ton appareil : rien n’est envoyé ailleurs.', 'Everything is analysed on your device: nothing is sent anywhere else.')}</p>
        </details>
        ${vide ? '' : `${this.pgnHtml()}<p class="small"><a href="#/progression">${L('📈 Ma progression', '📈 My progress')}</a></p>`}
      </div>
      ${vide ? `<nav class="vide-liens" aria-label="${L('Autres possibilités', 'Other options')}">
        <a href="#/entrainement/jouer">${L('Pas de compte ? Joue contre Miguel', 'No account? Play against Miguel')}<span aria-hidden="true">→</span></a>
        <button type="button" data-ouvrir-pgn>${L('Coller le texte d’une partie', 'Paste the text of a game')}<span aria-hidden="true">→</span></button>
      </nav>` : ''}
      ${vide ? this.pgnHtml() : ''}
      ${vide ? '' : `<details class="games-detail" data-games-detail ${this.detailOuvert ? 'open' : ''}><summary>${L('Voir le détail', 'See the details')}</summary>
        ${this.theorieHtml()}${this.faiblessesHtml()}${this.summaryHtml()}${this.tempsResumeHtml(this.filtered())}</details>`}
      <div data-analysis></div>
      ${this.listHtml()}`;
    this.bind();
    this.renderAnalysis();
  }

  compactHtml(st) {
    const n = this.filtered().length;
    const cad = { blitz: 'Blitz', rapide: L('Rapide', 'Rapid'), bullet: 'Bullet', toutes: L('toutes cadences', 'all time controls') }[this.prefs.speed] || this.prefs.speed;
    const t = Number(this.prefs.importeLe);
    const min = t ? Math.max(0, Math.round((Date.now() - t) / 60000)) : null;
    const quand = min == null ? '' : min < 2 ? L('à jour à l’instant', 'just updated')
      : min < 60 ? L(`à jour il y a ${min} min`, `updated ${min} min ago`)
        : min < 1440 ? L(`à jour il y a ${Math.round(min / 60)} h`, `updated ${Math.round(min / 60)} h ago`)
          : L(`à jour il y a ${Math.round(min / 1440)} j`, `updated ${Math.round(min / 1440)} d ago`);
    const st2 = (site) => (['loading', 'error'].includes(this.status[site]?.state) ? st(site) : '');
    const statut = `${st2('Lichess')}${st2('Chess.com')}${this.status.general ? `<li class="error-text">${esc(this.status.general)}</li>` : ''}`;
    return `<div class="games-compact" data-games-compact>
        <span class="games-compact-txt"><b>${n} ${L(pl(n, 'partie', 'parties'), pl(n, 'game', 'games'))}</b> · ${esc(cad)}${quand ? ` · ${esc(quand)}` : ''}</span>
        <button type="button" class="games-rond" data-actualiser aria-label="${L('Actualiser mes parties', 'Refresh my games')}">${svgIcone('actualiser')}</button>
        <button type="button" class="games-rond" data-games-roue aria-expanded="${!!this.panneauOuvert}" aria-label="${L('Importer et régler', 'Import and settings')}">${svgIcone('reglages')}</button>
      </div>
      <ul class="games-status">${statut}</ul>`;
  }

  // « Ce qu'il faut retenir » : 3 lignes (ta théorie, ton point faible n°1, ton bilan), chacune avec « + routine ».
  retenirHtml() {
    const lignes = [];
    const b = bilanTheorie(this.filtered());
    this.retenir = {};
    if (b.n) {
      this.theorieHtml(); // prépare les ajouts (trous, pièges)
      const trous = b.trous.filter(trouValide);
      const t0 = this.ajoutsItems?.t0;
      if (t0) this.retenir.trou = t0;
      lignes.push(`<div class="rt-pt" data-retenir-theorie><span class="rt-n">${b.auBout}/${b.n}</span><span class="rt-t"><b>${L('Ta leçon jouée jusqu’au bout', 'Your lesson played all the way')}</b>${trous.length ? L(`${trous.length} ${pl(trous.length, 'trou', 'trous')} à boucher dans ton répertoire`, `${trous.length} ${pl(trous.length, 'gap', 'gaps')} to fill in your repertoire`) : L('aucun trou dans ton répertoire', 'no gap in your repertoire')}</span>${t0 ? boutonAjoutHtml('trou', t0, L('+ plan', '+ routine')) : ''}</div>`);
    }
    const r = this.resumes();
    const p0 = pointsFaibles(r)[0];
    if (p0) {
      lignes.push(`<div class="rt-pt" data-retenir-faiblesse><span class="rt-n">${p0.n}/${p0.total}</span><span class="rt-t"><b>${esc(p0.titre)}</b>${L('ton point faible n°1', 'your number 1 weak point')}</span><button type="button" class="ajout-routine" data-faiblesses-routine>${L('+ plan', '+ routine')}</button></div>`);
    }
    const list = this.filtered().filter((g) => !g.local);
    if (list.length) {
      const w = list.filter((g) => g.outcome === 'victoire').length;
      const d = list.filter((g) => g.outcome === 'nulle').length;
      const parRep = choisis().map((id) => { const g = list.filter((x) => x.deviation?.rep === id); return { id, n: g.length, w: g.filter((x) => x.outcome === 'victoire').length }; })
        .filter((x) => x.n >= 3).sort((a, c) => c.w / c.n - a.w / a.n);
      const best = parRep[0] ? REPERTOIRES[parRep[0].id]?.titre : null;
      lignes.push(`<div class="rt-pt" data-retenir-bilan><span class="rt-n">${Math.round((100 * w) / list.length)} %</span><span class="rt-t"><b>${L(`${w} V · ${d} N · ${list.length - w - d} D`, `${w} W · ${d} D · ${list.length - w - d} L`)}</b>${best ? L(`ton meilleur : ${esc(best)}`, `your best: ${esc(best)}`) : L('de victoires', 'wins')}</span></div>`);
    }
    if (!lignes.length) return '';
    return `<section class="card games-retenir" data-games-retenir><div class="rt-lab">${L('Ce qu’il faut retenir', 'What to remember')}</div>${lignes.join('')}
      ${this.msgFaiblesses ? `<p class="small" role="status">${esc(this.msgFaiblesses)}</p>` : ''}</section>`;
  }

  // ---------- Mes points faibles (faiblesses-core.js) : sur toutes les parties analysées ----------
  resumes() {
    // Les analyses d'avant (sans résumé) sont résumées dès que leur partie est chargée.
    let change = false;
    for (const g of this.games) {
      const c = this.cache[g.id];
      if (c?.evals && !c.resume) { c.resume = resumePartie(g, analyseGame(g, c.evals), g.deviation); change = true; }
    }
    if (change) save(CACHE, this.cache);
    return Object.values(this.cache).map((c) => c.resume).filter(Boolean);
  }

  faiblessesHtml() {
    const r = this.resumes();
    const pts = pointsFaibles(r).slice(0, 3);
    if (!r.length) return '';
    const corps = pts.length
      ? `<ol class="faiblesses">${pts.map((p) => `<li data-faiblesse="${p.id}"><strong>${esc(p.titre)}</strong> <span class="muted tiny">${p.n} / ${p.total}</span><br><span class="small">${esc(p.phrase)} ${esc(p.conseil)}</span></li>`).join('')}</ol>
        <div class="actions"><button type="button" data-faiblesses-routine>${L('Travailler ça dans mon plan du jour', 'Work on this in my daily plan')}</button></div>
        ${this.msgFaiblesses ? `<p class="small" role="status">${esc(this.msgFaiblesses)}</p>` : ''}`
      : `<p class="small">${L('Aucune grosse faute qui revient : continue comme ça !', 'No big mistake keeps coming back: keep it up!')}</p>`;
    return `<section class="card" data-faiblesses>
      <h2>${L('Mes points faibles', 'My weak points')}</h2>
      <p class="muted tiny">${L(`D’après ${r.length} ${pl(r.length, 'partie analysée', 'parties analysées')} par Stockfish sur cet appareil.`, `Based on ${r.length} ${pl(r.length, 'game', 'games')} analysed by Stockfish on this device.`)}</p>
      ${corps}
    </section>`;
  }

  // Ajoute les points faibles les plus fréquents à « Ce qui me fait perdre » (routine sur mesure).
  faiblessesVersRoutine() {
    const besoins = besoinsDe(pointsFaibles(this.resumes()));
    if (!besoins.length) return;
    const d = chargerRoutine();
    const avant = d.profil || PROFIL_HISTORIQUE;
    d.profil = normaliserProfil({ ...avant, objectif: avant.objectif || 'points', besoins: [...new Set([...(avant.besoins || []).filter((b) => b !== 'inconnu'), ...besoins])] });
    enregistrerRoutine(d);
    this.msgFaiblesses = L(`C’est noté : ton plan du jour travaille maintenant ${besoins.map((b) => BESOINS[b].court).join(' et ')}.`, `Done: your plan for today now works on ${besoins.map((b) => BESOINS[b].court).join(' and ')}.`);
    this.render();
  }

  // ---------- Partie collée en PGN ----------

  pgnHtml() {
    const q = this.pgnQuestion;
    const nom = (n) => (n && n !== '?' ? esc(n) : '');
    const question = q ? `<div class="pgn-question" data-pgn-question role="group" aria-label="${L('Ta couleur dans cette partie', 'Your colour in this game')}">
        <p><strong>${L('Qui étais-tu dans cette partie ?', 'Who were you in this game?')}</strong></p>
        <div class="actions"><button type="button" class="primary" data-pgn-camp="w">${nom(q.white) ? L(`${nom(q.white)} (les Blancs)`, `${nom(q.white)} (White)`) : L('Les Blancs', 'White')}</button>
          <button type="button" class="primary" data-pgn-camp="b">${nom(q.black) ? L(`${nom(q.black)} (les Noirs)`, `${nom(q.black)} (Black)`) : L('Les Noirs', 'Black')}</button></div>
        ${nom(q.white) || nom(q.black) ? `<p class="muted tiny">${L('L’appli retient ce nom : la prochaine fois, elle saura toute seule.', 'The app remembers this name: next time, it will know by itself.')}</p>` : ''}
      </div>` : '';
    const a = this.pgnAlert;
    const alert = a ? `<div class="card pgn-alert ${a.niveau}" data-pgn-alert role="status">
        <p>${a.niveau === 'warn' ? '⚠ ' : a.niveau === 'ok' ? '✔ ' : 'ℹ '}${esc(a.texte)}</p>
        <div class="actions">${a.ligne ? `<button type="button" class="primary" data-pgn-line>${esc(a.bouton)}</button>` : ''}
          <button type="button" data-open="${esc(a.id)}">${L('Ouvrir la partie sur l’échiquier', 'Open the game on the board')}</button>
          <button type="button" data-analyse="${esc(a.id)}">${L('Analyser avec Stockfish', 'Analyse with Stockfish')}</button></div>
      </div>` : '';
    return `<details class="card pgn-paste" ${this.pgnOpen ? 'open' : ''}>
        <summary><strong>${L('📋 Coller le texte d’une partie', '📋 Paste a game’s text')}</strong> <span class="muted small">(Lichess, Chess.com…)</span></summary>
        <textarea data-pgn rows="5" spellcheck="false" ${''}placeholder="[White &quot;…&quot;] [Black &quot;…&quot;]&#10;1. d4 d5 2. c4 …" aria-label="${L('Partie au format PGN', 'Game in PGN format')}">${esc(this.pgnBrut || '')}</textarea>
        <label class="row">${L('Je jouais', 'I was playing')} <select data-pgn-color><option value="auto">${L('Trouver tout seul (sinon on te demande)', 'Find it (or ask me)')}</option><option value="w">${L('Les Blancs', 'White')}</option><option value="b">${L('Les Noirs', 'Black')}</option></select></label>
        <div class="actions"><button type="button" class="primary" data-pgn-go>${L('Analyser la partie', 'Analyse the game')}</button></div>
        ${question}
        <p class="error-text small" data-pgn-err></p>
      </details>${alert}`;
  }

  // Parties collées gardées : ajoutées à la liste (sans doublon), écart au répertoire recalculé.
  ajouterColles() {
    const ids = new Set(this.games.map((g) => g.id));
    for (const g of this.colles) {
      if (ids.has(g.id)) continue;
      const c = { ...g };
      if (this.data) this.suivre(c);
      this.games.push(c);
    }
    this.games.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  pastePgn(campChoisi = null) {
    const errEl = this.el.querySelector('[data-pgn-err]');
    const raw = this.el.querySelector('[data-pgn]').value;
    let c;
    try { c = loadPgnTolerant(raw); } catch (e) { errEl.textContent = L(`PGN illisible : ${e.message}`, `Unreadable PGN: ${e.message}`); return; }
    const san = c.history();
    if (!san.length) { errEl.textContent = L('Aucun coup trouvé dans ce PGN.', 'No moves found in this PGN.'); return; }
    const h = (c.getHeaders?.() || c.header?.() || {});
    const low = (x) => String(x || '').trim().toLowerCase();
    // Couleur jouée : choisie, sinon retrouvée par les pseudos et les noms déjà donnés ; sinon on DEMANDE
    // (plus de devinette d'après le premier coup, qui se trompait).
    const noms = Array.isArray(this.prefs.noms) ? this.prefs.noms : [];
    const mine = [this.prefs.lichess, this.prefs.chesscom, ...noms].map(low).filter(Boolean);
    const choix = campChoisi || this.el.querySelector('[data-pgn-color]').value;
    let color = choix === 'w' || choix === 'b' ? choix : mine.includes(low(h.White)) ? 'w' : mine.includes(low(h.Black)) ? 'b' : null;
    if (!color) {
      this.pgnBrut = raw;
      this.pgnQuestion = { white: h.White, black: h.Black };
      this.pgnAlert = null;
      this.pgnOpen = true;
      this.render();
      this.el.querySelector('[data-pgn-question]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    // Nom choisi retenu (5 au plus) : les prochaines parties collées sont reconnues toutes seules.
    if (choix === 'w' || choix === 'b') {
      const n = String((color === 'w' ? h.White : h.Black) || '').trim();
      if (n && n !== '?' && !mine.includes(low(n))) { this.prefs.noms = [n, ...noms].slice(0, 5); save(PREFS, this.prefs); }
    }
    this.pgnQuestion = null;
    this.pgnBrut = '';
    const base = localGame({ san, color, result: h.Result || '*', white: h.White && h.White !== '?' ? h.White : null, black: h.Black && h.Black !== '?' ? h.Black : null });
    const d = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(h.Date || h.UTCDate || '');
    const g = {
      ...base, site: 'PGN collé', id: base.id.replace(/^moteur-/, 'pgn-'), local: false, speed: 'PGN',
      url: /^https:\/\//.test(h.Site || h.Link || '') ? (h.Site?.startsWith('https://') ? h.Site : h.Link) : null,
      date: d ? new Date(Date.UTC(+d[1], +d[2] - 1, +d[3])).toISOString() : base.date,
      whiteElo: Number(h.WhiteElo) || null, blackElo: Number(h.BlackElo) || null,
    };
    // Pendules du PGN ([%clk …]) et fin au temps (« Time forfeit », « won on time »).
    const clocks = horlogesPgn(raw);
    const tc = lireCadence(h.TimeControl);
    if (tc && clocks.length === san.length) { g.clocks = clocks; g.tc = tc; }
    if (/time/i.test(h.Termination || '') && ['1-0', '0-1'].includes(h.Result)) g.finTemps = (h.Result === '1-0' ? 'b' : 'w') === color ? 'moi' : 'adversaire';
    this.suivre(g);
    this.games = [g, ...this.games.filter((x) => x.id !== g.id)];
    const { deviation: _d, isNew: _n, ...garde } = g;
    this.colles = [garde, ...this.colles.filter((x) => x.id !== g.id)].slice(0, COLLEES_MAX);
    try { localStorage.setItem(COLLEES, JSON.stringify(this.colles)); } catch { /* stockage plein : la partie reste pour cette visite */ }
    this.noteSorties([g]);
    this.pgnAlert = { id: g.id, color, ...alertePgn(g, g.deviation, mesOuvertures(color)) };
    this.pgnOpen = true;
    this.render();
    this.el.querySelector('[data-pgn-alert]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // « Ta théorie dans tes vraies parties » (maquette https://claude.ai/artifact/TN9QLGSpvYYC6n5tnhT6KZ) : tout est compté
  // sur les parties chargées (preuve-core.js), rien d'estimé.
  itemPartie(g) {
    const adv = g.color === 'w' ? g.black : g.white;
    return { cle: `reelle:${g.id}`, type: 'reelle', gameId: g.id, titre: [`Positions de ta partie contre ${adv || '?'}`, `Positions from your game against ${adv || '?'}`], tag: ['Partie', 'Game'] };
  }

  theorieHtml() {
    const b = bilanTheorie(this.filtered());
    if (!b.n) return '';
    const noms = [...new Set(b.evites.map((e) => e.nom))].slice(0, 3);
    const trous = b.trous.filter(trouValide);
    const fr = (s) => sanFr(s);
    const barre = (lab, coup, max) => `<div class="th-av"><span>${lab}</span><span class="th-bar"><i style="width:${Math.min(100, Math.round((100 * coup) / max))}%"></i></span><b>${L(`coup ${coup}`, `move ${coup}`)}</b></div>`;
    const max = b.sortie ? Math.max(b.sortie.avant, b.sortie.recentes, 10) : 10;
    // « Ajouter à ma routine » : un trou (la ligne s'ouvre sur l'échiquier d'analyse), un piège où je suis tombé.
    this.ajoutsItems = {};
    const tombes = [...new Map(b.tombes.map((t) => [t.id, t])).values()].slice(0, 3);
    const nTombe = (id) => b.tombes.filter((t) => t.id === id).length;
    trous.forEach((t, i) => {
      this.ajoutsItems[`t${i}`] = { cle: `trou:${t.san.join(' ')}`, type: 'trou', san: t.san, color: t.color,
        titre: [`Ligne contre ${ligneTxt(t.san, fr)}`, `Line against ${ligneTxt(t.san, (s) => s)}`], tag: ['À apprendre', 'To learn'] };
    });
    tombes.forEach((t, i) => {
      this.ajoutsItems[`p${i}`] = { cle: `fiche:${t.id}`, type: 'fiche', id: t.id, titre: [`Piège : ${t.nom}`, `Trap: ${t.nom}`], tag: ['Piège', 'Trap'] };
    });
    return `<section class="theorie" data-theorie>
      <div class="th-tete"><div class="th-lab">${L('TA THÉORIE DANS TES VRAIES PARTIES', 'YOUR THEORY IN YOUR REAL GAMES')}</div>
        <div class="th-gros" data-theorie-bout>${b.auBout} / ${b.n}</div>
        <p>${L(`${pl(b.n, 'partie', 'parties')} où tu as joué ta leçon jusqu’au bout`, `${pl(b.n, 'game', 'games')} where you played your lesson all the way`)}</p></div>
      <div class="th-stats">
        <div data-theorie-evites><b>${b.evites.length}</b><span>${L(pl(b.evites.length, 'piège évité', 'pièges évités'), pl(b.evites.length, 'trap avoided', 'traps avoided'))}</span></div>
        <div><b>${b.punies}</b><span>${L(pl(b.punies, 'erreur adverse punie', 'erreurs adverses punies'), pl(b.punies, 'opponent mistake punished', 'opponent mistakes punished'))}</span></div>
        <div><b>${b.tombes.length}</b><span>${L(b.tombes.length > 1 ? 'pièges où tu es tombé' : 'piège où tu es tombé', b.tombes.length > 1 ? 'traps you fell into' : 'trap you fell into')}</span></div>
      </div>
      ${tombes.length ? `<div class="th-lab">${L('PIÈGES OÙ TU ES TOMBÉ', 'TRAPS YOU FELL INTO')}</div>
        ${tombes.map((t, i) => `<div class="th-trou" data-theorie-tombe="${esc(t.id)}"><b>${esc(t.nom)}</b>${nTombe(t.id) > 1 ? L(` · ${nTombe(t.id)} fois`, ` · ${nTombe(t.id)} times`) : ''}<br>${boutonAjoutHtml(`p${i}`, this.ajoutsItems[`p${i}`], L('Apprendre ce piège dans mon plan du jour', 'Learn this trap in my daily plan'))}</div>`).join('')}` : ''}
      ${noms.length ? `<p class="small th-noms">${L('Évités : ', 'Avoided: ')}${noms.map(esc).join(' · ')}</p>` : ''}
      ${b.sortie ? `<div class="th-carte"><div class="th-lab">${L('TU SORS DE TA THÉORIE', 'YOU LEAVE YOUR THEORY')}</div>${barre(L('avant', 'before'), b.sortie.avant, max)}${barre(L(`${b.sortie.nRecentes} dernières`, `last ${b.sortie.nRecentes}`), b.sortie.recentes, max)}</div>` : ''}
      ${trous.length ? `<div class="th-lab">${L('COUPS ADVERSES QUE TES LEÇONS NE COUVRENT PAS ENCORE', 'OPPONENT MOVES YOUR LESSONS DON’T COVER YET')}</div>
        ${trous.map((t, i) => `<div class="th-trou" data-theorie-trou="${i}">${L('On t’a joué', 'You faced')} <b>${esc(ligneTxt(t.san, fr))}</b>${t.n > 1 ? L(` · ${t.n} fois`, ` · ${t.n} times`) : ''}<br><span class="muted small">${L('Tes leçons ne prévoient pas ce coup.', 'Your lessons don’t cover this move.')}</span>${this.openLine ? ` <button type="button" class="link-btn" data-theorie-voir="${i}">${L('Voir ce que conseille Stockfish', 'See what Stockfish suggests')}</button>` : ''}<br>${boutonAjoutHtml(`t${i}`, this.ajoutsItems[`t${i}`], L('Ajouter à mon plan', 'Add to my plan'))}</div>`).join('')}` : ''}
    </section>`;
  }

  summaryHtml() {
    const list = this.filtered().filter((g) => !g.local);
    if (!list.length) return '';
    const by = (fn) => { const g = list.filter(fn); const w = g.filter((x) => x.outcome === 'victoire').length; const d = g.filter((x) => x.outcome === 'nulle').length; return { n: g.length, w, d, l: g.length - w - d }; };
    const fmt = (s) => (s.n ? L(`${s.n} ${pl(s.n, 'partie', 'parties')} : ${s.w} V · ${s.d} N · ${s.l} D`, `${s.n} ${pl(s.n, 'game', 'games')}: ${s.w} W · ${s.d} D · ${s.l} L`) : L('aucune', 'none'));
    const all = by(() => true);
    // Par répertoire choisi ; une réponse des Noirs hors répertoire dès le 1er coup compte à part.
    const dansRep = (g, id) => g.deviation?.rep === id && !(g.color === 'b' && g.deviation.who === 'moi' && g.deviation.ply === 1);
    const ids = choisis();
    const parRep = ids.map((id) => ({ id, s: by((g) => dansRep(g, id)) }));
    const horsBlancs = by((g) => g.color === 'w' && !ids.some((id) => dansRep(g, id)));
    const horsNoirs = by((g) => g.color === 'b' && !ids.some((id) => dansRep(g, id)));
    const camp = (id) => (REPERTOIRES[id]?.couleur === 'w' ? L('Blancs', 'White') : L('Noirs', 'Black'));
    const devs = {};
    for (const g of list) {
      const d = g.deviation;
      if (d?.who === 'moi' && d.expected) {
        const k = L(`${moveNo(d.ply)} ${sanFr(d.played)} au lieu de ${d.expected.map(sanFr).join(' ou ')}`, `${moveNo(d.ply)} ${sanFr(d.played)} instead of ${d.expected.map(sanFr).join(' or ')}`);
        devs[k] = (devs[k] || 0) + 1;
      }
    }
    const topDev = Object.entries(devs).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const analysed = list.filter((g) => this.cache[g.id]);
    let agg = '';
    if (analysed.length) {
      let gaffes = 0; let erreurs = 0; let tot = 0; let n = 0;
      const phases = {};
      for (const g of analysed) {
        const plies = analyseGame(g, this.cache[g.id].evals);
        const b = bilan(g, plies, g.deviation);
        gaffes += b.counts.gaffe; erreurs += b.counts.erreur;
        if (b.avg != null) { tot += b.avg; n++; }
        for (const e of plies.filter((x) => x.mover === g.color && x.cls)) phases[e.phase] = (phases[e.phase] || 0) + 1;
      }
      const ph = Object.entries(phases).sort((a, b) => b[1] - a[1])[0];
      agg = L(`<p><strong>Sur ${analysed.length} ${pl(analysed.length, 'partie analysée', 'parties analysées')}</strong> : ${gaffes} ${pl(gaffes, 'gaffe', 'gaffes')}, ${erreurs} ${pl(erreurs, 'erreur', 'erreurs')}${n ? `, perte moyenne ${(tot / n / 100).toFixed(2).replace('.', ',')} pion/coup` : ''}${ph ? ` ; phase la plus fragile : ${ph[0]}` : ''}.</p>`, `<p><strong>Over ${analysed.length} analysed ${pl(analysed.length, 'game', 'games')}</strong>: ${gaffes} ${pl(gaffes, 'blunder', 'blunders')}, ${erreurs} ${pl(erreurs, 'mistake', 'mistakes')}${n ? `, average loss ${(tot / n / 100).toFixed(2)} pawn/move` : ''}${ph ? `; weakest phase: ${phaseTxt(ph[0])}` : ''}.</p>`);
    }
    return `<div class="card games-summary">
      <h2>${L('Vue d’ensemble', 'Overview')} (${esc(this.prefs.speed === 'toutes' ? L('toutes cadences', 'all time controls') : L(this.prefs.speed, { blitz: 'blitz', rapide: 'rapid', bullet: 'bullet' }[this.prefs.speed] || this.prefs.speed))})</h2>
      <p>${L('Total : ', 'Total: ')}${fmt(all)}</p>
      <ul>
        ${parRep.map(({ id, s: st }) => `<li>${camp(id)}, ${esc(REPERTOIRES[id].titre)}${L(' : ', ': ')}${fmt(st)}</li>`).join('')}
        ${horsBlancs.n ? `<li>${L('Blancs, hors de tes répertoires : ', 'White, outside your repertoires: ')}${fmt(horsBlancs)}</li>` : ''}
        ${horsNoirs.n ? `<li>${L('Noirs, hors de tes répertoires : ', 'Black, outside your repertoires: ')}${fmt(horsNoirs)}</li>` : ''}
      </ul>
      ${topDev.length ? `<p><strong>${L('Tes sorties de répertoire les plus fréquentes :', 'Your most frequent repertoire deviations:')}</strong></p><ul>${topDev.map(([k, n]) => `<li>${esc(k)} ${L(`(${n} fois)`, `(${n} time${n > 1 ? 's' : ''})`)}</li>`).join('')}</ul>` : ''}
      ${agg}
    </div>`;
  }

  deviationText(g) {
    const d = g.deviation;
    if (!d || !d.rep) return `<span class="muted">${L('Hors répertoire', 'Outside repertoire')}</span>`;
    if (d.who === 'moi') return `<span class="ko">${L(`Ici tu as quitté ta ligne : ${moveNo(d.ply)} ${fr(d.played)} au lieu de ${d.expected.map(fr).join(' ou ')}`, `Here you left your line: ${moveNo(d.ply)} ${fr(d.played)} instead of ${d.expected.map(fr).join(' or ')}`)}</span>`;
    if (d.who === 'adversaire-erreur') return d.punished ? `<span class="ok">${L(`Erreur adverse ${moveNo(d.ply)} ${fr(d.played)} punie ✔`, `Opponent’s mistake ${moveNo(d.ply)} ${fr(d.played)} punished ✔`)}</span>` : `<span class="ko">${L(`Erreur adverse ${moveNo(d.ply)} ${fr(d.played)} non punie (${fr(d.expected[0])})`, `Opponent’s mistake ${moveNo(d.ply)} ${fr(d.played)} not punished (${fr(d.expected[0])})`)}</span>`;
    if (d.who === 'adversaire') return `<span class="muted">${L(`L’adversaire sort des leçons : ${moveNo(d.ply)} ${fr(d.played)}`, `Your opponent leaves your lines: ${moveNo(d.ply)} ${fr(d.played)}`)}</span>`;
    return `<span class="ok">${L('Répertoire suivi jusqu’au bout des leçons ✔', 'Repertoire followed to the end of your lines ✔')}</span>`;
  }

  // Résumé du temps sur les parties affichées : défaites au temps, temps moyen par coup et par phase.
  tempsResumeHtml(list) {
    const b = bilanTempsParties(list.filter((g) => !g.local));
    if (!b.avecPendule && !b.perduesTemps) return '';
    const sec = (x) => `${dec(x.toFixed(1))} s`;
    return `<div class="card temps-resume" data-temps-resume><h3>${L(`⏱ Mon temps sur ces ${b.parties} parties`, `⏱ My time over these ${b.parties} games`)}</h3>
      <p><strong>${b.perduesTemps}</strong> ${L(pl(b.perduesTemps, 'perdue au temps', 'perdues au temps'), 'lost on time')}${b.gagneesTemps ? L(` · ${b.gagneesTemps} ${pl(b.gagneesTemps, 'gagnée', 'gagnées')} au temps`, ` · ${b.gagneesTemps} won on time`) : ''}.</p>
      ${b.phases.length ? `<p class="small">${L('Temps moyen par coup : ', 'Average time per move: ')}${b.phases.map((p) => `${esc(phaseTxt(p.phase))} <strong>${sec(p.moy)}</strong>`).join(' · ')}</p>` : ''}
      <p class="muted tiny">${L('Calculé avec les pendules enregistrées par ', 'Calculated from the clocks recorded by ')}${esc([...new Set(list.filter((g) => g.clocks).map((g) => g.site))].join(L(' et ', ' and ')) || 'Lichess / Chess.com')}${L('. Ouvre une partie pour voir où ton temps est parti.', '. Open a game to see where your time went.')}</p></div>`;
  }

  // Analyse du temps d'une partie (section du bilan).
  tempsHtml(g, plies) {
    const a = analyseTemps(g, plies);
    if (!a) return g.finTemps === 'moi' ? `<section class="card temps"><h3>${L('⏱ Mon temps', '⏱ My time')}</h3><p>${L('⌛ Partie perdue au temps (pendules non disponibles pour le détail).', '⌛ Game lost on time (clocks not available for details).')}</p></section>` : '';
    const sec = (x) => `${dec(x.toFixed(1))} s`;
    const max = Math.max(...a.phases.map((p) => p.moy), 1);
    const verdict = a.perduAvecAvantage
      ? L(`⌛ <strong>Perdue au temps alors que tu étais mieux</strong> (${esc(formatScore({ type: 'cp', value: a.avantage }))} selon Stockfish à la fin). Le problème n'était pas l'échiquier mais la pendule.`, `⌛ <strong>Lost on time while you were better</strong> (${esc(formatScore({ type: 'cp', value: a.avantage }))} according to Stockfish at the end). The problem wasn’t the board but the clock.`)
      : a.finTemps === 'moi' ? L('⌛ <strong>Partie perdue au temps.</strong>', '⌛ <strong>Game lost on time.</strong>') : a.finTemps === 'adversaire' ? L('Ton adversaire a perdu au temps.', 'Your opponent lost on time.') : '';
    return `<section class="card temps" data-temps><h3>${L('⏱ Mon temps', '⏱ My time')}</h3>
      ${verdict ? `<p>${verdict}</p>` : ''}
      <p class="small">${L('Cadence', 'Time control')} ${g.tc.initial >= 60 ? `${Math.round(g.tc.initial / 60)}` : `${g.tc.initial} s `}+${g.tc.increment} · ${L('temps moyen par coup', 'average time per move')} <strong>${sec(a.moy)}</strong> · ${L('il te restait', 'you had')} <strong>${sec(a.resteFin)}</strong> ${L('après ton dernier coup.', 'left after your last move.')}</p>
      <div class="temps-phases">${a.phases.map((p) => `<div class="temps-ph"><span class="small">${esc(phaseTxt(p.phase))}</span><span class="temps-bar"><span style="width:${Math.round((100 * p.moy) / max)}%"></span></span><span class="small"><strong>${sec(p.moy)}</strong> ${L('/ coup', '/ move')} (${p.n})</span></div>`).join('')}</div>
      <h4>${L('Mes plus longues réflexions', 'My longest thinks')}</h4>
      ${a.longs.length ? `<ul>${a.longs.map((m) => `<li><button type="button" class="small-btn" data-temps-ply="${m.i}" data-temps-s="${m.s}" data-temps-reste="${m.reste}">${L('♟ Voir', '♟ See')} ${moveNo(m.i)} ${fr(m.san)}</button> <strong>${sec(m.s)}</strong>${m.facile ? L(' — <span class="warn-text">coup simple</span> : la position n’a presque pas changé (perte &lt; 0,5 pion). Ce temps aurait servi plus tard.', ' — <span class="warn-text">simple move</span>: the position barely changed (loss &lt; 0.5 pawn). That time would have been useful later.') : m.loss != null && m.loss >= 120 ? L(' — et le coup était une erreur malgré la réflexion.', ' — and the move was a mistake despite the thinking.') : ''}</li>`).join('')}</ul>` : `<p class="small">${L(`Aucune réflexion de plus de ${sec(a.seuil)} : bon rythme.`, `No think longer than ${sec(a.seuil)}: good pace.`)}</p>`}
      <p class="muted tiny">${L('Temps tiré des pendules de la partie ; « coup simple » d’après l’analyse Stockfish de la partie.', 'Times taken from the game’s clocks; “simple move” according to the Stockfish analysis of the game.')}</p>
    </section>`;
  }

  listHtml() {
    const list = this.filtered();
    if (!this.games.length) return '';
    if (!list.length) return `<p class="muted pad">${L('Aucune partie pour cette cadence.', 'No games for this time control.')}</p>`;
    const aCorriger = new Set(vraiesErreurs(loadProgress()).map((x) => x.gameId));
    // Onglets par résultat (retour du 13 déc. : ne plus faire défiler toutes les parties) + 10 parties à la fois.
    const onglets = [
      ['toutes', L('Toutes', 'All'), () => true],
      ['victoire', L('Gagnées', 'Won'), (g) => g.outcome === 'victoire'],
      ['défaite', L('Perdues', 'Lost'), (g) => g.outcome === 'défaite'],
      ['nulle', L('Nulles', 'Drawn'), (g) => g.outcome === 'nulle'],
      ['temps', L('Au temps', 'On time'), (g) => !!g.finTemps],
    ].map(([id, lib, f]) => ({ id, lib, f, n: list.filter(f).length })).filter((o) => o.id === 'toutes' || o.n);
    const actif = onglets.find((o) => o.id === this.onglet) || onglets[0];
    const tous = list.filter(actif.f);
    const montrees = tous.slice(0, this.nVus || 10);
    const reste = tous.length - montrees.length;
    const barre = onglets.length > 1 ? `<div class="parties-onglets" role="tablist" aria-label="${L('Trier mes parties', 'Sort my games')}">${onglets.map((o) => `<button type="button" role="tab" data-onglet="${o.id}" aria-selected="${o === actif}">${o.lib} <span class="nb">${o.n}</span></button>`).join('')}</div>` : '';
    const plus = reste > 0 ? `<button type="button" class="parties-plus" data-parties-plus>${L(`Voir ${Math.min(reste, 10)} de plus (${reste} ${pl(reste, 'restante', 'restantes')})`, `Show ${Math.min(reste, 10)} more (${reste} left)`)}</button>` : '';
    return `${barre}<div class="games-list" data-onglet-actif="${actif.id}">${montrees.map((g) => {
      // Classement seulement s'il est connu (audit 24 déc. : « Boris Spassky (?) »).
      const [nOpp, eOpp] = g.color === 'w' ? [g.black, g.blackElo] : [g.white, g.whiteElo];
      const opp = `${nOpp || L('adversaire inconnu', 'unknown opponent')}${eOpp ? ` (${eOpp})` : ''}`;
      // Cadence avec le temps quand il est connu : « Blitz 3+2 ».
      const cad = g.tc?.initial ? ` ${Math.round(g.tc.initial / 60) || '½'}+${g.tc.increment || 0}` : '';
      const done = this.cache[g.id];
      return `<article class="card game-card ${g.id === this.selected ? 'selected' : ''}">
        <div class="game-top">${g.isNew ? `<span class="badge ok">${L('Nouveau', 'New')}</span> ` : ''}<span class="badge">${esc(siteTxt(g.site))}</span> <span class="badge">${esc(L(g.speed, { Rapide: 'Rapid', Classique: 'Classical', Correspondance: 'Correspondence' }[g.speed] || g.speed))}${cad}</span>
          <span class="res ${g.outcome === 'victoire' ? 'ok' : g.outcome === 'défaite' ? 'ko' : ''}">${esc(outcomeTxt(g.outcome))}</span>${g.finTemps === 'moi' ? L(' <span class="badge err" title="Partie perdue au temps">⌛ Perdue au temps</span>', ' <span class="badge err" title="Game lost on time">⌛ Lost on time</span>') : g.finTemps === 'adversaire' ? L(' <span class="badge" title="L’adversaire a perdu au temps">⌛ Gagnée au temps</span>', ' <span class="badge" title="The opponent lost on time">⌛ Won on time</span>') : ''}
          <span class="muted small">${new Date(g.date).toLocaleDateString(L('fr-FR', 'en-GB'))}</span></div>
        <p><span class="dot ${g.color}"></span> ${L(`${g.color === 'w' ? 'Blancs' : 'Noirs'} contre <strong>${esc(opp)}</strong> · ${Math.ceil(g.san.length / 2)} coups`, `${g.color === 'w' ? 'White' : 'Black'} against <strong>${esc(opp)}</strong> · ${Math.ceil(g.san.length / 2)} moves`)}</p>
        <p class="small muted">${esc(g.opening)}</p>
        <p class="small">${this.deviationText(g)}</p>
        <div class="actions">
          ${aCorriger.has(g.id) ? `<button type="button" class="primary" data-travailler="${esc(g.id)}">${L('🎯 Travailler mon erreur', '🎯 Work on my mistake')}</button>` : ''}
          <button type="button" class="${done || aCorriger.has(g.id) ? '' : 'primary'}" data-analyse="${esc(g.id)}">${done ? L('Voir l’analyse', 'See the analysis') : L('Analyser', 'Analyse')}</button>
          <button type="button" data-open="${esc(g.id)}">${L('Ouvrir sur l’échiquier', 'Open on the board')}</button>
          ${/^https:\/\//.test(g.url || "") ? `<a class="btn-link" href="${esc(g.url)}" target="_blank" rel="noopener">${L('Sur', 'On')} ${esc(g.site)}</a>` : ''}
        </div>
      </article>`;
    }).join('')}</div>${plus}`;
  }

  renderAnalysis() {
    const box = this.el.querySelector('[data-analysis]');
    if (!box) return;
    const g = this.games.find((x) => x.id === this.selected);
    if (!g) { box.innerHTML = ''; return; }
    const cached = this.cache[g.id];
    const head = `<h2>${L(`Analyse : ${g.color === 'w' ? 'Blancs' : 'Noirs'} contre ${esc(g.color === 'w' ? g.black : g.white)}`, `Analysis: ${g.color === 'w' ? 'White' : 'Black'} against ${esc(g.color === 'w' ? g.black : g.white)}`)} <span class="muted small">(${esc(siteTxt(g.site))}, ${esc(outcomeTxt(g.outcome))})</span></h2>`;
    if (!cached) {
      const pc = Math.round((g.progress || 0) * 100);
      box.innerHTML = `<div class="card">${head}
        ${g.error ? `<p class="errbox">${esc(g.error)}</p>` : g.paused
          ? `<p>${L('Analyse interrompue (le moteur a servi ailleurs).', 'Analysis paused (the engine was used elsewhere).')} <button type="button" data-resume>${L('Reprendre', 'Resume')}</button></p>`
          : `<p class="state"><span class="spinner"></span> ${L(`Stockfish analyse la partie : ${pc} %`, `Stockfish is analysing the game: ${pc}%`)}</p><div class="progress"><span style="width:${pc}%"></span></div>`}
        <p class="small">${this.deviationText(g)}</p></div>`;
      box.querySelector('[data-resume]')?.addEventListener('click', () => this.analyse(g));
      return;
    }
    const plies = analyseGame(g, cached.evals);
    const b = bilan(g, plies, g.deviation);
    const line = (p) => `${moveNo(p.i)} ${fr(p.san)}`;
    const ouv = resumeOuverture([...plies.map((p) => p.fenBefore), plies.at(-1)?.fenAfter].filter(Boolean), plies.map((p) => p.san));
    box.innerHTML = `<div class="card analysis-card">${head}
      <div class="ouverture-bilan" data-ouverture>${resumeOuvertureHtml(ouv, { camp: g.color })}</div>
      <p class="small">${this.deviationText(g)}</p>
      ${this.graphHtml(cached.evals, g.color)}
      ${this.revueHtml(g, cached)}
      ${b.errors.length && isPro() ? `<div class="ajout-partie" data-ajout-partie><p class="small">${L(`Tes erreurs principales : ${b.errors.length} ${pl(b.errors.length, 'position', 'positions')}.`, `Your main mistakes: ${b.errors.length} ${pl(b.errors.length, 'position', 'positions')}.`)}</p>${boutonAjoutHtml('partie', this.itemPartie(g), L('Revoir ces positions dans mon plan du jour', 'Review these positions in my daily plan'))}</div>` : ''}
      <details class="voir-plus bilan-plus" data-bilan-plus ${this.bilanPlus ?? window.matchMedia?.('(min-width: 721px)').matches ? 'open' : ''}>
        <summary>${L('Voir plus : moments clés, rapport détaillé, mon temps, tous les coups', 'See more: key moments, detailed report, my time, all moves')}</summary>
        <p class="small">${L(`${b.counts.gaffe} ${pl(b.counts.gaffe, 'gaffe', 'gaffes')} · ${b.counts.erreur} ${pl(b.counts.erreur, 'erreur', 'erreurs')} · ${b.counts.imprecision} ${pl(b.counts.imprecision, 'imprécision', 'imprécisions')}${b.avg != null ? ` · perte moyenne ${(b.avg / 100).toFixed(2).replace('.', ',')} pion/coup` : ''}`, `${b.counts.gaffe} ${pl(b.counts.gaffe, 'blunder', 'blunders')} · ${b.counts.erreur} ${pl(b.counts.erreur, 'mistake', 'mistakes')} · ${b.counts.imprecision} ${pl(b.counts.imprecision, 'inaccuracy', 'inaccuracies')}${b.avg != null ? ` · average loss ${(b.avg / 100).toFixed(2)} pawn/move` : ''}`)}</p>
        <h3>${L('Moments clés : qui prend l’avantage', 'Key moments: who takes the advantage')}</h3>
        ${this.momentsHtml(g, plies)}
        <h3>${L('Tes erreurs principales', 'Your main mistakes')}</h3>
        ${b.errors.length ? `<ul>${b.errors.map((p) => `<li><button type="button" class="link-btn" data-ply="${p.i}">${line(p)}</button> — ${esc(p.cls.label)}${L(' ; le moteur préférait ', '; the engine preferred ')}<strong>${fr(p.bestSan)}</strong> (${L('perte', 'loss')} ≈ ${dec((Math.min(p.loss, 1000) / 100).toFixed(1))})</li>`).join('')}</ul>` : `<p class="small muted">${L('Aucune erreur détectée à ce niveau d’analyse.', 'No mistake detected at this analysis depth.')}</p>`}
        ${this.tempsHtml(g, plies)}
        ${this.reportHtml(g, plies, b, cached)}
        <h3>${L('Coups', 'Moves')}</h3>
        <p class="moves-annot">${plies.map((p) => `<button type="button" class="m ${p.mover === g.color ? 'mine' : ''} ${p.cls ? 'c-' + p.cls.id : ''}" data-ply="${p.i}">${p.i % 2 === 0 ? `${p.i / 2 + 1}.` : ''}${fr(p.san)}${p.cls && p.mover === g.color ? p.cls.mark : ''}</button>`).join(' ')}</p>
        <p class="muted tiny">${L('Conseils tirés des calculs de l’ordinateur (Stockfish), sans IA.', 'Tips drawn from the computer’s calculations (Stockfish), without AI.')}</p>
      </details>
    </div>`;
    box.querySelector('[data-bilan-plus]').addEventListener('toggle', (ev) => { this.bilanPlus = ev.target.open; });
    brancherAjouts(box.querySelector('[data-ajout-partie]'), { partie: this.itemPartie(g) });
    const bel = box.querySelector('[data-review-board]');
    this.reviewBoard = new Board(bel, { piecesUrl: './pieces/', onMove: (m) => this.essaiRevue(m) });
    this.reviewBoard.setOrientation(g.color);
    this.lierRevue(g, plies, cached, box);
    box.querySelectorAll('[data-ply]').forEach((el) => el.addEventListener('click', () => {
      this.allerRevue(Number(el.dataset.ply));
      box.querySelector('[data-revue]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    box.querySelectorAll('[data-rejouer]').forEach((el) => el.addEventListener('click', () => this.rejouerMoment(g, plies, Number(el.dataset.rejouer))));
    // Plus longues réflexions : la position au moment où j'ai réfléchi, échiquier ramené à l'écran.
    box.querySelectorAll('[data-temps-ply]').forEach((el) => el.addEventListener('click', () => {
      this.showPly(g, plies, Number(el.dataset.tempsPly), { temps: { s: Number(el.dataset.tempsS), reste: Number(el.dataset.tempsReste) } });
      box.querySelector('[data-review-board]').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
    box.querySelectorAll('[data-exo]').forEach((el) => el.addEventListener('click', () => {
      this.showPly(g, plies, Number(el.dataset.exo), { exo: true });
      box.querySelector('[data-review-board]').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
    if (!ouv) chargerOuvertures().then(() => { const el = box.querySelector('[data-ouverture]'); if (el) el.innerHTML = resumeOuvertureHtml(resumeOuverture([...plies.map((p) => p.fenBefore), plies.at(-1)?.fenAfter].filter(Boolean), plies.map((p) => p.san)), { camp: g.color }); });
    box.querySelector('[data-ouverture]')?.addEventListener('click', (ev) => {
      const f = ev.target.closest('[data-ouv-fiche]');
      if (f) window.dispatchEvent(new CustomEvent('ouvrir-fiche', { detail: f.dataset.ouvFiche }));
      const t = ev.target.closest('[data-ouv-entrainer]');
      if (t) demanderEntrainement({ type: 'fiche', id: t.dataset.ouvEntrainer });
    });
    if (!cached.deep) this.deepen(g);
  }

  // ---------- Revue coup par coup « comme un coach » (2026-12-10, revue-core.js) ----------
  revueHtml(g, cached) {
    const b = bilan(g, analyseGame(g, cached.evals), g.deviation);
    return `<section class="revue" data-revue>
      <div class="revue-resume" data-revue-resume></div>
      ${this.tempsRevueHtml(g, analyseGame(g, cached.evals))}
      ${b.pistes.length ? `<div class="revue-lecons"><h3>${L('Tes leçons de la partie', 'Your lessons from this game')}</h3><ol>${b.pistes.map((x) => `<li>${esc(x.text)}</li>`).join('')}</ol></div>` : ''}
      <div class="revue-grille">
        <div class="revue-gauche">
          <div class="board-wrap" data-review-board></div>
          <div class="revue-nav" role="group" aria-label="${L('Avancer dans la partie', 'Step through the game')}">
            <button type="button" data-rv="debut" aria-label="${L('Début', 'Start')}">«</button>
            <button type="button" data-rv="prec" aria-label="${L('Coup précédent', 'Previous move')}">‹</button>
            <span class="revue-compteur" data-rv-compteur></span>
            <button type="button" data-rv="suiv" aria-label="${L('Coup suivant', 'Next move')}">›</button>
            <button type="button" data-rv="fin" aria-label="${L('Fin', 'End')}">»</button>
          </div>
        </div>
        <div class="revue-droite">
          <div class="revue-bulle" data-revue-bulle aria-live="polite"></div>
          <p class="small muted" data-review-caption></p>
          <button type="button" class="revue-faute" data-rv="faute">${L('Aller à ma prochaine erreur', 'Go to my next mistake')}</button>
        </div>
      </div>
    </section>`;
  }

  // Le temps en une ou deux phrases (parties avec pendule) : chute au temps, plus longue réflexion, temps restant.
  tempsRevueHtml(g, plies) {
    const a = g.clocks?.length && g.tc ? analyseTemps(g, plies) : null;
    if (!a) return '';
    const sec = (x) => `${dec(x.toFixed(1))} s`;
    const l = a.longs[0];
    const fin = a.finTemps === 'moi'
      ? `<b>${L('Tu as perdu au temps', 'You lost on time')}</b>${a.perduAvecAvantage ? L(' alors que tu avais l’avantage', ' while you had the advantage') : ''}.`
      : a.resteFin != null ? L(`Il te restait ${sec(a.resteFin)} à la fin.`, `You had ${sec(a.resteFin)} left at the end.`) : '';
    const long = l ? ` ${L('Ta plus longue réflexion :', 'Your longest think:')} <button type="button" class="link-btn" data-ply="${l.i}">${sec(l.s)} ${L('sur', 'on')} ${moveNo(l.i)} ${fr(l.san)}</button>${l.facile ? L(' (c’était un bon coup).', ' (it was a good move).') : '.'}` : '';
    return `<p class="revue-temps" data-revue-temps>⏱ ${fin}${long} ${L(`En moyenne : ${sec(a.moy)} par coup.`, `On average: ${sec(a.moy)} per move.`)}</p>`;
  }

  lierRevue(g, plies, cached, box) {
    const calculer = () => notesRevue(g, cached.evals, { ouv: ouverturesPretes(), elite: this.elite || null });
    this.revue = { g, plies, notes: calculer(), i: 0, essai: false, box };
    const k = prochaineFaute(this.revue.notes);
    box.querySelectorAll('[data-rv]').forEach((el) => el.addEventListener('click', () => this.actionRevue(el.dataset.rv)));
    box.querySelector('[data-revue-bulle]').addEventListener('click', (ev) => {
      const a = ev.target.closest('[data-rv]');
      if (a) this.actionRevue(a.dataset.rv);
    });
    this.resumeRevue();
    this.allerRevue(k >= 0 ? k : 0);
    // Coups de théorie et données Élite : chargés à la demande, puis les phrases sont recalculées.
    const maj = () => { if (this.revue?.g !== g) return; this.revue.notes = calculer(); this.resumeRevue(); this.allerRevue(this.revue.i); };
    if (!ouverturesPretes()) chargerOuvertures().then(maj).catch(() => {});
    if (this.elite === undefined) {
      this.elite = null;
      loadElite().then((r) => { this.elite = r?.status === 'ok' ? r.data : null; if (this.elite) maj(); }).catch(() => {});
    }
    if (!this._clavierRevue) {
      this._clavierRevue = true;
      document.addEventListener('keydown', (ev) => {
        if (!this.revue?.box?.isConnected || !this.visible() || /input|textarea|select/i.test(ev.target?.tagName || '')) return;
        if (ev.key === 'ArrowRight') { this.actionRevue('suiv'); ev.preventDefault(); }
        if (ev.key === 'ArrowLeft') { this.actionRevue('prec'); ev.preventDefault(); }
      });
    }
  }

  resumeRevue() {
    const r = this.revue; const el = r?.box.querySelector('[data-revue-resume]');
    if (!el) return;
    const c = compteMesCoups(r.notes);
    const NOMS = [
      ['meilleur', L('meilleurs coups', 'best moves'), L('meilleur coup', 'best move')], ['bon', L('bons coups', 'good moves'), L('bon coup', 'good move')],
      ['theorie', L('coups de théorie', 'book moves'), L('coup de théorie', 'book move')], ['imprecision', L('imprécisions', 'inaccuracies'), L('imprécision', 'inaccuracy')],
      ['erreur', L('erreurs', 'mistakes'), L('erreur', 'mistake')], ['gaffe', L('gaffes', 'blunders'), L('gaffe', 'blunder')],
    ];
    el.innerHTML = `<h3>${L('Tes coups dans cette partie', 'Your moves in this game')}</h3><div class="revue-chips">${NOMS.filter(([id]) => c[id]).map(([id, plur, sing]) => `<span class="rv-chip rv-${id}"><b>${c[id]}</b> ${c[id] > 1 ? plur : sing}</span>`).join('')}</div>`;
  }

  actionRevue(a) {
    const r = this.revue; if (!r) return;
    const n = r.g.san.length;
    if (a === 'debut') this.allerRevue(0);
    else if (a === 'prec') this.allerRevue(Math.max(0, r.i - 1));
    else if (a === 'suiv') this.allerRevue(Math.min(n - 1, r.i + 1));
    else if (a === 'fin') this.allerRevue(n - 1);
    else if (a === 'faute') { const k = prochaineFaute(r.notes, r.i); if (k >= 0) this.allerRevue(k); }
    else if (a === 'essai') this.lancerEssai();
    else if (a === 'solution') this.allerRevue(r.i);
  }

  allerRevue(i) {
    const r = this.revue; if (!r) return;
    const p = r.plies[i];
    if (!p) return;
    r.i = i; r.essai = false;
    const note = r.notes[i];
    const fenAvant = p.fenBefore || note?.fenAvant;
    const uci = p.uci || note?.uci;
    if (fenAvant) {
      this.reviewBoard.setPosition(new Chess(fenAvant), { lastMove: i > 0 && r.plies[i - 1].uci ? { from: r.plies[i - 1].uci.slice(0, 2), to: r.plies[i - 1].uci.slice(2, 4) } : null });
      const faute = estFaute(note);
      const arrows = uci ? [{ from: uci.slice(0, 2), to: uci.slice(2, 4), kind: faute ? 'threat' : 'best' }] : [];
      if (note?.mieuxUci) arrows.push({ from: note.mieuxUci.slice(0, 2), to: note.mieuxUci.slice(2, 4), kind: 'best' });
      this.reviewBoard.setArrows(arrows);
    }
    const coup = `${moveNo(i)} ${fr(r.g.san[i])}`;
    const bulle = r.box.querySelector('[data-revue-bulle]');
    bulle.className = `revue-bulle rv-${note?.id || 'aucun'}${note?.adversaire ? ' rv-adv' : ''}`;
    bulle.innerHTML = note
      ? `<p class="rv-tete"><span class="rv-label">${esc(note.label)}</span><b class="rv-coup">${esc(coup)}</b></p>
        ${note.phrase ? `<p class="rv-phrase">${esc(note.phrase)}</p>` : ''}
        ${note.mieux ? `<p class="rv-mieux">${L(`Il fallait jouer <b>${esc(note.mieux)}</b> (flèche verte).`, `You should have played <b>${esc(note.mieux)}</b> (green arrow).`)}</p>
          <div class="rv-actions"><button type="button" class="primary" data-rv="essai">${L('Trouve le bon coup toi-même', 'Find the right move yourself')}</button></div>` : ''}`
      : `<p class="rv-tete"><b class="rv-coup">${esc(coup)}</b></p><p class="rv-phrase muted">${L('Pas d’évaluation pour ce coup.', 'No evaluation for this move.')}</p>`;
    const t = r.g.clocks?.length && r.g.tc ? tempsParCoup(r.g)?.[i] : null;
    if (t != null && note?.moi) bulle.insertAdjacentHTML('beforeend', `<p class="rv-temps small muted">${L(`⏱ ${dec(t.toFixed(1))} s de réflexion`, `⏱ ${t.toFixed(1)} s of thinking`)}</p>`);
    const cap = r.box.querySelector('[data-review-caption]');
    if (cap) cap.textContent = '';
    r.box.querySelector('[data-rv-compteur]').textContent = `${i + 1} / ${r.g.san.length}`;
    r.box.querySelector('[data-rv="prec"]').disabled = i === 0;
    r.box.querySelector('[data-rv="debut"]').disabled = i === 0;
    r.box.querySelector('[data-rv="suiv"]').disabled = i >= r.g.san.length - 1;
    r.box.querySelector('[data-rv="fin"]').disabled = i >= r.g.san.length - 1;
    this.el.querySelectorAll('.moves-annot .m').forEach((b) => b.classList.toggle('current', Number(b.dataset.ply) === i));
  }

  // « Trouve le bon coup » : même position, sans flèche ; seul le coup calculé par Stockfish est validé.
  lancerEssai() {
    const r = this.revue; const note = r?.notes[r.i];
    if (!note?.mieuxUci) return;
    r.essai = true;
    this.reviewBoard.setPosition(new Chess(note.fenAvant), { interactive: true });
    this.reviewBoard.setArrows([]);
    const camp = new Chess(note.fenAvant).turn() === 'w' ? L('les Blancs', 'White') : L('les Noirs', 'Black');
    r.box.querySelector('[data-revue-bulle]').innerHTML = `<p class="rv-tete"><span class="rv-label">${L('À toi', 'Your turn')}</span></p>
      <p class="rv-phrase">${L(`Trouve le meilleur coup pour ${camp}.`, `Find the best move for ${camp}.`)}</p>
      <div class="rv-actions"><button type="button" data-rv="solution">${L('Voir la solution', 'Show the solution')}</button></div>`;
  }

  essaiRevue({ from, to, promotion }) {
    const r = this.revue; const note = r?.notes[r.i];
    if (!r?.essai || !note?.mieuxUci) return;
    const uci = from + to + (promotion || '');
    const bulle = r.box.querySelector('[data-revue-bulle]');
    if (uci === note.mieuxUci || uci === note.mieuxUci.slice(0, 4) && !note.mieuxUci[4]) {
      r.essai = false;
      const c = new Chess(note.fenAvant); c.move({ from, to, promotion });
      this.reviewBoard.setPosition(c, { lastMove: { from, to } });
      bulle.innerHTML = `<p class="rv-tete"><span class="rv-label">${L('Bravo ✔', 'Well done ✔')}</span></p>
        <p class="rv-phrase">${L(`C’est bien ${esc(note.mieux)}, le coup choisi par Stockfish.`, `It is indeed ${esc(note.mieux)}, the move Stockfish picks.`)}</p>
        <div class="rv-actions"><button type="button" class="primary" data-rv="faute">${L('Ma prochaine erreur', 'My next mistake')}</button><button type="button" data-rv="suiv">${L('Coup suivant', 'Next move')}</button></div>`;
    } else {
      this.reviewBoard.setPosition(new Chess(note.fenAvant), { interactive: true });
      this.reviewBoard.flashError(to);
      bulle.querySelector('.rv-phrase').textContent = L('Pas celui-là. Réessaie, ou regarde la solution.', 'Not that one. Try again, or look at the solution.');
    }
  }

  // Moments clés (occasion manquée / avantage donné / cadeau adverse), avec qui a l'avantage et son ampleur.
  momentsHtml(g, plies) {
    const ms = momentsCles(g, plies);
    if (!ms.length) return `<p class="small muted">${L('Aucun basculement majeur : l’avantage n’a pas changé de camp sur une erreur.', 'No major swing: the advantage never changed sides on a mistake.')}</p>`;
    const VOUS_AVIEZ = { leger: L('un léger avantage', 'a slight edge'), net: L('un net avantage', 'a clear advantage'), decisif: L('un avantage décisif', 'a decisive advantage') };
    const TYPE = {
      donne: L('⚠ Avantage donné', '⚠ Advantage given away'),
      occasion: L('💡 Occasion manquée', '💡 Missed opportunity'),
      cadeau: L('🎁 Erreur de l’adversaire', '🎁 Opponent’s mistake'),
    };
    return `<ul class="moments">${ms.map((m) => {
      const coup = `<button type="button" class="link-btn" data-ply="${m.i}">${moveNo(m.i)} ${fr(m.san)}</button>`;
      const chiffres = `<span class="muted">(${esc(evalTxt(m.avant))} → ${esc(evalTxt(m.apres))})</span>`;
      let detail;
      if (m.type === 'cadeau') {
        detail = L(`${avantageTxt(m.apres)} ${chiffres}. `, `${avantageTxt(m.apres)} ${chiffres}. `)
          + (m.saisi === true ? L('Tu en as profité ✔', 'You took advantage of it ✔') : m.saisi === false ? L(`Tu ne l’as pas exploitée : ${moveNo(m.i + 1)} ${fr(m.suite)} rendait une partie de l’avantage.`, `You did not exploit it: ${moveNo(m.i + 1)} ${fr(m.suite)} gave part of it back.`) : '');
      } else {
        const ctx = m.apresCadeau ? L(' juste après une erreur adverse', ' right after an opponent’s mistake') : '';
        detail = (m.type === 'donne'
          ? L(`Après ton coup${ctx}, ${avantageTxt(m.apres)} ${chiffres}.`, `After your move${ctx}, ${avantageTxt(m.apres)} ${chiffres}.`)
          : L(`Tu avais ${VOUS_AVIEZ[avantage(m.avant)?.ampleur] || 'l’avantage'}${ctx} ; après ton coup : ${avantageTxt(m.apres)} ${chiffres}.`, `You had ${VOUS_AVIEZ[avantage(m.avant)?.ampleur] || 'the advantage'}${ctx}; after your move: ${avantageTxt(m.apres)} ${chiffres}.`))
          + (m.explication ? ` ${esc(m.explication)}` : '')
          + (positionMoment(g, plies, m) ? ` <button type="button" class="small-btn" data-rejouer="${m.i}">${L('🎯 Rejouer ce moment', '🎯 Replay this moment')}</button>` : '');
      }
      return `<li class="moment-${m.type}"><strong>${TYPE[m.type]}</strong> · ${coup} (${m.mover === g.color ? L('toi', 'you') : L('adversaire', 'opponent')})<br>${detail}</li>`;
    }).join('')}</ul>`;
  }

  // « Rejouer ce moment » : la position part dans « Positions de mes parties » (Entraînement).
  rejouerMoment(g, plies, i) {
    if (!isPro()) { openPaywall({ reason: L('« Positions de mes parties »', '“Positions from my games”') }); return; }
    const m = momentsCles(g, plies, 99).find((x) => x.i === i);
    const pos = m && positionMoment(g, plies, m);
    if (!pos) return;
    const p = loadProgress();
    recordMoment(p, { gameId: g.id, ply: i, date: g.date, pos, opp: g.color === 'w' ? g.black : g.white, url: g.url });
    saveProgress(p);
    demanderEntrainement({ type: 'reelle', gameId: `${g.id}#${i}` });
  }

  reportHtml(g, plies, b, cached) {
    const r = rapport(g, plies, b, g.deviation, cached.deep || {});
    const at = (i, label) => `<button type="button" class="link-btn" data-ply="${i}">${label}</button>`;
    const pending = !cached.deep ? `<p class="state small"><span class="spinner"></span> ${L('Stockfish approfondit tes erreurs (variantes « ce qui aurait pu se passer »)…', 'Stockfish is looking deeper into your mistakes (“what could have happened” lines)…')}</p>` : '';
    return `<section class="card report" data-report>
      <h3>${L('📝 Rapport détaillé', '📝 Detailed report')}</h3>
      <p class="report-note ${r.note.ton ? 'note-' + r.note.ton : ''}"><strong>${esc(r.note.titre)}.</strong> ${esc(r.synthese)}</p>
      <h4>${L('Déroulement', 'How the game went')}</h4>
      <ul>${r.phases.map((x) => `<li><strong>${esc(phaseTxt(x.phase)[0].toUpperCase() + phaseTxt(x.phase).slice(1))}</strong>${L(' : ', ': ')}${esc(x.avis)}${x.coups ? ` <span class="muted" data-tech>(${L(`${x.coups} coups${x.loss != null ? `, perte moyenne ${(x.loss / 100).toFixed(2).replace('.', ',')}` : ''}`, `${x.coups} moves${x.loss != null ? `, average loss ${(x.loss / 100).toFixed(2)}` : ''}`)})</span>` : ''}</li>`).join('')}</ul>
      <h4>${L('✔ Tes bons coups', '✔ Your good moves')}</h4>
      ${r.bons.length ? `<ul>${r.bons.map((x) => `<li>${at(x.i, '▸')} ${esc(x.text)}</li>`).join('')}</ul>` : `<p class="small muted">${L('Pas de coup marquant détecté (aucune erreur adverse à sanctionner, ou pas de longue série sans faute).', 'No standout move detected (no opponent mistake to punish, or no long streak without errors).')}</p>`}
      <h4>${L('✘ Tes erreurs, expliquées', '✘ Your mistakes, explained')}</h4>
      ${pending}
      ${r.erreurs.length ? r.erreurs.map((e) => `<div class="report-err">
        <p><strong>${at(e.i, esc(e.coup))}</strong> — ${esc(e.cls.label)} (${esc(phaseTxt(e.phase))}).<span data-tech> ${L('Évaluation pour toi : ', 'Evaluation for you: ')}${esc(e.avant)} → <strong>${esc(e.apres)}</strong> (${L(`perte ≈ ${esc(e.perte)} pion${e.perte === '1,0' ? '' : 's'}`, `loss ≈ ${esc(e.perte)} pawn${e.perte === '1.0' ? '' : 's'}`)}).</span></p>
        ${e.pourquoi.length ? `<p><strong>${L('Pourquoi :', 'Why:')}</strong> ${esc(e.pourquoi.join(L(' ; ', '; ')))}.</p>` : ''}
        ${e.refutation ? `<p><strong>${L('Ce qui pouvait suivre :', 'What could follow:')}</strong> <span class="line">${esc(e.refutation)}</span>${e.refutationEval ? `<span data-tech> → ${esc(e.refutationEval)}${L(' pour toi', ' for you')}</span>` : ''}.</p>` : ''}
        <p><strong>${L('Le meilleur coup :', 'The best move:')}</strong> ${esc(e.meilleurCoup)}${e.meilleureLigne ? `${L(', par exemple ', ', for example ')}<span class="line">${esc(e.meilleureLigne)}</span>` : ''}<span data-tech> → ${esc(e.meilleureEval)}${L(' pour toi', ' for you')}</span>${e.gains.length ? ` (${esc(e.gains.join(', '))})` : ''}.</p>
      </div>`).join('') : `<p class="small muted">${L('Aucune erreur détectée à ce niveau d’analyse. 👏', 'No mistake detected at this analysis depth. 👏')}</p>`}
      ${r.occasions.length ? `<h4>${L('💡 Occasions manquées', '💡 Missed opportunities')}</h4><ul>${r.occasions.map((x) => `<li>${at(x.i, '▸')} ${esc(x.text)}</li>`).join('')}</ul>` : ''}
      <h4>${L('🧠 À retenir pour la prochaine partie', '🧠 Remember for your next game')}</h4>
      <ul>${r.aRetenir.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${r.exercices.length ? `<h4>${L('🎯 Exercices sur tes positions', '🎯 Exercises from your positions')}</h4><ul>${r.exercices.map((x) => `<li><button type="button" class="link-btn" data-exo="${x.i}">${esc(x.text)}</button></li>`).join('')}</ul>` : ''}
      <p class="muted tiny">${L('Rapport rédigé automatiquement à partir des calculs de Stockfish (évaluations et variantes) et des règles du jeu (chess.js), sans IA. Les variantes sont des calculs du moteur, pas des certitudes sur ce qu’aurait joué ton adversaire.', 'Report written automatically from Stockfish calculations (evaluations and lines) and the rules of the game (chess.js), without AI. The lines are engine calculations, not certainties about what your opponent would have played.')}</p>
    </section>`;
  }

  showPly(g, plies, i, { exo = false, temps = null } = {}) {
    const p = plies[i];
    if (!p || !p.fenBefore) return;
    if (exo) {
      // Exercice : position seule, sans flèche ni solution.
      this.reviewBoard.setPosition(new Chess(p.fenBefore), { lastMove: null });
      this.reviewBoard.setArrows([]);
      const cap = this.el.querySelector('[data-review-caption]');
      if (cap) cap.innerHTML = L(`🎯 Exercice : ${p.mover === 'w' ? 'les Blancs' : 'les Noirs'} jouent. Trouve le meilleur coup, puis touche <button type="button" class="link-btn" data-sol="${i}">voir la solution</button>.`, `🎯 Exercise: ${p.mover === 'w' ? 'White' : 'Black'} to play. Find the best move, then tap <button type="button" class="link-btn" data-sol="${i}">show the solution</button>.`);
      cap?.querySelector('[data-sol]')?.addEventListener('click', () => this.showPly(g, plies, i));
      return;
    }
    this.reviewBoard.setPosition(new Chess(p.fenBefore), { lastMove: i > 0 ? { from: plies[i - 1].uci?.slice(0, 2), to: plies[i - 1].uci?.slice(2, 4) } : null });
    const arrows = [{ from: p.uci.slice(0, 2), to: p.uci.slice(2, 4), kind: 'threat' }];
    if (p.bestUci) arrows.push({ from: p.bestUci.slice(0, 2), to: p.bestUci.slice(2, 4), kind: 'best' });
    this.reviewBoard.setArrows(arrows);
    const cap = this.el.querySelector('[data-review-caption]');
    if (cap) {
      cap.innerHTML = L(`Avant ${moveNo(i)} ${fr(p.san)} (${p.mover === g.color ? 'toi' : 'adversaire'}) : évaluation ${esc(formatScore({ type: 'cp', value: p.cpBefore }))}`, `Before ${moveNo(i)} ${fr(p.san)} (${p.mover === g.color ? 'you' : 'opponent'}): evaluation ${esc(formatScore({ type: 'cp', value: p.cpBefore }))}`)
        + (p.bestSan ? L(` · meilleur coup : <strong>${fr(p.bestSan)}</strong>`, ` · best move: <strong>${fr(p.bestSan)}</strong>`) : L(' · coup joué = meilleur coup du moteur', ' · move played = engine’s best move'))
        + (p.cls ? ` · <strong>${esc(p.cls.label)}</strong>` : '');
      if (temps) {
        const sec = (x) => `${dec(x.toFixed(1))} s`;
        // Pendule avant le coup = pendule après le coup + temps passé − incrément.
        const avant = temps.reste + temps.s - (g.tc?.increment || 0);
        cap.innerHTML = `<span class="temps-cap">${L(`⏱ <strong>Tu as réfléchi ${sec(temps.s)} ici</strong> (il te restait ${sec(Math.max(0, avant))} avant ce coup). Flèche rouge : ton coup ; verte : celui du moteur.`, `⏱ <strong>You thought for ${sec(temps.s)} here</strong> (you had ${sec(Math.max(0, avant))} left before this move). Red arrow: your move; green: the engine’s.`)}</span><br>${cap.innerHTML}`
          + (this.openLine ? `<br><button type="button" class="small-btn" data-temps-moteur>${L('▶ Analyser cette position sur l’échiquier', '▶ Analyse this position on the board')}</button>` : '');
        cap.querySelector('[data-temps-moteur]')?.addEventListener('click', () => this.openLine(g.san.slice(0, i), g.color, L(`ta partie contre ${g.color === 'w' ? g.black : g.white}, avant ${moveNo(i)} ${sanFr(p.san)}`, `your game against ${g.color === 'w' ? g.black : g.white}, before ${moveNo(i)} ${sanFr(p.san)}`)));
      }
    }
    this.el.querySelectorAll('.moves-annot .m').forEach((b) => b.classList.toggle('current', Number(b.dataset.ply) === i));
  }

  graphHtml(evals, color) {
    const w = 600; const h = 90;
    const pts = evals.map((e, i) => {
      const v = Math.max(-500, Math.min(500, e?.cp ?? 0));
      return `${((i / Math.max(1, evals.length - 1)) * w).toFixed(1)},${(h / 2 - (v / 500) * (h / 2 - 4)).toFixed(1)}`;
    }).join(' ');
    return `<svg class="eval-graph" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="${L('Qui menait, coup après coup (en haut : les Blancs)', 'Who was ahead, move after move (top: White)')}">
      <rect x="0" y="0" width="${w}" height="${h / 2}" class="g-white"/><rect x="0" y="${h / 2}" width="${w}" height="${h / 2}" class="g-black"/>
      <polyline points="${pts}" class="g-line"/></svg>
      <p class="muted tiny">${L(`Courbe d’évaluation Stockfish (haut : avantage Blancs, bas : avantage Noirs) — tu as les ${color === 'w' ? 'Blancs' : 'Noirs'}.`, `Stockfish evaluation graph (top: White advantage, bottom: Black advantage) — you have ${color === 'w' ? 'White' : 'Black'}.`)}</p>`;
  }

  // Bandeau Lichess : connecté (pseudo, se déconnecter) ou bouton de connexion.
  lichessHtml() {
    const tok = this.getToken();
    const msg = this.authMsg ? `<p class="small ${this.authMsg.startsWith('✔') ? 'ok-text' : 'error-text'}" data-lichess-msg>${esc(this.authMsg)}</p>` : '';
    if (tok) {
      const qui = this.prefs.lichessConnecte || this.prefs.lichess;
      return `<div class="lichess-auth ok" data-lichess-auth>${L('✔ Lichess connecté', '✔ Lichess connected')}${qui ? `${L(' : ', ': ')}<strong>${esc(qui)}</strong>` : ''} <button type="button" class="link-btn" data-lichess-logout>${L('Se déconnecter', 'Log out')}</button>${msg}</div>`;
    }
    return `<div class="lichess-auth" data-lichess-auth><button type="button" data-lichess-login>${L('♞ Se connecter avec Lichess', '♞ Log in with Lichess')}</button>
      <p class="muted small">${L('Nécessaire pour charger tes parties Lichess. Connexion officielle sur lichess.org : ton mot de passe n’est jamais vu par l’appli.', 'Required to load your Lichess games. Official login on lichess.org: your password is never seen by the app.')}</p>${msg}</div>`;
  }

  bind() {
    brancherAjouts(this.el.querySelector('[data-theorie]'), this.ajoutsItems || {});
    brancherAjouts(this.el.querySelector('[data-retenir-theorie]'), this.retenir || {});
    this.el.querySelector('[data-games-roue]')?.addEventListener('click', () => { this.panneauOuvert = !this.panneauOuvert; this.render(); });
    this.el.querySelector('[data-actualiser]')?.addEventListener('click', () => this.importAll());
    this.el.querySelector('[data-games-detail]')?.addEventListener('toggle', (ev) => { this.detailOuvert = ev.currentTarget.open; });
    this.el.querySelectorAll('[data-theorie-voir]').forEach((el) => el.addEventListener('click', () => {
      const t = bilanTheorie(this.filtered()).trous.filter(trouValide)[Number(el.dataset.theorieVoir)];
      if (t) this.openLine?.(t.san, t.color, L('un coup que tes leçons ne prévoient pas', 'a move your lessons don’t cover'));
    }));
    this.el.querySelectorAll('[data-faiblesses-routine]').forEach((b) => b.addEventListener('click', () => this.faiblessesVersRoutine()));
    this.el.querySelector('[data-games-reglages]')?.addEventListener('toggle', (ev) => { this.reglagesOuverts = ev.currentTarget.open; });
    this.el.querySelector('[data-lichess-login]')?.addEventListener('click', () => connecterLichess('#/parties'));
    this.el.querySelector('[data-lichess-logout]')?.addEventListener('click', async () => {
      await deconnecterLichess(this.getToken());
      this.setToken('');
      delete this.prefs.lichessConnecte;
      save(PREFS, this.prefs);
      this.authMsg = L('Déconnecté de Lichess sur cet appareil.', 'Logged out of Lichess on this device.');
      this.render();
    });
    this.el.querySelectorAll('[data-p]').forEach((inp) => inp.addEventListener('change', () => {
      this.prefs[inp.dataset.p] = inp.value.trim();
      save(PREFS, this.prefs);
      if (inp.dataset.p === 'speed') this.render();
    }));
    this.el.querySelector('[data-ouvrir-pgn]')?.addEventListener('click', () => {
      const d = this.el.querySelector('.pgn-paste');
      if (!d) return;
      d.open = true; this.pgnOpen = true;
      d.scrollIntoView({ behavior: 'smooth', block: 'start' });
      d.querySelector('textarea')?.focus({ preventScroll: true });
    });
    this.el.querySelector('[data-import]').addEventListener('click', () => {
      this.el.querySelectorAll('[data-p]').forEach((inp) => { this.prefs[inp.dataset.p] = inp.value.trim(); });
      save(PREFS, this.prefs);
      this.importAll();
    });
    this.el.querySelectorAll('[data-onglet]').forEach((b) => b.addEventListener('click', () => {
      this.onglet = b.dataset.onglet; this.nVus = 10;
      this.render();
      this.el.querySelector(`[data-onglet="${b.dataset.onglet}"]`)?.focus({ preventScroll: true });
    }));
    this.el.querySelector('[data-parties-plus]')?.addEventListener('click', () => {
      this.nVus = (this.nVus || 10) + 10;
      const y = window.scrollY; this.render(); window.scrollTo(0, y);
    });
    this.el.querySelectorAll('[data-travailler]').forEach((b) => b.addEventListener('click', () => {
      if (!isPro()) { openPaywall({ reason: L('« Positions de mes parties »', '“Positions from my games”') }); return; }
      demanderEntrainement({ type: 'reelle', gameId: b.dataset.travailler });
    }));
    this.el.querySelectorAll('[data-analyse]').forEach((b) => b.addEventListener('click', () => {
      const g = this.games.find((x) => x.id === b.dataset.analyse);
      if (!g) return;
      if (this.cache[g.id]) { this.selected = g.id; this.render(); } else this.analyse(g);
      this.el.querySelector('[data-analysis]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    this.el.querySelector('[data-pgn-go]')?.addEventListener('click', () => this.pastePgn());
    this.el.querySelectorAll('[data-pgn-camp]').forEach((b) => b.addEventListener('click', () => this.pastePgn(b.dataset.pgnCamp)));
    this.el.querySelector('[data-pgn-line]')?.addEventListener('click', () => {
      const a = this.pgnAlert;
      if (a?.ligne) this.openLine?.(a.ligne, a.color, a.bouton === L('Voir la réfutation', 'Show the refutation') ? L('la réfutation de la leçon', 'the line’s refutation') : L('le coup de la leçon', 'the line’s move'));
    });
    this.el.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
      const g = this.games.find((x) => x.id === b.dataset.open);
      if (g) this.openGame(g);
    }));
  }
}
