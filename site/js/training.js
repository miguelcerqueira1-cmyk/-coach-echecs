// Page « Entraînement » : l'application joue l'adversaire, l'utilisateur doit trouver
// le coup de son répertoire. Coups adverses tirés des parties Lichess du niveau choisi
// (fréquences réelles, coups loufoques compris) ou, à défaut, des fiches du répertoire.
// Les coups hors répertoire sont jugés par Stockfish (perte d'évaluation).
import { disponible3D, rejouer3D } from './piege3d.js';
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { START_FEN } from './lines.js';
import { sanFr, formatScore } from './analysis.js';
import {
  buildTree, key, weightedPick, verdict, VERDICT_TEXT, cpFrom, cardsFor, schedule, pickCards, revisionStats, revisionsReste, noterRevisionJour, PLAFOND_REVISION, estCorrection, correctionsDues,
} from './training-core.js';
import { DrillRunner } from './drills.js';
import { trashDrill } from './drills-core.js';
import { isPro, canOpenFiche, openPaywall, RUSH_GRATUITS } from './pro.js';
import { LIMITES, restant as resteQuota, compter as compterQuota } from './quota-core.js';
import { profHtml, profSvg } from './prof.js';
import { AMIS, amiDe } from './amis-core.js';
import { VERSIONS as MIGUELS, versionDe, niveauxOuverts, debloquee as miguelOuvert, lire as lireMiguel, niveauDepart } from './miguel-core.js';
import { prendreDemande } from './demande-entrainement.js';
import { charger as chargerRush, enregistrer as enregistrerRush, partiesDuJour } from './rush-core.js';
import { svgIcone } from './icones.js';
import { initialiser as initXp, enregistrer as enregistrerXp, verifierBadges, BADGES } from './succes-core.js';
import { sons } from './sons.js';
import { plateauHtml, flecheSvg } from './vitrine-core.js';

// Aperçus des thèmes de problèmes (scripts/problemes-apercus.mjs) : un seul chargement.
let _apercus = null;
const apercusProblemes = () => (_apercus ??= fetch('./data/problemes-apercus.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
// Problème du jour (scripts/problemes-jour.mjs) : une année de problèmes, chargée une fois.
let _jour;
const problemesJour = () => (_jour ??= fetch('./data/problemes-jour.json').then((r) => (r.ok ? r.json() : {})).then((d) => d.problemes || []).catch(() => []));
import { positionsDepart, bilanDepart, charger as chargerDepart, enregistrer as enregistrerDepart } from './depart-core.js';
import { PuzzleRunner } from './puzzles.js';
import { TesteRunner } from './teste.js';
import { PuzzleRushRunner, nomMode as nomModeRush } from './puzzle-rush.js';
import { DrapeauRunner, reserve as reserveDrapeau, nomCategorie as nomCatDrapeau, sousCategorie as sousCatDrapeau } from './drapeau.js';
import { CATEGORIES as CATS_DRAPEAU, TEMPS as TEMPS_DRAPEAU, serie as serieDrapeau, lire as lireDrapeau } from './drapeau-core.js';
import { MODES as MODES_RUSH, lire as lireRushPuzzles } from './puzzle-rush-core.js';
import { boutonAjoutHtml, brancherAjouts } from './ajouts.js';
import { FinaleRunner, chargerFinales } from './finales.js';
import { MilieuRunner } from './milieu.js';
import { fichesMilieu, chargerMilieu } from './milieu-core.js';
import { THEMES_MILIEU, fichesParTheme } from './milieu-themes.js';
import FINALES_FR from '../data/finales.js';
import { langue, pl } from './i18n.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const LOC = langue() === 'en' ? 'en-GB' : 'fr-FR';

// Finales dans la langue de l'interface (titre et méthode).
const FINALES = FINALES_FR.map((f) => (langue() === 'en' && f.en ? { ...f, ...f.en } : f));
import { sousTitreMenu as erSousTitre, vueHtml as erVueHtml, analyserDernieres as erAnalyser, ErreursRunner, aFaire as erAFaire, lire as erLire } from './erreurs.js';
import { sousTitreMenu as rvSousTitre, dejaVu as rvVu, ouvrirExplication as rvExplication, vueHtml as rvVueHtml, brancherVue as rvBrancher, serieEnCours as rvSerie, TourRunner as RvTour } from './revanche.js';
import { THEMES_PROBLEMES, themeDe, lire as lireProblemes, ecrire as ecrireProblemes, difficultePour, noterProbleme, themesFaibles, signe, OBJECTIF_JOUR, reussisAujourdhui } from './problemes-core.js';
import { StockfishGameRunner } from './partie-stockfish.js';
import { lire as lireMondesSF } from './mondes-core.js';
import { NIVEAUX_SF, lire as lireSF, ecrire as ecrireSF, departDepuis } from './partie-stockfish-core.js';
import { CADENCES_PENDULE, cadenceDe, nomCadence } from './pendule-core.js';
import { loadProgress, saveProgress, dashboard, pickFiches, planTheorie, recordLesson, recordEtoiles, noterPassage, SU_OBJECTIF, etoilesPour, vraiesErreurs, markCorrige, bilanFiches } from './progress.js';
import { LessonView } from './cours.js';
import { LeconSimple } from './lecon-simple.js';
import { courseOrder, courseOrderFreq, premierePhrase } from './lesson-core.js';
import { filtrerData, REPERTOIRES, aChoisi } from './mon-repertoire.js';
import { lireNiveaux, ecrireNiveau, NIVEAUX_PROBLEMES } from './niveaux-core.js';
import { VISE_RESULTAT, lire as lireParcours } from './parcours-core.js';
import { ETAPES as ETAPES_PARCOURS, etat as etatDebutant, enCours as etapeEnCours, faites as faitesDebutant, lire as lireDebutant, tempsSuivant } from './debutant-core.js';
import { couleurDe } from '../data/repertoires/meta.js';
import { defiDe } from './defi-core.js';
import { lire as lireDemarrage, etat as etatDemarrage, marquer as marquerDemarrage, PAS as PAS_DEMARRAGE } from './demarrage-core.js';
import { animerEntree } from './router.js';
import { entreeDuJour, lireEtat as lireEtatJour, noterEtat as noterEtatJour, annonce as annonceJour } from './probleme-jour-core.js';
import { jour, blocsDuJour, charger, enregistrer, cocher, noter, historique, serie, SUIVI, NIVEAUX, niveauProblemes, CHRONOS, chronoProblemes, profilDe, normaliserProfil, TEMPS, TEMPS_MIN, TEMPS_MAX, tempsValide, SITES, CADENCES, OBJECTIFS, BESOINS, pourquoiRoutine } from './routine-core.js';
import { chargerRepertoire } from './repertoire-data.js';
import { titreAffiche } from './titre-mots-core.js';
import { lire as lirePrefs, politique as politiquePrefs } from './prefs-core.js';
import { questionHtml, brancherQuestion } from './questions.js';
import { planAujourdhui } from './plan-core.js';
import { nouveauDepart } from './questions-core.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PREFS = 'coach-echecs:entrainement';
// Nom d'une leçon pour l'Accueil et la routine : un nom fait d'une suite de coups devient « famille (coups) » ;
// un nom qui ne dit pas l'ouverture est précédé de son nom court (« Caro-Kann : Classique (4…Ff5) »).
const ouvertureCourte = (rep) => {
  const t = String(REPERTOIRES[rep]?.titre || '').replace(/^(Défense|Partie|Ouverture) /, '').replace(/ (Defence|Defense|Opening|Game)$/, '').replace(/ \([^)]*\)$/, '').split(' / ')[0];
  return t.charAt(0).toUpperCase() + t.slice(1);
};
// « encore 2 aujourd'hui » / « c'est fini pour aujourd'hui » (audit 24 déc. : plus de « encore 0 »).
const resteJour = (n, lg) => (n > 0
  ? (lg === 'en' ? `${n} left today` : `encore ${n} aujourd’hui`)
  : (lg === 'en' ? 'none left today, come back tomorrow' : 'c’est fini pour aujourd’hui, reviens demain'));
const nomLecon = (e) => {
  if (!e) return '';
  // Moins de 800 : titre en mots (nom de l'ouverture compris), sans les coups (titre-mots-core).
  if (politiquePrefs(lirePrefs()).titresEnMots) return titreAffiche(e, { titreRep: REPERTOIRES[e.rep]?.titre });
  const brut = String(e.nom || '');
  const nom = /^[0-9…]/.test(brut) && e.famille ? `${e.famille} (${brut})` : brut;
  const court = ouvertureCourte(e.rep);
  const bas = nom.toLowerCase();
  const dit = (x) => x && bas.includes(String(x).toLowerCase());
  return court && !dit(court) && !court.split(/[ /]/).some((m) => m.length > 4 && dit(m)) ? `${court}${L(' : ', ': ')}${nom}` : nom;
};
const REVISION = 'coach-echecs:revision-v1'; // { <répertoire> : { cléPosition: état } }
const REVISION_JOUR = 'coach-echecs:revision-jour-v1'; // { d: jour local, n: positions révisées ce jour-là }
const lireRevJour = () => { try { return JSON.parse(localStorage.getItem(REVISION_JOUR)) || null; } catch { return null; } };
const noterRevJour = () => { try { localStorage.setItem(REVISION_JOUR, JSON.stringify(noterRevisionJour(lireRevJour()))); } catch { /* stockage plein */ } };
const pct = (x) => x.toFixed(0) + ' %';
const toObj = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

// complet : lignes prolongées par la suite Stockfish jusqu'au 15e coup (cours et S'entraîner) ;
// lTemps : secondes par coup en S'entraîner (0 = libre) ; lRepet : répéter une ligne jusqu'à N fois
// d'affilée sans faute.
const DEFAULT_PREFS = { rep: '', source: 'lichess', length: 8, mode: 'partie', lRep: '', lN: 3, tRep: '', tN: 5, tTime: 10, complet: '1', lTemps: 0, lRepet: 1 };
function loadPrefs() {
  // Réflexes : 20 s par défaut sous 1200 (niveaux 0 à 2), 10 s au-dessus (audit 24 déc. : 10 s trop court pour un débutant).
  const niv = lirePrefs()?.level;
  const base = { ...DEFAULT_PREFS, tTime: niv != null && niv <= 2 ? 20 : 10 };
  try { return { ...base, ...JSON.parse(localStorage.getItem(PREFS) || '{}') }; } catch { return base; }
}
function loadRevision() {
  let r = {};
  try { r = JSON.parse(localStorage.getItem(REVISION) || '{}') || {}; } catch { r = {}; }
  for (const id of Object.keys(REPERTOIRES)) r[id] ??= {};
  return r;
}
// Petit message passager en bas de l'écran (badge gagné, objectif atteint).
// Leçon ouverte (quelle que soit son origine) : l'onglet du bas reste sur « Apprendre » (2026-12-18).
function ongletLecon(actif) {
  if (!location.hash.startsWith('#/entrainement')) return;
  document.querySelector('.tabs [data-page="repertoire"]')?.setAttribute('aria-current', actif ? 'page' : 'false');
  document.querySelector('.tabs [data-page="entrainement"]')?.setAttribute('aria-current', actif ? 'false' : 'page');
}

function toast(texte) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = texte;
  document.body.append(t);
  setTimeout(() => t.classList.add('out'), 3600);
  setTimeout(() => t.remove(), 4200);
}

