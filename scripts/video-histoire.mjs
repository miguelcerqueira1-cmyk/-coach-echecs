// Vidéo « histoire » TikTok / Instagram (V3, 18 déc.) : 1080 × 1920, MP4 sans son, échiquier en verre 3D de l'appli.
// Déroulé : accroche (la fin d'abord : le mat) → « tout commence ici » → le coup tentant (question au spectateur)
// → l'erreur (flèches) → la punition au ralenti → comment l'éviter → fin : appli gratuite, Pro 7 jours sans carte.
// Sous-titres mot à mot (style karaoké), calés sur la voix off écrite dans <id>-<lang>.txt (synthèse vocale CapCut).
// Rien d'inventé : coups et textes repris de la fiche (vérifiée par Stockfish, profondeur 18) ; chess.js rejoue la
// ligne, contrôle le mat et chaque flèche (une flèche = une vraie attaque ou un vrai coup dans la position).
//
// Prérequis : FULL_CONTENT=1 npm run build, puis node scripts/serve.mjs 4190 dist /coach-echecs/
// BASE_URL=http://localhost:4190/coach-echecs/ node scripts/video-histoire.mjs <dossier> [id…] [--lang fr|en]
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Chess } from 'chess.js';
import { chromium } from 'playwright';
import { enregistrer, ecranAppli, ecrireVoix } from './videos-tiktok.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FR = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' };
const sanL = (s, lang) => (lang === 'en' ? s : s.replace(/^[NBRQK]/, (c) => FR[c]).replace(/=([NBRQ])/, (_, c) => '=' + FR[c]));
// Couleurs des flèches de l'appli : vert = bon coup, orange = réponse / tentation, rouge = menace, bleu = information.
const C = { vert: '#52B788', orange: '#F4A259', rouge: '#E5484D', bleu: '#6FA8DC' };

// Scénarios. Étapes (exécutées dans l'ordre par la page) :
//   accroche  { titre, sous, voix }           la fin d'abord (mat), gros titre
//   depart    { titre, voix }                 retour au début, coups joués jusqu'à `jusqua` (rapide)
//   coup      { k, voix?, fleches?, cases? }  joue le coup k (index dans la ligne), étiquette, caméra
//   question  { voix, choix: [san…] }         le spectateur réfléchit (choix affichés)
//   erreur    { k, voix, fleches? }           le coup fautif : arrêt sur image, « ?? » rouge
//   punition  { de, voix: [par coup] }        la suite jusqu'au mat, au ralenti
//   eviter    { apres, san, voix }            retour après `apres` coups, le bon coup en vert
export const HISTOIRES = [
  {
    id: 'histoire-italienne-cadeau', fiche: 'ita-blackburne', camp: 'w',
    legende: ['Tu l’aurais pris, ce pion ? Le piège de Blackburne-Shilling dans l’Italienne.', 'Would you have taken that pawn? The Blackburne-Shilling trap in the Italian.'],
    etapes: [
      { t: 'accroche', titre: ['Mat en {n} coups.', 'Mated in {n} moves.'], sous: ['À cause d’un pion offert.', 'All because of a free pawn.'],
        voix: ['Les Blancs se font mater en {n} coups. À cause d’un pion offert.', 'White gets mated in {n} moves. All because of a free pawn.'] },
      { t: 'depart', jusqua: 5, titre: ['Partie italienne', 'Italian Game'], voix: ['Partie italienne. Tu as les Blancs.', 'Italian Game. You have White.'] },
      { t: 'coup', k: 5, sansDefense: 'e5', cases: [['e5', C.orange]], fleches: [['f3', 'e5', C.orange]],
        voix: ['Les Noirs jouent cavalier d4… et laissent le pion e5 sans défense.', 'Black plays knight d4… and leaves the e5 pawn undefended.'] },
      { t: 'question', apres: 6, choix: ['Nxe5', 'Nxd4'], voix: ['Tu le prends ?', 'Do you take it?'] },
      { t: 'coup', k: 6, voix: ['Le réflexe : tu prends.', 'The reflex: you take.'] },
      { t: 'coup', k: 7, fleches: [['g5', 'g2', C.rouge], ['g5', 'e5', C.rouge]],
        voix: ['Dame g5 ! Elle attaque g2… et ton cavalier.', 'Queen g5! It attacks g2… and your knight.'] },
      { t: 'erreur', k: 8, fleches: [['f7', 'd8', C.orange], ['f7', 'h8', C.orange]],
        voix: ['Toi, tu vois la fourchette : Dame et Tour. Trop beau…', 'You see the fork: queen and rook. Too good to be true…'] },
      { t: 'punition', voix: [
        ['Dame prend g2.', 'Queen takes g2.'],
        ['Tour f1, obligé.', 'Rook f1, forced.'],
        ['Dame prend e4, échec.', 'Queen takes e4, check.'],
        ['Fou e2…', 'Bishop e2…'],
        ['Cavalier f3. Échec et mat.', 'Knight f3. Checkmate.'],
      ] },
      { t: 'eviter', apres: 6, san: 'Nxd4', voix: ['Le plus simple : cavalier prend d4.', 'The simplest: knight takes d4.'] },
    ],
  },
];

const FIN = {
  titre: ['Les pièges de tes ouvertures, coup par coup', 'The traps in your openings, move by move'],
  points: [['L’appli est gratuite', 'Pro offert 7 jours', 'Sans carte bancaire'], ['The app is free', 'Pro free for 7 days', 'No card needed']],
  voix: ['Apprends-les sur BlitzRefute. L’appli est gratuite, et le Pro est offert sept jours, sans carte bancaire.',
    'Learn them on BlitzRefute. The app is free, and Pro is free for seven days, no card needed.'],
};

// Prépare les données d'une vidéo pour une langue, en vérifiant tout avec chess.js.
export function preparer(h, fiche, lang) {
  const k = lang === 'en' ? 1 : 0;
  const san = fiche.piege.san;
  const marked = fiche.piege.marked;
  const c = new Chess();
  const labels = [];
  const positions = [c.fen()];
  for (const s of san) {
    const m = c.move(s);
    const num = Math.ceil(c.history().length / 2);
    labels.push((m.color === 'w' ? `${num}.` : `${num}…`) + sanL(m.san, lang));
    positions.push(c.fen());
  }
  if (!c.isCheckmate()) throw new Error(`${h.id} : la ligne ne finit pas sur un mat`);
  const nCoups = Math.ceil(san.length / 2);
  const verifFleche = (fen, [de, vers], ou) => {
    const b = new Chess(fen);
    const p = b.get(de);
    if (!p) throw new Error(`${h.id} : flèche ${de}-${vers} (${ou}) sans pièce en ${de}`);
    // Vraie attaque de la pièce : la case d'arrivée est attaquée par cette pièce (chess.js), ou c'est un coup légal.
    const att = b.attackers(vers, p.color).includes(de);
    if (!att) throw new Error(`${h.id} : flèche ${de}-${vers} (${ou}) : ${de} n'attaque pas ${vers}`);
  };
  const etapes = h.etapes.map((e) => {
    const o = { ...e };
    const nb = (t) => t.replaceAll('{n}', String(nCoups));
    for (const cle of ['titre', 'sous']) if (e[cle]) o[cle] = nb(e[cle][k]);
    if (e.voix && typeof e.voix[0] === 'string') o.voix = nb(e.voix[k]);
    if (e.t === 'punition') o.voix = e.voix.map((v) => v[k]);
    if (e.t === 'coup' || e.t === 'erreur') (e.fleches || []).forEach((f) => verifFleche(positions[e.k + 1], f, `coup ${e.k}`));
    if (e.t === 'erreur' && e.k !== marked) throw new Error(`${h.id} : l'erreur n'est pas le coup marqué de la fiche`);
    if (e.t === 'question') {
      const b = new Chess(positions[e.apres]);
      o.choix = e.choix.map((x) => { const m = b.move(x); if (!m) throw new Error(`${h.id} : ${x} illégal`); b.undo(); return `${Math.floor(e.apres / 2) + 1}.${sanL(m.san, lang)}`; });
    }
    if (e.sansDefense) {
      const b = new Chess(positions[e.k + 1]);
      const p = b.get(e.sansDefense);
      if (!p || b.attackers(e.sansDefense, p.color).length) throw new Error(`${h.id} : ${e.sansDefense} n'est pas sans défense`);
    }
    if (e.t === 'eviter') {
      const b = new Chess(positions[e.apres]);
      const m = b.move(e.san);
      if (!m) throw new Error(`${h.id} : ${e.san} illégal`);
      o.bon = { san: m.san, de: m.from, vers: m.to, label: `${Math.ceil((e.apres + 1) / 2)}.${sanL(m.san, lang)}` };
    }
    return o;
  });
  const punition = etapes.find((e) => e.t === 'punition');
  if (punition && punition.voix.length !== san.length - marked - 1) throw new Error(`${h.id} : une phrase par coup de la punition`);
  return {
    san, labels, marked, camp: h.camp, etapes, nCoups, lang,
    mat: lang === 'en' ? 'Checkmate!' : 'Échec et mat !',
    erreur: lang === 'en' ? 'The mistake' : 'L’erreur',
    eviter: lang === 'en' ? 'How to avoid it' : 'Comment l’éviter',
    fin: { titre: FIN.titre[k], points: FIN.points[k], voix: FIN.voix[k] },
  };
}