// Libellé d'un répertoire avec le camp joué : « ♙ Gambit Dame (Blancs) ».
const campDansTitre = (t) => /\((Noirs|Blancs|Black|White)\)\s*$/.test(t || '');
const repLabel = (id, { camp = true } = {}) => `${couleurDe(id) === 'w' ? '♙' : '♟'} ${REPERTOIRES[id]?.titre || id}${camp && !campDansTitre(REPERTOIRES[id]?.titre) ? ` <span class="muted small">(${couleurDe(id) === 'w' ? L('Blancs', 'White') : L('Noirs', 'Black')})</span>` : ''}`;
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const dateFr = (t) => new Date(t).toLocaleString(LOC, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

// Routine du jour terminée : petit bandeau « Bravo » qui monte puis s'en va.
function bravoRoutine() {
  document.querySelector('.toast-bravo')?.remove();
  const t = document.createElement('div');
  t.className = 'toast-bravo';
  t.setAttribute('role', 'status');
  t.dataset.bravoRoutine = '';
  t.textContent = L('Bravo, plan du jour terminé !', 'Well done, today’s plan is complete!');
  document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}

// Réglage précis : chaque version de Miguel a 2 niveaux (doux, puis plus fort) ; on le dit au lieu de répéter le nom (25 déc.).
function libelleNiveauMiguel(n) {
  const v = versionDe(n);
  if (v.niveaux.length < 2) return v.nom;
  return v.niveaux[0] === Number(n) ? L(`${v.nom} · en douceur`, `${v.nom} · gentle`) : L(`${v.nom} · plus fort`, `${v.nom} · stronger`);
}

export class TrainingPage {
  constructor({ el, engine, client, getFilter, filterLabel, openSan = null, pageParties = null }) {
    this.openSan = openSan;
    this.pageParties = pageParties; // Mes parties (parties chargées, analyse Stockfish) pour « Corrige tes erreurs »
    this.el = el;
    this.engine = engine;
    this.client = client;
    this.getFilter = getFilter;
    this.filterLabel = filterLabel;
    this.data = null;
    this.s = null; // session en cours
    this.prefs = loadPrefs();
    this.revision = loadRevision();
    this.sessionNo = 0;
    // Objectif du jour atteint pendant un exercice : petit message (une fois par jour).
    window.addEventListener('xp', (ev) => {
      const d = initXp(loadProgress());
      const avant = ev.detail.jour - ev.detail.points;
      if (avant < d.objectif && ev.detail.jour >= d.objectif) toast(L(`🎯 Objectif du jour atteint : ${ev.detail.jour} XP !`, `🎯 Daily goal reached: ${ev.detail.jour} XP!`));
    });
    // Demande « 1 clic » arrivée alors que la page Entraînement est déjà affichée.
    window.addEventListener('demande-entrainement', () => { if (this.data) this.executerDemande(prendreDemande()); });
  }

  // Données du répertoire (seulement les ouvertures choisies) ; aussi utilisé par l'écran Accueil.
  async charger() {
    if (this.data) return true;
    try {
      const brut = await chargerRepertoire();
      this.themesMilieu = fichesParTheme(brut.entries); // textes français : motifs des leçons de milieu de partie
      this.data = filtrerData(brut);
      return true;
    } catch { return false; }
  }

  async show() {
    if (!(await this.charger())) {
      this.el.innerHTML = `<p class="errbox pad">${L('Impossible de charger le répertoire.', 'Could not load the repertoire.')}</p>`;
      return;
    }
    // Lien « ♟ Jouer contre l'ordinateur » (#/entrainement/jouer : accueil, Moteur, routine) : même sans ouvertures choisies.
    if (location.hash.startsWith('#/entrainement/jouer')) {
      // « /lecon » (partie du plan du jour) : départ au bout de la dernière leçon apprise, sinon partie normale.
      const depuisLecon = location.hash.startsWith('#/entrainement/jouer/lecon');
      history.replaceState(null, '', '#/entrainement'); this.arreterEnCours();
      const e = depuisLecon ? this.derniereApprise() : null;
      if (e) this.jouerOuverture(e); else this.jouerOrdi();
      return;
    }
    // Fin du questionnaire de départ (#/entrainement/lecon) : la 1re leçon s'ouvre tout de suite.
    if (location.hash.startsWith('#/entrainement/lecon')) { history.replaceState(null, '', '#/entrainement'); this.arreterEnCours(); this.executerDemande({ type: 'lecon' }); return; }
    const d = prendreDemande();
    if (d) { this.executerDemande(d); return; }
    if (!this.s && !this.drill && !this.lesson) { this.depuisAccueil = false; this.renderSetup(); }
  }

  montrerZone(z, { basculer = false } = {}) {
    const hub = this.el.querySelector('.train-hub');
    if (!hub) return;
    // Toucher la tuile déjà ouverte la referme.
    if (basculer && hub.dataset.zoneActif === z) z = '';
    this.zoneOuverte = z;
    hub.dataset.zoneActif = z;
    if (z === 'plus') this.montrerPbVue('', { defiler: false });
    hub.querySelectorAll('[data-tuile]').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.tuile === z)));
    if (z) { const zo = hub.querySelector(`[data-zone="${z}"]`); animerEntree(zo, 'zone-entre'); zo?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    this.prefs.zone = z;
    try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ }
  }

  // Onglet Problèmes : le menu ('') ou une seule catégorie (theme, finales, milieu, ordi, parcours, depart, autres).
  montrerPbVue(v, { defiler = true } = {}) {
    const zone = this.el.querySelector('[data-zone="plus"]');
    if (!zone) return;
    this.pbVue = v;
    zone.dataset.pbVueActif = v;
    zone.querySelector('[data-pb-menu]').hidden = Boolean(v);
    zone.querySelector('[data-pb-retourbar]').hidden = !v;
    zone.querySelectorAll('[data-pb-vue]').forEach((x) => { x.hidden = x.dataset.pbVue !== v; });
    if (v) animerEntree(zone.querySelector(`[data-pb-vue="${v}"]`), 'zone-entre');
    if (defiler) zone.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  // Arrête proprement l'exercice ou la leçon en cours (minuteries comprises).
  arreterEnCours() {
    ongletLecon(false);
    const c = this.drill?.cur;
    if (c) { clearInterval(c.moveTimer); clearInterval(c.timer); }
    if (this.drill) this.drill.alive = false;
    if (this.lesson) this.lesson.alive = false;
    this.drill = null;
    this.lesson = null;
    this.s = null;
    this.view = null;
  }

  // Demande venue du Répertoire, de Mes parties ou du bouton « Continuer ».
  executerDemande(d) {
    if (!d) return;
    this.arreterEnCours();
    // Lancé par « Ta prochaine étape » (Accueil) : à la fin de l'exercice, retour à l'Accueil (retourAccueil).
    this.depuisAccueil = d.type === 'continuer' && !d.hub;
    this.progress = loadProgress();
    if (d.type === 'fiche') {
      const e = this.data.entries.find((x) => x.id === d.id);
      if (!e) { this.renderSetup(); return; }
      if (!canOpenFiche(e.id)) { this.renderSetup(); openPaywall({ reason: L(`La leçon « ${e.nom} »`, `The line “${e.nom}”`) }); return; }
      // Leçon pas encore suivie (ou formule gratuite) : la leçon ; sinon révision de la variante.
      if (!this.progress.cours?.[e.id] || !isPro()) this.openLesson(e.id);
      else this.runDrill('lignes', [e.id], { preset: { complet: '0', lTemps: 0, lRepet: 1 } });
    } else if (d.type === 'reelle') {
      if (!isPro()) { this.renderSetup(); openPaywall({ reason: L('« Positions de mes parties »', '“Positions from my games”') }); return; }
      this.runReelles({ gameId: d.gameId });
    } else if (d.type === 'continuer') {
      this.prochaineAction().run();
    } else if (d.type === 'lecon') {
      // Fin de la visite guidée : la 1re leçon pas encore vue de l'ouverture choisie.
      const e = this.premiereLecon();
      if (e) this.openLesson(e.id); else this.prochaineAction().run();
    } else if (d.type === 'bloc') {
      // Accueil : une étape du plan du jour lancée directement (ordre au choix).
      this.lancerBlocRoutine(d.id);
      return;
    } else if (d.type === 'jouer') {
      this.jouerOrdi();
    } else if (d.type === 'rush') {
      this.renderSetup();
      this.lancerRush();
    } else if (d.type === 'puzzleRush') {
      this.renderSetup();
      this.lancerPuzzleRush(d.mode || this.prefs.prMode);
    } else if (d.type === 'theme') {
      // « Ajouté par toi » : quelques problèmes du thème raté.
      const t = THEMES_PROBLEMES.find((x) => x.id === d.id);
      this.renderSetup();
      if (t && (t.gratuit || isPro())) this.runProblemesTheme(t, d.n || 5);
      else if (t) openPaywall({ reason: L(`Les problèmes « ${t.nom} »`, `“${t.nom}” puzzles`) });
    } else if (d.type === 'zone') {
      this.view = null;
      this.renderSetup();
      this.montrerZone(d.zone);
    } else this.renderSetup();
    window.scrollTo(0, 0);
  }

  // « Continuer » : la chose la plus utile du moment, dans cet ordre : positions ratées de mes
  // parties, positions dues en révision espacée, prochaine leçon, révision des variantes faibles.
  // sansJournee : l'action qu'on proposerait sans l'écran « journée faite » (bouton « Rejouer » de cet écran).
  prochaineAction({ sansJournee = false } = {}) {
    const p = this.progress || loadProgress();
    const board = dashboard(this.data, this.revision, p);
    const actifs = this.actifs();
    const pro = isPro();
    const reelles = vraiesErreurs(p);
    // Débutant (parcours proposé, pas fini) : un seul point de départ, l'étape en cours du parcours.
    const pc = this.parcoursEtat();
    if (pc.d.propose && pc.cur) {
      const c = pc.cur;
      const n = ETAPES_PARCOURS.findIndex((x) => x.id === c.id) + 1;
      const t = tempsSuivant(c);
      const quoi = t === 'idee' ? L('l’idée avec Miguel', 'the idea with Miguel') : t === 'pb' ? L(`problèmes ${c.pbOk} / 5`, `puzzles ${c.pbOk} / 5`) : L('le match contre Miguel', 'the match against Miguel');
      return { label: L(`Parcours débutant : étape ${n} / ${ETAPES_PARCOURS.length}, ${c.titre}`, `Beginner path: step ${n} / ${ETAPES_PARCOURS.length}, ${c.titre}`),
        titre: c.titre, sous: L(`Parcours débutant · étape ${n} sur ${ETAPES_PARCOURS.length} · ${quoi}`, `Beginner path · step ${n} of ${ETAPES_PARCOURS.length} · ${quoi}`),
        run: () => { location.hash = `#/parcours/${c.id}`; } };
    }
    // Nouveau joueur (aucune leçon suivie, 2026-12-15) : la 1re leçon de son ouverture d'abord, avant la routine.
    if (nouveauDepart() && !Object.keys(p.cours || {}).length) {
      const e = this.premiereLecon();
      if (e) return { fiche: e, label: L(`Ta première leçon : ${nomLecon(e)}`, `Your first lesson: ${nomLecon(e)}`), titre: nomLecon(e), sous: L('Ta première leçon · tu joues tout de suite', 'Your first lesson · you play right away'), run: () => this.openLesson(e.id) };
    }
    // Routine du jour toute faite : plus de « Continuer » qui refait la même chose ; bravo, puis on explore l'appli.
    if (!sansJournee && this.journeeFaite()) {
      return { journee: true, sur: L('Ta journée est faite ✔', 'Your day is done ✔'),
        label: L('Bravo, ta journée est faite ! Explore l’appli', 'Well done, your day is done! Explore the app'),
        titre: L('Bravo ! Explore l’appli', 'Well done! Explore the app'),
        sous: L('Je découvre, problèmes, Rush, partie contre Miguel…', 'Discover, puzzles, rush, game against Miguel…'),
        run: () => { this.view = null; this.renderSetup(); this.el.querySelector('[data-journee]')?.scrollIntoView({ block: 'start' }); } };
    }
    // Routine du jour en cours : le prochain exercice de la routine (le même que son bouton « Continuer »).
    // Une seule « prochaine étape » partout : Accueil, S'entraîner, écran « Bravo ».
    const rs = this.routineSuivante();
    if (rs) {
      const b = rs.bloc;
      const e = b.action === 'theorie' ? this.premiereLecon() : null;
      const titre = e ? L(`${b.titre} : ${nomLecon(e)}`, `${b.titre}: ${nomLecon(e)}`) : b.titre;
      return { routine: b.id, fiche: e, label: titre, titre, sous: L(`Ton plan du jour · ${rs.n} sur ${rs.total} · ${b.min} min`, `Your plan for today · ${rs.n} of ${rs.total} · ${b.min} min`), run: () => this.lancerBlocRoutine(b.id) };
    }
    // Premiers pas (nouveau joueur, sans routine) : le pas en cours.
    const dm = this.demarrageEtat();
    if (dm.actif) {
      const n = PAS_DEMARRAGE.findIndex((x) => x.id === dm.cur.id) + 1;
      const sousPas = L(`Tes premiers pas · ${n} sur ${PAS_DEMARRAGE.length}`, `Your first steps · ${n} of ${PAS_DEMARRAGE.length}`);
      if (dm.cur.lecons) {
        const e = this.premiereLecon();
        if (e) return { label: `${dm.cur.titre} : ${nomLecon(e)}`, titre: nomLecon(e), sous: `${sousPas} · ${dm.cur.titre}`, fiche: e, run: () => this.openLesson(e.id) };
      } else if (dm.cur.id === 'partie') {
        const e = this.derniereApprise() || this.premiereLecon();
        return { label: dm.cur.titre, titre: L('Une partie contre Miguel', 'A game against Miguel'), sous: `${sousPas} · ${L(`départ : ${e?.nom || ''}`, `start: ${e?.nom || ''}`)}`, run: () => this.jouerOuverture(e, { premiersPas: true }) };
      } else if (dm.cur.id === 'memoire') {
        const ids = this.apprisesOuvertes().slice(0, 3);
        if (ids.length) return { label: dm.cur.titre, titre: L('Rejoue tes lignes de mémoire', 'Replay your lines from memory'), sous: `${sousPas} · ${L(`${ids.length} ${pl(ids.length, 'ligne apprise', 'lignes apprises')}, sans aide`, `${ids.length} learned ${pl(ids.length, 'line', 'lines')}, no help`)}`, run: () => this.rejouerMemoire(ids, { premiersPas: true }) };
      }
    }
    // Nouveau venu (aucune leçon encore) : la 1re leçon de son ouverture (le test de départ reste dans « Plus »).
    if (!Object.keys(p.cours || {}).length) {
      const e = this.premiereLecon();
      if (e) return { label: L(`Ta première leçon : ${nomLecon(e)}`, `Your first lesson: ${nomLecon(e)}`), titre: nomLecon(e), sous: L(`Ta première leçon · ${REPERTOIRES[e.rep]?.titre || ''}`, `Your first lesson · ${REPERTOIRES[e.rep]?.titre || ''}`), fiche: e, run: () => this.openLesson(e.id) };
    }
    if (pro && reelles.length) {
      return { label: L(`Corriger ${reelles.length} ${pl(reelles.length, 'position', 'positions')} de mes parties`, `Fix ${reelles.length} ${pl(reelles.length, 'position', 'positions')} from my games`),
        titre: L(`Corriger ${reelles.length} ${pl(reelles.length, 'position', 'positions')}`, `Fix ${reelles.length} ${pl(reelles.length, 'position', 'positions')}`), sous: L('Tirées de tes parties', 'From your games'), run: () => this.runReelles() };
    }
    const dues = board.fiches.filter((f) => f.due > 0 && actifs.includes(f.rep) && canOpenFiche(f.id));
    const resteRev = revisionsReste(lireRevJour());
    const corrections = actifs.reduce((a, r) => a + correctionsDues(this.revision[r]), 0);
    if (pro && dues.length && (resteRev > 0 || corrections > 0)) {
      const ids = dues.sort((a, b) => b.due - a.due).slice(0, 3).map((f) => f.id);
      // Jamais plus de 10 nouvelles révisions par jour ; les positions ratées à corriger s'ajoutent.
      const n = Math.min(resteRev + corrections, dues.reduce((a, f) => a + f.due, 0));
      return { label: L(`Réviser ${n} ${pl(n, 'position', 'positions')} à revoir`, `Review ${n} ${pl(n, 'position', 'positions')} due`),
        titre: L('Révision du jour', 'Today’s review'), sous: L(`${n} ${pl(n, 'position', 'positions')} à revoir`, `${n} ${pl(n, 'position', 'positions')} due`), run: () => this.runDrill('lignes', ids, { preset: { complet: '0', lTemps: 0, lRepet: 1 } }) };
    }
    {
      const e = this.premiereLecon();
      if (e) return { label: L(`Apprendre : ${nomLecon(e)}`, `Learn: ${nomLecon(e)}`), titre: nomLecon(e), sous: L(`Leçon · ${REPERTOIRES[e.rep]?.titre || ''}`, `Lesson · ${REPERTOIRES[e.rep]?.titre || ''}`), fiche: e, run: () => this.openLesson(e.id) };
    }
    if (pro) {
      const ids = pickFiches({ fiches: board.fiches.filter((f) => actifs.includes(f.rep)) }, { n: 3 });
      if (ids.length) return { label: L('Réviser mes variantes les plus faibles', 'Review my weakest lines'), titre: L('Tes variantes les plus faibles', 'Your weakest lines'), sous: L('Révision', 'Review'), run: () => this.runDrill('lignes', ids, { preset: { complet: '0', lTemps: 0, lRepet: 1 } }) };
    }
    // Gratuit, leçons gratuites toutes vues : de la pratique gratuite d'abord (Pro proposé à côté, pas à la place).
    // Un jour sur deux : rejouer de mémoire les lignes apprises ; l'autre : une partie contre l'ordinateur.
    const apprises = this.apprisesOuvertes();
    const jourPair = Math.floor(Date.now() / 86400000) % 2 === 0;
    if (apprises.length && (jourPair || !this.derniereApprise())) {
      const ids = pickFiches({ fiches: board.fiches.filter((f) => apprises.includes(f.id)) }, { n: 3 });
      const liste = ids.length ? ids : apprises.slice(0, 3);
      return { sur: L('↺ Rejouer', '↺ Replay'), label: L('Rejouer mes lignes de mémoire', 'Replay my lines from memory'), titre: L('Rejoue tes lignes de mémoire', 'Replay your lines from memory'), sous: L('Pratique gratuite · les lignes que tu connais le moins bien', 'Free practice · the lines you know least well'), gratuit: true, run: () => this.rejouerMemoire(liste) };
    }
    const e = this.derniereApprise();
    if (e) return { sur: L('↺ Rejouer', '↺ Replay'), label: L('Une partie contre Miguel avec mon ouverture', 'A game against Miguel with my opening'), titre: L('Une partie contre Miguel', 'A game against Miguel'), sous: L(`Pratique gratuite · départ : ${e.nom}`, `Free practice · start: ${e.nom}`), gratuit: true, run: () => this.jouerOuverture(e) };
    return { label: L('Débloquer toutes les variantes avec Pro', 'Unlock every line with Pro'), titre: L('Toutes les variantes', 'Every line'), sous: L('Avec Pro', 'With Pro'), run: () => { this.renderSetup(); openPaywall(); } };
  }

  // Premiers pas : état (leçons suivies, parties finies contre l'ordinateur, leçon encore à voir).
  demarrageEtat() {
    const p = this.progress || loadProgress();
    const sf = lireSF();
    const parties = Object.values(sf.niveaux || {}).reduce((a, b) => a + (b.v || 0) + (b.n || 0) + (b.d || 0), 0);
    return etatDemarrage(lireDemarrage(), { lecons: Object.keys(p.cours || {}).length, parties, leconDispo: !!this.premiereLecon() });
  }

  // Leçons suivies (ouvertes dans la formule actuelle) des ouvertures choisies, la plus récente d'abord.
  apprisesOuvertes() {
    const p = this.progress || loadProgress();
    const actifs = this.actifs();
    return this.data.entries.filter((e) => p.cours?.[e.id] && actifs.includes(e.rep) && canOpenFiche(e.id))
      .sort((a, b) => (p.cours[b.id].vue || 0) - (p.cours[a.id].vue || 0)).map((e) => e.id);
  }

  // Niveau de l'ordinateur : le dernier choisi (0 compris), sinon Découverte (0) pour qui apprend les règles dans les
  // mondes, Facile (1) pendant le parcours débutant, Moyen (3) sinon.
  niveauOrdi(dernier) {
    const v = [this.prefs.sfNiveau, dernier].find((x) => x !== undefined && x !== null && x !== '' && Number.isFinite(Number(x)));
    let n;
    if (v !== undefined) n = Number(v);
    else {
      const m = lireMondesSF();
      const dep = niveauDepart(); // niveau choisi au questionnaire (0–400 → 0 … 1200+ → 4)
      n = (m.actif || m.fini || Object.keys(m.cours || {}).length) ? 0 : lireParcours().propose ? 1 : dep ?? 3;
    }
    // Seulement les versions de Miguel débloquées (miguel-core) : sinon le plus haut niveau ouvert en dessous.
    const ouverts = niveauxOuverts(lireMiguel(), lireSF().niveaux || {});
    return ouverts.includes(n) ? n : Math.max(...ouverts.filter((x) => x <= n), ouverts[0]);
  }

  derniereApprise() {
    const id = this.apprisesOuvertes()[0];
    return id ? this.data.entries.find((e) => e.id === id) : null;
  }

  // Partie contre l'ordinateur qui commence par la ligne d'une leçon (je joue la couleur du répertoire).
  jouerOuverture(e, { premiersPas = false } = {}) {
    if (!e) { this.jouerOrdi(); return; }
    const niv = this.niveauOrdi();
    const niveau = niv > 4 && !isPro() ? 4 : niv;
    let chess;
    try { chess = departDepuis(e.san); } catch { chess = departDepuis([]); }
    this.runStockfish({ niveau, camp: couleurDe(e.rep), depart: { chess, titre: e.nom }, premiersPas });
  }

  // Rejouer de mémoire (sans aide) des lignes apprises ; premiers pas : écran « Bravo » ensuite.
  rejouerMemoire(ids, { premiersPas = false } = {}) {
    this.runDrill('lignes', ids, {
      preset: { complet: '0', lTemps: 0, lRepet: 1, apercu: false },
      then: premiersPas ? () => this.renderBravo({
        titre: L('Lignes rejouées de mémoire', 'Lines replayed from memory'),
        texte: L('Tu as rejoué tes lignes sans aide : c’est comme ça qu’elles restent en tête. Elles reviendront dans tes révisions.', 'You replayed your lines with no help: that is how they stick. They will come back in your reviews.'),
      }) : null,
    });
  }

  // Écran « Bravo » (fin d'une leçon ou d'un premier pas) : jamais seul, la prochaine étape en gros.
  renderBravo({ titre, texte, entry = null, etoiles = 0, extra = '', avant = '' }) {
    this.drill = null;
    this.lesson = null;
    this.view = null;
    this.progress = loadProgress();
    const suite = this.prochaineAction();
    window.scrollTo(0, 0);
    this.el.innerHTML = `<section class="bravo" data-ecran-bravo>
      <p class="bravo-sur">${L('Bravo !', 'Well done!')}</p>
      ${etoiles ? `<p class="devine-etoiles bravo-etoiles" aria-label="${L(`${etoiles} ${pl(etoiles, 'étoile', 'étoiles')} sur 3`, `${etoiles} ${pl(etoiles, 'star', 'stars')} out of 3`)}">${'★'.repeat(etoiles)}<span class="vide">${'★'.repeat(3 - etoiles)}</span></p>` : ''}
      <h2 class="bravo-titre">${esc(titre)}</h2>
      <p class="bravo-texte">${esc(texte)}</p>
      ${entry ? `<p class="bravo-ligne" data-tech>${esc(this.coupsTexte(entry))}</p>` : ''}
      ${avant}
      <button type="button" class="m-etape bravo-suite" data-bravo-suite>
        <span class="m-etape-haut"><span class="m-sur">${esc(suite.sur || L('Ta prochaine étape', 'Your next step'))}</span><span class="m-go">${svgIcone('fleche')}</span></span>
        <span class="m-etape-titre">${esc(suite.titre || suite.label)}</span>
        <span class="m-etape-sous">${esc(suite.sous || '')}</span>
      </button>
      ${questionHtml()}
      ${extra}
      <p class="small bravo-liens">${entry ? `<button type="button" class="link-btn" data-bravo-refaire>${L('↺ Refaire la leçon', '↺ Redo the lesson')}</button> · <button type="button" class="link-btn" data-bravo-cours>${esc(L(`Retour à « ${this.data.repertoires[entry.rep]?.titre || ''} »`, `Back to “${this.data.repertoires[entry.rep]?.titre || ''}”`))}</button> · ` : ''}<a href="#/maison">${L('Revenir à l’Accueil', 'Back to Home')}</a>${suite.gratuit && !isPro() ? ` · <button type="button" class="link-btn" data-bravo-pro>${L('Toutes les leçons avec Pro', 'Every lesson with Pro')}</button>` : ''}</p>
    </section>`;
    ongletLecon(!!entry);
    const q = (sel) => this.el.querySelector(sel);
    q('[data-bravo-suite]').addEventListener('click', () => { this.arreterEnCours(); suite.run(); });
    brancherQuestion(this.el);
    q('[data-bravo-refaire]')?.addEventListener('click', () => this.openLesson(entry.id));
    q('[data-bravo-cours]')?.addEventListener('click', () => this.retourOuverture(entry.rep));
    q('[data-bravo-pro]')?.addEventListener('click', () => openPaywall());
  }

  // Pour l'Accueil : titre et sous-titre de « Ta prochaine étape » (rien n'est lancé).
  async prochaineEtape() {
    if (!(await this.charger()) || !this.actifs().length) return null;
    this.progress = loadProgress();
    const a = this.prochaineAction();
    // Une seule « prochaine étape » (2026-12-04) : plus de liste « Tes premiers pas » sous la carte.
    return { sur: a.sur || '', titre: a.titre || a.label, sous: a.sous || '', probleme: this.problemeDuJour(), premiersPas: '', ligne: a.fiche?.ligne || '', fiche: !!a.fiche };
  }

  // « Le problème du jour » (Accueil) : une punition vérifiée d'une des ouvertures choisies, qui change chaque
  // jour ; fiches gratuites d'abord. Lien de défi (#/defi/<fiche>/p), ou null si aucune ne convient.
  problemeDuJour(now = Date.now()) {
    const actifs = this.actifs();
    // Filtre sans chess.js (la ligne a bien un coup fautif suivi d'une réponse), puis defiDe sur la seule fiche
    // retenue : rejouer toutes les fiches à chaque affichage ralentissait l'Accueil et S'entraîner (25 déc.).
    const aLigne = (e) => { const t = e?.punition; return t?.san?.length && t.marked >= 0 && t.marked + 1 < t.san.length; };
    const ok = this.data.entries.filter((e) => actifs.includes(e.rep) && aLigne(e));
    const libres = ok.filter((e) => canOpenFiche(e.id));
    const liste = libres.length ? libres : ok;
    if (!liste.length) return null;
    const j = Math.floor(now / 86400000);
    let e = null;
    for (let k = 0; k < liste.length && !e; k++) { const x = liste[(j + k) % liste.length]; if (defiDe(x, 'p')) e = x; }
    if (!e) return null;
    return `#/defi/${e.id}/p`;
  }

  // Débutant : « Ta prochaine étape » / « Ma première leçon » ouvrent directement la leçon conseillée (pas la liste
  // des leçons, trop chargée pour commencer) ; la liste reste accessible en quittant la leçon.
  lancerPremiereLecon(rep) {
    const p = this.progress || loadProgress();
    const e = this.ordreCours(rep).list.find((x) => !p.cours?.[x.id] && canOpenFiche(x.id)) || this.premiereLecon();
    if (e) { this.openLesson(e.id); return; }
    this.view = 'cours'; this.courseRep = rep; this.renderSetup(); window.scrollTo(0, 0);
  }

  // Prochaine leçon à voir (ouverte dans la formule actuelle) : on alterne entre les ouvertures choisies
  // (celle qui a le moins de leçons suivies d'abord ; à égalité, l'ordre du choix : Blancs, puis Noirs).
  premiereLecon() {
    const p = this.progress || loadProgress();
    const vues = (rep) => this.data.entries.filter((e) => e.rep === rep && p.cours?.[e.id]).length;
    const reps = this.actifs().map((rep, i) => ({ rep, i, n: vues(rep) })).sort((a, b) => a.n - b.n || a.i - b.i);
    for (const { rep } of reps) {
      const e = this.ordreCours(rep).list.find((x) => !p.cours?.[x.id] && canOpenFiche(x.id));
      if (e) return e;
    }
    return null;
  }

  // ---------- Écran de départ ----------

  // Répertoires choisis qui ont des fiches (les autres sont « bientôt »).
  actifs() { return this.data.choisis.filter((id) => this.data.entries.some((e) => e.rep === id)); }
  bientot() { return this.data.choisis.filter((id) => !this.data.entries.some((e) => e.rep === id)); }

  renderSetup() {
    ongletLecon(false);
    this.lesson = null;
    const actifs = this.actifs();
    if (!actifs.length) { this.renderEmpty(); return; }
    // Pas encore d'ouvertures choisies (nouveau visiteur arrivé par l'onglet) : on commence par là, pas par la routine.
    if (!aChoisi()) {
      this.el.innerHTML = `<section class="card hub-card choix-dabord" data-choix-dabord>
        <h2>${L('👋 Bienvenue ! Commençons par tes ouvertures', '👋 Welcome! Let’s start with your openings')}</h2>
        <p class="small">${L('L’entraînement se construit sur les ouvertures que tu joues. Choisis-les en quelques secondes (ou laisse-toi conseiller si tu ne sais pas quoi jouer), puis dis combien de temps tu as : ton plan du jour sera prêt.', 'Training is built on the openings you play. Pick them in a few seconds (or get advice if you don’t know what to play), then say how much time you have: your plan for today will be ready.')}</p>
        <div class="actions"><a class="btn-like primary" href="#/ouvertures">${L('Choisir mes ouvertures →', 'Choose my openings →')}</a></div>
      </section>`;
      return;
    }
    if (this.view === 'cours') { this.renderCourse(actifs.includes(this.courseRep) ? this.courseRep : actifs[0]); return; }
    const p = this.prefs;
    if (!actifs.includes(p.rep)) p.rep = actifs[0];
    for (const k of ['lRep', 'tRep']) if (p[k] && !actifs.includes(p[k])) p[k] = '';
    const bientot = this.bientot();
    const hasLichess = !!this.client.explorerMode();
    this.progress = loadProgress();
    const board = dashboard(this.data, this.revision, this.progress);
    const nTrash = this.data.entries.filter((e) => this.data.choisis.includes(e.rep) && trashDrill(e, this.data.repertoires[e.rep].couleur)).length;
    const repSel = (attr, cur) => `<select data-p="${attr}"><option value="" ${!cur ? 'selected' : ''}>${actifs.length > 1 ? L('Tous mes répertoires', 'All my repertoires') : esc(REPERTOIRES[actifs[0]].titre)}</option>${actifs.length > 1 ? actifs.map((id) => `<option value="${id}" ${cur === id ? 'selected' : ''}>${esc(REPERTOIRES[id].titre)}</option>`).join('') : ''}</select>`;
    const opt = (attr, vals, cur, fmt = (v) => v) => `<select data-p="${attr}">${vals.map((v) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${fmt(v)}</option>`).join('')}</select>`;
    const next = (rep) => this.ordreCours(rep).list.find((e) => !this.progress.cours?.[e.id] && canOpenFiche(e.id));
    const seen = (rep) => this.data.entries.filter((e) => e.rep === rep && this.progress.cours?.[e.id]).length;
    const total = (rep) => this.data.entries.filter((e) => e.rep === rep).length;
    const reelles = vraiesErreurs(this.progress);
    const lock = isPro() ? '' : ' <span class="lock-badge">🔒 Pro</span>';
    const nSort = reelles.filter((x) => x.kind === 'sortie').length;
    const suite = this.prochaineAction();
    const xp = initXp(this.progress);
    const ctxBadges = {
      lecons: Object.keys(this.progress.cours || {}).length,
      maitrisees: board.fiches.filter((f) => f.pct >= 80).length,
      serie: board.streak,
      rush: chargerRush().best,
      corrigees: (this.progress.sorties || []).filter((x) => x.corrige).length,
      problemes: Object.values(lireProblemes().themes || {}).reduce((a, t) => a + (t.ok || 0), 0),
      finales: Object.values(chargerFinales()).filter((f) => f.ok).length,
      finalesTotal: FINALES.length,
    };
    const nouveaux = verifierBadges(xp, ctxBadges);
    if (nouveaux.length) {
      enregistrerXp(xp);
      const b = BADGES.find(([id]) => id === nouveaux[0]);
      setTimeout(() => { sons.reussite(); toast(L(`🏅 Nouveau badge : ${b[1]} ${b[2][0]}${nouveaux.length > 1 ? ` (+${nouveaux.length - 1})` : ''}`, `🏅 New badge: ${b[1]} ${b[2][1]}${nouveaux.length > 1 ? ` (+${nouveaux.length - 1})` : ''}`)); }, 300);
    }
    // Tuiles : aucune section ouverte en arrivant (page allégée) ; une tuile touchée reste ouverte pendant la visite.
    const zone = ['apprendre', 'entrainer', 'reflexes', 'plus', 'rush'].includes(this.zoneOuverte) ? this.zoneOuverte : '';
    const tuile = (id, ico, t, sous) => `<button type="button" class="tuile" data-tuile="${id}" aria-pressed="${zone === id}"><span class="tuile-ico" aria-hidden="true">${ico}</span><strong>${t}</strong><span class="small muted">${sous}</span></button>`;
    const parcours = this.parcoursEtat();
    const parcoursEnHaut = parcours.d.propose && !parcours.fini;
    this.parcoursEnHaut = parcoursEnHaut;
    const motsSimplesTuiles = politiquePrefs(lirePrefs()).titresEnMots; // moins de 800 : sous-titres des tuiles en mots simples
    this.el.innerHTML = `<div class="train-hub" data-zone-actif="${zone}">
      ${this.routineHtml(board, next, seen)}
      ${parcoursEnHaut ? this.parcoursHtml(parcours) : ''}
      ${this.routineAContinuer ? '' : `<section class="continuer${parcoursEnHaut ? ' continuer-liens' : ''}">
        ${parcoursEnHaut ? '' : suite.journee ? this.journeeHtml() : `<button type="button" class="m-etape" data-continuer>
          <span class="m-etape-haut"><span class="m-sur">${esc(suite.sur || L('▶ Continuer', '▶ Continue'))}</span><span class="m-go">${svgIcone('fleche')}</span></span>
          <span class="m-etape-titre">${esc(suite.titre || suite.label)}</span>
          <span class="m-etape-sous">${L('Prochaine étape :', 'Next step:')} ${esc(suite.sous || suite.label)}</span>
        </button>`}
        <p class="small"><button type="button" class="link-btn" data-jouer-ordi>${L('♟ Ou joue une partie contre Miguel', '♟ Or play a game against Miguel')}</button> · <a href="#/progression/rang" data-lien-progression>${L('Mes points et badges', 'My points and badges')}</a></p>
      </section>`}
      <div class="hub-head" data-resultats></div>
      <nav class="tuiles" aria-label="${L('Sections de l’entraînement', 'Training sections')}">
        ${tuile('entrainer', '📚', L('De mémoire', 'From memory'), motsSimplesTuiles ? L('rejouer tes leçons sans aide', 'replay your lessons without help') : L('rejouer mes lignes, revoir mes erreurs', 'replay my lines, review my mistakes'))}
        ${tuile('reflexes', '⚡', L('Réflexes', 'Reflexes'), motsSimplesTuiles ? L('profiter vite des erreurs de l’adversaire', 'quickly take advantage of the opponent’s mistakes') : L('punir les coups douteux, vite', 'punish dubious moves, fast'))}
        ${tuile('plus', '🧩', L('Problèmes', 'Puzzles'), L('tactique, finales, milieu de partie', 'tactics, endgames, middlegame'))}
        ${tuile('rush', '⏱', L('Contre la montre', 'Against the clock'), L('Sprint tactique, avant le drapeau', 'Tactics Sprint, before the flag'))}
      </nav>
      <div class="hub-grid">
        <section class="card hub-card hub-learn" data-zone="apprendre">
          <h2>${L('📖 Mes leçons', '📖 My lessons')}</h2>
          ${isPro() ? '' : L('<p class="small"><strong>Gratuit :</strong> 3 leçons par ouverture, sans limite. Les autres leçons sont dans BlitzRefute Pro.</p>', '<p class="small"><strong>Free:</strong> 3 lessons per opening, unlimited. The other lessons are in BlitzRefute Pro.</p>')}
          <p class="small">${L('Des leçons pas à pas : le nom de chaque variante, les coups expliqués un par un, ce qu’il faut retenir, puis tu rejoues la ligne avec des indices.', 'Step-by-step lessons: the name of each line, the moves explained one by one, what to remember, then you replay the line with hints.')}</p>
          <div class="hub-courses">
            ${actifs.map((rep) => {
              const n = next(rep);
              return `<button type="button" class="hub-course" data-course="${rep}">
                <strong>${repLabel(rep, { camp: false })}</strong>
                <span class="small muted">${seen(rep)} / ${total(rep)} ${L(pl(seen(rep), 'leçon suivie', 'leçons suivies'), pl(seen(rep), 'lesson done', 'lessons done'))}</span>
                ${n ? `<span class="small">${L(`Prochaine : ${esc(n.nom)}`, `Next: ${esc(n.nom)}`)}</span>` : `<span class="small">${L('Toutes les leçons sont suivies ✔', 'All lessons done ✔')}</span>`}
              </button>`;
            }).join('')}
            ${bientot.map((rep) => `<div class="hub-course soon" aria-disabled="true"><strong>${repLabel(rep, { camp: false })}</strong><span class="small muted">${L('Leçons en préparation — bientôt', 'Lines in preparation — coming soon')}</span></div>`).join('')}
          </div>
        </section>
        <section class="card hub-card hub-teste" data-zone="entrainer" data-teste-carte>
          <h2>${L('🎯 Teste ton ouverture', '🎯 Test your opening')}</h2>
          <p class="small">${hasLichess ? L('L’adversaire joue les coups des vraies parties des joueurs de ton niveau. Tu joues tes leçons.', 'Your opponent plays the moves real players at your level make. You play your lessons.') : L('L’adversaire joue les coups de tes leçons, les plus joués d’abord. Tu joues ta théorie.', 'Your opponent plays the moves from your lessons, most played first. You play your theory.')}</p>
          <div class="actions">${actifs.length > 1 ? `<select data-teste-rep aria-label="${L('Ouverture', 'Opening')}">${actifs.map((id) => `<option value="${id}" ${this.prefs.teRep === id ? 'selected' : ''}>${esc(REPERTOIRES[id].titre)}</option>`).join('')}</select>` : ''}<button type="button" class="primary" data-teste-go>${L('Jouer', 'Play')}</button></div>
        </section>
        <section class="card hub-card" data-zone="entrainer">
          <h2>${L('📚 De mémoire', '📚 From memory')}</h2>
          ${isPro() ? '' : `<p class="small gratuit-note">${L('Gratuit : sur les 3 variantes gratuites de chaque ouverture. Pro : toutes tes variantes.', 'Free: on the 3 free lines of each opening. Pro: all your lines.')}</p>`}
          <p class="small">${L('L’application joue l’adversaire, tu joues la théorie de mémoire. Erreur : le plan et le bon coup, et la position revient en fin de séance.', 'The app plays the opponent, you play the theory from memory. Mistake: the plan and the right move, and the position comes back at the end of the session.')}</p>
          <div class="actions"><button type="button" class="primary" data-lines>${L('Commencer', 'Start')}</button></div>
          <details class="hub-reglages"><summary class="small">${L(`⚙ Réglages : ${p.lN} lignes`, `⚙ Settings: ${p.lN} lines`)} · ${p.complet === '0' ? L('leçon seule', 'line only') : L('ligne complète', 'full line')} · ${Number(p.lTemps) ? L(`${p.lTemps} s par coup`, `${p.lTemps} s per move`) : L('temps libre', 'no time limit')}${Number(p.lRepet) > 1 ? ` · ${L(`${p.lRepet} fois sans faute`, `${p.lRepet} times without a mistake`)}` : ''}</summary>
          <label class="row">${L('Répertoire', 'Repertoire')} ${repSel('lRep', p.lRep)}</label>
          <label class="row">${L('Lignes', 'Lines')} ${opt('lN', [3, 5, 8], p.lN)}</label>
          <label class="row">${L('Longueur', 'Length')} ${opt('complet', ['1', '0'], p.complet, (v) => (v === '1' ? L('Complète (jusqu’au 15e coup)', 'Full (up to move 15)') : L('Leçon seule', 'Line only')))}</label>
          <label class="row">${L('Temps par coup', 'Time per move')} ${opt('lTemps', [0, 10, 5, 3], p.lTemps, (v) => (Number(v) ? L(`${v} s (rythme Blitz)`, `${v} s (Blitz pace)`) : L('Libre', 'Unlimited')))}</label>
          <label class="row">${L('Répétitions', 'Repetitions')} ${opt('lRepet', [1, 3], p.lRepet, (v) => (Number(v) > 1 ? L(`Jusqu’à ${v} fois d’affilée sans faute`, `Up to ${v} times in a row without a mistake`) : L('1 fois', 'Once')))}</label>
          </details>
        </section>
        ${this.puzzleRushHtml()}
        ${this.drapeauHtml()}
        <section class="card hub-card hub-rush" data-zone="reflexes">
          <h2>${L('⚡ Punitions en série', '⚡ Refutation streak')}</h2>
          <p class="small">${L('Les coups douteux de tes ouvertures s’enchaînent : punis-les avant la fin du chrono, qui raccourcit à chaque réussite. 3 vies. Bats ton record !', 'Dubious moves from your openings come one after another: punish them before the clock runs out; it gets shorter with every success. 3 lives. Beat your best!')}</p>
          <p class="small"><strong>${L(`🏆 Record : ${chargerRush().best}`, `🏆 Best: ${chargerRush().best}`)}</strong> <span class="muted">· ${L(`${this.idsRush().length} ${pl(this.idsRush().length, 'réfutation', 'réfutations')} de tes ouvertures`, `${this.idsRush().length} ${pl(this.idsRush().length, 'refutation', 'refutations')} from your openings`)}</span></p>
          ${isPro() ? '' : `<p class="small muted" data-rush-gratuit>${L(`Gratuit : ${RUSH_GRATUITS} parties par jour (${resteJour(this.rushRestants(), 'fr')}). Pro : sans limite.`, `Free: ${RUSH_GRATUITS} games a day (${resteJour(this.rushRestants(), 'en')}). Pro: unlimited.`)}</p>`}
          <div class="actions"><button type="button" class="primary${this.rushRestants() ? '' : ' quota-off'}" data-rush>${L('⚡ Jouer', '⚡ Play')}</button></div>
        </section>
        <section class="card hub-card" data-zone="reflexes">
          <h2>${L('⏱ Réflexes : coups douteux à punir', '⏱ Reflexes: dubious moves to punish')}</h2>
          ${isPro() ? '' : `<p class="small gratuit-note">${L(`Gratuit : ${LIMITES.reflexes} séries par jour, chacune différente (${resteJour(resteQuota('reflexes'), 'fr')}). Pro : sans limite.`, `Free: ${LIMITES.reflexes} sets a day, each one different (${resteJour(resteQuota('reflexes'), 'en')}). Pro: unlimited.`)}</p>`}
          <p class="small">${L(`Un coup douteux de blitz est joué : enchaîne la punition avant la fin du chrono. ${nTrash} exercices.`, `A dubious blitz move is played: find the punishment before the clock runs out. ${nTrash} exercises.`)}</p>
          <div class="actions"><button type="button" class="primary${resteQuota('reflexes', { pro: isPro() }) ? '' : ' quota-off'}" data-trash>${L('Commencer', 'Start')}</button></div>
          <details class="hub-reglages"><summary class="small">${L(`⚙ Réglages : ${p.tN} exercices · ${p.tTime} s`, `⚙ Settings: ${p.tN} exercises · ${p.tTime} s`)}</summary>
          <label class="row">${L('Répertoire', 'Repertoire')} ${repSel('tRep', p.tRep)}</label>
          <label class="row">${L('Exercices', 'Exercises')} ${opt('tN', [5, 10, 20], p.tN)}</label>
          <label class="row">${L('Temps', 'Time')} ${opt('tTime', [10, 20, 30], p.tTime, (v) => `${v} s`)}</label>
          </details>
        </section>
      </div>
      <div data-zone="plus" data-problemes data-pb-vue-actif="${this.pbVue || ''}">
      <div class="pb-retour-barre" data-pb-retourbar ${this.pbVue ? '' : 'hidden'}><button type="button" class="link-btn" data-pb-retour>${L('‹ Problèmes', '‹ Puzzles')}</button></div>
      ${this.problemesMenuHtml(parcours, parcoursEnHaut)}
      ${parcoursEnHaut ? '' : `<div data-pb-vue="parcours" ${this.pbVue === 'parcours' ? '' : 'hidden'}>${this.parcoursHtml(parcours)}</div>`}
      <div data-pb-vue="depart" ${this.pbVue === 'depart' ? '' : 'hidden'}><section class="card hub-card" data-depart>
        <h2>${L('🎯 Test de départ', '🎯 Starting test')}</h2>
        <p class="small">${(() => { const d = chargerDepart(); return d ? L(`Dernier résultat : <strong>${d.ok} / ${d.total}</strong> (${esc(new Date(d.date).toLocaleDateString(LOC))}).`, `Last result: <strong>${d.ok} / ${d.total}</strong> (${esc(new Date(d.date).toLocaleDateString(LOC))}).`) : L('5 positions de tes ouvertures, un essai chacune : découvre ce que tu sais déjà.', '5 positions from your openings, one try each: find out what you already know.'); })()}</p>
        <div class="actions"><button type="button" data-depart-go>${chargerDepart() ? L('Refaire le test', 'Take the test again') : L('Faire le test', 'Take the test')}</button></div>
      </section></div>
      <div data-pb-vue="erreurs" ${this.pbVue === 'erreurs' ? '' : 'hidden'}>${erVueHtml({ pro: isPro(), reste: resteQuota('erreurs', { pro: isPro() }), parties: this.erParties() })}</div>
      <div data-pb-vue="revanche" ${this.pbVue === 'revanche' ? '' : 'hidden'}>${rvVueHtml({ pro: isPro() })}</div>
      <div data-pb-vue="theme" ${this.pbVue === 'theme' ? '' : 'hidden'}>${this.problemesHtml()}</div>
      <div data-pb-vue="finales" ${this.pbVue === 'finales' ? '' : 'hidden'}>${this.finalesHtml()}</div>
      <div data-pb-vue="milieu" ${this.pbVue === 'milieu' ? '' : 'hidden'}>${this.milieuHtml()}</div>
      <div data-pb-vue="autres" ${this.pbVue === 'autres' ? '' : 'hidden'}><details class="card hub-other" data-other-modes open>
        <summary>${L('Rejouer tes ouvertures · revoir tes positions ratées', 'Replay your openings · review the positions you missed')}</summary>
        <div class="train-setup">
          <p class="small">${L('L’appli joue l’adversaire, tu joues tes coups de mémoire.', 'The app plays the opponent, you play your moves from memory.')}</p>
      <label class="row">${L('Répertoire', 'Repertoire')}
        <select data-p="rep">
          ${actifs.map((id) => `<option value="${id}" ${p.rep === id ? 'selected' : ''}>${esc(REPERTOIRES[id].titre)} (${L('tu as les', 'you play')} ${couleurDe(id) === 'w' ? L('Blancs', 'White') : L('Noirs', 'Black')})</option>`).join('')}
        </select>
      </label>
      <label class="row">Mode
        <select data-p="mode">
          <option value="partie" ${p.mode !== 'revision' ? 'selected' : ''}>${L('Partie contre l’adversaire', 'Game against the opponent')}</option>
          <option value="revision" ${p.mode === 'revision' ? 'selected' : ''}>${L('Revoir mes positions ratées (elles reviennent au bon moment)', 'Review my missed positions (they come back at the right time)')}</option>
        </select>
      </label>
      <p class="small" data-rev-stats>${this.revisionLine(p.rep)}</p>
      <label class="row">${L('Coups de l’adversaire', 'Opponent’s moves')}
        <select data-p="source">
          <option value="lichess" ${p.source === 'lichess' ? 'selected' : ''} ${hasLichess ? '' : 'disabled'}>${L('Parties réelles Lichess', 'Real Lichess games')} (${esc(this.filterLabel())})</option>
          <option value="fiches" ${p.source === 'fiches' || !hasLichess ? 'selected' : ''}>${L('Coups de mes leçons seulement', 'Moves from my lessons only')}</option>
        </select>
      </label>
      ${hasLichess ? '' : L('<p class="muted small">Connecte ton compte Lichess (⚙) pour affronter les coups que jouent vraiment les joueurs de ton niveau.</p>', '<p class="muted small">Connect your Lichess account (⚙) to face the moves players at your level really play.</p>')}
      <label class="row">${L('Nombre de tes coups', 'Number of your moves')} <span class="muted small">${L('(ou de positions en révision)', '(or of positions in review)')}</span>
        <select data-p="length">${[5, 8, 12, 16].map((n) => `<option value="${n}" ${Number(p.length) === n ? 'selected' : ''}>${n}</option>`).join('')}</select>
      </label>
      <p class="muted small">${L('Le filtre de niveau se règle dans « Coup optimal », page Moteur.', 'The level filter is set in “Best move”, Engine page.')}</p>
                  <div class="actions"><button type="button" class="primary" data-start>${L('Commencer', 'Start')}</button></div>
        </div>
      </details></div>
      </div>
      ${isPro() ? '<section class="card hub-card hub-real" data-reelles data-zone="entrainer">' : '<details class="card hub-card hub-real cours-pro" data-reelles data-reelles-pro data-zone="entrainer"><summary>'}
        <h2>${L('🎯 Positions de mes parties', '🎯 Positions from my games')}${lock}</h2>${isPro() ? '' : '</summary>'}
        ${reelles.length ? `<p class="small">${L(`<strong>${reelles.length}</strong> ${pl(reelles.length, 'position tirée', 'positions tirées')} de tes parties Lichess / Chess.com : ${nSort} ${pl(nSort, 'sortie', 'sorties')} de répertoire, ${reelles.length - nSort} ${pl(reelles.length - nSort, 'punition manquée', 'punitions manquées')}. Retrouve le bon coup : une position validée sort de la liste.`, `<strong>${reelles.length}</strong> ${pl(reelles.length, 'position', 'positions')} from your Lichess / Chess.com games: ${nSort} repertoire ${pl(nSort, 'exit', 'exits')}, ${reelles.length - nSort} missed ${pl(reelles.length - nSort, 'punishment', 'punishments')}. Find the right move: a solved position leaves the list.`)}</p>
        <ul class="small real-list">${reelles.slice(0, 3).map((x) => `<li>${esc(x.date ? new Date(x.date).toLocaleDateString(LOC) : '')}${x.opp ? ` · ${L('contre', 'vs')} ${esc(x.opp)}` : ''} · ${x.kind === 'punition' ? L('punition manquée', 'missed punishment') : x.kind === 'moment' ? L('moment clé', 'key moment') : L('sortie du répertoire', 'left the repertoire')}${x.ficheNom ? L(` (« ${esc(x.ficheNom)} »)`, ` (“${esc(x.ficheNom)}”)`) : ''}</li>`).join('')}</ul>
        <div class="actions"><button type="button" class="primary" data-real>${L('Rejouer ces positions', 'Replay these positions')}</button></div>`
    : `<div class="vide-etapes" data-reelles-vide>
          <p class="vide-titre">${L('Tes erreurs deviendront tes exercices', 'Your mistakes will become your exercises')}</p>
          <p class="small muted">${L('Ici arrivent les positions de tes vraies parties où tu as quitté ta théorie ou laissé passer une punition.', 'Here come the positions from your real games where you left your theory or missed a punishment.')}</p>
          <ol>
            <li>${L('Tu charges tes parties en ligne', 'You load your online games')}</li>
            <li>${L('Stockfish repère tes erreurs', 'Stockfish spots your mistakes')}</li>
            <li>${L('Tu les rejoues ici jusqu’à les savoir', 'You replay them here until you know them')}</li>
          </ol>
          <div class="actions"><a class="btn-like primary" href="#/parties">${L('Charger mes parties', 'Load my games')}</a></div>
        </div>`}
      ${isPro() ? '</section>' : '</details>'}
      <details class="card hub-dash" data-zone="entrainer" data-dashboard ${this.dashOpen ? 'open' : ''}><summary><strong>${L('📊 Progression par variante', '📊 Progress by line')}</strong> <span class="muted small">${L('(maîtrise, positions à revoir)', '(mastery, positions to review)')}</span></summary>${this.dashboardHtml(board)}</details>
    </div>`;
    this.el.querySelectorAll('[data-p]').forEach((sel) => sel.addEventListener('change', () => {
      this.prefs[sel.dataset.p] = sel.value;
      try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ }
      this.el.querySelector('[data-rev-stats]').innerHTML = this.revisionLine(this.prefs.rep);
    }));
    // Modules réservés à BlitzRefute Pro : fenêtre de paiement sinon.
    const need = (reason, fn) => () => (isPro() ? fn() : openPaywall({ reason }));
    this.bindRoutine(need(L('L’entraînement en répétition espacée', 'Spaced-repetition practice'), () => {
      // Seulement des variantes déjà apprises ; rythme Blitz uniquement si elles sont maîtrisées.
      const plan = planTheorie(board, this.progress.cours, { peut: canOpenFiche });
      this.runDrill('lignes', plan.ids, { preset: plan.rapide ? { complet: '0', lTemps: 5, lRepet: 1 } : { complet: '0', lTemps: 0, lRepet: 1, apercu: true } });
    }));
    this.el.querySelector('[data-rush]')?.addEventListener('click', () => this.lancerRush());
    this.el.querySelector('[data-depart-go]')?.addEventListener('click', () => this.lancerDepart());
    // Tuiles : une seule section affichée à la fois (choix mémorisé).
    this.el.querySelectorAll('[data-tuile]').forEach((b) => b.addEventListener('click', () => this.montrerZone(b.dataset.tuile, { basculer: true })));
    this.el.querySelector('[data-continuer]')?.addEventListener('click', () => this.executerDemande({ type: 'continuer', hub: true }));
    this.el.querySelector('[data-jouer-ordi]')?.addEventListener('click', () => this.jouerOrdi());
    this.bindJournee();
    this.el.querySelector('[data-start]').addEventListener('click', need(L('Ce mode d’entraînement', 'This training mode'), () => this.start()));
    this.el.querySelectorAll('[data-finale-id]').forEach((b) => b.addEventListener('click', () => {
      const f = FINALES.find((x) => x.id === b.dataset.finaleId);
      if (!f) return;
      this.runFinale(f, { parcours: b.hasAttribute('data-finale-parcours') });
    }));
    this.el.querySelectorAll('[data-milieu-go]').forEach((b) => b.addEventListener('click', () => this.runMilieu()));
    this.el.querySelectorAll('[data-milieu-theme]').forEach((b) => b.addEventListener('click', () => this.renderThemeMilieu(b.dataset.milieuTheme)));
    this.el.querySelector('[data-milieu-choisir]')?.addEventListener('click', () => this.runMilieu(this.el.querySelector('[data-milieu-fiche]')?.value));
    this.bindProblemes();
    this.bindParcours();
    this.el.querySelector('[data-real]')?.addEventListener('click', need(L('« Positions de mes parties »', '“Positions from my games”'), () => this.runReelles()));
    this.el.querySelectorAll('[data-course]').forEach((b) => b.addEventListener('click', () => { if (b.hasAttribute('data-premiere-lecon')) { this.lancerPremiereLecon(b.dataset.course); return; } this.view = 'cours'; this.courseRep = b.dataset.course; this.renderSetup(); window.scrollTo(0, 0); }));
    // Formule gratuite : S'entraîner et Réflexes sur les fiches gratuites (3 par ouverture) ; Pro : toutes.
    const ouvertes = { fiches: board.fiches.filter((f) => canOpenFiche(f.id)) };
    this.el.querySelectorAll('[data-prush-choix]').forEach((b) => b.addEventListener('click', () => {
      this.prefs.prMode = b.dataset.prushChoix;
      try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ }
      this.el.querySelectorAll('[data-prush-choix]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const go = this.el.querySelector('[data-prush-go]');
      if (go) go.textContent = L(`Lancer · ${nomModeRush(b.dataset.prushChoix)}`, `Start · ${nomModeRush(b.dataset.prushChoix)}`);
    }));
    this.el.querySelector('[data-prush-go]')?.addEventListener('click', () => this.lancerPuzzleRush(this.prefs.prMode));
    // Choix sur place (sans redessiner la page : l'écran ne bouge pas) ; les records suivent la pendule choisie.
    const drChoix = (attr, b) => {
      try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ }
      this.el.querySelectorAll(`[${attr}]`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const best = lireDrapeau().best;
      const t = TEMPS_DRAPEAU.includes(this.prefs.drTemps) ? this.prefs.drTemps : 30;
      this.el.querySelectorAll('[data-dr-cat]').forEach((x) => { const r = x.querySelector('.prush-rec b'); const v = best[`${x.dataset.drCat}-${t}`]; if (r) r.textContent = v != null ? `${v}/5` : '—'; });
    };
    this.el.querySelectorAll('[data-dr-cat]').forEach((b) => b.addEventListener('click', () => { this.prefs.drCat = b.dataset.drCat; drChoix('data-dr-cat', b); }));
    this.el.querySelectorAll('[data-dr-temps]').forEach((b) => b.addEventListener('click', () => { this.prefs.drTemps = Number(b.dataset.drTemps); drChoix('data-dr-temps', b); }));
    this.el.querySelector('[data-dr-go]')?.addEventListener('click', () => this.lancerDrapeau());
    this.el.querySelector('[data-teste-go]')?.addEventListener('click', () => {
      const r = this.el.querySelector('[data-teste-rep]')?.value || this.actifs()[0];
      this.prefs.teRep = r;
      try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ }
      this.lancerTeste(r);
    });
    this.el.querySelector('[data-lines]').addEventListener('click', () => {
      const ids = pickFiches(ouvertes, { rep: this.prefs.lRep || null, n: Number(this.prefs.lN) || 3 });
      if (!ids.length) { openPaywall({ reason: L('L’entraînement sur toutes tes variantes', 'Practice on all your lines') }); return; }
      this.runDrill('lignes', ids);
    });
    // Réflexes anti-trash : punitions de TOUTES les fiches de mes ouvertures (formule gratuite : 3 séries par jour,
    // quota-core.js) ; les exercices pas encore faits d'abord, pour que chaque série soit différente (prefs.tVus).
    const trashIds = (rep) => this.idsRush().filter((id) => !rep || this.data.entries.find((x) => x.id === id)?.rep === rep);
    this.el.querySelector('[data-trash]').addEventListener('click', () => {
      const vus = this.prefs.tVus || [];
      const tous = shuffle(trashIds(this.prefs.tRep || null));
      const ids = [...tous.filter((id) => !vus.includes(id)), ...tous.filter((id) => vus.includes(id)).sort((a, b) => vus.indexOf(a) - vus.indexOf(b))].slice(0, Number(this.prefs.tN) || 5);
      if (ids.length) {
        this.prefs.tVus = [...vus.filter((id) => !ids.includes(id)), ...ids].slice(-200);
        try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ }
      }
      if (!ids.length) { openPaywall({ reason: L('Les réflexes sur toutes tes variantes', 'Reflexes on all your lines') }); return; }
      this.runDrill('trash', ids, { timeLimit: Number(this.prefs.tTime) || 10 });
    });
    const siOuverte = (id, quoi, fn) => () => (canOpenFiche(id) ? fn() : openPaywall({ reason: quoi }));
    this.el.querySelectorAll('[data-dash-line]').forEach((b) => b.addEventListener('click', siOuverte(b.dataset.dashLine, L('La révision des lignes', 'Line review'), () => this.runDrill('lignes', [b.dataset.dashLine]))));
    this.el.querySelectorAll('[data-dash-trash]').forEach((b) => b.addEventListener('click', siOuverte(b.dataset.dashTrash, L('Le drill de punition', 'The punishment drill'), () => this.runDrill('trash', [b.dataset.dashTrash], { timeLimit: Number(this.prefs.tTime) || 10 }))));
    this.el.querySelectorAll('[data-dash-lesson]').forEach((b) => b.addEventListener('click', () => this.openLesson(b.dataset.dashLesson)));
    const dash = this.el.querySelector('[data-dashboard]');
    dash?.addEventListener('toggle', () => { this.dashOpen = dash.open; });
    this.el.querySelectorAll('[data-dash-rep]').forEach((b) => b.addEventListener('click', () => {
      this.dashRep = b.dataset.dashRep;
      this.dashOpen = true;
      this.renderSetup();
      this.el.querySelector('[data-dashboard]').scrollIntoView({ block: 'start' });
    }));
  }

  // Aucune ouverture choisie n'a encore de fiche : on le dit, sans rien inventer.
  renderEmpty() {
    const b = this.bientot();
    this.el.innerHTML = `<div class="train-hub"><section class="card hub-empty" data-empty>
      <h2>${L('📖 Entraînement', '📖 Training')}</h2>
      <p>${L(`Les leçons de ${b.length > 1 ? 'tes ouvertures' : 'ton ouverture'} (${b.map((id) => esc(REPERTOIRES[id].titre)).join(', ')}) sont en préparation : chaque ligne y sera vérifiée par Stockfish avant publication.`, `The lines for ${b.length > 1 ? 'your openings' : 'your opening'} (${b.map((id) => esc(REPERTOIRES[id].titre)).join(', ')}) are being prepared: each line will be checked by Stockfish before publication.`)}</p>
      <p class="small muted">${L('En attendant : le Moteur d’analyse et Mes parties marchent pour toutes les ouvertures, et tu peux ajouter une ouverture déjà prête (Gambit Dame, Caro-Kann).', 'Meanwhile: the analysis Engine and My games work for every opening, and you can add an opening that is already available (Queen’s Gambit, Caro-Kann).')}</p>
      <div class="actions"><a class="btn-like primary" href="#/ouvertures">${L('Modifier mes ouvertures', 'Change my openings')}</a><a class="btn-like" href="#/moteur">${L('Ouvrir le Moteur', 'Open the Engine')}</a></div>
    </section></div>`;
  }

  // ---------- Module Apprendre (cours) ----------

  // Ordre du cours : « les plus jouées d'abord » (données Élite) par défaut quand le répertoire en a,
  // sinon l'ordre conseillé (théorie, pièges, coups loufoques).
  // Formule gratuite : les leçons gratuites d'abord (la fiche d'origine en tête : la ligne principale), puis les
  // leçons Pro dans l'ordre choisi. Sinon un débutant tombe d'abord sur une série de leçons verrouillées.
  ordreCours(rep) {
    const o = this.ordreCoursBrut(rep);
    if (isPro()) return o;
    const g = REPERTOIRES[rep]?.gratuites || [];
    // Leçons gratuites : les variantes « théorie » d'abord (un piège en 2e leçon perd les débutants), puis l'ordre de la liste.
    const rang = (e) => (e.badge === 'theorie' ? 0 : 1);
    const libres = o.list.filter((e) => g.includes(e.id)).sort((a, b) => rang(a) - rang(b) || g.indexOf(a.id) - g.indexOf(b.id));
    return { ...o, list: [...libres, ...o.list.filter((e) => !g.includes(e.id))] };
  }

  ordreCoursBrut(rep) {
    const freq = courseOrderFreq(this.data.entries, rep);
    if (this.prefs.cOrdre === 'revoir') {
      // « À revoir d'abord » : variantes à revoir (mes vraies parties), puis les autres jouées, puis le reste.
      const b = bilanFiches(this.progress || loadProgress());
      const rang = (e) => ({ revoir: 0, neutre: 1, solide: 2 }[b[e.id]?.etat] ?? 3);
      const base = freq || courseOrder(this.data.entries, rep);
      const list = base.map((e, i) => ({ e, i })).sort((x, y) => rang(x.e) - rang(y.e) || (b[y.e.id]?.d ?? 0) - (b[x.e.id]?.d ?? 0) || x.i - y.i).map((x) => x.e);
      return { list, parFreq: false, revoir: true, dispo: !!freq };
    }
    const parFreq = !!freq && this.prefs.cOrdre !== 'conseil';
    return { list: parFreq ? freq : courseOrder(this.data.entries, rep), parFreq, dispo: !!freq };
  }

  renderCourse(rep) {
    this.progress = loadProgress();
    const board = dashboard(this.data, this.revision, this.progress);
    const byId = Object.fromEntries(board.fiches.map((f) => [f.id, f]));
    const { list, parFreq, dispo, revoir } = this.ordreCours(rep);
    const bilan = bilanFiches(this.progress);
    const joues = list.filter((e) => bilan[e.id]);
    const aRevoir = joues.filter((e) => bilan[e.id].etat === 'revoir');
    const solides = joues.filter((e) => bilan[e.id].etat === 'solide');
    const next = list.find((e) => !this.progress.cours?.[e.id] && canOpenFiche(e.id));
    const groups = [];
    if (revoir) groups.push({ g: L('Mes points faibles d’abord (d’après mes parties)', 'My weak spots first (from my games)'), items: list });
    else if (parFreq) groups.push({ g: L('Les plus jouées d’abord', 'Most played first'), items: list });
    else {
      for (const e of list) {
        const g = `${e.badge === 'theorie' ? '' : `${({ piege: L('Pièges', 'Traps'), loufoque: L('Coups loufoques à punir', 'Odd moves to punish') })[e.badge]} · `}${e.famille}`;
        if (!groups.length || groups.at(-1).g !== g) groups.push({ g, items: [] });
        groups.at(-1).items.push(e);
      }
    }
    const src = this.data.frequences;
    let n = 0;
    // Formule gratuite : les leçons Pro sont rangées dans un seul bloc replié en bas (liste plus légère).
    const pro = isPro();
    const item = (e) => {
        n++;
        const f = byId[e.id];
        const isNext = next?.id === e.id;
        return `<li class="course-item ${isNext ? 'next' : ''}">
          <div class="course-main"><strong>${esc(e.nom)}</strong>${this.progress.etoiles?.[e.id] ? ` <span class="cours-etoiles" data-etoiles-lecon="${e.id}" aria-label="${L(`${this.progress.etoiles[e.id]} ${pl(this.progress.etoiles[e.id], 'étoile', 'étoiles')} sur 3`, `${this.progress.etoiles[e.id]} ${pl(this.progress.etoiles[e.id], 'star', 'stars')} out of 3`)}">${'★'.repeat(this.progress.etoiles[e.id])}<span class="vide">${'★'.repeat(3 - this.progress.etoiles[e.id])}</span></span>` : ''}
            ${bilan[e.id] ? (() => { const b = bilan[e.id]; return `<div class="small var-bilan ${b.etat}" data-bilan="${e.id}">${{ revoir: L('⚠ À revoir', '⚠ To review'), solide: L('✅ Solide', '✅ Solid'), neutre: '🎮' }[b.etat]} · ${L(`${b.n} ${pl(b.n, 'partie', 'parties')} : ${b.v} V · ${b.nul} N · ${b.d} D`, `${b.n} ${pl(b.n, 'game', 'games')}: ${b.v} W · ${b.nul} D · ${b.d} L`)}${b.sorties ? L(` · ${b.sorties} ${pl(b.sorties, 'sortie', 'sorties')} de leçon`, ` · left the line ${b.sorties} ${pl(b.sorties, 'time', 'times')}`) : ''}${b.punitions ? L(` · ${b.punitions} ${pl(b.punitions, 'punition ratée', 'punitions ratées')}`, ` · ${b.punitions} missed ${pl(b.punitions, 'punishment', 'punishments')}`) : ''}</div>${this.mesPartiesHtml(e)}`; })() : ''}
            <div class="small muted">${this.progress.cours?.[e.id] ? L('📖 Leçon suivie', '📖 Lesson done') : isNext ? L('👉 Prochaine leçon conseillée', '👉 Recommended next lesson') : L('Pas encore vue', 'Not seen yet')}${f.pct ? ` · ${L('maîtrise', 'mastery')} ${f.pct} %` : ''}${parFreq && e.freq ? ` · <span class="freq" title="${L(`Parties du top où ${esc(e.freq.coup)} a été joué dans cette position`, `Top games in which ${esc(e.freq.coup)} was played in this position`)}">${L(`📊 ${e.freq.n} ${pl(e.freq.n, 'partie', 'parties')} du top`, `📊 ${e.freq.n} top ${pl(e.freq.n, 'game', 'games')}`)}</span>` : (parFreq && !e.freq ? L(' · 📊 rare au top', ' · 📊 rare at the top') : '')}</div></div>
          ${f.pct ? `<div class="dash-bar"><span style="width:${f.pct}%" class="${f.pct >= 80 ? 'hi' : f.pct >= 40 ? 'mid' : 'lo'}"></span></div>` : '<span class="dash-vide" aria-hidden="true"></span>'}
          <button type="button" class="${isNext ? 'primary' : ''} small-btn" data-lesson="${e.id}">${!canOpenFiche(e.id) ? '🔒 Pro' : this.progress.cours?.[e.id] ? L('Revoir', 'Review') : L('Commencer', 'Start')}</button>
        </li>`;
    };
    const libres = (items) => (pro ? items : items.filter((e) => canOpenFiche(e.id)));
    const verrou = pro ? [] : list.filter((e) => !canOpenFiche(e.id));
    this.el.innerHTML = `<div class="course">
      <div class="lesson-top">
        <button type="button" class="small-btn" data-back>${L('← Accueil Entraînement', '← Training home')}</button>
        <label class="rep-view-select">${L('Ouverture', 'Opening')} <select data-crep-select>${this.actifs().map((r) => `<option value="${r}" ${r === rep ? 'selected' : ''}>${esc(repLabel(r).replace(/<[^>]+>/g, ''))}</option>`).join('')}</select></label>
        <div class="chips rep-ouvertures">${this.actifs().map((r) => `<button type="button" class="chip" data-crep="${r}" aria-pressed="${r === rep}">${repLabel(r)}</button>`).join('')}</div>
      </div>
      <h2>${L(`📖 Cours : ${esc(REPERTOIRES[rep].titre)} avec les`, `📖 Course: ${esc(REPERTOIRES[rep].titre)} with`)} ${couleurDe(rep) === 'w' ? L('Blancs', 'White') : L('Noirs', 'Black')}</h2>
      <div class="chips" role="group" aria-label="${L('Ordre des leçons', 'Lesson order')}">${dispo ? `<button type="button" class="chip" data-cordre="freq" aria-pressed="${parFreq}">${L('📊 Les plus jouées d’abord', '📊 Most played first')}</button>` : ''}<button type="button" class="chip" data-cordre="revoir" aria-pressed="${!!revoir}">${L('⚠ Mes points faibles d’abord', '⚠ My weak spots first')}</button><button type="button" class="chip" data-cordre="conseil" aria-pressed="${!parFreq && !revoir}">${L('Ordre conseillé', 'Recommended order')}</button></div>
      <div class="${joues.length ? 'card ' : ''}mes-variantes" data-mes-variantes>${joues.length
        ? `<p class="small"><strong>${L(`🎮 D’après mes ${joues.reduce((a, e) => a + bilan[e.id].n, 0)} ${pl(joues.reduce((a, e) => a + bilan[e.id].n, 0), 'partie', 'parties')} dans ces variantes :`, `🎮 Based on my ${joues.reduce((a, e) => a + bilan[e.id].n, 0)} ${pl(joues.reduce((a, e) => a + bilan[e.id].n, 0), 'game', 'games')} in these lines:`)}</strong></p>
          ${aRevoir.length ? `<p class="small">${L('⚠ <strong>À revoir :</strong>', '⚠ <strong>To review:</strong>')} ${aRevoir.map((e) => `<button type="button" class="link-btn" data-lesson="${e.id}">${esc(e.nom)}</button>`).join(', ')}</p>` : L('<p class="small">Aucune variante à revoir pour l’instant 👍</p>', '<p class="small">No line to review for now 👍</p>')}
          ${solides.length ? `<p class="small">${L('✅ <strong>Solides :</strong>', '✅ <strong>Solid:</strong>')} ${solides.map((e) => esc(e.nom)).join(', ')}</p>` : ''}
          <p class="muted tiny">${L('« À revoir » : tu es sorti de la leçon, tu as raté une punition prévue, ou tu as perdu plus de 60 % des points sur 2 parties ou plus. Une défaite ne vient pas forcément de l’ouverture.', '“To review”: you left the line, missed a planned punishment, or lost more than 60% of the points over 2 or more games. A loss does not necessarily come from the opening.')}</p>`
        : L('<p class="small muted">🎮 Importe tes parties dans « Mes parties » : chaque variante affichera ici tes résultats (gagnées, perdues, sorties de leçon).</p>', '<p class="small muted">🎮 Import your games in “My games”: each line will show your results here (won, lost, left the line).</p>')}</div>
      <details class="small muted cours-classement"><summary>${L('ℹ️ Comment sont classées les leçons ?', 'ℹ️ How are the lessons sorted?')}</summary><p>${parFreq ? L(`Classées par fréquence réelle : nombre de parties du top blitz/rapide (Lichess, Chess.com, tournois) où le coup qui définit la variante a été joué${src ? `, données du ${esc(new Date(src.date).toLocaleDateString(LOC))}` : ''}. Fréquence observée, pas une évaluation ; à ton niveau, les coups loufoques sont plus fréquents qu’au top.`, `Sorted by real frequency: number of top blitz/rapid games (Lichess, Chess.com, tournaments) in which the move that defines the line was played${src ? `, data from ${esc(new Date(src.date).toLocaleDateString(LOC))}` : ''}. Observed frequency, not an evaluation; at your level, odd moves are more frequent than at the top.`) : (revoir ? L('Les variantes à revoir d’après mes vraies parties en tête, puis celles jouées sans souci, puis les autres.', 'Lines to review based on my real games first, then those played without trouble, then the others.') : L('Dans l’ordre conseillé : la théorie principale d’abord, puis les pièges et les coups loufoques.', 'In the recommended order: main theory first, then traps and odd moves.'))} ${L('Chaque leçon : présentation → les coups un par un (tu devines d’abord les tiens, jusqu’à 3 étoiles) → à retenir → à toi.', 'Each lesson: introduction → the moves one by one (you guess yours first, up to 3 stars) → key points → your turn.')}</p></details>
      ${groups.filter(({ items }) => libres(items).length).map(({ g, items }) => `<h3 class="course-group">${esc(g)}</h3><ol class="course-list" start="${n + 1}">${libres(items).map(item).join('')}</ol>`).join('')}
      ${verrou.length ? `<details class="cours-pro" data-cours-pro><summary>${L(`🔒 ${verrou.length} autres leçons avec Pro`, `🔒 ${verrou.length} more lessons with Pro`)}</summary><ol class="course-list">${verrou.map(item).join('')}</ol><p class="small"><a href="#/boutique">${L('Voir Pro', 'See Pro')}</a></p></details>` : ''}
    </div>`;
    this.el.querySelector('[data-back]').addEventListener('click', () => { this.view = null; this.renderSetup(); window.scrollTo(0, 0); });
    this.el.querySelectorAll('[data-crep]').forEach((b) => b.addEventListener('click', () => { this.courseRep = b.dataset.crep; this.renderCourse(this.courseRep); }));
    this.el.querySelector('[data-crep-select]')?.addEventListener('change', (ev) => { this.courseRep = ev.target.value; this.renderCourse(this.courseRep); });
    this.el.querySelectorAll('[data-replay]').forEach((b) => b.addEventListener('click', () => this.openLesson(b.dataset.replayFiche, { cmpGameId: b.dataset.replay })));
    this.el.querySelectorAll('[data-cordre]').forEach((b) => b.addEventListener('click', () => {
      this.prefs.cOrdre = b.dataset.cordre;
      try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* stockage plein */ }
      this.renderCourse(rep);
    }));
    this.el.querySelectorAll('[data-lesson]').forEach((b) => b.addEventListener('click', () => this.openLesson(b.dataset.lesson)));
  }

  // Leçon : la leçon simple (un seul écran, on joue la ligne tout de suite) ; la leçon détaillée
  // (présentation, à retenir, séquences jouables, vidéos) au clic, ou depuis « Mes parties » (cmpGameId :
  // comparaison avec cette partie).
  openLesson(id, { cmpGameId = null, direct = false } = {}) {
    const entry = this.data.entries.find((e) => e.id === id);
    if (!entry) return;
    if (!canOpenFiche(id)) { openPaywall({ reason: L(`La leçon « ${entry.nom} »`, `The lesson “${entry.nom}”`) }); return; }
    if (cmpGameId) { this.openLessonDetail(id, { cmpGameId }); return; }
    this.s = null;
    this.view = 'cours';
    this.courseRep = entry.rep;
    window.scrollTo(0, 0);
    const rang = courseOrder(this.data.entries, entry.rep).findIndex((e) => e.id === id);
    ongletLecon(true);
    this.lesson = new LeconSimple({
      el: this.el, data: this.data, entry, numero: rang >= 0 ? rang + 1 : null,
      ouverture: this.data.repertoires[entry.rep]?.titre || '',
      onClose: () => this.retourOuverture(entry.rep),
      onDetail: (fid) => this.openLessonDetail(fid),
      direct,
      engine: this.engine,
      onFini: ({ bons, total }) => this.finLecon(entry, { bons, total }),
    });
  }

  // Fin ou fermeture d'une leçon : retour à la page de son ouverture, dans Apprendre.
  retourOuverture(rep) {
    if (this.lesson) this.lesson.alive = false;
    this.lesson = null;
    this.view = null;
    this.renderSetup();
    window.dispatchEvent(new CustomEvent('ouvrir-ouverture', { detail: rep }));
  }

  openLessonDetail(id, { cmpGameId = null, drill = null, onDrillFini = null } = {}) {
    const entry = this.data.entries.find((e) => e.id === id);
    if (!entry) return;
    if (!canOpenFiche(id)) { openPaywall({ reason: L(`La leçon « ${entry.nom} »`, `The lesson “${entry.nom}”`) }); return; }
    this.s = null;
    this.view = 'cours';
    this.courseRep = entry.rep;
    window.scrollTo(0, 0);
    if (!drill) ongletLecon(true);
    this.lesson = new LessonView({
      el: this.el, data: this.data, entry, complet: false, cmpGameId, // la leçon enseigne la ligne de la fiche
      mesParties: ((this.progress || loadProgress()).parties || []).filter((x) => x.ficheId === entry.id && x.san?.length).sort((a, b) => String(b.date).localeCompare(String(a.date))),
      // Ouverte par la routine (« 1 piège à éviter ») : retour à la routine ; sinon à l'ouverture, dans Apprendre.
      onClose: () => (drill ? (this.lesson = null, this.renderSetup()) : this.retourOuverture(entry.rep)),
      onRejouer: (fid) => this.openLesson(fid, { direct: true }),
      onDrillFini,
    });
    // Routine « 1 piège à éviter » : directement la séquence à jouer coup par coup.
    if (drill && entry[drill]) { this.lesson.go(2); this.lesson.startDrill(drill); }
  }

  // Bloc « 1 piège à éviter » : un piège (ou une punition) de mes ouvertures, JAMAIS celui d'une leçon faite
  // aujourd'hui (retour du 2026-12-05 : c'était le même piège que dans le cours) ; d'abord ceux pas encore rejoués
  // dans la routine (`prefs.pVus`), parmi les leçons déjà suivies de préférence ; coché quand la séquence est jouée.
  lancerPiege() {
    const cours = (this.progress || loadProgress()).cours || {};
    const ok = this.data.entries.filter((e) => this.actifs().includes(e.rep) && (e.piege || e.punition) && canOpenFiche(e.id));
    if (!ok.length) { toast(L('Pas encore de piège dans tes ouvertures : fais une leçon.', 'No trap in your openings yet: do a lesson.')); return; }
    const aujourdhui = jour();
    const vuAujourdhui = (e) => cours[e.id]?.vue && jour(new Date(cours[e.id].vue)) === aujourdhui;
    const autres = ok.filter((e) => !vuAujourdhui(e));
    const pool = autres.length ? autres : ok;
    const pVus = Array.isArray(this.prefs.pVus) ? this.prefs.pVus : [];
    const neufs = pool.filter((e) => !pVus.includes(e.id));
    const groupe = neufs.length ? neufs : pool;
    const etudies = groupe.filter((e) => cours[e.id]);
    const liste = etudies.length ? etudies : groupe;
    const n = Math.floor(Date.parse(`${aujourdhui}T12:00:00Z`) / 86400000);
    const e = liste[n % liste.length];
    this.prefs.pVus = [...(neufs.length ? pVus : []), e.id].slice(-200);
    try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ }
    this.openLessonDetail(e.id, { drill: e.piege ? 'piege' : 'punition', onDrillFini: () => enregistrer(cocher(charger(), jour(), 'piege', true)) });
    this.view = null; // « Retour » ramène à la routine, pas à la liste des leçons
  }

  // Bloc « 1 mat à réussir » : le premier mat pas encore réussi (sinon un mat différent chaque jour).
  lancerFinale() {
    const p = chargerFinales();
    const mats = FINALES.filter((f) => f.but === 'mat');
    const liste = mats.length ? mats : FINALES;
    const n = Math.floor(Date.parse(`${jour()}T12:00:00Z`) / 86400000);
    const f = liste.find((x) => !p[x.id]?.ok) || liste[n % liste.length];
    this.runFinale(f, { routine: true });
  }

  // Fin de leçon (maquette TN9QLGSpvYYC6n5tnhT6KZ) : « Encore, jusqu'à la savoir » (la même ligne, de mémoire, sans
  // aide, jusqu'à 3 réussites sans faute d'affilée) et « Teste-la contre un adversaire ».
  encoreHtml(n) {
    const su = n >= SU_OBJECTIF;
    return `<div class="bravo-encore" data-bravo-encore><p class="th-lab">${L('Jusqu’à la savoir', 'Until you know it')}</p>
      <p><span class="encore-points" aria-hidden="true">${'●'.repeat(n)}<span class="vide">${'●'.repeat(SU_OBJECTIF - n)}</span></span>
      <span data-encore-compte>${su ? L('Tu la sais : 3 réussites sans faute d’affilée !', 'You know it: 3 flawless runs in a row!') : L(`${n} ${pl(n, 'réussite', 'réussites')} sans faute sur ${SU_OBJECTIF}`, `${n} flawless ${pl(n, 'run', 'runs')} out of ${SU_OBJECTIF}`)}</span></p></div>
      <div class="bravo-boutons">${su ? '' : `<button type="button" class="bravo-bouton" data-bravo-encore-go><strong>${L('Encore, jusqu’à la savoir', 'Again, until you know it')}</strong><span class="small muted">${L('la même ligne, sans aide', 'the same line, no help')}</span></button>`}
      <button type="button" class="bravo-bouton" data-bravo-teste><strong>${L('Teste-la contre un adversaire', 'Test it against an opponent')}</strong><span class="small muted">${L('les coups des joueurs de ton niveau', 'the moves players at your level make')}</span></button></div>`;
  }

  brancherEncore(e2) {
    this.el.querySelector('[data-bravo-teste]')?.addEventListener('click', () => this.lancerTeste(e2.rep, e2));
    this.el.querySelector('[data-bravo-encore-go]')?.addEventListener('click', () => {
      this.runDrill('lignes', [e2.id], { preset: { lRepet: 1, lTemps: 0, complet: '0', apercu: false }, then: (r) => this.finEncore(e2, r) });
    });
  }

  finEncore(e2, r) {
    const p = loadProgress();
    const sansFaute = (r.results || []).length > 0 && r.results.every((x) => x.ok);
    const n = noterPassage(p, e2.id, sansFaute);
    saveProgress(p);
    const su = n >= SU_OBJECTIF;
    this.renderBravo({
      titre: su ? L('Tu la sais !', 'You know it!') : sansFaute ? L('Sans faute !', 'Flawless!') : L('Presque !', 'Almost!'),
      texte: su ? L(`« ${nomLecon(e2)} » : 3 fois sans faute d’affilée. Elle reviendra en révision pour que tu ne l’oublies pas.`, `“${e2.nom}”: 3 flawless runs in a row. It will come back in your reviews so you don’t forget it.`)
        : sansFaute ? L(`Encore ${SU_OBJECTIF - n} ${pl(SU_OBJECTIF - n, 'fois', 'fois')} sans faute et tu la sais.`, `${SU_OBJECTIF - n} more flawless ${pl(SU_OBJECTIF - n, 'run', 'runs')} and you know it.`)
          : L('Une erreur : le compteur repart de zéro. Recommence, tu y es presque.', 'One mistake: the count starts again from zero. Try again, you’re nearly there.'),
      entry: e2,
      extra: this.encoreHtml(n),
    });
    this.brancherEncore(e2);
  }

  // « Teste ton ouverture » : l'adversaire joue les coups réels de ton niveau (ou ceux de tes leçons) ; seulement
  // les leçons ouvertes (formule gratuite : les variantes gratuites). fiche : « Teste-la » après une leçon.
  // Puzzle Rush (S'entraîner) : 3 modes avec leur record ; gratuit : LIMITES.puzzleRush par jour.
  puzzleRushHtml() {
    const mode = MODES_RUSH[this.prefs.prMode] ? this.prefs.prMode : 'm3';
    const d = lireRushPuzzles();
    const sous = { m3: L('Vite, très vite', 'Fast, very fast'), m5: L('Un peu plus de réflexion', 'A bit more thinking time'), survie: L('Sans chrono', 'No clock') };
    return `<section class="card hub-card hub-prush" data-zone="rush" data-prush-carte>
      <h2>${L('⏱ Sprint tactique', '⏱ Tactics Sprint')}</h2>
      <p class="small">${L('Le plus de problèmes possible, du plus facile au plus dur. 3 erreurs et c’est fini.', 'As many puzzles as you can, from easiest to hardest. 3 mistakes and it’s over.')}</p>
      <div class="prush-modes" role="group" aria-label="${L('Mode', 'Mode')}">${Object.keys(MODES_RUSH).map((m) => `<button type="button" class="prush-mode" data-prush-choix="${m}" aria-pressed="${m === mode}"><span><b>${esc(nomModeRush(m))}</b><small>${sous[m]}</small></span><span class="prush-rec"><b>${d.best[m] || '—'}</b><small>${L('record', 'best')}</small></span></button>`).join('')}</div>
      <div class="actions"><button type="button" class="primary${resteQuota('puzzleRush', { pro: isPro() }) ? '' : ' quota-off'}" data-prush-go>${L(`Lancer · ${nomModeRush(mode)}`, `Start · ${nomModeRush(mode)}`)}</button></div>
      ${isPro() ? '' : `<p class="small gratuit-note" data-quota="puzzleRush">${L(`Gratuit : ${LIMITES.puzzleRush} sprints par jour (${resteJour(resteQuota('puzzleRush'), 'fr')}). Pro : sans limite.`, `Free: ${LIMITES.puzzleRush} sprints a day (${resteJour(resteQuota('puzzleRush'), 'en')}). Pro: unlimited.`)}</p>`}
    </section>`;
  }

  // « Avant le drapeau » (S'entraîner, zone Contre la montre) : gagner une position avant la chute de la pendule.
  // Gratuit : LIMITES.drapeau séries par jour.
  drapeauHtml() {
    const cat = CATS_DRAPEAU.includes(this.prefs.drCat) ? this.prefs.drCat : 'mats';
    const temps = TEMPS_DRAPEAU.includes(this.prefs.drTemps) ? this.prefs.drTemps : 30;
    const d = lireDrapeau();
    const ic = { mats: '♛', gagnantes: '♞', pions: '♟' };
    return `<section class="card hub-card hub-drapeau" data-zone="rush" data-drapeau-carte>
      <h2>${L('🏁 Avant le drapeau', '🏁 Before the flag')}</h2>
      <p class="small">${L('Une position gagnante, ta pendule qui tourne : conclus avant la chute du drapeau. L’ordinateur se défend au mieux, son temps ne compte pas.', 'A winning position, your clock ticking: finish it before your flag falls. The computer defends its best, its time does not count.')}</p>
      <div class="prush-modes" role="group" aria-label="${L('Quoi gagner', 'What to win')}">${CATS_DRAPEAU.map((c) => `<button type="button" class="prush-mode" data-dr-cat="${c}" aria-pressed="${c === cat}"><span><b><span class="dr-ic" aria-hidden="true">${ic[c]}</span> ${esc(nomCatDrapeau(c))}</b><small>${esc(sousCatDrapeau(c))}</small></span><span class="prush-rec"><b>${d.best[`${c}-${temps}`] != null ? `${d.best[`${c}-${temps}`]}/5` : '—'}</b><small>${L('record', 'best')}</small></span></button>`).join('')}</div>
      <div class="dr-temps" role="group" aria-label="${L('Ta pendule', 'Your clock')}">${TEMPS_DRAPEAU.map((t) => `<button type="button" data-dr-temps="${t}" aria-pressed="${t === temps}">${t < 60 ? `${t} s` : '1 min'}</button>`).join('')}</div>
      <div class="actions"><button type="button" class="primary${resteQuota('drapeau', { pro: isPro() }) ? '' : ' quota-off'}" data-dr-go>${L('C’est parti', 'Let’s go')}</button></div>
      ${isPro() ? '' : `<p class="small gratuit-note" data-quota="drapeau">${L(`Gratuit : ${LIMITES.drapeau} séries par jour (${resteJour(resteQuota('drapeau'), 'fr')}). Pro : sans limite.`, `Free: ${LIMITES.drapeau} runs a day (${resteJour(resteQuota('drapeau'), 'en')}). Pro: unlimited.`)}</p>`}
    </section>`;
  }

  async lancerDrapeau() {
    const cat = CATS_DRAPEAU.includes(this.prefs.drCat) ? this.prefs.drCat : 'mats';
    const temps = TEMPS_DRAPEAU.includes(this.prefs.drTemps) ? this.prefs.drTemps : 30;
    if (!resteQuota('drapeau', { pro: isPro() })) { this.doseFinie('drapeau'); return; }
    const pool = await reserveDrapeau(cat);
    if (!pool.length) { this.el.querySelector('[data-drapeau-carte] .actions')?.insertAdjacentHTML('afterend', `<p class="small">${L('Positions indisponibles pour le moment : vérifie ta connexion, puis réessaie.', 'Positions unavailable for now: check your connection, then try again.')}</p>`); return; }
    compterQuota('drapeau', { pro: isPro() });
    this.arreterEnCours();
    this.view = 'drapeau';
    window.scrollTo(0, 0);
    this.drill = new DrapeauRunner({
      el: this.el, engine: this.engine, cat, temps,
      liste: serieDrapeau(pool, { temps, rates: lireDrapeau().rates }),
      onRejouer: () => this.lancerDrapeau(),
      onQuitter: () => { this.drill = null; this.view = null; this.renderSetup(); this.montrerZone('rush'); },
    });
  }

  lancerPuzzleRush(mode) {
    mode = MODES_RUSH[mode] ? mode : 'm3';
    if (!resteQuota('puzzleRush', { pro: isPro() })) { this.doseFinie('puzzleRush'); return; }
    compterQuota('puzzleRush', { pro: isPro() });
    this.arreterEnCours();
    this.view = 'puzzleRush';
    window.scrollTo(0, 0);
    this.drill = new PuzzleRushRunner({
      el: this.el, mode,
      onRejouer: (m) => this.lancerPuzzleRush(m),
      onQuitter: () => { this.drill = null; this.view = null; this.renderSetup(); this.montrerZone('rush'); },
    });
  }

  lancerTeste(rep, fiche = null) {
    rep = rep || this.actifs()[0];
    if (!rep) return;
    this.arreterEnCours();
    this.view = 'teste';
    const entries = this.data.entries.filter((e) => e.rep === rep && canOpenFiche(e.id));
    this.teste = new TesteRunner({
      el: this.el, data: { entries }, rep, fiche, engine: this.engine, client: this.client,
      getFilter: this.getFilter, filterLabel: this.filterLabel,
      onQuitter: () => { this.view = null; this.renderSetup(); this.montrerZone('entrainer'); },
    });
  }

  // Fin de la leçon simple : leçon suivie, étoiles, puis l'écran « Bravo » (le piège ou la punition en une
  // phrase, la prochaine étape en gros ; le détail derrière « En savoir plus »).
  finLecon(e2, { bons, total }) {
    const fid = e2.id;
    const p = loadProgress();
    recordLesson(p, fid);
    recordEtoiles(p, fid, etoilesPour(bons, total));
    const sue = noterPassage(p, fid, bons === total);
    saveProgress(p);
    // Une leçon par jour dans la routine : le bloc « 1 leçon » est coché, la prochaine étape passe à la suite
    // (pas de variante sur variante) ; les autres variantes restent dans « Apprendre ».
    this.cocherTheorie(fid);
    const drill = trashDrill(e2, this.data.repertoires[e2.rep].couleur);
    const c = e2.piege || e2.punition;
    // Le piège / la punition part souvent d'un autre ordre de coups que la ligne jouée : on montre les coups à
    // partir de l'endroit où ils s'écartent de la leçon, sinon le texte (« la Dame b3… ») ne se comprend pas.
    const ecart = (() => {
      if (!c?.san?.length) return '';
      let k = 0;
      while (k < c.san.length && c.san[k] === e2.san?.[k]) k++;
      const ply = (i) => `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '…'}`;
      const coups = c.san.slice(k).map((m, j) => { const i = k + j; const fr = sanFr(m) + (i === c.marked ? '?' : ''); return i % 2 === 0 || j === 0 ? `${ply(i)}${fr}` : fr; });
      const debut = c.san.slice(0, k).map((m, i) => (i % 2 === 0 ? `${ply(i)}${sanFr(m)}` : sanFr(m))).join(' ');
      return k >= c.san.length ? '' : `<p class="small bravo-ecart">${k ? L(`Après ${esc(debut)}, si la partie continue`, `After ${esc(debut)}, if the game goes`) : L('Si la partie commence par', 'If the game starts with')} <strong class="coups">${esc(coups.join(' '))}</strong> :</p>`;
    })();
    // Moment en 3D (14 déc.) : le piège / la punition rejoué sur l'échiquier en verre (js/piege3d.js), si le
    // réglage « Moments en 3D » est actif et que l'appareil affiche la 3D.
    const voir3d = c?.san?.length && disponible3D()
      ? `<p><button type="button" class="primary p3d-lancer" data-bravo-3d>${e2.piege ? L('Voir le piège en 3D', 'See the trap in 3D') : L('Voir la punition en 3D', 'See the punishment in 3D')}</button></p>` : '';
    const retenir = c ? `<div class="bravo-retenir" data-bravo-retenir><h3>${e2.piege ? L('Le piège à éviter', 'The trap to avoid') : L('La punition à connaître', 'The punishment to know')}</h3>${ecart}<p>${esc(premierePhrase(c.texte))}</p>${voir3d}</div>` : '';
    this.renderBravo({
      titre: L('Leçon terminée !', 'Lesson completed!'),
      texte: bons >= total * 0.7
        ? L(`Tu sais maintenant jouer « ${nomLecon(e2)} ». Tu as trouvé ${bons} ${pl(bons, 'coup', 'coups')} sur ${total} du premier coup.`, `You can now play “${e2.nom}”. You found ${bons} ${pl(bons, 'move', 'moves')} out of ${total} on the first try.`)
        : L(`Tu as fait « ${nomLecon(e2)} » jusqu’au bout. Tu as trouvé ${bons} ${pl(bons, 'coup', 'coups')} sur ${total} du premier coup : rejoue-la bientôt pour la retenir.`, `You played “${e2.nom}” to the end. You found ${bons} ${pl(bons, 'move', 'moves')} out of ${total} on the first try: play it again soon to remember it.`),
      entry: e2,
      etoiles: (p.etoiles || {})[fid] || 0,
      avant: retenir,
      extra: `${this.encoreHtml(sue)}<p class="small bravo-apprendre" data-bravo-apprendre>${L('Envie d’une autre variante ? Toutes tes ouvertures et leurs variantes sont dans', 'Want another line? All your openings and their lines are in')} <button type="button" class="link-btn" data-bravo-zone-apprendre>${L('« Apprendre »', '“Learn”')}</button>.</p><p class="small"><button type="button" class="small-btn" data-bravo-detail>${L('En savoir plus : le plan, le piège coup par coup, les vidéos', 'Learn more: the plan, the trap move by move, videos')}</button>${drill ? ` <button type="button" class="small-btn" data-after-drill="${fid}">${L('⏱ Tester la punition', '⏱ Test the punishment')}</button>` : ''}</p>`,
    });
    this.el.querySelector('[data-bravo-3d]')?.addEventListener('click', () => {
      let k = 0;
      while (k < c.san.length && c.san[k] === e2.san?.[k]) k++;
      rejouer3D({ san: c.san, marked: c.marked ?? -1, debut: Math.min(k, c.marked ?? k), camp: this.data.repertoires[e2.rep]?.couleur === 'b' ? 'b' : 'w', titre: e2.nom, piege: !!e2.piege, texte: premierePhrase(c.texte) });
    });
    this.el.querySelector('[data-bravo-detail]')?.addEventListener('click', () => this.openLessonDetail(fid));
    this.brancherEncore(e2);
    this.el.querySelector('[data-bravo-zone-apprendre]')?.addEventListener('click', () => { this.view = null; this.renderSetup(); this.montrerZone('apprendre'); });
    this.el.querySelector('[data-after-drill]')?.addEventListener('click', () => (isPro() ? this.runDrill('trash', [fid], { timeLimit: 20 }) : openPaywall({ reason: L('Le drill de punition', 'The punishment drill') })));
  }

  // ---------- Test de départ ----------

  lancerDepart() {
    const positions = positionsDepart(this.data.entries, this.actifs());
    if (!positions.length) { this.renderSetup(); return; }
    this.s = null;
    const tree = Object.fromEntries(this.actifs().map((r) => [r, buildTree(this.data.entries, r)]));
    this.drill = new DrillRunner({
      el: this.el, data: this.data, kind: 'examen', ids: [], tree, engine: this.engine, positions,
      progress: loadProgress(),
      gradePos: (rep, k, ok) => this.gradePos(rep, k, ok),
      onDone: (r) => { this.drill = null; this.view = null; this.finDepart(r.results || []); },
    });
    window.scrollTo(0, 0);
  }

  finDepart(resultats) {
    if (!resultats.length) { this.renderSetup(); return; }
    const b = bilanDepart(resultats);
    enregistrerDepart({ date: new Date().toISOString(), ...b });
    this.renderSetup();
    const fiches = b.ratees.map((id) => this.data.entries.find((e) => e.id === id)).filter(Boolean);
    const msg = b.ok === b.total
      ? L(`🎯 Test de départ : ${b.ok} / ${b.total} — tu connais déjà bien tes ouvertures ! Passe aux variantes suivantes.`, `🎯 Starting test: ${b.ok} / ${b.total} — you already know your openings well! Move on to the next lines.`)
      : L(`🎯 Test de départ : ${b.ok} / ${b.total}. À apprendre en priorité :`, `🎯 Starting test: ${b.ok} / ${b.total}. To learn first:`);
    this.el.querySelector('.hub-head')?.insertAdjacentHTML('afterbegin', `<div class="hub-result depart-result"><p>${esc(msg)}</p>${fiches.length ? `<ul class="small">${fiches.map((e) => `<li>${esc(e.nom)} <button type="button" class="small-btn" data-depart-lecon="${e.id}">${canOpenFiche(e.id) ? L('📖 Apprendre', '📖 Learn') : '🔒 Pro'}</button></li>`).join('')}</ul>` : ''}</div>`);
    this.el.querySelectorAll('[data-depart-lecon]').forEach((x) => x.addEventListener('click', () => this.openLesson(x.dataset.departLecon)));
  }

  // ---------- Rush réfutations ----------

  // Positions du Rush : punitions de toutes les fiches de mes ouvertures (formule gratuite : RUSH_GRATUITS parties par jour).
  idsRush() {
    return this.data.entries.filter((e) => this.actifs().includes(e.rep) && trashDrill(e, this.data.repertoires[e.rep].couleur)).map((e) => e.id);
  }

  rushRestants() { return isPro() ? Infinity : Math.max(0, RUSH_GRATUITS - partiesDuJour(chargerRush())); }

  lancerRush() {
    const ids = this.idsRush();
    if (!ids.length) return;
    if (!this.rushRestants()) { this.doseFinie('rush'); return; }
    this.runDrill('trash', ids, { rush: true });
    window.scrollTo(0, 0);
  }

  finRush(score) {
    const r = enregistrerRush(score);
    // Bloc « Vitesse : 1 Rush » de la routine (joueur hors ligne) : coché à la fin de la partie.
    if (this.rushRoutine) { this.rushRoutine = false; enregistrer(cocher(charger(), jour(), 'vitesse', true)); }
    if (this.retourAccueil(L(`⚡ Rush : ${score}.`, `⚡ Rush: ${score}.`))) return;
    this.renderSetup();
    const reste = this.rushRestants();
    const plus = isPro() ? '' : (reste ? L(` Encore ${reste} ${pl(reste, 'partie gratuite', 'parties gratuites')} aujourd’hui.`, ` ${reste} free ${pl(reste, 'game', 'games')} left today.`) : L(` C’était ta dernière partie gratuite du jour (${RUSH_GRATUITS} par jour) : reviens demain, ou passe Pro pour jouer sans limite.`, ` That was your last free game today (${RUSH_GRATUITS} a day): come back tomorrow, or go Pro to play without limits.`));
    const msg = r.record
      ? L(`⚡ Rush : ${score} — nouveau record 🏆 (avant : ${r.avant}).`, `⚡ Rush: ${score} — new personal best 🏆 (before: ${r.avant}).`)
      : L(`⚡ Rush : ${score} (record : ${r.best}).`, `⚡ Rush: ${score} (best: ${r.best}).`);
    this.el.querySelector('.hub-head')?.insertAdjacentHTML('afterbegin', `<p class="hub-result">${esc(msg + plus)} <button type="button" class="small-btn" data-rush-encore>${L('Rejouer', 'Play again')}</button></p>`);
    this.el.querySelector('[data-rush-encore]')?.addEventListener('click', () => this.lancerRush());
  }

  // ---------- Modules Lignes / Anti-trash ----------

  // preset : réglages imposés pour cette séance seulement (ex. routine du jour).
  runDrill(kind, ids, { timeLimit = 10, then = null, guided = false, preset = null, rush = false } = {}) {
    if (!ids.length) { this.renderSetup(); return; }
    // Formule gratuite : séries de Réflexes anti-trash limitées par jour (quota-core.js) ; le Rush a son compteur.
    if (kind === 'trash' && !rush) {
      if (!resteQuota('reflexes', { pro: isPro() })) { this.doseFinie('reflexes'); return; }
      compterQuota('reflexes', { pro: isPro() });
    }
    this.s = null;
    window.scrollTo(0, 0); // sur téléphone, l'exercice s'ouvre sur l'échiquier, pas en bas de page
    const tree = Object.fromEntries(this.actifs().map((r) => [r, buildTree(this.data.entries, r)]));
    const p = { ...this.prefs, ...preset };
    this.drill = new DrillRunner({
      el: this.el, data: this.data, kind, ids, tree, timeLimit, guided, engine: this.engine, rush,
      complet: p.complet !== '0',
      tempsCoup: kind === 'lignes' && !guided ? Number(p.lTemps) || 0 : 0,
      repeter: kind === 'lignes' && !guided ? Number(p.lRepet) || 1 : 1,
      apercu: kind === 'lignes' && !guided && !!p.apercu,
      progress: this.progress || loadProgress(),
      gradePos: (rep, k, ok) => this.gradePos(rep, k, ok),
      onDone: (r) => {
        this.drill = null;
        if (kind === 'lignes' && !guided && r.total) marquerDemarrage('memoire');
        if (then && r.total) { then(r); return; }
        this.lastResult = r;
        this.view = null;
        if (r.rush) { this.finRush(r.rush.score); return; }
        if (this.retourAccueil()) return;
        this.renderSetup();
        const msg = r.kind === 'trash'
          ? L(`Drill terminé : ${r.ok} / ${r.total} ${pl(r.total, 'punition réussie', 'punitions réussies')}${r.best ? `, meilleur temps ${(r.best / 1000).toFixed(1).replace('.', ',')} s` : ''}.`, `Drill finished: ${r.ok} / ${r.total} ${pl(r.total, 'punishment', 'punishments')} found${r.best ? `, best time ${(r.best / 1000).toFixed(1)} s` : ''}.`)
          : L(`Lignes terminées : ${r.ok} / ${r.total} sans faute.`, `Lines finished: ${r.ok} / ${r.total} without a mistake.`);
        this.el.querySelector('.hub-head').insertAdjacentHTML('afterbegin', `<p class="hub-result">${esc(msg)}</p>`);
      },
    });
  }

  // Mes vraies parties dans une variante : résultat, coup où la partie quitte la fiche, relecture.
  mesPartiesHtml(e) {
    const list = (this.progress.parties || []).filter((x) => x.ficheId === e.id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!list.length) return '';
    const res = { victoire: L('✅ gagnée', '✅ won'), défaite: L('❌ perdue', '❌ lost'), nulle: L('½ nulle', '½ draw') };
    const ecart = (x) => {
      if (x.ecart == null) return '';
      const no = `${Math.floor(x.ecart / 2) + 1}${x.ecart % 2 ? '…' : '.'}`;
      return x.sortie ? L(` · je quitte la leçon au coup ${no}`, ` · I leave the line on move ${no}`) : x.ecart >= e.uci.length ? L(' · leçon suivie jusqu’au bout', ' · line followed to the end') : L(` · l’adversaire quitte la leçon au coup ${no}`, ` · the opponent leaves the line on move ${no}`);
    };
    return `<details class="mes-parties-var" data-mes-parties="${e.id}"><summary class="small">${L('🎮 Mes parties dans cette variante', '🎮 My games in this line')} (${list.length})</summary>
      <ul class="small">${list.map((x) => `<li><span>${esc(x.date ? new Date(x.date).toLocaleDateString(LOC) : '')}${x.opp ? ` · ${L('contre', 'vs')} ${esc(x.opp)}` : ''} · ${res[x.outcome] || ''}${ecart(x)}</span>
        ${x.san?.length ? `<button type="button" class="small-btn" data-replay="${esc(x.gameId)}" data-replay-fiche="${esc(e.id)}">${L('▶ Comparer avec la théorie', '▶ Compare with theory')}</button>` : L('<span class="muted tiny">(rouvre « Mes parties » pour pouvoir la comparer)</span>', '<span class="muted tiny">(reopen “My games” to be able to compare it)</span>')}${/^https:\/\//.test(x.url || "") ? ` <a class="tiny" href="${esc(x.url)}" target="_blank" rel="noopener">↗</a>` : ''}</li>`).join('')}</ul>
      <p class="muted tiny">${L('« Comparer » ouvre la leçon sur le coup où ta partie quitte la théorie : bascule 📖 Théorie / 🎮 Ma partie sur le même échiquier.', '“Compare” opens the lesson at the move where your game leaves theory: switch 📖 Theory / 🎮 My game on the same board.')}</p>
    </details>`;
  }

  // ---------- Ma routine du jour (routine-core.js) ----------

  // « Mes variantes apprises » : leçons suivies, la plus récente d'abord (nom, ECO, coups, maîtrise),
  // à recopier dans ses notes (bouton Copier) ou à revoir.
  apprises() {
    const cours = this.progress.cours || {};
    return this.data.entries.filter((e) => cours[e.id]).sort((a, b) => (cours[b.id].vue || 0) - (cours[a.id].vue || 0));
  }

  coupsTexte(e) {
    return e.san.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${sanFr(s)}` : sanFr(s))).join(' ');
  }

  apprisesHtml(board) {
    const list = this.apprises();
    if (!list.length) return '';
    const pct = (id) => board.fiches.find((f) => f.id === id)?.pct ?? 0;
    return `<details class="routine-appris" data-appris><summary class="small"><strong>${L('📒 Mes variantes apprises', '📒 My learned lines')} (${list.length})</strong></summary>
      <ol class="appris-list">${list.map((e) => `<li><div><span class="badge eco">${esc(e.eco)}</span> <strong>${esc(e.nom)}</strong>
        <span class="muted tiny">· ${esc(REPERTOIRES[e.rep]?.titre || e.rep)} · ${L('apprise le', 'learned on')} ${esc(new Date(this.progress.cours[e.id].vue).toLocaleDateString(LOC))} · ${L('maîtrise', 'mastery')} ${pct(e.id)} %</span></div>
        <p class="small appris-coups">${esc(this.coupsTexte(e))}</p>
        <button type="button" class="small-btn" data-appris-lecon="${esc(e.id)}">${L('Revoir la leçon', 'Review the lesson')}</button></li>`).join('')}</ol>
      <div class="actions"><button type="button" class="small-btn" data-appris-copier>${L('📋 Copier la liste (pour mes notes)', '📋 Copy the list (for my notes)')}</button> <span class="small muted" data-appris-msg></span></div>
    </details>`;
  }

  // Prochaine leçon de la routine : le répertoire le moins avancé qui a encore une leçon à voir.
  prochaineLecon(next, seen) {
    const reps = this.actifs().filter((r) => next(r)).sort((a, b) => seen(a) - seen(b));
    return reps.length ? next(reps[0]) : null;
  }

  profilTexte(p) {
    if (p.horsLigne) return `${L(`${p.temps} min par jour`, `${p.temps} min a day`)} · ${L('parties contre Miguel', 'games against Miguel')}`;
    return `${L(`${p.temps} min par jour`, `${p.temps} min a day`)} · ${p.sites.map((x) => SITES[x]).join(' + ')} · ${p.cadences.map((x) => CADENCES[x]).join(', ')}`;
  }

  // Trois questions pour construire la routine (premier lancement, ou « Modifier »).
  profilHtml(profil) {
    const p = profil || { temps: 45, sites: [], cadences: [] };
    const chk = (name, val, label, on) => `<label class="chip-check"><input type="${name === 'temps' ? 'radio' : 'checkbox'}" name="rp-${name}" value="${val}" ${on ? 'checked' : ''}> ${esc(label)}</label>`;
    return `<section class="card routine routine-setup" data-routine data-routine-profil>
      <h2>${L('📅 Construisons ton plan du jour', '📅 Let’s build your daily plan')}</h2>
      <p class="small">${L('Trois questions, et l’appli te prépare chaque jour un programme adapté. Tu pourras les changer quand tu veux.', 'Three questions, and the app prepares a tailored programme for you every day. You can change them whenever you like.')}</p>
      <fieldset><legend>${L('Ce que tu veux, d’abord', 'What you want, first')}</legend>${Object.entries(OBJECTIFS).filter(([k, o]) => !o.ancien || p.objectif === k).map(([k, o]) => `<label class="chip-check"><input type="radio" name="rp-objectif" value="${k}" ${p.objectif === k ? 'checked' : ''}> ${esc(o.nom)}</label>`).join('')}</fieldset>
      <fieldset><legend>${L('Tu perds surtout à cause de…', 'You mostly lose because of…')}</legend>${Object.entries(BESOINS).map(([k, o]) => chk('besoins', k, o.nom, (p.besoins || []).includes(k))).join('')}</fieldset>
      <fieldset><legend>${L('⏱ Combien de temps par jour ?', '⏱ How much time per day?')}</legend>${TEMPS.map((t) => chk('temps', t, `${t} min`, Number(p.temps) === t)).join('')}
        <label class="chip-check">${L('Autre :', 'Other:')} <input type="number" inputmode="numeric" min="${TEMPS_MIN}" max="${TEMPS_MAX}" step="1" name="rp-temps-libre" value="${TEMPS.includes(Number(p.temps)) ? '' : esc(p.temps)}" placeholder="${L('ex. 25', 'e.g. 25')}" aria-label="${L('Minutes par jour', 'Minutes per day')}"> min</label></fieldset>
      <fieldset><legend>${L('🌐 Où joues-tu ?', '🌐 Where do you play?')}</legend>${Object.entries(SITES).map(([k, l]) => chk('sites', k, l, !p.horsLigne && p.sites.includes(k))).join('')}${chk('horsligne', '1', L('🙋 Je ne joue pas encore en ligne', '🙋 I don’t play online yet'), !!p.horsLigne)}</fieldset>
      <fieldset><legend>${L('⚡ Tu joues plutôt en Blitz, en Rapide… ?', '⚡ Do you mostly play Blitz, Rapid…?')}</legend>${Object.entries(CADENCES).map(([k, l]) => chk('cadences', k, l, p.cadences.includes(k))).join('')}</fieldset>
      <p class="error-text small" data-profil-err></p>
      <div class="actions"><button type="button" class="primary" data-profil-ok>${L('Créer mon plan du jour', 'Create my daily plan')}</button>${profil ? `<button type="button" data-profil-annuler>${L('Annuler', 'Cancel')}</button>` : ''}</div>
    </section>`;
  }

  bindProfil() {
    const el = this.el.querySelector('[data-routine-profil]');
    if (!el) return false;
    const val = (name) => [...el.querySelectorAll(`input[name="rp-${name}"]:checked`)].map((i) => i.value);
    // « Autre » tapé : les boutons de temps se décochent ; un bouton choisi vide la case.
    const libreEl = el.querySelector('input[name="rp-temps-libre"]');
    libreEl.addEventListener('input', () => { if (libreEl.value) el.querySelectorAll('input[name="rp-temps"]').forEach((r) => { r.checked = false; }); });
    el.querySelectorAll('input[name="rp-temps"]').forEach((r) => r.addEventListener('change', () => { libreEl.value = ''; }));
    el.querySelector('[data-profil-ok]').addEventListener('click', () => {
      const horsLigne = val('horsligne').length > 0;
      const libre = el.querySelector('input[name="rp-temps-libre"]').value.trim();
      if (libre && tempsValide(libre) == null) {
        el.querySelector('[data-profil-err]').textContent = L(`Tape un temps entre ${TEMPS_MIN} et ${TEMPS_MAX} minutes.`, `Type a time between ${TEMPS_MIN} and ${TEMPS_MAX} minutes.`);
        return;
      }
      if (!horsLigne && (!val('sites').length || !val('cadences').length)) {
        el.querySelector('[data-profil-err]').textContent = L('Choisis au moins un site et une cadence.', 'Choose at least one site and one time control.');
        return;
      }
      const d = charger();
      d.profil = normaliserProfil({ temps: libre ? tempsValide(libre) : val('temps')[0], sites: val('sites'), cadences: val('cadences'), horsLigne, objectif: val('objectif')[0] || null, besoins: val('besoins') });
      enregistrer(d);
      this.editRoutine = false;
      this.renderSetup();
    });
    el.querySelector('[data-profil-annuler]')?.addEventListener('click', () => { this.editRoutine = false; this.renderSetup(); });
    return true;
  }

  routineHtml(board, next, seen) {
    const date = jour();
    // Parcours débutant à l'étape « Tes ouvertures » : la 1re leçon n'est proposée QUE dans le parcours ; le bloc
    // « Théorie » de la routine envoie alors vers « Je découvre » (les noms des ouvertures en jouant).
    const etape1 = this.parcoursEnHaut && this.parcoursEtat().cur?.id !== 'ouverture';
    const lecon = etape1 ? null : this.premiereLecon(); // la même leçon que « Ta prochaine étape »
    const plan = planTheorie(board, this.progress.cours, { peut: canOpenFiche });
    const theorieRevision = plan.ids.length
      ? `<button type="button" class="small-btn${lecon ? '' : ' primary'}" data-routine-theorie>${plan.rapide ? L('⚡ Réviser en rythme Blitz (5 s par coup)', '⚡ Review at Blitz pace (5 s per move)') : L(`🔁 Réviser ${plan.ids.length} ${pl(plan.ids.length, 'variante apprise', 'variantes apprises')} : relire puis jouer`, `🔁 Review ${plan.ids.length} learned ${pl(plan.ids.length, 'line', 'lines')}: read through, then play`)}</button>`
      : L('<span class="muted tiny">La révision s’ouvre après ta première leçon.</span>', '<span class="muted tiny">Review opens after your first lesson.</span>');
    const data = charger();
    const profil = profilDe(data);
    this.routineAContinuer = false;
    if (!profil || this.editRoutine) return this.profilHtml(profil);
    const j = data.jours[date] || { faits: [] };
    const { blocs } = blocsDuJour(date, profil);
    const faits = blocs.filter((b) => j.faits.includes(b.id)).length;
    const s = serie(data, date);
    const lien = (l) => (l.interne ? `<a class="btn-link" href="${esc(l.url)}">${esc(l.label)} →</a>` : `<a class="btn-link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`);
    const hist = historique(data, date, 7);
    const v = (x) => (x == null ? '—' : x);
    const debutant = this.parcoursEnHaut;
    // Allégée (2026-12-03, maquette https://claude.ai/artifact/Dp19xwa7M9dvriTnzQCQmd) : une ligne par bloc (case,
    // titre, durée, bouton ›), UN « Continuer » ; le pourquoi, la règle, les réglages et les détails derrière
    // « Pourquoi ces exercices ? ».
    const suivant = blocs.find((x) => !j.faits.includes(x.id));
    // Bloc « 1 leçon » déjà coché : le nom de la leçon faite aujourd'hui (pas de la suivante).
    const leconFaite = j.faits.includes('theorie') && j.lecon ? this.data.entries.find((e) => e.id === j.lecon) : null;
    const titreBloc = (b) => (b.action === 'theorie' && leconFaite ? L(`${b.titre} : ${nomLecon(leconFaite)}`, `${b.titre}: ${nomLecon(leconFaite)}`)
      : b.action === 'theorie' && etape1 ? L('Théorie : joue tes premiers coups dans « Je découvre »', 'Theory: play your first moves in “Discover”')
      : b.action === 'theorie' && lecon ? L(`${b.titre} : ${nomLecon(lecon)}`, `${b.titre}: ${nomLecon(lecon)}`) : b.titre);
    this.routineAContinuer = !!suivant && !debutant;
    const total = blocs.reduce((a, b) => a + b.min, 0);
    const pop = this.routinePop;
    this.routinePop = null;
    // Plan du jour (15 déc.) : le plan complet est sur l'Accueil ; ici, une fine ligne (barre + %) repliée par
    // défaut, qu'on ouvre pour le détail de la routine.
    let pct = 0;
    try { pct = planAujourdhui().pct; } catch { /* stockage illisible */ }
    // Une question rapide en attente : ouverte, pour qu'on la voie.
    const question = questionHtml();
    return `<details class="card routine" data-routine ${(question && !debutant) || this.routineFermee === false ? 'open' : ''}>
      <summary><h2>${L('📅 Ton plan du jour', '📅 Your plan for today')}</h2> <span class="routine-mini-barre" aria-hidden="true"><i style="width:${pct}%"></i></span><span class="routine-pct">${pct} %</span> <span class="routine-prog">${faits} / ${blocs.length}</span>${s ? ` <span class="badge ok">🔥 ${L(`${s} ${pl(s, 'jour complet', 'jours complets')}`, `${s} full ${pl(s, 'day', 'days')}`)}</span>` : ''}</summary>
      ${debutant ? `<p class="small routine-debutant" data-routine-debutant>${L('🌱 Commence par l’étape en cours du <strong>parcours débutant</strong> (juste en dessous) ; ton plan du jour vient en plus, quand tu as le temps.', '🌱 Start with the current step of the <strong>beginner path</strong> (just below); the routine comes on top, when you have time.')}</p>` : ''}
      ${question}
      <ol class="routine-list">${blocs.map((b) => {
        const ok = j.faits.includes(b.id);
        const principal = b.action === 'problemes'
          ? `<button type="button" class="routine-go" data-routine-problemes aria-label="${b.n === 1 ? L('Faire le problème ici', 'Do the puzzle here') : L(`Faire les ${b.n || 10} problèmes ici`, `Do the ${b.n || 10} puzzles here`)}"><span class="sr-only">${b.n === 1 ? L('🧩 Faire le problème ici', '🧩 Do the puzzle here') : L(`🧩 Faire les ${b.n || 10} problèmes ici`, `🧩 Do the ${b.n || 10} puzzles here`)}</span>›</button>`
          : b.action === 'theorie' && etape1 ? `<a class="routine-go" href="#/decouvrir" data-routine-decouvrir aria-label="${L('Ouvrir « Je découvre »', 'Open “Discover”')}">›</a>`
          : b.action === 'theorie' ? (lecon ? `<button type="button" class="routine-go" data-routine-lecon="${esc(lecon.id)}" aria-label="${L(`Apprendre : ${esc(nomLecon(lecon))}`, `Learn: ${esc(nomLecon(lecon))}`)}">›</button>` : plan.ids.length ? `<button type="button" class="routine-go" data-routine-theorie aria-label="${L('Réviser', 'Review')}"><span class="sr-only">${plan.rapide ? L('⚡ Réviser en rythme Blitz (5 s par coup)', '⚡ Review at Blitz pace (5 s per move)') : L(`🔁 Réviser ${plan.ids.length} ${pl(plan.ids.length, 'variante apprise', 'variantes apprises')} : relire puis jouer`, `🔁 Review ${plan.ids.length} learned ${pl(plan.ids.length, 'line', 'lines')}: read through, then play`)}</span>›</button>` : '')
          : b.action === 'piege' ? `<button type="button" class="routine-go" data-routine-piege aria-label="${L('Rejouer un piège', 'Replay a trap')}">›</button>`
          : b.action === 'finale' ? `<button type="button" class="routine-go" data-routine-finale aria-label="${L('Jouer le mat', 'Play the mate')}">›</button>`
          : b.action === 'rush' && this.idsRush().length ? `<button type="button" class="routine-go" data-routine-rush aria-label="${L('Jouer un Rush', 'Play a rush')}">›</button>`
          : b.lien ? (b.lien.interne ? `<a class="routine-go" href="${esc(b.lien.url)}" aria-label="${esc(b.lien.label)}">›</a>` : `<a class="routine-go" href="${esc(b.lien.url)}" target="_blank" rel="noopener" aria-label="${esc(b.lien.label)}">↗</a>`) : '';
        // Le prochain bloc à faire est mis en avant dans la liste (plus de gros « Continuer » qui répétait la même ligne).
        const estSuivant = suivant === b && !debutant;
        return `<li class="routine-item ${ok ? 'done' : ''}${estSuivant ? ' suivant' : ''}${pop === b.id ? ' pop' : ''}" data-routine-item="${b.id}"${estSuivant ? ` data-routine-continuer="${b.id}"` : ''}>
          <label class="routine-check"><input type="checkbox" data-bloc="${b.id}" ${ok ? 'checked' : ''}> <span>${estSuivant ? `<span class="routine-maintenant">${L('À faire maintenant', 'Up next')}</span>` : ''}<strong>${esc(titreBloc(b))}</strong><span class="routine-min">${b.min} min${b.besoin ? ` · <span class="routine-besoin" data-routine-besoin>${L('ton besoin', 'your need')}</span>` : ''}</span></span></label>
          ${principal}
          ${b.liens?.length ? `<div class="routine-liens" data-routine-liens="${b.id}">${b.liens.map((l) => `<a class="routine-lien" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>` : ''}
        </li>`;
      }).join('')}</ol>
      ${profil.temps - total >= 5 ? `<p class="small muted routine-libre" data-routine-libre>${L(`Le reste de tes ${profil.temps} min (${profil.temps - total} min) : temps libre, joue des parties pour le plaisir.`, `The rest of your ${profil.temps} min (${profil.temps - total} min): free time, play games for fun.`)}</p>` : ''}
      <details class="routine-infos" data-routine-infos><summary class="small">${L(`${total} min · Pourquoi ces exercices ? Réglages`, `${total} min · Why these exercises? Settings`)}</summary>
        ${pourquoiRoutine(profil) ? `<p class="small routine-pourquoi" data-routine-pourquoi>${esc(pourquoiRoutine(profil))}. <button type="button" class="link-btn" data-routine-edit>${L('Modifier', 'Edit')}</button></p>` : `<p class="small muted routine-profil">${L('Ton plan :', 'Your plan:')} ${esc(this.profilTexte(profil))} · <button type="button" class="link-btn" data-routine-edit>${L('⚙ Modifier', '⚙ Edit')}</button></p>`}
        <p class="routine-rule">${L('<strong>Son coup d’abord :</strong> avant chaque coup, un coup d’œil à la pièce qu’il vient de bouger (que menace-t-elle ?), puis mon coup est-il sûr ?', '<strong>Their move first:</strong> before every move, glance at the piece they just moved (what does it threaten?), then: is my move safe?')}</p>
        ${blocs.map((b, i) => {
          const bloque = b.id === 'blitz' && !blocs.filter((x) => x.id !== 'blitz').every((x) => j.faits.includes(x.id));
          const reglages = b.action === 'problemes' ? `<label class="small routine-niveau">${L('Niveau', 'Level')} <select data-routine-niveau>${NIVEAUX.map((n) => `<option value="${n.id}" ${n.id === niveauProblemes(data) ? 'selected' : ''}>${esc(n.nom)}</option>`).join('')}</select></label><label class="small routine-niveau">${L('Chrono', 'Timer')} <select data-routine-chrono>${CHRONOS.map((t) => `<option value="${t}" ${t === chronoProblemes(data) ? 'selected' : ''}>${t ? L(`${t} s par problème`, `${t} s per puzzle`) : L('Sans chrono', 'No timer')}</option>`).join('')}</select></label>` : '';
          const second = b.action === 'theorie' && lecon ? theorieRevision : b.action && b.action !== 'theorie' && b.lien ? lien(b.lien) : '';
          return `<details class="routine-detail" data-routine-detail="${b.id}"><summary class="small">${i + 1}. ${esc(b.titre)}</summary>
            <p class="small">${esc(b.texte)}${bloque ? L(' <span class="muted">(après les autres blocs)</span>', ' <span class="muted">(after the other blocks)</span>') : ''}</p>
            ${reglages || second ? `<div class="routine-actions">${reglages}${second}</div>` : ''}${b.action === 'theorie' ? this.apprisesHtml(board) : ''}
          </details>`;
        }).join('')}
      </details>
      <details class="routine-soir" data-routine-soir><summary class="small"><strong>${L('Mon bilan du jour', 'My daily log')}</strong> <span class="muted">${L('· à noter après tes parties', '· fill in after your games')}</span></summary>
      <div class="routine-suivi">${Object.entries(SUIVI).map(([k, d]) => `<label>${esc(d.label)} <input type="number" inputmode="numeric" min="${d.min}" max="${d.max}" data-suivi="${k}" value="${j[k] ?? ''}"></label>`).join('')}</div>
      <details class="routine-hist"><summary class="small">${L('Mes 7 derniers jours', 'My last 7 days')}</summary>
        <table class="routine-table"><thead><tr><th>${L('Jour', 'Day')}</th><th>${L('Blocs', 'Blocks')}</th><th>${L('Menaces ratées', 'Missed threats')}</th><th>Blitz</th><th>${L('Au temps', 'On time')}</th><th>${L('Problèmes', 'Puzzles')}</th></tr></thead>
        <tbody>${hist.map((h) => `<tr><td>${esc(new Date(`${h.date}T12:00:00`).toLocaleDateString(LOC, { weekday: 'short', day: 'numeric' }))}</td><td>${h.faits}/${h.total}</td><td>${v(h.menaces)}</td><td>${v(h.blitz)}</td><td>${v(h.temps)}</td><td>${h.problemes == null ? '—' : `${h.problemes}/10`}</td></tr>`).join('')}</tbody></table>
        <p class="muted tiny">${L('Les chiffres qui comptent : les menaces ratées et les Blitz perdus au temps. S’ils baissent sur 2 à 3 semaines, tu progresses.', 'The numbers that matter: missed threats and Blitz games lost on time. If they go down over 2 to 3 weeks, you are improving.')}</p>
      </details>
      </details>
    </details>`;
  }

  bindRoutine(lancerTheorie) {
    if (this.bindProfil()) return;
    const el = this.el.querySelector('[data-routine]');
    if (!el) return;
    el.querySelector('[data-routine-edit]')?.addEventListener('click', (ev) => { ev.preventDefault(); this.editRoutine = true; this.renderSetup(); });
    // Question en attente (temps, besoins, lieu de jeu) : la routine se remet à jour après la réponse.
    brancherQuestion(el, () => setTimeout(() => { if (!this.lesson && !this.drill && !this.s) this.renderSetup(); }, 1500));
    const date = jour();
    el.addEventListener('toggle', (ev) => { if (ev.target === el) this.routineFermee = !el.open; });
    this.detailsOuverts ??= new Set();
    el.querySelectorAll('[data-routine-detail], [data-routine-soir], [data-routine-infos]').forEach((d) => {
      const k = d.dataset.routineDetail || (d.matches('[data-routine-infos]') ? 'infos' : 'soir');
      d.open = this.detailsOuverts.has(k);
      d.addEventListener('toggle', (ev) => { ev.stopPropagation(); if (d.open) this.detailsOuverts.add(k); else this.detailsOuverts.delete(k); });
    });
    el.querySelectorAll('[data-bloc]').forEach((c) => c.addEventListener('change', () => {
      const d = cocher(charger(), date, c.dataset.bloc, c.checked);
      enregistrer(d);
      this.routinePop = c.checked ? c.dataset.bloc : null;
      const tous = blocsDuJour(date, profilDe(d)).blocs.every((b) => (d.jours[date]?.faits || []).includes(b.id));
      this.renderSetup();
      if (c.checked) { if (tous) sons.journee(); else sons.coche(); }
      if (c.checked && tous) bravoRoutine();
    }));
    el.querySelectorAll('[data-suivi]').forEach((inp) => inp.addEventListener('change', () => {
      enregistrer(noter(charger(), date, inp.dataset.suivi, inp.value));
    }));
    el.querySelector('[data-routine-theorie]')?.addEventListener('click', lancerTheorie);
    el.querySelector('[data-routine-lecon]')?.addEventListener('click', (ev) => this.openLesson(ev.currentTarget.dataset.routineLecon));
    el.querySelector('[data-routine-problemes]')?.addEventListener('click', () => this.runProblemes());
    el.querySelector('[data-routine-piege]')?.addEventListener('click', () => this.lancerPiege());
    el.querySelector('[data-routine-finale]')?.addEventListener('click', () => this.lancerFinale());
    el.querySelector('[data-routine-rush]')?.addEventListener('click', () => { this.rushRoutine = this.rushRestants() > 0; this.lancerRush(); });
    const appris = el.querySelector('[data-appris]');
    if (appris) {
      appris.open = !!this.apprisOuvert;
      appris.addEventListener('toggle', () => { this.apprisOuvert = appris.open; });
    }
    el.querySelectorAll('[data-appris-lecon]').forEach((b) => b.addEventListener('click', () => this.openLesson(b.dataset.apprisLecon)));
    el.querySelector('[data-appris-copier]')?.addEventListener('click', async () => {
      const txt = this.apprises().map((e) => `${e.eco} ${e.nom} (${REPERTOIRES[e.rep]?.titre || e.rep})\n${this.coupsTexte(e)}`).join('\n\n');
      const msg = el.querySelector('[data-appris-msg]');
      try { await navigator.clipboard.writeText(txt); msg.textContent = L('✔ Copié : colle-le dans tes notes.', '✔ Copied: paste it into your notes.'); } catch { msg.textContent = L('Copie impossible ici : appuie longuement sur le texte pour le sélectionner.', 'Copying is not possible here: long-press the text to select it.'); }
    });
    el.querySelector('[data-routine-niveau]')?.addEventListener('change', (ev) => { const d = charger(); d.niveau = ev.target.value; enregistrer(d); });
    el.querySelector('[data-routine-chrono]')?.addEventListener('change', (ev) => { const d = charger(); d.chrono = Number(ev.target.value); enregistrer(d); });
  }

  // 10 problèmes Lichess du thème du jour, dans l'application. Bilan → suivi du soir (« problèmes
  // réussis sur 10 ») et bloc coché quand les 10 sont faits.
  runProblemes() {
    const date = jour();
    const bloc = blocsDuJour(date, profilDe(charger())).blocs.find((b) => b.id === 'tactique');
    if (!bloc) return;
    // Formule gratuite : problèmes limités par jour (quota-core.js) ; la série s'arrête à la limite.
    const reste = resteQuota('problemes', { pro: isPro() });
    if (!reste) { this.doseFinie('problemes'); return; }
    const n = Math.min(bloc.n || 10, reste);
    this.s = null;
    window.scrollTo(0, 0);
    this.drill = new PuzzleRunner({
      el: this.el, queue: this.client.queue, theme: bloc.theme, n, difficulty: niveauProblemes(charger()), chrono: chronoProblemes(charger()),
      vus: lireProblemes().vus, // pas les problèmes déjà faits (parcours débutant, autres jours)
      // Tous les problèmes comptent pour la courbe « Problèmes » de Mes progrès (même calcul que par thème).
      onResultat: (p, reussi) => {
        compterQuota('problemes', { pro: isPro() });
        if (!Number.isFinite(Number(p.rating))) return null;
        const r = noterProbleme(lireProblemes(), { id: p.id, theme: bloc.theme?.id, difficulte: Number(p.rating), reussi });
        ecrireProblemes(r.data);
        return L(`Classement problèmes : ${r.apres} (${signe(r.delta)})`, `Puzzle rating: ${r.apres} (${signe(r.delta)})`);
      },
      onDone: (r) => {
        this.drill = null;
        this.view = null;
        if (r.total >= n) {
          // Le suivi du soir compte sur 10 : noté seulement pour une série de 10.
          let d = n === 10 ? noter(charger(), date, 'problemes', r.ok) : charger();
          // L'étape du plan n'est cochée qu'avec au moins la moitié réussie (audit 24 déc. : elle avançait sur des ratés).
          if (r.ok * 2 >= n) d = cocher(d, date, 'tactique', true);
          enregistrer(d);
        }
        const aRefaire = r.total >= n && r.ok * 2 < n
          ? L(' Réussis-en au moins la moitié pour valider cette étape de ton plan.', ' Solve at least half to complete this step of your plan.') : '';
        if (this.retourAccueil(r.total ? L(`Problèmes : ${r.ok} / ${r.total} ${pl(r.total, 'réussi', 'réussis')} du premier coup.`, `Puzzles: ${r.ok} / ${r.total} solved on the first try.`) + aRefaire : '')) return;
        this.renderSetup();
        const msg = (r.total ? L(`Problèmes : ${r.ok} / ${r.total} ${pl(r.total, 'réussi', 'réussis')} du premier coup${r.total >= n && n === 10 ? ' (noté dans ton suivi du soir)' : ''}.`, `Puzzles: ${r.ok} / ${r.total} solved on the first try${r.total >= n && n === 10 ? ' (recorded in your evening log)' : ''}.`) : L('Problèmes interrompus.', 'Puzzles interrupted.')) + this.resteTexte('problemes');
        this.el.querySelector('.hub-head')?.insertAdjacentHTML('afterbegin', `<p class="hub-result">${esc(msg)}</p>`);
      },
    });
  }

  // Milieu de partie : jouer le plan d'une fiche de mes ouvertures (milieu.js).
  fichesMilieu() { return fichesMilieu(this.data?.entries || []).filter((e) => canOpenFiche(e.id)); }

  milieuHtml() {
    const fiches = this.fichesMilieu();
    if (!fiches.length) return '';
    const p = chargerMilieu();
    const faites = fiches.filter((e) => p[e.id]).length;
    const reps = [...new Set(fiches.map((e) => e.rep))];
    return `<section class="card hub-card" data-milieu-hub>
      <h2>${L('♟ Milieu de partie : jouer le plan', '♟ Middlegame: play the plan')}</h2>
      <p class="small">${L(`Après l’ouverture, que faire ? Une position de tes ouvertures, le plan à suivre, puis ton coup jugé par Stockfish. ${faites} / ${fiches.length} ${pl(fiches.length, 'position essayée', 'positions essayées')}.`, `After the opening, what next? A position from your openings, the plan to follow, then your move judged by Stockfish. ${faites} / ${fiches.length} ${pl(fiches.length, 'position', 'positions')} tried.`)}</p>
      <div class="actions"><button type="button" class="primary" data-milieu-go>${L('Une position au hasard', 'A random position')}</button></div>
      ${(() => { const toutes = fichesMilieu(this.data?.entries || []).length; return !isPro() && toutes > fiches.length ? `<p class="small" data-milieu-pro>${L(`${fiches.length} ${pl(fiches.length, 'position gratuite', 'positions gratuites')} · ${toutes} avec Pro`, `${fiches.length} free ${pl(fiches.length, 'position', 'positions')} · ${toutes} with Pro`)} · <a href="#/boutique">${L('Voir Pro', 'See Pro')}</a></p>` : ''; })()}
      ${this.themesMilieuDispo().length ? `<p class="small"><strong>${L('Les leçons par thème', 'Lessons by theme')}</strong></p>
      ${(() => { const chip = ({ t, n }) => `<button type="button" class="chip" data-milieu-theme="${t.id}">${esc(t.titre())} <span class="muted tiny">${n || 'Pro'}</span></button>`; const th = this.themesMilieuDispo(); const libres = th.filter((x) => x.n); const pro = th.filter((x) => !x.n);
        // Thèmes réservés à Pro : rangés dans un bloc replié.
        return `${libres.length ? `<div class="chips-row">${libres.map(chip).join('')}</div>` : ''}${pro.length ? `<details class="cours-pro" data-milieu-themes-pro><summary>${L(`🔒 ${pro.length} ${pl(pro.length, 'autre thème', 'autres thèmes')} avec Pro`, `🔒 ${pro.length} more ${pl(pro.length, 'theme', 'themes')} with Pro`)}</summary><div class="chips-row">${pro.map(chip).join('')}</div></details>` : ''}`; })()}` : ''}
      <details class="hub-reglages"><summary class="small">${L('Choisir la position', 'Choose the position')}</summary>
        <label class="row"><select data-milieu-fiche>${reps.map((r) => `<optgroup label="${esc(REPERTOIRES[r]?.titre || r)}">${fiches.filter((e) => e.rep === r).map((e) => `<option value="${esc(e.id)}">${p[e.id] ? '✔ ' : ''}${esc(e.nom)}</option>`).join('')}</optgroup>`).join('')}</select></label>
        <div class="actions"><button type="button" data-milieu-choisir>${L('Jouer cette position', 'Play this position')}</button></div>
      </details>
    </section>`;
  }

  // Thèmes ayant au moins une fiche dans mes ouvertures : [{ t, n, fiches }].
  // total : avec les fiches Pro de mes ouvertures (affiché en formule gratuite : « + N autres positions avec Pro »).
  themesMilieuDispo() {
    const mes = this.fichesMilieu();
    const toutes = fichesMilieu(this.data?.entries || []);
    return THEMES_MILIEU.map((t) => {
      const ids = new Set(this.themesMilieu?.[t.id] || []);
      const fiches = mes.filter((e) => ids.has(e.id));
      return { t, n: fiches.length, total: toutes.filter((e) => ids.has(e.id)).length, fiches };
    }).filter((x) => x.total);
  }

  // Leçon d'un thème : le principe, puis les positions de mes ouvertures qui l'illustrent.
  renderThemeMilieu(id) {
    const x = this.themesMilieuDispo().find((y) => y.t.id === id);
    if (!x) return;
    this.view = 'milieu-theme';
    window.scrollTo(0, 0);
    this.el.innerHTML = `<section class="card" data-milieu-lecon="${esc(id)}">
      <p class="muted tiny">${L('Milieu de partie · leçon', 'Middlegame · lesson')}</p>
      <h2>${esc(x.t.titre())}</h2>
      <p>${esc(x.t.principe())}</p>
      <h3>${L('Dans tes ouvertures', 'In your openings')}</h3>
      <ul class="milieu-exemples">${x.fiches.slice(0, 6).map((e) => `<li><strong>${esc(e.nom)}</strong><br><span class="small muted">${esc(e.structure || '')}</span><br><button type="button" data-milieu-exemple="${esc(e.id)}">${L('Jouer cette position', 'Play this position')}</button></li>`).join('')}</ul>
      ${!isPro() && x.total > x.n ? `<p class="small" data-milieu-pro>${L(`+ ${x.total - x.n} ${pl(x.total - x.n, 'autre position', 'autres positions')} de tes ouvertures avec Pro`, `+ ${x.total - x.n} more ${pl(x.total - x.n, 'position', 'positions')} from your openings with Pro`)} · <a href="#/boutique">${L('Voir Pro', 'See Pro')}</a></p>` : ''}
      <p class="muted tiny">${L('Exemples choisis parce que le texte de la leçon parle de ce thème.', 'Examples chosen because the line’s text mentions this theme.')}</p>
      <div class="actions"><button type="button" data-milieu-retour>${L('Retour', 'Back')}</button></div>
    </section>`;
    this.el.querySelectorAll('[data-milieu-exemple]').forEach((b) => b.addEventListener('click', () => this.runMilieu(b.dataset.milieuExemple)));
    this.el.querySelector('[data-milieu-retour]').addEventListener('click', () => { this.view = null; this.renderSetup(); });
  }

  runMilieu(id = null) {
    const fiches = this.fichesMilieu();
    if (!fiches.length) return;
    this.s = null;
    window.scrollTo(0, 0);
    this.drill = new MilieuRunner({
      el: this.el, engine: this.engine, fiches, fiche: fiches.find((e) => e.id === id) || null,
      camp: (e) => couleurDe(e.rep) || 'w',
      onJouer: (e) => { this.drill = null; this.jouerOuverture(e); },
      onDone: () => { this.drill?.destroy?.(); this.drill = null; this.view = null; if (this.retourAccueil()) return; this.renderSetup(); },
    });
  }

  // ---------- 🌱 Parcours débutant 0 → 1200 (parcours-core.js), entièrement gratuit ----------
  parcoursEtat() {
    const lu = lireParcours();
    // Pas de parcours débutant pour qui veut gagner des points ou préparer un tournoi (13 déc.).
    const d = { ...lu, propose: lu.propose && !VISE_RESULTAT.includes(profilDe(charger())?.objectif) };
    const etats = etatDebutant(lireDebutant());
    const cur = etapeEnCours(etats);
    return { d, etats, cur, fini: !cur, faits: faitesDebutant(etats) };
  }

  // Le parcours débutant a sa page (#/parcours, parcours.js) : ici, une seule carte qui y mène.
  parcoursHtml({ cur, fini, faits }) {
    const n = cur ? ETAPES_PARCOURS.findIndex((x) => x.id === cur.id) + 1 : ETAPES_PARCOURS.length;
    return `<section class="card hub-card hub-parcours" data-parcours>
      <h2>${L('🌱 Parcours débutant', '🌱 Beginner path')}</h2>
      <p class="small">${fini ? L('✔ Parcours terminé : tu as les bases.', '✔ Path complete: you have the basics.') : L(`Étape ${n} sur ${ETAPES_PARCOURS.length} : ${esc(cur.titre)}. Chaque étape : l’idée avec Miguel, 5 problèmes, un match contre lui. ${faits} / ${ETAPES_PARCOURS.length} ${pl(ETAPES_PARCOURS.length, 'faite', 'faites')}.`, `Step ${n} of ${ETAPES_PARCOURS.length}: ${esc(cur.titre)}. Each step: the idea with Miguel, 5 puzzles, a match against him. ${faits} / ${ETAPES_PARCOURS.length} done.`)}</p>
      <div class="actions"><a class="btn-like primary" href="#/parcours${cur ? `/${cur.id}` : ''}" data-parcours-go>${fini ? L('Revoir le parcours', 'Review the path') : faits || cur?.commencee ? L('Continuer', 'Continue') : L('Commencer', 'Start')}</a></div>
      ${fini && this.fichesMilieu().length ? `<div class="parcours-detail" data-parcours-suite><h3>${L('Et maintenant : le milieu de partie', 'What next: the middlegame')}</h3>
        <p class="small">${L('Prochaine marche : savoir quoi faire après l’ouverture, avec le plan de tes propres lignes.', 'Next step: knowing what to do after the opening, with the plan of your own lines.')}</p>
        <div class="actions"><button type="button" class="primary" data-milieu-go>${L('Jouer le plan d’une position', 'Play the plan of a position')}</button></div></div>` : ''}
    </section>`;
  }

  bindParcours() {}

  // ---------- 🧩 Problèmes par thème (classement propre à l'appli) ----------
  // Menu de l'onglet Problèmes (maquette validée https://claude.ai/artifact/A1vTdyFCyVnUD79fmZDaji) : le classement,
  // le Mélange, le Problème du jour, puis une ligne par catégorie ; chaque catégorie s'ouvre seule (« ‹ Problèmes » revient).
  // Liste des finales (audit 24 déc. : on n'y arrivait plus que par la routine). Réussie = ✔ (finales.js).
  finalesHtml() {
    const faites = chargerFinales();
    const GROUPES = [['mats', L('Mater', 'Checkmating')], ['pions', L('Finales de pions', 'Pawn endgames')], ['pieces', L('Finales de pièces', 'Piece endgames')]];
    const but = (f) => (f.but === 'mat' ? L('Mate', 'Checkmate') : f.but === 'promotion' ? L('Va à dame', 'Promote') : L('Tiens la nulle', 'Hold the draw'));
    return `<section class="card hub-card fn-liste" data-finales-liste>
      <h2>${L('Finales essentielles', 'Essential endgames')}</h2>
      <p class="small">${L('Tu joues contre Stockfish depuis la position. Gagne (ou tiens la nulle) avant la limite de coups.', 'You play against Stockfish from the position. Win (or hold the draw) within the move limit.')}</p>
      ${GROUPES.map(([g, t]) => {
        const liste = FINALES.filter((f) => f.groupe === g);
        if (!liste.length) return '';
        return `<h3>${t}</h3><div class="fn-grille">${liste.map((f) => `<button type="button" class="pb-ligne" data-finale-id="${esc(f.id)}"><span class="pb-ligne-txt"><strong>${esc(f.titre)}</strong><span class="small muted">${but(f)}</span></span>${faites[f.id]?.ok ? '<span class="pb-ligne-info">✔</span>' : ''}</button>`).join('')}</div>`;
      }).join('')}
    </section>`;
  }

  problemesMenuHtml(parcours, parcoursEnHaut) {
    const d = lireProblemes();
    const faibles = themesFaibles(d).slice(0, 3);
    const h = d.histo || [];
    const il30 = h.filter((x) => x.d >= new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
    const evol = il30.length > 1 ? il30.at(-1).r - il30[0].r : null;
    const gratuit = !isPro();
    const reste = gratuit ? resteQuota('problemes') : Infinity;
    const finJour = gratuit && reste <= 0;
    const nThemes = THEMES_PROBLEMES.filter((t) => t.id !== 'mix').length;
    // 2026-12-18 : « Finales essentielles » retirées du menu (restent dans le parcours débutant et la routine).
    const dep = chargerDepart();
    const pj = lireEtatJour();
    const ligne = (id, ico, t, sous, info = '') => `<button type="button" class="pb-ligne" data-pb-menu-item="${id}"><span class="pb-ligne-ico" aria-hidden="true">${svgIcone(ico)}</span><span class="pb-ligne-txt"><strong>${t}</strong><span class="small muted">${sous}</span></span>${info ? `<span class="pb-ligne-info">${info}</span>` : ''}<span class="pb-ligne-chev" aria-hidden="true">${svgIcone('suivant')}</span></button>`;
    return `<section class="card hub-card pb-accueil" data-pb-menu ${this.pbVue ? 'hidden' : ''}>
      <p class="hub-big-line"><span class="hub-big">${d.classement}</span> <span class="muted small">${L('mon classement problèmes', 'my puzzle rating')}${d.n < 20 ? L(' (provisoire)', ' (provisional)') : ''} · ${L(`${d.n} ${pl(d.n, 'problème', 'problèmes')}`, `${d.n} ${pl(d.n, 'puzzle', 'puzzles')}`)}${evol !== null ? L(` · ${signe(evol)} sur 30 jours`, ` · ${signe(evol)} over 30 days`) : ''}</span></p>
      ${finJour ? `<div class="pb-fin" data-pb-fin>${profHtml(`<p><strong>${L('Bravo, ta journée est faite !', 'Well done, your day is done!')}</strong> ${L(`Tu as fait tes ${LIMITES.problemes} problèmes gratuits. Reviens demain, ou passe Pro pour continuer sans limite.`, `You’ve done your ${LIMITES.problemes} free puzzles. Come back tomorrow, or go Pro to keep going with no limit.`)}</p><p class="pb-fin-actions"><button type="button" class="primary" data-pb-pro>${L('Passer Pro', 'Go Pro')}</button> <a href="#/maison" class="link-btn">${L('À demain', 'See you tomorrow')}</a></p>`, 'content')}</div>` : ''}
      <button type="button" class="primary pb-melange${finJour ? ' pb-off' : ''}" data-pb-start>${L('Mélange : un peu de tout', 'Mix: a bit of everything')}<span>${finJour ? L('De nouveau ouvert demain', 'Open again tomorrow') : L('Des problèmes à ton niveau', 'Puzzles at your level')}</span></button>
      ${gratuit && !finJour ? `<div class="pb-quota" data-quota="problemes"><p class="pb-quota-tete"><strong>${L('Aujourd’hui', 'Today')}</strong><span class="pb-quota-n">${LIMITES.problemes - reste} / ${LIMITES.problemes}</span></p><span class="pb-barre" aria-hidden="true"><span style="width:${(100 * (LIMITES.problemes - reste)) / LIMITES.problemes}%"></span></span><p class="small muted">${L(`Gratuit : ${LIMITES.problemes} problèmes par jour. Pro : sans limite.`, `Free: ${LIMITES.problemes} puzzles a day. Pro: unlimited.`)}</p></div>` : ''}
      ${faibles.length ? `<p class="small">${L('Mes thèmes les plus faibles :', 'My weakest themes:')} ${faibles.map((f) => `<button type="button" class="link-btn" data-pb-go="${f.id}">${esc(f.nom)} (${f.pct} %)</button>`).join(' · ')}</p>` : ''}
      <button type="button" class="pb-jour-carte${pj ? ' fait' : ''}" data-pb-jour-go><span class="pb-ligne-ico" aria-hidden="true">${svgIcone('calendrier')}</span><span class="pb-ligne-txt"><strong>${L('Problème du jour', 'Puzzle of the day')}</strong><span class="small muted">${pj ? (pj.reussi ? L('Résolu aujourd’hui. Reviens demain !', 'Solved today. Come back tomorrow!') : L('Fait aujourd’hui. Reviens demain !', 'Done today. Come back tomorrow!')) : L('Le même pour tous : Miguel te dit le thème', 'The same for everyone: Miguel tells you the theme')}</span></span>${pj ? `<span class="pb-ligne-info">${pj.reussi ? '✓' : '·'}</span>` : ''}<span class="pb-ligne-chev" aria-hidden="true">${svgIcone('suivant')}</span></button>
      <nav class="pb-menu" aria-label="${L('Catégories de problèmes', 'Puzzle categories')}">
        ${ligne('erreurs', 'loupe', L('Corrige tes erreurs', 'Fix your mistakes'), esc(erSousTitre()), erLire().ex.length ? '' : `<span class="chip rv-nouveau">${L('Nouveau', 'New')}</span>`)}
        ${ligne('revanche', 'recommencer', L('Ta revanche', 'Your revenge'), esc(rvSousTitre()), rvVu() ? '' : `<span class="chip rv-nouveau">${L('Nouveau', 'New')}</span>`)}
        ${ligne('theme', 'puzzle', L('Par thème', 'By theme'), L(`${nThemes} thèmes : fourchette, clouage, mats…`, `${nThemes} themes: fork, pin, mates…`))}
        ${ligne('finales', 'roi', L('Finales essentielles', 'Essential endgames'), L(`${FINALES.length} finales à gagner ou à tenir contre Stockfish`, `${FINALES.length} endgames to win or hold against Stockfish`), `${Object.values(chargerFinales()).filter((x) => x.ok).length}/${FINALES.length}`)}
        ${ligne('milieu', 'courbe', L('Milieu de partie', 'Middlegame'), L('Jouer le plan de tes ouvertures', 'Play the plan of your openings'))}
        ${parcoursEnHaut ? '' : ligne('parcours', 'pousse', L('Parcours débutant', 'Beginner path'), L('0 → 1200, étape par étape', '0 → 1200, step by step'), `${parcours.etats.filter((e) => e.fait).length}/${parcours.etats.length}`)}
        ${ligne('depart', 'cible', L('Test de départ', 'Starting test'), L('5 positions de tes ouvertures', '5 positions from your openings'), dep ? `${dep.ok}/${dep.total}` : '')}
        ${ligne('autres', 'liste', L('Rejouer et revoir', 'Replay and review'), L('Tes ouvertures contre l’appli, tes positions ratées', 'Your openings against the app, your missed positions'))}
      </nav>
      <p class="muted tiny">${L('Ton classement ici est propre à l’appli (problèmes de la base publique Lichess).', 'Your rating here belongs to the app (puzzles from the public Lichess database).')}</p>
    </section>`;
  }

  problemesHtml() {
    const d = lireProblemes();
    const groupes = [...new Set(THEMES_PROBLEMES.filter((t) => t.id !== 'mix').map((t) => t.groupe))];
    // Tuiles (maquette validée https://claude.ai/artifact/WFpg765c2XrzjpVv6cohjc) : un vrai problème de la banque
    // par thème (data/problemes-apercus.json), avec la flèche du bon coup ; score du thème dessous.
    // Formule gratuite (maquette validée https://claude.ai/artifact/DQvWMEYcG8bV6nR2oKpZcT) : compteur du jour
    // « x / 15 » sous le Mélange ; journée faite → Miguel félicite, Mélange grisé, tuiles pâles (un clic → même message).
    const gratuit = !isPro();
    const reste = gratuit ? resteQuota('problemes') : Infinity;
    const finJour = gratuit && reste <= 0;
    const tuile = (t) => {
      // Objectif fixe du jour : x / 5 réussis aujourd'hui, remis à 0 le lendemain.
      const x = reussisAujourdhui(d, t.id);
      const fini = x >= OBJECTIF_JOUR;
      return `<button type="button" class="pb-tuile${fini ? ' fini' : ''}${finJour ? ' pb-pause' : ''}" data-pb-tuile="${t.id}"><span class="board mini-ech" data-pb-apercu="${t.id}"></span><strong>${esc(t.nom)}</strong><span class="small muted pb-jour" data-pb-jour>${fini ? L(`✓ ${x} / ${OBJECTIF_JOUR} aujourd’hui`, `✓ ${x} / ${OBJECTIF_JOUR} today`) : L(`${x} / ${OBJECTIF_JOUR} aujourd’hui`, `${x} / ${OBJECTIF_JOUR} today`)}</span><span class="pb-barre" aria-hidden="true"><span style="width:${(100 * x) / OBJECTIF_JOUR}%"></span></span></button>`;
    };
    return `<section class="card hub-card hub-problemes" data-pb-themes>
      <h2>${L('Par thème', 'By theme')}</h2>
      ${groupes.map((g, gi) => `<details class="pb-groupe-bloc" data-pb-groupe="${gi}"${(this.pbGroupes ?? new Set([0])).has(gi) ? ' open' : ''}><summary class="pb-groupe">${esc(g)}</summary><div class="pb-tuiles">${THEMES_PROBLEMES.filter((t) => t.groupe === g && t.id !== 'mix').map(tuile).join('')}</div></details>`).join('')}
      <label class="row pb-nombre">${L('Problèmes par série', 'Puzzles per run')}
        <select data-pb-n>${[0, 5, 10, 20].map((n) => `<option value="${n}" ${Number(this.prefs.pbN ?? 0) === n ? 'selected' : ''}>${n ? n : L('Sans fin (tu t’arrêtes quand tu veux)', 'Endless (stop whenever you like)')}</option>`).join('')}</select>
      </label>
      <p class="muted tiny">${L('Ton classement ici est propre à l’appli (problèmes de la base publique Lichess).', 'Your rating here belongs to the app (puzzles from the public Lichess database).')}</p>
    </section>`;
  }

  bindProblemes() {
    const nSel = this.el.querySelector('[data-pb-n]');
    if (!nSel) return;
    const save = () => { this.prefs.pbN = nSel.value; try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ } };
    nSel.addEventListener('change', save);
    const go = (id) => {
      this.prefs.pbTheme = id;
      save();
      this.runProblemesTheme(themeDe(id), Number(nSel.value) || 0); // 0 = sans fin
    };
    this.el.querySelector('[data-pb-start]').addEventListener('click', () => go('mix'));
    // « Ta revanche » : la 1re fois, une bulle explique le principe avant d'ouvrir la page.
    this.el.querySelectorAll('[data-pb-menu-item]').forEach((b) => b.addEventListener('click', () => {
      const v = b.dataset.pbMenuItem;
      if (v === 'revanche' && !rvVu()) rvExplication({ onGo: () => this.montrerPbVue('revanche') });
      else this.montrerPbVue(v);
      if (v === 'erreurs') this.ouvrirErreurs();
    }));
    this.brancherRevanche();
    this.brancherErreurs();
    this.el.querySelector('[data-pb-retour]')?.addEventListener('click', () => this.montrerPbVue(''));
    this.el.querySelector('[data-pb-jour-go]')?.addEventListener('click', () => this.lancerProblemeJour());
    // Groupes de thèmes ouverts : gardés pendant la visite (retour d'une série au même endroit).
    this.el.querySelectorAll('[data-pb-groupe]').forEach((x) => x.addEventListener('toggle', () => {
      this.pbGroupes ??= new Set([0]);
      this.pbGroupes[x.open ? 'add' : 'delete'](Number(x.dataset.pbGroupe));
    }));
    this.el.querySelector('[data-pb-pro]')?.addEventListener('click', () => openPaywall({ boutique: true }));
    this.el.querySelectorAll('[data-pb-go], [data-pb-tuile]').forEach((b) => b.addEventListener('click', () => go(b.dataset.pbGo || b.dataset.pbTuile)));
    // Aperçus (mini-échiquiers) : chargés une fois, sans bloquer la page.
    apercusProblemes().then((ap) => {
      this.el.querySelectorAll('[data-pb-apercu]').forEach((el) => {
        const a = ap[el.dataset.pbApercu];
        if (a && !el.childElementCount) el.innerHTML = `<span class="board-grid">${plateauHtml(a.fen, { noir: a.noir, coords: false })}</span>${flecheSvg(a.de, a.vers, { noir: a.noir })}`;
      });
    });
  }

  // Problème du jour : le même pour tous ce jour-là, gratuit (hors limite du jour) ; Miguel annonce le thème.
  async lancerProblemeJour() {
    const e = entreeDuJour(await problemesJour());
    if (!e) { toast(L('Problème du jour indisponible pour le moment.', 'Puzzle of the day unavailable for now.')); return; }
    const theme = themeDe(e[4]);
    const en = langue() === 'en';
    this.arreterEnCours();
    this.s = null;
    window.scrollTo(0, 0);
    this.drill = new PuzzleRunner({
      el: this.el, queue: this.client.queue, theme, n: 1, probleme: e,
      annonce: annonceJour(e[4], theme.nom, en),
      titre: L('Problème du jour', 'Puzzle of the day'),
      note: L('Le même problème pour tout le monde aujourd’hui, de n’importe quel niveau. Base Lichess (licence CC0) ; il ne compte pas dans ton classement ni dans ta limite du jour.', 'The same puzzle for everyone today, of any level. Lichess database (CC0 licence); it does not count in your rating or your daily limit.'),
      onResultat: (p, reussi) => {
        const r = noterEtatJour(p.id, reussi);
        return r.reussi ? L('Problème du jour réussi du premier coup !', 'Puzzle of the day solved on the first try!') : L('Problème du jour fait. Demain, un nouveau !', 'Puzzle of the day done. A new one tomorrow!');
      },
      onAnalyser: (p) => {
        window.dispatchEvent(new CustomEvent('ouvrir-position', { detail: { fen: p.fenAvant, uci: [`${p.dernier.from}${p.dernier.to}${p.dernier.promotion || ''}`, ...p.solution], color: p.fen.split(' ')[1], label: L('Problème du jour', 'Puzzle of the day') } }));
      },
      onDone: () => {
        this.drill = null;
        this.view = null;
        this.pbVue = '';
        this.renderSetup();
      },
    });
  }

  // ---------- Corrige tes erreurs (erreurs.js) ----------
  // Parties et analyses de Mes parties (null tant que Mes parties n'a rien chargé).
  erParties() {
    const gp = this.pageParties?.();
    return gp && (gp.games.length || gp.chargement) ? { games: gp.games, cache: gp.cache } : (gp ? { games: [], cache: gp.cache } : null);
  }

  // Écran affiché : parties chargées (avec le pseudo si besoin), exercices des parties déjà analysées.
  async ouvrirErreurs() {
    const gp = this.pageParties?.();
    if (!gp) return;
    try { await gp.partiesPourErreurs(); } catch { /* réseau : on montre ce qu'on a */ }
    this.redessinerErreurs();
  }

  erActif() {
    return this.pbVue === 'erreurs' && !this.drill && !this.el.classList.contains('hidden') && document.body.contains(this.el.querySelector('[data-pb-vue="erreurs"]'));
  }

  redessinerErreurs() {
    const vue = this.el.querySelector('[data-pb-vue="erreurs"]');
    if (!vue || this.drill) return;
    vue.innerHTML = erVueHtml({ pro: isPro(), reste: resteQuota('erreurs', { pro: isPro() }), parties: this.erParties() });
    this.brancherErreurs();
  }

  brancherErreurs() {
    const vue = this.el.querySelector('[data-pb-vue="erreurs"]');
    if (!vue) return;
    vue.querySelector('[data-er-go]')?.addEventListener('click', () => this.lancerErreurs());
    vue.querySelector('[data-er-analyser]')?.addEventListener('click', () => {
      const gp = this.pageParties?.();
      if (gp) erAnalyser(gp, { actif: () => this.erActif(), onProgres: () => this.redessinerErreurs() });
    });
  }

  lancerErreurs() {
    const reste = resteQuota('erreurs', { pro: isPro() });
    if (!reste) { this.doseFinie('erreurs'); return; }
    const liste = erAFaire(erLire()).slice(0, Math.min(reste, 10));
    if (!liste.length) return;
    this.arreterEnCours();
    this.view = 'erreurs';
    window.scrollTo(0, 0);
    this.drill = new ErreursRunner({
      el: this.el, engine: this.engine, liste,
      onResultat: () => compterQuota('erreurs', { pro: isPro() }),
      onDone: () => { this.drill = null; this.view = null; this.pbVue = 'erreurs'; this.renderSetup(); this.montrerZone('plus'); this.montrerPbVue('erreurs', { defiler: false }); this.ouvrirErreurs(); },
    });
  }

  // ---------- Ta revanche (revanche.js) ----------
  brancherRevanche() {
    const vue = this.el.querySelector('[data-pb-vue="revanche"]');
    if (!vue) return;
    rvBrancher(vue, {
      pro: isPro(),
      onPro: () => openPaywall({ reason: L('Les séries de 20 problèmes de « Ta revanche »', '20-puzzle series in “Your revenge”') }),
      onChange: () => { vue.innerHTML = rvVueHtml({ pro: isPro() }); this.brancherRevanche(); },
      onGo: () => this.lancerRevanche(),
    });
  }

  async lancerRevanche() {
    const serie = await rvSerie({ pro: isPro() });
    if (!serie?.entrees?.length) { toast(L('Problèmes indisponibles pour le moment.', 'Puzzles unavailable for now.')); return; }
    this.arreterEnCours();
    this.view = 'revanche';
    window.scrollTo(0, 0);
    const retour = () => { this.drill = null; this.view = null; this.pbVue = 'revanche'; this.renderSetup(); this.montrerZone('plus'); this.montrerPbVue('revanche', { defiler: false }); };
    this.drill = new RvTour({
      el: this.el, serie,
      onQuitter: retour,
      onEncore: () => this.lancerRevanche(),
      onRevoir: (entrees) => {
        this.drill = new PuzzleRunner({
          el: this.el, queue: this.client.queue, theme: themeDe('mix'), n: entrees.length, liste: entrees,
          titre: L('Ta revanche : les ratés du tour', 'Your revenge: the round’s misses'),
          note: L('Prends ton temps : ici, pas de chrono. Base Lichess (licence CC0).', 'Take your time: no timer here. Lichess database (CC0 licence).'),
          onDone: retour,
        });
      },
    });
  }

  runProblemesTheme(theme, demande) {
    const reste = resteQuota('problemes', { pro: isPro() });
    if (!reste) { this.doseFinie('problemes'); return; }
    // demande 0 : série sans fin (« Terminer » quand on veut) ; en formule gratuite, jusqu'à la limite du jour.
    const sansFin = !demande;
    const n = sansFin ? reste : Math.min(demande, reste);
    this.s = null;
    window.scrollTo(0, 0);
    const avant = lireProblemes().classement;
    this.drill = new PuzzleRunner({
      el: this.el, queue: this.client.queue, theme, n, sansFin,
      titre: `🧩 ${theme.nom}`,
      note: L('Problèmes de la base Lichess (licence CC0). Classement calculé dans l’appli : il ne compte pas sur Lichess.', 'Puzzles from the Lichess database (CC0 licence). Rating computed in the app: it does not count on Lichess.'),
      vus: lireProblemes().vus,
      difficulty: () => difficultePour(lireProblemes().classement),
      onResultat: (p, reussi) => {
        compterQuota('problemes', { pro: isPro() });
        const r = noterProbleme(lireProblemes(), { id: p.id, theme: theme.id, difficulte: Number(p.rating), reussi });
        ecrireProblemes(r.data);
        return L(`Classement problèmes : ${r.apres} (${signe(r.delta)})`, `Puzzle rating: ${r.apres} (${signe(r.delta)})`);
      },
      onDone: (b) => {
        this.drill = null;
        this.view = null;
        this.renderSetup();
        const apres = lireProblemes().classement;
        const msg = (b.total ? L(`${theme.nom} : ${b.ok} / ${b.total} ${pl(b.total, 'réussi', 'réussis')} du premier coup. Classement problèmes : ${apres} (${signe(apres - avant)}).`, `${theme.nom}: ${b.ok} / ${b.total} solved on the first try. Puzzle rating: ${apres} (${signe(apres - avant)}).`) : L('Problèmes interrompus.', 'Puzzles interrupted.')) + this.resteTexte('problemes');
        // 3 ratés ou plus sur un thème : « Ajouter <thème> à ma routine » (5 problèmes dans « Ajouté par toi »).
        const rates = b.total - b.ok;
        const ajout = theme.id !== 'mix' && rates >= 3 ? { cle: `theme:${theme.id}`, type: 'theme', theme: theme.id, n: 5, titre: [`5 problèmes : ${theme.nom}`, `5 puzzles: ${theme.nom}`], tag: ['Problèmes', 'Puzzles'] } : null;
        this.el.querySelector('.hub-head')?.insertAdjacentHTML('afterbegin', `<p class="hub-result">${esc(msg)}${ajout ? `<br>${esc(L(`${rates} ratés sur « ${theme.nom} ».`, `${rates} missed on “${theme.nom}”.`))} ${boutonAjoutHtml('theme', ajout, L(`Ajouter « ${theme.nom} » à mon plan`, `Add “${theme.nom}” to my routine`))}` : ''}</p>`);
        if (ajout) brancherAjouts(this.el.querySelector('.hub-result'), { theme: ajout });
      },
    });
  }

  // ---------- 🤖 Partie contre Stockfish (niveau réglable) ----------
  // Réglages de la partie contre l'ordinateur (19 déc., maquette https://claude.ai/artifact/PhkiWp6RN3g9WXLonpSCQW) :
  // un seul écran, ouvert depuis l'Accueil (l'entrée de S'entraîner → Problèmes a disparu) : niveau 1 à 10 dans un
  // menu, couleur, pendule, départ ; derniers choix gardés, « Jouer » lance la partie.
  stockfishHtml() {
    const d = lireSF();
    const niv = this.niveauOrdi(d.dernier?.niveau);
    const camp = ['w', 'b', 'hasard'].includes(this.prefs.sfCamp) ? this.prefs.sfCamp : 'w';
    const cad = cadenceDe(d.cadence).id;
    // Seulement les leçons de mes ouvertures (audit 24 déc. : la liste était envahie d'ouvertures non choisies).
    const mesReps = new Set(this.actifs());
    const fiches = this.data.entries.filter((e) => e.san?.length && canOpenFiche(e.id) && (!mesReps.size || mesReps.has(e.rep)));
    const dep = fiches.some((e) => e.id === this.prefs.sfDepart) ? this.prefs.sfDepart : '';
    const bil = Object.entries(d.niveaux || {}).sort((a, b) => a[0] - b[0]).map(([n, b]) => L(`niv. ${n} : ${b.v}-${b.n}-${b.d}`, `lvl ${n}: ${b.v}-${b.n}-${b.d}`)).join(' · ');
    const pro = isPro();
    const dm = lireMiguel();
    const ouverts = niveauxOuverts(dm, d.niveaux || {});
    const ami = amiDe(this.prefs.sfAmi);
    const puce = (attr, val, cur, label) => `<button type="button" class="chip" ${attr}="${val}" aria-pressed="${cur === val}">${label}</button>`;
    return `<section class="card hub-card ordi-reglages" data-stockfish>
      <p class="ordi-retour"><button type="button" class="link-btn" data-sf-retour>${L('‹ Accueil', '‹ Home')}</button></p>
      <h2>${L('Contre Miguel', 'Against Miguel')}</h2>
      <div class="mg-versions" data-mg-versions>${MIGUELS.map((v, i) => {
        const ouvert = miguelOuvert(dm, v.id, d.niveaux || {});
        const actif = !ami && versionDe(niv).id === v.id;
        return `<button type="button" class="mg-version${actif ? ' actif' : ''}" data-mg-version="${v.id}" aria-pressed="${actif}" ${ouvert ? '' : 'disabled'}><span class="mg-tete">${profSvg(v.expr, { pull: v.pull })}</span><strong>${esc(v.nom)}</strong><small>${ouvert ? esc(v.sous) : esc(L(`Tiens ${MIGUELS[i - 1].nom} pour le débloquer`, `Hold ${MIGUELS[i - 1].nom} to unlock`))}</small>${!pro && Math.min(...v.niveaux) >= 5 ? `<small class="mg-pro">🔒 Pro</small>` : ''}</button>`;
      }).join('')}</div>
      <p class="muted tiny">${L('Tenir Miguel : une partie d’au moins 10 coups sans lui donner de pièce. La version suivante se débloque.', 'Holding Miguel: a game of at least 10 moves without giving him a piece. The next version unlocks.')}</p>
      <h3 class="mg-amis-titre">${L('Tes amis', 'Your friends')}</h3>
      <div class="mg-versions mg-amis" data-mg-amis>${AMIS.map((a) => `<button type="button" class="mg-version${ami?.id === a.id ? ' actif' : ''}" data-mg-ami="${a.id}" aria-pressed="${ami?.id === a.id}"><span class="mg-tete">${profSvg(a.expr, { perso: a.perso })}</span><strong>${esc(a.nom)}</strong></button>`).join('')}</div>
      <details class="ordi-avance" data-sf-niveau-champ ${ami ? 'hidden' : ''}><summary>${L('Réglage précis du niveau', 'Exact level setting')}</summary>
      <label class="ordi-champ"><span>${L('Niveau', 'Level')}</span>
        <select data-sf-niveau>${NIVEAUX_SF.filter((x) => ouverts.includes(x.n)).map((x) => `<option value="${x.n}" ${x.n === niv ? 'selected' : ''}>${esc(libelleNiveauMiguel(x.n))}${x.n > 4 && !pro ? ' (Pro)' : ''}</option>`).join('')}</select>
      </label></details>
      <div class="ordi-champ"><span>${L('Ta couleur', 'Your colour')}</span><div class="chips" data-sf-camps>${puce('data-sf-camp', 'w', camp, L('Blancs', 'White'))}${puce('data-sf-camp', 'b', camp, L('Noirs', 'Black'))}${puce('data-sf-camp', 'hasard', camp, L('Au hasard', 'Random'))}</div></div>
      <div class="ordi-champ"><span>${L('Pendule', 'Clock')}</span><div class="chips" data-sf-cadences>${CADENCES_PENDULE.map((c) => puce('data-sf-cadence', c.id, cad, esc(nomCadence(c)))).join('')}</div></div>
      <label class="ordi-champ"><span>${L('Départ', 'Start')}</span>
        <select data-sf-depart>
          <option value="">${L('Position de départ', 'Initial position')}</option>
          ${fiches.map((e) => `<option value="${esc(e.id)}" ${dep === e.id ? 'selected' : ''}>${L(`Fin de la leçon : ${esc(e.nom)}`, `End of the lesson: ${esc(e.nom)}`)} (${esc(REPERTOIRES[e.rep]?.titre || e.rep)})</option>`).join('')}
        </select>
      </label>
      <p class="muted tiny" data-sf-depart-aide ${dep ? '' : 'hidden'}>${L('En partant d’une leçon, tu joues la couleur de cette ouverture.', 'Starting from a lesson, you play that opening’s colour.')}</p>
      <button type="button" class="primary ordi-jouer" data-sf-start>${L('Jouer', 'Play')}</button>
      ${pro ? '' : `<p class="muted tiny">${L('Niveaux 1 à 4 gratuits, 5 à 10 avec Pro.', 'Levels 1 to 4 free, 5 to 10 with Pro.')}</p>`}
      ${bil ? `<p class="muted tiny">${L('Mon bilan (victoires-nulles-défaites) :', 'My record (wins-draws-losses):')} ${esc(bil)}</p>` : ''}
    </section>`;
  }

  // Écran de réglages (à la place de la page S'entraîner) ; « ‹ Accueil » y ramène.
  ecranOrdi() {
    this.s = null;
    this.drill = null;
    this.view = null;
    this.el.innerHTML = `<div class="ordi-page">${this.stockfishHtml()}</div>`;
    animerEntree(this.el.querySelector('.ordi-page'), 'zone-entre');
    window.scrollTo(0, 0);
    this.bindStockfish();
  }

  bindStockfish() {
    const q = (s) => this.el.querySelector(s);
    if (!q('[data-sf-start]')) return;
    const save = () => {
      this.prefs.sfNiveau = q('[data-sf-niveau]').value;
      this.prefs.sfCamp = q('[data-sf-camp][aria-pressed="true"]')?.dataset.sfCamp || 'w';
      this.prefs.sfDepart = q('[data-sf-depart]').value;
      this.prefs.sfAmi = q('[data-mg-ami][aria-pressed="true"]')?.dataset.mgAmi || '';
      try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ }
    };
    q('[data-sf-retour]')?.addEventListener('click', () => { location.hash = '#/maison'; });
    ['[data-sf-niveau]', '[data-sf-depart]'].forEach((s) => q(s).addEventListener('change', save));
    // Cartes des versions de Miguel : choisir une carte = choisir son premier niveau ; le menu suit (et inversement).
    const majCartes = (amiId = '') => {
      this.el.querySelectorAll('[data-mg-ami]').forEach((b) => { b.classList.toggle('actif', b.dataset.mgAmi === amiId); b.setAttribute('aria-pressed', String(b.dataset.mgAmi === amiId)); });
      const id = amiId ? '' : versionDe(q('[data-sf-niveau]').value).id;
      q('[data-sf-niveau-champ]').hidden = !!amiId;
      this.el.querySelectorAll('[data-mg-version]').forEach((b) => { b.classList.toggle('actif', b.dataset.mgVersion === id); b.setAttribute('aria-pressed', String(b.dataset.mgVersion === id)); });
    };
    this.el.querySelectorAll('[data-mg-version]').forEach((b) => b.addEventListener('click', () => {
      const sel = q('[data-sf-niveau]');
      const v = MIGUELS.find((x) => x.id === b.dataset.mgVersion);
      if (!v.niveaux.includes(Number(sel.value))) sel.value = String(v.niveaux[0]);
      majCartes();
      save();
    }));
    // Un ami (amis-core) : son niveau et ses ouvertures à lui ; choisir une version de Miguel ou un niveau le désélectionne.
    this.el.querySelectorAll('[data-mg-ami]').forEach((b) => b.addEventListener('click', () => { majCartes(b.dataset.mgAmi); save(); }));
    q('[data-sf-niveau]').addEventListener('change', () => { majCartes(); save(); });
    q('[data-sf-depart]').addEventListener('change', () => { q('[data-sf-depart-aide]').hidden = !q('[data-sf-depart]').value; });
    // Couleur et pendule : mis à jour sur place (pas de nouveau rendu : l'écran ne bouge pas).
    const groupe = (attr, apres) => this.el.querySelectorAll(`[${attr}]`).forEach((b) => b.addEventListener('click', () => {
      this.el.querySelectorAll(`[${attr}]`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      apres(b);
    }));
    groupe('data-sf-camp', save);
    groupe('data-sf-cadence', (b) => ecrireSF({ ...lireSF(), cadence: b.dataset.sfCadence }));
    q('[data-sf-start]').addEventListener('click', () => {
      save();
      const ami = amiDe(this.prefs.sfAmi);
      const niveau = ami ? ami.niveau : this.niveauOrdi();
      // Niveaux 1 à 4 gratuits ; au-delà, formule Pro.
      if (niveau > 4 && !isPro()) { openPaywall({ reason: L(`La partie contre Miguel au niveau ${niveau}`, `The game against Miguel at level ${niveau}`) }); return; }
      const e = this.data.entries.find((x) => x.id === this.prefs.sfDepart);
      let camp = this.prefs.sfCamp === 'hasard' ? (Math.random() < 0.5 ? 'w' : 'b') : this.prefs.sfCamp;
      if (e) camp = couleurDe(e.rep) || camp;
      this.runStockfish({ niveau, camp, depart: e ? { chess: departDepuis(e.san), titre: e.nom } : { chess: departDepuis([]), titre: '' }, reglages: true, ami: ami?.id || null });
    });
  }

  // « Jouer contre l'ordinateur » (Accueil, routine, journée faite) : l'écran de réglages, « Jouer » lance la partie.
  jouerOrdi() { this.ecranOrdi(); }

  // reglages : partie lancée depuis l'écran de réglages (« ‹ Réglages » et « Quitter » y ramènent).
  runStockfish({ niveau, camp, depart, premiersPas = false, reglages = false, ami = null }) {
    this.s = null;
    window.scrollTo(0, 0);
    this.drill = new StockfishGameRunner({
      el: this.el, engine: this.engine, niveau, camp, depart, ami,
      onNiveau: (n) => { this.prefs.sfNiveau = n; try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* rien */ } },
      // Premiers pas : partie finie → écran « Bravo » et prochaine étape.
      suite: premiersPas ? { label: L('Étape suivante ▶', 'Next step ▶'), run: () => this.renderBravo({
        titre: L('Partie jouée !', 'Game played!'),
        texte: L('Tu as joué ton ouverture contre Miguel, puis la suite seul : c’est le meilleur entraînement. Tu peux analyser tes parties dans « Mes parties ».', 'You played your opening against Miguel, then carried on alone: that is the best practice. You can analyse your games in “My games”.'),
      }) } : null,
      onDone: () => { this.drill = null; this.view = null; if (reglages && !this.versJournee) { this.ecranOrdi(); return; } this.versJournee = false; if (this.retourAccueil()) return; this.renderSetup(); },
      onReglages: () => { this.drill = null; this.view = null; this.ecranOrdi(); },
      onAnalyse: this.openSan ? (san, color, label) => this.openSan(san, color, label) : null,
      onFin: (issue) => this.partieFinie(issue),
    });
  }

  // Partie contre l'ordinateur terminée (retour du 2026-12-05) : le bloc « partie contre l'ordinateur » de la routine
  // du jour est coché tout seul. Routine finie → après un court instant, écran « Bravo ! Envie de plus ? » (Accueil ou
  // S'entraîner), où l'on peut rejouer ; sinon un bouton « Étape suivante » mène au prochain exercice.
  partieFinie(issue) {
    const data = charger();
    const profil = profilDe(data);
    const date = jour();
    const bloc = profil && blocsDuJour(date, profil).blocs.find((b) => b.id === 'rapide' && b.lien?.url?.startsWith('#/entrainement/jouer'));
    if (!bloc || (data.jours?.[date]?.faits || []).includes('rapide')) return null;
    enregistrer(cocher(data, date, 'rapide', true));
    if (this.journeeFaite()) {
      const runner = this.drill;
      const msg = { v: L('Victoire !', 'You won!'), n: L('Nulle.', 'Draw.'), d: L('Partie perdue, mais jouée !', 'Lost, but played!') }[issue] || '';
      setTimeout(() => {
        if (this.drill !== runner || !runner?.alive) return;
        toast(L(`${msg} Ton plan du jour est fait ✔`, `${msg} Your plan for today is done ✔`));
        this.versJournee = true; // routine finie : l'écran « Bravo ! Envie de plus ? », pas les réglages
        runner.finir();
        window.scrollTo(0, 0);
      }, 2500);
      return null;
    }
    const a = this.prochaineAction({ sansJournee: true });
    return a?.run ? { suite: { label: L('Étape suivante ▶', 'Next step ▶'), run: () => a.run() } } : null;
  }

  // Fin d'un exercice lancé depuis « Ta prochaine étape » : retour à l'Accueil, qui montre déjà l'étape suivante ;
  // le résultat s'affiche en petit message. Renvoie true si on est reparti à l'Accueil.
  retourAccueil(msg = '') {
    if (!this.depuisAccueil) return false;
    this.depuisAccueil = false;
    this.drill = null;
    this.view = null;
    if (msg) toast(msg);
    location.hash = '#/maison';
    return true;
  }

  // Bloc « 1 leçon » de la routine du jour coché (s'il existe aujourd'hui).
  // La leçon faite est retenue pour le jour : le bloc coché garde son nom (pas celui de la leçon suivante).
  cocherTheorie(fid = null) {
    const data = charger();
    const profil = profilDe(data);
    if (!profil || !blocsDuJour(jour(), profil).blocs.some((b) => b.id === 'theorie')) return;
    const d = cocher(data, jour(), 'theorie', true);
    if (fid && !d.jours[jour()].lecon) d.jours[jour()].lecon = fid;
    enregistrer(d);
  }

  // Prochain exercice de la routine du jour (null sans routine, ou si tout est fait).
  routineSuivante() {
    const data = charger();
    const profil = profilDe(data);
    if (!profil) return null;
    const date = jour();
    const { blocs } = blocsDuJour(date, profil);
    const faits = data.jours?.[date]?.faits || [];
    const i = blocs.findIndex((b) => !faits.includes(b.id));
    return i < 0 ? null : { bloc: blocs[i], n: blocs.filter((b) => faits.includes(b.id)).length + 1, total: blocs.length };
  }

  // Lance un exercice de la routine comme son bouton › ; un lien vers un autre site n'est pas ouvert tout seul :
  // la routine s'affiche, l'exercice en vue.
  lancerBlocRoutine(id) {
    this.view = null;
    this.drill = null;
    this.routineFermee = false;
    this.renderSetup();
    const item = this.el.querySelector(`[data-routine-item="${id}"]`);
    const go = item?.querySelector('.routine-go');
    if (go && (go.tagName === 'BUTTON' || !go.getAttribute('target'))) { go.click(); return; }
    item?.scrollIntoView({ block: 'center' });
    item?.classList.add('pop');
  }

  // Routine du jour : tous les blocs cochés aujourd'hui.
  journeeFaite() {
    const data = charger();
    const profil = profilDe(data);
    if (!profil) return false;
    const date = jour();
    const { blocs } = blocsDuJour(date, profil);
    const faits = data.jours?.[date]?.faits || [];
    return blocs.length > 0 && blocs.every((b) => faits.includes(b.id));
  }

  // Écran « Ta journée est faite » (à la place de « Continuer ») : bravo, des idées pour explorer l'appli
  // (avec ce qu'il reste aujourd'hui en gratuit), « Rejouer » en petit, et rendez-vous demain.
  journeeHtml() {
    const a = this.prochaineAction({ sansJournee: true });
    const pro = isPro();
    const rush = this.rushRestants(), pb = resteQuota('problemes', { pro });
    const reste = (r) => (pro ? L('sans limite', 'unlimited') : L(`encore ${r} aujourd’hui`, `${r} left today`));
    const idee = (attr, ico, t, sous) => `<button type="button" class="journee-idee" ${attr}><span class="journee-ico" aria-hidden="true">${ico}</span><span><strong>${t}</strong><span class="small muted">${sous}</span></span></button>`;
    const idees = [
      idee('data-journee="decouvrir"', '🔍', L('Je découvre', 'Discover'), L('joue des coups, l’appli te dit leur nom', 'play moves, the app tells you their name')),
      pb ? idee('data-journee="problemes"', '🧩', L('Problèmes par thème', 'Puzzles by theme'), reste(pb)) : '',
      rush && this.idsRush().length ? idee('data-journee="rush"', '⚡', L('Punitions en série', 'Refutation streak'), reste(rush)) : '',
      idee('data-journee="ordi"', '♟', L('Une partie contre Miguel', 'A game against Miguel'), L('sans limite', 'unlimited')),
    ].filter(Boolean).slice(0, 4);
    const rejouer = a.journee ? '' : `<button type="button" class="link-btn" data-journee-rejouer>${esc(a.gratuit ? L(`↺ Rejouer : ${a.titre || a.label}`, `↺ Replay: ${a.titre || a.label}`) : L(`Encore : ${a.titre || a.label}`, `More: ${a.titre || a.label}`))}</button>`;
    return `<div class="journee" data-journee>
      <p class="journee-sur">${L('Ta journée est faite ✔', 'Your day is done ✔')}</p>
      <h2 class="journee-titre">${L('Bravo ! Envie de plus ? Explore l’appli', 'Well done! Want more? Explore the app')}</h2>
      <div class="journee-idees">${idees.join('')}</div>
      <p class="small journee-bas">${rejouer}${rejouer ? ' · ' : ''}<span class="muted">${L('Demain, un nouveau plan du jour t’attend.', 'Tomorrow, a new routine is waiting for you.')}</span></p>
    </div>`;
  }

  bindJournee() {
    const box = this.el.querySelector('[data-journee]');
    if (!box) return;
    const aller = {
      decouvrir: () => { location.hash = '#/decouvrir'; },
      problemes: () => { this.montrerZone('plus'); this.el.querySelector('[data-problemes]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
      rush: () => this.lancerRush(),
      ordi: () => this.jouerOrdi(),
    };
    box.querySelectorAll('[data-journee]').forEach((b) => b.addEventListener('click', () => aller[b.dataset.journee]?.()));
    box.querySelector('[data-journee-rejouer]')?.addEventListener('click', () => this.prochaineAction({ sansJournee: true }).run());
  }

  // Ligne « Gratuit : N par jour (encore M aujourd'hui) » d'une section (rien en Pro).
  quotaNote(type) {
    if (isPro()) return '';
    const n = LIMITES[type], r = resteQuota(type);
    const t = {
      problemes: L(`Gratuit : ${n} problèmes par jour (${resteJour(r, 'fr')}). Pro : sans limite.`, `Free: ${n} puzzles a day (${resteJour(r, 'en')}). Pro: unlimited.`),
      finales: L(`Gratuit : ${n} finales par jour (${resteJour(r, 'fr')}). Pro : sans limite.`, `Free: ${n} endgames a day (${resteJour(r, 'en')}). Pro: unlimited.`),
    }[type];
    return `<p class="small muted" data-quota="${type}">${t}</p>`;
  }

  // Limite du jour atteinte (formule gratuite) : message gentil, ce qui reste ouvert, Pro proposé à côté.
  doseFinie(type) {
    const quoi = {
      problemes: L(`tes ${LIMITES.problemes} problèmes du jour`, `your ${LIMITES.problemes} puzzles for today`),
      finales: L(`tes ${LIMITES.finales} finales du jour`, `your ${LIMITES.finales} endgames for today`),
      reflexes: L(`tes ${LIMITES.reflexes} séries de Réflexes du jour`, `your ${LIMITES.reflexes} reflex sets for today`),
      puzzleRush: L(`tes ${LIMITES.puzzleRush} sprints tactiques du jour`, `your ${LIMITES.puzzleRush} tactics sprints for today`),
      drapeau: L(`tes ${LIMITES.drapeau} séries « Avant le drapeau » du jour`, `your ${LIMITES.drapeau} “Before the flag” runs for today`),
      erreurs: L(`tes ${LIMITES.erreurs} erreurs corrigées du jour`, `your ${LIMITES.erreurs} fixed mistakes for today`),
      rush: L(`tes ${RUSH_GRATUITS} séries de punitions du jour`, `your ${RUSH_GRATUITS} refutation streaks for today`),
    }[type];
    openPaywall({ message: L(`Bravo, tu as fait ${quoi} ! Reviens demain : tu en auras de nouveau. Tes leçons et la partie contre Miguel restent sans limite. Avec Pro, tu continues tout de suite.`, `Well done, you’ve done ${quoi}! Come back tomorrow for more. Your lessons and games against Miguel stay unlimited. With Pro, you can keep going right now.`) });
  }

  // « Encore N aujourd'hui » (formule gratuite), ajouté aux messages de fin de série.
  resteTexte(type) {
    if (isPro()) return '';
    const r = resteQuota(type);
    const nom = { problemes: L(pl(r, 'problème', 'problèmes'), pl(r, 'puzzle', 'puzzles')), finales: L(pl(r, 'finale', 'finales'), pl(r, 'endgame', 'endgames')), reflexes: L(pl(r, 'série', 'séries'), pl(r, 'set', 'sets')) }[type];
    return r ? L(` Encore ${r} ${nom} ${pl(r, 'gratuit', 'gratuits')} aujourd’hui.`, ` ${r} free ${nom} left today.`) : L(' C’était ta dose gratuite du jour : reviens demain !', ' That was your free share for today: come back tomorrow!');
  }

  // Formule gratuite : finales limitées par jour (quota-core.js), sauf dans le parcours débutant (gratuit).
  runFinale(f, { routine = false, parcours = false } = {}) {
    if (!parcours) {
      if (!resteQuota('finales', { pro: isPro() })) { this.doseFinie('finales'); return; }
      compterQuota('finales', { pro: isPro() });
    }
    this.s = null;
    window.scrollTo(0, 0);
    this.drill = new FinaleRunner({
      el: this.el, engine: this.engine, finale: f,
      niveau: lireNiveaux().finales,
      onNiveau: (n) => ecrireNiveau('finales', n),
      onDone: () => {
        if (routine && chargerFinales()[f.id]?.ok) enregistrer(cocher(charger(), jour(), 'finale', true));
        this.drill?.destroy?.(); this.drill = null; this.view = null;
        if (this.retourAccueil()) return;
        this.renderSetup();
      },
    });
  }

  // « Positions de mes parties » : positions de tes parties réelles (Mes parties) à corriger.
  runReelles({ gameId = null } = {}) {
    const toutes = vraiesErreurs(loadProgress());
    const list = gameId && toutes.some((x) => x.gameId === gameId) ? toutes.filter((x) => x.gameId === gameId) : toutes;
    if (!list.length) { this.renderSetup(); return; }
    this.s = null;
    const tree = Object.fromEntries(this.actifs().map((r) => [r, buildTree(this.data.entries, r)]));
    this.drill = new DrillRunner({
      el: this.el, data: this.data, kind: 'reelles', ids: [], tree, engine: this.engine, positions: list,
      progress: loadProgress(),
      gradePos: (rep, k, ok) => this.gradePos(rep, k, ok),
      onValidated: (gameId) => { const p = loadProgress(); markCorrige(p, gameId); saveProgress(p); },
      onDone: (r) => {
        this.drill = null;
        this.view = null;
        this.renderSetup();
        this.el.querySelector('.hub-head').insertAdjacentHTML('afterbegin', `<p class="hub-result">${esc(L(`Positions de mes parties : ${r.ok} ${pl(r.ok, 'corrigée', 'corrigées')}.`, `Positions from my games: ${r.ok} fixed.`))}</p>`);
      },
    });
  }

  // Révision espacée d'une position (hors session « Partie »).
  gradePos(rep, k, ok) {
    const corr = estCorrection(this.revision[rep][k]);
    this.revision[rep][k] = schedule(this.revision[rep][k], ok);
    if (!corr) noterRevJour(); // une correction ne compte pas dans les 10 du jour
    try { localStorage.setItem(REVISION, JSON.stringify(this.revision)); } catch { /* stockage plein */ }
  }

  dashboardHtml(board) {
    const actifs = this.actifs();
    const rep = actifs.includes(this.dashRep) ? this.dashRep : actifs[0];
    const fiches = board.fiches.filter((f) => f.rep === rep);
    const r = board.byRep[rep];
    const tab = (k) => `<button type="button" class="chip" data-dash-rep="${k}" aria-pressed="${rep === k}">${repLabel(k, { camp: false })}</button>`;
    return `
      <div class="chips">${actifs.map(tab).join('')}</div>
      <p class="small">${L(`Maîtrise moyenne <strong>${r.pct} %</strong> · ${r.maitrisees} / ${r.total} ${pl(r.total, 'variante maîtrisée', 'variantes maîtrisées')} (≥ 80 %) · ${r.due} ${pl(r.due, 'position', 'positions')} à revoir.`, `Average mastery <strong>${r.pct}%</strong> · ${r.maitrisees} / ${r.total} ${pl(r.total, 'line', 'lines')} mastered (≥ 80%) · ${r.due} ${pl(r.due, 'position', 'positions')} to review.`)}
        ${board.bestDrill ? L(` · Record réflexes : ${(board.bestDrill / 1000).toFixed(1).replace('.', ',')} s`, ` · Anti-trash record: ${(board.bestDrill / 1000).toFixed(1)} s`) : ''}</p>
      <p class="muted tiny">${L('Maîtrise = positions révisées avec succès (70 %) + réussite aux exercices de la leçon (30 %). Les variantes les plus faibles sont en haut ; ⚠ = tu en es sorti dans une vraie partie (Mes parties).', 'Mastery = positions reviewed successfully (70%) + success in the line’s exercises (30%). The weakest lines are at the top; ⚠ = you left it in a real game (My games).')}</p>
      ${(() => {
    const row = (f) => `<li class="dash-row">
        <div class="dash-name"><span class="badge eco">${esc(f.eco)}</span> ${esc(f.nom)}${f.cours ? ` <span title="${L('Leçon suivie', 'Lesson done')}">📖</span>` : ''}${f.sorties ? ` <span class="badge err" title="${L('Là où tu as quitté tes ouvertures', 'Where you left your openings')}">⚠ ${f.sorties}</span>` : ''}${f.due ? ` <span class="badge">${L(`${f.due} à revoir`, `${f.due} to review`)}</span>` : ''}</div>
        <div class="dash-bar" role="img" aria-label="${L('Maîtrise', 'Mastery')} ${f.pct} %"><span style="width:${f.pct}%" class="${f.pct >= 80 ? 'hi' : f.pct >= 40 ? 'mid' : 'lo'}"></span></div>
        <div class="dash-pct">${f.pct} %</div>
        <div class="dash-actions"><button type="button" class="small-btn" data-dash-lesson="${f.id}" title="${L('Leçon', 'Lesson')}">📖</button><button type="button" class="small-btn" data-dash-line="${f.id}">${L('Réviser', 'Review')}</button>${f.punition && trashDrill(this.data.entries.find((e) => e.id === f.id), this.data.repertoires[f.rep].couleur) ? `<button type="button" class="small-btn" data-dash-trash="${f.id}">⏱ Drill</button>` : ''}</div>
      </li>`;
    const head = fiches.slice(0, 12).map(row).join('');
    const rest = fiches.slice(12);
    return `<ul class="dash-list">${head}</ul>${rest.length ? `<details class="dash-more"><summary>${L(`Voir les ${rest.length} autres variantes`, `Show the ${rest.length} other lines`)}</summary><ul class="dash-list">${rest.map(row).join('')}</ul></details>` : ''}`;
  })()}`;
  }

  // ---------- Révision espacée ----------

  revisionLine(rep) {
    const cards = cardsFor(buildTree(this.data.entries, rep));
    const st = revisionStats(cards, this.revision[rep]);
    const auj = Math.min(st.due, revisionsReste(lireRevJour()));
    return L(`📅 Révision : <strong>${auj}</strong> ${pl(auj, 'position', 'positions')} à revoir aujourd’hui (${PLAFOND_REVISION} au plus par jour) · ${st.fresh} jamais ${pl(st.fresh, 'vue', 'vues')} · ${st.learned} / ${st.total} ${pl(st.total, 'apprise', 'apprises')}. <span class="muted">Chaque position ratée revient plus souvent ; réussie, elle s’espace (1 j, 3 j, 8 j…).</span>`, `📅 Review: <strong>${auj}</strong> ${pl(auj, 'position', 'positions')} to review today (${PLAFOND_REVISION} at most per day) · ${st.fresh} never seen · ${st.learned} / ${st.total} learned. <span class="muted">Each missed position comes back more often; once solved, it is spaced out (1 d, 3 d, 8 d…).</span>`);
  }

  // Note une position du répertoire (première tentative de la session seulement).
  grade(k, ok) {
    const s = this.s;
    if (s.graded.has(k)) return;
    s.graded.add(k);
    const corr = estCorrection(this.revision[s.rep][k]);
    this.revision[s.rep][k] = schedule(this.revision[s.rep][k], ok);
    if (!corr) noterRevJour(); // une correction ne compte pas dans les 10 du jour
    try { localStorage.setItem(REVISION, JSON.stringify(this.revision)); } catch { /* stockage plein */ }
  }

  nextCard() {
    const s = this.s;
    if (!this.alive(s)) return;
    if (s.cardIndex >= s.cards.length) { this.finish(L('Révision terminée.', 'Review finished.')); return; }
    const card = s.cards[s.cardIndex++];
    s.chess = new Chess();
    s.path = [];
    for (const u of card.path) this.play(u);
    const fiche = s.tree.ours.get(card.k)?.values().next().value?.[0];
    const st = this.revision[s.rep][card.k];
    this.msg(L(`Position ${s.cardIndex} / ${s.cards.length}${fiche ? ` — fiche « ${esc(fiche.nom)} »` : ''}${st ? (st.lapses ? ` <span class="muted">(ratée ${st.lapses} fois)</span>` : '') : ' <span class="muted">(nouvelle)</span>'} : trouve ton coup.`, `Position ${s.cardIndex} / ${s.cards.length}${fiche ? ` — line “${esc(fiche.nom)}”` : ''}${st ? (st.lapses ? ` <span class="muted">(missed ${st.lapses} ${pl(st.lapses, 'time', 'times')})</span>` : '') : ' <span class="muted">(new)</span>'}: find your move.`), 'muted');
    this.render();
  }

  next() {
    if (this.s.mode === 'revision') setTimeout(() => this.nextCard(), 700);
    else setTimeout(() => this.opponentMove(), 450);
  }

  // ---------- Session ----------

  start() {
    const p = this.prefs;
    if (!this.actifs().includes(p.rep)) p.rep = this.actifs()[0];
    const color = couleurDe(p.rep);
    const source = p.source === 'lichess' && this.client.explorerMode() ? 'lichess' : 'fiches';
    this.sessionNo++;
    this.s = {
      id: `entrainement-${this.sessionNo}`, rep: p.rep, color, source, length: Number(p.length) || 8,
      chess: new Chess(), path: [], ours: 0, results: [], log: [], busy: false, done: false, pending: null, rev: 0,
      tree: buildTree(this.data.entries, p.rep), mode: p.mode === 'revision' ? 'revision' : 'partie', graded: new Set(),
    };
    if (this.s.mode === 'revision') {
      this.s.reste = revisionsReste(lireRevJour());
      this.s.reste += correctionsDues(this.revision[p.rep]); // les corrections passent en plus du plafond
      this.s.cards = pickCards(cardsFor(this.s.tree), this.revision[p.rep], { max: Math.min(this.s.length, this.s.reste) });
      this.s.cardIndex = 0;
      this.s.length = this.s.cards.length;
    }
    this.el.innerHTML = `<div class="train-layout">
      <section><div class="train-status" data-status></div><div class="board-wrap" data-board></div>
        <div class="actions"><button type="button" data-stop>${L('Arrêter', 'Stop')}</button><button type="button" data-restart>${L('Recommencer', 'Restart')}</button></div></section>
      <section class="card train-panel"><div data-score></div><ol class="train-log" data-log></ol></section>
    </div>`;
    this.board = new Board(this.el.querySelector('[data-board]'), { piecesUrl: './pieces/', onMove: (mv) => this.onUserMove(mv) });
    this.board.setOrientation(color);
    this.el.querySelector('[data-stop]').addEventListener('click', () => this.finish(L('Session arrêtée.', 'Session stopped.')));
    this.el.querySelector('[data-restart]').addEventListener('click', () => this.start());
    this.render();
    if (this.s.mode === 'revision') {
      if (!this.s.cards.length && !this.s.reste) {
        this.finish(L(`Tes ${PLAFOND_REVISION} révisions du jour sont faites ✔ La suite attend demain : mieux vaut un peu chaque jour.`, `Your ${PLAFOND_REVISION} reviews for today are done ✔ The rest waits for tomorrow: a little every day works best.`));
      } else if (!this.s.cards.length) {
        const next = Math.min(...Object.values(this.revision[p.rep]).map((x) => x.due));
        this.finish(L(`Rien à réviser : tout est à jour ✔ Prochaine révision : ${dateFr(next)}.`, `Nothing to review: everything is up to date ✔ Next review: ${dateFr(next)}.`));
      } else this.nextCard();
    } else if (color === 'b') this.opponentMove();
  }

  token() { return { gameId: this.s.id, branchId: 'entrainement', revision: ++this.s.rev, ply: this.s.path.length }; }
  alive(s) { return this.s === s && !s.done; }

  msg(html, cls = '') { this.s.log.unshift({ html, cls }); }

  render() {
    const s = this.s;
    if (!s) return;
    const myTurn = s.chess.turn() === s.color && !s.busy && !s.done && !s.pending;
    const last = s.chess.history({ verbose: true }).at(-1) || null;
    this.board.setPosition(s.chess, { lastMove: last, interactive: myTurn });
    this.board.setArrows(s.pending?.arrow ? [s.pending.arrow] : []);
    const st = this.el.querySelector('[data-status]');
    st.className = 'train-status ' + (s.done ? 'over' : myTurn ? 'player' : 'opponent');
    st.innerHTML = s.done ? L('Session terminée', 'Session finished')
      : s.busy ? '<span class="spinner"></span> ' + esc(s.busy)
      : s.pending ? L('Choisis : réessayer ou continuer', 'Choose: retry or continue')
      : myTurn ? L(`À toi (${s.color === 'w' ? 'Blancs' : 'Noirs'}) : trouve le coup de ton répertoire`, `Your move (${s.color === 'w' ? 'White' : 'Black'}): find your repertoire move`) : s.mode === 'revision' ? L('Position suivante…', 'Next position…') : L('L’adversaire réfléchit…', 'The opponent is thinking…');
    const ok = s.results.filter((r) => r.ok).length;
    const book = s.results.filter((r) => r.level === 'repertoire').length;
    this.el.querySelector('[data-score]').innerHTML = `<h2>${L('Score :', 'Score:')} ${ok} / ${s.results.length}</h2>
      <p class="small muted">${s.mode === 'revision' ? L(`Positions à revoir · position ${s.ours} / ${s.length} ${pl(s.length, 'réussie', 'réussies')} ou ${pl(s.length, 'passée', 'passées')}`, `Positions to review · position ${s.ours} / ${s.length} solved or skipped`) : L(`${book} ${pl(book, 'coup', 'coups')} du répertoire · coup ${s.ours} / ${s.length} · adversaire : ${s.source === 'lichess' ? 'parties Lichess (' + esc(this.filterLabel()) + ')' : 'lignes des fiches'}`, `${book} repertoire ${pl(book, 'move', 'moves')} · move ${s.ours} / ${s.length} · opponent: ${s.source === 'lichess' ? 'Lichess games (' + esc(this.filterLabel()) + ')' : 'repertoire lines'}`)}</p>
      ${s.pending ? `<div class="actions"><button type="button" data-retry>${L('↺ Réessayer', '↺ Retry')}</button><button type="button" class="primary" data-fix>${s.mode === 'revision' ? L('Voir le bon coup et passer à la suite', 'Show the right move and go on') : L('Continuer avec', 'Continue with')} ${esc(sanFr(s.pending.bestSan))}</button></div>` : ''}
      ${s.done ? `<div class="actions"><button type="button" class="primary" data-again>${L('Nouvelle session', 'New session')}</button><button type="button" data-setup>${L('Changer de réglages', 'Change settings')}</button></div>` : ''}`;
    this.el.querySelector('[data-log]').innerHTML = s.log.map((l) => `<li class="${l.cls}">${l.html}</li>`).join('');
    this.el.querySelector('[data-retry]')?.addEventListener('click', () => this.retry());
    this.el.querySelector('[data-fix]')?.addEventListener('click', () => this.continueWithBest());
    this.el.querySelector('[data-again]')?.addEventListener('click', () => this.start());
    this.el.querySelector('[data-setup]')?.addEventListener('click', () => { this.s = null; this.renderSetup(); });
  }

  play(uci) {
    const mv = this.s.chess.move(toObj(uci));
    this.s.path.push(mv.lan);
    return mv;
  }

  // ---------- Coup de l'adversaire ----------

  async opponentMove() {
    const s = this.s;
    if (!this.alive(s)) return;
    if (s.ours >= s.length) { this.finish(L('Objectif atteint.', 'Goal reached.')); return; }
    if (s.chess.isGameOver()) { this.finish(L('Fin de partie sur l’échiquier.', 'Game over on the board.')); return; }
    s.busy = L('L’adversaire choisit son coup…', 'The opponent is choosing a move…');
    this.render();
    let pick = null;
    let info = '';
    if (s.color === 'b' && s.path.length === 0) {
      // Avec les Noirs : le 1er coup blanc est celui qui mène au répertoire (1.e4, 1.d4…).
      pick = { uci: new Chess().move(REPERTOIRES[s.rep].racine[0]).lan };
      info = L(`ouverture imposée pour ${REPERTOIRES[s.rep].titre}`, `opening set for ${REPERTOIRES[s.rep].titre}`);
    } else if (s.source === 'lichess') {
      try {
        const f = this.getFilter();
        const r = await this.client.explorer({ fen: START_FEN, play: s.path, ratings: f.ratings, speeds: f.speeds, moves: 30, isStale: () => !this.alive(s) });
        if (r.stale || !this.alive(s)) return;
        const legal = (u) => { try { new Chess(s.chess.fen()).move(toObj(u)); return true; } catch { return false; } };
        const moves = (r.moves || []).filter((m) => legal(m.uci)).map((m) => ({ uci: m.uci, weight: m.white + m.draws + m.black }));
        const total = moves.reduce((a, m) => a + m.weight, 0);
        pick = weightedPick(moves);
        if (pick) info = L(`joué dans ${pct((100 * pick.weight) / total)} des ${total.toLocaleString(LOC)} parties de ce niveau`, `played in ${pct((100 * pick.weight) / total)} of the ${total.toLocaleString(LOC)} games at this level`);
      } catch (e) {
        this.msg(L(`Lichess indisponible (${esc(e.message)}) : coups tirés des leçons.`, `Lichess unavailable (${esc(e.message)}): moves taken from the repertoire lines.`), 'muted');
      }
    }
    if (!pick) {
      const opts = s.tree.theirs.get(key(s.path));
      if (opts) {
        pick = weightedPick([...opts.entries()].map(([uci, infos]) => ({ uci, weight: infos.length })));
        if (pick) info = info || L('ligne des leçons', 'repertoire line');
      }
    }
    if (!this.alive(s)) return;
    s.busy = false;
    if (!pick) { this.finish(s.source === 'lichess' ? L('Plus aucune partie connue dans cette position avec ce filtre.', 'No more known games in this position with this filter.') : L('Fin des lignes des leçons.', 'End of the repertoire lines.')); return; }
    const mv = this.play(pick.uci);
    this.msg(`${L('Adversaire :', 'Opponent:')} <strong>${esc(sanFr(mv.san))}</strong> <span class="muted">(${esc(info)})</span>`);
    const err = s.tree.errors.get(key(s.path));
    if (err) this.msg(L(`⚠ Erreur adverse connue (leçon « ${esc(err.nom)} ») : trouve la punition !`, `⚠ Known opponent mistake (line “${esc(err.nom)}”): find the punishment!`), 'warn');
    if (s.chess.isGameOver()) { this.finish(L('Fin de partie sur l’échiquier.', 'Game over on the board.')); return; }
    this.render();
  }

  // ---------- Notre coup ----------

  async onUserMove(input) {
    const s = this.s;
    if (!this.alive(s) || s.busy || s.pending || s.chess.turn() !== s.color) return;
    const before = s.chess.fen();
    const k = key(s.path);
    let mv;
    try { mv = new Chess(before).move(input); } catch { return; }
    const uci = mv.lan;
    const book = s.tree.ours.get(k);
    const trap = s.tree.traps.get(k);
    const isBookMove = !!book?.has(uci);
    const isTrap = trap?.uci === uci;
    let best = null;
    let loss = null;
    if (!isBookMove) {
      s.busy = L('Stockfish vérifie ton coup…', 'Stockfish is checking your move…');
      this.play(uci);
      this.render();
      try {
        const rb = await this.engine.analyze({ position: `position fen ${before}`, movetime: 800, token: this.token() });
        if (rb.cancelled || !this.alive(s)) { if (this.alive(s)) { s.busy = false; this.render(); } return; }
        best = rb.bestmove;
        const cpBest = cpFrom(rb.info?.score, s.color, s.color);
        const after = new Chess(s.chess.fen());
        let cpAfter;
        if (after.isCheckmate()) cpAfter = 10000;
        else if (after.isDraw()) cpAfter = 0;
        else {
          const ra = await this.engine.analyze({ position: `position fen ${after.fen()}`, movetime: 800, token: this.token() });
          if (ra.cancelled || !this.alive(s)) { if (this.alive(s)) { s.busy = false; this.render(); } return; }
          cpAfter = cpFrom(ra.info?.score, after.turn(), s.color);
        }
        if (cpBest != null && cpAfter != null) loss = Math.max(0, cpBest - cpAfter);
      } catch (e) {
        this.msg(L(`Moteur indisponible (${esc(e.message)}) : coup non vérifié.`, `Engine unavailable (${esc(e.message)}): move not checked.`), 'muted');
      }
      s.chess.undo();
      s.path.pop();
      s.busy = false;
    }
    const v0 = verdict({ inBook: !!book, isBookMove, isTrap, loss });
    // En révision, on apprend le répertoire : un bon coup hors fiche reste à revoir.
    const v = s.mode === 'revision' && book && !isBookMove && v0.ok ? { level: 'bon-hors-fiche', ok: false } : v0;
    s.results.push({ ...v, san: mv.san });
    if (book) this.grade(k, v.level === 'repertoire'); // révision espacée : seul le coup du répertoire compte
    let html = `${L('Toi :', 'You:')} <strong>${esc(sanFr(mv.san))}</strong> — ${esc(VERDICT_TEXT[v.level])}`;
    if (loss != null && v.level !== 'repertoire') html += L(` <span class="muted">(perte ≈ ${(loss / 100).toFixed(1).replace('.', ',')})</span>`, ` <span class="muted">(loss ≈ ${(loss / 100).toFixed(1)})</span>`);
    const bookMoves = book ? [...book.keys()] : [];
    const bookSan = bookMoves.map((u) => new Chess(before).move(toObj(u)).san);
    if (book && !isBookMove) {
      const fiche = book.get(bookMoves[0])[0];
      html += L(`<br><span class="small">Ton répertoire joue ${bookSan.map((x) => `<strong>${esc(sanFr(x))}</strong>`).join(' ou ')} (fiche « ${esc(fiche.nom)} »).</span>`, `<br><span class="small">Your repertoire plays ${bookSan.map((x) => `<strong>${esc(sanFr(x))}</strong>`).join(' or ')} (line “${esc(fiche.nom)}”).</span>`);
    }
    if (isTrap) html += `<br><span class="small">${esc(trap.texte)}</span>`;
    const bestUci = bookMoves[0] || best;
    const bestSan = bestUci ? new Chess(before).move(toObj(bestUci)).san : null;
    if (!v.ok && best && !book) html += `<br><span class="small">${L('Meilleur coup selon Stockfish :', 'Best move according to Stockfish:')} <strong>${esc(sanFr(new Chess(before).move(toObj(best)).san))}</strong>.</span>`;
    this.msg(html, v.ok ? 'ok' : 'ko');
    if (!v.ok && bestUci) {
      // On montre le coup joué, puis on laisse choisir : réessayer ou continuer avec le bon coup.
      this.play(uci);
      s.pending = { played: uci, bestUci, bestSan, arrow: { from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), kind: 'best' } };
      this.render();
      return;
    }
    this.play(uci);
    s.ours++;
    this.render();
    this.next();
  }

  retry() {
    const s = this.s;
    s.chess.undo();
    s.path.pop();
    s.results.pop();
    s.pending = null;
    this.msg(L('↺ Nouvel essai.', '↺ New try.'), 'muted');
    this.render();
  }

  continueWithBest() {
    const s = this.s;
    s.chess.undo();
    s.path.pop();
    const mv = this.play(s.pending.bestUci);
    s.pending = null;
    s.ours++;
    this.msg(`${s.mode === 'revision' ? L('Bon coup', 'Right move:') : L('On continue avec', 'Continuing with')} <strong>${esc(sanFr(mv.san))}</strong>.`, 'muted');
    this.render();
    this.next();
  }

  finish(reason) {
    const s = this.s;
    if (!s || s.done) return;
    s.done = true;
    s.busy = false;
    const ok = s.results.filter((r) => r.ok).length;
    const n = s.results.length;
    const fautes = s.results.filter((r) => !r.ok).map((r) => sanFr(r.san));
    this.msg(`<strong>${esc(reason)}</strong> ${L('Score :', 'Score:')} ${ok}/${n}${n ? ` (${Math.round((100 * ok) / n)} %)` : ''}.${fautes.length ? L(` À revoir : ${fautes.map(esc).join(', ')}.`, ` To review: ${fautes.map(esc).join(', ')}.`) : ''}<br><span class="small">${this.revisionLine(s.rep)}</span>`, 'end');
    this.render();
  }
}