const page = (lang) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><link rel="stylesheet" href="./css/app.css"><style>
@font-face{font-family:VFraunces;src:url(./fonts/fraunces-latin-wght-normal.woff2) format('woff2');font-weight:100 900}
@font-face{font-family:VInst;src:url(./fonts/instrument-sans-latin-wght-normal.woff2) format('woff2');font-weight:100 900}
@font-face{font-family:VMono;src:url(./fonts/jetbrains-mono-latin-wght-normal.woff2) format('woff2');font-weight:100 900}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:radial-gradient(120% 70% at 50% 48%,#24402F,#0B1510 78%)}
.p3d{inset:auto 0 auto 0!important;top:300px!important;height:1240px!important;background:transparent!important;-webkit-mask-image:linear-gradient(transparent,#000 9%,#000 88%,transparent);mask-image:linear-gradient(transparent,#000 9%,#000 88%,transparent)}
.p3d-haut,.p3d-bas,.p3d-charge{display:none!important}
#v{position:fixed;inset:0;z-index:99999;pointer-events:none;font-family:VInst,sans-serif;color:#F5F1E8}
#v>*{opacity:0}
.ombre{text-shadow:0 4px 24px rgba(0,0,0,.85),0 2px 4px rgba(0,0,0,.7)}
#haut{position:absolute;top:150px;left:60px;right:60px;text-align:center}
#etiq{display:inline-block;font-family:VMono;font-weight:700;font-size:40px;letter-spacing:3px;text-transform:uppercase;color:#0D2A18;background:#9BE0B4;padding:10px 26px;border-radius:14px;margin-bottom:22px}
#etiq:empty{display:none}
#etiq.err{background:#E5484D;color:#fff}
#titre{font-family:VFraunces,serif;font-weight:800;font-size:118px;line-height:1.02;letter-spacing:-1.5px}
#sous{font-size:58px;font-weight:600;margin-top:20px;color:#E3EADF}
#coup{position:absolute;top:330px;left:0;right:0;text-align:center}
.pill{display:inline-block;background:#F5F1E8;color:#1B4332;font-family:VMono;font-weight:700;font-size:78px;padding:18px 46px;border-radius:28px;box-shadow:0 9px 0 #0F2A1F,0 12px 40px rgba(0,0,0,.45)}
.pill.err{background:#E5484D;color:#fff;box-shadow:0 9px 0 #7A1E21,0 12px 40px rgba(0,0,0,.45)}
.pill.ok{background:#9BE0B4;color:#0D2A18;box-shadow:0 9px 0 #2D6A4F,0 12px 40px rgba(0,0,0,.45)}
#choix{position:absolute;top:330px;left:0;right:0;display:flex;justify-content:center;gap:36px}
#choix .pill{font-size:70px}
#choix .pill.q{background:rgba(245,241,232,.16);color:#F5F1E8;box-shadow:inset 0 0 0 4px #F5F1E8}
#sub{position:absolute;top:1500px;left:60px;right:60px;text-align:center;font-family:VInst;font-weight:700;font-size:68px;line-height:1.18}
#sub span{opacity:.38;transition:none}
#sub span.dit{opacity:1}
#sub span.ici{color:#9BE0B4;opacity:1}
#gros{position:absolute;top:640px;left:40px;right:40px;text-align:center;font-family:VFraunces,serif;font-weight:900;font-size:150px;line-height:1;letter-spacing:-2px}
#gros.err{color:#FF8A8A}#gros.ok{color:#9BE0B4}
#flash{position:absolute;inset:0;background:#fff}
#fin{position:absolute;inset:0;background:#1B4332;display:flex;flex-direction:column;align-items:center}
#logo{margin-top:120px;display:flex;align-items:center;gap:22px;font-family:VFraunces,serif;font-weight:800;font-size:76px;color:#F5F1E8}
#logo img{width:100px;height:100px;border-radius:26px}
#fin h2{margin:34px 80px 0;color:#E3EADF;font-family:VInst;font-size:54px;line-height:1.15;font-weight:600;text-align:center}
#tel{margin-top:46px;width:380px;height:820px;border-radius:60px;background:#0B1510;padding:14px;box-shadow:0 30px 80px rgba(0,0,0,.5)}
#tel img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:48px;display:block}
#points{margin-top:-120px;display:grid;gap:18px;position:relative}
#points div{display:flex;align-items:center;gap:22px;background:#F5F1E8;color:#1B4332;font-family:VFraunces,serif;font-weight:800;font-size:58px;padding:18px 40px 18px 26px;border-radius:26px;box-shadow:0 9px 0 #0F2A1F,0 14px 40px rgba(0,0,0,.35);opacity:0}
#points b{display:grid;place-items:center;width:62px;height:62px;border-radius:50%;background:#2D6A4F;color:#F5F1E8;font-size:40px}
#url{margin-top:44px;font-family:VMono;font-weight:700;font-size:60px;color:#F5F1E8;padding:14px 34px;border-radius:20px;box-shadow:inset 0 0 0 4px #9BE0B4}
</style></head><body>
<div id="v"><div id="haut" class="ombre"><div id="etiq"></div><div id="titre"></div><div id="sous"></div></div>
<div id="coup"></div><div id="choix"></div><div id="gros" class="ombre"></div><div id="sub" class="ombre"></div><div id="flash"></div>
<div id="fin"><div id="logo"><img src="./icons/icon-192.png" alt="">BlitzRefute</div><h2 id="ftitre"></h2><div id="tel"><img src="./video-appli-${lang}.png" alt=""></div>
<div id="points"></div><div id="url">blitzrefute.com</div></div></div>
<script>
{ const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); }
</script>
<script type="module">
import { rejouer3D } from './js/piege3d.js';
const $ = (id) => document.getElementById(id);
const att = (ms) => new Promise((r) => setTimeout(r, ms));
const fondu = (el, vers, ms = 220, zoom = 0) => new Promise((fin) => {
  const de = Number(el.style.opacity || 0), t0 = performance.now();
  const pas = (now) => { const t = Math.min(1, (now - t0) / ms); el.style.opacity = de + (vers - de) * t;
    if (zoom) el.style.transform = 'scale(' + (1 + zoom * (1 - t)) + ')'; if (t < 1) requestAnimationFrame(pas); else fin(); };
  requestAnimationFrame(pas);
});
const pill = (el, txt, cls = '') => { const s = document.createElement('span'); s.className = 'pill ' + cls; s.textContent = txt; el.replaceChildren(s); };
window.__voix = [];
let t0 = 0;
// Sous-titre mot à mot (≈ 2,9 mots par seconde, le débit des voix de synthèse) ; la voix off est notée à son début.
const MS_MOT = 340;
const dire = async (txt, apres = 350) => {
  window.__voix.push({ t: (performance.now() - t0) / 1000, txt });
  const mots = txt.split(' ');
  $('sub').replaceChildren(...mots.map((m, i) => { const s = document.createElement('span'); s.textContent = m + (i < mots.length - 1 ? ' ' : ''); return s; }));
  $('sub').style.opacity = 1;
  const spans = [...$('sub').children];
  for (const [i, s] of spans.entries()) {
    spans.forEach((x, j) => { x.className = j < i ? 'dit' : j === i ? 'ici' : ''; });
    await att(MS_MOT + (/[.…!?,:]$/.test(s.textContent.trim()) ? 260 : 0));
  }
  spans.forEach((x) => { x.className = 'dit'; });
  await att(apres);
};
const P = {};
window.film = async (D) => {
  const { san, labels, marked, etapes } = D;
  const n = san.length;
  await rejouer3D({ san, marked, camp: D.camp, titre: '', piege: true, pilote: P });
  const B = P.base(), S = P.sens, V = (x, z) => new P.T.Vector3(x, 0, z);
  const versCase = (sq, o = {}) => { const p = P.pos(sq); return { theta: S + (o.theta ?? 0.45), phi: o.phi ?? 0.6, dist: B * (o.dist ?? 0.6), c: V(p.x * 0.7, p.z * 0.7) }; };
  const vue = (o = {}) => ({ theta: S + (o.theta ?? 0.12), phi: o.phi ?? 0.5, dist: B * (o.dist ?? 0.74), c: V(o.x ?? 0, o.z ?? 0) });
  const roiDe = (camp) => P.jeu().board().flat().find((c) => c && c.type === 'k' && c.color === camp).square;
  const versMat = (to) => {
    const camp = P.jeu().turn() === 'w' ? 'b' : 'w';
    const a = P.pos(to), b = P.pos(roiDe(camp));
    return { theta: S + 0.6, phi: 0.78, dist: B * 0.46, c: V((a.x + b.x) / 2, (a.z + b.z) / 2) };
  };
  const fleches = async (fs = [], cases = []) => { for (const [sq, c] of cases) P.lumiere(sq, c); for (const [a, b, c] of fs) { await P.fleche(a, b, c); await att(150); } };
  const jouerK = async (k, o = {}) => {
    const to = P.vise(k);
    if (o.cam !== false && to) P.bouger(versCase(to, o), o.camMs ?? 650);
    pill($('coup'), labels[k] + (k === marked ? ' ??' : ''), k === marked ? 'err' : k > marked ? 'ok' : '');
    fondu($('coup'), 1, 120);
    await P.avancer();
  };
  const haut = async (etiq, titre, sous = '', cls = '') => {
    $('etiq').textContent = etiq; $('etiq').className = cls; $('titre').textContent = titre; $('sous').textContent = sous;
    await fondu($('haut'), 1, 180, 0.2);
  };
  await document.fonts.ready;
  t0 = performance.now(); window.__go = true;

  for (const e of etapes) {
    if (e.t === 'accroche') {
      // La fin d'abord : le coup qui mate, caméra au ras du roi.
      await P.allerA(n - 1);
      P.placer(versMat(P.vise(n - 1)));
      P.bouger({ ...versMat(P.vise(n - 1)), dist: B * 0.42 }, 3400);
      haut('', e.titre, e.sous);
      const v = dire(e.voix, 200);
      await att(500); P.ralenti(1.5); await P.avancer(); P.ralenti(1);
      await v;
      await Promise.all([fondu($('haut'), 0, 200), fondu($('sub'), 0, 200)]);
      // Retour en arrière : éclair blanc.
      $('flash').style.opacity = 0.9; await fondu($('flash'), 0, 260);
    } else if (e.t === 'depart') {
      await P.allerA(0); P.effacer();
      P.placer(vue({ theta: 0.5, dist: 0.9, phi: 0.62 }));
      P.bouger(vue({ theta: 0.15, dist: 0.76 }), 2600);
      haut(D.lang === 'en' ? 'It all starts here' : 'Tout commence ici', e.titre);
      const v = dire(e.voix, 100);
      P.ralenti(0.55);
      for (let k = 0; k < e.jusqua; k++) { pill($('coup'), labels[k]); fondu($('coup'), 1, 80); await P.avancer(); await att(120); }
      P.ralenti(1);
      await v;
      await fondu($('haut'), 0, 200);
    } else if (e.t === 'coup') {
      P.effacer();
      await jouerK(e.k, { theta: 0.35, dist: 0.62 });
      const v = e.voix ? dire(e.voix) : Promise.resolve();
      await att(300); await fleches(e.fleches, e.cases);
      await v; await att(250);
    } else if (e.t === 'question') {
      await fondu($('coup'), 0, 120);
      $('choix').replaceChildren(...e.choix.map((c) => { const s = document.createElement('span'); s.className = 'pill q'; s.textContent = c + ' ?'; return s; }));
      await fondu($('choix'), 1, 160, 0.3);
      P.bouger(vue({ theta: 0.05, dist: 0.7, z: 0.6 }), 1800);
      await dire(e.voix, 1400);
      await fondu($('choix'), 0, 150);
    } else if (e.t === 'erreur') {
      P.effacer();
      await jouerK(e.k, { theta: 0.5, dist: 0.58 });
      const v = dire(e.voix, 300);
      await att(300); await fleches(e.fleches);
      await v;
      // Arrêt sur image : « L'erreur ».
      $('gros').textContent = D.erreur; $('gros').className = 'err';
      $('flash').style.background = '#E5484D'; $('flash').style.opacity = 0.35; fondu($('flash'), 0, 400);
      await fondu($('gros'), 1, 160, 0.5); await att(1100); await fondu($('gros'), 0, 180);
    } else if (e.t === 'punition') {
      P.effacer();
      P.ralenti(1.25);
      for (let k = marked + 1; k < n; k++) {
        const dernier = k === n - 1;
        if (dernier) await P.bouger(versMat(P.vise(k)), 650);
        const v = dire(e.voix[k - marked - 1], dernier ? 200 : 150);
        await jouerK(k, { cam: !dernier, theta: 0.3 + (k % 2) * 0.35, dist: 0.6, camMs: 500 });
        await v;
      }
      P.ralenti(1);
      $('gros').textContent = D.mat; $('gros').className = 'ok';
      await fondu($('gros'), 1, 160, 0.5); await att(1500);
      await Promise.all([fondu($('gros'), 0, 180), fondu($('sub'), 0, 180), fondu($('coup'), 0, 180)]);
    } else if (e.t === 'eviter') {
      $('flash').style.background = '#fff'; $('flash').style.opacity = 0.9; fondu($('flash'), 0, 260);
      await P.allerA(e.apres); P.effacer();
      P.placer(vue({ theta: 0.3, dist: 0.7, z: 0.3 }));
      await haut(D.eviter, '');
      const v = dire(e.voix, 600);
      await att(400);
      P.lumiere(e.bon.de, '#9BE0B4');
      await P.fleche(e.bon.de, e.bon.vers, '#52B788', 450);
      pill($('coup'), e.bon.label, 'ok'); fondu($('coup'), 1, 120);
      await att(500);
      P.bouger(versCase(e.bon.vers, { theta: 0.8, phi: 0.8, dist: 0.5 }), 900);
      P.ralenti(1.4); P.effacer(); await P.jouer(e.bon.san); P.ralenti(1);
      P.lumiere(e.bon.vers, '#9BE0B4');
      await v; await att(400);
      await Promise.all([fondu($('haut'), 0, 180), fondu($('sub'), 0, 180), fondu($('coup'), 0, 180)]);
    }
  }
  // Fin : l'appli (gratuite, Pro offert 7 jours sans carte).
  $('ftitre').textContent = D.fin.titre;
  $('points').replaceChildren(...D.fin.points.map((t) => { const d = document.createElement('div'); const b = document.createElement('b'); b.textContent = '✓'; d.append(b, t); return d; }));
  await fondu($('fin'), 1, 220);
  const v = dire(D.fin.voix, 0);
  $('sub').style.opacity = 0;
  for (const d of $('points').children) { await att(700); await fondu(d, 1, 160, 0.3); }
  await v; await att(1600);
  window.__fini = true;
};
window.__pret = true;
</script></body></html>`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const li = args.indexOf('--lang');
  const langs = li >= 0 ? [args.splice(li, 2)[1]] : ['fr', 'en'];
  const [sortie = 'videos-histoire', ...ids] = args;
  mkdirSync(sortie, { recursive: true });
  const data = JSON.parse(readFileSync(path.join(RACINE, 'site/data/repertoire.json'), 'utf8'));
  const choisies = HISTOIRES.filter((x) => !ids.length || ids.includes(x.id));
  // Contrôle d'abord (toutes langues), avant les longs rendus.
  for (const h of choisies) for (const lang of langs) preparer(h, data.entries.find((e) => e.id === h.fiche), lang);
  if (process.env.VERIFIER_SEULEMENT) { console.log('Scénarios vérifiés.'); process.exit(0); }
  const navigateur = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const appli = {};
  for (const lang of langs) appli[lang] = await ecranAppli(navigateur, lang);
  for (const h of choisies) {
    const fiche = data.entries.find((e) => e.id === h.fiche);
    for (const lang of langs) {
      const D = preparer(h, fiche, lang);
      const lignes = await enregistrer(navigateur, { html: page(lang), D, lang, appli: appli[lang], fichier: path.join(sortie, `${h.id}-${lang}.mp4`), id: h.id, maxS: 120 });
      ecrireVoix(path.join(sortie, `${h.id}-${lang}.txt`), lignes, h.legende[lang === 'en' ? 1 : 0], lang);
    }
  }
  await navigateur.close();
}
